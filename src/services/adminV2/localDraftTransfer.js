export const adminV2LocalKeys = storage => Array.from({ length: storage.length }, (_, index) => storage.key(index)).filter(key => key?.startsWith('vuvio-admin-v2-'));

export function copyMissingAdminV2Keys(storage, entries) {
  let copied = 0;
  for (const [key, value] of Object.entries(entries || {})) {
    if (!key.startsWith('vuvio-admin-v2-') || typeof value !== 'string' || storage.getItem(key) !== null) continue;
    storage.setItem(key, value);
    copied++;
  }
  return copied;
}
