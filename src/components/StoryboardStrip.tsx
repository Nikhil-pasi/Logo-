import { useEffect, useRef } from 'react';
import { Download } from 'lucide-react';
import { KEYFRAME_CHECKPOINTS, STAGE_HEIGHT, STAGE_WIDTH } from '../data/quansolSpec';
import { renderAnimationFrame } from '../engine/quansolVector';
import { AnimationVariant, CustomAssets, WordmarkVersion } from '../types/animation';

interface StoryboardStripProps {
  currentTime: number;
  variant: AnimationVariant;
  wordmarkVersion: WordmarkVersion;
  customAssets: CustomAssets;
  fontsReady: boolean;
  onSelectTime: (timeSec: number) => void;
  onExportSheet: () => void;
}

function KeyframeThumb({
  time,
  variant,
  wordmarkVersion,
  customAssets,
  fontsReady,
}: {
  time: number;
  variant: AnimationVariant;
  wordmarkVersion: WordmarkVersion;
  customAssets: CustomAssets;
  fontsReady: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(canvas.width / STAGE_WIDTH, canvas.height / STAGE_HEIGHT);
    renderAnimationFrame(ctx, time, {
      variant,
      wordmarkVersion,
      showSafeArea: false,
      customAssets,
    });
    ctx.restore();
  }, [time, variant, wordmarkVersion, customAssets, fontsReady]);

  return (
    <canvas
      ref={canvasRef}
      width={480}
      height={270}
      className="w-full aspect-video block"
    />
  );
}

export function StoryboardStrip({
  currentTime,
  variant,
  wordmarkVersion,
  customAssets,
  fontsReady,
  onSelectTime,
  onExportSheet,
}: StoryboardStripProps) {
  return (
    <section id="storyboard" className="py-12 border-t border-[#E2E8F0]">
      <div className="max-w-[1360px] mx-auto px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#1E293B]">
              Storyboard Keyframes
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              Click any beat to jump the stage directly to that exact frame.
            </p>
          </div>
          <button
            type="button"
            onClick={onExportSheet}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#1E293B] bg-white border border-[#E2E8F0] rounded-lg hover:bg-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Download className="w-4 h-4" />
            <span>Download Contact Sheet PNG</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {KEYFRAME_CHECKPOINTS.map((cp) => {
            const isNear = Math.abs(currentTime - cp.time) < 0.28;
            return (
              <button
                key={cp.time}
                type="button"
                onClick={() => onSelectTime(cp.time)}
                className={`group text-left bg-white rounded-xl border overflow-hidden transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1C52D6] ${
                  isNear
                    ? 'border-[#1C52D6] ring-1 ring-[#1C52D6]/20'
                    : 'border-[#E2E8F0] hover:border-[#64748B]/50'
                }`}
              >
                <div className="border-b border-[#E2E8F0] overflow-hidden">
                  <KeyframeThumb
                    time={cp.time}
                    variant={variant}
                    wordmarkVersion={wordmarkVersion}
                    customAssets={customAssets}
                    fontsReady={fontsReady}
                  />
                </div>
                <div className="px-3.5 py-3">
                  <div className="text-sm font-semibold text-[#1E293B] group-hover:text-[#1C52D6] transition-colors">
                    {cp.title}
                  </div>
                  <div className="mt-0.5 text-xs font-mono tabular-nums text-[#64748B]">
                    {cp.caption}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
