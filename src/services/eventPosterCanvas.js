import { normalizeLiveCoverUrl } from './liveCoverUrl.js';

// ─── Event Poster Canvas Renderer ─────────────────────────────────────────────
//
// Three formats: 'facebook' (1200×630), 'square' (1080×1080), 'story' (1080×1920)
// All rendering is purely client-side via Canvas 2D API.
// Cover images are fetched as blobs first to avoid canvas taint with Firebase Storage.

export const POSTER_FORMATS = [
  { key: 'facebook', label: 'Facebook Card',      labelFr: 'Carte Facebook',           size: '1200 × 630',  w: 1200, h: 630  },
  { key: 'square',   label: 'Instagram Post',     labelFr: 'Publication Instagram',    size: '1080 × 1080', w: 1080, h: 1080 },
  { key: 'story',    label: 'Story',              labelFr: 'Story',                    size: '1080 × 1920', w: 1080, h: 1920 },
];

// Vuvio midnight blue palette
const P = {
  bg:          '#030812',
  bgDeep:      '#010509',
  bgPanel:     '#061929',
  accent:      '#35e3dc',
  accentHalf:  'rgba(53,227,220,0.5)',
  accentDim:   'rgba(53,227,220,0.72)',
  accentGlow:  'rgba(53,227,220,0.08)',
  text:        '#f5fbff',
  textSub:     '#c8dce8',
  textMuted:   '#7ba0b4',
  textDim:     '#4a6878',
};

// ─── Image loader ──────────────────────────────────────────────────────────────

async function loadImage(url) {
  if (!url) return null;
  try {
    // Fetch as blob to avoid canvas taint with cross-origin images (Firebase Storage)
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(objectUrl); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('img load')); };
      img.src = objectUrl;
    });
  } catch {
    // Try direct load as last resort (may taint canvas but worth trying for preview)
    try {
      return await new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('direct load failed'));
        img.src = url;
      });
    } catch {
      return null;
    }
  }
}

// ─── Drawing utilities ─────────────────────────────────────────────────────────

function roundedRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.arcTo(x + w, y, x + w, y + r, r);
  ctx.lineTo(x + w, y + h - r);
  ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
  ctx.lineTo(x + r, y + h);
  ctx.arcTo(x, y + h, x, y + h - r, r);
  ctx.lineTo(x, y + r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
}

// Wrap text, return final y after last line
function wrapText(ctx, text, x, y, maxW, lineH, maxLines = 4) {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  let lineCount = 0;

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, curY);
      line = word;
      curY += lineH;
      lineCount++;
      if (lineCount >= maxLines - 1) {
        // Last line — truncate with ellipsis
        let remaining = `${word} ${words.slice(words.indexOf(word) + 1).join(' ')}`.trim();
        while (ctx.measureText(`${remaining}…`).width > maxW && remaining.length > 0) {
          remaining = remaining.slice(0, -1);
        }
        if (remaining) ctx.fillText(`${remaining}…`, x, curY);
        return curY;
      }
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, curY);
  return curY;
}

// Measure wrapped text height without drawing
function measureWrappedHeight(ctx, text, maxW, lineH, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 1;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      lines++;
      line = word;
      if (lines >= maxLines) break;
    } else {
      line = test;
    }
  }
  return (lines - 1) * lineH;
}

function drawUpcomingBadge(ctx, x, y, text, fontSize) {
  ctx.save();
  ctx.font = `600 ${fontSize}px 'Inter', system-ui, -apple-system, sans-serif`;
  const textW = ctx.measureText(text).width;
  const padX = fontSize * 1.1;
  const padY = fontSize * 0.55;
  const bw = textW + padX * 2;
  const bh = fontSize + padY * 2;

  // Pill background
  ctx.fillStyle = P.accent;
  roundedRect(ctx, x, y, bw, bh, bh / 2);
  ctx.fill();

  // Dot
  const dotR = fontSize * 0.28;
  const dotX = x + padX * 0.75;
  ctx.fillStyle = P.bgDeep;
  ctx.beginPath();
  ctx.arc(dotX, y + bh / 2, dotR, 0, Math.PI * 2);
  ctx.fill();

  // Text
  ctx.fillStyle = P.bgDeep;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + padX * 0.75 + dotR * 2, y + bh / 2);
  ctx.restore();

  return { w: bw, h: bh };
}

// Cover image: fill rect while keeping aspect ratio, anchored to center
function drawCoverFill(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const iw = img.width * scale;
  const ih = img.height * scale;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}

// ─── Decorative background (no cover) ─────────────────────────────────────────

function drawNoCoverBackground(ctx, w, h) {
  // Deep gradient
  const bg = ctx.createLinearGradient(0, 0, w * 0.7, h);
  bg.addColorStop(0, '#0d2a40');
  bg.addColorStop(0.4, '#071e30');
  bg.addColorStop(1, '#030812');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Cyan glow emanating from top-left
  const glow1 = ctx.createRadialGradient(0, 0, 0, 0, 0, w * 0.65);
  glow1.addColorStop(0, 'rgba(53,227,220,0.09)');
  glow1.addColorStop(1, 'transparent');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, w, h);

  // Faint diagonal accent lines
  ctx.save();
  ctx.strokeStyle = 'rgba(53,227,220,0.055)';
  ctx.lineWidth = Math.max(1, w * 0.0012);
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.moveTo(w * 0.04 * i, 0);
    ctx.lineTo(0, h * 0.08 * i);
    ctx.stroke();
  }
  ctx.restore();
}

// ─── Facebook 1200 × 630 ──────────────────────────────────────────────────────

function renderFacebook(ctx, { w, h, coverImg, logoImg, title, creatorName, dateStr, badgeText }) {
  const hasCover = Boolean(coverImg);

  // Background
  ctx.fillStyle = P.bgDeep;
  ctx.fillRect(0, 0, w, h);

  if (hasCover) {
    // Left half: cover image
    const coverW = Math.round(w * 0.5);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, coverW, h);
    ctx.clip();
    drawCoverFill(ctx, coverImg, 0, 0, coverW, h);
    // Fade the right edge of the cover into the dark panel
    const fade = ctx.createLinearGradient(coverW * 0.55, 0, coverW, 0);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(1, P.bgDeep);
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, coverW, h);
    ctx.restore();

    // Cyan vertical separator
    ctx.fillStyle = P.accent;
    ctx.fillRect(coverW + 2, Math.round(h * 0.15), 3, Math.round(h * 0.7));
  } else {
    drawNoCoverBackground(ctx, w, h);
  }

  // Right panel content
  const panelX = hasCover ? Math.round(w * 0.52) : Math.round(w * 0.08);
  const panelW = hasCover ? Math.round(w * 0.42) : Math.round(w * 0.76);
  const pad = 44;

  // Logo — top right
  if (logoImg) {
    const lh = 28;
    const lw = Math.round(lh * (logoImg.width / logoImg.height));
    ctx.drawImage(logoImg, w - lw - pad, pad, lw, lh);
  }

  // Badge
  const badgeY = Math.round(h * 0.26);
  const { h: bh } = drawUpcomingBadge(ctx, panelX, badgeY, badgeText, 13);

  // Title
  const titleY = badgeY + bh + 22;
  const titleMaxLines = 3;
  const titleFontSize = title.length > 55 ? 26 : title.length > 35 ? 30 : 34;
  ctx.font = `700 ${titleFontSize}px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = P.text;
  ctx.textBaseline = 'top';
  const titleLineH = Math.round(titleFontSize * 1.3);
  const titleEndY = wrapText(ctx, title, panelX, titleY, panelW, titleLineH, titleMaxLines);

  // Creator
  const creatorY = titleEndY + titleLineH + 18;
  ctx.font = `500 16px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = P.accentDim;
  ctx.textBaseline = 'top';
  ctx.fillText(creatorName, panelX, creatorY);

  // Date
  const dateY = creatorY + 30;
  ctx.font = `400 14px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = P.textMuted;
  ctx.fillText(dateStr, panelX, dateY);

  // vuvio.app bottom
  ctx.font = `400 12px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = P.textDim;
  ctx.textBaseline = 'bottom';
  ctx.fillText('vuvio.app', panelX, h - pad);
}

// ─── Square 1080 × 1080 ───────────────────────────────────────────────────────

function renderSquare(ctx, { w, h, coverImg, logoImg, title, creatorName, dateStr, badgeText }) {
  const hasCover = Boolean(coverImg);
  const padX = 72;
  const padBottom = 72;

  // Background
  if (hasCover) {
    ctx.fillStyle = P.bgDeep;
    ctx.fillRect(0, 0, w, h);
    drawCoverFill(ctx, coverImg, 0, 0, w, h);

    // Bottom dark overlay for text legibility
    const overlay = ctx.createLinearGradient(0, h * 0.32, 0, h);
    overlay.addColorStop(0, 'transparent');
    overlay.addColorStop(0.4, 'rgba(3,8,18,0.6)');
    overlay.addColorStop(1, 'rgba(3,8,18,0.93)');
    ctx.fillStyle = overlay;
    ctx.fillRect(0, 0, w, h);
  } else {
    drawNoCoverBackground(ctx, w, h);
  }

  // Logo — top left
  if (logoImg) {
    const lh = 36;
    const lw = Math.round(lh * (logoImg.width / logoImg.height));
    ctx.drawImage(logoImg, padX, 60, lw, lh);
  }

  // Content zone starts at ~58% from top when cover present, 32% otherwise
  const contentStartY = hasCover ? Math.round(h * 0.58) : Math.round(h * 0.32);

  // Badge
  const { h: bh } = drawUpcomingBadge(ctx, padX, contentStartY, badgeText, 14);

  // Title
  const titleY = contentStartY + bh + 24;
  const titleMaxLines = 3;
  const titleFontSize = title.length > 60 ? 40 : title.length > 40 ? 46 : 52;
  ctx.font = `700 ${titleFontSize}px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = P.text;
  ctx.textBaseline = 'top';
  const titleLineH = Math.round(titleFontSize * 1.25);
  const titleEndY = wrapText(ctx, title, padX, titleY, w - padX * 2, titleLineH, titleMaxLines);

  // Creator
  const creatorY = titleEndY + titleLineH + 22;
  ctx.font = `500 24px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = P.accentDim;
  ctx.fillText(creatorName, padX, creatorY);

  // Date
  ctx.font = `400 21px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = P.textMuted;
  ctx.fillText(dateStr, padX, creatorY + 44);

  // vuvio.app — bottom right
  ctx.font = `400 18px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = P.textDim;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText('vuvio.app', w - padX, h - padBottom);
  ctx.textAlign = 'left';
}

// ─── Story 1080 × 1920 ────────────────────────────────────────────────────────

function renderStory(ctx, { w, h, coverImg, logoImg, title, creatorName, dateStr, badgeText, stickerLabel }) {
  const hasCover = Boolean(coverImg);
  const padX = 80;
  const topSafe = 220;    // Instagram top safe zone
  const stickerZoneH = 320; // Reserved for link sticker at bottom
  const stickerY = h - stickerZoneH - 80;

  // Background
  if (hasCover) {
    ctx.fillStyle = P.bgDeep;
    ctx.fillRect(0, 0, w, h);
    drawCoverFill(ctx, coverImg, 0, 0, w, h);

    // Vignette top
    const topVignette = ctx.createLinearGradient(0, 0, 0, h * 0.45);
    topVignette.addColorStop(0, 'rgba(3,8,18,0.78)');
    topVignette.addColorStop(1, 'transparent');
    ctx.fillStyle = topVignette;
    ctx.fillRect(0, 0, w, h);

    // Vignette bottom
    const bottomVignette = ctx.createLinearGradient(0, h * 0.52, 0, h);
    bottomVignette.addColorStop(0, 'transparent');
    bottomVignette.addColorStop(0.35, 'rgba(3,8,18,0.65)');
    bottomVignette.addColorStop(1, 'rgba(3,8,18,0.92)');
    ctx.fillStyle = bottomVignette;
    ctx.fillRect(0, 0, w, h);
  } else {
    drawNoCoverBackground(ctx, w, h);
  }

  // ── Top section (safe zone top) ──

  // Logo
  if (logoImg) {
    const lh = 42;
    const lw = Math.round(lh * (logoImg.width / logoImg.height));
    ctx.drawImage(logoImg, padX, topSafe, lw, lh);
  }

  // Badge
  drawUpcomingBadge(ctx, padX, topSafe + 70, badgeText, 15);

  // ── Mid section: title + creator + date ──
  const titleY = topSafe + 170;
  const titleFontSize = title.length > 60 ? 54 : title.length > 40 ? 62 : 72;
  ctx.font = `700 ${titleFontSize}px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = P.text;
  ctx.textBaseline = 'top';
  const titleLineH = Math.round(titleFontSize * 1.25);
  const titleEndY = wrapText(ctx, title, padX, titleY, w - padX * 2, titleLineH, 4);

  const creatorY = titleEndY + titleLineH + 28;
  ctx.font = `500 32px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = P.accentDim;
  ctx.fillText(creatorName, padX, creatorY);

  ctx.font = `400 28px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = P.textMuted;
  ctx.fillText(dateStr, padX, creatorY + 56);

  // ── Sticker placeholder zone ──
  const stickerPadX = w * 0.14;
  const stickerW = w - stickerPadX * 2;

  // Frosted card background
  ctx.fillStyle = 'rgba(6,25,41,0.68)';
  roundedRect(ctx, stickerPadX, stickerY, stickerW, stickerZoneH, 32);
  ctx.fill();

  // Dashed border
  ctx.save();
  ctx.strokeStyle = P.accentHalf;
  ctx.lineWidth = 2.5;
  ctx.setLineDash([14, 9]);
  roundedRect(ctx, stickerPadX, stickerY, stickerW, stickerZoneH, 32);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  // Link icon placeholder
  const iconSize = 36;
  const iconX = w / 2 - iconSize / 2;
  const iconY = stickerY + stickerZoneH / 2 - iconSize / 2 - 22;
  ctx.strokeStyle = P.accentHalf;
  ctx.lineWidth = 2.5;
  // Simple chain-link icon drawn with paths
  ctx.beginPath();
  ctx.arc(iconX + 10, iconY + iconSize / 2, 8, Math.PI * 0.5, Math.PI * 1.5);
  ctx.moveTo(iconX + 10, iconY + iconSize / 2 - 8);
  ctx.lineTo(iconX + iconSize - 10, iconY + iconSize / 2 - 8);
  ctx.arc(iconX + iconSize - 10, iconY + iconSize / 2, 8, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.moveTo(iconX + 10, iconY + iconSize / 2 + 8);
  ctx.lineTo(iconX + iconSize - 10, iconY + iconSize / 2 + 8);
  ctx.stroke();
  // Cross bar
  ctx.beginPath();
  ctx.moveTo(iconX + 14, iconY + iconSize / 2);
  ctx.lineTo(iconX + iconSize - 14, iconY + iconSize / 2);
  ctx.stroke();

  ctx.fillStyle = P.accentHalf;
  ctx.font = `400 22px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(stickerLabel, w / 2, stickerY + stickerZoneH * 0.72);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  // vuvio.app above sticker
  ctx.fillStyle = P.textDim;
  ctx.font = `400 20px 'Inter', system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('vuvio.app', w / 2, stickerY - 20);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
}

// ─── Short date formatter for poster ──────────────────────────────────────────

function formatPosterDate(raw, lang) {
  if (!raw) return '';
  let d;
  if (typeof raw.toDate === 'function') d = raw.toDate();
  else if (typeof raw._seconds === 'number') d = new Date(raw._seconds * 1000);
  else if (typeof raw.seconds === 'number') d = new Date(raw.seconds * 1000);
  else d = new Date(raw);
  if (!d || !Number.isFinite(d.getTime())) return '';

  const locale = lang === 'fr' ? 'fr-FR' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
    timeZoneName: 'short',
  }).format(d);
}

// ─── Main render entry point ───────────────────────────────────────────────────

export async function renderEventPoster(canvas, { format, event, shareUrl, lang = 'en' }) {
  const fmt = POSTER_FORMATS.find((f) => f.key === format) ?? POSTER_FORMATS[0];
  const { w, h } = fmt;
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  // Wait for fonts to be ready before measuring text
  await document.fonts.ready;

  const title = event.title || '';
  const creatorName = event.creatorName || event.streamer || '';
  const dateStr = event.scheduledStartAt
    ? formatPosterDate(event.scheduledStartAt, lang)
    : (event.formattedDate || '');
  const rawCoverUrl = event.coverImageUrl || event.thumbnailUrl || null;
  const coverUrl = normalizeLiveCoverUrl(rawCoverUrl);

  const badgeText = lang === 'fr' ? '  PROCHAINEMENT EN DIRECT' : '  UPCOMING LIVE';
  const stickerLabel = lang === 'fr' ? 'Ajoutez votre sticker de lien ici' : 'Add your link sticker here';

  const logoUrl = `${window.location.origin}/assets/brand/logo2.png`;
  const [coverImg, logoImg] = await Promise.all([
    loadImage(coverUrl).then((image) => {
      if (coverUrl && !image) {
        try {
          const parsed = new URL(coverUrl, window.location.href);
          console.error('[live-cover] Event poster cover failed', { source: `${parsed.origin}${parsed.pathname}` });
        } catch {
          console.error('[live-cover] Event poster cover failed', { source: 'invalid image URL' });
        }
      }
      return image;
    }),
    loadImage(logoUrl),
  ]);

  const params = { w, h, coverImg, logoImg, title, creatorName, dateStr, badgeText, stickerLabel, shareUrl };

  if (format === 'facebook') renderFacebook(ctx, params);
  else if (format === 'square') renderSquare(ctx, params);
  else if (format === 'story') renderStory(ctx, params);
}

// Export as JPEG blob at full resolution
export async function exportPosterBlob(format, event, shareUrl, lang = 'en') {
  const canvas = document.createElement('canvas');
  await renderEventPoster(canvas, { format, event, shareUrl, lang });
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => { if (blob) resolve(blob); else reject(new Error('Canvas toBlob returned null')); },
      'image/jpeg',
      0.92,
    );
  });
}
