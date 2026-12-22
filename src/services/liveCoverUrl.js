const STORAGE_PROXY_PREFIX = '/__firebase_storage';

export function normalizeLiveCoverUrl(value) {
  if (typeof value !== 'string' || !value) return value;
  if (import.meta.env.VITE_USE_FIREBASE_EMULATORS !== 'true' || import.meta.env.VITE_MOBILE_LAN_EMULATORS !== 'true') return value;

  const emulatorProjectId = import.meta.env.VITE_FIREBASE_EMULATOR_PROJECT_ID || 'demo-vuvio-e2e';
  const bucket = `${emulatorProjectId}.appspot.com`;
  const storagePort = String(import.meta.env.VITE_FIREBASE_STORAGE_EMULATOR_PORT || '9199');

  try {
    const url = new URL(value, typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
    if (url.protocol !== 'http:' || url.port !== storagePort) return value;
    if (!url.pathname.startsWith(`/v0/b/${bucket}/o/`)) return value;
    return `${STORAGE_PROXY_PREFIX}${url.pathname}${url.search}${url.hash}`;
  } catch {
    return value;
  }
}

export function normalizeLiveCoverUrls(value) {
  if (typeof value === 'string') return normalizeLiveCoverUrl(value);
  if (Array.isArray(value)) return value.map(normalizeLiveCoverUrls);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalizeLiveCoverUrls(item)]));
}
