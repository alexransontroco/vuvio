import type { Request } from 'firebase-functions/v2/https';

const PRODUCTION_APP_URL = 'https://vuvio.app';
const LOCAL_APP_URL = 'http://localhost:5191';

function isLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.local')) return true;
  const octets = host.split('.').map(Number);
  if (octets.length !== 4 || octets.some((value) => !Number.isInteger(value) || value < 0 || value > 255)) return false;
  return octets[0] === 10
    || (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31)
    || (octets[0] === 192 && octets[1] === 168);
}

export function appUrlForEnvironment(): string {
  const isEmulator = process.env.FUNCTIONS_EMULATOR === 'true'
    || Boolean(process.env.FIREBASE_EMULATOR_HUB);
  if (isEmulator) return LOCAL_APP_URL;
  return process.env.VUVIO_PUBLIC_URL?.trim().replace(/\/$/, '') || PRODUCTION_APP_URL;
}

export function appUrlForRequest(req: Request): string {
  const appUrl = appUrlForEnvironment();
  if (!isLocalHost(new URL(appUrl).hostname)) return appUrl;

  const origin = req.header('origin');
  if (origin) {
    try {
      const url = new URL(origin);
      if ((url.protocol === 'http:' || url.protocol === 'https:') && isLocalHost(url.hostname)) return url.origin;
    } catch {}
  }
  return appUrl;
}
