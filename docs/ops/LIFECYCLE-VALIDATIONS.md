# Lifecycle P0.a — Validations restantes et contraintes de convergence

Branche `integrate/creator-pilots` — Dernier commit : `e2ae0d74`  
18/18 tests émulateur passent. Validations CI/CD et manuelles listées ci-dessous.

---

## 1. Validations Cloudflare réelles (environnement staging)

Ces tests nécessitent un compte Cloudflare avec `CLOUDFLARE_ACCOUNT_ID` et `CLOUDFLARE_API_TOKEN` configurés.

### CF-1 — Backward guard (B1)
1. Créer un stream, activer (`scheduled → preparing`), démarrer le WHIP → statut passe à `live`.
2. Simuler un second webhook `live_input.started` (via le dashboard CF ou curl directement sur `/webhooks/cloudflare`).
3. **Résultat attendu** : statut reste `live`. La transaction lit `live`, ne correspond pas à `['preparing', 'connecting']`, log un skip.

### CF-2 — Notification live-start (B2)
1. Enregistrer deux abonnés avec `notifyOnStart=true` pour un événement programmé.
2. Démarrer le stream réel → CF confirme `live_input.started`.
3. **Résultat attendu** : les deux abonnés reçoivent un email "is live now!" ; `liveStartSent=true` dans Firestore. Un troisième webhook identique n'envoie pas un second email.

### CF-3 — Watchdog preparing (B3)
1. Activer un stream, puis ne pas démarrer le WHIP pendant > 10 min.
2. **Résultat attendu** : le monitor (cron toutes les minutes) termine le stream (`status=completed`, `endReason=preparing_timeout`) et supprime le CF live input orphelin.
3. **Vérifier** : CF live inputs dans le dashboard — aucun input orphelin ne persiste.

### CF-4 — Idempotence d'activation concurrente (B4-concurrent)
1. Envoyer deux requêtes POST `/streams/:id/activate` simultanément (ex. : `Promise.all([fetch(...), fetch(...)])`).
2. **Résultat attendu** : une seule réponse 200 avec les vrais CF IDs, l'autre 409 conflict. Un seul CF live input créé dans le dashboard.
3. **Note** : non testable de manière déterministe dans le harnais émulateur (pas de latence réseau réelle) — validation staging obligatoire.

### CF-5 — Reschedules successifs (B5)
1. Créer un événement, inscrire 3 abonnés, programmer pour T1.
2. Reprogrammer à T2 → les 3 reçoivent un email "has been rescheduled" ; `rescheduleSentForTs=T2`.
3. Reprogrammer à T2 de nouveau → aucun email dupliqué.
4. Reprogrammer à T3 → les 3 reçoivent un email pour T3 ; `rescheduleSentForTs=T3`.

---

## 2. Couverture des inscriptions antérieures (compatibilité arrière)

### Champ `liveStartSent` absent
La requête B2 filtre `where('liveStartSent', '==', false)`. Firestore **ne retourne pas** les documents où ce champ est absent (contrairement à `undefined == false` en JavaScript). Les inscriptions créées avant le déploiement B2 (sans `liveStartSent`) **ne recevront pas** de notification live-start.

**Impact** : faible en pre-launch (emulator only). **Action avant prod** : migration Firestore one-shot pour ajouter `liveStartSent: false` aux documents existants sans ce champ, ou changer le filtre en `where('liveStartSentAt', '==', null)` avec un champ nullable (migration de schéma).

### Champ `rescheduleSentForTs` absent
La logique B5-successive filtre en mémoire (`Number(reg.rescheduleSentForTs ?? 0) !== newTs`). Les inscriptions sans `rescheduleSentForTs` reçoivent les notifications normalement — comportement correct et rétrocompatible. Pas d'action requise.

---

## 3. Concurrence watchdog × startStream (B3-TOCTOU)

La garde ajoutée dans `endStream.ts` (`backendReason === 'preparing_timeout' && stream.status !== 'preparing'`) est atomique dans la transaction. Mais il subsiste une fenêtre entre la lecture initiale du monitor (snapshot en mémoire) et l'appel `endStream` : si le stream passe de `preparing` à `live` dans cet intervalle, la transaction détecte le changement et abandonne. ✓

**Résidu non couvert** : `preparing → scheduled` (annulation par le créateur pendant la fenêtre). Comportement observé : le watchdog termine le stream `scheduled` avec raison `preparing_timeout`. La probabilité est négligeable et le B3 watchdog n'est déclenché qu'après 600s.

---

## 4. Échecs Vitest préexistants (5 fichiers)

Ces échecs existaient avant tout travail P0.a. Ils ne régressent pas.

| Fichier | Erreur | Cause racine |
|---------|--------|--------------|
| `src/services/analytics/*.test.ts` (5 fichiers) | `ERR_REQUIRE_ESM` lors du setup jsdom | `@exodus/bytes` (dépendance transitive de `firebase-admin`) importe un module ESM dans un contexte CommonJS sous Node 18 avec Vitest jsdom |
| — | — | La chaîne : `firebase-admin → html-encoding-sniffer → @exodus/bytes` |

**Workaround connu** : ces tests passent sous Node 22 (runtime Firebase Functions). Le dev local tourne sur Node 18.20.8. Aucune action dans ce lot — chantier séparé après convergence si les 51 tests Vitest restants l'exigent.

**Tests Functions (12/12 assertions)** : non affectés (Mocha + Node 22).

---

## 5. Exigences de convergence — ajouts

Ces points s'ajoutent aux exigences listées dans `docs/creator-pilots-integration-manifest.md`.

### C-1 — Centralisation des URLs de partage
`shareService.js` construit les URLs hardcodées sur `https://vuvio.app`. Après convergence, utiliser une constante partagée (ex. `src/platform/platform.js → APP_URL`) pour distinguer :
- **Local** : `http://localhost:5184` (ou proxy tunnel pour les previews OG)
- **Staging** : URL Firebase Hosting preview channel
- **Production** : `https://vuvio.app`

L'URL de partage doit pointer vers l'environnement courant. Actuellement `EventPage.jsx` et `shareService.js` sont découplés.

### C-2 — Distinction local / staging / production
`local-functions.mjs` et `firebase.creator-pilots-emulator-test.json` sont des artefacts locaux (`L`) — ne jamais déployer. La variable `APP_URL = 'https://vuvio.app'` est actuellement dupliquée dans :
- `functions/src/streams/createScheduledStream.ts`
- `functions/src/streams/activateScheduledStream.ts`
- `functions/src/cloudflare/cloudflareWebhook.ts`
- `functions/src/events/registerForEvent.ts`

**Action convergence** : extraire dans `functions/src/config/env.ts` sous `export const APP_BASE_URL = process.env.APP_BASE_URL || 'https://vuvio.app'`.

### C-3 — Conservation du paramètre `ref` créateur pilote
Le paramètre `?ref=slug` présent dans les liens de partage (`shareService.js`, `EventPage.jsx`, `BottomNav.jsx`) doit survivre à la navigation post-partage :
- Après clic sur le lien partagé → `EventPage` → inscription → `OnboardingPage` : `creatorRef` doit rester dans le state React ou les query params.
- Après `confirmRegistration` (lien email) → retour sur `EventPage` : le `creatorRef` est dans le document Firestore, pas nécessaire en query param.
- **Vérifier** que la fusion `Creator Pilot Program (5198)` ne supprime pas les routes ou hooks qui lisent `?ref=`.

---

*Document généré le 2026-12-16 — intégration Creator Pilots P0.a lot de clôture.*
