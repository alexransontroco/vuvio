# Agents IA — Vuvio

## Convergence générale du MVP — 2026-12-23

L’inventaire courant des branches, worktrees, validations, dépendances, collisions, ordre de convergence et plan staging est dans `docs/ops/MVP-CONVERGENCE-PLAN.md`. Les intégrations non validées restent séparées. La référence et les gates de performance doivent être reprises à chaque étape. Un port sélectif des optimisations Mobile Performance est intégré dans `dev` (`2cb0ecfb`), et le nettoyage du renderer Globe2 dans `412ed899`; la recette physique reste à refaire. MapLibre est porté sur les contrats C008 dans `4800e213`, sans reprendre les changements globaux de Firebase ou du lifecycle; la route historique est disponible via `/globe-classic`. C036 POV n’est pas intégré tant que le rapport de chantier conserve des validations de droits/publication non terminées. Ne pas cherry-pick en bloc `feat/mobile-production-stability` ni MapLibre: leurs contrats Firebase, Auth, routes ou scheduled ingest divergent de C008. C008/P1.b garde la réserve sur l’invocation périodique Pub/Sub.

Agents spécialisés pour assister le développement de Vuvio. Les fichiers de configuration sont dans `.claude/agents/` (gitignored, local).

---

## P1.b — Addendum : replay validé, réserve Pub/Sub — 2026-12-23

Le NO-GO initial mentionné plus bas est supersédé par l’addendum C008 de `docs/ops/P1-B-CLOTURE.md` : replay HLS et miniature réelle testés avec un ingest Cloudflare de contrôle, puis ressources nettoyées. P1.b est GO avec réserve sur l’invocation périodique Pub/Sub. Firebase reste en émulateur C008 et Resend désactivé; aucun reset, push, merge ou déploiement n’a été effectué.

## Utilisation

Dans n'importe quelle conversation Claude Code :

```
use vuvio-qa
use vuvio-product
use vuvio-launch
```

Ou directement en langage naturel — ex. : "run a QA audit on the Watch flow", "evaluate this feature idea: …"

---

## vuvio-qa — Agent QA

**Rôle** : Auditer le code, trouver des bugs, produire des rapports priorisés.

**Ne fait jamais** : modifier le code, déployer, toucher la prod sans autorisation explicite.

### Quand l'utiliser

- Après une session de dev : `"run a QA audit on the changes I just made"`
- Avant un déploiement : `"check for regressions in Watch and Globe"`
- Sur un flow spécifique : `"audit the auth flow for mobile Safari issues"`

### Format de rapport

Pour chaque bug :
- **Sévérité** : BLOCKING / MAJOR / MINOR
- **Reproduced** : Yes (code evidence) | Potential (code analysis)
- **Location** : fichier:ligne
- **Root cause** + correction proposée

### Flows couverts

| Flow | Fichiers clés |
|------|--------------|
| Auth | `src/routes/LoginPage.jsx`, `SignupPage.jsx`, `ForgotPasswordPage.jsx`, `src/context/AuthContext.jsx` |
| Watch | `src/routes/WatchPage.jsx` |
| Globe | `src/components/globe/GlobeTest2.jsx` |
| Start Live | `src/routes/LivePage.jsx`, `src/services/webrtcService.js` |
| Streaming (viewer) | `src/routes/WatchPage.jsx` — HLS + P2P fallback |
| Profile / Settings | `src/routes/ProfilePage.jsx`, `SettingsPage.jsx` |
| Messages | `src/routes/MessagesPage.jsx`, `ConversationPage.jsx` |

### C008 — profil, social et navigation événementielle

- Les profils publics utilisent `ProfilePage.jsx`; l’édition utilise `EditProfilePage.jsx` et enregistre le profil via `profileService.js`.
- Les images de profil et de couverture doivent passer par `normalizeLiveCoverUrl` (`src/services/liveCoverUrl.js`) pour les émulateurs LAN. Ne jamais persister une URL Storage Emulator dépendante d’une IP temporaire; les URL de production restent inchangées.
- L’upload du profil utilise des chemins Storage uniques afin de préserver l’ancienne image si l’écriture du profil échoue. Les règles `storage.rules` limitent l’écriture au propriétaire et aux images autorisées.
- EventPage réutilise `SettingsPageHeader` pour le retour navigateur; le retour n’annule jamais un événement. Creator Guide et Creators réutilisent également ce composant.
- Les catégories de l’édition profil proviennent de `src/data/activityCategories.js`; leurs identifiants Firestore restent inchangés et leurs libellés passent par i18n.
- Les actions suivre/message depuis un profil public réutilisent les services de follow et de conversation existants. Un visiteur n’est redirigé vers la connexion qu’au moment d’une action nécessitant un compte.

---

## vuvio-product — Agent Product Manager

**Rôle** : Évaluer les nouvelles idées, garder le focus MVP, éviter la dispersion.

### Quand l'utiliser

- `"vuvio-product: est-ce que cette feature est dans le scope du lancement ?"`
- `"vuvio-product: on a déjà quelque chose pour ça ?"`
- `"vuvio-product: évalue l'idée d'ajouter [X]"`

### Ce qu'il évalue

1. Vision fit — cohérence avec "découvrir le monde via des lives POV"
2. Duplicate — existe déjà dans Vuvio ?
3. Launch necessity — requis pour la bêta publique ?
4. Deferrable — peut attendre v2 ?
5. Complexity — tweak / feature / architecture ?
6. Impact — flows existants affectés ?

### Docs de référence

- `docs/vuvio-complete-overview.md`
- `docs/vuvio-reference-produit-non-technique.md`
- `ADMIN.md` (tâches ouvertes)

---

## vuvio-launch — Agent Launch & Growth

**Rôle** : Préparer le lancement public — créateurs, outreach, séquence de lancement.

**Ne fait jamais** : envoyer des messages ou contacter des personnes automatiquement.

### Quand l'utiliser

- `"vuvio-launch: trouve 10 créateurs potentiels dans le sport extrême"`
- `"vuvio-launch: rédige un DM d'approche pour un chef cuisinier"`
- `"vuvio-launch: propose une séquence de lancement sur 4 semaines"`
- `"vuvio-launch: identifie des communautés pertinentes sur Reddit/Discord"`

### Ce qu'il peut produire

- Listes de créateurs cibles (nom, plateforme, followers, pourquoi Vuvio)
- Templates de DM / email d'approche (< 150 mots, toujours pour review avant envoi)
- Séquence de lancement J-4sem → J-0
- Cartographie des communautés pertinentes

---

## Historique des audits QA

| Date | Scope | Bugs trouvés | Bugs corrigés |
|------|-------|-------------|--------------|
| 2026-09-23 | Auth, Watch, Globe, Start Live, Streaming | 8 (4 majeurs, 4 mineurs) | 8 — commit `d75973b` |
| 2026-12-10 | Creator Pilots — Share / OG / Tunnel | buildEventTitle status-blind, logo loopback manquant, allowedHosts all, og:image URL localhost | 4 — commit `670cef4c` + tsc post-commit |

---

## Registre de coordination — Lifecycle P0.a

Branche `integrate/creator-pilots`. Pas de merge/push/deploy.

### État au 2026-12-16 (source W-cpi)

| Commit | Description |
|--------|-------------|
| `0588b2a8` | chore(dev): environnement local dev (dev-start.sh, DEV-ENVIRONMENT.md) |
| `ca10fbaa` | fix(lifecycle): B1 backward guard webhook + B2 notifications CF |
| `78304d1c` | fix(lifecycle): B3 watchdog preparing timeout |
| `9315e513` | fix(lifecycle): B4 idempotent activateScheduledStream |
| `56897dc0` | fix(lifecycle): B5 notify subscribers on reschedule |
| `63dd2a63` | test(lifecycle): P0.a suite 16 tests + CHANGELOG |
| `eab283d9` | fix(lifecycle): B3-toctou — guard contre transition preparing→live |
| `e4b1b7c5` | fix(lifecycle): B4-concurrent — CAS atomique scheduled→preparing |
| `231dcae6` | fix(lifecycle): B5-successive — rescheduleSentForTs par timestamp |
| `e2ae0d74` | test(lifecycle): 18/18 tests passent (B5-e/f successifs ajoutés) |

### Intégration dans dev — 2026-12-17

**HEAD initial** : `7ba918a1` — **HEAD final** : `ea2df68e` — branche `dev` (worktree `~/Desktop/vuvio-admin-v2`)

| Commit dev | Commit source (W-cpi) | Description |
|-----------|----------------------|-------------|
| `e5c01bc5` | *(étape 0 — préparation)* | email infra + updateScheduledStream + resend + thumbnailUrl/estimatedDurationMinutes + StreamDocument |
| `c790641e` | `78304d1c` | B3 watchdog preparing timeout |
| `8a546293` | `eab283d9` | B3-toctou guard preparing→live |
| `de775aac` | `9315e513` | B4 idempotent activateScheduledStream |
| `af72e819` | `e4b1b7c5` | B4-concurrent CAS atomique |
| `6f19f714` | `ca10fbaa` | B1+B2 (startStream.ts non touché — déjà dans état cible) |
| `a927814b` | `56897dc0` | B5 reschedule email (conflit résolu) |
| `998b2816` | `231dcae6` | B5-successive rescheduleSentForTs (registerForEvent.ts non porté) |
| `dbf3f397` | `e2ae0d74` | tests P0.a 18/18 |
| `ea2df68e` | `51a9abd9` | docs ops + LIFECYCLE-VALIDATIONS.md |

**Tests** : 18/18 (exécutés avec local-functions-dev.mjs port 5102, émulateurs W-cpi 8281/9311)  
**TypeScript** : exit 0  
**Frontend build** : exit 0

### Corrections appliquées (lot de clôture)

| # | Vérification | Résultat | Correction |
|---|-------------|----------|-----------|
| 1 | Reschedules successifs (B5) | **Bug confirmé** — `rescheduleSent=true` bloquait les 2e+ notifications | Remplacé par `rescheduleSentForTs: number\|null` — dédup par timestamp |
| 2 | Activate concurrent (B4) | **Risque confirmé** — double CF input possible sans transaction | CAS dans Firestore transaction avant appel CF |
| 3 | `liveStartSent` / `rescheduleSentForTs` init | `liveStartSent` ✓ dans les deux paths. `rescheduleSentForTs:null` ajouté | `registerForEvent.ts` mis à jour |
| 4 | Watchdog TOCTOU (B3) | **Risque confirmé** — `endStream` pouvait tuer un live actif | Garde dans la transaction `endStream` sur `backendReason=preparing_timeout` |
| 5 | Validations CF réelles | Documentées dans `docs/ops/LIFECYCLE-VALIDATIONS.md` | 5 scénarios CF-1 à CF-5 |
| 6 | Vitest 5 échecs préexistants | Documentés — non régressés par P0.a | Voir section 4 de LIFECYCLE-VALIDATIONS.md |
| 7 | Exigences de convergence | Ajoutées | C-1 (share URL), C-2 (APP_URL), C-3 (param ref) |

### Dépendances pour les chantiers aval

- **`eventRegistrations`** : `liveStartSent`, `rescheduleSent`, `rescheduleSentForTs` initialisés dans `registerForEvent`. Migration des docs existants en prod requise avant activation B2/B5.
- **`Creator Pilot Program (5198)`** : ne pas supprimer les hooks et routes qui lisent `?ref=` (cf. C-3).
- **`APP_URL` constant** : extraire dans `env.ts` lors de la convergence (cf. C-2).
- **Tests manuels complets** : après fusion Creator Pilot Program (5198) + Creator Pilots Integration (5184).

### Validations restantes avant merge vers main

- [ ] CF-1 à CF-5 (voir `docs/ops/LIFECYCLE-VALIDATIONS.md`)
- [ ] Migration `liveStartSent: false` pour les inscriptions existantes sans ce champ
- [ ] Test concurrence B4-concurrent en staging (deux requêtes simultanées)

---

## Clôture P1.a et préparation P1.b — 2026-12-22

La recette manuelle P1.a est déclarée satisfaisante. Le checkpoint Git local regroupe uniquement les corrections C008 validées depuis `14bc7c8d`; les exports d’émulateurs, fichiers générés, secrets et changements hors C008 restent exclus.

**Validation automatisée finale** : 51 tests frontend ciblés, 10 tests Functions et compilation TypeScript Functions réussis. Le build frontend a réussi lors de la validation P1.a précédente et n’a pas été relancé pour cette clôture.

**Recette physique** : l’utilisateur a confirmé la recette manuelle P1.a. Cette validation ne couvre pas une diffusion Cloudflare réelle ni les scénarios replay, qui relèvent de P1.b.

**Emails** : Resend reste neutralisé dans les émulateurs C008. La génération de confirmation, la confirmation, l’annulation et l’attribution ont été validées localement. La réception réelle des emails reste à valider séparément, sans activer Resend en production pendant la recette.

**Suite** : P1.b est maintenant GO pour le cycle applicatif; replay HLS/miniature Cloudflare vérifiés, avec la réserve documentée sur l’invocation périodique Pub/Sub.

## P1.b — constat de la première recette (complété par l’addendum C008 ci-dessous)

La recette physique a validé diffusion et End Live. Les correctifs et tests locaux sont consignés dans `docs/ops/P1-B-CLOTURE.md`. Les ressources temporaires Cloudflare ont été nettoyées sans toucher aux quatre inputs préexistants. Cloudflare n’a toutefois exposé aucune vidéo pour les lives testés; le replay et sa miniature réelle restent à valider. Les triggers Firestore passent dans le harness isolé; les jobs `onSchedule` ne sont pas démontrés par publication Pub/Sub directe.

### Addendum C008 du 23 décembre 2026

La sauvegarde C008 du 21/12 19:42 a été restaurée et les cinq émulateurs sont actifs sous `demo-vuvio-local`. Export complet persistant vérifié : `recipe-20261223-200340`. Utiliser `./scripts/c008-start-local.sh` après redémarrage; voir `docs/ops/C008-EMULATORS.md`.

Le chemin de replay a ensuite été validé avec un ingest Cloudflare synthétique de contrôle : replay HLS prêt, miniature issue du même enregistrement, statistiques terminées enregistrées. `getReplayStatus` prend en charge les streams publics terminés stockés dans `streams` tout en refusant le replay privé. Ressources Cloudflare de contrôle supprimées, quatre inputs préexistants conservés. Le harness isolé a réussi 4/4 tests. Verdict applicatif P1.b : GO avec réserve sur le déclenchement périodique Pub/Sub, que l’émulateur n’a pas déclenché automatiquement. Les tests après cette exécution ont rencontré un timeout de découverte avant exécution; pas de modification des données C008. Aucun email externe, push, merge ou déploiement.

## C037 Guest Access — intégré localement le 2026-12-22

Source : `~/Desktop/vuvio-guest-access`, branche `feat/guest-access`, commit `f891e55aba9801ab53cd98160eb89c68a83575a8`, repris dans `dev` par `32ec06db` après GO utilisateur. Le fichier annoncé `C037-guest-access.md` n’était pas présent dans le worktree; l’intégration s’appuie sur le commit et ses sources.

**Ordre retenu** : avant P1.b, après GO explicite. C037 n’a pas de dépendance à la diffusion, au démarrage ou au replay. P1.b reste préparé et n’a pas démarré.

**Port réalisé** : `ProfileAccessRoute` et `GuestProfilePage`; `/profile` invité et `/settings` public; bouton de création BottomNav renvoyant l’invité vers connexion; clés FR/EN et styles ajoutés sans remplacer les changements P1.a de `dev`.

**Surfaces partagées** : `App.jsx`, `BottomNav.jsx`, `SettingsPage.jsx`, traductions, `profile.css`. `AuthContext`, `ProtectedRoute`, `ProfilePage` et `EventPage` restent les versions C008. `/profile/edit` et `/settings/privacy` restent protégées.

**Sécurité et attribution** : `SettingsPage` conserve `canAccessAdminFeatures(user)` et les guards directs Admin de C008. `/event/:streamId` reste public; `?ref=warren` passe de EventPage à `registerForEvent` et à la validation serveur du pilote propriétaire. Le test API anonyme local a enregistré `creatorRef=warren`, activé le rappel, puis annulé et supprimé l’inscription temporaire.

**Validation intégrée** : 61 tests ciblés sur 11 fichiers et build frontend réussis. La validation visuelle mobile fournie pour le commit C037 précède l’intégration; refaire un smoke test mobile après P1.b ou avant une diffusion plus large.
