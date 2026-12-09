import React, { useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Frame,
  Pause,
  Play,
  Repeat,
  RotateCcw,
} from 'lucide-react';
import {
  PALETTE_PRESETS,
  STAGE_HEIGHT,
  STAGE_WIDTH,
  TARGET_FPS,
  TIMELINE_PHASES,
  TOTAL_DURATION,
  TOTAL_FRAMES,
  getPalettePreset,
} from '../data/quansolSpec';
import { renderAnimationFrame } from '../engine/quansolVector';
import { AnimationVariant, CustomAssets, WordmarkVersion } from '../types/animation';

interface MotionStageProps {
  currentTime: number;
  isPlaying: boolean;
  isLooping: boolean;
  playbackRate: number;
  showSafeArea: boolean;
  variant: AnimationVariant;
  wordmarkVersion: WordmarkVersion;
  customAssets: CustomAssets;
  fontsReady: boolean;
  onTogglePlay: () => void;
  onRestart: () => void;
  onSeek: (timeSec: number) => void;
  onStepFrame: (deltaFrames: number) => void;
  onToggleLoop: () => void;
  onChangeRate: (rate: number) => void;
  onToggleSafeArea: () => void;
  onChangeVariant: (variant: AnimationVariant) => void;
  onChangeWordmarkVersion: (version: WordmarkVersion) => void;
  onExportStill: () => void;
}


export function MotionStage({
  currentTime,
  isPlaying,
  isLooping,
  playbackRate,
  showSafeArea,
  variant,
  wordmarkVersion,
  customAssets,
  fontsReady,
  onTogglePlay,
  onRestart,
  onSeek,
  onStepFrame,
  onToggleLoop,
  onChangeRate,
  onToggleSafeArea,
  onChangeVariant,
  onChangeWordmarkVersion,
  onExportStill,
}: MotionStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  // Paint frame whenever time, variant, version, guides, fonts, or custom assets change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderAnimationFrame(ctx, currentTime, {
      variant,
      wordmarkVersion,
      showSafeArea,
      customAssets,
    });
  }, [currentTime, variant, wordmarkVersion, showSafeArea, customAssets, fontsReady]);

  const activePhase =
    TIMELINE_PHASES.find((p) => currentTime >= p.start && currentTime < p.end) ??
    TIMELINE_PHASES[TIMELINE_PHASES.length - 1];

  const currentFrame = Math.min(TOTAL_FRAMES, Math.round(currentTime * TARGET_FPS));

  const seekFromClientX = (clientX: number) => {
    const track = trackRef.current;
    if (!track) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onSeek(ratio * TOTAL_DURATION);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    isDraggingRef.current = true;
    seekFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    seekFromClientX(e.clientX);
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  const progressPct = (currentTime / TOTAL_DURATION) * 100;

  const activePreset = getPalettePreset(variant);
  const activeBrandWord = wordmarkVersion === 'v1.2' ? 'quansol' : 'quanSol';
  const variantMeta = `${activePreset.label} ${activePreset.bgHex} · ${wordmarkVersion} (${activeBrandWord})`;

  return (
    <section id="stage" className="pt-8 pb-12">
      <div className="max-w-[1360px] mx-auto px-6">
        {/* Clean editorial heading strip + palette & version switcher */}
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <h1
                className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1E293B]"
                style={{ textWrap: 'balance' }}
              >
                {activeBrandWord} 7-Second Brand Animation
              </h1>
              <p className="mt-1.5 text-sm text-[#64748B]">
                1920 × 1080 · 60 fps · {variantMeta} · Centered 1:1 safe area
              </p>
            </div>
            <div className="flex items-center gap-2.5 text-sm text-[#64748B] shrink-0">
              <span className="font-medium text-[#1E293B]">{activePhase.label}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#1E293B]">
                {currentTime.toFixed(2)}s / 7.00s
              </span>
            </div>
          </div>

          {/* 6-Color Theme Switcher + Version 1.1 / 1.2 Wordmark Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              <span className="text-xs font-medium text-[#64748B] mr-1 whitespace-nowrap shrink-0">
                Theme
              </span>
              <div
                className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/75 rounded-lg"
                role="group"
                aria-label="Logo color theme"
              >
                {PALETTE_PRESETS.map((opt) => {
                  const isSelected = variant === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeVariant(opt.id)}
                      title={`${opt.label} (${opt.bgHex})`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'bg-white text-[#1E293B] shadow-xs'
                          : 'text-[#64748B] hover:text-[#1E293B]'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border shrink-0"
                        style={{
                          backgroundColor: opt.id === 'mono' ? '#1C52D6' : opt.bgHex,
                          borderColor: opt.swatchBorder,
                        }}
                        aria-hidden="true"
                      />
                      <span>{opt.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-medium text-[#64748B] whitespace-nowrap">
                Version
              </span>
              <div
                className="inline-flex items-center gap-1 p-1 bg-[#E2E8F0]/75 rounded-lg"
                role="group"
                aria-label="Wordmark casing version"
              >
                {(
                  [
                    { id: 'v1.1' as WordmarkVersion, label: 'v1.1 · quanSol' },
                    { id: 'v1.2' as WordmarkVersion, label: 'v1.2 · quansol' },
                  ] as const
                ).map((ver) => {
                  const isActive = wordmarkVersion === ver.id;
                  return (
                    <button
                      key={ver.id}
                      type="button"
                      onClick={() => onChangeWordmarkVersion(ver.id)}
                      className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-white text-[#1C52D6] shadow-xs'
                          : 'text-[#64748B] hover:text-[#1E293B]'
                      }`}
                    >
                      {ver.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Dominant 16:9 Animation Stage */}
        <div className="bg-white border border-[#E2E8F0] rounded-2xl overflow-hidden">
          <div
            className="relative w-full aspect-video cursor-pointer select-none"
            style={{ backgroundColor: activePreset.bgHex }}
            onClick={onTogglePlay}
            role="button"
            tabIndex={0}
            aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onTogglePlay();
              }
            }}
          >
            <canvas
              ref={canvasRef}
              width={STAGE_WIDTH}
              height={STAGE_HEIGHT}
              className="w-full h-full block"
            />
          </div>

          {/* Director Scrubber & Phase Segments */}
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-5 pt-4 pb-5">
            {/* Phase labels aligned proportionally along 0.0 -> 7.0s */}
            <div className="hidden sm:flex w-full mb-2 text-xs">
              {TIMELINE_PHASES.map((phase) => {
                const widthPct = ((phase.end - phase.start) / TOTAL_DURATION) * 100;
                const isActive = activePhase.id === phase.id;
                return (
                  <button
                    key={phase.id}
                    type="button"
                    onClick={() => onSeek(phase.start + 0.01)}
                    style={{ width: `${widthPct}%` }}
                    className={`text-left pr-2 pb-1 truncate transition-colors cursor-pointer ${
                      isActive
                        ? phase.accent === 'amber'
                          ? 'text-[#D97706] font-semibold'
                          : 'text-[#0052FF] font-semibold'
                        : 'text-[#64748B] hover:text-[#1E293B]'
                    }`}
                    title={`${phase.label} (${phase.start.toFixed(1)}s–${phase.end.toFixed(1)}s)`}
                  >
                    <span className="font-mono tabular-nums mr-1.5">
                      {phase.start.toFixed(1)}s
                    </span>
                    <span>{phase.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Interactive scrub rail */}
            <div
              ref={trackRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              role="slider"
              aria-label="Animation timeline scrubber"
              aria-valuemin={0}
              aria-valuemax={TOTAL_DURATION}
              aria-valuenow={Number(currentTime.toFixed(2))}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') onStepFrame(1);
                if (e.key === 'ArrowLeft') onStepFrame(-1);
              }}
              className="relative h-8 flex items-center cursor-ew-resize touch-none select-none"
            >
              {/* Background segmented rail */}
              <div className="w-full h-2 rounded-full bg-[#E2E8F0] overflow-hidden flex">
                {TIMELINE_PHASES.map((phase, idx) => {
                  const widthPct = ((phase.end - phase.start) / TOTAL_DURATION) * 100;
                  return (
                    <div
                      key={phase.id}
                      style={{ width: `${widthPct}%` }}
                      className={`h-full ${
                        idx < TIMELINE_PHASES.length - 1 ? 'border-r border-white' : ''
                      } ${phase.accent === 'amber' ? 'bg-[#FF9E00]/25' : 'bg-transparent'}`}
                    />
                  );
                })}
              </div>

              {/* Elapsed fill */}
              <div
                className="absolute left-0 h-2 rounded-l-full pointer-events-none"
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: activePhase.accent === 'amber' ? '#FFB700' : '#1C52D6',
                }}
              />

              {/* Playhead handle */}
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-[#1C52D6] shadow-xs pointer-events-none"
                style={{ left: `${progressPct}%` }}
              />
            </div>

            {/* Transport controls row */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1E293B] rounded-lg hover:bg-[#0F172A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{isPlaying ? 'Pause' : 'Play'}</span>
                </button>

                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center justify-center w-9 h-9 text-[#1E293B] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F1F5F9] transition-colors cursor-pointer shrink-0"
                  title="Restart from 0.00s"
                  aria-label="Restart from beginning"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <div className="inline-flex items-center bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shrink-0">
                  <button
                    type="button"
                    onClick={() => onStepFrame(-1)}
                    className="px-2.5 h-9 text-[#1E293B] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                    title="Step back 1 frame"
                    aria-label="Step back 1 frame"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="px-2 text-xs font-mono tabular-nums text-[#64748B] border-x border-[#E2E8F0] leading-9 whitespace-nowrap">
                    F{String(currentFrame).padStart(3, '0')}/{TOTAL_FRAMES}
                  </span>
                  <button
                    type="button"
                    onClick={() => onStepFrame(1)}
                    className="px-2.5 h-9 text-[#1E293B] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
                    title="Step forward 1 frame"
                    aria-label="Step forward 1 frame"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Speed segmented control */}
                <div className="inline-flex items-center p-0.5 bg-[#E2E8F0]/70 rounded-lg shrink-0">
                  {[0.5, 1].map((rate) => (
                    <button
                      key={rate}
                      type="button"
                      onClick={() => onChangeRate(rate)}
                      className={`px-2.5 py-1.5 text-xs font-mono tabular-nums rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        playbackRate === rate
                          ? 'bg-white text-[#1E293B] font-semibold shadow-xs'
                          : 'text-[#64748B] hover:text-[#1E293B]'
                      }`}
                    >
                      {rate}×
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleLoop}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isLooping
                      ? 'bg-[#0052FF]/8 border-[#0052FF]/30 text-[#0052FF]'
                      : 'bg-white border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B]'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>Loop</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSafeArea}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    showSafeArea
                      ? 'bg-[#0052FF]/8 border-[#0052FF]/30 text-[#0052FF]'
                      : 'bg-white border-[#E2E8F0] text-[#64748B] hover:text-[#1E293B]'
                  }`}
                >
                  <Frame className="w-3.5 h-3.5" />
                  <span>1:1 Safe Area</span>
                </button>

                <button
                  type="button"
                  onClick={onExportStill}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-[#E2E8F0] text-[#1E293B] rounded-lg hover:bg-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Final Lockup PNG</span>
                </button>
              </div>
            </div>

            {/* Active beat note */}
            <p className="mt-3 text-xs text-[#64748B]">{activePhase.description}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
