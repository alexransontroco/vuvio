# Quick Start — Onboarding v2 Testing

**Branch:** `feat/onboarding-v2-preview`  
**Status:** ✅ CSS Restauré, Build OK, Dev Server Actif  
**Date:** 2026-12-05

---

## 🎯 Entrée Rapide

```
http://localhost:5177/onboarding-v2
```

## 6 Écrans à Tester

| # | Nom | URL | Points clés |
|---|-----|-----|-----------|
| 0 | Cover | `?step=0` | Logo centré, nom, avatar |
| 1 | Interests | `?step=1` | Back btn, progress, 3-col grid |
| 2 | Activities | `?step=2` | Chips, custom activity add |
| 3 | Equipment | `?step=3` | Tabs, search, strip, manual form |
| 4 | Bio | `?step=4` | Textarea, counter, suggestions |
| 5 | Recap | `?step=5` | Profile card, sections, edit btns |

---

## ✅ Vérifications Clés

- [ ] **Disposition:** Grid 3-lignes (header auto / body 1fr / footer auto)
- [ ] **Logo:** Centré avec offset -16px
- [ ] **Back button:** Visible écrans 1-5, fonctionnel
- [ ] **Search:** Input visible écran 3
- [ ] **Tabs:** Equipment tabs scrollables
- [ ] **Responsivité:** Mobile (2-3 col) / Tablet (3-4 col) / Desktop (560px max)
- [ ] **Footer:** Ne masque pas contenu (gradient + scroll)
- [ ] **Animations:** Transitions fluides entre écrans

---

## 📱 Responsivité (DevTools)

```
iPhone SE (375px):  2 colonnes, no overflow
iPad (768px):       3-4 colonnes
Desktop (1024px):   560px centered
```

---

## 🔍 Console DevTools

```javascript
// Vérifier la structure grid
document.querySelector('.ob-screen').style.display // → "grid"
getComputedStyle(document.querySelector('.ob-screen')).gridTemplateRows
// → "auto 1fr auto"

// Vérifier le logo offset
getComputedStyle(document.querySelector('.ob-header__brand')).transform
// → "matrix(1, 0, 0, 1, -16, 0)" ou "translateX(-16px)"

// Vérifier les classes CSS chargées
document.querySelectorAll('[class*="ob-"]').length // → beaucoup!
```

---

## 📋 Fichiers de Référence

| Fichier | Contenu |
|---------|---------|
| `CHANTIER_CSS_FINAL_REPORT.md` | Rapport détaillé complet |
| `CSS_RESTORATION_SUMMARY.md` | Résumé des changements |
| `ONBOARDING_TEST_PLAN.md` | Checklist exhaustive 6 écrans |
| `src/styles/pages/onboarding.css` | CSS restauré (1702 lignes, 245 classes) |
| `src/styles/pages/onboarding.css.backup` | Version originale sauvegardée |

---

## 🚀 État Git

- ✅ Branche: `feat/onboarding-v2-preview`
- ✅ Build: Réussi (3m 52s)
- ✅ Dev: Actif port 5177
- ⏳ Aucun commit, main/dev intouchées
- ⏳ Prêt pour validation avant merge

---

## ⚡ Prochaines Étapes

1. **Vérifier** les 6 écrans sur localhost:5177
2. **Tester** responsivité mobile/tablet/desktop
3. **Valider** les interactions (clics, toggles, navigation)
4. **Approuver** ou demander ajustements
5. **Commit** + **Merge** vers dev/main (selon processus)
6. **Déployer** (Firebase hosting)

