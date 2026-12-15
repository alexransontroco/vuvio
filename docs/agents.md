# Agents IA — Vuvio

Agents spécialisés pour assister le développement de Vuvio. Les fichiers de configuration sont dans `.claude/agents/` (gitignored, local).

---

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

### État au 2026-12-16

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
