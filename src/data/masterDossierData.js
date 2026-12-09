// Master Dossier V2 — Data
// Generated: 2026-12-08 | Branch: feat/master-dossier-v2
// Source: docs/master-dossier/ + market research + PDF original (Novembre 2026)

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

// Real traction data — extracted from Firestore 2026-12-08T02:16 UTC
// Env: Production only unless noted. NOT deduplication-guaranteed.
export const TRACTION = {
  extractedAt: '2026-12-08T02:16:00Z',
  period: { start: '2026-10-04', end: '2026-12-08' },
  note: 'Données production uniquement. Les comptes de test ne sont pas exclus. Conversion visiteur→inscription non calculable.',
  sessions:         { prod: 391, dev: 408 },
  uniqueVisitors:   { prod: 143, dev: 208, note: 'anonymousId distincts, pas des personnes uniques garanties' },
  signupEvents:     { prod: 9, dev: 14, note: 'événements sign_up Firebase, pas comptes validés' },
  usersFirestore:   { count: 64, note: 'documents Firestore users, comptes de test inclus' },
  activeLives:      { count: 44, note: 'documents présents, pas le total historique des lives complétés' },
  waitlist:         { count: 4, note: 'e-mails actifs, pas le total historique' },
  creatorStats:     { count: 4, note: 'documents statistiques, pas créateurs confirmés actifs' },
  pilotsConfirmed:  { count: 0, note: 'collection Firestore pilots vide au 2026-12-08' },
  eventRegistrations: { count: 0, note: 'collection eventRegistrations vide' },
  geography: { FR: 245, US: 28, IN: 9, CA: 3, other: 13, unset: 53, total: 351, note: 'profils visitorActivity, tous environnements' },
  acquisition: { direct: 319, google: 45, internal: 11, linkedin: 6, referral: 4, facebook: 3, instagram: 2, other: 1 },
};

export const PROGRAMS = [
  { name: 'La Prépa French Tech Grand Paris', status: 'selected', emoji: '✅', since: '2026-11-16', note: 'Sélectionné, en cours' },
  { name: 'INCO Émergence', status: 'jury', emoji: '⏳', since: null, juryDate: '2026-12-11', note: 'Jury les 11-12 décembre 2026' },
  { name: 'Builder Factory', status: 'unknown', emoji: '❓', since: null, note: 'Statut non confirmé' },
];

export const BUDGET = {
  total: 75000,
  currency: 'EUR',
  note: 'Estimation, non validée avec un comptable. Source : pitch3.html. Le PDF officiel indique "montant à établir avec l\'incubateur".',
  items: [
    { label: 'Creator Pilot Acquisition', pct: 25, amount: 18750 },
    { label: 'Développement produit', pct: 30, amount: 22500 },
    { label: 'Infrastructure technique', pct: 15, amount: 11250 },
    { label: 'Marketing & communication', pct: 20, amount: 15000 },
    { label: 'Juridique & administratif', pct: 10, amount: 7500 },
  ],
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
    headline: 'Le monde, vu de l\'intérieur.',
    summary: 'Vuvio est une plateforme de live en vue subjective. On y regarde une activité à travers les yeux de celui qui la pratique, au moment où il la pratique.',
    content: 'Vuvio est la plateforme du **live à la première personne**. On n\'y entre pas par un compte à suivre, mais par une activité ou un lieu sur la carte, et on la vit à travers les yeux de celui qui la pratique.\n\nURL : vuvio.app · MVP en ligne · mobile et ordinateur\n\nDossier incubateurs & investisseurs · Novembre 2026',
    sources: ['PDF page 1'],
    gaps: null,
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-02': {
    id: 'CH-02', section: 'S1', title: 'Résumé exécutif', label: 'HYPOTHESIS',
    headline: 'Le problème / La solution / L\'opportunité / La demande',
    summary: 'Synthèse en 4 lignes pour entrer dans le dossier.',
    content: '**Le problème** : La vidéo en ligne montre le résultat. Rarement le geste. Les plateformes actuelles organisent la découverte autour des comptes, pas des activités.\n\n**La solution** : Vuvio est la première plateforme organisée autour de l\'activité et du lieu, avec un live en vue subjective. On entre par "escalade" ou "cuisine", pas par un profil.\n\n**L\'opportunité** : 36,4 Md heures de live regardées en 2025. 1,52 M entreprises artisanales en France. Creator economy : 250 Md$ en 2023.\n\n**Ce que nous demandons** : Un incubateur pour structurer, un financement pour lancer le pilote.',
    sources: ['PDF pages 2-13', 'docs/strategy/VISION_AND_POSITIONING.md'],
    gaps: 'Chiffre de traction absent → à compléter après export Firebase',
    versions: ['master','investisseurs'],
  },
  'CH-03': {
    id: 'CH-03', section: 'S1', title: 'Storytelling du fondateur', label: 'MISSING',
    headline: 'De l\'international et de la musique à Vuvio.',
    summary: 'Récit personnel d\'Alexandre : genèse, expérience, conviction.',
    content: 'Formation en informatique et génie logiciel. Parcours dans la musique et la production, notamment à New York. L\'idée de Vuvio naît de la conviction que les activités humaines méritent d\'être partagées telles qu\'elles sont vécues — pas mises en scène.\n\n**Informations manquantes** : Pays, durée, nature précise de l\'expérience internationale. Projets, artistes, labels dans la musique. Moment exact de la genèse de Vuvio.',
    sources: ['docs/pitch-factory/EQUIPE.md (draft)'],
    gaps: 'Bloqué — biographie détaillée non fournie par les fondateurs (D01)',
    versions: ['master','incubateurs'],
  },

  'CH-04': {
    id: 'CH-04', section: 'S2', title: 'Problème côté spectateur', label: 'HYPOTHESIS',
    headline: 'Pour voir un métier ou une pratique, il faut déjà savoir qui suivre.',
    summary: 'Les plateformes organisent la découverte autour des comptes. Impossible de trouver une activité sans connaître le créateur.',
    content: 'Les plateformes actuelles proposent des vidéos montées, choisies à partir des comptes qu\'on suit. Pour voir comment travaille un couvreur, ou à quoi ressemble une arête en haute montagne — en vrai et sans mise en scène — il faut déjà savoir qui suivre.\n\nLe contenu monté favorise l\'esthétique sur l\'authenticité. Le spectateur curieux n\'a pas de porte d\'entrée par l\'activité.',
    sources: ['docs/strategy/VISION_AND_POSITIONING.md', 'docs/strategy/PERSONAS_AND_JTBD.md', 'PDF page 3'],
    gaps: 'Pas d\'entretiens utilisateurs documentés — HYPOTHESIS',
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-05': {
    id: 'CH-05', section: 'S2', title: 'Problème côté créateur', label: 'HYPOTHESIS',
    headline: 'Les mains sont occupées. Le montage n\'est pas leur métier.',
    summary: 'Un guide, un artisan, un musicien en coulisses n\'a ni le temps de monter des vidéos ni d\'audience de départ.',
    content: 'Le live existant favorise ceux qui **parlent face caméra**, pas ceux qui **font quelque chose**.\n\nUne guide, un artisan, un musicien en coulisses ou une styliste avant un défilé n\'a ni le temps de monter des vidéos ni forcément d\'audience de départ.\n\nVuvio leur offre un format zéro production : lancer le live et continuer ce qu\'on fait.',
    sources: ['docs/growth/CREATOR_ACQUISITION.md', 'docs/strategy/PERSONAS_AND_JTBD.md', 'PDF page 3'],
    gaps: 'Validation terrain absente — pas d\'entretiens créateurs documentés',
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-06': {
    id: 'CH-06', section: 'S2', title: 'Problème filières & territoires', label: 'VERIFIED',
    headline: '50,1 % des projets de recrutement jugés difficiles en France.',
    summary: 'Les métiers manuels peinent à se montrer. Les territoires communiquent surtout avec des vidéos promotionnelles produites.',
    content: 'Les métiers manuels peinent à se montrer. Les territoires communiquent surtout avec des vidéos promotionnelles produites.\n\nVuvio offre un canal de visibilité authentique aux filières sous tension et aux territoires qui veulent montrer leur réalité plutôt que leur communication.',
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
    headline: 'Saturation du contenu IA. Montée de l\'authenticité. Démocratisation du POV.',
    summary: 'Trois tendances simultanées créent une fenêtre pour Vuvio.',
    content: '**1. Saturation des contenus montés / IA** : Les plateformes sont inondées de contenu IA ou ultra-produit. L\'audience cherche des expériences brutes et authentiques.\n\n**2. Montée des formats authentiques** : Vidéos POV, behind-the-scenes, documents de réalité — le format vrai gagne du terrain.\n\n**3. Démocratisation des caméras d\'action et lunettes connectées** : iPhone sur harnais, GoPro, Ray-Ban Meta et consœurs — le matériel pour filmer en POV devient accessible et tend à se généraliser.',
    sources: ['docs/strategy/VISION_AND_POSITIONING.md'],
    gaps: 'Sources externes manquantes sur fatigue des réseaux et croissance IA — HYPOTHESIS non prouvée (H02)',
    versions: ['master','investisseurs'],
  },

  'CH-08': {
    id: 'CH-08', section: 'S3', title: 'La solution Vuvio', label: 'LIVE',
    headline: 'Un live à la première personne, qu\'on trouve par l\'activité ou par la carte.',
    summary: 'Trois briques uniques combinées : Vue subjective + Entrée par activité + Globe.',
    content: 'Chaque brique existe ailleurs séparément. **Vuvio est construit autour de leur combinaison.**\n\n**1. Vue subjective** : On voit ce que voit le créateur — ses mains, son outil, le terrain, les imprévus. Un téléphone sur harnais, une caméra d\'action ou des lunettes connectées suffisent.\n\n**2. Entrée par l\'activité** : « Cuisine », « escalade », « coulisses de défilé » — on tombe sur ceux qui sont en direct maintenant, sans les connaître à l\'avance.\n\n**3. Le Globe** : Chaque live est placé sur une carte. On ouvre une vallée, une ville, un pays, et on voit ce qui s\'y passe à l\'instant.',
    sources: ['PDF pages 2 et 4', 'docs/strategy/VISION_AND_POSITIONING.md'],
    gaps: null,
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-09': {
    id: 'CH-09', section: 'S3', title: 'Proposition de valeur', label: 'LIVE',
    headline: 'Pour le spectateur : découvrir. Pour le créateur : partager sans devenir influenceur.',
    summary: 'Double proposition de valeur claire pour les deux côtés de la plateforme.',
    content: '**Pour le spectateur** : Découvrir des activités réelles en direct, sans savoir à l\'avance qui suit. Entrer par ce qu\'on veut voir, pas par un compte.\n\n**Pour le créateur** : Partager sans devenir influenceur. Lancer le live et continuer ce qu\'on fait. Pas de montage, pas de scénario, pas d\'audience préalable nécessaire.\n\n**Pour les filières & territoires** : Un canal de visibilité authentique, sans coûts de production, avec une audience qualifiée (intentionnelle, non algorithmique).',
    sources: ['docs/strategy/VISION_AND_POSITIONING.md', 'PDF page 2'],
    gaps: null,
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-10': {
    id: 'CH-10', section: 'S3', title: 'Innovation différenciante', label: 'LIVE',
    headline: 'Activité + Vue subjective + Géographie — chaque brique existe, leur combinaison est unique.',
    summary: 'Tableau de positionnement vs TikTok / Instagram / Twitch / YouTube Live.',
    content: 'Aucun concurrent actuel ne combine les trois briques de Vuvio.',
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
    headline: 'Trois portes d\'entrée, déjà en ligne.',
    summary: 'Watch, Globe et Explore sont opérationnels sur vuvio.app.',
    content: 'Le parcours spectateur : **Découvrir** → Explorer → Suivre → Revenir.',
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
    headline: 'Le produit fonctionne. Il reste à prouver l\'usage.',
    summary: 'État détaillé des features avec leur statut exact.',
    content: 'Toutes les features de base sont en production. Les features secondaires (Remind Me, multistream, workshops) sont en développement ou expérimentales.\n\n**À noter** : Workshops ne doit PAS être présenté comme en production à un jury.',
    sources: ['docs/analytics/first-creator-acquisition-mvp.md', 'PDF page 10'],
    gaps: null,
    versions: ['master'],
  },
  'CH-13': {
    id: 'CH-13', section: 'S4', title: 'Parcours utilisateur', label: 'LIVE',
    headline: 'Découvrir → Explorer → Suivre → Revenir',
    summary: 'Le parcours spectateur complet, de l\'entrée au retour.',
    content: '**Étape 1 — Découvrir** : Watch, Explore ou Globe\n\n**Étape 2 — Explorer** : L\'activité, puis la personne (pas l\'inverse)\n\n**Étape 3 — Suivre** : Un créateur ou un centre d\'intérêt\n\n**Étape 4 — Revenir** : Ses lives à venir, ses replays\n\nCe parcours est fondamental : on découvre la personne *après* avoir vu ce qu\'elle fait. Modèle inverse de TikTok ou Instagram.',
    sources: ['PDF page 5'],
    gaps: null,
    versions: ['master'],
  },

  'CH-14': {
    id: 'CH-14', section: 'S5', title: 'Terrain A — Outdoor & aventure', label: 'HYPOTHESIS',
    headline: 'Une course en montagne, une sortie VTT, un vol en parapente.',
    summary: 'Guides, moniteurs, sportifs. Payeurs : équipementiers et marques de caméras.',
    content: '**On y voit** : Course en montagne, sortie VTT, vol en parapente, ski de rando...\n\n**Diffusent** : Guides de haute montagne, moniteurs, sportifs amateurs et pro\n\n**Regardent** : Pratiquants, futurs pratiquants, curieux, familles\n\n**Paient** : Équipementiers (Salomon, Mammut, GoPro...) et marques de caméras d\'action — le matériel montré en usage réel pendant le live',
    sources: ['PDF page 6', 'docs/growth/GO_TO_MARKET.md'],
    gaps: 'Payeurs identifiés mais aucun contrat signé — HYPOTHESIS',
    versions: ['master','incubateurs'],
  },
  'CH-15': {
    id: 'CH-15', section: 'S5', title: 'Terrain B — Métiers & savoir-faire', label: 'HYPOTHESIS',
    headline: 'Un chef pendant le service, un menuisier, un couvreur sur le toit.',
    summary: 'Artisans, chefs, apprentis. Payeurs : filières, chambres de métiers, CFA.',
    content: '**On y voit** : Chef pendant le service, menuisier à l\'établi, couvreur sur le toit, luthier, tailleur de pierre...\n\n**Diffusent** : Artisans, chefs, apprentis, formateurs\n\n**Regardent** : Jeunes en orientation, personnes en reconversion, parents, curieux\n\n**Paient** : Filières professionnelles, chambres de métiers, CFA et écoles qui veulent montrer le métier réel pour le recrutement et l\'orientation',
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
    headline: 'Un marché, une randonnée, une cave, un concert local.',
    summary: 'Guides, producteurs, acteurs culturels locaux. Payeurs : offices de tourisme.',
    content: '**On y voit** : Marché local, randonnée, cave viticole, concert local, producteur dans ses champs...\n\n**Diffusent** : Guides locaux, producteurs, acteurs culturels\n\n**Regardent** : Voyageurs qui préparent un séjour, curieux, diaspora\n\n**Paient** : Offices de tourisme, agences d\'attractivité territoriale\n\n**Raison** : Sur le Globe, les trois terrains se renforcent — venu pour une course en montagne, on découvre l\'artisan de la même vallée.',
    sources: ['PDF page 6'],
    gaps: 'Payeurs identifiés mais aucun contrat signé — HYPOTHESIS',
    versions: ['master','incubateurs'],
  },

  'CH-17': {
    id: 'CH-17', section: 'S6', title: 'Contexte marché live', label: 'VERIFIED',
    headline: 'Un format qui progresse, des budgets déjà en place.',
    summary: 'Chiffres de marché vérifiés avec sources citées.',
    stats: [
      { value: '36,4 Md', label: 'heures de live regardées en 2025 (monde)', source: 'Stream Hatchet, rapport annuel 2025' },
      { value: '+6 %', label: 'hausse sur un an — plus haut niveau depuis 2021', source: 'Stream Hatchet 2025' },
      { value: '250 Md$', label: 'creator economy en 2023', source: 'Goldman Sachs, avril 2023' },
      { value: '480 Md$', label: 'creator economy projetés en 2027', source: 'Goldman Sachs, avril 2023' },
      { value: '50 M', label: 'créateurs dans le monde', source: 'Goldman Sachs 2023' },
    ],
    content: 'Les marques d\'équipement outdoor et de caméras d\'action rémunèrent déjà des créateurs pour montrer leur matériel en situation. Vuvio leur offre ce moment en direct, avec le lien produit à portée de main.',
    sources: ['Stream Hatchet 2025', 'Goldman Sachs avril 2023', 'PDF page 7'],
    gaps: null,
    versions: ['master','investisseurs'],
  },
  'CH-18': {
    id: 'CH-18', section: 'S6', title: 'Marché métiers & savoir-faire', label: 'VERIFIED',
    headline: '2,43 M projets de recrutement · 1,52 M entreprises artisanales.',
    summary: 'Le marché des filières sous tension est le plus concret et le mieux sourcé.',
    stats: [
      { value: '2,43 M', label: 'projets de recrutement en France en 2025', source: 'France Travail, BMO 2025' },
      { value: '1/2', label: 'jugés difficiles — jusqu\'à 82% pour les couvreurs', source: 'France Travail, BMO 2025' },
      { value: '1,52 M', label: 'entreprises artisanales actives en France', source: 'ISM–MAAF, baromètre jan 2024' },
      { value: '51 %', label: 'des utilisateurs français de réseaux sociaux regardent du live', source: 'Arcep–Arcom 2025' },
    ],
    content: 'Ce marché est le plus tangible pour Vuvio car il a un payeur identifié (filières, chambres de métiers, CFA) avec un besoin documenté par des sources officielles.',
    sources: ['France Travail BMO 2025', 'ISM–MAAF jan 2024', 'Arcep–Arcom 2025'],
    gaps: null,
    versions: ['master','incubateurs','investisseurs'],
  },
  'CH-19': {
    id: 'CH-19', section: 'S6', title: 'TAM / SAM / SOM', label: 'MISSING',
    headline: 'Le marché adressable sera chiffré pendant l\'incubation.',
    summary: 'Le cadre bottom-up est documenté mais les données ne sont pas encore collectées.',
    content: '**Cadre documenté** (docs/strategy/MARKET_SIZING.md) :\n\n```\nSOM = creators_actifs × lives/mois × viewer_minutes × taux_conversion × commission\n```\n\n**Statut** : Toutes les cases sont marquées "à documenter". Le calcul sera réalisé à partir des données réelles du pilote.\n\n**À éviter absolument** : Les chiffres de `agents/MARKETS_OVERVIEW.md` (€7M+ revenus Y1 Espagne sans source) sont en quarantaine — ne jamais citer.\n\n**Ce qui est disponible** : Sources vérifiées (CH-17, CH-18) permettent de contextualiser le marché sans inventer un TAM.',
    sources: ['docs/strategy/MARKET_SIZING.md (cadre)', 'PDF page 7 note de bas de page'],
    gaps: 'Bloquant pour pitch investisseurs — calcul bottom-up requis avec données INSEE + Statista',
    versions: ['master','investisseurs'],
  },
  'CH-20': {
    id: 'CH-20', section: 'S6', title: 'Analyse concurrentielle', label: 'HYPOTHESIS',
    headline: 'Ce qui existe, ce qui a échoué, ce que nous en retenons.',
    summary: 'Tableau comparatif multicritères avec les 5 acteurs principaux.',
    content: '**3 enseignements des précédents** :\n\n1. **Une carte ne suffit pas** (Periscope) — il faut l\'entrée par l\'activité pour donner un fil conducteur\n2. **Un usage unique est fragile** (Heygo, visites guidées confinement) — un format ouvert à toute activité avec payeurs multiples\n3. **Le pourboire ne fait pas un modèle** — revenus B2B identifiés dès le départ, en plus de l\'affiliation',
    sources: ['PDF page 8', 'Wikipedia (Periscope)', 'Skift (Heygo)', 'docs/business/COMPETITIVE_ANALYSIS.md'],
    gaps: 'Avec.TV et Nearcast non analysés — tableau potentiellement incomplet',
    versions: ['master','investisseurs'],
  },

  'CH-21': {
    id: 'CH-21', section: 'S7', title: 'Théorie du changement', label: 'HYPOTHESIS',
    headline: 'Rendre visible ce qui ne se voit pas.',
    summary: 'Théorie du changement documentée — validation par les fondateurs requise.',
    content: '**Problème systémique** : Les savoir-faire sont invisibles à distance. Les métiers manuels peinent à recruter. Les pratiques régionales restent méconnues.\n\n**Action Vuvio** : Rendre accessible en direct, depuis n\'importe où, ce que font les artisans, guides, chefs, formateurs. Sans coût de production.\n\n**Résultats attendus** : Découverte professionnelle, orientation scolaire, valorisation des métiers manuels, accessibilité à distance.\n\n**Impact visé** : Réduction des inégalités d\'accès à la connaissance des métiers (ODD 4, 8, 10).',
    sources: ['docs/pitch-factory/IMPACT-SOCIAL.md'],
    gaps: 'Draft à valider par les fondateurs avant tout pitch INCO',
    versions: ['master','incubateurs'],
  },
  'CH-22': {
    id: 'CH-22', section: 'S7', title: 'Bénéficiaires & ODD', label: 'HYPOTHESIS',
    headline: 'ODD 4 · ODD 8 · ODD 10',
    summary: 'Cinq bénéficiaires identifiés + mapping ODD structuré.',
    content: '**Cinq bénéficiaires** :\n1. Artisans/praticiens invisibles (boulangers, luthiers, céramistes)\n2. Jeunes en orientation scolaire\n3. Personnes en reconversion professionnelle\n4. Publics éloignés géographiquement\n5. Filières sous tension de recrutement',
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
    headline: 'Le matériel visible au moment où il sert.',
    summary: 'Pendant le live → icône sac à dos → panneau matériel → lien affilié → commission.',
    content: '**Étape 1** : Pendant le live, le spectateur touche l\'icône sac à dos du créateur\n\n**Étape 2** : Le panneau s\'ouvre — couteau, thermomètre, harnais, caméra, tout ce qui sert à cet instant\n\n**Étape 3** : Un lien mène au produit (partenaire ou affiliation). Le créateur touche une part du revenu généré.\n\nAmazon PA API + Awin déployés en production.\n\n**Note** : Prix, commissions et partage avec les créateurs seront fixés à partir des résultats du pilote.',
    sources: ['PDF page 9', 'docs/business/BUSINESS_MODEL.md'],
    gaps: 'Taux de conversion, commissions réels : MISSING — aucune transaction enregistrée',
    versions: ['master','executive','investisseurs'],
  },
  'CH-24': {
    id: 'CH-24', section: 'S8', title: 'Sources de revenus et timing', label: 'HYPOTHESIS',
    headline: '5 sources de revenus · 3 horizons temporels.',
    summary: 'Affiliation dès le pilote, B2B dans les 12 mois, outils créateurs au-delà.',
    content: 'Structure des revenus en trois phases : Phase pilote (affiliation), Phase 1 (B2B : marques, filières, territoires), Phase 2+ (outils créateurs, workshops).',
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
    headline: 'Le cadre est disponible. Les données ne le sont pas encore.',
    summary: 'Formules documentées, valeurs à mesurer lors du pilote.',
    content: '**Cadre disponible** (docs/business/UNIT_ECONOMICS.md) :\n\n- Coût par heure diffusée = ingestion + diffusion + stockage replay\n- Coût par spectateur actif = coût variable / viewer-minutes\n- Marge brute = revenus affiliés nets - coût streaming attribuable\n\n**Données manquantes** : Tarifs Cloudflare Stream réels, factures Firebase, taux de clics affiliation, commissions réelles Amazon/Awin.\n\n**À noter** : Ne pas coûter Realtime/SFU dans le scénario MVP — feature non activée.',
    sources: ['docs/business/UNIT_ECONOMICS.md'],
    gaps: 'Toutes les valeurs sont à remplir après le pilote',
    versions: ['master','investisseurs'],
  },

  'CH-26': {
    id: 'CH-26', section: 'S9', title: 'Stratégie cold start', label: 'HYPOTHESIS',
    headline: 'Recruter des créateurs AVANT d\'ouvrir au public.',
    summary: 'Résoudre le problème poule/œuf par le recrutement actif et les lives programmés.',
    content: '**Principe** : Créateurs recrutés avant l\'ouverture publique. Lives programmés à l\'avance. Audiences invitées par les créateurs.\n\n**Beachhead** : Une région où les 3 terrains se croisent (montagne + savoir-faire + tourisme) — Alpes, Pyrénées, ou Massif Central.\n\n**Premier territoire pilote** (0-6 mois) :\n- 1 région, 3 terrains\n- Première cohorte de créateurs recrutés et accompagnés\n- Lives programmés chaque semaine\n\n**Résolution du problème à deux faces** : Le contenu existe avant l\'audience — pas l\'inverse.',
    sources: ['PDF page 11', 'docs/growth/GO_TO_MARKET.md'],
    gaps: 'Stratégie définie, non exécutée — HYPOTHESIS',
    versions: ['master','incubateurs','investisseurs'],
  },
  'CH-27': {
    id: 'CH-27', section: 'S9', title: 'Acquisition créateurs', label: 'MISSING',
    headline: 'Objectif 15–20 créateurs pilotes.',
    summary: 'Protocole d\'acquisition documenté, contacts réels à lister.',
    content: '**Profils cibles** : Guides de montagne, artisans locaux, chefs de cuisine, musiciens en coulisses\n\n**Protocole** :\n1. Identifier via réseaux sociaux (Instagram, YouTube) et réseaux filières\n2. Contact direct avec proposition de valeur claire\n3. Accompagnement pour le premier live\n4. Feedbacks structurés → amélioration produit\n\n**Objectif** : 15–20 créateurs pilotes (source : pitch3.html) — il s\'agit d\'un objectif, pas de la réalité actuelle.\n\n**État actuel** : Collection Firestore `pilots` vide au 2026-12-08.',
    sources: ['docs/growth/CREATOR_ACQUISITION.md'],
    gaps: 'Contacts réels à exporter depuis Admin Creator Pilots (D08) — collection vide',
    versions: ['master','incubateurs','investisseurs'],
  },
  'CH-28': {
    id: 'CH-28', section: 'S9', title: 'Acquisition spectateurs', label: 'HYPOTHESIS',
    headline: 'Partage, SEO, QR codes, partenariats filières.',
    summary: 'Canaux d\'acquisition spectateurs identifiés, non testés.',
    content: '**Canaux identifiés** :\n- Partage natif (share sheet intégré, watermark canvas)\n- SEO via profils créateurs publics indexables\n- QR codes sur les terrains (trails, ateliers, offices de tourisme)\n- Partenariats avec filières (relais de communication chambres de métiers)\n- Partenariats offices de tourisme (relais digital voyageurs)\n\nTous ces canaux sont en mode "organique zéro coût" pour le pilote — aucune dépense publicitaire prévue à ce stade.',
    sources: ['docs/growth/MARKETING_AND_GROWTH.md', 'docs/growth/GO_TO_MARKET.md'],
    gaps: 'Tous les canaux sont hypothétiques — pas de données d\'acquisition',
    versions: ['master'],
  },

  'CH-29': {
    id: 'CH-29', section: 'S10', title: 'Traction réelle', label: 'LIVE',
    headline: 'Le produit fonctionne. Il reste à prouver l\'usage.',
    summary: 'Données extraites de Firestore le 2026-12-08. Production uniquement.',
    content: '**MVP en ligne** sur vuvio.app depuis Novembre 2026. Toutes les fonctionnalités core sont opérationnelles.\n\n**Ce que le pilote doit prouver** (PDF page 10) :\n- Les spectateurs reviennent-ils ? (Part de retour < 7 jours)\n- Le live retient-il ? (Temps moyen par live)\n- Les créateurs diffusent-ils souvent ? (Lives/créateur/mois)\n- Le sac à dos convertit-il ? (Clics et achats depuis le panneau)\n\n**Note** : "Pas encore d\'utilisateurs publics : le produit est prêt, l\'ouverture se fera avec le pilote." (PDF page 10)',
    tractionData: true,
    sources: ['Firestore (extraction 2026-12-08T02:16 UTC)', 'PDF page 10'],
    gaps: 'Pas de créateurs pilotes confirmés. Pas de données d\'engagement vidéo (viewer-minutes non collectés). Comptes de test non exclus.',
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-30': {
    id: 'CH-30', section: 'S10', title: 'Plan de validation — Hypothèses H01–H10', label: 'HYPOTHESIS',
    headline: 'Hypothèses documentées, plan de test défini.',
    summary: 'H01–H10 : les hypothèses critiques à valider pendant le pilote.',
    content: '**Hypothèses clés** (source : docs/strategy/ASSUMPTIONS_AND_VALIDATION.md) :\n\n- **H01** : Le format live POV retient l\'audience plus que le live face caméra\n- **H02** : La fatigue du contenu mis en scène crée une demande d\'authenticité\n- **H03** : L\'entrée par activité > entrée par compte pour découvrir un créateur inconnu\n- **H04** : Le Globe génère une découverte géographique organique\n- **H05** : Le sac à dos génère des clics d\'achat significatifs pendant le live\n- **H06** : Les créateurs artisans et guides sont prêts à diffuser régulièrement\n- **H07** : Les filières sont prêtes à financer des séries de lives\n- **H08** : La durée moyenne de visionnage dépasse 5 minutes\n- **H09** : Le taux de retour des spectateurs sous 7 jours dépasse 20%\n- **H10** : L\'affiliation génère un revenu > coût de streaming dès 50 spectateurs\n\nToutes ces hypothèses sont non testées au 2026-12-08.',
    sources: ['docs/strategy/ASSUMPTIONS_AND_VALIDATION.md'],
    gaps: null,
    versions: ['master','investisseurs'],
  },

  'CH-31': {
    id: 'CH-31', section: 'S11', title: 'L\'équipe', label: 'LIVE',
    headline: 'Un profil produit et technique, un profil marché et partenariats.',
    summary: 'Alexandre Ranson (Produit & Tech) + Cécilia Ranson (Marketing & Partenariats)',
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
    content: '**Déjà fait ensemble** : Positionnement, conception et mise en ligne du MVP, choix des terrains de lancement.\n\n**À renforcer avec l\'incubation** : Expertise tourisme et filières métiers, acquisition de créateurs, conseil juridique.',
    sources: ['PDF page 12', 'docs/pitch-factory/EQUIPE.md'],
    gaps: 'Biographies complètes non validées — D01. Photos disponibles dans le PDF page 12.',
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-32': {
    id: 'CH-32', section: 'S11', title: 'Technologie', label: 'LIVE',
    headline: 'React · Firebase · Cloudflare Stream · WebRTC',
    summary: 'Stack moderne, cloud-native, conçu pour le live POV mobile.',
    content: '**Frontend** : React (Vite), MapLibre GL, react-globe.gl\n\n**Backend** : Firebase (Firestore + Auth + Storage + Functions), Cloud Run (Node.js)\n\n**Streaming** : Cloudflare Stream (HLS/CDN), WebRTC WHIP/WHEP (ingestion)\n\n**Affiliation** : Amazon PA API v5, Awin (backend Cloud Run)\n\n**Production** : vuvio-bf328.web.app (Firebase Hosting)\n\n**Avantage technique** : Live POV bas-coût depuis mobile, accessible sans application native, infrastructure serverless sans équipe ops.',
    sources: ['docs/streaming/', 'docs/ops/admin-audit/ADMIN.md'],
    gaps: 'Chemin WHIP→HLS à revalider sur appareil réel (C10)',
    versions: ['master','investisseurs'],
  },

  'CH-33': {
    id: 'CH-33', section: 'S12', title: 'Risques et mitigation', label: 'HYPOTHESIS',
    headline: '6 risques identifiés avec stratégies de mitigation.',
    summary: 'Risques opérationnels, techniques, réglementaires documentés.',
    content: 'Risques identifiés avec stratégies de mitigation documentées. Toutes les mitigations sont hypothétiques — non testées.',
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
    headline: '18 mois pour valider l\'usage et le premier revenu.',
    summary: 'Trois phases : territoire pilote → premiers revenus → étendre.',
    content: 'Cette feuille de route est une projection, pas un plan validé. Tous les jalons dépendent des résultats du pilote.',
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
    headline: '75 000 € · 9–12 mois de runway',
    summary: 'Budget estimé avec répartition par poste. Montant à confirmer avec l\'incubateur.',
    content: '**Note critique** : Le PDF officiel (Novembre 2026) indique "Le montant sera établi avec l\'incubateur". Le chiffre de 75 000 € provient de pitch3.html et doit être validé.\n\n**Runway annoncé** : 9–12 mois — cohérence avec rémunération des fondateurs à clarifier (C06, D09).\n\n**Utilisation** : Infrastructure de diffusion · Pilote créateurs · Partenariats + acquisition spectateurs · Juridique et conformité',
    budgetData: true,
    sources: ['pitch3.html', 'docs/pitch-factory/PITCH-FRENCH-TECH-STORYBOARD.md'],
    gaps: 'Rémunération fondateurs incluse ou non ? — D09 bloquant',
    versions: ['master','executive','incubateurs','investisseurs'],
  },
  'CH-36': {
    id: 'CH-36', section: 'S12', title: 'Ce que nous cherchons', label: 'MISSING',
    headline: 'Passer d\'un produit qui marche à un usage prouvé.',
    summary: 'Statut des accompagnements recherchés.',
    programs: true,
    content: '**Accompagnement recherché** :\n- Business plan et chiffrage du modèle à partir des données du pilote\n- Mises en relation : chambres de métiers et CFA, offices de tourisme, marques d\'équipement\n- Financements non dilutifs : prêts d\'honneur, aides à l\'innovation\n- Appui juridique : droit à l\'image, conditions d\'utilisation, obligations DSA\n\n**Financement** :\n- Infrastructure de diffusion\n- Recrutement, équipement et accompagnement des premiers créateurs\n- Partenariats + acquisition des spectateurs\n- Juridique et conformité',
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
