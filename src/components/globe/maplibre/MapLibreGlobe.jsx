// Globe MapLibre Vuvio — portage React du prototype de Douglas (_design/globe-maplibre/).
// Phase 1 : MapLibre + projection globe + jour/nuit NASA + Bleu Vuvio + vrais streams Vuvio
// (mapStreams + createdLives) en couches clustering. Click → /watch?live=<id>.
// Pastilles DOM, filtres fins, deeplink, fond étoilé Douglas et commandes de vue.

import { LocateFixed, Minus, Plus } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import '../../../styles/components/maplibre-pastille.css';
import { useNavigate } from 'react-router-dom';
import { PALETTE, teinter, valeurs } from './vuvioMapStyle.js';
import {
  registerSunDayNightProtocol,
  sourceJN,
  coucheJN,
  lumiere,
  atmosphere,
  soleil,
  NUIT_URL,
} from './sunDayNightProtocol.js';
import { buildStreamCollection, buildStreamIndex } from './vuvioStreamSource.js';
import { ACTIVITY_CATEGORIES } from '../../../data/activityCategories.js';

const NF_COURT = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });

const VUE = [8, 26];
const EMPTY_GEOJSON = { type: 'FeatureCollection', features: [] };
const BILLBOARD_CONFIG = Object.freeze({
  planetZoomScale: 1.05,
  paddingLiftPx: 72,
  clusterRadius: 20,
  clusterMinPoints: 3,
  clusterMaxZoom: 13,
  pulseBuckets: 12,
  pulseTextureSize: 64,
  pulsePeriodMs: 1800,
  pulseFrameIntervalMs: 40,
  coreSizePx: 19.5,
  markerSizeZoomEnd: 9.5,
  markerZoomGrowth: 0.45,
  selectedMarkerScale: 1.08,
  maxMobileMarkers: 96,
  maxDesktopMarkers: 128,
  individualZoomSteps: [[3.5, 5.5], [6.5, 7.5], [8.5, 9.5], [10, 10.5], [11, 11.5], [Infinity, 12]],
  clusterExpansionOffset: 0.35,
  clusterTransitionMs: 900,
  liveTransitionBaseMs: 500,
  liveTransitionMinMs: 700,
  liveTransitionMaxMs: 1450,
  liveTransitionZoomFactorMs: 125,
  livePanelOffsetRatio: 0.32,
  deeplinkTransitionMs: 900,
  rotationLongitudeStep: 24,
  rotationStepDurationMs: 9000,
  rotationResumeDelayMs: 2000,
});

function vueDepart(heureSoleil) {
  // Démarrage orienté vers la ligne du crépuscule la plus proche de l'Europe.
  // Formule portée du prototype (app.js lignes 504-509).
  const R = Math.PI / 180;
  const d = heureSoleil / 864e5 - 10957.5;
  const g = (357.529 + 0.98560028 * d) * R;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R;
  const e = (23.439 - 3.6e-7 * d) * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const gmst = 280.46061837 + 360.98564736629 * d;
  const lonS = (((ra / R - gmst) % 360) + 540) % 360 - 180;
  const ecart = (l) => ((l - VUE[0]) % 360 + 540) % 360 - 180;
  const candidats = [ecart(lonS + 90), ecart(lonS - 90)].sort((a, b) => Math.abs(a) - Math.abs(b));
  return [VUE[0] + Math.max(-45, Math.min(45, candidats[0])), VUE[1]];
}

function zoomPlanete(viewport = null, scale = 1) {
  const width = viewport?.clientWidth || window.visualViewport?.width || document.documentElement.clientWidth || window.innerWidth;
  const height = viewport?.clientHeight || window.visualViewport?.height || document.documentElement.clientHeight || window.innerHeight;
  const availableHeight = Math.max(180, height - 150);
  const diameter = Math.min(width * 0.99, availableHeight * 0.945) * scale;
  return Math.log2(((diameter / 2) * 2 * Math.PI * Math.cos((VUE[1] * Math.PI) / 180)) / 512);
}

function globeVerticalPadding(viewport, enabled) {
  if (!enabled || (viewport?.clientWidth || window.innerWidth) >= 700) return 0;
  const width = viewport?.clientWidth || window.visualViewport?.width || window.innerWidth;
  const height = viewport?.clientHeight || window.visualViewport?.height || window.innerHeight;
  const diameter = Math.min(width * 0.99, Math.max(180, height - 150) * 0.945) * BILLBOARD_CONFIG.planetZoomScale;
  const visualViewport = window.visualViewport;
  const viewportBottom = visualViewport ? visualViewport.offsetTop + visualViewport.height : window.innerHeight;
  const navigationTop = document.querySelector('.bottom-nav')?.getBoundingClientRect().top;
  const navigationEdge = Number.isFinite(navigationTop) ? Math.max(0, viewportBottom - navigationTop) : 62;
  const filterHeight = document.querySelector('.vuvio-maplibre-page.is-billboards .gt2-filter-pill')?.getBoundingClientRect().height || 46;
  const maxShift = Math.max(0, height / 2 - diameter / 2 - navigationEdge - filterHeight - 28);
  const targetShift = Math.min(60, Math.max(50, height * 0.07));
  return Math.max(0, Math.round(Math.min(maxShift, targetShift) * 2) - BILLBOARD_CONFIG.paddingLiftPx);
}

function zoomIndividuelSuivant(currentZoom, maxZoom) {
  const next = BILLBOARD_CONFIG.individualZoomSteps.find(([threshold]) => currentZoom < threshold)?.[1] ?? BILLBOARD_CONFIG.individualZoomSteps.at(-1)[1];
  return Math.min(maxZoom, Math.max(currentZoom, next));
}

async function fabriquerStyle(heureSoleil, fond, jourStyle, sousLaNuit) {
  let s;
  try {
    const r = await fetch('https://tiles.openfreemap.org/styles/dark');
    if (!r.ok) throw new Error(r.status);
    s = await r.json();
  } catch {
    s = {
      version: 8,
      sources: {},
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      layers: [{ id: 'background', type: 'background' }],
    };
  }
  delete s.sources.ne2_shaded;
  s.layers = s.layers.filter((l) => l.source !== 'ne2_shaded' && l.id !== 'highway_motorway_subtle');
  for (const l of s.layers) teinter(l, sousLaNuit);

  s.sources.nuit = {
    type: 'raster',
    tiles: [NUIT_URL],
    tileSize: 256,
    maxzoom: 8,
    attribution: 'Nuit : <a href="https://www.earthdata.nasa.gov/gibs">NASA Black Marble 2016, GIBS</a>',
  };

  const i = s.layers.findIndex((l) => l.id === 'waterway');
  const jnId = 'jn-1';
  s.layers.splice(
    i < 0 ? 1 : i,
    0,
    {
      id: 'nuit',
      type: 'raster',
      source: 'nuit',
      maxzoom: 6.7,
      layout: { visibility: fond === 'nuit' ? 'visible' : 'none' },
      paint: {
        'raster-opacity': ['interpolate', ['linear'], ['zoom'], 4.6, 0.84, 6.6, 0],
        'raster-fade-duration': 0,
        'raster-contrast': 0.12,
        'raster-saturation': 0.15,
      },
    },
    coucheJN(jnId, fond === 'jn'),
  );
  s.sources[jnId] = sourceJN(heureSoleil, jourStyle);
  s.projection = { type: 'globe' };
  s.transition = { duration: 700, delay: 0 };
  s.sky = atmosphere(fond, jourStyle);
  s.light = lumiere(heureSoleil, fond);
  return s;
}

const CLUSTER_CATEGORY_PROPERTIES = Object.fromEntries(
  ACTIVITY_CATEGORIES.map(({ id }) => [`activity_${id}`, ['+', ['case', ['==', ['get', 'activityId'], id], 1, 0]]]),
);
const CLUSTER_CATEGORY_COLOR = ['case',
  ...ACTIVITY_CATEGORIES.flatMap(({ id, globeColor, color }) => [
    ['==', ['get', `activity_${id}`], ['get', 'point_count']], globeColor || color,
  ]),
  '#2DE2E6',
];

function addDirectsLayers(map, billboards = false) {
  addLivePulseImages(map, billboards);
  const markerAlignment = billboards ? 'viewport' : 'map';
  const markerPitchScale = billboards ? { 'circle-pitch-scale': 'viewport' } : {};
  if (!map.getSource('directs')) {
    map.addSource('directs', {
      type: 'geojson',
      data: EMPTY_GEOJSON,
      cluster: true,
      clusterRadius: BILLBOARD_CONFIG.clusterRadius,
      clusterMinPoints: billboards ? BILLBOARD_CONFIG.clusterMinPoints : 2,
      clusterMaxZoom: BILLBOARD_CONFIG.clusterMaxZoom,
      clusterProperties: {
        spect: ['+', ['get', 'v']],
        upcomingCount: ['+', ['case', ['==', ['get', 'kind'], 'upcoming'], 1, 0]],
        ...CLUSTER_CATEGORY_PROPERTIES,
      },
    });
  }
  const taille = (a, b, c, d) => ['step', ['get', 'point_count'], a, 10, b, 100, c, 1000, d];

  map.addLayer({
    id: 'groupes-halo',
    type: 'circle',
    source: 'directs',
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': CLUSTER_CATEGORY_COLOR,
      'circle-radius': billboards ? taille(11, 12, 13, 14) : taille(17, 18, 19, 20),
      'circle-blur': 1,
      'circle-opacity': 0.32,
      'circle-pitch-alignment': markerAlignment,
      ...markerPitchScale,
    },
  });
  map.addLayer({
    id: 'groupes',
    type: 'circle',
    source: 'directs',
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': ['case', ['>', ['get', 'upcomingCount'], 0], 'rgba(18,14,39,.91)', 'rgba(6,12,32,.88)'],
      'circle-radius': billboards ? taille(9, 10, 11, 12) : taille(13, 14, 15, 16),
      'circle-stroke-width': 1,
      'circle-stroke-color': CLUSTER_CATEGORY_COLOR,
      'circle-stroke-opacity': 0.9,
      'circle-pitch-alignment': markerAlignment,
      ...markerPitchScale,
    },
  });
  if (billboards) {
    map.addLayer({
      id: 'groupes-relief-billboards',
      type: 'circle',
      source: 'directs',
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': CLUSTER_CATEGORY_COLOR,
        'circle-radius': taille(4, 4.5, 5, 5.5),
        'circle-blur': 0.55,
        'circle-opacity': 0.38,
        'circle-translate': [-2, -2],
        'circle-translate-anchor': 'viewport',
        'circle-pitch-alignment': 'viewport',
        'circle-pitch-scale': 'viewport',
      },
    });
  }
  map.addLayer({
    id: 'groupes-nombre',
    type: 'symbol',
    source: 'directs',
    filter: ['has', 'point_count'],
    layout: {
      'text-field': [
        'case',
        ['>=', ['get', 'point_count'], 1000],
        ['concat', ['number-format', ['/', ['get', 'point_count'], 1000], { locale: 'fr-FR', 'max-fraction-digits': 1 }], ' k'],
        ['to-string', ['get', 'point_count']],
      ],
      'text-font': ['Noto Sans Bold'],
      'text-size': billboards ? ['step', ['get', 'point_count'], 13, 100, 13.5, 1000, 14] : ['step', ['get', 'point_count'], 12, 100, 13, 1000, 13.5],
      'text-allow-overlap': true,
      'text-ignore-placement': true,
      'text-pitch-alignment': billboards ? 'viewport' : 'map',
      'text-rotation-alignment': billboards ? 'viewport' : 'map',
    },
    paint: { 'text-color': ['case', ['>', ['get', 'upcomingCount'], 0], '#b8f5ff', '#eef7ff'] },
  });
  map.addLayer({
    id: 'directs-halo',
    type: 'circle',
    source: 'directs',
    filter: ['all', ['!', ['has', 'point_count']], ['!=', ['get', 'kind'], 'live']],
    paint: {
      'circle-color': ['get', 'activityColor'],
      'circle-radius': ['interpolate', ['linear'], ['get', 'v'], 0, 9, 1000, 13, 10000, 17],
      'circle-blur': 1,
      'circle-opacity': ['match', ['get', 'kind'], 'live', 0.16, 'replay', 0.12, 'upcoming', 0.2, 0.16],
      'circle-pitch-alignment': markerAlignment,
      ...markerPitchScale,
    },
  });
  map.addLayer({
    id: 'directs-point',
    type: 'circle',
    source: 'directs',
    filter: ['all', ['!', ['has', 'point_count']], ['!=', ['get', 'kind'], 'live']],
    paint: {
      'circle-color': ['get', 'activityColor'],
      'circle-radius': ['interpolate', ['linear'], ['get', 'v'], 0, 3.1, 100, 3.3, 1000, 3.7, 10000, 4.2],
      'circle-blur': 0.48,
      'circle-opacity': ['match', ['get', 'kind'], 'live', 0.62, 'replay', 0.55, 'upcoming', 0.68, 0.62],
      'circle-stroke-width': 0,
      'circle-stroke-color': 'rgba(0,0,0,0)',
      'circle-pitch-alignment': markerAlignment,
      ...markerPitchScale,
    },
  });
  map.addLayer({
    id: 'directs-pulse',
    type: 'symbol',
    source: 'directs',
    filter: ['all', ['!', ['has', 'point_count']], ['==', ['get', 'kind'], 'live']],
    layout: {
      'icon-image': billboards
        ? ['concat', 'vuvio-live-billboards-', ['case', ['==', ['get', 'activityId'], ''], 'default', ['get', 'activityId']], '-', ['to-string', ['get', 'pulseBucket']]]
        : ['get', 'pulseImage'],
      'icon-size': billboards
        ? ['interpolate', ['linear'], ['zoom'], map.getMinZoom(), 0.732, Math.max(map.getMinZoom() + 0.1, BILLBOARD_CONFIG.markerSizeZoomEnd), 1.08]
        : 0.39,
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'icon-pitch-alignment': billboards ? 'viewport' : 'map',
      'icon-rotation-alignment': billboards ? 'viewport' : 'map',
    },
    paint: {
      'icon-opacity': 0.94,
      'icon-opacity-transition': { duration: 0, delay: 0 },
    },
  });
  map.addLayer({
    id: 'directs-hit',
    type: 'circle',
    source: 'directs',
    filter: ['!', ['has', 'point_count']],
    // Feature queries use the circle geometry, so the hit area does not need visible paint.
    paint: {
      'circle-radius': billboards
        ? ['interpolate', ['linear'], ['zoom'], map.getMinZoom(), 7, Math.max(map.getMinZoom() + 0.1, BILLBOARD_CONFIG.markerSizeZoomEnd), 10]
        : 5,
      'circle-opacity': 0,
      'circle-stroke-width': 0,
      'circle-stroke-opacity': 0,
      'circle-pitch-alignment': markerAlignment,
      ...markerPitchScale,
    },
  });
  map.addLayer({
    id: 'directs-choisi',
    type: 'circle',
    source: 'directs',
    filter: ['==', ['get', 'id'], '__none__'],
    paint: {
      'circle-radius': 13,
      'circle-color': 'rgba(0,0,0,0)',
      'circle-stroke-width': 0,
      'circle-stroke-color': 'rgba(66,232,121,0)',
      'circle-pitch-alignment': markerAlignment,
      ...markerPitchScale,
    },
  });
}

const LIVE_PULSE_BUCKETS = BILLBOARD_CONFIG.pulseBuckets;
const LIVE_PULSE_SIZE = BILLBOARD_CONFIG.pulseTextureSize;
const LIVE_PULSE_RADIUS = new Float32Array(LIVE_PULSE_SIZE * LIVE_PULSE_SIZE);
const LIVE_PULSE_HALO = new Float32Array(LIVE_PULSE_SIZE * LIVE_PULSE_SIZE);
const LIVE_PULSE_EDGE_FADE = new Float32Array(LIVE_PULSE_SIZE * LIVE_PULSE_SIZE);
const LIVE_PULSE_SHADE = new Float32Array(LIVE_PULSE_SIZE * LIVE_PULSE_SIZE);
const LIVE_PULSE_HIGHLIGHT = new Float32Array(LIVE_PULSE_SIZE * LIVE_PULSE_SIZE);
const LIVE_PULSE_SHADE_BILLBOARDS = new Float32Array(LIVE_PULSE_SIZE * LIVE_PULSE_SIZE);
const LIVE_PULSE_HIGHLIGHT_BILLBOARDS = new Float32Array(LIVE_PULSE_SIZE * LIVE_PULSE_SIZE);
const LIVE_PULSE_HALO_BILLBOARDS = new Float32Array(LIVE_PULSE_SIZE * LIVE_PULSE_SIZE);
const LIVE_PULSE_CENTER_BILLBOARDS = new Float32Array(LIVE_PULSE_SIZE * LIVE_PULSE_SIZE);
for (let y = 0; y < LIVE_PULSE_SIZE; y++) {
  for (let x = 0; x < LIVE_PULSE_SIZE; x++) {
    const dx = x + 0.5 - LIVE_PULSE_SIZE / 2;
    const dy = y + 0.5 - LIVE_PULSE_SIZE / 2;
    const index = y * LIVE_PULSE_SIZE + x;
    const radius = Math.hypot(dx, dy);
    const edgeT = Math.max(0, Math.min(1, (31.5 - radius) / 4.5));
    const edgeFade = edgeT * edgeT * (3 - 2 * edgeT);
    const nx = dx / 10.5;
    const ny = dy / 10.5;
    const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
    const light = Math.max(0, nx * -0.39 + ny * -0.47 + nz * 0.79);
    LIVE_PULSE_RADIUS[index] = radius;
    LIVE_PULSE_EDGE_FADE[index] = edgeFade;
    LIVE_PULSE_HALO[index] = radius > 15 ? Math.exp(-(radius - 15) / 15) : 0;
    LIVE_PULSE_SHADE[index] = radius <= 10.5 ? 0.38 + 0.62 * light : 1;
    LIVE_PULSE_HIGHLIGHT[index] = radius <= 10.5
      ? Math.exp(-((dx + 3) ** 2 + (dy + 3) ** 2) / 9) * 0.28
      : 0;
    LIVE_PULSE_SHADE_BILLBOARDS[index] = radius <= 10.5 ? 0.62 + 0.38 * light : 1;
    LIVE_PULSE_HIGHLIGHT_BILLBOARDS[index] = radius <= 10.5
      ? Math.exp(-((dx + 3) ** 2 + (dy + 3) ** 2) / 8) * 0.22
      : 0;
    LIVE_PULSE_HALO_BILLBOARDS[index] = radius > 7 ? Math.exp(-(radius - 7) / 12) : 0;
    LIVE_PULSE_CENTER_BILLBOARDS[index] = Math.exp(-((radius / 4.5) ** 2)) * 0.5;
  }
}

function addLivePulseImages(map, billboards = false) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const period = BILLBOARD_CONFIG.pulsePeriodMs;
  const prefix = billboards ? 'vuvio-live-billboards' : 'vuvio-live';
  const repaintScheduler = { map: null, timer: 0, images: 0 };
  const scheduleRepaint = (mapInstance) => {
    if (!billboards || repaintScheduler.timer || !mapInstance || document.hidden || reducedMotion.matches) return;
    repaintScheduler.timer = window.setTimeout(() => {
      repaintScheduler.timer = 0;
      if (repaintScheduler.map === mapInstance && repaintScheduler.images > 0 && !document.hidden) mapInstance.triggerRepaint();
    }, BILLBOARD_CONFIG.pulseFrameIntervalMs);
  };
  const palettes = new Map([['default', '#42DC89']]);
  for (const category of ACTIVITY_CATEGORIES) {
    palettes.set(category.id, category.globeColor || category.color || '#42DC89');
  }
  for (const [categoryId, color] of palettes) {
    const rgb = color.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i)?.slice(1).map((part) => parseInt(part, 16));
    if (!rgb) continue;
    for (let bucket = 0; bucket < LIVE_PULSE_BUCKETS; bucket++) {
      const id = `${prefix}-${categoryId}-${bucket}`;
      if (map.hasImage(id)) continue;
      const image = {
        width: LIVE_PULSE_SIZE,
        height: LIVE_PULSE_SIZE,
        data: new Uint8Array(LIVE_PULSE_SIZE * LIVE_PULSE_SIZE * 4),
        map: null,
        lastFrame: 0,
        lastReducedMotion: null,
        onAdd(mapInstance) {
          this.map = mapInstance;
          repaintScheduler.map = mapInstance;
          repaintScheduler.images += 1;
        },
        onRemove() {
          this.map = null;
          repaintScheduler.images = Math.max(0, repaintScheduler.images - 1);
          if (!repaintScheduler.images) {
            window.clearTimeout(repaintScheduler.timer);
            repaintScheduler.timer = 0;
            repaintScheduler.map = null;
          }
        },
        render() {
          if (!this.map) return false;
          const reduceMotion = reducedMotion.matches;
          if (document.hidden) return false;
          if (reduceMotion) {
            if (this.lastReducedMotion === true) return false;
          } else {
            const now = performance.now();
            const frameInterval = billboards ? BILLBOARD_CONFIG.pulseFrameIntervalMs : 100;
            if (billboards && now - this.lastFrame < frameInterval) {
              if (!this.map.isMoving()) scheduleRepaint(this.map);
              return false;
            }
            if (!billboards) this.map.triggerRepaint();
            if (now - this.lastFrame < 100 && !billboards) return false;
            this.lastFrame = now;
          }
          const cycle = reduceMotion ? 0.4 : ((performance.now() / period + bucket / LIVE_PULSE_BUCKETS) % 1);
          const pulse = reduceMotion ? 0.72 : billboards
            ? 0.68 + 0.32 * (0.5 + 0.5 * Math.sin(cycle * Math.PI * 2))
            : 0.46 + 0.54 * (0.5 + 0.5 * Math.sin(cycle * Math.PI * 2));
          const waveRadius = 12 + cycle * 17;
          for (let index = 0; index < LIVE_PULSE_RADIUS.length; index++) {
            const radius = LIVE_PULSE_RADIUS[index];
            const halo = (billboards ? 0.48 * LIVE_PULSE_HALO_BILLBOARDS[index] : 0.34 * LIVE_PULSE_HALO[index]) * pulse;
            const core = billboards
              ? Math.min(1, Math.exp(-((radius / BILLBOARD_CONFIG.markerSizeZoomEnd) ** 2) * 1.15) * pulse * 1.25)
              : Math.max(0, Math.min(1, (10.5 - radius) / 1.7)) * pulse;
            const wave = Math.exp(-1 * (((radius - waveRadius) / (billboards ? 4.5 : 1.7)) ** 2))
              * (billboards ? 0.34 : 0.56) * (1 - cycle);
            const alpha = Math.min(1, Math.max(core, halo, wave) * LIVE_PULSE_EDGE_FADE[index]);
            const pixelIndex = index * 4;
            const shade = billboards ? LIVE_PULSE_SHADE_BILLBOARDS[index] : LIVE_PULSE_SHADE[index];
            const highlight = billboards
              ? LIVE_PULSE_HIGHLIGHT_BILLBOARDS[index] + LIVE_PULSE_CENTER_BILLBOARDS[index]
              : LIVE_PULSE_HIGHLIGHT[index];
            this.data[pixelIndex] = alpha ? Math.round(rgb[0] * shade + (255 - rgb[0]) * highlight) : 0;
            this.data[pixelIndex + 1] = alpha ? Math.round(rgb[1] * shade + (255 - rgb[1]) * highlight) : 0;
            this.data[pixelIndex + 2] = alpha ? Math.round(rgb[2] * shade + (255 - rgb[2]) * highlight) : 0;
            this.data[pixelIndex + 3] = Math.round(alpha * 255);
          }
          if (!this.lastFrame) this.lastFrame = performance.now() || 1;
          this.lastReducedMotion = reduceMotion;
          if (billboards && !this.map.isMoving()) scheduleRepaint(this.map);
          return true;
        },
      };
      map.addImage(id, image);
    }
  }
}

function nuitAuCentre(map, heureSoleil, fond) {
  if (fond !== 'jn' || map.getZoom() < 4.2) return 1;
  const R = Math.PI / 180;
  const c = map.getCenter();
  const [la, lo] = soleil(heureSoleil);
  const sh = Math.sin(c.lat * R) * Math.sin(la * R) + Math.cos(c.lat * R) * Math.cos(la * R) * Math.cos((c.lng - lo) * R);
  const w = (0.05 - sh) / 0.15;
  return w < 0 ? 0 : w > 1 ? 1 : w * w * (3 - 2 * w);
}

export default function MapLibreGlobe({
  initialFond = 'jn',
  initialJour = 'vuvio',
  onStreamSelect,
  activeFamily = 'all',
  activeActivities = [],
  activeStatuses = ['live'],
  createdLives = [],
  recordedDemos = [],
  focusLiveId = null,
  onFocusArrived,
  controlsVisible = true,
  panelState = 'closed',
  billboards = false,
  disableAutoRotation = false,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const streamIndexRef = useRef(new Map());
  const pastillesRef = useRef(new Map());
  const rotationControlRef = useRef(null);
  const initialViewRef = useRef(null);
  const [ready, setReady] = useState(false);
  const navigate = useNavigate();

  const streamCollection = useMemo(
    () => buildStreamCollection([...createdLives, ...recordedDemos], { activeFamily, activeActivities, activeStatuses }),
    [createdLives, recordedDemos, activeFamily, activeActivities, activeStatuses],
  );

  // Index pour ouvrir la fiche sans requête supplémentaire
  useEffect(() => {
    streamIndexRef.current = buildStreamIndex([...createdLives, ...recordedDemos]);
  }, [createdLives, recordedDemos]);
  // Création map (une seule fois)
  useEffect(() => {
    if (mapRef.current || !containerRef.current) return;
    let cancelled = false;
    let disposeStarfield = () => {};
    let disposeInteraction = () => {};
    let activeBillboards = billboards;
    const markerRemovalTimers = new Set();
    const releaseProtocol = registerSunDayNightProtocol();

    const heureSoleil = Date.now();
    const sousLaNuit = {};

    (async () => {
      const style = await fabriquerStyle(heureSoleil, initialFond, initialJour, sousLaNuit);
      if (cancelled) return;
      const params = new URLSearchParams(window.location.search);
      const forcedZoom = Number(params.get('zoom'));
      const forcedLng = params.has('lng') ? Number(params.get('lng')) : NaN;
      const forcedLat = params.has('lat') ? Number(params.get('lat')) : NaN;
      const center = params.has('lng') && params.has('lat') && Number.isFinite(forcedLng) && Number.isFinite(forcedLat)
        ? [forcedLng, forcedLat]
        : vueDepart(heureSoleil);
      const zoomScale = billboards ? BILLBOARD_CONFIG.planetZoomScale : 1;
      let initialZoom = zoomPlanete(containerRef.current, zoomScale);
      const initialTopPadding = globeVerticalPadding(containerRef.current, billboards);
      const compareZoom = params.get('compare') === '1' && Number.isFinite(forcedZoom) && forcedZoom > 0;
      if (compareZoom) initialZoom = forcedZoom;
      const map = new maplibregl.Map({
        container: containerRef.current,
        style,
        center,
        zoom: Number.isFinite(forcedZoom) && forcedZoom > 0 ? forcedZoom : initialZoom,
        minZoom: initialZoom,
        maxZoom: 17.5,
        bearingSnap: 0,
        pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        fadeDuration: 0,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
      });
      if (initialTopPadding > 0) map.setPadding({ top: initialTopPadding, right: 0, bottom: 0, left: 0 });
      const starfield = document.createElement('canvas');
      starfield.className = 'vuvio-douglas-starfield';
      starfield.setAttribute('aria-hidden', 'true');
      containerRef.current.insertBefore(starfield, containerRef.current.firstChild);
      const drawStarfield = () => {
        const width = containerRef.current?.clientWidth ?? window.innerWidth;
        const height = containerRef.current?.clientHeight ?? window.innerHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        starfield.width = width * dpr;
        starfield.height = height * dpr;
        starfield.style.width = `${width}px`;
        starfield.style.height = `${height}px`;
        const ctx = starfield.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const gradient = ctx.createRadialGradient(width / 2, height * 0.48, 0, width / 2, height * 0.48, Math.max(width, height) * 0.75);
        gradient.addColorStop(0, '#0c1a3d');
        gradient.addColorStop(0.42, '#060b1e');
        gradient.addColorStop(1, '#02040b');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        let seed = 7;
        const random = () => {
          seed += 0x6D2B79F5;
          let value = seed;
          value = Math.imul(value ^ (value >>> 15), value | 1);
          value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
          return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
        };
        for (let index = 0; index < Math.round(width * height / 2300); index += 1) {
          const large = random() > 0.93;
          const opacity = large ? 0.55 + random() * 0.4 : 0.18 + random() * 0.45;
          ctx.fillStyle = `rgba(${200 + random() * 40 | 0},${215 + random() * 30 | 0},255,${opacity})`;
          ctx.beginPath();
          ctx.arc(random() * width, random() * height, large ? 0.9 + random() * 0.7 : 0.35 + random() * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      };
      drawStarfield();
      let starfieldResizeTimer;
      const resizeStarfield = () => {
        window.clearTimeout(starfieldResizeTimer);
        starfieldResizeTimer = window.setTimeout(drawStarfield, 150);
      };
      window.addEventListener('resize', resizeStarfield);
      map.on('resize', resizeStarfield);
      disposeStarfield = () => {
        window.removeEventListener('resize', resizeStarfield);
        window.clearTimeout(starfieldResizeTimer);
        starfield.remove();
      };
      map.touchZoomRotate.disableRotation();
      map.keyboard.disableRotation();
      map.on('error', (e) => console.warn('maplibre-globe:', e?.error?.message || e));

      const onViewportResize = () => {
        const nextZoom = compareZoom ? forcedZoom : zoomPlanete(containerRef.current, zoomScale);
        const padding = map.getPadding();
        const top = globeVerticalPadding(containerRef.current, billboards);
        if (Math.abs(padding.top - top) > 1) map.setPadding({ ...padding, top });
        const zoomOffset = Math.max(0, map.getZoom() - initialZoom);
        initialZoom = nextZoom;
        if (initialViewRef.current) initialViewRef.current.zoom = nextZoom;
        map.setMinZoom(nextZoom);
        const targetZoom = nextZoom + zoomOffset;
        if (Math.abs(map.getZoom() - targetZoom) > 0.01) map.setZoom(targetZoom, { duration: 0 });
      };
      window.addEventListener('resize', onViewportResize, { passive: true });
      window.visualViewport?.addEventListener('resize', onViewportResize, { passive: true });

      let rotationTimer = 0;
      let rotationResumeTimer = 0;
      let activeMapTouches = 0;
      let activeMapPointers = 0;
      let rotationPaused = Boolean(focusLiveId || disableAutoRotation);
      let orbitEnabled = !focusLiveId && !disableAutoRotation;
      let orbitLat = 0;
      let hasLeftInitialView = false;
      let clearSpiderfy = () => {};
      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const initialCenter = map.getCenter();
      const initialLng = initialCenter.lng;
      const initialLat = initialCenter.lat;
      orbitLat = initialLat;
      initialViewRef.current = { center: [initialLng, initialLat], zoom: initialZoom };
      const isInitialView = () => {
        const view = map.getCenter();
        const lngDelta = Math.abs((((view.lng - initialLng) + 540) % 360) - 180);
        return lngDelta < 0.18 && Math.abs(view.lat - initialLat) < 0.18 && Math.abs(map.getZoom() - initialZoom) < 0.14 && map.getPitch() < 0.5;
      };
      const isInitialOrbit = () => {
        const view = map.getCenter();
        return (billboards || Math.abs(view.lat - initialLat) < 0.18) && Math.abs(map.getZoom() - initialZoom) < 0.14 && map.getPitch() < 0.5;
      };
      const clearRotation = () => {
        window.clearTimeout(rotationTimer);
        rotationTimer = 0;
      };
      const clearRotationResume = () => {
        window.clearTimeout(rotationResumeTimer);
        rotationResumeTimer = 0;
      };
      const scheduleRotation = () => {
        clearRotation();
        const aligned = orbitEnabled ? isInitialOrbit() : isInitialView();
        if (cancelled || document.hidden || rotationPaused || reducedMotion.matches || !controlsVisible || !aligned || map.isMoving()) return;
        rotationTimer = window.setTimeout(() => {
          const stillAligned = orbitEnabled ? isInitialOrbit() : isInitialView();
          if (cancelled || document.hidden || rotationPaused || reducedMotion.matches || !controlsVisible || !stillAligned || map.isMoving()) return;
          const currentCenter = map.getCenter();
          map.easeTo({
          center: [currentCenter.lng + BILLBOARD_CONFIG.rotationLongitudeStep, orbitLat],
            duration: BILLBOARD_CONFIG.rotationStepDurationMs,
            easing: (t) => t,
            essential: true,
          });
        }, 0);
      };
      const resumeRotationFromCurrentView = () => {
        clearRotationResume();
        if (!billboards || cancelled || document.hidden || activeMapTouches || activeMapPointers || !rotationPaused || !controlsVisible || focusLiveId || disableAutoRotation || reducedMotion.matches || !isInitialOrbit() || map.isMoving()) return;
        rotationResumeTimer = window.setTimeout(() => {
          rotationResumeTimer = 0;
          if (cancelled || document.hidden || activeMapTouches || activeMapPointers || !rotationPaused || !controlsVisible || focusLiveId || disableAutoRotation || reducedMotion.matches || !isInitialOrbit() || map.isMoving()) return;
          orbitLat = map.getCenter().lat;
          orbitEnabled = true;
          rotationPaused = false;
          hasLeftInitialView = false;
          scheduleRotation();
        }, BILLBOARD_CONFIG.rotationResumeDelayMs);
      };
      const pauseForInteraction = (event) => {
        if (event && !event.isTrusted) return;
        if (!event?.target?.closest?.('.vuvio-maplibre-live-marker')) clearSpiderfy();
        clearRotationResume();
        hasLeftInitialView = !isInitialView();
        orbitEnabled = false;
        rotationPaused = true;
        clearRotation();
        if (map.isMoving()) map.stop();
      };
      rotationControlRef.current = {
        pause: pauseForInteraction,
        resume: () => {
          if (!(billboards ? isInitialOrbit() : isInitialView()) || focusLiveId || disableAutoRotation || reducedMotion.matches) return;
          clearRotationResume();
          orbitLat = map.getCenter().lat;
          hasLeftInitialView = false;
          orbitEnabled = true;
          rotationPaused = false;
          scheduleRotation();
        },
      };
      const onReducedMotionChange = () => {
        map.triggerRepaint();
        if (reducedMotion.matches) {
          clearRotation();
          clearRotationResume();
          if (map.isMoving()) map.stop();
        } else if (!rotationPaused) scheduleRotation();
      };
      const onVisibilityChange = () => {
        document.documentElement.classList.toggle('vuvio-globe-page-hidden', document.hidden);
        if (document.hidden) {
          clearRotation();
          clearRotationResume();
        }
        else {
          map.triggerRepaint();
          if (!map.isMoving()) {
            if (rotationPaused) resumeRotationFromCurrentView();
            else scheduleRotation();
          }
        }
      };
      const mapGestureTarget = map.getCanvasContainer();
      const onMapPointerDown = (event) => {
        if (event.pointerType === 'touch' || !event.isTrusted) return;
        activeMapPointers += 1;
        pauseForInteraction(event);
      };
      const onMapTouchStart = (event) => {
        activeMapTouches = event.touches.length;
        pauseForInteraction(event);
      };
      const onMapPointerUp = (event) => {
        if (event.pointerType === 'touch' || !event.isTrusted) return;
        activeMapPointers = Math.max(0, activeMapPointers - 1);
        if (!activeMapPointers) resumeRotationFromCurrentView();
      };
      const onMapTouchEnd = (event) => {
        activeMapTouches = event.touches.length;
        if (!activeMapTouches) resumeRotationFromCurrentView();
      };
      document.addEventListener('visibilitychange', onVisibilityChange);
      onVisibilityChange();
      const hasModernMotionListener = typeof reducedMotion.addEventListener === 'function';
      containerRef.current.addEventListener('wheel', pauseForInteraction, { passive: true });
      if (billboards) {
        mapGestureTarget.addEventListener('pointerdown', onMapPointerDown, { passive: true });
        mapGestureTarget.addEventListener('touchstart', onMapTouchStart, { passive: true });
        mapGestureTarget.addEventListener('pointerup', onMapPointerUp, { passive: true });
        mapGestureTarget.addEventListener('pointercancel', onMapPointerUp, { passive: true });
        mapGestureTarget.addEventListener('touchend', onMapTouchEnd, { passive: true });
        mapGestureTarget.addEventListener('touchcancel', onMapTouchEnd, { passive: true });
      }
      else {
        containerRef.current.addEventListener('pointerdown', pauseForInteraction, { passive: true });
        containerRef.current.addEventListener('touchstart', pauseForInteraction, { passive: true });
      }
      if (hasModernMotionListener) reducedMotion.addEventListener('change', onReducedMotionChange);
      else reducedMotion.addListener?.(onReducedMotionChange);
      disposeInteraction = () => {
        clearRotation();
        clearRotationResume();
        window.removeEventListener('resize', onViewportResize);
        window.visualViewport?.removeEventListener('resize', onViewportResize);
        containerRef.current?.removeEventListener('wheel', pauseForInteraction);
        if (billboards) {
          mapGestureTarget.removeEventListener('pointerdown', onMapPointerDown);
          mapGestureTarget.removeEventListener('touchstart', onMapTouchStart);
          mapGestureTarget.removeEventListener('pointerup', onMapPointerUp);
          mapGestureTarget.removeEventListener('pointercancel', onMapPointerUp);
          mapGestureTarget.removeEventListener('touchend', onMapTouchEnd);
          mapGestureTarget.removeEventListener('touchcancel', onMapTouchEnd);
        }
        else {
          containerRef.current?.removeEventListener('pointerdown', pauseForInteraction);
          containerRef.current?.removeEventListener('touchstart', pauseForInteraction);
        }
        if (hasModernMotionListener) reducedMotion.removeEventListener('change', onReducedMotionChange);
        else reducedMotion.removeListener?.(onReducedMotionChange);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        document.documentElement.classList.remove('vuvio-globe-page-hidden');
      };
      map.on('moveend', () => {
        if (billboards) {
          if (rotationPaused) resumeRotationFromCurrentView();
          else scheduleRotation();
          return;
        }
        if (rotationPaused && !isInitialView()) hasLeftInitialView = true;
        if (rotationPaused && hasLeftInitialView && !focusLiveId && !disableAutoRotation && !reducedMotion.matches && isInitialView()) {
          hasLeftInitialView = false;
          orbitEnabled = true;
          rotationPaused = false;
        }
        scheduleRotation();
      });

      map.on('load', async () => {
        if (cancelled) return;
        try {
          addDirectsLayers(map, billboards);
        } catch (error) {
          if (!activeBillboards) throw error;
          for (const layerId of ['directs-choisi', 'directs-hit', 'directs-pulse', 'directs-point', 'directs-halo', 'groupes-nombre', 'groupes-relief-billboards', 'groupes', 'groupes-halo']) {
            if (map.getLayer(layerId)) map.removeLayer(layerId);
          }
          activeBillboards = false;
          addDirectsLayers(map, false);
        }
        onViewportResize();
        // Première application des données (le state change peut arriver avant 'load')
        const src = map.getSource('directs');
        if (src) src.setData(streamCollection);
        setReady(true);
        scheduleRotation();
      });

      let selectedMarkerId = null;
      let syncDomMarkerSizes = () => {};
      map.on('click', (e) => {
        const r = matchMedia('(pointer: coarse)').matches ? 18 : 10;
        const found = map.queryRenderedFeatures([[e.point.x - r, e.point.y - r], [e.point.x + r, e.point.y + r]], {
          layers: ['groupes', 'directs-hit'],
        });
        if (!found.length) {
          selectedMarkerId = null;
          syncDomMarkerSizes();
          map.setFilter('directs-choisi', ['==', ['get', 'id'], '__none__']);
          return;
        }
        const f = found[0];
        if (f.layer.id === 'groupes') {
          selectedMarkerId = null;
          syncDomMarkerSizes();
          pauseForInteraction();
          const src2 = map.getSource('directs');
          const clusterId = f.properties.cluster_id;
          const count = Number(f.properties.point_count) || 0;
          src2.getClusterExpansionZoom(clusterId).then((z) => {
            if (z > map.getZoom() + 0.05 && z <= map.getMaxZoom()) {
              map.easeTo({ center: f.geometry.coordinates, zoom: Math.min(z + BILLBOARD_CONFIG.clusterExpansionOffset, map.getMaxZoom()), duration: BILLBOARD_CONFIG.clusterTransitionMs, easing: (t) => 1 - Math.pow(1 - t, 3), essential: true });
            } else {
              spiderfyCluster(src2, clusterId, count);
            }
          }).catch(() => {
            spiderfyCluster(src2, clusterId, count);
          });
          return;
        }
        const id = f.properties.id;
        selectedMarkerId = id;
        syncDomMarkerSizes();
        pauseForInteraction();
        const [lng, lat] = f.geometry.coordinates;
        const colocated = found.filter((feature) => feature.layer.id === 'directs-hit' && feature.geometry.coordinates[0] === lng && feature.geometry.coordinates[1] === lat);
        if (colocated.length > 1) {
          spiderfyFeatures(colocated);
          return;
        }
        map.setFilter('directs-choisi', ['==', ['get', 'id'], id]);
        const stream = streamIndexRef.current.get(id);
        if (onStreamSelect && stream) {
          onStreamSelect(stream);
          window.requestAnimationFrame(() => {
            const panelHeight = containerRef.current?.closest('.vuvio-maplibre-page')?.querySelector('.test-globe-card')?.getBoundingClientRect().height || 0;
            const startZoom = map.getZoom();
            const zoom = zoomIndividuelSuivant(startZoom, map.getMaxZoom());
            map.easeTo({
              center: f.geometry.coordinates,
              zoom,
              offset: [0, -Math.round(panelHeight * 0.32)],
              duration: Math.max(BILLBOARD_CONFIG.liveTransitionMinMs, Math.min(BILLBOARD_CONFIG.liveTransitionMaxMs, BILLBOARD_CONFIG.liveTransitionBaseMs + Math.abs(zoom - startZoom) * BILLBOARD_CONFIG.liveTransitionZoomFactorMs)),
              easing: (t) => 1 - Math.pow(1 - t, 3),
              essential: true,
            });
          });
        } else {
          navigate(`/watch?live=${encodeURIComponent(id)}`);
        }
      });

      for (const layer of ['groupes', 'directs-hit']) {
        map.on('mouseenter', layer, () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', layer, () => { map.getCanvas().style.cursor = ''; });
      }

      // --- Pastilles DOM : avatar + viewers sur les directs proches du centre ---
      // Portage du prototype (app.js lignes 644-710). Max 48 mobile / 64 desktop,
      // scoring distance-centre + boost log(viewers), anti-collision ~50×66px.
      const pastilles = pastillesRef.current;
      const updateDomMarkerSizes = () => {
        if (!billboards) return;
        const zoomStart = map.getMinZoom();
        const zoomEnd = Math.max(zoomStart + 0.1, BILLBOARD_CONFIG.markerSizeZoomEnd);
        const progress = Math.max(0, Math.min(1, (map.getZoom() - zoomStart) / (zoomEnd - zoomStart)));
        for (const [id, { el }] of pastilles) {
          const coreSize = BILLBOARD_CONFIG.coreSizePx * (1 + BILLBOARD_CONFIG.markerZoomGrowth * progress) * (id === selectedMarkerId ? BILLBOARD_CONFIG.selectedMarkerScale : 1);
          el.classList.toggle('is-selected', id === selectedMarkerId);
          el.style.setProperty('--gt2-core-size', `${coreSize.toFixed(2)}px`);
          const dot = el.querySelector('.gt2-marker__dot');
          if (dot) dot.style.margin = `${(-coreSize / 2).toFixed(2)}px 0 0 ${(-coreSize / 2).toFixed(2)}px`;
        }
      };
      if (billboards) {
        syncDomMarkerSizes = updateDomMarkerSizes;
        map.on('zoom', updateDomMarkerSizes);
      }
      const marqueursEnSortie = new Map();
      let domMarkersEnabled = true;
      let spiderfyIds = new Set();
      let spiderfyFeatures = () => {};
      const setMarkerExclusion = () => {
        const ids = domMarkersEnabled ? [...pastilles.keys(), ...marqueursEnSortie.keys()] : [];
        const notDomMarker = ['!', ['in', ['get', 'id'], ['literal', ids]]];
        for (const layer of ['directs-point', 'directs-halo', 'directs-pulse', 'directs-choisi']) {
          if (map.getLayer(layer)) map.setFilter(layer, ['all', ['!', ['has', 'point_count']], notDomMarker]);
        }
      };
      clearSpiderfy = () => {
        for (const id of spiderfyIds) {
          const item = pastilles.get(id);
          if (!item) continue;
          pastilles.delete(id);
          item.marker.remove();
        }
        spiderfyIds = new Set();
        setMarkerExclusion();
      };
      const maxPastilles = () => (activeBillboards
        ? window.innerWidth < 700 ? BILLBOARD_CONFIG.maxMobileMarkers : BILLBOARD_CONFIG.maxDesktopMarkers
        : window.innerWidth < 700 ? 48 : 64);
      const openStream = (id) => {
        const stream = streamIndexRef.current.get(id);
        if (onStreamSelect && stream) onStreamSelect(stream);
        else navigate(`/watch?live=${encodeURIComponent(id)}`);
      };
      const poserPastille = (f, offset = [0, 0]) => {
        const p = f.properties;
        const sortieEnCours = marqueursEnSortie.get(p.id);
        if (sortieEnCours) {
          window.clearTimeout(sortieEnCours.timer);
          markerRemovalTimers.delete(sortieEnCours.timer);
          sortieEnCours.marker.remove();
          marqueursEnSortie.delete(p.id);
        }
        const coordinates = f.geometry.coordinates;
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'gt2-marker gt2-marker--avatar vuvio-maplibre-live-marker';
        if (p.id === selectedMarkerId) el.classList.add('is-selected');
        if (!domMarkersEnabled) el.style.display = 'none';
        el.dataset.streamId = p.id;
        el.dataset.kind = p.kind || 'live';
        const markerColor = p.activityColor || (p.kind === 'live' ? '#42DC89' : '#2DE2E6');
        el.style.setProperty('--marker-color', markerColor);
        const period = BILLBOARD_CONFIG.pulsePeriodMs;
        const stablePhase = (Number(p.pulseBucket ?? 0) / LIVE_PULSE_BUCKETS) * period;
        const currentPhase = performance.now() % period;
        el.style.setProperty('--gt2-delay', `${-(((stablePhase + currentPhase) % period) / 1000).toFixed(3)}s`);
        el.setAttribute('aria-label', `${p.name || p.id}${p.job ? ', ' + p.job : ''}, ${p.v} spectateurs`);
        const bubble = document.createElement('span');
        bubble.className = 'gt2-marker__bubble';
        const image = p.avatar || p.image;
        if (image) {
          const img = document.createElement('img');
          img.src = image;
          img.alt = '';
          img.loading = 'lazy';
          img.decoding = 'async';
          img.addEventListener('error', () => { bubble.textContent = p.initials || '?'; }, { once: true });
          bubble.appendChild(img);
        } else {
          const initials = document.createElement('span');
          initials.className = 'gt2-marker__initial';
          initials.textContent = p.initials || '?';
          bubble.appendChild(initials);
        }
        const kindLabel = document.createElement('span');
        kindLabel.className = 'vuvio-maplibre-live-badge';
        kindLabel.textContent = p.kind === 'replay' ? 'POV' : p.kind === 'upcoming' ? 'NEXT' : 'LIVE';
        bubble.appendChild(kindLabel);
        const stem = document.createElement('span');
        stem.className = 'gt2-marker__stem';
        const dot = document.createElement('span');
        dot.className = 'gt2-marker__dot';
        el.append(bubble, stem, dot);
        if (billboards) {
          const progress = Math.max(0, Math.min(1, (map.getZoom() - map.getMinZoom()) / (Math.max(map.getMinZoom() + 0.1, BILLBOARD_CONFIG.markerSizeZoomEnd) - map.getMinZoom())));
          const coreSize = BILLBOARD_CONFIG.coreSizePx * (1 + BILLBOARD_CONFIG.markerZoomGrowth * progress) * (p.id === selectedMarkerId ? BILLBOARD_CONFIG.selectedMarkerScale : 1);
          el.style.setProperty('--gt2-core-size', `${coreSize.toFixed(2)}px`);
          dot.style.margin = `${(-coreSize / 2).toFixed(2)}px 0 0 ${(-coreSize / 2).toFixed(2)}px`;
        }
        el.classList.toggle('is-planetary', map.getZoom() < 2.6);
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const wasSpiderfied = spiderfyIds.has(p.id);
          pauseForInteraction();
          selectedMarkerId = p.id;
          syncDomMarkerSizes();
          if (!wasSpiderfied) {
            const [lng, lat] = f.geometry.coordinates;
            const colocated = streamCollection.features.filter((feature) => feature.geometry.coordinates[0] === lng && feature.geometry.coordinates[1] === lat);
            if (colocated.length > 1) {
              spiderfyFeatures(colocated);
              return;
            }
          }
          map.setFilter('directs-choisi', ['==', ['get', 'id'], p.id]);
          openStream(p.id);
          window.requestAnimationFrame(() => {
            const panelHeight = containerRef.current?.closest('.vuvio-maplibre-page')?.querySelector('.test-globe-card')?.getBoundingClientRect().height || 0;
            const startZoom = map.getZoom();
            const zoom = zoomIndividuelSuivant(startZoom, map.getMaxZoom());
            map.easeTo({ center: f.geometry.coordinates, zoom, offset: [0, -Math.round(panelHeight * BILLBOARD_CONFIG.livePanelOffsetRatio)], duration: Math.max(BILLBOARD_CONFIG.liveTransitionMinMs, Math.min(BILLBOARD_CONFIG.liveTransitionMaxMs, BILLBOARD_CONFIG.liveTransitionBaseMs + Math.abs(zoom - startZoom) * BILLBOARD_CONFIG.liveTransitionZoomFactorMs)), easing: (t) => 1 - Math.pow(1 - t, 3), essential: true });
          });
        });
        const marker = new maplibregl.Marker({ element: el, anchor: 'center', pitchAlignment: activeBillboards ? 'viewport' : 'map', rotationAlignment: 'viewport', opacityWhenCovered: 0, offset })
          .setLngLat(coordinates)
          .addTo(map);
        pastilles.set(p.id, { marker, el });
      };
      spiderfyFeatures = (leaves) => {
        if (leaves.length < 2) return;
        const [lng, lat] = leaves[0].geometry.coordinates;
        const coincident = leaves.every((leaf) => leaf.geometry.coordinates[0] === lng && leaf.geometry.coordinates[1] === lat);
        if (!coincident) return;
        clearSpiderfy();
        for (const leaf of leaves) {
          const current = pastilles.get(leaf.properties.id);
          if (!current) continue;
          pastilles.delete(leaf.properties.id);
          current.marker.remove();
        }
        const radius = Math.max(34, Math.min(58, 18 + leaves.length * 2));
        leaves.forEach((leaf, index) => {
          const id = leaf.properties.id;
          if (!streamIndexRef.current.has(id) || pastilles.has(id)) return;
          const angle = (index / leaves.length) * Math.PI * 2 - Math.PI / 2;
          poserPastille(leaf, [Math.cos(angle) * radius, Math.sin(angle) * radius]);
          spiderfyIds.add(id);
        });
        setMarkerExclusion();
      };
      const spiderfyCluster = async (source, clusterId, count) => {
        const leaves = await source.getClusterLeaves(clusterId, count, 0).catch(() => []);
        spiderfyFeatures(leaves);
      };
      const retirerPastille = (id) => {
        const pa = pastilles.get(id);
        if (!pa) return;
        pastilles.delete(id);
        pa.el.classList.add('sortie');
        const m = pa.marker;
        const timer = window.setTimeout(() => {
          markerRemovalTimers.delete(timer);
          if (marqueursEnSortie.get(id)?.timer === timer) marqueursEnSortie.delete(id);
          m.remove();
          setMarkerExclusion();
        }, 200);
        marqueursEnSortie.set(id, { marker: m, timer });
        markerRemovalTimers.add(timer);
      };
      const viderPastilles = () => {
        for (const id of [...pastilles.keys()]) retirerPastille(id);
        spiderfyIds = new Set();
        setMarkerExclusion();
      };
      const majPastilles = (complet) => {
        if (!mapRef.current) return;
        const planetaryView = map.getZoom() < 2.6;
        const c = map.getContainer();
        const W = c.clientWidth;
        const H = c.clientHeight;
        const cx = W / 2;
        const cy = H * 0.48;
        const vus = new Map();
        let rendered;
        try {
          rendered = map.queryRenderedFeatures({ layers: ['directs-hit'] });
        } catch { return; }
        for (const f of rendered) {
          const id = f.properties.id;
          if (!id || vus.has(id)) continue;
          if (map.transform.isLocationOccluded(f.geometry.coordinates)) continue;
          const proj = map.project(f.geometry.coordinates);
          const marginX = planetaryView ? 0 : 30;
          const marginTop = planetaryView ? 0 : 120;
          const marginBottom = planetaryView ? 0 : 80;
          if (proj.x < marginX || proj.x > W - marginX || proj.y < marginTop || proj.y > H - marginBottom) continue;
          vus.set(id, {
            f,
            p: proj,
            score: Math.hypot(proj.x - cx, proj.y - cy) - 60 * Math.log10((f.properties.v || 0) + 1),
          });
        }
        const choix = [];
        if (!complet) {
          for (const id of pastilles.keys()) {
            const v = vus.get(id);
            if (v) choix.push(v);
          }
        }
        for (const v of [...vus.values()].sort((a, b) => a.score - b.score)) {
          if (choix.length >= maxPastilles()) break;
          if (choix.includes(v)) continue;
          if (!planetaryView && choix.some((o) => Math.abs(o.p.x - v.p.x) < 50 && Math.abs(o.p.y - v.p.y) < 66)) continue;
          choix.push(v);
        }
        if (selectedMarkerId && vus.has(selectedMarkerId)) {
          const selected = vus.get(selectedMarkerId);
          if (!choix.includes(selected)) {
            if (choix.length >= maxPastilles()) choix.pop();
            choix.unshift(selected);
          }
        }
        const garder = new Set([...choix.map((v) => v.f.properties.id), ...spiderfyIds]);
        for (const id of [...pastilles.keys()]) if (!garder.has(id)) retirerPastille(id);
        for (const v of choix) {
          const current = pastilles.get(v.f.properties.id);
          if (!current) poserPastille(v.f);
          else current.el.classList.toggle('is-planetary', planetaryView);
        }
        syncDomMarkerSizes();
        setMarkerExclusion();
      };
      let attenteIdle = false;
      const apresMouvement = () => {
        majPastilles(false);
        if (!attenteIdle) {
          attenteIdle = true;
          map.once('idle', () => {
            attenteIdle = false;
            if (!map.isMoving()) majPastilles(false);
          });
        }
      };
      map.on('moveend', apresMouvement);
      map.on('movestart', clearSpiderfy);
      map.on('idle', () => {
        if (map.isMoving()) return;
        majPastilles(false);
        if (billboards) scheduleRotation();
      });
      map.on('sourcedata', (ev) => {
        if (ev.sourceId === 'directs' && ev.isSourceLoaded && !map.isMoving()) majPastilles(false);
      });

      // Palette dynamique suivant jour/nuit au centre
      let palette = null;
      const majPalette = () => {
        const w = Math.round(nuitAuCentre(map, heureSoleil, initialFond) * 8) / 8;
        if (w !== palette) {
          palette = w;
          for (const id of Object.keys(PALETTE)) {
            if (id === 'directs-halo' || id === 'groupes-halo' || !map.getLayer(id)) continue;
            for (const [property, value] of Object.entries(valeurs(id, w, initialJour))) {
              map.setPaintProperty(id, property, value);
            }
          }
          document.documentElement.classList.toggle('vuvio-globe-jour', w < 0.5);
        }
      };
      map.on('move', majPalette);
      map.on('load', majPalette);
      map.on('style.load', () => {
        if (palette !== null) palette = null;
        majPalette();
      });

      mapRef.current = map;

    })();

    return () => {
      cancelled = true;
      for (const pa of pastillesRef.current.values()) {
        try { pa.marker.remove(); } catch { /* noop */ }
      }
      pastillesRef.current.clear();
      if (mapRef.current) {
        disposeInteraction();
        rotationControlRef.current = null;
        for (const timer of markerRemovalTimers) window.clearTimeout(timer);
        markerRemovalTimers.clear();
        mapRef.current.remove();
        mapRef.current = null;
      }
      disposeStarfield();
      releaseProtocol();
      document.documentElement.classList.remove('vuvio-globe-jour');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready || !rotationControlRef.current) return;
    if (!controlsVisible || focusLiveId || disableAutoRotation) rotationControlRef.current.pause();
    else rotationControlRef.current.resume();
  }, [ready, controlsVisible, focusLiveId, disableAutoRotation]);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const map = mapRef.current;
    const initial = initialViewRef.current;
    if (!initial || Math.abs(map.getZoom() - initial.zoom) > 0.25 || Math.abs(map.getCenter().lat - initial.center[1]) > 0.3 || map.getPitch() > 0.5) return;
    const height = map.getContainer().clientHeight;
    const top = globeVerticalPadding(map.getContainer(), billboards);
    const bottom = panelState === 'half'
      ? height * (billboards ? 0.45 : 0.34)
      : panelState === 'expanded'
        ? height * (billboards ? 0.58 : 0.52)
        : billboards ? 0 : Math.min(36, Math.max(20, height * 0.04));
    const padding = map.getPadding();
    if (Math.abs(padding.bottom - bottom) < 1 && Math.abs(padding.top - top) < 1 && padding.left === 0 && padding.right === 0) return;
    map.easeTo({ padding: { top, right: 0, bottom, left: 0 }, duration: 360, easing: (t) => 1 - Math.pow(1 - t, 3), essential: true });
  }, [ready, panelState]);

  // Mise à jour des données quand mapStreams + createdLives change
  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const src = mapRef.current.getSource('directs');
    if (src) src.setData(streamCollection);
  }, [ready, streamCollection]);

  // Phase 3 : deeplink `?live=<id>` — animation d'arrivée 900 ms puis ouverture fiche.
  // Déclenchée une seule fois par identifiant (focusLiveId). Tolère le fait que l'index
  // ne soit pas encore prêt (createdLives en cours de chargement) via une courte retry.
  const lastFocusedRef = useRef(null);
  useEffect(() => {
    if (!ready || !mapRef.current || !focusLiveId) return;
    if (lastFocusedRef.current === focusLiveId) return;
    const map = mapRef.current;
    let attempts = 0;
    let cancelled = false;

    const tryFocus = () => {
      if (cancelled) return;
      const stream = streamIndexRef.current.get(focusLiveId);
      if (!stream) {
        if (attempts++ < 15) setTimeout(tryFocus, 200);
        return;
      }
      lastFocusedRef.current = focusLiveId;
      const coords = Array.isArray(stream.coordinates) && stream.coordinates.length === 2
        ? stream.coordinates
        : null;
      if (!coords) return;
      map.easeTo({
        center: coords,
        zoom: Math.max(map.getZoom(), 5.2),
        duration: BILLBOARD_CONFIG.deeplinkTransitionMs,
        essential: true,
      });
      map.setFilter('directs-choisi', ['==', ['get', 'id'], focusLiveId]);
      // Laisse l'animation se poser avant d'ouvrir la fiche.
      setTimeout(() => {
        if (cancelled) return;
        if (onFocusArrived) onFocusArrived(stream);
      }, BILLBOARD_CONFIG.deeplinkTransitionMs + 50);
    };
    tryFocus();

    return () => { cancelled = true; };
  }, [ready, focusLiveId, onFocusArrived, createdLives]);


  return (
    <div ref={containerRef} className="vuvio-maplibre-globe" style={{ position: 'absolute', inset: 0, background: '#040918' }}>
      {controlsVisible && <div className="vuvio-globe-controls" aria-label="Contrôles du globe" onPointerDown={(event) => event.stopPropagation()} onTouchStart={(event) => event.stopPropagation()} onWheel={(event) => event.stopPropagation()}>
        <button type="button" onClick={() => { rotationControlRef.current?.pause(); mapRef.current?.zoomIn({ duration: 450 }); }} aria-label="Zoomer"><Plus size={19} /></button>
        <button type="button" onClick={() => { rotationControlRef.current?.pause(); mapRef.current?.zoomOut({ duration: 450 }); }} aria-label="Dézoomer"><Minus size={19} /></button>
        <button type="button" onClick={() => {
          const map = mapRef.current;
          if (!map) return;
          const initialView = initialViewRef.current;
          if (!initialView) return;
          onStreamSelect?.(null);
          rotationControlRef.current?.pause();
          const targetZoom = initialView.zoom;
          map.easeTo({ center: initialView.center, zoom: targetZoom, bearing: 0, pitch: 0, duration: 1350, easing: (t) => 1 - Math.pow(1 - t, 3), essential: true });
          map.setFilter('directs-choisi', ['==', ['get', 'id'], '__none__']);
          map.once('moveend', () => rotationControlRef.current?.resume());
        }} aria-label="Recentrer le globe"><LocateFixed size={19} /></button>
      </div>}
    </div>
  );
}
