import React, { useState } from 'react';
import type { ArchivalReel } from '../data/reels';
import { audioEngine } from '../utils/audioEngine';
import { triggerHaptic } from '../utils/haptics';
import {
  IconArrowRight,
  IconCheckMark,
  IconImageFrame,
  IconInfoMark,
} from './Icons';
import { SilverGelatinArtwork } from './SilverGelatinArtwork';

interface ArchiveViewProps {
  savedReels: ArchivalReel[];
  totalStandardCount: number;
  developedIds: string[];
  notesByReelId: Record<string, string>;
  resolveImageUrl: (reel: ArchivalReel) => string | undefined;
  onOpenReel: (reelId: string) => void;
  onRemoveSaved: (reelId: string) => void;
  onSaveNote: (reelId: string, note: string) => void;
  onBrowseIndex: () => void;
  onOpenAbout: () => void;
  onOpenVisualAssets: () => void;
}

export function ArchiveView({
  savedReels,
  totalStandardCount,
  developedIds,
  notesByReelId,
  resolveImageUrl,
  onOpenReel,
  onRemoveSaved,
  onSaveNote,
  onBrowseIndex,
  onOpenAbout,
  onOpenVisualAssets,
}: ArchiveViewProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savedNoticeId, setSavedNoticeId] = useState<string | null>(null);

  const handleSaveNote = (reelId: string) => {
    const text = drafts[reelId] ?? notesByReelId[reelId] ?? '';
    onSaveNote(reelId, text);
    triggerHaptic('light');
    audioEngine.playMicroSound('tap');
    setSavedNoticeId(reelId);
    window.setTimeout(() => {
      setSavedNoticeId((prev) => (prev === reelId ? null : prev));
    }, 1600);
  };

  return (
    <div className="flex flex-col h-full bg-[#F5F6F7] text-[#14161A]">
      <header className="shrink-0 flex items-center justify-between px-5 h-[52px] pt-[env(safe-area-inset-top)] border-b border-[#D5D8DF] bg-[#F5F6F7]/95 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <span className="font-prose text-[17px] font-semibold tracking-[0.14em] text-[#14161A]">
            印样夹
          </span>
          <span className="font-archival text-[10px] tracking-[0.16em] text-[#6B717C]">
            VAULT · {savedReels.length}
          </span>
        </div>

        <div className="flex items-center -mr-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              audioEngine.playMicroSound('tap');
              onOpenVisualAssets();
            }}
            aria-label="导入本地视觉图"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5C616B] hover:text-[#14161A] transition-colors"
          >
            <IconImageFrame className="w-[18px] h-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('light');
              audioEngine.playMicroSound('tap');
              onOpenAbout();
            }}
            aria-label="关于策展馆"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5C616B] hover:text-[#14161A] transition-colors"
          >
            <IconInfoMark className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto no-scrollbar px-5 pt-6 pb-24 animate-stage-enter">
        {savedReels.length === 0 ? (
          <div className="py-16 text-center px-4">
            <p className="font-archival text-[11px] tracking-[0.2em] text-[#6B717C] mb-3">
              EMPTY FOLIO · 0 / {totalStandardCount}
            </p>
            <h1 className="font-prose text-[20px] font-medium text-[#14161A] mb-3">
              印样夹尚为空白
            </h1>
            <p className="font-prose text-[13.5px] leading-[1.8] text-[#5C616B] max-w-[28ch] mx-auto mb-8">
              在任意一卷底片的阅读页末尾，撕下印样编号卡，即可连同你的观片手记一起归档于此。
            </p>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                audioEngine.playMicroSound('tap');
                onBrowseIndex();
              }}
              className="min-h-[46px] px-6 py-2.5 bg-[#14161A] text-[#F5F6F7] font-prose text-[13px] tracking-[0.12em] inline-flex items-center gap-2"
            >
              <span>前往底片联络表</span>
              <IconArrowRight className="w-4 h-4 text-[#E54D42]" />
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-baseline justify-between">
              <h1 className="font-prose text-[20px] font-medium text-[#14161A]">
                已收藏印样
              </h1>
              <span className="font-archival text-[11px] text-[#5C616B]">
                共 {savedReels.length} 枚编号卡
              </span>
            </div>

            {savedReels.map((reel) => {
              const currentDraft =
                drafts[reel.id] !== undefined
                  ? drafts[reel.id]
                  : (notesByReelId[reel.id] ?? '');
              const isDev = developedIds.includes(reel.id);

              return (
                <article
                  key={reel.id}
                  className="relative bg-[#FFFFFF] border border-[#D5D8DF] p-4 space-y-3.5"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-[86px] shrink-0 aspect-[4/3] overflow-hidden border border-[#14161A]/15">
                      <SilverGelatinArtwork
                        scene={reel.artworkType}
                        frameCode={reel.frameCode}
                        posterGlyph={reel.posterGlyph}
                        posterMeta={reel.posterMeta}
                        imageUrl={resolveImageUrl(reel)}
                        alt={reel.title}
                        compact
                        showFilmRebate={false}
                        className="w-full h-full"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 font-archival text-[10px] text-[#5C616B] mb-1">
                        <span className="text-[#C8372D]">{reel.frameCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{reel.date}</span>
                        <span aria-hidden="true">·</span>
                        <span>{isDev ? '已显影' : '待显影'}</span>
                      </div>

                      <h2 className="font-prose text-[16px] font-medium text-[#14161A] truncate mb-1">
                        {reel.title}
                      </h2>

                      <p className="font-prose text-[12px] leading-[1.6] text-[#4E535C]">
                        {reel.stubLine}
                      </p>
                    </div>
                  </div>

                  {/* Personal Viewing Note Editor (Persisted to localStorage) */}
                  <div className="pt-3 border-t border-[#EAECEF]">
                    <label
                      htmlFor={`note-${reel.id}`}
                      className="block font-archival text-[10px] tracking-[0.14em] text-[#6B717C] mb-1.5"
                    >
                      VIEWING NOTE · 观片手记
                    </label>
                    <textarea
                      id={`note-${reel.id}`}
                      rows={2}
                      maxLength={180}
                      value={currentDraft}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [reel.id]: e.target.value,
                        }))
                      }
                      placeholder="写下一句关于这张底片的私人记忆……"
                      className="prose-selectable w-full bg-[#F5F6F7] border border-[#D5D8DF] px-3 py-2 font-prose text-[13px] leading-relaxed text-[#14161A] placeholder:text-[#8E94A0] focus:outline-none focus:border-[#14161A] resize-none"
                    />
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            audioEngine.playMicroSound('shutter');
                            onOpenReel(reel.id);
                          }}
                          className="min-h-[36px] text-[12px] font-prose text-[#14161A] underline underline-offset-4 decoration-[#C8372D]/60"
                        >
                          重新阅读
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            triggerHaptic('light');
                            audioEngine.playMicroSound('tap');
                            onRemoveSaved(reel.id);
                          }}
                          className="min-h-[36px] text-[12px] font-prose text-[#6B717C] hover:text-[#C8372D] transition-colors"
                        >
                          移出印样夹
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSaveNote(reel.id)}
                        className="min-h-[36px] px-3 py-1 bg-[#14161A] text-[#F5F6F7] font-prose text-[12px] inline-flex items-center gap-1"
                      >
                        {savedNoticeId === reel.id ? (
                          <>
                            <IconCheckMark className="w-3.5 h-3.5 text-[#E54D42]" />
                            <span>已保存</span>
                          </>
                        ) : (
                          <span>保存手记</span>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
