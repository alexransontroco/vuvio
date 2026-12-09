#!/usr/bin/env node
// export-dossier.mjs — Standalone HTML export for Vuvio Master Dossier V2
// Usage: node scripts/export-dossier.mjs [master|executive|incubateurs|investisseurs]
// Output: deliverables/master-dossier-v2/

import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT_DIR = join(ROOT, 'deliverables', 'master-dossier-v2');

mkdirSync(OUT_DIR, { recursive: true });

// ── Inline data (extracted from src/data/masterDossierData.js) ──────────────

const LABEL_CONFIG = {
  VERIFIED:    { color: '#00E5A0', bg: 'rgba(0,229,160,0.12)',   label: 'Vérifié',           short: 'VER' },
  LIVE:        { color: '#22dbe6', bg: 'rgba(34,219,230,0.12)',  label: 'En production',     short: 'PRD' },
  DEVELOPMENT: { color: '#8B9FFF', bg: 'rgba(139,159,255,0.12)', label: 'En développement',  short: 'DEV' },
  EXPERIMENTAL:{ color: '#a876ef', bg: 'rgba(168,118,239,0.12)', label: 'Expérimental',      short: 'EXP' },
  HYPOTHESIS:  { color: '#FFD700', bg: 'rgba(255,215,0,0.12)',   label: 'Hypothèse',         short: 'HYP' },
  FORECAST:    { color: '#FF9500', bg: 'rgba(255,149,0,0.12)',   label: 'Projection',        short: 'PRJ' },
  MISSING:     { color: '#FF6B6B', bg: 'rgba(255,107,107,0.12)', label: 'Manquant',          short: '!'   },
};

const VERSIONS = [
  { id: 'master',        label: 'Master Dossier',        desc: '36 chapitres · référence complète',          color: '#22dbe6',  filename: 'Vuvio-Master-Dossier-V2.html' },
  { id: 'executive',     label: 'Executive Dossier',     desc: '12 chapitres · synthèse décisionnelle',       color: '#00E5A0',  filename: 'Vuvio-Executive-Dossier-V2.html' },
  { id: 'incubateurs',   label: 'Dossier Incubateurs',   desc: '20 chapitres · impact social + INCO focus',  color: '#a876ef',  filename: 'Vuvio-Dossier-Incubateurs-V2.html' },
  { id: 'investisseurs', label: 'Dossier Investisseurs', desc: '22 chapitres · marché + finances + tech',     color: '#FF9500',  filename: 'Vuvio-Dossier-Investisseurs-V2.html' },
];

const VERSION_CHAPTERS = {
  executive:    ['CH-01','CH-04','CH-05','CH-06','CH-08','CH-09','CH-11','CH-23','CH-24','CH-29','CH-31','CH-35'],
  incubateurs:  ['CH-01','CH-03','CH-04','CH-05','CH-06','CH-07','CH-08','CH-09','CH-11','CH-14','CH-15','CH-16','CH-21','CH-22','CH-23','CH-26','CH-27','CH-29','CH-31','CH-36'],
  investisseurs:['CH-01','CH-02','CH-04','CH-05','CH-08','CH-09','CH-11','CH-17','CH-18','CH-19','CH-20','CH-23','CH-24','CH-25','CH-26','CH-29','CH-30','CH-31','CH-32','CH-33','CH-35','CH-36'],
};

const TRACTION = {
  extractedAt: '2026-12-08T02:16:00Z',
  period: { start: '2026-10-04', end: '2026-12-08' },
  note: 'Données production uniquement. Les comptes de test ne sont pas exclus.',
  sessions:         { prod: 391, dev: 408 },
  uniqueVisitors:   { prod: 143, dev: 208 },
  signupEvents:     { prod: 9, dev: 14 },
  usersFirestore:   { count: 64 },
  activeLives:      { count: 44 },
  waitlist:         { count: 4 },
  geography: { FR: 245, US: 28, IN: 9, CA: 3, other: 13, unset: 53 },
  acquisition: { direct: 319, google: 45, internal: 11, linkedin: 6, referral: 4, facebook: 3, instagram: 2, other: 1 },
};

const PROGRAMS = [
  { name: 'La Prépa French Tech Grand Paris', status: 'selected', emoji: '✅', since: '2026-11-16', note: 'Sélectionné, en cours' },
  { name: 'INCO Émergence', status: 'jury', emoji: '⏳', since: null, juryDate: '2026-12-11', note: 'Jury les 11-12 décembre 2026' },
  { name: 'Builder Factory', status: 'unknown', emoji: '❓', since: null, note: 'Statut non confirmé' },
];

const BUDGET = {
  total: 75000,
  currency: 'EUR',
  note: "Estimation, non validée avec un comptable. Le PDF officiel indique \"montant à établir avec l'incubateur\".",
  items: [
    { label: 'Creator Pilot Acquisition', pct: 25, amount: 18750 },
    { label: 'Développement produit', pct: 30, amount: 22500 },
    { label: 'Infrastructure technique', pct: 15, amount: 11250 },
    { label: 'Marketing & communication', pct: 20, amount: 15000 },
    { label: 'Juridique & administratif', pct: 10, amount: 7500 },
  ],
};

const SECTIONS = [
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

const CHAPTERS = {
  'CH-01': {
    id: 'CH-01', section: 'S1', title: 'Couverture', label: 'LIVE',
    headline: "Le monde, vu de l'intérieur.",
    summary: "Vuvio est une plateforme de live en vue subjective. On y regarde une activité à travers les yeux de celui qui la pratique, au moment où il la pratique.",
    content: "Vuvio est la plateforme du **live à la première personne**. On n'y entre pas par un compte à suivre, mais par une activité ou un lieu sur la carte, et on la vit à travers les yeux de celui qui la pratique.\n\nURL : vuvio.app · MVP en ligne · mobile et ordinateur\n\nDossier incubateurs & investisseurs · Novembre 2026",
    sources: ['PDF page 1'],
    gaps: null,
  },
  'CH-02': {
    id: 'CH-02', section: 'S1', title: 'Résumé exécutif', label: 'HYPOTHESIS',
    headline: 'Le problème / La solution / L\'opportunité / La demande',
    summary: 'Synthèse en 4 lignes pour entrer dans le dossier.',
    content: "**Le problème** : La vidéo en ligne montre le résultat. Rarement le geste. Les plateformes actuelles organisent la découverte autour des comptes, pas des activités.\n\n**La solution** : Vuvio est la première plateforme organisée autour de l'activité et du lieu, avec un live en vue subjective. On entre par \"escalade\" ou \"cuisine\", pas par un profil.\n\n**L'opportunité** : 36,4 Md heures de live regardées en 2025. 1,52 M entreprises artisanales en France. Creator economy : 250 Md$ en 2023.\n\n**Ce que nous demandons** : Un incubateur pour structurer, un financement pour lancer le pilote.",
    sources: ['PDF pages 2-13', 'docs/strategy/VISION_AND_POSITIONING.md'],
    gaps: 'Chiffre de traction absent → à compléter après export Firebase',
  },
  'CH-03': {
    id: 'CH-03', section: 'S1', title: 'Storytelling du fondateur', label: 'MISSING',
    headline: "De l'international et de la musique à Vuvio.",
    summary: "Récit personnel d'Alexandre : genèse, expérience, conviction.",
    content: "Formation en informatique et génie logiciel. Parcours dans la musique et la production, notamment à New York. L'idée de Vuvio naît de la conviction que les activités humaines méritent d'être partagées telles qu'elles sont vécues — pas mises en scène.\n\n**Informations manquantes** : Pays, durée, nature précise de l'expérience internationale. Projets, artistes, labels dans la musique. Moment exact de la genèse de Vuvio.",
    sources: ['docs/pitch-factory/EQUIPE.md (draft)'],
    gaps: 'Bloqué — biographie détaillée non fournie par les fondateurs (D01)',
  },
  'CH-04': {
    id: 'CH-04', section: 'S2', title: 'Problème côté spectateur', label: 'HYPOTHESIS',
    headline: 'Pour voir un métier ou une pratique, il faut déjà savoir qui suivre.',
    summary: "Les plateformes organisent la découverte autour des comptes. Impossible de trouver une activité sans connaître le créateur.",
    content: "Les plateformes actuelles proposent des vidéos montées, choisies à partir des comptes qu'on suit. Pour voir comment travaille un couvreur, ou à quoi ressemble une arête en haute montagne — en vrai et sans mise en scène — il faut déjà savoir qui suivre.\n\nLe contenu monté favorise l'esthétique sur l'authenticité. Le spectateur curieux n'a pas de porte d'entrée par l'activité.",
    sources: ['docs/strategy/VISION_AND_POSITIONING.md', 'docs/strategy/PERSONAS_AND_JTBD.md', 'PDF page 3'],
    gaps: "Pas d'entretiens utilisateurs documentés — HYPOTHESIS",
  },
  'CH-05': {
    id: 'CH-05', section: 'S2', title: 'Problème côté créateur', label: 'HYPOTHESIS',
    headline: "Les mains sont occupées. Le montage n'est pas leur métier.",
    summary: "Un guide, un artisan, un musicien en coulisses n'a ni le temps de monter des vidéos ni d'audience de départ.",
    content: "Le live existant favorise ceux qui **parlent face caméra**, pas ceux qui **font quelque chose**.\n\nUne guide, un artisan, un musicien en coulisses ou une styliste avant un défilé n'a ni le temps de monter des vidéos ni forcément d'audience de départ.\n\nVuvio leur offre un format zéro production : lancer le live et continuer ce qu'on fait.",
    sources: ['docs/growth/CREATOR_ACQUISITION.md', 'docs/strategy/PERSONAS_AND_JTBD.md', 'PDF page 3'],
    gaps: "Validation terrain absente — pas d'entretiens créateurs documentés",
  },
  'CH-06': {
    id: 'CH-06', section: 'S2', title: 'Problème filières & territoires', label: 'VERIFIED',
    headline: "50,1 % des projets de recrutement jugés difficiles en France.",
    summary: "Les métiers manuels peinent à se montrer. Les territoires communiquent surtout avec des vidéos promotionnelles produites.",
    content: "Les métiers manuels peinent à se montrer. Les territoires communiquent surtout avec des vidéos promotionnelles produites.\n\nVuvio offre un canal de visibilité authentique aux filières sous tension et aux territoires qui veulent montrer leur réalité plutôt que leur communication.",
    stats: [
      { value: '50,1 %', label: 'projets de recrutement difficiles en France (2025)', source: 'France Travail, BMO 2025' },
      { value: '82 %', label: 'pour les couvreurs spécifiquement', source: 'France Travail, BMO 2025' },
      { value: '1,52 M', label: "entreprises artisanales actives en France", source: 'ISM–MAAF, baromètre jan 2024' },
    ],
    sources: ['France Travail, enquête BMO 2025', 'ISM–MAAF jan 2024', 'PDF page 3'],
    gaps: null,
  },
  'CH-07': {
    id: 'CH-07', section: 'S2', title: 'Why Now ?', label: 'HYPOTHESIS',
    headline: "Saturation du contenu IA. Montée de l'authenticité. Démocratisation du POV.",
    summary: "Trois tendances simultanées créent une fenêtre pour Vuvio.",
    content: "**1. Saturation des contenus montés / IA** : Les plateformes sont inondées de contenu IA ou ultra-produit. L'audience cherche des expériences brutes et authentiques.\n\n**2. Montée des formats authentiques** : Vidéos POV, behind-the-scenes, documents de réalité — le format vrai gagne du terrain.\n\n**3. Démocratisation des caméras d'action et lunettes connectées** : iPhone sur harnais, GoPro, Ray-Ban Meta et consœurs — le matériel pour filmer en POV devient accessible et tend à se généraliser.",
    sources: ['docs/strategy/VISION_AND_POSITIONING.md'],
    gaps: "Sources externes manquantes sur fatigue des réseaux et croissance IA — HYPOTHESIS non prouvée (H02)",
  },
  'CH-08': {
    id: 'CH-08', section: 'S3', title: 'La solution Vuvio', label: 'LIVE',
    headline: "Un live à la première personne, qu'on trouve par l'activité ou par la carte.",
    summary: "Trois briques uniques combinées : Vue subjective + Entrée par activité + Globe.",
    content: "Chaque brique existe ailleurs séparément. **Vuvio est construit autour de leur combinaison.**\n\n**1. Vue subjective** : On voit ce que voit le créateur — ses mains, son outil, le terrain, les imprévus. Un téléphone sur harnais, une caméra d'action ou des lunettes connectées suffisent.\n\n**2. Entrée par l'activité** : « Cuisine », « escalade », « coulisses de défilé » — on tombe sur ceux qui sont en direct maintenant, sans les connaître à l'avance.\n\n**3. Le Globe** : Chaque live est placé sur une carte. On ouvre une vallée, une ville, un pays, et on voit ce qui s'y passe à l'instant.",
    sources: ['PDF pages 2 et 4', 'docs/strategy/VISION_AND_POSITIONING.md'],
    gaps: null,
  },
  'CH-09': {
    id: 'CH-09', section: 'S3', title: 'Proposition de valeur', label: 'LIVE',
    headline: "Pour le spectateur : découvrir. Pour le créateur : partager sans devenir influenceur.",
    summary: "Double proposition de valeur claire pour les deux côtés de la plateforme.",
    content: "**Pour le spectateur** : Découvrir des activités réelles en direct, sans savoir à l'avance qui suit. Entrer par ce qu'on veut voir, pas par un compte.\n\n**Pour le créateur** : Partager sans devenir influenceur. Lancer le live et continuer ce qu'on fait. Pas de montage, pas de scénario, pas d'audience préalable nécessaire.\n\n**Pour les filières & territoires** : Un canal de visibilité authentique, sans coûts de production, avec une audience qualifiée (intentionnelle, non algorithmique).",
    sources: ['docs/strategy/VISION_AND_POSITIONING.md', 'PDF page 2'],
    gaps: null,
  },
  'CH-10': {
    id: 'CH-10', section: 'S3', title: 'Innovation différenciante', label: 'LIVE',
    headline: "Activité + Vue subjective + Géographie — chaque brique existe, leur combinaison est unique.",
    summary: "Tableau de positionnement vs TikTok / Instagram / Twitch / YouTube Live.",
    content: "Aucun concurrent actuel ne combine les trois briques de Vuvio.",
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
  },
  'CH-11': {
    id: 'CH-11', section: 'S4', title: 'Trois surfaces (Watch / Globe / Explore)', label: 'LIVE',
    headline: "Trois portes d'entrée, déjà en ligne.",
    summary: "Watch, Globe et Explore sont opérationnels sur vuvio.app.",
    content: "Le parcours spectateur : **Découvrir** → Explorer → Suivre → Revenir.",
    features: [
      { name: 'Watch', status: 'LIVE', desc: 'Swipe entre lives POV, immersion directe' },
      { name: 'Globe', status: 'LIVE', desc: 'Lives placés sur la carte du monde, zoom ville/pays' },
      { name: 'Explore', status: 'LIVE', desc: "Découverte par activité, centres d'intérêt, proximité" },
      { name: 'Start Live (WHIP)', status: 'LIVE', desc: 'Lancer un live depuis un téléphone' },
      { name: 'Profils créateurs + Suivi', status: 'LIVE', desc: "Suivre, centres d'intérêt, lives à venir" },
      { name: "Sac à dos (équipement + affiliation)", status: 'LIVE', desc: 'Matériel réel + liens Amazon/Awin' },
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
  },
  'CH-12': {
    id: 'CH-12', section: 'S4', title: 'Features & roadmap produit', label: 'LIVE',
    headline: "Le produit fonctionne. Il reste à prouver l'usage.",
    summary: "État détaillé des features avec leur statut exact.",
    content: "Toutes les features de base sont en production. Les features secondaires (Remind Me, multistream, workshops) sont en développement ou expérimentales.\n\n**À noter** : Workshops ne doit PAS être présenté comme en production à un jury.",
    sources: ['docs/analytics/first-creator-acquisition-mvp.md', 'PDF page 10'],
    gaps: null,
  },
  'CH-13': {
    id: 'CH-13', section: 'S4', title: 'Parcours utilisateur', label: 'LIVE',
    headline: "Découvrir → Explorer → Suivre → Revenir",
    summary: "Le parcours spectateur complet, de l'entrée au retour.",
    content: "**Étape 1 — Découvrir** : Watch, Explore ou Globe\n\n**Étape 2 — Explorer** : L'activité, puis la personne (pas l'inverse)\n\n**Étape 3 — Suivre** : Un créateur ou un centre d'intérêt\n\n**Étape 4 — Revenir** : Ses lives à venir, ses replays\n\nCe parcours est fondamental : on découvre la personne *après* avoir vu ce qu'elle fait. Modèle inverse de TikTok ou Instagram.",
    sources: ['PDF page 5'],
    gaps: null,
  },
  'CH-14': {
    id: 'CH-14', section: 'S5', title: 'Terrain A — Outdoor & aventure', label: 'HYPOTHESIS',
    headline: "Une course en montagne, une sortie VTT, un vol en parapente.",
    summary: "Guides, moniteurs, sportifs. Payeurs : équipementiers et marques de caméras.",
    content: "**On y voit** : Course en montagne, sortie VTT, vol en parapente, ski de rando...\n\n**Diffusent** : Guides de haute montagne, moniteurs, sportifs amateurs et pro\n\n**Regardent** : Pratiquants, futurs pratiquants, curieux, familles\n\n**Paient** : Équipementiers (Salomon, Mammut, GoPro...) et marques de caméras d'action — le matériel montré en usage réel pendant le live",
    sources: ['PDF page 6', 'docs/growth/GO_TO_MARKET.md'],
    gaps: 'Payeurs identifiés mais aucun contrat signé — HYPOTHESIS',
  },
  'CH-15': {
    id: 'CH-15', section: 'S5', title: 'Terrain B — Métiers & savoir-faire', label: 'HYPOTHESIS',
    headline: "Un chef pendant le service, un menuisier, un couvreur sur le toit.",
    summary: "Artisans, chefs, apprentis. Payeurs : filières, chambres de métiers, CFA.",
    content: "**On y voit** : Chef pendant le service, menuisier à l'établi, couvreur sur le toit, luthier, tailleur de pierre...\n\n**Diffusent** : Artisans, chefs, apprentis, formateurs\n\n**Regardent** : Jeunes en orientation, personnes en reconversion, parents, curieux\n\n**Paient** : Filières professionnelles, chambres de métiers, CFA et écoles qui veulent montrer le métier réel pour le recrutement et l'orientation",
    stats: [
      { value: '50,1 %', label: 'recrutements difficiles en France (2025)', source: 'France Travail BMO 2025' },
      { value: '2,43 M', label: 'projets de recrutement en France (2025)', source: 'France Travail BMO 2025' },
    ],
    sources: ['PDF page 6', 'France Travail BMO 2025'],
    gaps: 'Payeurs identifiés mais aucun contrat signé — HYPOTHESIS',
  },
  'CH-16': {
    id: 'CH-16', section: 'S5', title: 'Terrain C — Territoires & tourisme', label: 'HYPOTHESIS',
    headline: "Un marché, une randonnée, une cave, un concert local.",
    summary: "Guides, producteurs, acteurs culturels locaux. Payeurs : offices de tourisme.",
    content: "**On y voit** : Marché local, randonnée, cave viticole, concert local, producteur dans ses champs...\n\n**Diffusent** : Guides locaux, producteurs, acteurs culturels\n\n**Regardent** : Voyageurs qui préparent un séjour, curieux, diaspora\n\n**Paient** : Offices de tourisme, agences d'attractivité territoriale\n\n**Raison** : Sur le Globe, les trois terrains se renforcent — venu pour une course en montagne, on découvre l'artisan de la même vallée.",
    sources: ['PDF page 6'],
    gaps: 'Payeurs identifiés mais aucun contrat signé — HYPOTHESIS',
  },
  'CH-17': {
    id: 'CH-17', section: 'S6', title: 'Contexte marché live', label: 'VERIFIED',
    headline: "Un format qui progresse, des budgets déjà en place.",
    summary: "Chiffres de marché vérifiés avec sources citées.",
    stats: [
      { value: '36,4 Md', label: 'heures de live regardées en 2025 (monde)', source: 'Stream Hatchet, rapport annuel 2025' },
      { value: '+6 %', label: "hausse sur un an — plus haut niveau depuis 2021", source: 'Stream Hatchet 2025' },
      { value: '250 Md$', label: 'creator economy en 2023', source: 'Goldman Sachs, avril 2023' },
      { value: '480 Md$', label: 'creator economy projetés en 2027', source: 'Goldman Sachs, avril 2023' },
      { value: '50 M', label: 'créateurs dans le monde', source: 'Goldman Sachs 2023' },
    ],
    content: "Les marques d'équipement outdoor et de caméras d'action rémunèrent déjà des créateurs pour montrer leur matériel en situation. Vuvio leur offre ce moment en direct, avec le lien produit à portée de main.",
    sources: ['Stream Hatchet 2025', 'Goldman Sachs avril 2023', 'PDF page 7'],
    gaps: null,
  },
  'CH-18': {
    id: 'CH-18', section: 'S6', title: 'Marché métiers & savoir-faire', label: 'VERIFIED',
    headline: "2,43 M projets de recrutement · 1,52 M entreprises artisanales.",
    summary: "Le marché des filières sous tension est le plus concret et le mieux sourcé.",
    stats: [
      { value: '2,43 M', label: 'projets de recrutement en France en 2025', source: 'France Travail, BMO 2025' },
      { value: '1/2', label: "jugés difficiles — jusqu'à 82% pour les couvreurs", source: 'France Travail, BMO 2025' },
      { value: '1,52 M', label: "entreprises artisanales actives en France", source: 'ISM–MAAF, baromètre jan 2024' },
      { value: '51 %', label: "des utilisateurs français de réseaux sociaux regardent du live", source: 'Arcep–Arcom 2025' },
    ],
    content: "Ce marché est le plus tangible pour Vuvio car il a un payeur identifié (filières, chambres de métiers, CFA) avec un besoin documenté par des sources officielles.",
    sources: ['France Travail BMO 2025', 'ISM–MAAF jan 2024', 'Arcep–Arcom 2025'],
    gaps: null,
  },
  'CH-19': {
    id: 'CH-19', section: 'S6', title: 'TAM / SAM / SOM', label: 'MISSING',
    headline: "Le marché adressable sera chiffré pendant l'incubation.",
    summary: "Le cadre bottom-up est documenté mais les données ne sont pas encore collectées.",
    content: "**Cadre documenté** (docs/strategy/MARKET_SIZING.md) :\n\n```\nSOM = creators_actifs × lives/mois × viewer_minutes × taux_conversion × commission\n```\n\n**Statut** : Toutes les cases sont marquées \"à documenter\". Le calcul sera réalisé à partir des données réelles du pilote.\n\n**À éviter absolument** : Les chiffres de `agents/MARKETS_OVERVIEW.md` (€7M+ revenus Y1 Espagne sans source) sont en quarantaine — ne jamais citer.\n\n**Ce qui est disponible** : Sources vérifiées (CH-17, CH-18) permettent de contextualiser le marché sans inventer un TAM.",
    sources: ['docs/strategy/MARKET_SIZING.md (cadre)', 'PDF page 7 note de bas de page'],
    gaps: 'Bloquant pour pitch investisseurs — calcul bottom-up requis avec données INSEE + Statista',
  },
  'CH-20': {
    id: 'CH-20', section: 'S6', title: 'Analyse concurrentielle', label: 'HYPOTHESIS',
    headline: "Ce qui existe, ce qui a échoué, ce que nous en retenons.",
    summary: "Tableau comparatif multicritères avec les 5 acteurs principaux.",
    content: "**3 enseignements des précédents** :\n\n1. **Une carte ne suffit pas** (Periscope) — il faut l'entrée par l'activité pour donner un fil conducteur\n2. **Un usage unique est fragile** (Heygo, visites guidées confinement) — un format ouvert à toute activité avec payeurs multiples\n3. **Le pourboire ne fait pas un modèle** — revenus B2B identifiés dès le départ, en plus de l'affiliation",
    sources: ['PDF page 8', 'Wikipedia (Periscope)', 'Skift (Heygo)', 'docs/business/COMPETITIVE_ANALYSIS.md'],
    gaps: 'Avec.TV et Nearcast non analysés — tableau potentiellement incomplet',
  },
  'CH-21': {
    id: 'CH-21', section: 'S7', title: 'Théorie du changement', label: 'HYPOTHESIS',
    headline: "Rendre visible ce qui ne se voit pas.",
    summary: "Théorie du changement documentée — validation par les fondateurs requise.",
    content: "**Problème systémique** : Les savoir-faire sont invisibles à distance. Les métiers manuels peinent à recruter. Les pratiques régionales restent méconnues.\n\n**Action Vuvio** : Rendre accessible en direct, depuis n'importe où, ce que font les artisans, guides, chefs, formateurs. Sans coût de production.\n\n**Résultats attendus** : Découverte professionnelle, orientation scolaire, valorisation des métiers manuels, accessibilité à distance.\n\n**Impact visé** : Réduction des inégalités d'accès à la connaissance des métiers (ODD 4, 8, 10).",
    sources: ['docs/pitch-factory/IMPACT-SOCIAL.md'],
    gaps: 'Draft à valider par les fondateurs avant tout pitch INCO',
  },
  'CH-22': {
    id: 'CH-22', section: 'S7', title: 'Bénéficiaires & ODD', label: 'HYPOTHESIS',
    headline: "ODD 4 · ODD 8 · ODD 10",
    summary: "Cinq bénéficiaires identifiés + mapping ODD structuré.",
    content: "**Cinq bénéficiaires** :\n1. Artisans/praticiens invisibles (boulangers, luthiers, céramistes)\n2. Jeunes en orientation scolaire\n3. Personnes en reconversion professionnelle\n4. Publics éloignés géographiquement\n5. Filières sous tension de recrutement",
    odds: [
      { num: '4', title: 'Éducation de qualité', targets: '4.4 et 4.7', desc: "Observation directe des professionnels — format d'apprentissage informel que l'école ne couvre pas" },
      { num: '8', title: 'Travail décent', targets: '8.3 et 8.9', desc: 'Canal de visibilité gratuit pour les micro-entrepreneurs, tourisme local durable' },
      { num: '10', title: 'Inégalités réduites', targets: '10.2 et 10.3', desc: 'Accès sans compte, format POV, Globe non-algorithmique — réduction des barrières structurelles' },
    ],
    sources: ['docs/pitch-factory/IMPACT-SOCIAL.md'],
    gaps: 'Connexions justifiées, impact non mesuré — validation fondateurs requise',
  },
  'CH-23': {
    id: 'CH-23', section: 'S8', title: 'Le modèle "sac à dos"', label: 'LIVE',
    headline: "Le matériel visible au moment où il sert.",
    summary: "Pendant le live → icône sac à dos → panneau matériel → lien affilié → commission.",
    content: "**Étape 1** : Pendant le live, le spectateur touche l'icône sac à dos du créateur\n\n**Étape 2** : Le panneau s'ouvre — couteau, thermomètre, harnais, caméra, tout ce qui sert à cet instant\n\n**Étape 3** : Un lien mène au produit (partenaire ou affiliation). Le créateur touche une part du revenu généré.\n\nAmazon PA API + Awin déployés en production.\n\n**Note** : Prix, commissions et partage avec les créateurs seront fixés à partir des résultats du pilote.",
    sources: ['PDF page 9', 'docs/business/BUSINESS_MODEL.md'],
    gaps: 'Taux de conversion, commissions réels : MISSING — aucune transaction enregistrée',
  },
  'CH-24': {
    id: 'CH-24', section: 'S8', title: 'Sources de revenus et timing', label: 'HYPOTHESIS',
    headline: "5 sources de revenus · 3 horizons temporels.",
    summary: "Affiliation dès le pilote, B2B dans les 12 mois, outils créateurs au-delà.",
    content: "Structure des revenus en trois phases : Phase pilote (affiliation), Phase 1 (B2B : marques, filières, territoires), Phase 2+ (outils créateurs, workshops).",
    revenueItems: [
      { label: 'Affiliation sac à dos', payer: 'Amazon PA API, Awin', timing: 'Dès le pilote', label2: 'LIVE' },
      { label: "Marques & équipementiers", payer: 'Marques outdoor, caméras', timing: 'Pilote → 12 mois', label2: 'HYPOTHESIS' },
      { label: 'Filières & formation', payer: 'Chambres de métiers, CFA', timing: 'Pilote → 12 mois', label2: 'HYPOTHESIS' },
      { label: 'Territoires', payer: 'Offices de tourisme', timing: 'Pilote → 12 mois', label2: 'HYPOTHESIS' },
      { label: 'Outils créateurs (SaaS)', payer: 'Créateurs réguliers', timing: 'Au-delà 12 mois', label2: 'FORECAST' },
      { label: 'Workshops', payer: 'Animateurs + participants', timing: 'Au-delà 18 mois', label2: 'FORECAST' },
    ],
    sources: ['PDF page 9', 'docs/business/BUSINESS_MODEL.md'],
    gaps: "Aucun revenu enregistré à ce jour",
  },
  'CH-25': {
    id: 'CH-25', section: 'S8', title: 'Unit economics', label: 'MISSING',
    headline: "Le cadre est disponible. Les données ne le sont pas encore.",
    summary: "Formules documentées, valeurs à mesurer lors du pilote.",
    content: "**Cadre disponible** (docs/business/UNIT_ECONOMICS.md) :\n\n- Coût par heure diffusée = ingestion + diffusion + stockage replay\n- Coût par spectateur actif = coût variable / viewer-minutes\n- Marge brute = revenus affiliés nets - coût streaming attribuable\n\n**Données manquantes** : Tarifs Cloudflare Stream réels, factures Firebase, taux de clics affiliation, commissions réelles Amazon/Awin.\n\n**À noter** : Ne pas coûter Realtime/SFU dans le scénario MVP — feature non activée.",
    sources: ['docs/business/UNIT_ECONOMICS.md'],
    gaps: 'Toutes les valeurs sont à remplir après le pilote',
  },
  'CH-26': {
    id: 'CH-26', section: 'S9', title: 'Stratégie cold start', label: 'HYPOTHESIS',
    headline: "Recruter des créateurs AVANT d'ouvrir au public.",
    summary: "Résoudre le problème poule/œuf par le recrutement actif et les lives programmés.",
    content: "**Principe** : Créateurs recrutés avant l'ouverture publique. Lives programmés à l'avance. Audiences invitées par les créateurs.\n\n**Beachhead** : Une région où les 3 terrains se croisent (montagne + savoir-faire + tourisme) — Alpes, Pyrénées, ou Massif Central.\n\n**Premier territoire pilote** (0-6 mois) :\n- 1 région, 3 terrains\n- Première cohorte de créateurs recrutés et accompagnés\n- Lives programmés chaque semaine\n\n**Résolution du problème à deux faces** : Le contenu existe avant l'audience — pas l'inverse.",
    sources: ['PDF page 11', 'docs/growth/GO_TO_MARKET.md'],
    gaps: 'Stratégie définie, non exécutée — HYPOTHESIS',
  },
  'CH-27': {
    id: 'CH-27', section: 'S9', title: 'Acquisition créateurs', label: 'MISSING',
    headline: "Objectif 15–20 créateurs pilotes.",
    summary: "Protocole d'acquisition documenté, contacts réels à lister.",
    content: "**Profils cibles** : Guides de montagne, artisans locaux, chefs de cuisine, musiciens en coulisses\n\n**Protocole** :\n1. Identifier via réseaux sociaux (Instagram, YouTube) et réseaux filières\n2. Contact direct avec proposition de valeur claire\n3. Accompagnement pour le premier live\n4. Feedbacks structurés → amélioration produit\n\n**Objectif** : 15–20 créateurs pilotes (source : pitch3.html) — il s'agit d'un objectif, pas de la réalité actuelle.\n\n**État actuel** : Collection Firestore `pilots` vide au 2026-12-08.",
    sources: ['docs/growth/CREATOR_ACQUISITION.md'],
    gaps: 'Contacts réels à exporter depuis Admin Creator Pilots (D08) — collection vide',
  },
  'CH-28': {
    id: 'CH-28', section: 'S9', title: 'Acquisition spectateurs', label: 'HYPOTHESIS',
    headline: "Partage, SEO, QR codes, partenariats filières.",
    summary: "Canaux d'acquisition spectateurs identifiés, non testés.",
    content: "**Canaux identifiés** :\n- Partage natif (share sheet intégré, watermark canvas)\n- SEO via profils créateurs publics indexables\n- QR codes sur les terrains (trails, ateliers, offices de tourisme)\n- Partenariats avec filières (relais de communication chambres de métiers)\n- Partenariats offices de tourisme (relais digital voyageurs)\n\nTous ces canaux sont en mode \"organique zéro coût\" pour le pilote — aucune dépense publicitaire prévue à ce stade.",
    sources: ['docs/growth/MARKETING_AND_GROWTH.md', 'docs/growth/GO_TO_MARKET.md'],
    gaps: "Tous les canaux sont hypothétiques — pas de données d'acquisition",
  },
  'CH-29': {
    id: 'CH-29', section: 'S10', title: 'Traction réelle', label: 'LIVE',
    headline: "Le produit fonctionne. Il reste à prouver l'usage.",
    summary: "Données extraites de Firestore le 2026-12-08. Production uniquement.",
    content: "**MVP en ligne** sur vuvio.app depuis Novembre 2026. Toutes les fonctionnalités core sont opérationnelles.\n\n**Ce que le pilote doit prouver** (PDF page 10) :\n- Les spectateurs reviennent-ils ? (Part de retour < 7 jours)\n- Le live retient-il ? (Temps moyen par live)\n- Les créateurs diffusent-ils souvent ? (Lives/créateur/mois)\n- Le sac à dos convertit-il ? (Clics et achats depuis le panneau)\n\n**Note** : \"Pas encore d'utilisateurs publics : le produit est prêt, l'ouverture se fera avec le pilote.\" (PDF page 10)",
    tractionData: true,
    sources: ['Firestore (extraction 2026-12-08T02:16 UTC)', 'PDF page 10'],
    gaps: "Pas de créateurs pilotes confirmés. Pas de données d'engagement vidéo (viewer-minutes non collectés). Comptes de test non exclus.",
  },
  'CH-30': {
    id: 'CH-30', section: 'S10', title: 'Plan de validation — Hypothèses H01–H10', label: 'HYPOTHESIS',
    headline: "Hypothèses documentées, plan de test défini.",
    summary: "H01–H10 : les hypothèses critiques à valider pendant le pilote.",
    content: "**Hypothèses clés** (source : docs/strategy/ASSUMPTIONS_AND_VALIDATION.md) :\n\n- **H01** : Le format live POV retient l'audience plus que le live face caméra\n- **H02** : La fatigue du contenu mis en scène crée une demande d'authenticité\n- **H03** : L'entrée par activité > entrée par compte pour découvrir un créateur inconnu\n- **H04** : Le Globe génère une découverte géographique organique\n- **H05** : Le sac à dos génère des clics d'achat significatifs pendant le live\n- **H06** : Les créateurs artisans et guides sont prêts à diffuser régulièrement\n- **H07** : Les filières sont prêtes à financer des séries de lives\n- **H08** : La durée moyenne de visionnage dépasse 5 minutes\n- **H09** : Le taux de retour des spectateurs sous 7 jours dépasse 20%\n- **H10** : L'affiliation génère un revenu > coût de streaming dès 50 spectateurs\n\nToutes ces hypothèses sont non testées au 2026-12-08.",
    sources: ['docs/strategy/ASSUMPTIONS_AND_VALIDATION.md'],
    gaps: null,
  },
  'CH-31': {
    id: 'CH-31', section: 'S11', title: "L'équipe", label: 'LIVE',
    headline: "Un profil produit et technique, un profil marché et partenariats.",
    summary: "Alexandre Ranson (Produit & Tech) + Cécilia Ranson (Marketing & Partenariats)",
    team: [
      {
        name: 'Alexandre Ranson',
        role: 'Cofondateur · Produit & Technologie',
        bio: "Formation en informatique et génie logiciel. Parcours dans la musique et la production, notamment à New York. Porte le produit et son développement technique : architecture, diffusion live, expérience utilisateur.",
        skills: ['Produit', 'Développement', 'Vidéo live', 'UX', 'Production audio-vidéo'],
        missing: "Expérience internationale (pays, durée), projets musicaux (labels, artistes)",
      },
      {
        name: 'Cécilia Ranson',
        role: 'Cofondatrice · Marketing, Stratégie & Partenariats',
        bio: "Expérience en marketing, stratégie et développement de marché, notamment chez leboncoin. Sur Vuvio : positionnement, partenariats avec marques, filières et territoires, communauté de créateurs.",
        skills: ['Marketing', 'Stratégie', 'Partenariats', 'Communauté'],
        missing: 'Formation, % temps dédié à Vuvio',
      },
    ],
    content: "**Déjà fait ensemble** : Positionnement, conception et mise en ligne du MVP, choix des terrains de lancement.\n\n**À renforcer avec l'incubation** : Expertise tourisme et filières métiers, acquisition de créateurs, conseil juridique.",
    sources: ['PDF page 12', 'docs/pitch-factory/EQUIPE.md'],
    gaps: 'Biographies complètes non validées — D01. Photos disponibles dans le PDF page 12.',
  },
  'CH-32': {
    id: 'CH-32', section: 'S11', title: 'Technologie', label: 'LIVE',
    headline: "React · Firebase · Cloudflare Stream · WebRTC",
    summary: "Stack moderne, cloud-native, conçu pour le live POV mobile.",
    content: "**Frontend** : React (Vite), MapLibre GL, react-globe.gl\n\n**Backend** : Firebase (Firestore + Auth + Storage + Functions), Cloud Run (Node.js)\n\n**Streaming** : Cloudflare Stream (HLS/CDN), WebRTC WHIP/WHEP (ingestion)\n\n**Affiliation** : Amazon PA API v5, Awin (backend Cloud Run)\n\n**Production** : vuvio-bf328.web.app (Firebase Hosting)\n\n**Avantage technique** : Live POV bas-coût depuis mobile, accessible sans application native, infrastructure serverless sans équipe ops.",
    sources: ['docs/streaming/', 'docs/ops/admin-audit/ADMIN.md'],
    gaps: 'Chemin WHIP→HLS à revalider sur appareil réel (C10)',
  },
  'CH-33': {
    id: 'CH-33', section: 'S12', title: 'Risques et mitigation', label: 'HYPOTHESIS',
    headline: "6 risques identifiés avec stratégies de mitigation.",
    summary: "Risques opérationnels, techniques, réglementaires documentés.",
    content: "Risques identifiés avec stratégies de mitigation documentées. Toutes les mitigations sont hypothétiques — non testées.",
    risks: [
      { risk: 'Un live peut être creux', mitigation: 'Formats préparés avec le créateur, lives courts, replay des temps forts' },
      { risk: 'Réseau faible en extérieur', mitigation: 'Qualité adaptative, enregistrement local, replay différé' },
      { risk: 'Plateforme à deux faces (cold start)', mitigation: "Créateurs recrutés avant l'ouverture publique ; lives programmés à l'avance" },
      { risk: 'Droit à l\'image & RGPD', mitigation: 'Charte de tournage, consentement des personnes filmées, floutage' },
      { risk: 'Modération du direct (DSA)', mitigation: 'Signalement, coupure de live, modération humaine pendant le pilote' },
      { risk: 'Sécurité du créateur', mitigation: "Aucune interaction exigée pendant l'effort ; charte pour les activités à risque" },
    ],
    sources: ['PDF page 11'],
    gaps: null,
  },
  'CH-34': {
    id: 'CH-34', section: 'S12', title: 'Feuille de route — 18 mois', label: 'FORECAST',
    headline: "18 mois pour valider l'usage et le premier revenu.",
    summary: "Trois phases : territoire pilote → premiers revenus → étendre.",
    content: "Cette feuille de route est une projection, pas un plan validé. Tous les jalons dépendent des résultats du pilote.",
    roadmap: [
      { phase: '0–6 mois', title: 'Territoire pilote', items: ['1 région (montagne + savoir-faire + tourisme)', 'Première cohorte de créateurs recrutés et accompagnés', 'Lives programmés chaque semaine'] },
      { phase: '6–12 mois', title: 'Premiers revenus', items: ['Affiliation active sur le sac à dos', '1 partenaire par terrain : marque + filière + office de tourisme', 'Replay & Recap en production'] },
      { phase: '12–18 mois', title: 'Étendre', items: ["Nouveaux thèmes (lifestyle, mode, événements)", 'Outils pour les créateurs réguliers', "Préparation d'une levée de fonds"] },
    ],
    sources: ['PDF page 11', 'docs/strategy/STRATEGIC_DECISIONS.md'],
    gaps: null,
  },
  'CH-35': {
    id: 'CH-35', section: 'S12', title: 'Besoin de financement', label: 'HYPOTHESIS',
    headline: "75 000 € · 9–12 mois de runway",
    summary: "Budget estimé avec répartition par poste. Montant à confirmer avec l'incubateur.",
    content: "**Note critique** : Le PDF officiel (Novembre 2026) indique \"Le montant sera établi avec l'incubateur\". Le chiffre de 75 000 € provient de pitch3.html et doit être validé.\n\n**Runway annoncé** : 9–12 mois — cohérence avec rémunération des fondateurs à clarifier (C06, D09).\n\n**Utilisation** : Infrastructure de diffusion · Pilote créateurs · Partenariats + acquisition spectateurs · Juridique et conformité",
    budgetData: true,
    sources: ['pitch3.html', 'docs/pitch-factory/PITCH-FRENCH-TECH-STORYBOARD.md'],
    gaps: "Rémunération fondateurs incluse ou non ? — D09 bloquant",
  },
  'CH-36': {
    id: 'CH-36', section: 'S12', title: 'Ce que nous cherchons', label: 'MISSING',
    headline: "Passer d'un produit qui marche à un usage prouvé.",
    summary: "Statut des accompagnements recherchés.",
    programs: true,
    content: "**Accompagnement recherché** :\n- Business plan et chiffrage du modèle à partir des données du pilote\n- Mises en relation : chambres de métiers et CFA, offices de tourisme, marques d'équipement\n- Financements non dilutifs : prêts d'honneur, aides à l'innovation\n- Appui juridique : droit à l'image, conditions d'utilisation, obligations DSA\n\n**Financement** :\n- Infrastructure de diffusion\n- Recrutement, équipement et accompagnement des premiers créateurs\n- Partenariats + acquisition des spectateurs\n- Juridique et conformité",
    sources: ['PDF page 13'],
    gaps: 'Statut exact de chaque accompagnement à confirmer — D04',
  },
};

function getChaptersForVersion(versionId) {
  if (versionId === 'master') return Object.keys(CHAPTERS);
  return VERSION_CHAPTERS[versionId] || Object.keys(CHAPTERS);
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function esc(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function markdownToHtml(text) {
  if (!text) return '';
  return esc(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/```[\s\S]*?```/g, (m) => {
      const code = m.replace(/```[^\n]*\n?/, '').replace(/```$/, '');
      return `<pre><code>${code}</code></pre>`;
    })
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');
}

function renderContent(text) {
  if (!text) return '';
  // Handle code blocks first (before escaping)
  const parts = text.split(/(```[\s\S]*?```)/g);
  return parts.map(part => {
    if (part.startsWith('```')) {
      const code = part.replace(/```[^\n]*\n?/, '').replace(/\n?```$/, '');
      return `<pre><code>${esc(code)}</code></pre>`;
    }
    return esc(part)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>')
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>');
  }).join('');
}

function labelBadge(labelKey) {
  const cfg = LABEL_CONFIG[labelKey] || LABEL_CONFIG.MISSING;
  return `<span class="badge badge-${labelKey.toLowerCase()}" style="background:${cfg.bg};color:${cfg.color};border:1px solid ${cfg.color}40">${cfg.label}</span>`;
}

function boolCell(val) {
  if (val === true)      return '<span class="check yes">✓</span>';
  if (val === 'partiel') return '<span class="check partial">∼</span>';
  return '<span class="check no">—</span>';
}

// ── Section renderers ─────────────────────────────────────────────────────────

function renderStats(stats) {
  if (!stats || !stats.length) return '';
  return `<div class="stats-grid">${stats.map(s => `
    <div class="stat-card">
      <div class="stat-value">${esc(s.value)}</div>
      <div class="stat-label">${esc(s.label)}</div>
      ${s.source ? `<div class="stat-source">${esc(s.source)}</div>` : ''}
    </div>`).join('')}</div>`;
}

function renderComparison(comparison) {
  if (!comparison) return '';
  const cols = [
    { key: 'pov',       label: 'Vue POV' },
    { key: 'activity',  label: 'Entrée activité' },
    { key: 'globe',     label: 'Globe' },
    { key: 'noAccount', label: 'Sans compte' },
  ];
  return `<div class="table-wrap"><table class="comparison-table">
    <thead><tr>
      <th>Acteur</th>
      ${cols.map(c => `<th>${c.label}</th>`).join('')}
    </tr></thead>
    <tbody>${comparison.map(row => `
      <tr class="${row.actor === 'Vuvio' ? 'vuvio-row' : ''}">
        <td><strong>${esc(row.actor)}</strong></td>
        ${cols.map(c => `<td>${boolCell(row[c.key])}</td>`).join('')}
      </tr>`).join('')}
    </tbody>
  </table></div>`;
}

function renderFeatures(features) {
  if (!features) return '';
  return `<div class="feature-list">${features.map(f => `
    <div class="feature-item">
      <div class="feature-status">${labelBadge(f.status)}</div>
      <div class="feature-info">
        <span class="feature-name">${esc(f.name)}</span>
        <span class="feature-desc">${esc(f.desc)}</span>
      </div>
    </div>`).join('')}</div>`;
}

function renderTeam(team) {
  if (!team) return '';
  return `<div class="team-grid">${team.map(m => `
    <div class="team-card">
      <div class="team-avatar">${esc(m.name[0])}</div>
      <div class="team-info">
        <div class="team-name">${esc(m.name)}</div>
        <div class="team-role">${esc(m.role)}</div>
        <p class="team-bio">${esc(m.bio)}</p>
        <div class="team-skills">${(m.skills || []).map(s => `<span class="skill-tag">${esc(s)}</span>`).join('')}</div>
        ${m.missing ? `<div class="team-missing">⚠ Manquant : ${esc(m.missing)}</div>` : ''}
      </div>
    </div>`).join('')}</div>`;
}

function renderRisks(risks) {
  if (!risks) return '';
  return `<div class="table-wrap"><table class="risks-table">
    <thead><tr><th>Risque</th><th>Mitigation</th></tr></thead>
    <tbody>${risks.map(r => `
      <tr>
        <td>${esc(r.risk)}</td>
        <td>${esc(r.mitigation)}</td>
      </tr>`).join('')}
    </tbody>
  </table></div>`;
}

function renderRoadmap(roadmap) {
  if (!roadmap) return '';
  return `<div class="roadmap">${roadmap.map((phase, i) => `
    <div class="roadmap-phase">
      <div class="roadmap-phase-header">
        <div class="roadmap-phase-num">${i+1}</div>
        <div>
          <div class="roadmap-phase-period">${esc(phase.phase)}</div>
          <div class="roadmap-phase-title">${esc(phase.title)}</div>
        </div>
      </div>
      <ul class="roadmap-items">${phase.items.map(it => `<li>${esc(it)}</li>`).join('')}</ul>
    </div>`).join('')}</div>`;
}

function renderBudget() {
  return `
    <div class="budget-total">Budget estimé : <strong>${BUDGET.total.toLocaleString('fr-FR')} ${BUDGET.currency}</strong></div>
    <p class="budget-note">${esc(BUDGET.note)}</p>
    <div class="budget-bars">${BUDGET.items.map(item => `
      <div class="budget-item">
        <div class="budget-item-header">
          <span>${esc(item.label)}</span>
          <span><strong>${item.pct}%</strong> — ${item.amount.toLocaleString('fr-FR')} €</span>
        </div>
        <div class="budget-bar-bg">
          <div class="budget-bar-fill" style="width:${item.pct}%"></div>
        </div>
      </div>`).join('')}</div>`;
}

function renderTraction() {
  return `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-value">${TRACTION.sessions.prod}</div>
        <div class="stat-label">Sessions (prod)</div>
        <div class="stat-source">Période ${TRACTION.period.start} → ${TRACTION.period.end}</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${TRACTION.uniqueVisitors.prod}</div>
        <div class="stat-label">Visiteurs uniques (prod)</div>
        <div class="stat-source">anonymousId distincts</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${TRACTION.usersFirestore.count}</div>
        <div class="stat-label">Comptes Firestore</div>
        <div class="stat-source">Test inclus</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${TRACTION.activeLives.count}</div>
        <div class="stat-label">Lives documentés</div>
        <div class="stat-source">Documents Firestore</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${TRACTION.signupEvents.prod}</div>
        <div class="stat-label">Événements sign_up (prod)</div>
        <div class="stat-source">Firebase Analytics</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${TRACTION.waitlist.count}</div>
        <div class="stat-label">E-mails waitlist actifs</div>
        <div class="stat-source">Pas le total historique</div>
      </div>
    </div>
    <p class="traction-note">${esc(TRACTION.note)}</p>
    <p class="traction-note">Acquisition principale : Direct (${TRACTION.acquisition.direct}) · Google (${TRACTION.acquisition.google}) · LinkedIn (${TRACTION.acquisition.linkedin})</p>`;
}

function renderPrograms() {
  return `<div class="programs-list">${PROGRAMS.map(p => `
    <div class="program-item program-${p.status}">
      <div class="program-emoji">${p.emoji}</div>
      <div class="program-info">
        <div class="program-name">${esc(p.name)}</div>
        <div class="program-note">${esc(p.note)}</div>
      </div>
    </div>`).join('')}</div>`;
}

function renderOdds(odds) {
  if (!odds) return '';
  return `<div class="odds-grid">${odds.map(o => `
    <div class="odd-card">
      <div class="odd-num">ODD ${esc(o.num)}</div>
      <div class="odd-title">${esc(o.title)}</div>
      <div class="odd-targets">Cibles : ${esc(o.targets)}</div>
      <p class="odd-desc">${esc(o.desc)}</p>
    </div>`).join('')}</div>`;
}

function renderRevenueItems(items) {
  if (!items) return '';
  return `<div class="table-wrap"><table class="revenue-table">
    <thead><tr><th>Source</th><th>Payeur</th><th>Timing</th><th>Statut</th></tr></thead>
    <tbody>${items.map(it => `
      <tr>
        <td><strong>${esc(it.label)}</strong></td>
        <td>${esc(it.payer)}</td>
        <td>${esc(it.timing)}</td>
        <td>${labelBadge(it.label2)}</td>
      </tr>`).join('')}
    </tbody>
  </table></div>`;
}

// ── Chapter renderer ──────────────────────────────────────────────────────────

function renderChapter(ch, chapterIndex) {
  const cfg = LABEL_CONFIG[ch.label] || LABEL_CONFIG.MISSING;
  let html = `<section class="chapter" id="${ch.id}">
    <div class="chapter-header">
      <div class="chapter-meta">
        <span class="chapter-id">${ch.id}</span>
        ${labelBadge(ch.label)}
      </div>
      <h2 class="chapter-title">${esc(ch.title)}</h2>
      ${ch.headline ? `<p class="chapter-headline">${esc(ch.headline)}</p>` : ''}
    </div>`;

  if (ch.summary) {
    html += `<div class="summary-box"><p>${esc(ch.summary)}</p></div>`;
  }

  if (ch.content) {
    html += `<div class="chapter-content"><p>${renderContent(ch.content)}</p></div>`;
  }

  if (ch.stats) html += renderStats(ch.stats);
  if (ch.comparison) html += renderComparison(ch.comparison);
  if (ch.features) html += renderFeatures(ch.features);
  if (ch.team) html += renderTeam(ch.team);
  if (ch.risks) html += renderRisks(ch.risks);
  if (ch.roadmap) html += renderRoadmap(ch.roadmap);
  if (ch.odds) html += renderOdds(ch.odds);
  if (ch.revenueItems) html += renderRevenueItems(ch.revenueItems);
  if (ch.budgetData) html += renderBudget();
  if (ch.tractionData) html += renderTraction();
  if (ch.programs) html += renderPrograms();

  if (ch.sources && ch.sources.length) {
    html += `<div class="sources"><strong>Sources :</strong> ${ch.sources.map(s => `<span class="source-tag">${esc(s)}</span>`).join(' ')}</div>`;
  }
  if (ch.gaps) {
    html += `<div class="gaps-box">⚠ <strong>Lacune :</strong> ${esc(ch.gaps)}</div>`;
  }

  html += `</section>`;
  return html;
}

// ── TOC ───────────────────────────────────────────────────────────────────────

function renderTOC(version, chapterIds) {
  const sectionsInVersion = SECTIONS.filter(s =>
    s.chapters.some(cid => chapterIds.includes(cid))
  );

  let html = `<div class="toc-page page-break">
    <h1 class="toc-title">Table des matières</h1>
    <div class="toc-sections">`;

  sectionsInVersion.forEach((section, si) => {
    const sChapters = section.chapters.filter(cid => chapterIds.includes(cid));
    if (!sChapters.length) return;
    html += `<div class="toc-section">
      <div class="toc-section-header">
        <span class="toc-section-num">${si + 1}</span>
        <span class="toc-section-title">${esc(section.title)}</span>
      </div>
      <div class="toc-chapters">${sChapters.map(cid => {
        const ch = CHAPTERS[cid];
        const cfg = LABEL_CONFIG[ch.label] || LABEL_CONFIG.MISSING;
        return `<a href="#${cid}" class="toc-chapter">
          <span class="toc-ch-dot" style="background:${cfg.color}"></span>
          <span class="toc-ch-id">${ch.id}</span>
          <span class="toc-ch-title">${esc(ch.title)}</span>
        </a>`;
      }).join('')}</div>
    </div>`;
  });

  html += `</div></div>`;
  return html;
}

// ── Main HTML builder ─────────────────────────────────────────────────────────

function buildHTML(version) {
  const chapterIds = getChaptersForVersion(version.id);
  const chapterCount = chapterIds.length;
  const today = '2026-12-09';

  const sectionsInVersion = SECTIONS.filter(s =>
    s.chapters.some(cid => chapterIds.includes(cid))
  );

  // Build body content
  let bodyContent = '';

  sectionsInVersion.forEach((section, si) => {
    const sChapters = section.chapters.filter(cid => chapterIds.includes(cid));
    if (!sChapters.length) return;

    // Section divider
    bodyContent += `<div class="section-divider page-break">
      <div class="section-divider-num">Section ${si + 1}</div>
      <div class="section-divider-title">${esc(section.title)}</div>
    </div>`;

    sChapters.forEach((cid, ci) => {
      bodyContent += renderChapter(CHAPTERS[cid], ci);
    });
  });

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Vuvio — ${esc(version.label)} — ${today}</title>
<style>
/* ── Variables ── */
:root {
  --bg: #071522;
  --bg2: #0d2035;
  --bg3: #142840;
  --cyan: #22dbe6;
  --green: #00E5A0;
  --purple: #a876ef;
  --orange: #FF9500;
  --text: #e8f4f8;
  --text2: #8db4c8;
  --accent: ${version.color};
  --border: rgba(34,219,230,0.15);
}

/* ── Reset ── */
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
html { font-size: 16px; }
body {
  font-family: -apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', system-ui, sans-serif;
  background: var(--bg);
  color: var(--text);
  line-height: 1.65;
}

/* ── Cover ── */
.cover {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 40px;
  text-align: center;
  background: radial-gradient(ellipse at center top, #0a2a44 0%, var(--bg) 70%);
  position: relative;
  overflow: hidden;
}
.cover::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 20% 80%, rgba(34,219,230,0.06) 0%, transparent 50%),
    radial-gradient(circle at 80% 20%, rgba(0,229,160,0.04) 0%, transparent 50%);
  pointer-events: none;
}
.cover-logo {
  font-size: 11px;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 20px;
  opacity: 0.8;
}
.cover-title {
  font-size: clamp(72px, 10vw, 120px);
  font-weight: 800;
  letter-spacing: -0.03em;
  color: #fff;
  line-height: 1;
  margin-bottom: 16px;
}
.cover-tagline {
  font-size: 20px;
  color: var(--text2);
  font-style: italic;
  margin-bottom: 48px;
}
.cover-line {
  width: 80px;
  height: 2px;
  background: var(--accent);
  margin: 0 auto 32px;
}
.cover-version {
  font-size: 24px;
  font-weight: 700;
  color: var(--accent);
  margin-bottom: 8px;
}
.cover-desc {
  font-size: 14px;
  color: var(--text2);
  margin-bottom: 48px;
}
.cover-meta {
  font-size: 12px;
  color: var(--text2);
  opacity: 0.6;
  margin-top: 40px;
}

/* ── TOC ── */
.toc-page {
  padding: 60px 60px;
  background: var(--bg2);
}
.toc-title {
  font-size: 36px;
  font-weight: 700;
  color: var(--text);
  margin-bottom: 40px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}
.toc-sections { display: flex; flex-direction: column; gap: 24px; }
.toc-section {}
.toc-section-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}
.toc-section-num {
  width: 28px; height: 28px;
  border-radius: 50%;
  background: var(--accent);
  color: var(--bg);
  font-weight: 700;
  font-size: 12px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.toc-section-title {
  font-size: 15px;
  font-weight: 700;
  color: var(--text);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.toc-chapters { display: flex; flex-direction: column; gap: 4px; padding-left: 40px; }
.toc-chapter {
  display: flex; align-items: center; gap: 10px;
  color: var(--text2);
  text-decoration: none;
  font-size: 13px;
  padding: 3px 0;
  transition: color 0.2s;
}
.toc-chapter:hover { color: var(--cyan); }
.toc-ch-dot {
  width: 7px; height: 7px;
  border-radius: 50%;
  flex-shrink: 0;
}
.toc-ch-id {
  font-family: monospace;
  font-size: 11px;
  opacity: 0.6;
  min-width: 48px;
}
.toc-ch-title { }

/* ── Section divider ── */
.section-divider {
  min-height: 400px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: radial-gradient(ellipse at center, var(--bg3) 0%, var(--bg) 70%);
  text-align: center;
  padding: 60px;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}
.section-divider-num {
  font-size: 11px;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 16px;
  opacity: 0.8;
}
.section-divider-title {
  font-size: clamp(32px, 5vw, 56px);
  font-weight: 800;
  color: #fff;
  letter-spacing: -0.02em;
}

/* ── Chapter ── */
.chapter {
  max-width: 900px;
  margin: 0 auto;
  padding: 60px 60px 48px;
  border-bottom: 1px solid var(--border);
}
.chapter-header { margin-bottom: 28px; }
.chapter-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}
.chapter-id {
  font-family: monospace;
  font-size: 11px;
  color: var(--text2);
  opacity: 0.7;
  background: var(--bg3);
  padding: 2px 8px;
  border-radius: 4px;
}
.chapter-title {
  font-size: 32px;
  font-weight: 800;
  color: #fff;
  letter-spacing: -0.02em;
  line-height: 1.2;
  margin-bottom: 10px;
}
.chapter-headline {
  font-size: 17px;
  font-style: italic;
  color: var(--text2);
  line-height: 1.5;
}

/* ── Badge ── */
.badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  white-space: nowrap;
}

/* ── Summary box ── */
.summary-box {
  background: var(--bg2);
  border-left: 3px solid var(--accent);
  padding: 16px 20px;
  border-radius: 0 8px 8px 0;
  margin-bottom: 24px;
}
.summary-box p {
  color: var(--text2);
  font-size: 15px;
  line-height: 1.6;
}

/* ── Content ── */
.chapter-content {
  font-size: 15px;
  color: var(--text);
  line-height: 1.75;
  margin-bottom: 28px;
}
.chapter-content p { margin-bottom: 14px; }
.chapter-content strong { color: #fff; }
.chapter-content em { color: var(--cyan); font-style: italic; }
.chapter-content code {
  background: var(--bg3);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 13px;
  color: var(--cyan);
}
.chapter-content pre {
  background: var(--bg3);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 16px;
  overflow-x: auto;
  margin: 16px 0;
}
.chapter-content pre code {
  background: none;
  padding: 0;
  font-size: 13px;
}

/* ── Stats grid ── */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
  margin: 24px 0;
}
.stat-card {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 20px 16px;
  text-align: center;
}
.stat-value {
  font-size: 28px;
  font-weight: 800;
  color: var(--cyan);
  line-height: 1.1;
  margin-bottom: 6px;
}
.stat-label {
  font-size: 12px;
  color: var(--text2);
  line-height: 1.4;
}
.stat-source {
  font-size: 10px;
  color: var(--text2);
  opacity: 0.6;
  margin-top: 6px;
  font-style: italic;
}

/* ── Comparison table ── */
.table-wrap { overflow-x: auto; margin: 24px 0; }
.comparison-table, .risks-table, .revenue-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}
.comparison-table th, .risks-table th, .revenue-table th {
  background: var(--bg3);
  color: var(--text2);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 10px 14px;
  text-align: left;
  border-bottom: 1px solid var(--border);
}
.comparison-table td, .risks-table td, .revenue-table td {
  padding: 10px 14px;
  border-bottom: 1px solid rgba(255,255,255,0.05);
  color: var(--text2);
}
.comparison-table tr:hover td, .risks-table tr:hover td, .revenue-table tr:hover td {
  background: var(--bg2);
}
.vuvio-row td {
  color: var(--cyan) !important;
  font-weight: 700;
}
.check { font-size: 16px; display: block; text-align: center; }
.check.yes { color: var(--green); }
.check.partial { color: var(--orange); }
.check.no { color: rgba(255,255,255,0.2); }

/* ── Features ── */
.feature-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin: 24px 0;
}
.feature-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 16px;
  background: var(--bg2);
  border-radius: 8px;
  border: 1px solid var(--border);
}
.feature-status { flex-shrink: 0; padding-top: 1px; }
.feature-info { display: flex; flex-direction: column; gap: 2px; }
.feature-name { font-weight: 600; font-size: 14px; color: var(--text); }
.feature-desc { font-size: 13px; color: var(--text2); }

/* ── Team ── */
.team-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
  margin: 24px 0;
}
.team-card {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 24px;
  display: flex;
  gap: 16px;
}
.team-avatar {
  width: 48px; height: 48px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--accent), var(--cyan));
  color: var(--bg);
  font-weight: 800;
  font-size: 20px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.team-info { flex: 1; }
.team-name { font-size: 16px; font-weight: 700; color: #fff; margin-bottom: 2px; }
.team-role { font-size: 12px; color: var(--accent); margin-bottom: 10px; }
.team-bio { font-size: 13px; color: var(--text2); line-height: 1.5; margin-bottom: 10px; }
.team-skills { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
.skill-tag {
  background: var(--bg3);
  border: 1px solid var(--border);
  color: var(--text2);
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 4px;
}
.team-missing {
  font-size: 11px;
  color: #FF6B6B;
  opacity: 0.8;
  margin-top: 4px;
}

/* ── Risks ── */
.risks-table td:first-child { color: #FF9500; font-weight: 600; }

/* ── Roadmap ── */
.roadmap {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin: 24px 0;
}
.roadmap-phase {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 20px;
  border-left: 3px solid var(--accent);
}
.roadmap-phase-header {
  display: flex; align-items: center; gap: 14px;
  margin-bottom: 12px;
}
.roadmap-phase-num {
  width: 32px; height: 32px;
  border-radius: 50%;
  background: var(--accent);
  color: var(--bg);
  font-weight: 700;
  font-size: 14px;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.roadmap-phase-period { font-size: 11px; color: var(--accent); font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
.roadmap-phase-title { font-size: 16px; font-weight: 700; color: #fff; }
.roadmap-items { list-style: none; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.roadmap-items li {
  font-size: 14px;
  color: var(--text2);
  padding-left: 20px;
  position: relative;
}
.roadmap-items li::before {
  content: '→';
  position: absolute; left: 0;
  color: var(--accent);
}

/* ── Budget ── */
.budget-total {
  font-size: 24px;
  color: #fff;
  margin-bottom: 8px;
}
.budget-total strong { color: var(--cyan); }
.budget-note {
  font-size: 12px;
  color: var(--text2);
  opacity: 0.7;
  margin-bottom: 20px;
}
.budget-bars { display: flex; flex-direction: column; gap: 12px; margin-top: 16px; }
.budget-item {}
.budget-item-header {
  display: flex; justify-content: space-between;
  font-size: 14px; color: var(--text2);
  margin-bottom: 6px;
}
.budget-item-header strong { color: var(--cyan); }
.budget-bar-bg {
  height: 8px;
  background: var(--bg3);
  border-radius: 4px;
  overflow: hidden;
}
.budget-bar-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--accent), var(--cyan));
  border-radius: 4px;
  transition: width 0.3s;
}

/* ── ODD ── */
.odds-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 16px;
  margin: 24px 0;
}
.odd-card {
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 20px;
}
.odd-num { font-size: 11px; font-weight: 700; color: var(--green); text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 6px; }
.odd-title { font-size: 16px; font-weight: 700; color: #fff; margin-bottom: 4px; }
.odd-targets { font-size: 11px; color: var(--accent); margin-bottom: 10px; }
.odd-desc { font-size: 13px; color: var(--text2); line-height: 1.5; }

/* ── Programs ── */
.programs-list { display: flex; flex-direction: column; gap: 12px; margin: 20px 0; }
.program-item {
  display: flex; align-items: center; gap: 14px;
  background: var(--bg2);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 14px 16px;
}
.program-emoji { font-size: 20px; }
.program-name { font-size: 15px; font-weight: 600; color: #fff; }
.program-note { font-size: 13px; color: var(--text2); }

/* ── Traction ── */
.traction-note { font-size: 12px; color: var(--text2); opacity: 0.7; font-style: italic; margin-top: 8px; }

/* ── Revenue table ── */
.revenue-table td:last-child { text-align: left; }

/* ── Sources / Gaps ── */
.sources {
  margin-top: 32px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
  font-size: 12px;
  color: var(--text2);
  opacity: 0.7;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.source-tag {
  background: var(--bg3);
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 11px;
}
.gaps-box {
  margin-top: 12px;
  background: rgba(255,107,107,0.08);
  border: 1px solid rgba(255,107,107,0.3);
  border-radius: 8px;
  padding: 12px 16px;
  font-size: 13px;
  color: #FF6B6B;
  line-height: 1.5;
}

/* ── Page break ── */
.page-break { page-break-before: always; }

/* ── Print ── */
@media print {
  :root {
    --bg: #ffffff;
    --bg2: #f5f8fa;
    --bg3: #e8ecf0;
    --text: #0d1b2a;
    --text2: #4a6070;
    --border: rgba(0,0,0,0.12);
  }
  body { background: white; color: #0d1b2a; font-size: 12pt; }
  .cover {
    background: white !important;
    border-bottom: 3px solid ${version.color};
    min-height: 50vh;
  }
  .cover-title { color: #0d1b2a; font-size: 72pt; }
  .cover-tagline { color: #4a6070; }
  .cover::before { display: none; }
  .section-divider { background: #f5f8fa; min-height: 180px; }
  .section-divider-title { color: #0d1b2a; }
  .chapter { padding: 32px 40px; }
  .chapter-title { color: #0d1b2a; }
  .chapter-headline { color: #4a6070; }
  .summary-box { background: #f5f8fa; }
  .stat-card { background: #f5f8fa; border-color: #e0e8ef; }
  .stat-value { color: ${version.color}; }
  .team-card { background: #f5f8fa; }
  .roadmap-phase { background: #f5f8fa; }
  .odd-card { background: #f5f8fa; }
  .program-item { background: #f5f8fa; }
  .feature-item { background: #f5f8fa; }
  .toc-page { background: #f5f8fa; }
  a { color: inherit; text-decoration: none; }
  .page-break { page-break-before: always; }
  .chapter { page-break-after: always; }
  @page { margin: 2cm; }
}
</style>
</head>
<body>

<!-- Cover -->
<div class="cover">
  <div class="cover-logo">Vuvio · Dossier Stratégique</div>
  <div class="cover-title">VUVIO</div>
  <div class="cover-tagline">Le monde, vu de l'intérieur.</div>
  <div class="cover-line"></div>
  <div class="cover-version">${esc(version.label)}</div>
  <div class="cover-desc">${esc(version.desc)}</div>
  <div class="cover-meta">Version 2 · ${today} · vuvio.app</div>
</div>

${renderTOC(version, chapterIds)}

${bodyContent}

</body>
</html>`;
}

// ── Entry point ───────────────────────────────────────────────────────────────

const arg = process.argv[2];
const versionsToGenerate = arg
  ? VERSIONS.filter(v => v.id === arg)
  : VERSIONS;

if (versionsToGenerate.length === 0) {
  console.error(`Unknown version: ${arg}. Use: master | executive | incubateurs | investisseurs`);
  process.exit(1);
}

for (const version of versionsToGenerate) {
  const html = buildHTML(version);
  const outPath = join(OUT_DIR, version.filename);
  writeFileSync(outPath, html, 'utf-8');
  const size = (Buffer.byteLength(html, 'utf-8') / 1024).toFixed(0);
  const count = getChaptersForVersion(version.id).length;
  console.log(`✅ Generated: ${outPath} (${count} chapitres, ${size} KB)`);
}
