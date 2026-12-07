# Admin V2 F5 — progression

- Branche : `feat/admin-v2-phase-c` ; HEAD au démarrage : `05469155`.
- Environnement : 14 GiB libres ; Node applicatif 20.20.2 via `nvm use` ; Vite et Vitest présents. Le Node système `/usr/local/bin/node` ne démarre pas sur ce macOS.
- État F3 : `adminWorkspaceHandlers.ts` contient une lecture et une écriture transactionnelle non routées. Aucun endpoint partagé actif, aucun claim nouveau et aucune écriture de recette en production.
- Sources préservées : Firebase applicatif, cache Google Sheets financier, Markdown Git, quatre clés locales inventoriées par `sharedMigration.js` et sept sources de Connections.
- F5.1 commit `9cbe100b` en code non routé : 12 types de registre, rôles Owner/Cofondateur/Collaborateur/Lecture seule par claim explicite, liste et historique paginés, auteurs et dates serveur, conflits par expectedVersion. Aucun droit attribué.
- Tests réussis : vérification du worktree, de l’espace et de Node 20 ; trois tests isolés du modèle serveur (rôles, modules, ID/version/champs) sous Node 20.
- Tests réussis ensuite : 293 dépendances Functions installées localement sans scripts ; compilation Functions PASS ; émulateurs Auth/Firestore `demo-vuvio-f5` sur ports isolés PASS (deux sessions, refus sans rôle, refus lecture seule, conflit 409, historique, écriture cliente refusée par les règles du dépôt). Tests restants : migration via UI fictive isolée, reconnectivité réseau UI, Overview et permissions UI ; aucun compte réel doté de claims.
- Bugs ouverts : timeout ponctuel Waitlist F4 à recontrôler sans écriture ; pas de panne confirmée.
- Blocage : activation réelle du backend partagé soumise à une revue des permissions, tests et rollback avant toute route ou écriture en production.
- F5.2 service commun créé en mode désactivé par défaut : file locale durable séparée des clés historiques, états unsaved/saving/synced/offline/conflict/error/local-only, version attendue, reprise et résolution explicite de conflit. Quatre tests Vitest isolés passent. Prochaine action : connecter CRM/Roadmap/Expérimentations derrière le drapeau désactivé, puis préparer l’émulateur.
- CRM, Roadmap, Expérimentations, Knowledge Hub, Hypothèses et Décisions utilisent le même hook pour préparer une publication explicite. Chrome authentifié : état local uniquement vérifié, aucune écriture partagée ; captures `f5-investors-local-only.png` et `f5-knowledge-local-only.png`.
- Connections : import JSON, aperçu doublons/conflits, restauration des seules entrées absentes et journal local ; 3 tests de migration et 4 tests de synchronisation passent. Sept sources existantes préservées. Capture `f5-connections-backup.png`.
- Émulateur : le premier lancement n’a pas chargé les règles temporaires ; second lancement corrigé a confirmé `PERMISSION_DENIED` pour une écriture directe du client. L’émulateur éphémère s’est arrêté automatiquement avec code 0.
- Overview : projection des registres locaux existants et lecture partagée sur demande préparée (`fce0d728`), 7 cartes sources vérifiées dans Chrome et capture `f5-overview-workspace.png`. Anciennes listes Overview renommées « local » sans effacer leurs données.
- Conflits : comparaison local/distant et choix explicite préparés pour CRM, Roadmap/Expérimentations et Knowledge Hub (`9772dbe1` à `ecf57f37`) ; huit tests ciblés PASS. UI du conflit non testée en Chrome car backend non activé.
- Connections : sources, permissions et état préparé/non activé clarifiés dans `fef4a1b3` ; les sept sources existantes restent intactes.
- F4 résiduel observé sans nouvelle écriture : Overview affiche Waitlist HTTP 503 dans le statut Auth, et cache financier `stale`. Le timeout F4 ne prouve donc pas à lui seul une panne, mais la disponibilité Waitlist reste à investiguer.
- Dernier commit applicatif : `4e97b7f9` (réponse réseau tardive, brouillon plus récent préservé) ; routage gardé dans `58716ac8`, inactif. Prochaine action : revoir les risques du modèle et du client, tester un import JSON fictif dans un Chrome isolé si possible, finaliser le bilan d’activation sans activer en production.
- Validation finale ciblée : `npm --prefix functions test` PASS (10 tests existants) ; modèle F5 PASS (3 tests), synchronisation PASS (6 tests), migration PASS (4 tests), compilation Functions PASS. Aucun build frontend complet.
- Overview mobile : 390 px de viewport et de document, sept cartes lisibles, capture `f5-overview-mobile.png` ; viewport Chrome restauré.
- Activation réelle toujours interdite dans ce chantier : `ADMIN_WORKSPACE_API_ENABLED` et `VITE_ADMIN_V2_SHARED_WORKSPACE` absents ; aucune route partagée active, aucun claim réel attribué, aucune écriture de recette en production. Tests HTTP Functions, permissions UI des non-Admins et collaboration Chrome à deux sessions restent requis.
- Correctifs supplémentaires : `0f5157af` refuse de remplacer un stockage local illisible lors d’une restauration ; `4e97b7f9` conserve un brouillon plus récent si une ancienne requête réseau échoue. Dix tests Vitest ciblés PASS.

## F5.2 — 7 décembre, routes HTTP isolées

- HEAD de reprise : `8a9382b5`; branche `feat/admin-v2-phase-c`. 15 GiB libres au contrôle initial. Caches et `node_modules` non suivis préservés.
- Routes réelles Functions testées dans `demo-vuvio-f52` sur Auth 19099, Firestore 18080 et Functions 15001, avec `ADMIN_WORKSPACE_API_ENABLED=true` uniquement dans l'émulateur. Vérifiés : 401 sans jeton, 403 sans rôle/lecture seule/Collaborateur hors module, 400 champ inattendu, création et lecture croisée Owner/Cofondateur, liste Lecture seule, écriture autorisée, 409 conflit, historique à deux versions, dates et auteurs serveur. Test code 0 ; émulateurs arrêtés.
- Premier lancement : découverte Functions limitée à 10 s alors que l'import local prend ~13 s ; relance avec `FUNCTIONS_DISCOVERY_TIMEOUT=90` uniquement dans l'émulateur. Le SDK a tenté de lire neuf secrets du projet fictif et reçu 403 ; aucune requête Workspace n'utilise ces secrets.
- Isolation frontend préparée : projet et ports Firebase émulés paramétrables, proxy `/api/waitlist` redirigé vers l'émulateur quand `VITE_USE_FIREBASE_EMULATORS=true`. Vite 5191 existant conservé.
- Risque sécurité confirmé : `AdminDocsPage.jsx` embarque des Markdown en bundle statique ; les rôles non Admin ne doivent pas recevoir cet écran avant une distribution autorisée côté serveur. Les règles `users` actuelles rendent les profils publics ; aucun écran User Directory n'est ouvert aux rôles Workspace sans droit Admin sensible.
- Prochaine action : matrice de permissions et garde UI des modules, puis deux sessions Chrome sur l'application isolée.

## F5.2 — séparation Administration / Workspace et cache financier

- L'interface distingue les groupes Workspace et Administration. Les claims Firebase explicites sont lus quand le drapeau partagé est actif ; les URLs sont gardées avant de monter le module. Un rôle Workspace ne charge pas les pages Utilisateurs, Créateurs, Lives, Modération, Infrastructure, Diagnostics, Analytics brutes, Connections ou documents Git.
- Cofondateur et Owner Workspace lisent les registres de travail ; Collaborateur est limité à ses types autorisés ; Lecture seule ne dispose pas des commandes d'édition CRM. Les vues Roadmap, Expérimentations, Knowledge Hub, Hypothèses et Décisions des non-Admins passent par l'API partagée sans afficher les Markdown techniques. Le droit Admin sensible reste distinct.
- Cache financier : GET autorisé aux rôles Workspace vérifiés selon `finance` uniquement quand le backend partagé est activé ; POST de synchronisation Google Sheets reste Admin uniquement. Test HTTP émulateur `demo-vuvio-f52` PASS : cache fictif lu par Owner et Viewer autorisé, refus Collaborateur sans module, refus POST Viewer. Aucun appel Sheets.
- Validation locale : 9 tests Vitest ciblés PASS, syntaxe frontend par esbuild PASS, compilation Functions et 10 tests existants PASS, deux tests HTTP émulateur PASS. Émulateurs arrêtés.
- Limite de sécurité avant activation : les Markdown techniques sont encore incorporés dans des assets Vite et certaines données `users` sont lisibles par les règles Firestore existantes. Le filtrage de navigation ne protège pas ces ressources. Ne pas donner de rôle Workspace réel tant que la distribution des assets et les règles de lecture des données personnelles ne sont pas revues.
- Prochaine action : tests Chrome de collaboration à deux sessions sur `demo-vuvio-f52`, puis Connections, activation/rollback et rapport final.

## Session 7 décembre 2026 — Team, Settings, Plan production

- HEAD de reprise : `4354ef7d`. État F5 complet relu.
- **Team & Permissions** (`AdminV2Team.jsx`) : page sensitiveAdmin-only créée avec 3 membres définis (Alexandre/Owner/sensitiveAdmin, Cécilia/Co-Founder, Douglas/Technical Collaborator), matrice de permissions interactive par rôle×module, détail par membre, instructions d'attribution des claims Firebase, et notes de sécurité pré-activation (assets Vite docs, règles Firestore users). Module `team` ajouté à `adminModules` (réservé Admin).
- **Navigation** : `team` ("Équipe & Permissions") ajouté dans le groupe Administration · Membres. Import `ShieldAlert` ajouté.
- **Entrée Settings** : lien `Admin V2` ajouté dans `SettingsPage.jsx` pour les comptes allowlist, au-dessus de l'entrée Admin console existante.
- **Build** : `npx vite build` PASS (57 s, 2949 modules). `permissions.test.js` 3/3 PASS.
- **Commit** : `266bfff0`.
- **Plan de mise en production** créé : `docs/ops/admin-audit/ADMIN_V2_PRODUCTION_PLAN.md` — deux niveaux distincts (déploiement initial sans backend partagé, activation workspace avec checklist complète et rollback).
- **Tests Chrome 2 sessions** : scénario HTTP déjà couvert par `adminWorkspace.http.emulator.test.mjs` (Owner crée, Co-Founder lit+modifie, conflit 409, historique 2 versions, auteurs serveur). La validation UI à deux sessions dans le navigateur requiert `VITE_ADMIN_V2_SHARED_WORKSPACE=true` et l'attribution des claims — documentée dans le plan de production, non exécutée (backend non activé par politique de sécurité).
- **État final F5** : toutes les fonctionnalités préparées, non activées en production. Prêt pour déploiement initial (pages locales). Activation workspace partagé soumise à checklist `ADMIN_V2_PRODUCTION_PLAN.md`.
