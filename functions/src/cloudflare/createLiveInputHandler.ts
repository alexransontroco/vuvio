import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { FieldValue, type DocumentReference } from 'firebase-admin/firestore';
import { authenticateUser } from '../middleware/authenticateUser.js';
import { db } from '../shared/firestore.js';
import { createCloudflareClient } from './cloudflareClient.js';
import { ApiError } from '../shared/errors.js';
import { asRecord, stringField, requireLiveCreator, requirePublicActiveLive } from '../shared/validation.js';

const RTMPS_RELAY_URL = process.env.RTMPS_RELAY_URL || '';

interface DestinationInput {
  url: string;
  streamKey: string;
  provider?: string;
  name?: string;
}

export async function createLiveInputHandler(req: Request, res: Response) {
  let claimedLiveRef: DocumentReference | null = null;
  let claimId: string | null = null;
  let staleCfUid: string | null = null;
  try {
    const user = await authenticateUser(req);
    const body = asRecord(req.body);
    const streamId = stringField(body, 'streamId', { required: true, max: 64 })!;
    const title = stringField(body, 'title', { required: true, max: 120 }) ?? 'Untitled';
    const rawDestinations = Array.isArray(body.destinations) ? body.destinations as DestinationInput[] : [];

    console.log(`[createLiveInput] requested for Vuvio live=${streamId} user=${user.uid}`);

    const liveRef = db.collection('activeLives').doc(streamId);

    const existingDoc = await liveRef.get().catch(() => null);
    if (!existingDoc?.exists) throw new ApiError('not_found', 'Live not found');
    const existingLive = existingDoc.data() as Record<string, unknown>;
    requireLiveCreator(existingLive, user.uid);
    requirePublicActiveLive(existingLive);
    const existingCfUid = existingDoc?.exists
      ? ((existingDoc.data() as Record<string, unknown>)?.cloudflareLiveInputId as string | undefined) ?? null
      : null;
    if (existingCfUid) {
      const checkClient = createCloudflareClient();
      const isValid = await checkClient.getLiveInput(existingCfUid).then(() => true).catch(() => false);
      console.log(`[createLiveInput] Firestore has existing CF uid=${existingCfUid} — valid=${isValid}`);
      if (isValid) throw new ApiError('conflict', 'A Cloudflare input already exists for this live');
      if (!isValid) {
        staleCfUid = existingCfUid;
        console.warn(`[createLiveInput] stale/deleted CF uid=${existingCfUid} — creating fresh live input`);
      }
    }

    claimId = `${user.uid}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;
    claimedLiveRef = liveRef;
    await db.runTransaction(async (tx) => {
      const current = await tx.get(liveRef);
      if (!current.exists) throw new ApiError('not_found', 'Live not found');
      const data = current.data() as Record<string, unknown>;
      if (typeof data.cloudflareLiveInputId === 'string' && data.cloudflareLiveInputId && data.cloudflareLiveInputId !== staleCfUid) {
        throw new ApiError('conflict', 'A Cloudflare input already exists for this live');
      }
      const activeClaimId = typeof data.cloudflareInputProvisioningId === 'string' ? data.cloudflareInputProvisioningId : '';
      const activeClaimAt = data.cloudflareInputProvisioningAt as { toMillis?: () => number } | undefined;
      const claimAgeMs = activeClaimAt?.toMillis ? Date.now() - activeClaimAt.toMillis() : Number.POSITIVE_INFINITY;
      if (activeClaimId && claimAgeMs < 120_000) {
        throw new ApiError('conflict', 'Cloudflare input creation is already in progress');
      }
      tx.update(liveRef, {
        cloudflareInputProvisioningId: claimId,
        cloudflareInputProvisioningAt: FieldValue.serverTimestamp(),
      });
    });

    const client = createCloudflareClient();
    const input = await client.createLiveInput({ streamId, title });

    if (!input || !input.uid) {
      throw new ApiError('server_error', 'Failed to create Cloudflare live input');
    }

    await liveRef.update({
      cloudflareLiveInputId: input.uid,
      cloudflareUid: input.uid,
      cloudflareInputProvisioningId: FieldValue.delete(),
      cloudflareInputProvisioningAt: FieldValue.delete(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    claimId = null;

    console.log(`[createLiveInput] Cloudflare UID = ${input.uid}`);
    console.log(`[createLiveInput] timeoutSeconds = 10`);
    console.log(`[CLOUDFLARE] live input created — uid: ${input.uid} | stream: ${streamId} | title: ${title}`);

    // Immediately verify new live input exists
    const verified = await client.getLiveInput(input.uid).then((v) => !!v?.uid).catch(() => false);
    console.log(`[createLiveInput] post-create verify — UID ${input.uid} exists=${verified}`);

    // Force recording mode — Cloudflare sometimes ignores mode in create payload
    const recordingOk = await client.ensureRecordingEnabled(input.uid);
    if (!recordingOk) {
      console.error(`[CLOUDFLARE] ❌ Failed to confirm recording.mode=automatic for liveInput=${input.uid}`);
    } else {
      console.log(`[CLOUDFLARE] ✓ recording.mode=automatic confirmed for liveInput=${input.uid}`);
    }
    console.log('[CLOUDFLARE] Live input playback and ingest endpoints configured');

    const cloudflareFields = {
      cloudflareLiveInputId: input.uid,
      cloudflareUid: input.uid,
      playbackUrl: input.playbackUrl,
      hlsManifestUrl: input.hlsManifestUrl,
      whepUrl: input.whepUrl,
      recordingStatus: 'processing',
      updatedAt: FieldValue.serverTimestamp(),
    };

    await liveRef.update(cloudflareFields);

    const hasRelay = Boolean(RTMPS_RELAY_URL && input.ingestUrl && input.streamKey);
    console.log(`[CLOUDFLARE] relay check — configured=${Boolean(RTMPS_RELAY_URL)} ingest=${Boolean(input.ingestUrl)} key=${Boolean(input.streamKey)}`);

    // ── Create live outputs (multistream destinations) in the same request ──
    const outputResults: Array<{ outputId: string; provider: string; name: string; enabled: boolean; status: string }> = [];
    if (rawDestinations.length > 0) {
      console.log(`[createLiveInput] creating ${rawDestinations.length} live output(s) for liveInputId=${input.uid}`);
      await Promise.all(rawDestinations.map(async (dest) => {
        const provider = dest.provider ?? 'custom';
        const name = dest.name ?? provider;
        try {
          const output = await client.createLiveOutput(input.uid!, dest.url, dest.streamKey);
          outputResults.push({ outputId: output.outputId, provider, name, enabled: output.enabled, status: 'live' });
          console.log(`[MULTISTREAM] output created provider=${provider} outputId=${output.outputId}`);
        } catch (err) {
          outputResults.push({ outputId: '', provider, name, enabled: false, status: 'error' });
          console.warn(`[MULTISTREAM] output creation failed provider=${provider}:`, err instanceof Error ? err.message : err);
        }
      }));

      // Persist output metadata to Firestore (no stream keys)
      if (outputResults.some((o) => o.outputId)) {
        await liveRef.update({
          liveOutputs: outputResults.filter((o) => o.outputId).map((o) => ({
            outputId: o.outputId, provider: o.provider, name: o.name, enabled: o.enabled, createdAt: new Date().toISOString(),
          })),
        }).catch(() => {});
      }
    }

    res.json({
      liveInputId: input.uid,
      playbackUrl: input.playbackUrl,
      hlsManifestUrl: input.hlsManifestUrl,
      whepUrl: input.whepUrl,
      ingestUrl: input.ingestUrl,
      webRTCUrl: input.webRTCUrl,
      streamKey: input.streamKey,
      relayUrl: hasRelay ? RTMPS_RELAY_URL : null,
      rtmpsIngestUrl: hasRelay ? input.ingestUrl : null,
      rtmpsStreamKey: hasRelay ? input.streamKey : null,
      outputs: outputResults,
    });
  } catch (error) {
    if (error instanceof ApiError) {
      res.status(error.status).json({ code: error.code, message: error.message });
    } else {
      console.error('[cloudflare] Error creating live input:', error);
      res.status(500).json({ code: 'server_error', message: 'Failed to create live input' });
    }
  } finally {
    if (claimedLiveRef && claimId) {
      await db.runTransaction(async (tx) => {
        const current = await tx.get(claimedLiveRef!);
        if (current.exists && current.data()?.cloudflareInputProvisioningId === claimId) {
          tx.update(claimedLiveRef!, {
            cloudflareInputProvisioningId: FieldValue.delete(),
            cloudflareInputProvisioningAt: FieldValue.delete(),
          });
        }
      }).catch(() => {});
    }
  }
}
