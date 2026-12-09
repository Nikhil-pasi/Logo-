import {
  BRAND_HEX,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  VENDOR_LISTINGS,
  clamp,
  easeInCubic,
  easeInOutCubic,
  easeOutCubic,
  easeOutQuart,
  getPalettePreset,
  lerp,
  norm,
} from '../data/quansolSpec';
import {
  AnimationVariant,
  CustomAssets,
  RenderOptions,
  WordmarkVersion,
} from '../types/animation';
import { drawCleanerCharacterProfile } from './cleanerCharacters';

/**
 * Heavy geometric constants matching the supplied QuanSol standalone Q PNG (721 x 890):
 * - Outer bowl radius: 304 px, inner opening radius: 155 px => ring thickness = 149 px (0.49 * outerR)
 * - Centerline radius R = 229.5 px, stroke width w = 149 px => w / R = 0.649
 * - Divider crosshair thickness: 24 px => divider / R = 0.1046
 */
export const Q_STROKE_RATIO = 0.649;
export const Q_DIVIDER_RATIO = 0.1046;
export const Q_STEM_TOP_RATIO = -1.28;
export const Q_AMBER_START_RATIO = 1.42;
export const Q_STEM_END_RATIO = 2.13;

// Search phase geometry (1920 x 1080 canvas, centered inside 1:1 safe area)
export const SEARCH_Q_CX = 960;
export const SEARCH_Q_CY = 540;
export const SEARCH_Q_DRAW_HEIGHT = 880;
export const SEARCH_Q_VECTOR_R = 212;

interface LockupMetrics {
  qTargetCx: number;
  qTargetCy: number;
  qTargetHeight: number;
  uanSolMaskLeft: number;
  starCx: number;
  starCy: number;
  starR: number;
}

const LIGHT_METRICS: LockupMetrics = {
  qTargetCx: 527.5,
  qTargetCy: 538.5,
  qTargetHeight: 218,
  uanSolMaskLeft: 613,
  starCx: 1332.0,
  starCy: 511.8,
  starR: 48.0,
};

const DARK_METRICS: LockupMetrics = {
  qTargetCx: 560.5,
  qTargetCy: 530.0,
  qTargetHeight: 202,
  uanSolMaskLeft: 641,
  starCx: 1305.5,
  starCy: 504.9,
  starR: 42.4,
};

const MONO_METRICS: LockupMetrics = {
  qTargetCx: 570.0,
  qTargetCy: 567.0,
  qTargetHeight: 204,
  uanSolMaskLeft: 645,
  starCx: 1306.7,
  starCy: 532.4,
  starR: 44.0,
};

function getLockupMetrics(variant: AnimationVariant): LockupMetrics {
  if (variant === 'dark') return DARK_METRICS;
  if (variant === 'mono') return MONO_METRICS;
  return LIGHT_METRICS;
}

/**
 * Strips near-white background pixels to pure transparency so raster lockups composite
 * seamlessly onto Pure White, Powder Blue, Soft Lavender White, and Warm Sunset Peach
 * with zero white box edge.
 */
export function keyNearWhiteToTransparent(img: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(img, 0, 0);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imageData.data;

  for (let i = 0; i < d.length; i += 4) {
    const minChannel = Math.min(d[i], d[i + 1], d[i + 2]);
    if (minChannel >= 244) {
      d[i + 3] = 0;
    } else if (minChannel > 232) {
      const factor = (244 - minChannel) / 12;
      d[i + 3] = Math.round(d[i + 3] * factor);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/**
 * Extracts Panel 02 (Dark Background Version: quanSol + Solar safai, ek jagah.)
 */
export function cropDarkLockupFromSheet(sheetImg: HTMLImageElement): HTMLCanvasElement {
  const sx = 1003;
  const sy = 640;
  const sw = 712;
  const sh = 256;

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(sheetImg, sx, sy, sw, sh, 0, 0, sw, sh);
  const imageData = ctx.getImageData(0, 0, sw, sh);
  const d = imageData.data;

  for (let i = 0; i < d.length; i += 4) {
    const dist =
      Math.abs(d[i] - 13) + Math.abs(d[i + 1] - 20) + Math.abs(d[i + 2] - 39);
    if (dist <= 18) {
      d[i + 3] = 0;
    } else if (dist < 42) {
      d[i + 3] = Math.round((d[i + 3] * (dist - 18)) / 24);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/**
 * Extracts Panel 03 (One-Color Version: monochrome cobalt quanSol with white star)
 */
export function cropMonoLockupFromSheet(sheetImg: HTMLImageElement): HTMLCanvasElement {
  const sx = 1912;
  const sy = 666;
  const sw = 708;
  const sh = 198;

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(sheetImg, sx, sy, sw, sh, 0, 0, sw, sh);
  const imageData = ctx.getImageData(0, 0, sw, sh);
  const d = imageData.data;

  for (let i = 0; i < d.length; i += 4) {
    const minChannel = Math.min(d[i], d[i + 1], d[i + 2]);
    if (minChannel >= 242) {
      d[i + 3] = 0;
    } else if (minChannel > 230) {
      const factor = (242 - minChannel) / 12;
      d[i + 3] = Math.round(d[i + 3] * factor);
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/**
 * Derives a One-Color Cobalt Q preserving the exact 721 x 890 silhouette.
 */
export function deriveMonoQFromSupplied(qImg: HTMLImageElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = qImg.naturalWidth;
  canvas.height = qImg.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(qImg, 0, 0);
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imageData.data;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 8) continue;
    d[i] = 28;
    d[i + 1] = 82;
    d[i + 2] = 214;
  }

  ctx.putImageData(imageData, 0, 0);
  return canvas;
}

/**
 * Derives a pixel-exact ring-only copy of the supplied Q (keeping 100% of the heavy outer
 * cobalt bowl, flat-top stem, and amber tip with a completely clear, unobstructed circular center).
 */
export function deriveQRingOnly(
  media: HTMLImageElement | HTMLCanvasElement,
  offsetX: number = 0.0007,
  offsetY: number = -0.1157,
  radiusRatio: number = 0.1747
): HTMLCanvasElement {
  const w = media instanceof HTMLImageElement ? media.naturalWidth : media.width;
  const h = media instanceof HTMLImageElement ? media.naturalHeight : media.height;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(media, 0, 0);

  const cx = w / 2 + offsetX * w;
  const cy = h / 2 + offsetY * h;
  const clearR = radiusRatio * h - 1.5;

  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx, cy, Math.max(1, clearR), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return canvas;
}

export function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  color: string = BRAND_HEX.amber,
  rotationRad: number = 0
): void {
  ctx.save();
  ctx.translate(cx, cy);
  if (rotationRad !== 0) ctx.rotate(rotationRad);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -outerRadius);
  ctx.quadraticCurveTo(innerRadius * 0.42, -innerRadius * 0.42, outerRadius, 0);
  ctx.quadraticCurveTo(innerRadius * 0.42, innerRadius * 0.42, 0, outerRadius);
  ctx.quadraticCurveTo(-innerRadius * 0.42, innerRadius * 0.42, -outerRadius, 0);
  ctx.quadraticCurveTo(-innerRadius * 0.42, -innerRadius * 0.42, 0, -outerRadius);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawQuanSolQMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  R: number,
  variant: AnimationVariant = 'light',
  crossRevealProgress: number = 1
): void {
  const w = R * Q_STROKE_RATIO;
  const halfW = w / 2;
  const rInner = R - halfW;
  const dividerW = Math.max(2, R * Q_DIVIDER_RATIO);
  const stemW = w * 0.96;
  const stemHalfW = stemW / 2;
  const stemX = cx + R;
  const stemTopY = cy + R * Q_STEM_TOP_RATIO;
  const amberStartY = cy + R * Q_AMBER_START_RATIO;
  const stemEndY = cy + R * Q_STEM_END_RATIO;

  const bodyColor = BRAND_HEX.cobalt;
  const tipColor = variant === 'mono' ? BRAND_HEX.cobalt : BRAND_HEX.amber;

  ctx.save();

  // Sharp 4-sides-inward geometric reveal of the 2 intersecting lines meeting at center
  if (crossRevealProgress > 0.005) {
    const p = clamp(crossRevealProgress, 0, 1);
    const edge = rInner + halfW * 0.25;
    const armLen = edge * p;
    ctx.strokeStyle = bodyColor;
    ctx.lineWidth = dividerW;
    ctx.lineCap = 'butt';
    ctx.beginPath();
    // Left -> center
    ctx.moveTo(cx - edge, cy);
    ctx.lineTo(cx - edge + armLen, cy);
    // Right -> center
    ctx.moveTo(cx + edge, cy);
    ctx.lineTo(cx + edge - armLen, cy);
    // Top -> center
    ctx.moveTo(cx, cy - edge);
    ctx.lineTo(cx, cy - edge + armLen);
    // Bottom -> center
    ctx.moveTo(cx, cy + edge);
    ctx.lineTo(cx, cy + edge - armLen);
    ctx.stroke();
  }

  ctx.strokeStyle = bodyColor;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = bodyColor;
  ctx.fillRect(stemX - stemHalfW, stemTopY, stemW, amberStartY - stemTopY);

  ctx.fillStyle = tipColor;
  ctx.fillRect(stemX - stemHalfW, amberStartY, stemW, stemEndY - amberStartY - stemHalfW);
  ctx.beginPath();
  ctx.arc(stemX, stemEndY - stemHalfW, stemHalfW, 0, Math.PI);
  ctx.fill();

  ctx.restore();
}

export function drawFallbackUanSolRemainder(
  ctx: CanvasRenderingContext2D,
  variant: AnimationVariant = 'light',
  wordmarkVersion: WordmarkVersion = 'v1.1'
): void {
  ctx.save();
  const fontSize = 236;
  const baselineY = variant === 'mono' ? 610 : 580;

  ctx.font = `800 ${fontSize}px "Poppins", -apple-system, sans-serif`;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  const startX = 620;
  const part1 = wordmarkVersion === 'v1.2' ? 'uans' : 'uanS';
  const part2 = 'l';
  const w1 = ctx.measureText(part1).width;
  const oDiam = fontSize * 0.57;
  const oGap = fontSize * 0.04;

  ctx.fillStyle = BRAND_HEX.cobalt;
  ctx.fillText(part1, startX, baselineY);

  const oCx = startX + w1 + oGap + oDiam / 2;
  const oCy = baselineY - oDiam / 2 + fontSize * 0.01;
  ctx.beginPath();
  ctx.arc(oCx, oCy, oDiam / 2, 0, Math.PI * 2);
  ctx.fill();
  drawFourPointStar(
    ctx,
    oCx,
    oCy,
    oDiam * 0.42,
    oDiam * 0.14,
    variant === 'mono' ? BRAND_HEX.white : BRAND_HEX.amber
  );

  ctx.fillStyle = BRAND_HEX.cobalt;
  ctx.fillText(part2, startX + w1 + oGap + oDiam + oGap, baselineY);

  if (variant !== 'mono') {
    ctx.fillStyle = variant === 'dark' ? BRAND_HEX.white : BRAND_HEX.navy;
    ctx.font = `400 72px "Poppins", -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Solar safai, ek jagah.', 1050, baselineY + 34);
  }

  ctx.restore();
}

function drawFittedMedia(
  ctx: CanvasRenderingContext2D,
  media: HTMLImageElement | HTMLCanvasElement,
  centerX: number,
  centerY: number,
  maxWidth: number,
  maxHeight: number,
  opacity: number = 1
): void {
  const natW = media instanceof HTMLImageElement ? media.naturalWidth : media.width;
  const natH = media instanceof HTMLImageElement ? media.naturalHeight : media.height;
  const aspect = natW / Math.max(1, natH);

  let drawW = maxWidth;
  let drawH = drawW / aspect;
  if (drawH > maxHeight) {
    drawH = maxHeight;
    drawW = drawH * aspect;
  }
  const drawX = centerX - drawW / 2;
  const drawY = centerY - drawH / 2;

  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(media, drawX, drawY, drawW, drawH);
  ctx.restore();
}

function getSuppliedQLensGeometry(
  media: HTMLImageElement | HTMLCanvasElement,
  assets: CustomAssets,
  qCenterX: number,
  qCenterY: number,
  targetHeight: number
): { lensCx: number; lensCy: number; lensR: number; drawW: number; drawH: number } {
  const natW = media instanceof HTMLImageElement ? media.naturalWidth : media.width;
  const natH = media instanceof HTMLImageElement ? media.naturalHeight : media.height;
  const aspect = natW / Math.max(1, natH);
  const drawH = targetHeight * assets.calibration.scale;
  const drawW = drawH * aspect;

  return {
    lensCx: qCenterX + assets.calibration.offsetX * drawW,
    lensCy: qCenterY + assets.calibration.offsetY * drawH,
    lensR: assets.calibration.radiusRatio * drawH,
    drawW,
    drawH,
  };
}

/**
 * Crisp star blink / twinkle inside the solid cobalt "o" of "Sol" (5.34s - 5.80s).
 */
function drawStarTwinkleOverlay(
  ctx: CanvasRenderingContext2D,
  t: number,
  metrics: LockupMetrics,
  variant: AnimationVariant
): void {
  if (t < 5.34 || t >= 5.8) return;

  const p = norm(t, 5.34, 5.8);
  let scale = 1;
  let rotDeg = 0;

  if (p < 0.34) {
    const k = easeInOutCubic(p / 0.34);
    scale = lerp(1.0, 0.18, k);
    rotDeg = lerp(0, 18, k);
  } else if (p < 0.72) {
    const k = easeOutCubic((p - 0.34) / 0.38);
    scale = lerp(0.18, 1.24, k);
    rotDeg = lerp(18, -5, k);
  } else {
    const k = easeInOutCubic((p - 0.72) / 0.28);
    scale = lerp(1.24, 1.0, k);
    rotDeg = lerp(-5, 0, k);
  }

  const starColor = variant === 'mono' ? BRAND_HEX.white : BRAND_HEX.amber;
  const rotRad = (rotDeg * Math.PI) / 180;

  ctx.save();
  ctx.fillStyle = BRAND_HEX.cobalt;
  ctx.beginPath();
  ctx.arc(metrics.starCx, metrics.starCy, metrics.starR * 1.06, 0, Math.PI * 2);
  ctx.fill();

  drawFourPointStar(
    ctx,
    metrics.starCx,
    metrics.starCy,
    metrics.starR * scale,
    metrics.starR * 0.33 * scale,
    starColor,
    rotRad
  );
  ctx.restore();
}

/**
 * Renders one deterministic frame of the 7-second QuanSol 1920x1080 animation:
 *  0.00 - 0.70s : Open-center Q lens glides smoothly from left to center (crystal clear center, zero blur).
 *  0.70 - 3.40s : Browse 4 studio-illustrated solar-cleaning characters in circular profiles (01 -> 04)
 *                 completely unobstructed inside the clear Q center.
 *  3.40 - 4.10s : Character 03 (BrightRoof Care · Mist Spray Wand) returns with a crisp Amber highlight ring.
 *  4.10 - 4.70s : Character exits cleanly; the signature 4-cell Q interior design crisply draws in
 *                 via a sharp expanding geometric reveal (zero blur / zero ghost opacity!).
 *  4.65 - 5.80s : The full 4-cell amber-tipped Q glides intact into "quanSol", "uanSol" + tagline wipe in,
 *                 and the Amber four-point star inside "o" of "Sol" blinks cleanly once.
 *  5.80 - 7.00s : Rock-steady static hold for 1.20s.
 */
/**
 * Version 1.2 ("quansol"): masks ONLY the capital "S" in the supplied lockup and replaces it
 * with a pixel-aligned lowercase "s" in the exact same Poppins Bold font, thickness, x-height,
 * and sampled Cobalt ink as the adjacent "n" and "o".
 */
function drawLowercaseSReplacement(
  ctx: CanvasRenderingContext2D,
  variant: AnimationVariant,
  bgHex: string
): void {
  let clearX: number;
  let clearY: number;
  let clearW: number;
  let clearH: number;
  let centerX: number;
  let yTop: number;
  let yBot: number;
  let inkHex: string;

  if (variant === 'dark') {
    const sc = 980 / 712;
    const ox = 470;
    const oy = 540 - (256 * sc) / 2;
    clearX = ox + 444 * sc;
    clearY = oy + 12 * sc;
    clearW = 109 * sc;
    clearH = 144 * sc;
    centerX = ox + 499 * sc;
    yTop = oy + 54.0 * sc;
    yBot = oy + 152.0 * sc;
    inkHex = '#2764F2';
  } else if (variant === 'mono') {
    const sc = 980 / 708;
    const ox = 470;
    const oy = 540 - (198 * sc) / 2;
    clearX = ox + 442 * sc;
    clearY = oy + 10 * sc;
    clearW = 109 * sc;
    clearH = 145 * sc;
    centerX = ox + 497 * sc;
    yTop = oy + 52.0 * sc;
    yBot = oy + 150.0 * sc;
    inkHex = '#1648CE';
  } else {
    // Light / Powder Blue / Soft Lavender White / Warm Sunset Peach (full-bleed 1920x1080 lockup)
    clearX = 1091;
    clearY = 380;
    clearW = 160;
    clearH = 212;
    centerX = 1171.5;
    yTop = 440.2;
    yBot = 585.0;
    inkHex = '#1952D5';
  }

  ctx.save();
  // 1. Cleanly cover only the capital S with the active stage backdrop color
  ctx.fillStyle = bgHex;
  ctx.fillRect(clearX, clearY, clearW, clearH);

  // 2. Measure lowercase "s" in Poppins Bold (700) to snap exact optical height to adjacent "a" and "o"
  const refSize = 200;
  ctx.font = `700 ${refSize}px "Poppins", -apple-system, sans-serif`;
  const refMetrics = ctx.measureText('s');
  const refH =
    (refMetrics.actualBoundingBoxAscent || refSize * 0.56) +
    (refMetrics.actualBoundingBoxDescent || refSize * 0.02);
  const targetH = yBot - yTop;
  const fontSize = (targetH / refH) * refSize;

  ctx.font = `700 ${fontSize}px "Poppins", -apple-system, sans-serif`;
  const m = ctx.measureText('s');
  const ascent = m.actualBoundingBoxAscent || targetH * 0.97;

  ctx.fillStyle = inkHex;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('s', centerX, yTop + ascent);
  ctx.restore();
}

export function renderAnimationFrame(
  ctx: CanvasRenderingContext2D,
  rawTimeSec: number,
  options: RenderOptions = {}
): void {
  const t = clamp(rawTimeSec, 0, 7.0);
  const variant: AnimationVariant = options.variant ?? 'light';
  const wordmarkVersion: WordmarkVersion = options.wordmarkVersion ?? 'v1.1';
  const preset = getPalettePreset(variant);
  const assets = options.customAssets;
  const metrics = getLockupMetrics(variant);

  const activeQFull: HTMLImageElement | HTMLCanvasElement | null =
    variant === 'mono'
      ? assets?.monoQ ?? assets?.standaloneQ ?? null
      : assets?.standaloneQ ?? null;

  const activeQRing: HTMLCanvasElement | null =
    variant === 'mono'
      ? assets?.monoQRingOnly ?? assets?.qRingOnly ?? null
      : assets?.qRingOnly ?? null;

  const activeLockupMedia: HTMLImageElement | HTMLCanvasElement | null =
    variant === 'dark'
      ? assets?.darkLockup ?? null
      : variant === 'mono'
        ? assets?.monoLockup ?? null
        : assets?.fullLockup ?? null;

  ctx.save();
  ctx.fillStyle = preset.bgHex;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  // =========================================================================
  // PHASE A: Q position, scale, and crisp geometric 4-cell interior reveal (NO BLUR!)
  // =========================================================================
  let qCx = SEARCH_Q_CX;
  let qCy = SEARCH_Q_CY;
  let qDrawH = SEARCH_Q_DRAW_HEIGHT;
  let qVecR = SEARCH_Q_VECTOR_R;
  let qOpacity = 1;

  // Keep Q center 100% CLEAR (0.0) while vendors browse and Vendor 03 locks (0.00 - 4.18s).
  // From 4.18 - 4.64s, the 2 intersecting Cobalt lines grow inward from all 4 outer circle edges
  // to intersect at the middle while the 4 corner cells sweep from the 4 corners inward to center!
  const crossLineProgress =
    t < 4.18 ? 0 : easeOutCubic(norm(t, 4.18, 4.52));
  const cornerShutterProgress =
    t < 4.24 ? 0 : easeInOutCubic(norm(t, 4.24, 4.64));

  if (t < 0.7) {
    const p = easeOutQuart(norm(t, 0.0, 0.7));
    qCx = lerp(260, SEARCH_Q_CX, p);
    qCy = SEARCH_Q_CY;
    qOpacity = clamp(norm(t, 0.0, 0.22), 0, 1);
  } else if (t >= 4.64) {
    // Full 4-cell Q glides & scales straight into the "q" of "quanSol" and STAYS intact!
    const moveP = easeInOutCubic(norm(t, 4.64, 5.26));
    qCx = lerp(SEARCH_Q_CX, metrics.qTargetCx, moveP);
    qCy = lerp(SEARCH_Q_CY, metrics.qTargetCy, moveP);
    qDrawH = lerp(SEARCH_Q_DRAW_HEIGHT, metrics.qTargetHeight, moveP);
    qVecR = lerp(SEARCH_Q_VECTOR_R, 52, moveP);
    qOpacity = 1;
  }

  let lensCx = qCx;
  let lensCy = qCy - qVecR * 0.45;
  let lensR = qVecR * (1 - Q_STROKE_RATIO / 2);

  if (activeQFull && assets) {
    const geom = getSuppliedQLensGeometry(activeQFull, assets, qCx, qCy, qDrawH);
    lensCx = geom.lensCx;
    lensCy = geom.lensCy;
    lensR = geom.lensR;
  }

  // =========================================================================
  // LAYER 1 (BEHIND CLEAR Q CENTER): 4 Cleaner Circular Profiles (01 -> 04 -> Lock on 03)
  // =========================================================================
  if (t >= 0.7 && t < 4.64) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(lensCx, lensCy, lensR + 1.5, 0, Math.PI * 2);
    ctx.clip();

    const slideDist = lensR * 2.24;
    const charImgs = assets?.characterImages ?? [];

    if (t < 3.4) {
      const slotDur = (3.4 - 0.7) / 4; // 0.675s per vendor
      const elapsed = t - 0.7;
      const idx = Math.min(3, Math.floor(elapsed / slotDur));
      const localT = elapsed - idx * slotDur;

      let cardX = lensCx;
      let cardOpacity = 1;

      if (localT < 0.19) {
        const p = easeOutCubic(localT / 0.19);
        cardX = lerp(lensCx + slideDist, lensCx, p);
      } else if (localT > 0.5) {
        const p = easeInCubic((localT - 0.5) / (slotDur - 0.5));
        cardX = lerp(lensCx, lensCx - slideDist, p);
        cardOpacity = 1 - p * 0.15;
      }

      drawCleanerCharacterProfile(
        ctx,
        VENDOR_LISTINGS[idx],
        idx,
        charImgs[idx] ?? null,
        cardX,
        lensCy,
        lensR,
        0,
        cardOpacity,
        variant
      );
    } else {
      // 3.40 - 3.72s: Return from Vendor 04 back to Vendor 03.
      // 3.72 - 4.14s: LOCK Vendor 03 dead-still and razor-sharp at center (cardX === lensCx).
      // 4.14 - 4.64s: Instant smooth blur on locked Vendor 03 right as the 4-side Cobalt lines sweep in!
      const localT = t - 3.4;
      const enterP = easeOutCubic(norm(localT, 0.0, 0.32));
      const cardX = lerp(lensCx - slideDist * 0.95, lensCx, enterP);
      const lockP = easeOutCubic(norm(localT, 0.32, 0.54));
      const lockBlurPx = t < 4.14 ? 0 : easeOutCubic(norm(t, 4.14, 4.34)) * 13;

      drawCleanerCharacterProfile(
        ctx,
        VENDOR_LISTINGS[2],
        2,
        charImgs[2] ?? null,
        cardX,
        lensCy,
        lensR,
        lockP,
        1,
        variant,
        lockBlurPx
      );
    }

    ctx.restore();
  }

  // =========================================================================
  // LAYER 2: Reveal "uanSol" + "Solar safai, ek jagah." cleanly right of Q (5.05s - 5.58s)
  //          + Star twinkle blink inside "o" of "Sol" (5.34s - 5.80s)
  // =========================================================================
  if (t >= 5.05) {
    const wipeP = easeOutCubic(norm(t, 5.05, 5.58));

    if (wipeP > 0.001) {
      ctx.save();
      const maskLeft = metrics.uanSolMaskLeft;
      const maskWidth = (1520 - maskLeft) * wipeP;
      ctx.beginPath();
      ctx.rect(maskLeft, 0, maskWidth, STAGE_HEIGHT);
      ctx.clip();

      if (activeLockupMedia) {
        if (variant !== 'dark' && variant !== 'mono' && assets?.fullLockupIsDefault) {
          drawFittedMedia(
            ctx,
            activeLockupMedia,
            STAGE_WIDTH / 2,
            STAGE_HEIGHT / 2,
            STAGE_WIDTH,
            STAGE_HEIGHT,
            1
          );
        } else {
          drawFittedMedia(
            ctx,
            activeLockupMedia,
            STAGE_WIDTH / 2,
            STAGE_HEIGHT / 2,
            980,
            420,
            1
          );
        }

        // Version 1.2: replace ONLY capital "S" with lowercase "s" in the exact same font & ink
        if (wordmarkVersion === 'v1.2') {
          drawLowercaseSReplacement(ctx, variant, preset.bgHex);
        }
      } else {
        drawFallbackUanSolRemainder(ctx, variant, wordmarkVersion);
      }

      // Crisp joyful star blink inside "o" of "Sol" (5.34s - 5.80s)
      drawStarTwinkleOverlay(ctx, t, metrics, variant);

      ctx.restore();
    }
  }

  // =========================================================================
  // LAYER 3 (FOREGROUND): Supplied Q Mark (100% clear center during browse; crisp 4-cell reveal at 4.34s!)
  // =========================================================================
  if (qOpacity > 0.001) {
    if (activeQFull && assets) {
      const geom = getSuppliedQLensGeometry(activeQFull, assets, qCx, qCy, qDrawH);
      const drawX = qCx - geom.drawW / 2;
      const drawY = qCy - geom.drawH / 2;

      ctx.save();
      ctx.globalAlpha = qOpacity;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      if (activeQRing && (cornerShutterProgress < 0.995 || crossLineProgress < 0.995)) {
        // 1. Always draw the exact supplied bold outer Q bowl + stem + amber tip at 100% sharpness
        ctx.drawImage(activeQRing, drawX, drawY, geom.drawW, geom.drawH);

        // 2. 4-Corner Inward Shutter (4.24 - 4.64s): the 4 outer corners of the circle sweep cleanly
        //    inward toward the center (lensCx, lensCy) to reveal the 4 clean solar cells
        if (cornerShutterProgress > 0.005) {
          const R = lensR + 3;
          const qSize = R * cornerShutterProgress + 0.5;
          ctx.save();
          ctx.beginPath();
          ctx.arc(lensCx, lensCy, R, 0, Math.PI * 2);
          ctx.clip();

          ctx.beginPath();
          // Top-Left corner -> center
          ctx.rect(lensCx - R, lensCy - R, qSize, qSize);
          // Top-Right corner -> center
          ctx.rect(lensCx + R - qSize, lensCy - R, qSize, qSize);
          // Bottom-Left corner -> center
          ctx.rect(lensCx - R, lensCy + R - qSize, qSize, qSize);
          // Bottom-Right corner -> center
          ctx.rect(lensCx + R - qSize, lensCy + R - qSize, qSize, qSize);
          ctx.clip();

          ctx.fillStyle = preset.bgHex;
          ctx.fillRect(lensCx - R - 2, lensCy - R - 2, (R + 2) * 2, (R + 2) * 2);
          ctx.drawImage(activeQFull, drawX, drawY, geom.drawW, geom.drawH);
          ctx.restore();
        }

        // 3. 4-Sides Inward Intersecting Cross Lines (4.18 - 4.52s): the 2 perpendicular Cobalt lines
        //    grow simultaneously from Top, Bottom, Left, and Right of the circle rim to intersect at center
        if (crossLineProgress > 0.005) {
          const R = lensR + 3;
          const armLen = R * crossLineProgress + 1;
          const barHalf = lensR * 0.115;

          ctx.save();
          ctx.beginPath();
          ctx.arc(lensCx, lensCy, R, 0, Math.PI * 2);
          ctx.clip();

          ctx.beginPath();
          // Top edge -> center
          ctx.rect(lensCx - barHalf, lensCy - R, barHalf * 2, armLen);
          // Bottom edge -> center
          ctx.rect(lensCx - barHalf, lensCy + R - armLen, barHalf * 2, armLen);
          // Left edge -> center
          ctx.rect(lensCx - R, lensCy - barHalf, armLen, barHalf * 2);
          // Right edge -> center
          ctx.rect(lensCx + R - armLen, lensCy - barHalf, armLen, barHalf * 2);
          ctx.clip();

          ctx.drawImage(activeQFull, drawX, drawY, geom.drawW, geom.drawH);
          ctx.restore();
        }
      } else {
        // Full 100% crisp supplied 4-cell Q mark
        ctx.drawImage(activeQFull, drawX, drawY, geom.drawW, geom.drawH);
      }

      ctx.restore();
    } else {
      ctx.save();
      ctx.globalAlpha = qOpacity;
      drawQuanSolQMark(ctx, lensCx, lensCy, qVecR, variant, crossLineProgress);
      ctx.restore();
    }
  }

  // =========================================================================
  // OPTIONAL DIRECTOR SAFE-AREA GUIDE (Preview UI only)
  // =========================================================================
  if (options.showSafeArea) {
    const safeLeft = (STAGE_WIDTH - STAGE_HEIGHT) / 2;
    ctx.save();
    ctx.strokeStyle =
      variant === 'dark' ? 'rgba(255, 255, 255, 0.25)' : 'rgba(28, 82, 214, 0.28)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(safeLeft, 2, STAGE_HEIGHT, STAGE_HEIGHT - 4);

    ctx.strokeStyle =
      variant === 'dark' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(100, 116, 139, 0.22)';
    ctx.strokeRect(safeLeft + 60, 60, STAGE_HEIGHT - 120, STAGE_HEIGHT - 120);

    ctx.setLineDash([]);
    ctx.strokeStyle =
      variant === 'dark' ? 'rgba(255, 255, 255, 0.22)' : 'rgba(28, 82, 214, 0.22)';
    ctx.beginPath();
    ctx.moveTo(STAGE_WIDTH / 2 - 20, STAGE_HEIGHT / 2);
    ctx.lineTo(STAGE_WIDTH / 2 + 20, STAGE_HEIGHT / 2);
    ctx.moveTo(STAGE_WIDTH / 2, STAGE_HEIGHT / 2 - 20);
    ctx.lineTo(STAGE_WIDTH / 2, STAGE_HEIGHT / 2 + 20);
    ctx.stroke();

    ctx.fillStyle = variant === 'dark' ? 'rgba(255, 255, 255, 0.65)' : BRAND_HEX.slate;
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('1:1 SAFE AREA (1080 × 1080)', safeLeft + 18, 36);
    ctx.restore();
  }

  ctx.restore();
}

export function generateStandaloneQSvg(variant: AnimationVariant = 'light'): string {
  const W = 721;
  const H = 890;
  const cx = 361;
  const cy = 342;
  const rInner = 155;
  const ringThick = 149;
  const rMid = rInner + ringThick / 2;
  const dividerW = 24;
  const stemX = 518;
  const stemW = 142;
  const stemTopY = 58;
  const amberStartY = 668;
  const stemBotY = 830;
  const tipR = stemW / 2;

  const bodyColor = BRAND_HEX.cobalt;
  const tipColor = variant === 'mono' ? BRAND_HEX.cobalt : BRAND_HEX.amber;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" fill="none">
  <line x1="${cx - rInner - 20}" y1="${cy}" x2="${cx + rInner + 20}" y2="${cy}" stroke="${bodyColor}" stroke-width="${dividerW}" />
  <line x1="${cx}" y1="${cy - rInner - 20}" x2="${cx}" y2="${cy + rInner + 20}" stroke="${bodyColor}" stroke-width="${dividerW}" />
  <circle cx="${cx}" cy="${cy}" r="${rMid}" stroke="${bodyColor}" stroke-width="${ringThick}" />
  <rect x="${stemX}" y="${stemTopY}" width="${stemW}" height="${amberStartY - stemTopY}" fill="${bodyColor}" />
  <rect x="${stemX}" y="${amberStartY}" width="${stemW}" height="${stemBotY - amberStartY - tipR}" fill="${tipColor}" />
  <path d="M ${stemX} ${stemBotY - tipR} A ${tipR} ${tipR} 0 0 0 ${stemX + stemW} ${stemBotY - tipR} Z" fill="${tipColor}" />
</svg>`;
}

export function generateFullLockupSvg(
  variant: AnimationVariant = 'light',
  wordmarkVersion: WordmarkVersion = 'v1.1'
): string {
  const width = 1920;
  const height = 1080;
  const bg = getPalettePreset(variant).bgHex;
  const starColor = variant === 'mono' ? BRAND_HEX.white : BRAND_HEX.amber;
  const tipColor = variant === 'mono' ? BRAND_HEX.cobalt : BRAND_HEX.amber;
  const tagColor = variant === 'dark' ? BRAND_HEX.white : BRAND_HEX.navy;
  const oCx = 1332;
  const oCy = variant === 'mono' ? 542 : 512;
  const textY = variant === 'mono' ? 610 : 580;
  const oR = 68;
  const starO = 48;
  const starI = 16;

  const qScale = 0.245;
  const qTx = 439;
  const qTy = variant === 'mono' ? 456 : 426;
  const wordPart1 = wordmarkVersion === 'v1.2' ? 'uans' : 'uanS';

  const taglineMarkup =
    variant === 'mono'
      ? ''
      : `\n  <text x="1050" y="694" fill="${tagColor}" font-family="'Poppins', -apple-system, BlinkMacSystemFont, sans-serif" font-size="72" font-weight="400" text-anchor="middle">Solar safai, ek jagah.</text>`;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" fill="none">
  <rect width="${width}" height="${height}" fill="${bg}" />
  <g transform="translate(${qTx}, ${qTy}) scale(${qScale})">
    <line x1="186" y1="342" x2="536" y2="342" stroke="${BRAND_HEX.cobalt}" stroke-width="24" />
    <line x1="361" y1="167" x2="361" y2="517" stroke="${BRAND_HEX.cobalt}" stroke-width="24" />
    <circle cx="361" cy="342" r="229.5" stroke="${BRAND_HEX.cobalt}" stroke-width="149" />
    <rect x="518" y="58" width="142" height="610" fill="${BRAND_HEX.cobalt}" />
    <rect x="518" y="668" width="142" height="91" fill="${tipColor}" />
    <path d="M 518 759 A 71 71 0 0 0 660 759 Z" fill="${tipColor}" />
  </g>
  <text x="618" y="${textY}" fill="${BRAND_HEX.cobalt}" font-family="'Poppins', -apple-system, BlinkMacSystemFont, sans-serif" font-size="234" font-weight="800" letter-spacing="-4">${wordPart1}</text>
  <circle cx="${oCx}" cy="${oCy}" r="${oR}" fill="${BRAND_HEX.cobalt}" />
  <path d="M ${oCx} ${oCy - starO} Q ${oCx + starI * 0.42} ${oCy - starI * 0.42} ${oCx + starO} ${oCy} Q ${oCx + starI * 0.42} ${oCy + starI * 0.42} ${oCx} ${oCy + starO} Q ${oCx - starI * 0.42} ${oCy + starI * 0.42} ${oCx - starO} ${oCy} Q ${oCx - starI * 0.42} ${oCy - starI * 0.42} ${oCx} ${oCy - starO} Z" fill="${starColor}" />
  <text x="1410" y="${textY}" fill="${BRAND_HEX.cobalt}" font-family="'Poppins', -apple-system, BlinkMacSystemFont, sans-serif" font-size="234" font-weight="800">l</text>${taglineMarkup}
</svg>`;
}
