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
