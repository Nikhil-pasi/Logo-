import { Download, Loader2 } from 'lucide-react';

interface HeaderProps {
  isExportingVideo: boolean;
  exportProgress: number;
  onExportVideo: () => void;
}

export function Header({ isExportingVideo, exportProgress, onExportVideo }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0]">
      <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#stage"
          className="text-2xl font-extrabold tracking-tight text-[#1C52D6] whitespace-nowrap shrink-0"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          quanSol
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#64748B]">
          <a
            href="#stage"
            className="hover:text-[#1E293B] transition-colors whitespace-nowrap shrink-0"
          >
            Stage
          </a>
          <a
            href="#storyboard"
            className="hover:text-[#1E293B] transition-colors whitespace-nowrap shrink-0"
          >
            Storyboard
          </a>
          <a
            href="#assets"
            className="hover:text-[#1E293B] transition-colors whitespace-nowrap shrink-0"
          >
            Brand Assets
          </a>
          <a
            href="#specs"
            className="hover:text-[#1E293B] transition-colors whitespace-nowrap shrink-0"
          >
            Specifications
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onExportVideo}
            disabled={isExportingVideo}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1C52D6] rounded-lg hover:bg-[#1642B0] disabled:opacity-70 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1C52D6]"
          >
            {isExportingVideo ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="tabular-nums">Rendering {Math.round(exportProgress * 100)}%</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Export 1080p Video</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
