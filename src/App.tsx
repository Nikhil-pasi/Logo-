import { useCallback, useEffect, useRef, useState } from 'react';
import { AssetStudio } from './components/AssetStudio';
import { Header } from './components/Header';
import { MotionStage } from './components/MotionStage';
import { SpecSheet } from './components/SpecSheet';
import { StoryboardStrip } from './components/StoryboardStrip';
import {
  CHARACTER_PORTRAIT_URLS,
  DEFAULT_CALIBRATION,
  SUPPLIED_ASSETS,
  TARGET_FPS,
  TOTAL_DURATION,
  clamp,
} from './data/quansolSpec';
import {
  exportFinalStillPng,
  exportStandaloneQPng,
  exportStoryboardSheet,
  exportSvgAsset,
  exportVideo1080p60,
} from './engine/exporter';
import { prepareCharacterMedia } from './engine/cleanerCharacters';
import {
  cropDarkLockupFromSheet,
  cropMonoLockupFromSheet,
  deriveMonoQFromSupplied,
  deriveQRingOnly,
  keyNearWhiteToTransparent,
} from './engine/quansolVector';
import {
  AnimationVariant,
  CustomAssets,
  CustomLensCalibration,
  PreparedCharacterMedia,
  WordmarkVersion,
} from './types/animation';

function loadImageUrl(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load image from ${url}.`));
    img.src = url;
  });
}

function loadImageFile(file: File): Promise<{ img: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ img, url });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode the selected image file.'));
    };
    img.src = url;
  });
}

export default function App() {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const [currentTime, setCurrentTime] = useState<number>(prefersReducedMotion ? 6.4 : 0);
  const [isPlaying, setIsPlaying] = useState<boolean>(!prefersReducedMotion);
  const [isLooping, setIsLooping] = useState<boolean>(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showSafeArea, setShowSafeArea] = useState<boolean>(false);
  const [variant, setVariant] = useState<AnimationVariant>('light');
  const [wordmarkVersion, setWordmarkVersion] = useState<WordmarkVersion>('v1.2');
  const [fontsReady, setFontsReady] = useState<boolean>(false);

  const [isExportingVideo, setIsExportingVideo] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<number>(0);
  const [notice, setNotice] = useState<{ text: string; tone: 'neutral' | 'error' } | null>(null);

  const [customAssets, setCustomAssets] = useState<CustomAssets>({
    standaloneQ: null,
    standaloneQUrl: null,
    standaloneQName: 'Supplied transparent Q mark',
    standaloneQIsDefault: true,
    qRingOnly: null,
    monoQ: null,
    monoQRingOnly: null,
    fullLockup: null,
    fullLockupUrl: null,
    fullLockupName: 'Supplied quanSol full lockup',
    fullLockupIsDefault: true,
    darkLockup: null,
    monoLockup: null,
    characterImages: [null, null, null, null],
    characterImageUrls: [null, null, null, null],
    characterImageNames: [null, null, null, null],
    calibration: DEFAULT_CALIBRATION,
  });

  const suppliedCacheRef = useRef<{
    q: HTMLImageElement | null;
    qRingOnly: HTMLCanvasElement | null;
    monoQ: HTMLCanvasElement | null;
    monoQRingOnly: HTMLCanvasElement | null;
    lockup: HTMLCanvasElement | null;
    darkLockup: HTMLCanvasElement | null;
    monoLockup: HTMLCanvasElement | null;
    characters: (PreparedCharacterMedia | null)[];
  }>({
    q: null,
    qRingOnly: null,
    monoQ: null,
    monoQRingOnly: null,
    lockup: null,
    darkLockup: null,
    monoLockup: null,
    characters: [null, null, null, null],
  });

  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((text: string, tone: 'neutral' | 'error' = 'neutral') => {
    setNotice({ text, tone });
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNotice(null), 4000);
  }, []);

  // Load all supplied locked brand assets and studio cleaner character portraits on mount
  useEffect(() => {
    let active = true;

    Promise.all([
      loadImageUrl(SUPPLIED_ASSETS.standaloneQ),
      loadImageUrl(SUPPLIED_ASSETS.fullLockup),
      loadImageUrl(SUPPLIED_ASSETS.variationsSheet),
      Promise.all(
        CHARACTER_PORTRAIT_URLS.map((url) => loadImageUrl(url).catch(() => null))
      ),
    ])
      .then(([qImg, lockupImg, sheetImg, characterImages]) => {
        if (!active) return;
        const cleanLockup = keyNearWhiteToTransparent(lockupImg);
        const qRingOnly = deriveQRingOnly(
          qImg,
          DEFAULT_CALIBRATION.offsetX,
          DEFAULT_CALIBRATION.offsetY,
          DEFAULT_CALIBRATION.radiusRatio
        );
        const monoQ = deriveMonoQFromSupplied(qImg);
        const monoQRingOnly = deriveQRingOnly(
          monoQ,
          DEFAULT_CALIBRATION.offsetX,
          DEFAULT_CALIBRATION.offsetY,
          DEFAULT_CALIBRATION.radiusRatio
        );
        const darkLockup = cropDarkLockupFromSheet(sheetImg);
        const monoLockup = cropMonoLockupFromSheet(sheetImg);

        const preparedCharacters = characterImages.map((img) =>
          img ? prepareCharacterMedia(img) : null
        );

        suppliedCacheRef.current = {
          q: qImg,
          qRingOnly,
          monoQ,
          monoQRingOnly,
          lockup: cleanLockup,
          darkLockup,
          monoLockup,
          characters: preparedCharacters,
        };

        setCustomAssets((prev) => ({
          ...prev,
          standaloneQ: prev.standaloneQIsDefault ? qImg : prev.standaloneQ,
          qRingOnly: prev.standaloneQIsDefault ? qRingOnly : prev.qRingOnly,
          monoQ: prev.standaloneQIsDefault ? monoQ : prev.monoQ,
          monoQRingOnly: prev.standaloneQIsDefault ? monoQRingOnly : prev.monoQRingOnly,
          fullLockup: prev.fullLockupIsDefault ? cleanLockup : prev.fullLockup,
          darkLockup,
          monoLockup,
          characterImages: prev.characterImages.map((existing, i) =>
            prev.characterImageUrls[i] ? existing : preparedCharacters[i]
          ),
        }));
      })
      .catch(() => {
        // Fallback vector rendering remains active if image assets fail to load
      });

    return () => {
      active = false;
    };
  }, []);

  // Re-render canvases crisply once Google Fonts finish loading
  useEffect(() => {
    let active = true;
    if (document.fonts) {
      document.fonts.ready.then(() => {
        if (active) setFontsReady(true);
      });
    } else {
      setFontsReady(true);
    }
    return () => {
      active = false;
    };
  }, []);

  // Clean up object URLs on unmount
  const urlsRef = useRef<{
    q: string | null;
    l: string | null;
    chars: (string | null)[];
  }>({ q: null, l: null, chars: [null, null, null, null] });
  useEffect(() => {
    urlsRef.current = {
      q: customAssets.standaloneQUrl,
      l: customAssets.fullLockupUrl,
      chars: customAssets.characterImageUrls,
    };
  }, [customAssets.standaloneQUrl, customAssets.fullLockupUrl, customAssets.characterImageUrls]);

  useEffect(() => {
    return () => {
      if (urlsRef.current.q) URL.revokeObjectURL(urlsRef.current.q);
      if (urlsRef.current.l) URL.revokeObjectURL(urlsRef.current.l);
      urlsRef.current.chars.forEach((u) => {
        if (u) URL.revokeObjectURL(u);
      });
      if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    };
  }, []);

  // 60fps playback loop
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastMs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastMs) / 1000));
      lastMs = now;

      setCurrentTime((prev) => {
        const next = prev + dt * playbackRate;
        if (next >= TOTAL_DURATION) {
          if (isLooping) {
            return next - TOTAL_DURATION;
          }
          setIsPlaying(false);
          return TOTAL_DURATION;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, isLooping, playbackRate]);

  // Spacebar play/pause shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'BUTTON' || tag === 'A') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsPlaying((playing) => {
          if (!playing && currentTime >= TOTAL_DURATION - 0.02) {
            setCurrentTime(0);
          }
          return !playing;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentTime]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((playing) => {
      if (!playing && currentTime >= TOTAL_DURATION - 0.02) {
        setCurrentTime(0);
      }
      return !playing;
    });
  }, [currentTime]);

  const handleRestart = useCallback(() => {
    setCurrentTime(0);
    setIsPlaying(true);
  }, []);

  const handleSeek = useCallback((timeSec: number) => {
    setCurrentTime(clamp(timeSec, 0, TOTAL_DURATION));
  }, []);

  const handleSelectStoryboardTime = useCallback((timeSec: number) => {
    setIsPlaying(false);
    setCurrentTime(clamp(timeSec, 0, TOTAL_DURATION));
  }, []);

  const handleStepFrame = useCallback((deltaFrames: number) => {
    setIsPlaying(false);
    setCurrentTime((prev) => clamp(prev + deltaFrames / TARGET_FPS, 0, TOTAL_DURATION));
  }, []);

  const handleUploadQ = useCallback(
    async (file: File) => {
      try {
        const { img, url } = await loadImageFile(file);
        const monoQ = deriveMonoQFromSupplied(img);
        setCustomAssets((prev) => {
          if (prev.standaloneQUrl) URL.revokeObjectURL(prev.standaloneQUrl);
          const qRingOnly = deriveQRingOnly(
            img,
            prev.calibration.offsetX,
            prev.calibration.offsetY,
            prev.calibration.radiusRatio
          );
          const monoQRingOnly = deriveQRingOnly(
            monoQ,
            prev.calibration.offsetX,
            prev.calibration.offsetY,
            prev.calibration.radiusRatio
          );
          return {
            ...prev,
            standaloneQ: img,
            qRingOnly,
            monoQ,
            monoQRingOnly,
            standaloneQUrl: url,
            standaloneQName: file.name,
            standaloneQIsDefault: false,
          };
        });
        showNotice(`Loaded custom Q artwork: ${file.name}`);
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'Failed to load image.', 'error');
      }
    },
    [showNotice]
  );

  const handleUploadLockup = useCallback(
    async (file: File) => {
      try {
        const { img, url } = await loadImageFile(file);
        const cleanLockup = keyNearWhiteToTransparent(img);
        setCustomAssets((prev) => {
          if (prev.fullLockupUrl) URL.revokeObjectURL(prev.fullLockupUrl);
          return {
            ...prev,
            fullLockup: cleanLockup,
            fullLockupUrl: url,
            fullLockupName: file.name,
            fullLockupIsDefault: false,
          };
        });
        showNotice(`Loaded custom full lockup: ${file.name}`);
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'Failed to load image.', 'error');
      }
    },
    [showNotice]
  );

  const handleResetQToSupplied = useCallback(() => {
    setCustomAssets((prev) => {
      if (prev.standaloneQUrl) URL.revokeObjectURL(prev.standaloneQUrl);
      return {
        ...prev,
        standaloneQ: suppliedCacheRef.current.q,
        qRingOnly: suppliedCacheRef.current.qRingOnly,
        monoQ: suppliedCacheRef.current.monoQ,
        monoQRingOnly: suppliedCacheRef.current.monoQRingOnly,
        standaloneQUrl: null,
        standaloneQName: 'Supplied transparent Q mark',
        standaloneQIsDefault: true,
        calibration: DEFAULT_CALIBRATION,
      };
    });
    showNotice('Restored supplied transparent Q artwork.');
  }, [showNotice]);

  const handleResetLockupToSupplied = useCallback(() => {
    setCustomAssets((prev) => {
      if (prev.fullLockupUrl) URL.revokeObjectURL(prev.fullLockupUrl);
      return {
        ...prev,
        fullLockup: suppliedCacheRef.current.lockup,
        fullLockupUrl: null,
        fullLockupName: 'Supplied quanSol full lockup',
        fullLockupIsDefault: true,
      };
    });
    showNotice('Restored supplied quanSol full lockup.');
  }, [showNotice]);

  const handleUploadCharacter = useCallback(
    async (index: number, file: File) => {
      try {
        const { img, url } = await loadImageFile(file);
        const prepared = prepareCharacterMedia(img);
        setCustomAssets((prev) => {
          const oldUrl = prev.characterImageUrls[index];
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          const nextImages = [...prev.characterImages];
          const nextUrls = [...prev.characterImageUrls];
          const nextNames = [...prev.characterImageNames];
          nextImages[index] = prepared;
          nextUrls[index] = url;
          nextNames[index] = file.name;
          return {
            ...prev,
            characterImages: nextImages,
            characterImageUrls: nextUrls,
            characterImageNames: nextNames,
          };
        });
        showNotice(`Updated Vendor 0${index + 1} circle image: ${file.name}`);
      } catch (err) {
        showNotice(err instanceof Error ? err.message : 'Failed to load vendor image.', 'error');
      }
    },
    [showNotice]
  );

  const handleResetCharacter = useCallback(
    (index: number) => {
      setCustomAssets((prev) => {
        const oldUrl = prev.characterImageUrls[index];
        if (oldUrl) URL.revokeObjectURL(oldUrl);
        const nextImages = [...prev.characterImages];
        const nextUrls = [...prev.characterImageUrls];
        const nextNames = [...prev.characterImageNames];
        nextImages[index] = suppliedCacheRef.current.characters[index] ?? null;
        nextUrls[index] = null;
        nextNames[index] = null;
        return {
          ...prev,
          characterImages: nextImages,
          characterImageUrls: nextUrls,
          characterImageNames: nextNames,
        };
      });
      showNotice(`Restored default Vendor 0${index + 1} portrait.`);
    },
    [showNotice]
  );

  const handleUpdateCalibration = useCallback((calibration: CustomLensCalibration) => {
    setCustomAssets((prev) => {
      const qRingOnly = prev.standaloneQ
        ? deriveQRingOnly(
            prev.standaloneQ,
            calibration.offsetX,
            calibration.offsetY,
            calibration.radiusRatio
          )
        : prev.qRingOnly;
      const monoQRingOnly = prev.monoQ
        ? deriveQRingOnly(
            prev.monoQ,
            calibration.offsetX,
            calibration.offsetY,
            calibration.radiusRatio
          )
        : prev.monoQRingOnly;
      return { ...prev, calibration, qRingOnly, monoQRingOnly };
    });
  }, []);

  const handleExportVideo = useCallback(async () => {
    if (isExportingVideo) return;
    setIsExportingVideo(true);
    setExportProgress(0);
    try {
      const result = await exportVideo1080p60(
        customAssets,
        variant,
        wordmarkVersion,
        setExportProgress
      );
      showNotice(`Exported 7-second 1080p 60fps ${result.format} (${result.filename}).`);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Unable to record video in this browser.',
        'error'
      );
    } finally {
      setIsExportingVideo(false);
      setExportProgress(0);
    }
  }, [isExportingVideo, customAssets, variant, wordmarkVersion, showNotice]);

  const handleExportStill = useCallback(async () => {
    try {
      await exportFinalStillPng(customAssets, variant, wordmarkVersion);
      showNotice('Downloaded final lockup still (1920 × 1080 PNG).');
    } catch {
      showNotice('Unable to export PNG still.', 'error');
    }
  }, [customAssets, variant, wordmarkVersion, showNotice]);

  const handleExportQPng = useCallback(async () => {
    try {
      await exportStandaloneQPng(customAssets, variant);
      showNotice('Downloaded transparent standalone Q (1024 × 1024 PNG).');
    } catch {
      showNotice('Unable to export transparent Q PNG.', 'error');
    }
  }, [customAssets, variant, showNotice]);

  const handleExportQSvg = useCallback(() => {
    exportSvgAsset('standalone-q', variant, wordmarkVersion);
    showNotice('Downloaded standalone Q editable vector SVG.');
  }, [variant, wordmarkVersion, showNotice]);

  const handleExportLockupSvg = useCallback(() => {
    exportSvgAsset('full-lockup', variant, wordmarkVersion);
    showNotice(
      `Downloaded full ${wordmarkVersion === 'v1.2' ? 'quansol' : 'quanSol'} lockup editable vector SVG.`
    );
  }, [variant, wordmarkVersion, showNotice]);

  const handleExportSheet = useCallback(async () => {
    try {
      await exportStoryboardSheet(customAssets, variant, wordmarkVersion);
      showNotice('Downloaded 4-frame storyboard contact sheet PNG.');
    } catch {
      showNotice('Unable to export storyboard contact sheet.', 'error');
    }
  }, [customAssets, variant, wordmarkVersion, showNotice]);

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex flex-col">
      <Header
        isExportingVideo={isExportingVideo}
        exportProgress={exportProgress}
        onExportVideo={handleExportVideo}
      />

      <main className="flex-1">
        <MotionStage
          currentTime={currentTime}
          isPlaying={isPlaying}
          isLooping={isLooping}
          playbackRate={playbackRate}
          showSafeArea={showSafeArea}
          variant={variant}
          wordmarkVersion={wordmarkVersion}
          customAssets={customAssets}
          fontsReady={fontsReady}
          onTogglePlay={handleTogglePlay}
          onRestart={handleRestart}
          onSeek={handleSeek}
          onStepFrame={handleStepFrame}
          onToggleLoop={() => setIsLooping((v) => !v)}
          onChangeRate={setPlaybackRate}
          onToggleSafeArea={() => setShowSafeArea((v) => !v)}
          onChangeVariant={setVariant}
          onChangeWordmarkVersion={setWordmarkVersion}
          onExportStill={handleExportStill}
        />

        <StoryboardStrip
          currentTime={currentTime}
          variant={variant}
          wordmarkVersion={wordmarkVersion}
          customAssets={customAssets}
          fontsReady={fontsReady}
          onSelectTime={handleSelectStoryboardTime}
          onExportSheet={handleExportSheet}
        />

        <AssetStudio
          variant={variant}
          wordmarkVersion={wordmarkVersion}
          customAssets={customAssets}
          fontsReady={fontsReady}
          onChangeVariant={setVariant}
          onUploadQ={handleUploadQ}
          onUploadLockup={handleUploadLockup}
          onResetQToSupplied={handleResetQToSupplied}
          onResetLockupToSupplied={handleResetLockupToSupplied}
          onUpdateCalibration={handleUpdateCalibration}
          onExportQPng={handleExportQPng}
          onExportQSvg={handleExportQSvg}
          onExportLockupPng={handleExportStill}
          onExportLockupSvg={handleExportLockupSvg}
        />

        <SpecSheet
          customAssets={customAssets}
          onUploadCharacter={handleUploadCharacter}
          onResetCharacter={handleResetCharacter}
        />
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white py-6">
        <div className="max-w-[1360px] mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>quanSol · Solar safai, ek jagah.</span>
          <span>Sample vendor names, ratings, and prices are illustrative placeholders.</span>
        </div>
      </footer>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-40 max-w-md px-4 py-3 rounded-lg border text-sm font-medium shadow-sm ${
            notice.tone === 'error'
              ? 'bg-white border-red-200 text-red-700'
              : 'bg-[#1E293B] border-[#1E293B] text-white'
          }`}
        >
          {notice.text}
        </div>
      )}
    </div>
  );
}
