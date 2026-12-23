import React, { useEffect, useMemo, useRef } from 'react';
import type { ArtworkSceneType, ExposureMoment } from '../data/reels';
import type { VisualFilterPreset } from '../data/visualAssets';
import { getStaticGrainDataUrl } from '../utils/grainTexture';

interface SilverGelatinArtworkProps {
  scene: ArtworkSceneType;
  frameCode: string;
  filmStock?: string;
  posterGlyph?: string;
  posterMeta?: string;
  /** 双轨替换接口：传入本地导入 Blob URL 或静态路径即切换为真图并自动叠加统一质地滤镜 */
  imageUrl?: string;
  filterPreset?: VisualFilterPreset;
  alt: string;
  tone?: ExposureMoment['tone'];
  compact?: boolean;
  showFilmRebate?: boolean;
  /** 未显影状态：渲染高反差反色潜影负片 + 细微噪点，防止目录页与时间轴剧透正片 */
  latent?: boolean;
  /** 隐藏角落「未显影」小标（如时间轴已有居中锁定提示时） */
  hideLatentBadge?: boolean;
  className?: string;
}

const DEFAULT_TONE: ExposureMoment['tone'] = {
  exposure: 0,
  contrast: 1.06,
  shadowTint: '#161C24',
  highlightAlpha: 0.36,
};

const SCENE_DEFAULT_GLYPH: Record<ArtworkSceneType, { glyph: string; meta: string }> = {
  elevator: { glyph: '六·七', meta: '6.5F · 94% RH' },
  ferry: { glyph: '夜渡', meta: '31°14′N · 23:15' },
  cinema: { glyph: 'BLUE', meta: 'HALL 19 · VHS' },
  rooftop: { glyph: '九六八', meta: '968 hPa · CALM' },
  coldstorage: { glyph: '-18°', meta: '04:12 · DOCK 03' },
  pool: { glyph: '白昼', meta: '36.8°C · f/11' },
  epilogue: { glyph: '00X', meta: 'SAFELIGHT ONLY' },
};

const PHOTO_DUOTONE_OVERLAY: Record<VisualFilterPreset, string> = {
  'darkroom-silver':
    'linear-gradient(155deg, rgba(28,31,36,0.06) 0%, rgba(44,54,66,0.05) 55%, rgba(16,18,22,0.14) 100%)',
  'selenium-cool':
    'linear-gradient(160deg, rgba(28,46,66,0.10) 0%, rgba(62,90,118,0.07) 50%, rgba(14,20,28,0.16) 100%)',
  'frost-cyan':
    'linear-gradient(145deg, rgba(22,44,60,0.09) 0%, rgba(128,176,204,0.07) 50%, rgba(12,22,32,0.14) 100%)',
  'highkey-baryta':
    'linear-gradient(180deg, rgba(244,247,250,0.06) 0%, rgba(38,68,99,0.04) 100%)',
  'safelight-red':
    'linear-gradient(165deg, rgba(214,54,44,0.84) 0%, rgba(184,36,30,0.78) 55%, rgba(158,28,24,0.74) 100%)',
};

/**
 * 纯代码生成式银盐艺术 & 实验排版海报引擎（零手绘具象 SVG）
 * - 默认轨道：Canvas 2D 生成式光影/流场/干涉波纹/等压线/莫尔霜纹/高调光栅 + A24/Kinfolk 实验排版层
 * - 真图轨道：上传本地图片后无缝切换，自动叠加主题统一的双色调、静态胶片颗粒与镜头暗角滤镜
 * - 潜影轨道（latent=true）：未显影前以高反差反色负片与柔和暗部模糊呈现，杜绝提前剧透清晰正片
 */
export function SilverGelatinArtwork({
  scene,
  frameCode,
  filmStock,
  posterGlyph,
  posterMeta,
  imageUrl,
  filterPreset,
  alt,
  tone = DEFAULT_TONE,
  compact = false,
  showFilmRebate = true,
  latent = false,
  hideLatentBadge = false,
  className = '',
}: SilverGelatinArtworkProps) {
  const grainUrl = useMemo(() => getStaticGrainDataUrl(), []);
  const brightness = 1 + tone.exposure;
  const contrast = tone.contrast;
  const isHighKey = scene === 'pool';

  const resolvedPreset: VisualFilterPreset =
    filterPreset ??
    (scene === 'pool'
      ? 'highkey-baryta'
      : scene === 'coldstorage'
        ? 'frost-cyan'
        : scene === 'epilogue'
          ? 'safelight-red'
          : scene === 'ferry' || scene === 'cinema'
            ? 'selenium-cool'
            : 'darkroom-silver');

  const isSafelightRed = resolvedPreset === 'safelight-red';

  const glyphInfo = SCENE_DEFAULT_GLYPH[scene];
  const displayGlyph = posterGlyph ?? glyphInfo.glyph;
  const displayMeta = posterMeta ?? glyphInfo.meta;

  // Build single unified CSS filter on the visual stage (avoids stacked nested filters & WebView black tile bugs)
  const stageFilter = latent
    ? `invert(0.86) grayscale(1) contrast(1.38) brightness(0.74) blur(${compact ? 3.2 : 4.6}px)`
    : isSafelightRed && imageUrl
      ? `grayscale(1) brightness(${(brightness * 1.34).toFixed(2)}) contrast(${(contrast * 1.02).toFixed(2)})`
      : `brightness(${brightness.toFixed(2)}) contrast(${contrast.toFixed(2)})`;

  return (
    <div
      data-latent={latent ? 'true' : 'false'}
      className={`relative flex flex-col overflow-hidden select-none isolate ${
        isHighKey && !imageUrl && !latent ? 'bg-[#EAE7E1]' : 'bg-[#1D1B1A]'
      } ${className}`}
      role="img"
      aria-label={latent ? `${alt}（未显影潜影负片）` : alt}
    >
      {/* 35mm film rebate top strip */}
      {showFilmRebate && !compact && (
        <div className="relative z-20 shrink-0 flex items-center justify-between px-3 py-1.5 bg-[#121110] text-[#9A958D] border-b border-[#2A2825]">
          <span className="font-archival text-[9px] tracking-[0.18em] truncate pr-2">
            {filmStock ?? 'SILVER GELATIN'}
          </span>
          <span className="font-archival text-[9px] tracking-[0.16em] text-[#C8372D] shrink-0">
            {frameCode}
          </span>
        </div>
      )}

      {/* Main visual canvas / uploaded photograph container */}
      <div className="relative flex-1 min-h-0 w-full overflow-hidden isolate">
        <div
          className={`relative w-full h-full transition-[filter,transform] duration-500 ease-out ${
            latent ? 'scale-[1.07]' : 'scale-100'
          }`}
          style={{ filter: stageFilter }}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={alt}
              loading="eager"
              decoding="sync"
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover block ${
                !latent && resolvedPreset === 'highkey-baryta'
                  ? 'grayscale contrast-[1.04] brightness-[1.02]'
                  : !latent && !isSafelightRed
                    ? 'contrast-[1.04]'
                    : ''
              }`}
            />
          ) : (
            <>
              <GenerativeSceneCanvas
                scene={scene}
                tone={tone}
                compact={compact}
              />
              <ExperimentalPosterOverlay
                scene={scene}
                frameCode={frameCode}
                glyph={displayGlyph}
                meta={displayMeta}
                compact={compact}
              />
            </>
          )}
        </div>

        {/* Photographic duotone / safelight grading layers (kept outside filtered child & isolated for 60fps WebView compositing) */}
        {imageUrl && !latent && isSafelightRed && (
          <>
            {/* Translucent darkroom safelight red color stain: preserves full lifted B&W luminance & shadow legibility */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-color"
              style={{ background: PHOTO_DUOTONE_OVERLAY['safelight-red'] }}
            />
            {/* Soft localized red safelight overhead & developer-tray bounce glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-screen"
              style={{
                background:
                  'radial-gradient(ellipse at 52% 24%, rgba(232, 74, 62, 0.28) 0%, rgba(176, 36, 30, 0.08) 54%, transparent 82%), radial-gradient(ellipse at 48% 76%, rgba(214, 62, 50, 0.16) 0%, transparent 64%)',
              }}
            />
          </>
        )}

        {imageUrl && !latent && !isSafelightRed && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: PHOTO_DUOTONE_OVERLAY[resolvedPreset] }}
          />
        )}

        {/* Latent negative darkroom veil */}
        {latent && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(160deg, rgba(16,17,20,0.34) 0%, rgba(28,22,22,0.22) 55%, rgba(12,13,16,0.42) 100%)',
            }}
          />
        )}

        {/* Dynamic atmospheric light veil reacting to Exposure Timeline */}
        {!latent && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              background: isHighKey
                ? `radial-gradient(circle at 50% 35%, rgba(255,255,255,${(
                    tone.highlightAlpha * 0.38
                  ).toFixed(2)}), transparent 68%)`
                : isSafelightRed
                  ? `radial-gradient(circle at 52% 30%, rgba(242,102,90,${(
                      tone.highlightAlpha * 0.22
                    ).toFixed(2)}), transparent 68%)`
                  : `radial-gradient(circle at 68% 24%, rgba(244,246,249,${(
                      tone.highlightAlpha * 0.30
                    ).toFixed(2)}), transparent 64%)`,
            }}
          />
        )}

        {/* Static offscreen silver-halide grain overlay (zero per-frame SVG feTurbulence) */}
        {grainUrl && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 mix-blend-overlay ${
              latent
                ? 'opacity-72'
                : isHighKey
                  ? 'opacity-22'
                  : isSafelightRed
                    ? 'opacity-30'
                    : imageUrl
                      ? 'opacity-34'
                      : 'opacity-60'
            }`}
            style={{
              backgroundImage: `url(${grainUrl})`,
              backgroundRepeat: 'repeat',
              backgroundSize: '128px 128px',
            }}
          />
        )}

        {/* Optical lens vignette (zero dead-black crush on safelight-red) */}
        {!latent && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: isHighKey
                ? 'radial-gradient(ellipse at center, transparent 62%, rgba(28,44,64,0.12) 100%)'
                : isSafelightRed
                  ? 'radial-gradient(ellipse at center, transparent 64%, rgba(56,10,10,0.20) 100%)'
                  : imageUrl
                    ? 'radial-gradient(ellipse at center, transparent 58%, rgba(10,11,14,0.28) 100%)'
                    : 'radial-gradient(ellipse at center, transparent 48%, rgba(7,8,10,0.52) 100%)',
            }}
          />
        )}

        {/* Minimal archival corner stamp on undeveloped latent negatives */}
        {latent && !hideLatentBadge && (
          <div className="pointer-events-none absolute top-2 left-2 z-10 flex items-center gap-1.5 bg-[#121110]/82 border border-[#C8372D]/55 px-1.5 py-0.5">
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full bg-[#C8372D]"
            />
            <span className="font-prose text-[9.5px] leading-none tracking-[0.12em] text-[#EAE7E1]">
              未显影
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Canvas 2D 纯代码生成式艺术渲染层
 * 每个单元采用独立数学模型与动态节奏；compact 缩略图模式静态绘制一次以保持极速流畅，
 * 主画幅采用低开销 ~24fps 节流动画，严格限制 devicePixelRatio <= 2。
 */
function GenerativeSceneCanvas({
  scene,
  tone,
  compact,
}: {
  scene: ArtworkSceneType;
  tone: ExposureMoment['tone'];
  compact: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const toneRef = useRef(tone);
  toneRef.current = tone;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = compact ? 180 : 360;
    let height = compact ? 135 : 270;
    let rafId = 0;
    let lastDraw = 0;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        width = Math.round(rect.width);
        height = Math.round(rect.height);
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (timeMs: number) => {
      const t = timeMs * 0.001;
      const curTone = toneRef.current;
      const hi = Math.max(0.18, Math.min(0.95, curTone.highlightAlpha + 0.25));

      ctx.clearRect(0, 0, width, height);

      if (scene === 'elevator') {
        // 1. Monsoon Rain-Streak Flow Field + Mathematical Radial Vernier Scale
        const bg = ctx.createLinearGradient(0, 0, 0, height);
        bg.addColorStop(0, curTone.shadowTint);
        bg.addColorStop(0.55, '#1F242B');
        bg.addColorStop(1, '#0E1014');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Halftone damp micro-dot screen
        ctx.fillStyle = `rgba(218, 224, 232, ${(0.07 * hi).toFixed(3)})`;
        const step = compact ? 10 : 8;
        for (let y = 6; y < height; y += step) {
          for (let x = 6; x < width; x += step) {
            ctx.fillRect(x, y, 1, 1);
          }
        }

        // Generative slanted monsoon streak flow field
        ctx.strokeStyle = `rgba(220, 228, 238, ${(0.2 * hi).toFixed(3)})`;
        ctx.lineWidth = 0.75;
        const streakCount = compact ? 22 : 46;
        for (let i = 0; i < streakCount; i++) {
          const seed = (i * 73.13) % 1;
          const x = ((i * 37.7) % (width + 40)) - 20;
          const speed = 18 + (i % 5) * 9;
          const yOffset = ((t * speed + seed * height * 2) % (height + 80)) - 60;
          const len = 24 + (i % 4) * 18;
          ctx.beginPath();
          ctx.moveTo(x, yOffset);
          ctx.lineTo(x - 3.5, yOffset + len);
          ctx.stroke();
        }

        // Mathematical semicircular vernier optical scale (JS polar loop)
        const cx = width * 0.62;
        const cy = height * 0.56;
        const rOuter = Math.min(width, height) * 0.34;
        ctx.strokeStyle = `rgba(226, 232, 240, ${(0.42 * hi).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, rOuter, Math.PI, 0);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, rOuter * 0.76, Math.PI, 0);
        ctx.strokeStyle = 'rgba(180, 188, 200, 0.22)';
        ctx.stroke();

        for (let i = 0; i <= 28; i++) {
          const angle = Math.PI + (i / 28) * Math.PI;
          const isMajor = i % 4 === 0;
          const r1 = rOuter * (isMajor ? 0.8 : 0.9);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
          ctx.lineTo(cx + Math.cos(angle) * rOuter, cy + Math.sin(angle) * rOuter);
          ctx.strokeStyle = isMajor
            ? 'rgba(238, 241, 245, 0.68)'
            : 'rgba(180, 188, 200, 0.25)';
          ctx.lineWidth = isMajor ? 1.15 : 0.65;
          ctx.stroke();
        }

        // Needle trembling subtly between floor 6 and 7
        const needleAngle = -Math.PI * 0.24 + Math.sin(t * 1.1) * 0.025;
        ctx.strokeStyle = '#C8372D';
        ctx.lineWidth = compact ? 1.5 : 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(
          cx + Math.cos(needleAngle) * (rOuter * 0.92),
          cy + Math.sin(needleAngle) * (rOuter * 0.92)
        );
        ctx.stroke();
        ctx.fillStyle = '#ECEEF0';
        ctx.beginPath();
        ctx.arc(cx, cy, compact ? 2 : 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (scene === 'ferry') {
        // 2. Maritime Wave-Interference & Scanning Night River Fog
        const bg = ctx.createLinearGradient(0, 0, 0, height);
        bg.addColorStop(0, '#0B0F15');
        bg.addColorStop(0.46, curTone.shadowTint);
        bg.addColorStop(1, '#080B0F');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Luminous river mist plume
        const fogX = width * (0.34 + Math.sin(t * 0.35) * 0.08);
        const fog = ctx.createRadialGradient(
          fogX,
          height * 0.44,
          6,
          fogX,
          height * 0.44,
          width * 0.62
        );
        fog.addColorStop(0, `rgba(210, 224, 240, ${(0.32 * hi).toFixed(3)})`);
        fog.addColorStop(0.55, `rgba(92, 114, 140, ${(0.12 * hi).toFixed(3)})`);
        fog.addColorStop(1, 'rgba(8, 11, 15, 0)');
        ctx.fillStyle = fog;
        ctx.fillRect(0, 0, width, height);

        // Mathematical wave-interference ridge field below horizon
        const rows = compact ? 14 : 26;
        const horizonY = height * 0.48;
        for (let r = 0; r < rows; r++) {
          const p = r / rows;
          const yBase = horizonY + Math.pow(p, 1.35) * (height * 0.52);
          ctx.beginPath();
          const cols = compact ? 28 : 56;
          for (let c = 0; c <= cols; c++) {
            const x = (c / cols) * width;
            const wave =
              Math.sin(x * 0.025 + t * (0.9 + p * 0.6) + r * 0.65) *
                (1.4 + p * 3.8) +
              Math.cos(x * 0.055 - t * 0.5 + r) * (0.8 + p * 1.6);
            if (c === 0) ctx.moveTo(x, yBase + wave);
            else ctx.lineTo(x, yBase + wave);
          }
          const alpha = (0.1 + (1 - p) * 0.34) * hi;
          ctx.strokeStyle = `rgba(216, 226, 238, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 0.6 + p * 0.8;
          ctx.stroke();
        }

        // Crisp nautical horizon divider & vermilion channel buoy beacon
        ctx.strokeStyle = 'rgba(216, 226, 238, 0.25)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(width, horizonY);
        ctx.stroke();

        const blink = 0.55 + 0.45 * Math.sin(t * 2.2);
        ctx.fillStyle = `rgba(200, 55, 45, ${blink.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(width * 0.28, horizonY - 4, compact ? 2 : 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else if (scene === 'cinema') {
        // 3. Volumetric Selenium-Blue Light Dispersion + Cathode Oscilloscope
        ctx.fillStyle = '#0A0F17';
        ctx.fillRect(0, 0, width, height);

        // Angled volumetric light dispersion wedge
        const beam = ctx.createLinearGradient(width * 0.92, 0, width * 0.08, height);
        beam.addColorStop(0, `rgba(215, 234, 255, ${(0.52 * hi).toFixed(3)})`);
        beam.addColorStop(0.45, `rgba(68, 108, 152, ${(0.34 * hi).toFixed(3)})`);
        beam.addColorStop(1, 'rgba(12, 20, 32, 0.04)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(width * 0.92, height * 0.06);
        ctx.lineTo(width, height * 0.24);
        ctx.lineTo(width * 0.14, height);
        ctx.lineTo(0, height * 0.54);
        ctx.closePath();
        ctx.fill();

        // Fine CRT / VHS scanlines across upper frame
        ctx.fillStyle = 'rgba(180, 210, 245, 0.05)';
        for (let y = 0; y < height; y += 4) {
          ctx.fillRect(0, y, width, 1);
        }

        // Drifting halide bokeh dust particles
        const dustCount = compact ? 14 : 32;
        for (let i = 0; i < dustCount; i++) {
          const px = ((i * 53.7 + t * (4 + (i % 4) * 2)) % width + width) % width;
          const py =
            ((i * 29.3 + Math.sin(t * 0.8 + i) * 14) % height + height) % height;
          const r = 0.7 + (i % 3) * 0.6;
          ctx.fillStyle = `rgba(225, 239, 255, ${(0.2 + (i % 5) * 0.08) * hi})`;
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Live analog tape audio-head oscilloscope trace near bottom third
        const oscY = height * 0.74;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 4) {
          const norm = x / width;
          const env = Math.sin(norm * Math.PI);
          const amp =
            Math.sin(x * 0.06 + t * 3.1) * 6 * env +
            Math.sin(x * 0.17 - t * 5.2) * 2.5 * env;
          if (x === 0) ctx.moveTo(x, oscY + amp);
          else ctx.lineTo(x, oscY + amp);
        }
        ctx.strokeStyle = `rgba(148, 190, 232, ${(0.55 * hi).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Red frame splice registration bar
        ctx.fillStyle = '#C8372D';
        ctx.fillRect(width * 0.07, height * 0.74 - 1, compact ? 12 : 20, 2);
      } else if (scene === 'rooftop') {
        // 4. Barometric Isobar Topographic Pressure Field (968 hPa Typhoon Eye)
        const bg = ctx.createRadialGradient(
          width * 0.46,
          height * 0.48,
          8,
          width * 0.46,
          height * 0.48,
          Math.max(width, height) * 0.75
        );
        bg.addColorStop(0, `rgba(236, 240, 244, ${(0.88 * hi).toFixed(3)})`);
        bg.addColorStop(0.38, '#8E99A6');
        bg.addColorStop(1, curTone.shadowTint);
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // JS-computed concentric barometric isobar loops
        const cx = width * 0.46;
        const cy = height * 0.48;
        const rings = compact ? 8 : 14;
        for (let rIdx = 1; rIdx <= rings; rIdx++) {
          const baseR = (rIdx / rings) * Math.max(width, height) * 0.62;
          ctx.beginPath();
          const segs = 64;
          for (let s = 0; s <= segs; s++) {
            const theta = (s / segs) * Math.PI * 2;
            const wobble =
              Math.sin(theta * 3 + t * 0.45 + rIdx * 0.4) * (2.5 + rIdx * 0.55) +
              Math.cos(theta * 2 - t * 0.3) * 3.2;
            const rad = baseR + wobble;
            const px = cx + Math.cos(theta) * rad * 1.16;
            const py = cy + Math.sin(theta) * rad * 0.84;
            if (s === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          const isInnerEye = rIdx === 2;
          ctx.strokeStyle = isInnerEye
            ? 'rgba(200, 55, 45, 0.78)'
            : `rgba(20, 26, 34, ${(0.16 + (rIdx / rings) * 0.24).toFixed(3)})`;
          ctx.lineWidth = isInnerEye ? 1.25 : 0.75;
          ctx.stroke();
        }

        // Precision central crosshair inside calm eye
        ctx.strokeStyle = '#C8372D';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 10, cy);
        ctx.lineTo(cx + 10, cy);
        ctx.moveTo(cx, cy - 10);
        ctx.lineTo(cx, cy + 10);
        ctx.stroke();
      } else if (scene === 'coldstorage') {
        // 5. Sub-Zero Crystalline Moiré Interference Lattice & Bayer-Style Dither
        const bg = ctx.createLinearGradient(0, 0, width, height);
        bg.addColorStop(0, '#091018');
        bg.addColorStop(0.55, curTone.shadowTint);
        bg.addColorStop(1, '#070C12');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        // Cold sodium-vapor spotlight corner bloom
        const flare = ctx.createRadialGradient(
          width * 0.2,
          height * 0.24,
          4,
          width * 0.2,
          height * 0.24,
          width * 0.65
        );
        flare.addColorStop(0, `rgba(210, 236, 250, ${(0.48 * hi).toFixed(3)})`);
        flare.addColorStop(0.45, `rgba(88, 134, 166, ${(0.18 * hi).toFixed(3)})`);
        flare.addColorStop(1, 'rgba(7, 12, 18, 0)');
        ctx.fillStyle = flare;
        ctx.fillRect(0, 0, width, height);

        // Two counter-angled sets of fine parallel lines producing optical moiré frost shimmer
        const lines = compact ? 18 : 34;
        const drift = Math.sin(t * 0.4) * 6;
        ctx.lineWidth = 0.7;
        for (let i = -6; i < lines; i++) {
          const offset = (i / lines) * (width + height);
          ctx.strokeStyle = `rgba(192, 224, 244, ${(0.18 * hi).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(offset + drift, 0);
          ctx.lineTo(offset - height * 0.65 + drift, height);
          ctx.stroke();

          ctx.strokeStyle = `rgba(130, 178, 208, ${(0.13 * hi).toFixed(3)})`;
          ctx.beginPath();
          ctx.moveTo(offset * 1.07 - drift, 0);
          ctx.lineTo(offset * 1.07 - height * 0.56 - drift, height);
          ctx.stroke();
        }

        // Ordered dither frost band along lower edge
        const cell = compact ? 6 : 5;
        ctx.fillStyle = `rgba(222, 240, 252, ${(0.24 * hi).toFixed(3)})`;
        for (let y = Math.floor(height * 0.66); y < height; y += cell) {
          const ratio = (y - height * 0.66) / (height * 0.34);
          for (let x = 0; x < width; x += cell) {
            const bayer = (((x / cell) % 2) * 2 + ((y / cell) % 2)) / 4;
            if (ratio > bayer) {
              ctx.fillRect(x, y, 1.5, 1.5);
            }
          }
        }
      } else if (scene === 'pool') {
        // 6. High-Key Bleached Baryta Zenith Tile Grid & Sun Caustic Shimmer
        ctx.fillStyle = '#EEF1F5';
        ctx.fillRect(0, 0, width, height);

        // Blinding zenith sunlight field
        const sun = ctx.createRadialGradient(
          width * 0.55,
          height * 0.32,
          10,
          width * 0.55,
          height * 0.32,
          width * 0.78
        );
        sun.addColorStop(0, '#FFFFFF');
        sun.addColorStop(0.55, '#E4E9F0');
        sun.addColorStop(1, '#CCD5E0');
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, width, height);

        // Precision architectural ceramic tile perspective grid
        const gridStep = compact ? 14 : 18;
        ctx.strokeStyle = 'rgba(38, 68, 99, 0.14)';
        ctx.lineWidth = 0.75;
        for (let x = gridStep; x < width; x += gridStep) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
          ctx.stroke();
        }
        for (let y = gridStep; y < height; y += gridStep) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }

        // Sharp cobalt-slate architectural lane bands & T-end mark
        ctx.fillStyle = 'rgba(38, 68, 99, 0.82)';
        const laneY1 = Math.round(height * 0.34);
        const laneY2 = Math.round(height * 0.68);
        ctx.fillRect(width * 0.08, laneY1, width * 0.62, compact ? 3 : 5);
        ctx.fillRect(width * 0.08, laneY2, width * 0.62, compact ? 3 : 5);
        // Perpendicular pool lane T-stop
        ctx.fillRect(width * 0.69, laneY1 - 12, compact ? 3 : 4, 28);
        ctx.fillRect(width * 0.69, laneY2 - 12, compact ? 3 : 4, 28);

        // Subtle animated noon heat-shimmer arcs
        ctx.strokeStyle = `rgba(255, 255, 255, ${(0.72 * hi).toFixed(2)})`;
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 5; i++) {
          const r = 24 + i * 26 + Math.sin(t * 0.9 + i) * 4;
          ctx.beginPath();
          ctx.arc(width * 0.36, height * 0.5, r, -0.5, 0.9);
          ctx.stroke();
        }

        // Tiny stark vermilion depth-marker dot (2.2m)
        ctx.fillStyle = '#C8372D';
        ctx.beginPath();
        ctx.arc(width * 0.14, height * 0.51, compact ? 2.5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 7. epilogue (00X) — Darkroom Safelight Crimson Lissajous Enlarger Optics
        ctx.fillStyle = '#0D090A';
        ctx.fillRect(0, 0, width, height);

        const glow = ctx.createRadialGradient(
          width * 0.5,
          height * 0.48,
          6,
          width * 0.5,
          height * 0.48,
          width * 0.62
        );
        glow.addColorStop(0, `rgba(200, 55, 45, ${(0.42 * hi).toFixed(3)})`);
        glow.addColorStop(0.55, `rgba(128, 24, 22, ${(0.16 * hi).toFixed(3)})`);
        glow.addColorStop(1, 'rgba(13, 9, 10, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);

        // Mathematical Lissajous harmonic trace (a=3, b=4)
        const cx = width * 0.5;
        const cy = height * 0.5;
        const rx = width * 0.34;
        const ry = height * 0.32;
        const phase = t * 0.35;

        ctx.beginPath();
        const steps = 220;
        for (let i = 0; i <= steps; i++) {
          const u = (i / steps) * Math.PI * 2;
          const x = cx + Math.sin(3 * u + phase) * rx;
          const y = cy + Math.sin(4 * u) * ry;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(229, 77, 66, ${(0.68 * hi).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Concentric darkroom enlarger calibration circle
        ctx.strokeStyle = 'rgba(236, 238, 240, 0.16)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(width, height) * 0.38, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    syncSize();
    draw(0);

    // Thumbnails stay static after initial draw to keep scrolling & headless rendering effortless
    if (!compact && !prefersReduced) {
      const loop = (now: number) => {
        if (now - lastDraw >= 42) {
          lastDraw = now;
          draw(now);
        }
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    const onResize = () => {
      syncSize();
      draw(performance.now());
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [scene, compact, tone]);

  return (
    <canvas
      ref={canvasRef}
      data-testid={`generative-canvas-${scene}`}
      className="w-full h-full block"
    />
  );
}

/**
 * 实验性纯排版海报覆盖层（裁切超大衬线字、竖排索引、精密标尺、涂黑封条）
 * 与下方生成式 Canvas 形成独一无二的杂志/画册级视觉构图。
 */
function ExperimentalPosterOverlay({
  scene,
  frameCode,
  glyph,
  meta,
  compact,
}: {
  scene: ArtworkSceneType;
  frameCode: string;
  glyph: string;
  meta: string;
  compact: boolean;
}) {
  const isHighKey = scene === 'pool';

  if (compact) {
    return (
      <div className="pointer-events-none absolute inset-0 p-2 flex flex-col justify-between">
        <span
          className={`font-archival text-[8px] tracking-[0.14em] ${
            isHighKey ? 'text-[#264463]' : 'text-[#C8372D]'
          }`}
        >
          {frameCode}
        </span>
        <span
          className={`font-prose text-[18px] leading-none font-medium tracking-[0.06em] self-end ${
            isHighKey ? 'text-[#14161A]/85' : 'text-[#F5F6F7]/85'
          }`}
        >
          {glyph}
        </span>
      </div>
    );
  }

  // Distinct editorial poster layouts per scene (zero uniform templates)
  if (scene === 'pool') {
    return (
      <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <span className="font-archival text-[9.5px] tracking-[0.18em] text-[#264463] border-b border-[#264463]/40 pb-1">
            {meta}
          </span>
          <span className="font-archival text-[9.5px] tracking-[0.18em] text-[#14161A]/75">
            HIGH-KEY · {frameCode}
          </span>
        </div>

        <div className="flex items-end justify-between">
          <div className="space-y-1">
            <span className="block w-8 h-[2px] bg-[#C8372D]" />
            <span className="block font-archival text-[9px] tracking-[0.16em] text-[#264463]">
              DEPTH 2.20 M · DRY
            </span>
          </div>
          <span className="font-prose text-[52px] leading-[0.88] font-medium tracking-[0.04em] text-[#14161A] translate-y-1">
            {glyph}
          </span>
        </div>
      </div>
    );
  }

  if (scene === 'ferry') {
    return (
      <div className="pointer-events-none absolute inset-0 p-4 flex justify-between">
        <div className="flex flex-col justify-between">
          <div>
            <span className="block font-archival text-[9.5px] tracking-[0.2em] text-[#DCE4EE]/80">
              {meta}
            </span>
            <span className="block w-12 h-px bg-[#C8372D] mt-1.5" />
          </div>
          <span className="font-editorial italic text-[13px] tracking-[0.08em] text-[#BAC6D4]">
            Pier 03 · Nocturne Crossing
          </span>
        </div>

        <div className="flex flex-col items-end justify-between">
          <span
            className="font-prose text-[34px] leading-[1.08] font-medium text-[#F5F6F7]/92 tracking-[0.14em]"
            style={{ writingMode: 'vertical-rl' }}
          >
            {glyph}
          </span>
          <span className="font-archival text-[9px] tracking-[0.16em] text-[#8E9AA8]">
            {frameCode}
          </span>
        </div>
      </div>
    );
  }

  if (scene === 'cinema') {
    return (
      <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="font-archival text-[9.5px] tracking-[0.2em] text-[#A8C4E0]">
            {meta}
          </span>
          <span className="w-10 h-2.5 bg-[#0A0C10] border border-[#3B5B7D]/60" />
        </div>

        <div className="flex items-end justify-between">
          <span className="font-editorial italic text-[54px] leading-[0.82] text-[#E6F0FA]/90 tracking-[0.04em]">
            BLUE
          </span>
          <span className="font-prose text-[13px] tracking-[0.22em] text-[#B8CCE0] pb-1">
            散场信号
          </span>
        </div>
      </div>
    );
  }

  if (scene === 'rooftop') {
    return (
      <div className="pointer-events-none absolute inset-0 p-4 flex justify-between">
        <div className="flex flex-col justify-between">
          <span className="font-archival text-[9.5px] tracking-[0.18em] text-[#14161A] bg-[#F5F6F7]/85 px-1.5 py-0.5 self-start">
            {meta}
          </span>
          <span className="font-archival text-[9px] tracking-[0.18em] text-[#ECEEF0]/85">
            EYE APERTURE · 14 MIN
          </span>
        </div>

        <span
          className="font-prose text-[26px] leading-none font-medium tracking-[0.18em] text-[#14161A]/90 self-center"
          style={{ writingMode: 'vertical-rl' }}
        >
          {glyph}
        </span>
      </div>
    );
  }

  if (scene === 'coldstorage') {
    return (
      <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <div className="border-l border-t border-[#9AC2DE]/60 w-5 h-5" />
          <span className="font-archival text-[44px] leading-[0.86] font-medium tracking-[-0.04em] text-[#E8F4FC]">
            {glyph}
          </span>
        </div>

        <div className="flex items-end justify-between">
          <div>
            <span className="block font-archival text-[9.5px] tracking-[0.2em] text-[#9AC2DE]">
              {meta}
            </span>
            <span className="block font-prose text-[12px] tracking-[0.16em] text-[#DCE8F2]/85 mt-0.5">
              零下寒雾 · 三号月台
            </span>
          </div>
          <div className="border-r border-b border-[#C8372D]/80 w-5 h-5" />
        </div>
      </div>
    );
  }

  if (scene === 'epilogue') {
    return (
      <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="font-archival text-[9.5px] tracking-[0.22em] text-[#E54D42]">
            {meta}
          </span>
          <span className="font-archival text-[9px] tracking-[0.16em] text-[#ECEEF0]/70 border border-[#C8372D]/60 px-1.5 py-0.5">
            SEALED
          </span>
        </div>

        <div className="flex items-end justify-between">
          <div className="space-y-1.5">
            <span className="block w-24 h-2 bg-[#14161A] border border-[#C8372D]/40" />
            <span className="block w-16 h-2 bg-[#14161A] border border-[#C8372D]/40" />
          </div>
          <span className="font-archival text-[44px] leading-[0.85] text-[#F5F6F7]/92 tracking-[0.08em]">
            {glyph}
          </span>
        </div>
      </div>
    );
  }

  // Default: elevator (reel-01)
  return (
    <div className="pointer-events-none absolute inset-0 p-4 flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <span className="font-archival text-[9.5px] tracking-[0.18em] text-[#B8C0CC]">
          {meta}
        </span>
        <span
          className="font-prose text-[13px] tracking-[0.24em] text-[#DCE1E8]/80"
          style={{ writingMode: 'vertical-rl' }}
        >
          六层半
        </span>
      </div>

      <div className="flex items-end justify-between">
        <span className="font-editorial text-[46px] leading-[0.86] text-[#F5F6F7]/92 tracking-[0.02em]">
          {glyph}
        </span>
        <span className="font-archival text-[9px] tracking-[0.16em] text-[#C8372D]">
          MONSOON · {frameCode}
        </span>
      </div>
    </div>
  );
}
