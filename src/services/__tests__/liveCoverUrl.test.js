import { afterEach, describe, expect, it, vi } from 'vitest';
import { normalizeLiveCoverUrl, normalizeLiveCoverUrls } from '../liveCoverUrl.js';

const oldLanUrl = 'http://192.168.1.172:9199/v0/b/demo-vuvio-local.appspot.com/o/live-covers%2Fuid%2Fcover.png?alt=media&token=recipe-token';
const loopbackUrl = 'http://127.0.0.1:9199/v0/b/demo-vuvio-local.appspot.com/o/live-covers%2Fuid%2Fcover.png?alt=media&token=recipe-token';
const proxiedUrl = '/__firebase_storage/v0/b/demo-vuvio-local.appspot.com/o/live-covers%2Fuid%2Fcover.png?alt=media&token=recipe-token';

describe('live cover URLs', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('rewrites loopback and stale LAN Storage emulator URLs to an IP independent proxy path', () => {
    vi.stubEnv('VITE_USE_FIREBASE_EMULATORS', 'true');
    vi.stubEnv('VITE_MOBILE_LAN_EMULATORS', 'true');
    vi.stubEnv('VITE_FIREBASE_EMULATOR_PROJECT_ID', 'demo-vuvio-local');
    vi.stubEnv('VITE_FIREBASE_STORAGE_EMULATOR_PORT', '9199');

    expect(normalizeLiveCoverUrl(oldLanUrl)).toBe(proxiedUrl);
    expect(normalizeLiveCoverUrl(loopbackUrl)).toBe(proxiedUrl);
    expect(normalizeLiveCoverUrls({ stream: { thumbnailUrl: oldLanUrl } })).toEqual({
      stream: { thumbnailUrl: proxiedUrl },
    });
  });

  it('preserves production Firebase Storage URLs', () => {
    vi.stubEnv('VITE_USE_FIREBASE_EMULATORS', 'false');
    vi.stubEnv('VITE_MOBILE_LAN_EMULATORS', 'true');
    const productionUrl = 'https://firebasestorage.googleapis.com/v0/b/vuvio-bf328.firebasestorage.app/o/live-covers%2Fuid%2Fcover.png?alt=media&token=production-token';

    expect(normalizeLiveCoverUrl(productionUrl)).toBe(productionUrl);
  });
});
