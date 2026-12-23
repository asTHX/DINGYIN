import React, { useEffect, useRef, useState } from 'react';
import type { ArchivalReel } from '../data/reels';
import { getActiveExposureMoment } from '../utils/archiveLogic';
import { audioEngine } from '../utils/audioEngine';
import { triggerHaptic } from '../utils/haptics';
import { DarkroomWipeCanvas } from './DarkroomWipeCanvas';
import {
  IconArchiveStub,
  IconArrowRight,
  IconBackArrow,
  IconCheckMark,
} from './Icons';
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
  const mastheadRef = useRef<HTMLElement | null>(null);
  const plateParallaxRef = useRef<HTMLElement | null>(null);
  const scrollRafRef = useRef<number | null>(null);

  // Exposure Scrubber state (0..100, default centered at 50 = 0.0 EV)
  const [exposureSlider, setExposureSlider] = useState(50);
  const lastPhaseRef = useRef<0 | 1 | 2>(1);

  // Expanded footnote id
  const [openFootnoteId, setOpenFootnoteId] = useState<string | null>(null);

  // Hold-to-tear visual feedback progress for perforated print stub
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<number | null>(null);
  const justCommittedByHoldRef = useRef(false);

  // Reset local stage state cleanly when switching reels
  useEffect(() => {
    setExposureSlider(50);
    lastPhaseRef.current = 1;
    setOpenFootnoteId(null);
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = 'scaleX(0)';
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
      if (mastheadRef.current) {
        const y = -Math.min(22, scrollTop * 0.11);
        const fade = Math.max(0.68, 1 - Math.min(1, scrollTop / 360) * 0.32);
        mastheadRef.current.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
        mastheadRef.current.style.opacity = fade.toFixed(3);
      }
      if (plateParallaxRef.current) {
        const plateY = Math.min(14, scrollTop * 0.045);
        plateParallaxRef.current.style.transform = `translate3d(0, ${plateY.toFixed(1)}px, 0)`;
      }
    });
  };

  const handleExposureChange = (nextVal: number) => {
    setExposureSlider(nextVal);
    const nextMoment = getActiveExposureMoment(reel, nextVal);
    if (nextMoment.index !== lastPhaseRef.current) {
      lastPhaseRef.current = nextMoment.index;
      triggerHaptic('tick');
      audioEngine.playMicroSound('tick');
    }
  };

  const commitTearToggle = () => {
    triggerHaptic(isSaved ? 'light' : 'heavy');
    audioEngine.playMicroSound(isSaved ? 'tap' : 'tear');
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

  return (
    <div
      className={`flex flex-col h-full ${
        isSecret
          ? 'bg-[#121011] text-[#ECEEF0]'
          : 'bg-[#F5F6F7] text-[#14161A]'
      }`}
    >
      {/* Scroll-Linked Reading Progress Hairline */}
      <div
        className={`relative shrink-0 backdrop-blur-sm border-b pt-[env(safe-area-inset-top)] ${
          isSecret
            ? 'bg-[#121011]/95 border-[#2B2325]'
            : 'bg-[#F5F6F7]/95 border-[#D5D8DF]'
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
              isSecret ? 'text-[#ECEEF0]' : 'text-[#14161A]'
            }`}
            aria-label="返回底片联络表"
          >
            <IconBackArrow className="w-[18px] h-[18px]" />
            <span className="font-prose text-[13px]">卷宗</span>
          </button>

          <span
            className={`font-archival text-[11px] tracking-[0.16em] ${
              isSecret ? 'text-[#E54D42]' : 'text-[#5C616B]'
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
                  : 'text-[#5C616B] hover:text-[#14161A]'
            }`}
          >
            <IconArchiveStub className="w-[18px] h-[18px]" />
          </button>
        </div>

        {/* Dynamic scroll progress indicator (direct RAF compositor transform scaleX) */}
        <div
          ref={progressBarRef}
          aria-hidden="true"
          className="h-[2px] w-full bg-[#C8372D] origin-left will-change-transform"
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* Main Scrollable Reading & Darkroom Stage */}
      <main
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto no-scrollbar px-5 pt-6 pb-28"
      >
        {/* Scroll-linked Editorial Masthead (RAF parallax without React re-renders) */}
        <header ref={mastheadRef} className="mb-6 will-change-transform">
          <div
            className={`flex items-center gap-2 font-archival text-[11px] mb-2.5 ${
              isSecret ? 'text-[#9EA4B0]' : 'text-[#5C616B]'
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
              isSecret ? 'text-[#F5F6F7]' : 'text-[#14161A]'
            }`}
          >
            {reel.title}
          </h1>

          <p
            className={`font-editorial italic text-[14px] tracking-[0.06em] mb-3 ${
              isSecret ? 'text-[#A09699]' : 'text-[#6B717C]'
            }`}
          >
            {reel.englishTitle}
          </p>

          <p
            className={`font-prose text-[13.5px] leading-[1.7] ${
              isSecret ? 'text-[#B8B2B5]' : 'text-[#4E535C]'
            }`}
          >
            {reel.subtitle}
          </p>
        </header>

        {/* Signature Micro-Interaction #1: Darkroom Wipe-to-Develop Plate */}
        <section
          ref={plateParallaxRef}
          className="mb-8 will-change-transform"
          aria-label="暗房擦拭显影区"
        >
          <DarkroomWipeCanvas
            reel={reel}
            resolvedImageUrl={resolvedImageUrl}
            tone={activeMoment.tone}
            isDeveloped={isDeveloped}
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
                isSecret ? 'text-[#DFDFE2]' : 'text-[#1E2127]'
              } ${
                idx === 0
                  ? `first-letter:text-[38px] first-letter:font-medium first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:leading-[1] ${
                      isSecret
                        ? 'first-letter:text-[#E54D42]'
                        : 'first-letter:text-[#14161A]'
                    }`
                  : ''
              }`}
            >
              {paragraph}
            </p>
          ))}
        </article>

        {/* Interactive Redacted Letter Blocks (Secret Epilogue Easter Egg) */}
        {reel.redactedLines && reel.redactedLines.length > 0 && (
          <section
            aria-label="暗房涂黑密笺"
            className="reveal-block my-8 p-4 border border-[#C8372D]/40 bg-[#181315] space-y-3"
          >
            <p className="font-archival text-[10px] tracking-[0.2em] text-[#E54D42]">
              REDACTED NOTES · 轻触黑条显露涂盖手稿
            </p>
            <div className="space-y-3">
              {reel.redactedLines.map((line) => {
                const isRevealed = revealedRedactions.includes(line.id);
                return (
                  <button
                    key={line.id}
                    type="button"
                    aria-expanded={isRevealed}
                    onClick={() => {
                      triggerHaptic('light');
                      audioEngine.playMicroSound(
                        isRevealed ? 'tap' : 'develop'
                      );
                      onToggleRedaction(line.id);
                    }}
                    className="w-full text-left p-3 border border-[#2D2225] bg-[#120E10] hover:border-[#C8372D]/60 active:scale-[0.99] transition-all"
                  >
                    <span className="font-archival text-[11px] text-[#E54D42] mr-2">
                      {line.prefix}
                    </span>
                    {isRevealed ? (
                      <span className="font-prose text-[13.5px] leading-[1.8] text-[#F5F6F7] animate-moment-fade inline">
                        {line.hiddenText}
                      </span>
                    ) : (
                      <span className="inline-block align-middle bg-[#060506] text-[#5C5356] border border-[#34282C] px-3 py-0.5 font-archival text-[11px] tracking-[0.12em]">
                        ████████████ · 点击解封原文
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Signature Micro-Interaction #2: Exposure & Time-Light Scrubber */}
        <section
          aria-label="曝光光影时间轴"
          className={`reveal-block my-9 py-5 px-4 border ${
            isSecret
              ? 'bg-[#191416] border-[#2E2528]'
              : 'bg-[#EAECEF] border-[#D5D8DF]'
          }`}
        >
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <span
              className={`font-archival text-[10px] tracking-[0.18em] ${
                isSecret ? 'text-[#A09699]' : 'text-[#5C616B]'
              }`}
            >
              EXPOSURE TIMELINE · 光影推杆
            </span>
            <span className="font-archival text-[11px] font-medium text-[#C8372D]">
              {activeMoment.evLabel}
            </span>
          </div>

          {/* Live synchronized widescreen tonal strip reacting directly to scrubber */}
          <div className="mb-3.5 overflow-hidden border border-[#14161A]/20">
            <SilverGelatinArtwork
              scene={reel.artworkType}
              frameCode={reel.frameCode}
              posterGlyph={reel.posterGlyph}
              posterMeta={reel.posterMeta}
              imageUrl={resolvedImageUrl}
              alt={`${reel.title} ${activeMoment.evLabel} 光影变化预览`}
              tone={activeMoment.tone}
              compact
              showFilmRebate={false}
              className="aspect-[16/7] w-full"
            />
          </div>

          <div className="mb-3">
            <label htmlFor="exposure-scrubber" className="sr-only">
              拖动调整该场景不同时刻的曝光与光线记录
            </label>
            <input
              id="exposure-scrubber"
              type="range"
              min={0}
              max={100}
              step={1}
              value={exposureSlider}
              onChange={(e) => handleExposureChange(Number(e.target.value))}
              className={`exposure-slider w-full h-9 ${
                isSecret ? 'text-[#ECEEF0]' : 'text-[#14161A]'
              }`}
            />

            {/* Three tactile optical stop buttons */}
            <div className="grid grid-cols-3 gap-1.5 mt-1">
              {reel.exposureMoments.map((moment, idx) => {
                const targetVal = idx === 0 ? 15 : idx === 1 ? 50 : 88;
                const isSelected = activeMoment.index === moment.index;
                return (
                  <button
                    key={moment.timeLabel}
                    type="button"
                    onClick={() => handleExposureChange(targetVal)}
                    className={`min-h-[36px] px-2 py-1 text-[11px] font-archival transition-all active:scale-[0.96] text-center ${
                      isSelected
                        ? isSecret
                          ? 'bg-[#C8372D] text-[#F5F6F7]'
                          : 'bg-[#14161A] text-[#F5F6F7]'
                        : isSecret
                          ? 'text-[#A09699] hover:text-white'
                          : 'text-[#5C616B] hover:text-[#14161A]'
                    }`}
                  >
                    {moment.evLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live dynamic moment card synchronized with top photographic plate */}
          <div
            key={activeMoment.index}
            className={`pt-3 border-t animate-moment-fade ${
              isSecret ? 'border-[#2E2528]' : 'border-[#D5D8DF]'
            }`}
          >
            <p
              className={`font-archival text-[11px] mb-1 ${
                isSecret ? 'text-[#A09699]' : 'text-[#5C616B]'
              }`}
            >
              {activeMoment.timeLabel}
            </p>
            <h2
              className={`font-prose text-[15px] font-medium mb-1.5 ${
                isSecret ? 'text-[#F5F6F7]' : 'text-[#14161A]'
              }`}
            >
              {activeMoment.phaseTitle}
            </h2>
            <p
              className={`font-prose text-[13px] leading-[1.75] ${
                isSecret ? 'text-[#C6C0C3]' : 'text-[#3A3F48]'
              }`}
            >
              {activeMoment.fieldNote}
            </p>
          </div>
        </section>

        {/* Centered Editorial Pull Quote (Hairline top/bottom rules) */}
        <blockquote
          className={`reveal-block my-9 py-6 border-y text-center px-2 ${
            isSecret ? 'border-[#2E2528]' : 'border-[#D5D8DF]'
          }`}
        >
          <p
            className={`font-prose text-[17px] leading-[1.8] tracking-[0.03em] ${
              isSecret ? 'text-[#F5F6F7]' : 'text-[#14161A]'
            }`}
          >
            「{reel.pullQuote}」
          </p>
        </blockquote>

        {/* Remaining Literary Paragraphs with Staggered Reveal */}
        <article className="prose-selectable space-y-5 mb-9">
          {reel.paragraphs.slice(2).map((paragraph, idx) => (
            <p
              key={idx + 2}
              className={`reveal-block font-prose text-[15.5px] leading-[1.92] ${
                isSecret ? 'text-[#DFDFE2]' : 'text-[#1E2127]'
              }`}
            >
              {paragraph}
            </p>
          ))}
        </article>

        {/* Expandable Archival Footnotes */}
        <section
          className={`reveal-block mb-9 pt-4 border-t ${
            isSecret ? 'border-[#2E2528]' : 'border-[#D5D8DF]'
          }`}
          aria-label="档案注脚"
        >
          <p
            className={`font-archival text-[10px] tracking-[0.18em] mb-3 ${
              isSecret ? 'text-[#A09699]' : 'text-[#6B717C]'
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
                    isSecret ? 'border-[#2E2528]/80' : 'border-[#D5D8DF]/70'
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
                      isSecret ? 'text-[#ECEEF0]' : 'text-[#14161A]'
                    }`}
                  >
                    <span>{fn.marker}</span>
                    <span
                      className={isSecret ? 'text-[#A09699]' : 'text-[#5C616B]'}
                    >
                      {isOpen ? '收起' : '展开记录'}
                    </span>
                  </button>
                  {isOpen && (
                    <p
                      className={`pt-1 pb-2 font-prose text-[13px] leading-[1.75] animate-moment-fade ${
                        isSecret ? 'text-[#B8B2B5]' : 'text-[#4E535C]'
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
              isSecret ? 'text-[#A09699]' : 'text-[#6B717C]'
            }`}
          >
            ACCESSION RECORD · 馆藏技术参数
          </p>
          <dl
            className={`divide-y border-y text-[12px] ${
              isSecret
                ? 'divide-[#2E2528] border-[#2E2528]'
                : 'divide-[#D5D8DF] border-[#D5D8DF]'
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
                    isSecret ? 'text-[#A09699]' : 'text-[#5C616B]'
                  }`}
                >
                  {label}
                </dt>
                <dd
                  className={`font-archival text-right truncate ${
                    isSecret ? 'text-[#F5F6F7]' : 'text-[#14161A]'
                  }`}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Signature Micro-Interaction #3: Perforated Contact-Print Stub Tear */}
        <section aria-label="印样票根收藏" className="reveal-block mb-10">
          <div
            className={`relative border p-5 ${
              isSecret
                ? 'bg-[#191416] border-[#C8372D]/40'
                : 'bg-[#FFFFFF] border-[#14161A]/20'
            }`}
          >
            <span
              aria-hidden="true"
              className={`absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-r ${
                isSecret
                  ? 'bg-[#121011] border-[#C8372D]/40'
                  : 'bg-[#F5F6F7] border-[#14161A]/20'
              }`}
            />
            <span
              aria-hidden="true"
              className={`absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-l ${
                isSecret
                  ? 'bg-[#121011] border-[#C8372D]/40'
                  : 'bg-[#F5F6F7] border-[#14161A]/20'
              }`}
            />

            <div
              className={`flex items-center justify-between font-archival text-[10px] tracking-[0.16em] mb-2 ${
                isSecret ? 'text-[#A09699]' : 'text-[#5C616B]'
              }`}
            >
              <span>CONTACT PRINT STUB · {reel.frameCode}</span>
              <span>{reel.date}</span>
            </div>

            <p
              className={`font-prose text-[14px] leading-[1.7] mb-4 ${
                isSecret ? 'text-[#F5F6F7]' : 'text-[#14161A]'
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
                    : 'bg-[#14161A] text-[#F5F6F7]'
                  : isSecret
                    ? 'border border-[#ECEEF0]/40 text-[#ECEEF0] hover:border-[#F5F6F7]'
                    : 'border border-[#14161A] text-[#14161A] hover:bg-[#14161A] hover:text-[#F5F6F7]'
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
                  <span>已收入印样夹（轻触移出）</span>
                </>
              ) : (
                <>
                  <IconArchiveStub className="w-4 h-4" />
                  <span>撕下印样收藏</span>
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
              isSecret ? 'border-[#2E2528]' : 'border-[#D5D8DF]'
            }`}
          >
            <div>
              <span
                className={`block font-archival text-[10px] tracking-[0.18em] mb-1 ${
                  isSecret ? 'text-[#A09699]' : 'text-[#6B717C]'
                }`}
              >
                NEXT ROLL · 下一卷底片
              </span>
              <span
                className={`font-prose text-[16px] font-medium ${
                  isSecret ? 'text-[#F5F6F7]' : 'text-[#14161A]'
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
