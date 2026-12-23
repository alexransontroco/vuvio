import { FieldValue } from 'firebase-admin/firestore';
import type { Request } from 'firebase-functions/v2/https';
import type { Response } from 'express';
import { ApiError } from '../shared/errors.js';
import { db } from '../shared/firestore.js';
import { getCloudflareEnv } from '../config/env.js';
import { createCloudflareClient, type CloudflareVideo } from '../cloudflare/cloudflareClient.js';
import { requirePublicActiveLive } from '../shared/validation.js';

function videoState(video: CloudflareVideo) {
  return video.status?.state ?? (video.readyToStream ? 'ready' : 'processing');
}

function videoReplayUrl(video: CloudflareVideo, customerCode: string) {
  return video.playback?.hls
    ?? (video.uid ? `https://customer-${customerCode}.cloudflarestream.com/${video.uid}/manifest/video.m3u8` : '');
}

function videoCreatedAt(video: CloudflareVideo) {
  return new Date(video.created ?? video.modified ?? 0).getTime() || 0;
}

function isWithinSession(video: CloudflareVideo, startedAtMs: number, endedAtMs: number) {
  const createdAtMs = videoCreatedAt(video);
  if (!createdAtMs) return false;
  return createdAtMs >= startedAtMs && createdAtMs <= endedAtMs;
}

const REPLAY_GENERATION_GRACE_MS = 5 * 60 * 1000;

export async function getReplayStatus(req: Request, res: Response, streamId: string) {
  const liveRef = db.collection('activeLives').doc(streamId);
  const activeLiveSnap = await liveRef.get();
  const streamRef = db.collection('streams').doc(streamId);
  const streamSnap = activeLiveSnap.exists ? undefined : await streamRef.get();
  const liveSnap = activeLiveSnap.exists ? activeLiveSnap : streamSnap;
  const replayRef = activeLiveSnap.exists ? liveRef : streamRef;
  const queryUid = typeof req.query.uid === 'string' ? req.query.uid : '';
  if (!liveSnap?.exists) throw new ApiError('not_found', 'Live not found');

  const live = liveSnap.data() ?? {};
  if (activeLiveSnap.exists) {
    requirePublicActiveLive(live);
  } else if (live.visibility !== 'public') {
    throw new ApiError('not_found', 'Live not found');
  }

  // Short-circuit if already deleted/revoked
  if (live.recordingStatus === 'deleted' || live.recordingStatus === 'revoked') {
    res.json({ success: true, cloudflareUid: '', liveInputUid: '', recordingStatus: live.recordingStatus, state: live.recordingStatus, pctComplete: null, readyToStream: false, replayUrl: '' });
    return;
  }

  // Fall back to liveInputId (set by WatchPage frontend) if cloudflareLiveInputId is missing
  const liveInputUid = (typeof live.cloudflareLiveInputId === 'string' && live.cloudflareLiveInputId)
    ? live.cloudflareLiveInputId
    : (typeof live.liveInputId === 'string' ? live.liveInputId : '');
  const storedRecordingUid = typeof live.recordingUid === 'string' ? live.recordingUid : '';
  const fallbackStreamId = typeof live.id === 'string' ? live.id : streamId;
  const liveStartedAt = live.startedAt?.toMillis?.() ?? live.liveStartedAt?.toMillis?.() ?? 0;
  const liveEndedAtMs = live.endedAt?.toMillis?.() ?? live.liveEndedAt?.toMillis?.() ?? 0;
  // Extend end window by 30 min — Cloudflare creates the recording after stream ends
  const liveEndedAt = (liveEndedAtMs || Date.now()) + 30 * 60 * 1000;
  console.log(`[replay-status] streamId=${streamId} liveInputUid=${liveInputUid || 'MISSING'} storedRecordingUid=${storedRecordingUid || 'none'} exists=${liveSnap.exists}`);
  if (!liveInputUid && !storedRecordingUid && !queryUid) throw new ApiError('bad_request', 'Missing Cloudflare liveInputId — was createLiveInput called?');

  // Fast path — webhook already stored the replay URL
  if (typeof live.replayUrl === 'string' && live.replayUrl) {
    res.json({
      success: true,
      cloudflareUid: live.recordingUid ?? live.cloudflareVideoId ?? '',
      liveInputUid,
      recordingStatus: 'ready',
      state: 'ready',
      pctComplete: null,
      readyToStream: true,
      replayUrl: live.replayUrl,
      replayThumbnailUrl: typeof live.replayThumbnailUrl === 'string' ? live.replayThumbnailUrl : '',
    });
    return;
  }

  const { apiToken, customerCode } = getCloudflareEnv();
  if (!apiToken) throw new ApiError('server_error', 'Cloudflare not configured');

  const client = createCloudflareClient();
  let videos: CloudflareVideo[] = [];
  try {
    videos = liveInputUid ? await client.listVideosByLiveInput(liveInputUid) : [];
    console.log(`[replay-status] Cloudflare videos found: ${videos.length} for liveInputUid=${liveInputUid}`);
    if (videos.length === 0 && storedRecordingUid) {
      const video = await client.getLiveInput(storedRecordingUid).catch(() => null);
      if (video) videos = [video as unknown as CloudflareVideo];
    }
    if (videos.length === 0 && fallbackStreamId && fallbackStreamId !== streamId) {
      const liveDoc = await db.collection('activeLives').doc(fallbackStreamId).get().catch(() => null);
      const liveDocData = liveDoc?.data?.() ?? null;
      const fallbackLiveInputUid = typeof liveDocData?.cloudflareLiveInputId === 'string' && liveDocData.cloudflareLiveInputId
        ? liveDocData.cloudflareLiveInputId
        : typeof liveDocData?.liveInputId === 'string'
          ? liveDocData.liveInputId
          : '';
      if (fallbackLiveInputUid && fallbackLiveInputUid !== liveInputUid) {
        videos = await client.listVideosByLiveInput(fallbackLiveInputUid);
        console.log(`[replay-status] fallback videos found: ${videos.length} for liveInputUid=${fallbackLiveInputUid}`);
      }
    }
  } catch (cfErr) {
    const cfErrMsg = cfErr instanceof Error ? cfErr.message : String(cfErr);
    console.error(`[replay-status] Cloudflare API error for liveInputUid=${liveInputUid}:`, cfErrMsg);
    res.json({ success: true, cloudflareUid: '', liveInputUid, recordingStatus: 'processing', state: 'processing', pctComplete: null, readyToStream: false, replayUrl: '', videosFound: 0, cfError: cfErrMsg });
    return;
  }
  const sessionVideos = videos.filter((video) => isWithinSession(video, liveStartedAt, liveEndedAt));
  const searchableVideos = sessionVideos.length > 0 ? sessionVideos : videos;
  console.log(`[replay-status] sessionVideos=${sessionVideos.length} allVideos=${videos.length} startedAt=${liveStartedAt} endedAt=${liveEndedAt}`);
  const video = searchableVideos.find((item) => item.uid === (queryUid || storedRecordingUid)) ?? searchableVideos[0] ?? null;
  const cloudflareUid = video?.uid ?? storedRecordingUid ?? '';

  if (!video || !cloudflareUid) {
    const terminal = ['ended', 'completed', 'cancelled'].includes(String(live.status ?? live.liveStatus ?? '').toLowerCase());
    if (terminal && liveEndedAtMs && Date.now() - liveEndedAtMs > REPLAY_GENERATION_GRACE_MS) {
      await replayRef.set({
        recordingStatus: 'processing_failed',
        replayError: 'Cloudflare did not create a recording for this live.',
        replayUnavailableAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      }, { merge: true });
      res.json({ success: true, cloudflareUid: '', liveInputUid, recordingStatus: 'processing_failed', state: 'processing_failed', pctComplete: null, readyToStream: false, replayUrl: '', replayThumbnailUrl: '', videosFound: videos.length });
      return;
    }
    res.json({
      success: true,
      cloudflareUid: '',
      liveInputUid,
      recordingStatus: 'processing',
      state: 'processing',
      pctComplete: null,
      readyToStream: false,
      replayUrl: '',
      videosFound: videos.length,
    });
    return;
  }

  const state = videoState(video);
  const pctComplete = video.status?.pctComplete ?? null;
  const replayUrl = videoReplayUrl(video, customerCode);
  const thumbnailUrl = typeof video.thumbnail === 'string' ? video.thumbnail : '';
  const duration = typeof video.duration === 'number' ? video.duration : null;

  if (thumbnailUrl) {
    await replayRef.set({ replayThumbnailUrl: thumbnailUrl, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  }

  if (video.readyToStream || state === 'ready') {
    await replayRef.set({
      replayUrl,
      thumbnailUrl,
      replayThumbnailUrl: thumbnailUrl,
      duration,
      recordingStatus: 'ready',
      cloudflareVideoId: cloudflareUid,
      recordingUid: cloudflareUid,
      replayReadyAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  } else if (state === 'error') {
    await replayRef.set({
      recordingStatus: 'processing_failed',
      replayError: video.status?.errorReasonText ?? video.status?.errorReasonCode ?? 'Cloudflare processing failed',
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });
  }

  res.json({
    success: true,
    cloudflareUid,
    liveInputUid,
    recordingStatus: state === 'ready' || video.readyToStream ? 'ready' : state === 'error' ? 'processing_failed' : 'processing',
    state,
    pctComplete,
    readyToStream: video.readyToStream === true,
    replayUrl,
    replayThumbnailUrl: thumbnailUrl,
    cloudflareVideoId: cloudflareUid,
    videosFound: videos.length,
  });
}
