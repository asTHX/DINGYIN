import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ArchivalReel, ExposureMoment } from '../data/reels';
import {
  DEVELOP_COMPLETION_THRESHOLD,
  computeDevelopProgress,
  isDevelopThresholdMet,
} from '../utils/archiveLogic';
import { audioEngine } from '../utils/audioEngine';
import { triggerHaptic } from '../utils/haptics';
import { SilverGelatinArtwork } from './SilverGelatinArtwork';

interface DarkroomWipeCanvasProps {
  reel: ArchivalReel;
  resolvedImageUrl?: string;
  tone: ExposureMoment['tone'];
  isDeveloped: boolean;
  fullBleed?: boolean;
  onDeveloped: () => void;
  onReDip?: () => void;
}

const GRID_COLS = 16;
const GRID_ROWS = 12;

/**
 * 专属触控微交互 #1：暗房羽化擦拭显影画布
 * - 柔软多段羽化湿纸笔刷 + 连续轨迹插值，擦拭时触发柔和湿纸摩擦拟音
 * - 擦拭覆盖面积达到 60% 时自动定影完成：残余雾层平滑淡出、对比度微升并带柔和光晕反馈
 */
export function DarkroomWipeCanvas({
  reel,
  resolvedImageUrl,
  tone,
  isDeveloped,
  fullBleed = false,
  onDeveloped,
  onReDip,
}: DarkroomWipeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const clearedCellsRef = useRef<Set<number>>(new Set());
  const lastHapticMilestoneRef = useRef(0);
  const completedRef = useRef(isDeveloped);
  const settleTimerRef = useRef<number | null>(null);

  const [progress, setProgress] = useState(isDeveloped ? 1 : 0);
  const [veilFadingOut, setVeilFadingOut] = useState(false);
  const [justSettled, setJustSettled] = useState(false);

  useEffect(() => {
    completedRef.current = isDeveloped;
    if (isDeveloped) {
      setProgress(1);
    } else {
      clearedCellsRef.current.clear();
      lastHapticMilestoneRef.current = 0;
      lastPointRef.current = null;
      setVeilFadingOut(false);
      setJustSettled(false);
      setProgress(0);
    }
  }, [isDeveloped, reel.id]);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  const initVeil = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || isDeveloped) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(240, Math.round(rect.width));
    const height = Math.max(180, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'source-over';

    // Darkroom liquid bath base tone
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#141518');
    grad.addColorStop(0.5, '#1B1D21');
    grad.addColorStop(1, '#101114');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Delicate silver-halide halftone grid marks on unexposed paper
    ctx.fillStyle = 'rgba(232, 228, 220, 0.08)';
    for (let y = 10; y < height; y += 12) {
      for (let x = 10; x < width; x += 12) {
        ctx.fillRect(x, y, 1.2, 1.2);
      }
    }

    // Subtle safelight red optical viewfinder registration corners
    ctx.strokeStyle = 'rgba(200, 55, 45, 0.58)';
    ctx.lineWidth = 1;
    const m = 16;
    const len = 13;
    ctx.beginPath();
    ctx.moveTo(m, m + len);
    ctx.lineTo(m, m);
    ctx.lineTo(m + len, m);
    ctx.moveTo(width - m - len, m);
    ctx.lineTo(width - m, m);
    ctx.lineTo(width - m, m + len);
    ctx.moveTo(m, height - m - len);
    ctx.lineTo(m, height - m);
    ctx.lineTo(m + len, height - m);
    ctx.moveTo(width - m - len, height - m);
    ctx.lineTo(width - m, height - m);
    ctx.lineTo(width - m, height - m - len);
    ctx.stroke();

    // Fine crosshair in center
    ctx.strokeStyle = 'rgba(236, 234, 228, 0.24)';
    ctx.beginPath();
    ctx.moveTo(width / 2 - 14, height / 2);
    ctx.lineTo(width / 2 + 14, height / 2);
    ctx.moveTo(width / 2, height / 2 - 14);
    ctx.lineTo(width / 2, height / 2 + 14);
    ctx.stroke();
  }, [isDeveloped]);

  useEffect(() => {
    initVeil();
    const handleResize = () => {
      if (!completedRef.current && clearedCellsRef.current.size === 0) {
        initVeil();
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [initVeil]);

  const finishDevelop = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setProgress(1);
    setVeilFadingOut(true);
    setJustSettled(true);
    triggerHaptic('medium');
    audioEngine.playMicroSound('develop');
    onDeveloped();

    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      setVeilFadingOut(false);
      setJustSettled(false);
    }, 760);
  }, [onDeveloped]);

  const stampFeatheredDab = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    rect: DOMRect
  ) => {
    const brushRadius = 44;
    const radial = ctx.createRadialGradient(x, y, 2, x, y, brushRadius);
    radial.addColorStop(0, 'rgba(0,0,0,0.96)');
    radial.addColorStop(0.45, 'rgba(0,0,0,0.78)');
    radial.addColorStop(0.78, 'rgba(0,0,0,0.34)');
    radial.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = radial;
    ctx.beginPath();
    ctx.arc(x, y, brushRadius, 0, Math.PI * 2);
    ctx.fill();

    // Spatial cell coverage tracker (tracks core effective radius ~32px for honest 60% coverage)
    const effectiveR = brushRadius * 0.72;
    const colRadius = Math.max(1, Math.round((effectiveR / rect.width) * GRID_COLS));
    const rowRadius = Math.max(1, Math.round((effectiveR / rect.height) * GRID_ROWS));
    const centerCol = Math.floor((x / rect.width) * GRID_COLS);
    const centerRow = Math.floor((y / rect.height) * GRID_ROWS);

    for (let r = centerRow - rowRadius; r <= centerRow + rowRadius; r++) {
      for (let c = centerCol - colRadius; c <= centerCol + colRadius; c++) {
        if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) {
          const dx = (c - centerCol) / Math.max(1, colRadius);
          const dy = (r - centerRow) / Math.max(1, rowRadius);
          if (dx * dx + dy * dy <= 1.15) {
            clearedCellsRef.current.add(r * GRID_COLS + c);
          }
        }
      }
    }
  };

  const eraseAt = useCallback(
    (clientX: number, clientY: number) => {
      if (completedRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'destination-out';

      const prev = lastPointRef.current;
      if (prev) {
        const dist = Math.hypot(x - prev.x, y - prev.y);
        const steps = Math.max(1, Math.ceil(dist / 10));
        for (let s = 1; s <= steps; s++) {
          const ix = prev.x + ((x - prev.x) * s) / steps;
          const iy = prev.y + ((y - prev.y) * s) / steps;
          stampFeatheredDab(ctx, ix, iy, rect);
        }
        if (dist > 3) {
          audioEngine.playWipeFriction(dist);
        }
      } else {
        stampFeatheredDab(ctx, x, y, rect);
        audioEngine.playWipeFriction(10);
      }
      lastPointRef.current = { x, y };

      const nextProgress = computeDevelopProgress(
        clearedCellsRef.current.size,
        GRID_COLS * GRID_ROWS
      );
      setProgress(nextProgress);

      const milestone = Math.floor(
        (nextProgress / DEVELOP_COMPLETION_THRESHOLD) * 5
      );
      if (milestone > lastHapticMilestoneRef.current) {
        lastHapticMilestoneRef.current = milestone;
        triggerHaptic('tick');
      }

      if (isDevelopThresholdMet(nextProgress)) {
        finishDevelop();
      }
    },
    [finishDevelop]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (completedRef.current) return;
    drawingRef.current = true;
    lastPointRef.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);
    eraseAt(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || completedRef.current) return;
    eraseAt(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  // True 0..100% progress mapped cleanly to the 60% auto-fixation threshold
  const pctDisplay = isDeveloped
    ? 100
    : Math.min(99, Math.round((progress / DEVELOP_COMPLETION_THRESHOLD) * 100));
  const isSecret = Boolean(reel.isSecret);

  const settledTone: ExposureMoment['tone'] = justSettled
    ? {
        ...tone,
        contrast: tone.contrast + 0.08,
        exposure: tone.exposure + 0.05,
      }
    : tone;

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        data-testid="darkroom-plate"
        data-developed={isDeveloped ? 'true' : 'false'}
        className={`relative aspect-[4/3] overflow-hidden bg-[#0F1012] ${
          fullBleed
            ? '-mx-5 border-y border-[#252830]'
            : 'w-full border border-[#252830]'
        }`}
      >
        <SilverGelatinArtwork
          scene={reel.artworkType}
          frameCode={reel.frameCode}
          filmStock={reel.filmStock}
          posterGlyph={reel.posterGlyph}
          posterMeta={reel.posterMeta}
          imageUrl={resolvedImageUrl ?? reel.imageUrl}
          alt={`${reel.title} 银盐底片影像`}
          tone={settledTone}
          showFilmRebate={false}
          className="w-full h-full"
        />

        {/* Soft feathered darkroom developer veil (smoothly fades out upon 60% fixation) */}
        {(!isDeveloped || veilFadingOut) && (
          <canvas
            ref={canvasRef}
            data-testid="darkroom-wipe-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`absolute inset-0 w-full h-full touch-none cursor-crosshair transition-opacity duration-[520ms] ease-out ${
              veilFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
            aria-label="在底片区域滑动擦拭以完成暗房显影"
          />
        )}

        {/* Instructional hint over untouched bath */}
        {!isDeveloped && progress < 0.06 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
            <span className="font-archival text-[10px] tracking-[0.22em] text-[#C8372D] mb-2">
              {reel.frameCode} · LATENT IMAGE
            </span>
            <p className="font-prose text-sm tracking-[0.12em] text-[#ECEEF0]">
              指尖轻擦相纸表面，唤醒潜影
            </p>
            <span className="font-archival text-[9.5px] tracking-[0.14em] text-[#9A958D] mt-2">
              显影过半（60%）即自动定影
            </span>
          </div>
        )}

        {/* Luminous soft settling glow when reaching 60% fixation */}
        {justSettled && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 animate-develop-settle-glow"
            style={{
              background:
                'radial-gradient(ellipse at 50% 45%, rgba(244, 240, 232, 0.34) 0%, rgba(200, 55, 45, 0.16) 52%, transparent 85%)',
            }}
          />
        )}
      </div>

      {/* Archival Status, Progress Hairline & Accessible Controls Bar */}
      <div className="space-y-1.5">
        {!isDeveloped && (
          <div
            aria-hidden="true"
            className={`h-[1.5px] w-full overflow-hidden ${
              isSecret ? 'bg-[#2E2528]' : 'bg-[#CDC8BE]'
            }`}
          >
            <div
              className="h-full bg-[#C8372D] transition-transform duration-150 ease-out origin-left"
              style={{ transform: `scaleX(${(pctDisplay / 100).toFixed(3)})` }}
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-0.5">
          <div
            className={`flex items-center gap-2 font-archival text-[11px] ${
              isSecret ? 'text-[#A09699]' : 'text-[#5A5750]'
            }`}
          >
            <span>
              {isDeveloped ? '定影完成 · 100%' : `显影浸润 ${pctDisplay}%`}
            </span>
            <span aria-hidden="true">·</span>
            <span>{reel.exposureSpec}</span>
          </div>

          {!isDeveloped ? (
            <button
              type="button"
              onClick={finishDevelop}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-prose border active:scale-[0.98] transition-all whitespace-nowrap shrink-0 ${
                isSecret
                  ? 'text-[#ECEEF0] border-[#ECEEF0]/35 hover:border-[#F5F6F7]'
                  : 'text-[#1A1917] border-[#1A1917]/25 hover:border-[#1A1917]'
              }`}
            >
              完全显影
            </button>
          ) : (
            onReDip && (
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  audioEngine.playMicroSound('tap');
                  onReDip();
                }}
                className={`min-h-[36px] px-2.5 py-1 text-[11px] font-prose transition-colors whitespace-nowrap shrink-0 ${
                  isSecret
                    ? 'text-[#A09699] hover:text-white'
                    : 'text-[#5A5750] hover:text-[#1A1917]'
                }`}
              >
                重新显影
              </button>
            )
          )}
        </div>
      </div>

      {/* Hidden Caption Unlocked Upon Development */}
      {isDeveloped ? (
        <div
          className={`pt-2.5 pb-1 border-t animate-stage-enter ${
            isSecret ? 'border-[#2E2528]' : 'border-[#CDC8BE]'
          }`}
        >
          <p
            className={`font-prose text-xs leading-relaxed ${
              isSecret ? 'text-[#DFDFE2]' : 'text-[#2F2D29]'
            }`}
          >
            {reel.hiddenCaption}
          </p>
        </div>
      ) : (
        <div
          className={`pt-2.5 pb-1 border-t ${
            isSecret ? 'border-[#2E2528]/70' : 'border-[#CDC8BE]/70'
          }`}
        >
          <p
            className={`font-prose text-xs ${
              isSecret ? 'text-[#8B8285]' : 'text-[#78746C]'
            }`}
          >
            擦拭显影至 60% 即自动定影，并显露底片袋背面的手写附签。
          </p>
        </div>
      )}
    </div>
  );
}
