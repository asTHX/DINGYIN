import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { ArchivalReel, ExposureMoment } from '../data/reels';
import {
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
  onDeveloped: () => void;
  onReDip?: () => void;
}

const GRID_COLS = 14;
const GRID_ROWS = 10;

/**
 * 专属触控微交互 #1：暗房擦拭显影画布
 * 指尖轻擦显影雾层（Canvas 2D destination-out），超过 52% 后自动定影显影并解锁暗房附签。
 */
export function DarkroomWipeCanvas({
  reel,
  resolvedImageUrl,
  tone,
  isDeveloped,
  onDeveloped,
  onReDip,
}: DarkroomWipeCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const clearedCellsRef = useRef<Set<number>>(new Set());
  const lastHapticMilestoneRef = useRef(0);
  const completedRef = useRef(isDeveloped);

  const [progress, setProgress] = useState(isDeveloped ? 1 : 0);
  const [showFlash, setShowFlash] = useState(false);

  useEffect(() => {
    completedRef.current = isDeveloped;
    if (isDeveloped) {
      setProgress(1);
    } else {
      clearedCellsRef.current.clear();
      lastHapticMilestoneRef.current = 0;
      setProgress(0);
    }
  }, [isDeveloped, reel.id]);

  // Paint initial frosted darkroom developer veil onto canvas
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
    grad.addColorStop(0, '#14161A');
    grad.addColorStop(0.5, '#1B1E24');
    grad.addColorStop(1, '#0F1114');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Delicate silver-halide halftone grid marks on unexposed paper
    ctx.fillStyle = 'rgba(220, 226, 234, 0.08)';
    for (let y = 10; y < height; y += 12) {
      for (let x = 10; x < width; x += 12) {
        ctx.fillRect(x, y, 1.2, 1.2);
      }
    }

    // Subtle safelight red framing registration marks
    ctx.strokeStyle = 'rgba(200, 55, 45, 0.55)';
    ctx.lineWidth = 1;
    const m = 16;
    const len = 12;
    // Four optical viewfinder corners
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
    ctx.strokeStyle = 'rgba(236, 238, 240, 0.22)';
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
    setShowFlash(true);
    triggerHaptic('medium');
    audioEngine.playMicroSound('develop');
    onDeveloped();
    window.setTimeout(() => setShowFlash(false), 660);
  }, [onDeveloped]);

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

      const brushRadius = 34;
      const radial = ctx.createRadialGradient(x, y, 4, x, y, brushRadius);
      radial.addColorStop(0, 'rgba(0,0,0,0.95)');
      radial.addColorStop(0.65, 'rgba(0,0,0,0.65)');
      radial.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.fillStyle = radial;
      ctx.beginPath();
      ctx.arc(x, y, brushRadius, 0, Math.PI * 2);
      ctx.fill();

      // Lightweight spatial cell coverage tracker
      const colRadius = Math.max(1, Math.round((brushRadius / rect.width) * GRID_COLS));
      const rowRadius = Math.max(1, Math.round((brushRadius / rect.height) * GRID_ROWS));
      const centerCol = Math.floor((x / rect.width) * GRID_COLS);
      const centerRow = Math.floor((y / rect.height) * GRID_ROWS);

      for (let r = centerRow - rowRadius; r <= centerRow + rowRadius; r++) {
        for (let c = centerCol - colRadius; c <= centerCol + colRadius; c++) {
          if (r >= 0 && r < GRID_ROWS && c >= 0 && c < GRID_COLS) {
            clearedCellsRef.current.add(r * GRID_COLS + c);
          }
        }
      }

      const nextProgress = computeDevelopProgress(
        clearedCellsRef.current.size,
        GRID_COLS * GRID_ROWS
      );
      setProgress(nextProgress);

      const milestone = Math.floor(nextProgress * 5);
      if (milestone > lastHapticMilestoneRef.current) {
        lastHapticMilestoneRef.current = milestone;
        triggerHaptic('tick');
        audioEngine.playMicroSound('tick');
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
    e.currentTarget.setPointerCapture(e.pointerId);
    eraseAt(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || completedRef.current) return;
    eraseAt(e.clientX, e.clientY);
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
  };

  const pctDisplay = Math.min(100, Math.round((progress / 0.52) * 100));
  const isSecret = Boolean(reel.isSecret);

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        data-testid="darkroom-plate"
        data-developed={isDeveloped ? 'true' : 'false'}
        className="relative w-full aspect-[4/3] overflow-hidden border border-[#252830] bg-[#0F1012]"
      >
        <SilverGelatinArtwork
          scene={reel.artworkType}
          frameCode={reel.frameCode}
          filmStock={reel.filmStock}
          posterGlyph={reel.posterGlyph}
          posterMeta={reel.posterMeta}
          imageUrl={resolvedImageUrl ?? reel.imageUrl}
          alt={`${reel.title} 银盐底片影像`}
          tone={tone}
          showFilmRebate={false}
          className="w-full h-full"
        />

        {/* Frosted Darkroom Developer Overlay Canvas */}
        {!isDeveloped && (
          <canvas
            ref={canvasRef}
            data-testid="darkroom-wipe-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="absolute inset-0 w-full h-full touch-none cursor-crosshair"
            aria-label="在底片区域滑动擦拭以完成暗房显影"
          />
        )}

        {/* Instructional hint over untouched bath */}
        {!isDeveloped && progress < 0.08 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
            <span className="font-archival text-[10px] tracking-[0.22em] text-[#C8372D] mb-2">
              {reel.frameCode} · LATENT IMAGE
            </span>
            <p className="font-prose text-sm tracking-[0.12em] text-[#ECEEF0]">
              指尖轻擦相纸表面，唤醒潜影
            </p>
          </div>
        )}

        {/* Restrained Darkroom Safelight Flash on Development Completion */}
        {showFlash && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[#C8372D] animate-safelight-flash"
          />
        )}
      </div>

      {/* Archival Status & Accessible Controls Bar */}
      <div className="flex items-center justify-between gap-3 pt-0.5">
        <div
          className={`flex items-center gap-2 font-archival text-[11px] ${
            isSecret ? 'text-[#A09699]' : 'text-[#5C616B]'
          }`}
        >
          <span>{isDeveloped ? '已定影显影' : `显影液浸润 ${pctDisplay}%`}</span>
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
                : 'text-[#14161A] border-[#14161A]/25 hover:border-[#14161A]'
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
                  : 'text-[#5C616B] hover:text-[#14161A]'
              }`}
            >
              重新显影
            </button>
          )
        )}
      </div>

      {/* Hidden Caption Unlocked Upon Development */}
      {isDeveloped ? (
        <div
          className={`pt-2.5 pb-1 border-t animate-stage-enter ${
            isSecret ? 'border-[#2E2528]' : 'border-[#D5D8DF]'
          }`}
        >
          <p
            className={`font-prose text-xs leading-relaxed ${
              isSecret ? 'text-[#DFDFE2]' : 'text-[#2F343D]'
            }`}
          >
            {reel.hiddenCaption}
          </p>
        </div>
      ) : (
        <div
          className={`pt-2.5 pb-1 border-t ${
            isSecret ? 'border-[#2E2528]/70' : 'border-[#D5D8DF]/70'
          }`}
        >
          <p
            className={`font-prose text-xs ${
              isSecret ? 'text-[#8B8285]' : 'text-[#7A808B]'
            }`}
          >
            完成显影后，将显示底片袋背面的手写附签。
          </p>
        </div>
      )}
    </div>
  );
}
