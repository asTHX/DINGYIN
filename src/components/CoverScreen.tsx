import React, { useEffect, useMemo, useRef } from 'react';
import { getStaticGrainDataUrl } from '../utils/grainTexture';
import { audioEngine } from '../utils/audioEngine';
import { triggerHaptic } from '../utils/haptics';
import {
  IconAperture,
  IconArrowRight,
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
}: CoverScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const grainUrl = useMemo(() => getStaticGrainDataUrl(), []);

  // Procedural Canvas 2D silver-halide optical interference & aperture field (active when no uploaded cover photo)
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

      // Slow breathing silver-gelatin darkroom light halo
      const cx1 = width * (0.52 + Math.sin(t * 0.9) * 0.14);
      const cy1 = height * (0.34 + Math.cos(t * 0.7) * 0.06);
      const r1 = Math.max(width, height) * 0.52;
      const g1 = ctx.createRadialGradient(cx1, cy1, 12, cx1, cy1, r1);
      g1.addColorStop(0, 'rgba(220, 226, 235, 0.16)');
      g1.addColorStop(0.42, 'rgba(70, 96, 122, 0.09)');
      g1.addColorStop(1, 'rgba(15, 16, 18, 0)');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, width, height);

      // Subtle safelight vermilion optical leak near lower-left film edge
      const cx2 = width * (0.18 + Math.cos(t * 0.6) * 0.08);
      const cy2 = height * (0.76 + Math.sin(t * 0.8) * 0.05);
      const r2 = width * 0.72;
      const g2 = ctx.createRadialGradient(cx2, cy2, 4, cx2, cy2, r2);
      g2.addColorStop(0, 'rgba(200, 55, 45, 0.14)');
      g2.addColorStop(0.5, 'rgba(200, 55, 45, 0.03)');
      g2.addColorStop(1, 'rgba(15, 16, 18, 0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, width, height);

      // Concentric optical enlarger focus rings + mathematical degree ticks
      const lensX = width * 0.5;
      const lensY = height * 0.37;
      ctx.strokeStyle = 'rgba(226, 230, 236, 0.12)';
      ctx.lineWidth = 0.8;
      [76, 118, 164].forEach((radius, idx) => {
        ctx.beginPath();
        ctx.arc(
          lensX,
          lensY,
          radius + Math.sin(t * 1.4 + idx) * 2.5,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      });

      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 + t * 0.08;
        const inner = i % 3 === 0 ? 156 : 160;
        ctx.beginPath();
        ctx.moveTo(lensX + Math.cos(a) * inner, lensY + Math.sin(a) * inner);
        ctx.lineTo(lensX + Math.cos(a) * 164, lensY + Math.sin(a) * 164);
        ctx.strokeStyle =
          i % 9 === 0
            ? 'rgba(226, 230, 236, 0.28)'
            : 'rgba(226, 230, 236, 0.09)';
        ctx.stroke();
      }

      // Vertical film alignment hairline
      ctx.strokeStyle = 'rgba(226, 230, 236, 0.08)';
      ctx.beginPath();
      ctx.moveTo(lensX, 56);
      ctx.lineTo(lensX, height - 120);
      ctx.stroke();

      // Tiny rotating aperture marker on middle ring
      const angle = t * 0.9 - Math.PI / 3;
      const mx = lensX + Math.cos(angle) * 118;
      const my = lensY + Math.sin(angle) * 118;
      ctx.fillStyle = '#C8372D';
      ctx.beginPath();
      ctx.arc(mx, my, 2.6, 0, Math.PI * 2);
      ctx.fill();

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
    audioEngine.unlock();
    triggerHaptic('medium');
    audioEngine.playMicroSound('shutter');
    onEnter();
  };

  return (
    <section
      className="relative flex flex-col justify-between h-full w-full overflow-hidden bg-[#0F1012] text-[#ECEEF0] px-7 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]"
      aria-label="定影暗房封面"
    >
      {/* Dual-track Cover Backdrop: Uploaded real image with unified darkroom scrim OR generative Canvas */}
      {coverImageUrl ? (
        <>
          <img
            src={coverImageUrl}
            alt="定影暗房封面底图"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center contrast-[1.06] brightness-[0.86] transition-opacity duration-500"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0F1012]/62 via-[#0F1012]/36 to-[#0F1012]/88"
          />
        </>
      ) : (
        <canvas
          ref={canvasRef}
          data-testid="cover-canvas"
          className="pointer-events-none absolute inset-0 w-full h-full"
        />
      )}

      {grainUrl && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45 mix-blend-overlay"
          style={{
            backgroundImage: `url(${grainUrl})`,
            backgroundRepeat: 'repeat',
            backgroundSize: '128px 128px',
          }}
        />
      )}

      {/* Top Archival Colophon Bar */}
      <header className="relative z-10 flex items-center justify-between pt-2">
        <div className="flex items-center gap-2.5 text-[#9EA4B0]">
          <IconAperture className="w-4 h-4 text-[#C8372D]" />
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
        <p className="font-archival text-[11px] tracking-[0.24em] text-[#9EA4B0] mb-5">
          ARCHIVAL MONOGRAPH · 1998 — 2021
        </p>

        <h1 className="font-prose text-[52px] leading-[1.08] font-medium tracking-[0.14em] text-[#F5F6F7] mb-3">
          定影
        </h1>

        <p className="font-editorial italic text-[20px] tracking-[0.04em] text-[#B8C0CC] mb-8">
          Unprinted Negatives of Vanishing Hours
        </p>

        <div className="w-10 h-px bg-[#C8372D] mb-6" />

        <p className="font-prose text-[14px] leading-[1.9] text-[#B9BFC9] max-w-[30ch]">
          六卷在搬迁与拆建间隙留下的未冲洗底片。指尖擦去显影雾层，滑动曝光标尺，在银盐颗粒里重新辨认六段被时间搁置的日常。
        </p>
      </div>

      {/* Bottom Action & Archive Count */}
      <div className="relative z-10 space-y-5">
        <div className="flex items-center justify-between text-[11px] font-archival text-[#8E94A0] border-t border-[#262930] pt-4">
          <span>馆藏 {totalReels} 卷 135 黑白底片</span>
          <span>
            已显影 {developedCount} / {totalReels}
          </span>
        </div>

        <button
          type="button"
          onClick={handleEnter}
          className="w-full min-h-[52px] px-6 py-3.5 bg-[#F5F6F7] text-[#14161A] hover:bg-white active:scale-[0.985] transition-all flex items-center justify-between font-prose text-[15px] tracking-[0.14em]"
        >
          <span>进入卷宗</span>
          <IconArrowRight className="w-4 h-4 text-[#C8372D]" />
        </button>
      </div>
    </section>
  );
}
