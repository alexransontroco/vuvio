Status: Current
Créé le : 2026-12-08

# Master Dossier V2 — Plan d'intégration Admin V2

Architecture pour intégrer le Master Dossier dans l'interface Admin V2 (vuvio-admin-v2).

---

## 1. Objectif

Permettre aux fondateurs de :
1. **Consulter** le contenu du Master Dossier par chapitre, avec labels de fiabilité visibles
2. **Naviguer** entre chapitres et filtrer par section / label
3. **Éditer** le contenu directement depuis l'interface (Firestore comme source de vérité)
4. **Exporter** en PDF pour partager avec des tiers (jurys, investisseurs)
5. **Réutiliser** dans le Pitch Factory (versions courtes dérivées)

---

## 2. Architecture de données (Firestore)

### Collection : `masterDossier`

```
masterDossier/
  meta/
    lastUpdated: timestamp
    version: string         // ex: "v2.1"
    status: "draft" | "review" | "published"
  chapters/{chapterId}/
    id: string              // ex: "CH-01"
    section: string         // ex: "OUVERTURE"
    sectionIndex: number    // 1–12
    chapterIndex: number    // 1–36
    title: string
    content: string         // Markdown
    label: "VERIFIED" | "LIVE" | "DEVELOPMENT" | "EXPERIMENTAL" | "HYPOTHESIS" | "FORECAST" | "MISSING"
    sources: string[]       // IDs de sources
    gaps: string            // lacunes connues
    lastEditedBy: string    // email
    lastEditedAt: timestamp
    version: number         // OCC
```

### Collection : `masterDossierSources`

```
masterDossierSources/{sourceId}/
  id: string              // ex: "EX-01"
  type: "external" | "internal" | "asset" | "quarantine"
  title: string
  description: string
  url: string | null
  reliability: "VERIFIED" | "HYPOTHESIS" | "QUARANTINE"
  date: string
  usedInChapters: string[]
```

---

## 3. Routes Admin V2

### Route principale

```
/admin/master-dossier
  → AdminMasterDossierPage.jsx  (vue d'ensemble + navigation)

/admin/master-dossier/chapter/:chapterId
  → AdminMasterDossierChapterPage.jsx  (édition d'un chapitre)

/admin/master-dossier/sources
  → AdminMasterDossierSourcesPage.jsx  (gestion des sources)

/admin/master-dossier/export
  → AdminMasterDossierExportPage.jsx   (générateur PDF)
```

### Intégration dans le sidebar Admin V2

Ajouter dans `AdminLayout.jsx` sous la section **Stratégie** (ou créer cette section) :

```jsx
{
  icon: BookOpenIcon,
  label: "Master Dossier",
  path: "/admin/master-dossier",
  badge: missingCount > 0 ? missingCount : null  // nombre de chapitres MISSING
}
```

---

## 4. Composants principaux

### 4.1 AdminMasterDossierPage

**Vue d'ensemble** :
- En-tête : version du dossier, date dernière mise à jour, bouton Export PDF
- Tableau de bord : compteurs par label (VERIFIED: N, LIVE: N, HYPOTHESIS: N, MISSING: N)
- Navigation par section (1–12) avec indicateurs de complétude
- Filtre par label (afficher seulement les MISSING / VERIFIED / etc.)
- Liste des chapitres avec mini-statut

**Props** :
```
chapters: Chapter[]
onChapterClick: (chapterId) => void
onExportClick: () => void
```

---

### 4.2 AdminMasterDossierChapterPage

**Éditeur de chapitre** :
- Titre du chapitre (en lecture seule)
- Sélecteur de label (dropdown avec couleurs)
- Éditeur Markdown (zone de texte)
- Section "Sources" : liste des sources liées + bouton "Ajouter source"
- Section "Lacunes" : texte libre
- Bouton "Enregistrer" (PUT avec OCC pour éviter conflits)
- Historique de révisions (au moins lastEditedBy + lastEditedAt)

**Contraintes** :
- Écriture réservée aux `isPrimaryAdminEmail` uniquement
- OCC via champ `version` pour gérer les conflits (similaire à F5/F7)

---

### 4.3 Label Badge Component

Composant réutilisable pour afficher les labels de fiabilité :

```jsx
// Couleurs par label
const LABEL_COLORS = {
  VERIFIED:     { bg: '#0D3B2E', text: '#00E5A0', border: '#00E5A0' },
  LIVE:         { bg: '#0D2E3B', text: '#00C8FF', border: '#00C8FF' },
  DEVELOPMENT:  { bg: '#1A1A2E', text: '#8B9FFF', border: '#8B9FFF' },
  EXPERIMENTAL: { bg: '#2E1A2E', text: '#CF88FF', border: '#CF88FF' },
  HYPOTHESIS:   { bg: '#2E2A0D', text: '#FFD700', border: '#FFD700' },
  FORECAST:     { bg: '#2E1A0D', text: '#FF9500', border: '#FF9500' },
  MISSING:      { bg: '#2E0D0D', text: '#FF4D4D', border: '#FF4D4D' },
}
```

---

### 4.4 AdminMasterDossierExportPage

**Export PDF** :
- Aperçu du dossier avant export
- Options : inclure HYPOTHESIS ? inclure sections MISSING ? filtre par label
- Génération PDF via `jsPDF` + `html2canvas` ou via API (Cloud Function)
- Formats : Dossier complet / Version courte (5 pages) / INCO only / Investisseurs

**Note** : L'export PDF est un composant distinct du générateur de pitch. Le pitch est dérivé du dossier, pas l'inverse.

---

## 5. Réutilisation dans le Pitch Factory

### Principe : Master Dossier → Pitch (pas l'inverse)

Le Master Dossier est la source de vérité. Les pitchs (INCO 5 min, French Tech, Investisseurs) sont des **vues filtrées** du Master Dossier.

### Architecture proposée

```
masterDossier/chapters   →   pitchFactory/versions/{versionId}/slides
                              slide.sourceChapterId: string
                              slide.overrideContent: string | null  // null = hérite du chapitre
                              slide.format: "full" | "short" | "bullet"
```

### Mapping actuel (07-MASTER-DECK-STRUCTURE.md)

Le fichier `07-MASTER-DECK-STRUCTURE.md` définit déjà 33 slides avec leur source. L'intégration consiste à :

1. Migrer les slides dans Firestore (`pitchFactory/versions/master-deck-v2/slides/`)
2. Lier chaque slide à son `chapterId` dans le Master Dossier
3. Les slides héritent du label du chapitre source
4. `overrideContent` permet une reformulation sans toucher au chapitre source

---

## 6. Synchronisation avec les sources externes

### Sources à connecter automatiquement

| Source | Connecteur disponible | Méthode |
|---|---|---|
| Firebase/Analytics (traction) | AdminAnalyticsPage | Export manuel ou API |
| Firestore pilots collection | AdminCreatorPilotsPage | Lecture directe |
| Google Sheets prévisionnel | Non (accès restreint) | Copier-coller fondateurs |
| PDF officiel | Stockage statique | Firebase Storage |

### AI Ops collecteur

Le collecteur AI Ops (syncing toutes les 15 min) peut être étendu pour vérifier :
- Si des chapitres MISSING ont été mis à jour (notification fondateur)
- Si des données traction Firebase sont disponibles (auto-remplissage CH-29)
- Statut des accompagnements si mis à jour dans une collection dédiée

---

## 7. Feuille de route d'implémentation

### Phase 1 — Structure de données (1–2 jours)
- [ ] Créer collection Firestore `masterDossier` + `masterDossierSources`
- [ ] Script de migration : importer `MASTER_DOSSIER_STRUCTURE.md` + `MASTER_DOSSIER_CONTENT.md` dans Firestore
- [ ] Firestore rules : lecture publique admin, écriture primaryAdmin seulement

### Phase 2 — Vue de consultation (2–3 jours)
- [ ] `AdminMasterDossierPage.jsx` — vue d'ensemble avec navigation
- [ ] `LabelBadge.jsx` — composant réutilisable
- [ ] Intégration dans `AdminLayout.jsx` sidebar

### Phase 3 — Éditeur (3–4 jours)
- [ ] `AdminMasterDossierChapterPage.jsx` — éditeur Markdown + label + sources
- [ ] OCC (optimistic concurrency) sur les chapitres
- [ ] `AdminMasterDossierSourcesPage.jsx` — gestion des sources

### Phase 4 — Export PDF (3–5 jours)
- [ ] `AdminMasterDossierExportPage.jsx` — aperçu + options
- [ ] Générateur PDF (jsPDF ou Cloud Function)
- [ ] Templates : Dossier complet / 5 pages / INCO / Investisseurs

### Phase 5 — Pitch Factory bridge (5–7 jours)
- [ ] Migration des slides existantes vers Firestore
- [ ] Lien chapitre → slide(s)
- [ ] Héritage de label depuis le chapitre source
- [ ] Override content par slide

---

## 8. Lien avec 09-INTEGRATION-ADMIN.md

> Le plan d'intégration préexistant (`docs/pitch-factory/09-INTEGRATION-ADMIN.md`) définissait une intégration plus basique. Le présent plan le supersède et l'enrichit avec l'architecture OCC, les labels de fiabilité, et le bridge Pitch Factory.

Vérifier `09-INTEGRATION-ADMIN.md` pour les décisions antérieures avant d'implémenter.

---

## 9. Priorité d'implémentation

> Avant d'implémenter l'Admin V2, **les données doivent exister**. L'interface ne crée pas de contenu — elle le présente.

**Prérequis fonctionnel** : D01–D05 (biographies, traction, finances, statut juridique, accompagnements) doivent être résolus par les fondateurs.

**Recommandation** : Implémenter Phase 1 + Phase 2 en mode consultation (lecture seule) dès maintenant, pour permettre une navigation fluide dans les fichiers `.md` existants. L'édition (Phase 3) peut attendre que le contenu soit stabilisé.
