import React, { useState } from 'react';
import type { ArchivalReel } from '../data/reels';
import { audioEngine } from '../utils/audioEngine';
import { exportSilverPrintPng } from '../utils/exportSilverPrint';
import { triggerHaptic } from '../utils/haptics';
import {
  IconArrowRight,
  IconCheckMark,
  IconClose,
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
  onDetailOpenChange?: (open: boolean) => void;
}

/**
 * 私人银盐印样册（双列留白画册网格 + 优雅详情鉴赏卡 + 高清银盐相纸 PNG 导出）
 */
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
  onDetailOpenChange,
}: ArchiveViewProps) {
  const [selectedReelId, setSelectedReelId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [exportState, setExportState] = useState<'idle' | 'working' | 'done' | 'error'>('idle');

  const selectedReel =
    savedReels.find((r) => r.id === selectedReelId) ?? null;

  React.useEffect(() => {
    onDetailOpenChange?.(Boolean(selectedReel));
    return () => {
      onDetailOpenChange?.(false);
    };
  }, [selectedReel, onDetailOpenChange]);

  const openPrintDetail = (reel: ArchivalReel) => {
    triggerHaptic('light');
    audioEngine.playMicroSound('tap');
    setSelectedReelId(reel.id);
    setDraftNote(notesByReelId[reel.id] ?? '');
    setSavedNotice(false);
    setExportState('idle');
  };

  const closePrintDetail = () => {
    triggerHaptic('light');
    audioEngine.playMicroSound('tap');
    setSelectedReelId(null);
  };

  const handleSaveNote = () => {
    if (!selectedReel) return;
    onSaveNote(selectedReel.id, draftNote);
    triggerHaptic('light');
    audioEngine.playMicroSound('tap');
    setSavedNotice(true);
    window.setTimeout(() => {
      setSavedNotice(false);
    }, 1600);
  };

  const handleExportPrint = async () => {
    if (!selectedReel || exportState === 'working') return;
    setExportState('working');
    triggerHaptic('medium');
    audioEngine.playMicroSound('shutter');
    try {
      // Save any edited draft note simultaneously so exported print matches what user typed
      if (draftNote !== (notesByReelId[selectedReel.id] ?? '')) {
        onSaveNote(selectedReel.id, draftNote);
      }
      await exportSilverPrintPng({
        reel: selectedReel,
        imageUrl: resolveImageUrl(selectedReel),
        viewingNote: draftNote,
        isDeveloped: developedIds.includes(selectedReel.id),
      });
      setExportState('done');
      audioEngine.playMicroSound('stamp');
      triggerHaptic('light');
      window.setTimeout(() => {
        setExportState((prev) => (prev === 'done' ? 'idle' : prev));
      }, 2600);
    } catch {
      setExportState('error');
    }
  };

  const handleRemoveFromModal = () => {
    if (!selectedReel) return;
    const idToRemove = selectedReel.id;
    triggerHaptic('light');
    audioEngine.playMicroSound('tap');
    setSelectedReelId(null);
    onRemoveSaved(idToRemove);
  };

  return (
    <div className="relative flex flex-col h-full bg-[#EAE7E1] text-[#1A1917]">
      <header className="shrink-0 flex items-center justify-between px-5 h-[52px] pt-[env(safe-area-inset-top)] border-b border-[#CDC8BE] bg-[#EAE7E1]/96">
        <div className="flex items-center gap-2.5">
          <span className="font-prose text-[17px] font-semibold tracking-[0.14em] text-[#1A1917]">
            印样册
          </span>
          <span className="font-archival text-[10px] tracking-[0.16em] text-[#66625A]">
            FOLIO · {savedReels.length}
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
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5A5750] hover:text-[#1A1917] transition-colors"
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
            className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#5A5750] hover:text-[#1A1917] transition-colors"
          >
            <IconInfoMark className="w-[18px] h-[18px]" />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto no-scrollbar px-5 pt-6 pb-24 animate-stage-enter">
        {savedReels.length === 0 ? (
          <div className="py-16 text-center px-4">
            <p className="font-archival text-[11px] tracking-[0.2em] text-[#66625A] mb-3">
              EMPTY FOLIO · 0 / {totalStandardCount}
            </p>
            <h1 className="font-prose text-[20px] font-medium text-[#1A1917] mb-3">
              私人印样册尚为空白
            </h1>
            <p className="font-prose text-[13.5px] leading-[1.8] text-[#5A5750] max-w-[28ch] mx-auto mb-8">
              在任意一卷底片的阅读页末尾，盖章收藏印样，即可归档成你的私人银盐画册并导出高清相纸印样。
            </p>
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                audioEngine.playMicroSound('tap');
                onBrowseIndex();
              }}
              className="min-h-[46px] px-6 py-2.5 bg-[#1A1917] text-[#F2EFE9] font-prose text-[13px] tracking-[0.12em] inline-flex items-center gap-2"
            >
              <span>前往底片联络表</span>
              <IconArrowRight className="w-4 h-4 text-[#E54D42]" />
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-baseline justify-between mb-5">
              <div>
                <h1 className="font-prose text-[20px] font-medium tracking-[0.04em] text-[#1A1917]">
                  私人银盐画册
                </h1>
                <p className="font-prose text-[11.5px] text-[#66625A] mt-0.5">
                  轻触任意印样，检视手记或导出相纸 PNG
                </p>
              </div>
              <span className="font-archival text-[11px] text-[#5A5750]">
                {savedReels.length} PRINTS
              </span>
            </div>

            {/* 2-Column Silver-Gelatin Gallery Grid (restrained baryta mats, zero inline inputs) */}
            <div
              data-testid="archive-gallery-grid"
              className="grid grid-cols-2 gap-3.5"
            >
              {savedReels.map((reel, idx) => {
                const isDev = developedIds.includes(reel.id);
                const hasNote = Boolean((notesByReelId[reel.id] ?? '').trim());

                return (
                  <button
                    key={reel.id}
                    type="button"
                    data-testid={`archive-print-card-${reel.id}`}
                    onClick={() => openPrintDetail(reel)}
                    style={{ animationDelay: `${Math.min(idx * 55, 220)}ms` }}
                    className="animate-stagger-item group text-left bg-[#F4F1EB] border border-[#CDC8BE] p-2.5 pb-3 shadow-[0_2px_10px_rgba(26,25,23,0.05)] hover:border-[#1A1917]/40 active:scale-[0.985] transition-all"
                  >
                    {/* Matted Baryta Photograph */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#1A1917]/12 bg-[#141312] mb-2.5">
                      <SilverGelatinArtwork
                        scene={reel.artworkType}
                        frameCode={reel.frameCode}
                        posterGlyph={reel.posterGlyph}
                        posterMeta={reel.posterMeta}
                        imageUrl={resolveImageUrl(reel)}
                        alt={reel.title}
                        compact
                        showFilmRebate={false}
                        latent={!isDev}
                        className="w-full h-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    </div>

                    {/* Minimal Museum Plate Caption */}
                    <div className="flex items-center justify-between gap-1 font-archival text-[9.5px] text-[#66625A] mb-1">
                      <span className="text-[#C8372D]">{reel.frameCode}</span>
                      <span className="truncate">{reel.date}</span>
                    </div>

                    <h2 className="font-prose text-[13.5px] font-medium text-[#1A1917] truncate">
                      {reel.title}
                    </h2>

                    <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-[#E4E0D7]">
                      <span className="font-archival text-[9px] tracking-[0.1em] text-[#78746C]">
                        {isDev ? '已定影' : '未显影'}
                      </span>
                      {hasNote && (
                        <span className="font-prose text-[9.5px] text-[#C8372D]">
                          含手记
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Elegant Print Inspection Detail Modal (solid matte scrim, no backdrop-blur) */}
      {selectedReel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedReel.title} 印样详情`}
          data-testid="archive-detail-modal"
          className="absolute inset-0 z-40 flex items-center justify-center p-3.5 bg-[#0B0C0E]/76 animate-backdrop-fade"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closePrintDetail();
            }
          }}
        >
          <div className="w-full max-h-[92%] overflow-y-auto no-scrollbar bg-[#F3F0E9] text-[#1A1917] border border-[#CDC8BE] shadow-[0_24px_60px_rgba(0,0,0,0.45)] animate-modal-up">
            {/* Modal Top Archival Bar */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-4 h-[46px] bg-[#F3F0E9]/96 border-b border-[#DCD7CE]">
              <span className="font-archival text-[10px] tracking-[0.18em] text-[#5A5750]">
                PRINT FOLIO · {selectedReel.frameCode} · {selectedReel.date}
              </span>
              <button
                type="button"
                onClick={closePrintDetail}
                aria-label="关闭印样详情"
                className="min-h-[38px] min-w-[38px] -mr-1.5 flex items-center justify-center text-[#5A5750] hover:text-[#1A1917]"
              >
                <IconClose className="w-[18px] h-[18px]" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Matted High-Res Plate Preview */}
              <div className="relative p-2.5 bg-[#EAE7E1] border border-[#DCD7CE]">
                <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#1A1917]/15 bg-[#141312]">
                  <SilverGelatinArtwork
                    scene={selectedReel.artworkType}
                    frameCode={selectedReel.frameCode}
                    posterGlyph={selectedReel.posterGlyph}
                    posterMeta={selectedReel.posterMeta}
                    imageUrl={resolveImageUrl(selectedReel)}
                    alt={selectedReel.title}
                    showFilmRebate={false}
                    latent={!developedIds.includes(selectedReel.id)}
                    className="w-full h-full"
                  />
                </div>

                {/* Corner Vermilion Archival Seal */}
                {developedIds.includes(selectedReel.id) && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute right-4 bottom-4 w-[42px] h-[42px] border border-[#C8372D]/85 bg-[#F3F0E9]/90 flex items-center justify-center -rotate-6"
                  >
                    <span className="font-prose text-[10px] font-semibold tracking-[0.06em] text-[#C8372D]">
                      已定影
                    </span>
                  </div>
                )}
              </div>

              {/* Title & EXIF */}
              <div>
                <h2 className="font-prose text-[19px] font-medium text-[#1A1917]">
                  {selectedReel.volumeLabel} · {selectedReel.title}
                </h2>
                <p className="font-archival text-[10.5px] text-[#66625A] mt-1">
                  {selectedReel.filmStock} · {selectedReel.exposureSpec}
                </p>
              </div>

              {/* Lined Stationery Viewing Note Editor */}
              <div className="pt-3 border-t border-[#DCD7CE]">
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="modal-viewing-note"
                    className="font-archival text-[10px] tracking-[0.16em] text-[#66625A]"
                  >
                    VIEWING NOTE · 私人观片手记
                  </label>
                  <button
                    type="button"
                    onClick={handleSaveNote}
                    className="font-prose text-[11.5px] text-[#1A1917] underline underline-offset-4 decoration-[#C8372D]/70 inline-flex items-center gap-1"
                  >
                    {savedNotice ? (
                      <>
                        <IconCheckMark className="w-3.5 h-3.5 text-[#C8372D]" />
                        <span>已保存</span>
                      </>
                    ) : (
                      <span>保存手记</span>
                    )}
                  </button>
                </div>

                <textarea
                  id="modal-viewing-note"
                  rows={3}
                  maxLength={180}
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="写下一句关于这张底片的私人记忆，导出银盐印样时将一同印在相纸留白处……"
                  className="prose-selectable w-full bg-transparent border-b border-[#BFB9AE] py-2 font-prose text-[13.5px] leading-[1.8] text-[#1A1917] placeholder:text-[#8C877E] focus:outline-none focus:border-[#1A1917] resize-none"
                />
              </div>

              {/* Primary Action: Export Real High-Res Silver-Gelatin PNG */}
              <button
                type="button"
                data-testid="export-silver-print-btn"
                disabled={exportState === 'working'}
                onClick={handleExportPrint}
                className="w-full min-h-[46px] px-4 py-2.5 bg-[#1A1917] text-[#F2EFE9] font-prose text-[13px] tracking-[0.12em] flex items-center justify-center gap-2 hover:bg-[#2A2825] active:scale-[0.985] transition-all disabled:opacity-60"
              >
                {exportState === 'working' ? (
                  <span>正在暗房合成高清相纸印样……</span>
                ) : exportState === 'done' ? (
                  <>
                    <IconCheckMark className="w-4 h-4 text-[#E54D42]" />
                    <span>已导出银盐印样 PNG</span>
                  </>
                ) : exportState === 'error' ? (
                  <span>导出受限，请稍后重试</span>
                ) : (
                  <span>导出银盐印样（相纸 PNG）</span>
                )}
              </button>

              {/* Secondary Links */}
              <div className="flex items-center justify-between pt-1 text-[12px] font-prose">
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedReel.id;
                    setSelectedReelId(null);
                    triggerHaptic('light');
                    audioEngine.playMicroSound('shutter');
                    onOpenReel(id);
                  }}
                  className="min-h-[38px] text-[#1A1917] underline underline-offset-4 decoration-[#C8372D]/60"
                >
                  重新进入底片阅读页
                </button>
                <button
                  type="button"
                  onClick={handleRemoveFromModal}
                  className="min-h-[38px] text-[#66625A] hover:text-[#C8372D] transition-colors"
                >
                  移出印样册
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
