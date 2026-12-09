Status: Current
Créé le : 2026-12-08
Session : Phase 1 (audit repo) + Phase 2 (comparaison PDF) complètes

# Master Dossier V2 — Audit complet

Synthèse de l'audit réalisé le 2026-12-08. Base pour toutes les décisions de contenu du Master Dossier.

---

## Labels de fiabilité utilisés dans ce projet

| Label | Signification |
|---|---|
| **VERIFIED** | Informations confirmées par une source externe publiée, citée avec URL/date |
| **LIVE** | En production sur vuvio.app, observable maintenant |
| **DEVELOPMENT** | En développement, code existant, pas encore public |
| **EXPERIMENTAL** | Prototype interne, non destiné à la production |
| **HYPOTHESIS** | Hypothèse logique mais non testée/non mesurée |
| **FORECAST** | Projection financière ou de marché (hypothétique) |
| **MISSING** | Information nécessaire mais absente |

---

## Phase 1 — Inventaire des documents stratégiques

### docs/pitch-factory/ (15 fichiers)

| Fichier | Contenu | Qualité | Date |
|---|---|---|---|
| `01-INVENTAIRE.md` | Registre de tous les documents | Méta-document | 2026-11-26 |
| `02-AUDIT-COMPLETUDE.md` | Audit par section A–M | Référence — très complet | 2026-11-26 |
| `03-REGISTRE-CONTRADICTIONS.md` | 10 contradictions C01–C10 | Critique | 2026-11-26 |
| `04-SOURCES-REFERENCE.md` | Index des sources | Utile | 2026-11-26 |
| `05-INFORMATIONS-MANQUANTES.md` | 18 lacunes priorisées | Critique | 2026-11-26 |
| `06-QUESTIONNAIRE-FONDATEURS.md` | Questions aux fondateurs | Non rempli | 2026-11-26 |
| `07-MASTER-DECK-STRUCTURE.md` | Structure 33 slides | Cadre solide | 2026-11-26 |
| `08-MATRICE-VERSIONS.md` | Mapping versions pitch | Utile | 2026-11-26 |
| `09-INTEGRATION-ADMIN.md` | Plan intégration Admin V2 | Existant | 2026-11-26 |
| `10-PLAN-TRAVAIL-INCO.md` | Plan pour jury INCO | Contextualisé | 2026-11-26 |
| `EQUIPE.md` | Biographies fondateurs (draft) | Partiel — à valider | 2026-11-26 |
| `IMPACT-SOCIAL.md` | Théorie changement, ODD, bénéficiaires | Structuré — à valider | 2026-11-26 |
| `PITCH-INCO-5MIN.md` | Script pitch 5 min INCO | Draft | 2026-11-26 |
| `PITCH-FRENCH-TECH-STORYBOARD.md` | Storyboard French Tech | Draft | 2026-11-26 |
| `README.md` | Navigation pitch-factory | Méta | 2026-11-26 |

### docs/business/ (4 fichiers)

| Fichier | Contenu | Qualité |
|---|---|---|
| `BUSINESS_MODEL.md` | Sources de revenus, timing, priorités | Solide |
| `UNIT_ECONOMICS.md` | Cadre de calcul — données vides | Cadre OK, chiffres manquants |
| `WORKSHOP_BUSINESS_MODEL.md` | Modèle économique workshops | Hypothétique |
| `previsionnel-2027-2029.md` | Pointeur vers Google Sheets | **Inaccessible** |

### docs/strategy/ (4 fichiers)

| Fichier | Contenu | Qualité |
|---|---|---|
| `VISION_AND_POSITIONING.md` | Positionnement, proposition de valeur, différenciation | Très solide |
| `PERSONAS_AND_JTBD.md` | 2 personas complets sur 7 | Partiel |
| `ASSUMPTIONS_AND_VALIDATION.md` | H01–H10, plan de validation | Bon cadre |
| `STRATEGIC_DECISIONS.md` | Décisions prises et leur justification | Solide |

### docs/growth/ (3 fichiers)

| Fichier | Contenu | Qualité |
|---|---|---|
| `GO_TO_MARKET.md` | Stratégie cold start, beachhead | Solide |
| `CREATOR_ACQUISITION.md` | Profils créateurs, protocole acquisition | Bon |
| `MARKETING_AND_GROWTH.md` | Canaux d'acquisition spectateurs | OK |

### docs/analytics/ (4 fichiers)

| Fichier | Contenu | Qualité |
|---|---|---|
| `ANALYTICS-STATUS.md` | État des analytics | Méta |
| `data-analytics-audit.md` | Audit données disponibles | Utile |
| `first-creator-acquisition-mvp.md` | MVP créateur pilote, bugs, features | Très utile |
| `MARKET_SIZING.md` | Plan TAM/SAM/SOM bottom-up (sans données) | Cadre sans valeurs |

### Autres documents clés

| Fichier | Contenu |
|---|---|
| `docs/vuvio-complete-overview.md` | Vue complète du produit — référence |
| `docs/vuvio-reference-produit-non-technique.md` | Référence produit non technique |

---

## Phase 2 — Comparaison avec le PDF original

**Document** : `Vuvio · Dossier de présentation.pdf` (13 pages, Novembre 2026)

### Ce que le PDF apporte que les docs internes n'ont pas

| Élément PDF | Statut dans les docs repo |
|---|---|
| **Photos des fondateurs** (page 12) | Absentes des docs repo — MISSING dans pitch-factory |
| **Tableau concurrentiel structuré** (page 8 : Twitch/TikTok/YouTube/Periscope/Heygo) | `VISION_AND_POSITIONING.md` a une version, plus détaillée que les docs |
| **Stat sourcée France Travail** : 50,1% projets difficiles, 82% couvreurs | Citée dans le PDF avec source, non répercutée dans les docs |
| **Chiffres marché sourcés** : 36,4 Md heures live (Stream Hatchet 2025), 2,43M projets recrutement (France Travail BMO 2025), 1,52M entreprises artisanales (ISM–MAAF), 250 Md$ creator economy (Goldman Sachs 2023) | Présents dans PDF avec sources — pas tous répercutés dans les docs internes |
| **Formulation officielle "sac à dos"** avec les 3 étapes visuelles | Plus claire dans PDF que dans les docs |
| **Leçons concurrence** (3 enseignements : carte ≠ suffit, usage unique fragile, pourboire ≠ modèle) | Synthèse originale dans PDF — pas dans les docs |

### Ce que le PDF ne dit pas et que les docs internes précisent

| Élément absent du PDF | Où dans les docs |
|---|---|
| Feature flag Workshop | `ADMIN.md`, `project_workshop_feature.md` |
| Infrastructure WebRTC WHIP/WHEP | Docs streaming |
| Hypothèses H01–H10 | `ASSUMPTIONS_AND_VALIDATION.md` |
| Unit economics (cadre) | `UNIT_ECONOMICS.md` |
| Impact social + ODD | `IMPACT-SOCIAL.md` |
| Ambition internationale / marchés | `agents/MARKETS_OVERVIEW.md` (quarantaine) |
| Modèle Workshop | `WORKSHOP_BUSINESS_MODEL.md` |
| Prévisionnel 2027–2029 | Google Sheets (inaccessible) |

### Contradictions PDF ↔ docs

| # | Sujet | PDF dit | Docs disent |
|---|---|---|---|
| **P01** | Montant financement | "Le montant sera établi avec l'incubateur" | `pitch3.html` : 75 000 € |
| **P02** | Statut traction | "Pas encore d'utilisateurs publics" | Creator Pilots page admin existe |
| **P03** | Tagline | "Le monde, vu de l'intérieur" | Docs proposent aussi "Des passions, des métiers, des expériences — en direct" |
| **P04** | Équipe Cécilia | "Expérience notamment chez leboncoin" | `EQUIPE.md` : section `[À compléter]` |

---

## Synthèse des 10 contradictions repo (C01–C10)

> Source complète : `docs/pitch-factory/03-REGISTRE-CONTRADICTIONS.md`

| ID | Sujet | Priorité |
|---|---|---|
| **C01** | Chiffres marché TAM/SAM sans source vérifiable (`agents/MARKETS_OVERVIEW.md`) — **NE PAS UTILISER** | CRITIQUE |
| **C02** | Workshops : "produit futur" vs "feature flag actif non public" | HAUTE |
| **C03** | Remind Me : localStorage local ≠ notification réelle | HAUTE |
| **C04** | Multistream Instagram : validé en dev local seulement | MOYENNE |
| **C05** | Google Sheets vs pitch3.html — cohérence non vérifiable | CRITIQUE |
| **C06** | Runway 9–12 mois incompatible avec rémunération fondateurs | CRITIQUE |
| **C07** | Statut accompagnements (INCO, Builder Factory, La Prépa) non confirmés | CRITIQUE |
| **C08** | "Activity Economy" = cadre de réflexion, pas marché établi | MOYENNE |
| **C09** | 15–20 créateurs pilotes = objectif, pas nombre réel | HAUTE |
| **C10** | Chemin WHIP→HLS non validé sur appareil réel | HAUTE |

---

## Tableau des informations manquantes — Décisions fondateurs requises

> Priorisées par blocage : ❌ Bloque tout pitch · ⚠️ Bloque pitch solide · 📋 Améliore

| # | Information manquante | Blocage | Responsable | Action |
|---|---|---|---|---|
| **D01** | **Biographies complètes** (Alexandre : expérience internationale, industrie musicale ; Cécilia : formation, parcours leboncoin) | ❌ | Alexandre + Cécilia | Remplir questionnaire fondateurs |
| **D02** | **Données traction réelles** (inscrits, MAU, lives réels, créateurs actifs) | ❌ | Alexandre | Export Firebase/Analytics |
| **D03** | **Statut juridique** (forme, SIREN, capital, date) | ❌ | Alexandre | Vérifier/créer structure |
| **D04** | **Statut accompagnements** (INCO confirmé ? Builder Factory ? La Prépa ?) | ❌ | Alexandre | Confirmation directe |
| **D05** | **Prévisionnel financier détaillé** (Google Sheets, 75k€ répartition, apports) | ❌ | Alexandre | Partager contenu Google Sheets |
| **D06** | **Revenus générés** (0 € ou chiffre réel ?) | ❌ | Alexandre | Export Firebase/Stripe |
| **D07** | **Photos des fondateurs** (qualité pitch) | ⚠️ | Alexandre + Cécilia | 2 photos pro |
| **D08** | **Créateurs pilotes actuels** (noms, activités, statuts Admin) | ⚠️ | Alexandre | Export Admin Creator Pilots |
| **D09** | **Rémunération fondateurs incluse ou non dans les 75k€** | ⚠️ | Alexandre | Décision explicite |
| **D10** | **TAM/SAM/SOM bottom-up** (calcul avec sources vérifiables) | ⚠️ | Avec Claude | Données INSEE + Statista |
| **D11** | **Impact social ODD validé par fondateurs** (formulations sont des drafts) | ⚠️ | Alexandre + Cécilia | Valider `IMPACT-SOCIAL.md` |
| **D12** | **Validation chemin HLS/WHIP** sur appareil réel | ⚠️ | Alexandre | Test avant toute démo |
| **D13** | **Coûts techniques réels** (Cloudflare Stream, Firebase) | 📋 | Alexandre | Vérifier factures |
| **D14** | **Calendrier bêta** (dates, critères de succès) | 📋 | Alexandre + Cécilia | Définir |
| **D15** | **Tableau concurrentiel complet** (Avec.TV, Nearcast) | 📋 | Avec Claude | Créer `COMPETITIVE_ANALYSIS.md` |

---

## État de préparation global

| Section | Prêt pour pitch | Bloquant | Note |
|---|---|---|---|
| Vision & positionnement | ✅ Oui | — | Très solide |
| Problème & opportunité | 🟡 Avec réserves | Validation terrain manquante | Sources FR Travail : VERIFIED |
| Solution & produit | ✅ Oui | Démo sur appareils réels | Features ✅ LIVE documentées |
| Terrains de lancement | ✅ Oui | — | 3 terrains bien définis |
| Marché | ❌ Non | TAM/SAM/SOM manquants | Données PDF sourcelables |
| Concurrence | 🟡 Partiel | Tableau complet absent | PDF a une base solide |
| Business model | ✅ Oui | Prix non fixés | Structure claire |
| Traction | ❌ Non | Aucun chiffre réel exporté | Bloquant pour tout jury |
| Équipe | ❌ Non | Biographies incomplètes | Photos absentes |
| Financement | 🟡 Avec réserves | Cohérence 75k€/runway | Montant à confirmer |
| Impact social | 🟡 Structuré | Validation fondateurs requise | INCO : critique |
| Go-to-market | ✅ Oui | Contacts réels à lister | Stratégie solide |

---

## Recommandations prioritaires

1. **Exporter les données traction Firebase** avant tout autre travail de pitch — même 3 chiffres réels valent plus que des hypothèses
2. **Remplir le questionnaire fondateurs** (`06-QUESTIONNAIRE-FONDATEURS.md`) — débloque 60% des lacunes
3. **Valider `IMPACT-SOCIAL.md`** — bloquant pour INCO
4. **Tester le chemin WHIP→HLS** sur iPhone réel avant toute démo
5. **Confirmer le statut des accompagnements** (INCO notamment)
