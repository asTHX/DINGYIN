export type HapticType = 'tick' | 'light' | 'medium' | 'heavy';

interface AndroidBridge {
  haptic?: (type: HapticType) => void;
}

declare global {
  interface Window {
    AndroidBridge?: AndroidBridge;
  }
}

const VIBRATION_PATTERNS: Record<HapticType, number | number[]> = {
  tick: 8,
  light: 14,
  medium: 24,
  heavy: [18, 24, 34],
};

/**
 * 触发触控震动反馈：优先调用 AndroidBridge 原生震动接口，
 * 浏览器端自动降级至 navigator.vibrate。
 */
export function triggerHaptic(type: HapticType): void {
  try {
    if (typeof window !== 'undefined' && window.AndroidBridge?.haptic) {
      window.AndroidBridge.haptic(type);
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(VIBRATION_PATTERNS[type]);
    }
  } catch {
    // Ignore environments where haptics are restricted or unavailable
  }
}
