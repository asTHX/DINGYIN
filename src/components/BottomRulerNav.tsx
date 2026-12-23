import React from 'react';
import type { AppScreen } from '../utils/archiveLogic';
import { audioEngine } from '../utils/audioEngine';
import { triggerHaptic } from '../utils/haptics';
import {
  IconArchiveStub,
  IconContactSheet,
  IconSoundMuted,
  IconSoundWave,
} from './Icons';

interface BottomRulerNavProps {
  activeScreen: AppScreen;
  savedCount: number;
  isAudioPlaying: boolean;
  isAudioMuted: boolean;
  hidden?: boolean;
  onNavigateIndex: () => void;
  onNavigateArchive: () => void;
  onOpenAudioSheet: () => void;
}

/**
 * 定制化艺术导航：35mm 胶片标尺底部索引条
 * 顶部嵌入动态阻尼游标与光学刻度；进入文章详情页时平滑向下隐退，保持沉浸阅读与底部 NEXT ROLL 呼吸感。
 */
export function BottomRulerNav({
  activeScreen,
  savedCount,
  isAudioPlaying,
  isAudioMuted,
  hidden = false,
  onNavigateIndex,
  onNavigateArchive,
  onOpenAudioSheet,
}: BottomRulerNavProps) {
  const isIndexActive = activeScreen === 'index' || activeScreen === 'specimen';
  const isArchiveActive = activeScreen === 'archive';
  const activeColIndex = isArchiveActive ? 1 : 0;

  return (
    <nav
      aria-label="主导航标尺"
      aria-hidden={hidden || undefined}
      data-testid="bottom-ruler-nav"
      data-hidden={hidden ? 'true' : 'false'}
      className={`absolute bottom-0 left-0 right-0 z-30 bg-[#EAE7E1]/96 border-t border-[#CDC8BE] pb-[env(safe-area-inset-bottom)] transition-[transform,opacity] duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform ${
        hidden
          ? 'translate-y-full opacity-0 pointer-events-none'
          : 'translate-y-0 opacity-100 pointer-events-auto'
      }`}
    >
      {/* Spring-sliding optical vermilion hairline cursor aligned to active tab */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-2 right-2 h-[2px] pointer-events-none"
      >
        <div
          className="w-1/3 h-full flex justify-center transition-transform duration-[360ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            transform: `translate3d(${activeColIndex * 100}%, 0, 0)`,
          }}
        >
          <span className="w-10 h-[2px] bg-[#C8372D]" />
        </div>
      </div>

      {/* Subtle 35mm optical ruler ticks along top hairline */}
      <div
        aria-hidden="true"
        className="flex items-start justify-between px-6 h-[5px] overflow-hidden opacity-45 pointer-events-none"
      >
        {Array.from({ length: 25 }).map((_, i) => (
          <span
            key={i}
            className={`w-px bg-[#5A5750] ${i % 4 === 0 ? 'h-[5px]' : 'h-[2.5px]'}`}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 h-[50px] px-2">
        <button
          type="button"
          tabIndex={hidden ? -1 : undefined}
          onClick={() => {
            triggerHaptic('tick');
            audioEngine.playMicroSound('tap');
            onNavigateIndex();
          }}
          aria-current={isIndexActive ? 'page' : undefined}
          className={`min-h-[44px] flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.95] ${
            isIndexActive
              ? 'text-[#1A1917]'
              : 'text-[#66625A] hover:text-[#1A1917]'
          }`}
        >
          <IconContactSheet
            className={`w-[17px] h-[17px] transition-colors duration-200 ${
              isIndexActive ? 'text-[#C8372D]' : ''
            }`}
          />
          <span className="font-prose text-[12px] tracking-[0.12em] whitespace-nowrap">
            卷宗
          </span>
        </button>

        <button
          type="button"
          tabIndex={hidden ? -1 : undefined}
          onClick={() => {
            triggerHaptic('tick');
            audioEngine.playMicroSound('tap');
            onNavigateArchive();
          }}
          aria-current={isArchiveActive ? 'page' : undefined}
          className={`min-h-[44px] flex items-center justify-center gap-1.5 transition-all duration-200 active:scale-[0.95] ${
            isArchiveActive
              ? 'text-[#1A1917]'
              : 'text-[#66625A] hover:text-[#1A1917]'
          }`}
        >
          <IconArchiveStub
            className={`w-[17px] h-[17px] transition-colors duration-200 ${
              isArchiveActive ? 'text-[#C8372D]' : ''
            }`}
          />
          <span className="font-prose text-[12px] tracking-[0.1em] whitespace-nowrap">
            印样夹
          </span>
          {savedCount > 0 && (
            <span className="font-archival text-[10px] text-[#C8372D]">
              {savedCount}
            </span>
          )}
        </button>

        <button
          type="button"
          tabIndex={hidden ? -1 : undefined}
          onClick={() => {
            triggerHaptic('tick');
            audioEngine.playMicroSound('tap');
            onOpenAudioSheet();
          }}
          aria-label="打开声音与本地配乐控制台"
          className="min-h-[44px] flex items-center justify-center gap-1.5 text-[#5A5750] hover:text-[#1A1917] transition-all duration-200 active:scale-[0.95]"
        >
          {isAudioPlaying && !isAudioMuted ? (
            <IconSoundWave className="w-[17px] h-[17px] text-[#C8372D]" />
          ) : (
            <IconSoundMuted className="w-[17px] h-[17px]" />
          )}
          <span className="font-prose text-[12px] tracking-[0.1em] whitespace-nowrap">
            声音
          </span>
        </button>
      </div>
    </nav>
  );
}
