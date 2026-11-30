import { getStrategicRecord, listStrategicRecords } from './knowledge.js';

export const defaultPitchReferences = {
  master: { 'master-2': ['strategy.vision'], 'master-8': ['strategy.valueProposition'], 'master-25': ['traction.uniqueVisitors'], 'master-31': ['finance.revenue.2027'], 'master-32': ['funding.request'] },
  inco: { 'inco-3': ['strategy.valueProposition'], 'inco-7': ['traction.uniqueVisitors'] },
  ft10: { 'ft10-3': ['strategy.valueProposition'], 'ft10-9': ['traction.uniqueVisitors'], 'ft10-12': ['finance.fundingNeed.2027'] },
  ft20: { 'ft20-5': ['strategy.valueProposition'], 'ft20-13': ['traction.uniqueVisitors'], 'ft20-17': ['finance.fundingNeed.2027'] },
};

export const referenceId = (kind, id) => `${kind}:${id}`;
export const referenceKind = id => id?.startsWith('traction.') ? 'traction' : id?.startsWith('finance.') ? 'finance' : id?.startsWith('master-') ? 'master' : 'knowledge';
export const getPitchReferences = (slide, deckId) => {
  if (Array.isArray(slide.references)) return slide.references;
  return (defaultPitchReferences[deckId]?.[slide.id] || []).map(id => ({ id, kind: referenceKind(id) }));
};
export const withPitchReferences = (slide, deckId) => ({ ...slide, references: getPitchReferences(slide, deckId) });
export const strategicOptions = () => listStrategicRecords().map(record => ({ id: record.id, label: record.label, status: record.validationStatus }));

function firstText(content) {
  return content?.split('\n').map(line => line.trim()).find(line => line && !line.startsWith('#') && !line.startsWith('Status:') && !line.startsWith('Créé le')) || null;
}

export function resolvePitchReference(reference, { traction = {}, finance = {}, master = [] } = {}) {
  const kind = reference.kind || referenceKind(reference.id);
  let source = null;
  if (kind === 'knowledge') {
    const record = getStrategicRecord(reference.id);
    source = record && { value: firstText(record.content), label: record.label, provenance: record.provenance?.path || 'Source absente', sourceDate: record.sourceDate, validationStatus: record.validationStatus, status: record.content ? 'available' : 'unavailable' };
  } else if (kind === 'traction') {
    const metric = Object.values(traction).find(item => item?.id === reference.id);
    source = metric && { value: metric.value, label: reference.id.replace('traction.', ''), provenance: metric.sources?.join(', ') || 'Firestore', sourceDate: metric.asOf, validationStatus: metric.validationStatus, status: metric.status, scope: metric.scope };
  } else if (kind === 'finance') {
    const indicator = finance[reference.id];
    source = indicator && { value: indicator.value, label: indicator.label, provenance: indicator.provenance, sourceDate: indicator.lastSync, validationStatus: indicator.validationStatus, status: indicator.status, scenario: indicator.scenario, year: indicator.year };
  } else if (kind === 'master') {
    const block = master.find(item => item.id === reference.id);
    source = block && { value: block.content || null, label: block.title, provenance: 'Master Deck · copie de travail locale', sourceDate: null, validationStatus: block.validationStatus || 'unvalidated', status: block.content ? 'available' : 'unavailable' };
  }
  const override = typeof reference.override === 'string' && reference.override.trim() ? reference.override.trim() : null;
  const value = override ?? source?.value ?? null;
  const status = override ? 'custom' : value == null ? 'unavailable' : source?.status === 'stale' ? 'stale' : source?.status === 'partial' ? 'partial' : source?.validationStatus === 'unvalidated' || source?.validationStatus === 'missing' ? 'unvalidated' : 'connected';
  return { ...reference, kind, value, status, sourceValue: source?.value ?? null, label: source?.label || reference.id, provenance: source?.provenance || 'Source indisponible', sourceDate: source?.sourceDate || null, validationStatus: source?.validationStatus || 'unknown', scenario: source?.scenario, year: source?.year, scope: source?.scope };
}

export function resolvePitchSlide(slide, deckId, context) {
  return { ...slide, resolvedReferences: getPitchReferences(slide, deckId).map(reference => resolvePitchReference(reference, context)) };
}

export function createPitchSnapshot(deckId, slides, context, at = new Date().toISOString()) {
  return { id: crypto.randomUUID(), deckId, createdAt: at, slides: slides.map(slide => resolvePitchSlide(slide, deckId, context)) };
}
