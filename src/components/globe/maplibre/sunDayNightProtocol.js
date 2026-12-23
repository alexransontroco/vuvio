// Protocole `joursnuit://` pour MapLibre — porté du prototype de Douglas.
// Chaque tuile raster du globe mélange l'image NASA Blue Marble (jour) et Black Marble 2016 (nuit)
// selon la position réelle du soleil, avec un "dessin du jour" (nature / étalonné / bleu Vuvio).
// Calcul dans un Worker + OffscreenCanvas quand c'est possible, sinon dans la page.
//
// Référence prototype : _design/globe-maplibre/app.js lignes 295-452.
// Les fonctions bornes/melanger/styliser/composer sont pures et sont reconstituées côté Worker
// par stringification — elles doivent donc rester **sans dépendance externe**.

import maplibregl from 'maplibre-gl';

export const JOUR_URL =
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg';
export const NUIT_URL =
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png';

export const STYLES_JOUR = { nature: 0, etalonne: 1, vuvio: 2 };

export function soleil(ms) {
  const R = Math.PI / 180;
  const d = ms / 864e5 - 10957.5;
  const g = (357.529 + 0.98560028 * d) * R;
  const q = 280.459 + 0.98564736 * d;
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * R;
  const e = (23.439 - 3.6e-7 * d) * R;
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const gmst = 280.46061837 + 360.98564736629 * d;
  return [dec / R, (((ra / R - gmst) % 360) + 540) % 360 - 180];
}

// Ces fonctions sont stringifiées pour le Worker : **aucune dépendance externe**.
function bornes(z, x, y, sLat, sLon) {
  const R = Math.PI / 180;
  const monde = 256 * Math.pow(2, z);
  const sd = Math.sin(sLat * R);
  const cd = Math.cos(sLat * R);
  let min = 2;
  let max = -2;
  for (let r = 0; r <= 256; r += 16) {
    const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y * 256 + r)) / monde)));
    for (let c = 0; c <= 256; c += 16) {
      const sh = Math.sin(lat) * sd + Math.cos(lat) * cd * Math.cos((((x * 256 + c) / monde) * 360 - 180 - sLon) * R);
      if (sh < min) min = sh;
      if (sh > max) max = sh;
    }
  }
  return [min, max];
}

function melanger(j, n, z, x, y, sLat, sLon) {
  const R = Math.PI / 180;
  const monde = 256 * Math.pow(2, z);
  const sd = Math.sin(sLat * R);
  const cd = Math.cos(sLat * R);
  const cosH = new Float32Array(256);
  for (let c = 0; c < 256; c++) cosH[c] = Math.cos((((x * 256 + c + 0.5) / monde) * 360 - 180 - sLon) * R);
  for (let r = 0; r < 256; r++) {
    const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * (y * 256 + r + 0.5)) / monde)));
    const a = Math.sin(lat) * sd;
    const b = Math.cos(lat) * cd;
    for (let c = 0, k = r * 1024; c < 256; c++, k += 4) {
      const sh = a + b * cosH[c];
      let w = (0.05 - sh) / 0.15;
      w = w < 0 ? 0 : w > 1 ? 1 : w * w * (3 - 2 * w);
      let l = (sh + 0.1) / 0.3;
      l = l < 0 ? 0.3 : l > 1 ? 1 : 0.3 + 0.7 * l * l * (3 - 2 * l);
      const nuit = w * 0.75;
      const dj = (1 - w) * l + w * 0.25;
      const o = Math.exp((-sh * sh) / 0.0016) * 0.5 * (1 - w);
      j[k] = j[k] * dj + n[k] * nuit + 70 * o + 3 * w;
      j[k + 1] = j[k + 1] * dj + n[k + 1] * nuit + 28 * o + 9 * w;
      j[k + 2] = j[k + 2] * dj + n[k + 2] * nuit + 12 * o + 20 * w;
    }
  }
}

function styliser(j, style) {
  if (style === 2) {
    const rampe = (arrets) => {
      const t = new Uint8ClampedArray(768);
      for (let v = 0; v < 256; v++) {
        let i = 0;
        while (i < arrets.length - 2 && v > arrets[i + 1][0]) i++;
        const [v0, c0] = arrets[i];
        const [v1, c1] = arrets[i + 1];
        const f = Math.min(1, Math.max(0, (v - v0) / (v1 - v0)));
        for (let k = 0; k < 3; k++) t[v * 3 + k] = c0[k] + (c1[k] - c0[k]) * f;
      }
      return t;
    };
    const mer = rampe([[0, [2, 10, 30]], [25, [5, 22, 58]], [60, [10, 46, 104]], [110, [26, 98, 168]], [170, [70, 160, 214]], [255, [150, 220, 250]]]);
    const terre = rampe([[0, [16, 30, 60]], [50, [38, 64, 110]], [110, [64, 98, 150]], [180, [96, 130, 184]], [255, [128, 160, 208]]]);
    const n = j.length >> 2;
    const eau = new Uint8Array(n);
    const lum = new Uint8Array(n);
    for (let p = 0, k = 0; p < n; p++, k += 4) {
      const r = j[k], g = j[k + 1], b = j[k + 2];
      const y = (54 * r + 183 * g + 19 * b) >> 8;
      lum[p] = y;
      eau[p] = b > r + 12 && b >= g && y < 200 ? 1 : 0;
    }
    for (let p = 0, k = 0; p < n; p++, k += 4) {
      const t = eau[p] ? mer : terre;
      const y = lum[p] * 3;
      let r = t[y], g = t[y + 1], b = t[y + 2];
      const c = p & 255;
      if ((c < 255 && eau[p + 1] !== eau[p]) || (p < n - 256 && eau[p + 256] !== eau[p])) {
        r += (94 - r) * 0.55;
        g += (231 - g) * 0.55;
        b += (255 - b) * 0.55;
      }
      j[k] = r;
      j[k + 1] = g;
      j[k + 2] = b;
    }
  } else if (style === 1) {
    for (let k = 0; k < j.length; k += 4) {
      const r = j[k], g = j[k + 1], b = j[k + 2];
      const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      j[k] = (y + (r - y) * 0.35) * 0.86;
      j[k + 1] = (y + (g - y) * 0.35) * 0.95 + 4;
      j[k + 2] = (y + (b - y) * 0.35) * 1.08 + 16;
    }
  }
}

async function composer(uJ, uN, z, x, y, sLat, sLon, style, cache, signal) {
  const charger = async (u) => {
    if (signal?.aborted) throw new DOMException('Tile request aborted', 'AbortError');
    let b = cache.get(u);
    if (!b) {
      const r = await fetch(u, signal ? { signal } : undefined);
      if (!r.ok) throw new Error('tuile ' + r.status);
      b = await r.blob();
      cache.set(u, b);
      if (cache.size > 300) cache.delete(cache.keys().next().value);
    }
    return createImageBitmap(b);
  };
  const [min] = bornes(z, x, y, sLat, sLon);
  const jourSeul = min > 0.25;
  if (jourSeul && !style) return charger(uJ);
  const [bj, bn] = await Promise.all([charger(uJ), jourSeul ? null : charger(uN)]);
  const toile =
    typeof OffscreenCanvas !== 'undefined'
      ? new OffscreenCanvas(256, 256)
      : Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const g = toile.getContext('2d', { willReadFrequently: true });
  g.drawImage(bj, 0, 0, 256, 256);
  const dj = g.getImageData(0, 0, 256, 256);
  bj.close && bj.close();
  styliser(dj.data, style);
  if (!jourSeul) {
    g.drawImage(bn, 0, 0, 256, 256);
    const dn = g.getImageData(0, 0, 256, 256);
    bn.close && bn.close();
    melanger(dj.data, dn.data, z, x, y, sLat, sLon);
  }
  g.putImageData(dj, 0, 0);
  return toile.transferToImageBitmap ? toile.transferToImageBitmap() : createImageBitmap(toile);
}

const cacheIci = new Map();
const travaux = new Map();
let travailleur = null;
let travailleurUrl = null;
let numTravail = 0;
let registered = false;
let protocolUsers = 0;

function initWorker() {
  if (typeof OffscreenCanvas === 'undefined') return null;
  try {
    const src =
      [bornes, melanger, styliser, composer].map((f) => f.toString()).join('\n') +
      `
const cache = new Map();
self.onmessage = async e => {
  const d = e.data;
  try {
    const bmp = await composer(d.uJ, d.uN, d.z, d.x, d.y, d.sLat, d.sLon, d.style, cache);
    self.postMessage({ id: d.id, bmp }, [bmp]);
  } catch (err) {
    self.postMessage({ id: d.id, erreur: String((err && err.message) || err) });
  }
};`;
    travailleurUrl = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    const w = new Worker(travailleurUrl);
    w.onmessage = (e) => {
      const tr = travaux.get(e.data.id);
      if (!tr) {
        e.data.bmp?.close?.();
        return;
      }
      travaux.delete(e.data.id);
      tr.signal?.removeEventListener('abort', tr.onAbort);
      if (e.data.bmp) tr.ok(e.data.bmp);
      else tr.ko(new Error(e.data.erreur));
    };
    return w;
  } catch {
    if (travailleurUrl) URL.revokeObjectURL(travailleurUrl);
    travailleurUrl = null;
    return null;
  }
}

export function registerSunDayNightProtocol() {
  if (!registered) {
    registered = true;
    travailleur = initWorker();
    maplibregl.addProtocol('joursnuit', async (params, abortController) => {
    const match = /^joursnuit:\/\/(\d+)\/(\d+)\/(\d+)\?t=(\d+)&s=(\d)/.exec(params.url);
    if (!match) throw new Error('joursnuit : URL invalide');
    const [, z, x, y, t, style] = match.map(Number);
    const [sLat, sLon] = soleil(t);
    const remplir = (u) => u.replace('{z}', z).replace('{x}', x).replace('{y}', y);
    const uJ = remplir(JOUR_URL);
    const uN = remplir(NUIT_URL);
    if (travailleur) {
      try {
        return {
          data: await new Promise((ok, ko) => {
            const id = ++numTravail;
            const signal = abortController?.signal;
            const onAbort = () => {
              if (!travaux.has(id)) return;
              travaux.delete(id);
              ko(new DOMException('Tile request aborted', 'AbortError'));
            };
            if (signal?.aborted) {
              ko(new DOMException('Tile request aborted', 'AbortError'));
              return;
            }
            signal?.addEventListener('abort', onAbort, { once: true });
            travaux.set(id, { ok, ko, signal, onAbort });
            travailleur.postMessage({ id, uJ, uN, z, x, y, sLat, sLon, style });
          }),
        };
      } catch {
        // Worker failed → fallback on main thread
      }
    }
    return { data: await composer(uJ, uN, z, x, y, sLat, sLon, style, cacheIci, abortController?.signal) };
    });
  }
  protocolUsers += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    protocolUsers = Math.max(0, protocolUsers - 1);
    if (protocolUsers) return;
    maplibregl.removeProtocol('joursnuit');
    travailleur?.terminate();
    travailleur = null;
    if (travailleurUrl) URL.revokeObjectURL(travailleurUrl);
    travailleurUrl = null;
    for (const [id, request] of travaux) {
      request.signal?.removeEventListener('abort', request.onAbort);
      request.ko(new DOMException('Globe unmounted', 'AbortError'));
      travaux.delete(id);
    }
    cacheIci.clear();
    registered = false;
  };
}

// Source raster NASA jour+nuit mélangé (à utiliser dans fabriquerStyle)
export function sourceJN(heureSoleil, jourStyle = 'vuvio') {
  return {
    type: 'raster',
    tiles: [`joursnuit://{z}/{x}/{y}?t=${Math.round(heureSoleil)}&s=${STYLES_JOUR[jourStyle]}`],
    tileSize: 256,
    maxzoom: 8,
    attribution:
      'Jour : NASA Blue Marble, nuit : NASA Black Marble 2016 (<a href="https://www.earthdata.nasa.gov/gibs">GIBS</a>)',
  };
}

export function coucheJN(id, visible = true) {
  return {
    id,
    type: 'raster',
    source: id,
    maxzoom: 6.7,
    layout: { visibility: visible ? 'visible' : 'none' },
    paint: {
      'raster-opacity': ['interpolate', ['linear'], ['zoom'], 4.6, 1, 6.6, 0],
      'raster-fade-duration': 0,
      'raster-brightness-min': 0.018,
      'raster-brightness-max': 0.985,
      'raster-contrast': 0.035,
      'raster-saturation': 0.06,
    },
  };
}

// Lumière de MapLibre placée au vrai soleil (ancrée à la carte)
export function lumiere(heureSoleil, fond = 'jn') {
  if (fond !== 'jn') return { anchor: 'viewport', position: [1.15, 210, 30] };
  const R = Math.PI / 180;
  const [lat, lon] = soleil(heureSoleil);
  const v = [-Math.sin(lon * R) * Math.cos(lat * R), -Math.sin(lat * R), -Math.cos(lon * R) * Math.cos(lat * R)];
  return { anchor: 'map', position: [1.5, Math.atan2(v[1], v[0]) / R - 90, Math.acos(v[2]) / R] };
}

export function atmosphere(fond = 'jn', jourStyle = 'vuvio') {
  const force = fond !== 'jn' ? 0.55 : jourStyle === 'nature' ? 0.58 : jourStyle === 'etalonne' ? 0.54 : 0.58;
  return { 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, force, 4, force, 7, 0] };
}
