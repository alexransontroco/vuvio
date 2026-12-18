# Globe MapLibre : essai autonome

Page autonome qui essaie le globe de MapLibre GL JS pour Vuvio, avec des directs simulés. Elle a été faite à part les
11 et 12/12/2026 (six essais successifs), puis déposée ici le 18/12/2026 pour être reprise avant l'intégration.

**Elle ne touche à rien dans l'application** : aucun import depuis `src/`, aucune donnée Firebase, rien dans
`npm run build` (le dossier `_design/` n'est ni dans `src/` ni dans `public/`). Les directs sont tirés au hasard dans
le navigateur.

## Ouvrir la page

- **Dans le serveur de développement de l'application** : `npm run dev`, puis
  **`/_design/globe-maplibre/`** à la suite de l'adresse habituelle, par exemple
  `https://localhost:5173/_design/globe-maplibre/` (`http://` sans `certs/`). **La barre oblique finale compte** :
  sans elle, Vite renvoie l'application.
- **Sans l'application** : servir ce dossier, par exemple `npx serve _design/globe-maplibre` ou
  `python3 -m http.server 8797 --directory _design/globe-maplibre`, puis `http://localhost:8797/`. Ouvrir le fichier
  par un double-clic (`file://`) n'est pas prévu.
- Il faut Internet : les images du globe viennent de la NASA (GIBS) et le plan des rues d'OpenFreeMap.
- Réglages dans l'adresse : `?n=30|300|3000|10000` (nombre de directs, 3 000 par défaut), `&fond=nuit|simple` (jour
  et nuit par défaut), `&jour=nature|etalonne` (bleu Vuvio par défaut), `&pastilles=0`, `&fps=1`,
  `&heure=2026-12-12T16:30Z` (soleil fixé à cette heure, sans mise à jour : pour comparer ou faire des captures).

## Ce qui a été décidé pendant les essais

1. Globe MapLibre seul, nuit NASA Black Marble et plan des rues d'OpenFreeMap, directs simulés, pastilles, vol de mesure.
2. Jour et nuit au soleil réel : chaque tuile mélange l'image de jour et l'image de nuit, mise à jour à chaque heure pleine.
3. Rues claires côté jour, sombres côté nuit, selon l'éclairage au centre de l'écran.
4. Le jour en vraies couleurs faisait perdre l'identité de Vuvio : trois « dessins du jour » proposés ;
   **« Bleu Vuvio » retenu** (par défaut).
5. Avec « Bleu Vuvio », les rues de jour sont bleues aux teintes de l'image : le passage de l'image au plan est continu.
6. **Simplicité** : aucune route sur le globe ; elles apparaissent en fondu quand on s'approche, des plus grandes aux plus petites.

## Ce que fait la page

- **Globe** : MapLibre GL JS 5.24.1 en projection globe, halo doux, sans rotation ni inclinaison.
- **Fond « jour et nuit »** (par défaut) : le soleil réel. Position du soleil calculée dans la page (formules
  simplifiées de l'Almanach astronomique, à 0,1° près) ; chaque tuile du globe mélange l'image de jour NASA Blue Marble
  (relief et fonds marins) et l'image de nuit NASA Black Marble 2016 (tuiles GIBS) : jour là où le soleil est à plus de
  3° au-dessus de l'horizon, nuit à plus de 6° en dessous, crépuscule progressif entre les deux, avec une fine lueur
  orangée. Calcul dans un fil à part (`Worker` et `OffscreenCanvas`, protocole `joursnuit://` de MapLibre ; à défaut,
  dans la page) ; une tuile tout de jour ou tout de nuit n'est pas recalculée. Le halo de l'atmosphère suit le même
  soleil. **Mise à jour à chaque heure pleine** (et au retour sur un onglet resté en veille plus d'une heure) : nouvelle
  couche posée au-dessus de l'ancienne, retirée une fois la nouvelle prête, donc sans trou. Au départ, le globe se
  tourne vers la ligne du crépuscule la plus proche de l'Europe (45° au plus).
- **Dessin du jour** (réglage « Dessin du jour ») : « Bleu Vuvio » (par défaut) repeint la luminosité de l'image de jour
  sur deux dégradés de la marque, la mer du bleu profond au cyan (relief des fonds marins gardé), la terre en bleu acier
  (jamais blanc), avec un trait de côte cyan ; « Étalonné » garde les vraies couleurs, désaturées aux deux tiers et
  refroidies vers le bleu ; « Nature » : l'image de la NASA telle quelle. Rues de jour : avec « Bleu Vuvio », un plan
  **bleu** aux teintes de l'image (terre bleu acier `#3b5b90`, mer bleu profond `#0d2f66`, rues bleu clair, autoroutes
  cyan, noms en blanc) ; avec « Étalonné », un plan clair en tons froids ; avec « Nature », un plan clair aux tons
  chauds. En production, ce dessin se ferait une fois, à la fabrication des tuiles, et non à la volée comme ici.
- L'image s'efface du zoom 4,6 au zoom 6,6 au profit du fond vectoriel d'OpenFreeMap (style `dark`), recoloré par deux
  palettes : rues claires côté jour, bleus de nuit côté nuit. La carte des rues ne se découpe pas le long du
  crépuscule : elle prend la palette de l'éclairage au centre de l'écran, en huit paliers mélangés au crépuscule, avec
  un fondu de 0,7 s (de près, on voit quelques dizaines de kilomètres, et la bande du crépuscule en fait un millier :
  l'écart ne se voit pas). Le style n'est retouché que si le palier change. Côté jour, le bandeau du haut devient
  clair et le logo sombre. Noms en français. « Nuit » : la nuit partout. « Rues seules » : le fond vectoriel sombre à
  tous les zooms.
- **Simplicité du fond** : aucune route sur le globe ni en vue continentale. Les routes apparaissent en fondu quand on
  s'approche : autoroutes au zoom 6,5 (traits fins, à demi effacés jusqu'au zoom 10), grandes routes à 8,5, petites
  rues à 10,5, chemins à 13 ; rivières à 7, frontières des régions à 4,5, numéros d'autoroute à 9,5, noms de rues à 12.
  Pas de fondu des textes (`fadeDuration: 0`) : les nombres des groupes, refaits toutes les 2 s, clignotaient.
- **Directs simulés** : 30, 300, 3 000 ou 10 000, autour de 1 250 villes (Natural Earth), pondérés par la population ;
  catégories Air, Terre, Eau ; spectateurs selon une loi log-normale. Toutes les 2 s : environ 0,4 % des directs
  s'arrêtent (durée moyenne 8 min), d'autres commencent, les spectateurs bougent, puis un seul `setData`. Positions
  arrondies au centième de degré (environ 1 km). Même tirage au départ sur tous les appareils, pour comparer.
- **Groupes** : regroupement de MapLibre (rayon 46 px, jusqu'au zoom 13), dessiné par la carte graphique, couché sur la
  sphère (`circle-pitch-alignment: map`) : au bord du globe, les groupes s'aplatissent au lieu de se chevaucher. Un
  clic zoome ; si les directs ne se séparent jamais (même position arrondie), un clic ouvre leur liste.
- **Pastilles** : pour 10 (téléphone) à 22 (ordinateur) directs proches du centre, un élément DOM (initiales à la place
  de la photo, anneau de la couleur de la catégorie, nombre de spectateurs). Recalculées à la fin d'un mouvement et
  après chaque mise à jour, jamais à chaque image ; celles qui restent visibles ne bougent pas.
- **Fiche** d'un direct, **filtres** par catégorie (les groupes sont recalculés), bouton **planète**.
- **Mesures** (bouton réglages) : compteur d'images par seconde à la demande, et **vol de mesure** de 18 s, le même sur
  chaque appareil (planète → Paris → rue → Tokyo → planète) : images par seconde, images lentes, pire image, tâches
  longues, temps d'affichage, poids des fichiers, appareil et carte graphique ; bouton « Copier les résultats ».

Légèreté : rien d'animé en continu (ni halo qui pulse, ni flou sur la carte), ciel étoilé dessiné une fois, densité de
pixels plafonnée à 2. Sécurité : tous les textes passent par `textContent`, jamais `innerHTML`.

## Limites connues

- Les directs sont calculés dans le navigateur : l'essai ne dit rien du flux côté serveur ni du coût de la base.
- GIBS (NASA) interdit la mise en cache de ses tuiles (`Cache-Control: no-store`) : chaque visite les recharge (la page
  garde en mémoire les 300 dernières pour les mises à jour de l'heure). En production, il faut ses propres tuiles
  (pyramide raster en PMTiles), jour et nuit étalonnés ensemble.
- Le regroupement de MapLibre est calculé à plat (Mercator) : près du bord du globe, des groupes voisins se rapprochent
  à l'écran. Les coucher sur la sphère l'atténue.
- La fluidité se mesure sur un vrai téléphone, avec le vol de mesure (les vérifications de l'essai ont été faites dans
  un navigateur sans carte graphique : elles montrent l'aspect et le fonctionnement, pas la fluidité).

## Reprendre dans l'application React

`maplibre-gl` est déjà dans `package.json` : dans l'application, l'importer depuis le paquet (`import maplibregl from
'maplibre-gl'` et sa feuille de style), et non depuis `lib/`, qui ne sert qu'à cette page autonome.

1. Un composant qui crée la carte une seule fois (`useEffect` avec `[]`, `map.remove()` au démontage) ; la carte reste
   hors de l'état React.
2. Les directs arrivent par le flux (`/globe/streams`) ; on les accumule et on appelle `setData` au plus toutes les 2 s,
   déjà filtrés par catégorie (le filtre d'une couche ne recalcule pas les groupes).
3. Les couches `groupes`, `groupes-nombre`, `directs-point` et leurs halos se reprennent telles quelles (`app.js`,
   `ajouterCouchesDirects`).
4. Les pastilles : éléments DOM posés par `maplibregl.Marker`, mis à jour à `moveend`, jamais un composant React rendu
   à chaque image. La photo du créateur remplace les initiales (image petite, déjà recadrée en rond côté serveur).
5. La position arrive déjà arrondie par le serveur ; le globe ne voit jamais le point GPS exact.

## Fichiers

- `index.html`, `style.css`, `app.js` : la page (JavaScript simple, sans construction ni dépendance).
- `villes.js` : 1 250 villes de Natural Earth (nom, pays, position, population), fabriqué par
  `outils/construire_villes.py`.
- `lib/` : MapLibre GL JS 5.24.1 (`maplibre-gl.js`, `maplibre-gl.css`) et sa licence BSD, tels que dans le paquet npm.
- `outils/reconstruire.sh` : refait `villes.js` et `lib/` depuis leurs sources (Natural Earth figé sur un commit,
  paquet npm de MapLibre) et les compare aux fichiers du dossier, sans rien modifier :
  `sh _design/globe-maplibre/outils/reconstruire.sh` (demande `curl`, `tar` et `python3`). Résultat attendu : quatre
  lignes « identique ».

## Sources et licences

MapLibre GL JS (BSD-3-Clause) · OpenFreeMap (style `dark`, tuiles et polices) · données © contributeurs OpenStreetMap
(ODbL), schéma OpenMapTiles · NASA Blue Marble et Black Marble 2016 par GIBS (images NASA, crédit demandé) · Natural
Earth (domaine public).
