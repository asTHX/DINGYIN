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
  onNavigateIndex: () => void;
  onNavigateArchive: () => void;
  onOpenAudioSheet: () => void;
}

/**
 * 定制化艺术导航：35mm 胶片标尺底部索引条
 * 顶部嵌入动态阻尼游标与光学刻度，无任何通用 SaaS 浮夸胶囊。
 */
export function BottomRulerNav({
  activeScreen,
  savedCount,
  isAudioPlaying,
  isAudioMuted,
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
      className="shrink-0 relative z-30 bg-[#F5F6F7]/96 backdrop-blur-md border-t border-[#D5D8DF] pb-[env(safe-area-inset-bottom)]"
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
            className={`w-px bg-[#5C616B] ${i % 4 === 0 ? 'h-[5px]' : 'h-[2.5px]'}`}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 h-[50px] px-2">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('tick');
            audioEngine.playMicroSound('tap');
            onNavigateIndex();
          }}
          aria-current={isIndexActive ? 'page' : undefined}
          className={`min-h-[44px] flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.95] ${
            isIndexActive
              ? 'text-[#14161A]'
              : 'text-[#6B717C] hover:text-[#14161A]'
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
          onClick={() => {
            triggerHaptic('tick');
            audioEngine.playMicroSound('tap');
            onNavigateArchive();
          }}
          aria-current={isArchiveActive ? 'page' : undefined}
          className={`min-h-[44px] flex items-center justify-center gap-1.5 transition-all duration-200 active:scale-[0.95] ${
            isArchiveActive
              ? 'text-[#14161A]'
              : 'text-[#6B717C] hover:text-[#14161A]'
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
          onClick={() => {
            triggerHaptic('tick');
            audioEngine.playMicroSound('tap');
            onOpenAudioSheet();
          }}
          aria-label="打开声音与本地配乐控制台"
          className="min-h-[44px] flex items-center justify-center gap-1.5 text-[#5C616B] hover:text-[#14161A] transition-all duration-200 active:scale-[0.95]"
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
