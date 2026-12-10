Status: Current
Créé le : 2026-12-08
Dernière mise à jour : 2026-12-10 (session 4 — migration Firestore)

# Master Dossier V2 — Registre de progression

Suivi des phases de travail et point d'entrée pour reprendre en session future.

---

## État global

| Phase | Statut | Complété le |
|---|---|---|
| Phase 1 — Audit repo complet | ✅ Terminé | 2026-12-08 |
| Phase 2 — Comparaison PDF original | ✅ Terminé | 2026-12-08 |
| Phase 3 — Structure 30 chapitres | ✅ Terminé | 2026-12-08 |
| Phase 4 — Labels de fiabilité | ✅ Terminé | 2026-12-08 |
| Phase 5 — Plan intégration Admin V2 | ✅ Terminé | 2026-12-08 |
| Phase 6 — Résolution des MISSING | ⏳ En attente | Actions fondateurs requises |
| Phase 7 — Implémentation Admin V2 | ✅ Terminé | 2026-12-09 session 3 |
| Phase 7b — Connexion services production | ✅ Terminé | 2026-12-09 session 3 |
| Phase 8 — Export PDF final | ✅ V1 livrée | 2026-12-09 |
| **Phase 9 — Migration sécurité Firestore (Option C)** | ✅ Terminé | **2026-12-10 session 4** |

---

## Documents produits (session 2026-12-08)

| Fichier | Contenu | Lignes |
|---|---|---|
| `MASTER_DOSSIER_AUDIT.md` | Audit complet Phase 1+2, contradictions, table décisions fondateurs | ~200 |
| `MASTER_DOSSIER_STRUCTURE.md` | 36 chapitres structurés avec labels et sources | ~300 |
| `MASTER_DOSSIER_SOURCES.md` | Index complet des sources (EX-01 à EX-08, internes, quarantaine) | ~150 |
| `MASTER_DOSSIER_CONTENT.md` | Contenu narratif chapitre par chapitre avec labels | ~400 |
| `MASTER_DOSSIER_IMPLEMENTATION_PLAN.md` | Architecture Admin V2, Firestore, composants, roadmap | ~200 |
| `MASTER_DOSSIER_PROGRESS.md` | Ce fichier | — |

---

## Livrables de la session

### Documents créés
- `/docs/master-dossier/` — nouveau répertoire avec 6 fichiers
- Synthèse de 10 contradictions (C01–C10, déjà dans `03-REGISTRE-CONTRADICTIONS.md`)
- Identification de 15 informations manquantes (D01–D15) requérant décisions fondateurs
- 36 chapitres structurés avec labels VERIFIED/LIVE/DEVELOPMENT/EXPERIMENTAL/HYPOTHESIS/FORECAST/MISSING

### Sources lues
- PDF `Vuvio · Dossier de présentation.pdf` (13 pages, Novembre 2026) — lu intégralement
- `docs/pitch-factory/02-AUDIT-COMPLETUDE.md` — lu intégralement
- `docs/pitch-factory/03-REGISTRE-CONTRADICTIONS.md` — lu intégralement
- `docs/pitch-factory/05-INFORMATIONS-MANQUANTES.md` — lu intégralement
- `docs/pitch-factory/07-MASTER-DECK-STRUCTURE.md` — lu intégralement
- 20+ autres fichiers (strategy/, business/, growth/, analytics/) via agent Explore (session précédente)

---

## Contraintes de session (maintenues)

- ✅ Aucun changement sur `main`
- ✅ Aucun déploiement
- ✅ Aucun push/merge
- ✅ Aucune modification des autres chantiers (F7, AdminV2 Investors, etc.)
- ✅ PDF original non modifié

---

## Prochaines actions (Phase 6)

### Actions fondateurs (bloquants)

| Priorité | Action | Impact |
|---|---|---|
| ❌ CRITIQUE | Exporter les données traction Firebase (D02) | Débloque CH-29, crédibilité pitch |
| ❌ CRITIQUE | Remplir biographies (`06-QUESTIONNAIRE-FONDATEURS.md`, D01) | Débloque CH-03, CH-31 |
| ❌ CRITIQUE | Confirmer statut accompagnements INCO/Builder/La Prépa (D04) | Débloque CH-36 |
| ❌ CRITIQUE | Partager contenu Google Sheets prévisionnel (D05) | Débloque CH-25, CH-35 |
| ❌ CRITIQUE | Confirmer statut juridique Vuvio (D03) | Bloque tout jury institutionnel |
| ⚠️ HAUTE | Valider `IMPACT-SOCIAL.md` (D11) | Débloque pitch INCO |
| ⚠️ HAUTE | Exporter Admin Creator Pilots (D08) | Débloque CH-27 |
| ⚠️ HAUTE | Tester chemin WHIP→HLS sur iPhone réel (D12) | Requis avant toute démo |
| ⚠️ HAUTE | Fournir 2 photos fondateurs de qualité (D07) | Débloque slide équipe |
| ⚠️ HAUTE | Confirmer si 75k€ inclut rémunération fondateurs (D09) | Débloque cohérence runway |

### Actions réalisables avec Claude (sans données fondateurs)

| Action | Description | Effort |
|---|---|---|
| Créer `COMPETITIVE_ANALYSIS.md` | Tableau multicritères (Avec.TV, Nearcast, Classum inclus) | 2h |
| Calculer TAM/SAM/SOM bottom-up | Avec données INSEE + France Travail disponibles | 3h |
| Finaliser script pitch INCO 5 min | Base existante dans `PITCH-INCO-5MIN.md` | 1h |
| Vérifier tarifs Cloudflare Stream + Firebase | Sources publiques | 1h |

---

## Instructions de reprise en session future

**Pour reprendre ce travail, lire dans l'ordre :**

1. Ce fichier (`MASTER_DOSSIER_PROGRESS.md`) — vue d'ensemble
2. `MASTER_DOSSIER_AUDIT.md` — table des décisions fondateurs (D01–D15)
3. `MASTER_DOSSIER_CONTENT.md` — chapitres à compléter (filtrer MISSING)
4. `MASTER_DOSSIER_STRUCTURE.md` — 36 chapitres avec statuts

**Question de départ recommandée pour la prochaine session :**
> "Quelles informations fondateurs sont maintenant disponibles (traction, biographies, prévisionnel) ? Je reprends le Master Dossier V2."

---

## Journal des sessions

### Session 4 — 2026-12-10 — Migration sécurité Firestore (Option C)

**Branche** : `feat/admin-v2-master-dossier-integration` (worktree `~/.claude/worktrees/agent-a58430d7`)

**Problème résolu** : `src/data/masterDossierData.js` exposait du contenu sensible (budget 75k€, notes critiques, données traction, programmes INCO) dans le bundle JS public téléchargeable sans authentification depuis Firebase Hosting.

**Solution appliquée** : Option C — migration du contenu narratif vers Firestore (`adminWorkspaceRecords`, kind `dossierChapter`), servi uniquement via Cloud Functions authentifiées.

**Fichiers modifiés :**

| Fichier | Action |
|---|---|
| `src/data/masterDossierData.js` | Vidé de tout contenu narratif (headline/summary/content), TRACTION/PROGRAMS/BUDGET exports supprimés |
| `src/routes/AdminV2MasterDossier.jsx` | Réécriture complète : useWorkspaceCollection, getChapter() merge, banners d'état, BudgetView/ProgramsView prop-driven |
| `scripts/dossier-seed-data.json` | Backup JSON de l'intégralité des 36 chapitres + 3 meta records |
| `scripts/seed-dossier-firestore.mjs` | Script de seed Firestore (Keychain auth, --emulator, --dry-run) |
| `.env.local` | Ajout `VITE_ADMIN_V2_SHARED_WORKSPACE=true` |
| `functions/.env.local` | Créé avec `ADMIN_WORKSPACE_API_ENABLED=true` |
| `.gitignore` | Ajout `docs/strategy/*.md`, `docs/pitch-factory/*.md`, `docs/business/*.md`, `docs/growth/*.md`, `functions/.env.local` |
| `docs/master-dossier/MASTER_DOSSIER_PROGRESS.md` | Ce fichier |

**Docs retirés du tracking git (--cached, fichiers locaux préservés) :**
- `docs/strategy/` — 5 fichiers MD
- `docs/pitch-factory/` — 15 fichiers MD
- `docs/business/` — 5 fichiers MD
- `docs/growth/` — 4 fichiers MD

**Posture sécurité après migration :**
- Bundle JS public : ne contient plus de chiffres sensibles (budget, traction, notes critiques)
- Vérification : `grep -i "75000\|Note critique\|montant sera établi\|runway" dist/assets/AdminV2Page-*.js` → vide
- Contenu narratif accessible uniquement via `Bearer <Firebase ID token>` (admin authentifié)
- Docs stratégiques non trackés (hors git), non déployés sur Firebase Hosting

**Comment seeder Firestore (à faire une fois) :**
```bash
# Depuis la racine du projet vuvio-admin-v2 :
node scripts/seed-dossier-firestore.mjs

# Avec l'émulateur :
node scripts/seed-dossier-firestore.mjs --emulator

# Prévisualisation sans écriture :
node scripts/seed-dossier-firestore.mjs --dry-run
```

**Durée** : session 4
**Agent** : Claude Sonnet 4.6

---

### Session 2 — 2026-12-09

**Branche** : `feat/master-dossier-v2` (worktree `~/Desktop/vuvio-master-dossier`)

**Travail réalisé :**
- Résolution partielle D01–D15 depuis sources disponibles (D02, D04, D06, D08 résolus sans fondateurs)
- Création `src/data/masterDossierData.js` — 36 chapitres, données traction réelles, TRACTION/PROGRAMS/BUDGET
- Création `src/routes/AdminV2MasterDossier.jsx` — composant React complet avec :
  - 4 versions (Master / Executive / Incubateurs / Investisseurs)
  - Navigation gauche par section avec dots de couleur label
  - Vue d'ensemble avec hero banner + KPIs traction + section cards
  - Vue chapitre avec stats, features, équipe, risques, roadmap, budget, programmes
  - Mode édition (localStorage) avec badge "Modifié localement"
  - Mode présentation (plein écran, slides navigables)
  - Export PDF via `window.print()`
- Création `src/styles/pages/master-dossier.css` — dark navy + cyan, print CSS
- Mise à jour `src/routes/AdminV2Page.jsx` — module `dossier` dans Stratégie
- Mise à jour `src/services/adminV2/permissions.js` — `dossier: 'knowledge'`
- Correction symlink `node_modules` → `vuvio-admin-v2/node_modules` (résout firebase/firestore)
- Création `scripts/export-dossier.mjs` — génère 4 HTML standalone auto-suffisants
- 4 exports HTML livrés dans `deliverables/master-dossier-v2/`
- 2 exports PDF livrés (Master 1,5 MB + Executive 937 KB)
- Captures d'écran des covers HTML (dark navy, typographie professionnelle)

**Vérification des données :**

| Chiffre | Source | Env | Période | Statut |
|---|---|---|---|---|
| 391 sessions | Firestore `visitorActivity` (count) | Production | 2026-10-04 → 2026-12-08 | ✅ Extrait le 2026-12-08 |
| 143 visiteurs | Firestore `visitorActivity` (anonymousId distincts) | Production | Même | ✅ Pas des personnes uniques garanties |
| 9 inscriptions | Firestore `analyticsEvents` (event=sign_up) | Production | Même | ✅ Événements, pas comptes validés |
| 75 000 € | `pitch3.html` hardcodé | N/A | N/A | ⚠️ **Non validé par les fondateurs** — PDF officiel dit "montant à établir avec l'incubateur" |

**Statuts programmes (2026-12-09) :**

| Programme | Statut | Détail |
|---|---|---|
| La Prépa French Tech Grand Paris | ✅ Sélectionné | Depuis 2026-11-16 |
| INCO Émergence | ⏳ Jury dans 2 jours | 11-12 décembre 2026 — résultat inconnu |
| Builder Factory | ❓ Non confirmé | D04 toujours bloquant |

**Limitations de la session :**
- Screenshots de l'app React non disponibles sans auth (headless Chrome = page login)
- Mode édition = localStorage uniquement (pas Firestore OCC — Phase 3 du plan)
- Données hardcodées, pas connectées aux services live (connexion = Phase future)
- Budget 75k€ non validé, affiché avec avertissement

**Durée** : ~3h de contexte
**Agent** : Claude Sonnet 4.6

---

### Session 3 — 2026-12-09

**Branche** : `feat/master-dossier-v2` (worktree `~/Desktop/vuvio-master-dossier`)  
**Commit** : `3c8c5cbd`

**Travail réalisé — connexion aux services Admin V2 :**
- Import de `loadTractionSources` (traction.js), `useAdminV2Permissions`, `canAccessAdminV2Module`, `canEditAdminV2Workspace`, `useWorkspaceCollection`, `AdminV2WorkspaceConflict`
- Hook `useLiveTraction()` : charge Firestore prod, déduit sessions/visiteurs/inscriptions depuis données brutes, fallback statique si erreur auth
- `Overview` : accepte prop `traction` live, KPI strip mis à jour dynamiquement
- `ChapterView` : accepte `canEdit`, `shared`, `traction*` props ; bouton "Publier (workspace)" conditionnel
- CH-29 `TractionOverview` : reçoit `traction/liveStatus/liveAsOf` (🟢 live vs 📸 snapshot)
- Garde d'accès `canAccessAdminV2Module(permissions, 'dossier')` → page d'erreur si permission `knowledge` absente
- `AdminV2WorkspaceConflict` rendu en bas quand `VITE_ADMIN_V2_SHARED_WORKSPACE=true`
- Build Vite vérifié : exit 0, avertissements uniquement (chunks dynamiques préexistants)

**Limitations restantes :**
- `useWorkspaceCollection('knowledge')` utilise le kind existant, pas de kind `dossierChapter` dédié
- Résolution conflits OCC non testée en conditions réelles (nécessite 2 sessions simultanées)
- Push vers `origin` non effectué (attente autorisation)

**Durée** : ~1h de contexte
**Agent** : Claude Sonnet 4.6

---

### Session 1 — 2026-12-08
- **Branche** : `feat/admin-v2-phase-c` (pas de nouvelle branche créée — docs uniquement)
- **Travail** : Phase 1 (audit repo complet) + Phase 2 (comparaison PDF) + création des 6 fichiers de livraison
- **Durée estimée** : ~2h de contexte (incluant F7 deployment dans la même session)
- **Agent** : Claude Sonnet 4.6

---

## Mapping vers les fichiers pitch-factory existants

Les fichiers `docs/pitch-factory/` préexistants restent valides et complémentaires :

| Fichier pitch-factory | Relation avec Master Dossier V2 |
|---|---|
| `02-AUDIT-COMPLETUDE.md` | Intégré dans `MASTER_DOSSIER_AUDIT.md` |
| `03-REGISTRE-CONTRADICTIONS.md` | Intégré dans `MASTER_DOSSIER_AUDIT.md` (C01–C10) |
| `05-INFORMATIONS-MANQUANTES.md` | Intégré dans `MASTER_DOSSIER_AUDIT.md` (D01–D15) |
| `07-MASTER-DECK-STRUCTURE.md` | Base de `MASTER_DOSSIER_STRUCTURE.md` (étendue) |
| `EQUIPE.md` | Source pour CH-31 (à valider fondateurs) |
| `IMPACT-SOCIAL.md` | Source pour CH-21–22 (à valider fondateurs) |
| `09-INTEGRATION-ADMIN.md` | Supersédé par `MASTER_DOSSIER_IMPLEMENTATION_PLAN.md` |

> Les fichiers pitch-factory ne doivent **pas** être supprimés — ils contiennent du travail de structuration préalable utile.
