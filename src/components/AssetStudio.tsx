import React, { useEffect, useRef } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import {
  DEFAULT_CALIBRATION,
  PALETTE_PRESETS,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  SUPPLIED_ASSETS,
  getPalettePreset,
} from '../data/quansolSpec';
import { drawQuanSolQMark, renderAnimationFrame } from '../engine/quansolVector';
import {
  AnimationVariant,
  CustomAssets,
  CustomLensCalibration,
  WordmarkVersion,
} from '../types/animation';

interface AssetStudioProps {
  variant: AnimationVariant;
  wordmarkVersion: WordmarkVersion;
  customAssets: CustomAssets;
  fontsReady: boolean;
  onChangeVariant: (variant: AnimationVariant) => void;
  onUploadQ: (file: File) => void;
  onUploadLockup: (file: File) => void;
  onResetQToSupplied: () => void;
  onResetLockupToSupplied: () => void;
  onUpdateCalibration: (next: CustomLensCalibration) => void;
  onExportQPng: () => void;
  onExportQSvg: () => void;
  onExportLockupPng: () => void;
  onExportLockupSvg: () => void;
}

function VariantLockupPreview({
  variant,
  wordmarkVersion,
  customAssets,
  fontsReady,
}: {
  variant: AnimationVariant;
  wordmarkVersion: WordmarkVersion;
  customAssets: CustomAssets;
  fontsReady: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(canvas.width / STAGE_WIDTH, canvas.height / STAGE_HEIGHT);
    renderAnimationFrame(ctx, 6.4, {
      variant,
      wordmarkVersion,
      showSafeArea: false,
      customAssets,
    });
    ctx.restore();
  }, [variant, wordmarkVersion, customAssets, fontsReady]);

  return <canvas ref={ref} width={640} height={360} className="w-full aspect-video block" />;
}

export function AssetStudio({
  variant,
  wordmarkVersion,
  customAssets,
  fontsReady,
  onChangeVariant,
  onUploadQ,
  onUploadLockup,
  onResetQToSupplied,
  onResetLockupToSupplied,
  onUpdateCalibration,
  onExportQPng,
  onExportQSvg,
  onExportLockupPng,
  onExportLockupSvg,
}: AssetStudioProps) {
  const qCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lockupCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const qInputRef = useRef<HTMLInputElement | null>(null);
  const lockupInputRef = useRef<HTMLInputElement | null>(null);

  // Render transparent standalone Q preview in active variant
  useEffect(() => {
    const canvas = qCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const qMedia =
      variant === 'mono'
        ? customAssets.monoQ ?? customAssets.standaloneQ
        : customAssets.standaloneQ;

    if (qMedia) {
      const natW = qMedia instanceof HTMLImageElement ? qMedia.naturalWidth : qMedia.width;
      const natH = qMedia instanceof HTMLImageElement ? qMedia.naturalHeight : qMedia.height;
      const aspect = natW / Math.max(1, natH);
      let drawW = 430;
      let drawH = drawW / aspect;
      if (drawH > 430) {
        drawH = 430;
        drawW = drawH * aspect;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(qMedia, (512 - drawW) / 2, (512 - drawH) / 2, drawW, drawH);
    } else {
      drawQuanSolQMark(ctx, 256, 206, 112, variant);
    }
  }, [variant, customAssets.standaloneQ, customAssets.monoQ]);

  // Render active final lockup preview (t = 6.40s)
  useEffect(() => {
    const canvas = lockupCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(canvas.width / STAGE_WIDTH, canvas.height / STAGE_HEIGHT);
    renderAnimationFrame(ctx, 6.4, {
      variant,
      wordmarkVersion,
      showSafeArea: false,
      customAssets,
    });
    ctx.restore();
  }, [variant, wordmarkVersion, customAssets, fontsReady]);

  const handleFileChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    cb: (file: File) => void
  ) => {
    const file = e.target.files?.[0];
    if (file) cb(file);
    e.target.value = '';
  };

  const activePreset = getPalettePreset(variant);

  return (
    <section id="assets" className="py-12 border-t border-[#E2E8F0]">
      <div className="max-w-[1360px] mx-auto px-6">
        <div className="mb-8">
          <h2 className="text-xl font-bold tracking-tight text-[#1E293B]">
            Color Themes, Variations & Locked Assets
          </h2>
          <p className="mt-1 text-sm text-[#64748B] max-w-2xl">
            Preview quanSol on Pure White, Powder Blue, Soft Lavender White, Warm Sunset Peach,
            Dark Midnight, or One-Color Cobalt. Click any theme to switch the stage and export in
            1080p 60fps video, PNG, or SVG.
          </p>
        </div>

        {/* 6 Palette Variations + Standalone App Icon Reference */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {PALETTE_PRESETS.map((item) => {
            const isActive = variant === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeVariant(item.id)}
                className={`text-left bg-white rounded-xl border overflow-hidden transition-colors cursor-pointer ${
                  isActive
                    ? 'border-[#1C52D6] ring-1 ring-[#1C52D6]/20'
                    : 'border-[#E2E8F0] hover:border-[#64748B]/50'
                }`}
              >
                <div className="border-b border-[#E2E8F0] overflow-hidden">
                  <VariantLockupPreview
                    variant={item.id}
                    wordmarkVersion={wordmarkVersion}
                    customAssets={customAssets}
                    fontsReady={fontsReady}
                  />
                </div>
                <div className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full border shrink-0"
                        style={{
                          backgroundColor: item.id === 'mono' ? '#1C52D6' : item.bgHex,
                          borderColor: item.swatchBorder,
                        }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-semibold text-[#1E293B] truncate">
                        {item.label}
                      </span>
                    </div>
                    {isActive && (
                      <span className="text-xs font-semibold text-[#1C52D6] shrink-0">Active</span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-[#64748B]">
                    <span className="font-mono tabular-nums">{item.bgHex}</span> · {item.description}
                  </div>
                </div>
              </button>
            );
          })}

          {/* Standalone App Icon (Reference Only) */}
          <div className="bg-white rounded-xl border border-[#E2E8F0] overflow-hidden flex flex-col">
            <div className="aspect-video bg-[#F8FAFC] border-b border-[#E2E8F0] flex items-center justify-center p-4">
              <img
                src={SUPPLIED_ASSETS.appIcon}
                alt="quanSol standalone app icon"
                className="h-full max-h-28 w-auto object-contain rounded-2xl"
              />
            </div>
            <div className="px-4 py-3 flex-1">
              <div className="text-sm font-semibold text-[#1E293B]">Standalone App Icon</div>
              <div className="mt-0.5 text-xs text-[#64748B]">
                Square crop reference · Excluded from video
              </div>
            </div>
          </div>
        </div>

        {/* Active Asset Downloads + Locked Overlay Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Active Standalone Transparent Q */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col">
              <div
                className={`flex items-center justify-center p-6 border-b border-[#E2E8F0] aspect-square ${
                  variant === 'dark' ? 'bg-[#0D1427]' : 'checkerboard-bg'
                }`}
              >
                <canvas
                  ref={qCanvasRef}
                  width={512}
                  height={512}
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-[#1E293B]">
                    Standalone Q Mark
                  </h3>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Transparent 4-cell Q · Matched to active {activePreset.label} theme
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onExportQPng}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1E293B] rounded-lg hover:bg-[#0F172A] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>PNG (Transparent)</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExportQSvg}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1E293B] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>SVG</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Active Full Lockup */}
            <div className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden flex flex-col">
              <div
                className="flex items-center justify-center p-4 border-b border-[#E2E8F0] aspect-square"
                style={{ backgroundColor: activePreset.bgHex }}
              >
                <canvas
                  ref={lockupCanvasRef}
                  width={960}
                  height={540}
                  className="w-full aspect-video object-contain"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-[#1E293B]">
                    Active Final Lockup
                  </h3>
                  <p className="mt-1 text-xs text-[#64748B]">
                    Exact supplied quanSol artwork · Ready for 1920 × 1080 PNG or editable SVG
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onExportLockupPng}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#1C52D6] rounded-lg hover:bg-[#1642B0] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>1080p PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={onExportLockupSvg}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#1E293B] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>SVG</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right 5 cols: Locked Reference Artwork & Lens Calibration */}
          <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 flex flex-col justify-between gap-6">
            <div>
              <h3 className="text-base font-semibold text-[#1E293B]">
                Locked Reference Artwork & Mask Calibration
              </h3>
              <p className="mt-1 text-xs text-[#64748B] leading-relaxed">
                Your supplied PNG files and 3-variation brand sheet are pre-loaded and locked in
                place. Replace files anytime or adjust the circular lens mask below.
              </p>

              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-3 py-3 border-y border-[#E2E8F0]">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#1E293B]">
                      Image 1 · Transparent Standalone Q
                    </div>
                    <div className="text-xs text-[#64748B] truncate">
                      {customAssets.standaloneQName ?? 'Loading supplied Q artwork…'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      ref={qInputRef}
                      type="file"
                      accept="image/png,image/svg+xml,image/webp"
                      onChange={(e) => handleFileChange(e, onUploadQ)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => qInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E293B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Replace</span>
                    </button>
                    {!customAssets.standaloneQIsDefault && (
                      <button
                        type="button"
                        onClick={onResetQToSupplied}
                        className="inline-flex items-center justify-center w-8 h-8 text-[#64748B] hover:text-[#1E293B] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
                        title="Restore supplied Q artwork"
                        aria-label="Restore supplied Q artwork"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0]">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#1E293B]">
                      Image 2 · Primary Light Lockup
                    </div>
                    <div className="text-xs text-[#64748B] truncate">
                      {customAssets.fullLockupName ?? 'Loading supplied full lockup…'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      ref={lockupInputRef}
                      type="file"
                      accept="image/png,image/svg+xml,image/webp"
                      onChange={(e) => handleFileChange(e, onUploadLockup)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => lockupInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1E293B] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg hover:bg-[#E2E8F0]/60 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Replace</span>
                    </button>
                    {!customAssets.fullLockupIsDefault && (
                      <button
                        type="button"
                        onClick={onResetLockupToSupplied}
                        className="inline-flex items-center justify-center w-8 h-8 text-[#64748B] hover:text-[#1E293B] rounded-lg hover:bg-[#F1F5F9] cursor-pointer"
                        title="Restore supplied full lockup"
                        aria-label="Restore supplied full lockup"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Lens calibration controls */}
              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1E293B]">
                    Circular Lens Mask Alignment
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateCalibration(DEFAULT_CALIBRATION)}
                    className="inline-flex items-center gap-1 text-xs text-[#64748B] hover:text-[#1C52D6] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset exact fit</span>
                  </button>
                </div>

                <label className="block">
                  <div className="flex justify-between text-xs text-[#64748B] mb-1">
                    <span>Lens Vertical Offset</span>
                    <span className="font-mono tabular-nums">
                      {(customAssets.calibration.offsetY * 100).toFixed(1)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-0.25}
                    max={0.25}
                    step={0.002}
                    value={customAssets.calibration.offsetY}
                    onChange={(e) =>
                      onUpdateCalibration({
                        ...customAssets.calibration,
                        offsetY: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#1C52D6]"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-xs text-[#64748B] mb-1">
                    <span>Lens Opening Radius</span>
                    <span className="font-mono tabular-nums">
                      {(customAssets.calibration.radiusRatio * 100).toFixed(2)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.12}
                    max={0.35}
                    step={0.002}
                    value={customAssets.calibration.radiusRatio}
                    onChange={(e) =>
                      onUpdateCalibration({
                        ...customAssets.calibration,
                        radiusRatio: Number(e.target.value),
                      })
                    }
                    className="w-full accent-[#1C52D6]"
                  />
                </label>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] text-xs text-[#64748B]">
              Dark Background (Panel 02) and One-Color (Panel 03) lockups are cropped directly from
              your supplied brand variations sheet with presentation headings removed.
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
