import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { sendError, ApiError } from './shared/errors.js';
import { cloudflareAccountId, cloudflareApiToken, cloudflareCustomerCode, cloudflareWebhookSecret, openaiApiKey, icecatUsername, icecatPassword, resendApiKey } from './config/env.js';
import { adminAuth } from './shared/firestore.js';
import { createStream } from './streams/createStream.js';
import { createScheduledStream, updateScheduledStream } from './streams/createScheduledStream.js';
import { startStream } from './streams/startStream.js';
import { heartbeatStream } from './streams/heartbeatStream.js';
import { endStream } from './streams/endStream.js';
import { finishStream } from './streams/finishStream.js';
import { getStream } from './streams/getStream.js';
import { listGlobeStreams, listLiveStreams } from './streams/listLiveStreams.js';
import { attachGearToStream } from './gear/attachGearToStream.js';
import { getStreamGear } from './gear/getStreamGear.js';
import { trackStreamEvent } from './analytics/trackStreamEvent.js';
import { ingestEvents } from './analytics/ingestEvents.js';
import { aggregateStreamStats, aggregateCreatorStats, aggregateCategoryStats, aggregateUserAnalytics } from './analytics/aggregateStats.js';
import { cloudflareWebhook } from './cloudflare/cloudflareWebhook.js';
import { getCloudflareConfig, getCloudflareInputs, postCreateTestInput, getRawLiveInput, getRawVideos } from './cloudflare/testRouteHandlers.js';
import { createLiveInputHandler } from './cloudflare/createLiveInputHandler.js';
import { createLiveOutputHandler, deleteLiveOutputHandler, listLiveOutputsHandler } from './cloudflare/liveOutputHandlers.js';
import { turnCredentialsHandler } from './cloudflare/turnCredentialsHandler.js';
import { monitorStreamHeartbeats } from './streams/monitorStreamHeartbeats.js';
import { cleanupStaleLives } from './streams/cleanupStaleLives.js';
import { processProductImage } from './products/processProductImage.js';
import { searchProductsHandler, getProductHandler, importProductHandler } from './products/productRoutes.js';
import { resolveAffiliateHandler } from './affiliate/affiliateRoutes.js';
import { requestHighlight } from './highlights/requestHighlight.js';
import { getHighlightStatus } from './highlights/getHighlightStatus.js';
import { cancelHighlight } from './highlights/cancelHighlight.js';
import { highlightConfig } from './highlights/highlightConfig.js';
import { processHighlights } from './highlights/processHighlights.js';
import { createUploadUrl } from './streams/createUploadUrl.js';
import { listScheduledStreams } from './streams/listScheduledStreams.js';
import { activateScheduledStream } from './streams/activateScheduledStream.js';
import { ogImageHandler, ogMetaHandler } from './og/ogMetaHandler.js';
import { getReplayStatus } from './streams/getReplayStatus.js';
import { processVideoAnalysisJob } from './videoProcessing/processVideoAnalysisJob.js';
import { remindScheduledStreams } from './streams/remindScheduledStreams.js';
import { cancelScheduledStream } from './streams/cancelScheduledStream.js';
import { updateAllTrustScores } from './users/updateTrustScore.js';
import { fanOutCreatorLive } from './notifications/fanOutCreatorLive.js';
import { notifyNewFollower } from './notifications/notifyNewFollower.js';
import { notifyNewMessage } from './notifications/notifyNewMessage.js';
import { deleteOwnAccount } from './users/deleteOwnAccount.js';
import { syncFinancialDataHandler, getFinancialDataHandler } from './admin/syncFinancialDataHandler.js';
import { getReplayDownload } from './streams/getReplayDownload.js';
import { getAdminWorkspaceRecord, getAdminWorkspaceHistory, listAdminWorkspaceRecords, putAdminWorkspaceRecord } from './admin/adminWorkspaceHandlers.js';
import { setAdminWorkspaceClaimsHandler, getAdminWorkspaceClaimsHandler, revokeAdminWorkspaceClaimsHandler } from './admin/adminWorkspaceClaimsHandler.js';
import { getAiOpsSnapshot, putAiOpsSnapshot, getAiOpsHistory, getAiOpsSyncToken } from './admin/adminAiOpsHandler.js';
import { listAdminDocs, getAdminDoc } from './admin/adminDocsHandler.js';
import { deleteReplay, retryPendingReplayDeletions } from './streams/deleteReplay.js';
import { registerForEvent, getEventRegistration, reconcileEventRegistration } from './events/registerForEvent.js';
import { recordCreatorPilotAcquisition } from './pilots/recordAcquisition.js';
import { getAdminDashboard } from './pilots/getAdminDashboard.js';
import { submitPilotApplication } from './pilots/submitApplication.js';
import { submitPilotFeedback } from './pilots/submitFeedback.js';
import { createInvitation, revokeInvitation, renewInvitation } from './pilots/manageInvitations.js';
import { acceptInvitation } from './pilots/acceptInvitation.js';
import { previewInvitation } from './pilots/previewInvitation.js';
import { confirmRegistration } from './events/confirmRegistration.js';
import { unregisterFromEvent } from './events/unregisterFromEvent.js';
import { getPublicProfile } from './users/publicProfiles.js';
import { requireAdmin } from './middleware/requireAdmin.js';

function pathParts(path = '') {
  return path.replace(/^\/api\/?/, '/').split('/').filter(Boolean);
}

function sendCors(res: { set: (key: string, value: string) => void }) {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, cf-webhook-signature, webhook-signature, x-cloudflare-signature');
  res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
}

function isPublicPreproductionRequest(method: string, parts: string[]): boolean {
  if (method === 'GET') {
    return parts[0] === 'share'
      || (parts[0] === 'streams' && ((parts.length === 2 && parts[1] !== 'live' && parts[1] !== 'scheduled')
        || parts[1] === 'live' || parts[1] === 'scheduled'
        || (parts.length === 3 && parts[2] === 'replay-status')))
      || (parts[0] === 'globe' && parts[1] === 'streams')
      || (parts[0] === 'users' && parts[1] === 'public' && Boolean(parts[2]))
      || (parts[0] === 'events' && parts[1] === 'confirm' && Boolean(parts[2]))
      || parts[0] === 'highlight-config';
  }

  if (method === 'POST') {
    return (parts[0] === 'events' && Boolean(parts[1]) && (parts[2] === 'register' || parts[2] === 'unregister'))
      || (parts[0] === 'streams' && Boolean(parts[1]) && parts[2] === 'events')
      || (parts[0] === 'analytics' && parts[1] === 'events')
      || (parts[0] === 'pilots' && parts[1] === 'apply')
      || (parts[0] === 'pilots' && parts[1] === 'invitations' && parts[2] === 'preview')
      || (parts[0] === 'webhooks' && parts[1] === 'cloudflare');
  }

  return false;
}

const publicPostWindows = new Map<string, { startedAt: number; count: number }>();

function allowPublicPreproductionPost(req: { ip?: string }, parts: string[]): boolean {
  const now = Date.now();
  const pilotApplication = parts[0] === 'pilots' && parts[1] === 'apply';
  const windowMs = pilotApplication ? 60 * 60 * 1000 : 60 * 1000;
  const limit = pilotApplication ? 5 : 30;
  const key = `${req.ip || 'unknown'}:${pilotApplication ? 'pilot-application' : 'public-post'}`;
  const current = publicPostWindows.get(key);
  if (!current || now - current.startedAt >= windowMs) {
    publicPostWindows.set(key, { startedAt: now, count: 1 });
    if (publicPostWindows.size > 5000) {
      for (const [entryKey, entry] of publicPostWindows) {
        if (now - entry.startedAt >= windowMs) publicPostWindows.delete(entryKey);
      }
    }
    return true;
  }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

const isPreproduction = process.env.VUVIO_PREPRODUCTION === 'true';
const productionApiSecrets = [cloudflareAccountId, cloudflareApiToken, cloudflareWebhookSecret, cloudflareCustomerCode, openaiApiKey, icecatUsername, icecatPassword];
const preproductionApiSecrets = [cloudflareAccountId, cloudflareApiToken, cloudflareWebhookSecret, cloudflareCustomerCode, resendApiKey];

export const api = onRequest({
  region: 'europe-west1',
  timeoutSeconds: isPreproduction ? 300 : 540,
  memory: isPreproduction ? '1GiB' : '2GiB',
  maxInstances: isPreproduction ? 2 : 20,
  concurrency: isPreproduction ? 10 : 80,
  // Les secrets coûteux ou non nécessaires restent hors de l'API de préproduction.
  // Metered/Amazon-PA/Awin sont déclarés dans env.ts mais pas provisionnés : les handlers (turnCredentialsHandler, affiliateRoutes) tombent sur un fallback "not configured" via sv() + undefined-guards.
  secrets: isPreproduction ? preproductionApiSecrets : productionApiSecrets,
}, async (req, res) => {
  sendCors(res);
  if (req.method === 'OPTIONS') {
    res.status(204).send('');
    return;
  }

  try {
    const parts = pathParts(req.path);
    if (isPreproduction && !isPublicPreproductionRequest(req.method, parts)) {
      const authorization = req.header('authorization') || '';
      const tokenMatch = authorization.match(/^Bearer\s+(.+)$/i);
      if (!tokenMatch) throw new ApiError('unauthenticated', 'Authentication required');

      try {
        await adminAuth.verifyIdToken(tokenMatch[1]);
      } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError('unauthenticated', 'Invalid authentication token');
      }
    }
    if (isPreproduction && req.method === 'POST' && isPublicPreproductionRequest(req.method, parts)
      && !allowPublicPreproductionPost(req, parts)) {
      res.status(429).json({ error: 'rate_limited', message: 'Please try again later.' });
      return;
    }
    if (req.path.includes('output') || req.path.includes('live-input')) {
      console.log(`[router] method=${req.method} path=${req.path} parts=${JSON.stringify(parts)}`);
    }

    // Open Graph share preview routes
    if (req.method === 'GET' && parts[0] === 'share' && parts[1] === 'live' && parts[3] === 'recap' && parts[4] === 'image') return await ogImageHandler(req, res, parts[2], true);
    if (req.method === 'GET' && parts[0] === 'share' && parts[1] === 'live' && parts[3] === 'image') return await ogImageHandler(req, res, parts[2]);
    if (req.method === 'GET' && parts[0] === 'share' && parts[1] === 'live' && parts[3] === 'recap') return await ogMetaHandler(req, res, parts[2], true);
    if (req.method === 'GET' && parts[0] === 'share' && parts[1] === 'live' && parts[2]) return await ogMetaHandler(req, res, parts[2]);

    if (req.method === 'POST' && parts[0] === 'streams' && parts.length === 1) return await createStream(req, res);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[1] === 'scheduled') return await createScheduledStream(req, res);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[1] && parts[2] === 'edit' && parts.length === 3) return await updateScheduledStream(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'events' && parts[1] && parts[2] === 'register') return await registerForEvent(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'events' && parts[1] && parts[2] === 'registration' && parts[3] === 'reconcile') return await reconcileEventRegistration(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'users' && parts[1] === 'acquisition') return await recordCreatorPilotAcquisition(req, res);
    if (req.method === 'POST' && parts[0] === 'pilots' && parts[1] === 'apply') return await submitPilotApplication(req, res);
    if (req.method === 'POST' && parts[0] === 'pilots' && parts[1] && parts[2] === 'feedback') return await submitPilotFeedback(req, res);
    if (req.method === 'POST' && parts[0] === 'pilots' && parts[1] === 'invitations' && parts[2] === 'create') { await createInvitation(req, res); return; }
    if (req.method === 'POST' && parts[0] === 'pilots' && parts[1] === 'invitations' && parts[2] === 'revoke') { await revokeInvitation(req, res); return; }
    if (req.method === 'POST' && parts[0] === 'pilots' && parts[1] === 'invitations' && parts[2] === 'renew') { await renewInvitation(req, res); return; }
    if (req.method === 'POST' && parts[0] === 'pilots' && parts[1] === 'invitations' && parts[2] === 'preview') { await previewInvitation(req, res); return; }
    if (req.method === 'POST' && parts[0] === 'pilots' && parts[1] === 'accept-invitation') {
      await acceptInvitation(req, res);
      return;
    }
    if (req.method === 'GET' && parts[0] === 'admin' && parts[1] === 'creator-pilots' && parts[2] === 'performance') return await getAdminDashboard(req, res);
    if (req.method === 'GET' && parts[0] === 'events' && parts[1] && parts[2] === 'registration') return await getEventRegistration(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'events' && parts[1] && parts[2] === 'unregister') return await unregisterFromEvent(req, res, parts[1]);
    if (req.method === 'GET' && parts[0] === 'events' && parts[1] === 'confirm' && parts[2]) return await confirmRegistration(req, res, parts[2]);
    if (req.method === 'GET' && parts[0] === 'users' && parts[1] === 'public' && parts[2]) return await getPublicProfile(req, res, parts[2]);
    if (req.method === 'GET' && parts[0] === 'streams' && parts[1] === 'live') return await listLiveStreams(req, res);
    if (req.method === 'GET' && parts[0] === 'streams' && parts[1] === 'scheduled') return await listScheduledStreams(req, res);
    if (req.method === 'GET' && parts[0] === 'globe' && parts[1] === 'streams') return await listGlobeStreams(req, res);
    if (req.method === 'GET' && parts[0] === 'streams' && parts[2] === 'replay-status') return await getReplayStatus(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[2] === 'replay' && parts[3] === 'download') return await getReplayDownload(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[2] === 'replay' && parts[3] === 'delete') return await deleteReplay(req, res, parts[1]);
    if (req.method === 'GET' && parts[0] === 'streams' && parts[1]) return await getStream(req, res, parts[1]);
    if (req.method === 'DELETE' && parts[0] === 'users' && parts[1] === 'me') return await deleteOwnAccount(req, res);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[2] === 'start') return await startStream(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[2] === 'activate') return await activateScheduledStream(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[2] === 'cancel') return await cancelScheduledStream(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[2] === 'heartbeat') return await heartbeatStream(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[2] === 'end') return await endStream(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[2] === 'finish') return await finishStream(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[2] === 'upload-url') return await createUploadUrl(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[2] === 'gear') return await attachGearToStream(req, res, parts[1]);
    if (req.method === 'GET' && parts[0] === 'streams' && parts[2] === 'gear') return await getStreamGear(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'streams' && parts[2] === 'events') return await trackStreamEvent(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'analytics' && parts[1] === 'events') return await ingestEvents(req, res);
    if (req.method === 'POST' && parts[0] === 'video-processing-jobs' && parts[2] === 'start') return await processVideoAnalysisJob(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'webhooks' && parts[1] === 'cloudflare') return await cloudflareWebhook(req, res);
    if (req.method === 'POST' && parts[0] === 'products' && parts[1] === 'process-image') {
      await requireAdmin(req);
      return await processProductImage(req, res);
    }
    if (req.method === 'GET' && parts[0] === 'products' && parts[1] === 'search') return await searchProductsHandler(req, res);
    if (req.method === 'GET' && parts[0] === 'products' && parts.length === 2 && parts[1] !== 'search') return await getProductHandler(req, res, parts[1]);
    if (req.method === 'POST' && parts[0] === 'products' && parts[1] === 'import') return await importProductHandler(req, res);
    if (req.method === 'POST' && parts[0] === 'affiliate' && parts[1] === 'resolve') return await resolveAffiliateHandler(req, res);

    // Admin financial routes
    if (req.method === 'POST' && parts[0] === 'admin' && parts[1] === 'financial' && parts[2] === 'sync') return await syncFinancialDataHandler(req, res);
    if (req.method === 'GET' && parts[0] === 'admin' && parts[1] === 'financial' && parts[2] === 'data') return await getFinancialDataHandler(req, res);

    // Admin workspace claims management (sensitiveAdmin only)
    if (parts[0] === 'admin' && parts[1] === 'workspace' && parts[2] === 'claims') {
      if (req.method === 'POST') return await setAdminWorkspaceClaimsHandler(req, res);
      if (req.method === 'GET') return await getAdminWorkspaceClaimsHandler(req, res);
      if (req.method === 'DELETE') return await revokeAdminWorkspaceClaimsHandler(req, res);
    }

    if (parts[0] === 'admin' && parts[1] === 'aiops') {
      if (req.method === 'GET' && parts[2] === 'snapshot' && parts.length === 3) return await getAiOpsSnapshot(req, res);
      if (req.method === 'PUT' && parts[2] === 'snapshot' && parts.length === 3) return await putAiOpsSnapshot(req, res);
      if (req.method === 'GET' && parts[2] === 'history' && parts.length === 3) return await getAiOpsHistory(req, res);
      if (req.method === 'POST' && parts[2] === 'sync-auth' && parts.length === 3) return await getAiOpsSyncToken(req, res);
    }

    if (parts[0] === 'admin' && parts[1] === 'docs') {
      if (req.method === 'GET' && parts.length === 2) return await listAdminDocs(req, res);
      if (req.method === 'GET' && parts.length === 3) return await getAdminDoc(req, res, decodeURIComponent(parts[2]));
    }

    if (process.env.ADMIN_WORKSPACE_API_ENABLED === 'true' && parts[0] === 'admin' && parts[1] === 'workspace' && parts[2] === 'records') {
      const kind = req.query.kind;
      if (req.method === 'GET' && parts.length === 3) return await listAdminWorkspaceRecords(req, res, typeof kind === 'string' ? kind : '');
      let recordId = '';
      try { recordId = decodeURIComponent(parts[3] || ''); } catch { throw new ApiError('bad_request', 'Invalid workspace record ID'); }
      if (req.method === 'GET' && parts.length === 5 && parts[4] === 'versions') return await getAdminWorkspaceHistory(req, res, recordId);
      if (req.method === 'GET' && parts.length === 4) return await getAdminWorkspaceRecord(req, res, recordId);
      if (req.method === 'PUT' && parts.length === 4) return await putAdminWorkspaceRecord(req, res, recordId);
    }

    // Highlight generation routes
    if (req.method === 'POST' && parts[0] === 'lives' && parts[2] === 'highlight') return await requestHighlight(req, res, parts[1]);
    if (req.method === 'GET' && parts[0] === 'lives' && parts[2] === 'highlight-status') return await getHighlightStatus(req, res, parts[1]);
    if (req.method === 'DELETE' && parts[0] === 'lives' && parts[2] === 'highlight') return await cancelHighlight(req, res, parts[1], parts[3]);
    if (req.method === 'GET' && parts[0] === 'highlight-config') return await highlightConfig(req, res);

    // Cloudflare routes
    if (req.method === 'GET' && parts[0] === 'turn-credentials') return await turnCredentialsHandler(req, res);
    if (req.method === 'POST' && parts[0] === 'cloudflare' && parts[1] === 'live-input' && parts[2] === 'create') return await createLiveInputHandler(req, res);
    // Live Outputs (simulcasting)
    if (req.method === 'POST' && parts[0] === 'cloudflare' && parts[1] === 'live-input' && parts[3] === 'outputs' && parts.length === 4) return await createLiveOutputHandler(req, res, parts[2]);
    if (req.method === 'DELETE' && parts[0] === 'cloudflare' && parts[1] === 'live-input' && parts[3] === 'outputs' && parts[4]) return await deleteLiveOutputHandler(req, res, parts[2], parts[4]);
    if (req.method === 'GET' && parts[0] === 'cloudflare' && parts[1] === 'live-input' && parts[3] === 'outputs') return await listLiveOutputsHandler(req, res, parts[2]);
    if (req.method === 'GET' && parts[0] === 'cloudflare' && parts[1] === 'config') return await getCloudflareConfig(req, res);
    if (req.method === 'GET' && parts[0] === 'cloudflare' && parts[1] === 'raw-input') return await getRawLiveInput(req, res);
    if (req.method === 'GET' && parts[0] === 'cloudflare' && parts[1] === 'raw-videos') return await getRawVideos(req, res);
    if (req.method === 'GET' && parts[0] === 'cloudflare' && parts[1] === 'inputs') return await getCloudflareInputs(req, res);
    if (req.method === 'POST' && parts[0] === 'cloudflare' && parts[1] === 'create-test-input') return await postCreateTestInput(req, res);

    throw new ApiError('not_found', 'Route not found');
  } catch (error) {
    sendError(res, error);
  }
});

export const checkStreamHeartbeats = onSchedule({
  region: 'europe-west1',
  memory: '512MiB',
  maxInstances: 1,
  schedule: 'every 1 minutes',
}, async () => {
  await monitorStreamHeartbeats();
  try {
    await cleanupStaleLives();
  } catch (error) {
    console.error('[cleanup] Failed to clean up stale lives:', error);
  }
});

export const aggregateStatsScheduled = onSchedule({
  region: 'europe-west1',
  memory: '512MiB',
  maxInstances: 1,
  schedule: 'every 5 minutes',
}, async () => {
  try {
    await aggregateStreamStats();
    await aggregateCreatorStats();
    await aggregateCategoryStats();
  } catch (error) {
    console.error('[Aggregation] Failed:', error);
  }
});

export const aggregateUserAnalyticsScheduled = onSchedule({
  region: 'europe-west1',
  schedule: 'every 1 hours',
}, async () => {
  try {
    await aggregateUserAnalytics();
  } catch (error) {
    console.error('[UserAnalytics] Failed:', error);
  }
});

export const processHighlightsScheduled = onSchedule({
  region: 'europe-west1',
  memory: '512MiB',
  maxInstances: 1,
  schedule: '* * * * *', // Every minute
}, async () => {
  await processHighlights();
});

export const remindScheduledStreamsScheduled = onSchedule({
  region: 'europe-west1',
  memory: '512MiB',
  maxInstances: 1,
  schedule: 'every 1 minutes',
}, async () => {
  await remindScheduledStreams();
});

export const updateTrustScoresScheduled = onSchedule({
  region: 'europe-west1',
  schedule: 'every 24 hours',
}, async () => {
  try {
    await updateAllTrustScores();
  } catch (error) {
    console.error('[trust] scheduled recalculation failed:', error);
  }
});

export const retryPendingReplayDeletionsScheduled = onSchedule({
  region: 'europe-west1',
  memory: '512MiB',
  maxInstances: 1,
  schedule: 'every 1 hours',
}, async () => {
  try {
    await retryPendingReplayDeletions();
  } catch (error) {
    console.error('[replay-retry] scheduled retry failed:', error);
  }
});

export { fanOutCreatorLive, notifyNewFollower, notifyNewMessage };
export { waitlist, cleanupWaitlist, sendWaitlistConfirmation } from './waitlist.js';

export { createRealtimeSession, publishRealtimeTrack, subscribeRealtimeTrack, closeRealtimeTrack, closeRealtimeSession } from './realtimeTest/realtimeSFUService.js';
