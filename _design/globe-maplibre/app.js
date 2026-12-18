// Vuvio, essai du globe : MapLibre GL JS 5 en projection globe, directs simulés dans le navigateur.
// Tous les textes affichés passent par textContent (jamais innerHTML) : un nom ou un titre ne peut pas injecter de code.
'use strict';
(async () => {
  const VERSION = 'essai 6 du 12/12/2026';
  const $ = s => document.querySelector(s);
  const params = new URLSearchParams(location.search);
  const sansMouvement = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nf = new Intl.NumberFormat('fr-FR');
  const nfCourt = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });
  let regions = null;
  try { regions = new Intl.DisplayNames(['fr'], { type: 'region' }); } catch (e) { /* ancien navigateur */ }
  const pays = iso => { try { return iso && regions ? regions.of(iso) : ''; } catch (e) { return ''; } };
  try { performance.setResourceTimingBufferSize(4000); } catch (e) { /* facultatif */ }

  // Réglages, repris de l'adresse : ?n=10000&fond=nuit|simple&pastilles=0&fps=1&heure=2026-12-12T17:30Z
  const opts = {
    n: [30, 300, 3000, 10000].includes(+params.get('n')) ? +params.get('n') : 3000,
    fond: ['nuit', 'simple'].includes(params.get('fond')) ? params.get('fond') : 'jn',
    // Dessin du jour : nature (l'image de la NASA), etalonne (désaturée, refroidie), vuvio (repeinte aux couleurs de la marque)
    jour: ['nature', 'etalonne'].includes(params.get('jour')) ? params.get('jour') : 'vuvio',
    pastilles: params.get('pastilles') !== '0',
    fps: params.get('fps') === '1',
  };

  // Hasard reproductible : les mêmes directs au départ sur chaque appareil, pour comparer les mesures
  function mulberry32(a) {
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const rnd = mulberry32(20261212);
  const choisir = l => l[Math.floor(rnd() * l.length)];

  // ---------- Directs simulés ----------
  const CATS = {
    air: { nom: 'Air', couleur: '#5ee7ff', titres: ['Parapente au-dessus {de}', 'Montgolfière au lever du jour, {v}', 'Drone sur les toits {de}', 'Coucher de soleil vu du ciel, {v}', 'Saut en parachute {à}', 'Survol {de} en ULM', 'Vol libre au-dessus des collines', 'Cerfs-volants {à}'] },
    terre: { nom: 'Terre', couleur: '#ffa66b', titres: ['Balade de nuit {à}', 'Marché du soir {à}', 'Randonnée autour {de}', 'Street food {à}', 'Concert de rue {à}', 'À vélo dans {v}', 'Vieille ville {de} à pied', 'Trail au lever du soleil', 'Fête de quartier {à}', 'Skate dans les rues {de}'] },
    eau: { nom: 'Eau', couleur: '#a68fff', titres: ['Kayak près {de}', 'Paddle au coucher du soleil, {v}', 'Balade en bateau {à}', 'Bord de l’eau {à}', 'Aviron au petit matin, {v}', 'Pêche à la ligne près {de}', 'Baignade glacée {à}', 'Voile au large'] },
  };
  const PRENOMS = ['Léa', 'Hugo', 'Inès', 'Nathan', 'Chloé', 'Louis', 'Camille', 'Jules', 'Manon', 'Adam', 'Sofia', 'Mateo', 'Yuki', 'Kenji', 'Aiko', 'Priya', 'Arjun', 'Amara', 'Kofi', 'Nia', 'Omar', 'Layla', 'Lucas', 'Ana', 'Diego', 'Valentina', 'Noah', 'Emma', 'Liam', 'Olivia', 'Mia', 'Elias', 'Freya', 'Lars', 'Ingrid', 'Mei', 'Wei', 'Hana', 'Minjun', 'Jiwoo', 'Tomás', 'Lucía', 'Ivan', 'Olga', 'Selin', 'Emre', 'Zara', 'Rafael', 'Bruna', 'Thandiwe', 'Sipho', 'Malia', 'Kai', 'Leila', 'Youssef', 'Nour', 'Aditi', 'Rohan', 'Chiara', 'Matteo'];
  const LETTRES = 'ABCDEFGHJKLMNOPRSTVWZ';
  const deV = v => (/^[aeiouyâéèêîôû]/i.test(v) ? 'd’' : 'de ') + v;
  const titre = (cat, v) => choisir(CATS[cat].titres).replace('{de}', deV(v)).replace('{à}', 'à ' + v).replace('{v}', v);

  const VILLES = window.VILLES;
  const cumul = [];
  { let s = 0; for (const v of VILLES) { s += Math.sqrt(v[4]); cumul.push(s); } }
  function tirerVille() {
    const x = rnd() * cumul[cumul.length - 1];
    let lo = 0, hi = cumul.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cumul[m] < x) lo = m + 1; else hi = m; }
    return VILLES[lo];
  }
  function spectateurs() {
    const g = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    return Math.min(48000, Math.floor(Math.exp(2 + 1.6 * g)));
  }

  const directs = new Map();
  let prochainId = 1;
  function nouveauDirect(depuisMax) {
    const v = tirerVille();
    const x = rnd(), cat = x < .25 ? 'air' : x < .75 ? 'terre' : 'eau';
    const km = (.5 + 9 * rnd() ** 2) * (v[4] > 3e6 ? 1.8 : 1), ang = rnd() * 2 * Math.PI;
    const lat = v[3] + km / 111 * Math.sin(ang);
    const lon = v[2] + km / (111 * Math.max(.15, Math.cos(v[3] * Math.PI / 180))) * Math.cos(ang);
    const prenom = choisir(PRENOMS), lettre = choisir(LETTRES);
    return {
      id: prochainId++, cat,
      // Position approchée : arrondie au centième de degré (environ 1 km), comme le ferait le serveur
      lon: Math.round(lon * 100) / 100, lat: Math.round(lat * 100) / 100,
      ville: v[0], iso: v[1], titre: titre(cat, v[0]),
      createur: prenom + ' ' + lettre + '.', initiales: prenom[0] + lettre,
      teinte: Math.floor(rnd() * 360), spect: spectateurs(),
      debut: Date.now() - rnd() * depuisMax,
    };
  }
  function ajuster(cible, depuisMax) {
    while (directs.size < cible) { const d = nouveauDirect(depuisMax); directs.set(d.id, d); }
    if (directs.size > cible) {
      const ids = [...directs.keys()];
      for (let i = 0; i < directs.size - cible; i++) { const j = i + Math.floor(rnd() * (ids.length - i)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      for (const id of ids.slice(0, ids.length - cible)) directs.delete(id);
    }
  }

  let filtre = 'tous';
  function donnees() {
    const features = [];
    for (const d of directs.values()) {
      if (filtre !== 'tous' && d.cat !== filtre) continue;
      features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [d.lon, d.lat] }, properties: { id: d.id, c: d.cat, v: d.spect } });
    }
    return { type: 'FeatureCollection', features };
  }

  // Toutes les 2 s : quelques directs s'arrêtent (durée moyenne 8 min), d'autres commencent, les spectateurs bougent
  function tour() {
    const p = 2 / (8 * 60);
    for (const d of directs.values()) {
      if (rnd() < p) { directs.delete(d.id); continue; }
      if (rnd() < .5) d.spect = Math.max(0, Math.round(d.spect * (1 + (rnd() - .48) * .1) + (rnd() < .3 ? (rnd() < .55 ? 1 : -1) : 0)));
    }
    ajuster(Math.round(opts.n * (1 + .01 * Math.sin(Date.now() / 53000))), 0);
    envoyer();
  }
  function envoyer() {
    map.getSource('directs').setData(donnees());
    majCompteurs();
    majFiche();
    majPastillesVues();
  }
  function majCompteurs() {
    const n = { tous: directs.size, air: 0, terre: 0, eau: 0 };
    for (const d of directs.values()) n[d.cat]++;
    $('#nbDirects').textContent = nf.format(n.tous);
    for (const k in n) document.querySelector(`[data-n="${k}"]`).textContent = nfCourt.format(n[k]);
  }

  // ---------- Style de la carte : deux palettes, [jour, nuit] ----------
  // Fond vectoriel d'OpenFreeMap (style dark) recoloré : la nuit dans les bleus de la nuit NASA, le jour en rues claires.
  // La carte prend la palette de l'éclairage au centre de l'écran (crépuscule : un mélange des deux).
  const SOL = '#0a0f25', EAU = '#040918', SOL_JOUR = '#eceae4', EAU_JOUR = '#a5c6e5';
  const PALETTE = {
    // Sous l'image du globe, un fond bleu nuit (volume des océans) ; de près, la couleur du sol
    background: { 'background-color': [SOL_JOUR, SOL] },
    water: { 'fill-color': [EAU_JOUR, EAU] },
    waterway: { 'line-color': ['#9dc0e2', '#081433'] },
    landcover_ice_shelf: { 'fill-color': ['#f6f8fb', '#111a38'] },
    landcover_glacier: { 'fill-color': ['#f6f8fb', '#111a38'] },
    landuse_residential: { 'fill-color': ['#e2dfd8', '#0f1636'], 'fill-opacity': [.6, .6] },
    landcover_wood: { 'fill-color': ['#cfe3c6', '#0c1631'] },
    landuse_park: { 'fill-color': ['#d2e6c8', '#0c1631'] },
    building: { 'fill-color': ['#dcd8d0', '#10183a'], 'fill-outline-color': ['#cbc5ba', '#1a2550'] },
    'aeroway-area': { 'fill-color': ['#e2e2e8', '#0d1433'] },
    'aeroway-taxiway': { 'line-color': ['#cfcfd8', '#18213f'] },
    'aeroway-runway-casing': { 'line-color': ['rgba(160,160,176,.6)', 'rgba(80,100,160,.45)'] },
    'aeroway-runway': { 'line-color': ['#c8c8d2', '#141c3a'] },
    road_area_pier: { 'fill-color': [SOL_JOUR, SOL] },
    road_pier: { 'line-color': [SOL_JOUR, SOL] },
    highway_path: { 'line-color': ['#d6d1c6', '#151d3d'] },
    highway_minor: { 'line-color': ['#ffffff', '#18214a'] },
    highway_major_casing: { 'line-color': ['rgba(205,198,184,.95)', 'rgba(3,6,16,.9)'] },
    highway_major_inner: { 'line-color': ['#ffffff', '#26346a'] },
    highway_major_subtle: { 'line-color': ['#e4dfd4', '#1f2b5a'] },
    highway_motorway_casing: { 'line-color': ['rgba(222,176,96,.95)', 'rgba(3,6,16,.9)'] },
    highway_motorway_inner: { 'line-color': ['#fbd690', '#3b5296'] },
    highway_motorway_subtle: { 'line-color': ['#f0d29c', '#1f2b5a'] },
    highway_name_other: { 'text-color': ['#5f6470', '#7180ab'], 'text-halo-color': ['rgba(255,255,255,.95)', 'rgba(6,10,26,1)'] },
    highway_name_motorway: { 'text-color': ['#7d6230', '#8796c2'] },
    water_name: { 'text-color': ['#4f79a8', '#3f5c99'], 'text-halo-color': ['rgba(255,255,255,.7)', 'rgba(4,9,24,.8)'] },
    boundary_state: { 'line-color': ['rgba(120,115,150,.35)', 'rgba(130,170,255,.13)'] },
    'boundary_country_z0-4': { 'line-color': ['rgba(105,95,140,.55)', 'rgba(140,185,255,.28)'] },
    'boundary_country_z5-': { 'line-color': ['rgba(105,95,140,.55)', 'rgba(140,185,255,.3)'] },
    // Couches des directs : contour sombre sur un fond clair, blanc sur un fond sombre
    'directs-point': { 'circle-stroke-color': ['rgba(8,14,32,.9)', 'rgba(255,255,255,.92)'] },
    'directs-halo': { 'circle-opacity': [.35, .5] },
    'groupes-halo': { 'circle-opacity': [.22, .32] },
  };
  // Rues de jour en tons froids, avec les propositions « étalonné » et « bleu Vuvio » (remplacent la couleur de jour)
  const JOUR_FROID = {
    background: { 'background-color': '#e8edf4' },
    water: { 'fill-color': '#a7cbed' },
    waterway: { 'line-color': '#a0c6ea' },
    landuse_residential: { 'fill-color': '#dee5ef' },
    landcover_wood: { 'fill-color': '#cfe1e6' },
    landuse_park: { 'fill-color': '#d3e6e6' },
    building: { 'fill-color': '#d8dfe9', 'fill-outline-color': '#c3cddb' },
    road_area_pier: { 'fill-color': '#e8edf4' },
    road_pier: { 'line-color': '#e8edf4' },
    highway_path: { 'line-color': '#cdd6e2' },
    highway_major_casing: { 'line-color': 'rgba(182,196,216,.95)' },
    highway_major_subtle: { 'line-color': '#d9e1ec' },
    highway_motorway_casing: { 'line-color': 'rgba(72,184,222,.9)' },
    highway_motorway_inner: { 'line-color': '#c4f1fc' },
    highway_motorway_subtle: { 'line-color': '#bfe6f2' },
    highway_name_other: { 'text-color': '#56607a' },
    highway_name_motorway: { 'text-color': '#1f7a9e' },
    water_name: { 'text-color': '#3d72aa' },
    boundary_state: { 'line-color': 'rgba(95,115,165,.35)' },
    'boundary_country_z0-4': { 'line-color': 'rgba(85,100,160,.55)' },
    'boundary_country_z5-': { 'line-color': 'rgba(85,100,160,.55)' },
  };
  // Rues de jour du « bleu Vuvio » : les teintes de l'image du globe (terre bleu acier, mer bleu profond), pour un passage
  // sans rupture de l'image au plan, comme la nuit ; rues bleu clair, autoroutes cyan, noms en blanc
  const TERRE_BLEUE = '#3b5b90', MER_BLEUE = '#0d2f66';
  const JOUR_BLEU = {
    background: { 'background-color': TERRE_BLEUE },
    water: { 'fill-color': MER_BLEUE },
    waterway: { 'line-color': '#164282' },
    landcover_ice_shelf: { 'fill-color': '#8fb0dd' },
    landcover_glacier: { 'fill-color': '#8fb0dd' },
    landuse_residential: { 'fill-color': '#4a6ba2' },
    landcover_wood: { 'fill-color': '#30507f' },
    landuse_park: { 'fill-color': '#335686' },
    building: { 'fill-color': '#5574aa', 'fill-outline-color': '#6886bb' },
    'aeroway-area': { 'fill-color': '#44649a' },
    'aeroway-taxiway': { 'line-color': '#6a88bd' },
    'aeroway-runway-casing': { 'line-color': 'rgba(150,180,230,.5)' },
    'aeroway-runway': { 'line-color': '#7290c4' },
    road_area_pier: { 'fill-color': TERRE_BLEUE },
    road_pier: { 'line-color': TERRE_BLEUE },
    highway_path: { 'line-color': '#5877ad' },
    highway_minor: { 'line-color': '#7e9dd2' },
    highway_major_casing: { 'line-color': 'rgba(24,42,84,.9)' },
    highway_major_inner: { 'line-color': '#a8c3ee' },
    highway_major_subtle: { 'line-color': '#6d8cc2' },
    highway_motorway_casing: { 'line-color': 'rgba(14,90,140,.95)' },
    highway_motorway_inner: { 'line-color': '#93ecff' },
    highway_motorway_subtle: { 'line-color': '#5cc3e6' },
    highway_name_other: { 'text-color': '#e4edff', 'text-halo-color': 'rgba(32,54,98,.95)' },
    highway_name_motorway: { 'text-color': '#c8f7ff' },
    water_name: { 'text-color': '#9fc6ff', 'text-halo-color': 'rgba(8,30,70,.8)' },
    boundary_state: { 'line-color': 'rgba(190,215,255,.25)' },
    'boundary_country_z0-4': { 'line-color': 'rgba(200,225,255,.5)' },
    'boundary_country_z5-': { 'line-color': 'rgba(200,225,255,.5)' },
    'directs-point': { 'circle-stroke-color': 'rgba(255,255,255,.92)' },
    'directs-halo': { 'circle-opacity': .5 },
    'groupes-halo': { 'circle-opacity': .32 },
  };
  function jourBleu(id, k) {
    if (JOUR_BLEU[id] && JOUR_BLEU[id][k] !== undefined) return JOUR_BLEU[id][k];
    if (id.startsWith('railway') && k === 'line-color') return id.endsWith('dashline') ? TERRE_BLEUE : '#6a87ba';
    if (id.startsWith('place_') && k === 'text-color') return id.includes('country') ? '#d5e3ff' : '#f1f6ff';
    if (id.startsWith('place_') && k === 'text-halo-color') return 'rgba(24,44,86,.9)';
    return null;
  }
  function jourFroid(id, k) {
    if (JOUR_FROID[id] && JOUR_FROID[id][k]) return JOUR_FROID[id][k];
    if (id.startsWith('railway') && k === 'line-color') return id.endsWith('dashline') ? '#e8edf4' : '#b7c2d2';
    if (id.startsWith('place_') && k === 'text-color') return id.includes('country') ? '#4a5c86' : '#2b3954';
    return null;
  }
  function paletteDe(l) {
    if (PALETTE[l.id]) return PALETTE[l.id];
    if (l.id.startsWith('railway')) return PALETTE[l.id] = { 'line-color': l.id.endsWith('dashline') ? [SOL_JOUR, SOL] : ['#c2beb5', '#1a2248'] };
    if (l.id.startsWith('place_')) return PALETTE[l.id] = { 'text-color': l.id.includes('country') ? ['#5b6580', '#7489bd'] : ['#353d50', '#93a3cc'], 'text-halo-color': ['rgba(255,255,255,.92)', 'rgba(3,6,16,.85)'] };
    return null;
  }
  // Mélange de deux couleurs (#rrggbb ou rgba) ou de deux nombres ; w = part de la nuit
  function composantes(c) {
    if (c[0] === '#') { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255, 1]; }
    const m = c.match(/[\d.]+/g).map(Number);
    return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1];
  }
  function melange(a, b, w) {
    if (typeof a === 'number') return a + (b - a) * w;
    const x = composantes(a), y = composantes(b);
    return `rgba(${[0, 1, 2].map(i => Math.round(x[i] + (y[i] - x[i]) * w)).join(',')},${+(x[3] + (y[3] - x[3]) * w).toFixed(3)})`;
  }
  function valeurs(id, w) {
    const o = {};
    for (const [k, [jour, nuit]] of Object.entries(PALETTE[id])) {
      const dj = opts.jour === 'vuvio' ? jourBleu(id, k) : opts.jour === 'etalonne' ? jourFroid(id, k) : null;
      const v = melange(dj !== null ? dj : jour, nuit, w);
      // Traits et noms : couleurs de nuit tant que l'image du globe domine (lisibles sur le jour comme sur la nuit),
      // puis celles du centre de l'écran quand le plan des rues prend le relais (zoom 5,6 à 6,6)
      o[k] = /^(line|text)-/.test(k) && w < 1 ? ['interpolate', ['linear'], ['zoom'], 5.6, melange(nuit, nuit, 0), 6.6, v] : v;
    }
    if (id === 'background') o['background-color'] = ['interpolate', ['linear'], ['zoom'], 0, '#13265a', 4.6, '#0f1f4a', 6.6, o['background-color']];
    return o;
  }
  // Noms en français quand la carte les connaît, sinon en alphabet latin ; pas de nom plutôt que des carrés vides
  // (les polices d'OpenFreeMap n'ont pas les caractères chinois)
  const NOM = ['coalesce', ['get', 'name:fr'], ['get', 'name:latin'], ['get', 'name:en'], ''];
  // Simplicité : aucune route sur le globe ; elles apparaissent en fondu quand on s'approche, des plus grandes aux plus
  // petites (zoom où le trait commence à paraître ; il est entier un niveau plus loin). Les rivières aussi, plus tard.
  const APPARITION = {
    highway_motorway_casing: 6.5, highway_motorway_inner: 6.5,
    highway_major_subtle: 8.5, highway_major_casing: 11, highway_major_inner: 11,
    highway_minor: 10.5, highway_path: 13, waterway: 7,
  };
  function teinter(l) {
    if (paletteDe(l)) l.paint = Object.assign(l.paint || {}, valeurs(l.id, 1));
    if (l.id.startsWith('place_') || l.id === 'water_name') l.layout['text-field'] = NOM;
    // Pas de frontières maritimes : elles dessinent des contours au large des côtes
    if (l.id.startsWith('boundary_country')) l.filter = ['all', l.filter, ['!=', ['get', 'maritime'], 1]];
    if (l.id.startsWith('place_country') || l.id === 'place_city_large') l.minzoom = Math.max(l.minzoom || 0, 2.6);
    if (l.id === 'place_state') l.minzoom = Math.max(l.minzoom || 0, 4.5);
    if (l.id === 'boundary_state') l.minzoom = Math.max(l.minzoom || 0, 4.5);
    if (l.id === 'highway_name_motorway') l.minzoom = Math.max(l.minzoom || 0, 9.5);
    if (l.id === 'highway_name_other') l.minzoom = Math.max(l.minzoom || 0, 12);
    // Traits fins tant qu'on est loin : les autoroutes ne prennent leur largeur qu'à l'échelle de la ville
    if (l.id === 'highway_motorway_inner') l.paint['line-width'] = ['interpolate', ['exponential', 1.4], ['zoom'], 6.5, .6, 10, 1.6, 14, 5, 20, 30];
    if (l.id === 'highway_motorway_casing') l.paint['line-width'] = ['interpolate', ['exponential', 1.4], ['zoom'], 6.5, 0, 10, 2.4, 14, 7, 20, 40];
    if (l.id === 'highway_major_subtle') l.paint['line-width'] = ['interpolate', ['linear'], ['zoom'], 8.5, .5, 11, 1.5];
    const z = APPARITION[l.id];
    if (z !== undefined) {
      l.minzoom = Math.max(l.minzoom || 0, z);
      const op = typeof (l.paint || {})['line-opacity'] === 'number' ? l.paint['line-opacity'] : 1;
      // Autoroutes à demi effacées en vue régionale, entières à l'échelle de la ville
      const pleine = l.id.startsWith('highway_motorway') ? ['interpolate', ['linear'], ['zoom'], z, 0, z + 1, .5 * op, 10, op] : ['interpolate', ['linear'], ['zoom'], z, 0, z + 1, op];
      l.paint = Object.assign(l.paint || {}, { 'line-opacity': pleine });
    }
  }
  const NUIT = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png';
  const sousLaNuit = {}; // couches de remplissage cachées sous l'image de nuit (zoom minimal d'origine)

  // ---------- Jour et nuit : le soleil réel ; image de jour de la NASA là où il fait jour, de nuit ailleurs ----------
  const JOUR = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg';
  // Point où le soleil est au zénith [latitude, longitude] (formules simplifiées de l'Almanach astronomique, à 0,1° près)
  function soleil(ms) {
    const R = Math.PI / 180, d = ms / 864e5 - 10957.5;
    const g = (357.529 + .98560028 * d) * R, q = 280.459 + .98564736 * d;
    const L = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = (23.439 - 3.6e-7 * d) * R;
    const dec = Math.asin(Math.sin(e) * Math.sin(L)), ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
    const gmst = 280.46061837 + 360.98564736629 * d;
    return [dec / R, ((ra / R - gmst) % 360 + 540) % 360 - 180];
  }
  // Les trois fonctions suivantes n'utilisent rien d'extérieur : elles sont recopiées telles quelles dans le fil de calcul.
  // Sinus de la hauteur du soleil sur une grille grossière de la tuile : [plus bas, plus haut]
  function bornes(z, x, y, sLat, sLon) {
    const R = Math.PI / 180, monde = 256 * Math.pow(2, z), sd = Math.sin(sLat * R), cd = Math.cos(sLat * R);
    let min = 2, max = -2;
    for (let r = 0; r <= 256; r += 16) {
      const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y * 256 + r) / monde)));
      for (let c = 0; c <= 256; c += 16) {
        const sh = Math.sin(lat) * sd + Math.cos(lat) * cd * Math.cos(((x * 256 + c) / monde * 360 - 180 - sLon) * R);
        if (sh < min) min = sh;
        if (sh > max) max = sh;
      }
    }
    return [min, max];
  }
  // Mélange pixel par pixel (j : jour, remplacé par le résultat ; n : nuit), avec un crépuscule progressif
  function melanger(j, n, z, x, y, sLat, sLon) {
    const R = Math.PI / 180, monde = 256 * Math.pow(2, z), sd = Math.sin(sLat * R), cd = Math.cos(sLat * R);
    const cosH = new Float32Array(256);
    for (let c = 0; c < 256; c++) cosH[c] = Math.cos(((x * 256 + c + .5) / monde * 360 - 180 - sLon) * R);
    for (let r = 0; r < 256; r++) {
      const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y * 256 + r + .5) / monde)));
      const a = Math.sin(lat) * sd, b = Math.cos(lat) * cd;
      for (let c = 0, k = r * 1024; c < 256; c++, k += 4) {
        const sh = a + b * cosH[c];
        // w : part de la nuit, de 0 (soleil à 3° au-dessus de l'horizon) à 1 (6° en dessous)
        let w = (.05 - sh) / .15;
        w = w < 0 ? 0 : w > 1 ? 1 : w * w * (3 - 2 * w);
        // le jour s'assombrit près de l'horizon ; une lueur orangée borde la ligne du crépuscule
        let l = (sh + .1) / .3;
        l = l < 0 ? .3 : l > 1 ? 1 : .3 + .7 * l * l * (3 - 2 * l);
        const dj = (1 - w) * l, o = Math.exp(-sh * sh / .0016) * .5 * (1 - w);
        j[k] = j[k] * dj + n[k] * w + 70 * o;
        j[k + 1] = j[k + 1] * dj + n[k + 1] * w + 28 * o;
        j[k + 2] = j[k + 2] * dj + n[k + 2] * w + 12 * o;
      }
    }
  }
  // Le jour redessiné : 1 = étalonné (couleurs réelles désaturées et refroidies), 2 = bleu Vuvio (luminosité repeinte sur
  // deux dégradés de la marque, l'un pour la mer, l'autre pour la terre) ; 0 = l'image de la NASA telle quelle
  function styliser(j, style) {
    if (style === 2) {
      const rampe = arrets => {
        const t = new Uint8ClampedArray(768);
        for (let v = 0; v < 256; v++) {
          let i = 0;
          while (i < arrets.length - 2 && v > arrets[i + 1][0]) i++;
          const [v0, c0] = arrets[i], [v1, c1] = arrets[i + 1], f = Math.min(1, Math.max(0, (v - v0) / (v1 - v0)));
          for (let k = 0; k < 3; k++) t[v * 3 + k] = c0[k] + (c1[k] - c0[k]) * f;
        }
        return t;
      };
      const mer = rampe([[0, [2, 10, 30]], [25, [5, 22, 58]], [60, [10, 46, 104]], [110, [26, 98, 168]], [170, [70, 160, 214]], [255, [150, 220, 250]]]);
      const terre = rampe([[0, [16, 30, 60]], [50, [38, 64, 110]], [110, [64, 98, 150]], [180, [96, 130, 184]], [255, [128, 160, 208]]]);
      // Masque de la mer : le bleu domine (les neiges, très claires, restent de la terre)
      const n = j.length >> 2, eau = new Uint8Array(n), lum = new Uint8Array(n);
      for (let p = 0, k = 0; p < n; p++, k += 4) {
        const r = j[k], g = j[k + 1], b = j[k + 2], y = (54 * r + 183 * g + 19 * b) >> 8;
        lum[p] = y;
        eau[p] = b > r + 12 && b >= g && y < 200 ? 1 : 0;
      }
      for (let p = 0, k = 0; p < n; p++, k += 4) {
        const t = eau[p] ? mer : terre, y = lum[p] * 3;
        let r = t[y], g = t[y + 1], b = t[y + 2];
        // Trait de côte cyan, la signature de Vuvio : là où la mer touche la terre (voisin de droite ou du dessous)
        const c = p & 255;
        if ((c < 255 && eau[p + 1] !== eau[p]) || (p < n - 256 && eau[p + 256] !== eau[p])) { r += (94 - r) * .55; g += (231 - g) * .55; b += (255 - b) * .55; }
        j[k] = r; j[k + 1] = g; j[k + 2] = b;
      }
    } else if (style === 1) {
      for (let k = 0; k < j.length; k += 4) {
        const r = j[k], g = j[k + 1], b = j[k + 2], y = .2126 * r + .7152 * g + .0722 * b;
        j[k] = (y + (r - y) * .35) * .86;
        j[k + 1] = (y + (g - y) * .35) * .95 + 4;
        j[k + 2] = (y + (b - y) * .35) * 1.08 + 16;
      }
    }
  }
  // Une tuile : jour seul, nuit seule, ou les deux mélangées si le crépuscule la traverse
  async function composer(uJ, uN, z, x, y, sLat, sLon, style, cache) {
    const charger = async u => {
      let b = cache.get(u);
      if (!b) {
        const r = await fetch(u);
        if (!r.ok) throw new Error('tuile ' + r.status);
        b = await r.blob();
        cache.set(u, b);
        if (cache.size > 300) cache.delete(cache.keys().next().value);
      }
      return createImageBitmap(b);
    };
    const [min, max] = bornes(z, x, y, sLat, sLon);
    const jourSeul = min > .25;
    if (jourSeul && !style) return charger(uJ);
    if (max < -.15) return charger(uN);
    const [bj, bn] = await Promise.all([charger(uJ), jourSeul ? null : charger(uN)]);
    const toile = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(256, 256) : Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
    const g = toile.getContext('2d', { willReadFrequently: true });
    g.drawImage(bj, 0, 0, 256, 256);
    const dj = g.getImageData(0, 0, 256, 256);
    bj.close();
    styliser(dj.data, style);
    if (!jourSeul) {
      g.drawImage(bn, 0, 0, 256, 256);
      const dn = g.getImageData(0, 0, 256, 256);
      bn.close();
      melanger(dj.data, dn.data, z, x, y, sLat, sLon);
    }
    g.putImageData(dj, 0, 0);
    return toile.transferToImageBitmap ? toile.transferToImageBitmap() : createImageBitmap(toile);
  }
  // Le calcul se fait dans un fil à part (la carte reste fluide) ; à défaut, dans la page
  const cacheIci = new Map(), travaux = new Map();
  let travailleur = null, numTravail = 0;
  try {
    if (typeof OffscreenCanvas !== 'undefined') {
      const src = [bornes, melanger, styliser, composer].map(f => f.toString()).join('\n') + `
const cache = new Map();
self.onmessage = async e => {
  const d = e.data;
  try { const bmp = await composer(d.uJ, d.uN, d.z, d.x, d.y, d.sLat, d.sLon, d.style, cache); self.postMessage({ id: d.id, bmp }, [bmp]); }
  catch (err) { self.postMessage({ id: d.id, erreur: String((err && err.message) || err) }); }
};`;
      travailleur = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      travailleur.onmessage = e => {
        const tr = travaux.get(e.data.id);
        if (!tr) return;
        travaux.delete(e.data.id);
        if (e.data.bmp) tr.ok(e.data.bmp); else tr.ko(new Error(e.data.erreur));
      };
    }
  } catch (e) { travailleur = null; }
  maplibregl.addProtocol('joursnuit', async params => {
    const [, z, x, y, t, style] = /^joursnuit:\/\/(\d+)\/(\d+)\/(\d+)\?t=(\d+)&s=(\d)/.exec(params.url).map(Number);
    const [sLat, sLon] = soleil(t);
    const remplir = u => u.replace('{z}', z).replace('{x}', x).replace('{y}', y);
    const uJ = remplir(JOUR), uN = remplir(NUIT);
    if (travailleur) {
      try {
        return { data: await new Promise((ok, ko) => { const id = ++numTravail; travaux.set(id, { ok, ko }); travailleur.postMessage({ id, uJ, uN, z, x, y, sLat, sLon, style }); }) };
      } catch (e) { /* le fil de calcul a échoué : on refait le calcul ici */ }
    }
    return { data: await composer(uJ, uN, z, x, y, sLat, sLon, style, cacheIci) };
  });
  const heureFixe = Date.parse(params.get('heure') || '');
  let heureSoleil = isNaN(heureFixe) ? Date.now() : heureFixe, numJN = 1;
  const idJN = () => 'jn-' + numJN;
  const OPACITE_FOND = ['interpolate', ['linear'], ['zoom'], 4.6, 1, 6.6, 0];
  // Lumière de MapLibre placée au vrai soleil (ancrée à la carte) : le halo de l'atmosphère éclaire le côté jour.
  // Repère de MapLibre : x = sin(lon)·cos(lat), y = sin(lat), z = cos(lon)·cos(lat) ; la position est l'opposé du soleil.
  function lumiere() {
    if (opts.fond !== 'jn') return { anchor: 'viewport', position: [1.15, 210, 30] }; // lumière par défaut de MapLibre
    const R = Math.PI / 180, [lat, lon] = soleil(heureSoleil);
    const v = [-Math.sin(lon * R) * Math.cos(lat * R), -Math.sin(lat * R), -Math.cos(lon * R) * Math.cos(lat * R)];
    return { anchor: 'map', position: [1.5, Math.atan2(v[1], v[0]) / R - 90, Math.acos(v[2]) / R] };
  }
  // Halo : moins fort sur un jour redessiné, pour ne pas le voiler de blanc
  const forceHalo = () => opts.fond !== 'jn' ? .55 : opts.jour === 'nature' ? .5 : .35;
  const atmosphere = () => ({ 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, forceHalo(), 4, forceHalo(), 7, 0] });
  const STYLES_JOUR = { nature: 0, etalonne: 1, vuvio: 2 };
  const sourceJN = h => ({ type: 'raster', tiles: [`joursnuit://{z}/{x}/{y}?t=${Math.round(h)}&s=${STYLES_JOUR[opts.jour]}`], tileSize: 256, maxzoom: 8,
    attribution: 'Jour : NASA Blue Marble, nuit : NASA Black Marble 2016 (<a href="https://www.earthdata.nasa.gov/gibs">GIBS</a>)' });
  const coucheJN = id => ({ id, type: 'raster', source: id, maxzoom: 6.7, layout: { visibility: opts.fond === 'jn' ? 'visible' : 'none' },
    paint: { 'raster-opacity': OPACITE_FOND, 'raster-fade-duration': 0, 'raster-contrast': .06 } });
  async function fabriquerStyle() {
    let s;
    try {
      const r = await fetch('https://tiles.openfreemap.org/styles/dark');
      if (!r.ok) throw new Error(r.status);
      s = await r.json();
    } catch (e) {
      s = { version: 8, sources: {}, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', layers: [{ id: 'background', type: 'background' }] };
    }
    delete s.sources.ne2_shaded;
    s.layers = s.layers.filter(l => l.source !== 'ne2_shaded' && l.id !== 'highway_motorway_subtle');
    for (const l of s.layers) {
      teinter(l);
      if (l.type === 'fill' && (l.minzoom || 0) < 4) sousLaNuit[l.id] = l.minzoom || 0;
    }
    s.sources.nuit = { type: 'raster', tiles: [NUIT], tileSize: 256, maxzoom: 8, attribution: 'Nuit : <a href="https://www.earthdata.nasa.gov/gibs">NASA Black Marble 2016, GIBS</a>' };
    const i = s.layers.findIndex(l => l.id === 'waterway');
    s.layers.splice(i < 0 ? 1 : i, 0, {
      id: 'nuit', type: 'raster', source: 'nuit', maxzoom: 6.7, layout: { visibility: opts.fond === 'nuit' ? 'visible' : 'none' },
      paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 4.6, .84, 6.6, 0], 'raster-fade-duration': 0, 'raster-contrast': .12, 'raster-saturation': .15 },
    }, coucheJN(idJN()));
    s.sources[idJN()] = sourceJN(heureSoleil);
    s.projection = { type: 'globe' };
    s.transition = { duration: 700, delay: 0 };
    s.sky = atmosphere();
    s.light = lumiere();
    return s;
  }

  // ---------- Carte ----------
  const VUE = [8, 26];
  function vueDepart() {
    const lonS = soleil(heureSoleil)[1];
    const ecart = l => ((l - VUE[0]) % 360 + 540) % 360 - 180;
    const e = [ecart(lonS + 90), ecart(lonS - 90)].sort((a, b) => Math.abs(a) - Math.abs(b))[0];
    return [VUE[0] + Math.max(-45, Math.min(45, e)), VUE[1]];
  }
  function zoomPlanete() {
    const m = Math.min(innerWidth, innerHeight - 150);
    const diametre = innerWidth < 700 ? .88 * m : .8 * m;
    return Math.log2(diametre / 2 * 2 * Math.PI * Math.cos(VUE[1] * Math.PI / 180) / 512);
  }
  const t = {};
  const map = new maplibregl.Map({
    container: 'carte',
    style: await fabriquerStyle(),
    center: sansMouvement ? vueDepart() : [vueDepart()[0] - 42, 20],
    zoom: zoomPlanete() - (sansMouvement ? 0 : .4),
    minZoom: zoomPlanete() - .8,
    maxZoom: 17.5,
    pixelRatio: Math.min(devicePixelRatio || 1, 2),
    // Pas de fondu des textes : les nombres des groupes, refaits toutes les 2 s, clignoteraient
    fadeDuration: 0,
    attributionControl: { compact: true },
    dragRotate: false, pitchWithRotate: false, touchPitch: false,
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.on('error', e => console.warn('carte :', e.error && e.error.message));

  function couleurGroupes() { return filtre === 'tous' ? '#5ee7ff' : CATS[filtre].couleur; }
  const couleurCat = ['match', ['get', 'c'], 'air', CATS.air.couleur, 'terre', CATS.terre.couleur, CATS.eau.couleur];
  function ajouterCouchesDirects() {
    ajuster(opts.n, 90 * 60e3);
    map.addSource('directs', {
      type: 'geojson', data: donnees(),
      cluster: true, clusterRadius: 46, clusterMaxZoom: 13,
      clusterProperties: { spect: ['+', ['get', 'v']] },
    });
    const taille = (a, b, c, d) => ['step', ['get', 'point_count'], a, 10, b, 100, c, 1000, d];
    map.addLayer({ id: 'groupes-halo', type: 'circle', source: 'directs', filter: ['has', 'point_count'],
      paint: { 'circle-color': couleurGroupes(), 'circle-radius': taille(21, 25, 31, 39), 'circle-blur': 1, 'circle-opacity': .32, 'circle-pitch-alignment': 'map' } });
    map.addLayer({ id: 'groupes', type: 'circle', source: 'directs', filter: ['has', 'point_count'],
      paint: { 'circle-color': 'rgba(6,12,32,.88)', 'circle-radius': taille(13, 16, 20, 25),
        'circle-stroke-width': 1.5, 'circle-stroke-color': couleurGroupes(), 'circle-stroke-opacity': .9, 'circle-pitch-alignment': 'map' } });
    map.addLayer({ id: 'groupes-nombre', type: 'symbol', source: 'directs', filter: ['has', 'point_count'],
      layout: {
        'text-field': ['case', ['>=', ['get', 'point_count'], 1000],
          ['concat', ['number-format', ['/', ['get', 'point_count'], 1000], { locale: 'fr-FR', 'max-fraction-digits': 1 }], ' k'],
          ['to-string', ['get', 'point_count']]],
        'text-font': ['Noto Sans Bold'], 'text-size': ['step', ['get', 'point_count'], 12, 100, 13, 1000, 13.5],
        'text-allow-overlap': true, 'text-ignore-placement': true,
        'text-pitch-alignment': 'map', 'text-rotation-alignment': 'map',
      },
      paint: { 'text-color': '#eef7ff' } });
    map.addLayer({ id: 'directs-halo', type: 'circle', source: 'directs', filter: ['!', ['has', 'point_count']],
      paint: { 'circle-color': couleurCat, 'circle-radius': ['interpolate', ['linear'], ['get', 'v'], 0, 9, 1000, 13, 10000, 17], 'circle-blur': 1, 'circle-opacity': .5, 'circle-pitch-alignment': 'map' } });
    map.addLayer({ id: 'directs-point', type: 'circle', source: 'directs', filter: ['!', ['has', 'point_count']],
      paint: { 'circle-color': couleurCat, 'circle-radius': ['interpolate', ['linear'], ['get', 'v'], 0, 3.8, 100, 4.6, 1000, 5.8, 10000, 7.5],
        'circle-stroke-width': 1.5, 'circle-stroke-color': 'rgba(255,255,255,.92)', 'circle-pitch-alignment': 'map' } });
    map.addLayer({ id: 'directs-choisi', type: 'circle', source: 'directs', filter: ['==', ['get', 'id'], -1],
      paint: { 'circle-radius': 13, 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-width': 2, 'circle-stroke-color': '#ffffff', 'circle-pitch-alignment': 'map' } });
    majCompteurs();
  }
  const choisi = id => map.setFilter('directs-choisi', ['==', ['get', 'id'], id == null ? -1 : id]);

  function majFond() {
    map.setLayoutProperty('nuit', 'visibility', opts.fond === 'nuit' ? 'visible' : 'none');
    for (const id of [idJN(), 'jn-' + (numJN - 1)]) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', opts.fond === 'jn' ? 'visible' : 'none');
    map.setLight(lumiere());
    map.setSky(atmosphere());
    majPalette();
    const image = opts.fond !== 'simple';
    for (const [id, z] of Object.entries(sousLaNuit)) if (map.getLayer(id)) map.setLayerZoomRange(id, image ? 4 : z, 24);
  }
  // À chaque heure pleine : nouvelle couche calculée avec le soleil du moment, posée au-dessus de l'ancienne,
  // qui n'est retirée qu'une fois la nouvelle prête (pas de trou pendant le rechargement)
  let minuterieSoleil = 0;
  function majSoleil() {
    heureSoleil = Date.now();
    remplacerJN();
    majTexteSoleil();
    programmerSoleil();
  }
  function majJour() {
    remplacerJN();
    map.setSky(atmosphere());
    palette = null;
    majPalette();
    document.documentElement.classList.toggle('froid', opts.jour !== 'nature');
  }
  function remplacerJN() {
    const ancien = idJN();
    numJN++;
    const nouveau = idJN();
    map.addSource(nouveau, sourceJN(heureSoleil));
    map.addLayer(coucheJN(nouveau), map.getLayer('waterway') ? 'waterway' : 'groupes-halo');
    let minuterie = 0;
    const surDonnees = e => { if (e.sourceId === nouveau && map.isSourceLoaded(nouveau)) retirer(); };
    const retirer = () => {
      map.off('sourcedata', surDonnees);
      clearTimeout(minuterie);
      if (map.getLayer(ancien)) map.removeLayer(ancien);
      if (map.getSource(ancien)) map.removeSource(ancien);
      map.setLight(lumiere());
      majPalette();
    };
    map.on('sourcedata', surDonnees);
    minuterie = setTimeout(retirer, opts.fond === 'jn' ? 30000 : 0);
  }
  function programmerSoleil() {
    clearTimeout(minuterieSoleil);
    if (isNaN(heureFixe)) minuterieSoleil = setTimeout(majSoleil, 3600e3 - Date.now() % 3600e3 + 1000);
  }
  // Un onglet mis en veille ne déclenche pas ses minuteries à l'heure : on rattrape au retour
  document.addEventListener('visibilitychange', () => { if (!document.hidden && isNaN(heureFixe) && Date.now() - heureSoleil > 3600e3) majSoleil(); });
  // Part de la nuit au centre de l'écran, comme pour l'image du globe. Vue d'ensemble (zoom < 4,2) : palette de nuit,
  // lisible sur le jour comme sur la nuit (seuls les frontières et les noms des pays s'y voient)
  function nuitAuCentre() {
    if (opts.fond !== 'jn' || map.getZoom() < 4.2) return 1;
    const R = Math.PI / 180, c = map.getCenter(), [la, lo] = soleil(heureSoleil);
    const sh = Math.sin(c.lat * R) * Math.sin(la * R) + Math.cos(c.lat * R) * Math.cos(la * R) * Math.cos((c.lng - lo) * R);
    const w = (.05 - sh) / .15;
    return w < 0 ? 0 : w > 1 ? 1 : w * w * (3 - 2 * w);
  }
  // Appelée à chaque mouvement : ne touche au style que si la palette change (huit paliers entre jour et nuit)
  let palette = null;
  function majPalette() {
    const w = Math.round(nuitAuCentre() * 8) / 8;
    if (w === palette) return;
    palette = w;
    for (const id of Object.keys(PALETTE)) if (map.getLayer(id)) for (const [k, v] of Object.entries(valeurs(id, w))) map.setPaintProperty(id, k, v);
    document.documentElement.classList.toggle('jour', w < .5 && opts.jour !== 'vuvio');
  }
  function majTexteSoleil() {
    const h = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(heureSoleil);
    $('#soleilTexte').textContent = isNaN(heureFixe)
      ? `Jour et nuit : soleil de ${h} (heure de l’appareil), mis à jour à chaque heure pleine.`
      : `Jour et nuit : soleil fixé à ${h} par l’adresse.`;
  }

  // ---------- Pastilles : photo et spectateurs pour les directs proches du centre (DOM, recalculées à l'arrêt) ----------
  const pastilles = new Map();
  let attenteIdle = false, enVol = false;
  const maxPastilles = () => innerWidth < 700 ? 10 : 22;
  function majPastilles(complet) {
    if (!opts.pastilles || map.getZoom() < 2.6) { viderPastilles(); return; }
    const c = map.getContainer(), W = c.clientWidth, H = c.clientHeight, cx = W / 2, cy = H * .48;
    const vus = new Map();
    for (const f of map.queryRenderedFeatures({ layers: ['directs-point'] })) {
      const id = f.properties.id;
      if (vus.has(id)) continue;
      const d = directs.get(id);
      if (!d) continue;
      const p = map.project([d.lon, d.lat]);
      if (p.x < 30 || p.x > W - 30 || p.y < 120 || p.y > H - 80) continue;
      vus.set(id, { d, p, score: Math.hypot(p.x - cx, p.y - cy) - 60 * Math.log10(d.spect + 1) });
    }
    const choix = [];
    if (!complet) for (const id of pastilles.keys()) if (vus.has(id)) choix.push(vus.get(id));
    for (const v of [...vus.values()].sort((a, b) => a.score - b.score)) {
      if (choix.length >= maxPastilles()) break;
      if (choix.includes(v) || choix.some(o => Math.abs(o.p.x - v.p.x) < 50 && Math.abs(o.p.y - v.p.y) < 66)) continue;
      choix.push(v);
    }
    const garder = new Set(choix.map(v => v.d.id));
    for (const id of [...pastilles.keys()]) if (!garder.has(id)) retirerPastille(id);
    for (const v of choix) if (!pastilles.has(v.d.id)) poserPastille(v.d);
  }
  function poserPastille(d) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'pastille';
    el.style.setProperty('--c', CATS[d.cat].couleur);
    el.style.setProperty('--h', d.teinte);
    el.setAttribute('aria-label', `${d.titre}, ${d.createur}, ${nf.format(d.spect)} spectateurs`);
    const corps = document.createElement('span'), av = document.createElement('span'), vu = document.createElement('span'), tige = document.createElement('span');
    corps.className = 'corps'; av.className = 'av'; vu.className = 'vu'; tige.className = 'tige';
    av.textContent = d.initiales;
    vu.textContent = nfCourt.format(d.spect);
    corps.append(av, vu, tige);
    el.append(corps);
    el.addEventListener('click', e => { e.stopPropagation(); ouvrirFiche(d.id, el); });
    const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([d.lon, d.lat]).addTo(map);
    pastilles.set(d.id, { marker, el, vu, n: d.spect });
  }
  function retirerPastille(id) {
    const pa = pastilles.get(id);
    if (!pa) return;
    pastilles.delete(id);
    pa.el.classList.add('sortie');
    setTimeout(() => pa.marker.remove(), sansMouvement ? 0 : 200);
  }
  function viderPastilles() { for (const id of [...pastilles.keys()]) retirerPastille(id); }
  function majPastillesVues() {
    for (const [id, pa] of pastilles) {
      const d = directs.get(id);
      if (!d || (filtre !== 'tous' && d.cat !== filtre)) { retirerPastille(id); continue; }
      if (d.spect !== pa.n) { pa.n = d.spect; pa.vu.textContent = nfCourt.format(d.spect); }
    }
    // Le regroupement est recalculé à part : on complète les pastilles un peu après la mise à jour
    setTimeout(() => { if (!map.isMoving() && !enVol) majPastilles(false); }, 400);
  }
  // Après un déplacement, les points ne sont connus qu'une fois les tuiles prêtes
  function apresMouvement() {
    majPastilles(true);
    if (!attenteIdle) { attenteIdle = true; map.once('idle', () => { attenteIdle = false; if (!map.isMoving()) majPastilles(false); }); }
  }

  // ---------- Feuilles : fiche d'un direct, liste d'un groupe, réglages ----------
  let ouverte = null, retourFocus = null, ficheId = null;
  function ouvrirFeuille(id, depuis) {
    for (const f of document.querySelectorAll('.feuille')) if (f.id !== id) f.hidden = true;
    const f = document.getElementById(id);
    if (!ouverte) retourFocus = depuis || document.activeElement;
    f.hidden = false;
    ouverte = id;
    $('#btnEssai').setAttribute('aria-expanded', String(id === 'essai'));
    if (id !== 'fiche') { ficheId = null; choisi(null); }
    f.querySelector('.fermer').focus({ preventScroll: true });
  }
  function fermerFeuilles() {
    if (!ouverte) return;
    for (const f of document.querySelectorAll('.feuille')) f.hidden = true;
    ouverte = null; ficheId = null; choisi(null);
    $('#btnEssai').setAttribute('aria-expanded', 'false');
    if (retourFocus && retourFocus.isConnected && retourFocus !== document.body) retourFocus.focus({ preventScroll: true });
    retourFocus = null;
  }
  for (const b of document.querySelectorAll('[data-fermer]')) b.addEventListener('click', fermerFeuilles);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fermerFeuilles(); });

  const duree = ms => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
  function ouvrirFiche(id, depuis) {
    const d = directs.get(id);
    if (!d) return;
    const f = $('#fiche');
    f.style.setProperty('--c', CATS[d.cat].couleur);
    f.style.setProperty('--h', d.teinte);
    $('#ficheMotif').setAttribute('href', '#ic-' + d.cat);
    $('#ficheTitre').textContent = d.titre;
    $('#ficheAv').textContent = d.initiales;
    $('#ficheCreateur').textContent = d.createur;
    $('#ficheLieu').textContent = [d.ville, pays(d.iso)].filter(Boolean).join(', ');
    $('#ficheCat').textContent = CATS[d.cat].nom;
    ouvrirFeuille('fiche', depuis);
    ficheId = id;
    choisi(id);
    majFiche();
    degager(d, f);
  }
  function majFiche() {
    if (ficheId == null) return;
    const d = directs.get(ficheId), etat = $('#ficheEtat');
    etat.classList.toggle('fini', !d);
    $('#ficheRegarder').disabled = !d;
    if (!d) { etat.textContent = 'TERMINÉ'; $('#ficheDepuis').textContent = 'Le direct vient de s’arrêter'; return; }
    etat.textContent = 'EN DIRECT';
    $('#ficheSpect').textContent = nf.format(d.spect);
    $('#ficheDepuis').textContent = 'depuis ' + duree(Date.now() - d.debut);
  }
  // Si la feuille cache le direct choisi, la carte se décale pour le montrer
  function degager(d, feuille) {
    const r = feuille.getBoundingClientRect(), c = map.getContainer(), W = c.clientWidth, H = c.clientHeight;
    const p = map.project([d.lon, d.lat]);
    if (innerWidth < 700) { if (p.y > r.top - 40) map.easeTo({ center: [d.lon, d.lat], offset: [0, r.top / 2 - H / 2], duration: 500 }); }
    else if (p.x < r.right + 40 && p.y > r.top - 40) map.easeTo({ center: [d.lon, d.lat], offset: [r.right / 2, 0], duration: 500 });
  }
  function ouvrirListe(ids, total) {
    const ds = ids.map(id => directs.get(id)).filter(Boolean).sort((a, b) => b.spect - a.spect);
    const villes = [...new Set(ds.map(d => d.ville))];
    $('#listeTitre').textContent = `${nf.format(total)} directs ${villes.length === 1 ? 'à ' + villes[0] : 'ici'}`;
    const ul = $('#listeDirects');
    ul.replaceChildren();
    for (const d of ds) {
      const li = document.createElement('li'), b = document.createElement('button'), av = document.createElement('span'), tx = document.createElement('span'), ti = document.createElement('b'), so = document.createElement('span'), v = document.createElement('span');
      b.type = 'button';
      b.style.setProperty('--c', CATS[d.cat].couleur);
      b.style.setProperty('--h', d.teinte);
      av.className = 'av'; av.textContent = d.initiales;
      tx.className = 't'; ti.textContent = d.titre; so.textContent = `${d.createur} · ${CATS[d.cat].nom}`;
      v.className = 'v'; v.textContent = nfCourt.format(d.spect);
      tx.append(ti, so); b.append(av, tx, v); li.append(b); ul.append(li);
      b.addEventListener('click', () => ouvrirFiche(d.id));
    }
    ouvrirFeuille('liste');
  }
  function toast(texte) {
    const el = $('#toast');
    el.textContent = texte;
    el.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { el.hidden = true; }, 2600);
  }
  $('#ficheRegarder').addEventListener('click', () => toast('Essai : directs simulés, pas de vidéo.'));

  // ---------- Clics sur la carte ----------
  async function ouvrirGroupe(g) {
    const src = map.getSource('directs'), id = g.properties.cluster_id;
    try {
      const z = await src.getClusterExpansionZoom(id);
      if (z <= 13) map.easeTo({ center: g.geometry.coordinates, zoom: Math.max(z + .3, map.getZoom() + 1), duration: 650 });
      else {
        const feuilles = await src.getClusterLeaves(id, 200, 0);
        ouvrirListe(feuilles.map(f => f.properties.id), g.properties.point_count);
      }
    } catch (e) {
      // Les groupes sont refaits à chaque mise à jour (toutes les 2 s) : si celui-ci vient de disparaître, on s'en rapproche
      map.easeTo({ center: g.geometry.coordinates, zoom: Math.min(map.getZoom() + 2, 14), duration: 650 });
    }
  }
  map.on('click', e => {
    const cible = e.originalEvent.target;
    if (cible.closest && cible.closest('.maplibregl-marker')) return;
    const r = matchMedia('(pointer: coarse)').matches ? 18 : 10;
    const trouves = map.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], { layers: ['groupes', 'directs-point'] });
    if (!trouves.length) { fermerFeuilles(); return; }
    const dist = f => { const p = map.project(f.geometry.coordinates); return Math.hypot(p.x - e.point.x, p.y - e.point.y); };
    const f = trouves.sort((a, b) => dist(a) - dist(b))[0];
    if (f.layer.id === 'groupes') { ouvrirGroupe(f); return; }
    // Plusieurs directs au même endroit (positions arrondies) : la liste plutôt qu'un seul
    const [x, y] = f.geometry.coordinates;
    const ici = [...new Set(trouves.filter(g => g.layer.id === 'directs-point' && g.geometry.coordinates[0] === x && g.geometry.coordinates[1] === y).map(g => g.properties.id))];
    if (ici.length > 1) ouvrirListe(ici, ici.length);
    else ouvrirFiche(f.properties.id);
  });
  for (const couche of ['groupes', 'directs-point']) {
    map.on('mouseenter', couche, () => { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', couche, () => { map.getCanvas().style.cursor = ''; });
  }
  map.on('moveend', () => { if (map.getSource('directs')) apresMouvement(); });

  // ---------- Filtres et boutons ----------
  for (const b of document.querySelectorAll('.filtre')) b.addEventListener('click', () => {
    filtre = b.dataset.cat;
    for (const o of document.querySelectorAll('.filtre')) o.setAttribute('aria-pressed', String(o === b));
    map.setPaintProperty('groupes', 'circle-stroke-color', couleurGroupes());
    map.setPaintProperty('groupes-halo', 'circle-color', couleurGroupes());
    envoyer();
  });
  const vuePlanete = () => ({ center: vueDepart(), zoom: zoomPlanete(), bearing: 0, pitch: 0 });
  $('#btnPlanete').addEventListener('click', () => map.flyTo({ ...vuePlanete(), duration: 1600, essential: true }));
  $('#btnPlus').addEventListener('click', () => map.zoomIn());
  $('#btnMoins').addEventListener('click', () => map.zoomOut());
  $('#btnEssai').addEventListener('click', e => { if (ouverte === 'essai') fermerFeuilles(); else ouvrirFeuille('essai', e.currentTarget); });

  function majAdresse() {
    const p = new URLSearchParams();
    if (opts.n !== 3000) p.set('n', opts.n);
    if (opts.fond !== 'jn') p.set('fond', opts.fond);
    if (opts.jour !== 'vuvio') p.set('jour', opts.jour);
    if (!isNaN(heureFixe)) p.set('heure', params.get('heure'));
    if (!opts.pastilles) p.set('pastilles', '0');
    if (opts.fps) p.set('fps', '1');
    const q = p.toString();
    history.replaceState(null, '', q ? '?' + q : location.pathname);
  }
  function majSegments() {
    for (const g of document.querySelectorAll('.segments')) {
      const k = g.dataset.reglage;
      for (const b of g.querySelectorAll('button')) b.setAttribute('aria-pressed', String(String(opts[k]) === b.dataset.val));
    }
  }
  for (const g of document.querySelectorAll('.segments')) g.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    const k = g.dataset.reglage;
    if (k === 'n') { opts.n = +b.dataset.val; ajuster(opts.n, 90 * 60e3); envoyer(); }
    if (k === 'fond') { opts.fond = b.dataset.val; majFond(); }
    if (k === 'jour' && opts.jour !== b.dataset.val) { opts.jour = b.dataset.val; majJour(); }
    majSegments();
    majAdresse();
  });
  $('#optPastilles').checked = opts.pastilles;
  $('#optPastilles').addEventListener('change', e => { opts.pastilles = e.target.checked; majPastilles(true); majAdresse(); });
  $('#optFps').checked = opts.fps;
  $('#optFps').addEventListener('change', e => { opts.fps = e.target.checked; compteur(); majAdresse(); });
  $('#versionEssai').textContent = VERSION;

  // ---------- Compteur d'images par seconde (seulement s'il est demandé : sa boucle a un coût) ----------
  let boucleFps = 0;
  function compteur() {
    const el = $('#fps');
    cancelAnimationFrame(boucleFps);
    el.hidden = !opts.fps;
    if (!opts.fps) return;
    let n = 0, t0 = performance.now();
    const f = now => {
      n++;
      if (now - t0 >= 1000) { el.textContent = Math.round(n * 1000 / (now - t0)) + ' i/s'; n = 0; t0 = now; }
      boucleFps = requestAnimationFrame(f);
    };
    boucleFps = requestAnimationFrame(f);
  }

  // ---------- Vol de mesure : le même parcours sur chaque appareil ----------
  let derniersResultats = '';
  const attendreIdle = max => new Promise(res => { const to = setTimeout(res, max); map.once('idle', () => { clearTimeout(to); res(); }); });
  const allerA = e => new Promise(res => {
    map.once('moveend', () => res());
    (e.ease ? map.easeTo : map.flyTo).call(map, { center: e.center, zoom: e.zoom, duration: e.duration, essential: true });
  });
  function carteGraphique() {
    try {
      const gl = map.getCanvas().getContext('webgl2') || map.getCanvas().getContext('webgl');
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    } catch (e) { return '?'; }
  }
  function navigateur() {
    const ua = navigator.userAgent;
    const app = (/(iPhone|iPad|Android [\d.]+|Windows NT [\d.]+|Mac OS X [\d_]+|Linux)/.exec(ua) || [''])[0].replace(/_/g, '.');
    const nav = (/(Firefox|Edg|SamsungBrowser|CriOS|Chrome|Version)\/([\d]+)/.exec(ua) || ['', '?', '']);
    return `${nav[1] === 'Version' ? 'Safari' : nav[1]} ${nav[2]} · ${app}`;
  }
  async function vol() {
    if (enVol) return;
    enVol = true;
    fermerFeuilles();
    const voile = $('#vol'), texte = $('#volTexte');
    voile.hidden = false;
    texte.textContent = 'Préparation du vol…';
    map.jumpTo(vuePlanete());
    await attendreIdle(6000);
    const etapes = [
      [{ center: [2.35, 48.86], zoom: 4.5, duration: 3000 }, 'Vers Paris…'],
      [{ center: [2.35, 48.86], zoom: 11, duration: 3000 }, 'Paris…'],
      [{ center: [2.343, 48.857], zoom: 15, duration: 2500 }, 'Au niveau de la rue…'],
      [{ center: [2.372, 48.853], zoom: 15, duration: 1500, ease: true }, 'Au niveau de la rue…'],
      [{ center: [139.75, 35.68], zoom: 5, duration: 4500 }, 'Vers Tokyo…'],
      [{ center: vueDepart(), zoom: zoomPlanete(), duration: 3000 }, 'Retour à la planète…'],
    ];
    const iv = [];
    let actif = true, dernier = 0, rendus = 0, longues = 0, dureeLongues = 0, obs = null;
    const surRendu = () => rendus++;
    map.on('render', surRendu);
    const boucle = now => { if (dernier) iv.push(now - dernier); dernier = now; if (actif) requestAnimationFrame(boucle); };
    requestAnimationFrame(boucle);
    try {
      obs = new PerformanceObserver(l => { for (const e of l.getEntries()) { longues++; dureeLongues += e.duration; } });
      obs.observe({ type: 'longtask' });
    } catch (e) { obs = null; }
    const t0 = performance.now();
    for (const [e, txt] of etapes) { texte.textContent = txt; await allerA(e); }
    actif = false;
    const dureeVol = performance.now() - t0;
    map.off('render', surRendu);
    if (obs) obs.disconnect();
    voile.hidden = true;
    enVol = false;

    const tri = iv.slice(1).sort((a, b) => a - b), somme = tri.reduce((a, b) => a + b, 0);
    const fps = tri.length / (somme / 1000), med = tri[Math.floor(tri.length / 2)];
    const lentes = tri.filter(x => x > 50).length, pire = tri[tri.length - 1];
    let nous = 0;
    for (const r of performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource'))) {
      try { if (new URL(r.name).host === location.host) nous += r.transferSize || 0; } catch (e) { /* adresse illisible */ }
    }
    const verdict = fps >= 50 && lentes <= tri.length * .02 ? ['bon', 'Fluide'] : fps >= 35 ? ['moyen', 'Correct, quelques à-coups'] : ['mauvais', 'Saccadé'];
    const lignes = [
      ['Images par seconde', `${Math.round(fps)} (médiane ${Math.round(1000 / med)})`],
      ['Images lentes (> 50 ms)', `${lentes} sur ${tri.length}`],
      ['Pire image', `${Math.round(pire)} ms`],
      ['Rendus de la carte', `${rendus} en ${(dureeVol / 1000).toFixed(1)} s`],
      ['Tâches longues', obs ? `${longues} (${Math.round(dureeLongues)} ms)` : 'non mesurées ici'],
      ['Globe affiché', t.load ? `${(t.load / 1000).toFixed(1)} s` : '?'],
      ['Carte complète', t.idle ? `${(t.idle / 1000).toFixed(1)} s` : '?'],
      ['Nos fichiers', `${Math.round(nous / 1024)} Ko transférés`],
      ['Réglages', `${nf.format(opts.n)} directs · ${{ jn: 'jour et nuit', nuit: 'nuit', simple: 'rues seules' }[opts.fond]}${opts.fond === 'jn' ? ' (jour ' + { nature: 'nature', etalonne: 'étalonné', vuvio: 'bleu Vuvio' }[opts.jour] + ')' : ''} · pastilles ${opts.pastilles ? 'oui' : 'non'}`],
      ['Écran', `${innerWidth} × ${innerHeight} · densité ${devicePixelRatio}`],
      ['Processeur', `${navigator.hardwareConcurrency || '?'} cœurs${navigator.deviceMemory ? ' · ' + navigator.deviceMemory + ' Go' : ''}`],
      ['Carte graphique', carteGraphique()],
      ['Navigateur', navigateur()],
    ];
    const v = $('#verdict');
    v.className = 'verdict ' + verdict[0];
    v.textContent = verdict[1];
    const dl = $('#mesures');
    dl.replaceChildren();
    for (const [k, val] of lignes) { const dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = val; dl.append(dt, dd); }
    derniersResultats = [`Vuvio, ${VERSION}, vol de mesure : ${verdict[1]}`, ...lignes.map(([k, val]) => `${k} : ${val}`), navigator.userAgent].join('\n');
    $('#resultats').hidden = false;
    ouvrirFeuille('essai');
    $('#resultats').scrollIntoView({ block: 'nearest' });
  }
  $('#btnVol').addEventListener('click', vol);
  $('#btnCopier').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(derniersResultats); toast('Résultats copiés'); }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = derniersResultats; document.body.append(ta); ta.select();
      try { document.execCommand('copy'); toast('Résultats copiés'); } catch (e2) { toast('Copie impossible'); }
      ta.remove();
    }
  });

  // ---------- Ciel étoilé : dessiné une fois (et au redimensionnement), jamais animé ----------
  function ciel() {
    const c = $('#ciel'), dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    c.width = W * dpr; c.height = H * dpr;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    const fond = g.createRadialGradient(W / 2, H * .48, 0, W / 2, H * .48, Math.max(W, H) * .75);
    fond.addColorStop(0, '#0c1a3d'); fond.addColorStop(.42, '#060b1e'); fond.addColorStop(1, '#02040b');
    g.fillStyle = fond;
    g.fillRect(0, 0, W, H);
    const r = mulberry32(7), n = Math.round(W * H / 2300);
    for (let i = 0; i < n; i++) {
      const gros = r() > .93, a = gros ? .55 + r() * .4 : .18 + r() * .45;
      g.fillStyle = `rgba(${200 + r() * 40 | 0},${215 + r() * 30 | 0},255,${a})`;
      g.beginPath();
      g.arc(r() * W, r() * H, gros ? .9 + r() * .7 : .35 + r() * .45, 0, Math.PI * 2);
      g.fill();
    }
  }
  ciel();
  let attenteCiel = 0;
  addEventListener('resize', () => { clearTimeout(attenteCiel); attenteCiel = setTimeout(ciel, 150); });

  // ---------- Départ ----------
  majSegments();
  compteur();
  document.documentElement.classList.toggle('froid', opts.jour !== 'nature');
  map.on('load', () => {
    t.load = performance.now();
    ajouterCouchesDirects();
    majFond();
    map.on('move', majPalette);
    map.once('idle', () => { t.idle = performance.now(); });
    const attrib = document.querySelector('.maplibregl-ctrl-attrib');
    if (attrib) attrib.classList.remove('maplibregl-compact-show');
    if (!sansMouvement) map.easeTo({ center: vueDepart(), zoom: zoomPlanete(), duration: 2200, easing: x => 1 - Math.pow(1 - x, 3) });
    setInterval(tour, 2000);
    majTexteSoleil();
    programmerSoleil();
  });
  window.vuvio = { map, directs, opts, ouvrirFiche, majSoleil, filCalcul: !!travailleur }; // pour les tests
})();
