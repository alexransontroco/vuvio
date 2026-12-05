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
