Status: Current

# Changelog — Vuvio

Historique des sessions de travail, du plus récent au plus ancien.

## 2026-12-24 — Guest Access public en préproduction

- Retrait du garde global et de l’allowlist email de l’interface et de l’API staging. Guest Access ouvre les pages publiques, profils, lives, événements, invitations et inscriptions invitées sans connexion.
- Les autres appels API exigent un jeton Firebase; les contrôles existants de propriétaire, d’administration et de workspace restent actifs. Les diagnostics Cloudflare et le traitement d’images produit restent admin-only. Les règles Firestore/Storage ne changent pas.
- Inscription et connexion email/mot de passe activées sur Auth staging. Le formulaire de création de compte est visible; Google reste indisponible faute de fournisseur OAuth staging. Les POST publics sont limités par adresse IP en mémoire, avec un plafond plus bas pour les candidatures.
- Test d’inscription Firebase temporaire réussi puis compte supprimé. Aucun email envoyé pendant ce test.

## 2026-12-24 — Déploiement de la préproduction isolée

- Application publiée sur `https://vuvio-staging-2026.web.app`; Auth, Firestore, Storage et Functions restent isolés dans `vuvio-staging-2026`. L’API refuse les requêtes sans identité autorisée; l’inscription Auth publique reste désactivée.
- Accès initial validé pour `alexandre.ranson@gmail.com` : authentification réelle et Creator Pilots Performance (HTTP 200). Les URLs Hosting répondent en HTTPS; `/api` répond 401 sans jeton.
- Fonctions de lifecycle, statistiques, rappels, replay et notifications déployées avec limites d’instances. OpenAI, Icecat et Waitlist restent hors des secrets de staging. Politique Artifact Registry : conservation de 3 jours.
- Alertes budget staging configurées à 1 €, 5 € et 10 €. Elles notifient les dépassements mais ne constituent pas un plafond dur. Aucun Live Input Cloudflare ni changement DNS n’a été créé; aucun email externe n’a été envoyé pendant la validation.

## 2026-12-24 — Port isolé Globe MapLibre

- Intégration de MapLibre sur `/globe` avec le dataset et le service live existants de C008. `/globe-classic` et `/globe-test-2` conservent le globe précédent. Aucun changement de Firebase, scheduled ingest, replay ou données. Checkpoint `4800e213`.
- Ajout des traductions du panneau Globe FR/EN; assets carte déjà présents réutilisés, pas de copie média. Test GeoJSON 2/2 et build réussis.
- Validation navigateur incomplète: Chromium reste sur l’attente Auth globale avant montage de la route; Playwright WebKit refuse cette version macOS 10.15. Recette appareil et comparaison performance restent requises. C036 POV reste non intégré car son rapport indique encore des validations de droits/publication à terminer.

## 2026-12-23 — Exécution de la convergence MVP

- Port sélectif des optimisations de navigation/performance mobile (`2cb0ecfb`): instrumentation opt-in dev, préchargement vidéo réduit et gestion d’annulation des gestes. Tests gesture/replay/scheduling/share passent; suite ciblée a également des tests incompatibles/expirés sous charge, puis 11/11 ProfileAccessRoute réussis isolément.
- Nettoyage des ressources WebGL au démontage de GlobeTest2 (`412ed899`). Build de validation réussi.
- MapLibre reste non intégré: la branche candidate force un autre projet Firebase, retire des routes C008 et supprime la consommation de scheduled ingest. Le port isolé doit adapter ces contrats et conserver `/globe`.
- Réserve: recette physique mobile après port et mesures comparables avant/après Globe. Aucun push ni déploiement.

## 2026-12-23 — Plan de convergence générale du MVP

- Inventaire read-only des branches/worktrees/AI Operations et mise à jour des statuts C008, Mobile Performance, architecture mobile, Globe, POV Media C036, Guest Access C037, UX/UI, Landing, Creator Pilot Program, Security et C038.
- Référence mobile C008 et gates de performance consignés avec mesures comparables et limites des données appareil. Les optimisations non commitées dans `fix/mobile-performance-navigation` ne sont pas déclarées intégrées.
- Ajout du plan `docs/ops/MVP-CONVERGENCE-PLAN.md` : ordre ajusté, conflits/fichiers partagés, checkpoints/rollback et staging Firebase isolé. Aucun chantier n’a été fusionné; staging non provisionné; aucun service de production appelé.

## 2026-12-23 — Reprise C008 et validation du replay P1.b

- Restauré C008 depuis l’export vérifié du 21/12 19:42 après sauvegarde de l’état local récupérable. Tous les émulateurs restent sur `demo-vuvio-local`; comptes et profil pilote Warren validés. Ajout d’une sauvegarde persistante complète et d’un lanceur unique de reprise.
- Un replay Cloudflare de contrôle a été réellement enregistré, terminé, servi en HLS et associé à sa propre miniature Cloudflare; stats Firestore et attribution `ref=warren` validées. La cause du replay manquant sur les lives immédiats était la lecture exclusive de `activeLives`; `getReplayStatus` prend désormais aussi en charge un live public terminé sous `streams` sans ouvrir les lives privés.
- L’input et la vidéo temporaires ont été supprimés; les quatre inputs préexistants sont intacts. Harness isolé : 4/4 tests réussis lors de la dernière exécution complète. Réserve : l’émulateur n’a pas démontré le déclenchement périodique Pub/Sub; voir `docs/ops/P1-B-CLOTURE.md`.

---

## 2026-12-23 — Clôture de recette P1.b (avec réserve replay)

- Corrigés la métadonnée `streamId` Cloudflare, la création concurrente d’inputs, l’arrêt WHIP borné, la finalisation/stats, l’attribution de vues des lives immédiats et la propagation de miniatures Cloudflare réelles.
- Les miniatures de démonstration ne servent plus pour un replay terminé : placeholder Vuvio pendant le traitement ou en cas d’indisponibilité, puis miniature `thumbnail` Cloudflare lorsqu’elle existe.
- Quatre inputs créés pour P1.b, tous déconnectés et sans vidéo, ont été supprimés après comparaison à l’inventaire initial. Les quatre inputs préexistants ont été préservés. Firebase C008 n’a pas été réinitialisé; Resend reste désactivé.
- Functions tests 10/10, harness isolé Firestore 2/2, tests frontend ciblés 57/57, builds Functions et Vite réussis. Les jobs `onSchedule` n’ont pas été validés par publication Pub/Sub directe dans l’émulateur.
- La diffusion et End Live ont été validés physiquement, mais Cloudflare n’a exposé aucun enregistrement des inputs testés. Replay, miniature réelle et recap issu d’un replay restent à revalider; voir `docs/ops/P1-B-CLOTURE.md`.
- Référence mobile avant Globe/UX enregistrée dans le rapport : Chrome headless, routes froides et Explore réchauffé. Les optimisations `fix/mobile-performance-navigation` sont déjà dans `dev`; une mesure physique iPhone reste nécessaire.

## 2026-12-23 — Préparation Cloudflare Stream et isolation triggers P1.b

- Le GO P1.b couvre deux lives. La config C008 a été réparée sans afficher de secrets en reprenant les clés historiques du checkout principal `~/Desktop/vuvio`; le token actif a réussi une lecture Stream et les quatre inputs préexistants ont été inventoriés sans modification. Un 403 aux endpoints de gestion générale du compte/token n’a pas été interprété comme absence de droits Stream. L’opt-in est actif seulement dans le processus Functions Emulator local.
- Auth Emulator arrêté a été restauré seul depuis l’export C008 vérifié; l’UID Warren, créateur et spectateur correspond aux profils Firestore conservés. Le login Warren passe réellement par le proxy HTTPS LAN. Firestore 8080 n’a pas été redémarré; Functions est actif; Storage 9199 reste arrêté car la sauvegarde disponible ne contient aucun objet. Un événement Warren et l’inscription spectateur avec `creatorRef=warren` sont prêts; aucun email ni input Cloudflare n’a été créé. Caméra/micro et WHIP iPhone restent le point physique avant le harness Firestore/Pub/Sub.
- Le Live Input actuel enregistre automatiquement, sans durée maximale ni suppression programmée. Le plan limite le test à un run court avec un spectateur et prévoit un manifeste exact des IDs, puis la suppression distincte des vidéos et de leur input. Tarifs et sémantique de suppression vérifiés dans la documentation officielle Cloudflare.
- Les triggers Firestore/Pub/Sub ne sont pas actifs dans le Functions Emulator séparé. Pour les valider sans toucher C008, le plan recommande un harness Emulator Suite temporaire sur ports alternatifs, avec fixtures synthétiques et projet demo dédié.

## 2026-12-22 — Préparation P1.b : HTTPS C008 et garde-fous externes

- Le serveur Vite existant sur 5191 utilise le certificat mkcert déjà validé en P0.b. Origines préparées : `https://localhost:5191` sur Mac et `https://192.168.1.172:5191` sur le Wi-Fi actuel. Les certificats restent sous `certs/`, ignorés par Git. Vite et le seul processus Functions ont été relancés; Auth, Firestore et Storage sont restés actifs.
- Les quatre émulateurs C008 ciblent `demo-vuvio-local`; le Functions Emulator reçoit les hôtes Auth/Firestore/Storage locaux explicitement. HTTPS et les proxys LAN ont répondu depuis le Mac. La confiance iPhone et la permission caméra/micro réelles restent à confirmer physiquement. Les triggers Firestore/PubSub restent ignorés car Functions tourne séparément du hub qui héberge les autres émulateurs.
- Les appels Cloudflare Stream restent désactivés dans Functions Emulator. Les routes de diagnostic `raw-input` et `raw-videos` refusent une configuration absente avant tout fetch. Les emails waitlist sont maintenant supprimés dans l’émulateur, comme les emails d’événement; aucune valeur secrète n’a été affichée et aucun appel Cloudflare ou Resend n’a été fait.
- Compilation TypeScript Functions réussie. Le test Chrome headless caméra/micro factices a échoué avant l’ouverture de page sur une erreur Crashpad; aucune capture média n’est déclarée validée. La diffusion réelle, le spectateur HLS, l’arrêt, le replay et l’attribution Warren pendant un live restent en attente d’autorisation Cloudflare et de recette physique.

## 2026-12-22 — Onboarding validé et convergence Landing ciblée

- Récupérés de `e4d3cd1b` les garde-fous de `/onboarding` et `/experimental/onboarding` : attente de l’état Auth/Profil, renvoi des visiteurs vers la connexion pour la route expérimentale, et sortie vers Watch si l’onboarding est déjà terminé. La réconciliation d’inscription Event et l’attribution Creator Pilot existantes restent intactes.
- Tests ciblés OnboardingShell : 4 réussis; build frontend réussi. Aucun asset, dépendance ou champ Firestore ajouté pour ce correctif.
- Landing a été reprise depuis la version isolée `bf507b2d` (dans `release/landing-page-20261217`; le `50252b86` indiqué est uniquement une correction de garde prebuild). L’intégration est limitée à `LandingPage.jsx`, `landing.css` et aux images du redesign; aucune dépendance, configuration de build ou pin MapLibre n’a été repris. Le sélecteur FR/EN suit `LanguageContext` et sa préférence persistée C008. Le build frontend réussit; aucune inscription de recette n’a été soumise. Turnstile et `/api/waitlist` restent à valider localement avec Resend neutralisé.
- Le commit `102192b4` concerne l’ancienne `LiveRecapPage.jsx`, tandis que `/live/:liveId/recap` utilise `LiveRecapPageSimple.jsx`. La route active conserve son implémentation Replay MVP; aucune modification de lifecycle ni de `activeLives` n’a été faite. Les défauts de données absentes et de traduction de la page active restent à traiter dans une convergence Replay dédiée avant P1.b.
- P1.b n’a pas démarré et reste en attente d’autorisation.

## 2026-12-22 — Corrections C008 : EventPage et profil utilisateur

- EventPage réutilise `SettingsPageHeader` pour revenir à la page d’origine, avec Profil en secours; le retour ne déclenche jamais l’annulation de l’événement. Les flèches existantes de `/creator-guide` et `/creators` restent en place.
- Corrigé l’affichage des photos de profil : les URL Storage Emulator sont normalisées par le proxy local déjà utilisé par les couvertures. Les URL de production restent inchangées. Uploads avec progression, aperçu immédiat, remplacement et suppression; les nouvelles images utilisent des chemins uniques, et Firestore conserve les anciennes URL si l’upload ou l’enregistrement échoue.
- Profession/activité facultative; champs, langues, catégories (y compris les anciennes valeurs), playlists Spotify et liens regroupés dans une édition mobile plus compacte, avec catégories et libellés FR/EN réutilisant les référentiels existants.
- Masquage de BottomNav pendant l’édition, en-tête Enregistrer fixe et marges de scroll adaptées au clavier. Ajout d’un avatar Vuvio de secours et d’un diagnostic console en cas d’image cassée.
- Tests ciblés : 14/14 réussis sous Node 22.23.3; build Vite réussi sous Node 20.20.2. Node 20 échoue avant le lancement de Vitest avec `ERR_REQUIRE_ESM` dans `html-encoding-sniffer` / `@exodus/bytes`. Pas de validation physique iPhone dans cette session.
- Mobile Performance : `fix/mobile-performance-navigation` reste ancêtre de `dev` (`28a8bcdc`); aucun commit propre à cette branche n’attend d’intégration. Start a Live P0.b est déjà intégré. Les différences des branches onboarding/landing et Live Recap ont été vérifiées et restent hors scope de ce checkpoint.

## 2026-12-22 — Navigation publique Creator et préférence de langue

- Les pages `/creator-guide` et `/creators` réutilisent le bouton de retour de `SettingsPageHeader`. Il retourne à l’entrée précédente et revient au Profil quand la page est ouverte directement.
- Stabilisé le changement de langue i18n pour les visiteurs et les comptes connectés; la préférence explicite reste enregistrée et le mode automatique reprend la langue du navigateur.
- Ajouté les liens publics Guide du créateur et Devenir créateur au Profil visiteur; les Réglages gardent le programme et le guide accessibles sans compte.
- Tests ciblés navigation, Profil/Réglages et langue : 19 tests réussis. Vérification tactile physique non effectuée dans cette session.
- `fix/mobile-performance-navigation` (`28a8bcdc`) est déjà ancêtre de `dev`; aucun commit unique de cette branche n’est à intégrer. La branche ne change pas séparément les parcours swipe/onglets par rapport à `dev`.
- État des versions : la landing de release `50252b86` diffère de `dev` dans `LandingPage`, ses styles et trois assets; le head onboarding `e4d3cd1b` diffère dans `OnboardingShell` et son test; Start a Live est déjà raccordé par P0.b (`294708ed`, `28a8bcdc`); la correction Live Recap sans fallback mock (`102192b4`, sur `fix/mvp-stabilization-20261205`) n’est pas dans `dev`. Ces lots sont signalés sans intégration.

## 2026-12-22 — Restauration du Creator Guide après P1.a

**Source** : `feat/creator-pilot-program` — guide illustré validé au commit `c9fff8b1`; branche courante `53407a7b`.

- Restauré les 11 PNG référencés sous `public/assets/creator-guide/`; les fichiers du guide, chapitres FR/EN et CSS responsive correspondaient déjà à la source.
- Mis à jour les consignes de couverture et de partage pour les fonctionnalités P1.a. La capture `event-config-mobile.png`, qui montre l’ancien champ URL, reste conservée mais n’est plus affichée dans le chapitre de programmation.
- Vérifié les autres écarts Creator Pilot; les variantes locales ciblant d’anciens chemins Functions/projets et l’écriture directe du feedback ont été conservées de côté pour préserver les contrats et protections C008.
- Vérification des assets locaux réussie; build frontend réussi. Le worktree source Creator Pilot et son screenshot non commité restent intacts.

---

## 2026-12-22 — Clôture de la recette P1.a

**Branche** : `dev` — checkpoint local après `14bc7c8d`
**Validation ciblée finale** : 51 tests frontend (10 fichiers) et 10 tests Functions réussis; compilation TypeScript Functions réussie. Le build frontend P1.a avait réussi lors de la validation précédente; il n’a pas été relancé.

- Programmation, couverture Storage, EventPage, cartes Profil/Upcoming, modification, annulation et démarrage commun via `useStartScheduledLive`.
- Attribution Creator Pilots Warren, conservation au parcours d’inscription et accès aux statistiques Admin Creator Pilots.
- Corrections de persistance du profil/onboarding, accès Admin et raccordement réseau local C008.
- Confirmation d’inscription, annulation et attribution validées sur les émulateurs C008; liens de confirmation/redirection locaux fixés pour rester sur l’origine Mac/LAN.
- La recette manuelle P1.a a été déclarée satisfaisante par l’utilisateur. Les diffusions Cloudflare, la réception email réelle, la fin de live, le replay et la Live Recap restent dans le périmètre P1.b.
- Resend reste désactivé dans les émulateurs. Aucun email réel n’a été envoyé ni reçu pendant cette recette.
- C037 Guest Access (`f891e55a`) a été intégré localement dans `dev` après GO utilisateur (`32ec06db`). Le Lifecycle P1.b n’a pas démarré; les protections Admin, l’accès Creator Pilots et l’inscription Event anonyme avec `ref=warren` ont été préservés.

Le plan P1.b est dans `docs/ops/P1-B-RECETTE-PLAN.md`. Ne pas démarrer P1.b sans autorisation explicite.

---

## 2026-12-18 — P0.b : Raccordement Scheduled Live / Start a Live

**Branche** : `fix/mvp-stabilization-20261205`  
**Tests** : 9/9 frontend, build dev ✓ (erreur `react-easy-crop` pré-existante, hors scope)

**Hook partagé `useStartScheduledLive.js`** :
- Extrait de BottomNav — utilisable depuis BottomNav ET AllUpcomingPage
- Gère les 3 cas de réponse : normal (200 + ingest), idempotent (200 + null ingest déjà `preparing`), conflit 409 (stream déjà `live`/`connecting` → rejoin)
- `activateScheduledStream` → `startStream` (fire-and-forget) → `createLocalLive` → retourne `live.id`
- Pas de `webRTCUrl`/`streamKey` transmis à `createLocalLive` : `CreatorLiveSession` refetch ses propres credentials

**BottomNav.jsx** :
- Remplace l'inline `startScheduledLive` + `startingScheduledId` par le hook
- `closeCreate` appelle `clearLiveStartError` pour reset l'état d'erreur
- Affiche les erreurs de démarrage séparément des erreurs de scheduling
- Navigation avec `state: { scheduledActivation: true }` pour signaler l'overlay

**LivePage.jsx** :
- Overlay "Setting up broadcast…" affiché 15s après activation d'un scheduled live
- Bouton "Cancel" qui appelle `endStream(liveId, 'error')` puis `navigate(-1)` (abandon de préparation)
- Protection `abandonRef` contre double-clic

**AllUpcomingPage.jsx** :
- `useScheduledStreams` remplace les mocks — fallback mocks si API vide
- `useAuth` détecte le propriétaire (`item.creatorId === user?.uid`)
- Bouton "Start now" dans `UpcomingCard` ET `DetailSheet` pour les propriétaires
- Erreur de démarrage affichée en haut de la liste
- `useStartScheduledLive` hook partagé + navigation avec `scheduledActivation: true`

---

## 2026-12-17 — Intégration Lifecycle P0.a dans dev (B1-B5)

**Worktree** : `~/Desktop/vuvio-admin-v2` — branche `dev`  
**HEAD initial** : `7ba918a1` → **HEAD final** : `ea2df68e`  
**Tests** : 18/18 passent  
**TypeScript** : 0 erreur  
**Frontend build** : exit 0 (1m05s)

**Prérequis (étape 0 — commit `e5c01bc5`)** :
- `emailService.ts` : wrapper Resend, no-op si `RESEND_API_KEY` absent
- `emailTemplates.ts` : 5 templates (confirmation, reminder, liveStarted, cancellation, reschedule)
- `resend@^4.8.0` ajouté dans `functions/package.json`
- `resendApiKey` secret ajouté dans `config/env.ts`
- `updateScheduledStream` : handler d'édition de stream générique (non pilot-specific)
- `thumbnailUrl` + `estimatedDurationMinutes` dans `createScheduledStream` + type `StreamDocument`
- Route `POST /streams/:id/edit` dans `index.ts`

**Cherry-picks intégrés (source : `integrate/creator-pilots`) :**
- `c790641e` ← `78304d1c` : B3 watchdog preparing timeout (`monitorStreamHeartbeats.ts`, `env.ts`)
- `8a546293` ← `eab283d9` : B3-toctou guard preparing→live (`endStream.ts`)
- `de775aac` ← `9315e513` : B4 idempotent activateScheduledStream
- `af72e819` ← `e4b1b7c5` : B4-concurrent CAS atomique scheduled→preparing
- `6f19f714` ← `ca10fbaa` : B1 backward guard webhook + B2 notifications CF déplacées
- `a927814b` ← `56897dc0` : B5 notify subscribers on reschedule
- `998b2816` ← `231dcae6` : B5-successive rescheduleSentForTs par timestamp
- `dbf3f397` ← `e2ae0d74` : tests P0.a 18/18
- `ea2df68e` ← `51a9abd9` : docs ops + LIFECYCLE-VALIDATIONS.md

**Conflits résolus** :
- `startStream.ts` : B2 voulait retirer du code email absent dans dev → restauré à HEAD
- `registerForEvent.ts` : B5-successive modifiait un fichier pilot-specific → `git rm` (non porté dans dev)
- `createScheduledStream.ts` : conflit B5 résolu en acceptant la version cherry-pick
- `CHANGELOG.md` + `docs/agents.md` : conflit résolu en gardant les deux sections
- `testLifecycleP0a.mjs` : conflit modify/delete résolu en acceptant la version cherry-pick

**Limitations restantes** :
- Index Firestore `eventRegistrations` non créés en prod (non bloquant pour tests locaux)
- `RESEND_API_KEY` non configuré en prod (emails en no-op)
- `TURN` non configuré en prod (documenté dans memory)
- Validations CF manuelles CF-1→CF-5 (voir `docs/ops/LIFECYCLE-VALIDATIONS.md`)

---

## 2026-12-10 — Master Dossier V2 : sécurisation Option C — contenu vers Firestore

**Branche** : `dev`  
**Commits** : `62ffb649` (security) + merge intégration précédent  
**Statut** : Bundle propre (audit statique ✅), audit bundle en cours — déploiement en attente GO/NO-GO

**Sécurisation :**
- `masterDossierData.js` : stripped de TOUS les champs narratifs (headline, summary, content, 36 chapitres) + suppression des exports TRACTION/PROGRAMS/BUDGET
- `AdminV2MasterDossier.jsx` : charge le contenu depuis Firestore via `useWorkspaceCollection('dossierChapter')` + merge avec structure statique
- `scripts/dossier-seed-data.json` : backup intégral des 36 chapitres + meta (budget/programmes/traction) — non bundlé
- `scripts/seed-dossier-firestore.mjs` : script de seeding authentifié (Keychain, --dry-run, --emulator)
- `.gitignore` : exclusion de `docs/strategy/`, `docs/pitch-factory/`, `docs/business/`, `docs/growth/` (fix S3)
- 29 docs stratégiques supprimés du tracking git (`git rm --cached`)
- `functions/.env.local` : `ADMIN_WORKSPACE_API_ENABLED=true`
- `.env.local` : `VITE_ADMIN_V2_SHARED_WORKSPACE=true`

**Risque S1 résiduel** : `knowledge.js` importe 9 `.md` via `?raw` → `AdminDocsPage` bundle — fix séparé requis

**Delta prod→dev** : 24 commits F7 Admin V2 non déployés + 5 Master Dossier + 1 security = ~30 commits en attente

---

## 2026-12-09 — Master Dossier V2 : finalisation complète + branche d'intégration

**Branche** : `feat/admin-v2-master-dossier-integration`  
**Commits** : `b028384d` → `0e79ae29` (4 commits cherry-pick depuis `feat/master-dossier-v2`)  
**Statut** : Prêt pour validation — aucun push/merge sans autorisation

**Fonctionnalités livrées :**
- `AdminV2MasterDossier.jsx` — composant React complet (36 chapitres, 4 versions, mode présentation/export)
- `useLiveTraction()` — hook Firestore avec fallback statique et cache TTL 5 min
- Garde d'accès `canAccessAdminV2Module(permissions, 'dossier')` — permission `knowledge`
- Workspace collaboratif via `useWorkspaceCollection('dossierChapter')` (kind isolé, sans collision)
- `AdminV2WorkspaceConflict` monté si feature flag `VITE_ADMIN_V2_SHARED_WORKSPACE=true`
- Navigation Admin V2 : groupe Stratégie → Master Dossier (entrée `dossier`)

**Corrections de session :**
- Kind `knowledge` → `dossierChapter` pour isoler les chapitres du Knowledge Hub
- Cache TTL 5 min dans `traction.js` pour limiter les lectures Firestore (évite ~24k reads/session)
- Conflit cherry-pick `AdminV2Page.jsx` résolu : HEAD + case `dossier` inséré

**Risques identifiés (non bloquants pour validation) :**
- `knowledge.js` importe 9 `.md` stratégiques en `?raw` statique → bundle public (préexistant, hors scope)
- `masterDossierData.js` embarque snapshot traction dans bundle → risque MEDIUM si compétiteurs inspectent JS

**Builds vérifiés** : `feat/master-dossier-v2` exit 0 · `feat/admin-v2-master-dossier-integration` exit 0

---

## 2026-12-08 — Admin V2 F7 : déploiement Lot B — production

**Commits déployés** : `9b225374` → `99348ff7` (19 commits, merge ff-only)  
**Heure de déploiement** : 2026-12-08T17:08Z  
**Services** : Firebase Hosting + Cloud Function `api` (Node 22, europe-west1) + Firestore Rules

**Ce qui est en production :**
- Permissions P0 : Cécilia et Douglas bloqués sur toutes les routes Admin V1 (`/admin/*`)
- Firestore `isAdmin()` restreint aux PRIMARY_ADMINS (alexandre + christophe uniquement)
- `isPrimaryAdminEmail(null)` → `false` (fix null-safety)
- Docs internes exclues du bundle public (Vite glob exclus)
- API docs sécurisée : `GET /api/admin/docs` + `GET /api/admin/docs/:id` — 106 documents, 5 catégories
- AI Operations : module complet connecté à Firestore (8 onglets + fallback statique)
- UserChip : menu compact en haut à droite (initiales, rôle, "Copier token sync" pour PRIMARY_ADMINS)
- Auth Keychain autonome : `setup-aiops-auth.mjs` — refresh_token Keychain, plus d'expiry 1h
- Collecteur `sync-ai-ops.mjs` : lit git, worktrees, registre vuvio-ai, sessions agents
- Visionneuse docs sécurisée (`/admin-v2/audits`) : permission-gated, markdown sans lib externe
- `publish-progress.mjs` : commande de coordination Claude Code + Codex

**Collecteur launchd** : ✅ ACTIF — Keychain configuré, première sync effectuée (version 3, 12 worktrees), intervalle 15 min

**Corrections après déploiement** :
- IAM `serviceAccountTokenCreator` accordé au service account Cloud Run
- Bug argv index-0 dans sync-ai-ops.mjs
- Schema Firestore étendu (activeSessions, registryEntries)
- Contournement macOS TCC Desktop (script dans ~/.vuvio/)
- VUVIO_REPO_ROOT env var pour worktrees

---

## 2026-12-08 — Admin V2 F7 session 4 : hardening collecteur, coordination multi-agent, tests

**Branche** : `feat/admin-v2-f7`

**Corrections critiques**
- `isPrimaryAdminEmail(null)` retournait `null` au lieu de `false` → ajout de `!!` (`bda3c829`)
- URL API collecteur corrigée (`api-h75tfywqzq` → `api-4clo52m3sq`) + vraie clé Web Firebase (`81121015`)
- NVM résolution via `~/.nvm/alias/default` + résolution d'alias chaînés → Catalina-compatible (`779e9cea`)

**Coordination multi-agent** (`a54a6b26`)
- Nouveau `scripts/publish-progress.mjs` : Claude Code et Codex publient leur avancement dans `~/.vuvio-ai/sessions/` + `~/.vuvio-ai/REGISTRY.md` + `~/.vuvio/handoffs.json`
- `sync-ai-ops.mjs` lit maintenant le registre vuvio-ai (sessions actives, 10 dernières entrées registry, checks.json)
- Lock file `~/.vuvio/sync.lock` + fingerprint pour éviter les écritures Firestore inutiles

**launchd hardening** (`779e9cea`)
- Rotation des logs (1 MB, 2 archives), vérification réseau avant sync
- Flag `--uninstall` pour nettoyage complet (plist + wrapper)

**Visionneuse docs sécurisée** (`61bd495e`)
- `AdminV2SecureDocs.jsx` : liste depuis `/api/admin/docs`, rendu markdown sans lib externe
- Groupage par domaine, recherche, filtre catégorie, badge "document sensible" (owner-only)
- Intégrée dans AdminV2Page module `audits`

**Tests** (`bda3c829`, `66a31cc1`)
- 9 tests unitaires `AdminV2Permissions.test.jsx` (purs, env node — isPrimaryAdminEmail, isAdminEmail, resolveAdminV2Permissions)
- 11 tests émulateur `adminAiOps.emulator.test.mjs` (permissions, OCC, payload, sync-auth)
- TS build propre : 0 erreur

---

## 2026-12-08 — Admin V2 F7 session 3 : sécurité complète + AI Ops production-ready

**Branche** : `feat/admin-v2-f7`

**P0 — Blocage Admin V1 complet** (`ce8e021c`)
- Toutes les routes `/admin/*` utilisent maintenant `isPrimaryAdminEmail` : Cécilia et Douglas ne peuvent plus y accéder
- `firestore.rules` `isAdmin()` restreint à PRIMARY_ADMINS (plus de Cécilia/Douglas dans analytics/lives)
- Pages corrigées : `AdminDocsPage`, `AdminMarketingPage`, `AdminInvestorCrmPage`, `AdminBusinessPage`, `App.jsx (AdminRoute)`

**API docs sécurisée** (`c51171ed`)
- Nouveau endpoint `GET /api/admin/docs` + `GET /api/admin/docs/:id` — docs servies depuis la Cloud Function, jamais depuis le bundle public
- 5 catégories de permissions : `owner-only` (PRIMARY_ADMINS), `security` (owner/cofounder), `business`, `qa`, `technical`
- Script `scripts/build-docs-index.mjs` génère l'index + copie les 106 docs avant déploiement

**Auth Keychain autonome** (`60e63253`)
- Nouveau endpoint `POST /api/admin/aiops/sync-auth` — émet un custom token Firebase (PRIMARY_ADMINS uniquement)
- Script `scripts/setup-aiops-auth.mjs` : custom token → refresh_token → stocké dans macOS Keychain
- `sync-ai-ops.mjs` : lire Keychain → échanger refresh_token → ID token frais (plus d'expiry 1h)
- `install-ai-ops-sync.sh` : résolution NVM via chemin absolu (launchd ne charge pas `.zshrc`)

**Plan déploiement formel** :
- Lot A (sécurité) : cherry-pick `55e3a70e 52251e79 3becbdf9 ce8e021c` → autorisation requise
- Lot B (AI Ops complet) : merge `feat/admin-v2-f7` → après validation Lot A

---

## 2026-12-08 — Admin V2 F7 : AI Operations, UserChip, sécurité

**Branche** : commits directs sur `main` (agent isolé).

**P0.1 — Panneau auth retiré**
- `AdminV2AuthStatus` supprimé du layout permanent (bandeau encombrant)
- Remplacé par `UserChip` compact dans le header : initiales, badge rôle, dropdown (actualiser token, diagnostics, déconnexion)

**P1 — Module AI Operations**
- Nouveau module "AI & Opérations" → "AI Operations" (icône `Cpu`) dans la navigation
- 8 onglets : Overview KPI, Chantiers (9 chantiers réels), Agents (5), Skills & MCP (6), Sessions & Handoffs, Git & Worktrees, Tests & QA, Déploiements
- `src/data/aiOpsData.js` : registre des chantiers, agents, skills, déploiements
- Note de sync explicite : données statiques, synchronisation locale à implémenter

**Sécurité — finding documenté**
- `ADMIN_EMAILS` → `legacyAdmin=true` → `sensitiveAdmin=true` pour Cécilia et Douglas
- Impact actuel : nul (`sharedWorkspaceEnabled=false`)
- Fix préparé dans `ADMIN_V2_F7_PROGRESS.md` — à appliquer avant activation workspace
- Vulnérabilités npm : devDependencies uniquement, non exposées en prod

**Commits** : `7d80021a`, `48084ba3`

---

## 2026-12-08 — Onboarding V2 Gear UX — déploiement production

Branche `feat/onboarding-gear-ux` → intégration ciblée → `main` → Firebase Hosting.

**GearCustomizeModal (nouveau composant)**
- Fiche unifiée add/edit : photo (crop 1:1), nom, marque, modèle, catégorie, notes personnelles
- Mode `add` : invitation Sparkles, bouton "Ajouter à mon équipement"
- Mode `edit` : bouton "Enregistrer" + suppression avec Trash2
- Toute sélection (suggestion, recherche, streaming gear, manuel) ouvre la fiche avant d'ajouter

**ImageCropModal (nouveau composant)**
- `react-easy-crop@6.2.5` — recadrage 1:1 avec zoom slider avant ajout photo
- Canvas `getCroppedImg` → JPEG 0.88 qualité

**AddEquipmentPanel (refonte)**
- Plus d'ajout direct : toutes les sélections passent par `onCustomize(preFilledData)` → `GearCustomizeModal`
- `autoFocus` supprimé sur SearchBar (clavier mobile ne s'ouvre plus automatiquement)
- `createPortal(…, document.body)` pour sortir du stacking context Framer Motion

**Inventaire style RPG**
- Grille 3 colonnes, slot vide en 1ère position
- Icône ✕ (supprimer) et ✏ (éditer) directement sur chaque carte
- Photo user = `object-fit: cover`, image catalogue = `object-fit: contain` (via `data-source` CSS)

**Corrections Android**
- Double contour search bar : `-webkit-appearance: none; appearance: none`
- Filtres écrasés : `flex-shrink: 0` sur `.ob-eq-tabs` et `.ob-eq-univ-tabs`
- Footer masqué quand panel équipement est ouvert (`ob-cta--hidden`)

**Bug critique corrigé (createPortal)**
- `GearCustomizeModal` et `AddEquipmentPanel` rendus dans un `motion.div` Framer Motion
- CSS transform crée un stacking context → `position: fixed` piégé, footer passait par-dessus
- Fix : `createPortal(…, document.body)` sur les deux composants (commit `2e785aad`)

**Bio & i18n**
- "Outdoor" → "Plein air" (FR, replace_all)
- Suggestions bio enrichies par activités en plus des catégories
- Textarea bio compacte (rows=3)

**Commits déployés**
- `5d360dbc` feat(onboarding): Gear UX V2 — 19 fichiers, 2379 insertions
- `2e785aad` fix(onboarding): createPortal — 2 fichiers, 8 insertions

**Rollback** : `git reset --hard 04153388 && npx vite build && firebase deploy --only hosting:vuvio-bf328`

---

## 2026-12-08 — Admin V2 Phase C : mise en production (merge dev→main)

Merge `feat/admin-v2-phase-c` → `dev` → `main`. Déploiement hosting + functions + firestore.rules.

---

## 2026-12-06 — Onboarding V2 — Corrections Visuelles & Responsive Mobile/Desktop

Restauration CSS complète depuis Vuvio-Lab + corrections des problèmes visuels identifiés + véritable adaptation responsive desktop.

**Problème 1: Espaces Vides Éliminés**
- `.ob-body__inner` avait `min-height: 100%` → changé à `min-height: auto`
- Résultat: Contenu démarre immédiatement après header sans whitespace artificiel

**Problème 2: Responsive Design Ajouté**
- 3 breakpoints media queries: 480px (tablets), 1024px (desktop), 1440px (large)
- Mobile (base): 560px max-width, 3-col grilles, 28px titles
- Tablets (480px+): 540px max-width, marges augmentées
- Desktop (1024px+): 900px max-width, 4-col grilles, 32px titles, padding 20px 40px
- Large (1440px+): 1100px max-width, 5-col grilles, padding 24px 60px

**Vérifications & Build**
- Build Vite réussi (2887 modules, 0 erreurs)
- Traductions FR/EN complètes et vérifiées
- CSS Grid 3-row (auto 1fr auto) inchangé
- Animations Framer Motion inchangées
- Firebase/Auth intacts

**Fichiers Modifiés**
- `src/styles/pages/onboarding.css` (+108, -4): Suppression min-height: 100%, ajout 3 media queries

**État Final**
- ✅ Pas de commits créés
- ✅ main/dev intouchées
- ✅ Serveur dev actif: http://localhost:5173/experimental/onboarding
- ✅ Prêt pour tests visuels manuels (mobile 375×812, desktop 1440×900)

---

## 2026-12-07 — Admin V2 Phase C : Team & Permissions, entrée Settings, plan production

Branche `feat/admin-v2-phase-c`. Reprise du chantier F5 après `4354ef7d`.

**Team & Permissions (`AdminV2Team.jsx`)**
- Nouvelle page sensitiveAdmin-only avec 3 membres définis : Alexandre (Owner + Admin), Cécilia (Co-Founder), Douglas (Technical Collaborator).
- Matrice de permissions interactive par rôle × module (toutes combinaisons visibles).
- Détail par membre : accès module par module, instructions d'attribution des claims Firebase.
- Notes de sécurité pré-activation : assets Vite docs bundle, règles Firestore users.
- Module `team` ajouté à `adminModules` dans `permissions.js` (réservé sensitiveAdmin).
- Ajouté dans la navigation Admin V2 (groupe Administration · Membres).

**Entrée depuis Settings**
- Lien `Admin V2` ajouté dans `SettingsPage.jsx` pour les comptes allowlist, au-dessus de l'Admin console existant.

**Plan de mise en production**
- `docs/ops/admin-audit/ADMIN_V2_PRODUCTION_PLAN.md` créé.
- Deux niveaux distincts : déploiement initial (pages locales, sans backend partagé) et activation workspace partagé (checklist sécurité, attribution claims, rollback).
- Checklist complète avant chaque déploiement documentée.

**Validation**
- `npx vite build` PASS (57 s, 2949 modules).
- `permissions.test.js` 3/3 PASS.
- Vite dev server `localhost:5192` répond HTTP 200.
- Commits : `266bfff0`, `61b5b7ec`.

---

## 2026-12-16 — Creator Pilots Integration — Lifecycle P0.a lot de clôture

Branche `integrate/creator-pilots` — 18/18 tests passent. Aucun merge/push/deploy.

**B3-TOCTOU — Guard preparing_timeout** (`endStream.ts`)
- Si un stream passait de `preparing` à `live` entre la lecture du monitor et la commit de la transaction `endStream`, le live actif était terminé à tort.
- Correction : la transaction vérifie `backendReason === 'preparing_timeout' && stream.status !== 'preparing'` et abandonne silencieusement.

**B4-concurrent — CAS atomique scheduled→preparing** (`activateScheduledStream.ts`)
- Deux requêtes simultanées pouvaient toutes deux lire `scheduled`, appeler CF et créer deux live inputs orphelins.
- Correction : le check de statut et la mise à jour `scheduled→preparing` sont maintenant dans une transaction Firestore. La première commit gagne ; la seconde lit `preparing` sans CF IDs et reçoit 409.

**B5-successive — Dedup par timestamp** (`createScheduledStream.ts`, `registerForEvent.ts`)
- `rescheduleSent=true` (booléen) bloquait toutes les notifications de reprogrammation après la première.
- Correction : remplacé par `rescheduleSentForTs: number|null` (epoch ms). Chaque nouveau `scheduledStartAt` distinct déclenche une notification ; la même date répétée est filtrée par comparaison de valeurs.
- `registerForEvent.ts` initialise `rescheduleSentForTs:null` dans les deux paths (invité et compte).

**Tests** : 18/18 (B5-e/f successifs ajoutés), build TypeScript propre.

**Docs** :
- `docs/ops/LIFECYCLE-VALIDATIONS.md` créé : 5 scénarios CF manuels, compatibilité arrière, Vitest 5 échecs préexistants, 3 exigences de convergence (C-1 share URL, C-2 APP_URL, C-3 paramètre ref).
- `docs/agents.md` mis à jour : registre de coordination avec tous les commits, corrections et dépendances.

**Commits** :
- `eab283d9` fix(lifecycle): B3-toctou
- `e4b1b7c5` fix(lifecycle): B4-concurrent
- `231dcae6` fix(lifecycle): B5-successive
- `e2ae0d74` test(lifecycle): 18/18 passent

---

## 2026-12-15 — Creator Pilots Integration — Lifecycle P0.a (B1–B5)

Branche `integrate/creator-pilots` (worktree `~/Desktop/vuvio-creator-pilots-integration`).
Aucune modification frontend, aucune nouvelle collection, aucun merge/push/deploy.

**B1 — Guard backward webhook status** (`cloudflareWebhook.ts`)
- La transition `CF live_input.started → status: connecting` s'exécutait de manière inconditionnelle, pouvant écraser un statut `live` déjà établi.
- Correction : wrappé la mise à jour dans une transaction Firestore qui vérifie le statut courant ; seules les transitions `preparing → connecting` et `connecting → connecting` sont autorisées.

**B2 — Notifications live-start déplacées vers le webhook CF** (`cloudflareWebhook.ts`, `startStream.ts`)
- Les e-mails "stream is live" étaient envoyés depuis `startStream`, avant que Cloudflare confirme la diffusion (risque de faux positifs).
- Correction : bloc email retiré de `startStream`, ajouté dans le handler `live_input.started` du webhook CF. Flag `liveStartSent` + clé d'idempotence `live-start-${regDoc.id}`.

**B3 — Watchdog pour sessions `preparing` abandonnées** (`monitorStreamHeartbeats.ts`, `env.ts`)
- Les streams bloqués en `preparing` (créateur parti après activation CF) consommaient un slot CF indéfiniment.
- Correction : la requête de monitoring inclut maintenant `preparing` ; si `updatedAt` > 600 s, `endStream` est appelé et l'input CF orphelin est supprimé. Timeout configurable via `STREAM_TIMEOUTS.preparingTimeoutSeconds`.

**B4 — Idempotence de `activateScheduledStream`** (`activateScheduledStream.ts`)
- Une seconde requête sur un stream déjà `preparing + cloudflareLiveInputId` créait un second input CF orphelin.
- Correction : early-return 200 avec `{ idempotent: true }` si le stream est déjà en `preparing` avec un input valide.

**B5 — Notification e-mail sur reschedule** (`createScheduledStream.ts`)
- Les abonnés inscrits à un événement n'étaient pas notifiés lors d'un changement de date.
- Correction : bloc background Promise ajouté dans `updateScheduledStream` ; requête sur `eventRegistrations` filtrée par `confirmed=true, rescheduleSent=false` ; flag `rescheduleSent` + clé `reschedule-${regDoc.id}-${ts}`.

**Environnement de développement**
- `scripts/dev-start.sh` : script de démarrage fiable (kill ports → build → emulateurs → local-functions → seed → Vite).
- `docs/ops/DEV-ENVIRONMENT.md` : référence complète ports/credentials/URLs/commandes.
- `.gitignore` : logs emulateurs exclus.
- `local-functions.mjs` : serveur Express port 5101 chargant `functions/lib/index.js` directement (bypass emulateur Functions).
- `firebase.creator-pilots-emulator-test.json` : config dédiée (ports 8281/9311/9200, UI désactivée).

**Tests**
- `functions/scripts/testLifecycleP0a.mjs` : 16/16 tests passés (B1-a/b/c/d, B2-a/b, B3-a/b, B4-a/b/c/d, B5-a/b/c/d).
- Build TypeScript `functions/` propre après chaque commit.

**Commits** (sur `integrate/creator-pilots`) :
- `0588b2a8` chore(dev): add local dev environment setup
- `ca10fbaa` fix(lifecycle): B1 guard backward webhook status + B2 move live-start notifications
- `78304d1c` fix(lifecycle): B3 watchdog for abandoned 'preparing' streams
- `9315e513` fix(lifecycle): B4 idempotent activateScheduledStream
- `56897dc0` fix(lifecycle): B5 notify registered subscribers on stream reschedule

---

## 2026-11-24 — Réconciliation dev, tests automatisés et Node Catalina

Branche locale `dev` synchronisée en fast-forward sur `origin/dev` dans le worktree dédié `/private/tmp/vuvio-dev-synced`. Les deux pointes étaient `7fa9665` après synchronisation. Les worktrees des autres branches, les stashes et les fichiers non suivis du checkout principal ont été préservés.

**Tests frontend**
- Ajout de Vitest, jsdom et Testing Library, du fichier `vitest.config.js` et des scripts `npm test` / `npm run test:watch`.
- Les cinq fichiers de tests frontend existants passent : **51/51 tests**.
- Correction de la mesure active dans `StreamViewTracker` : les secondes actives sont maintenant visibles dans les métriques courantes et les seuils 3/10/30 secondes sont évalués après accumulation du tick.
- Réparation des tests hérités : mock AnalyticsClient hoisté au niveau module, attente de flush corrigée, singleton de session réinitialisé par test, test AnalyticsPage en URL de production et contrôle de ses cinq lectures Firestore. Aucun test ni assertion n’a été supprimé.

**Tests Functions**
- Ajout d’un `tsconfig.test.json` qui compile les deux suites existantes et leurs imports TypeScript vers `lib-test/` ; les deux fichiers portent maintenant des noms de sortie distincts.
- Scripts `test:compile`, `test` et `test:build` alignés sur les fichiers générés. Les deux suites passent : **10/10 assertions** ; le script `test:build` (typecheck complet + tests) passe également.
- `functions/package.json` et `firebase.json` conservent Node 22 pour le runtime Functions ; `.nvmrc` fixe Node 20.20.2 pour le développement local et les validations Catalina. NPM signale des avertissements `EBADENGINE` lors de l’installation Functions sous Node 20, car plusieurs dépendances Functions demandent Node 22 ; ils n’empêchent pas le typecheck ni les tests sous Node 20.

**Environnement Claude Code / Codex**
- Ajout de `.nvmrc` (`20.20.2`) et des commandes `nvm use`, `npm ci`, `npm test`, `npm run build`, `npm --prefix functions ci`, `npm --prefix functions test` et `npm --prefix functions run test:build` à `AGENTS.md`.

**Validation**
- `npm test` avec Node 20.20.2 : 5 fichiers, 51 tests passés.
- `npm --prefix functions run test:build` avec Node 20.20.2 : build TypeScript et 10 tests passés.
- `npm run build` avec Node 20.20.2 : réussi. Avertissements restants : références d’images résolues à l’exécution, imports Firebase à la fois dynamiques et statiques, gros bundles (globe 2.1 MB, entrée 1.4 MB, cartes 1.05 MB).
- Les tests React affichent un avertissement de clé manquante dans une liste de `AnalyticsPage`; il ne fait pas échouer les assertions et reste à corriger séparément.

**Fichiers principaux** : `.nvmrc`, `AGENTS.md`, `package.json`, `package-lock.json`, `vitest.config.js`, `functions/package.json`, `functions/tsconfig.test.json`, les tests Analytics existants et `src/services/analytics/streamViewTracker.ts`.

---

## 2026-11-24 — Audit application — corrections et état Git

Commit `51d5dc71119dff90ca576ed263a7e290c21ecd59` (`fix(app): repair audited navigation, sharing and feedback controls`), poussé sur `origin/dev` après build de production réussi.

**Corrections enregistrées**
- Rappels des lives à venir : persistance locale cohérente entre Explorer et la page À venir, avec activation et désactivation réelles du rappel local.
- Partage d’événements : lien avec identifiant d’événement qui ouvre directement sa fiche ; retour utilisateur pour partage, copie ou échec.
- Partage des profils et des récapitulatifs : utilisation du partage natif ou copie du lien avec statut visible.
- Récapitulatifs partagés : route `/share/live/:liveId/recap` redirigée vers la page récapitulative, avec normalisation des identifiants `created-*`.
- Formulaire de problème : suppression du faux succès et de la fausse référence ; préparation d’un brouillon e-mail qui précise que le signalement n’est pas encore transmis.
- Actions sans effet supprimées ou remplacées par un contact e-mail explicite ; liens secondaires de rappel inactifs supprimés.
- Cartes lives et événements accessibles au clavier ; traductions françaises et anglaises de la liste des lives ; vignettes cassées remplacées par des ressources centralisées.
- Préchargement automatique du globe retiré du démarrage global pour éviter son transfert sur toutes les pages.

**Contrôles**
- `npm run build` : réussi sur le worktree isolé basé sur `origin/dev`.
- Tests ciblés du brouillon e-mail et de la persistance/désactivation des rappels : réussis.
- Vérifications de syntaxe JSX, JSON i18n, `git diff --check` et ouverture Chrome de la fiche événement partagée : réussies.
- Le canal Firebase Hosting Preview `audit-controls-20261124` répond en 200 pour les routes contrôlées et expire le 2026-12-01. Aucun déploiement production ou Functions n’a été lancé.

**Limitations restantes**
- Le rappel est une préférence locale ; aucun service serveur ne programme ni n’envoie une notification à l’heure du live.
- Le formulaire prépare un e-mail : l’utilisateur doit l’ouvrir et l’envoyer. Aucun endpoint interne de réception/traitement de signalements n’est relié.
- Les parcours authentifiés, diffusion réelle, lecture HLS et replay nécessitent encore un test de bout en bout sur Firebase/Cloudflare.
- La suite Vitest du dépôt n’a pas été lancée : dépendances de test absentes dans l’environnement et aucun script `test` déclaré. Le build et les contrôles ciblés ci-dessus ont été lancés.
- La compilation affiche des avertissements existants de gros chunks et de références d’assets. Le preview Hosting a averti que le rewrite `waitlist` ne trouvait pas d’endpoint Function valide ; les pages contrôlées restaient accessibles.

**État Git et stratégie de réconciliation proposée (non exécutée)**
- Au moment du contrôle, `origin/dev` était `cb6c87e`; `dev` contenait les sept commits listés ci-dessous qui n’étaient pas sur `origin/dev`. Le commit `51d5dc7` a été ajouté directement à `origin/dev`; `main` est restée sur `1c2582e`.
- Préparer d’abord une sauvegarde/référence des deux pointes, puis intégrer la pointe `origin/dev` dans `dev` via merge (ou rebase contrôlé si l’équipe préfère une histoire linéaire), en résolvant les recouvrements et en relançant build/tests. Pousser `dev` uniquement après revue de la résolution. Ne pas réinitialiser ni forcer la branche.
- L’analyse non destructive `git merge-tree` entre `dev` local et `51d5dc7` ne montre pas de marqueurs de conflit textuel, mais plusieurs chemins modifiés des deux côtés demandent une revue fonctionnelle : `src/App.jsx`, `src/components/ReportProblemForm.jsx`, `src/data/mapStreams.js`, `src/data/mockStreams.js`, `src/i18n/locales/en.json`, `src/i18n/locales/fr.json`, `src/routes/AllLivesPage.jsx`, `src/routes/AllUpcomingPage.jsx`, `src/routes/ConversationPage.jsx`, `src/routes/ExplorePage.jsx`, `src/routes/LiveSummaryPage.jsx`, `src/routes/ProfilePage.jsx`, `src/routes/WatchPage.jsx`, `src/services/reportProblemService.js`, `src/services/upcomingReminderService.js`, `src/styles/pages/live-summary.css`, `src/styles/pages/live.css` et `src/styles/pages/support.css`. Les collisions les plus sensibles sont `App.jsx` (route admin temps réel), `WatchPage.jsx` (pause/reprise), et les locales (libellés dashboard). Le journal `CHANGELOG.md` a aussi des ajouts sur les deux branches.

**Sept commits de `dev` local absents de `origin/dev` au contrôle**
1. `115bbb97c6e1fe57804b9857342c9d81b557cb6d` — `feat(admin): centralize admin email list + sync Firestore rules` — sécurité Firestore et liste des admins.
2. `d2bfc4f3b6cef6b5b8ca84f441a5bbe641a2e975` — `feat(admin): financial dashboard scaffold + pause-resume fixes` — dashboard, fonctions Sheets et premiers changements pause/reprise. **Chevauchement** : `CHANGELOG.md`, `src/routes/WatchPage.jsx`.
3. `d3574fa3a522cb53ea8806cc03ebd95979e83f8b` — `feat(settings): add Financial dashboard entry in admin group` — navigation Settings.
4. `e0f01ace4024c431391c7600c69d8fd9d04173ac` — `chore: update Google Sheets setup doc + i18n locales` — documentation et traductions. **Chevauchement** : `src/i18n/locales/en.json`, `src/i18n/locales/fr.json`.
5. `ea498fce6b90f89653ba25e03febc8228764d473` — `fix(admin): switch financial dashboard to ADC + centralize server-side admin list` — credentials ADC et liste admin serveur. Pas de chemin source en commun avec `51d5dc7`.
6. `8cc1e6bf76820637866efba4fd9a5f2a84703ca2` — `feat(workshop): port Phase 4 Realtime SFU PoC + fix Firestore security` — POC SFU et règles Firestore. **Chevauchement** : `src/App.jsx` pour la route admin temps réel.
7. `74de728480794dd98de2675924d2bbcd56c420b9` — `feat(admin): complete financial dashboard Phase 2` — dashboard financier et initialisation Functions. Pas de chemin source en commun avec `51d5dc7`.

Les collisions de chemins ci-dessus sont des recouvrements, pas des conflits de merge confirmés ; le graphe actuel a une base commune `cb6c87e`. La stratégie de réconciliation reste à approuver et exécuter ultérieurement.

**Suite de tests automatisés à réparer**
- Frontend : `package.json` ne déclare aucun script `test` et `vitest`/`jsdom` ne sont pas installés. Les tests existants importent aussi `@testing-library/react`; ajouter les dépendances de test adaptées puis un script Vitest explicite avant de pouvoir les exécuter.
- Functions : `functions/package.json` lance `node --test "lib/test/**/*.test.js"`, mais `functions/tsconfig.json` limite `rootDir` à `src` et n’inclut pas `test/`. Le test source `functions/test/validation.test.js` importe `../src/shared/validation.js`, alors que le fichier réel est `validation.ts` ; l’exécution directe échoue avec `ERR_MODULE_NOT_FOUND`. Inclure/compil­er les tests dans une sortie dédiée et faire pointer leurs imports vers les modules compilés, puis aligner les scripts `test` et `test:build` sur les fichiers générés réellement produits.
- Validation observée sur la branche réconciliée avec Node 20.20.2 : `npm run build` passe ; l’exécution directe de `node --test functions/test/validation.test.js` échoue au chargement de `validation.js`, avant les assertions. Aucun test automatisé n’est donc déclaré vert par cette réconciliation.

**Compatibilité Node / macOS Catalina**
- Sur macOS 10.15.8 Catalina, `/usr/local/bin/node` a échoué au chargement avec `dyld: Symbol not found` car le binaire était construit pour macOS 13.5.
- Les contrôles ont fonctionné avec le Node 20.20.2 de NVM situé sous `~/.nvm/versions/node/`. Sur Catalina, utiliser un binaire Node explicitement compatible avec macOS 10.15 ou exécuter le build dans un environnement récent ; ne pas confondre cette panne de runtime avec un échec applicatif.

---

## 2026-11-23 — Pause / Resume Live — Étapes A (audit) + B (démo UX)

Implémentation de la fonctionnalité Pause / Resume live en deux étapes : audit technique complet + démo UX isolée derrière un feature flag.

**Audit (Étape A)**
- Architecture complète auditée : `webrtcService.js`, `WatchPage.jsx` (CreatorLiveSession + LiveViewer), `createdLiveService.js`, `functions/src/streams/getReplayStatus.ts`, `finishStream.ts`.
- Décision technique : **track-mute** (pas de déconnexion WHIP) → un seul enregistrement Cloudflare continu avec silence/noir pendant la pause. Pas de nouveau segment, pas d'impact sur le replay existant.
- Limitation documentée : le replay contient les segments de pause (noir/silence). Un post-processing via Cloudflare Clips API serait nécessaire pour un replay propre — reporté à la Phase C.

**Démo UX (Étape B) — feature flag `VITE_PAUSE_RESUME_ENABLED=true` requis**
- `webrtcService.js` : ajout de `pauseWhipTracks()` / `resumeWhipTracks()` via `sender.track.enabled`.
- `src/components/live/PauseLiveSheet.jsx` : bottom sheet avec choix de durée (2 / 5 / 10 min / indéterminé).
- `src/styles/components/live-pause.css` : styles complets (sheet, vue créateur en pause, overlay spectateur, reconnecting).
- `WatchPage.jsx` :
  - Bouton **Pause** dans les contrôles créateur (feature-flagged).
  - `pauseLive()` : mute les tracks, met à jour Firestore (`liveStatus: 'paused'`, `pauseStartedAt`, `pauseExpectedEndAt`).
  - `resumeLive()` : réactive les tracks, réinitialise Firestore (`liveStatus: 'live'`).
  - `endLive()` : inclut `broadcastDurationSeconds`, `totalPausedSeconds`, `pauseCount` dans les stats Firestore.
  - `CreatorPauseView` : écran créateur avec chrono de pause, temps restant, bouton Reprendre, bouton Terminer.
  - `ViewerPauseOverlay` : overlay spectateur avec compte à rebours si durée annoncée.
  - Subscription Firestore spectateur : détecte `liveStatus: 'paused'` → affiche l'overlay sans erreur de stream.
  - État "Reconnexion au live…" affiché 3 s après la reprise.
- `.env.local` : flag activé localement. `.env.production` : absent → `false` en prod.

**Fichiers modifiés**
- `src/services/webrtcService.js`
- `src/routes/WatchPage.jsx`
- `.env.local`

**Fichiers créés**
- `src/components/live/PauseLiveSheet.jsx`
- `src/styles/components/live-pause.css`

**Comportements fonctionnels**
- UI complète créateur (sheet + vue pause + chrono) ✓
- UI spectateur (overlay pause + countdown + reconnecting) ✓
- Firestore `liveStatus` mis à jour à la pause et à la reprise ✓
- Build prod réussi (exit 0) ✓

**Comportements encore simulés / limitations**
- Cloudflare enregistre noir/silence pendant la pause (pas de vraie coupure d'enregistrement).
- Le replay final inclura les segments de pause — pas de post-processing pour l'instant.
- Pas de test sur appareils réels iOS/Android effectué cette session.

**Étape C (POC technique) — à faire**
- Tester la vraie interruption/reprise WHIP sur Cloudflare Stream.
- Vérifier le comportement de l'enregistrement (un segment ou plusieurs ?).
- Documenter si Cloudflare génère un seul `.mp4` ou plusieurs vidéos pour la même `liveInputId`.
- Explorer l'API Cloudflare Clips pour découper les segments de pause du replay.

---

## 2026-11-23 — Pause / Resume Live — Étape C (corrections sûres)

Corrections robustesse issues de l'audit POC : signal path relay, Firestore transitions, modèle segment, tests automatisés.

**Relay signal path (`webrtcService.js`)**
- `relayPaused` flag module-level capturé par la closure `draw()` dans `createFixedResolutionStream` → black frames immédiats dès le prochain tick canvas (~66 ms à 15 fps).
- Audio géré séparément via `localStream.getAudioTracks().forEach(t => t.enabled = false)` (l'audio est attaché directement, pas via canvas).
- `pauseRelayTracks()` / `resumeRelayTracks()` exportés. Nettoyage dans `relayCanvasCleanup` + stop functions.

**Firestore transitions (`WatchPage.jsx` — `CreatorLiveSession`)**
- `isTransitioning` state : bloque tout double-clic pause/reprise pendant qu'une op est en flight.
- `pauseLive()` : ordre privacy-first (tracks muets **avant** Firestore) ; si Firestore échoue, les tracks sont réactivés (rollback).
- `resumeLive()` : Firestore mis à jour **avant** de réactiver les tracks ; si Firestore échoue, le stream reste muet.
- Routing `ingestModeRef.current` : WHIP → `pauseWhipTracks/resumeWhipTracks`, relay → `pauseRelayTracks/resumeRelayTracks`.

**Modèle de segments**
- `pauseSegmentsRef` : tableau `[{ startedAt, resumedAt, durationMs, expectedMinutes }]`.
- `endLive()` ferme le dernier segment ouvert si le live se termine pendant une pause.
- Segments sérialisés en ISO strings dans Firestore (`pauseSegments`) pour post-processing futur via Cloudflare Clips.
- `broadcastDurationSeconds`, `totalPausedSeconds`, `pauseCount` calculés à la fin et écrits dans les stats.

**Tests — 22/22 passent**
- `src/services/__tests__/pauseLive.test.js` — Node native test runner (pas de browser APIs).
- Couvre : `computePauseStats`, `closePauseSegment`, `canPause/canResume/canTransition`, mocks WHIP/relay, cycle complet pause→reprise.
- Exécution : `node --test src/services/__tests__/pauseLive.test.js`

**Limites restantes avant production**
1. Vérification empirique sur appareil réel (iOS Safari, Android Chrome) non effectuée.
2. Comportement enregistrement Cloudflare (`track.enabled=false` = 1 segment ou 2 ?) non vérifié en session live réelle.
3. Relay Hetzner : comportement côté serveur quand `relayPaused=true` non mesuré en live.
4. `pauseSegments` Firestore pas encore consommé par un pipeline post-processing.

**Fichiers modifiés**
- `src/services/webrtcService.js`
- `src/routes/WatchPage.jsx`
- `src/styles/components/live-pause.css`

**Fichiers créés**
- `src/services/__tests__/pauseLive.test.js`

---

## 2026-11-23 — Deploy functions:api (OG attribution) + alignement secrets

Déploiement de la fonction `api` seule après le hosting rollup. Le CLI bloquait sur un prompt interactif pour `METERED_API_KEY` (secret jamais provisionné).

**Diagnostic**
- 7 secrets référencés dans le code source mais **absents de Secret Manager** et non bindés au `api` déployé : `METERED_API_KEY`, `METERED_APP_NAME`, `AMAZON_PA_ACCESS_KEY`, `AMAZON_PA_SECRET_KEY`, `AMAZON_ASSOCIATE_TAG_FR`, `AMAZON_AWIN_API_KEY`, `AWIN_PUBLISHER_ID`.
- Les handlers consommateurs (`turnCredentialsHandler`, `affiliateRoutes`) gèrent déjà le mode non configuré : 404 `not_configured` pour TURN, `provider: undefined` pour Amazon/Awin dans le resolver affiliate.
- L'OG attribution (ogMetaHandler) n'utilise aucun secret → la dépendance au prompt était un faux blocage.

**Fix (minimal, sans toucher aux secrets existants)**
- `functions/src/config/env.ts` : retrait des 7 `defineSecret()` inutilisés en prod, `getMeteredEnv()` et `getAffiliateEnv()` lisent désormais `process.env.*` directement (API publique inchangée).
- `functions/src/index.ts` : `secrets:[]` du `api` aligné sur les 9 secrets réellement bindés (`CLOUDFLARE_*`, `OPENAI_API_KEY`, `ICECAT_*`, `EBAY_*`).
- Déployé via `firebase deploy --only functions:api` → `Successful update operation`.
- Vérif post-deploy : les 9 bindings (clés + versions) sont strictement identiques à l'état pré-deploy. Aucun secret créé, aucun secret modifié.

**Smoke tests prod**
- `GET /share/live/demo` → 200
- `GET /share/live/demo?ref=creator123` → `og:url` contient `?ref=creator123` ✓ (attribution OK)
- `GET /share/live/demo?utm_source=twitter&utm_campaign=launch` → `og:url` préserve les deux params ✓
- `GET /api/turn-credentials` → 401 (unauthenticated, comportement inchangé ; les callers authentifiés recevront 404 `not_configured` comme avant)
- `GET /api/streams/live` → 200 (route existante non affectée)

**TODO follow-up**
- Si TURN Metered doit être activé un jour : créer `METERED_API_KEY` + `METERED_APP_NAME` dans Secret Manager puis rebinder le `api`.
- Idem si Amazon-PA ou Awin : créer les 5 secrets manquants.

Fichiers : `functions/src/config/env.ts`, `functions/src/index.ts`.

---

## 2026-11-23 — Perf globes (test 2 + test 8) + fix recap viewers

**Globe principal `/globe` (GlobeTest2.jsx)** — rotation/drag devenaient lents sur retina.
- Starfield canvas 2D cappé à ~30fps sur tous devices (était 60fps desktop, 30fps mobile) — twinkle period assez lent pour que ce soit visuellement identique, mais libère ~50% de temps main-thread pour le tween three.js.
- Guard `document.visibilityState === 'hidden'` en tête du RAF loop : plus de 240 arcs/frame dessinés quand l'onglet est en arrière-plan.
- Compteur d'étoiles cappé (160 mobile / 240 desktop, diviseur relâché à `/12000`) — sur écran 4K le calcul `(w*h)/8000` pouvait dépasser 500 arcs/frame.

**Globe test 8 (GlobeTest8.jsx, prototype MapLibre)**
- Rotation idle : `ACTUAL_ROTATION_INTERVAL` 96ms → 160ms (de ~10 `map.jumpTo`/sec à ~6) — chaque jumpTo force un re-render tiles+markers.
- Cache de présence des layers pulse (6 `map.getLayer` par frame éliminés, rafraîchi uniquement sur `styledata`).
- Pulse paint et halo suspendus pendant le drag/zoom utilisateur (`pauseUntilRef`) + skip complet quand un live est sélectionné.
- Visibility-hidden : early return dans le RAF.
- Halo throttle 33ms → 50ms (20fps), 100ms (10fps) pendant interaction.
- Fix stars dans le coin haut-gauche sur retina : `drawAtmosphericHalo` divisait par `window.devicePixelRatio` alors que le canvas est sizé en `haloDpr=1` → stars confinées dans un quadrant. Lecture directe de `canvas.clientWidth/clientHeight`.
- Starfield GlobeTest8 : starCount cappé à 220, diviseur `/18000` → `/24000`.
- `setNow` 1s pausé quand l'onglet est caché (plus de re-render React à chaque seconde idle).

**Recap live (LiveRecapPageSimple.jsx)** — "Total viewers" affichait toujours le peak.
- `WatchPage.jsx:2032` écrit le champ `totalUniqueViewers` à Firestore, mais le recap lisait `totalViewerCount` → fallback systématique sur `peakCount`.
- Fix lecture : `totalUniqueViewers` d'abord, puis anciens noms, puis peak. Peak : fallback ajouté sur `peakConcurrentViewers` (utilisé par `LiveSummaryStats`).
- Note : durant un live, `viewerCount` dans `WatchPage` reste un mock (`+1..7 toutes les 7.6s`). Le recap affiche donc maintenant ce que le mock a atteint — vrai tracking WHEP/HLS à faire séparément si besoin.

Fichiers : `src/components/globe/GlobeTest2.jsx`, `src/components/globe/GlobeTest8.jsx`, `src/routes/GlobeTest8Page.jsx` (untracked), `src/routes/LiveRecapPageSimple.jsx`.

---

## 2026-11-21 — 1080p30 capture + fix creator live links + landing waitlist copy

- **Capture bump** : WebRTC publishing passé à 1080p30, bitrates vidéo/audio relevés dans `webrtcService.js` (commit `fbfcd51`). Objectif : premier contact visuel qualité "broadcast" sur les tests internes.
- **Creator link edge cases** (commits `9780cb4`, `a0c4670`) : preservation des liens de live après fin de session + sauvegarde locale d'upcoming lives + audit MVP acquisition (`docs/analytics/first-creator-acquisition-mvp.md`, untracked). Tests sur gaps d'accès aux lives privés (`9036a0a`).
- **Landing copy** : clarification du signup "launch notification" (commit `38b6372`).

Détail : voir memory `project_landing_waitlist_deploy.md`.

---

## 2026-11-20 — Workshop preview option in Start Live

Commit `d46907a` : option "Workshop preview" ajoutée au flow Start Live côté creator — permet de tester le mode Workshop sans partir en live réel. Feature flag `VITE_WORKSHOP_ENABLED` toujours gating.

Détail : voir memory `project_workshop_feature.md`.

---

## 2026-11-20 — Fix flicker zoom-in sur /globe (GlobeTest2)

Zoom vers un live (deep link `/globe?live=X` ou clic marker) faisait clignoter tous les markers. 3 causes cumulées :

1. **Animation `gt2-marker-in 260ms`** sur chaque `.gt2-marker` → chaque changement d'identité de `htmlElementsData` faisait pop 50-150 markers simultanément. Supprimée du CSS (le fade-in du container `.gt2-globe-offset` couvre déjà la révélation initiale).
2. **Rebuild de clusters en fin de tween** : quand l'altitude passait < 0.5, la précision tombait de 20 → 1, les clés de cluster changeaient, `expandedClusterId` devenait invalide → double rebuild complet des markers. Fix : nouveau `hasSelectionRef` qui verrouille `clusterPrecision = 1` dès qu'un live/cluster est sélectionné/demandé/étendu, donc les markers sont construits une seule fois à la précision finale avant le début du zoom.
3. **Starfield canvas 2D (~180 arcs/frame)** continuait de dessiner pendant le zoom-in (seul le `recenter` zoom-out le pausait). `pauseStarsRef` maintenant activé aussi pendant la séquence deep-link et les clics marker/cluster.

Fichiers : `src/components/globe/GlobeTest2.jsx`, `src/styles/pages/globe-test.css`.

---

## 2026-11-19 — Redeploy prod : bouton "Accéder à la bêta" restauré sur la landing

Le bundle prod servait un état antérieur au commit `398b6ee` (redesign landing), sans le bouton "Accéder à la bêta" : les clés i18n `betaLink` étaient présentes mais le JSX du bouton + `enterApp` étaient absents du bundle déployé.

Diagnostic : prod deploy daté 17:11, redesign commité à 18:11. Le bundle prod contenait déjà le reste du redesign (manifesto, experiences, founders) donc provenait d'un build local depuis un WIP non commité — le bouton s'était évaporé entre ce WIP et le commit final.

Fix : `npx vite build && firebase deploy --only hosting:vuvio-bf328` depuis `main` (398b6ee). Vérifié post-deploy : nouveau bundle `LandingPage-BxtW_122.js` contient `beta-btn`, "Accéder à la bêta", `intro-preview`.

Retour sur `dev` après le deploy.

---

## 2026-11-19 — Réorganisation Git (3 branches) + transfert POV/landing experimental → main

Grand nettoyage du dépôt pour simplifier le workflow quotidien.

**Nouveau modèle 3 branches**
- `main` → production, stable, déployable. Push direct interdit.
- `dev` → travail quotidien, intégration des features.
- `experimental` → labs, PoCs (worktree Vuvio-Lab).
- Branches obsolètes (`backup/*`, `feat/*`, `phase-4-realtime-poc`) archivées sous `backup/pre-reorg-2026-11-16/*`.

**Sauvegarde complète avant toute opération destructive**
- Bundle complet : `~/Desktop/vuvio-backup-2026-11-16/vuvio-full-20261119-1747.bundle` (811 MB).
- Patches des fichiers non commités : `uncommitted-tracked-phase4.patch`, `agent-a8f8ccf4-uncommitted.patch`.
- Snapshot tarball worktree phase-4 : `worktree-phase4-snapshot.tar.gz`.
- Branches de backup `backup/pre-reorg-2026-11-16/<nom>` une par branche d'origine.

**Worktrees nettoyés**
- Worktree ghost `agent-aaab2c16` : purge physique de `.git/worktrees/` (git prune ne nettoyait pas).
- Worktree locké `agent-a8f8ccf4` : unlock + remove force (modifs sauvées dans patch).
- Reste 2 worktrees : repo principal + Vuvio-Lab (`~/Desktop/Vuvio-Lab`, branche `experimental`).

**`.gitignore` élargi**
- Ajouté : `.firebase/`, `functions/lib/`, `Screen_Recording_*.{mp4,mov}`, `Image\ ChatGPT*.{png,jpg,jpeg}`, UUIDs racine `/????????-????-????-????-????????????.{png,jpg,jpeg}`, `/spectateur*.png`.
- `functions/lib/` (output TS build) + caches Firebase untracked.

**Transfert experimental → dev → main**
- POV folder reorg : nouveaux paths `public/pov/{used,unused}/`, ajout `mtb-ridge-queenstown` + `honey-hunter-nepal`, retrait `biking-dolomites` + `fallow-head-chef-london`.
- Landing redesign : nouvelle `LandingPage.jsx` + screens + `landing.css`.
- i18n EN/FR mises à jour (landing + intro).
- Intro v2 layers mis à jour (+ nouveau `IntroBottomNav.jsx`).
- **Workshop/SFU/globe-test-7 restent sur `experimental` uniquement.**
- Build vérifié : `npx vite build` OK (1m 8s).

**Doc et mémoire**
- `docs/GIT-WORKFLOW.md` nouveau (workflow complet, règles d'or, recovery).
- `CLAUDE.md` : section "Workflow Git — 3 branches" ajoutée + règle deploy uniquement depuis `main`.
- Mémoire : `project_git_workflow.md` mise à jour avec snapshot 2026-11-19.

**Push GitHub**
- `main` : `cd1fd7d` → `398b6ee`.
- `dev` : `2b61261` → `398b6ee`.
- `experimental` : déjà sync (`c1aa6cd`).

Aucun déploiement production effectué.

---

## 2026-11-19 — Restore waitlist signup on landing

Commit `cd1fd7d` : réintroduction du signup waitlist sur la landing (était partiellement retiré lors du redesign). Détail : memory `project_landing_waitlist_deploy.md`.

---

## 2026-11-18 — PasswordGate retiré + polish globe test 6

- **PasswordGate** (commit `5c75303`) : suppression du composant `PasswordGate.jsx` + son import dans `main.jsx`. L'app n'est plus derrière mot de passe. Détail : memory `project_password_gate_removed.md`.
- **Globe test 6 styling polish** (commit `3e5c881`) : ajustements CSS après le pivot Stadia.
- **Vuvio-Lab bootstrap** (commits `2ea7614`, `8b9ee01`) : worktree `~/Desktop/Vuvio-Lab` sur branche `experimental`, port 5174, émulateurs Firebase, 3 couches anti-deploy prod. Détail : memory `project_vuvio_lab_worktree.md`.

---

## 2026-11-17–18 — Phase 4 Realtime SFU PoC (Cloudflare Realtime)

Multiples commits sur `phase-4-realtime-poc` (`ba457de`, `d3535db`, `30cfc4e`, `6389db6`, `ba91c83`, `674e6b2`, `63f997c`) : implémentation réelle de l'API CF Realtime (session creation, SDP negotiation, track pub/sub), hardened Firestore rules, Cloud Functions, frontend `RTCPeerConnection`. Alignement endpoints officiels `rtc.live.cloudflare.com`. Checklist de validation pré-test (CF App Secret, emulator, room-level access, HTTPS local).

Détail complet : memory `project_phase4_realtime_poc.md` + `project_phase4_realtime_validation.md`.

Branche ensuite mergée dans `experimental` (`c1aa6cd`) puis archivée sous `backup/pre-reorg-2026-11-16/phase-4-realtime-poc`.

---

## 2026-11-14 — Globe Test 6 : fade crossfade + auto-switch texture↔tiles

- **Fade crossfade** (commit `0504a54`) : transition opacity entre couche globe react-globe.gl et couche tuiles MapLibre, évite le flash sombre entre les deux.
- **Auto-switch sur altitude** (commit `b4aa613`) : hysteresis thresholds (0.4 / 0.65) qui bascule automatiquement entre texture et tiles selon le zoom — pas de toggle manuel nécessaire.

Détail : memory `project_globe_test6.md`.

---

## 2026-11-13 — Globe Test 6 (suite) : pivot CARTO→Stadia + MAX_ZOOM 14→18 + compteur réel

Deuxième passe sur `/globe-test-6` après vérification côté réseau (curl multi-zoom).

**Pivot fournisseur de tuiles : CARTO Dark Matter → Stadia Maps `alidade_smooth_dark`**
- Le CDN public `basemaps.cartocdn.com/dark_all/*` est **paywallé en 2026** : renvoie un PNG placeholder 2513 bytes identique pour tous les niveaux de zoom (vérifié `z=2, 5, 10, 14, 16, 18` via curl — même etag `wm-da89c20e77c1-dark`).
- Stadia Maps `alidade_smooth_dark` : même famille OSS Dark Matter (données OSM, rendu OpenMapTiles), gratuit sur localhost sans clé, ~20-100 kB par tuile réelle.
- URL : `https://tiles.stadiamaps.com/tiles/alidade_smooth_dark/{z}/{x}/{y}[@2x].png[?api_key=...]`
- Attribution mise à jour : **© OpenStreetMap, © Stadia Maps, © OpenMapTiles**.
- `VITE_CARTO_API_KEY` conservé comme nom de variable (rétrocompat .env.local) mais sert maintenant de clé Stadia pour la prod.

**`CARTO_MAX_ZOOM = 14` → `TILES_MAX_ZOOM = 18`**
- 14 était insuffisant pour lire les noms de rues à Montmartre (tuile ~150 m à cette latitude).
- 18 permet de distinguer les immeubles individuels, cap imposé par Stadia pour `alidade_smooth_dark`.

**Compteur de tuiles passé en PerformanceObserver**
- Avant : incrément dans la fonction `buildCartoTileUrl` → approximatif (comptait les URLs générées, pas les fetchs réels, ignorait les cache hits).
- Après : `PerformanceObserver({ type: 'resource', buffered: true })` filtré sur `tiles.stadiamaps.com`, détecte aussi les erreurs via `responseStatus >= 400` (Chrome 120+) ou `decodedBodySize === 0 && transferSize === 0` (Safari fallback).
- Nouveau champ **Errors** dans le panneau diag, en rouge si > 0.

**Support @2x retina adaptatif**
- Desktop retina (`pointer: fine` + DPR > 1.25) → tuiles `@2x.png` (~2.8× plus lourdes mais labels nets au zoom 16-18).
- Mobile (`pointer: coarse`) → toujours @1x pour protéger cellular + GPU mémoire (iPhone DPR 3 aurait pris 9× le payload).

**Panneau diag enrichi**
- Nouveau : Errors (code couleur vert/rouge), Max zoom, Key (clé masquée `XXXX…XXXX` ou `(none, localhost dev)`).
- La clé API complète n'apparaît **jamais** dans le DOM ni les logs (fonction `maskedKey()` qui tronque à 4 chars de chaque côté).

**Transition globe ↔ tuiles**
- `requestTileMode(next)` orchestre un fade-out 350 ms + swap + fade-in 450 ms via la wrapper `gt2-globe-offset`.
- Fade-out → swap `tileMode` → délai 500 ms (sens original→vector, laisse charger les premières tuiles) ou 0 ms (vector→original, texture cached) → fade-in.
- `cubic-bezier(0.4, 0, 0.2, 1)`. Le starfield reste visible pendant la transition (fond cosmique ininterrompu).
- **Auto-switch sur altitude** (hystérésis 0.4 / 0.65) : au-dessus de 0.65 on reste en texture monde, en-dessous de 0.4 on bascule en tuiles. Détection dans le RAF existant via `autoSideRef`, zéro boucle (requestTileMode no-op si déjà aligné).
- Boutons Original/Vector gardés comme override manuel : `setTileModeManual` aligne `autoSideRef` sur le choix user pour que l'auto reprenne proprement au prochain crossing du seuil.

**Fichiers modifiés** (GT6 uniquement, zéro impact prod)
- `src/components/globe/GlobeTest6.jsx` : nouveau tile provider, PerformanceObserver, retina heuristic, `requestTileMode` transition
- `.env.local` : ajout `VITE_CARTO_API_KEY=` vide avec commentaire explicatif

---

## 2026-11-13 — Globe Test 6 : copie fidèle du globe de prod + mode CARTO Dark Matter

Nouveau prototype `/globe-test-6` (`src/components/globe/GlobeTest6.jsx` + `src/routes/GlobeTest6Page.jsx`). **Copie indépendante** de GlobeTest2 (le vrai globe de prod derrière `/globe` et `/map`) — aucune modif du globe de prod, aucun risque de régression.

**Stack conservée** : react-globe.gl + Three.js + EffectComposer. Mêmes markers HTML clusters/avatar, mêmes filtres, mêmes starfield/cards/sheet. Rendering 100% identique en mode `original`.

**Nouveauté : moteur de tuiles CARTO Dark Matter** — branché via le prop natif `globeTileEngineUrl` de react-globe.gl :
- Fonction `buildCartoTileUrl(x, y, z)` qui renvoie `https://{a-d}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png` avec subdomain rotation pour parallélisme CDN.
- Zoom plafonné à **CARTO_MAX_ZOOM = 14** (suffisant pour vue quartier, évite flood).
- Clef API optionnelle via `VITE_CARTO_API_KEY` (free public tier OK pour prototype).
- Attribution OSM + CARTO affichée bottom-left (obligation licence) uniquement quand mode CARTO actif.
- Wrapper `cartoTileEngine` compte les requêtes tuiles pour le panneau de diagnostic.

**Panneau diagnostic top-right** (toujours visible, repliable en pill `Diag`) :
- Toggle **Original ↔ CARTO** (tileMode state) — bascule à chaud sans rechargement.
- Readouts : **FPS** (code couleur vert/jaune/rouge), altitude, zoom équivalent, nb tuiles chargées, mode actif.
- Boutons presets : Reset (altitude 2.8), France, Paris, Montmartre — tous via `globe.pointOfView()` avec tween 1.2-1.6s.

**4 lives mockés à Montmartre** (`GT6_PARIS_MOCKS`) concaténés dans `enrichedStreams` pour avoir du contenu visible aux presets Paris/Montmartre : Chef Camille (bistro), Marie-Rose (cabaret), Lucien Petit (neo-bistro), Bruno D. (wine & tapas). Adresses publiques uniquement, pas de vraies données broadcaster.

**FPS sampler** : buffer ring de 60 timestamps dans `fpsBufRef`, flush `setFpsState` toutes les 500 ms. Zéro impact perf (pas de re-render pendant le frame, juste push dans un Array).

**Route** : `/globe-test-6` lazy dans `src/App.jsx`. GlobeTest2 reste intact à `/globe`.

---

## 2026-11-13 — CurrentGlobe : identité Midnight Blue + détail progressif + perf

**Repaint complet CurrentGlobe** (`src/components/globe/CurrentGlobe.jsx`) — tout sur le globe de prod.
- `STYLE_URL` passé de `positron-nolabels` → **`dark-matter-gl-style`** (vector tiles OSM/CARTO avec labels inclus).
- `brightenBaseGlobe` réécrit : nouvelle fonction qui surcharge le paint de **chaque layer** avec la palette Vuvio Midnight Blue définie en constante `PAL`.
- Palette : espace `#030816` · océans `#07182E` · continents `#102B46` (low `#0B1F35`, urban `#17375C`) · routes tiered `#5A7EA0` (motorway) / `#41617C` (primary) / `#2B445C` (minor) · parcs `#164A49` · atmosphère cyan `#248BEB` · marqueurs Live `#36D9A0` · labels `#D8E6F2` + dim `#8EA3BA` + halo `#030816`.
- `setFog` + `setSky` recoloré cyan Vuvio au lieu du gris précédent, `atmosphere-blend` interpolé par zoom.
- **Labels maintenant visibles** (ne sont plus cachés en bloc) : pays/villes/quartiers repeints en palette Vuvio, POI icon-only cachés pour éviter conflit avec Live markers. Détail progressif géré nativement par les `minzoom` du style vector.
- Buildings peints en `landHigh` avec opacité 0.78 pour la lecture urbaine au zoom quartier.
- Zéro imagerie satellite, zéro texture globale étirée — tout rendu depuis les vector tiles.

**Perf CurrentGlobe** (même fichier)
- SVG unsharp-mask filter rendu opt-in via `?sharpen=1` (défaut : désactivé, gros gain GPU).
- `pixelRatio` MapLibre capé à **1** sur mobile (pointer:coarse), **1.25** sur desktop.
- `PULSE_INTERVAL` : 240 → **480 ms** (deux fois moins de `setPaintProperty`).
- Boucle RAF pulse **skippée quand zoom > 3** (markers quasi invisibles au zoom ville, économise 6 `setPaintProperty` par frame).

**Attribution** : OSM/CARTO conservée (obligation licence non-commercial free use), styling MapLibre par défaut.

---

## 2026-11-13 — Globe Test 5 : prototype résolution haute au zoom quartier

Nouveau prototype `/globe-test-5` qui résout le problème de netteté au zoom ville/quartier sans toucher à la prod (`/globe` reste sur GlobeTest2).

**Choix technique : MapLibre GL v5 en `projection: 'globe'`**
- Déjà dans les deps (zéro ajout), pas de Cesium/tiles custom Three.js.
- LOD natif via raster tiles CartoCDN **Dark Matter No Labels** (zoom 0→17).
- Transition globe→plan automatique quand on zoome.
- Atmosphère/halo via `setSky()` natif + overlay starfield canvas (repris de CurrentGlobe).

**Composant** (`src/components/globe/GlobeTest5.jsx`, ~380 lignes) :
- 6 phases pré-cadrées (Globe → Europe → France → Paris → Montmartre → Restaurant), navigables par pills ou raccourcis clavier `1`→`6`.
- 6 lives mockés dont 3 à Paris (bistro Montmartre, peintre Sacré-Cœur, croisière Seine).
- Marqueurs `circle` + glow, taille qui grossit avec le zoom (expressions MapLibre `interpolate`).
- Panneau diagnostic (FPS / zoom / pitch / tiles / load ms / heap MB) activable via `?debug=1`.
- Carte live avec image + bouton Watch quand on clique un marqueur.
- Pas d'auth, pas de bottom sheet, pas de clusters — focus pur sur la démonstration zoom.

**Styles** (`src/styles/pages/globe-test-5.css`) :
- Dark cinématique (#060d16, cyan #28D8DF, violet #B47BFF).
- Pills de phase avec gradient Vuvio, HUD diagnostic en vert.
- Responsive mobile (pills raccourcies, card bottom).

**Route** : ajoutée dans `src/App.jsx` lazy comme les autres `GlobeTest*`.

Bundle : 12.26 kB / 4.70 kB gzip. Zéro nouvelle dépendance.

---

## 2026-11-13 — Fix animation deeplink globe + optimisations lag zoom-out

Problème : navigation `/globe?live=X` affichait le globe zoomé direct (pas d'animation) OU avec un spin rapide au début. Et la fermeture d'un live (croix) laggait pendant le zoom out.

**Animation deeplink in — fix complet** (`src/components/globe/GlobeTest2.jsx`) :
- Ajout `animateIn={false}` sur `<Globe>` — désactive le fly-in par défaut de react-globe.gl qui causait le "spin rapide" au montage.
- Ajout prop `onGlobeReady={() => setGlobeReady(true)}` + state `globeReady` — l'effet deeplink attend que le tween system soit prêt avant `pointOfView`. Sans ça, l'appel était fait avant init du tween system → animation sautée.
- State `povSettled` (false si deeplink) + opacity 0 → 1 sur `.gt2-globe-offset` après snap. Cache la position par défaut du globe pendant 1-2 frames.
- Séquence finale : snap à altitude 2.8 sur target (duration 0) → fade in 220ms → pause 350ms → zoom pur altitude 2.8 → 0.55 sur 900ms → `setSelectedStream(target)` à la fin (1300ms total). `setSelectedStream` est déféré pour ne pas déclencher ringsData / re-render pendant le tween.

**Optimisations lag zoom-out** (`recenter()` + CSS) :
- Tout le state cleanup (`setSelectedStream(null)`, `setExpandedClusterId(null)`, `setSearchParams`, `autoRotate=true`) différé via `setTimeout(720)` — le tween caméra de 700ms tourne sans aucun re-render React concurrent.
- State transient `isClosingSelection` + classe `.is-closing` sur `.test-globe-card` → la carte fade out immédiatement via CSS (opacity+translateY 180-220ms) pendant que le state reste stable.
- `backdrop-filter: blur(22px)` retiré dès `.is-closing` — c'était le plus gros coupable du lag (re-composition GPU du blur à chaque frame du tween).
- CSS marker transition opacity déplacée sur la règle `.has-selected` au lieu de `.gt2-marker` → au déselect, 150+ markers reviennent à opacity 1 instantanément (plus de 150 transitions CSS parallèles qui stuttent).
- `pauseStarsRef` + skip de `drawStars` pendant le close → ~180 arcs canvas 2D par frame (sin/cos/arc/fill) mis en pause pendant le tween.
- `expandedClusterId` cleanup déféré → évite le rebuild de clusters + DOM markers (CSS2DRenderer) pendant l'animation.

---

## 2026-11-11 — 3 POV ajoutés + fixes UX (liveReady, globe landing, positions overlay live)

- **3 POV demo ajoutés** (checklist CLAUDE.md complète) :
  - `street-food-chengdu-pov` — Chen Wei, vendeur night market Chengdu (jiaozi).
  - `kitchen-service-pov` — Mateo Rossi, line cook Milan (service samedi soir).
  - `watercolor-sketch-pov` — Mia Tanaka, illustratrice aquarelle Kyoto.
  - Upload vidéos + thumbnails sur `mock-videos/live-mockups/` (public ACL). Entrées dans `mockVideoUrls.js`, `mockStreams.js`, `mapStreams.js`, et `demoVideoLiveIds` dans `WatchPage.jsx`.
- **Bug fix WatchPage : liveReady** (`src/routes/WatchPage.jsx:2459`) — quand on entre via `/explore/live` → `/watch?live=X&mode=view`, le gating `live.id === liveId` cachait l'UI (streamer, boutons) sur TOUS les lives suivants après swipe. Fix : `liveReady = !liveId || liveFeed.some(item => item.id === liveId)`. Une fois le live demandé dans le feed, l'UI reste visible sur les lives suivants.
- **Landing globe cover plus horizontal** (`src/styles/pages/landing.css`) — `.vuvio-landing__visual img` passe de `object-fit: cover` à `contain` + `object-position: center` pour ne plus cropper les côtés de `landing-cover-globe.png`.
- **Positions overlay live** (`src/styles/pages/live.css`) :
  - `.live-location-globe` top `14px` → `32px` (boussole descendue).
  - `.live-actions` bottom `nav+safe+24px` → `nav+safe+10px` (boutons verticaux descendus).
  - `.live-feed__details` bottom `safe+10px` → `safe+24px` (streamer+ville remontés).

---

## 2026-11-11 — Fix Go Live tap avant caméra prête

- **Bug** : taper "Go Live" avant que la preview caméra soit affichée lançait le live avec `cameraStream=null` → `hasCameraStream: false`, et le viewer tombait sur un POV démo (vélo). Impossible de récupérer le vrai flux, obligeait à relancer.
- **Cause** (`src/components/BottomNav.jsx`) : `handleGoLive` utilisait `streamRef.current` sans vérifier que `getUserMedia` avait résolu (`cameraState === 'active'`).
- **Fix** :
  - `handleGoLive` retourne tôt si `cameraState !== 'active'` ou `!streamRef.current`.
  - Bouton `start-live-go` passe `disabled={cameraState !== 'active'}` — le CSS existant (`opacity: 0.55`, `cursor: not-allowed`) le grise automatiquement.
  - Libellé dynamique : affiche `Starting camera…` / `Camera access denied` / `Camera needs HTTPS` / `No camera available` au lieu de "Go Live" tant que la cam n'est pas prête.

---

## 2026-11-10 — Studio desktop Q&A companion (`/studio`)

- **Objectif** : permettre au streamer de répondre aux questions au clavier depuis un ordi pendant que son téléphone filme (activités statiques type cuisine, moto parkée, lecture, etc.).
- **Route** : `/studio` (auto-détecte le live actif du user connecté via `activeLives` where `creatorUid == uid && status == 'live'`) + `/studio/:liveId` (explicite). Protected route.
- **Fichiers nouveaux** : `src/routes/StudioPage.jsx` — subscribe au live doc + `subscribeToQuestions`, layout 2 colonnes (sidebar sticky avec cover/stats/durée + feed scrollable), textarea desktop (Enter = envoyer, Maj+Entrée = retour ligne), questions non-répondues en premier.
- **Styles** : `src/styles/pages/live.css` append `.studio-*` (~290 lignes). Dark theme, responsive @900px → stack single column.
- **Point d'entrée** : bouton Monitor icon dans `creator-live-hud` (à côté de Share) — un tap copie `window.location.origin/studio` dans le presse-papier + toast "Lien Studio copié". Le streamer colle l'URL dans son navigateur desktop.
- **Backend réutilisé** : `liveQAService.js` (`subscribeToQuestions`, `answerQuestion`) + règles Firestore `activeLives/{liveId}/questions` déjà alignées (update autorisé si `auth.uid == creatorUid`). Aucun changement côté règles.
- **Limites volontaires (MVP)** : pas de preview HLS du live dans le Studio (latence 5-10s pas utile ici — le streamer voit déjà la scène de ses yeux), pas de chat général (focus Q&A uniquement), pas de modération.

---

## 2026-11-10 — Intro V2 cinematic (`/intro-preview`)

- **Objectif** : passer d'un onboarding animé classique à un **voyage visuel continu**. Les éléments de chaque scène deviennent ceux de la suivante.
- **Architecture refonte** : au lieu de scènes `AnimatePresence mode="wait"` qui se démontent, V2 utilise un **root persistant + layers**. Un seul `<video>` POV reste monté en permanence ; sa shape (fullscreen → card → fullscreen → dot) est animée par framer-motion `layout` prop en changeant la className selon la phase. Overlays (Watch/Live/Equipment/Globe/StartLive/Enter) sont des layers indépendants qui apparaissent/disparaissent en `AnimatePresence`.
- **Phases V2** : welcome 7.2s → watch 4.8s → live 5.6s → equipment 4.8s → globe 6.8s → startlive 4.2s → enter 5.2s. **Total ~38.6s** (dans la cible 35-40s).
- **Nouveau montage V2** : `povs-montage-v2.mp4` 6.2s / 2.3MB / 720×1280. 3 clips de 2.3s équilibrés : chef slicing (@93.5s), moto route sinueuse (@18s), VTT descente (@46s). Crossfades 0.35s. V1 préservée (`povs-montage.mp4` + route `/intro-preview-v1`).
- **Transitions clés** :
  - **Welcome → Watch** : POV fullscreen rétrécit vers une carte Live (86% × 46% à 24% du haut), Watch chrome s'assemble autour (header, catégories, meta, bottom nav).
  - **Watch → Live** : la carte s'étend fullscreen via `layout` prop, chat/creator/actions apparaissent. Pulse "tap" sur la carte à 3.4s pour simuler l'interaction.
  - **Live → Equipment** : le Live reste visible (dimmed via `.introv2-live--dim`), sheet bottom slide-up sur 50% de hauteur, 3 items stagger (GoPro, RODE, Chef whites). Backpack halo pulse pendant la phase live pour anticiper.
  - **Live → Globe (signature)** : POV morph vers un **point cyan 14px glow** (z-index 15 au-dessus du globe z-index 12), Globe fade-in en arrière-plan avec camera keyframes (planet → Europe → Paris alt 0.95), 7 points demo apparaissent à 1.8s, rotation auto.
  - **Globe → StartLive** : Globe fade à 35% opacity, StartLive overlay par-dessus, bouton create pulse.
  - **Start → Enter** : phase finale avec halo cyan, logo + tagline + CTA unique "Enter Vuvio". Click = **cyan reveal mask** qui grandit (620ms) puis navigation vers `/watch` — pas d'écran blanc.
- **Globe preload** : lazy import `react-globe.gl` + Image() preload de la texture earth-night **dès phase equipment** (index ≥ 3). Pendant le chargement : backdrop stars CSS visible immédiatement. Camera ne bouge que `ready === true`.
- **Narration pills** : 5 captions courtes (Discover real experiences / Be there. Ask questions. / Discover their gear. / Explore the world, live. / Share your perspective.) qui fade in après 500ms puis sort à la transition.
- **Polish** : exit reveal mask cyan (expand from center), `prefers-reduced-motion` coupe tous les loops. Bouton "Next" caché sur la phase finale pour éviter la redondance avec le CTA. Gradient dim adaptatif pour la phase Watch (clair sur la carte, sombre haut/bas pour lisibilité du chrome).
- **Fichiers nouveaux** : `src/components/intro/v2/IntroOrchestratorV2.jsx` + `v2/layers/{PovLayer,WelcomeLayer,WatchLayer,LiveLayer,EquipmentLayer,GlobeLayer,StartLiveLayer,EnterLayer,NarrationPill}.jsx` ; `src/styles/components/intro-v2.css` (~730 lignes, préfixe `.introv2-*` pour cohabiter avec V1).
- **V1 préservée** : `IntroOrchestratorV1.jsx` + `IntroPreviewV1Page.jsx` + route `/intro-preview-v1`. Montage V1 intact.
- **Build** : `IntroPreviewPage` V2 = 19.47KB (5.49KB gzip), plus léger que V1 (22.15KB). react-globe.gl toujours chunk séparé 2MB.

---

## 2026-11-09 — Landing page vuvio.app + splash après landing

- **LandingPage** (`/`) : page publique bilingue EN/FR (toggle dans la topbar), hero avec cover globe + CTA cyan « Tester l'app », 3 sections info (Vision/Produit/Pour qui), grille 4 features, CTA final + contact `hello@vuvio.app`, footer. CSS responsive (960/780/540px).
- **PasswordGate** : gate sessionStorage sur `vuvio.app` / `www.vuvio.app` uniquement (bypass sur localhost + `vuvio-bf328.web.app`). Hash FNV-like, pas de mot de passe en clair dans le code.
- **Splash déplacé** : `SplashScreen` ne joue plus au boot sur `/`. Il se déclenche *après* la landing : CTA `enterApp()` pose `sessionStorage['vuvio-splash-queued']='1'` puis `navigate('/watch')`. `App.jsx` écoute le changement de location, consomme le flag et affiche le splash 5.5s. Direct `/watch` reste splash-free.
- **Routing** : `/` est maintenant `LandingPage` (hors AppShell). `/watch` reste l'entrée app.

## 2026-11-09 — Intro cinématique « Enter Vuvio » (`/intro-preview`)

- **Montage POV** : `public/intro/povs-montage.mp4` — 14.4s, 720×1280, 3.7MB. 3 clips de 5s avec crossfades 0.6s : chef (Moody Rooster 62–67s), moto (route sinueuse 17–22s), VTT descente (46–51s). Crop vertical centré, léger grading teal, fade-in/out. Poster JPG généré (`povs-poster.jpg`).
- **Route** : `/intro-preview` publique, sans AppShell/BottomNav, lazy-loaded. `IntroPreviewPage` verrouille le scroll body, rend `<IntroOrchestrator>`.
- **IntroOrchestrator** : 6 scènes en `AnimatePresence mode="wait"`, progress bar segmentée animée par RAF, boutons Back/Next/Skip, raccourcis clavier ← → Esc. Respect `prefers-reduced-motion`.
- **Scènes** :
  - `SceneColdOpen` : BrandMark + halo bleu + tagline « See the world through their eyes. » + montage vidéo qui apparaît en fondu derrière.
  - `SceneWatch` : header Watch stylisé, tabs, FeaturedLiveCard animée (parallax + badge LIVE + count-up viewers 0→2847 + spotlight), zoom final avant transition.
  - `SceneLive` : vidéo plein écran, creator pill, chat scripté (4 bulles, délais 900/2100/3400/4700ms), compteur likes incrémenté, actions droite, composer bas.
  - `SceneEquipment` : backdrop flouté, spotlight + bouton Backpack qui secoue, bottom sheet qui monte avec 5 items stagger (GoPro, RODE, Sony, iPhone, chef whites).
  - `SceneGlobe` : `react-globe.gl` lazy, 7 POVs démo, caméra animée via `pointOfView()` en 3 keyframes (planète → Europe → Paris alt 0.85), pill « Demo · 7 POVs » et carte de sélection simulée à la fin.
  - `SceneStartLive` : UI Start Live (pas d'accès caméra — poster à la place), fake BottomNav avec bouton Vuvio+ highlighté, phase finale « Your world. A new perspective. » + CTA Enter Vuvio.
- **Composants nouveaux** : `src/components/intro/{IntroOrchestrator,IntroVideo}.jsx` + `scenes/*.jsx` ; `src/styles/components/intro.css`.
- **Deps** : `framer-motion@14.11.1` installé (compat React 19). Icônes lucide réutilisées.
- **Perf** : Globe lazy-split (2MB chunk à part), videos muted + playsInline + preload=auto, fallback `.intro-video-fallback` si la vidéo échoue, preview camera = image statique (pas un lecteur), reduced-motion coupe les vidéos de fond non essentielles.
- **Pas touché** : OnboardingPage, logique métier, pas de gating first-visit (à faire plus tard).

## 2026-11-09 — Perf globes : sharpening off, cap DPR, mémoïsation

- **GlobeTest2** : `ENABLE_GLOBE_SHARPENING = false` par défaut. Le EffectComposer (RenderPass + UnsharpMask + GammaCorrection) doublait le coût GPU par frame. Opt-in via `?sharpen=1`.
- **GlobeTest2** : cap DPR à 1.5 sur mobile (`matchMedia('(pointer: coarse)')`), 2 sur desktop. `antialias: true` → `false` dans rendererConfig (redondant avec DPR élevé).
- **GlobeTest2** : `enrichedMapStreams` mémoïsé une fois (static), séparé de `createdLives.map(enrichExperience)`. Nouveau `displayedStreams` memoized pour ne pas recréer le filtre htmlElementsData à chaque render.
- **GlobeTest3/4** : `pixelRatio` MapLibre capé à 1.5 mobile / 2 desktop (au lieu de `window.devicePixelRatio` uncapped, qui pouvait monter à 3-4 sur high-DPI).
- **CurrentGlobe** : GeoJSON `buildCollection(liveStreams)` mémoïsé — `source.setData` ne rebuilde plus les features à chaque render.

## 2026-10-25 — Bug fixes : globe zoom, equipment page, React keys, ConversationPage

- **Globe zoom** : altitude `0.28` → `1.2` dans GlobeTest2 — clic boussole depuis WatchPage affichait un gros plan sombre au lieu d'une vue continentale.
- **Equipment page** : bouton "Add equipment" dupliqué supprimé de l'empty state (déjà présent dans le header) ; empty state centré avec `margin-top: 20vh`.
- **React keys** : `LiveRecapPageSimple` — fetch comments enrichi avec `d.id` pour clé stable ; `WatchPage outputStatuses` — keyed par `o.name ?? o.provider`.
- **ConversationPage** : `conversation?.messages.length` → `conversation?.messages?.length` (optional chaining manquant, crash potentiel si conversation devient undefined).
- Build + deploy Firebase OK.

## 2026-10-25 — Fix globe : marqueurs mal géolocalisés / dans l'espace

- **Cause** : Three.js CSS2DRenderer (v0.186) positionne les marqueurs HTML via `element.style.transform` inline, ce qui override la CSS class `transform: translate(-50%, -100%)`. Résultat : le centre de l'élément atterrissait sur le point 3D au lieu du bas (le dot), poussant la bubble à mi-hauteur dans le globe — et pour les hautes latitudes, dans le vide.
- **Fix** : suppression du `transform` CSS (inefficace), remplacement par `padding-bottom: 70px` sur `.gt2-marker`. Calcul : bubble 52px + stem 18px + dot center 3.5px = 73.5px depuis le haut ; padding-bottom 70px → total 147px → center 73.5px = exactement le dot. Le dot ancre la surface, la bubble flotte au-dessus.

## 2026-10-25 — Pages légales complètes : Privacy Policy, Terms of Service, Community Guidelines

- Mise à jour de `legalConfig.js` : date → October 25, 2026 (s'applique à toutes les pages légales).
- Création de `CommunityGuidelinesPage.jsx` (18 sections) avec table des matières dépliable, accessible via `/guidelines`.
- Route `/guidelines` ajoutée dans `App.jsx` (lazy-loaded).
- Lien "Community Guidelines" ajouté dans Settings (groupe support, icône BookOpen), avec traductions EN/FR (`communityGuidelines`).
- Lien "By going live you agree to our Community Guidelines" ajouté dans le Start a Live flow (BottomNav.jsx, juste sous le bouton Go Live).
- Lien "Read the Community Guidelines" ajouté dans ReportProblemPage, au-dessus du formulaire.
- Build + deploy Firebase OK.

## 2026-10-22 — Décision : simplifier la configuration Instagram

- À la demande du propriétaire, enregistrement du parcours cible : URL RTMPS mémorisée/préremplie, bouton d'ouverture de Live Producer, un seul collage de la nouvelle clé par live et confirmation de diffusion dans Instagram.
- Conserver les clés en mémoire pour la session ; ne pas promettre une récupération automatique sans intégration officielle vérifiée.
- Décision et tâche ajoutées à `ADMIN.md`. Aucune implémentation, modification de l'ingestion ou mise en production effectuée ; YouTube reste reporté.

## 2026-10-22 — Première réception image et son confirmée dans Instagram

- Essai réel depuis Vuvio : navigateur → relais local → RTMPS Cloudflare → output Instagram. Le propriétaire confirme image et son dans Instagram Live Producer. Lecture spectateur externe et latence Instagram non vérifiées.
- Cause de l'échec précédent confirmée : le navigateur utilisait encore Cloud Run. Activation du mode existant `/watch?relayLocal=1`, sans changement du Live principal ; WebRTC connecté, codec VP8, `FINAL MODE: rtmps-relay`.
- Relevés locaux : 897 → 1 552 frames reçues, audio non silencieux confirmé, aucune perte RTP déclarée, sortie FFmpeg ~30 fps / 1,01× sur ~2 min 34 s, ~1,78 Mbit/s ; aucun échec FFmpeg au relevé final de 06:21:47 UTC.
- `ADMIN.md` documente la preuve utilisateur, les métriques et les limites : mobile, réseau distant/TURN, durée prolongée, spectateurs et isolation des pannes restent à qualifier. Aucun succès de production annoncé ; YouTube reporté.
- Recommandation : réutiliser le convertisseur et Cloudflare, puis évaluer un seul hôte adapté à ICE après traitement de l'isolation du Live principal. Aucun déploiement, nouveau service ou modification des secrets de production.

## 2026-10-22 — Validation locale du relais WebRTC → RTMPS

- Ordre de validation modifié ensuite par le propriétaire : Instagram en premier, YouTube reporté. Relais local disponible ; attente d'une session Live Producer et d'un fichier privé `/tmp/vuvio-instagram-test.json`. Aucun test de réception Instagram effectué ni déploiement engagé.

- Tests locaux autorisés après audit, sans modification de l'ingestion principale, des secrets de production ou des services déployés. Validation YouTube en attente de l'URL/clé et du lien du live privé/non répertorié du propriétaire.
- Environnement corrigé dans les commandes locales : runtime Node compatible avec le Mac, chemins explicites des certificats HTTPS. ICE direct UDP avec configuration vide explicite ; aucun TURN nécessaire pour la boucle locale, aucun TURN distant validé.
- `relay/server.js` : diagnostics locaux optionnels (ICE/RTP, frames, audio utile, buffers, progression FFmpeg, ressources), collecte ICE sans écraser le logger, séparateur URL/clé RTMP corrigé, secrets masqués dans les logs FFmpeg et cible retirée des logs/réponses, suppression du dump audio partagé.
- Ajout des tests reproductibles `relay/local-test.mjs` et `relay/browser-test.mjs`, avec médias synthétiques ; aucun périphérique réel capturé. Le premier teste une réception RTMPS chiffrée, le second Chrome desktop et une connexion témoin indépendante.
- Mesures sur 60 s : ICE ~89 ms, 862 frames reçues au dernier relevé, 1 738 frames décodées à la sortie ; latence locale médiane 333 ms / p95 635 ms ; encodage à vitesse réelle, aucune perte RTP dans les relevés. Signal 1 kHz retrouvé à plusieurs positions du flux. Ces chiffres ne représentent pas YouTube, un réseau distant ou une caméra mobile.
- Test Chrome ~20 s : vidéo H.264 et son AAC réellement décodés depuis la sortie RTMPS ; fréquence 1 kHz conservée. Après arrêt de la session relais, la connexion témoin continue de recevoir la vidéo et les pistes source restent live. Parcours réel Vuvio non rejoué : défaut de couplage output/ingestion toujours ouvert.
- Limites : fin et alignement audio/vidéo à qualifier (capture audio de 58,65 s sur le test Node de 60 s), paramètres audio historiques non généralisés, Safari/iOS/Android et réception YouTube non validés. Aucun investissement d'hébergement recommandé à ce stade.
- Documentation : `ADMIN.md` contient commandes de reprise, preuves, métriques, coûts et distinction entre RTMPS local et réception plateforme. Aucun build frontend ni déploiement effectué.

## 2026-10-22 — Audit architectural multistream et diagnostic ICE

- Vérification du build `9fae1f37-ada7-452f-b46d-d5edbcfc3dec` terminé avec succès ; révision `rtmps-relay-00009-8r4` prête, digest conforme et 100 % du trafic. Déploiement réussi ne signifie pas médias reçus.
- Documentation officielle Cloudflare vérifiée : WHIP ne fournit actuellement ni HLS/replay ni Live Outputs RTMP/SRT. Le mode recording automatique et une URL HLS construite ne suffisent pas. La documentation actuelle annonce WHEP multi-spectateurs ; aucun changement du player effectué.
- Sonde ICE sur la révision active, sans capture ni média, sans destination réelle : HTTP 200, SDP accepté, answer avec candidats host uniquement, aucun relay, aucune paire nominée ni réponse STUN après 12 s. Session de diagnostic supprimée et fermeture confirmée. Ce test ne valide ni une diffusion ni un navigateur mobile.
- TURN : 404 observés sur le backend pendant les précédents essais ; aucun secret/variable Metered rattaché à la révision API déployée. Le code local prévoit ces secrets. Le fallback public testé n'a pas produit de candidat relay. Validité des credentials Metered non testée ; un nouvel appel sans authentification retourne 401.
- La sonde sans média déclenche aussi ontrack et des callbacks audio : ces logs ne constituent pas une preuve de réception audio/vidéo. FFmpeg attend la première frame décodée, donc l'échec ICE intervient en amont du RTMPS.
- Défauts identifiés, non corrigés : sélection d'outputs qui contourne WHIP sans fallback inverse, statut live dès création API, WHIP déclaré connecté après SDP et HLS annoncé sans preuve, absence de trickle ICE, CPU/session Cloud Run à traiter, paramètres audio et contre-pression à valider après connexion.
- Recommandation soumise à confirmation : conserver Firebase/Cloudflare, réutiliser un seul convertisseur RTMPS sur un hôte adapté après validation locale. Cloud Run avec TURN n'est pas impossible en principe, mais le chemin actuellement testé n'est pas opérationnel. Migration vers une ingestion RTMPS unique rend le relais critique : risque documenté avant changement.
- `ADMIN.md` : preuves, comparaison des solutions, coûts, problèmes restants et matrice Vuvio → YouTube → Instagram → trois destinations, incluant échec isolé d'un output. Aucun test réel plateforme exécuté ; multistream non validé.
- Vérification : `node --check` réussi pour le relais et webrtcService. Aucun build de production nécessaire pour ces modifications documentaires. Aucun changement runtime, déploiement ou nouveau service créé pendant l'audit. Seule la documentation est corrigée ; les problèmes fonctionnels restent ouverts.

## 2026-10-22 — Multistream : YouTube + fix ICE timeout + logging Cloudflare

**Ajout YouTube dans Start Live :**
- `BottomNav.jsx` : bouton YouTube ajouté dans "Broadcast to" (entre Vuvio et Instagram), même UX que Instagram (Configure / Ready)

**Fix ICE timeout relay :**
- `webrtcService.js` : timeout ICE connection 3s → 12s (connexion "connecting" mais timeout avant "connected" sur certains réseaux)
- Ajout `oniceconnectionstatechange` log pour diagnostique futur

**Diagnostic HTTP 404 outputs Cloudflare :**
- `cloudflareClient.ts` : réécriture `createLiveOutput` en raw fetch pour logger le body complet (HTTP status, errors[], messages[]) — permet d'identifier si le 404 vient d'un plan/feature Cloudflare non activé
- Erreur Cloudflare remonte maintenant avec message détaillé dans les Cloud Functions logs

---

## 2026-10-22 — Ajout 3 vidéos POV mockups

Ajout de 3 nouveaux streams mockup POV uploadés depuis `videospov/`.

- **Busy Friday Chef** (`busy-friday-chef-pov`) — Moody Rooster, Wolverhampton UK, cuisine
- **C'était Chaud Weekend** (`cetait-chaud-weekend-pov`) — randonnée Provence, France
- **Goggins Mentality** (`goggins-mentality-pov`) — endurance athlete, San Diego US

Fichiers modifiés : `mockVideoUrls.js`, `mockStreams.js`, `WatchPage.jsx` (demoVideoLiveIds), `mapStreams.js`.

---

## 2026-10-22 — Analytics : Avg. Time on Site

Ajout du tracking de durée de session et de la stat card "Avg. Time on Site" dans l'analytics dashboard.

**Frontend :**
- `analyticsTypes.ts` : ajout de l'event `session_end`
- `analyticsSession.ts` : expose `getSessionCreatedAt()`
- `analyticsService.ts` : `trackSessionEnd(durationSeconds)` + `setupSessionEndTracking()` (listeners `visibilitychange` + `pagehide`)
- `usePageTracking.ts` : appel de `setupSessionEndTracking()` une fois par session
- `AnalyticsPage.jsx` : agrégation `totalSessionDurationSeconds / sessionEndCount` + stat card "Avg. Time on Site" avec icône Clock

**Backend (`functions/src/analytics/ingestEvents.ts`) :**
- Ajout de `session_end` dans `WEBSITE_EVENTS`
- Handler `case 'session_end'` : incrémente `totalSessionDurationSeconds` + `totalSessionDurationSeconds_{env}` et `sessionEndCount` + `sessionEndCount_{env}` dans `websiteStats`

---

## 2026-10-22 — Fix : 4 bugs rouges auth/streaming

**BUG-1 — ForgotPasswordPage** (`src/routes/ForgotPasswordPage.jsx`) :
- Déjà corrigé dans une session précédente : `setSent(true)` n'est appelé que dans le success path, jamais dans le catch.

**BUG-2 — SignupPage Google redirect** (`src/routes/SignupPage.jsx`) :
- Ajout d'un flag `redirecting` dans `handleGoogle` : si `signInWithGoogle()` retourne `null` (flow mobile redirect), `redirecting = true` et le `finally` ne réinitialise pas `setGoogleBusy(false)` — le bouton reste en état busy pendant la redirection comme attendu.

**BUG-3 — webrtcService permission denied** (`src/services/webrtcService.js`) :
- Déjà corrigé dans une session précédente : `NotAllowedError`, `PermissionDeniedError`, `NotFoundError`, `NotReadableError` sont catchés avec des messages utilisateur clairs en anglais.

**BUG-4 — WatchPage HLS fatal error** (`src/routes/WatchPage.jsx`) :
- Quand HLS épuise ses retries, `watchStatus('fallback')` était déjà setté.
- Nouveau : quand P2P épuise également tous ses retries (MAX_RETRIES = 12), `watchStatus('error')` est maintenant setté dans les deux chemins (`.catch` et callback disconnect).
- UI : affiche "Stream unavailable. Try again later." (sans spinner) au lieu du spinner "Connecting live" infini.

---

## 2026-10-16 — Multistream : diffusion simultanée Vuvio + RTMP externe

**Feature : simulcasting vers Instagram / YouTube / RTMP custom**

**Backend — `functions/src/`** :
- `cloudflare/cloudflareClient.ts` : ajout de `createLiveOutput`, `deleteLiveOutput`, `listLiveOutputs` (Cloudflare Live Outputs API)
- `cloudflare/liveOutputHandlers.ts` (nouveau) : handlers `createLiveOutputHandler`, `deleteLiveOutputHandler`, `listLiveOutputsHandler` avec vérification de propriété via `activeLives`
- `index.ts` : 3 nouvelles routes POST/DELETE/GET `/cloudflare/live-input/{id}/outputs`, `DELETE` ajouté aux méthodes CORS

**Frontend — `src/`** :
- `services/streamDestinationsService.js` (nouveau) : gestion des destinations Firestore (URL uniquement) + module-level `sessionDestinations` Map (stream keys session-only, jamais persistées), `createCloudflareOutput`, `deleteCloudflareOutput`
- `components/StreamDestinationSheet.jsx` (nouveau) : sheet de configuration Instagram/YouTube/RTMP custom avec champ stream key (password + eye toggle), note de sécurité "clé jamais sauvegardée"
- `components/BottomNav.jsx` : section "Broadcast to" dans StartLiveFlow, `savedDestinations` chargés depuis Firestore, `registerLiveDestinations` au lancement, pill multistream dans les indicateurs créateur, sheet de statuts par destination
- `routes/WatchPage.jsx` : création des CF Live Outputs après le live input dans `setupBroadcast`, suppression des outputs dans `endLive`, affichage de l'état par destination
- `styles/components.css` : CSS complet pour `start-live-broadcast`, `start-live-dest*`, `dest-sheet*`, `creator-multistream-pill`, `creator-multistream-sheet*`, `start-live-go__sub`

**Fix live ended screen** :
- `WatchPage.jsx` : `prevCreatedLivesRef` détecte maintenant les changements de `status` (pas seulement la disparition du document)
- Direct fallback + broadcast watcher gèrent `status === 'completed'` et `'cancelled'` (le backend `finishStream` écrit `completed`, pas `ended`)
- `broadcastEndedRef` corrige le bug de stale closure dans le fallback direct

**Firestore rules** :
- Nouvelle sous-collection `users/{uid}/streamDestinations/{destId}` avec blocage explicite du champ `streamKey`

**Config nécessaire (non automatisée)** :
- Aucune nouvelle variable d'environnement — les clés Cloudflare existantes (`CF_ACCOUNT_ID`, `CF_API_TOKEN`) sont réutilisées
- Instagram/YouTube : l'utilisateur doit obtenir ses propres Stream URL + Stream Key depuis les plateformes

---

## 2026-10-14 — i18n Equipment : traduction complète de EquipmentKit

**Nouvelles clés i18n dans le namespace `equipment`** (EN + FR) :
- `viewer.*` : titre en 3 parties (titlePart1/titleKeyword/titlePart2), subtitle, activityGroup, recordingGroup, mainBadge, viewProduct, affiliateDisclosure
- `ownership.*` : borrowed, sponsored, brandProvided
- `disclosure.*` : title, body, learnMore
- `gearInLive.*` : title, subtitle, capturedWith, activityGroup, viewLive
- `selector.*` : tous les labels du sélecteur (14 clés dont pluriels et interpolations subcategory)
- `quickAdd.*` : tous les labels du formulaire d'ajout rapide
- `manage.*` : hide, show, setDefault, unsetDefault
- `affiliateLink`, `defaultType`, `item_one`, `item_other`

**`src/components/equipment/EquipmentKit.jsx`** :
- Import `useTranslation` ajouté
- 10 composants branchés sur `t()` : EquipmentBadge, EquipmentCategoryCard, EquipmentItemRow, EquipmentDisclosure, GearInLive, EquipmentSelector, QuickAddEquipmentForm, EquipmentViewerSheet, EquipmentManageActions
- Aucune string EN hardcodée restante dans le composant

---

## 2026-10-05 — Share Live redesign + watermark canvas + Live Recap redesign

**Share Live — nouveau système**
- `src/services/shareService.js` : architecture propre — `getLiveShareUrl`, `buildShareText`, `shareNative`, `shareToWhatsApp`, `shareToFacebook`, `shareToX`, `copyLiveLink`
- `src/services/shareWatermark.js` : watermark canvas 9:16 (1080×1920) avec `toSafeUrl()` (fetch→blob pour contourner le taint CORS), logo Vuvio bas-gauche + "LIVE ON VUVIO" en cyan
- `ShareLiveSheet.jsx` redesign : 1 seul écran, grille 3×2 (TikTok, Instagram, Facebook, WhatsApp, Messages, X), preview thumbnail immédiate + section watermark async, Copy link pleine largeur
- Texte de partage : `"Hey ! I'm live on Vuvio, join me! — {titre}"`
- Watermark généré systématiquement au mount (plus conditionné à `canShareFile()`)
- Bouton "Save to photos" quand watermark prêt
- Facebook : `facebook.com/sharer?u=` (OG tags, pas de watermark image — nécessite backend)

**Live Recap — redesign visuel**
- Tokens design Vuvio (variables CSS) au lieu des couleurs hardcodées
- Vidéo 16:9 avec pill RECAP + bouton play overlay
- Stats 4 cards (2×2 mobile, 4 colonnes desktop), icônes couleur : bleu/violet/cyan/or
- Insight card avec sparkle et `{n} people joined your live`
- Bouton Done → cyan Vuvio (plus de gradient violet/bleu)
- Messages : séparateurs fins, row name+timestamp

---

## 2026-10-05 — Fix flash Watch page après live ended + optimisation connexion viewer

**Fix flash "Watch" au retour depuis live ended**
- Supprimé `setBroadcastEnded(false)` dans les handlers "Back to Watch" et le timer auto-navigate — ce reset prématuré faisait disparaître l'overlay une frame avant la navigation, révélant brièvement le feed
- Ajouté un `useEffect` qui reset `broadcastEnded` + `endedLiveSnap` uniquement quand `liveId` disparaît de l'URL (i.e. après que la navigation soit complète)

---

## 2026-10-05 — Connecting live plus rapide + fix permissions liveQA

**Viewer connection accélérée**
- Ajout d'un fast path `getDoc(activeLives/{liveId})` au montage de `LiveViewer` quand `liveId` est dans l'URL
- `liveReady` devient `true` dès que ce single-doc fetch revient (~50ms) au lieu d'attendre la collection query `where('status','==','live')` (~200-500ms)
- Résultat : viewer connection démarre nettement plus tôt

**Fix Firestore rules — liveQA questions**
- Règles `activeLives/{liveId}/questions` déjà en place mais version déployée était stale
- Re-déploiement `firebase deploy --only firestore:rules` → erreur `[liveQAService] onSnapshot error: Missing or insufficient permissions` disparue

---

## 2026-10-05 — eBay product search : images + fix déploiement Cloud Run

**eBay Browse API (Switch depuis Commerce Catalog API)**
- Passage de `commerce/catalog/v1_beta` → `buy/browse/v1/item_summary/search` (scope `api_scope`) : l'API Catalog exige une approbation eBay spéciale (`invalid_scope`)
- Parsing adapté : `itemSummaries`, `image.imageUrl`, `thumbnailImages[0].imageUrl`, `itemWebUrl`
- Déduplication interne par `brand:normalizedName` avant de retourner les résultats (listings eBay très dupliqués)
- Fetch `limit × 3` items (max 50) avant déduplication pour avoir assez de résultats uniques

**Backfill thumbnails**
- Après déduplication, copie les `thumbnailUrl` eBay vers les produits locaux qui n'en ont pas (même clé `brand:normalizedName`)
- Guards null sur `brand` et `normalizedName` + try/catch pour éviter crash si produit mal formé

**ProductThumbnail — plus d'icône d'erreur**
- Remplacement du fallback `AlertCircle` (icône rouge cassée) par `getCategoryIcon(category)` quand l'image ne charge pas

**EquipmentManagePage — préservation thumbnailUrl**
- `handleProductSelect` préserve maintenant `externalId`, `provider`, `thumbnailUrl`, `sourceProductUrl` lors de la sélection d'un produit eBay

**Fix déploiement Cloud Run bloqué**
- Révision `api-00150-kov` en état "Container import failed" bloquait tous les nouveaux déploiements Firebase
- La révision `api-00152-kif` (créée par un re-deploy) était Ready:True mais sans trafic
- Fix via `gcloud run services update-traffic --to-revisions=api-00152-kif=100`
- Credentials eBay injectés via `functions/.env` (plain env vars) en contournement des secrets Firebase sans alias UUID

---

## 2026-10-05 — Globe navigation fluide + écran "live ended" viewer

**Globe — navigation boussole → live**
- Snap immédiat aux coordonnées cibles (altitude 1.1) avant le zoom-in (0.28), évite le grand pan depuis l'Afrique
- Guard ref `navigatedToLiveRef` : empêche les re-déclenchements multiples du `pointOfView` (effet se retriggait à chaque recompute des clusters)
- `autoRotate = false` quand `?live=` est présent, évite la rotation qui interférait à 300ms pendant l'animation
- Zoom-out vers accueil réduit : 1600ms → 700ms

**Écran "live ended" côté viewer**
- Overlay fixé `position: fixed; z-index: 9000` s'affiche désormais même sans `endedLiveSnap` (fallback "The livestream has ended")
- Détection robuste via `prevCreatedLivesRef` : compare `createdLives` avant/après pour détecter un live disparu, couvre le cas `/watch` sans `liveId` dans l'URL (streamer qui regarde son propre live sur mobile)
- Abonnement Firestore direct sur `liveId` (prop stable) en fallback, indépendant du feed qui recompute
- Fix : timer auto-navigate appelle maintenant `setBroadcastEnded(false)` avant `navigate('/watch')` pour éviter que la Watch page reste en état "ended"

---

## 2026-10-05 — Live Q&A : questions spectateurs + réponses streamer

Fonctionnalité complète de questions/réponses pendant un Live.

**Côté spectateur (LiveViewer)**
- Bouton `HelpCircle` dans `live-actions` → ouvre un composer flottant "Poser une question…"
- La question est sauvegardée dans `activeLives/{liveId}/questions/` (Firestore) avec `type: "question"`, `answered: false`, auteur, avatar, timestamp
- Apparaît immédiatement dans l'overlay chat local
- Quand le streamer répond, la réponse apparaît automatiquement dans le chat overlay avec un label "· Host"

**Côté streamer (CreatorLiveSession)**
- Bouton `MessageCircle` avec badge cyan dans le HUD (à gauche du bouton share)
- Badge affiche le nombre de questions non lues
- Clic → ouvre `LiveQASheet` (bottom sheet 45vh max)
- Liste les questions par ordre décroissant, chaque carte : avatar + prénom + texte + bouton "Répondre"
- Clic "Répondre" → champ inline, rappel de la question, envoi via `updateDoc` (answered: true, answer: {...})
- Questions répondues affichent "Répondu" (badge cyan) et la réponse en bloc teinté

**Architecture Firestore**
- Collection : `activeLives/{liveId}/questions/{questionId}`
- Champs : `text, type, authorId, authorName, authorAvatar, createdAt, answered, answer?: {text, authorId, authorName, createdAt}`
- Questions persistées après la fin du Live pour récap / future Inbox

**Fichiers**
- Nouveau : `src/services/liveQAService.js` (subscribeToQuestions, sendQuestion, answerQuestion)
- Nouveau : `src/components/LiveQASheet.jsx`
- Modifié : `src/routes/WatchPage.jsx` (imports, états, useEffects, boutons, composer)
- Modifié : `src/styles/pages/live.css` (styles HUD badge, sheet, cartes Q&A)
- Modifié : `firestore.rules` (sous-collection questions avec règles create/update/delete)

---

## 2026-10-04 — Analytics : tableau Recent Visitors

Section "Recent Visitors" ajoutée sous les cartes WEBSITE : liste les 30 derniers visiteurs uniques triés par `lastSeenAt` desc, avec first seen, last seen, nb sessions, et badge new/returning.

Bugfix inclus : `website.recentVisitors` assigné avant `const website = {}` → ReferenceError → tous les stats crashaient.

---

## 2026-10-04 — Analytics bugfix : règles Firestore manquantes (websiteStats + visitorActivity)

**Symptôme :** dashboard affichait 0 pour toutes les métriques Website (Sessions, Page Views, Unique Visitors, New Visitors).

**Cause :** `websiteStats` et `visitorActivity` n'avaient aucune règle dans `firestore.rules`. Les lectures client SDK étaient refusées par défaut. Les écritures backend (admin SDK) fonctionnaient — les données étaient bien là.

**Fix :** ajout de `allow read: if isAdmin()` pour les deux collections dans `firestore.rules`. Déployé avec `firebase deploy --only firestore:rules`.

---

## 2026-10-04 — Analytics Phase 3 : Unique Visitors / New / Returning

### Problème identifié et corrigé

- Dashboard Phase 2 affichait **Sessions** là où il fallait **Unique Visitors** — ce sont deux métriques différentes (une session ≠ un visiteur unique)
- Sessions = nb de `session_start` events (peut être > visiteurs si même personne = plusieurs tabs/jours)
- Unique Visitors nécessite une déduplication par `anonymousId`

### Nouvelle collection Firestore : `visitorActivity/{anonymousId}`

- Un document par visiteur unique (clé = `anonymousId` UUID localStorage)
- Champs : `firstSeenAt`, `firstSeenDate`, `lastSeenAt`, `lastSeenDate`, `lastCountedDate`, `totalSessions`
- `lastCountedDate` = date de la dernière fois où ce visiteur a été compté pour un jour donné (dédup par jour)

### Logique de déduplication (`ingestEvents.ts` → `updateVisitorStats()`)

- Sur chaque `session_start` accepté : transaction Firestore sur `visitorActivity/{anonymousId}`
- **Nouveau visiteur** (`visitorActivity` n'existe pas) → `newVisitors++` + `uniqueVisitors++` dans `websiteStats`
- **Visiteur connu, premier retour aujourd'hui** (`lastCountedDate !== today`) → `returningVisitors++` + `uniqueVisitors++`
- **Visiteur déjà compté aujourd'hui** → aucun incrément (juste mise à jour `lastSeenAt`)
- Compteurs env-suffixed aussi : `uniqueVisitors_prod`, `newVisitors_dev`, etc.

### Dashboard mis à jour

- Section WEBSITE : 8 cartes au lieu de 5
  - **Unique Visitors** (primaire, avec delta N-1)
  - **New Visitors** + **Returning Visitors** (cartes secondaires)
  - Sessions, Page Views (cartes secondaires)
  - Registered Users, Sign-ups, Taux Visitor→Signup (dénominateur = `uniqueVisitors`, pas sessions)
- Requêtes `getCountFromServer` sur `visitorActivity` pour les métriques cross-période si besoin

### Fichiers modifiés

- `functions/src/analytics/ingestEvents.ts` — `updateVisitorStats()` + appel sur `session_start`
- `src/routes/AnalyticsPage.jsx` — 8 cartes WEBSITE + requêtes `visitorActivity`

---

## 2026-10-04 — Analytics Phase 2 : Website & Acquisition

### Nouveaux événements Analytics

- `page_view` — déclenché à chaque changement de route (hook `usePageTracking`)
- `session_start` — déclenché une fois par session navigateur avec données d'acquisition
- `sign_up` — déclenché quand un nouveau profil est créé dans AuthContext
- `login` — type disponible (non encore déclenché sur chaque login)

### Tracking SPA

- Nouveau hook `src/hooks/usePageTracking.ts` — écoute les changements de route via `useLocation`
- Normalisation des routes : `/profile/abc123` → `{ pageType: 'profile', pagePath: '/profile/:id' }`
- Routes admin/internal/desktop ignorées
- Composant `<PageTracker />` dans App.jsx

### Session & Acquisition

- `analyticsSession.ts` : méthodes `isNewSession()`, `markSessionStarted()`, `getOrCaptureAcquisition()`
- Capture UTM params (`utm_source`, `utm_medium`, `utm_campaign`) prioritaires sur referrer
- Attribution referrer : google / instagram / facebook / linkedin / twitter / referral / direct
- Données stockées en sessionStorage (per-session)

### Auto-enrichissement des événements

- `analyticsQueue.ts` : `environment` (`production` / `development`) et `deviceType` (`mobile` / `desktop` / `tablet`) attachés automatiquement à chaque événement

### Backend (`ingestEvents.ts`)

- Les événements `page_view`, `session_start`, `sign_up`, `login` sont maintenant acceptés sans `streamId`
- Écriture directe dans `websiteStats/{YYYY-MM-DD}` avec `FieldValue.increment` — pas de scheduled aggregation supplémentaire
- Compteurs par environnement (`pageViews_prod`, `sessions_dev`, etc.)
- Compteurs par page type (`pv_watch`, `pv_explore`, etc.)
- Compteurs par source (`source_instagram`, `source_direct`, etc.)
- Compteurs par device (`device_mobile`, `device_desktop`, etc.)

### Dashboard AnalyticsPage

- Nouvelle section **WEBSITE** : Sessions, Page Views, Registered Users (≠ Visitors), Sign-ups, Taux visitor→signup
- Nouvelle section **ACQUISITION** : Traffic Sources + Top Pages (côte à côte)
- Nouvelle section **CONVERSION** : Funnel Visitors → Signups → Watched Live avec taux entre étapes
- Section **CONTENT** : Stream Views, Live Now, Impressions, Engagement
- Section **LIVE ACTIVITY** : graphique + tableaux existants
- Filtre Environment (Production / Development / All) dans le header
- Label "Registered Users" (pas "Total Users")

### Dev vs Production

- `environment: 'development'` si `import.meta.env.DEV` ou hostname localhost
- `environment: 'production'` sinon
- Dashboard filtre par défaut sur Production
- Les stats dev ne polluent pas les stats production

### RGPD

- `anonymousId` = UUID random, sans fingerprinting, sans IP, sans données personnelles
- Pas d'email/nom dans les événements Analytics
- Les UID Firebase ne sont pas exposés dans le dashboard
- **Note** : un bandeau de consentement cookie devra être ajouté avant le lancement public (RGPD EU require consent for localStorage analytics tracking)

### Fichiers modifiés

- `src/services/analytics/analyticsTypes.ts` — nouveaux types d'événements + champs
- `src/services/analytics/analyticsSession.ts` — acquisition + isNewSession
- `src/services/analytics/analyticsQueue.ts` — auto-attach environment + deviceType
- `src/services/analytics/analyticsService.ts` — trackPageView, trackSessionStart, trackSignUp, trackLogin
- `src/hooks/usePageTracking.ts` — nouveau hook
- `src/App.jsx` — PageTracker
- `src/context/AuthContext.jsx` — trackSignUp sur nouveau compte
- `functions/src/analytics/ingestEvents.ts` — events website + websiteStats writes
- `src/routes/AnalyticsPage.jsx` — nouvelles sections + env filter
- `src/styles/pages/analytics.css` — styles section labels, two-col, funnel

---

## 2026-10-04 — Analytics audit & correction des bugs critiques

### Audit complet de l'Analytics existant

Diagnostic exhaustif du système Analytics custom (pas Firebase Analytics — système entièrement custom avec file d'attente localStorage → endpoint `/analytics/events` → Firestore).

### Bugs corrigés (5 bugs critiques, cause des métriques à zéro)

**Bug 1 — Mauvais endroit d'écriture des stats** (`ingestEvents.ts`)
- Les stats étaient écrites dans `streams/{id}/stats/current` (sous-collection)
- Mais `aggregateStreamStats()` lisait depuis le document racine `streams/{id}`
- Fix : écriture maintenant sur le document racine du stream via `tx.update(streamRef(streamId), update)`

**Bug 2 & 3 — `aggregateCreatorStats` et `aggregateCategoryStats` lisaient le mauvais champ** (`aggregateStats.ts`)
- Lisaient `streamDoc.data().stats` (champ inexistant) au lieu de `streamDoc.data()`
- Fix : lecture depuis le document racine directement

**Bug 4 — Mismatch de nom d'événement pour le comptage unique viewers**
- Les deux fonctions queryaient `eventName == 'viewer_joined'` mais Firestore stocke le nom frontend original `'stream_view_started'`
- Fix : corrigé dans `aggregateCreatorStats` et `aggregateCategoryStats`

**Bug 5 — `stream_view_3_seconds` mappait sur `view_10_seconds`** (`ingestEvents.ts`)
- Fix : mapping corrigé → `view_3_seconds`, case `retention3s` ajouté au switch
- Bonus : case `viewer_left` ajouté pour accumuler `totalWatchTime` depuis `metadata.activeWatchDurationSeconds`

**Bug 6 — `setUserId` jamais appelé** (`AuthContext.jsx`)
- `analyticsService.setUserId()` existait mais n'était jamais appelé au login/logout
- Fix : appelé dans `onAuthStateChanged` callback → tous les événements incluent maintenant le `userId`

### Corrections des poids d'affinité (`aggregateUserAnalytics`)
- Clés corrigées pour correspondre aux noms d'événements réels stockés en Firestore
- `viewer_joined` → `stream_view_started`, `view_10_seconds` → `stream_view_10_seconds`, etc.

### Ce qui fonctionne maintenant (après déploiement functions)
- `impressions`, `viewStarts`, `retention3s/10s/30s`, `skips`, `follows`, `shares`, `totalWatchTime` seront correctement incrémentés sur le document stream
- `aggregateStreamStats` calculera correctement les taux (engagementScore, skipRate, retentionXsRate)
- `aggregateCreatorStats` et `aggregateCategoryStats` liront les bonnes données
- Unique viewers comptés correctement
- `userId` attaché aux événements pour les utilisateurs connectés

### À faire avant de voir les données dans le dashboard
1. Déployer les functions : `cd functions && npm run build && firebase deploy --only functions`
2. Générer du vrai trafic (visites, vues de streams)
3. Attendre le prochain cycle d'agrégation (toutes les 5 minutes)

---

## 2026-09-29 — Session 3 — Profile UX, catégories playlists, cover vide

### Liens sociaux
- Sortis du conteneur `<article>` — affichés librement sous la section infos, avec label "Liens" en petit caps au-dessus
- Police 14px, `margin-top: 20px`, `margin-bottom: 24px`

### Shortcuts profil
- Désormais visibles sur tous les onglets (y compris À propos) — condition `activeTab !== 'about'` supprimée

### Catégories playlists Spotify
- `EditProfilePage` : sélecteur horizontal de catégories (Général + toutes les `ACTIVITY_CATEGORIES` avec icône + couleur)
- Champ `category` sauvegardé dans l'objet playlist Firestore
- `PlaylistsSection` : playlists groupées par catégorie, header icône+label avant chaque groupe
- Badge catégorie coloré sur chaque carte playlist

### Cover vide
- `.creator-cover--empty ~ .creator-profile-content { margin-top: -8px }` — profil remonte automatiquement quand pas de photo de couverture

### Nettoyage
- Bloc "Equipment used / Confirm the gear" supprimé de `EquipmentManagePage`

---

## 2026-09-29 — Session 2 — i18n countdown, socials, mini globe, /discover supprimé

### i18n countdown
- **`countdown.js`** : ajout `makeCountdownLabels(t)` — helper qui construit l'objet labels depuis `t()`
- **`en.json` / `fr.json`** : section `countdown.*` (10 clés : dateUnavailable, liveNow, startingSoon, startsIn, today, tomorrow…)
- **Call sites mis à jour** : `WatchPage`, `HomePage`, `ExplorePage`, `GlobeTest2` passent tous `makeCountdownLabels(t)` aux fonctions `getCountdownState` et `formatLocalSchedule` — plus aucun texte en dur en anglais

### Liens sociaux profil
- **`ProfilePage`** `AboutTab` : `<button>` → `<a target="_blank" rel="noopener noreferrer">` avec href construit proprement
  - Instagram : `https://instagram.com/<username>` (strip `@`)
  - YouTube : `https://youtube.com/@<username>`
  - Website : prefix `https://` si absent
- **CSS** `profile.css` : `.about-section__link` — hover cyan Vuvio + underline

### Mini globe canvas (WatchPage + HomePage)
- **`GlobeMini`** : composant canvas dessinant un vrai globe équirectangulaire centré sur les coordonnées du stream
  - Océan dégradé bleu nuit, continents bleu-ardoise foncé (`rgba(24,64,84)`), contour cyan Vuvio
  - Marqueur cyan à la bonne longitude **et latitude** du stream (bug corrigé : était toujours au centre vertical)
  - Polygones continents améliorés : Amérique du Nord/Sud, Europe, Scandinavie, Afrique, Arabie, Eurasie, SE Asia maritime, Australie, Islande, Japon
  - Spéculaire + halo atmosphère cyan
- Remplace le globe CSS gradient précédent dans les deux pages

### /discover supprimé
- Route `/discover` → `<Navigate to="/watch" replace />`
- Toutes les navigations `navigate('/discover')` et `` navigate(`/discover?live=...`) `` remplacées par `/watch`
- `MapPage` simplifié : plus de branchement `/watch` vs `/discover`
- `ProfilePage` back button : `isOwnProfile ? navigate('/discover') : navigate(-1)` → `navigate(-1)` pour tout le monde

---

## 2026-09-29 — Session 3 — Profil : socials, playlists, shortcuts, i18n

### Liens sociaux
- **Logos en couleur** : Instagram (dégradé), YouTube (rouge), Globe (Lucide) — icônes inline SVG
- **Fix URL YouTube** : strip `?themeRefresh=1` et autres query params du `value` affiché
- **Style** : liste verticale, 15px, pas de pill, icône + username alignés

### Playlists (EditProfilePage + PlaylistsSection)
- **EditProfilePage** : carte playlist redesignée — logo Spotify vert 28px + nom + badge "Spotify" vert + poubelle discrète, plus d'URL brute affichée
- **PlaylistsSection (profil)** : logo Spotify dans le titre, dans le badge plateforme (vert #1ED760) et dans le bouton "Open in Spotify"
- **i18n** : clés `editProfile.*` ajoutées (playlists, playlistName, playlistUrl, playlistAdd, erreurs) + strings en dur remplacés par `t()`

### Shortcuts profil
- **Cachés sur l'onglet About** : `OwnProfileShortcuts` masqué quand `activeTab === 'about'`
- **Style refait** : bloc unique arrondi, rows séparés par fine bordure, 15px, icônes cyan, style liste iOS

### i18n complet
- **`editProfile`** : clé racine ajoutée dans `fr.json` + `en.json` (toutes les clés playlist + images profil)
- **`reportProblem`** : section complète ajoutée (12 catégories, success/error)
- **`terms`** + **`privacy`** : sections complètes ajoutées

---

## 2026-09-29 — Profil stats, confidentialité, pages légales i18n

### Statistiques profil
- **`ProfileStats`** `ProfilePage.jsx` : ajout `totalViews` + `totalLiveHours` en second rang, visible uniquement si `liveCount > 0`
- **`formatHours()`** : nouvelle fonction (k h au-dessus de 1000 h)
- **CSS** `profile.css` : `.creator-stats-wrap` flex column + `.creator-stats--secondary` pour le second rang

### Page stats personnelle `/profile/stats`
- **`CreatorStatsPage.jsx`** : nouvelle page — 4 stat cards (Lives, Abonnés, Vues, Heures) + liste des 50 derniers lives depuis `activeLives` filtré sur `creatorUid`
- **Router** `App.jsx` : route `/profile/stats` (ProtectedRoute)
- **Shortcut** `OwnProfileShortcuts` : "Statistiques" navigue vers `/profile/stats` (était `null`)

### Page confidentialité `/settings/privacy`
- **`PrivacySettingsPage.jsx`** : nouvelle page avec 4 sections — Visibilité du profil, Messages privés, Activité de visionnage, Données & légal
- Réutilise `getMessagePreferences`, `useLiveActivityPrivacy`, localStorage `vuvio:privacy-settings`
- Badges "Bientôt" sur les options non encore implémentées (profil privé, abonnés-only, Explore)
- **Router** `App.jsx` : route `/settings/privacy` (ProtectedRoute)
- **`SettingsPage`** : item "Confidentialité" navigue vers `/settings/privacy`

### i18n — Pages légales
- **`fr.json` + `en.json`** : ajout sections `terms` (19 articles CGU), `privacy` (politique confidentialité complète avec tableaux finalités + conservation), `reportProblem` (formulaire signalement complet avec 12 catégories)
- Toutes les clés manquantes remplies avec du vrai contenu adapté à Vuvio

---

## 2026-09-28 — Session 2 — UX équipement, live badge, recap, étoile

- **Badge LIVE** `ShareLiveSheet` : rouge → cyan Vuvio (`rgba(43,217,200)`) + texte/dot foncé pour le contraste
- **Recap cover** `LiveRecapPageSimple` : image nette au premier plan (thumbFg) par-dessus le fond flouté (thumbBg)
- **Étoile broadcaster** : animation ralentie 1.4s → 2.2s (CSS + timeout JS synchronisés)
- **Supprimer équipement** `EquipmentManagePage` : `window.confirm` supprimé, bouton Remove fonctionne direct sur iOS
- **Équipement profil** : suppression des 47 demo items du seed + filtre `provider !== 'demo'` en localStorage ; `EQUIPMENT_CATALOG` séparé pour lookup des lives mockups (IDs toujours résolus)
- **Nudge équipement** : encadré pointillé cyan affiché en haut de l'onglet Equipment quand vide (remplace "About sponsorships" qui disparaît temporairement)
- **Catégories équipement** : affichées même à 0 item (plus d'empty state qui masquait tout)
- **Firestore** : collection `creatorEquipment` vidée pour tous les vrais profils

---

## 2026-09-28 — QA audit — 4 bugs P1 corrigés

- **BUG-10** `ExplorePage` : follow/unfollow met à jour le bouton immédiatement (état optimiste local, plus besoin d'attendre Firestore)
- **BUG-11** `ConversationPage` : "Watch Live" navigue vers le bon stream (`/watch?live=ID&mode=view`) au lieu de `/watch` sans ID
- **BUG-15** `creatorService.searchCreators` : remplacé le full-scan de la collection `users` par un `where('usernameNormalized', ...)` + `limit(20)` côté serveur
- **BUG-16** `useNotifications` : skeleton maintenu pendant `authLoading` pour éviter le flash "pas de notifs" à l'init

---

## 2026-09-27 — Session 2 — Globe, viewer streaming, live recap

### Globe (`/globe-test-2`)
- Cadre gris transparent retiré de la status bar Live/Recent/Upcoming (suppression `border` + `backdrop-filter`)
- Couleurs des marqueurs par catégorie restaurées via `--marker-color` CSS var depuis `familyColor` → vert `#4CD97B` (earth), orange `#FF8A1F` (air), cyan `#2AB8C8` (water)
- Couleur earth rendue plus vive : `#45B86B` → `#4CD97B`
- Boutons zoom/locate descendus sous la nav bar (`bottom: calc(var(--safe-bottom) + 8px)`)
- Globe remonté : `translateY(16%)` → `translateY(8%)`
- Zoom cluster : offset lat `-5°` → les markers apparaissent légèrement au-dessus du centre écran

### Viewer streaming (WatchPage)
- **Live ended screen** : remplacé render-time detection (buggy) par deux `useEffect` — un track le live réel regardé (`watchingLiveRef`), un détecte sa disparition de `createdLives` et déclenche l'écran
- **Double essais** : effets HLS/P2P et WHEP ne démarrent plus avant `liveReady=true` (plus de run à blanc avec URLs vides avant que Firestore charge)
- **Flash de live aléatoire** : `liveReady` gate les métadonnées (nom, ville, viewers) jusqu'à ce que le bon live soit chargé
- Marqueurs live globe : `--marker-color` CSS var appliqué au dot + stem + animations

### LiveRecap
- Suppression de tous les états "Replay unavailable" / "Replay processing…" dans `LiveRecapPageSimple.jsx` → remplacé par le screenshot du live sans overlay

---

## 2026-09-27 — Viewer UX polish — live ended screen, WHEP race fix, globe & Explore fixes
`🐛 Fix` + `✨ Polish` | Live ended screen, WHEP retry, globe position, Explore card

### Live ended screen (viewer side)
- Ajout détection render-time : quand le live actif disparaît de `createdLives` (broadcaster a terminé), `broadcastEnded=true` + `endedLiveSnap` capturé avant que le feed change
- Corrige la race condition Firestore : la query `status=live` retirait le live du feed avant que l'individual doc listener ne fire → aucun écran "Live ended" n'apparaissait
- Écran affiché 5s avec thumbnail, avatar, nom du broadcaster, boutons "View profile" et "Back to Watch"

### WHEP / HLS race condition (cross-device)
- `anySourceWonRef` : empêche WHEP tardif d'écraser P2P/HLS déjà connecté
- WHEP retry on 409 (stream Cloudflare pas encore prêt) : jusqu'à 10 tentatives toutes les 3s
- `combinedStream.addTrack()` : corrige audio-only quand Cloudflare envoie les tracks dans des streams séparés
- `whepConnectedRef` : empêche l'effet principal de réinitialiser WHEP quand `whepFailed` change

### Globe (`/globe-test-2`)
- Altitude initiale : 2.3 → 2.8 (plus dézoomé)
- Position verticale : `translateY(16%)` → `translateY(8%)` (moins bas)
- Status bar Live/Recent/Upcoming : centrage corrigé (suppression du ciblage `first-of-type`)

### Explore page
- Notification bell sur ProfilePage : ouvre le même NotifPopover que sur Explore
- Clé i18n manquantes pour Messages (`messages.filters.*`, `messages.empty.*`)
- Cluster sheet : max 3 items visibles, scroll pour le reste
- Nouveau live en temps réel : scroll automatique vers le début du live row quand un nouveau broadcaster apparaît

### ReplayPlayer
- Spinner "replay indisponible" remplacé par le thumbnail du live (avec overlay sombre)

---

## 2026-09-26 — WHEP viewer — multi-viewer live WebRTC via Cloudflare
`🚀 Feature` | WHEP, multi-viewer illimité, cross-réseau, ~2-3s latence

### Architecture
- **WHEP** (WebRTC HTTP Egress) : chaque viewer se connecte directement à Cloudflare Stream en WebRTC
- Illimité simultanés, cross-réseau (4G/5G/WiFi/desktop), latence ~2-3s
- Priorité : WHEP → HLS → P2P (fallback)

### Implémentation
- Nouveau `startWhepViewer` / `stopWhepViewer` dans `webrtcService.js`
  - POST SDP offer → Cloudflare → SDP answer → DTLS → stream
  - Livraison du stream uniquement à `connectionState === 'connected'`
  - Timeout fetch 15s + ICE gathering max 8s
- Path WHEP inséré avant HLS dans le viewer effect de `WatchPage.jsx`
- `capturedWhepUrl` déclaré au scope de `setupBroadcast` et écrit dans Firestore (comme `hlsManifestUrl`) dès le démarrage
- Propagation Firestore → `createdLives` élargie à `whepUrl`

### Confirmé en logs
```
[VIEWER] trying WHEP
[WHEP] ontrack: video / audio
[WHEP] connectionState: connecting → connected
[WHEP] DTLS connected — delivering stream
[VIEWER] WHEP connected
```

---

## 2026-09-26 — Multi-viewer live via HLS Cloudflare CDN
`🚀 Feature` + `🐛 Fix` | Multi-viewer, ingest WHIP, Safari HLS

### Objectif
Permettre à des dizaines de viewers simultanés (monde entier, comptes différents) de regarder un même live — pas seulement le premier viewer P2P.

### Architecture retenue
- **WHIP** (WebRTC HTTP Ingest) → Cloudflare Stream → **HLS CDN** pour tous les viewers
- P2P reste comme fallback rapide pour le même WiFi (démarre en parallèle après 3 échecs HLS)
- Relay RTMPS comme fallback ingest si WHIP échoue

### Fix 1 — Firestore write découplé de l'ingest (`WatchPage.jsx`)
- **Avant** : `hlsManifestUrl` écrit dans Firestore APRÈS que WHIP/relay soit connecté → viewers attendaient jusqu'à 25s avant de commencer leurs retries HLS → 60s window gaspillée
- **Après** : Firestore (`hlsManifestUrl` + `cloudflareLiveInputId`) mis à jour IMMÉDIATEMENT après `startBroadcast`. WHIP/relay tournent en background (IIFE fire-and-forget). Viewers ont 60s complètes pour que Cloudflare soit prêt (~25-30s). 

### Fix 2 — Safari HLS : manifest vide + fetch timeout
- Cloudflare peut retourner un manifest `#EXTM3U` valide mais sans segments (pipeline pas encore prêt) → Safari mettait `video.src`, l'erreur déclenchait un retry, 20× → "Reconnecting live"
- Fix : vérifier que le manifest contient `#EXTINF` ou `#EXT-X-STREAM-INF` avant de passer à `video.src`
- Ajout d'un AbortController avec timeout 8s sur le fetch manifest Safari (évite les réponses qui bloquent)
- `MAX_HLS_RETRIES` : 20 → 30 (fenêtre 60s → 90s)

### Ingest status indicator (broadcaster)
- `● HLS active — unlimited viewers` : WHIP connecté
- `● Relay active — unlimited viewers` : relay connecté
- `⚠ Stream not reaching Cloudflare — viewers limited to 1` : les deux ont échoué

### État au déploiement
- Mobile (même WiFi) : fonctionne ✓
- Safari desktop (autre réseau) : fix déployé, résultat à confirmer

---

## 2026-09-26 — Fix écran noir viewer Chrome desktop → mobile
`🐛 Fix` | WebRTC — `connectionState` gating

### Problème
- Viewer mobile voyait écran noir (mais pouvait commenter) quand le broadcaster était sur Chrome desktop
- `ontrack` se déclenche au parsing SDP, bien avant que le DTLS soit terminé et que les frames transitent réellement
- `video.srcObject = stream` + spinner caché immédiatement → vidéo noire jusqu'à la fin du DTLS (ou jamais si cross-réseau)

### Fix — `webrtcService.js` `watchBroadcast`
- `ontrack` capture le stream dans `pendingStream` mais ne le livre plus à WatchPage
- `onconnectionstatechange` livre `pendingStream` uniquement quand `connectionState === 'connected'` (DTLS complet, frames qui transitent)
- `onconnectionstatechange` défini tôt (avant ICE gathering) + check post-`setDoc` pour les cas ultra-rapides (même device)

### Bonus — overlay diagnostic `?debug=viewer`
- Ajouter `?debug=viewer` à l'URL du watch pour voir readyState, conn/ice state, tracks en temps réel depuis mobile

---

## 2026-09-25 — Fix P2P live viewer (écran noir)
`🐛 Fix` | WebRTC signaling + Firestore rules

### Problème
- Viewer P2P voyait un écran noir même si les logs indiquaient "playback started"
- `ontrack` se déclenche au parsing SDP (pas à la réception des frames) → faux positif
- Le `setDoc` du watcher Firestore échouait silencieusement → broadcaster ne recevait jamais la réponse SDP → DTLS incomplet → aucune frame ne transitait

### Fix 1 — Firestore rules (`firestore.rules`)
- Règle watcher simplifiée : `allow create, update` sans restriction sur `watcherUid`
- La restriction `watcherUid == request.auth.uid` échouait pour les viewers authentifiés avec `merge:true`

### Fix 2 — setDoc non-fatal (`webrtcService.js`)
- Answer write wrappé dans try/catch silencieux
- Évite la boucle de retry infinie qui détruisait la connexion P2P fonctionnelle

---

## 2026-09-25 — Globe UX + Explore polish
`✨ Feature` `🎨 Design` | Globe redesign, cluster sheet, live markers

### Globe — marqueurs live
- Points live pulsent en taille (core scale) + luminosité via sinusoïde, chaque point a sa propre phase (désynchronisés)
- Vitesse de pulsation réduite (0.38×) — plus lent et organique
- Halos (rings) adaptatifs : rayon proportionnel à l'altitude (`altitudeRef`), plus petits en zoom proche
- Rayon max rings réduit, opacité basse (0.4), vitesse et période irrégulières par point (hash sur ID)
- `coreBaseScale` stocké dans `markerRefs` pour que l'animation puisse scaler correctement

### Globe — interactions
- Cliquer un live déjà zoomé : garde l'altitude actuelle si elle est déjà plus basse que 1.2 (pas de dézoom)
- Fermer la cluster sheet : revient à la position initiale (lat 10, lng 14, altitude 3.4) ET réactive l'autoRotation

### Globe — cluster bottom sheet redesign
- **Thumbnail** 58×58px, coins arrondis
- **Bouton Watch** pill cyan (`linear-gradient #3ef0e8 → #1ec8d4`) remplace l'icône play
- **Nom créateur** affiché en cyan clair sous le titre du live
- **Double action** : tap sur thumbnail/texte → profil créateur (`/profile/:creatorUid`) ; tap Watch → live
- **Titre contextuel** : "3 lives in Paris" si tous les lives ont une ville, sinon "3 lives nearby"
- Viewers formatés avec `.toLocaleString()` (2,087 au lieu de 2087)
- Sheet plus grande (border-radius 22px), animation avec fade-in

### Explore / Notifications
- Popover notifications : fond opaque `#0e1a2b`, largeur 260px, padding compact
- Message "aucune notification" : padding réduit → popover très compact quand vide

### Divers
- `CurrentGlobePage` simplifié : plus de mode-pill tabs (Current/Test2)
- Firestore rules : watchers subcollection accepte viewers anonymes (`watcherUid = null`)
- `ProfilePage` : suppression du guard "login required" pour les profils publics
- Nav label "Explorer" → "Explore" (fr.json)
- Explore cards (Live Now, Nearby, Upcoming) : passage à CSS grid `grid-auto-columns` — plus de flex + marges négatives

---

## 2026-09-24 — Design finition — Vuvio Product Reference (docs/)
`🎨 Design` | Session design deck présentation

### Pages corrigées
- **Page 1 (cover)** : suppression des blocs texte surchargés, tagline épurée ; ajout de deux téléphones flottants (Watch + Explore) sur la droite pour remplir l'espace vide
- **Page 2** : remplacement photos problématiques, dégradé masquant les labels embarqués
- **Page 3** : grille position-grid fixée à hauteur réelle, formule ancrée en bas
- **Page 4** : remplacement icones sprite par 7 icones neon individuelles (icon-spectateur/createur/marques.png) — bien plus lisibles
- **Page 5** : refonte complète — grille 3×2 égale pour les 6 surfaces (Watch, Globe, Explore, Profil, Replay & Recap, Équipement) ; tous les vrais screenshots app utilisés ; plus de hiérarchie inégale (hero/mini)
- **Page 7** : piliers plus contrastés (backdrop-filter renforcé)
- **Page 8** : business-grid à hauteur fixe, remplit la slide
- **Page 10** : risk-road à hauteur 750px, blockquote ancré sans gap

### Assets ajoutés
- `screens/explore.png`, `screens/profil.png`, `screens/equipement.png` — vrais screenshots app
- `assets/icon-watch.png`, `icon-explore.png`, `icon-globe.png`, `icon-spectateur.png`, `icon-profil.png`, `icon-createur.png`, `icon-marques.png` — icones neon individuelles

---

## 2026-09-24 — Explore UX, notifications popover, fix Edit Profile
`✨ Feature` `🐛 Fix` | Session UI + bugs profil

### Notifications — popover bulle
- Cloche dans `ExploreHeader` ouvre maintenant un popover positionné sous le bouton (plus de page dédiée)
- Backdrop invisible pour fermer au clic extérieur, flèche CSS pointant vers la cloche
- `NotifPopover` + `NotifItem` inline dans `ExplorePage`, réutilise les classes CSS `notif-*`

### Explore — cartes live enrichies
- Ville/pays des lives maintenant affichés en **vert** (`#4cd97b`) sur les miniatures
- Avatar (initiale ou photo) + nom du créateur ajoutés en bas de chaque carte live et nearby

### Fix Edit Profile — sauvegardes perdues
- **Cause racine** : `saveOwnCreatorProfile` envoyait tout `EMPTY_PROFILE_BASE` à Firestore (dont `followingCount: 0`, `liveCount: 0`) → rejeté par les règles de sécurité Firestore → données jamais persistées
- **Fix** : seuls les champs éditables sont envoyés à Firestore (`displayName`, `bio`, `profession`, `city`, `country`, `languages`, `categories`, URLs, `playlists`, `avatarUrl`, `coverUrl`)
- **Fix** : `effect2` dans `EditProfilePage` (reset sur changement UID) supprimé — causait une réinitialisation du formulaire à vide après chaque init
- **Fix** : `setLocalUserProfile` dans `AuthContext` — met à jour le contexte immédiatement après save, sans repassage Firestore
- **Fix** : `loadProfile` dans `AuthContext` — merge les données localStorage (champs éditables) par-dessus les données Firestore au chargement
- Bouton Camera direct sur la photo de profil supprimé (édition photo uniquement via Edit Profile)
- Images base64 (trop volumineuses pour Firestore) strippées avant envoi Firestore, conservées en localStorage

---

## 2026-09-24 — Notifications : système complet (index, dedup, messages, bell profil)
`✨ Feature` | Session notifications — finalisation

### Firestore index
- Ajout index `notifications` (collectionGroup) sur `createdAt DESC` dans `firestore.indexes.json`

### liveNotifications (opt-in fan-out)
- `followCreator` + `unfollowCreator` maintenant synchronisent aussi `liveNotifications` array
- `setLiveNotifications(uid, creatorUid, enabled)` nouveau helper dans `creatorService.js`
- `fanOutCreatorLive` utilise `liveNotifications` au lieu de `followedCreators` + pagination (500/page)

### Cloche profil branchée
- `ProfilePage` : `notificationsEnabled` initialisé depuis `userProfile.liveNotifications.includes(creatorId)` (plus depuis `viewedProfile.notificationsEnabled`)
- Toggle cloche → `setLiveNotifications()` Firestore en temps réel

### Remind me — état persisté
- `getRemindedStreamIds(uid)` dans `notificationService.js` — charge les streamIds déjà rappelés
- `ExplorePage` charge les IDs au mount et les passe en prop `isReminded` aux `UpcomingCard` et `UpcomingDetailSheet`

### notifyNewMessage — Cloud Function
- Trigger `onDocumentCreated('conversations/{convId}/messages/{msgId}')` → écrit `message_received` dans `users/{recipientId}/notifications`
- NotificationsPage : type `message_received` → icône MessageCircle, clic navigue vers `/messages/{conversationId}`

### new_follower deduplication
- Cache doc `users/{creatorUid}/followerNotifCache/{followerUid}` — skip si notifié dans les 24h

---

## 2026-09-24 — Notifications : Cloud Functions fan-out (scope b)
`✨ Feature` | Session notifications Cloud Functions

### Cloud Functions Firestore triggers
- **`fanOutCreatorLive`** — `onDocumentCreated('activeLives/{liveId}')` : quand un live démarre, fan-out vers tous les followers (jusqu'à 500 via `array-contains`) → écrit `creator_live` dans `users/{followerUid}/notifications`
- **`notifyNewFollower`** — `onDocumentUpdated('users/{uid}')` : détecte les UIDs ajoutés à `followedCreators` → écrit `new_follower` dans `users/{creatorUid}/notifications` pour chaque nouveau follower

### Standardisation du path notifications
- `remindScheduledStreams.ts` mis à jour : écrit maintenant dans `users/{creatorId}/notifications` (plus dans `notifications/{creatorId}/items`)
- Tous les types (remind_me, stream_reminder, creator_live, new_follower) dans le même subcollection

### Firestore rules
- Ajout règle `users/{uid}/notifications/{notifId}` : lecture/création/update (read only) pour le propriétaire, write admin SDK depuis les fonctions

### NotificationsPage mise à jour
- Navigation au clic : `creator_live` → `/watch`, `new_follower` → `/profile/:uid`, `stream_reminder` → `/watch`
- Ajout icône `CalendarClock` pour `stream_reminder`

---

## 2026-09-24 — Système de notifications Firestore (backend minimal)
`✨ Feature` | Session notifications

### Architecture notifications
- **`src/services/notificationService.js`** — CRUD Firestore sur `users/{uid}/notifications/{id}` : `subscribeNotifications`, `createNotification`, `markRead`, `markAllRead` (batch)
- **`src/hooks/useNotifications.js`** — hook React avec subscription onSnapshot, `unreadCount`, `markRead`, `markAllRead`
- **`src/routes/NotificationsPage.jsx`** — page dédiée : liste triée par date, état lu/non-lu, "Tout marquer comme lu", skeleton loader, empty state
- **`src/styles/pages/notifications.css`** — styles : items unread surlignés cyan, dot badge, skeleton animé, empty state

### Intégration Explore
- Bell icon dans `ExploreHeader` → navigue vers `/notifications` avec badge de non-lus
- Bouton "Remind me" dans `UpcomingCard` + `UpcomingDetailSheet` → écrit une notification `remind_me` dans Firestore si connecté
- Fallback local si non connecté (state local uniquement)

### Améliorations à faire (scope b — Cloud Functions)
- `new_follower` : fan-out quand quelqu'un te follow
- `creator_live` : alertes quand un créateur suivi part en live
- Aggregation des notifs groupées (ex: "5 personnes ont aimé ton live")

---

## 2026-09-22 — Globe Test 2 : redesign marqueurs HTML (clusters + dots)
`✨ Feature` | Session globe redesign

### GlobeTest2 — marqueurs HTML CSS
- Remplacé le système `objectsData` + `objectThreeObject` (Three.js Sprites avec glow/halo/ripple) par `htmlElementsData` + `htmlElement` (éléments DOM CSS)
- **Clusters** : bulle sombre semi-transparente, bordure cyan, chiffre blanc centré — `.gt2-cluster-marker`
- **Lives individuels** : petit point cyan avec pulse animation — `.gt2-dot-marker`
- **Tap sur cluster → bottom sheet** (au lieu de zoom-expand) : liste des lives de la zone avec image, titre, meta, bouton Play — `.gt2-cluster-sheet`
- Supprimé l'animation breathing RAF complexe (Three.js back-face visibility, glow/halo blink/ripple)
- Conservé : étoiles + étoiles filantes canvas, autorotate, zoom controls, filter bottom sheet, card live sélectionné, rings de sélection

---

## 2026-09-22 — Relay local fonctionnel, fixes relay timing, recap cover & download
`🐛 Fix` `✨ Feature` | Session live relay + recap

### Relay local — setup complet
- Identifié que `VITE_API_PROXY_TARGET` doit être passé comme var shell et non dans `.env.local` (Vite ne lit pas `.env.local` dans `vite.config.js`)
- Commande correcte : `VITE_API_PROXY_TARGET=http://127.0.0.1:5001 npm run dev`
- `functions/.env.local` : `RTMPS_RELAY_URL=https://localhost:8787` (HTTPS, le relay utilise des certs TLS)
- Relay tourne en HTTPS sur port 8787, les certs sont dans `certs/`

### Fix write timer relay — drift pendant montée Chrome VP8
- **Problème :** backup timer à 500ms/max 4 frames = 8fps backup insuffisant pendant la montée en résolution Chrome (318→427→639→854px, ~20-130s). Résultat : replay tronqué + vidéo au ralenti.
- **Fix (`relay/server.js`) :** timer à 66ms (1000/INPUT_FPS) avec max 2 frames/tick → 15fps garanti même pendant la montée Chrome
- **Validation :** `written=N elapsed=Xs target=Xs` parfait sur toute la durée, 3 lives consécutifs ✅

### Firebase Storage rules
- Ajout règle `live-covers/{uid}/{liveId}/{filename}` — 403 corrigé sur l'upload de la photo de couverture

### Page "Live ended" viewer
- Photo de couverture affichée en fond tamisé sur l'écran "ended their livestream"
- Styles `.live-ended-screen__cover` ajoutés dans `live.css`

### Recap card — cover image + download
- `RecapCard` utilisait `liveData.image` (souvent vide) → maintenant `coverImageUrl ?? thumbnailUrl ?? image`
- Pre-fetch de la cover en data URL au chargement → `toPng` (html-to-image) n'a plus d'erreur CORS
- Download et Share image fonctionnels

---

## 2026-09-22 — GlobeTest2 par défaut, clusters, texture locale et doc produit
`✨ Feature` `⚙️ Tweak` `📝 Docs` | Session globe + documentation stratégique

### Routage globe
- `/globe` et `/map` pointent maintenant vers `GlobeTest2Page`.
- `CurrentGlobePage` reste accessible via `/globe-current` et `/map-current`.
- Le switch haut garde le contexte : depuis `/map`, "Current" va vers `/map-current`; depuis `/globe`, il va vers `/globe-current`.
- Préchargement après boot changé vers `GlobeTest2Page`.

### GlobeTest2 — visuel et interaction
- Texture externe `three-globe` rapatriée en local : `public/assets/globe/earth-night-threeglobe-4k.jpg`.
- Texture NASA/GIBS 4K testée puis conservée en asset expérimental : `public/assets/globe/earth-night-4k.jpg`.
- Retour au look couleur de l'ancien globe, sans filtre CSS canvas.
- Points live recalibrés en couleurs plus vives : air `#4f8dff`, earth `#45e56a`, water/default `#27ddeb`.
- Pulsation des points transformée en vrai clignotement de balise : flash court puis retombée nette.
- Auto-rotation coupée quand un live ou un cluster est sélectionné, reprise au recentrage.

### GlobeTest2 — clusters
- Ajout d'un regroupement des lives proches par zone.
- Les zones denses s'affichent comme clusters avec compteur.
- Clic sur cluster : zoom renforcé vers la zone, arrêt rotation, ouverture du cluster.
- Les lives du cluster ouvert sont affichés en rosace avec markers compacts pour distinguer les streams proches.
- La sélection, le ring et la card live utilisent la position visuelle du marker.

### GlobeTest2 — essais abandonnés
- Mode carte tuilée MapLibre testé puis retiré : visuellement trop éloigné de l'expérience globe.
- Bump map locale testée puis retirée : rendu globe gris.
- Couche blanche de clignotement testée puis retirée : effet jugé moins bon que la balise colorée.

### Documentation
- Ajout d'une tâche ouverte sur le flou au zoom proche : tester swap 4K→8K/16K ou limiter le zoom max.
- Création du document produit complet Vuvio : storytelling, fonctionnement, architecture, modèle business, go-to-market et roadmap.
- Intégration des inspirations Strava/Polarsteps : Experiences post-live, profils comme collections, Adventures/Series, globe Discover/mémoire, recap partageable, challenges éditoriaux.

**Build :** non lancé à la demande explicite de ne pas build/deploy sans instruction.

---

## 2026-09-21 — GlobeTest2 tweaks + Splash ralenti
`⚙️ Tweak` | Petite session polish

### GlobeTest2
- Points live agrandis : `coreScale` 0.7→1.1 / 1.8→2.6 ; `baseScale` 6.5→9.5 / 10.5→14.5
- Points désaturés : `#438cff`/`#56df70`/`#32d8e5` → `#8ab3e8`/`#a3d6a9`/`#8fd0d6`
- Core semi-transparent (opacity 0.75)
- Clignotement plus rapide et contrasté : `t * 1.2` → `t * 2.4`, halo opacity 0.10–0.65
- Altitude initiale 4.2 → 3.4 (globe plus grand)
- Globe descendu de 30px (wrapper `translateY(30px)` inclut le canvas d'étoiles)
- Étoiles ~2.25x plus nombreuses (divisor 18000→8000, min 80→180)
- Boutons +/−/center descendus (offset bottom 480→380px)
- Panneau "GlobeTest2 dev" supprimé + states inutilisés nettoyés

### Splash screen
- Durée totale +2s : setTimeout 3700→5700ms
- Animations ralenties : V's 2600→3800ms, Dot delay 1800→2600 / duration 2000→2800, Breath 600→900ms, Glow/Title delay 3000→4400 / duration →1200ms

---

## 2026-09-20 — Follow button, FollowingPage, Edit live, Splash, Bottom nav, color-scheme
`🐛 Bug` `✨ Feature` `⚙️ Tweak` | Session complète

### Bouton Follow dans WatchPage
- Animation identique à l'étoile : 3 icônes `UserPlus` cyan s'envolent en rafale (delays 0/80/155ms) au clic
- `followPulse` + `followBursts` states, keyframe `live-follow-float` dans `live.css`
- `is-pulsing` sur le bouton (220ms)
- Follow déjà fonctionnel (localStorage via `setFollowingCreator`) — animation ajoutée seulement

### FollowingPage — affichage 0 following corrigé
- Cause : `liveCreatorId = live.creatorUid || live.id` donne des IDs comme `surfer-ericeira` que `creatorProfiles` ne connaît pas
- Fix : lookup supplémentaire dans `newPovStreams` → nom, job, ville, image correctement résolus

### Edit live — bouton Cancel dans le sheet
- `ScheduleLiveSheet` accepte `existingLive`, `onCancel` props
- Titre dynamique "Edit live" vs "Schedule a live"
- Bouton rouge "Cancel this live" (icône Trash2) visible uniquement en mode edit
- `manageLive(live)` passe le live sélectionné, `editingLive` state dans ProfilePage
- `UpcomingLiveCard` : `onManage(live)` au lieu de `onManage()`

### Splash screen
- Animations V : 2100ms → 2600ms
- Dot/cercle : 1350ms → 2000ms, délai 1500ms → 1800ms (arrive plus lentement)
- Titre et glow décalés à 3000ms pour suivre le dot
- Durée totale réduite de 1.5s : fade-out 5200ms → 3700ms, unmount 7000ms → 5500ms

### Bottom nav Midnight Sky
- Fond `rgba(3, 17, 32, 0.92)` (quasiment noir) → `rgba(7, 26, 54, 0.94)` (navy en accord avec le gradient du thème)

### iOS color-scheme
- `color-scheme: dark` sur `html` dans `base.css`
- `<meta name="color-scheme" content="dark">` dans `index.html`
- Empêche iOS en mode clair système d'appliquer des couleurs claires aux safe-areas

---

## 2026-09-20 — Live Recap : fixes timecodes, étoile, UX
`🐛 Bug` `✨ UX` | `src/routes/LiveRecapPageSimple.jsx`

- Étoile : couleur `#eab308` (jaune) → `#22c55e` (vert) — cohérent avec la WatchPage
- Timecodes messages : fallback `timestamp - startedAt` quand `liveElapsedSeconds` vaut 0/null
- Tous les messages affichés (plus de cap à 5)
- Debug rows (Live input, Video ID…) déplacés dans le collapsible "Raw data" — pas visibles par défaut
- Note "Replay only available in relay mode" dans la section replay quand pas de replay

**Build :** ✓

---

## 2026-09-20 — Splash screen raccourci de 2s
`⚙️ Tweak` | `src/components/SplashScreen.jsx`, `src/context/AuthContext.jsx`

- Fade-out : `7200ms → 5200ms`
- Unmount : `9000ms → 7000ms`
- Total splash : 7 sec au lieu de 9

---

## 2026-09-19 → 2026-09-20 — GlobeTest2 : polish visuel, stars overlay, zoom compensation
`✨ Feature` | `src/components/globe/GlobeTest2.jsx`

### Zoom compensation & tailles markers
- Formule `zoomScale = clamp(altitude / 4.2, 0.22, 2.6)` — markers grandissent quand on dézoom, rétrécissent quand on zoom in, sans devenir énormes
- Base sizes : `coreScale = lerp(0.7, 1.8)`, `baseScale = lerp(6.5, 10.5)` selon nb de viewers (0 → 2000)
- Altitude initiale : `4.2` (globe entier visible avec marge autour)

### Glow & ripple pulsation
- Fréquence de pulsation : `t * 1.2` (2× plus rapide qu'avant)
- Opacity range : `0.35 + v * 0.50` (plus contrasté)
- Scale range : `0.85 + v * 0.28` (respiration plus visible)
- Halo ripple inchangé : cercle qui s'expand et fade

### Atmosphère
- `atmosphereAltitude={0.20}` (vs 0.12 par défaut, x1.7 plus épaisse)
- `atmosphereColor="#55d8ff"` (cyan un peu plus clair)

### Stars + shooting stars overlay
- Canvas 2D absolute par-dessus le globe, `pointer-events: none`, `zIndex: 1`
- Reprend la logique de `CurrentGlobe.drawAtmosphericHalo` — twinkle multi-fréquence + cross-spike sur étoiles brillantes
- **Étoiles plus petites** : `size = 0.35 + 0.9` (vs 0.7 + 1.6 dans CurrentGlobe)
- **Shooting stars aléatoires** : n'importe quel bord (top/right/bottom/left), direction aléatoire
- **Line-segment ↔ circle test** : skip toute trajectoire coupant le globe (marge 1.05×)
- **Moins fréquentes** : `period 22-46s`, `shootingSlots = altitude > 2.0 ? 2 : 1` (vs 4/2 avant)
- Estimation `globeRadius` à partir de l'altitude via formule FOV : `h / (0.93 * (altitude + 1))`
- Skip complet quand `altitude < 0.9` (zoom proche, étoiles invisibles de toute façon)

### Rendering quality
- `renderer.setPixelRatio(min(devicePixelRatio, 2))` sur retina
- Anisotropy max sur la texture terre (fix flou en angle oblique) — via `scene.traverse` après 1500ms
- Texture reste `earth-night.jpg` (2048×1024) — texture 4K NASA prévue via Firebase si besoin
- **Note** : react-globe.gl utilise une texture unique, pas de tile streaming comme Mapbox — pixellisation légère à haut zoom est intrinsèque

### Close card = recenter
- Bouton X de la card appelle `recenter()` : reset POV `{lat:10, lng:14, altitude:4.2}`, `setSelectedStream(null)`, `autoRotate = true`

---

## 2026-09-18 (session 2) — Splash screen, droits admin, badge profil

### Splash screen
- `SplashScreen.jsx` : réécriture animation SVG — LEFT_V + RIGHT_V glissent depuis les côtés (1500ms), DOT tombe du haut avec rebond (950ms delay 1100ms), titre "Vuvio" fade-in (700ms delay 1900ms)
- Titre : 42px, `letter-spacing: -0.01em`, `text-shadow` (style BrandMark)
- Durée : fade-out à 7.2s, unmount à 9s
- Fix durée : `App.jsx` — `useRef` capture `location.pathname` au mount → le redirect `/` → `/watch` ne tue plus le splash
- Background vidéo conservé (`landing-loop2.mp4`)

### Droits admin — Douglas & Cecilia
- Emails récupérés depuis Firebase Auth : `doug.benchetrit@gmail.com`, `cecilia.ranson@outlook.com`
- Ajout dans les 5 checks admin : `AnalyticsPage`, `AdminDocsPage`, `AdminInvestorCrmPage`, `AdminMarketingPage`, `functions/src/analytics/debugAnalytics.ts`

### Badge admin profil
- `ProfilePage.jsx` : badge "Admin" visible sur le profil des 3 admins (UIDs hardcodés)
- Clique → `/admin`
- `profile.css` : `.profile-admin-badge` — pill cyan avec logo SVG Vuvio miniature

### ADMIN.md
- Suppression de la tâche "Fusionner HomePage + WatchPage en LiveFeed" (fait)

---

## 2026-09-18 — Thème Midnight Sky
`✨ Feature` | `src/styles/`, `src/context/`, `src/routes/SettingsPage.jsx`

### Remplacement du thème Blue par Midnight Sky
- Suppression des thèmes `vuvio-blue` et `ink-blue` (tokens + fichiers CSS)
- Nouveau thème `midnight-sky` : palette navy profond (`#07172D` → `#0D2948`), mint `#48E6C1`, bleu `#2386D1`
- `tokens.css` : bloc `[data-theme="midnight-sky"]` avec variables sémantiques complètes
- `theme-midnight-sky.css` : overrides composants (nav, explore, auth, settings, modals, inputs…)
- `main.jsx` : import mis à jour (`theme-midnight-sky.css` remplace les deux anciens fichiers)
- `SettingsPage.jsx` : sélecteur réduit à 2 swatches — **Dark** + **Midnight Sky**
- `ThemeContext.jsx` : migration automatique localStorage (`vuvio-blue`/`ink-blue` → `midnight-sky`)
- Thème Dark (`:root`) intact, aucune régression

### Background photo Midnight Sky
- Image : 3ème panneau (ciel étoilé / Voie Lactée) extrait du moodboard de référence
- Upload Firebase Storage : `assets/themes/midnight-sky-bg.jpg` (public)
- `body` + `.app-canvas--desktop` : image fixe en `cover` + overlay navy semi-transparent
- Pages (Explore, Home, Messages, Profile, Settings…) : `background: transparent` → l'image transparaît
- Splash, Auth, Onboarding : image directement en fond avec overlay dédié
- Cards avec `backdrop-filter: blur()` pour effet verre sur le ciel

**Build :** ✓

---

## 2026-09-17 — Relay RTMPS, splash screen, équipements, trust score, prefetch HLS
`✨ Feature` `🐛 Bug` `📄 Docs` | Session complète — nombreux fichiers

### Fix relay RTMPS (replay tronqué)
- `relay/server.js` : ajout `scaleI420()` — scaling YUV420p en JS vers `854×480` fixe, FFmpeg ne redémarre plus jamais sur upgrades de résolution Chrome (318×180 → 854×480 sur ~20s)
- Avant : chaque upgrade = nouveau segment Cloudflare = replay tronqué. Après : `ffmpegStart#1` seulement, replay pleine durée ✓
- Timer live (`recordingActive`) : démarre quand le relay confirme la connexion, pas au clic "go live"
- ReplayPlayer : retry automatique sur erreur 424 (Cloudflare encore en processing)
- Commits : `2bbd088` `6e7283c` `aab8520` `d0f07f9` `e7b69bc`

### Splash screen
- Nouveau logo PNG (`public/assets/logo/vuvio-logo.png`) — forme vv, dégradé bleu→cyan, fond transparent
- `SplashScreen.jsx` : utilise `<img>` avec `drop-shadow` teal + animation fade-in
- `components.css` : `.splash-screen__logo-img` + `.splash-screen__brand-name`

### Équipements — 0 par défaut sur les nouveaux comptes
- `equipmentService.js` : `seedItems = []` (au lieu de `demoEquipmentItems`) pour les deux fonctions `getEquipmentLibrary`
- Migration Firestore supprimée (Firestore toujours prioritaire sur localStorage)
- Script `functions/scripts/clearAllEquipment.js` : suppression des 137 documents `creatorEquipment` existants

### Consolidation docs admin
- Suppression des redondances entre `README.md`, `ADMIN.md`, `AGENTS.md` et `docs/`
- `ADMIN.md` recentré sur les tâches ouvertes et sources de vérité
- `docs/moderation.md` créé : plan complet modération vidéo (Vision API SafeSearch) + trust score interne

### Trust Score interne
- `functions/src/users/updateTrustScore.ts` : score 0–100, tiers `new/standard/trusted/at-risk/suspended`
- Appelé depuis `endStream.ts` à chaque fin de live (fire-and-forget)
- Scheduled function quotidienne `updateTrustScoresScheduled`
- `listLiveStreams.ts` : filtre `at-risk` et `suspended` du globe et de l'explore
- Onglet **Moderation** dans AdminDocsPage : créateurs avec score, tier et filtres

### Prefetch HLS viewer (réduction délai au clic)
- `WatchPage.jsx` : prefetch manifests HLS adjacents au changement d'index
- `ExplorePage.jsx` : prefetch manifest au survol (`onMouseEnter`) des cartes live
- HLS.js : `startFragPrefetch: true`, `maxBufferLength: 8`, `liveSyncDurationCount: 2`

### AdminDocs — source unique
- History : lit `CHANGELOG.md` directement (plus de copie statique en dur)
- Open Tasks : parsées depuis `ADMIN.md` au build (plus de `ADMIN_TASKS` hardcodé)
- Onglet Moderation ajouté

**Build :** ✓

---

## 2026-09-09 — Refonte admin docs en cockpit
`✨ UX` | `AdminDocsPage.jsx` `admin-docs.css` `CHANGELOG.md`

**Contexte :** La page `/admin/docs` était difficile à lire parce qu’elle affichait surtout un lecteur Markdown brut.

**Fix :**
- Ajout des onglets `Overview`, `Tasks`, `History`, `Docs`, `Rules`
- Mise en avant des tâches ouvertes, sources de vérité, règles critiques et historique récent
- Historique branché automatiquement sur `CHANGELOG.md`

**Build :** ✓

---

## 2026-09-09 — Fix scroll équipement sur mobile
`🐛 Bug` | `HomePage.jsx` `EquipmentKit.jsx` `components.css`

**Problème :** Sur mobile, scroller dans le sheet équipement déclenchait le swipe de navigation du live feed.

**Cause :** `HomePage.jsx` a sa propre copie du live feed swipeable avec son propre `onPointerDown`, sans protection contre le sheet équipement. Les portals React (`createPortal`) font remonter les events via l'arbre React (pas le DOM) — les pointer events du sheet atteignaient donc le handler du live feed.

**Fix :**
- `HomePage.jsx` `onPointerDown` : ajout `if (equipmentSheetOpen) return;` + `.equipment-viewer-sheet` dans `closest()`
- `HomePage.jsx` `onPointerMove` : ajout `if (equipmentSheetOpen || !pointerStart.current) return;`
- `EquipmentKit.jsx` : ajout `stopPropagation` sur tous les pointer events du container sheet

**Testé :** iPhone ✓

**Dette identifiée :** `HomePage` et `WatchPage` ont leur live feed dupliqué → à fusionner en `<LiveFeed>` partagé (suivi dans `ADMIN.md`).

---

## 2026-09-04 — Simplification UX "Start a live"
`✨ UX` | `BottomNav.jsx` `components.css`

**Contexte :** Lancement d'un stream quasi immédiat : + → preview caméra → texte → catégorie → Go Live.

**Constat :** La grande majorité du travail était déjà fait dans `StartLiveFlow`. Seule modification réelle : panel "More categories" — suppression des labels groupe Air/Earth/Water, affichage flat trié alphabétiquement.

**Build :** ✓ 2475 modules

---

## 2026-09-03 — Consolidation docs + création journal
`📄 Docs` | `journal.architecture.md`

Lecture de tous les fichiers mémoire + exploration codebase. Consolidation d'une vingtaine de `.md` épars en un journal unique. Correction section streaming (relay RTMPS revert le 20 août, commit `6d49ac3`).

---

## Sessions non documentées (août–sept 2026)
`git log` pour détail — analytics Firestore fixes, RTMPS relay ingest, HLS-first playback, webhook fix, analytics resilient queries.
