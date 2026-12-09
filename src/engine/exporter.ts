import {
  BRAND_HEX,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  TARGET_FPS,
  TOTAL_DURATION,
  getPalettePreset,
} from '../data/quansolSpec';
import { AnimationVariant, CustomAssets, WordmarkVersion } from '../types/animation';
import {
  drawQuanSolQMark,
  generateFullLockupSvg,
  generateStandaloneQSvg,
  renderAnimationFrame,
} from './quansolVector';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function variantSuffix(variant: AnimationVariant, wordmarkVersion: WordmarkVersion = 'v1.1'): string {
  const vPart = variant === 'light' ? '' : `-${variant}`;
  const verPart = wordmarkVersion === 'v1.2' ? '-v1.2' : '';
  return `${vPart}${verPart}`;
}

/**
 * Exports a crisp 1920 x 1080 PNG still of the final static hold lockup (t = 6.40s).
 */
export async function exportFinalStillPng(
  customAssets?: CustomAssets,
  variant: AnimationVariant = 'light',
  wordmarkVersion: WordmarkVersion = 'v1.1'
): Promise<void> {
  if (document.fonts) await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = STAGE_WIDTH;
  canvas.height = STAGE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  renderAnimationFrame(ctx, 6.4, {
    variant,
    wordmarkVersion,
    showSafeArea: false,
    customAssets,
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode PNG still.'))),
      'image/png'
    );
  });
  triggerDownload(
    blob,
    `quansol-final-lockup${variantSuffix(variant, wordmarkVersion)}-1920x1080.png`
  );
}

/**
 * Exports a clean 1024 x 1024 transparent PNG of the standalone Q mark in the active variant.
 */
export async function exportStandaloneQPng(
  customAssets?: CustomAssets,
  variant: AnimationVariant = 'light'
): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  ctx.clearRect(0, 0, 1024, 1024);

  const qMedia =
    variant === 'mono'
      ? customAssets?.monoQ ?? customAssets?.standaloneQ
      : customAssets?.standaloneQ;

  if (qMedia) {
    const natW = qMedia instanceof HTMLImageElement ? qMedia.naturalWidth : qMedia.width;
    const natH = qMedia instanceof HTMLImageElement ? qMedia.naturalHeight : qMedia.height;
    const aspect = natW / Math.max(1, natH);
    let drawW = 860;
    let drawH = drawW / aspect;
    if (drawH > 860) {
      drawH = 860;
      drawW = drawH * aspect;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(qMedia, (1024 - drawW) / 2, (1024 - drawH) / 2, drawW, drawH);
  } else {
    drawQuanSolQMark(ctx, 512, 412, 224, variant);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode transparent Q PNG.'))),
      'image/png'
    );
  });
  triggerDownload(blob, `quansol-standalone-q${variantSuffix(variant)}-transparent.png`);
}

/**
 * Exports editable vector SVG files (standalone Q or full lockup) for the active variant.
 */
export function exportSvgAsset(
  kind: 'standalone-q' | 'full-lockup',
  variant: AnimationVariant = 'light',
  wordmarkVersion: WordmarkVersion = 'v1.1'
): void {
  const svg =
    kind === 'standalone-q'
      ? generateStandaloneQSvg(variant)
      : generateFullLockupSvg(variant, wordmarkVersion);
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const filename =
    kind === 'standalone-q'
      ? `quansol-standalone-q${variantSuffix(variant)}.svg`
      : `quansol-full-lockup${variantSuffix(variant, wordmarkVersion)}.svg`;
  triggerDownload(blob, filename);
}

/**
 * Exports a clean 4-frame director storyboard contact sheet PNG (1920 x 1220).
 */
export async function exportStoryboardSheet(
  customAssets?: CustomAssets,
  variant: AnimationVariant = 'light',
  wordmarkVersion: WordmarkVersion = 'v1.1'
): Promise<void> {
  if (document.fonts) await document.fonts.ready;

  const frames = [
    { time: 0.65, label: '01 · Q Arrives (0.65s)' },
    { time: 1.72, label: '02 · Browse Vendors (1.72s)' },
    { time: 3.85, label: '03 · Return to Vendor 03 (3.85s)' },
    { time: 6.4, label: '04 · Final Hold (6.40s)' },
  ];

  const sheetW = 1920;
  const sheetH = 1220;
  const sheet = document.createElement('canvas');
  sheet.width = sheetW;
  sheet.height = sheetH;
  const sCtx = sheet.getContext('2d');
  if (!sCtx) throw new Error('Canvas 2D context unavailable.');

  sCtx.fillStyle = '#F8FAFC';
  sCtx.fillRect(0, 0, sheetW, sheetH);

  const preset = getPalettePreset(variant);
  const brandWord = wordmarkVersion === 'v1.2' ? 'quansol' : 'quanSol';
  const variantLabel = `${preset.label} ${preset.bgHex} · ${wordmarkVersion} (${brandWord})`;

  sCtx.fillStyle = BRAND_HEX.navy;
  sCtx.font = '700 32px "Poppins", sans-serif';
  sCtx.fillText(`${brandWord} — 7-Second Brand Animation Storyboard`, 64, 72);

  sCtx.fillStyle = BRAND_HEX.slate;
  sCtx.font = '500 18px "DM Sans", sans-serif';
  sCtx.fillText(`1920 × 1080 · 60 fps · ${variantLabel}`, 64, 106);

  const frameCanvas = document.createElement('canvas');
  frameCanvas.width = STAGE_WIDTH;
  frameCanvas.height = STAGE_HEIGHT;
  const fCtx = frameCanvas.getContext('2d')!;

  const tileW = 876;
  const tileH = 493;
  const gapX = 40;
  const gapY = 56;
  const startX = 64;
  const startY = 148;

  frames.forEach((frame, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = startX + col * (tileW + gapX);
    const y = startY + row * (tileH + gapY);

    renderAnimationFrame(fCtx, frame.time, {
      variant,
      wordmarkVersion,
      showSafeArea: false,
      customAssets,
    });

    sCtx.fillStyle = preset.bgHex;
    sCtx.fillRect(x, y, tileW, tileH);
    sCtx.drawImage(frameCanvas, x, y, tileW, tileH);
    sCtx.strokeStyle = BRAND_HEX.ice;
    sCtx.lineWidth = 2;
    sCtx.strokeRect(x, y, tileW, tileH);

    sCtx.fillStyle = BRAND_HEX.navy;
    sCtx.font = '600 18px "DM Sans", sans-serif';
    sCtx.fillText(frame.label, x, y + tileH + 28);
  });

  const blob = await new Promise<Blob>((resolve, reject) => {
    sheet.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode storyboard PNG.'))),
      'image/png'
    );
  });
  triggerDownload(
    blob,
    `quansol-animation-storyboard${variantSuffix(variant, wordmarkVersion)}.png`
  );
}

function pickVideoMimeType(): { mimeType: string; ext: string } {
  const candidates = [
    { mimeType: 'video/mp4;codecs=avc1.42E01E', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video recording is not supported in this browser.');
  }
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) {
      return c;
    }
  }
  return { mimeType: '', ext: 'webm' };
}

/**
 * Records the complete 7.00-second 1920x1080 60fps animation directly from an offscreen canvas.
 */
export async function exportVideo1080p60(
  customAssets: CustomAssets | undefined,
  variant: AnimationVariant,
  wordmarkVersion: WordmarkVersion,
  onProgress: (ratio: number) => void
): Promise<{ filename: string; format: string }> {
  if (document.fonts) await document.fonts.ready;

  const { mimeType, ext } = pickVideoMimeType();
  const canvas = document.createElement('canvas');
  canvas.width = STAGE_WIDTH;
  canvas.height = STAGE_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  renderAnimationFrame(ctx, 0, {
    variant,
    wordmarkVersion,
    showSafeArea: false,
    customAssets,
  });

  const stream = canvas.captureStream(TARGET_FPS);
  const recorderOptions: MediaRecorderOptions = {
    videoBitsPerSecond: 14_000_000,
  };
  if (mimeType) recorderOptions.mimeType = mimeType;

  const recorder = new MediaRecorder(stream, recorderOptions);
  const chunks: BlobPart[] = [];

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      chunks.push(ev.data);
    }
  };

  const recordingFinished = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      resolve(blob);
    };
    recorder.onerror = () => reject(new Error('Video export failed during recording.'));
  });

  recorder.start(100);

  const startMs = performance.now();
  const totalMs = TOTAL_DURATION * 1000;

  await new Promise<void>((resolve) => {
    const step = (now: number) => {
      const elapsedMs = now - startMs;
      const t = Math.min(TOTAL_DURATION, elapsedMs / 1000);
      renderAnimationFrame(ctx, t, {
        variant,
        wordmarkVersion,
        showSafeArea: false,
        customAssets,
      });
      onProgress(Math.min(1, elapsedMs / totalMs));

      if (elapsedMs < totalMs) {
        requestAnimationFrame(step);
      } else {
        renderAnimationFrame(ctx, TOTAL_DURATION, {
          variant,
          wordmarkVersion,
          showSafeArea: false,
          customAssets,
        });
        window.setTimeout(() => {
          recorder.stop();
          stream.getTracks().forEach((tr) => tr.stop());
          resolve();
        }, 120);
      }
    };
    requestAnimationFrame(step);
  });

  const blob = await recordingFinished;
  const filename = `quansol-logo-animation${variantSuffix(variant, wordmarkVersion)}-1920x1080-60fps.${ext}`;
  triggerDownload(blob, filename);

  return { filename, format: ext.toUpperCase() };
}
