import { useState } from 'react';
import { activateScheduledStream, getStream, startStream } from '../services/streamApi.ts';
import { createLocalLive, storeScheduledLiveIngest } from '../services/createdLiveService.js';

const familyFromEnvironment = (env) =>
  env === 'water' ? 'water' : env === 'air' ? 'air' : 'earth';

function draftFromItem(item, quality) {
  const family = familyFromEnvironment(item.environment);
  const subcategory =
    (Array.isArray(item.subcategories) ? item.subcategories[0] : null) ||
    item.category ||
    'Walking';
  return {
    family,
    subcategory,
    title: item.title || 'Scheduled live',
    description: item.description || item.title || 'Scheduled live',
    privacy:
      item.visibility === 'private'
        ? 'Private'
        : item.visibility === 'followers'
          ? 'Followers'
          : 'Everyone',
    quality: quality || '1080p',
    location: [item.city, item.countryCode].filter(Boolean).join(', '),
  };
}

function coordsFromItem(item, fallback) {
  const loc = item.approximateLocation;
  if (loc && Number.isFinite(loc.longitude) && Number.isFinite(loc.latitude)) {
    return [loc.longitude, loc.latitude];
  }
  return fallback ?? null;
}

/**
 * Shared hook for starting a scheduled live from BottomNav or AllUpcomingPage.
 *
 * Returns:
 *   startScheduledLive(item, quality?) → Promise<string | null>
 *     Resolves to live.id on success, null on failure.
 *   startingId: string | null — ID of the stream being activated
 *   error: string — last error message, cleared on next attempt
 *   clearError: () => void
 *
 * The caller is responsible for navigation and any post-activation UI teardown.
 */
export function useStartScheduledLive({ user, userCoordinates } = {}) {
  const [startingId, setStartingId] = useState(null);
  const [error, setError] = useState('');

  const startScheduledLive = async (item, quality = '1080p') => {
    if (startingId) return null;
    if (!user?.uid) {
      setError('You must be signed in to start a live');
      return null;
    }

    setStartingId(item.id);
    setError('');

    let streamData = {};
    let ingestData = {};

    try {
      const activated = await activateScheduledStream(item.id);
      streamData = activated.stream ?? {};
      ingestData = activated.ingest ?? {};
    } catch (err) {
      const isConflict = err?.status === 409 || err?.code === 'conflict';
      if (isConflict) {
        // Stream is already in preparing/connecting/live — attempt to rejoin
        try {
          const result = await getStream(item.id);
          const bs = result.stream ?? {};
          if (['live', 'connecting', 'preparing'].includes(bs.status)) {
            const live = createLocalLive({
              id: item.id,
              backendStreamId: item.id,
              ...draftFromItem(item, quality),
              hasCameraStream: true,
              cloudflareLiveInputId: bs.cloudflareLiveInputId || null,
              hlsManifestUrl: bs.hlsManifestUrl || null,
              playbackUrl: bs.playbackUrl || null,
            }, user.uid, coordsFromItem(item, userCoordinates));
            setStartingId(null);
            return live.id;
          }
          setError('This scheduled live can no longer be started.');
        } catch {
          setError('Could not connect to your live. Please try again.');
        }
        setStartingId(null);
        return null;
      }
      setError(err instanceof Error ? err.message : 'Could not start this live');
      setStartingId(null);
      return null;
    }

    // Signal backend preparing → connecting (non-blocking — do not await)
    startStream(item.id).catch((e) =>
      console.warn('[StartScheduledLive] startStream signal failed:', e.message),
    );

    // Stash CF_INPUT_1 credentials so CreatorLiveSession can reuse them and skip
    // /api/cloudflare/live-input/create (which would create CF_INPUT_2 without streamId
    // metadata, breaking the webhook state machine and watchdog).
    if (ingestData.webRTCUrl && ingestData.streamKey) {
      storeScheduledLiveIngest(item.id, ingestData.webRTCUrl, ingestData.streamKey);
    }

    const live = createLocalLive({
      id: item.id,
      backendStreamId: item.id,
      ...draftFromItem(item, quality),
      hasCameraStream: true,
      cloudflareLiveInputId: streamData.cloudflareLiveInputId || null,
      hlsManifestUrl: streamData.hlsManifestUrl || null,
      playbackUrl: streamData.playbackUrl || null,
    }, user.uid, coordsFromItem(item, userCoordinates));

    setStartingId(null);
    return live.id;
  };

  return {
    startScheduledLive,
    startingId,
    error,
    clearError: () => setError(''),
  };
}
