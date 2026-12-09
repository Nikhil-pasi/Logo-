import { BRAND_HEX, easeOutCubic } from '../data/quansolSpec';
import { AnimationVariant, PreparedCharacterMedia, VendorListing } from '../types/animation';

export const VENDOR_EQUIPMENT_LABELS: Record<string, string> = {
  'vendor-01': 'Blue Bristle Solar Brush · Young Pro',
  'vendor-02': 'Telescopic Rubber Squeegee · Mid-40s Pro',
  'vendor-03': 'Pressure Mist Spray Wand · Early-30s Pro',
  'vendor-04': 'Pressurized Foam Sprayer · Senior Pro',
};

/**
 * Inspects a loaded vendor portrait/badge image:
 * - If all 4 corners are transparent or near-white, treats it as a self-contained circular badge,
 *   tightly crops away outer white margin around the badge circle, and marks isBadge = true so
 *   its built-in caption pill is never covered by a second text bar.
 * - Otherwise keeps it as a full-bleed circular portrait with the clean lower caption band.
 */
export function prepareCharacterMedia(img: HTMLImageElement): PreparedCharacterMedia {
  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  if (natW <= 0 || natH <= 0) {
    return { media: img, isBadge: false };
  }

  const probeSize = 256;
  const probe = document.createElement('canvas');
  probe.width = probeSize;
  probe.height = probeSize;
  const pCtx = probe.getContext('2d', { willReadFrequently: true });
  if (!pCtx) return { media: img, isBadge: false };

  pCtx.drawImage(img, 0, 0, probeSize, probeSize);
  const { data } = pCtx.getImageData(0, 0, probeSize, probeSize);

  const isBgPixel = (x: number, y: number): boolean => {
    const o = (y * probeSize + x) * 4;
    const r = data[o];
    const g = data[o + 1];
    const b = data[o + 2];
    const a = data[o + 3];
    return a < 25 || (r > 240 && g > 240 && b > 240);
  };

  const cornersAreBg =
    isBgPixel(4, 4) &&
    isBgPixel(probeSize - 5, 4) &&
    isBgPixel(4, probeSize - 5) &&
    isBgPixel(probeSize - 5, probeSize - 5);

  if (!cornersAreBg) {
    return { media: img, isBadge: false };
  }

  let minX = probeSize;
  let maxX = 0;
  let minY = probeSize;
  let maxY = 0;

  for (let y = 0; y < probeSize; y++) {
    for (let x = 0; x < probeSize; x++) {
      if (!isBgPixel(x, y)) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const spanX = maxX - minX;
  const spanY = maxY - minY;
  if (spanX < probeSize * 0.35 || spanY < probeSize * 0.35) {
    return { media: img, isBadge: true };
  }

  // Handle circular badges where a tool (e.g. brush) extends slightly beyond one side of the ring
  const diam = Math.min(spanX, spanY);
  const cyProbe = (minY + maxY) / 2;
  let cxProbe = (minX + maxX) / 2;

  if (spanX > spanY * 1.025) {
    const leftMargin = minX;
    const rightMargin = probeSize - 1 - maxX;
    cxProbe = leftMargin >= rightMargin ? minX + diam / 2 : maxX - diam / 2;
  }

  // Crop slightly inside the outer ring edge (96.2%) so white halo disappears and the inner yellow/blue rim hugs the Q opening cleanly
  const srcCx = (cxProbe / probeSize) * natW;
  const srcCy = (cyProbe / probeSize) * natH;
  const srcR = ((diam / 2) * 0.962 / probeSize) * Math.min(natW, natH);

  const sx = Math.max(0, srcCx - srcR);
  const sy = Math.max(0, srcCy - srcR);
  const sSize = Math.min(natW - sx, natH - sy, srcR * 2);

  const outSize = 640;
  const out = document.createElement('canvas');
  out.width = outSize;
  out.height = outSize;
  const oCtx = out.getContext('2d');
  if (!oCtx) return { media: img, isBadge: true };

  oCtx.imageSmoothingEnabled = true;
  oCtx.imageSmoothingQuality = 'high';
  oCtx.drawImage(img, sx, sy, sSize, sSize, 0, 0, outSize, outSize);

  return { media: out, isBadge: true };
}

function drawRatingStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  color: string
): void {
  const innerR = outerR * 0.44;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a circular vendor profile inside the open Q lens:
 * - Top ~76%: Crisp full-bleed cleaner portrait & solar-cleaning tool (no yellow circle border).
 * - Bottom ~24% of the circle: Solid primary brand Cobalt (#1C52D6) segment containing
 *   high-contrast white vendor name, rating star, and ₹/panel price.
 * - Single clean primary Cobalt outer rim only.
 */
export function drawCleanerCharacterProfile(
  ctx: CanvasRenderingContext2D,
  vendor: VendorListing,
  vendorIndex: number,
  prepared: PreparedCharacterMedia | null,
  cardCx: number,
  cardCy: number,
  lensRadius: number,
  selectionStrength: number,
  cardOpacity: number,
  variant: AnimationVariant,
  blurPx: number = 0
): void {
  if (cardOpacity <= 0.001) return;

  const isDark = variant === 'dark';
  const isMono = variant === 'mono';
  const s = lensRadius / 154;

  const primaryColor = BRAND_HEX.cobalt;
  const starColor = isMono ? BRAND_HEX.white : BRAND_HEX.amber;

  ctx.save();
  ctx.globalAlpha = cardOpacity;

  // Clip strictly to crisp circular medallion
  ctx.beginPath();
  ctx.arc(cardCx, cardCy, lensRadius - 0.5 * s, 0, Math.PI * 2);
  ctx.clip();

  const media = prepared?.media ?? null;
  const isBadge = prepared?.isBadge ?? false;
  const mediaReady =
    media !== null &&
    (media instanceof HTMLCanvasElement
      ? media.width > 0
      : media.complete && media.naturalWidth > 0);

  // Inner layer: portrait + bottom Cobalt info band (blurs smoothly at end of Lock 03 as 4-side lines start)
  ctx.save();
  const scaledBlur = blurPx > 0.05 ? blurPx * s : 0;
  if (scaledBlur > 0.05) {
    ctx.filter = isMono
      ? `grayscale(100%) contrast(1.06) blur(${scaledBlur.toFixed(1)}px)`
      : `blur(${scaledBlur.toFixed(1)}px)`;
  } else if (isMono) {
    ctx.filter = 'grayscale(100%) contrast(1.06)';
  }

  if (mediaReady && media) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (isBadge) {
      const drawDiam = lensRadius * (scaledBlur > 0.05 ? 2.12 : 2.02);
      ctx.drawImage(media, cardCx - drawDiam / 2, cardCy - drawDiam / 2, drawDiam, drawDiam);
    } else {
      // Position clean studio portrait snugly in the top ~76% so helmet, face, and tool sit cleanly above the bottom Cobalt band
      const drawDiam = lensRadius * (scaledBlur > 0.05 ? 2.16 : 2.06);
      const drawX = cardCx - drawDiam / 2;
      const drawY = cardCy - lensRadius - (scaledBlur > 0.05 ? 8 : 4) * s;
      ctx.drawImage(media, drawX, drawY, drawDiam, drawDiam);
    }

    if (isMono) {
      ctx.save();
      ctx.filter = 'none';
      ctx.globalCompositeOperation = 'color';
      ctx.fillStyle = primaryColor;
      ctx.fillRect(cardCx - lensRadius, cardCy - lensRadius, lensRadius * 2, lensRadius * 2);
      ctx.restore();
    }
  } else {
    const fallbackBgs = ['#EBF3FF', '#F5F3FF', '#FFF0E5', '#EDF3FA'];
    ctx.fillStyle = isDark ? '#16213E' : fallbackBgs[vendorIndex % 4];
    ctx.fillRect(cardCx - lensRadius, cardCy - lensRadius, lensRadius * 2, lensRadius * 2);
  }

  // Bottom 24% solid primary brand Cobalt (#1C52D6) circular segment with crisp white info
  // Total circle height = 2 * lensRadius (100%); bandTopY = cardCy + 0.52 * lensRadius => exact bottom 24%
  if (!isBadge) {
    const bandTopY = cardCy + lensRadius * 0.52;
    const bandH = lensRadius * 0.48 + 14 * s;

    // Solid primary Cobalt half-color fill
    ctx.fillStyle = primaryColor;
    ctx.fillRect(cardCx - lensRadius - 12 * s, bandTopY, (lensRadius + 12 * s) * 2, bandH);

    // Subtle crisp white hairline separating portrait photo from the Cobalt bottom band
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.fillRect(cardCx - lensRadius, bandTopY, lensRadius * 2, 1.8 * s);

    // Line 1: Vendor name in clean white Bold Poppins
    ctx.fillStyle = BRAND_HEX.white;
    ctx.font = `700 ${Math.round(16 * s)}px "Poppins", -apple-system, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(vendor.fullName, cardCx, bandTopY + 10 * s);

    // Line 2: Compact high-contrast "★ 4.9 | ₹25/panel" centered safely inside the circular curve
    const metaY = bandTopY + 32 * s;
    const ratingText = vendor.rating;
    const divText = '  |  ';
    const priceText = vendor.price;

    const starW = 14 * s;
    ctx.font = `700 ${Math.round(13.5 * s)}px "Poppins", -apple-system, sans-serif`;
    const wRating = ctx.measureText(ratingText).width;
    ctx.font = `500 ${Math.round(12.5 * s)}px "Poppins", -apple-system, sans-serif`;
    const wDiv = ctx.measureText(divText).width;
    ctx.font = `700 ${Math.round(13.5 * s)}px "Poppins", -apple-system, sans-serif`;
    const wPrice = ctx.measureText(priceText).width;

    const totalW = starW + wRating + wDiv + wPrice;
    let curX = cardCx - totalW / 2;

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    drawRatingStar(ctx, curX + 5.5 * s, metaY + 7 * s, 5.5 * s, starColor);
    curX += starW;

    ctx.fillStyle = BRAND_HEX.white;
    ctx.font = `700 ${Math.round(13.5 * s)}px "Poppins", -apple-system, sans-serif`;
    ctx.fillText(ratingText, curX, metaY);
    curX += wRating;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.font = `500 ${Math.round(12.5 * s)}px "Poppins", -apple-system, sans-serif`;
    ctx.fillText(divText, curX, metaY + 0.5 * s);
    curX += wDiv;

    ctx.fillStyle = BRAND_HEX.white;
    ctx.font = `700 ${Math.round(13.5 * s)}px "Poppins", -apple-system, sans-serif`;
    ctx.fillText(priceText, curX, metaY);
  }

  // End blurred inner layer so the primary Cobalt rim remains 100% razor-sharp
  ctx.restore();

  // Single clean primary brand Cobalt (#1C52D6) circular rim (NO yellow circle line)
  const lockBoost = selectionStrength > 0.01 ? easeOutCubic(selectionStrength) : 0;
  ctx.save();
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = (3.5 + lockBoost * 2.5) * s;
  ctx.beginPath();
  ctx.arc(cardCx, cardCy, lensRadius - (1.8 + lockBoost * 1.2) * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}
