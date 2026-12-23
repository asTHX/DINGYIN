import React, { useCallback, useRef } from 'react';
import { audioEngine } from '../utils/audioEngine';
import { triggerHaptic } from '../utils/haptics';

interface OpticalExposureDialProps {
  value: number;
  minLabel: string;
  midLabel: string;
  maxLabel: string;
  evText: string;
  disabled?: boolean;
  darkTheme?: boolean;
  onChange: (nextVal: number) => void;
}

const TOTAL_TICKS = 40; // 40 precision optical detents across 0..100
const TICK_SPACING_PX = 9;

/**
 * Halide 风格精密光学曝光刻度拨轮：
 * - 支持手指/鼠标左右连续平滑拖动、滚轮微调与键盘方向键
 * - 中央固定朱砂红光学游标，每越过一个精密刻度线即触发清脆 tick 拟音与微震动
 */
export function OpticalExposureDial({
  value,
  minLabel,
  midLabel,
  maxLabel,
  evText,
  disabled = false,
  darkTheme = false,
  onChange,
}: OpticalExposureDialProps) {
  const draggingRef = useRef(false);
  const startXRef = useRef(0);
  const startValRef = useRef(value);
  const lastTickIndexRef = useRef(Math.round((value / 100) * TOTAL_TICKS));

  const commitValue = useCallback(
    (raw: number) => {
      if (disabled) return;
      const clamped = Math.max(0, Math.min(100, Math.round(raw)));
      const tickIndex = Math.round((clamped / 100) * TOTAL_TICKS);
      if (tickIndex !== lastTickIndexRef.current) {
        lastTickIndexRef.current = tickIndex;
        triggerHaptic('tick');
        audioEngine.playMicroSound('tick');
      }
      onChange(clamped);
    },
    [disabled, onChange]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    draggingRef.current = true;
    startXRef.current = e.clientX;
    startValRef.current = value;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || disabled) return;
    const dx = e.clientX - startXRef.current;
    // Natural dial feel: dragging left pulls ruler left (increases EV); dragging right decreases EV
    const trackSpanPx = TOTAL_TICKS * TICK_SPACING_PX;
    const deltaVal = (-dx / trackSpanPx) * 100;
    commitValue(startValRef.current + deltaVal);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // pointer already released
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      commitValue(value + 5);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      commitValue(value - 5);
    } else if (e.key === 'Home') {
      e.preventDefault();
      commitValue(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      commitValue(100);
    }
  };

  // Shift ruler smoothly so current value aligns cleanly under the fixed central vermilion needle
  const trackSpanPx = TOTAL_TICKS * TICK_SPACING_PX;
  const offsetPx = ((50 - value) / 100) * trackSpanPx;

  return (
    <div
      className={`select-none transition-opacity duration-300 ${
        disabled ? 'opacity-45' : 'opacity-100'
      }`}
    >
      {/* Interactive draggable optical ruler viewport */}
      <div
        id="exposure-scrubber"
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label="精密光学曝光刻度尺，左右拖动连续调节光影曝光"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
        aria-valuetext={evText}
        aria-disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        className={`relative h-[54px] w-full overflow-hidden touch-none border-y focus:outline-none focus-visible:ring-1 focus-visible:ring-[#C8372D] ${
          disabled ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
        } ${
          darkTheme
            ? 'border-[#33292C] bg-[#140F11]'
            : 'border-[#C6C0B5] bg-[#EAE7E1]'
        }`}
      >
        {/* Soft left/right optical falloff masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-10 z-10"
          style={{
            background: darkTheme
              ? 'linear-gradient(90deg, #140F11 0%, transparent 100%)'
              : 'linear-gradient(90deg, #EAE7E1 0%, transparent 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-10 z-10"
          style={{
            background: darkTheme
              ? 'linear-gradient(270deg, #140F11 0%, transparent 100%)'
              : 'linear-gradient(270deg, #EAE7E1 0%, transparent 100%)',
          }}
        />

        {/* Moving optical precision ruler ticks */}
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div
            className="flex items-end h-[30px] will-change-transform"
            style={{
              transform: `translate3d(${offsetPx.toFixed(1)}px, 0, 0)`,
            }}
          >
            {Array.from({ length: TOTAL_TICKS + 1 }).map((_, idx) => {
              const isEndpoint = idx === 0 || idx === TOTAL_TICKS;
              const isCenter = idx === TOTAL_TICKS / 2;
              const isMajor = idx % 10 === 0;
              const isMedium = idx % 5 === 0;
              return (
                <div
                  key={idx}
                  className="flex flex-col items-center justify-end shrink-0"
                  style={{ width: `${TICK_SPACING_PX}px` }}
                >
                  <span
                    className={`block ${
                      isCenter
                        ? 'w-[1.5px] h-[22px] bg-[#C8372D]'
                        : isEndpoint || isMajor
                          ? `w-[1.2px] h-[18px] ${
                              darkTheme ? 'bg-[#ECEEF0]/85' : 'bg-[#1A1917]/80'
                            }`
                          : isMedium
                            ? `w-px h-[12px] ${
                                darkTheme ? 'bg-[#A09699]/65' : 'bg-[#5A5750]/65'
                              }`
                            : `w-px h-[7px] ${
                                darkTheme ? 'bg-[#7A7074]/45' : 'bg-[#78746C]/45'
                              }`
                    }`}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Fixed central optical vermilion hairline cursor & triangular index */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center"
        >
          <span className="w-0 h-0 border-l-[4px] border-r-[4px] border-t-[5px] border-l-transparent border-r-transparent border-t-[#C8372D]" />
          <span className="w-[1.5px] flex-1 bg-[#C8372D]/90" />
        </div>
      </div>

      {/* Quick snap calibration markers along bottom edge */}
      <div className="flex items-center justify-between pt-2 font-archival text-[10px]">
        {[
          { label: minLabel, target: 8 },
          { label: midLabel, target: 50 },
          { label: maxLabel, target: 92 },
        ].map((stop) => (
          <button
            key={stop.label}
            type="button"
            disabled={disabled}
            onClick={() => commitValue(stop.target)}
            className={`min-h-[30px] px-1.5 transition-colors ${
              disabled
                ? 'cursor-not-allowed text-[#78746C]'
                : darkTheme
                  ? 'text-[#A09699] hover:text-[#F5F6F7]'
                  : 'text-[#5A5750] hover:text-[#1A1917]'
            }`}
          >
            {stop.label}
          </button>
        ))}
      </div>
    </div>
  );
}
