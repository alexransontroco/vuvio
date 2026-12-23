import { auth } from '../firebase.js';
import { normalizeLiveCoverUrls } from './liveCoverUrl.js';

type ApiOptions = {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  authRequired?: boolean;
};

const API_BASE = import.meta.env.VITE_STREAM_API_BASE || '/api';

export function getStreamApiBase() {
  return API_BASE;
}

async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  const token = await auth.currentUser?.getIdToken?.();
  if (options.authRequired !== false) {
    if (!token) throw new Error('Authentication required');
    headers.Authorization = `Bearer ${token}`;
  } else if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof data.message === 'string' ? data.message : 'Stream API request failed';
    const error = new Error(message) as Error & { code?: string; status?: number; details?: unknown };
    error.code = data.code;
    error.status = response.status;
    error.details = data.details;
    throw error;
  }
  return normalizeLiveCoverUrls(data) as T;
}

export type CreateStreamInput = {
  title: string;
  description?: string;
  category: string;
  subcategories?: string[];
  environment: 'land' | 'water' | 'air' | 'urban' | 'other';
  visibility?: 'public' | 'followers' | 'private';
  city?: string;
  countryCode?: string;
  approximateLocation?: { latitude: number; longitude: number };
  languages?: string[];
  gearIds?: string[];
};

export type ScheduleStreamInput = CreateStreamInput & {
  scheduledStartAt: string;
};

export function createStream(input: CreateStreamInput) {
  return apiRequest<{ stream: { id: string; status: string; playbackUrl: string | null; hlsManifestUrl: string | null }; ingest: { url: string | null; streamKey: string | null } }>('/streams', {
    method: 'POST',
    body: input,
  });
}

export function scheduleStream(input: ScheduleStreamInput) {
  return apiRequest<{ stream: { id: string; status: string; scheduledStartAt: unknown } }>('/streams/scheduled', {
    method: 'POST',
    body: input,
  });
}

export function updateScheduledStream(streamId: string, input: ScheduleStreamInput) {
  if (typeof streamId !== 'string' || !streamId.trim()) throw new TypeError('A stream id is required to edit a scheduled event.');
  const id = streamId.trim();
  return apiRequest<{ stream: { id: string; status: string; scheduledStartAt: unknown } }>(`/streams/${encodeURIComponent(id)}/edit`, {
    method: 'POST',
    body: input,
  });
}

export function registerForEvent(streamId: string, input: { email: string; notifyOnStart?: boolean; creatorRef?: string | null }) {
  return apiRequest<{ success: boolean; message: string; cancelToken?: string }>(`/events/${encodeURIComponent(streamId)}/register`, {
    method: 'POST',
    authRequired: false,
    body: input,
  });
}

export function reconcileEventRegistration(streamId: string) {
  return apiRequest<{ reconciled: boolean }>(`/events/${encodeURIComponent(streamId)}/registration/reconcile`, { method: 'POST' });
}

export function recordCreatorPilotAcquisition(streamId: string, creatorRef: string) {
  return apiRequest<{ success: boolean }>('/users/acquisition', { method: 'POST', body: { streamId, creatorRef } });
}

export function getEventRegistration(streamId: string) {
  return apiRequest<{ registered: boolean; pending: boolean; notifyOnStart: boolean }>(`/events/${encodeURIComponent(streamId)}/registration`, {
    authRequired: true,
  });
}

export function unregisterFromEvent(streamId: string, cancelToken?: string) {
  return apiRequest<{ success: boolean }>(`/events/${encodeURIComponent(streamId)}/unregister`, {
    method: 'POST',
    authRequired: false,
    body: { cancelToken },
  });
}

export function getPublicProfile(uid: string) {
  return apiRequest<Record<string, unknown>>(`/users/public/${encodeURIComponent(uid)}`, { authRequired: false });
}

export function getScheduledStreams(filters: Record<string, string | number | undefined> = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value));
  });
  return apiRequest<{ streams: unknown[]; nextCursor: string | null }>(`/streams/scheduled${params.size ? `?${params}` : ''}`, { authRequired: false });
}

export function getMyScheduledStreams(filters: Record<string, string | number | undefined> = {}) {
  return getScheduledStreams({ ...filters, creator: 'me' });
}

export function deleteMyAccount() {
  return apiRequest<{ success: true }>('/users/me', { method: 'DELETE' });
}

export function cancelScheduledStream(streamId: string) {
  if (typeof streamId !== 'string' || !streamId.trim()) throw new TypeError('A stream id is required to cancel a scheduled event.');
  const id = streamId.trim();
  return apiRequest<{ stream: { id: string; status: string } }>(`/streams/${encodeURIComponent(id)}/cancel`, { method: 'POST', body: {} });
}

export function startStream(streamId: string) {
  return apiRequest<{ stream: { id: string; status: string } }>(`/streams/${encodeURIComponent(streamId)}/start`, { method: 'POST', body: {} });
}

export function activateScheduledStream(streamId: string) {
  return apiRequest<{ stream: { id: string; status: string; cloudflareLiveInputId: string | null; playbackUrl: string | null; hlsManifestUrl: string | null }; ingest: { url: string | null; webRTCUrl: string | null; streamKey: string | null } }>(`/streams/${encodeURIComponent(streamId)}/activate`, { method: 'POST', body: {} });
}

export function sendStreamHeartbeat(streamId: string, input: { networkStatus?: 'good' | 'unstable'; viewerCount?: number; bitrateKbps?: number } = {}) {
  return apiRequest<{ stream: { id: string; status: string; networkStatus: string }; skippedWrite: boolean }>(`/streams/${encodeURIComponent(streamId)}/heartbeat`, {
    method: 'POST',
    body: input,
  });
}

export function endStream(streamId: string, reason: 'creator_ended' | 'heartbeat_timeout' | 'cloudflare_ended' | 'error' = 'creator_ended') {
  return apiRequest<{ stream: { id: string; status: string; durationSeconds: number }; alreadyEnded: boolean }>(`/streams/${encodeURIComponent(streamId)}/end`, {
    method: 'POST',
    body: { reason },
  });
}

export function attachGearToStream(streamId: string, gearIds: string[]) {
  return apiRequest<{ stream: { id: string; gearIds: string[] } }>(`/streams/${encodeURIComponent(streamId)}/gear`, {
    method: 'POST',
    body: { gearIds },
  });
}

export function getStreamGear(streamId: string) {
  return apiRequest<{ gear: unknown[] }>(`/streams/${encodeURIComponent(streamId)}/gear`, { authRequired: false });
}

export function trackStreamEvent(streamId: string, input: { type: string; eventId?: string; anonymousSessionId?: string; source?: 'watch' | 'explore' | 'globe' | 'profile' | 'direct'; metadata?: Record<string, unknown> }) {
  return apiRequest<{ accepted: boolean; deduped: boolean }>(`/streams/${encodeURIComponent(streamId)}/events`, {
    method: 'POST',
    authRequired: false,
    body: input,
  });
}

export function getStream(streamId: string) {
  return apiRequest<{ stream: unknown }>(`/streams/${encodeURIComponent(streamId)}`, { authRequired: false });
}

export function getLiveStreams(filters: Record<string, string | number | undefined> = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value));
  });
  return apiRequest<{ streams: unknown[]; nextCursor: string | null }>(`/streams/live${params.size ? `?${params}` : ''}`, { authRequired: false });
}

export function getGlobeStreams() {
  return apiRequest<{ streams: unknown[] }>('/globe/streams', { authRequired: false });
}

export function finishStream(
  streamId: string,
  reason = 'creator_finished',
  stats?: { durationSeconds?: number; broadcastDurationSeconds?: number; totalUniqueViewers?: number; peakViewerCount?: number; commentCount?: number; starCount?: number },
) {
  return apiRequest<{ stream: { id: string; status: string } }>(`/streams/${encodeURIComponent(streamId)}/finish`, {
    method: 'POST',
    body: { reason, ...(stats ? { stats } : {}) },
  });
}

export function requestReplayDownload(streamId: string) {
  return apiRequest<{ success: boolean; status: string; url: string; pctComplete: number | null; videoUid: string }>(
    `/streams/${encodeURIComponent(streamId)}/replay/download`,
    { method: 'POST', body: {} },
  );
}

export function deleteReplay(streamId: string) {
  return apiRequest<{ success: boolean; status: 'deleted' | 'deferred' | 'not_found' | 'nothing_to_delete' }>(
    `/streams/${encodeURIComponent(streamId)}/replay/delete`,
    { method: 'POST', body: {} },
  );
}
