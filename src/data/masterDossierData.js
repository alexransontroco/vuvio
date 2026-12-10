// Master Dossier V2 — Data (public shell)
// Generated: 2026-12-08 | Branch: feat/master-dossier-v2
// Source: docs/master-dossier/ + market research + PDF original (Novembre 2026)
//
// SECURITY NOTE: Sensitive narrative content (headline, summary, content fields for all chapters,
// plus TRACTION, PROGRAMS, BUDGET exports) has been moved to Firestore (adminWorkspaceRecords
// collection, kind: 'dossierChapter'). It is served via authenticated Cloud Functions only.
// This file retains only public structural data (stats, features, comparison tables, team,
// risks, roadmap, revenueItems, odds) plus boolean flags for special chapters.
// To seed Firestore: node scripts/seed-dossier-firestore.mjs

export const LABEL_CONFIG = {
  VERIFIED:    { color: '#00E5A0', bg: 'rgba(0,229,160,0.12)',   label: 'Vérifié',           short: 'VER', desc: 'Confirmé par source externe publiée' },
  LIVE:        { color: '#22dbe6', bg: 'rgba(34,219,230,0.12)',  label: 'En production',     short: 'PRD', desc: 'En ligne sur vuvio.app' },
  DEVELOPMENT: { color: '#8B9FFF', bg: 'rgba(139,159,255,0.12)', label: 'En développement', short: 'DEV', desc: 'Code existant, non public' },
  EXPERIMENTAL:{ color: '#a876ef', bg: 'rgba(168,118,239,0.12)', label: 'Expérimental',      short: 'EXP', desc: 'Prototype interne, non destiné à la production' },
  HYPOTHESIS:  { color: '#FFD700', bg: 'rgba(255,215,0,0.12)',   label: 'Hypothèse',         short: 'HYP', desc: 'Hypothèse logique, non testée' },
  FORECAST:    { color: '#FF9500', bg: 'rgba(255,149,0,0.12)',   label: 'Projection',        short: 'PRJ', desc: 'Projection financière ou marché' },
  MISSING:     { color: '#FF6B6B', bg: 'rgba(255,107,107,0.12)', label: 'Manquant',          short: '!',   desc: 'Information nécessaire mais absente' },
};

export const VERSIONS = [
  { id: 'master',       label: 'Master Dossier',     desc: '36 chapitres · référence complète',           color: '#22dbe6' },
  { id: 'executive',    label: 'Executive Dossier',  desc: '12 chapitres · synthèse décisionnelle',        color: '#00E5A0' },
  { id: 'incubateurs',  label: 'Dossier Incubateurs', desc: '20 chapitres · impact social + INCO focus',   color: '#a876ef' },
  { id: 'investisseurs', label: 'Dossier Investisseurs', desc: '22 chapitres · marché + finances + tech',  color: '#FF9500' },
];

// Chapters included per version
export const VERSION_CHAPTERS = {
  executive:    ['CH-01','CH-04','CH-05','CH-06','CH-08','CH-09','CH-11','CH-23','CH-24','CH-29','CH-31','CH-35'],
  incubateurs:  ['CH-01','CH-03','CH-04','CH-05','CH-06','CH-07','CH-08','CH-09','CH-11','CH-14','CH-15','CH-16','CH-21','CH-22','CH-23','CH-26','CH-27','CH-29','CH-31','CH-36'],
  investisseurs:['CH-01','CH-02','CH-04','CH-05','CH-08','CH-09','CH-11','CH-17','CH-18','CH-19','CH-20','CH-23','CH-24','CH-25','CH-26','CH-29','CH-30','CH-31','CH-32','CH-33','CH-35','CH-36'],
};

export const SECTIONS = [
  { id: 'S1',  title: 'Ouverture',                 chapters: ['CH-01','CH-02','CH-03'] },
  { id: 'S2',  title: 'Problème & Opportunité',    chapters: ['CH-04','CH-05','CH-06','CH-07'] },
  { id: 'S3',  title: 'La Solution',               chapters: ['CH-08','CH-09','CH-10'] },
  { id: 'S4',  title: 'Le Produit',                chapters: ['CH-11','CH-12','CH-13'] },
  { id: 'S5',  title: 'Terrains de Lancement',     chapters: ['CH-14','CH-15','CH-16'] },
  { id: 'S6',  title: 'Marché',                    chapters: ['CH-17','CH-18','CH-19','CH-20'] },
  { id: 'S7',  title: 'Impact Social',             chapters: ['CH-21','CH-22'] },
  { id: 'S8',  title: 'Modèle Économique',         chapters: ['CH-23','CH-24','CH-25'] },
  { id: 'S9',  title: 'Go-to-Market',              chapters: ['CH-26','CH-27','CH-28'] },
  { id: 'S10', title: 'Traction & Validation',     chapters: ['CH-29','CH-30'] },
  { id: 'S11', title: 'Équipe & Technologie',      chapters: ['CH-31','CH-32'] },
  { id: 'S12', title: 'Financement & Risques',     chapters: ['CH-33','CH-34','CH-35','CH-36'] },
];

export const CHAPTERS = {
  'CH-01': {
    id: 'CH-01', section: 'S1', title: 'Couverture', label: 'LIVE',
    sources: ['PDF page 1'],
    gaps: null,
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-02': {
    id: 'CH-02', section: 'S1', title: 'Résumé exécutif', label: 'HYPOTHESIS',
    sources: ['PDF pages 2-13', 'docs/strategy/VISION_AND_POSITIONING.md'],
    gaps: 'Chiffre de traction absent → à compléter après export Firebase',
    versions: ['master','investisseurs'],
  },
  'CH-03': {
    id: 'CH-03', section: 'S1', title: 'Storytelling du fondateur', label: 'MISSING',
    sources: ['docs/pitch-factory/EQUIPE.md (draft)'],
    gaps: 'Bloqué — biographie détaillée non fournie par les fondateurs (D01)',
    versions: ['master','incubateurs'],
  },

  'CH-04': {
    id: 'CH-04', section: 'S2', title: 'Problème côté spectateur', label: 'HYPOTHESIS',
    sources: ['docs/strategy/VISION_AND_POSITIONING.md', 'docs/strategy/PERSONAS_AND_JTBD.md', 'PDF page 3'],
    gaps: 'Pas d\'entretiens utilisateurs documentés — HYPOTHESIS',
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-05': {
    id: 'CH-05', section: 'S2', title: 'Problème côté créateur', label: 'HYPOTHESIS',
    sources: ['docs/growth/CREATOR_ACQUISITION.md', 'docs/strategy/PERSONAS_AND_JTBD.md', 'PDF page 3'],
    gaps: 'Validation terrain absente — pas d\'entretiens créateurs documentés',
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-06': {
    id: 'CH-06', section: 'S2', title: 'Problème filières & territoires', label: 'VERIFIED',
    stats: [
      { value: '50,1 %', label: 'projets de recrutement difficiles en France (2025)', source: 'France Travail, BMO 2025' },
      { value: '82 %', label: 'pour les couvreurs spécifiquement', source: 'France Travail, BMO 2025' },
      { value: '1,52 M', label: 'entreprises artisanales actives en France', source: 'ISM–MAAF, baromètre jan 2024' },
    ],
    sources: ['France Travail, enquête BMO 2025', 'ISM–MAAF jan 2024', 'PDF page 3'],
    gaps: null,
    versions: ['master','incubateurs'],
  },
  'CH-07': {
    id: 'CH-07', section: 'S2', title: 'Why Now ?', label: 'HYPOTHESIS',
    sources: ['docs/strategy/VISION_AND_POSITIONING.md'],
    gaps: 'Sources externes manquantes sur fatigue des réseaux et croissance IA — HYPOTHESIS non prouvée (H02)',
    versions: ['master','investisseurs'],
  },

  'CH-08': {
    id: 'CH-08', section: 'S3', title: 'La solution Vuvio', label: 'LIVE',
    sources: ['PDF pages 2 et 4', 'docs/strategy/VISION_AND_POSITIONING.md'],
    gaps: null,
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-09': {
    id: 'CH-09', section: 'S3', title: 'Proposition de valeur', label: 'LIVE',
    sources: ['docs/strategy/VISION_AND_POSITIONING.md', 'PDF page 2'],
    gaps: null,
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-10': {
    id: 'CH-10', section: 'S3', title: 'Innovation différenciante', label: 'LIVE',
    comparison: [
      { actor: 'TikTok / Instagram', pov: false, activity: false, globe: false, noAccount: false },
      { actor: 'Twitch', pov: false, activity: 'partiel', globe: false, noAccount: false },
      { actor: 'YouTube Live', pov: false, activity: false, globe: false, noAccount: false },
      { actor: 'Periscope †', pov: false, activity: false, globe: true, noAccount: false },
      { actor: 'Heygo †', pov: 'partiel', activity: 'partiel', globe: false, noAccount: false },
      { actor: 'Vuvio', pov: true, activity: true, globe: true, noAccount: true },
    ],
    sources: ['PDF page 8', 'docs/strategy/VISION_AND_POSITIONING.md'],
    gaps: 'Avec.TV et Nearcast non analysés — tableau potentiellement incomplet',
    versions: ['master','investisseurs'],
  },

  'CH-11': {
    id: 'CH-11', section: 'S4', title: 'Trois surfaces (Watch / Globe / Explore)', label: 'LIVE',
    features: [
      { name: 'Watch', status: 'LIVE', desc: 'Swipe entre lives POV, immersion directe' },
      { name: 'Globe', status: 'LIVE', desc: 'Lives placés sur la carte du monde, zoom ville/pays' },
      { name: 'Explore', status: 'LIVE', desc: 'Découverte par activité, centres d\'intérêt, proximité' },
      { name: 'Start Live (WHIP)', status: 'LIVE', desc: 'Lancer un live depuis un téléphone' },
      { name: 'Profils créateurs + Suivi', status: 'LIVE', desc: 'Suivre, centres d\'intérêt, lives à venir' },
      { name: 'Sac à dos (équipement + affiliation)', status: 'LIVE', desc: 'Matériel réel + liens Amazon/Awin' },
      { name: 'Replay + Recap', status: 'LIVE', desc: 'Revoir le live après diffusion' },
      { name: 'Live Q&A', status: 'LIVE', desc: 'Questions spectateurs, réponses streamer' },
      { name: 'Partage (share sheet + watermark)', status: 'LIVE', desc: 'Partage natif avec watermark' },
      { name: 'Upcoming Lives', status: 'LIVE', desc: 'Programmer à l\'avance, reminder' },
      { name: 'Remind Me', status: 'DEVELOPMENT', desc: 'Enregistrement localStorage — pas de notification réelle' },
      { name: 'Multistream Instagram', status: 'DEVELOPMENT', desc: 'Validé en dev local uniquement' },
      { name: 'Workshops', status: 'EXPERIMENTAL', desc: 'Feature flag, non public' },
    ],
    sources: ['docs/ops/admin-audit/ADMIN.md', 'PDF page 5'],
    gaps: 'Chemin WHIP→HLS à revalider sur appareil réel avant démo (C10)',
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-12': {
    id: 'CH-12', section: 'S4', title: 'Features & roadmap produit', label: 'LIVE',
    sources: ['docs/analytics/first-creator-acquisition-mvp.md', 'PDF page 10'],
    gaps: null,
    versions: ['master'],
  },
  'CH-13': {
    id: 'CH-13', section: 'S4', title: 'Parcours utilisateur', label: 'LIVE',
    sources: ['PDF page 5'],
    gaps: null,
    versions: ['master'],
  },

  'CH-14': {
    id: 'CH-14', section: 'S5', title: 'Terrain A — Outdoor & aventure', label: 'HYPOTHESIS',
    sources: ['PDF page 6', 'docs/growth/GO_TO_MARKET.md'],
    gaps: 'Payeurs identifiés mais aucun contrat signé — HYPOTHESIS',
    versions: ['master','incubateurs'],
  },
  'CH-15': {
    id: 'CH-15', section: 'S5', title: 'Terrain B — Métiers & savoir-faire', label: 'HYPOTHESIS',
    stats: [
      { value: '50,1 %', label: 'recrutements difficiles en France (2025)', source: 'France Travail BMO 2025' },
      { value: '2,43 M', label: 'projets de recrutement en France (2025)', source: 'France Travail BMO 2025' },
    ],
    sources: ['PDF page 6', 'France Travail BMO 2025'],
    gaps: 'Payeurs identifiés mais aucun contrat signé — HYPOTHESIS',
    versions: ['master','incubateurs'],
  },
  'CH-16': {
    id: 'CH-16', section: 'S5', title: 'Terrain C — Territoires & tourisme', label: 'HYPOTHESIS',
    sources: ['PDF page 6'],
    gaps: 'Payeurs identifiés mais aucun contrat signé — HYPOTHESIS',
    versions: ['master','incubateurs'],
  },

  'CH-17': {
    id: 'CH-17', section: 'S6', title: 'Contexte marché live', label: 'VERIFIED',
    stats: [
      { value: '36,4 Md', label: 'heures de live regardées en 2025 (monde)', source: 'Stream Hatchet, rapport annuel 2025' },
      { value: '+6 %', label: 'hausse sur un an — plus haut niveau depuis 2021', source: 'Stream Hatchet 2025' },
      { value: '250 Md$', label: 'creator economy en 2023', source: 'Goldman Sachs, avril 2023' },
      { value: '480 Md$', label: 'creator economy projetés en 2027', source: 'Goldman Sachs, avril 2023' },
      { value: '50 M', label: 'créateurs dans le monde', source: 'Goldman Sachs 2023' },
    ],
    sources: ['Stream Hatchet 2025', 'Goldman Sachs avril 2023', 'PDF page 7'],
    gaps: null,
    versions: ['master','investisseurs'],
  },
  'CH-18': {
    id: 'CH-18', section: 'S6', title: 'Marché métiers & savoir-faire', label: 'VERIFIED',
    stats: [
      { value: '2,43 M', label: 'projets de recrutement en France en 2025', source: 'France Travail, BMO 2025' },
      { value: '1/2', label: 'jugés difficiles — jusqu\'à 82% pour les couvreurs', source: 'France Travail, BMO 2025' },
      { value: '1,52 M', label: 'entreprises artisanales actives en France', source: 'ISM–MAAF, baromètre jan 2024' },
      { value: '51 %', label: 'des utilisateurs français de réseaux sociaux regardent du live', source: 'Arcep–Arcom 2025' },
    ],
    sources: ['France Travail BMO 2025', 'ISM–MAAF jan 2024', 'Arcep–Arcom 2025'],
    gaps: null,
    versions: ['master','incubateurs','investisseurs'],
  },
  'CH-19': {
    id: 'CH-19', section: 'S6', title: 'TAM / SAM / SOM', label: 'MISSING',
    sources: ['docs/strategy/MARKET_SIZING.md (cadre)', 'PDF page 7 note de bas de page'],
    gaps: 'Bloquant pour pitch investisseurs — calcul bottom-up requis avec données INSEE + Statista',
    versions: ['master','investisseurs'],
  },
  'CH-20': {
    id: 'CH-20', section: 'S6', title: 'Analyse concurrentielle', label: 'HYPOTHESIS',
    sources: ['PDF page 8', 'Wikipedia (Periscope)', 'Skift (Heygo)', 'docs/business/COMPETITIVE_ANALYSIS.md'],
    gaps: 'Avec.TV et Nearcast non analysés — tableau potentiellement incomplet',
    versions: ['master','investisseurs'],
  },

  'CH-21': {
    id: 'CH-21', section: 'S7', title: 'Théorie du changement', label: 'HYPOTHESIS',
    sources: ['docs/pitch-factory/IMPACT-SOCIAL.md'],
    gaps: 'Draft à valider par les fondateurs avant tout pitch INCO',
    versions: ['master','incubateurs'],
  },
  'CH-22': {
    id: 'CH-22', section: 'S7', title: 'Bénéficiaires & ODD', label: 'HYPOTHESIS',
    odds: [
      { num: '4', title: 'Éducation de qualité', targets: '4.4 et 4.7', desc: 'Observation directe des professionnels — format d\'apprentissage informel que l\'école ne couvre pas' },
      { num: '8', title: 'Travail décent', targets: '8.3 et 8.9', desc: 'Canal de visibilité gratuit pour les micro-entrepreneurs, tourisme local durable' },
      { num: '10', title: 'Inégalités réduites', targets: '10.2 et 10.3', desc: 'Accès sans compte, format POV, Globe non-algorithmique — réduction des barrières structurelles' },
    ],
    sources: ['docs/pitch-factory/IMPACT-SOCIAL.md'],
    gaps: 'Connexions justifiées, impact non mesuré — validation fondateurs requise',
    versions: ['master','incubateurs'],
  },

  'CH-23': {
    id: 'CH-23', section: 'S8', title: 'Le modèle "sac à dos"', label: 'LIVE',
    sources: ['PDF page 9', 'docs/business/BUSINESS_MODEL.md'],
    gaps: 'Taux de conversion, commissions réels : MISSING — aucune transaction enregistrée',
    versions: ['master','executive','investisseurs'],
  },
  'CH-24': {
    id: 'CH-24', section: 'S8', title: 'Sources de revenus et timing', label: 'HYPOTHESIS',
    revenueItems: [
      { label: 'Affiliation sac à dos', payer: 'Amazon PA API, Awin', timing: 'Dès le pilote', label2: 'LIVE' },
      { label: 'Marques & équipementiers', payer: 'Marques outdoor, caméras', timing: 'Pilote → 12 mois', label2: 'HYPOTHESIS' },
      { label: 'Filières & formation', payer: 'Chambres de métiers, CFA', timing: 'Pilote → 12 mois', label2: 'HYPOTHESIS' },
      { label: 'Territoires', payer: 'Offices de tourisme', timing: 'Pilote → 12 mois', label2: 'HYPOTHESIS' },
      { label: 'Outils créateurs (SaaS)', payer: 'Créateurs réguliers', timing: 'Au-delà 12 mois', label2: 'FORECAST' },
      { label: 'Workshops', payer: 'Animateurs + participants', timing: 'Au-delà 18 mois', label2: 'FORECAST' },
    ],
    sources: ['PDF page 9', 'docs/business/BUSINESS_MODEL.md'],
    gaps: 'Aucun revenu enregistré à ce jour',
    versions: ['master','investisseurs'],
  },
  'CH-25': {
    id: 'CH-25', section: 'S8', title: 'Unit economics', label: 'MISSING',
    sources: ['docs/business/UNIT_ECONOMICS.md'],
    gaps: 'Toutes les valeurs sont à remplir après le pilote',
    versions: ['master','investisseurs'],
  },

  'CH-26': {
    id: 'CH-26', section: 'S9', title: 'Stratégie cold start', label: 'HYPOTHESIS',
    sources: ['PDF page 11', 'docs/growth/GO_TO_MARKET.md'],
    gaps: 'Stratégie définie, non exécutée — HYPOTHESIS',
    versions: ['master','incubateurs','investisseurs'],
  },
  'CH-27': {
    id: 'CH-27', section: 'S9', title: 'Acquisition créateurs', label: 'MISSING',
    sources: ['docs/growth/CREATOR_ACQUISITION.md'],
    gaps: 'Contacts réels à exporter depuis Admin Creator Pilots (D08) — collection vide',
    versions: ['master','incubateurs','investisseurs'],
  },
  'CH-28': {
    id: 'CH-28', section: 'S9', title: 'Acquisition spectateurs', label: 'HYPOTHESIS',
    sources: ['docs/growth/MARKETING_AND_GROWTH.md', 'docs/growth/GO_TO_MARKET.md'],
    gaps: 'Tous les canaux sont hypothétiques — pas de données d\'acquisition',
    versions: ['master'],
  },

  'CH-29': {
    id: 'CH-29', section: 'S10', title: 'Traction réelle', label: 'LIVE',
    tractionData: true,
    sources: ['Firestore (extraction 2026-12-08T02:16 UTC)', 'PDF page 10'],
    gaps: 'Pas de créateurs pilotes confirmés. Pas de données d\'engagement vidéo (viewer-minutes non collectés). Comptes de test non exclus.',
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-30': {
    id: 'CH-30', section: 'S10', title: 'Plan de validation — Hypothèses H01–H10', label: 'HYPOTHESIS',
    sources: ['docs/strategy/ASSUMPTIONS_AND_VALIDATION.md'],
    gaps: null,
    versions: ['master','investisseurs'],
  },

  'CH-31': {
    id: 'CH-31', section: 'S11', title: 'L\'équipe', label: 'LIVE',
    team: [
      {
        name: 'Alexandre Ranson',
        role: 'Cofondateur · Produit & Technologie',
        bio: 'Formation en informatique et génie logiciel. Parcours dans la musique et la production, notamment à New York. Porte le produit et son développement technique : architecture, diffusion live, expérience utilisateur.',
        skills: ['Produit', 'Développement', 'Vidéo live', 'UX', 'Production audio-vidéo'],
        missing: 'Expérience internationale (pays, durée), projets musicaux (labels, artistes)',
      },
      {
        name: 'Cécilia Ranson',
        role: 'Cofondatrice · Marketing, Stratégie & Partenariats',
        bio: 'Expérience en marketing, stratégie et développement de marché, notamment chez leboncoin. Sur Vuvio : positionnement, partenariats avec marques, filières et territoires, communauté de créateurs.',
        skills: ['Marketing', 'Stratégie', 'Partenariats', 'Communauté'],
        missing: 'Formation, % temps dédié à Vuvio',
      },
    ],
    sources: ['PDF page 12', 'docs/pitch-factory/EQUIPE.md'],
    gaps: 'Biographies complètes non validées — D01. Photos disponibles dans le PDF page 12.',
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-32': {
    id: 'CH-32', section: 'S11', title: 'Technologie', label: 'LIVE',
    sources: ['docs/streaming/', 'docs/ops/admin-audit/ADMIN.md'],
    gaps: 'Chemin WHIP→HLS à revalider sur appareil réel (C10)',
    versions: ['master','investisseurs'],
  },

  'CH-33': {
    id: 'CH-33', section: 'S12', title: 'Risques et mitigation', label: 'HYPOTHESIS',
    risks: [
      { risk: 'Un live peut être creux', mitigation: 'Formats préparés avec le créateur, lives courts, replay des temps forts' },
      { risk: 'Réseau faible en extérieur', mitigation: 'Qualité adaptative, enregistrement local, replay différé' },
      { risk: 'Plateforme à deux faces (cold start)', mitigation: 'Créateurs recrutés avant l\'ouverture publique ; lives programmés à l\'avance' },
      { risk: 'Droit à l\'image & RGPD', mitigation: 'Charte de tournage, consentement des personnes filmées, floutage' },
      { risk: 'Modération du direct (DSA)', mitigation: 'Signalement, coupure de live, modération humaine pendant le pilote' },
      { risk: 'Sécurité du créateur', mitigation: 'Aucune interaction exigée pendant l\'effort ; charte pour les activités à risque' },
    ],
    sources: ['PDF page 11'],
    gaps: null,
    versions: ['master','incubateurs'],
  },
  'CH-34': {
    id: 'CH-34', section: 'S12', title: 'Feuille de route — 18 mois', label: 'FORECAST',
    roadmap: [
      { phase: '0–6 mois', title: 'Territoire pilote', items: ['1 région (montagne + savoir-faire + tourisme)', 'Première cohorte de créateurs recrutés et accompagnés', 'Lives programmés chaque semaine'] },
      { phase: '6–12 mois', title: 'Premiers revenus', items: ['Affiliation active sur le sac à dos', '1 partenaire par terrain : marque + filière + office de tourisme', 'Replay & Recap en production'] },
      { phase: '12–18 mois', title: 'Étendre', items: ['Nouveaux thèmes (lifestyle, mode, événements)', 'Outils pour les créateurs réguliers', 'Préparation d\'une levée de fonds'] },
    ],
    sources: ['PDF page 11', 'docs/strategy/STRATEGIC_DECISIONS.md'],
    gaps: null,
    versions: ['master','incubateurs','investisseurs'],
  },
  'CH-35': {
    id: 'CH-35', section: 'S12', title: 'Besoin de financement', label: 'HYPOTHESIS',
    budgetData: true,
    sources: ['pitch3.html', 'docs/pitch-factory/PITCH-FRENCH-TECH-STORYBOARD.md'],
    gaps: 'Rémunération fondateurs incluse ou non ? — D09 bloquant',
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-36': {
    id: 'CH-36', section: 'S12', title: 'Ce que nous cherchons', label: 'MISSING',
    programs: true,
    sources: ['PDF page 13'],
    gaps: 'Statut exact de chaque accompagnement à confirmer — D04',
    versions: ['master','incubateurs','investisseurs'],
  },
};

export function getChaptersForVersion(versionId) {
  if (versionId === 'master') return Object.keys(CHAPTERS);
  return VERSION_CHAPTERS[versionId] || Object.keys(CHAPTERS);
}

export function getCompletionStats() {
  const all = Object.values(CHAPTERS);
  const byLabel = {};
  all.forEach(ch => { byLabel[ch.label] = (byLabel[ch.label] || 0) + 1; });
  const complete = all.filter(ch => ch.label !== 'MISSING').length;
  return { total: all.length, complete, byLabel };
}
