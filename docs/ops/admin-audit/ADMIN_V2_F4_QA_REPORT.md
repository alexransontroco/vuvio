# Admin V2 — recette F4

## Reprise après le commit 8068e42

La session Chrome authentifiée sur `localhost:5191` est de nouveau accessible via DevTools 9222. Le contrôleur a été rattaché à un onglet Admin V2 existant, sans lecture des cookies, identifiants ou jetons. Vite répond sur 5191. Le bilan initial ci-dessous décrit la première recette avant authentification et reste conservé comme historique.

Résultats rapportés lors de la session interrompue, à consolider par les nouveaux contrôles F4 : authentification Google, Overview, huit onglets Analytics, filtres de période et d'environnement, période personnalisée, recherches Utilisateurs et Créateurs, navigation UID Utilisateurs–Créateurs–Lives, 42 documents Lives, 61 profils Modération, 4 inscriptions Waitlist, Acquisition et CRM investisseurs avec persistance locale. Le correctif d'index Analytics est dans `8068e42`. Les modules encore non vérifiés gardent le statut NOT TESTED jusqu'à une interaction Chrome réelle.

| Contrôle repris | Observé | Statut |
|---|---|---|
| Session Admin V2 existante | Onglet Produit sans écran de connexion, DOM métier présent | PASS |
| User Analytics · Overview | 64 comptes Firestore ; après chargement Analytics, 23 UID avec événement sur 30 jours et 4 créateurs identifiables. Le zéro affiché transitoirement avant chargement a été corrigé dans b186e4e | PASS |
| User Analytics · onglets | Six onglets exercés par ChromeDriver attaché ; contenus spécifiques rendus | PASS |
| User Analytics · clic graphique | Clic sur le pays France : annuaire filtré à un compte et action Effacer le filtre affichée | PASS |
| websiteStats · historique au-delà de 1 200 documents | Fixture mémoire de 1 203 documents : deux pages lues, 1 203 résultats, aucun plafond global ; lecture réelle Chrome sans index | PASS |
| Captures User Analytics et Infrastructure | ChromeDriver attaché au Chrome existant a produit les deux PNG ; CDP seul expirait | PASS |
| Knowledge Hub · Stratégie · Marché, sélection et provenance | Dans Chrome, 22, 13 et 4 fiches ; dernière fiche sélectionnée, titre de détail et lien Documents présents dans chaque module | PASS |
| Recherche et état vide des registres | Knowledge Hub, Stratégie, Marché, Décisions et Hypothèses : filtre sans résultat, message vide puis liste restaurée ; événement input DOM utilisé après échec de send_keys dans ChromeDriver attaché | PASS |
| Décisions · Hypothèses · Audits, reprise complémentaire | Le premier passage ChromeDriver a expiré ; second passage par navigation interne : filtres Décisions/Hypothèses et recherche Audits avec état vide vérifiés | PASS |
| Vitest ciblé traction | Exécutable absent du node_modules existant | BLOCKED |
| Infrastructure · catalogue | 15 services et liens techniques rendus dans Chrome authentifié | PASS |
| Infrastructure · vérification globale | Firestore, route API Functions et Waitlist ont répondu ; les autres services sont restés Not checked | PASS |
| Product Center · cartes et fiche | 20 cartes rendues ; Globe ouvre sa fiche ; filtre « Avec capture » réduit à 6 cartes ; état « Current index » lu dans docs/globe/README.md et explicitement séparé du statut de déploiement | PASS |
| Documents · navigation et filtres | 13 catégories, 107 documents courants ; Produit et UX affiche 14 références, filtre « Références actuelles » en conserve 1 | PASS |
| Documents · favoris et lecture | Ajout puis retrait d'un favori local, mode lecture réduit la liste ; recharge après ajout lente puis rétablie | PASS |
| Connections · types de dépendances | 45 lignes de dépendances et indicateurs rendues ; types de connexion distincts et sources chargées sur demande | PASS |
| Connections · Export JSON | Action déclenchée dans Chrome ; nom JSON daté vérifié sans téléchargement ni lecture du contenu sensible | PASS |
| Connections · sept sources | Après clic explicite : visitorActivity, websiteStats, analyticsEvents, users, Waitlist et Markdown connectés ; cache financier affiché stale | PASS |
| Business Plan ↔ Financement ↔ Overview | Résultat net 2027 −40 093,33, trésorerie −32 760,00 et besoin additionnel 32 760,00 identiques dans les trois vues, cache Google Sheets | PASS |
| Roadmap · Expérimentations | 6 lots et 10 hypothèses rendus ; statut Roadmap changé localement, conservé après recharge, puis donnée locale initiale restaurée | PASS |
| Knowledge Hub · Stratégie · Marché · Décisions · Hypothèses | Respectivement 22, 13, 4, 1 et 1 fiches ; recherche, état vide et retour liste vérifiés ; édition locale non exercée | PASS |
| Audits | Recherche d’un terme absent : état vide observé dans Chrome après navigation interne | PASS |
| Diagnostics · contrôles individuels | 15 services ; Firestore Operational après lecture de 44 activeLives ; Waitlist Unavailable après timeout ; 13 services Not checked. Le panneau affiche la dernière erreur. | PASS |
| Waitlist · disponibilité au dernier contrôle | La lecture Admin a dépassé son délai sur Diagnostics, malgré un contrôle global antérieur réussi ; incident ponctuel non résolu ni répété | FAIL |
| System Health · historique des services | Aucun historique de monitoring disponible dans la page ; parcours non vérifiable | NOT TESTED |
| Product Center mobile | Viewport 390 px, largeur de document 390 px, 20 cartes et menu mobile ouvrable | PASS |
| websiteStats · échec puis correction | Première pagination décroissante rejetée par Firestore (index requis) ; remplacée par pagination implicite croissante, lecture réelle rétablie | PASS |
| Produit → Documents | Clic de la fiche Globe vers docs/globe/README.md ; lecteur ouvert sur « Globe Docs » | PASS |
| Documents · état vide | Filtre Favoris sans document : zéro carte et message explicite dans le lecteur | PASS |
| Console et réseau Chrome | Premier contrôle ponctuel : 0 entrée SEVERE/WARNING, 249 réponses connues sans HTTP ≥400. Reprise : 1 erreur console Firestore Listen observée après un délai réseau ; aucun défaut applicatif établi | NOT TESTED |
| Build de production | Node 20.20.2 ; 2 939 modules transformés ; commande terminée avec code 0 en 7 min 33 s | PASS |

### Captures F4

- [Utilisateurs — Overview](f4-screenshots/users-overview-f4.png) et [après chargement corrigé](f4-screenshots/users-overview-loading-fixed.png)
- [Infrastructure — services](f4-screenshots/infrastructure-f4.png) et [Diagnostics — timeout Waitlist](f4-screenshots/diagnostics-waitlist-timeout.png)
- [Product Center — desktop](f4-screenshots/product-center-f4.png), [source Globe](f4-screenshots/product-center-source-evidence.png) et [mobile 390 px](f4-screenshots/product-center-mobile-f4.png)
- [Documents — bibliothèque](f4-screenshots/documents-library-f4.png)
- [Connections — carte](f4-screenshots/connections-f4.png) et [sept sources chargées](f4-screenshots/connections-loaded-f4.png)
- [Analytics après correction d'index](f4-screenshots/analytics-fixed.png) et [Overview authentifié](f4-screenshots/overview-authenticated.png) de la session précédente.

Le build émet des avertissements non bloquants sur deux chemins d'image non résolus à la compilation et sur plusieurs chunks de plus de 500 kB. Ces points ne sont pas attribués aux changements F4 sans analyse supplémentaire.

Date : 6 décembre 2026  
Worktree : `~/Desktop/vuvio-admin-v2`  
Branche : `feat/admin-v2-phase-c`  
Service demandé : launchctl `com.vuvio.admin-v2.5191`, Node 20.20.2

## Matrice F4 actuelle

Les contrôles marqués « session précédente » reprennent le résultat transmis à la reprise du chantier. Un PASS de navigation/recherche ne valide pas les écritures locales des registres, qui n’ont pas été exercées pour préserver les brouillons. Les autres verdicts reposent sur les interactions Chrome effectuées dans cette session. La matrice historique plus bas décrit uniquement la première recette sans authentification.

| Module ou parcours | Preuve principale | Statut |
|---|---|---|
| Auth Google et protection Admin | Session précédente ; session Admin existante réutilisée | PASS |
| Overview | Chrome ; chiffres financiers comparés à Business et Financement | PASS |
| Analytics, huit onglets, périodes et environnements | Session précédente ; websiteStats relu après correction | PASS |
| Utilisateurs | Six onglets, 64 comptes ; après chargement, 23 UID actifs et 4 créateurs ; clic géographique filtrant l’annuaire ; états de chargement et d’échec distincts | PASS |
| Créateurs | Recherche et filtres, navigation UID, session précédente | PASS |
| Lives | 42 documents historiques et navigation UID, session précédente | PASS |
| Modération | 61 profils, session précédente | PASS |
| Waitlist | 4 inscriptions, session précédente | PASS |
| Acquisition | Parcours Analytics Acquisition, session précédente ; lien depuis Utilisateurs | PASS |
| Business Plan et Financement | Cache Google Sheets lu sans sync ; trois montants 2027 identiques à Overview | PASS |
| Investisseurs | Création, modification, historique et persistance locale, session précédente | PASS |
| Roadmap | Six lots, statut local conservé après recharge puis état initial restauré | PASS |
| Expérimentations | Dix hypothèses et champs de suivi rendus | PASS |
| Knowledge Hub | 22 fiches ; sélection, lien documentaire et recherche avec état vide vérifiés ; édition locale non exercée | PASS |
| Stratégie et Étude de marché | 13 et 4 fiches ; sélection, lien documentaire et recherche avec état vide vérifiés ; édition locale non exercée | PASS |
| Décisions et Hypothèses | Une fiche par registre ; recherche avec état vide puis restauration de liste vérifiée ; édition locale non exercée | PASS |
| Produit | 20 cartes, fiche Globe, filtre à 6 captures, viewport mobile 390 px | PASS |
| Documents | 13 catégories, recherche et statut, favoris, lecture et état vide ; lien Globe ouvert depuis Produit | PASS |
| Audits | Bibliothèque ouverte ; recherche absente puis état vide vérifiés ; lecture détaillée couverte par Documents | PASS |
| Connections et Export JSON | Sept sources après demande, dépendances typées ; export intercepté sans lire le contenu | PASS |
| Infrastructure | 15 services, contrôles globaux en lecture seule et statuts explicites | PASS |
| System Health et Diagnostics | 15 services ; Firestore et Waitlist vérifiés individuellement dans Diagnostics, dont timeout Waitlist affiché ; historique non disponible | PASS |
| Waitlist · disponibilité lors de la reprise | Contrôle individuel Diagnostics en timeout ; contrôle global antérieur réussi | FAIL |
| Internal Streams et Realtime Test | Pages ouvertes dans Chrome (13 contrôles Internal Streams ; titre SFU affiché), aucune session/caméra lancée | NOT TESTED |
| Pitch Factory | Chantier laissé en pause selon la consigne | NOT TESTED |
| Creator Pilots | Chantier indépendant, non modifié | NOT TESTED |
| Vitest | Exécutable absent du node_modules existant | BLOCKED |

## Résultat exécutif initial — historique

La recette fonctionnelle authentifiée est **bloquée** : aucun profil Firebase Admin n'a été utilisé ni fourni, conformément à la consigne de ne pas récupérer ou contourner une session. Chrome headless, lancé dans un profil temporaire neuf, atteint l'écran de connexion Admin après la restauration Firebase. Aucune page métier ni aucune donnée réelle n'a donc été manipulée.

La première capture à 2 secondes montre l'état avant la fin de la restauration de session. Après 12 secondes, le formulaire de connexion était visible. Le test Chrome a aussi validé une page statique de contrôle. Aucun test de production n'a écrit dans Firebase ou Google Sheets.

| Indicateur | Résultat |
|---|---:|
| Contrôles exécutés avec verdict | 5 PASS, 0 FAIL |
| Modules fonctionnels demandés | 29 BLOCKED faute de session Admin |
| Modules atteints après authentification | 0 |
| Écritures de recette dans Firebase / Sheets | 0 |

Le contrôle des modules est bloqué, pas réussi par HTTP 200. Le runner Vitest n'est pas installé dans le `node_modules` partagé (`vitest: command not found`) ; aucun paquet n'a été installé.

## Contrôles exécutés lors de la recette initiale — historique

| Contrôle | Attendu | Observé | Statut |
|---|---|---|---|
| Selenium + ChromeDriver en cache, page `data:` statique | Le navigateur peut naviguer et lire le DOM | Texte `smoke` lu depuis le DOM | PASS — contrôle du harnais seulement |
| Accès `/admin-v2/overview` sans session | Contenu Admin protégé par une invite de connexion | Après restauration Firebase, formulaire « Connexion Admin V2 » et boutons Google/email ; aucun contenu métier | PASS — refus d'accès métier vérifié |
| Projection de migration locale, fixture mémoire | Quatre types, IDs stables, champs autorisés seulement, aucune clé d'auth | 4 enregistrements projetés ; champs `token`, inconnus et clé d'auth absents | PASS — aucun stockage réel lu |
| TypeScript ciblé du handler partagé non routé | Handler compilable | `tsc --noEmit` ciblé avec dépendances Functions déjà présentes dans le dépôt principal | PASS |
| Écriture partagée par Emulator | Création, conflit de version, historique, autorisation | Aucun endpoint routé, aucun émulateur configuré dans ce worktree | BLOCKED |
| Test unitaire Vitest | Tests existants Admin V2, accès et services | La commande échoue avant tests : exécutable Vitest absent du lien `node_modules` vers le dépôt principal | BLOCKED |

### Dernière vérification locale du serveur

Après la première recette, le PID Vite lancé par launchd acceptait la connexion TCP mais ne répondait plus aux requêtes HTTP. Le lanceur utilise maintenant le cache Vite dédié `.vite-cache-admin-v2-recovery`, distinct du cache précédent qui a été conservé. Après son préchauffage, launchd est resté actif et `GET http://localhost:5191/admin-v2/overview` a répondu HTTP 200 en 0,32 s. Un contrôle Chrome headless dans un profil temporaire isolé a affiché l'invite « Connexion Admin V2 » après restauration Firebase, sans erreur JavaScript console. Cette réponse HTTP prouve seulement que Vite sert l'application; le parcours métier reste bloqué sans session Admin autorisée.

`functions/src/admin/adminWorkspaceHandlers.ts` n'est pas importé par `functions/src/index.ts`. Les règles Firestore ne déclarent pas `adminWorkspaceRecords`; aucune route ou règle de partage n'a été activée. La revue QA déléguée confirme le contrôle du claim dédié, la liste blanche de champs et le contrôle transactionnel `expectedVersion`; la validation par Emulator reste à faire.

## Matrice fonctionnelle initiale — historique

Les URL sont des routes Admin protégées. « Observé » signifie ici que le parcours n'a pas été rendu avec une identité Admin; les sources ci-dessous sont celles déclarées par les adaptateurs et composants du worktree, pas des lectures vérifiées pendant cette recette.

| Module · URL | Fonctions attendues | Sources prévues | Observé | Statut | Commit associé |
|---|---|---|---|---|---|
| Pilotage · `/admin-v2/overview` | Indicateurs, actualisation, navigation | `visitorActivity`, `websiteStats`, `analyticsEvents`, `users`, Waitlist, cache financier | Écran de connexion seulement; aucune cohérence intermodule vérifiable | BLOCKED | `4faabd1`, `f2e8d78` |
| Produit · `/admin-v2/product` | Consulter les références produit | Markdown `docs/products/README.md` | Route maintenant reliée au navigateur Markdown; rendu authentifié non vérifié | BLOCKED | `2cfcff3` |
| Utilisateurs · `/admin-v2/users` | Recherche, filtres, fiche, liens UID | Firestore `users` | Non atteint | BLOCKED | `4faabd1`, `3af8c86` |
| Créateurs · `/admin-v2/creators` | Statistiques, profil, liens UID | `creatorStats` + `users` | Non atteint | BLOCKED | `2883a40`, `3af8c86` |
| Lives · `/admin-v2/lives` | Directs, documents historiques disponibles, filtres | Firestore `activeLives` | Non atteint | BLOCKED | `0f0ef25`, `3af8c86` |
| Modération · `/admin-v2/moderation` | Panneau et profils modérés | panneau Admin existant, profils `users` | Non atteint | BLOCKED | `4aa00cf`, `8ad3002` |
| Roadmap · `/admin-v2/roadmap` | Lots documentés et suivi | Markdown roadmap + stockage local | Non atteint; aucune donnée de test créée | BLOCKED | `af8e86d`, `3c0100c` |
| Expérimentations · `/admin-v2/experiments` | Hypothèses sourcées et suivi | Markdown hypothèses + stockage local | Non atteint; aucune donnée de test créée | BLOCKED | `72fe301` |
| Analytics · `/admin-v2/analytics` | Onglets, périodes, environnements, séries et géographie | `visitorActivity`, `websiteStats`, `analyticsEvents` | Non atteint; aucune lecture Firestore authentifiée | BLOCKED | `3eed71c` |
| Marketing / Waitlist · `/admin-v2/marketing` | Waitlist et lien acquisition | API Waitlist existante | Non atteint; API non appelée | BLOCKED | `f2d8b98` |
| Acquisition · `/admin-v2/acquisition` | Canaux et campagnes mesurées | `analyticsEvents`, `visitorActivity`, `websiteStats` | Non atteint | BLOCKED | `3eed71c` |
| Stratégie · `/admin-v2/strategy` | Fiches stratégiques sourcées | Markdown stratégie | Non atteint | BLOCKED | `7947a32`, `f2e8d78` |
| Étude de marché · `/admin-v2/market` | Personas, JTBD, limites de l'étude | Markdown stratégie et marché | Non atteint | BLOCKED | `7947a32`, `f2e8d78` |
| Business Plan · `/admin-v2/business` | Sync, graphiques, trésorerie et coûts | Google Sheets via `adminFinancialData/forecast` | Aucune synchronisation lancée; cache non lu en raison de l'absence de session | BLOCKED | `0bbf910` |
| Investisseurs · `/admin-v2/investors` | CRM, historique, notes et prochaine action | stockage local navigateur | Non atteint; aucune fiche de test créée | BLOCKED | `0c404f7` |
| Financement · `/admin-v2/funding` | Prévisions et liens aux démarches | cache financier, documents et CRM | Non atteint | BLOCKED | `b99d460` |
| Knowledge Hub · `/admin-v2/knowledge` | Édition, versions, validation et provenance | Markdown + stockage local | Non atteint; pas d'édition ni d'export effectués | BLOCKED | `7947a32`, `f2e8d78` |
| Connections · `/admin-v2/connections` | Sources, champs, consommateurs, inventaire/export local | cinq adaptateurs Analytics/Waitlist, cache Sheets, Markdown et clés locales | Non atteint; aucune clé locale de profil utilisateur lue | BLOCKED | `5c80a06`, `ef4c520`, `3dc358e` |
| Documents · `/admin-v2/documents` | Recherche, catégories, lecture et provenance | Markdown du dépôt | Non atteint | BLOCKED | `68585a0` |
| Audits · `/admin-v2/audits` | Consulter les audits existants | Markdown `docs/ops/admin-audit/ADMIN_AUDIT.md` | Route maintenant reliée au navigateur Markdown; rendu authentifié non vérifié | BLOCKED | `2cfcff3` |
| Décisions · `/admin-v2/decisions` | Registre et sources | Markdown stratégie + copie locale Knowledge Hub | Non atteint | BLOCKED | `7947a32`, `f2e8d78` |
| Hypothèses · `/admin-v2/hypotheses` | Registre et lien Expérimentations | Markdown hypothèses + copie locale Knowledge Hub | Non atteint | BLOCKED | `7947a32`, `f2e8d78` |
| Infrastructure · `/admin-v2/infrastructure` | Contrôles Firestore/API à la demande | `activeLives`, API `/streams/live` | Non atteint; aucun appel backend de recette | BLOCKED | `410a5d2` |
| Internal Streams · `/admin-v2/streams` | Outil interne streaming | API Streaming existante | Non atteint | BLOCKED | fonctionnalité existante, réutilisée par route |
| Realtime Test · `/admin-v2/realtime` | Diagnostic temps réel existant | API et APIs média navigateur | Non atteint; caméra et réseau non sollicités | BLOCKED | fonctionnalité existante, réutilisée par route |
| System Health · `/admin-v2/health` | Contrôles disponibles | Firestore/API en lecture seule | Non atteint | BLOCKED | `410a5d2` |
| Diagnostics · `/admin-v2/diagnostics` | Contrôles disponibles | Firestore/API en lecture seule | Non atteint | BLOCKED | `410a5d2` |
| Pitch Factory · `/admin-v2/pitch` | Non-régression uniquement | fichiers de présentations et copies locales | Hors du périmètre fonctionnel faute de session; aucun brouillon ouvert/modifié | BLOCKED | `cf1e3c8` |
| Éditeur INCO · `/admin-v2/pitch/inco/edit` | Non-régression uniquement | données Pitch Factory et stockage local | Aucun brouillon ouvert/modifié | BLOCKED | `cf1e3c8` |

Creator Pilots est resté hors périmètre : aucun fichier, branche, backend ou déploiement n'a été touché.

## Connexions fonctionnelles initiales — historique

Aucune connexion de données n'a pu être exercée avec un compte Admin. En particulier, les rapprochements `user.uid → creatorStats → activeLives`, les mêmes périodes Analytics/Overview, le cache commun Business Plan/Financement/Overview et les passages CRM/Knowledge Hub restent à vérifier dans Chrome authentifié. Le fait que les routes existent ou que Vite transforme leurs modules ne compte pas comme preuve fonctionnelle.

## Sécurité et non-régression initiales — historique

- L'écran Admin non authentifié a été observé sans contenu métier; les tests unitaires source couvrent aussi le cas Admin autorisé et le compte non Admin, mais ils n'ont pas tourné faute de Vitest.
- Aucun token, secret ou identifiant n'a été lu. Les profils Chrome de recette étaient isolés et sans compte connecté.
- Les clés de test CRM, Roadmap, Expérimentations et Knowledge Hub n'ont pas été écrites; aucune suppression locale n'était nécessaire.
- Le classeur Google Sheets n'a pas été consulté ni modifié pendant cette recette.
- Les sept sources ne sont pas revalidées dans F4 faute de session authentifiée.
- Pitch Factory et Creator Pilots n'ont pas été modifiés.
- Le service launchctl utilise Node 20.20.2 et le cache Vite isolé de récupération. Il a répondu HTTP 200 et le contrôle Chrome non authentifié a affiché l'écran de connexion; aucune erreur JavaScript console n'a été relevée. Le cache antérieur a été conservé. Aucun autre serveur n'a été arrêté.

## Captures initiales — historique

- [Vue Overview pendant les deux premières secondes de restauration Firebase](f4-screenshots/admin-auth-initial-load-2s.png). Après 12 secondes, une autre instance du même parcours rendait le formulaire Admin; cette image initiale ne représente pas l'état stabilisé.
- [Écran de connexion stabilisé dans le contrôle final Chrome](f4-screenshots/admin-auth-stabilized-unauthenticated.png).
- Les pages métier authentifiées n'ont pas pu être capturées sans contourner l'authentification.

## Corrections locales initiales — historique

- Commit `2cfcff3` : Produit et Audits réutilisent maintenant la visionneuse Markdown existante et s'ouvrent sur leurs documents canoniques au lieu de retomber sur le placeholder générique.
- Vérification légère après correction : modules `AdminDocsPage.jsx` et `AdminV2Page.jsx` transformés par Vite, HTTP 200; pas de test visuel possible sans session Admin.
- Commit `358151f` : le lanceur launchd utilise un cache Vite de récupération isolé; HTTP et Chrome confirment le service local stabilisé et l'écran de protection Admin.

## Conditions de clôture de la recette initiale — historique

Pour passer les 29 sous-cas bloqués : fournir une fenêtre de Chrome Admin déjà authentifiée sur `localhost:5191` ou une configuration Emulator isolée autorisée. Vitest doit être présent dans les dépendances disponibles pour exécuter les suites existantes. La validation du partage Firestore exige ensuite un Emulator et des comptes/claims de test dédiés; aucune route de production ne doit être activée dans cette recette.
