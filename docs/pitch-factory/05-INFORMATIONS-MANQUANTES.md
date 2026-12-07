Status: Current
Créé le : 2026-11-26

# Informations manquantes

Liste priorisée des lacunes à combler. Classées par criticité pour les pitchs à venir.

---

## CRITIQUE — Bloquant pour tout pitch

### 1. Biographies structurées des fondateurs

**Manquant** : Les parcours complets d'Alexandre Ranson et Cécilia Ranson ne sont documentés nulle part dans le repo.

**Impact** : Aucun pitch ne peut être présenté sans une slide "Équipe" crédible. C'est l'une des premières questions d'un jury.

**À obtenir** :
- Alexandre : formation, parcours professionnel complet, expérience internationale (pays, durée, nature), expérience industrie musicale (rôles, projets), compétences techniques, genèse de Vuvio
- Cécilia : formation, parcours professionnel, compétences, rôle dans Vuvio, % temps dédié

---

### 2. Données de traction réelles

**Manquant** : Aucun chiffre de traction n'est exporté/documenté dans les fichiers du repo.

**Impact** : Sans données, impossible de répondre à « Qu'avez-vous déjà prouvé ? »

**À obtenir depuis Firebase/Admin** :
- Nombre total d'inscrits (date de référence)
- MAU (ou nombre d'utilisateurs actifs sur les 30 derniers jours)
- Visiteurs uniques (cumul et mois courant)
- Nombre de lives réalisés (par des vrais créateurs, hors mockups)
- Durée moyenne de visionnage
- Nombre de créateurs actifs (ayant diffusé au moins 1 live)
- Nombre de créateurs pilotes par statut (prospect/contacted/active)
- Revenus générés (si non nul)

**Note** : même 10 inscrits et 2 lives réels sont des données valables si présentées honnêtement.

---

### 3. Statut exact des accompagnements

**Manquant** : Builder Factory, La Prépa French Tech Grand Paris, INCO Émergence

**Impact** : Présenter un accompagnement non confirmé comme acquis = erreur factuelle grave en jury.

**À confirmer** :
- Builder Factory : statut actuel (candidat / sélectionné / en cours / terminé / dates)
- La Prépa French Tech Grand Paris : statut (candidat / sélectionné / dates jury)
- INCO Émergence : candidature confirmée ? date exacte du jury (11 ou 12 déc ?) ? dossier soumis ?

---

### 4. Prévisionnel financier détaillé

**Manquant** : Le Google Sheets n'est pas accessible dans ce contexte, et `docs/business/previsionnel-2027-2029.md` est un simple pointeur.

**Impact** : Impossible de vérifier la cohérence des 75 000 €.

**À obtenir** :
- Contenu du Google Sheets (ou screenshot des onglets principaux)
- Répartition précise des 75 000 € en euros absolus (pas seulement en %)
- Hypothèse de rémunération des fondateurs (incluse ou non ?)
- Hypothèse de coûts techniques sur 12 mois
- Plan de trésorerie mensuel
- Apports des fondateurs en capital/CCA

---

### 5. Statut juridique de Vuvio

**Manquant** : Aucun document ne mentionne la forme juridique.

**Impact** : Un financeur ou jury institutionnel demandera systématiquement.

**À confirmer** :
- Forme juridique (SASU, SAS, association ?)
- Date de création
- Capital social
- Siège social
- SIREN/SIRET

---

## HAUTE — Nécessaire pour un pitch solide

### 6. Impact social formalisé (critique pour INCO)

**Manquant** : Théorie du changement, ODD, indicateurs d'impact, bénéficiaires.

**Impact** : Bloquant spécifiquement pour le jury INCO dont l'impact social est le cœur.

**À construire** :
- Théorie du changement : Problème → Action Vuvio → Résultats → Impact
- ODD pertinents avec justification (ODD 4, 8, 10, éventuellement 11)
- 3–5 indicateurs d'impact mesurables adaptés au stade actuel
- Liste des bénéficiaires potentiels identifiés

---

### 7. Estimation de marché sourcée (bottom-up)

**Manquant** : TAM/SAM/SOM avec sources vérifiables.

**À construire** : Approche bottom-up recommandée :
- Nombre d'artisans/indépendants/créateurs potentiels en France
- Nombre de spectateurs potentiels par verticale
- Taux d'adoption estimé avec justification
- SOM réaliste sur 12–18 mois

**Sources à utiliser** (exemples à vérifier) :
- INSEE : nombre d'artisans et professions libérales
- Statista ou similar : taille marché live streaming FR/EU
- Rapport Creator Economy (Signal Fire, ConvertKit, etc.)

---

### 8. Analyse concurrentielle structurée

**Manquant** : Tableau comparatif multicritères avec positions honnêtes.

**À créer** : `docs/strategy/COMPETITIVE_ANALYSIS.md`
Concurrents : TikTok Live, Instagram Live, Twitch, YouTube Live, Meerkat-successeurs, Avec.TV

---

### 9. Création d'un profil créateur pilote (persona concret)

**Manquant** : Un exemple concret de créateur pilote (nom/pseudo, activité, audience existante).

**Impact** : Rend le go-to-market concret et crédible.

---

### 10. Photos des fondateurs (pour les slides)

**Manquant** : Aucune photo trouvée dans le repo.

**À obtenir** : 2 photos professionnelles ou de qualité pour les slides équipe.

---

## MOYENNE — Utile pour compléter les pitchs

### 11. Script oral du pitch INCO (5 minutes)

**Manquant** : Le pitch deck existe visuellement mais aucun script avec minutage.

**À créer** : Script de 5 minutes avec transitions, texte prononcé vs affiché.

---

### 12. Coûts techniques réels ou estimés (Cloudflare, Firebase)

**Manquant** : Les tarifs officiels Cloudflare Stream et Firebase ne sont pas documentés.

**À vérifier** :
- Prix Cloudflare Stream : par minute diffusée/visionnée
- Firebase : Firestore, Storage, Functions — tarifs plan Blaze
- Estimation mensuelle pour le scénario central (ex: 20 créateurs, 2 lives/mois, 30 min, 50 spectateurs)

---

### 13. Contacts créateurs pilotes par statut

**Manquant** : Liste des créateurs pilotes actuels avec leur statut.

**À exporter** depuis `AdminCreatorPilotsPage.jsx` : noms, activités, statuts.

---

### 14. Calendrier de bêta avec critères de succès

**Manquant** : Dates et métriques d'acceptation pour la phase de validation.

**À définir** :
- Date de démarrage de la bêta
- Nombre de participants (créateurs + spectateurs)
- Durée
- Critères de succès chiffrés

---

## BASSE — Pour les versions avancées du pitch

### 15. Stratégie internationale documentée

**Manquant** : Feuille de route internationale avec marchés prioritaires justifiés.

### 16. Modèle Workshop détaillé

**Manquant** : Tarification, commission, processus d'approbation des animateurs.

### 17. Comparaison tarifs partenaires (Amazon PA API, Awin)

**Manquant** : Taux de commission réels des partenaires affiliation.

### 18. Ambition 3 ans (compte de résultat prévisionnel)

**Manquant** : Scénario central 2027–2028–2029 avec hypothèses explicites.

---

## Synthèse — Ordre de résolution

| # | Information manquante | Délai | Responsable |
|---|---|---|---|
| 1 | Biographies fondateurs | Avant 1er déc | Alexandre + Cécilia |
| 2 | Données de traction réelles | Avant 1er déc | Alexandre (export Firebase) |
| 3 | Statut accompagnements (INCO confirmé ?) | IMMÉDIAT | Alexandre |
| 4 | Prévisionnel détaillé / apports | Avant 3 déc | Alexandre |
| 5 | Statut juridique | Avant 3 déc | Alexandre |
| 6 | Impact social + ODD + théorie du changement | Avant 5 déc | Avec Claude |
| 7 | Estimation de marché sourcée | Avant 5 déc | Avec Claude |
| 8 | Analyse concurrentielle | Avant 5 déc | Avec Claude |
| 9 | Photos fondateurs | Avant 7 déc | Alexandre + Cécilia |
| 10 | Script oral INCO 5 min | Avant 8 déc | Avec Claude après données |
