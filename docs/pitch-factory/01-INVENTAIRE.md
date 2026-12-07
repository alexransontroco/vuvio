Status: Current
Créé le : 2026-11-26

# Inventaire complet des ressources existantes

---

## A. Documents stratégiques dans `docs/`

### `docs/strategy/`
| Fichier | Contenu | Statut déclaré |
|---|---|---|
| `VISION_AND_POSITIONING.md` | Vision, positionnement, hypothèses fondatrices, différenciation | Current (23 nov 2026) |
| `PERSONAS_AND_JTBD.md` | 4 personas documentés, JTBD, questions d'entretien | Current (23 nov 2026) |
| `ASSUMPTIONS_AND_VALIDATION.md` | 10 hypothèses H01–H10 avec signaux de test | Current (23 nov 2026) |
| `STRATEGIC_DECISIONS.md` | Registre des décisions et questions ouvertes | Current (23 nov 2026) |

### `docs/business/`
| Fichier | Contenu | Statut déclaré |
|---|---|---|
| `BUSINESS_MODEL.md` | 9 sources de revenus, phases, garde-fous | Current (23 nov 2026) |
| `UNIT_ECONOMICS.md` | Cadre de calcul, formules, scénarios vides | Current (23 nov 2026) |
| `WORKSHOP_BUSINESS_MODEL.md` | Modèle économique workshops | À vérifier |
| `previsionnel-2027-2029.md` | **Pointeur vers Google Sheets uniquement** — pas de données ici | Lien externe |

### `docs/growth/`
| Fichier | Contenu | Statut déclaré |
|---|---|---|
| `GO_TO_MARKET.md` | Problème de démarrage, beachhead, séquence pilote | Current (23 nov 2026) |
| `CREATOR_ACQUISITION.md` | 2 profils, proposition de valeur, protocole | Current (23 nov 2026) |
| `MARKETING_AND_GROWTH.md` | Canaux, AARRR, métriques | Current (23 nov 2026) |

### `docs/analytics/`
| Fichier | Contenu |
|---|---|
| `first-creator-acquisition-mvp.md` | Audit parcours acquisition, limites du tracking `ref` |
| `analytics-architecture.md` | Architecture analytics Firestore |
| `ANALYTICS-STATUS.md` | État des intégrations |
| `data-analytics-audit.md` | Audit données |

### `docs/` (racine)
| Fichier | Contenu |
|---|---|
| `vuvio-complete-overview.md` | Vue d'ensemble produit complète |
| `vuvio-reference-produit-non-technique.md` | Référence produit version non-technique |
| `monetization.md` | Monétisation équipement approfondie |
| `moderation.md` | Modération |

---

## B. Documents business dans `_business/`

| Fichier | Contenu | Statut |
|---|---|---|
| `Vuvio_Document_de_reference_complet.md` | Document de référence complet (vision, produit, model) v1.0 sept 2026 | Référence principale |
| `Vuvio_Inspirations_Strava_Polarsteps.md` | Inspirations produit | Historique |
| `pitchdeck-html/pitch3.html` | **Pitch deck V3 actuel** (10 slides HTML) | Référence pitch |
| `pitchdeck-html/pitch3_export.pdf` | Export PDF V3 | Référence pitch |
| `pitch/Vuvio-dossier(1).html` | Dossier de présentation EN + FR | Dossier |
| `pitch/Vuvio-dossier-EN.html` | Version anglaise | Dossier |
| `pitch/pitch4.pdf` | Version expérimentale | Archive |

---

## C. Archives dans `_archive/old-pitches/`

| Fichier | Époque estimée |
|---|---|
| `vuvio_pitchdeck_parisandco.html` | Paris&Co — version ancienne |
| `vuvio_pitchdeck_parisandco_v3_full.html` | Paris&Co V3 full |
| `vuvio_pitchdeck_style_reference.html` | Référence de style |
| `Vuvio-dossier(1).html` + PDF | Dossier ancienne version |
| `Vuvio · Dossier de présentation.pdf` (×3 versions) | PDF dossiers |
| `Vuvio — Pitch Investisseurs 2026.pdf` | Pitch investisseurs |
| `Vuvio- Pitch Deck - Alexandre Ranson.pdf` | Pitch perso AR |
| `01-VUVIO.pptx` | PowerPoint original |

---

## D. Agents stratégiques dans `agents/`

| Fichier | Contenu | Note |
|---|---|---|
| `MARKETS_OVERVIEW.md` | Dashboard marchés EU (FR/ES/DE/IT) avec chiffres | ⚠️ Sources non vérifiables — traiter comme ESTIMATE |
| `markets/france.md` | Analyse marché France | ⚠️ ESTIMATE |
| `markets/espagne.md` | Analyse marché Espagne | ⚠️ ESTIMATE |
| `markets/allemagne.md` | Analyse marché Allemagne | ⚠️ ESTIMATE |
| `markets/italie.md` | Analyse marché Italie | ⚠️ ESTIMATE |
| `market-research.md` | Agent d'analyse marché | Outil |
| `market-research-lite.md` | Version allégée | Outil |
| `product-strategy.md` | Agent stratégie produit | Outil |
| `bootstrap-zero-budget.md` | Stratégie bootstrap | Outil |
| `creator-prospection-lite.md` | Prospection créateurs | Outil |

---

## E. Sections Admin existantes (code `src/routes/`)

| Route | Composant | Contenu |
|---|---|---|
| `/admin` | `AdminBusinessPage.jsx` | Dashboard Google Sheets financier (CA, résultat net, MAU) |
| `/admin/creator-pilots` | `AdminCreatorPilotsPage.jsx` | Gestion des créateurs pilotes (Firestore `pilots`) |
| `/admin/docs` | `AdminDocsPage.jsx` | Navigateur documentation |
| `/admin/investor-crm` | `AdminInvestorCrmPage.jsx` | CRM investisseurs HEC (~190 profils) |
| `/admin/marketing` | `AdminMarketingPage.jsx` | Outils marketing |

---

## F. Données réelles accessibles (Firebase)

| Source | Données disponibles | Limite |
|---|---|---|
| `AnalyticsPage.jsx` | Visiteurs uniques, nouveaux/récurrents, sessions, inscriptions, conversion, vues | Métriques de site — pas de ventilation par créateur |
| `AdminBusinessPage.jsx` | Données Google Sheets (CA, résultat, MAU si remplis) | Dépend du remplissage du classeur |
| `AdminCreatorPilotsPage.jsx` | Collection `pilots` Firestore | Pilotes enregistrés par l'admin |
| `AdminInvestorCrmPage.jsx` | CRM HEC (~190 profils) | Prospect non confirmé comme BA |

---

## G. Prévisionnel financier

| Source | État |
|---|---|
| Google Sheets (lié depuis Admin) | Accès restreint — non accessible dans ce contexte |
| `docs/business/previsionnel-2027-2029.md` | Pointeur uniquement — aucune donnée ici |
| Pitch deck V3 (pitch3.html) | Mentionne 75 000 € avec répartition — source principale |

---

## H. Documents MVP/produit

| Fichier | Contenu |
|---|---|
| `docs/MVP_READINESS.md` | Critères de readiness MVP |
| `DEPLOYMENT_READINESS.md` | Critères de déploiement |
| `ADMIN.md` | Tableau des features en prod (état oct 2026) |
| `CHANGELOG.md` | Historique des sessions de travail |
| `journal.architecture.md` | Journal architectural |

---

## I. Documents relatifs aux accompagnements

| Accompagnement | Document trouvé | Statut |
|---|---|---|
| Builder Factory | Aucun document dédié trouvé | MISSING |
| La Prépa — French Tech Grand Paris | Aucun document dédié trouvé | MISSING |
| INCO Émergence | Aucun document dédié trouvé | MISSING |
| HEC Business Angels | `AdminInvestorCrmPage.jsx` (CRM) | Prospect |

---

## J. Design et identité visuelle

| Élément | Localisation |
|---|---|
| Design system | `_design/` (maquettes HTML) |
| Logo | `public/assets/logo/` |
| Couleurs (midnight blue, cyan) | CSS globaux + `_design/` |
| Captures produit | `_media/screenshots-root/` |
| Mockups desktop | `_design/_design-mockups/` |
| Photos fondateurs | ⚠️ Non trouvées dans le repo |

---

## Résumé de l'inventaire

- **Documents stratégiques datés et marqués "Current"** : 11 fichiers (tous du 23 nov 2026)
- **Pitch decks actifs** : V3 HTML + PDF (pitch3)
- **Archives pitch** : ~8 fichiers anciens à conserver
- **Données financières accessibles** : Google Sheets (accès restreint) + enveloppe 75k€ dans pitch3
- **Données de traction réelles** : via Firebase Analytics (non exportées ici)
- **Lacunes critiques** : biographies fondateurs, chiffres de traction réels, documents INCO/French Tech/Builder Factory, prévisionnel détaillé
