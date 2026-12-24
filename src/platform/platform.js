import { Capacitor } from '@capacitor/core';

export const VUVIO_WEB_ORIGIN = import.meta.env?.VITE_PUBLIC_URL || 'https://vuvio.app';

export function getPlatform() {
  return Capacitor.getPlatform();
}

export function isNativePlatform() {
  return Capacitor.isNativePlatform();
}

export function isIOS() {
  return getPlatform() === 'ios';
}

export function isAndroid() {
  return getPlatform() === 'android';
}

export function getAnalyticsPlatform() {
  if (isIOS()) return 'ios';
  if (isAndroid()) return 'android';
  return 'web';
}

export function toPublicVuvioUrl(url = '/') {
  if (!url) return VUVIO_WEB_ORIGIN;
  try {
    const parsed = new URL(url, VUVIO_WEB_ORIGIN);
    if (parsed.hostname === 'localhost' || parsed.protocol === 'capacitor:') {
      return `${VUVIO_WEB_ORIGIN}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
    return parsed.toString();
  } catch {
    return `${VUVIO_WEB_ORIGIN}${String(url).startsWith('/') ? '' : '/'}${url}`;
  }
}

export function toVuvioShareUrl(path = '/') {
  if (import.meta.env?.VITE_USE_FIREBASE_EMULATORS === 'true' && typeof window !== 'undefined') {
    const configuredHost = import.meta.env?.VITE_FIREBASE_EMULATOR_HOST;
    const lanHost = configuredHost && !['localhost', '127.0.0.1', '0.0.0.0'].includes(configuredHost) ? configuredHost : window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';
    return new URL(path, `${window.location.protocol}//${lanHost}${port}`).toString();
  }
  return toPublicVuvioUrl(path);
}
