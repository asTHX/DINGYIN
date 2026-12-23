import React, { useEffect, useRef, useState } from 'react';
import {
  ALL_REELS_INCLUDING_SECRET,
  SECRET_EPILOGUE_REEL,
} from '../data/reels';
import { VISUAL_ASSET_SLOTS } from '../data/visualAssets';
import { SECRET_KNOCK_THRESHOLD } from '../utils/archiveLogic';
import { audioEngine } from '../utils/audioEngine';
import { triggerHaptic } from '../utils/haptics';
import type { ImportedVisualInfo } from '../utils/visualAssetStore';
import {
  IconAperture,
  IconArrowRight,
  IconClose,
  IconUploadAudio,
} from './Icons';
import { SilverGelatinArtwork } from './SilverGelatinArtwork';

export type AboutSheetTab = 'about' | 'visuals';

interface AboutSheetProps {
  isOpen: boolean;
  initialTab: AboutSheetTab;
  totalReels: number;
  developedCount: number;
  savedCount: number;
  secretUnlocked: boolean;
  importedVisuals: Record<string, ImportedVisualInfo>;
  onClose: () => void;
  onResetArchive: () => void;
  onImportVisualFile: (slotId: string, file: File) => void;
  onClearVisualFile: (slotId: string) => void;
  onUnlockSecretDoor: () => void;
  onOpenSecretReel: () => void;
}

export function AboutSheet({
  isOpen,
  initialTab,
  totalReels,
  developedCount,
  savedCount,
  secretUnlocked,
  importedVisuals,
  onClose,
  onResetArchive,
  onImportVisualFile,
  onClearVisualFile,
  onUnlockSecretDoor,
  onOpenSecretReel,
}: AboutSheetProps) {
  const [activeTab, setActiveTab] = useState<AboutSheetTab>(initialTab);
  const [confirmReset, setConfirmReset] = useState(false);
  const [knockCount, setKnockCount] = useState(0);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const handleClose = () => {
    setConfirmReset(false);
    triggerHaptic('light');
    audioEngine.playMicroSound('tap');
    onClose();
  };

  const handleEmblemTap = () => {
    if (secretUnlocked) {
      handleClose();
      onOpenSecretReel();
      return;
    }
    const next = knockCount + 1;
    setKnockCount(next);
    triggerHaptic(next >= SECRET_KNOCK_THRESHOLD ? 'heavy' : 'tick');
    audioEngine.playMicroSound(
      next >= SECRET_KNOCK_THRESHOLD ? 'develop' : 'tick'
    );
    if (next >= SECRET_KNOCK_THRESHOLD) {
      onUnlockSecretDoor();
    }
  };

  const importedCount = Object.keys(importedVisuals).length;

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="策展档案与视觉资产抽屉"
    >
      <button
        type="button"
        aria-label="关闭关于面板"
        onClick={handleClose}
        className="absolute inset-0 bg-[#0B0C0E]/68 animate-backdrop-fade"
      />

      <div className="relative z-10 w-full max-h-[84%] flex flex-col bg-[#F5F6F7] text-[#14161A] rounded-t-2xl border-t border-[#D5D8DF] animate-sheet-up pb-[env(safe-area-inset-bottom)]">
        <div className="pt-3 pb-1 flex justify-center shrink-0">
          <span className="w-9 h-1 rounded-full bg-[#C5C9D1]" />
        </div>

        {/* Sheet Header + Clean Segmented Tab Switcher */}
        <div className="px-5 pt-2 pb-3 border-b border-[#D5D8DF] shrink-0 space-y-3">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={handleEmblemTap}
              className="min-h-[40px] flex items-center gap-2 text-left"
              aria-label="定影暗房徽标"
            >
              <IconAperture className="w-4 h-4 text-[#C8372D]" />
              <h2 className="font-prose text-[16px] font-medium tracking-[0.1em]">
                {activeTab === 'about' ? '关于《定影》' : '导入本地视觉图'}
              </h2>
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="关闭抽屉"
              className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center text-[#5C616B] hover:text-[#14161A]"
            >
              <IconClose className="w-5 h-5" />
            </button>
          </div>

          <div
            className="grid grid-cols-2 gap-1 p-1 bg-[#EAECEF] border border-[#D5D8DF]"
            role="tablist"
            aria-label="切换关于与视觉资产面板"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'about'}
              onClick={() => {
                triggerHaptic('tick');
                audioEngine.playMicroSound('tick');
                setActiveTab('about');
              }}
              className={`min-h-[38px] text-[12px] font-prose tracking-[0.1em] transition-colors whitespace-nowrap ${
                activeTab === 'about'
                  ? 'bg-[#14161A] text-[#F5F6F7]'
                  : 'text-[#5C616B] hover:text-[#14161A]'
              }`}
            >
              策展与馆藏
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'visuals'}
              onClick={() => {
                triggerHaptic('tick');
                audioEngine.playMicroSound('tick');
                setActiveTab('visuals');
              }}
              className={`min-h-[38px] text-[12px] font-prose tracking-[0.08em] transition-colors whitespace-nowrap ${
                activeTab === 'visuals'
                  ? 'bg-[#14161A] text-[#F5F6F7]'
                  : 'text-[#5C616B] hover:text-[#14161A]'
              }`}
            >
              视觉图库{importedCount > 0 ? ` · ${importedCount}` : ''}
            </button>
          </div>
        </div>

        {/* Tab 1: Curatorial Statement & Progress */}
        {activeTab === 'about' ? (
          <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-5 space-y-6">
            <div className="space-y-3">
              <p className="font-archival text-[10px] tracking-[0.2em] text-[#6B717C]">
                CURATORIAL STATEMENT · 策展前言
              </p>
              <p className="font-prose text-[14px] leading-[1.88] text-[#2A2E35]">
                《定影》（FIXER）是一座虚构的微型银盐底片档案室。我们收集那些在城市拆迁、搬家与旧物清理中被遗忘的未冲洗胶卷，为它们配以显影配方、现场光线推演与简短的口述文字。
              </p>
              <p className="font-prose text-[14px] leading-[1.88] text-[#2A2E35]">
                在暗房工序里，「定影」意味着洗去多余的未感光银盐，使已经显现的影像不再惧怕光线，得以长久留存。
              </p>
            </div>

            {/* Reading & Darkroom Progress Summary */}
            <dl className="grid grid-cols-2 gap-4 py-4 border-y border-[#D5D8DF]">
              <div>
                <dt className="font-archival text-[10px] tracking-[0.14em] text-[#6B717C] mb-1">
                  DEVELOPED · 已显影
                </dt>
                <dd className="font-archival text-[22px] text-[#14161A]">
                  {developedCount} / {totalReels}
                </dd>
              </div>
              <div>
                <dt className="font-archival text-[10px] tracking-[0.14em] text-[#6B717C] mb-1">
                  COLLECTED · 印样收藏
                </dt>
                <dd className="font-archival text-[22px] text-[#14161A]">
                  {savedCount} / {totalReels}
                </dd>
              </div>
            </dl>

            {/* Secret Vault Status / Direct Jump */}
            <div className="p-3.5 border border-[#D5D8DF] bg-[#FFFFFF]">
              <p className="font-archival text-[10px] tracking-[0.18em] text-[#C8372D] mb-1">
                SEALED ARCHIVE · 00X
              </p>
              {secretUnlocked ? (
                <div className="flex items-center justify-between gap-3">
                  <p className="font-prose text-[12.5px] text-[#14161A]">
                    隐藏终章《{SECRET_EPILOGUE_REEL.title}》已解封
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      onOpenSecretReel();
                    }}
                    className="min-h-[38px] px-3 py-1.5 bg-[#14161A] text-[#F5F6F7] font-prose text-[12px] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <span>进入</span>
                    <IconArrowRight className="w-3.5 h-3.5 text-[#E54D42]" />
                  </button>
                </div>
              ) : (
                <p className="font-prose text-[12.5px] leading-[1.7] text-[#5C616B]">
                  {knockCount > 0
                    ? `已轻叩暗房徽标 ${knockCount}/${SECRET_KNOCK_THRESHOLD} 次……`
                    : '显影至少 3 卷馆藏底片（或轻触左上角暗房光圈徽标 5 次），即可解封隐藏在暗室红帘后的 00X 终章。'}
                </p>
              )}
            </div>

            {/* Inline Two-Step Reset Action (No window.confirm) */}
            <div className="pt-2 border-t border-[#D5D8DF]">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light');
                    setConfirmReset(true);
                  }}
                  className="min-h-[42px] px-4 py-2 border border-[#D5D8DF] text-[12px] font-prose text-[#5C616B] hover:border-[#C8372D] hover:text-[#C8372D] transition-colors"
                >
                  清空所有显影与印样记录
                </button>
              ) : (
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic('heavy');
                      audioEngine.playMicroSound('tap');
                      onResetArchive();
                      setConfirmReset(false);
                    }}
                    className="min-h-[42px] px-4 py-2 bg-[#C8372D] text-white text-[12px] font-prose"
                  >
                    确认清空记录
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[42px] px-3 py-2 text-[12px] font-prose text-[#5C616B]"
                  >
                    取消
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Tab 2: Dual-Track Local Visual Asset Import Panel */
          <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4 space-y-3.5">
            <p className="font-prose text-[12px] leading-[1.7] text-[#5C616B]">
              上传本地实拍图后，对应画面将无缝切换并自动叠加双色调、银盐微颗粒与暗角质感；未上传时保留纯代码生成式艺术与实验排版。
            </p>

            {VISUAL_ASSET_SLOTS.map((slot) => {
              const imported = importedVisuals[slot.id];
              const matchedReel = ALL_REELS_INCLUDING_SECRET.find(
                (r) => r.id === slot.id
              );

              return (
                <div
                  key={slot.id}
                  className="p-3.5 bg-[#FFFFFF] border border-[#D5D8DF] space-y-3"
                >
                  <div className="flex items-start gap-3">
                    {/* Miniature Live Preview (Shows uploaded photo OR pure-code generative preview) */}
                    <div className="w-[76px] shrink-0 aspect-[4/3] overflow-hidden border border-[#14161A]/15 bg-[#101216]">
                      {slot.id === 'cover' ? (
                        imported?.objectUrl || slot.src ? (
                          <img
                            src={imported?.objectUrl ?? slot.src}
                            alt={slot.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover contrast-105"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-[#0F1012] text-[#ECEEF0]">
                            <span className="font-prose text-[14px] tracking-[0.12em]">
                              定影
                            </span>
                          </div>
                        )
                      ) : matchedReel ? (
                        <SilverGelatinArtwork
                          scene={matchedReel.artworkType}
                          frameCode={matchedReel.frameCode}
                          posterGlyph={matchedReel.posterGlyph}
                          imageUrl={imported?.objectUrl ?? slot.src}
                          filterPreset={slot.filterPreset}
                          alt={slot.title}
                          compact
                          showFilmRebate={false}
                          className="w-full h-full"
                        />
                      ) : null}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 font-archival text-[10px] text-[#5C616B] mb-0.5">
                        <span className="text-[#C8372D]">{slot.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{slot.aspectRatio}</span>
                      </div>
                      <h3 className="font-prose text-[13.5px] font-medium text-[#14161A] truncate">
                        {slot.title}
                      </h3>
                      <p className="font-prose text-[11.5px] text-[#5C616B] truncate mt-0.5">
                        {imported
                          ? `已绑定：${imported.fileName}`
                          : slot.caption}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      ref={(el) => {
                        fileInputRefs.current[slot.id] = el;
                      }}
                      type="file"
                      accept="image/*"
                      hidden
                      aria-hidden="true"
                      tabIndex={-1}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          triggerHaptic('medium');
                          audioEngine.playMicroSound('shutter');
                          onImportVisualFile(slot.id, file);
                        }
                        e.target.value = '';
                      }}
                    />

                    <button
                      type="button"
                      aria-label={`为${slot.title}${imported ? '更换' : '导入'}本地视觉图`}
                      onClick={() => {
                        triggerHaptic('tick');
                        fileInputRefs.current[slot.id]?.click();
                      }}
                      className="min-h-[38px] px-3 py-1.5 border border-[#14161A]/25 text-[#14161A] hover:border-[#14161A] font-prose text-[12px] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                    >
                      <IconUploadAudio className="w-3.5 h-3.5 text-[#C8372D]" />
                      <span>{imported ? '更换本地图片' : '导入本地视觉图'}</span>
                    </button>

                    {imported && (
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic('light');
                          audioEngine.playMicroSound('tap');
                          onClearVisualFile(slot.id);
                        }}
                        className="min-h-[38px] px-2.5 py-1.5 text-[11.5px] font-prose text-[#5C616B] hover:text-[#C8372D] transition-colors whitespace-nowrap"
                      >
                        恢复程序化视觉
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
