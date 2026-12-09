Status: Current
Créé le : 2026-12-08

# Master Dossier V2 — Structure des 30 chapitres

Structure de référence pour toutes les versions du dossier. Chaque chapitre indique sa source principale, son label de fiabilité, et ses lacunes.

**Sources principales** : `docs/pitch-factory/07-MASTER-DECK-STRUCTURE.md` + PDF original (Novembre 2026)

---

## PARTIE 1 — OUVERTURE

### CH-01 — Couverture
- **Tagline** : « Le monde, vu de l'intérieur. » _(PDF, page 1)_
- **Accroche** : « Vuvio est une plateforme de live en vue subjective. On y regarde une activité à travers les yeux de celui qui la pratique, au moment où il la pratique. »
- **Label** : LIVE
- **Sources** : PDF cover, `VISION_AND_POSITIONING.md`
- **Lacunes** : Tagline à valider définitivement (deux versions coexistent)

### CH-02 — Résumé exécutif
- **Structure** : Problème / Solution / Opportunité / Demande
- **Label** : HYPOTHESIS (formulation finale non validée)
- **Sources** : tous les docs
- **Lacunes** : Chiffre de traction absent → à compléter après export Firebase (D02)

### CH-03 — Storytelling du fondateur
- **Label** : MISSING
- **Sources** : `EQUIPE.md` (draft partiel), `06-QUESTIONNAIRE-FONDATEURS.md` (non rempli)
- **Lacunes** : Récit personnel d'Alexandre (genèse, expérience internationale, industrie musicale) non formalisé → requiert D01

---

## PARTIE 2 — PROBLÈME ET OPPORTUNITÉ

### CH-04 — Problème côté spectateur
- **Contenu** : Plateformes actuelles = suivre des comptes → impossibilité de voir un métier ou une pratique sans savoir qui suivre. Contenu monté, peu authentique.
- **Label** : HYPOTHESIS (validé par raisonnement, non par entretiens)
- **Sources** : `VISION_AND_POSITIONING.md`, `PERSONAS_AND_JTBD.md`, PDF page 3
- **Lacunes** : Pas d'entretiens utilisateurs documentés

### CH-05 — Problème côté créateur
- **Contenu** : Mains occupées, pas de temps pour le montage, pas d'audience de départ. Le live actuel favorise ceux qui parlent face caméra.
- **Label** : HYPOTHESIS
- **Sources** : `CREATOR_ACQUISITION.md`, `PERSONAS_AND_JTBD.md`, PDF page 3
- **Lacunes** : Validation terrain absente

### CH-06 — Problème côté filières & territoires
- **Contenu** : 50,1% des projets de recrutement jugés difficiles en France (jusqu'à 82% pour les couvreurs). Métiers manuels peinent à se montrer.
- **Label** : VERIFIED
- **Source** : France Travail, enquête BMO 2025 (citée dans PDF page 3)
- **Lacunes** : —

### CH-07 — Why Now ?
- **Contenu** : Saturation des contenus montés / IA, montée des formats authentiques, démocratisation des caméras d'action et lunettes connectées (Ray-Ban Meta)
- **Label** : HYPOTHESIS (H02 — non testée)
- **Sources** : `VISION_AND_POSITIONING.md`
- **Lacunes** : Sources externes manquantes sur fatigue des réseaux et croissance IA

---

## PARTIE 3 — LA SOLUTION

### CH-08 — La solution Vuvio
- **Contenu** : Live à la première personne + entrée par activité/lieu. Les 3 briques : Vue subjective + Entrée par activité + Globe. Chaque brique existe ailleurs, Vuvio est leur combinaison.
- **Label** : LIVE
- **Sources** : PDF page 4, `VISION_AND_POSITIONING.md`, `vuvio-complete-overview.md`
- **Lacunes** : —

### CH-09 — Proposition de valeur
- **Spectateur** : Découvrir des activités réelles en direct, sans savoir à l'avance qui suit.
- **Créateur** : Partager sans devenir influenceur. Lancer le live et continuer ce qu'on fait.
- **Label** : LIVE (produit en ligne) / HYPOTHESIS (adoption non validée)
- **Sources** : `VISION_AND_POSITIONING.md`, PDF page 2
- **Lacunes** : Pas de retour utilisateurs réels

### CH-10 — Innovation différenciante
- **Contenu** : Tableau de différenciation vs TikTok / Instagram / Twitch / YouTube Live (entrée par activité, vue POV, géographie). La combinaison est unique.
- **Label** : LIVE (produit) / HYPOTHESIS (avantage compétitif non prouvé par usage)
- **Sources** : `VISION_AND_POSITIONING.md`, PDF page 8
- **Lacunes** : Tableau concurrentiel complet absent (`COMPETITIVE_ANALYSIS.md` non créé)

---

## PARTIE 4 — LE PRODUIT

### CH-11 — Les trois surfaces (Watch / Globe / Explore)
- **Watch** : Swipe entre lives, vue POV, sac à dos, Q&A, partage ✅ LIVE
- **Globe** : Lives placés sur carte du monde ✅ LIVE
- **Explore** : Par activité, par centre d'intérêt ✅ LIVE
- **Label** : LIVE
- **Sources** : `ADMIN.md`, PDF page 5, `vuvio-complete-overview.md`
- **Lacunes** : Captures récentes à produire pour les slides

### CH-12 — Autour du live (Start Live, Profil, Équipement, Replay)
- **Start Live** (WHIP) : ✅ LIVE — chemin HLS à revalider (C10)
- **Profil créateur** : ✅ LIVE
- **Sac à dos** (équipement + affiliation) : ✅ LIVE
- **Replay & Recap** : ✅ LIVE
- **Live Q&A** : ✅ LIVE
- **Remind Me** : DEVELOPMENT (localStorage local — pas de notification réelle, C03)
- **Workshops** : EXPERIMENTAL (feature flag, non public, C02)
- **Label** : LIVE / DEVELOPMENT / EXPERIMENTAL selon feature
- **Sources** : `ADMIN.md`, `first-creator-acquisition-mvp.md`
- **Lacunes** : C10 (HLS/WHIP) à valider avant démo

### CH-13 — Parcours spectateur
- **Contenu** : Découvrir → Explorer → Suivre → Revenir (PDF page 5)
- **Label** : LIVE
- **Sources** : PDF page 5
- **Lacunes** : Métriques de rétention réelles absentes

---

## PARTIE 5 — TERRAINS DE LANCEMENT

### CH-14 — Outdoor & aventure
- **On y voit** : Course en montagne, sortie VTT, vol en parapente
- **Diffusent** : Guides, moniteurs, sportifs
- **Regardent** : Pratiquants, futurs pratiquants, curieux
- **Paient** : Équipementiers, marques de caméras d'action
- **Label** : HYPOTHESIS (payeurs identifiés, pas de contrat signé)
- **Sources** : PDF page 6, `GO_TO_MARKET.md`

### CH-15 — Métiers & savoir-faire
- **On y voit** : Chef pendant le service, menuisier, couvreur sur toit
- **Diffusent** : Artisans, chefs, apprentis
- **Regardent** : Jeunes en orientation, personnes en reconversion
- **Paient** : Filières, chambres de métiers, CFA
- **Label** : HYPOTHESIS (payeurs identifiés, pas de contrat signé)
- **Sources** : PDF page 6

### CH-16 — Territoires & tourisme
- **On y voit** : Marché, randonnée, cave, concert local
- **Diffusent** : Guides, producteurs, acteurs culturels locaux
- **Regardent** : Voyageurs qui préparent un séjour, curieux, diaspora
- **Paient** : Offices de tourisme, agences d'attractivité
- **Label** : HYPOTHESIS (payeurs identifiés, pas de contrat signé)
- **Sources** : PDF page 6

---

## PARTIE 6 — MARCHÉ

### CH-17 — Contexte marché live
- **36,4 Md heures** de live regardées dans le monde en 2025, +6% sur un an — VERIFIED (Stream Hatchet, rapport annuel 2025)
- **250 Md$ creator economy** en 2023, jusqu'à **480 Md$** projetés en 2027 — VERIFIED (Goldman Sachs, avril 2023)
- **50 M créateurs** dans le monde — VERIFIED (Goldman Sachs)
- **Label** : VERIFIED (sources citées dans PDF page 7)
- **Sources** : PDF page 7

### CH-18 — Marché métiers & savoir-faire
- **2,43 M projets de recrutement** en France en 2025, moitié difficiles — VERIFIED (France Travail, BMO 2025)
- **1,52 M entreprises artisanales** actives en France — VERIFIED (ISM–MAAF, baromètre 1er jan 2024)
- **Label** : VERIFIED
- **Sources** : PDF page 7

### CH-19 — TAM / SAM / SOM
- **Label** : MISSING
- **Sources** : `docs/strategy/MARKET_SIZING.md` (plan bottom-up sans données)
- **Lacunes** : Calcul bottom-up non réalisé. `agents/MARKETS_OVERVIEW.md` en quarantaine (C01). **Ne pas utiliser avant D10.**
- **Action** : Construire avec INSEE + Statista + France Travail

### CH-20 — Analyse concurrentielle
- **Tableau PDF** (page 8) : Twitch, TikTok/Instagram, YouTube Live, Periscope (fermé 2021), Heygo (fermé 2023)
- **3 enseignements** : (1) carte seule ≠ suffit, (2) usage unique fragile, (3) pourboire ≠ modèle
- **Label** : VERIFIED pour fermetures (Periscope Wikipedia, Skift pour Heygo) / HYPOTHESIS pour analyse
- **Sources** : PDF page 8, `VISION_AND_POSITIONING.md`
- **Lacunes** : Avec.TV, Nearcast, Classum non analysés. `COMPETITIVE_ANALYSIS.md` absent (D15)

---

## PARTIE 7 — IMPACT SOCIAL

### CH-21 — Théorie du changement
- **Contenu** : Problème systémique (invisibilité des savoir-faire) → Action Vuvio (live POV accessible) → Résultats (transmission, orientation, valorisation) → Impact (ODD 4, 8, 10)
- **Label** : HYPOTHESIS (cadre structuré, non mesuré)
- **Sources** : `IMPACT-SOCIAL.md`, `ASSUMPTIONS_AND_VALIDATION.md`
- **Lacunes** : Validation fondateurs requise (D11)

### CH-22 — Bénéficiaires et ODD
- **5 bénéficiaires** : artisans/praticiens, jeunes en orientation, personnes en reconversion, publics éloignés, filières sous tension
- **ODD 4** (Éducation de qualité) — cibles 4.4 et 4.7
- **ODD 8** (Travail décent) — cibles 8.3 et 8.9
- **ODD 10** (Inégalités réduites) — cibles 10.2 et 10.3
- **Label** : HYPOTHESIS (framework établi, impact non mesuré)
- **Sources** : `IMPACT-SOCIAL.md`
- **Lacunes** : Indicateurs d'impact à valider, exemples concrets à ajouter

---

## PARTIE 8 — MODÈLE ÉCONOMIQUE

### CH-23 — Le modèle "sac à dos"
- **Mécanique** : Pendant le live → icône sac à dos → panneau matériel → lien affilié → commission
- **Label** : LIVE (feature en production) / HYPOTHESIS (conversion non mesurée)
- **Sources** : PDF page 9, `BUSINESS_MODEL.md`
- **Lacunes** : Taux de conversion, commissions réels : MISSING

### CH-24 — Sources de revenus et timing

| Source | Qui paie | Quand | Label |
|---|---|---|---|
| Affiliation sac à dos | Partenaires (Amazon PA API, Awin) | Dès le pilote | LIVE (feature) / HYPOTHESIS (revenus) |
| Marques & équipementiers | Marques outdoor, caméras | Pilote → 12 mois | HYPOTHESIS |
| Filières & formation | Chambres de métiers, CFA | Pilote → 12 mois | HYPOTHESIS |
| Territoires | Offices de tourisme | Pilote → 12 mois | HYPOTHESIS |
| Outils créateurs | Créateurs réguliers (SaaS) | Au-delà 12 mois | FORECAST |
| Workshops | Animateurs/participants | Au-delà 18 mois | FORECAST |

- **Sources** : PDF page 9, `BUSINESS_MODEL.md`
- **Lacunes** : Prix, taux de commission, partage créateur → MISSING (fixés après pilote per PDF)

### CH-25 — Unit economics
- **Label** : MISSING (cadre disponible dans `UNIT_ECONOMICS.md`, valeurs absentes)
- **Sources** : `UNIT_ECONOMICS.md`
- **Lacunes** : Coût par heure diffusée, coût par spectateur actif, marge brute → D13

---

## PARTIE 9 — GO-TO-MARKET

### CH-26 — Stratégie cold start
- **Contenu** : Résoudre le problème poule/œuf en recrutant des créateurs AVANT l'ouverture au public. Lives programmés à l'avance. Beachhead : une région où les 3 terrains se croisent (montagne + savoir-faire + tourisme).
- **Label** : HYPOTHESIS (stratégie définie, non exécutée)
- **Sources** : `GO_TO_MARKET.md`, PDF page 11

### CH-27 — Acquisition créateurs
- **Profils cibles** : guides montagne, artisans, chefs, musiciens en coulisses
- **Contacts actuels** : MISSING (D08 — exporter depuis Admin Creator Pilots)
- **Objectif** : 15–20 créateurs pilotes (C09 — objectif, pas réalité actuelle)
- **Label** : HYPOTHESIS pour stratégie / MISSING pour données réelles
- **Sources** : `CREATOR_ACQUISITION.md`

### CH-28 — Acquisition spectateurs
- **Canaux** : Partage natif (share sheet), SEO via profils créateurs, QR codes terrains, partenariats filières/offices de tourisme
- **Label** : HYPOTHESIS
- **Sources** : `MARKETING_AND_GROWTH.md`, `GO_TO_MARKET.md`

---

## PARTIE 10 — TRACTION ET VALIDATION

### CH-29 — Traction réelle
- **MVP en ligne** sur vuvio.app depuis Novembre 2026 — LIVE
- **Données traction** : MISSING (D02 — export Firebase requis)
  - Inscrits totaux : MISSING
  - MAU : MISSING
  - Lives réels effectués : MISSING
  - Créateurs actifs : MISSING
  - Revenus générés : MISSING
- **Sources** : `ASSUMPTIONS_AND_VALIDATION.md` (plan de validation), PDF page 10
- **Note PDF** : "Pas encore d'utilisateurs publics : le produit est prêt, l'ouverture se fera avec le pilote."

### CH-30 — Hypothèses à tester (plan de validation)
- **H01** : Le format live POV retient l'audience plus que le live face caméra
- **H02** : La fatigue du contenu mis en scène crée une demande d'authenticité
- **H03** : L'entrée par activité > entrée par compte pour découvrir un créateur inconnu
- **H04** : Le Globe génère une découverte géographique organique
- **H05** : Le sac à dos génère des clics d'achat significatifs pendant le live
- **H06** à **H10** : voir `ASSUMPTIONS_AND_VALIDATION.md`
- **Label** : HYPOTHESIS (toutes non testées)
- **Sources** : `ASSUMPTIONS_AND_VALIDATION.md`

---

## PARTIE 11 — ÉQUIPE ET TECHNOLOGIE

### CH-31 — L'équipe

**Alexandre Ranson** — Cofondateur, Produit & Technologie
- Formation informatique et génie logiciel
- Parcours dans la musique et la production (New York — détails à compléter, D01)
- Compétences : Produit, Développement, Vidéo live, UX, Production audio-vidéo
- **Label** : HYPOTHESIS (bio partielle, D01 non rempli)
- **Sources** : PDF page 12, `EQUIPE.md`

**Cécilia Ranson** — Cofondatrice, Marketing, Stratégie & Partenariats
- Expérience en marketing, stratégie, développement de marché, notamment chez leboncoin
- Compétences : Marketing, Stratégie, Partenariats, Communauté
- % temps dédié à Vuvio : MISSING (D01)
- **Label** : HYPOTHESIS (bio partielle)
- **Sources** : PDF page 12, `EQUIPE.md`

**Déjà fait ensemble** : Positionnement, conception et mise en ligne du MVP, choix des terrains de lancement — LIVE

**À renforcer** : Expertise tourisme et filières métiers, acquisition de créateurs, conseil juridique

### CH-32 — Technologie
- **Stack** : React (Vite), Firebase (Firestore + Auth + Storage + Functions), Cloudflare Stream (HLS/WebRTC), WebRTC WHIP/WHEP, MapLibre GL
- **Infrastructure** : Cloud Run (Node.js functions), Hetzner (relay multistream), Cloudflare CDN
- **Label** : LIVE (architecture en production)
- **Sources** : `docs/streaming/`, code, `ADMIN.md`
- **Avantage** : Streaming live POV bas-coût depuis mobile, accessible sans application native

---

## PARTIE 12 — FINANCEMENT ET RISQUES

### CH-33 — Risques et mitigation
- **Un live peut être creux** → formats préparés, lives courts, replay
- **Réseau faible en extérieur** → qualité adaptative, enregistrement local
- **Plateforme à deux faces** → créateurs recrutés avant ouverture publique
- **Droit à l'image & RGPD** → charte de tournage, consentement, floutage
- **Modération du direct (DSA)** → signalement, coupure, modération humaine pendant pilote
- **Sécurité du créateur** → aucune interaction exigée pendant l'effort
- **Label** : HYPOTHESIS (risques identifiés, mitigations non testées)
- **Sources** : PDF page 11

### CH-34 — Feuille de route

| Phase | Durée | Objectif | Label |
|---|---|---|---|
| **Territoire pilote** | 0–6 mois | 1 région (montagne + savoir-faire + tourisme), première cohorte créateurs, lives programmés hebdo | HYPOTHESIS |
| **Premiers revenus** | 6–12 mois | Affiliation active, 1 partenaire par terrain, Replay & recap en production | FORECAST |
| **Étendre** | 12–18 mois | Nouveaux thèmes (lifestyle, mode, événements), outils créateurs réguliers, préparation levée | FORECAST |

- **Sources** : PDF page 11, `STRATEGIC_DECISIONS.md`

### CH-35 — Besoin de financement
- **Enveloppe annoncée** : 75 000 € (pitch3.html) — MAIS "Le montant sera établi avec l'incubateur" (PDF page 13) → C05
- **Répartition** (pitch3.html, 5 postes en %) : non reproduit ici, chiffres absolus MISSING (D05)
- **Runway annoncé** : 9–12 mois — cohérence avec rémunération fondateurs à vérifier (C06)
- **Utilisation** : Infrastructure diffusion, recrutement/accompagnement créateurs, partenariats + acquisition spectateurs, juridique + conformité
- **Label** : HYPOTHESIS (montant à confirmer, cohérence à vérifier)
- **Sources** : `pitch3.html`, PDF page 13

### CH-36 — Ce que nous cherchons
- **Accompagnement** : Business plan + chiffrage, mises en relation (chambres de métiers, CFA, offices tourisme, marques), financements non dilutifs, appui juridique DSA
- **Statut INCO Émergence** : MISSING (D04 — jury 11-12 décembre, candidature à confirmer)
- **Statut Builder Factory** : MISSING (D04)
- **Statut La Prépa French Tech Grand Paris** : MISSING (D04)
- **Label** : MISSING pour statuts / HYPOTHESIS pour besoins
- **Sources** : PDF page 13

---

## Résumé des labels par chapitre

| Statut | Chapitres | Nombre |
|---|---|---|
| ✅ LIVE | CH-08, CH-09, CH-11, CH-12, CH-23, CH-29 (MVP), CH-32 | 7 |
| ✅ VERIFIED | CH-06, CH-17, CH-18, CH-20 (fermetures) | 4 |
| 🟡 HYPOTHESIS | CH-04, CH-05, CH-07, CH-10, CH-14–16, CH-21–22, CH-24–28, CH-30, CH-33–35 | 20 |
| 📊 FORECAST | CH-24 (outils/workshops), CH-34 (phases 2-3) | 2 |
| ❌ MISSING | CH-02 (traction), CH-03, CH-19, CH-25, CH-27 (contacts), CH-29 (métriques), CH-35 (détails) | 7+ |
