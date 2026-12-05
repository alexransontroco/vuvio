# Admin V2 — préparation de la persistance partagée

Status: Proposal — aucune route ni écriture activée

## État actuel

- Les Markdown du dépôt restent les sources canoniques des informations stratégiques. Le Knowledge Hub affiche leur provenance et conserve ses copies de travail dans `vuvio-admin-v2-knowledge-drafts-v1`.
- Le CRM investisseurs, la Roadmap et les Expérimentations restent dans les trois clés `localStorage` existantes. Aucune migration automatique ne les efface ou ne les modifie.
- Les règles Firestore actuelles n'autorisent aucune écriture client dans une nouvelle collection. Elles n'ont pas été changées.
- `functions/src/admin/adminWorkspaceHandlers.ts` prépare deux handlers serveur transactionnels, sans import dans `functions/src/index.ts` : ils ne sont pas exposés par l'API.

## Modèle proposé

Collection `adminWorkspaceRecords/{kind}:{encodeURIComponent(legacyId)}`. `kind` vaut `investor`, `roadmap`, `experiment` ou `knowledge`. Chaque document contient `kind`, `legacyId`, `data`, `version`, `createdAt`, `updatedAt`, `updatedBy`. Les versions sont conservées dans `versions/{version sur huit chiffres}` et ne sont jamais réécrites. Les notes stratégiques, décisions et hypothèses utilisent le type `knowledge` avec leurs identifiants stables.

Le contenu Markdown original reste dans Git. Une copie éditée ne remplace jamais implicitement sa source. Un statut `Validé par un responsable` dans le stockage local est une déclaration de l'auteur ; une politique de validation partagée et l'identité des validateurs doivent être arrêtées avant activation.

## Contrôle d'accès à préparer avant activation

Le handler exige un jeton Firebase vérifié avec `email_verified`, `admin` et `adminWorkspaceEditor` vrais. L'allowlist d'emails utilisée par certaines lectures Admin ne suffit pas pour autoriser des écritures collaboratives. Seul un administrateur habilité côté serveur doit attribuer ces claims. Aucun client ne doit écrire directement dans `adminWorkspaceRecords` ; le refus implicite des règles Firestore doit être confirmé dans l'émulateur et après tout changement de règles.

Le serveur vérifie le type, les champs autorisés, l'identifiant stable et la taille de la charge. L'écriture exige `expectedVersion` et échoue en conflit si une autre version a été enregistrée. Les lectures et l'historique devront être paginés avant l'usage régulier ; un journal d'accès et une politique de rétention des données personnelles du CRM restent à définir.

## Migration non destructive

1. Dans Connections, relire l'inventaire local puis télécharger une sauvegarde JSON explicite. L'export ne contient que les quatre clés Admin V2 ciblées et les champs attendus ; il peut contenir des données personnelles et doit être conservé de façon privée.
2. Vérifier les entrées rejetées, les identifiants, les auteurs et les dates manquants. Aucun statut ni auteur historique ne doit être inventé.
3. En environnement de test seulement, comparer chaque identifiant avec la collection cible. Créer uniquement les documents absents avec `expectedVersion: 0`. Pour `knowledge`, répartir les versions locales dans la sous-collection d'historique avant import ; le handler refuse un tableau `versions` dans le document courant. Ne jamais remplacer automatiquement un document distant existant.
4. Vérifier les versions, les conflits, les droits et la lecture croisée entre deux comptes habilités. Garder les clés locales intactes après import ; marquer les enregistrements migrés séparément seulement après contrôle humain.
5. Présenter le résultat, les règles éventuelles, les claims et les parcours testés avant d'activer la route API ou d'écrire en production.

## Registre d'agents

Recherche en lecture seule le 5 décembre 2026 : `docs/agents.md` et `.claude/agents/` documentent trois agents locaux (QA, Product, Launch). Le chantier `vuvio-ai-environment/agents/` contient d'autres profils et un index historique. Les rapports `docs/ops/admin-audit/ADMIN_V2_PHASE_C_PROGRESS.md` et `ADMIN_AUDIT_PROGRESS.md` existent. Aucun registre commun de chantiers Claude Code / Codex, avec schéma et source canonique identifiés, n'a été trouvé. Aucun de ces fichiers ni aucune configuration d'agents n'est chargé dans le navigateur Admin V2.
