# Admin V2 — persistance partagée F5

Status: Implémentation préparée et testée en émulateur ; **aucune route de production activée**

## Sources canoniques

- Firebase conserve les données applicatives de Vuvio. `adminWorkspaceRecords` est un registre de travail distinct, destiné aux fiches éditables des fondateurs.
- Google Sheets reste la source des prévisions financières. Le cache Firestore financier n'est pas modifié par F5.
- Les Markdown du dépôt restent la source de référence documentaire. Une copie Knowledge Hub partagée porte sa provenance et ne remplace jamais le fichier Git.
- Les sept sources de Connections restent raccordées comme auparavant.

## Modèle implémenté

Collection `adminWorkspaceRecords/{kind}:{encodeURIComponent(legacyId)}`. Types acceptés : `investor`, `contact`, `organization`, `roadmap`, `experiment`, `hypothesis`, `decision`, `knowledge`, `strategyNote`, `objective`, `partnership`, `action`. La fiche courante porte `kind`, `legacyId`, `data`, `version`, `status`, `ownerUid`, `dueDate`, `relatedIds`, `modules`, `createdAt`, `createdBy`, `updatedAt`, `updatedBy`. Les dates et auteurs de création/modification sont attribués par le serveur. Chaque version est créée dans `versions/{version sur huit chiffres}` avec son auteur et sa date serveur.

La mutation exige `expectedVersion`. Le serveur renvoie 409 en cas de modification concurrente et n'écrase pas la version distante. Les listes et l'historique sont paginés à 50 entrées. Lorsque le partage est activé, le client garde une file locale durable séparée des quatre clés historiques et distingue `unsaved`, `saving`, `synced`, `offline`, `conflict`, `error` et `local-only`. En mode désactivé, aucune entrée n’est ajoutée à cette file. Après reconnexion, il ne retente que les mutations déjà explicitement demandées ; leur version attendue reste inchangée. Un conflit exige un choix visible entre la version distante et le brouillon local. Une version locale n'est jamais présentée comme synchronisée avant réponse serveur.

Les commentaires structurés, l'attribution UI des responsables et l'édition de tous les nouveaux types ne sont pas encore raccordés. Les champs `notes`, `ownerUid`, `dueDate`, `modules` et `relatedIds` sont prêts côté serveur. Les historiques locaux du CRM et du Knowledge Hub ne deviennent pas automatiquement des versions serveur antérieures : les auteurs historiques manquants ne sont pas inventés.

## Permissions préparées

Le serveur exige un jeton Firebase vérifié avec `email_verified` et un claim `adminWorkspaceRole` explicite. `owner` et `cofounder` peuvent lire et écrire les registres de travail ; `viewer` peut lire seulement ; `collaborator` est limité aux types listés dans `adminWorkspaceModules`. Le claim Admin sensible (`admin`) ne confère **aucun** rôle de workspace. Aucun rôle n'a été attribué à un compte réel. L'interface Admin V2 actuelle reste protégée par son contrôle Admin existant ; une porte d'accès par rôle et une séparation des modules sensibles sont nécessaires avant d'ouvrir l'interface aux cofondateurs non Admin.

Les clients Firebase ne peuvent pas écrire directement dans `adminWorkspaceRecords` selon les règles actuelles, inchangées. Les handlers `listAdminWorkspaceRecords`, `getAdminWorkspaceRecord`, `getAdminWorkspaceHistory` et `putAdminWorkspaceRecord` sont routés dans `functions/src/index.ts` uniquement si `ADMIN_WORKSPACE_API_ENABLED=true` côté Functions. Cette variable est absente par défaut. Le drapeau client `VITE_ADMIN_V2_SHARED_WORKSPACE` est également absent par défaut. Les écrans CRM, Roadmap, Expérimentations, Knowledge Hub, Hypothèses et Décisions indiquent donc correctement que leurs données restent locales.

## Migration et restauration

`prepareAdminMigration` inventorie les quatre clés F3 et exporte un JSON filtré. `validateAdminBackup` vérifie le schéma, les identifiants, les types, les champs autorisés, la taille et les doublons. Connections affiche un aperçu des entrées absentes, identiques et conflictuelles. `restoreAdminBackup` n'ajoute que les entrées absentes, laisse les conflits inchangés et écrit un journal local ; si l'écriture du journal échoue, les ajouts de cette opération sont annulés. Les clés locales ne sont jamais effacées automatiquement. Aucun import vers Firestore n'a été déclenché.

## Validation acquise

- Node applicatif 20.20.2 : compilation Functions réussie après installation ciblée des dépendances Functions ; trois tests du modèle serveur et six tests du client couvrent rôles, versions, file hors ligne, conflit et réponse réseau tardive. Les quatre tests de migration couvrent doublons, conflits, stockage local illisible et rollback local. Une erreur réseau tardive ne masque pas un brouillon plus récent.
- Projet émulé `demo-vuvio-f5`, Auth 19099 et Firestore 18080 : création et modification d'une fiche fictive, lecture par deux comptes distincts, refus sans rôle, refus d'écriture Lecture seule, conflit 409, historique de deux versions et refus `PERMISSION_DENIED` d'une écriture directe du SDK client avec les règles du dépôt. L'émulateur éphémère s'est arrêté avec code 0.
- Chrome authentifié : mode local visible dans CRM, Roadmap, Expérimentations, Knowledge Hub, Hypothèses, Décisions, Connections et Overview ; aucune publication réelle. Les captures F5 sont dans `docs/ops/admin-audit/`.

Les tests de conflit visuel avec deux navigateurs, de réseau interrompu dans l'interface et de migration vers un backend isolé restent à faire. Le code du client partagé n'est pas activé dans cette branche.

## Revue requise avant activation

1. Revoir la politique d'accès : identités exactes, rôle de chaque fondateur, modules Collaborateur, séparation des pages sensibles et processus d'attribution/révocation des claims. Aucun droit ne doit être attribué automatiquement.
2. Ajouter et tester le routage API `GET /admin/workspace/records?kind=`, `GET/PUT /admin/workspace/records/{id}` et `GET /admin/workspace/records/{id}/versions` en décodant l'ID une seule fois. Rejouer les tests des refus et des conflits sur les routes HTTP réelles.
3. Revoir la rétention des données personnelles du CRM, la pagination UI, l'historique des commentaires et l'audit d'accès. Vérifier la compatibilité Functions Node 22 séparément du Node 20 applicatif.
4. Activer le drapeau seulement dans un environnement isolé, créer deux comptes de test autorisés et vérifier Chrome sur deux sessions, le mode hors ligne, la reconnexion, l'export, la migration sans doublon et la résolution de conflit.
5. Présenter les résultats et obtenir une validation explicite avant toute route ou écriture en production.

Rollback préparé : remettre `ADMIN_WORKSPACE_API_ENABLED=false` et désactiver `VITE_ADMIN_V2_SHARED_WORKSPACE` ; les copies locales et leur sauvegarde restent intactes. Ne supprimer ni `adminWorkspaceRecords` ni les clés locales pendant le rollback. Révoquer les claims de test attribués dans l'environnement isolé. Aucun déploiement n'est réalisé par cette phase.
