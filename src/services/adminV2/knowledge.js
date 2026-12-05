import vision from '../../../docs/strategy/VISION_AND_POSITIONING.md?raw';
import personas from '../../../docs/strategy/PERSONAS_AND_JTBD.md?raw';
import assumptions from '../../../docs/strategy/ASSUMPTIONS_AND_VALIDATION.md?raw';
import decisions from '../../../docs/strategy/STRATEGIC_DECISIONS.md?raw';
import businessModel from '../../../docs/business/BUSINESS_MODEL.md?raw';
import goToMarket from '../../../docs/growth/GO_TO_MARKET.md?raw';
import marketing from '../../../docs/growth/MARKETING_AND_GROWTH.md?raw';
import team from '../../../docs/pitch-factory/EQUIPE.md?raw';
import impact from '../../../docs/pitch-factory/IMPACT-SOCIAL.md?raw';

const documents = {
  'docs/strategy/VISION_AND_POSITIONING.md': vision,
  'docs/strategy/PERSONAS_AND_JTBD.md': personas,
  'docs/strategy/ASSUMPTIONS_AND_VALIDATION.md': assumptions,
  'docs/strategy/STRATEGIC_DECISIONS.md': decisions,
  'docs/business/BUSINESS_MODEL.md': businessModel,
  'docs/growth/GO_TO_MARKET.md': goToMarket,
  'docs/growth/MARKETING_AND_GROWTH.md': marketing,
  'docs/pitch-factory/EQUIPE.md': team,
  'docs/pitch-factory/IMPACT-SOCIAL.md': impact,
};

const entries = [
  { id: 'identity.vuvio', label: 'Identité Vuvio', domain: 'identity', module: 'strategy', path: 'docs/strategy/VISION_AND_POSITIONING.md', heading: 'Proposition', validationStatus: 'declared', note: 'Identité éditoriale uniquement ; identité légale non documentée ici.' },
  { id: 'strategy.vision', label: 'Vision', domain: 'vision', module: 'strategy', path: 'docs/strategy/VISION_AND_POSITIONING.md', heading: 'Proposition', validationStatus: 'declared' },
  { id: 'strategy.mission', label: 'Mission', domain: 'mission', module: 'strategy', path: null, heading: null, validationStatus: 'missing', note: 'Aucune formulation canonique distincte de la vision.' },
  { id: 'strategy.valueProposition', label: 'Proposition de valeur', domain: 'valueProposition', module: 'strategy', path: 'docs/strategy/VISION_AND_POSITIONING.md', heading: 'Trois valeurs d\'usage', validationStatus: 'declared' },
  { id: 'strategy.wedge', label: 'Wedge initial', domain: 'wedge', module: 'strategy', path: 'docs/growth/GO_TO_MARKET.md', heading: 'Beachhead à tester', validationStatus: 'unvalidated', note: 'Trois terrains à comparer ; aucun secteur retenu définitivement.' },
  { id: 'strategy.positioning', label: 'Positionnement', domain: 'positioning', module: 'strategy', path: 'docs/strategy/VISION_AND_POSITIONING.md', heading: 'Différenciation recherchée', validationStatus: 'unvalidated', note: 'Différenciation revendiquée à éprouver par les usages.' },
  { id: 'team.founders', label: 'Équipe fondatrice', domain: 'team', module: 'strategy', path: 'docs/pitch-factory/EQUIPE.md', heading: null, validationStatus: 'unvalidated', note: 'Brouillon à valider par les fondateurs.' },
  { id: 'capital.structure', label: 'Capital', domain: 'capital', module: 'funding', path: null, heading: null, validationStatus: 'missing', note: 'Aucune table de capital validée identifiée.' },
  { id: 'market.personas', label: 'Marché et personas', domain: 'market', module: 'market', path: 'docs/strategy/PERSONAS_AND_JTBD.md', heading: null, validationStatus: 'unvalidated', note: 'Personas et besoins hypothétiques ; aucun dimensionnement marché validé.' },
  { id: 'market.jtbd', label: 'Jobs to Be Done', domain: 'jtbd', module: 'market', path: 'docs/strategy/PERSONAS_AND_JTBD.md', heading: null, validationStatus: 'unvalidated', note: 'Formulations hypothétiques à confronter aux entretiens.' },
  { id: 'market.sizing', label: 'Dimensionnement du marché', domain: 'market', module: 'market', path: null, heading: null, validationStatus: 'missing', note: 'Calcul bottom-up et sources primaires manquants.' },
  { id: 'market.competition', label: 'Concurrence', domain: 'competition', module: 'market', path: 'docs/strategy/VISION_AND_POSITIONING.md', heading: 'Différenciation recherchée', validationStatus: 'unvalidated', note: 'Comparaison de positionnement uniquement ; étude concurrentielle complète non identifiée.' },
  { id: 'business.model', label: 'Business Model', domain: 'businessModel', module: 'business', path: 'docs/business/BUSINESS_MODEL.md', heading: 'Principe', validationStatus: 'declared', note: 'Orientation stratégique, pas revenus démontrés.' },
  { id: 'funding.request', label: 'Financement recherché', domain: 'funding', module: 'funding', path: null, heading: null, validationStatus: 'missing', note: 'Montant et emploi des fonds à valider ; ne pas reprendre un montant de deck.' },
  { id: 'roadmap.pilot', label: 'Roadmap pilote', domain: 'roadmap', module: 'strategy', path: 'docs/growth/GO_TO_MARKET.md', heading: 'Séquence de lancement pilote', validationStatus: 'declared', note: 'Séquence envisagée, pas engagement calendaire.' },
  { id: 'growth.acquisition', label: 'Acquisition', domain: 'acquisition', module: 'strategy', path: 'docs/growth/GO_TO_MARKET.md', heading: 'Séquence de lancement pilote', validationStatus: 'unvalidated', note: 'Plan de test, pas campagne effectivement lancée.' },
  { id: 'growth.partnerships', label: 'Partenariats', domain: 'partnerships', module: 'strategy', path: 'docs/growth/MARKETING_AND_GROWTH.md', heading: 'Canaux envisagés', validationStatus: 'unvalidated', note: 'Pistes à tester ; aucun partenariat signé établi par cette source.' },
  { id: 'strategy.objectives', label: 'Objectifs', domain: 'objectives', module: 'strategy', path: 'docs/growth/GO_TO_MARKET.md', heading: 'Métriques pilote', validationStatus: 'unvalidated', note: 'Mesures proposées ; cibles chiffrées validées non identifiées.' },
  { id: 'impact.theory', label: 'Impact social', domain: 'impact', module: 'strategy', path: 'docs/pitch-factory/IMPACT-SOCIAL.md', heading: 'Section 1 — Théorie du changement', validationStatus: 'unvalidated', note: 'Design d’impact ; résultats non prouvés.' },
  { id: 'impact.sdg', label: 'ODD', domain: 'sdg', module: 'strategy', path: 'docs/pitch-factory/IMPACT-SOCIAL.md', heading: 'Section 3 — Connexion aux ODD', validationStatus: 'unvalidated', note: 'Correspondances conceptuelles, aucune certification.' },
  { id: 'strategy.assumptions', label: 'Hypothèses', domain: 'assumptions', module: 'hypotheses', path: 'docs/strategy/ASSUMPTIONS_AND_VALIDATION.md', heading: null, validationStatus: 'unvalidated', note: 'Registre des tests à mener ; aucune preuve automatique.' },
  { id: 'strategy.decisions', label: 'Décisions', domain: 'decisions', module: 'decisions', path: 'docs/strategy/STRATEGIC_DECISIONS.md', heading: null, validationStatus: 'declared', note: 'Orientations décidées et questions ouvertes ; implantation produit à vérifier séparément.' },
];

const months = { janvier: 1, février: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, août: 8, septembre: 9, octobre: 10, novembre: 11, décembre: 12 };

function sourceDate(text) {
  const iso = text.match(/^Créé le\s*:\s*(\d{4}-\d{2}-\d{2})/m)?.[1];
  if (iso) return iso;
  const french = text.slice(0, 350).match(/(?:mise à jour|état au|backlog de tests au)\s*:?\s*(\d{1,2})\s+(\p{L}+)\s+(\d{4})/iu);
  if (!french || !months[french[2].toLowerCase()]) return null;
  return `${french[3]}-${String(months[french[2].toLowerCase()]).padStart(2, '0')}-${french[1].padStart(2, '0')}`;
}

function section(text, heading) {
  if (!heading) return text;
  const lines = text.split('\n');
  const start = lines.findIndex(line => /^#{2,6}\s/.test(line) && line.replace(/^#{2,6}\s+/, '').trim() === heading);
  if (start < 0) return null;
  const level = lines[start].match(/^#+/)[0].length;
  const end = lines.findIndex((line, index) => index > start && new RegExp(`^#{1,${level}}\\s`).test(line));
  return lines.slice(start, end < 0 ? undefined : end).join('\n').trim();
}

export function getStrategicRecord(id) {
  const entry = entries.find(item => item.id === id);
  if (!entry) return null;
  const text = entry.path ? documents[entry.path] : null;
  const content = text ? section(text, entry.heading) : null;
  return {
    ...entry,
    content,
    provenance: entry.path ? { adapter: 'markdown', path: entry.path, heading: entry.heading, sourceStatus: text?.match(/^Status:\s*(.+)$/m)?.[1] || null } : null,
    scope: 'Vuvio · stratégie interne',
    consumers: entry.module === 'market' ? ['Étude de marché', 'Stratégie'] : entry.module === 'hypotheses' ? ['Hypothèses', 'Expérimentations'] : entry.module === 'decisions' ? ['Décisions', 'Roadmap'] : entry.module === 'business' ? ['Business Plan', 'Financement'] : entry.module === 'funding' ? ['Financement', 'Investisseurs'] : ['Stratégie'],
    relatedDocuments: entry.path ? [entry.path] : [],
    sourceDate: text ? sourceDate(text) : null,
    observedAt: new Date().toISOString(),
    validationStatus: !content && entry.path ? 'missing' : entry.validationStatus,
  };
}

export function listStrategicRecords(module = null) {
  return entries.filter(entry => !module || entry.module === module).map(entry => getStrategicRecord(entry.id));
}

export function getValidatedStrategicContent(id) {
  const record = getStrategicRecord(id);
  return record?.validationStatus === 'validated' ? record : null;
}
