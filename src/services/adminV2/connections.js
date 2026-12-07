import { getPitchReferences } from './pitchConnections.js';

const tractionConsumers = {
  'traction.uniqueVisitors': ['Overview', 'Analytics'],
  'traction.sessions': ['Analytics'],
  'traction.accounts': ['Overview'],
  'traction.waitlist': ['Analytics', 'Marketing / Waitlist'],
  'traction.activeUsers': ['Analytics'],
};
const financialConsumers = id => {
  if (!/^finance\.(revenue|netResult|closingCash|fundingNeed)\.20\d\d$/.test(id)) return [];
  return id.endsWith('.2027') ? ['Overview', 'Business Plan', 'Financement'] : ['Business Plan', 'Financement'];
};

export function buildConnectionRows({ decks = {}, metrics = {}, finance = {}, strategic = [], sourceStates = {}, financialStatus = 'unavailable' } = {}) {
  const pitchConsumers = new Map();
  for (const [deckId, slides] of Object.entries(decks)) {
    for (const slide of slides || []) {
      for (const ref of getPitchReferences(slide, deckId)) {
        const consumers = pitchConsumers.get(ref.id) || [];
        consumers.push({ label: `${deckId} · ${slide.title}`, href: `/admin-v2/pitch/${deckId}/edit`, slideId: slide.id });
        pitchConsumers.set(ref.id, consumers);
      }
    }
  }
  const businessFinance = id => /^finance\.(revenue|netResult|closingCash|fundingNeed)\.20\d\d$/.test(id);
  const ids = new Set([...Object.values(metrics).map(item => item.id), ...strategic.map(item => item.id), ...Object.keys(finance).filter(businessFinance), ...pitchConsumers.keys()]);
  return [...ids].filter(Boolean).map(id => {
    const metric = Object.values(metrics).find(item => item.id === id);
    const record = strategic.find(item => item.id === id);
    const indicator = finance[id];
    const masterBlock = id.startsWith('master-') ? decks.master?.find(slide => slide.id === id) : null;
    const sources = metric?.sources || (record?.provenance?.path ? [record.provenance.path] : indicator ? [indicator.provenance] : masterBlock ? ['Master Deck · copie de travail locale'] : []);
    const errors = metric?.sources?.map(key => sourceStates[key]).filter(item => item?.status === 'error') || [];
    const sourceStatus = errors.some(item => item.error?.permission) || (id.startsWith('finance.') && financialStatus === 'permission-denied') ? 'permission-denied' : indicator?.status === 'stale' || financialStatus === 'stale' && id.startsWith('finance.') ? 'stale' : (metric && metric.value == null || record?.validationStatus === 'missing' || id.startsWith('finance.') && !indicator || id.startsWith('master-') && !masterBlock) ? 'unavailable' : metric?.status === 'partial' ? 'partial' : 'connected';
    const moduleConsumers = metric ? tractionConsumers[id] || [] : record ? [record.module, 'Knowledge Hub'] : financialConsumers(id);
    return {
      id, label: record?.label || indicator?.label || id,
      domain: id.startsWith('finance.') ? 'Finance' : id.startsWith('traction.') ? 'Analytics' : id.startsWith('master-') ? 'Présentations' : 'Stratégie',
      status: sourceStatus, validationStatus: record?.validationStatus || indicator?.validationStatus || metric?.validationStatus || 'unknown',
      value: indicator?.value ?? metric?.value ?? masterBlock?.content ?? null,
      source: sources.join(' · ') || 'Source indisponible',
      date: indicator?.lastSync || record?.sourceDate || metric?.asOf || null,
      modules: moduleConsumers,
      slides: pitchConsumers.get(id) || [],
      error: errors.map(item => item.error?.message).filter(Boolean).join(' ; ') || null,
    };
  }).sort((a, b) => a.id.localeCompare(b.id));
}
