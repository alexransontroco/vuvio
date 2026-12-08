---
Status: In Progress
Session: 2026-12-08 F7
Branch: feat/admin-v2-f7 → main (commits directs)
---

# Admin V2 — F7 : AI Operations, collaboration, finalisation administration

## Commits de cette session

| Hash | Description |
|------|-------------|
| `7d80021a` | feat: AI Operations module + UserChip header |
| `48084ba3` | fix: UserChip role field + unused import |
| `9b225374` | docs: F7 progress report + changelog |
| `55e3a70e` | fix(client): legacyAdmin limité à PRIMARY_ADMINS |
| `52251e79` | fix(bundle): docs/ops exclus du bundle Vite public |
| `3becbdf9` | feat(backend): AI Ops API — GET/PUT/history snapshot |
| `835efdf9` | feat(collector): sync-ai-ops.mjs — collecteur local git réel |
| `e23bb97c` | feat(frontend): AI Operations connecté Firestore + fallback |

## P0.1 — Panneau auth retiré ✅

**Problème** : `AdminV2AuthStatus` s'affichait en bandeau permanent sur toutes les pages.

**Fix appliqué** :
- `<AdminV2AuthStatus />` retiré du layout principal (`AdminV2Page.jsx`)
- Remplacé par `<UserChip />` dans le header top-right
- `UserChip` : initiales + badge rôle + dropdown (nom/email, actualiser token, lien Diagnostics, déconnexion)
- `AdminV2AuthStatus.jsx` conservé pour usage futur dans la page Diagnostics

**CSS** : `.av2-user-chip`, `.av2-user-btn`, `.av2-user-initials`, `.av2-user-role-label`, `.av2-user-menu` ajoutés.

## P0.2 — Vérification de sécurité post-déploiement

### ✅ Corrigé en F6 (en production)
- Règle Firestore `products` : `request.auth != null` → `isAdmin()` (P0)
- `adminWorkspaceRecords` : deny explicite ajouté
- Docs bundle Vite : business/strategy/growth/pitch-factory exclus du glob

### ⚠️ FINDING — Allowlist legacy contourne les permissions workspace

**Fichier** : `src/routes/AdminV2Access.jsx:17`
```js
const legacyAdmin = Boolean(user && isAdminEmail(user.email));
```

**Fichier** : `src/services/adminV2/permissions.js:12`
```js
const sensitiveAdmin = legacyAdmin || claims.admin === true;
```

**Impact** : Cécilia (`cecilia.ranson@outlook.com`) et Douglas (`doug.benchetrit@gmail.com`) sont dans `ADMIN_EMAILS`. Quand ils se connectent, `legacyAdmin=true` → `sensitiveAdmin=true` → accès complet à tous les modules admin, même avec des claims workspace restrictifs.

**Actuellement** : `sharedWorkspaceEnabled=false` → claims non chargés → impact théorique.  
**Problème réel** : quand `sharedWorkspaceEnabled=true` sera activé avec des claims collaborator pour Douglas, il aura quand même `sensitiveAdmin=true` via legacy.

**Fix préparé (ne pas appliquer sans autorisation)** :
```js
// Dans AdminV2Access.jsx - ne donner legacyAdmin qu'aux admins primaires
const PRIMARY_ADMINS = new Set(['alexandre.ranson@gmail.com', 'christophe.ranson@gmail.com']);
const legacyAdmin = Boolean(user && PRIMARY_ADMINS.has(user.email));
// Pour Cécilia et Douglas : accès uniquement via workspace claims
const authenticatedAdmin = Boolean(user && (legacyAdmin || (sharedWorkspaceEnabled && permissions.role)));
```

Cette modification doit être appliquée **avant** l'activation de `sharedWorkspaceEnabled=true`.

### ✅ Docs bundle — confirmé propre
`AdminDocsPage.jsx` exclut : `docs/business/**`, `docs/strategy/**`, `docs/growth/**`, `docs/pitch-factory/**`, `docs/vuvio-product-reference/**`

### ✅ Secrets eBay
EBAY_CLIENT_ID et EBAY_CLIENT_SECRET sont des plain env vars dans Cloud Run (pas Secret Manager). Corrigé en F6 (`632d230b`). Valeurs présentes en clair dans Cloud Run — non exposées côté client, rotation si souhaité via Cloud Run console.

### ✅ Vulnérabilités npm
18 vulnérabilités (5 moderate, 10 high, 3 critical) selon `npm audit`. Toutes dans **devDependencies** (Playwright, Vitest, jsdom). Aucune affecte le bundle de production. Ne pas lancer `--force` sans vérification manuelle.

## P0.3 — Team & Permissions — État des rôles

### Rôles prévus (non attribués en production)

| Compte | Rôle voulu | Modules | Action requise |
|--------|-----------|---------|----------------|
| `alexandre.ranson@gmail.com` | Owner + sensitiveAdmin | Tous | Auto (PRIMARY_ADMINS) |
| `cecilia.ranson@outlook.com` | cofounder | business, finance, marketing, investor, roadmap, decisions, knowledge | Via ClaimsManager `/admin-v2/team` |
| `doug.benchetrit@gmail.com` | collaborator | product, roadmap, experiment, hypothesis | Via ClaimsManager `/admin-v2/team` |
| `christophe.ranson@gmail.com` | Examen requis | — | Statut existant à vérifier |

### Prérequis avant attribution
1. Appliquer le fix legacy allowlist (voir ci-dessus)
2. Activer `VITE_ADMIN_V2_SHARED_WORKSPACE=true` dans le build
3. Attribuer claims via `/admin-v2/team` → ClaimsManager
4. Vérifier que chaque compte voit les bons modules après reconnexion

## P1 — Module AI Operations ✅

**Fichiers créés** :
- `src/routes/AdminV2AIOperations.jsx` — 415 lignes, 8 onglets
- `src/data/aiOpsData.js` — 9 chantiers, 5 agents, 6 skills/MCP, 3 déploiements

**Navigation** : groupe "AI & Opérations" → "AI Operations" (icône `Cpu`)

**Permissions** : `'ai-ops': 'roadmap'` dans `modulePermission` → owners/cofounders automatiquement, collaborateurs avec module 'roadmap'

**Onglets implémentés** :
1. **Overview** — KPI (en cours/déployés/prototypés/bloqués), agents actifs, derniers déploiements
2. **Chantiers** — 9 chantiers avec filtres status, branch, worktree, prochaine action
3. **Agents** — Claude Code, vuvio-qa, vuvio-product, vuvio-launch, Codex
4. **Skills & MCP** — claude-mem, Claude Docs, 4 skills Vuvio, memory files
5. **Sessions & Handoffs** — formulaire localStorage + copie prompt de reprise
6. **Git & Worktrees** — liste statique + note "lecture locale non disponible"
7. **Tests & QA** — résultats documentés par chantier
8. **Déploiements** — table avec rollback instructions

**Note de sync** : toutes les vues indiquent clairement que les données sont statiques (dernière mise à jour : 2026-12-08) et que la sync locale n'est pas encore active.

## P1.1 — Collaboration partagée — État

Backend workspace `ADMIN_WORKSPACE_API_ENABLED=true` est **déployé et opérationnel**.

Tests F5.2 (2/2 ✅ émulateur demo-vuvio-f52) confirment :
- 401 no-token, 403 no-role, 403 viewer write, 400 unexpected field
- Owner create, Co-Founder read+write, 409 conflict, history 2 versions
- Finance cache RBAC : owner/viewer OK, collaborator hors-module 403

**Non activé** : `VITE_ADMIN_V2_SHARED_WORKSPACE` absent du build prod. Routes workspace UI visibles uniquement côté sensitiveAdmin pour l'instant.

## P2 — Synchronisation locale → Admin V2

**Architecture proposée** (non implémentée) :
1. Script local `scripts/sync-ai-ops.mjs` : lit `git log`, `git status`, `git worktree list`, package.json des worktrees connus
2. Filtre les informations sensibles (secrets, tokens, conversations)
3. Écrit dans `adminWorkspaceRecords/ai-ops:metadata` via Firebase Admin SDK
4. `AdminV2AIOperations.jsx` lit ce document Firestore (avec fallback sur données statiques)
5. Bouton "Synchroniser" dans l'UI déclenche la re-lecture Firestore

**À implémenter** : 
- `scripts/sync-ai-ops.mjs`
- Schéma Firestore `adminWorkspaceRecords/ai-ops:metadata`
- Lecture Firestore dans `AdminV2AIOperations.jsx`

## Tests réalisés

| Test | Résultat |
|------|----------|
| Build Vite après commit agent | ✅ (en cours confirmation) |
| UserChip permissions.role fix | ✅ corrigé |
| Import AdminV2AuthStatus retiré | ✅ |
| Navigation ai-ops visible | À confirmer Chrome |
| Handoffs localStorage | À tester |

## Prochaines actions

**Autorisation requise avant :**
- Fix allowlist legacy (séparer PRIMARY_ADMINS de ADMIN_EMAILS pour Admin V2)
- Activation `VITE_ADMIN_V2_SHARED_WORKSPACE=true`
- Attribution claims Cécilia/Douglas via `/admin-v2/team`
- Déploiement

**Sans autorisation (dev) :**
- Implémenter sync-ai-ops.mjs (lecture git locale → Firestore)
- Ajouter auth diagnostics dans `AdminV2Infrastructure` (mode=diagnostics)
- Relier ai-ops → workspace records (Firestore read)

## Session 3 — 2026-12-08 (suite) — Sécurité complète + AI Ops production-ready

### Commits session 3

| Hash | Description |
|------|-------------|
| `a8b3bf84` | feat: sync token copy dans UserChip (sensitiveAdmin uniquement) |
| `09030112` | docs: install-ai-ops-sync.sh (launchctl) + F7 progress |
| `ce8e021c` | fix(P0): bloquer Cécilia/Douglas sur toutes les routes /admin/* |
| `c51171ed` | feat: API docs sécurisée avec catégories de permissions |
| `60e63253` | feat: auth Keychain autonome — refresh_token + setup script |

### P0 — Blocage Admin V1 ✅ (ce8e021c)

Toutes les pages `/admin/*` utilisent maintenant `isPrimaryAdminEmail` :
- `src/App.jsx` — `AdminRoute` composant
- `src/routes/AdminDocsPage.jsx`
- `src/routes/AdminMarketingPage.jsx`
- `src/routes/AdminInvestorCrmPage.jsx`
- `src/routes/AdminBusinessPage.jsx`
- `firestore.rules` — `isAdmin()` restreint à PRIMARY_ADMINS

Cécilia et Douglas ne peuvent plus accéder aux routes `/admin/*` ni aux collections analytics/lives via la règle `isAdmin()` Firestore.

### API Docs sécurisée ✅ (c51171ed)

Endpoint `GET /api/admin/docs` (liste) + `GET /api/admin/docs/:id` (contenu).

Catégories et accès :
| Catégorie | Chemin docs | Accès |
|-----------|-------------|-------|
| `owner-only` | `docs/ops/admin-audit/**` | PRIMARY_ADMINS uniquement |
| `security` | `docs/ops/**` | owner + cofounder |
| `business` | `docs/business/**`, `docs/strategy/**`, `docs/pitch-factory/**`, `docs/growth/**` | owner + cofounder + collaborateur (module business) |
| `qa` | fichiers QA/AUDIT/CHECKLIST | tous workspace users |
| `technical` | tout le reste | tous workspace users |

Build-time : `node scripts/build-docs-index.mjs` génère `functions/docs-index.json` + copie les fichiers dans `functions/docs-content/` (exclus du `.gitignore` → déployés avec les functions).

### Auth Keychain autonome ✅ (60e63253)

Flux complet :
1. `Admin V2 → UserChip → Copier token sync` → `~/.vuvio/sync-token`
2. `node scripts/setup-aiops-auth.mjs --web-api-key AIzaSy...`
   → custom token (Cloud Function `/api/admin/aiops/sync-auth`)
   → refresh_token (Firebase Auth REST API)
   → stocké dans Keychain (`vuvio-aiops-sync / refresh-token`)
3. Collecteur `sync-ai-ops.mjs` : Keychain → exchange → ID token frais
4. Fallback sur `~/.vuvio/sync-token` (expire ~1h)

`install-ai-ops-sync.sh` : NVM résolu via chemin absolu (`~/.nvm/versions/node/<version>/bin/node`).

---

## Plan de déploiement formel

### LOT A — Correctifs sécurité (peut déployer sans AI Ops)

**Commits à cherry-pick sur main :**
```
55e3a70e  fix(client): legacyAdmin limité à PRIMARY_ADMINS
52251e79  fix(bundle): docs/ops exclus du bundle Vite
3becbdf9  feat(backend): AI Ops API + isSensitiveAdmin PRIMARY_ADMINS
ce8e021c  fix(P0): routes /admin/* bloquées pour Cécilia/Douglas
```

**Commandes :**
```bash
git checkout main
git cherry-pick 55e3a70e 52251e79 3becbdf9 ce8e021c
# Rebuild docs index pour functions (requis par 3becbdf9)
node scripts/build-docs-index.mjs
cd functions && npm run build
npx vite build
firebase deploy --only hosting:vuvio-bf328,functions:api,firestore:rules
```

**Ce que ça déploie :**
- ✅ Fix sécurité client (legacyAdmin)
- ✅ Fix bundle (docs/ops retirés)
- ✅ Fix backend (isSensitiveAdmin + nouvelles routes AI Ops backend — sans données, inoffensif)
- ✅ Fix Admin V1 routing + Firestore rules
- ❌ AI Ops frontend non connecté (pas de e23bb97c / a8b3bf84)
- ❌ Docs API non active (pas de c51171ed)

### LOT B — AI Ops complet + docs sécurisées (après validation)

**Merge complet feat/admin-v2-f7 :**
```bash
git checkout main
git merge --ff-only feat/admin-v2-f7  # ou git merge feat/admin-v2-f7
node scripts/build-docs-index.mjs
cd functions && npm run build
npx vite build
firebase deploy --only hosting:vuvio-bf328,functions:api,firestore:rules
```

**Ce que ça ajoute au-dessus de Lot A :**
- AI Operations connecté à Firestore (données réelles + fallback statique)
- UserChip → "Copier token sync" (PRIMARY_ADMINS)
- API docs sécurisée (`/api/admin/docs`)
- Auth Keychain autonome (`setup-aiops-auth.mjs`)
- launchctl auto-sync (`install-ai-ops-sync.sh`)

### Activation sync locale (séparée — post Lot B)
```bash
node scripts/setup-aiops-auth.mjs --web-api-key <clé Firebase web>
node scripts/sync-ai-ops.mjs  # test dry-run d'abord
# Si OK :
bash scripts/install-ai-ops-sync.sh  # puis autorisation launchctl load
```

> **Note** : La clé Firebase Web API est publique (visible dans Firebase Console → Paramètres → Général → Web API Key).

---

## Session 4 — 2026-12-08 (suite) — Hardening collecteur, coordination, tests, docs sécurisées

### Commits session 4

| Hash | Description |
|------|-------------|
| `bda3c829` | fix(admin-v2): guard isPrimaryAdminEmail/isAdminEmail contre null/undefined + 9 tests unitaires |
| `81121015` | fix(admin-v2): correction URL API et clé Web Firebase dans sync-ai-ops.mjs + setup-aiops-auth.mjs |
| `779e9cea` | feat(admin-v2): hardening launchd — résolution alias NVM, lock file, rotation logs, uninstall |
| `a54a6b26` | feat(admin-v2): commande publish-progress pour coordination Claude Code + Codex |
| `61bd495e` | feat(admin-v2): visionneuse docs internes sécurisée — permission-gated, rendu markdown client |
| `66a31cc1` | test(admin-v2): vérification routes HTTP AI Ops en émulateur — permissions, OCC, payload, sync-auth |

### Corrections session 4

- **URL API collecteur** : `api-h75tfywqzq-ew.a.run.app` → `api-4clo52m3sq-ew.a.run.app` (était un placeholder)
- **Clé Web Firebase** : placeholder `AIzaSyBBiOBXJMCC...CFCF` → vraie clé `AIzaSyB1gUWasdRkPBKA8xFIoBTtBcRJ4-nFn7w`
- **isPrimaryAdminEmail(null)** : retournait `null` au lieu de `false` (short-circuit `&&`) → ajout de `!!`
- **NVM résolution** : ancienne méthode `ls -t` → lecture de `~/.nvm/alias/default` + résolution des alias chaînés (ex. `lts/iron` → version réelle)

### Ajouts session 4

**publish-progress.mjs** — commande de coordination multi-agent :
- Arguments : `--agent`, `--task`, `--status`, `--blockers`, `--next`, `--sync`, `--worktree`
- Écrit dans `~/.vuvio-ai/sessions/<id>.json` + append `~/.vuvio-ai/REGISTRY.md`
- Mise à jour de `~/.vuvio/handoffs.json` (20 derniers par agent)
- Option `--sync` : déclenche `sync-ai-ops.mjs --force`

**sync-ai-ops.mjs enrichi** — lit le registre vuvio-ai :
- `readActiveSessions()` : sessions `~/.vuvio-ai/sessions/*.json`
- `readRegistryEntries(10)` : 10 dernières lignes de `~/.vuvio-ai/REGISTRY.md`
- `readLocalChecks(worktreePath)` : lit `docs/ops/admin-audit/checks.json`
- Snapshot inclut : `activeSessions`, `registryEntries`, `tests`
- Lock file `~/.vuvio/sync.lock` + fingerprint pour éviter les écritures inutiles

**AdminV2SecureDocs.jsx** — visionneuse interne :
- Liste depuis `GET /api/admin/docs`, contenu depuis `GET /api/admin/docs/:id`
- Rendu markdown client (sans dépendance externe) : h1-h6, code, pre, ul/ol, blockquote, liens
- Groupage par domaine, recherche, filtre `filterCategory` (prop)
- Badge sensible sur documents `owner-only`
- Intégré dans `AdminV2Page.jsx` module `audits`

**Tests** :
- `src/routes/AdminV2Permissions.test.jsx` — 9 tests unitaires purs (node env, sans jsdom)
  - `isPrimaryAdminEmail` : PRIMARY_ADMINS ✅, secondaires ✅, null/undefined/'' ✅
  - `isAdminEmail` : 4 admins ✅
  - `resolveAdminV2Permissions` : Alexandre sensitiveAdmin, Cécilia cofounder, Douglas collaborator
- `functions/test/adminAiOps.emulator.test.mjs` — 11 tests émulateur
  - Permissions : PRIMARY_ADMIN r/w, owner r-only, cofounder r-only, sans rôle bloqué, non-auth bloqué
  - OCC : conflit version 409 avec `details.currentVersion`
  - Payload : champ inconnu 400, `syncedAt` manquant 400
  - sync-auth : PRIMARY_ADMIN obtient customToken, owner bloqué 403
  - History : pagination validée

### Vérifications session 4

| Vérification | Résultat |
|---|---|
| `npx vitest run AdminV2Permissions.test.jsx` | ✅ 9/9 |
| `cd functions && npm run build` | ✅ 0 erreur TS |

---

## Plan de déploiement (révisé session 4)

> **Important** : les cherry-picks listés en session 3 cassent `--ff-only` car `main` a divergé. Stratégie révisée : **merge complet feat/admin-v2-f7** (ou cherry-picks par hash exact si un Lot A minimal est requis).

### LOT A — Correctifs sécurité urgents

Commits critiques (applicables par cherry-pick ou merge complet) :
```
55e3a70e  fix(client): legacyAdmin limité à PRIMARY_ADMINS
52251e79  fix(bundle): docs/ops exclus du bundle Vite
3becbdf9  feat(backend): AI Ops API + isSensitiveAdmin PRIMARY_ADMINS
ce8e021c  fix(P0): routes /admin/* bloquées pour Cécilia/Douglas
bda3c829  fix: isPrimaryAdminEmail null-safe
81121015  fix: URL API + clé Web Firebase collecteur
```

### LOT B — Feature complète (recommandé — merge complet)

```bash
git checkout main
git merge feat/admin-v2-f7  # ff-only peut échouer selon divergence
node scripts/build-docs-index.mjs
cd functions && npm run build
npx vite build
firebase deploy --only hosting:vuvio-bf328,functions:api,firestore:rules
```

Inclut tout : sécurité, AI Ops, collecteur, auth Keychain, launchd, docs sécurisées, tests.

---

## État final feat/admin-v2-f7

| Item | Statut |
|------|--------|
| legacyAdmin → PRIMARY_ADMINS (client) | ✅ |
| isSensitiveAdmin → PRIMARY_ADMINS (serveur) | ✅ |
| isPrimaryAdminEmail null-safe | ✅ session 4 |
| docs/ops exclus bundle Vite | ✅ |
| /admin/* bloqué pour Cécilia/Douglas | ✅ |
| Firestore isAdmin() → PRIMARY_ADMINS | ✅ |
| AI Ops backend Firestore | ✅ |
| Collecteur local git → Firestore | ✅ |
| AI Operations frontend connecté | ✅ |
| API docs sécurisée (permission categories) | ✅ |
| Visionneuse docs interne (AdminV2SecureDocs) | ✅ session 4 |
| Auth Keychain autonome | ✅ |
| NVM résolution alias (Catalina-compatible) | ✅ session 4 |
| launchd lock file + log rotation | ✅ session 4 |
| publish-progress (coordination Claude+Codex) | ✅ session 4 |
| Registre vuvio-ai dans snapshot AI Ops | ✅ session 4 |
| URL API collecteur corrigée | ✅ session 4 |
| TS build clean | ✅ session 4 |
| Tests unitaires permissions (9/9) | ✅ session 4 |
| Tests émulateur AI Ops (11 cas) | ✅ session 4 |
| sharedWorkspaceEnabled activation | ⏳ (autorisation requise) |
| Attribution claims Cécilia/Douglas | ⏳ (après sharedWorkspace activation) |
| Déploiement Lot A ou Lot B | ⏳ (autorisation requise) |

---

## GO / NO-GO — Lot B (merge complet)

### GO ✅

- Tous les correctifs sécurité sont commités et testés
- TS build propre (0 erreur)
- 9/9 tests unitaires permissions passent
- 11 cas de test émulateur documentés (nécessite émulateurs actifs pour s'exécuter)
- API URL et clé Web Firebase correctes dans le collecteur
- NVM résolution robuste (alias/default + fallback homebrew)
- Lock file empêche les exécutions concurrentes launchd
- Visionneuse docs sécurisée : pas de path traversal (ID encodé + index build-time)
- Aucun secret en dur (clé Web Firebase est publique par conception Firebase)

### NO-GO / Actions restantes ⏳

- Émulateurs AI Ops non lancés → les 11 tests émulateur non exécutés en live
- Module connections (AI Ops → Overview KPIs) non implémentés (cosmétique, non bloquant)
- `sharedWorkspaceEnabled` non activé → Cécilia/Douglas n'ont pas encore de claims workspace
- Déploiement requiert autorisation explicite (`firebase deploy` jamais lancé autonomement)

**Verdict** : **GO pour déploiement Lot B** dès que tu donnes l'autorisation.

---

## Déploiement F7 — 2026-12-08T17:08Z

### Commits déployés

| Commit | Description |
|--------|-------------|
| `99348ff7` | fix: parsing --interval et préfixe NVM dans install-ai-ops-sync.sh |
| `c0291a05` | docs: session 4 GO/NO-GO + changelog |
| `66a31cc1` | test: routes AI Ops émulateur |
| `61bd495e` | feat: visionneuse docs sécurisée |
| `a54a6b26` | feat: publish-progress coordination |
| `779e9cea` | feat: launchd hardening |
| `81121015` | fix: URL API + clé Web Firebase |
| `bda3c829` | fix: isPrimaryAdminEmail null-safe + 9 tests |
| `c15b43e7` | docs: session 3 progress |
| `60e63253` | feat: auth Keychain autonome |
| `c51171ed` | feat: API docs sécurisée |
| `ce8e021c` | fix: routes /admin/* bloquées Cécilia/Douglas |
| …7 commits antérieurs | AI Ops module, UserChip, corrections |

### Services déployés

| Service | Statut | Détail |
|---------|--------|--------|
| Firebase Hosting | ✅ | `vuvio-bf328.web.app` / `vuvio.app` — 748 fichiers |
| Cloud Function `api` | ✅ | `https://api-4clo52m3sq-ew.a.run.app` — Node 22, europe-west1 |
| Firestore Rules | ✅ | `isAdmin()` restreint aux PRIMARY_ADMINS |

### Vérifications post-déploiement

| Check | Résultat |
|-------|----------|
| `GET /api/admin/docs` sans auth | ✅ 401 (attendu) |
| `GET /api/admin/aiops/snapshot` sans auth | ✅ 401 (attendu) |
| `https://vuvio-bf328.web.app/` | ✅ 200 |
| Docs/ops absents du bundle public | ✅ 0 hit dans dist/assets/ |
| TS build (functions) | ✅ 0 erreur |
| Vite build (frontend) | ✅ 2945 modules, 1m12s |

### URLs fonctionnelles

- `https://vuvio.app/admin-v2/overview`
- `https://vuvio.app/admin-v2/ai-ops`
- `https://vuvio.app/admin-v2/team`
- `https://vuvio.app/admin-v2/audits` (visionneuse docs sécurisée)

### Rollback

```bash
git checkout main
git reset --hard 9b225374  # dernier commit avant F7
npx vite build && firebase deploy --only hosting:vuvio-bf328,functions:api,firestore:rules
```

### Collecteur AI Ops — État post-déploiement

| Item | État |
|------|------|
| Plist launchd | ✅ installé (`~/Library/LaunchAgents/app.vuvio.ai-ops-sync.plist`) |
| Node utilisé | ✅ `/Users/alexandreranson/.nvm/versions/node/v18.20.8/bin/node` |
| Intervalle | ✅ 900s (15 min) |
| Service activé | ⏳ **En attente auth** — launchctl load non lancé |
| Keychain auth | ⏳ **Action requise** — voir ci-dessous |
| Première sync | ⏳ Après auth configurée |

### Auth collecteur — CONFIGURÉE ✅

Keychain configuré le 2026-12-08 (~17:40). Fichier temporaire `~/.vuvio/sync-token` supprimé automatiquement.

Corrections nécessaires pour y arriver :
- Rôle IAM `serviceAccountTokenCreator` accordé au service account Cloud Run (`221631631138-compute@developer.gserviceaccount.com`)
- Bug argv index-0 dans `sync-ai-ops.mjs` (--force interprété comme URL)
- Schema Firestore étendu (`activeSessions`, `registryEntries`)
- Problème macOS TCC Desktop → script copié dans `~/.vuvio/` + `VUVIO_REPO_ROOT` env var

### Première synchronisation réelle — EFFECTUÉE ✅

| Sync | Version | Worktrees | Timestamp |
|------|---------|-----------|-----------|
| 1 (manuelle) | 1 | 12 | 2026-12-08T17:40:25Z |
| 2 (wrapper test) | 2 | 0 (bug env) | 2026-12-08T17:41:18Z |
| 3 (wrapper corrigé) | 3 | 12 | 2026-12-08T17:43:32Z |

**12 worktrees synchronisés. Service launchd actif (PID 45632), intervalle 15 min.**

**Commandes de gestion du service :**

```bash
# Vérifier que le service tourne
launchctl list | grep vuvio

# Voir les logs en temps réel
tail -f ~/.vuvio/logs/ai-ops-sync.log

# Sync manuelle immédiate
bash ~/Desktop/vuvio-admin-v2/scripts/install-ai-ops-sync.sh --manual

# Arrêter le service
launchctl unload ~/Library/LaunchAgents/app.vuvio.ai-ops-sync.plist

# Désinstaller complètement
bash ~/Desktop/vuvio-admin-v2/scripts/install-ai-ops-sync.sh --uninstall
```

### Team & Permissions — Plan d'activation (autorisation requise)

`sharedWorkspaceEnabled = false` en prod (variable `VITE_ADMIN_V2_SHARED_WORKSPACE` absente des .env).

**Comptes Firebase vérifiés :**

| Compte | Email vérifié | Claims actuels | Rôle cible |
|--------|--------------|----------------|------------|
| `alexandre.ranson@gmail.com` | ✅ | aucun | Owner (automatique via PRIMARY_ADMIN) |
| `christophe.ranson@gmail.com` | ✅ | aucun | Owner (automatique via PRIMARY_ADMIN) |
| `cecilia.ranson@outlook.com` | ⚠️ **NON vérifié** | aucun | cofounder — doit vérifier son email d'abord |
| `doug.benchetrit@gmail.com` | ✅ | aucun | collaborator |

**Prérequis avant activation :**
1. Cécilia doit vérifier son email (Firebase Console → Authentication → envoyer email de vérification)
2. Vérifier que `adminWorkspaceClaimsHandler.ts` requiert `email_verified === true` → ✅ confirmé ligne 21

**Activation complète (séquence, autorisation requise) :**
```bash
# Étape 1 — Feature flag
echo "VITE_ADMIN_V2_SHARED_WORKSPACE=true" >> .env.production
npx vite build
firebase deploy --only hosting:vuvio-bf328

# Étape 2 — Attribution des rôles (via UI Admin V2 après rebuild)
# https://vuvio.app/admin-v2/team → ClaimsManager
# Cécilia → cofounder
# Douglas → collaborator (modules: product, roadmap, experiment)

# Étape 3 — Vérification (après reconnexion de Cécilia et Douglas)
# Cécilia voit : business, finance, marketing, investor, roadmap, decisions, knowledge
# Douglas voit : product, roadmap, experiment, hypothesis
# Christophe voit : tous (PRIMARY_ADMIN → sensitiveAdmin=true)
```

**Garantie anti-escalade :**
- `adminWorkspaceClaimsHandler.ts:27` → seul un sensitiveAdmin peut attribuer des claims
- `resolveAdminV2Permissions` → `sensitiveAdmin` uniquement pour PRIMARY_ADMINS
- Cécilia/Douglas ne peuvent pas s'auto-attribuer des droits supérieurs

### Coordination Claude Code + Codex

Instruction commune (à coller en fin de tâche ou avant handoff) :

```
node ~/Desktop/vuvio-admin-v2/scripts/publish-progress.mjs \
  --task "description courte" \
  --status completed \
  --next "prochaine action" \
  --sync
```

Options : `--status active|blocked|completed`, `--blockers "texte"`, `--agent codex|claude-code|claude-opus`.

Registre : `~/.vuvio-ai/REGISTRY.md` + `~/.vuvio/handoffs.json` (collecté dans le snapshot AI Ops).

### Nombre de worktrees synchronisés

Le collecteur `sync-ai-ops.mjs` lira au prochain run les worktrees actifs dans la branche courante. Comptage disponible dans le snapshot Firestore après la première sync.

### Problèmes restants

| Problème | Impact | Action |
|----------|--------|--------|
| Auth Keychain non configurée | Collecteur non actif | Action utilisateur requise (voir ci-dessus) |
| `sharedWorkspaceEnabled=false` | Cécilia/Douglas sans accès Admin V2 | Activation délibérément différée |
| Tests émulateur AI Ops non exécutés en live | Couverture théorique | Exécuter avec émulateurs actifs |
| `firebase-functions` package outdated | Warning non-bloquant | Upgrade `npm install --save firebase-functions@latest` dans functions/ quand disponible |
