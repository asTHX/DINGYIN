import React, { useEffect, useMemo, useRef } from 'react';
import { getStaticGrainDataUrl } from '../utils/grainTexture';
import { audioEngine } from '../utils/audioEngine';
import { triggerHaptic } from '../utils/haptics';
import {
  IconAperture,
  IconImageFrame,
  IconSoundMuted,
  IconSoundWave,
} from './Icons';

interface CoverScreenProps {
  totalReels: number;
  developedCount: number;
  coverImageUrl?: string;
  isAudioPlaying: boolean;
  isAudioMuted: boolean;
  onEnter: () => void;
  onToggleAudio: () => void;
  onOpenVisualAssets: () => void;
  isTransitioning?: boolean;
}

export function CoverScreen({
  totalReels,
  developedCount,
  coverImageUrl,
  isAudioPlaying,
  isAudioMuted,
  onEnter,
  onToggleAudio,
  onOpenVisualAssets,
  isTransitioning = false,
}: CoverScreenProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const glintLayerRef = useRef<HTMLDivElement | null>(null);
  const reticleLayerRef = useRef<HTMLDivElement | null>(null);
  const grainUrl = useMemo(() => getStaticGrainDataUrl(), []);

  // Pointer & mobile gyroscope reactive soft lens optical glint (60fps RAF lerp, zero React re-renders)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let targetX = 0.5;
    let targetY = 0.36;
    let curX = 0.5;
    let curY = 0.36;
    let rafId = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetX = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / rect.width));
      targetY = Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / rect.height));
    };

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (typeof e.gamma === 'number' && typeof e.beta === 'number') {
        targetX = Math.max(0.12, Math.min(0.88, 0.5 + e.gamma / 70));
        targetY = Math.max(0.12, Math.min(0.88, 0.38 + (e.beta - 45) / 90));
      }
    };

    const tick = (now: number) => {
      // Gentle idle optical drift layered on top of pointer/tilt
      const t = now * 0.00035;
      const desiredX = targetX + Math.sin(t) * 0.03;
      const desiredY = targetY + Math.cos(t * 0.8) * 0.025;
      curX += (desiredX - curX) * 0.06;
      curY += (desiredY - curY) * 0.06;

      if (glintLayerRef.current) {
        const px = (curX * 100).toFixed(2);
        const py = (curY * 100).toFixed(2);
        glintLayerRef.current.style.background = `radial-gradient(circle at ${px}% ${py}%, rgba(236, 232, 224, 0.14) 0%, rgba(200, 55, 45, 0.09) 24%, transparent 62%)`;
      }
      if (reticleLayerRef.current) {
        const dx = ((curX - 0.5) * 10).toFixed(2);
        const dy = ((curY - 0.36) * 10).toFixed(2);
        reticleLayerRef.current.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('deviceorientation', handleOrientation, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, []);

  // Procedural Canvas 2D fallback when no uploaded cover photo
  useEffect(() => {
    if (coverImageUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 390;
    let height = 844;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(320, Math.round(rect.width));
      height = Math.max(560, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (timeMs: number) => {
      const t = timeMs * 0.00032;
      ctx.fillStyle = '#0F1012';
      ctx.fillRect(0, 0, width, height);

      const cx1 = width * (0.52 + Math.sin(t * 0.9) * 0.14);
      const cy1 = height * (0.34 + Math.cos(t * 0.7) * 0.06);
      const r1 = Math.max(width, height) * 0.52;
      const g1 = ctx.createRadialGradient(cx1, cy1, 12, cx1, cy1, r1);
      g1.addColorStop(0, 'rgba(220, 226, 235, 0.16)');
      g1.addColorStop(0.42, 'rgba(70, 96, 122, 0.09)');
      g1.addColorStop(1, 'rgba(15, 16, 18, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [coverImageUrl]);

  const handleEnter = () => {
    if (isTransitioning) return;
    audioEngine.unlock();
    triggerHaptic('medium');
    audioEngine.playMicroSound('shutter');
    onEnter();
  };

  return (
    <section
      ref={containerRef}
      className={`relative flex flex-col justify-between h-full w-full overflow-hidden bg-[#0F1012] text-[#ECEEF0] px-7 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isTransitioning ? 'scale-[1.018]' : 'scale-100'
      }`}
      aria-label="定影暗房封面"
    >
      {/* Dual-track Cover Backdrop */}
      {coverImageUrl ? (
        <>
          <img
            src={coverImageUrl}
            alt="定影暗房封面底图"
            loading="eager"
            decoding="sync"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center contrast-[1.06] brightness-[0.84]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0F1012]/66 via-[#0F1012]/38 to-[#0F1012]/90"
          />
        </>
      ) : (
        <canvas
          ref={canvasRef}
          data-testid="cover-canvas"
          className="pointer-events-none absolute inset-0 w-full h-full"
        />
      )}

      {/* Pointer/Gyroscope reactive soft optical lens specular glint */}
      <div
        ref={glintLayerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle at 50% 36%, rgba(236, 232, 224, 0.12) 0%, rgba(200, 55, 45, 0.08) 24%, transparent 62%)',
        }}
      />

      {/* Slow-breathing enlarger optical aperture reticle overlay */}
      <div
        ref={reticleLayerRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center -translate-y-12 will-change-transform"
      >
        <div className="relative w-[276px] h-[276px] animate-aperture-breathe">
          {/* Outer optical ring */}
          <div className="absolute inset-0 rounded-full border border-[#ECEEF0]/12" />
          {/* Middle precision ring */}
          <div className="absolute inset-[34px] rounded-full border border-[#ECEEF0]/16" />
          {/* Inner aperture ring */}
          <div className="absolute inset-[74px] rounded-full border border-[#ECEEF0]/10" />
          {/* Cardinal optical hairlines */}
          <span className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-4 bg-[#ECEEF0]/28" />
          <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-px h-4 bg-[#ECEEF0]/28" />
          <span className="absolute left-0 top-1/2 -translate-y-1/2 h-px w-4 bg-[#ECEEF0]/28" />
          <span className="absolute right-0 top-1/2 -translate-y-1/2 h-px w-4 bg-[#ECEEF0]/28" />
          {/* Slow orbiting safelight ruby index marker */}
          <div className="absolute inset-[34px] animate-aperture-orbit">
            <span className="block w-[5px] h-[5px] rounded-full bg-[#C8372D] shadow-[0_0_10px_rgba(200,55,45,0.75)] mx-auto -mt-[2.5px]" />
          </div>
        </div>
      </div>

      {grainUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-42 mix-blend-overlay"
          style={{
            backgroundImage: `url(${grainUrl})`,
            backgroundRepeat: 'repeat',
            backgroundSize: '128px 128px',
          }}
        />
      )}

      {/* Top Archival Colophon Bar */}
      <header className="relative z-10 flex items-center justify-between pt-2">
        <div className="flex items-center gap-2.5 text-[#A4A9B4]">
          <IconAperture className="w-4 h-4 text-[#C8372D] animate-aperture-orbit" />
          <span className="font-archival text-[11px] tracking-[0.2em]">
            FIXER · NO.06
          </span>
        </div>

        <div className="flex items-center gap-1 -mr-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              audioEngine.playMicroSound('tap');
              onOpenVisualAssets();
            }}
            aria-label="打开视觉图库与本地配图导入"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#B8BEC8] hover:text-white transition-colors"
          >
            <IconImageFrame className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              onToggleAudio();
            }}
            aria-label={
              isAudioPlaying && !isAudioMuted
                ? '关闭暗房环境音'
                : '开启暗房环境音'
            }
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#B8BEC8] hover:text-white transition-colors"
          >
            {isAudioPlaying && !isAudioMuted ? (
              <IconSoundWave className="w-[18px] h-[18px] text-[#C8372D]" />
            ) : (
              <IconSoundMuted className="w-[18px] h-[18px]" />
            )}
          </button>
        </div>
      </header>

      {/* Centerpiece Kinetic Editorial Title */}
      <div className="relative z-10 my-auto py-8">
        <p className="font-archival text-[11px] tracking-[0.24em] text-[#A2A8B4] mb-5">
          ARCHIVAL MONOGRAPH · 1998 — 2021
        </p>

        <h1 className="font-prose text-[52px] leading-[1.08] font-medium tracking-[0.14em] text-[#F4F1EB] mb-3">
          定影
        </h1>

        <p className="font-editorial italic text-[20px] tracking-[0.04em] text-[#C4C9D2] mb-8">
          Unprinted Negatives of Vanishing Hours
        </p>

        <div className="w-10 h-px bg-[#C8372D] mb-6" />

        <p className="font-prose text-[14px] leading-[1.9] text-[#C2C6CE] max-w-[30ch]">
          六卷在搬迁与拆建间隙留下的未冲洗底片。指尖擦去显影雾层，滑动曝光标尺，在银盐颗粒里重新辨认六段被时间搁置的日常。
        </p>
      </div>

      {/* Bottom Monograph Hairline Shutter Trigger */}
      <div className="relative z-10 space-y-5">
        <div className="flex items-center justify-between text-[11px] font-archival text-[#969CA8]">
          <span>馆藏 {totalReels} 卷 135 黑白底片</span>
          <span>
            已显影 {developedCount} / {totalReels}
          </span>
        </div>

        <button
          type="button"
          disabled={isTransitioning}
          onClick={handleEnter}
          className="group relative w-full min-h-[58px] py-3.5 border-y border-[#EAE7E1]/38 hover:border-[#EAE7E1]/75 bg-[#0F1012]/35 hover:bg-[#EAE7E1]/8 active:scale-[0.988] transition-all duration-300 flex items-center justify-between text-left disabled:opacity-75"
        >
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="w-7 h-7 rounded-full border border-[#EAE7E1]/35 group-hover:border-[#C8372D] flex items-center justify-center transition-colors duration-300"
            >
              <IconAperture className="w-3.5 h-3.5 text-[#EAE7E1] group-hover:text-[#E54D42] group-hover:rotate-45 transition-all duration-500" />
            </span>
            <div>
              <span className="block font-prose text-[15px] tracking-[0.18em] text-[#F4F1EB]">
                翻开联络表
              </span>
              <span className="block font-archival text-[9.5px] tracking-[0.2em] text-[#9A9FA8] mt-0.5">
                OPEN CONTACT SHEET
              </span>
            </div>
          </div>

          {/* Elongated editorial hairline arrow */}
          <span
            aria-hidden="true"
            className="flex items-center text-[#E54D42] transition-transform duration-300 group-hover:translate-x-1"
          >
            <span className="block w-8 h-px bg-current transition-all duration-300 group-hover:w-11" />
            <svg
              viewBox="0 0 12 12"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.25"
              className="w-3 h-3 -ml-1.5"
            >
              <path d="M4.5 2.2L8.5 6L4.5 9.8" />
            </svg>
          </span>
        </button>
      </div>
    </section>
  );
}
