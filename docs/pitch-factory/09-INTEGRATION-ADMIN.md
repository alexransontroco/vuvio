Status: Current
Créé le : 2026-11-26

# Proposition d'intégration dans Admin

---

## État de l'Admin existant

Sections actuellement disponibles dans `/admin` :
- **Dashboard Business** : Google Sheets financier (CA, résultat, MAU)
- **Creator Pilots** : Gestion des créateurs pilotes (Firestore)
- **Docs** : Navigateur de documentation Markdown
- **Investor CRM** : Pipeline HEC ~190 profils
- **Marketing** : Outils marketing

---

## Architecture cible

L'Admin existant est organisé autour de sections techniques et de données. L'objectif est d'ajouter une section **Business & Strategy** dédiée au référentiel stratégique, avec **Pitch Factory** comme sous-section.

```
ADMIN
├── Dashboard (existant — données financières Google Sheets)
├── Creator Pilots (existant)
├── Investor CRM (existant)
├── Marketing (existant)
├── Docs (existant — navigateur Markdown)
└── Business & Strategy [NOUVEAU]
    ├── Executive Summary
    ├── Vision & Positionnement
    ├── Personas & JTBD
    ├── Market Research
    ├── Competition
    ├── Business Model
    ├── Unit Economics
    ├── Go-to-Market
    ├── Traction & KPI
    ├── Social Impact & ODD
    ├── Roadmap
    ├── Business Plan
    ├── Funding
    └── Pitch Factory [PRIORITAIRE]
        ├── Master Deck
        ├── INCO — 5 minutes
        ├── French Tech — 20 minutes
        ├── Investor Deck
        ├── Institutional Funding
        ├── Partner Deck
        ├── Scripts oraux
        ├── Questions jurys
        ├── Annexes
        └── Archives
```

---

## Évaluation : faut-il créer une nouvelle section ou étendre l'existant ?

**Option A** : Étendre `AdminDocsPage.jsx` pour inclure les documents pitch-factory
- Avantage : zéro nouveau composant, déjà accessible
- Inconvénient : `AdminDocsPage` est un navigateur générique Markdown — pas de métadonnées, pas de statut de validation, pas d'aperçu

**Option B** : Créer `AdminBusinessPage` v2 avec onglets stratégiques
- Avantage : expérience dédiée avec métadonnées (version, statut, durée)
- Inconvénient : développement plus long

**Option C** : Approche hybride — ajouter un onglet "Pitch Factory" à `AdminBusinessPage.jsx` existant
- Avantage : progressif, s'appuie sur l'existant
- Inconvénient : `AdminBusinessPage` est actuellement orienté données financières

**Recommandation** : Option C en phase 1 (ajouter onglet à AdminBusinessPage), Option B à terme.

---

## Spécifications pour Pitch Factory (v1 simple)

### Métadonnées par deck

Chaque présentation dans Pitch Factory doit afficher :

| Champ | Type | Exemple |
|---|---|---|
| Titre | Texte | "INCO Émergence — 5 minutes" |
| Version | Texte | "v1.2" |
| Date de mise à jour | Date | "2026-11-26" |
| Statut | Badge | draft / review / validated / archived |
| Public cible | Tags | ["jury INCO", "impact social"] |
| Durée | Texte | "5 minutes" |
| Nb slides | Nombre | 9 |
| Informations manquantes | Liste | ["biographies", "traction réelle"] |
| Sources associées | Liens | VISION_AND_POSITIONING, PERSONAS |
| Aperçu | Lien | Vers HTML ou PDF |

### Liste des decks à référencer

```
const PITCH_DECKS = [
  {
    id: 'master',
    title: 'Master Deck',
    description: 'Document de référence complet (35 slides)',
    status: 'draft',
    slides: 35,
    duration: null,
    audience: ['reference'],
    file: null, // À créer
    lastUpdated: null,
    missing: ['biographies', 'traction', 'marché', 'impact', 'concurrent'],
  },
  {
    id: 'inco-5min',
    title: 'INCO Émergence — 5 minutes',
    description: 'Pitch impact social pour le jury du 11-12 déc 2026',
    status: 'draft',
    slides: 9,
    duration: '5min',
    audience: ['INCO'],
    deadline: '2026-12-11',
    file: null,
    missing: ['biographies', 'traction', 'impact-social', 'odd'],
  },
  {
    id: 'french-tech-20min',
    title: 'French Tech Grand Paris — 20 minutes',
    description: 'Pitch entrepreneurial La Prépa',
    status: 'draft',
    slides: 18,
    duration: '20min',
    audience: ['french-tech'],
    file: null,
    missing: ['biographies', 'traction', 'marché', 'concurrent', 'financement'],
  },
  {
    id: 'investor-deck',
    title: 'Investor Deck',
    description: 'Business angels — 10-15 minutes',
    status: 'draft',
    slides: 12,
    duration: '10-15min',
    audience: ['business-angels'],
    file: '_archive/old-pitches/Vuvio — Pitch Investisseurs 2026.pdf',
    missing: ['traction', 'unit-economics', 'financement'],
  },
  {
    id: 'institutional',
    title: 'Financeurs institutionnels',
    description: 'Bpifrance, banques, prêts d\'honneur',
    status: 'planned',
    slides: 12,
    duration: null,
    audience: ['bpifrance', 'banques', 'prêts-honneur'],
    file: null,
    missing: ['prévisionnel', 'plan-trésorerie', 'apports'],
  },
  {
    id: 'partner-deck',
    title: 'Partner Deck',
    description: 'Marques, lieux, collectivités',
    status: 'planned',
    slides: 10,
    duration: null,
    audience: ['partenaires'],
    file: null,
    missing: ['cas-usage-partenaires', 'tarification'],
  },
];
```

---

## Plan d'implémentation

### Phase 1 — Immédiat (avant jury INCO) : zéro code, Docs existant suffit

Utiliser `AdminDocsPage` pour accéder aux fichiers de ce dossier `docs/pitch-factory/`.
Ces fichiers apparaissent déjà dans le navigateur de docs existant.

**Pas de code à écrire maintenant.**

### Phase 2 — Après INCO (janv 2027) : onglet Pitch Factory dans AdminBusinessPage

Ajouter un onglet "Pitch Factory" à `AdminBusinessPage.jsx` avec :
- Liste des decks avec métadonnées
- Badges de statut et listes d'informations manquantes
- Liens vers les fichiers HTML/PDF existants
- Liens vers les sources stratégiques

**Estimation** : 1 session de développement (2–3h).

### Phase 3 — Après validation (fév 2027) : section Business & Strategy complète

Créer `AdminStrategyPage.jsx` avec navigation par domaine.
Inclure un système de slides modulaires simple (render des sources Markdown).

**Estimation** : 2–3 sessions de développement.

### Phase 4 — Long terme : slides modulaires avec variantes

Système où chaque "bloc" de contenu peut être inclus/exclu selon la version du pitch.
Export PDF/PowerPoint à terme.

**Ne pas développer immédiatement.** Priorité produit principale reste le MVP live.

---

## Fichiers à créer ou modifier

| Action | Fichier | Phase |
|---|---|---|
| ✅ Créer | `docs/pitch-factory/README.md` | Fait |
| ✅ Créer | `docs/pitch-factory/01-INVENTAIRE.md` | Fait |
| ✅ Créer | `docs/pitch-factory/02-AUDIT-COMPLETUDE.md` | Fait |
| ✅ Créer | `docs/pitch-factory/03-REGISTRE-CONTRADICTIONS.md` | Fait |
| ✅ Créer | `docs/pitch-factory/04-SOURCES-REFERENCE.md` | Fait |
| ✅ Créer | `docs/pitch-factory/05-INFORMATIONS-MANQUANTES.md` | Fait |
| ✅ Créer | `docs/pitch-factory/06-QUESTIONNAIRE-FONDATEURS.md` | Fait |
| ✅ Créer | `docs/pitch-factory/07-MASTER-DECK-STRUCTURE.md` | Fait |
| ✅ Créer | `docs/pitch-factory/08-MATRICE-VERSIONS.md` | Fait |
| 🔴 Créer | `docs/pitch-factory/EQUIPE.md` | Après Q5/Q6 |
| 🔴 Créer | `docs/pitch-factory/TRACTION-REELLE.md` | Après export Firebase |
| 🔴 Créer | `docs/pitch-factory/IMPACT-SOCIAL.md` | Phase 2 |
| 🔴 Créer | `docs/strategy/COMPETITIVE_ANALYSIS.md` | Phase 2 |
| 🔴 Créer | `docs/strategy/MARKET_SIZING.md` | Phase 2 |
| 🔴 Créer | `docs/pitch-factory/ACCOMPAGNEMENTS.md` | Après Q1/Q2/Q3 |
| 🔴 Créer | `docs/pitch-factory/FINANCEMENT.md` | Après Q9 |
| 🔵 Modifier | `src/routes/AdminBusinessPage.jsx` | Phase 2 (après INCO) |
