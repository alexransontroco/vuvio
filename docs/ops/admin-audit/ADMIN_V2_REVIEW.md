# Revue comparative Admin actuel / Admin V2

**URL actuel :** `http://127.0.0.1:5190/admin/docs` (`/admin` redirige vers Docs). **URL proposition :** `http://127.0.0.1:5190/admin-v2-preview.html`. Les deux sont servies par le Vite local du worktree d'audit.

## Captures

Les **13 destinations** visibles dans la sidebar ont été capturées à **1440 × 900 px** dans [admin-v2-captures](admin-v2-captures/). La demande décrivait 12 vues ; la proposition comporte 13 destinations car Produit & opérations est détaillé en trois vues et Analytics & Growth en deux. Les captures sont nommées `overview`, `product`, `users`, `lives`, `growth`, `marketing`, `strategy`, `plan`, `pitch`, `prepare`, `rehearsal`, `knowledge`, `technical` avec suffixe `-1440.png`. Les 24 captures de l'Admin actuel restent dans `/tmp/vuvio-admin-audit-screens/`.

## Correspondance fonctionnelle

| Page ou chantier actuel | Section V2 | Fonction préservée / statut |
|---|---|---|
| `/admin` → Docs | Vue d'ensemble | Nouvelle synthèse ; Docs conserve sa destination propre |
| `/admin/docs` | Knowledge & Documentation | Visionneuse Markdown à réutiliser, avec audits, sources, archives |
| `/admin/analytics` | Analytics & Growth | Indicateurs et filtres, après correction A01/A03 et états de données |
| `/admin/marketing` | Marketing & acquisition | Outils et tableaux actuels, après correction A02/A12 |
| `/admin/business` | Business Plan sous Business & Strategy | Google Sheets et cache Firestore restent la source canonique |
| `/admin/investor-crm` | Business & Strategy → Funding / Investor CRM | Brief existant, étiqueté plan et non pipeline réel |
| `/admin/realtime-test` | Technical Operations → Realtime Test | Laboratoire conservé, accès parent AdminRoute ; pas de coût fictif |
| `/internal/streams` | Technical Operations → Internal Streams | Console conservée conceptuellement ; vérification serveur et garde nécessaires |
| Market Research, branche séparée | Business & Strategy → Market Research | Intégration après revue de branche, pas de duplication |
| Creator Pilots, branche séparée | Product & Operations → Creators | Intégration après revue de branche, pas de duplication |
| `docs/pitch-factory` sur branche séparée | Business & Strategy → Pitch Factory | Sources documentaires réutilisées ; aucun merge effectué |

La maquette représente les emplacements et la navigation. Elle ne remplace aucun handler, formulaire, export, requête ou permission des pages actuelles. Les fonctions existantes ne sont donc pas « testées » dans V2 à ce stade.

## Pitch Factory : contenu vérifié

`feat/pitch-factory` à `4b4c612` contient `PITCH-INCO-5MIN.md` avec **neuf slides titrées, script oral et minutage total de cinq minutes**, ainsi que `PITCH-FRENCH-TECH-STORYBOARD.md` avec **12 slides / 10 min** et **18 slides / 20 min**. Le prototype reprend les neuf titres, leurs durées et des résumés fidèles des thèmes INCO ; le script complet reste dans le document source. La bibliothèque, les validations et les sources pointent vers les noms de documents réels. Investor, Institutional, Partner et formats oraux courts sont marqués à produire ou confirmer. Le Pitch V3 et le Master Deck ne sont pas présentés comme prêts à projeter. Les dates, versions détaillées et états de validation demandent un manifeste éditorial dans la phase C ; aucune valeur n'est inventée.

## Interactions et limites

Le script CDP local a vérifié **44/44 contrôles** : chargement de route, présence sidebar, navigation par les 13 entrées, quatre onglets Pitch Factory, trois options du filtre Growth, slides précédente/suivante, ouverture du mode présentation, flèche droite, fermeture Échap, démarrage/pause/reset du chronomètre, puis capture des 13 vues. Résultats dans [checks.json](admin-v2-captures/checks.json). Les boutons de filtre changent l'état affiché, sans requête de données. Le mode présentation montre les neuf synopsis du pitch INCO ; la répétition fonctionne localement mais ne stocke ni temps par slide ni résumé persistant. Ce sont des comportements de conception, pas des fonctionnalités de production.

## Exposition et périmètre Git

Le HTML a été déplacé de `public/` vers la racine du worktree, tout en gardant l'URL Vite. `vite.config.js` utilise `publicDir: false` au build et copie explicitement le contenu de `public/` dans `dist` ; le HTML racine secondaire ne fait partie ni de cette copie ni de l'entrée Rollup `index.html`. `firebase.json` publie `dist`. Une recherche ciblée du HTML n'a trouvé ni clé Firebase, ni token, ni mot de passe, ni email, ni montant financier précis. Il contient uniquement des intitulés, synopsis de brouillon et états documentaires. Le prototype reste accessible sur la machine locale tant que le serveur Vite `5190` tourne ; il n'est pas déployé.

Le commit de revue doit inclure uniquement `admin-v2-preview.html`, `ADMIN_V2_CONSOLIDATION.md`, ce rapport et les captures. La modification antérieure de `AdminRealtimeTestPage.jsx` et le `node_modules` non suivi restent hors du commit.
