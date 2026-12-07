export const localAdminStores = [
  { key: 'vuvio-admin-v2-investor-crm', kind: 'investor', shape: 'array' },
  { key: 'vuvio-admin-v2-roadmap-tracking', kind: 'roadmap', shape: 'object' },
  { key: 'vuvio-admin-v2-experiments-tracking', kind: 'experiment', shape: 'object' },
  { key: 'vuvio-admin-v2-knowledge-drafts-v1', kind: 'knowledge', shape: 'object' },
];

const fields = {
  investor: ['name', 'organization', 'email', 'status', 'notes', 'nextAction', 'dueDate', 'createdAt', 'updatedAt', 'history'],
  roadmap: ['status', 'priority', 'branch', 'tests', 'blocker', 'nextAction', 'updatedAt'],
  experiment: ['status', 'priority', 'branch', 'tests', 'blocker', 'nextAction', 'updatedAt'],
  knowledge: ['content', 'validationStatus', 'author', 'updatedAt', 'source', 'relatedDocuments', 'consumers', 'versions'],
};
const pick = (value, names) => Object.fromEntries(names.filter(name => Object.hasOwn(value, name)).map(name => [name, value[name]]));

export function prepareAdminMigration(storage) {
  const records = [];
  const issues = [];
  for (const store of localAdminStores) {
    const raw = storage.getItem(store.key);
    if (raw == null) continue;
    let data;
    try { data = JSON.parse(raw); } catch { issues.push(`${store.key} : JSON illisible`); continue; }
    if (store.shape === 'array' && !Array.isArray(data) || store.shape === 'object' && (!data || Array.isArray(data) || typeof data !== 'object')) { issues.push(`${store.key} : format inattendu`); continue; }
    const items = store.shape === 'array' ? data.map(item => [item?.id, item]) : Object.entries(data);
    for (const [id, value] of items) {
      if (typeof id !== 'string' || !id || !value || typeof value !== 'object' || Array.isArray(value)) { issues.push(`${store.key} : entrée ignorée faute d'identifiant stable`); continue; }
      records.push({ id: `${store.kind}:${encodeURIComponent(id)}`, kind: store.kind, legacyId: id, legacyStorageKey: store.key, data: pick(value, fields[store.kind]) });
    }
  }
  return { schemaVersion: 1, createdAt: new Date().toISOString(), records, issues, counts: Object.fromEntries(localAdminStores.map(store => [store.kind, records.filter(item => item.kind === store.kind).length])) };
}

export function validateAdminBackup(input) {
  let backup;
  try { backup = typeof input === 'string' ? JSON.parse(input) : input; } catch { return { valid: false, issues: ['JSON illisible'], records: [] }; }
  if (!backup || backup.schemaVersion !== 1 || !Array.isArray(backup.records) || backup.records.length > 10000) return { valid: false, issues: ['Format de sauvegarde Admin V2 invalide'], records: [] };
  const issues = [];
  const seen = new Set();
  const records = [];
  for (const record of backup.records) {
    const store = localAdminStores.find(item => item.kind === record?.kind);
    if (!store || typeof record.legacyId !== 'string' || !record.legacyId || record.legacyId.length > 200 || ['__proto__', 'constructor', 'prototype'].includes(record.legacyId) || record.id !== `${record.kind}:${encodeURIComponent(record.legacyId)}` || record.legacyStorageKey !== store.key || !record.data || typeof record.data !== 'object' || Array.isArray(record.data)) { issues.push('Entrée invalide ou identifiant instable'); continue; }
    if (seen.has(record.id)) { issues.push(`Doublon dans la sauvegarde : ${record.id}`); continue; }
    if (Object.keys(record.data).some(key => !fields[store.kind].includes(key)) || JSON.stringify(record.data).length > 120000) { issues.push(`Champ inattendu ou entrée trop volumineuse : ${record.id}`); continue; }
    seen.add(record.id);
    records.push(record);
  }
  return { valid: issues.length === 0, issues, records };
}

export function previewAdminBackup(input, storage) {
  const backup = validateAdminBackup(input);
  if (!backup.valid) return { ...backup, create: [], duplicates: [], conflicts: [] };
  const create = [], duplicates = [], conflicts = [];
  const existingStores = {};
  const issues = [];
  for (const store of localAdminStores) {
    const raw = storage.getItem(store.key);
    if (raw === null) { existingStores[store.key] = store.shape === 'array' ? [] : {}; continue; }
    try { existingStores[store.key] = JSON.parse(raw); } catch { issues.push(`${store.key} : données locales illisibles, restauration interrompue`); continue; }
    const value = existingStores[store.key];
    if (store.shape === 'array' ? !Array.isArray(value) : !value || typeof value !== 'object' || Array.isArray(value)) issues.push(`${store.key} : format local inattendu, restauration interrompue`);
  }
  if (issues.length) return { ...backup, valid: false, issues, create, duplicates, conflicts };
  for (const record of backup.records) {
    const store = localAdminStores.find(item => item.kind === record.kind);
    const current = existingStores[store.key];
    const existing = store.shape === 'array' ? (Array.isArray(current) ? current.find(item => item.id === record.legacyId) : null) : current && typeof current === 'object' && !Array.isArray(current) ? current[record.legacyId] : null;
    if (!existing) create.push(record);
    else if (JSON.stringify(pick(existing, fields[record.kind])) === JSON.stringify(record.data)) duplicates.push(record);
    else conflicts.push(record);
  }
  return { ...backup, create, duplicates, conflicts };
}

export function restoreAdminBackup(input, storage) {
  const preview = previewAdminBackup(input, storage);
  if (!preview.valid) return { status: 'invalid', ...preview };
  const grouped = preview.create.reduce((items, item) => ({ ...items, [item.legacyStorageKey]: [...(items[item.legacyStorageKey] || []), item] }), {});
  const changes = [];
  for (const store of localAdminStores) {
    const incoming = grouped[store.key] || [];
    if (!incoming.length) continue;
    let current;
    try { current = JSON.parse(storage.getItem(store.key)); } catch { current = null; }
    const next = store.shape === 'array' ? [...(Array.isArray(current) ? current : []), ...incoming.map(item => ({ ...item.data, id: item.legacyId }))] : { ...(current && typeof current === 'object' && !Array.isArray(current) ? current : {}), ...Object.fromEntries(incoming.map(item => [item.legacyId, item.data])) };
    changes.push({ key: store.key, before: storage.getItem(store.key), after: JSON.stringify(next) });
  }
  const log = { at: new Date().toISOString(), created: preview.create.length, duplicates: preview.duplicates.length, conflicts: preview.conflicts.length, mode: 'missing-only' };
  const key = 'vuvio-admin-v2-migration-journal-v1';
  let history;
  try { history = JSON.parse(storage.getItem(key)); } catch { history = []; }
  changes.push({ key, before: storage.getItem(key), after: JSON.stringify([...(Array.isArray(history) ? history : []), log]) });
  const written = [];
  try { for (const change of changes) { storage.setItem(change.key, change.after); written.push(change); } }
  catch (error) {
    for (const change of written.reverse()) { try { if (change.before === null) storage.removeItem(change.key); else storage.setItem(change.key, change.before); } catch {} }
    return { status: 'error', message: error.message || 'Restauration locale impossible', ...preview };
  }
  return { status: preview.conflicts.length ? 'partial' : 'restored', log, ...preview };
}
