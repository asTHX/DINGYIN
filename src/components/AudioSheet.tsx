import React, { useEffect, useRef, useState } from 'react';
import { AUDIO_TRACK_SLOTS, getAudioTrackSlot } from '../data/audioTracks';
import { audioEngine } from '../utils/audioEngine';
import { triggerHaptic } from '../utils/haptics';
import {
  IconCheckMark,
  IconClose,
  IconCopy,
  IconPause,
  IconPlay,
  IconSoundMuted,
  IconSoundWave,
  IconUploadAudio,
} from './Icons';

interface AudioSheetProps {
  isOpen: boolean;
  activeSlotId: string;
  isPlaying: boolean;
  isMuted: boolean;
  importedTracks: Record<string, string>;
  onClose: () => void;
  onTogglePlay: () => void;
  onToggleMute: () => void;
  onImportFile: (slotId: string, file: File) => void;
  onClearFile: (slotId: string) => void;
}

export function AudioSheet({
  isOpen,
  activeSlotId,
  isPlaying,
  isMuted,
  importedTracks,
  onClose,
  onTogglePlay,
  onToggleMute,
  onImportFile,
  onClearFile,
}: AudioSheetProps) {
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [expandedPromptId, setExpandedPromptId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const activeSlot = getAudioTrackSlot(activeSlotId);

  const handleCopyPrompt = async (slotId: string, prompt: string) => {
    triggerHaptic('tick');
    audioEngine.playMicroSound('tick');
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(prompt);
      } else {
        const ta = document.createElement('textarea');
        ta.value = prompt;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedId(slotId);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedId(null);
      }, 1800);
    } catch {
      setExpandedPromptId(slotId);
    }
  };

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="声音与本地配乐控制台"
    >
      {/* Dimmed Backdrop */}
      <button
        type="button"
        aria-label="关闭声音面板"
        onClick={() => {
          triggerHaptic('light');
          onClose();
        }}
        className="absolute inset-0 bg-[#0B0C0E]/72 animate-backdrop-fade"
      />

      {/* Slide-up Darkroom Acoustic Sheet */}
      <div className="relative z-10 w-full max-h-[85%] flex flex-col bg-[#14161A] text-[#ECEEF0] rounded-t-2xl border-t border-[#2A2E37] animate-sheet-up pb-[env(safe-area-inset-bottom)]">
        {/* Grab Handle */}
        <div className="pt-3 pb-1 flex justify-center shrink-0">
          <span className="w-9 h-1 rounded-full bg-[#3A3F4A]" />
        </div>

        {/* Sheet Header */}
        <div className="px-5 py-3 flex items-center justify-between border-b border-[#242830] shrink-0">
          <div>
            <p className="font-archival text-[10px] tracking-[0.2em] text-[#9EA4B0]">
              ACOUSTIC CHAMBER · 8 声场槽位
            </p>
            <h2 className="font-prose text-[17px] font-medium text-[#F5F6F7] mt-0.5">
              暗房声场与 Lyria 配乐槽位
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              audioEngine.playMicroSound('tap');
              onClose();
            }}
            aria-label="关闭声音控制台"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-[#9EA4B0] hover:text-white transition-colors"
          >
            <IconClose className="w-5 h-5" />
          </button>
        </div>

        {/* Master Playback Controls */}
        <div className="px-5 py-4 border-b border-[#242830] shrink-0 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-archival text-[10px] tracking-[0.14em] text-[#E54D42]">
              当前场景 · {activeSlot.label}
            </p>
            <p className="font-prose text-[12px] text-[#AEB4C0] truncate mt-0.5">
              {importedTracks[activeSlot.id]
                ? `已导入配乐：${importedTracks[activeSlot.id]}`
                : activeSlot.srcTitle
                  ? `已启用配乐：${activeSlot.srcTitle}`
                  : '内置免费 Web Audio 暗房呼吸声场'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                onTogglePlay();
              }}
              aria-label={isPlaying ? '暂停环境声音' : '播放环境声音'}
              className="min-h-[40px] px-3.5 py-2 bg-[#F5F6F7] text-[#14161A] font-prose text-[12px] inline-flex items-center gap-1.5 whitespace-nowrap active:scale-[0.97] transition-transform"
            >
              {isPlaying ? (
                <>
                  <IconPause className="w-3.5 h-3.5" />
                  <span>暂停</span>
                </>
              ) : (
                <>
                  <IconPlay className="w-3.5 h-3.5" />
                  <span>播放</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('tick');
                onToggleMute();
              }}
              aria-label={isMuted ? '取消静音' : '静音'}
              className="min-h-[40px] min-w-[40px] border border-[#343944] text-[#D2D6DE] flex items-center justify-center hover:border-[#F5F6F7] active:scale-[0.95] transition-all"
            >
              {isMuted ? (
                <IconSoundMuted className="w-4 h-4 text-[#E54D42]" />
              ) : (
                <IconSoundWave className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        {/* Scrollable 8 Track Slots with Local MP3/WAV Import & Copyable Lyria Prompts */}
        <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 space-y-3">
          <p className="font-prose text-[12px] leading-[1.7] text-[#9EA4B0] mb-2">
            全部 8 个场景均已预置统一审美的英文 Lyria 提示词。可一键复制至 Google Flow Music 免费生成 MP3 / WAV 后导入对应槽位，切页自动平滑淡入淡出。
          </p>

          {AUDIO_TRACK_SLOTS.map((slot) => {
            const importedName = importedTracks[slot.id];
            const isCurrent = slot.id === activeSlotId;
            const isPromptOpen = expandedPromptId === slot.id;
            const isCopied = copiedId === slot.id;

            return (
              <div
                key={slot.id}
                className={`p-3.5 border transition-colors ${
                  isCurrent
                    ? 'border-[#C8372D]/75 bg-[#1B1E24]'
                    : 'border-[#272B34] bg-[#17191E]'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="min-w-0">
                    <h3 className="font-prose text-[13.5px] font-medium text-[#F5F6F7] truncate">
                      {slot.label}
                    </h3>
                    <p className="font-archival text-[10px] text-[#8E94A0] mt-0.5">
                      {slot.id} · {slot.bpmRange} ·{' '}
                      {slot.recommendedGenre.split('/')[0].trim()}
                    </p>
                  </div>
                  {isCurrent && (
                    <span className="font-archival text-[10px] text-[#E54D42] shrink-0">
                      当前
                    </span>
                  )}
                </div>

                <p className="font-prose text-[11.5px] leading-[1.6] text-[#9EA4B0] mb-3">
                  {importedName
                    ? `自定义配乐：${importedName}`
                    : slot.srcTitle
                      ? `当前配乐：${slot.srcTitle} · ${slot.mood}`
                      : slot.mood}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={(el) => {
                      fileInputRefs.current[slot.id] = el;
                    }}
                    type="file"
                    accept="audio/*"
                    hidden
                    aria-hidden="true"
                    tabIndex={-1}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        triggerHaptic('medium');
                        onImportFile(slot.id, file);
                      }
                      e.target.value = '';
                    }}
                  />

                  <button
                    type="button"
                    aria-label={`为${slot.label}${importedName ? '更换' : '导入'}本地配乐`}
                    onClick={() => {
                      triggerHaptic('tick');
                      fileInputRefs.current[slot.id]?.click();
                    }}
                    className="min-h-[36px] px-3 py-1.5 border border-[#3B404D] text-[#ECEEF0] hover:border-[#F5F6F7] font-prose text-[11.5px] inline-flex items-center gap-1.5 whitespace-nowrap active:scale-[0.98] transition-all"
                  >
                    <IconUploadAudio className="w-3.5 h-3.5 text-[#E54D42]" />
                    <span>{importedName ? '更换配乐' : '导入本地配乐'}</span>
                  </button>

                  <button
                    type="button"
                    aria-label={`复制${slot.label}的 Lyria 英文提示词`}
                    onClick={() => void handleCopyPrompt(slot.id, slot.lyriaPrompt)}
                    className="min-h-[36px] px-2.5 py-1.5 border border-[#2C303A] text-[#C5CBD6] hover:border-[#6B717C] hover:text-white font-prose text-[11.5px] inline-flex items-center gap-1.5 whitespace-nowrap active:scale-[0.98] transition-all"
                  >
                    {isCopied ? (
                      <>
                        <IconCheckMark className="w-3.5 h-3.5 text-[#E54D42]" />
                        <span>已复制 Prompt</span>
                      </>
                    ) : (
                      <>
                        <IconCopy className="w-3.5 h-3.5 text-[#9EA4B0]" />
                        <span>复制 Lyria 词</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    aria-expanded={isPromptOpen}
                    onClick={() => {
                      triggerHaptic('tick');
                      audioEngine.playMicroSound('tick');
                      setExpandedPromptId(isPromptOpen ? null : slot.id);
                    }}
                    className="min-h-[36px] px-2 py-1.5 font-archival text-[10.5px] text-[#8E94A0] hover:text-[#ECEEF0] transition-colors whitespace-nowrap"
                  >
                    {isPromptOpen ? '收起词条' : '查看'}
                  </button>

                  {importedName && (
                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('light');
                        onClearFile(slot.id);
                      }}
                      className="min-h-[36px] px-2 py-1.5 text-[11px] font-prose text-[#9EA4B0] hover:text-white transition-colors whitespace-nowrap"
                    >
                      {slot.srcTitle ? '恢复默认配乐' : '恢复底噪'}
                    </button>
                  )}
                </div>

                {isPromptOpen && (
                  <p className="mt-2.5 p-2.5 bg-[#101216] border border-[#242830] font-archival text-[10.5px] leading-[1.65] text-[#B8BFC9] prose-selectable animate-stage-enter">
                    {slot.lyriaPrompt}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
