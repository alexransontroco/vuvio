# Test Plan — Vuvio Onboarding v2 Preview

**Branche:** `feat/onboarding-v2-preview`  
**Port:** 5177  
**URL:** http://localhost:5177/onboarding-v2  
**Date de test:** 2026-12-05

---

## Résumé des restaurations CSS

Tous les styles manquants de Vuvio-Lab ont été restaurés:

✅ Structure grid 3-lignes (header/body/footer)  
✅ Logo Vuvio centré avec offset  
✅ Back button dans header  
✅ Search bar styles  
✅ Équipement tabs & grid  
✅ Bio textarea  
✅ Récap cards & chips  
✅ Footer CTA avec gradient  

---

## Tests à effectuer

### Écran 0: Cover (Welcome)
**Points à vérifier:**
- [ ] Logo Vuvio centré en haut
- [ ] Titre "Bienvenue sur Vuvio" visible
- [ ] Champ nom + avatar upload responsive
- [ ] Bouton "Commencer" au footer
- [ ] Bouton "Skip" en haut à droite actif
- [ ] Montagne décorative visible en bas
- [ ] Pas de débordement sur petit écran

### Écran 1: Interests (Catégories)
**Points à vérifier:**
- [ ] Back button ← visible et fonctionnel
- [ ] Progress bar affiche 1/6
- [ ] Grille 3 colonnes de catégories
- [ ] Cards avec images de fond + gradient overlay
- [ ] Sélection = border cyan + glow
- [ ] Scrollable sans débordement du footer
- [ ] Footer CTA "Suivant" visible

### Écran 2: Activities (Activités)
**Points à vérifier:**
- [ ] Back button fonctionne
- [ ] Progress bar affiche 2/6
- [ ] Chips activités selectionnables
- [ ] "Ajouter une activité personnalisée" button visible
- [ ] Layout responsive mobile/desktop
- [ ] Pas de masquage par footer

### Écran 3: Equipment (Équipement)
**Points à vérifier:**
- [ ] Tabs pour catégories (Camera, Microphone, etc.)
- [ ] Search bar avec placeholder "Rechercher du matériel..."
- [ ] Grille équipement avec icons
- [ ] Boutons "+ Ajouter" sur chaque card
- [ ] "Mon équipement" strip avec items ajoutés
- [ ] Bouton "Ajouter du matériel manuellement" visible
- [ ] Form manual géar avec champs requis
- [ ] Toast de confirmation "Équipement ajouté"

### Écran 4: Bio (Biographie)
**Points à vérifier:**
- [ ] Textarea pour bio (min-height: 140px)
- [ ] Counter "0/500" en bas à droite
- [ ] Suggestions bio (3-5 chips)
- [ ] Chips cliquables = remplissent la textarea
- [ ] Scroll smooth sans masquage du contenu

### Écran 5: Recap (Récapitulatif)
**Points à vérifier:**
- [ ] Carte profil grand (avatar + nom + catégories)
- [ ] Sections: Catégories, Activités, Équipement, Bio
- [ ] Cards catégories avec images + labels
- [ ] Chips pour activités + équipement
- [ ] Bio en italique avec bordure cyan gauche
- [ ] "Éditer" buttons sur chaque section
- [ ] Bouton "Finaliser" prominent au footer

---

## Vérifications de responsive

**Mobile (375px):**
- [ ] Header: logo centré, back/skip visibles
- [ ] Body: pas d'overflow horizontal
- [ ] Footer: CTA pleine largeur (-18px margins)
- [ ] Grilles: 2-3 colonnes max
- [ ] Text: lisible sans zoom

**Tablet (768px):**
- [ ] Layout fluide sans sauts
- [ ] Espaces symétriques
- [ ] Grilles: 3-4 colonnes

**Desktop (1024px+):**
- [ ] Max-width 560px sur ob-body__inner
- [ ] Centré horizontalement
- [ ] Pas d'étirement anormal

---

## Vérifications d'accessibilité

- [ ] Boutons: `aria-label` cohérent
- [ ] Formulaires: labels + descriptions visibles
- [ ] Couleurs: contraste > 4.5:1
- [ ] Focus states visibles (outline ou highlight)
- [ ] Keyboard navigation: Tab parcourt tous les éléments

---

## Flux complet

1. Ouvrir http://localhost:5177/onboarding-v2
2. Remplir le cover (nom + avatar optionnel)
3. Sélectionner 3+ catégories
4. Sélectionner 3+ activités
5. Ajouter 2-3 équipements
6. Remplir bio (~100 caractères)
7. Vérifier récap
8. Cliquer "Finaliser"
9. Vérifier redirection vers /watch

---

## État de développement

**CSS:**
- Restauré depuis Vuvio-Lab ✅
- Structure grid 3-lignes ✅
- Tous les composants ont styles ✅

**À vérifier par dev:**
- Interactions JS (sélection, toggles)
- Validation formulaires
- Submission backend
- Animations transitions

---

## Outils pour capturer
(À générer manuellement sur `localhost:5177`)

- **Mobile:** Chrome DevTools → Device Toolbar (iPhone 12/SE)
- **Snapshots:** F12 → Console → `document.querySelector('.ob-screen').outerHTML` (save as HTML)
- **Performance:** Lighthouse audit

