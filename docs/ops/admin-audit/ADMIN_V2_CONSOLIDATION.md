# Admin V2 — consolidation et direction à valider

**État au 27 novembre 2026.** Cette note et `/admin-v2-preview.html` sont des propositions. Aucun écran Admin existant, source de données ou contrôle de production n'est remplacé.

## 1. État vérifié

- Audit Admin : branche locale `codex/admin-audit-20261125` à `23f4727`, 24 captures desktop dans `/tmp/vuvio-admin-audit-screens`, rapports A01–A14 dans ce dossier. Les corrections locales du laboratoire temps réel retirent son second guard `!user` et remplacent le coût constant `0` par « Not measured ». Le guard parent `AdminRoute` reste dans `App.jsx` pour `/admin/realtime-test` ; les appels Firebase gardent leurs propres contraintes d'authentification.
- Pitch Factory : branche locale `feat/pitch-factory` à `4b4c612`. Les documents de phase 1 et 2 existent dans `docs/pitch-factory/` sur cette branche : inventaire, complétude, contradictions, références, questionnaire, Master Deck, matrice, intégration, pitch INCO, storyboards French Tech, équipe et impact. Ces fichiers ne sont pas encore dans la branche Admin. Aucune référence locale `origin/feat/pitch-factory` n'a été trouvée ; vérifier le serveur avant intégration.
- `dev` local : `957652e` ; référence locale `origin/dev` : `956fe08`. `origin/codex/admin-audit-20261125` pointe sur `23f4727`. Ces références distantes sont celles déjà présentes localement : aucun `fetch` réseau n'a confirmé leur fraîcheur.
- Worktrees concurrents repérés : `Desktop/vuvio` porte Pitch Factory ; `vuvio-dev-synced` porte Market Research ; `vuvio-release-financial` porte le dashboard financier ; plusieurs worktrees d'audit, de réconciliation et de stabilisation sont actifs. Aucun n'a été modifié ou changé de branche.
- Fonctionnement prouvé : les routes et composants compilent dans l'audit initial, 24 vues desktop ont été capturées. Ni données de production, ni autorisations réelles, ni interactions de bout en bout n'ont été validées. Tablette et mobile restent à tester.

## 2. Carte de l'existant

| Route | Rôle réel | Source / dépendance | Statut |
|---|---|---|---|
| `/admin` | Redirection vers Docs | `App.jsx` | Pas de dashboard général |
| `/admin/docs` | Visionneuse Markdown, liens vers autres pages | fichiers indexés | Fonctionnement visuel desktop observé ; liens à tester |
| `/admin/analytics` | Visiteurs, sessions, contenus, lives | `visitorActivity`, `websiteStats`, lives | A01/A03 : périmètres incohérents ; zéros ambigus |
| `/admin/marketing` | Statistiques et outils marketing | lives bornés à 100 | A02/A12 : faux totaux, états vides silencieux |
| `/admin/business` | Prévisionnel | Google Sheets → fonction → cache Firestore | A13 : chargement bloqué hors configuration valide |
| `/admin/investor-crm` | Brief statique | contenu embarqué | A06 : plan présenté comme CRM opérationnel |
| `/admin/realtime-test` | Laboratoire SFU | callable Firebase + média navigateur | A07/A11 : coût fictif et double guard corrigés localement |
| `/internal/streams` | Console de mutation des flux | handlers Firebase | A05 : guard frontend insuffisant ; vérifier serveur |

Sur d'autres branches, Market Research et Creator Pilots existent comme chantiers séparés ; leur état de fusion, leurs dépendances et leurs permissions demandent une revue avant affichage dans V2. Les sections Analytics, Marketing et Business font déjà partie de l'Admin : les réutiliser après correction des contrats de données. La visionneuse Docs reste le point d'accès aux fichiers sources. Les zones à créer sont surtout le pilotage transversal, la gouvernance des décisions et l'expérience de préparation des pitchs.

## 3. Architecture cible et navigation

| Avant | Après, dans le prototype | Règle de regroupement |
|---|---|---|
| `/admin` → Docs | Vue d'ensemble | 5 à 8 KPI seulement après définition fiable ; alertes et décisions |
| Docs relie des pages isolées | Produit & opérations | Utilisateurs, créateurs, lives et roadmap en sous-vues |
| Analytics + Marketing | Analytics & Growth | Filtres communs, acquisition, conversion, rétention |
| Business + brief Investor CRM | Business & Strategy | Prévisionnel, marché, financement, Pitch Factory comme onglets |
| Visionneuse Docs | Knowledge & Documentation | Sources, audits, décisions, hypothèses, archives |
| Labs et Internal Streams dispersés | Technical Operations | Monitoring séparé des outils de mutation |

Le prototype matérialise ces six groupes et treize destinations de navigation. Les sous-sections encore inexistantes restent des blocs de cadrage, pas des pages factices. Desktop : sidebar fixe et contenu dense. Tablette : grille à deux colonnes. Mobile : menu tiroir et cartes sur une colonne. Le mode présentation est montré en plein écran ; une route dédiée sera étudiée lorsqu'un deck réel sera prêt.

## 4. Design system proposé

- Fond midnight `#08121c`, navigation `#0b1925`, surfaces `#101f2b` / `#142634`, lignes `#29404d`, texte `#e9f1f5`, accent cyan `#54d4dc`, alerte ambre `#e9c36d`.
- Typographie système lisible, titres compacts, données alignées ; pas de grands panneaux décoratifs ni de graphique sans question de pilotage.
- Composants communs : shell/sidebar, header et fil d'Ariane, en-tête de page, tabs, cartes KPI avec provenance, tables denses, filtres, badges de statut, états chargement/vide/erreur/indisponible, actions rapides.
- Chaque indicateur expose valeur, unité, période, environnement, source, date de fraîcheur et statut **réel / estimé / prévision / simulé / indisponible**. Un zéro n'est affiché que s'il est observé.
- Le logo existant `public/assets/logo/vuvio-logo.png` est utilisé dans la maquette. Les 24 captures de l'Admin actuel servent de référence de densité et de problèmes de hiérarchie.

## 5. Pitch Factory : architecture de contenu

Le module utilise une bibliothèque de **fiches de contenu de référence** et un manifeste par présentation. Une fiche porte un identifiant stable, sa valeur ou son texte, son statut de preuve, la source, sa date, son responsable, les validations et les decks consommateurs. Les decks sélectionnent ces fiches et ajoutent narration, minutage et notes propres au public. Le Master Deck est la bibliothèque éditoriale, sans générateur PowerPoint automatique.

Manifeste par deck : public, objectif, durée, slides prévues / produites, statut, version, modification, niveau de préparation, informations manquantes, sources et validations. Pitch V3 est une archive source ; Master Deck, INCO 5 min et French Tech 10/20 min sont documentés à différents degrés ; Investor, Institutional et Partner demandent confirmation de leur livrable réel. Prévoir aussi les scripts oraux 30 s, 1, 2 et 3 min. **Documenté** ne signifie pas **présentation prête**.

Préparation : aperçu 16:9, contenu projeté, script, temps cible, sources, hypothèses, commentaires, manques et questions du jury. Présentation : plein écran, navigation clavier, sans Admin. Répétition : chronomètre global et par slide, alertes, résumé comparé à la cible. Validation fondateurs : équipe, impact, marché, traction, financement, business model, juridique, accompagnements, objectifs ; chaque décision indique les decks concernés. Le prototype montre ces emplacements ; il n'enregistre rien.

## 6. Sources de vérité

| Domaine | Source canonique | Consommateurs | Garde-fou |
|---|---|---|---|
| Prévisions financières | Google Sheets existant via fonction/cache | Business Plan, Funding, Pitch | version, sync, hypothèses ; trésorerie réelle distincte |
| Utilisateurs / créateurs / lives | Firebase Auth, Firestore et agrégats validés | Overview, Produit, Analytics, Pitch traction | exclure tests, mocks et démos ; cohorte et période cohérentes |
| Marketing / acquisition | `websiteStats`, `visitorActivity` après A01/A03 | Growth, Overview, Pitch | distinguer erreur de zéro et documenter les filtres |
| Stratégie | documents existants et `docs/pitch-factory` | Strategy, Docs, Pitch | fait, observation, estimation, hypothèse, objectif, manque, obsolète |
| Financement | prévisionnel + validation fondateurs | Funding, Pitch | 75 000 € = hypothèse, jamais besoin validé par défaut |

Pas de copie indépendante du business plan dans Pitch Factory. Les documents Markdown restent des sources éditoriales jusqu'à l'existence d'un modèle de validation partagé.

## 7. Registre priorisé de correction

| Priorité | ID | Nature | Action avant migration |
|---|---|---|---|
| P1 | A01/A03 | Calcul et périmètre | redéfinir entonnoir et filtres sur cohorte comparable |
| P1 | A02/A12 | Donnée et état UI | agréger au-delà de 100, distinguer chargement/erreur/vide |
| P1 | A04/A05 | Permissions | politique unique, tests émulateur et handlers serveur, guard Internal Streams |
| P2 | A13 | Intégration/configuration | timeout, erreur actionnable, test 401/403 Google Sheets |
| P2 | A06/A07 | Sémantique | « Plan CRM investisseurs », coût non mesuré (A07 corrigé localement) |
| P2 | A08/A09/A14 | Navigation/ergonomie | shell commun, langue, retours cohérents après validation V2 |
| P2 | A10/A11 | Test et guard local | runners séparés ; A11 corrigé localement, vérifier navigateur |

Les zéros Analytics sont une **observation visuelle**, pas la preuve d'une absence de trafic. Le blocage Sheets peut être une erreur de configuration ou de permission ; la page doit l'expliquer. Internal Streams redirigeant vers Login doit être testé avec comptes admin et non admin avant attribution d'une cause unique.

## 8. Coordination Git et migration

1. Conserver `codex/admin-audit-20261125` comme branche de conception, sans merge de Pitch Factory. Ne pas suivre `node_modules` (présent localement et non suivi). Isoler les deux corrections Realtime dans un commit distinct après contrôle ciblé.
2. Vérifier les références distantes avec `fetch` lorsque le réseau répond, et faire une revue du diff `feat/pitch-factory` contre `dev` : docs, actifs, éventuels changements applicatifs, conflit de noms et de source.
3. Faire approuver architecture, densité, navigation et mockups. Puis créer le prototype applicatif isolé (Phase C), avec tests desktop/tablette/mobile et interactions.
4. Migrer par lots : exactitude des données ; permissions ; états et provenance ; shell de navigation ; Business/Strategy ; Pitch Factory. Chaque lot a son diff, tests ciblés et revue. Ne pas fusionner les branches ou déployer en production durant cette proposition.
5. En fin de chantier : tests fonctionnels, émulateur des règles, vérification des sources et des KPI, tests navigateur, documentation, puis plan d'intégration vers `dev`. `main` reste intacte.

## Consultation

Avec le serveur Vite local de ce worktree : `http://127.0.0.1:5190/admin-v2-preview.html`. Les vues sont accessibles via le menu et les ancres `#overview`, `#product`, `#users`, `#lives`, `#growth`, `#marketing`, `#strategy`, `#plan`, `#pitch`, `#prepare`, `#rehearsal`, `#knowledge`, `#technical`. Cette page est un HTML statique à la racine du worktree, hors `public/` et `App.jsx`, sans accès Firebase ni mutation. Voir [la revue comparative](ADMIN_V2_REVIEW.md).
