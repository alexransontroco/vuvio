import { describe, expect, it } from 'vitest';
import { adminV2LocalKeys, copyMissingAdminV2Keys } from './localDraftTransfer.js';

describe('local Admin V2 draft transfer', () => {
  it('copies only Admin V2 keys and never replaces destination drafts', () => {
    const source = new Map([['vuvio-admin-v2-inco-working-copy', '[{"script":"original"}]'], ['other-key', 'secret']]);
    const destination = new Map([['vuvio-admin-v2-inco-working-copy', '[{"script":"newer"}]']]);
    const sourceStorage = { length: source.size, key: index => [...source.keys()][index] };
    const destinationStorage = { getItem: key => destination.has(key) ? destination.get(key) : null, setItem: (key, value) => destination.set(key, value) };
    expect(adminV2LocalKeys(sourceStorage)).toEqual(['vuvio-admin-v2-inco-working-copy']);
    expect(copyMissingAdminV2Keys(destinationStorage, Object.fromEntries(source))).toBe(0);
    expect(destination.get('vuvio-admin-v2-inco-working-copy')).toContain('newer');
    expect(destination.has('other-key')).toBe(false);
  });
});
