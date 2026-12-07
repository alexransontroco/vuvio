# Admin V2 — Plan de mise en production sécurisée

**Date de rédaction :** 7 décembre 2026  
**Branche :** `feat/admin-v2-phase-c`  
**HEAD de référence :** 266bfff0

---

## Résumé

Admin V2 est un shell React expérimental (`/admin-v2/*`) protégé par `AdminV2Access`. Il est actuellement en phase de validation locale. Ce document fixe les conditions précises à remplir avant d'activer les fonctionnalités partagées en production, et les étapes de déploiement.

---

## État des blocs avant activation

### ✅ Déjà opérationnel et sans risque

| Composant | État |
|---|---|
| Shell Admin V2 (`/admin-v2/*`) | Protégé par `AdminV2Access` — identique à `AdminRoute` |
| Overview, Pitch Factory, KPI locaux | Lecture seule ou `localStorage` — aucune écriture Firebase |
| Pages Analytics, Waitlist, Finance | Délèguent aux pages Admin existantes — aucune régression |
| Registres stratégiques (Knowledge, Roadmap…) | Mode `local-only` par défaut — aucune écriture Firebase |
| Team & Permissions | Lecture seule, données statiques dans le code |
| Entrée depuis Settings | Lien `/admin-v2` pour comptes allowlist uniquement |

### 🔒 Bloqué jusqu'à revue explicite

| Bloc | Condition de déblocage |
|---|---|
| **Backend partagé (workspace API)** | Revue permissions + tests UI 2 sessions + rollback documenté |
| **Claims Firebase (rôles)** | Attribution manuelle après revue sécurité — jamais automatique |
| **Finance cache GET workspace roles** | Inclus dans le déblocage du backend partagé |

---

## Conditions de mise en ligne (sans backend partagé)

Les pages Admin V2 en mode `local-only` peuvent être déployées dès que :

1. **Build propre** — `npx vite build` sans erreur. ✅ Vérifié (57 s, 2949 modules).
2. **Tests passants** — `permissions.test.js` 3/3. ✅ Vérifié.
3. **Validation Chrome manuelle** — naviguer sur `/admin-v2` avec le compte Alexandre, vérifier Overview, Team, Pitch.
4. **Merge vers `dev`** — PR `feat/admin-v2-phase-c` → `dev`, sans toucher `main`.
5. **Merge `dev` → `main`** — uniquement avec l'autorisation explicite de l'utilisateur.
6. **Deploy** — `vite build && firebase deploy --only hosting:vuvio-bf328` depuis `main`.

---

## Conditions d'activation du backend partagé

Ces étapes sont **distinctes et postérieures** au déploiement initial.

### Pré-requis techniques

1. **Tests UI 2 sessions** — ouvrir deux profils Chrome distincts, se connecter avec deux comptes de test Firebase, vérifier qu'Owner et Co-Founder voient les mêmes registres après publication.
   - Compte test Owner : créer un compte temporaire Firebase Auth
   - Compte test Co-Founder : idem
   - Workflow : Owner crée un enregistrement → Co-Founder le lit → Co-Founder le modifie → Owner voit la nouvelle version → conflit 409 déclenché intentionnellement → résolution via UI

2. **Variables d'environnement** — ajouter dans Firebase Functions config et dans les variables Vite hosting :
   ```
   # Functions (firebase functions:config:set ou Secret Manager)
   ADMIN_WORKSPACE_API_ENABLED=true

   # Hosting / Vite (ne jamais mettre dans le repo)
   VITE_ADMIN_V2_SHARED_WORKSPACE=true
   ```

3. **Attribution manuelle des claims** — via Firebase Admin SDK (console ou script one-shot) :
   ```js
   // À exécuter UNE SEULE FOIS pour chaque compte
   // Utiliser le SDK Admin dans une Cloud Function ou un script local avec credentials
   await admin.auth().setCustomUserClaims(uid, {
     adminWorkspaceRole: 'cofounder',   // 'owner' | 'cofounder' | 'collaborator' | 'viewer'
     adminWorkspaceModules: [],          // vide pour owner/cofounder, liste pour collaborator
     email_verified: true,
   });
   ```

4. **Revue des règles Firestore** — avant l'activation :
   - Vérifier que `adminWorkspaceRecords` n'est pas accessible en lecture directe par les clients (les règles actuelles du dépôt bloquent l'écriture client, mais confirmer la lecture)
   - Revue de `users` : les profils sont actuellement lisibles par tout compte authentifié — ne pas exposer le User Directory dans les modules Workspace

### Pré-requis sécurité

1. **Assets Vite (documents)** : `AdminDocsPage.jsx` embarque les Markdown du dépôt dans un chunk lazy. Ce chunk est inaccessible via l'UI pour les rôles Workspace (guard `canAccessAdminV2Module`), mais son hash URL est public et téléchargeable.
   - **Mitigation immédiate** : le guard UI bloque l'affichage pour les rôles non-sensitiveAdmin.
   - **Mitigation production complète** (optionnelle, post-activation) : remplacer `import.meta.glob` par un endpoint Cloud Function qui sert les fichiers après vérification du token Admin. Effort estimé : 2–3 h.

2. **Règle Firestore ligne 74** (mentionnée dans les notes Phase 3) — confirmer si elle est corrigée avant d'exposer les modules Workspace en production.

---

## Plan d'attribution des rôles

| Membre | Email | Rôle cible | Modules assignés | Action requise |
|---|---|---|---|---|
| Alexandre Ranson | alexandre.ranson@gmail.com | Owner + sensitiveAdmin | — | Déjà dans allowlist. Aucun claim supplémentaire requis. |
| Cécilia Ranson | cecilia.ranson@outlook.com | Co-Founder | — | `setCustomUserClaims(uid, { adminWorkspaceRole: 'cofounder', email_verified: true })` |
| Douglas Benchetrit | doug.benchetrit@gmail.com | Technical Collaborator | roadmap, knowledge, decision, hypothesis, investor, finance, product, objective | `setCustomUserClaims(uid, { adminWorkspaceRole: 'collaborator', adminWorkspaceModules: [...], email_verified: true })` |

**Rappel** : un utilisateur doit se déconnecter et se reconnecter après attribution des claims pour que son token soit rafraîchi.

---

## Plan de rollback

Si un problème est détecté après activation du backend partagé :

1. **Désactiver les variables d'environnement** :
   - Supprimer `ADMIN_WORKSPACE_API_ENABLED` de la config Functions
   - Supprimer `VITE_ADMIN_V2_SHARED_WORKSPACE` du hosting
   - Redéployer (`firebase deploy --only hosting:vuvio-bf328,functions`)
2. **Les données Firestore `adminWorkspaceRecords`** restent intactes — aucune suppression automatique
3. **L'UI revient immédiatement en mode local-only** sans perte de données locales

---

## Checklist complète avant premier déploiement

- [ ] `npx vite build` → 0 erreur
- [ ] `npx vitest run --environment node src/services/adminV2/permissions.test.js` → 3/3
- [ ] Navigation Chrome manuelle `/admin-v2/overview` → Overview charge
- [ ] Navigation Chrome manuelle `/admin-v2/team` → Team & Permissions charge
- [ ] Navigation Chrome manuelle `/admin-v2/pitch` → Pitch Factory charge
- [ ] Compte non-admin → voit l'écran de connexion Admin V2
- [ ] Merge `feat/admin-v2-phase-c` → `dev` validé
- [ ] Autorisation explicite de l'utilisateur pour `dev` → `main`
- [ ] Deploy depuis `main` uniquement

### Checklist complémentaire avant activation workspace partagé

- [ ] Test UI 2 sessions (Owner + Co-Founder) sur émulateur ou staging
- [ ] Attribution claims Firebase (Cécilia, Douglas)
- [ ] `ADMIN_WORKSPACE_API_ENABLED=true` en Functions config
- [ ] `VITE_ADMIN_V2_SHARED_WORKSPACE=true` en Vite env
- [ ] Revue règles Firestore `adminWorkspaceRecords` et `users`
- [ ] Rollback testé (désactiver les variables → vérifier retour local-only)

---

## Fichiers clés de la branche

| Fichier | Rôle |
|---|---|
| `src/routes/AdminV2Access.jsx` | Garde d'authentification — allowlist + claims |
| `src/routes/AdminV2Page.jsx` | Shell, navigation, rendu des modules |
| `src/routes/AdminV2Team.jsx` | Team & Permissions — 3 membres, matrice, notes sécurité |
| `src/services/adminV2/permissions.js` | Résolution des permissions par rôle/module |
| `src/services/adminV2/sharedWorkspace.js` | Transport workspace + flag `VITE_ADMIN_V2_SHARED_WORKSPACE` |
| `functions/src/index.ts` | Routes API — flag `ADMIN_WORKSPACE_API_ENABLED` |
| `functions/src/admin/adminWorkspaceHandlers.ts` | Handlers CRUD workspace |
| `functions/src/admin/adminWorkspaceModel.ts` | Modèle, rôles, validation |
| `functions/test/adminWorkspace.http.emulator.test.mjs` | Tests HTTP isolation F5.2 — 20+ assertions |
