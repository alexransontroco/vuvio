Status: Current
Créé le : 2026-12-08

# Master Dossier V2 — Contenu chapitre par chapitre

Contenu narratif de référence pour chaque chapitre. Chaque affirmation porte son label de fiabilité.
À utiliser comme source pour générer toute version du dossier.

**Labels** : VERIFIED · LIVE · DEVELOPMENT · EXPERIMENTAL · HYPOTHESIS · FORECAST · MISSING

---

## SECTION 1 — IDENTITÉ ET VISION

### "Vuvio en une phrase"

> Vuvio est la plateforme du **live à la première personne**. On n'y entre pas par un compte à suivre, mais par une activité ou un lieu sur la carte, et on la vit à travers les yeux de celui qui la pratique.

**Label** : LIVE (produit en ligne) / HYPOTHESIS (adoption)

**Tagline principale** : « Le monde, vu de l'intérieur. » — VERIFIED (PDF officiel Novembre 2026)

**Tagline alternative** (en discussion) : « Des passions, des métiers, des expériences — en direct. » — HYPOTHESIS (non validée)

---

### Vision long terme

> Vuvio veut devenir la fenêtre ouverte sur toutes les pratiques humaines — sportives, artisanales, culturelles, professionnelles — telles qu'elles sont vécues, pas telles qu'elles sont mises en scène.

**Label** : HYPOTHESIS

---

## SECTION 2 — LE PROBLÈME

### Pour ceux qui regardent

> Les plateformes actuelles proposent des vidéos montées, choisies à partir des comptes qu'on suit. Pour voir comment travaille un couvreur, ou à quoi ressemble une arête en haute montagne — en vrai et sans mise en scène — il faut déjà savoir qui suivre.

**Label** : HYPOTHESIS (raisonnement logique, pas d'entretiens utilisateurs documentés)

---

### Pour ceux qui pratiquent

> Un guide, un artisan, un musicien en coulisses ou une styliste avant un défilé n'a ni le temps de monter des vidéos ni forcément d'audience de départ. Le live existant favorise ceux qui parlent face caméra, pas ceux qui font quelque chose.

**Label** : HYPOTHESIS

---

### Pour les filières et territoires

> **50,1 %** des projets de recrutement jugés difficiles en France en 2025 — **82 %** pour les couvreurs. Les métiers manuels peinent à se montrer, et les territoires communiquent surtout avec des vidéos promotionnelles produites.

**Label** : VERIFIED — Source : France Travail, enquête BMO 2025

---

### Formule de synthèse

> « Le live d'aujourd'hui filme surtout la personne. Vuvio filme ce qu'elle voit. »

**Label** : HYPOTHESIS (différenciation à prouver par usage)

---

## SECTION 3 — LA SOLUTION

### Les 3 briques

**1. Vue subjective** : On voit ce que voit le créateur — ses mains, son outil, le terrain, les imprévus. Un téléphone sur harnais, une caméra d'action ou des lunettes connectées (Ray-Ban Meta et consœurs) suffisent.

**Label** : LIVE (feature fonctionnelle) + HYPOTHESIS (démocratisation des lunettes connectées)

**2. Entrée par l'activité** : « Cuisine », « escalade », « coulisses de défilé » : on tombe sur ceux qui sont en direct maintenant, sans les connaître à l'avance.

**Label** : LIVE (Explore fonctionnel)

**3. Le Globe** : Chaque live est placé sur une carte. On ouvre une vallée, une ville, un pays, et on voit ce qui s'y passe à l'instant.

**Label** : LIVE (Globe fonctionnel)

---

### Différenciation

> Chaque brique existe ailleurs séparément. Vuvio est construit autour de leur combinaison.

| Critère | TikTok/Instagram | Twitch | YouTube Live | Vuvio |
|---|---|---|---|---|
| Entrée par activité | ❌ Par compte | ⚠️ Catégories | ❌ Par chaîne | ✅ |
| Vue POV | ❌ | ❌ | ❌ | ✅ |
| Découverte géographique | ❌ | ❌ | ❌ | ✅ |
| Sans audience de départ | ❌ | ❌ | ❌ | ✅ |

**Label** : LIVE pour fonctionnalités Vuvio / HYPOTHESIS pour avantage compétitif (non prouvé par usage)

---

## SECTION 4 — LE PRODUIT

### Features en production (LIVE)

- **Watch** : Swipe entre lives POV, contrôle audio, overlay minimal — ✅ LIVE
- **Globe** : Lives placés sur carte du monde, zoom ville/pays/continent — ✅ LIVE
- **Explore** : Découverte par activité, centres d'intérêt, proximité — ✅ LIVE
- **Start Live** (WHIP) : Lancer un live depuis un téléphone en quelques gestes — ✅ LIVE (C10 : chemin HLS à revalider sur appareil réel)
- **Profils créateurs + Abonnements** : Suivre, centres d'intérêt, lives à venir — ✅ LIVE
- **Sac à dos** : Matériel affiché pendant le live, liens affiliés (Amazon PA API + Awin) — ✅ LIVE
- **Replay + Recap** : Revoir le live après diffusion — ✅ LIVE
- **Live Q&A** : Spectateurs posent des questions, streamer répond — ✅ LIVE
- **Partage** : Share sheet natif, watermark canvas — ✅ LIVE
- **Upcoming Lives** : Programmer un live à l'avance — ✅ LIVE
- **Remind Me** : Enregistrement local (localStorage) — DEVELOPMENT (pas de notification réelle, C03)
- **Multistream Instagram** : Validé en dev local seulement — DEVELOPMENT (C04)
- **Workshops** : Feature flag non public — EXPERIMENTAL (C02)
- **Pause/Resume Live** : Feature flag — DEVELOPMENT

---

### Features en développement (DEVELOPMENT / EXPERIMENTAL)

> Ces features ne doivent pas être présentées comme "en production" à un jury.

| Feature | Statut | Note |
|---|---|---|
| Remind Me (notification réelle) | DEVELOPMENT | localStorage → notification planifiée |
| Multistream Instagram/YouTube | DEVELOPMENT | Dev local validé, mobile non testé |
| Highlights (points forts) | DEVELOPMENT | Backend prêt, UI "bientôt" |
| Workshops/Together | EXPERIMENTAL | Feature flag, 3 modes, non public |
| Pause/Resume Live | DEVELOPMENT | Feature flag, étape Cloudflare restante |

---

## SECTION 5 — TERRAINS DE LANCEMENT

### Pourquoi ces trois terrains

> Ce sont des **thèmes de travail pour l'équipe** (recruter des créateurs, nouer des partenariats, mesurer), pas des limites. Chacun ouvre un public différent et a **son propre payeur**. Sur le Globe, ils se renforcent : venu pour une course en montagne, on découvre l'artisan de la même vallée.

**Label** : HYPOTHESIS (stratégie définie, non validée par revenus réels)

---

### Terrain A — Outdoor & aventure

**On y voit** : Course en montagne, sortie VTT, vol en parapente
**Diffusent** : Guides, moniteurs, sportifs
**Regardent** : Pratiquants, futurs pratiquants, curieux
**Paient** : Équipementiers et marques de caméras d'action (via le matériel visible en live)

**Label** : HYPOTHESIS pour les payeurs (aucun contrat signé)

---

### Terrain B — Métiers & savoir-faire

**On y voit** : Chef pendant le service, menuisier à l'établi, couvreur sur le toit
**Diffusent** : Artisans, chefs, apprentis
**Regardent** : Jeunes en orientation, personnes en reconversion, curieux
**Paient** : Filières, chambres de métiers, CFA et écoles

**Label** : HYPOTHESIS pour les payeurs / lien avec filières tension : VERIFIED (France Travail BMO 2025)

---

### Terrain C — Territoires & tourisme

**On y voit** : Marché, randonnée, cave, concert local
**Diffusent** : Guides, producteurs, acteurs culturels locaux
**Regardent** : Voyageurs qui préparent un séjour, curieux, diaspora
**Paient** : Offices de tourisme, agences d'attractivité

**Label** : HYPOTHESIS pour les payeurs

---

## SECTION 6 — MARCHÉ

### Chiffres vérifiés utilisables

> Le marché adressable sera chiffré pendant l'incubation, à partir des données réelles du pilote.
> _(Citation exacte du PDF — position honnête à maintenir)_

**Données contexte (VERIFIED)** :
- **36,4 Md heures** de live regardées dans le monde en 2025 — +6% sur un an, plus haut niveau depuis 2021 — Source : Stream Hatchet 2025
- **250 Md$** de creator economy en 2023, **480 Md$** projetés en 2027 — Source : Goldman Sachs, avril 2023
- **50 M créateurs** dans le monde — Source : Goldman Sachs 2023
- **2,43 M projets de recrutement** en France en 2025, moitié difficiles — Source : France Travail BMO 2025
- **1,52 M entreprises artisanales** actives en France — Source : ISM–MAAF, baromètre jan 2024

---

### TAM / SAM / SOM

**Label** : MISSING

> Le calcul bottom-up est planifié (`docs/strategy/MARKET_SIZING.md`) mais les données n'ont pas encore été collectées et vérifiées. Les chiffres de `agents/MARKETS_OVERVIEW.md` sont en **quarantaine** — ne pas utiliser (C01).

---

### Analyse concurrentielle

**Synthèse vérifiable (PDF page 8 + sources citées)** :

| Acteur | Ce qu'il fait bien | Ce qui manque pour notre usage |
|---|---|---|
| **Twitch** | Live au cœur du produit ; catégories IRL, Travel & Outdoors | Suit une chaîne — format centré streamer qui parle à son public |
| **TikTok / Instagram Live** | Audience massive, live shopping | Live = fonction secondaire ; on y arrive par un compte déjà suivi |
| **YouTube Live** | Écosystème vidéo, replay, recherche | Découverte par chaîne/mot-clé, pas par activité en cours ni par lieu |
| **Periscope** (fermé 2021) | Carte du monde des lives dès 2015 | Lives sans thème : carte montrait tout, sans fil conducteur |
| **Heygo** (fermé 2023) | Visites guidées en live, 20 M$ levés | Usage unique, né du confinement, revenu fondé sur les pourboires |

**3 enseignements** (HYPOTHESIS — analyse interne) :
1. Une carte ne suffit pas — il faut entrer par une activité
2. Un usage unique est fragile — format ouvert avec payeurs différents
3. Le pourboire ne fait pas un modèle — revenus B2B dès le départ

---

## SECTION 7 — IMPACT SOCIAL

### Théorie du changement

> **Problème** : Les savoir-faire sont invisibles à distance — les métiers manuels peinent à recruter, les pratiques régionales restent méconnues.
>
> **Action Vuvio** : Rendre accessible en direct, depuis n'importe où, ce que font les artisans, guides, chefs, formateurs.
>
> **Résultats** : Découverte professionnelle, orientation, valorisation des métiers, accessibilité à distance.
>
> **Impact** : ODD 4 (Éducation), ODD 8 (Travail décent), ODD 10 (Inégalités réduites)

**Label** : HYPOTHESIS (cadre structuré dans `IMPACT-SOCIAL.md`, non mesuré, à valider fondateurs)

---

### ODD pertinents

- **ODD 4** — Éducation de qualité : cibles 4.4 (compétences pratiques) et 4.7 (accès à la culture/pratique)
- **ODD 8** — Travail décent : cibles 8.3 (PME/artisanat) et 8.9 (tourisme durable)
- **ODD 10** — Inégalités réduites : cibles 10.2 (inclusion) et 10.3 (réduction des écarts géographiques)

**Label** : HYPOTHESIS (connexions justifiées, impact non mesuré)

**Note** : Ces ODD et leurs connexions sont des drafts issus de `IMPACT-SOCIAL.md` — à valider par les fondateurs avant tout pitch INCO.

---

## SECTION 8 — MODÈLE ÉCONOMIQUE

### Le "sac à dos" — mécanique en 3 étapes

1. Pendant le live, le spectateur touche l'icône **sac à dos** du créateur — **LIVE**
2. Le panneau s'ouvre : couteau, thermomètre, harnais, caméra, tout ce qui sert à cet instant — **LIVE**
3. Un lien mène au produit (partenaire ou affiliation). Le créateur touche une part du revenu généré — **LIVE** (feature) / **HYPOTHESIS** (conversion, revenus)

---

### Sources de revenus

**Phase pilote (HYPOTHESIS)** :
- **Affiliation** : Commission sur les achats depuis le sac à dos — Amazon PA API et Awin actifs, revenus à mesurer
- **Marques & équipementiers** : Matériel montré en usage réel, lives soutenus — aucun contrat signé

**Dans les 12 mois (HYPOTHESIS)** :
- **Filières & formation** : Séries de lives "métier" pour chambres de métiers, CFA
- **Territoires** : Présence renforcée Globe, lives d'acteurs locaux pour offices de tourisme

**Au-delà 12 mois (FORECAST)** :
- **Outils créateurs** : Fonctions avancées pour créateurs réguliers (SaaS)
- **Workshops** : Formats interactifs (prototype disponible mais non public)

**Note** : Prix, commissions, partage avec les créateurs → MISSING, à fixer à partir des résultats du pilote.

---

## SECTION 9 — GO-TO-MARKET

### Stratégie cold start (résoudre le problème poule/œuf)

> **Principe** : Recruter des créateurs AVANT d'ouvrir au public. Lives programmés à l'avance. Première région : un territoire où les 3 terrains se croisent (montagne + savoir-faire + tourisme).

**Label** : HYPOTHESIS (stratégie définie, non exécutée)

---

### Acquisition créateurs

**Cibles prioritaires** : Guides de montagne, artisans locaux, chefs de cuisine, musiciens en coulisses

**Protocole** (HYPOTHESIS) :
1. Identifier via réseaux sociaux (Instagram, YouTube)
2. Contact direct avec proposition de valeur claire
3. Accompagnement pour le premier live
4. Feedbacks structurés → amélioration produit

**État actuel** : Nombre de créateurs pilotes actifs → MISSING (D08 — exporter depuis Admin Creator Pilots)

**Objectif** (pitch3.html) : 15–20 créateurs pilotes — C09 : objectif, pas réalité actuelle

---

### Acquisition spectateurs

**Canaux identifiés (HYPOTHESIS)** :
- Partage natif (share sheet intégré, watermark canvas)
- SEO via profils créateurs publics
- QR codes sur les terrains (trails, ateliers, offices de tourisme)
- Partenariats avec filières (relais de communication chambres de métiers)
- Partenariats offices de tourisme (relais digital voyageurs)

---

## SECTION 10 — TRACTION

### État du MVP (LIVE)

✅ Lancer un live depuis un téléphone
✅ Le regarder sur mobile ou ordinateur
✅ Watch, Explore et Globe opérationnels
✅ Profils créateurs et abonnements
✅ Sac à dos : matériel affiché pendant le live
✅ Replay & Recap
⚠️ Remind Me : enregistrement local (pas de notification réelle)
⚠️ Multistream : validé en dev local seulement

---

### Données de traction

> « Pas encore d'utilisateurs publics : le produit est prêt, l'ouverture se fera avec le pilote. »
> _(Citation exacte PDF page 10, Novembre 2026)_

**Ce que le pilote doit prouver** :
- Les spectateurs reviennent-ils ? (Part de retour sous 7 jours)
- Le live retient-il ? (Temps moyen passé par live)
- Les créateurs diffusent-ils souvent ? (Lives par créateur/mois)
- Le sac à dos convertit-il ? (Clics et achats depuis le panneau)

**Métriques réelles actuelles** : MISSING (D02 — toutes à exporter depuis Firebase)

---

### Plan de validation — Hypothèses H01–H10

(voir `ASSUMPTIONS_AND_VALIDATION.md` pour le détail complet)

**Hypothèses clés (HYPOTHESIS)** :
- H01 : Le format POV retient plus que le live face caméra
- H03 : L'entrée par activité > entrée par compte pour découvrir un inconnu
- H04 : Le Globe génère une découverte géographique organique
- H05 : Le sac à dos génère des clics d'achat significatifs

---

## SECTION 11 — ÉQUIPE

### Alexandre Ranson — Cofondateur, Produit & Technologie

> Formation en informatique et génie logiciel, parcours dans la musique et la production. Il porte le produit et son développement technique : architecture, diffusion live, expérience utilisateur.

**Compétences** : Produit, Développement, Vidéo live, UX, Production audio-vidéo

**Expérience internationale** : Mentionnée — durée, pays, nature précise à compléter (D01)
**Expérience industrie musicale** : New York, production — projets, artistes, labels à préciser (D01)

**Label** : Rôle LIVE / Biographie détaillée MISSING

---

### Cécilia Ranson — Cofondatrice, Marketing, Stratégie & Partenariats

> Expérience en marketing, stratégie et développement de marché, notamment chez leboncoin. Sur Vuvio : positionnement, partenariats avec marques, filières et territoires, communauté de créateurs.

**Compétences** : Marketing, Stratégie, Partenariats, Communauté

**% temps dédié à Vuvio** : MISSING (D01)
**Formation** : MISSING (D01)

**Label** : Rôle LIVE / Biographie complète MISSING

---

### Déjà fait ensemble (LIVE)
Positionnement, conception et mise en ligne du MVP, choix des terrains de lancement.

### Compétences à renforcer (HYPOTHESIS)
Expertise tourisme et filières métiers, acquisition de créateurs, conseil juridique.

### Accompagnements (MISSING — D04)
- **INCO Émergence** : jury 11-12 décembre — statut à confirmer
- **Builder Factory** : statut à confirmer
- **La Prépa French Tech Grand Paris** : statut à confirmer

---

## SECTION 12 — FINANCEMENT

### Besoin annoncé

**75 000 €** — Source : `pitch3.html`

**Note** : Le PDF officiel (Novembre 2026) dit "Le montant sera établi avec l'incubateur". Contradiction P01 — à trancher.

**Répartition** (pitch3.html, en %) : détail dans le fichier source, chiffres absolus MISSING (D05)

**Utilisation** :
- Infrastructure de diffusion : hébergement et coûts du live
- Pilote : recrutement, équipement, accompagnement créateurs
- Partenariats : marques, filières, territoires, acquisition spectateurs
- Juridique et conformité (droit à l'image, DSA)

**Runway annoncé** : 9–12 mois — cohérence avec rémunération fondateurs à vérifier (C06, D09)

**Label** : HYPOTHESIS (montant à confirmer, cohérence à vérifier)

---

### Ce que nous cherchons

**Accompagnement** (au-delà de l'argent) :
- Business plan et chiffrage du modèle à partir des données du pilote
- Mises en relation : chambres de métiers et CFA, offices de tourisme, marques d'équipement
- Financements non dilutifs : prêts d'honneur, aides à l'innovation
- Appui juridique : droit à l'image, conditions d'utilisation, obligations DSA

**Label** : HYPOTHESIS pour accompagnements souhaités / MISSING pour statuts obtenus

---

## Feuille de route — 18 mois

| Phase | Durée | Objectifs clés | Label |
|---|---|---|---|
| **Un territoire pilote** | 0–6 mois | 1 région pilote (montagne + savoir-faire + tourisme), 1ère cohorte créateurs, lives chaque semaine | HYPOTHESIS |
| **Premiers revenus** | 6–12 mois | Affiliation active sur le sac à dos, 1 partenaire par terrain (marque + filière + office de tourisme), Replay & Recap en production | FORECAST |
| **Étendre** | 12–18 mois | Nouveaux thèmes (lifestyle, mode, événements), outils créateurs réguliers, préparation levée de fonds | FORECAST |

**Label** : HYPOTHESIS / FORECAST — aucune date ferme, tous les jalons dépendent des résultats du pilote

---

## Risques et mitigation (HYPOTHESIS)

| Risque | Mitigation |
|---|---|
| Un live peut être creux | Formats préparés avec le créateur, lives courts, replay des temps forts |
| Réseau faible en extérieur | Qualité adaptative, enregistrement local, replay différé |
| Plateforme à deux faces | Créateurs recrutés avant d'ouvrir au public ; lives programmés à l'avance |
| Droit à l'image & RGPD | Charte de tournage, consentement des personnes filmées, floutage |
| Modération du direct (DSA) | Signalement, coupure de live, modération humaine pendant le pilote |
| Sécurité du créateur | Aucune interaction exigée pendant l'effort ; charte pour les activités à risque |
