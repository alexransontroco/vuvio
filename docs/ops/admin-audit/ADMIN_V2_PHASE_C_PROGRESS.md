# Admin V2 — premiers lots de la phase C

## Environnement et URLs

Worktree isolé : `/private/tmp/vuvio-admin-v2`, branche `feat/admin-v2-phase-c`, base `d747cc4`. Serveur Vite local : `http://127.0.0.1:5191`.

- Vue d'ensemble : `/admin-v2/overview`
- Bibliothèque Pitch Factory : `/admin-v2/pitch`
- Éditeur INCO : `/admin-v2/pitch/inco/edit`
- Présentation INCO : `/admin-v2/pitch/inco/present`
- Répétition INCO : `/admin-v2/pitch/inco/rehearse`
- Admin actuel, conservé : `/admin/docs` sur le serveur de son propre worktree (`http://127.0.0.1:5190`).

La route `/admin-v2/*` utilise le `AdminRoute` existant. En production, ce guard vérifie l'authentification et l'allowlist email ; en développement local, il conserve l'exception déjà présente pour `localhost` / `127.0.0.1`. Aucun handler Firebase ou règle Firestore n'a été modifié. La validation réelle des permissions admin/non-admin reste nécessaire avant toute exposition.

## Lot 1 — Fondations

- Shell React expérimental, sidebar à catégories repliables, navigation par routes, header, fil d'Ariane, comportement mobile.
- Vue d'ensemble composée selon le mockup 2 : quatre KPI, activité, échéances, actions prioritaires, état des chantiers, activité récente.
- Périodes 7, 30 et 90 jours : le sélecteur fonctionne ; aucune série historique fiable n'est encore connectée.
- Échéances et actions : ajout, modification, suppression et clôture dans `localStorage` du navigateur. Ces données ne sont ni partagées ni synchronisées avec Firebase.
- KPI, graphiques et activité récente : « indisponible » ou état vide explicite, sans chiffre de démonstration. Les autres entrées de navigation ouvrent un emplacement V2 avec lien vers la page Admin existante lorsqu'elle existe. Elles ne sont pas encore migrées.

## Lot 2 — Première tranche Pitch Factory

- Bibliothèque de huit présentations avec couvertures 16:9, public, durée / nombre de slides lorsque documentés, statut et source. Les decks sans livrable exploitable n'affichent pas de bouton de présentation trompeur.
- Contenu INCO extrait du commit `4b4c612` de `feat/pitch-factory` : **9 titres, 9 minutages et 9 scripts oraux réels** issus de `PITCH-INCO-5MIN.md`. Les 18 titres du storyboard French Tech 20 min sont aussi conservés dans la donnée de référence pour la suite ; les versions French Tech sont affichées comme storyboards, pas comme decks finalisés.
- Éditeur INCO : miniatures, slide 16:9, script oral, source, titre et durée modifiables, ajout / suppression / réorganisation de slides. Les changements constituent une **copie locale de travail** dans `localStorage` ; ils ne modifient ni les documents Pitch Factory ni un référentiel partagé.
- Mode présentation : scène 16:9 isolée de l'interface Admin, navigation clavier gauche/droite et Échap, bouton plein écran navigateur.
- Répétition : chronomètre global et par slide, durée cible, alerte de dépassement, résumé et historique local limité à 20 séances.
- Non opérationnels à ce stade : commentaires partagés, validation fondateurs, duplication de deck, export PDF / PowerPoint / scripts, édition French Tech, bibliothèque Master Deck connectée, synchronisation multiutilisateur. Aucun de ces éléments n'est présenté comme exportable ou validé.

## Vérifications et captures

Le navigateur Chrome local a validé **14/14 contrôles** : rendu Overview, absence de faux KPI, période, ajout d'action locale, menu mobile, huit cartes Pitch, contenu INCO, éditeur, navigation de slides, ajout et suppression locale de slide, présentation isolée, script en répétition et historique local. Les résultats sont dans [checks.json](admin-v2-react-captures/checks.json). La transformation Vite des deux composants React répond HTTP 200. Aucun build complet n'a été lancé.

Le premier démarrage du nouveau worktree affichait un écran noir : `.env.local` manquait et l'initialisation Firebase échouait avant le rendu React. La configuration locale du worktree d'audit a été copiée sans en afficher les valeurs et reste hors Git. L'indexation du second commit a ensuite rencontré un disque presque plein ; seuls les deux profils Chrome temporaires créés pour les captures ont été supprimés. Après cette libération, le commit a réussi. Il restait environ 269 Mio libres lors de la vérification finale : prévoir de l'espace avant de poursuivre les lots ou de lancer un build.

Captures : [dossier Admin V2 React](admin-v2-react-captures/) — Overview 1440, Overview 390×844, bibliothèque Pitch 1440, éditeur INCO 1440, présentation 1440, répétition 1440. Le bouton plein écran natif et les tests de permissions hors développement ne sont pas couverts par ces contrôles.

## Fichiers de ce chantier

- `src/App.jsx` : route protégée.
- `src/routes/AdminV2Page.jsx` : shell et Overview.
- `src/routes/AdminV2Pitch.jsx` : bibliothèque, éditeur, présentation, répétition.
- `src/data/adminV2Pitch.json` : extraction documentée du contenu Pitch Factory.
- `src/styles/pages/admin-v2.css` : design system expérimental et responsive.
- Ce rapport et les captures.

Le worktree d'audit, la branche Pitch Factory, `dev` et `main` n'ont pas été modifiés. Aucun merge, push ou déploiement.
