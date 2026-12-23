// Style MapLibre Vuvio — porté du prototype de Douglas (_design/globe-maplibre/app.js)
// Deux palettes [jour, nuit] + "dessins du jour" (nature, étalonné, bleu Vuvio).
// Le fond vectoriel vient d'OpenFreeMap (style dark), recoloré au chargement du style
// pour donner la vraie identité Vuvio.
//
// Référence prototype : app.js lignes 119-294.

const SOL = '#0a0f25';
const EAU = '#040918';
const SOL_JOUR = '#eceae4';
const EAU_JOUR = '#a5c6e5';

export const PALETTE = {
  background: { 'background-color': [SOL_JOUR, SOL] },
  water: { 'fill-color': [EAU_JOUR, EAU] },
  waterway: { 'line-color': ['#9dc0e2', '#081433'] },
  landcover_ice_shelf: { 'fill-color': ['#f6f8fb', '#111a38'] },
  landcover_glacier: { 'fill-color': ['#f6f8fb', '#111a38'] },
  landuse_residential: { 'fill-color': ['#e2dfd8', '#0f1636'], 'fill-opacity': [0.6, 0.6] },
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
  'directs-halo': { 'circle-opacity': [0.35, 0.5] },
  'groupes-halo': { 'circle-opacity': [0.22, 0.32] },
};

const TERRE_BLEUE = '#3b5b90';
const MER_BLEUE = '#0d2f66';

export const JOUR_BLEU = {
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
  'directs-halo': { 'circle-opacity': 0.5 },
  'groupes-halo': { 'circle-opacity': 0.32 },
};

export const JOUR_FROID = {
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

export const APPARITION = {
  highway_motorway_casing: 6.5,
  highway_motorway_inner: 6.5,
  highway_major_subtle: 8.5,
  highway_major_casing: 11,
  highway_major_inner: 11,
  highway_minor: 10.5,
  highway_path: 13,
  waterway: 7,
};

export const NOM = ['coalesce', ['get', 'name:fr'], ['get', 'name:latin'], ['get', 'name:en'], ''];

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

export function paletteDe(l) {
  if (PALETTE[l.id]) return PALETTE[l.id];
  if (l.id.startsWith('railway')) return (PALETTE[l.id] = { 'line-color': l.id.endsWith('dashline') ? [SOL_JOUR, SOL] : ['#c2beb5', '#1a2248'] });
  if (l.id.startsWith('place_'))
    return (PALETTE[l.id] = {
      'text-color': l.id.includes('country') ? ['#5b6580', '#7489bd'] : ['#353d50', '#93a3cc'],
      'text-halo-color': ['rgba(255,255,255,.92)', 'rgba(3,6,16,.85)'],
    });
  return null;
}

function composantes(c) {
  if (c[0] === '#') {
    const n = parseInt(c.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const m = c.match(/[\d.]+/g).map(Number);
  return [m[0], m[1], m[2], m.length > 3 ? m[3] : 1];
}
function melange(a, b, w) {
  if (typeof a === 'number') return a + (b - a) * w;
  const x = composantes(a);
  const y = composantes(b);
  return `rgba(${[0, 1, 2].map((i) => Math.round(x[i] + (y[i] - x[i]) * w)).join(',')},${+(x[3] + (y[3] - x[3]) * w).toFixed(3)})`;
}

export function valeurs(id, w, jourStyle) {
  const o = {};
  for (const [k, pair] of Object.entries(PALETTE[id])) {
    const [jour, nuit] = pair;
    const dj = jourStyle === 'vuvio' ? jourBleu(id, k) : jourStyle === 'etalonne' ? jourFroid(id, k) : null;
    const v = melange(dj !== null ? dj : jour, nuit, w);
    o[k] = /^(line|text)-/.test(k) && w < 1
      ? ['interpolate', ['linear'], ['zoom'], 5.6, melange(nuit, nuit, 0), 6.6, v]
      : v;
  }
  if (id === 'background') {
    o['background-color'] = ['interpolate', ['linear'], ['zoom'], 0, '#13265a', 4.6, '#0f1f4a', 6.6, o['background-color']];
  }
  return o;
}

export function teinter(l, sousLaNuit) {
  if (paletteDe(l)) l.paint = Object.assign(l.paint || {}, valeurs(l.id, 1, 'vuvio'));
  if (l.id.startsWith('place_') || l.id === 'water_name') {
    l.layout = l.layout || {};
    l.layout['text-field'] = NOM;
  }
  if (l.id.startsWith('boundary_country')) l.filter = ['all', l.filter, ['!=', ['get', 'maritime'], 1]];
  if (l.id.startsWith('place_country') || l.id === 'place_city_large') l.minzoom = Math.max(l.minzoom || 0, 2.6);
  if (l.id === 'place_state') l.minzoom = Math.max(l.minzoom || 0, 4.5);
  if (l.id === 'boundary_state') l.minzoom = Math.max(l.minzoom || 0, 4.5);
  if (l.id === 'highway_name_motorway') l.minzoom = Math.max(l.minzoom || 0, 9.5);
  if (l.id === 'highway_name_other') l.minzoom = Math.max(l.minzoom || 0, 12);
  if (l.id === 'highway_motorway_inner') {
    l.paint = l.paint || {};
    l.paint['line-width'] = ['interpolate', ['exponential', 1.4], ['zoom'], 6.5, 0.6, 10, 1.6, 14, 5, 20, 30];
  }
  if (l.id === 'highway_motorway_casing') {
    l.paint = l.paint || {};
    l.paint['line-width'] = ['interpolate', ['exponential', 1.4], ['zoom'], 6.5, 0, 10, 2.4, 14, 7, 20, 40];
  }
  if (l.id === 'highway_major_subtle') {
    l.paint = l.paint || {};
    l.paint['line-width'] = ['interpolate', ['linear'], ['zoom'], 8.5, 0.5, 11, 1.5];
  }
  const z = APPARITION[l.id];
  if (z !== undefined) {
    l.minzoom = Math.max(l.minzoom || 0, z);
    const op = typeof (l.paint || {})['line-opacity'] === 'number' ? l.paint['line-opacity'] : 1;
    const pleine = l.id.startsWith('highway_motorway')
      ? ['interpolate', ['linear'], ['zoom'], z, 0, z + 1, 0.5 * op, 10, op]
      : ['interpolate', ['linear'], ['zoom'], z, 0, z + 1, op];
    l.paint = Object.assign(l.paint || {}, { 'line-opacity': pleine });
  }
  if (l.type === 'fill' && (l.minzoom || 0) < 4) sousLaNuit[l.id] = l.minzoom || 0;
}
