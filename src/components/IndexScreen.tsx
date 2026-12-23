import React, { useLayoutEffect, useRef, useState } from 'react';
import {
  REEL_CATEGORIES,
  SECRET_EPILOGUE_REEL,
  type ArchivalReel,
  type ReelCategory,
} from '../data/reels';
import { SECRET_KNOCK_THRESHOLD, SECRET_UNLOCK_DEVELOP_COUNT } from '../utils/archiveLogic';
import { audioEngine } from '../utils/audioEngine';
import { triggerHaptic } from '../utils/haptics';
import {
  IconAperture,
  IconArrowRight,
  IconImageFrame,
  IconInfoMark,
} from './Icons';
import { SilverGelatinArtwork } from './SilverGelatinArtwork';

interface IndexScreenProps {
  reels: ArchivalReel[];
  totalStandardCount: number;
  activeCategory: '全部' | ReelCategory;
  developedIds: string[];
  savedIds: string[];
  secretUnlocked: boolean;
  resolveImageUrl: (reel: ArchivalReel) => string | undefined;
  onSelectCategory: (category: '全部' | ReelCategory) => void;
  onOpenReel: (reelId: string) => void;
  onOpenAbout: () => void;
  onOpenVisualAssets: () => void;
  onReturnCover: () => void;
  onUnlockSecretDoor: () => void;
}

export function IndexScreen({
  reels,
  totalStandardCount,
  activeCategory,
  developedIds,
  savedIds,
  secretUnlocked,
  resolveImageUrl,
  onSelectCategory,
  onOpenReel,
  onOpenAbout,
  onOpenVisualAssets,
  onReturnCover,
  onUnlockSecretDoor,
}: IndexScreenProps) {
  const [knockCount, setKnockCount] = useState(0);
  const tabListRef = useRef<HTMLDivElement | null>(null);
  const tabButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicatorStyle, setIndicatorStyle] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const btn = tabButtonRefs.current[activeCategory];
      if (!btn) return;
      setIndicatorStyle({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        ready: true,
      });
    };
    updateIndicator();
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeCategory]);

  const leadReel = reels[0];
  const secondaryReels = reels.slice(1);
  const standardDevelopedCount = developedIds.filter(
    (id) => id !== SECRET_EPILOGUE_REEL.id
  ).length;

  const handleKnockDarkroom = () => {
    if (secretUnlocked) {
      triggerHaptic('medium');
      audioEngine.playMicroSound('shutter');
      onOpenReel(SECRET_EPILOGUE_REEL.id);
      return;
    }
    const next = knockCount + 1;
    setKnockCount(next);
    triggerHaptic(next >= SECRET_KNOCK_THRESHOLD ? 'heavy' : 'tick');
    audioEngine.playMicroSound(
      next >= SECRET_KNOCK_THRESHOLD ? 'develop' : 'tick'
    );
    if (next >= SECRET_KNOCK_THRESHOLD) {
      onUnlockSecretDoor();
    }
  };

  const isLeadDeveloped = leadReel ? developedIds.includes(leadReel.id) : false;

  return (
    <div className="flex flex-col h-full bg-[#EAE7E1] text-[#1A1917]">
      {/* Compact Sticky Top Bar */}
      <header className="shrink-0 flex items-center justify-between px-5 h-[52px] pt-[env(safe-area-inset-top)] border-b border-[#CDC8BE] bg-[#EAE7E1]/96">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            audioEngine.playMicroSound('tap');
            onReturnCover();
          }}
          className="min-h-[44px] flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          aria-label="返回封面"
        >
          <span className="font-prose text-[17px] font-semibold tracking-[0.16em] text-[#1A1917]">
            定影
          </span>
          <span className="font-archival text-[10px] tracking-[0.16em] text-[#66625A]">
            CONTACT SHEET
          </span>
        </button>

        <div className="flex items-center -mr-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              audioEngine.playMicroSound('tap');
              onOpenVisualAssets();
            }}
            aria-label="导入本地视觉图"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5A5750] hover:text-[#1A1917] transition-colors"
          >
            <IconImageFrame className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              audioEngine.playMicroSound('tap');
              onOpenAbout();
            }}
            aria-label="关于策展馆"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5A5750] hover:text-[#1A1917] transition-colors"
          >
            <IconInfoMark className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      {/* Scrollable Contact Sheet Body */}
      <main className="flex-1 overflow-y-auto no-scrollbar px-5 pt-5 pb-24">
        {/* Editorial Kicker & Category Filter Controls */}
        <div className="mb-6">
          <div className="flex items-baseline justify-between mb-3">
            <h1 className="font-prose text-[22px] font-medium tracking-[0.06em] text-[#1A1917]">
              底片联络表
            </h1>
            <span className="font-archival text-[11px] text-[#5A5750]">
              已显影 {standardDevelopedCount}/{totalStandardCount}
            </span>
          </div>

          <div
            ref={tabListRef}
            className="relative flex items-center justify-between gap-0.5 overflow-x-auto no-scrollbar border-y border-[#CDC8BE] py-1.5"
            role="tablist"
            aria-label="按题材筛选底片卷宗"
          >
            {/* Spring-damped sliding indicator pill */}
            {indicatorStyle.ready && (
              <span
                aria-hidden="true"
                data-testid="category-spring-indicator"
                className="pointer-events-none absolute top-1.5 bottom-1.5 left-0 bg-[#1A1917] transition-[transform,width] duration-[380ms] ease-[cubic-bezier(0.34,1.35,0.64,1)] will-change-transform"
                style={{
                  width: `${indicatorStyle.width}px`,
                  transform: `translate3d(${indicatorStyle.left}px, 0, 0)`,
                }}
              />
            )}

            {REEL_CATEGORIES.map((category) => {
              const isActive = activeCategory === category;
              return (
                <button
                  key={category}
                  ref={(el) => {
                    tabButtonRefs.current[category] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    triggerHaptic('tick');
                    audioEngine.playMicroSound('tick');
                    onSelectCategory(category);
                  }}
                  className={`relative z-10 min-h-[38px] px-2.5 py-1.5 text-[12px] font-prose tracking-[0.06em] transition-colors duration-250 whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#F2EFE9]'
                      : 'text-[#5A5750] hover:text-[#1A1917]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          {/* Tier 1: Lead Featured Specimen (Higher Salience) */}
          {leadReel && (
            <article className="mb-8 pb-7 border-b border-[#CDC8BE]">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  audioEngine.playMicroSound('shutter');
                  onOpenReel(leadReel.id);
                }}
                className="group block w-full text-left focus-visible:outline-2 focus-visible:outline-[#C8372D] focus-visible:outline-offset-4 active:scale-[0.99] transition-transform duration-200"
              >
                <div className="mb-3.5 overflow-hidden border border-[#1A1917]/15">
                  <SilverGelatinArtwork
                    scene={leadReel.artworkType}
                    frameCode={leadReel.frameCode}
                    filmStock={leadReel.filmStock}
                    posterGlyph={leadReel.posterGlyph}
                    posterMeta={leadReel.posterMeta}
                    imageUrl={resolveImageUrl(leadReel)}
                    alt={leadReel.title}
                    latent={!isLeadDeveloped}
                    className="aspect-[4/3] w-full"
                  />
                </div>

                <div className="flex items-center gap-2 font-archival text-[11px] text-[#5A5750] mb-2">
                  <span className="text-[#C8372D] font-medium">
                    {leadReel.volumeLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{leadReel.date}</span>
                  <span aria-hidden="true">·</span>
                  <span>{isLeadDeveloped ? '已显影' : '未显影'}</span>
                  {savedIds.includes(leadReel.id) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>已收藏</span>
                    </>
                  )}
                </div>

                <h2 className="font-prose text-[23px] font-medium tracking-[0.04em] text-[#1A1917] leading-snug mb-1.5">
                  {leadReel.title}
                </h2>

                <p className="font-prose text-[13.5px] leading-[1.7] text-[#4C4943] mb-3">
                  {leadReel.subtitle}
                </p>

                <div className="flex items-center justify-between text-[11px] font-archival text-[#5A5750]">
                  <span className="truncate pr-3">{leadReel.location}</span>
                  <span className="inline-flex items-center gap-1 text-[#1A1917] shrink-0">
                    进入暗房
                    <IconArrowRight className="w-3.5 h-3.5 text-[#C8372D] transition-transform duration-300 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </button>
            </article>
          )}

          {/* Tier 2: Secondary Archival Catalog List */}
          {secondaryReels.length > 0 && (
            <section aria-label="更多馆藏底片">
              <p className="font-archival text-[10px] tracking-[0.2em] text-[#66625A] mb-3">
                ARCHIVE CATALOGUE · 其余卷宗
              </p>

              <div className="divide-y divide-[#CDC8BE] border-t border-b border-[#CDC8BE]">
                {secondaryReels.map((reel) => {
                  const isDev = developedIds.includes(reel.id);
                  const isSaved = savedIds.includes(reel.id);

                  return (
                    <button
                      key={reel.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        audioEngine.playMicroSound('shutter');
                        onOpenReel(reel.id);
                      }}
                      className="w-full py-4 flex items-start gap-4 text-left active:bg-[#DFDBD3]/80 active:scale-[0.99] transition-all focus-visible:outline-2 focus-visible:outline-[#C8372D]"
                    >
                      <div className="w-[104px] shrink-0 aspect-[4/3] overflow-hidden border border-[#1A1917]/15">
                        <SilverGelatinArtwork
                          scene={reel.artworkType}
                          frameCode={reel.frameCode}
                          posterGlyph={reel.posterGlyph}
                          posterMeta={reel.posterMeta}
                          imageUrl={resolveImageUrl(reel)}
                          alt={reel.title}
                          compact
                          showFilmRebate={false}
                          latent={!isDev}
                          className="w-full h-full"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 font-archival text-[10px] text-[#5A5750] mb-1">
                          <span className="text-[#C8372D]">{reel.frameCode}</span>
                          <span aria-hidden="true">·</span>
                          <span>{reel.date}</span>
                          <span aria-hidden="true">·</span>
                          <span>{isDev ? '已显影' : '未显影'}</span>
                        </div>

                        <h3 className="font-prose text-[16px] font-medium text-[#1A1917] leading-snug mb-1 truncate">
                          {reel.title}
                        </h3>

                        <p className="font-prose text-[12px] leading-[1.6] text-[#5A5750] line-clamp-2">
                          {reel.subtitle}
                        </p>

                        {isSaved && (
                          <span className="inline-block mt-1.5 font-archival text-[10px] text-[#2C3E50]">
                            印样已入夹
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Hidden Easter Egg: Darkroom Sealed Epilogue Entry / Knock Trigger */}
        <section className="mt-8 pt-6 border-t border-[#CDC8BE]" aria-label="暗室封存卷宗入口">
          {secretUnlocked ? (
            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium');
                audioEngine.playMicroSound('shutter');
                onOpenReel(SECRET_EPILOGUE_REEL.id);
              }}
              className="w-full p-4 bg-[#161514] text-[#F2EFE9] border border-[#C8372D]/60 text-left animate-stage-enter active:scale-[0.99] transition-transform"
            >
              <div className="flex items-center justify-between font-archival text-[10px] tracking-[0.18em] text-[#E54D42] mb-1.5">
                <span>00X · 暗室封存卷宗已解封</span>
                <span>DECLASSIFIED</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-prose text-[16px] font-medium tracking-[0.06em] text-[#F2EFE9]">
                    {SECRET_EPILOGUE_REEL.title}
                  </h3>
                  <p className="font-prose text-[12px] text-[#B3AEA6] mt-0.5">
                    {SECRET_EPILOGUE_REEL.subtitle}
                  </p>
                </div>
                <IconArrowRight className="w-4 h-4 text-[#E54D42] shrink-0" />
              </div>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="font-archival text-[10px] tracking-[0.18em] text-[#66625A]">
                  SEALED VAULT · 00X
                </p>
                <p className="font-prose text-[12px] text-[#5A5750] mt-0.5">
                  {knockCount > 0
                    ? `暗室红帘微动（叩门 ${knockCount}/${SECRET_KNOCK_THRESHOLD}）`
                    : `累计显影 ${standardDevelopedCount}/${SECRET_UNLOCK_DEVELOP_COUNT} 卷将解封暗室封存卷宗`}
                </p>
              </div>

              <button
                type="button"
                onClick={handleKnockDarkroom}
                aria-label="轻叩暗室光圈锁"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center border border-[#CDC8BE] text-[#5A5750] hover:border-[#C8372D] hover:text-[#C8372D] active:scale-95 transition-all shrink-0"
              >
                <IconAperture className="w-[18px] h-[18px]" />
              </button>
            </div>
          )}
        </section>

        {/* Quiet Editorial Colophon Footnote */}
        <footer className="mt-6 pt-3 text-center">
          <p className="font-archival text-[10px] tracking-[0.18em] text-[#78746C]">
            SILVER GELATIN DIGITAL DARKROOM · BARYTA EDITION
          </p>
        </footer>
      </main>
    </div>
  );
}
