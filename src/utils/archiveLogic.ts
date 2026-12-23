import type { ArchivalReel, ExposureMoment, ReelCategory } from '../data/reels';
import { getVisualAssetSlot } from '../data/visualAssets';
import type { ImportedVisualInfo } from './visualAssetStore';

export const DEVELOP_COMPLETION_THRESHOLD = 0.6;
export const SECRET_UNLOCK_DEVELOP_COUNT = 3;
export const SECRET_KNOCK_THRESHOLD = 5;
export const ARCHIVE_STORAGE_KEY = 'fixer_archival_state_v1';

export type AppScreen = 'cover' | 'index' | 'specimen' | 'archive';

export interface ArchiveState {
  developedIds: string[];
  savedIds: string[];
  notesByReelId: Record<string, string>;
  secretUnlocked: boolean;
  revealedRedactions: string[];
}

export function createInitialArchiveState(): ArchiveState {
  return {
    developedIds: [],
    savedIds: [],
    notesByReelId: {},
    secretUnlocked: false,
    revealedRedactions: [],
  };
}

export function filterReels(
  reels: ArchivalReel[],
  category: '全部' | ReelCategory
): ArchivalReel[] {
  if (category === '全部') {
    return reels;
  }
  return reels.filter((reel) => reel.category === category);
}

export function computeDevelopProgress(
  clearedSampleCount: number,
  totalSampleCount: number
): number {
  if (totalSampleCount <= 0) return 0;
  const raw = clearedSampleCount / totalSampleCount;
  return Math.max(0, Math.min(1, raw));
}

export function isDevelopThresholdMet(progress: number): boolean {
  return progress >= DEVELOP_COMPLETION_THRESHOLD;
}

export function getExposurePhaseIndex(sliderValue: number): 0 | 1 | 2 {
  const clamped = Math.max(0, Math.min(100, sliderValue));
  if (clamped < 34) return 0;
  if (clamped < 67) return 1;
  return 2;
}

export function getActiveExposureMoment(
  reel: ArchivalReel,
  sliderValue: number
): ExposureMoment {
  const idx = getExposurePhaseIndex(sliderValue);
  return reel.exposureMoments[idx];
}

function parseEvNumber(evLabel: string): number {
  const match = evLabel.match(/[+-]?\d+(?:\.\d+)?/);
  return match ? Number.parseFloat(match[0]) : 0;
}

/**
 * 连续光学曝光拨轮插值：根据 0..100 连续刻度平滑插值三段光影参数与实时 EV 读数
 */
export function interpolateExposureTone(
  reel: ArchivalReel,
  sliderValue: number
): {
  tone: ExposureMoment['tone'];
  evValue: number;
  evText: string;
} {
  const clamped = Math.max(0, Math.min(100, sliderValue));
  const [m0, m1, m2] = reel.exposureMoments;
  const ev0 = parseEvNumber(m0.evLabel);
  const ev1 = parseEvNumber(m1.evLabel);
  const ev2 = parseEvNumber(m2.evLabel);

  const isLowerHalf = clamped <= 50;
  const a = isLowerHalf ? m0 : m1;
  const b = isLowerHalf ? m1 : m2;
  const t = isLowerHalf ? clamped / 50 : (clamped - 50) / 50;

  const evA = isLowerHalf ? ev0 : ev1;
  const evB = isLowerHalf ? ev1 : ev2;
  const evValue = evA + (evB - evA) * t;
  const roundedEv = Math.round(evValue * 10) / 10;
  const evText =
    roundedEv > 0
      ? `+${roundedEv.toFixed(1)} EV`
      : roundedEv < 0
        ? `${roundedEv.toFixed(1)} EV`
        : '0.0 EV';

  return {
    tone: {
      exposure: a.tone.exposure + (b.tone.exposure - a.tone.exposure) * t,
      contrast: a.tone.contrast + (b.tone.contrast - a.tone.contrast) * t,
      shadowTint: t < 0.5 ? a.tone.shadowTint : b.tone.shadowTint,
      highlightAlpha:
        a.tone.highlightAlpha +
        (b.tone.highlightAlpha - a.tone.highlightAlpha) * t,
    },
    evValue: roundedEv,
    evText,
  };
}

export function isSecretUnlocked(state: ArchiveState): boolean {
  if (state.secretUnlocked) return true;
  const standardDeveloped = state.developedIds.filter(
    (id) => id !== 'reel-00x'
  );
  return standardDeveloped.length >= SECRET_UNLOCK_DEVELOP_COUNT;
}

export function markReelDeveloped(
  state: ArchiveState,
  reelId: string
): ArchiveState {
  if (state.developedIds.includes(reelId)) {
    return state;
  }
  const nextDeveloped = [...state.developedIds, reelId];
  const standardCount = nextDeveloped.filter((id) => id !== 'reel-00x').length;
  return {
    ...state,
    developedIds: nextDeveloped,
    secretUnlocked:
      state.secretUnlocked || standardCount >= SECRET_UNLOCK_DEVELOP_COUNT,
  };
}

export function unlockSecretDoor(state: ArchiveState): ArchiveState {
  if (state.secretUnlocked) return state;
  return {
    ...state,
    secretUnlocked: true,
  };
}

export function toggleRedactionReveal(
  state: ArchiveState,
  redactionId: string
): ArchiveState {
  const exists = state.revealedRedactions.includes(redactionId);
  return {
    ...state,
    revealedRedactions: exists
      ? state.revealedRedactions.filter((id) => id !== redactionId)
      : [...state.revealedRedactions, redactionId],
  };
}

export function toggleReelSaved(
  state: ArchiveState,
  reelId: string
): ArchiveState {
  const exists = state.savedIds.includes(reelId);
  return {
    ...state,
    savedIds: exists
      ? state.savedIds.filter((id) => id !== reelId)
      : [...state.savedIds, reelId],
  };
}

export function updateReelNote(
  state: ArchiveState,
  reelId: string,
  note: string
): ArchiveState {
  const trimmed = note.slice(0, 180);
  return {
    ...state,
    notesByReelId: {
      ...state.notesByReelId,
      [reelId]: trimmed,
    },
  };
}

export function parseStoredArchiveState(raw: string | null): ArchiveState {
  if (!raw) return createInitialArchiveState();
  try {
    const parsed = JSON.parse(raw) as Partial<ArchiveState>;
    const developedIds = Array.isArray(parsed.developedIds)
      ? parsed.developedIds.filter((v): v is string => typeof v === 'string')
      : [];
    const savedIds = Array.isArray(parsed.savedIds)
      ? parsed.savedIds.filter((v): v is string => typeof v === 'string')
      : [];
    const notesByReelId: Record<string, string> = {};
    if (parsed.notesByReelId && typeof parsed.notesByReelId === 'object') {
      for (const [k, v] of Object.entries(parsed.notesByReelId)) {
        if (typeof v === 'string') {
          notesByReelId[k] = v.slice(0, 180);
        }
      }
    }
    const revealedRedactions = Array.isArray(parsed.revealedRedactions)
      ? parsed.revealedRedactions.filter((v): v is string => typeof v === 'string')
      : [];
    const standardCount = developedIds.filter((id) => id !== 'reel-00x').length;
    const secretUnlocked =
      Boolean(parsed.secretUnlocked) ||
      standardCount >= SECRET_UNLOCK_DEVELOP_COUNT;

    return {
      developedIds,
      savedIds,
      notesByReelId,
      secretUnlocked,
      revealedRedactions,
    };
  } catch {
    return createInitialArchiveState();
  }
}

export function serializeArchiveState(state: ArchiveState): string {
  return JSON.stringify(state);
}

export function resolveAudioSlotForScreen(
  screen: AppScreen,
  activeReelId: string | null
): string {
  if (screen === 'specimen' && activeReelId) {
    return activeReelId;
  }
  return 'cover';
}

export function resolveVisualSrc(
  slotId: string,
  importedVisuals: Record<string, ImportedVisualInfo>,
  directOverride?: string
): string | undefined {
  if (importedVisuals[slotId]?.objectUrl) {
    return importedVisuals[slotId].objectUrl;
  }
  if (directOverride) {
    return directOverride;
  }
  return getVisualAssetSlot(slotId).src;
}
