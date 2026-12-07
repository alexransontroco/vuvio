Status: Current
Créé le : 2026-11-26

# Registre des contradictions

Ce registre identifie les informations incohérentes, contradictoires ou ambiguës entre documents.
Chaque entrée doit être résolue avant d'être utilisée dans un pitch.

---

## C01 — Chiffres de marché sans source vérifiable

**Sujet** : TAM/SAM France et Europe

**Document A** : `agents/MARKETS_OVERVIEW.md`
> « France : €18-22M TAM — Largest total »
> « España : €10.7-16M TAM — Highest TAM »
> « Revenue Y1 España : €7.1-10.3M »

**Document B** : `docs/strategy/VISION_AND_POSITIONING.md`
> Aucun chiffre de marché — traite les estimations comme des hypothèses à valider

**Contradiction** : Les chiffres de `MARKETS_OVERVIEW.md` semblent très élevés pour un MVP (€7M+ de revenus en Year 1 en Espagne), et aucune source, URL, date ou méthodologie n'est citée. Ces chiffres ne peuvent pas être présentés à un jury ou investisseur.

**Résolution requise** : Recalculer à partir de sources publiques vérifiables (ex: nombre d'artisans en France × taux de pénétration live × panier moyen), ou marquer comme ESTIMATE/HYPOTHESIS avec confiance faible.

**Priorité** : CRITIQUE

---

## C02 — Statut des fonctionnalités Workshop

**Sujet** : Workshops présentés différemment selon les documents

**Document A** : `ADMIN.md` (oct 2026)
> Workshop en prod, feature flag `VITE_WORKSHOP_ENABLED` — pas public

**Document B** : `docs/strategy/STRATEGIC_DECISIONS.md`
> « Distinguer Community Workshops gratuits et Premium Workshops »

**Document C** : `docs/business/BUSINESS_MODEL.md`
> « Workshops payants : Produit futur, séparé du MVP »

**Document D** : `memory/project_workshop_feature.md`
> « Workshop / Join Activity (nov 2026) : feature flag `VITE_WORKSHOP_ENABLED`, 3 modes »

**Contradiction** : Les workshops sont décrits tantôt comme "produit futur", tantôt comme "feature flag actif". Le statut exact n'est pas clair pour un interlocuteur externe.

**Résolution requise** : Décision officielle — quelle est la définition que l'on présente à l'extérieur ?
Proposition : « Fonctionnalité en développement, prototype interne disponible, non public »

**Priorité** : HAUTE

---

## C03 — Remind Me : local vs notification réelle

**Sujet** : Fonctionnalité "Remind Me" présentée différemment

**Document A** : `ADMIN.md`
> « Notifications (remind_me) : ✅ Prod »

**Document B** : `docs/analytics/first-creator-acquisition-mvp.md`
> « Remind Me visiteur : `saveUpcomingReminder` écrit dans `localStorage` après un délai simulé ; pas de livraison de rappel, pas d'email, pas de mise à jour d'horaire. »
> « Les cartes disent désormais 'Save on this device' / 'Saved on this device' »

**Contradiction** : La fonctionnalité est en prod mais ne livre pas réellement de rappel. Marquer "✅ Prod" peut induire en erreur.

**Résolution requise** : Présenter comme « Enregistrement local en prod — livraison de notifications planifiée » dans les pitchs.

**Priorité** : HAUTE (ne pas présenter comme fonctionnelle à un jury)

---

## C04 — Multistream Instagram : validé vs non validé

**Sujet** : Statut du multistream Instagram

**Document A** : `ADMIN.md`
> « Multistream (Instagram / RTMP) : ⚠️ Déployé, non validé »
> « Première preuve réelle : le propriétaire confirme voir l'image animée et entendre le son dans Instagram Live Producer »

**Document B** : `docs/strategy/STRATEGIC_DECISIONS.md`
> « Multistream : faciliter la venue des créateurs avec leur audience existante ; Instagram d'abord dans les tests »

**Ambiguïté** : Validé sur le Mac du propriétaire mais jamais testé sur appareils mobiles réels ni réseau distant.

**Résolution requise** : Présenter comme « Validé en environnement de développement local — test mobile en cours »

**Priorité** : MOYENNE

---

## C05 — Prévisionnel : Google Sheets vs pitch3

**Sujet** : Données financières

**Document A** : `docs/business/previsionnel-2027-2029.md`
> Simple pointeur vers Google Sheets — pas de données

**Document B** : `_business/pitchdeck-html/pitch3.html`
> Mentionne 75 000 € avec répartition en 5 postes

**Document C** : `src/routes/AdminBusinessPage.jsx`
> Affiche les données du classeur Google Sheets (CA, résultat, MAU)

**Contradiction/lacune** : Le contenu réel du classeur Google Sheets n'est pas accessible dans ce contexte. Les données présentées dans le pitch deck V3 (75k€) et dans le Google Sheets pourraient diverger.

**Résolution requise** : Vérifier que le Google Sheets et le pitch deck V3 sont cohérents. Mettre à jour un des deux si différent.

**Priorité** : CRITIQUE

---

## C06 — Runway 9–12 mois vs budget réel

**Sujet** : Cohérence enveloppe / runway

**Document A** : `pitch3.html`
> « 75 000 € → Runway 9–12 mois »

**Analyse** : Avec 20% pour l'équipe/freelance = 15 000 € pour les personnes. Soit ~1 500 €/mois sur 10 mois pour 2 fondateurs, sans rémunération réelle possible. Cette hypothèse doit être vérifiée : si les fondateurs ne se rémunèrent pas, le runway est plausible. Si une rémunération minimale est prévue, 75 000 € couvre moins de 6 mois.

**Contradiction potentielle** : Le runway annoncé peut être incompatible avec une rémunération des fondateurs.

**Résolution requise** : Clarifier si les 75 000 € incluent ou excluent la rémunération des fondateurs. Revoir la répartition si nécessaire.

**Priorité** : CRITIQUE

---

## C07 — Statut des accompagnements (Builder Factory, La Prépa, INCO)

**Sujet** : Accompagnements entrepreneuriaux

**Sources** : Aucun document dans le repo

**Problème** : Ces trois accompagnements sont mentionnés dans le brief comme des éléments à intégrer, mais aucun document ne précise :
- Builder Factory : candidat ? sélectionné ? en cours ?
- La Prépa French Tech Grand Paris : candidat ? sélectionné ? dates ?
- INCO Émergence : jury le 11-12 déc — candidature confirmée ? dossier soumis ?

**Risque** : Présenter INCO ou French Tech comme des accompagnements acquis avant décision = erreur factuelle grave en jury.

**Résolution requise** : Statut exact de chaque accompagnement à confirmer par les fondateurs.

**Priorité** : CRITIQUE

---

## C08 — "Activity Economy" : concept vs catégorie de marché

**Sujet** : Positionnement "Activity Economy"

**Document A** : `VISION_AND_POSITIONING.md`
> « L'Activity Economy est un cadre de réflexion, pas une catégorie de marché démontrée »

**Risque** : Si ce terme est utilisé devant un jury sans cette nuance, il peut être perçu comme une affirmation de marché établi, ce qui nuirait à la crédibilité.

**Résolution requise** : Utiliser ce terme avec prudence dans les pitchs. Toujours qualifier : « notre cadre de réflexion » ou « l'économie des activités telle que nous la définissons ».

**Priorité** : MOYENNE

---

## C09 — Nombre de créateurs pilotes

**Sujet** : Objectif créateurs pilotes

**Document A** : `pitch3.html`
> « 15 à 20 créateurs pilotes »

**Données disponibles** : Collection Firestore `pilots` — nombre réel non exporté ici

**Problème** : L'objectif "15–20 créateurs pilotes" est un TARGET. Le nombre de créateurs actuellement inscrits comme pilotes n'est pas documenté dans les fichiers du repo. Si des pilotes ont déjà été recrutés, le pitch doit le refléter avec le chiffre réel.

**Résolution requise** : Exporter depuis Admin Creator Pilots le nombre de pilotes actuels par statut (prospect/contacted/onboarding/active).

**Priorité** : HAUTE

---

## C10 — HLS depuis WHIP : validé ou non ?

**Sujet** : Infrastructure streaming

**Document A** : `ADMIN.md`
> « Live créateur (WebRTC WHIP) : ⚠️ Déployé, chemin média à revalider »
> « Viewer HLS Cloudflare CDN : ⚠️ Déployé, dépend de l'ingestion »
> Note : « Cloudflare ne fournit pas HLS depuis WHIP actuellement »

**Risque** : Si la chaîne WHIP → HLS n'est pas validée, les spectateurs ne peuvent pas regarder les lives créateurs via le chemin principal. Ce point est technique mais critique pour la démonstration produit.

**Résolution requise** : Valider le chemin sur appareil réel avant toute démonstration. Identifier le chemin de secours (P2P WebRTC).

**Priorité** : HAUTE (avant toute démo)

---

## Résumé des priorités

| ID | Contradiction | Priorité | Action |
|---|---|---|---|
| C01 | Chiffres de marché sans source | CRITIQUE | Recalculer avec sources vérifiables |
| C02 | Statut workshops ambigu | HAUTE | Décision officielle sur le statut |
| C03 | Remind Me = enregistrement local, pas notification | HAUTE | Reformuler dans les pitchs |
| C04 | Multistream validé localement seulement | MOYENNE | Préciser le statut |
| C05 | Google Sheets vs pitch3 — cohérence ? | CRITIQUE | Vérifier et aligner |
| C06 | Runway 9–12 mois vs rémunération fondateurs | CRITIQUE | Clarifier l'hypothèse |
| C07 | Statut accompagnements non confirmé | CRITIQUE | Vérifier avec fondateurs |
| C08 | "Activity Economy" présenté comme marché | MOYENNE | Qualifier dans les pitchs |
| C09 | Nb créateurs pilotes réels vs objectif | HAUTE | Exporter depuis Admin |
| C10 | Chemin HLS/WHIP non validé sur appareil | HAUTE | Test avant démo |
