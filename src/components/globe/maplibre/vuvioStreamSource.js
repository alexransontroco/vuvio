// Adaptateur données Vuvio → GeoJSON MapLibre pour le globe de Douglas.
// Combine mapStreams (65 items statiques, legacy + POV) + createdLives (Firestore temps réel).
// Marque la distinction live / upcoming / replay (POV enregistrée) via la propriété `kind`.

import { enrichExperience } from '../../../data/experienceTaxonomy.js';
import { mapStreams } from '../../../data/mapStreams.js';
import { ACTIVITY_CATEGORIES } from '../../../data/activityCategories.js';

// IDs qui correspondent à des vidéos pré-enregistrées, pas des vrais directs.
// Dupliqué ici volontairement (source de vérité = WatchPage.jsx, maintenu en parallèle).
// Si WatchPage évolue, mettre à jour ici aussi.
export const DEMO_VIDEO_LIVE_IDS = new Set([
  'guitar-solo-pov-paris',
  'metal-drummer-pov-berlin',
  'piano-pov-dubai',
  'feuchaterton-live-paris',
  'chef-michelin-paris',
  'motorbike-srinagar',
  'horseback-cappadocia',
  'skate-portland',
  'sailor-split',
  'road-cyclist-mallorca',
  'buggy-marrakesh',
  'glacier-guide-iceland',
  'gopro-firefighters-la',
  'hailey-equestrian-tryon',
  'mrt-burgerbar-manchester',
  'muaythai-training-phuket',
  'f16-pilot-miami',
  'gopro-climbing-wall',
  'wingsuit-taschhorn',
  'wingsuit-new-pov',
  'chef-cooking-pov',
  'busy-friday-chef-pov',
  'cetait-chaud-weekend-pov',
  'goggins-mentality-pov',
  'street-food-chengdu-pov',
  'kitchen-service-pov',
  'watercolor-sketch-pov',
  'mtb-ridge-queenstown',
  'honey-hunter-nepal',
]);

function parseViewers(raw) {
  return Number.parseInt(String(raw ?? '0').replace(/\D/g, ''), 10) || 0;
}

function initialsOf(name) {
  if (!name) return '';
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// Teinte stable 0-360 dérivée de l'id (pour le gradient de la pastille).
function hueOf(id) {
  if (!id) return 200;
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h % 360;
}

export function streamKind(stream) {
  if (stream.status === 'upcoming') return 'upcoming';
  if (stream.status === 'recorded-demo' || stream.recorded === true || stream.isLive === false) return 'replay';
  if (DEMO_VIDEO_LIVE_IDS.has(stream.id)) return 'replay';
  return 'live';
}

// Convertit un stream Vuvio en Feature GeoJSON pour MapLibre.
// `c` = family (air/earth/water) pour la coloration ; `v` = viewers numérique ;
// les autres props servent au clustering et à l'ouverture de la fiche.
function toFeature(stream) {
  const enriched = enrichExperience(stream);
  if (!Array.isArray(enriched.coordinates) || enriched.coordinates.length !== 2) return null;
  const kind = streamKind(enriched);
  const activity = ACTIVITY_CATEGORIES.find((category) => category.subcategories.includes(enriched.subcategory));
  const teinte = hueOf(enriched.id);
  const pulseBucket = Math.floor((teinte / 360) * 12);
  return {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: enriched.coordinates },
    properties: {
      id: enriched.id,
      c: enriched.family || 'earth',
      v: parseViewers(enriched.viewers),
      cat: enriched.subcategory || '',
      activityId: activity?.id || '',
      activityColor: activity?.globeColor || activity?.color || (kind === 'live' ? '#42DC89' : kind === 'upcoming' ? '#69D6EB' : '#2DE2E6'),
      kind,
      name: enriched.name || '',
      job: enriched.job || '',
      city: enriched.city || '',
      country: enriched.country || '',
      initials: initialsOf(enriched.name),
      avatar: enriched.avatar || enriched.photo || '',
      image: enriched.image || '',
      teinte,
      pulseBucket,
      pulsePhase: (pulseBucket / 12) * Math.PI * 2,
      pulseImage: `vuvio-live-${activity?.id || 'default'}-${pulseBucket}`,
    },
  };
}

// Teste si un feature passe les filtres actifs.
// `filters` = { activeFamily, activeActivities, activeStatuses }.
// family 'all' + activities vide + statuses ['live'] = tous les directs vivants.
function passesFilters(props, filters) {
  if (!filters) return true;
  const { activeFamily = 'all', activeActivities = [], activeStatuses = ['live'] } = filters;
  const kind = props.kind;
  const statusIn = (needle) => activeStatuses.includes(needle);
  const kindOk =
    (kind === 'live' && statusIn('live')) ||
    (kind === 'upcoming' && statusIn('upcoming')) ||
    (kind === 'replay' && statusIn('replay'));
  if (!kindOk) return false;
  if (activeFamily !== 'all' && props.c !== activeFamily) return false;
  if (activeActivities.length) {
    const sub = props.cat;
    const matches = activeActivities.some((actId) => {
      const act = ACTIVITY_CATEGORIES.find((a) => a.id === actId);
      return act ? act.subcategories.includes(sub) : false;
    });
    if (!matches) return false;
  }
  return true;
}

// Merge Firestore lives and static preview streams, deduplicate by ID and validate coordinates.
export function buildStreamCollection(createdLives = [], filters = null) {
  const seen = new Set();
  const features = [];
  const push = (s) => {
    if (!s?.id || seen.has(s.id)) return;
    const f = toFeature(s);
    if (!f) return;
    if (!passesFilters(f.properties, filters)) {
      seen.add(s.id);
      return;
    }
    features.push(f);
    seen.add(s.id);
  };
  for (const live of createdLives) push(live);
  for (const s of mapStreams) push(s);
  return { type: 'FeatureCollection', features };
}

// Compte par famille et par activité (base : directs 'live' uniquement, pour streamCounts du MapBottomSheet).
export function computeStreamCounts(createdLives = [], activeStatuses = ['live']) {
  const byFamily = { all: 0, air: 0, earth: 0, water: 0 };
  const byActivity = {};
  const seen = new Set();
  const consider = (s) => {
    if (!s?.id || seen.has(s.id)) return;
    seen.add(s.id);
    const f = toFeature(s);
    if (!f || !activeStatuses.includes(f.properties.kind)) return;
    const fam = f.properties.c;
    byFamily.all += 1;
    if (fam && byFamily[fam] !== undefined) byFamily[fam] += 1;
    ACTIVITY_CATEGORIES.forEach((a) => {
      if (a.subcategories.includes(f.properties.cat)) {
        byActivity[a.id] = (byActivity[a.id] ?? 0) + 1;
      }
    });
  };
  for (const live of createdLives) consider(live);
  for (const s of mapStreams) consider(s);
  return { total: byFamily.all, byFamily, byActivity };
}

// Index id → stream enrichi, utilisé par le composant pour ouvrir la fiche sans retoucher à Firestore.
export function buildStreamIndex(createdLives = []) {
  const index = new Map();
  for (const live of createdLives) {
    if (live?.id && !index.has(live.id)) index.set(live.id, enrichExperience(live));
  }
  for (const s of mapStreams) {
    if (s?.id && !index.has(s.id)) index.set(s.id, enrichExperience(s));
  }
  return index;
}
