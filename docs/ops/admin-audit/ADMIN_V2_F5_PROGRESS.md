# Admin V2 F5 — progression

- Branche : `feat/admin-v2-phase-c` ; HEAD au démarrage : `05469155`.
- Environnement : 14 GiB libres ; Node applicatif 20.20.2 via `nvm use` ; Vite et Vitest présents. Le Node système `/usr/local/bin/node` ne démarre pas sur ce macOS.
- État F3 : `adminWorkspaceHandlers.ts` contient une lecture et une écriture transactionnelle non routées. Aucun endpoint partagé actif, aucun claim nouveau et aucune écriture de recette en production.
- Sources préservées : Firebase applicatif, cache Google Sheets financier, Markdown Git, quatre clés locales inventoriées par `sharedMigration.js` et sept sources de Connections.
- F5.1 implémenté en code non routé : 12 types de registre, rôles Owner/Cofondateur/Collaborateur/Lecture seule par claim explicite, liste et historique paginés, auteurs et dates serveur, conflits par expectedVersion. Aucun droit attribué.
- Tests réussis : vérification du worktree, de l’espace et de Node 20 ; trois tests isolés du modèle serveur (rôles, modules, ID/version/champs) sous Node 20.
- Tests restants : compilation Functions (dépendances Functions absentes), émulateur isolé si disponible, tests transactionnels et deux sessions autorisées, UI Chrome, migration/export/restauration.
- Bugs ouverts : timeout ponctuel Waitlist F4 à recontrôler sans écriture ; pas de panne confirmée.
- Blocage : activation réelle du backend partagé soumise à une revue des permissions, tests et rollback avant toute route ou écriture en production.
- Prochaine action : réaliser F5.2 avec un service client commun en mode désactivé par défaut ; préserver les clés locales et ne pas annoncer une synchronisation sans preuve.
