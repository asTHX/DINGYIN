import React, { useEffect, useRef, useState } from 'react';
import type { ArchivalReel } from '../data/reels';
import {
  getActiveExposureMoment,
  interpolateExposureTone,
} from '../utils/archiveLogic';
import { audioEngine } from '../utils/audioEngine';
import { triggerHaptic } from '../utils/haptics';
import { DarkroomWipeCanvas } from './DarkroomWipeCanvas';
import {
  IconArchiveStub,
  IconArrowRight,
  IconBackArrow,
  IconCheckMark,
} from './Icons';
import { OpticalExposureDial } from './OpticalExposureDial';
import { SilverGelatinArtwork } from './SilverGelatinArtwork';

interface SpecimenStageProps {
  reel: ArchivalReel;
  resolvedImageUrl?: string;
  nextReel: ArchivalReel | null;
  isDeveloped: boolean;
  isSaved: boolean;
  revealedRedactions: string[];
  onMarkDeveloped: (reelId: string) => void;
  onResetDeveloped: (reelId: string) => void;
  onToggleSaved: (reelId: string) => void;
  onToggleRedaction: (redactionId: string) => void;
  onBack: () => void;
  onOpenNextReel: (reelId: string) => void;
}

type QuoteVariant = 'vertical' | 'asymmetric' | 'darkroom' | 'centered';

function getQuoteVariant(reel: ArchivalReel): QuoteVariant {
  if (reel.isSecret) return 'darkroom';
  if (reel.id === 'reel-01' || reel.id === 'reel-02' || reel.id === 'reel-04') {
    return 'vertical';
  }
  if (reel.id === 'reel-03' || reel.id === 'reel-06') {
    return 'asymmetric';
  }
  return 'centered';
}

export function SpecimenStage({
  reel,
  resolvedImageUrl,
  nextReel,
  isDeveloped,
  isSaved,
  revealedRedactions,
  onMarkDeveloped,
  onResetDeveloped,
  onToggleSaved,
  onToggleRedaction,
  onBack,
  onOpenNextReel,
}: SpecimenStageProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const progressDotRef = useRef<HTMLDivElement | null>(null);
  const mastheadRef = useRef<HTMLElement | null>(null);
  const plateParallaxRef = useRef<HTMLElement | null>(null);
  const scrollRafRef = useRef<number | null>(null);

  // Continuous Optical Exposure Dial state (0..100, default centered at 50 = 0.0 EV)
  const [exposureSlider, setExposureSlider] = useState(50);

  // Expanded footnote id
  const [openFootnoteId, setOpenFootnoteId] = useState<string | null>(null);

  // Stamp animation counter so each freshly stamped print replays the vermilion seal drop
  const [stampAnimTick, setStampAnimTick] = useState(0);

  // Hold-to-tear visual feedback progress for perforated print stub
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const justCommittedByHoldRef = useRef(false);

  // Reset local stage state cleanly when switching reels
  useEffect(() => {
    setExposureSlider(50);
    setOpenFootnoteId(null);
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = 'scaleX(0)';
    }
    if (progressDotRef.current) {
      progressDotRef.current.style.transform = 'translate3d(0px, -50%, 0)';
      progressDotRef.current.style.opacity = '0';
    }
    if (mastheadRef.current) {
      mastheadRef.current.style.transform = 'translate3d(0, 0, 0)';
      mastheadRef.current.style.opacity = '1';
    }
    if (plateParallaxRef.current) {
      plateParallaxRef.current.style.transform = 'translate3d(0, 0, 0)';
    }
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0 });
    }
  }, [reel.id]);

  // Staggered paragraph & section entrance via IntersectionObserver (60fps, compositor-only)
  useEffect(() => {
    const rootEl = scrollRef.current;
    if (!rootEl) return;

    const blocks = Array.from(
      rootEl.querySelectorAll<HTMLElement>('.reveal-block')
    );
    if (blocks.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      for (const el of blocks) {
        el.dataset.visible = 'true';
      }
      return;
    }

    for (const el of blocks) {
      el.dataset.visible = 'false';
    }

    const observer = new IntersectionObserver(
      (entries) => {
        let batchIdx = 0;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const target = entry.target as HTMLElement;
            target.style.transitionDelay = `${Math.min(batchIdx * 55, 220)}ms`;
            target.dataset.visible = 'true';
            observer.unobserve(target);
            batchIdx += 1;
          }
        }
      },
      {
        root: rootEl,
        threshold: 0.08,
        rootMargin: '0px 0px -18px 0px',
      }
    );

    for (const el of blocks) {
      observer.observe(el);
    }

    return () => {
      observer.disconnect();
    };
  }, [reel.id]);

  // Clean up pending RAF & hold timers on unmount
  useEffect(() => {
    return () => {
      if (holdTimerRef.current) {
        window.clearInterval(holdTimerRef.current);
      }
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, []);

  const activeMoment = getActiveExposureMoment(reel, exposureSlider);
  const interpolated = interpolateExposureTone(reel, exposureSlider);

  // Zero-re-render RAF scroll handler for silky 60fps mobile scrolling & parallax
  const handleScroll = () => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const el = scrollRef.current;
      if (!el) return;

      const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
      const scrollTop = el.scrollTop;
      const ratio = Math.max(0, Math.min(1, scrollTop / maxScroll));

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      if (progressDotRef.current) {
        const trackW = progressBarRef.current?.clientWidth || el.clientWidth;
        const dotX = Math.max(0, Math.min(trackW - 4, ratio * trackW));
        progressDotRef.current.style.transform = `translate3d(${dotX.toFixed(1)}px, -50%, 0)`;
        progressDotRef.current.style.opacity = ratio > 0.01 ? '1' : '0';
      }
      if (mastheadRef.current) {
        const y = -Math.min(22, scrollTop * 0.11);
        const fade = Math.max(0.68, 1 - Math.min(1, scrollTop / 360) * 0.32);
        mastheadRef.current.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
        mastheadRef.current.style.opacity = fade.toFixed(3);
      }
      if (plateParallaxRef.current) {
        const plateY = Math.min(16, scrollTop * 0.05);
        plateParallaxRef.current.style.transform = `translate3d(0, ${plateY.toFixed(1)}px, 0)`;
      }
    });
  };

  const handleExposureChange = (nextVal: number) => {
    if (!isDeveloped) return;
    setExposureSlider(nextVal);
  };

  const scrollToDarkroomPlate = () => {
    triggerHaptic('light');
    audioEngine.playMicroSound('tap');
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const commitTearToggle = () => {
    const nextSaved = !isSaved;
    triggerHaptic(nextSaved ? 'heavy' : 'light');
    audioEngine.playMicroSound(nextSaved ? 'stamp' : 'tap');
    if (nextSaved) {
      setStampAnimTick((c) => c + 1);
    }
    onToggleSaved(reel.id);
  };

  const startHoldStub = () => {
    if (isSaved) return;
    justCommittedByHoldRef.current = false;
    const start = Date.now();
    if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    holdTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(1, elapsed / 440);
      setHoldProgress(pct);
      if (pct >= 1) {
        if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
        setHoldProgress(0);
        justCommittedByHoldRef.current = true;
        commitTearToggle();
      }
    }, 20);
  };

  const cancelHoldStub = () => {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
  };

  const handleStubClick = () => {
    if (justCommittedByHoldRef.current) {
      justCommittedByHoldRef.current = false;
      return;
    }
    commitTearToggle();
  };

  const isSecret = Boolean(reel.isSecret);
  const isFullBleed =
    reel.id === 'reel-02' || reel.id === 'reel-05' || reel.id === 'reel-06';
  const quoteVariant = getQuoteVariant(reel);

  return (
    <div
      className={`flex flex-col h-full ${
        isSecret
          ? 'bg-[#121011] text-[#ECEEF0]'
          : 'bg-[#EAE7E1] text-[#1A1917]'
      }`}
    >
      {/* Top Bar + Ultra-Fine Film Reading Progress Hairline */}
      <div
        className={`relative shrink-0 border-b pt-[env(safe-area-inset-top)] ${
          isSecret
            ? 'bg-[#121011]/96 border-[#2B2325]'
            : 'bg-[#EAE7E1]/96 border-[#CDC8BE]'
        }`}
      >
        <div className="flex items-center justify-between px-4 h-[52px]">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              audioEngine.playMicroSound('tap');
              onBack();
            }}
            className={`min-h-[44px] px-1 flex items-center gap-1.5 hover:text-[#C8372D] active:scale-[0.96] transition-all whitespace-nowrap shrink-0 ${
              isSecret ? 'text-[#ECEEF0]' : 'text-[#1A1917]'
            }`}
            aria-label="返回底片联络表"
          >
            <IconBackArrow className="w-[18px] h-[18px]" />
            <span className="font-prose text-[13px]">卷宗</span>
          </button>

          <span
            className={`font-archival text-[11px] tracking-[0.16em] ${
              isSecret ? 'text-[#E54D42]' : 'text-[#5A5750]'
            }`}
          >
            {reel.frameCode} · {reel.volumeLabel}
          </span>

          <button
            type="button"
            onClick={commitTearToggle}
            aria-label={isSaved ? '从印样夹移出' : '收入印样夹'}
            className={`min-h-[44px] min-w-[44px] -mr-1 flex items-center justify-center active:scale-[0.92] transition-all ${
              isSaved
                ? 'text-[#C8372D]'
                : isSecret
                  ? 'text-[#9EA4B0] hover:text-white'
                  : 'text-[#5A5750] hover:text-[#1A1917]'
            }`}
          >
            <IconArchiveStub className="w-[18px] h-[18px]" />
          </button>
        </div>

        {/* Ultra-fine 1.5px film reading progress hairline with leading optical dot */}
        <div className="relative h-[1.5px] w-full bg-transparent">
          <div
            ref={progressBarRef}
            aria-hidden="true"
            className="h-full w-full bg-[#C8372D] origin-left will-change-transform"
            style={{ transform: 'scaleX(0)' }}
          />
          <div
            ref={progressDotRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-0 w-[5px] h-[5px] rounded-full bg-[#C8372D] shadow-[0_0_6px_rgba(200,55,45,0.75)] will-change-transform transition-opacity duration-200"
            style={{ transform: 'translate3d(0px, -50%, 0)', opacity: 0 }}
          />
        </div>
      </div>

      {/* Main Scrollable Reading & Darkroom Stage (full-bleed height with bottom nav auto-hidden) */}
      <main
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto no-scrollbar px-5 pt-6 pb-[max(2.5rem,env(safe-area-inset-bottom))]"
      >
        {/* Scroll-linked Editorial Masthead (RAF parallax without React re-renders) */}
        <header ref={mastheadRef} className="mb-6 will-change-transform">
          <div
            className={`flex items-center gap-2 font-archival text-[11px] mb-2.5 ${
              isSecret ? 'text-[#9EA4B0]' : 'text-[#5A5750]'
            }`}
          >
            <span className="text-[#C8372D]">
              {isSecret ? '暗室封存' : reel.category}
            </span>
            <span aria-hidden="true">·</span>
            <span>{reel.date}</span>
            <span aria-hidden="true">·</span>
            <span>约 {reel.readMinutes} 分钟阅读</span>
          </div>

          <h1
            className={`font-prose text-[29px] font-medium leading-[1.2] tracking-[0.04em] mb-1.5 ${
              isSecret ? 'text-[#F5F6F7]' : 'text-[#1A1917]'
            }`}
          >
            {reel.title}
          </h1>

          <p
            className={`font-editorial italic text-[14px] tracking-[0.06em] mb-3 ${
              isSecret ? 'text-[#A09699]' : 'text-[#66625A]'
            }`}
          >
            {reel.englishTitle}
          </p>

          <p
            className={`font-prose text-[13.5px] leading-[1.7] ${
              isSecret ? 'text-[#B8B2B5]' : 'text-[#4C4943]'
            }`}
          >
            {reel.subtitle}
          </p>
        </header>

        {/* Signature Micro-Interaction #1: Darkroom Wipe-to-Develop Plate (varied full-bleed / framed cadence) */}
        <section
          ref={plateParallaxRef}
          className="mb-8 will-change-transform"
          aria-label="暗房擦拭显影区"
        >
          <DarkroomWipeCanvas
            reel={reel}
            resolvedImageUrl={resolvedImageUrl}
            tone={interpolated.tone}
            isDeveloped={isDeveloped}
            fullBleed={isFullBleed}
            onDeveloped={() => onMarkDeveloped(reel.id)}
            onReDip={() => onResetDeveloped(reel.id)}
          />
        </section>

        {/* Opening Literary Paragraphs with Staggered Reveal */}
        <article className="prose-selectable space-y-5 mb-9">
          {reel.paragraphs.slice(0, 2).map((paragraph, idx) => (
            <p
              key={idx}
              className={`reveal-block font-prose text-[15.5px] leading-[1.92] ${
                isSecret ? 'text-[#DFDFE2]' : 'text-[#1E1D1B]'
              } ${
                idx === 0
                  ? `first-letter:text-[38px] first-letter:font-medium first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:leading-[1] ${
                      isSecret
                        ? 'first-letter:text-[#E54D42]'
                        : 'first-letter:text-[#1A1917]'
                    }`
                  : ''
              }`}
            >
              {paragraph}
            </p>
          ))}
        </article>

        {/* Interactive Amplified Redacted Dossier (Secret Epilogue Easter Egg) */}
        {reel.redactedLines && reel.redactedLines.length > 0 && (
          <section
            aria-label="暗房涂黑密笺"
            className="reveal-block -mx-5 my-9 px-5 py-6 border-y border-[#C8372D]/45 bg-[#181214] space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <p className="font-archival text-[10px] tracking-[0.22em] text-[#E54D42]">
                CLASSIFIED DOSSIER · 暗房涂黑手记
              </p>
              <span className="font-archival text-[10px] tracking-[0.14em] text-[#8E8387]">
                {revealedRedactions.length}/{reel.redactedLines.length} 已解封
              </span>
            </div>

            <div className="space-y-3">
              {reel.redactedLines.map((line, idx) => {
                const isRevealed = revealedRedactions.includes(line.id);
                return (
                  <button
                    key={line.id}
                    type="button"
                    aria-expanded={isRevealed}
                    onClick={() => {
                      triggerHaptic(isRevealed ? 'light' : 'medium');
                      audioEngine.playMicroSound(
                        isRevealed ? 'tap' : 'advance'
                      );
                      onToggleRedaction(line.id);
                    }}
                    className="w-full text-left p-3.5 border border-[#34262A] bg-[#110D0F] hover:border-[#C8372D]/70 active:scale-[0.99] transition-all"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-archival text-[10.5px] tracking-[0.14em] text-[#E54D42]">
                        {line.prefix}
                      </span>
                      <span className="font-archival text-[9.5px] text-[#7D7074]">
                        EX-{String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                    {isRevealed ? (
                      <span className="font-prose text-[14.5px] leading-[1.85] text-[#F5F6F7] animate-moment-fade block">
                        {line.hiddenText}
                      </span>
                    ) : (
                      <span className="block bg-[#060506] text-[#6B5F63] border border-[#392B2F] px-3 py-1.5 font-archival text-[11px] tracking-[0.16em]">
                        ██████████████ · 轻触涂黑条解封手稿
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Signature Micro-Interaction #2: Halide-style Continuous Optical Exposure Dial */}
        <section
          aria-label="曝光光影时间轴"
          data-timeline-locked={isDeveloped ? 'false' : 'true'}
          className={`reveal-block my-9 py-5 px-4 border ${
            isSecret
              ? 'bg-[#191416] border-[#2E2528]'
              : 'bg-[#E1DDD5] border-[#CDC8BE]'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <span
              className={`font-archival text-[10px] tracking-[0.18em] ${
                isSecret ? 'text-[#A09699]' : 'text-[#5A5750]'
              }`}
            >
              EXPOSURE DIAL · 光学曝光刻度尺
            </span>
            <span
              data-testid="exposure-ev-readout"
              className="font-archival text-[11px] font-medium text-[#C8372D]"
            >
              {isDeveloped ? interpolated.evText : 'LOCKED'}
            </span>
          </div>

          {/* Live synchronized widescreen tonal strip reacting continuously to dial */}
          <div className="relative mb-4 overflow-hidden border border-[#1A1917]/20">
            <SilverGelatinArtwork
              scene={reel.artworkType}
              frameCode={reel.frameCode}
              posterGlyph={reel.posterGlyph}
              posterMeta={reel.posterMeta}
              imageUrl={resolvedImageUrl}
              alt={`${reel.title} ${interpolated.evText} 光影变化预览`}
              tone={interpolated.tone}
              compact
              showFilmRebate={false}
              latent={!isDeveloped}
              hideLatentBadge
              className="aspect-[16/7] w-full"
            />

            {!isDeveloped && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#121110]/62 px-4 text-center">
                <p className="font-prose text-[12.5px] tracking-[0.12em] text-[#F2EFE9]">
                  请先在顶部完成显影
                </p>
                <button
                  type="button"
                  onClick={scrollToDarkroomPlate}
                  className="px-2.5 py-1 border border-[#C8372D]/70 bg-[#161413]/85 font-prose text-[11px] tracking-[0.1em] text-[#EAE7E1] hover:border-[#E54D42] active:scale-[0.97] transition-all"
                >
                  回到顶部显影
                </button>
              </div>
            )}
          </div>

          {/* Precision Halide-style continuous draggable optical dial */}
          <div className="mb-3">
            <OpticalExposureDial
              value={exposureSlider}
              minLabel={reel.exposureMoments[0].evLabel}
              midLabel={reel.exposureMoments[1].evLabel}
              maxLabel={reel.exposureMoments[2].evLabel}
              evText={isDeveloped ? interpolated.evText : 'LOCKED'}
              disabled={!isDeveloped}
              darkTheme={isSecret}
              onChange={handleExposureChange}
            />
          </div>

          {/* Live dynamic moment card synchronized with top photographic plate */}
          {isDeveloped ? (
            <div
              key={activeMoment.index}
              className={`pt-3 border-t animate-moment-fade ${
                isSecret ? 'border-[#2E2528]' : 'border-[#CDC8BE]'
              }`}
            >
              <p
                className={`font-archival text-[11px] mb-1 ${
                  isSecret ? 'text-[#A09699]' : 'text-[#5A5750]'
                }`}
              >
                {activeMoment.timeLabel}
              </p>
              <h2
                className={`font-prose text-[15px] font-medium mb-1.5 ${
                  isSecret ? 'text-[#F5F6F7]' : 'text-[#1A1917]'
                }`}
              >
                {activeMoment.phaseTitle}
              </h2>
              <p
                className={`font-prose text-[13px] leading-[1.75] ${
                  isSecret ? 'text-[#C6C0C3]' : 'text-[#3C3934]'
                }`}
              >
                {activeMoment.fieldNote}
              </p>
            </div>
          ) : (
            <div
              className={`pt-3 border-t ${
                isSecret ? 'border-[#2E2528]' : 'border-[#CDC8BE]'
              }`}
            >
              <p
                className={`font-prose text-[12.5px] leading-[1.7] ${
                  isSecret ? 'text-[#9A9094]' : 'text-[#66625A]'
                }`}
              >
                完成顶部暗房显影后，将解锁精密光学曝光刻度尺，可左右连续微调画面反差与光影注脚。
              </p>
            </div>
          )}
        </section>

        {/* Varied Editorial Pull-Quote Composition (breaks page-to-page template homogeneity) */}
        {quoteVariant === 'vertical' ? (
          <blockquote
            data-quote-variant="vertical"
            className="reveal-block my-10 py-6 px-5 border-y border-[#CDC8BE] bg-[#F2EFE9]/75 flex items-stretch justify-between gap-5"
          >
            <div className="flex flex-col justify-between py-1 shrink-0">
              <span className="font-archival text-[10px] tracking-[0.22em] text-[#C8372D]">
                EXCERPT · {reel.frameCode}
              </span>
              <div className="space-y-1">
                <span className="block w-5 h-px bg-[#1A1917]/30" />
                <span className="block font-editorial italic text-[12px] text-[#66625A]">
                  {reel.volumeLabel}
                </span>
              </div>
            </div>

            <div className="flex-1 flex justify-end overflow-x-auto no-scrollbar">
              <p
                className="font-prose text-[16.5px] leading-[2.05] tracking-[0.14em] text-[#1A1917] max-h-[215px]"
                style={{ writingMode: 'vertical-rl' }}
              >
                「{reel.pullQuote}」
              </p>
            </div>
          </blockquote>
        ) : quoteVariant === 'asymmetric' ? (
          <blockquote
            data-quote-variant="asymmetric"
            className="reveal-block my-10 py-4 pl-4 border-l-2 border-[#C8372D]"
          >
            <span
              aria-hidden="true"
              className="block font-editorial text-[42px] leading-[0.85] text-[#1A1917]/14 mb-2 select-none"
            >
              {reel.volumeLabel}
            </span>
            <p className="font-prose text-[17.5px] leading-[1.82] tracking-[0.03em] text-[#1A1917]">
              「{reel.pullQuote}」
            </p>
          </blockquote>
        ) : (
          <blockquote
            data-quote-variant={quoteVariant}
            className={`reveal-block my-9 py-6 border-y text-center px-2 ${
              isSecret ? 'border-[#C8372D]/35' : 'border-[#CDC8BE]'
            }`}
          >
            <p
              className={`font-prose text-[17px] leading-[1.8] tracking-[0.03em] ${
                isSecret ? 'text-[#F5F6F7]' : 'text-[#1A1917]'
              }`}
            >
              「{reel.pullQuote}」
            </p>
          </blockquote>
        )}

        {/* Remaining Literary Paragraphs with Staggered Reveal */}
        <article className="prose-selectable space-y-5 mb-9">
          {reel.paragraphs.slice(2).map((paragraph, idx) => (
            <p
              key={idx + 2}
              className={`reveal-block font-prose text-[15.5px] leading-[1.92] ${
                isSecret ? 'text-[#DFDFE2]' : 'text-[#1E1D1B]'
              }`}
            >
              {paragraph}
            </p>
          ))}
        </article>

        {/* Expandable Archival Footnotes */}
        <section
          className={`reveal-block mb-9 pt-4 border-t ${
            isSecret ? 'border-[#2E2528]' : 'border-[#CDC8BE]'
          }`}
          aria-label="档案注脚"
        >
          <p
            className={`font-archival text-[10px] tracking-[0.18em] mb-3 ${
              isSecret ? 'text-[#A09699]' : 'text-[#66625A]'
            }`}
          >
            MARGINALIA · 策展注脚
          </p>
          <div className="space-y-2">
            {reel.footnotes.map((fn) => {
              const isOpen = openFootnoteId === fn.id;
              return (
                <div
                  key={fn.id}
                  className={`border-b pb-2 ${
                    isSecret ? 'border-[#2E2528]/80' : 'border-[#CDC8BE]/75'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => {
                      triggerHaptic('tick');
                      audioEngine.playMicroSound('tick');
                      setOpenFootnoteId(isOpen ? null : fn.id);
                    }}
                    className={`w-full min-h-[40px] flex items-center justify-between text-left text-[12px] font-archival ${
                      isSecret ? 'text-[#ECEEF0]' : 'text-[#1A1917]'
                    }`}
                  >
                    <span>{fn.marker}</span>
                    <span
                      className={isSecret ? 'text-[#A09699]' : 'text-[#5A5750]'}
                    >
                      {isOpen ? '收起' : '展开记录'}
                    </span>
                  </button>
                  {isOpen && (
                    <p
                      className={`pt-1 pb-2 font-prose text-[13px] leading-[1.75] animate-moment-fade ${
                        isSecret ? 'text-[#B8B2B5]' : 'text-[#4C4943]'
                      }`}
                    >
                      {fn.text}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Museum Accession Technical Metadata Grid */}
        <section className="reveal-block mb-10" aria-label="底片技术参数">
          <p
            className={`font-archival text-[10px] tracking-[0.18em] mb-3 ${
              isSecret ? 'text-[#A09699]' : 'text-[#66625A]'
            }`}
          >
            ACCESSION RECORD · 馆藏技术参数
          </p>
          <dl
            className={`divide-y border-y text-[12px] ${
              isSecret
                ? 'divide-[#2E2528] border-[#2E2528]'
                : 'divide-[#CDC8BE] border-[#CDC8BE]'
            }`}
          >
            {[
              ['胶片型号', reel.filmStock],
              ['器材镜头', reel.camera],
              ['曝光记录', reel.exposureSpec],
              ['显影配方', reel.developerFormula],
              ['拍摄坐标', reel.coordinates],
            ].map(([label, value]) => (
              <div
                key={label}
                className="py-2.5 flex items-baseline justify-between gap-4"
              >
                <dt
                  className={`font-prose shrink-0 ${
                    isSecret ? 'text-[#A09699]' : 'text-[#5A5750]'
                  }`}
                >
                  {label}
                </dt>
                <dd
                  className={`font-archival text-right truncate ${
                    isSecret ? 'text-[#F5F6F7]' : 'text-[#1A1917]'
                  }`}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Signature Micro-Interaction #3: Perforated Contact-Print Stub + Animated Vermilion Seal Stamp */}
        <section aria-label="印样票根收藏" className="reveal-block mb-10">
          <div
            className={`relative border p-5 overflow-hidden ${
              isSecret
                ? 'bg-[#191416] border-[#C8372D]/40'
                : 'bg-[#F2EFE9] border-[#1A1917]/20'
            }`}
          >
            {/* Perforated top tear hairline */}
            <div
              aria-hidden="true"
              className={`border-b border-dashed mb-3.5 pb-2.5 flex items-center justify-between font-archival text-[10px] tracking-[0.16em] ${
                isSecret
                  ? 'border-[#C8372D]/35 text-[#A09699]'
                  : 'border-[#1A1917]/20 text-[#5A5750]'
              }`}
            >
              <span>CONTACT PRINT STUB · {reel.frameCode}</span>
              <span>{reel.date}</span>
            </div>

            {/* Ticket side notches */}
            <span
              aria-hidden="true"
              className={`absolute -left-2 top-[44px] w-4 h-4 rounded-full border-r ${
                isSecret
                  ? 'bg-[#121011] border-[#C8372D]/40'
                  : 'bg-[#EAE7E1] border-[#1A1917]/20'
              }`}
            />
            <span
              aria-hidden="true"
              className={`absolute -right-2 top-[44px] w-4 h-4 rounded-full border-l ${
                isSecret
                  ? 'bg-[#121011] border-[#C8372D]/40'
                  : 'bg-[#EAE7E1] border-[#1A1917]/20'
              }`}
            />

            {/* Animated Vermilion / Ink Seal Stamp ("已定影") */}
            {isSaved && (
              <div
                key={`seal-${stampAnimTick}`}
                data-testid="collected-seal-stamp"
                aria-hidden="true"
                className="pointer-events-none absolute right-4 top-[54px] z-10 animate-stamp-drop"
              >
                <div
                  className={`w-[58px] h-[58px] border-[2px] p-[2px] flex items-center justify-center ${
                    isSecret
                      ? 'border-[#E54D42]/90 text-[#E54D42]'
                      : 'border-[#C8372D]/90 text-[#C8372D]'
                  }`}
                >
                  <div
                    className={`w-full h-full border flex flex-col items-center justify-center leading-none ${
                      isSecret ? 'border-[#E54D42]/60' : 'border-[#C8372D]/60'
                    }`}
                  >
                    <span className="font-prose text-[12px] font-semibold tracking-[0.1em]">
                      已定影
                    </span>
                    <span className="font-archival text-[7.5px] tracking-[0.08em] mt-1 opacity-85">
                      {reel.frameCode}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <p
              className={`font-prose text-[14px] leading-[1.72] mb-4 pr-16 ${
                isSecret ? 'text-[#F5F6F7]' : 'text-[#1A1917]'
              }`}
            >
              {reel.stubLine}
            </p>

            <button
              type="button"
              onPointerDown={startHoldStub}
              onPointerUp={cancelHoldStub}
              onPointerLeave={cancelHoldStub}
              onPointerCancel={cancelHoldStub}
              onClick={handleStubClick}
              className={`relative overflow-hidden w-full min-h-[46px] px-4 py-2.5 flex items-center justify-center gap-2 text-[13px] font-prose tracking-[0.1em] active:scale-[0.985] transition-all ${
                isSaved
                  ? isSecret
                    ? 'bg-[#C8372D] text-[#F5F6F7]'
                    : 'bg-[#1A1917] text-[#F2EFE9]'
                  : isSecret
                    ? 'border border-[#ECEEF0]/40 text-[#ECEEF0] hover:border-[#F5F6F7]'
                    : 'border border-[#1A1917] text-[#1A1917] hover:bg-[#1A1917] hover:text-[#F2EFE9]'
              }`}
            >
              {holdProgress > 0 && !isSaved && (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 bg-[#C8372D]/18 origin-left"
                  style={{ transform: `scaleX(${holdProgress})` }}
                />
              )}
              {isSaved ? (
                <>
                  <IconCheckMark className="w-4 h-4 text-[#F5F6F7]" />
                  <span>已盖章收藏至印样册（轻触移出）</span>
                </>
              ) : (
                <>
                  <IconArchiveStub className="w-4 h-4" />
                  <span>撕下印样并盖章收藏</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Next Reel Continuity Entry */}
        {nextReel && (
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              audioEngine.playMicroSound('shutter');
              onOpenNextReel(nextReel.id);
            }}
            className={`reveal-block w-full py-4 border-t flex items-center justify-between text-left group active:scale-[0.99] transition-transform ${
              isSecret ? 'border-[#2E2528]' : 'border-[#CDC8BE]'
            }`}
          >
            <div>
              <span
                className={`block font-archival text-[10px] tracking-[0.18em] mb-1 ${
                  isSecret ? 'text-[#A09699]' : 'text-[#66625A]'
                }`}
              >
                NEXT ROLL · 下一卷底片
              </span>
              <span
                className={`font-prose text-[16px] font-medium ${
                  isSecret ? 'text-[#F5F6F7]' : 'text-[#1A1917]'
                }`}
              >
                {nextReel.volumeLabel} · {nextReel.title}
              </span>
            </div>
            <IconArrowRight className="w-4 h-4 text-[#C8372D] shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
          </button>
        )}
      </main>
    </div>
  );
}
