Status: Current
Créé le : 2026-11-26

# Cartographie des sources de référence

Cette cartographie définit quelle source fait autorité pour chaque type d'information.
En cas de conflit, la source de référence désignée prévaut.

---

## Principe

> Une seule source de vérité par domaine. Mettre à jour la source de référence — pas les copies.

---

## Sources de référence stratégiques

| Domaine | Source de référence | Localisation | Format |
|---|---|---|---|
| Vision & positionnement | `VISION_AND_POSITIONING.md` | `docs/strategy/` | Markdown |
| Personas & JTBD | `PERSONAS_AND_JTBD.md` | `docs/strategy/` | Markdown |
| Hypothèses & validation | `ASSUMPTIONS_AND_VALIDATION.md` | `docs/strategy/` | Markdown |
| Décisions stratégiques | `STRATEGIC_DECISIONS.md` | `docs/strategy/` | Markdown |
| Business model | `BUSINESS_MODEL.md` | `docs/business/` | Markdown |
| Unit economics | `UNIT_ECONOMICS.md` | `docs/business/` | Markdown |
| Workshops (business) | `WORKSHOP_BUSINESS_MODEL.md` | `docs/business/` | Markdown |
| Go-to-market | `GO_TO_MARKET.md` | `docs/growth/` | Markdown |
| Acquisition créateurs | `CREATOR_ACQUISITION.md` | `docs/growth/` | Markdown |
| Marketing & growth | `MARKETING_AND_GROWTH.md` | `docs/growth/` | Markdown |
| Monétisation équipement | `monetization.md` | `docs/` | Markdown |

---

## Sources de référence produit

| Domaine | Source de référence | Localisation | Format |
|---|---|---|---|
| Vue d'ensemble produit (exhaustive) | `Vuvio_Document_de_reference_complet.md` | `_business/` | Markdown |
| Vue d'ensemble produit (courte) | `vuvio-complete-overview.md` | `docs/` | Markdown |
| Référence produit non-technique | `vuvio-reference-produit-non-technique.md` | `docs/` | Markdown |
| État des features en prod | `ADMIN.md` | Racine | Markdown |
| Statut analytics | `first-creator-acquisition-mvp.md` | `docs/analytics/` | Markdown |
| Architecture streaming | `docs/streaming/README.md` | `docs/streaming/` | Markdown |

---

## Sources de référence financières

| Domaine | Source de référence | Localisation | Format | Note |
|---|---|---|---|---|
| Prévisionnel détaillé | Google Sheets (lié depuis Admin) | Externe | Tableur | ⚠️ Accès restreint |
| Enveloppe demandée (75k€) | `pitch3.html` | `_business/pitchdeck-html/` | HTML | Seule source actuelle |
| Coûts techniques (cadre) | `UNIT_ECONOMICS.md` | `docs/business/` | Markdown | Cadre vide à remplir |

---

## Sources de référence pitch

| Document | Source de référence | Localisation | Statut |
|---|---|---|---|
| Pitch deck actuel (V3) | `pitch3.html` | `_business/pitchdeck-html/` | Référence |
| Export PDF V3 | `pitch3_export.pdf` | `_business/pitchdeck-html/` | Référence |
| Dossier de présentation FR | `Vuvio-dossier(1).html` | `_business/pitch/` | Référence |
| Dossier de présentation EN | `Vuvio-dossier-EN.html` | `_business/pitch/` | Référence |
| Archives anciennes pitchs | `_archive/old-pitches/` | `_archive/` | Archive — ne pas modifier |

---

## Sources de référence données réelles

| Donnée | Source | Accès | Note |
|---|---|---|---|
| Métriques site (visiteurs, sessions) | Firebase Analytics via `AnalyticsPage.jsx` | Admin connecté | Temps réel |
| Utilisateurs actifs (MAU) | Google Sheets via `AdminBusinessPage.jsx` | Admin connecté | Si rempli |
| Créateurs pilotes | Firestore `pilots` via `AdminCreatorPilotsPage.jsx` | Admin connecté | Statuts par pilote |
| CRM investisseurs | `AdminInvestorCrmPage.jsx` | Admin connecté | HEC ~190 profils |

---

## Sources à NE PAS utiliser sans vérification

| Source | Problème |
|---|---|
| `agents/MARKETS_OVERVIEW.md` | Chiffres sans sources vérifiables (TAM €18-22M France sans URL ni méthode) |
| `agents/markets/france.md` | Idem |
| `agents/markets/espagne.md` | Idem |
| `agents/markets/allemagne.md` | Idem |
| `agents/markets/italie.md` | Idem |

Ces fichiers sont des **outils de réflexion** générés par des agents IA, pas des études de marché sourcées. Leurs chiffres ne peuvent pas être cités devant un jury ou investisseur sans vérification sur des sources primaires.

---

## Sources à créer (manquantes)

| Domaine | Fichier à créer | Contenu |
|---|---|---|
| Biographies fondateurs | `docs/pitch-factory/EQUIPE.md` | AR + CR — parcours, compétences, rôles |
| Analyse concurrentielle | `docs/strategy/COMPETITIVE_ANALYSIS.md` | Tableau multicritères |
| Impact social & ODD | `docs/pitch-factory/IMPACT-SOCIAL.md` | Théorie du changement, ODD, indicateurs |
| Données de traction réelles | `docs/pitch-factory/TRACTION-REELLE.md` | Export métriques Firebase à date |
| Marché (bottom-up) | `docs/strategy/MARKET_SIZING.md` | TAM/SAM/SOM avec sources vérifiables |
| Statut accompagnements | `docs/pitch-factory/ACCOMPAGNEMENTS.md` | Builder Factory, French Tech, INCO |
| Financement détaillé | `docs/pitch-factory/FINANCEMENT.md` | Détail 75k€, apports, sources |

---

## Registre des données avec statut

Convention à appliquer dans tous les documents :

| Tag | Signification |
|---|---|
| `[VERIFIED]` | Fait vérifié avec source et date |
| `[OBSERVED]` | Résultat réellement observé (mesure réelle) |
| `[ESTIMATE]` | Estimation avec méthode et hypothèses |
| `[HYPOTHESIS]` | Hypothèse à tester |
| `[TARGET]` | Objectif |
| `[PLANNED]` | Élément planifié |
| `[MISSING]` | Information manquante |
| `[OUTDATED]` | Information obsolète |

Exemple d'usage :
> « 15 à 20 créateurs pilotes [TARGET] — actuellement N créateurs actifs [OBSERVED, source: Firestore pilots, 2026-11-26] »
