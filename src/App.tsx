import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutSheet, type AboutSheetTab } from './components/AboutSheet';
import { ArchiveView } from './components/ArchiveView';
import { AudioSheet } from './components/AudioSheet';
import { BottomRulerNav } from './components/BottomRulerNav';
import { CoverScreen } from './components/CoverScreen';
import { IndexScreen } from './components/IndexScreen';
import { SpecimenStage } from './components/SpecimenStage';
import {
  ALL_REELS_INCLUDING_SECRET,
  ARCHIVAL_REELS,
  SECRET_EPILOGUE_REEL,
  type ArchivalReel,
  type ReelCategory,
} from './data/reels';
import {
  ARCHIVE_STORAGE_KEY,
  createInitialArchiveState,
  filterReels,
  isSecretUnlocked,
  markReelDeveloped,
  parseStoredArchiveState,
  resolveAudioSlotForScreen,
  resolveVisualSrc,
  serializeArchiveState,
  toggleRedactionReveal,
  toggleReelSaved,
  unlockSecretDoor,
  updateReelNote,
  type AppScreen,
  type ArchiveState,
} from './utils/archiveLogic';
import { audioEngine } from './utils/audioEngine';
import {
  visualAssetStore,
  type ImportedVisualInfo,
} from './utils/visualAssetStore';

function getInitialScreen(): AppScreen {
  if (typeof window === 'undefined') return 'cover';
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1' ? 'index' : 'cover';
}

function loadInitialArchive(): ArchiveState {
  if (typeof window === 'undefined') return createInitialArchiveState();
  try {
    return parseStoredArchiveState(
      window.localStorage.getItem(ARCHIVE_STORAGE_KEY)
    );
  } catch {
    return createInitialArchiveState();
  }
}

export default function App() {
  const [screen, setScreen] = useState<AppScreen>(getInitialScreen);
  const [navDirection, setNavDirection] = useState<'enter' | 'push' | 'back'>(
    'enter'
  );
  const [activeCategory, setActiveCategory] = useState<'全部' | ReelCategory>(
    '全部'
  );
  const [activeReelId, setActiveReelId] = useState<string>(
    ARCHIVAL_REELS[0].id
  );
  const [archive, setArchive] = useState<ArchiveState>(loadInitialArchive);

  // Overlay sheets
  const [audioSheetOpen, setAudioSheetOpen] = useState(false);
  const [aboutSheetOpen, setAboutSheetOpen] = useState(false);
  const [aboutSheetTab, setAboutSheetTab] = useState<AboutSheetTab>('about');
  const [archiveDetailOpen, setArchiveDetailOpen] = useState(false);

  // Audio reactive state mirrored from engine
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [hasUserToggledAudio, setHasUserToggledAudio] = useState(false);
  const [importedTracks, setImportedTracks] = useState<Record<string, string>>(
    {}
  );

  // Dual-track imported local visual assets map
  const [importedVisuals, setImportedVisuals] = useState<
    Record<string, ImportedVisualInfo>
  >({});

  // Smooth 560ms darkroom shutter & safelight transition between Cover and Contact Sheet
  const [coverCurtainActive, setCoverCurtainActive] = useState(false);
  const [hasVisitedIndex, setHasVisitedIndex] = useState<boolean>(
    () => getInitialScreen() !== 'cover'
  );
  const curtainSwapTimerRef = useRef<number | null>(null);
  const curtainEndTimerRef = useRef<number | null>(null);

  // Preload & decode all built-in silver-gelatin photographs once at startup so switching tabs/views never black-screens
  useEffect(() => {
    visualAssetStore.preloadBuiltInAssets();
  }, []);

  // Persist archive progress & personal notes
  useEffect(() => {
    try {
      window.localStorage.setItem(
        ARCHIVE_STORAGE_KEY,
        serializeArchiveState(archive)
      );
    } catch {
      // Ignore storage quota / private mode restrictions
    }
  }, [archive]);

  // Unlock Web Audio context smoothly on first user touch/click
  useEffect(() => {
    const unlockOnce = () => {
      audioEngine.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
    };
  }, []);

  // Keep active audio slot synchronized with active screen/chapter
  const activeReel = useMemo(
    () =>
      ALL_REELS_INCLUDING_SECRET.find((r) => r.id === activeReelId) ??
      ARCHIVAL_REELS[0],
    [activeReelId]
  );

  const activeAudioSlotId = resolveAudioSlotForScreen(
    screen,
    activeReel.audioSlotId
  );
  useEffect(() => {
    audioEngine.setActiveSlot(activeAudioSlotId);
  }, [activeAudioSlotId]);

  // Clean up audio, timers & blob URLs on unmount
  useEffect(() => {
    return () => {
      if (curtainSwapTimerRef.current !== null) {
        window.clearTimeout(curtainSwapTimerRef.current);
      }
      if (curtainEndTimerRef.current !== null) {
        window.clearTimeout(curtainEndTimerRef.current);
      }
      audioEngine.dispose();
      visualAssetStore.dispose();
    };
  }, []);

  const filteredReels = useMemo(
    () => filterReels(ARCHIVAL_REELS, activeCategory),
    [activeCategory]
  );

  const standardIndex = ARCHIVAL_REELS.findIndex((r) => r.id === activeReel.id);
  const nextReel: ArchivalReel | null = activeReel.isSecret
    ? ARCHIVAL_REELS[0]
    : (ARCHIVAL_REELS[(standardIndex + 1) % ARCHIVAL_REELS.length] ?? null);

  const savedReels = useMemo(
    () =>
      ALL_REELS_INCLUDING_SECRET.filter((r) => archive.savedIds.includes(r.id)),
    [archive.savedIds]
  );

  const secretOpen = isSecretUnlocked(archive);
  const standardDevelopedCount = archive.developedIds.filter(
    (id) => id !== SECRET_EPILOGUE_REEL.id
  ).length;

  const resolveReelImage = useCallback(
    (reel: ArchivalReel) =>
      resolveVisualSrc(reel.id, importedVisuals, reel.imageUrl),
    [importedVisuals]
  );

  const coverImageUrl = resolveVisualSrc('cover', importedVisuals);

  const handleOpenAboutDrawer = (tab: AboutSheetTab) => {
    setAboutSheetTab(tab);
    setAboutSheetOpen(true);
  };

  const navigateScreen = useCallback(
    (next: AppScreen, dir: 'enter' | 'push' | 'back' = 'enter') => {
      if (next === 'index') {
        setHasVisitedIndex(true);
      }
      setNavDirection(dir);
      setScreen(next);
    },
    []
  );

  const handleOpenReel = (reelId: string) => {
    setActiveReelId(reelId);
    navigateScreen('specimen', 'push');
  };

  const handleMarkDeveloped = (reelId: string) => {
    setArchive((prev) => markReelDeveloped(prev, reelId));
  };

  const handleResetDeveloped = (reelId: string) => {
    setArchive((prev) => ({
      ...prev,
      developedIds: prev.developedIds.filter((id) => id !== reelId),
    }));
  };

  const handleToggleSaved = (reelId: string) => {
    setArchive((prev) => toggleReelSaved(prev, reelId));
  };

  const handleToggleRedaction = (redactionId: string) => {
    setArchive((prev) => toggleRedactionReveal(prev, redactionId));
  };

  const handleUnlockSecretDoor = () => {
    setArchive((prev) => unlockSecretDoor(prev));
  };

  const handleSaveNote = (reelId: string, note: string) => {
    setArchive((prev) => updateReelNote(prev, reelId, note));
  };

  const handleResetArchive = () => {
    setArchive(createInitialArchiveState());
  };

  const handleToggleAudioPlay = () => {
    setHasUserToggledAudio(true);
    const playing = audioEngine.togglePlay();
    setIsAudioPlaying(playing);
  };

  const runCoverCurtainTransition = useCallback(
    (target: AppScreen, dir: 'enter' | 'push' | 'back') => {
      if (curtainSwapTimerRef.current !== null) {
        window.clearTimeout(curtainSwapTimerRef.current);
      }
      if (curtainEndTimerRef.current !== null) {
        window.clearTimeout(curtainEndTimerRef.current);
      }

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced) {
        navigateScreen(target, dir);
        return;
      }

      setHasVisitedIndex(true);
      setCoverCurtainActive(true);

      // Swap scene cleanly at midpoint behind the obsidian & safelight veil (total 560ms)
      curtainSwapTimerRef.current = window.setTimeout(() => {
        curtainSwapTimerRef.current = null;
        navigateScreen(target, dir);
      }, 240);

      curtainEndTimerRef.current = window.setTimeout(() => {
        curtainEndTimerRef.current = null;
        setCoverCurtainActive(false);
      }, 560);
    },
    [navigateScreen]
  );

  const handleEnterFromCover = () => {
    if (!hasUserToggledAudio && !isAudioPlaying && !isAudioMuted) {
      audioEngine.setPlaying(true);
      setIsAudioPlaying(true);
    }
    runCoverCurtainTransition('index', 'enter');
  };

  const handleToggleAudioMute = () => {
    const muted = audioEngine.toggleMute();
    setIsAudioMuted(muted);
  };

  const handleImportAudioFile = (slotId: string, file: File) => {
    audioEngine.importTrackFile(slotId, file);
    setImportedTracks(audioEngine.getImportedMap());
    setIsAudioPlaying(audioEngine.getState().isPlaying);
  };

  const handleClearAudioFile = (slotId: string) => {
    audioEngine.clearImportedTrack(slotId);
    setImportedTracks(audioEngine.getImportedMap());
  };

  const handleImportVisualFile = (slotId: string, file: File) => {
    visualAssetStore.importImage(slotId, file);
    setImportedVisuals(visualAssetStore.getSnapshot());
  };

  const handleClearVisualFile = (slotId: string) => {
    visualAssetStore.clearImage(slotId);
    setImportedVisuals(visualAssetStore.getSnapshot());
  };

  return (
    <div
      data-screen={screen}
      className="min-h-[100dvh] w-full bg-[#0B0C0E] flex items-center justify-center sm:py-6 sm:px-4"
    >
      {/*
        双端完美预览容器：
        - 手机端 (< 640px)：铺满 100dvh × 100vw 并适配安全区
        - 桌面浏览器预览 (>= 640px)：居中渲染为 390×844 精致手机画框，带细微圆角与银盐暗房阴影
      */}
      <div className="relative w-full h-[100dvh] sm:w-[390px] sm:h-[844px] sm:max-h-[calc(100dvh-3rem)] sm:rounded-[34px] overflow-hidden bg-[#0F1012] sm:border sm:border-[#2A2D35] sm:shadow-[0_28px_90px_rgba(0,0,0,0.72),0_0_0_1px_rgba(255,255,255,0.04)] flex flex-col">
        {/* Main Active Screen Stage: IndexScreen stays mounted in warm cache so returning from SpecimenStage never flashes black */}
        <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
          {hasVisitedIndex && (
            <div
              aria-hidden={screen !== 'index' || undefined}
              className={`absolute inset-0 flex flex-col overflow-hidden transition-[opacity,transform] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                screen === 'index'
                  ? 'visible opacity-100 scale-100 pointer-events-auto z-10'
                  : 'invisible opacity-0 scale-[0.975] pointer-events-none z-0'
              }`}
            >
              <IndexScreen
                reels={filteredReels}
                totalStandardCount={ARCHIVAL_REELS.length}
                activeCategory={activeCategory}
                developedIds={archive.developedIds}
                savedIds={archive.savedIds}
                secretUnlocked={secretOpen}
                resolveImageUrl={resolveReelImage}
                onSelectCategory={setActiveCategory}
                onOpenReel={handleOpenReel}
                onOpenAbout={() => handleOpenAboutDrawer('about')}
                onOpenVisualAssets={() => handleOpenAboutDrawer('visuals')}
                onReturnCover={() => runCoverCurtainTransition('cover', 'back')}
                onUnlockSecretDoor={handleUnlockSecretDoor}
              />
            </div>
          )}

          {screen !== 'index' && (
            <div
              key={screen === 'specimen' ? `specimen-${activeReel.id}` : screen}
              className={`relative z-20 flex-1 min-h-0 flex flex-col overflow-hidden ${
                navDirection === 'push'
                  ? 'animate-stage-push'
                  : navDirection === 'back'
                    ? 'animate-stage-back'
                    : 'animate-stage-enter'
              }`}
            >
              {screen === 'cover' && (
                <CoverScreen
                  totalReels={ARCHIVAL_REELS.length}
                  developedCount={standardDevelopedCount}
                  coverImageUrl={coverImageUrl}
                  isAudioPlaying={isAudioPlaying}
                  isAudioMuted={isAudioMuted}
                  isTransitioning={coverCurtainActive}
                  onEnter={handleEnterFromCover}
                  onToggleAudio={handleToggleAudioPlay}
                  onOpenVisualAssets={() => handleOpenAboutDrawer('visuals')}
                />
              )}

              {screen === 'specimen' && (
                <SpecimenStage
                  reel={activeReel}
                  resolvedImageUrl={resolveReelImage(activeReel)}
                  nextReel={nextReel}
                  isDeveloped={archive.developedIds.includes(activeReel.id)}
                  isSaved={archive.savedIds.includes(activeReel.id)}
                  revealedRedactions={archive.revealedRedactions}
                  onMarkDeveloped={handleMarkDeveloped}
                  onResetDeveloped={handleResetDeveloped}
                  onToggleSaved={handleToggleSaved}
                  onToggleRedaction={handleToggleRedaction}
                  onBack={() => navigateScreen('index', 'back')}
                  onOpenNextReel={handleOpenReel}
                />
              )}

              {screen === 'archive' && (
                <ArchiveView
                  savedReels={savedReels}
                  totalStandardCount={ARCHIVAL_REELS.length}
                  developedIds={archive.developedIds}
                  notesByReelId={archive.notesByReelId}
                  resolveImageUrl={resolveReelImage}
                  onOpenReel={handleOpenReel}
                  onRemoveSaved={handleToggleSaved}
                  onSaveNote={handleSaveNote}
                  onBrowseIndex={() => navigateScreen('index', 'back')}
                  onOpenAbout={() => handleOpenAboutDrawer('about')}
                  onOpenVisualAssets={() => handleOpenAboutDrawer('visuals')}
                  onDetailOpenChange={setArchiveDetailOpen}
                />
              )}
            </div>
          )}
        </div>

        {/* 560ms Darkroom Safelight-Shutter Exposure Transition Curtain (Cover <-> Contact Sheet) */}
        {coverCurtainActive && (
          <div
            aria-hidden="true"
            data-testid="darkroom-transition-curtain"
            className="pointer-events-none absolute inset-0 z-50 animate-darkroom-curtain"
            style={{
              background:
                'radial-gradient(ellipse at 50% 44%, rgba(62, 18, 16, 0.92) 0%, rgba(15, 16, 18, 0.99) 72%)',
            }}
          />
        )}

        {/* Custom 35mm Optical Ruler Navigation (smoothly slides down & hides inside SpecimenStage or Print Detail Modal) */}
        {screen !== 'cover' && (
          <BottomRulerNav
            activeScreen={screen}
            savedCount={archive.savedIds.length}
            isAudioPlaying={isAudioPlaying}
            isAudioMuted={isAudioMuted}
            hidden={screen === 'specimen' || archiveDetailOpen}
            onNavigateIndex={() =>
              navigateScreen('index', screen === 'specimen' ? 'back' : 'enter')
            }
            onNavigateArchive={() => navigateScreen('archive', 'enter')}
            onOpenAudioSheet={() => setAudioSheetOpen(true)}
          />
        )}

        {/* Audio Console Sheet (Preserved intact from Stage 0) */}
        <AudioSheet
          isOpen={audioSheetOpen}
          activeSlotId={activeAudioSlotId}
          isPlaying={isAudioPlaying}
          isMuted={isAudioMuted}
          importedTracks={importedTracks}
          onClose={() => setAudioSheetOpen(false)}
          onTogglePlay={handleToggleAudioPlay}
          onToggleMute={handleToggleAudioMute}
          onImportFile={handleImportAudioFile}
          onClearFile={handleClearAudioFile}
        />

        {/* Curatorial Colophon & Dual-Track Local Visual Assets Drawer */}
        <AboutSheet
          isOpen={aboutSheetOpen}
          initialTab={aboutSheetTab}
          totalReels={ARCHIVAL_REELS.length}
          developedCount={standardDevelopedCount}
          savedCount={archive.savedIds.length}
          secretUnlocked={secretOpen}
          importedVisuals={importedVisuals}
          onClose={() => setAboutSheetOpen(false)}
          onResetArchive={handleResetArchive}
          onImportVisualFile={handleImportVisualFile}
          onClearVisualFile={handleClearVisualFile}
          onUnlockSecretDoor={handleUnlockSecretDoor}
          onOpenSecretReel={() => handleOpenReel(SECRET_EPILOGUE_REEL.id)}
        />
      </div>
    </div>
  );
}
