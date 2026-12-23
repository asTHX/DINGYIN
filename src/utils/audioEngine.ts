import { getAudioTrackSlot, type AudioTrackSlot } from '../data/audioTracks';

export type MicroSoundType = 'tap' | 'tick' | 'shutter' | 'develop' | 'tear';

export interface ImportedTrackInfo {
  slotId: string;
  fileName: string;
  objectUrl: string;
}

interface AmbientCluster {
  gain: GainNode;
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
}

/**
 * 极克制声音引擎（100% 免费客户端方案）：
 * - 未导入外部音频时，使用 Web Audio API 合成随场景温度变化的低电平呼吸式暗房声场与极微弱拟音
 * - 支持为全部 8 个场景槽位导入本地 MP3 / WAV / OGG 配乐，切换页面自动等响感平滑淡入淡出
 * - 严格托管所有定时器、Audio 元素与节点引用，确保零泄漏与快速切页无串音
 */
class FixerAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeAmbient: AmbientCluster | null = null;
  private pendingCleanupTimers: Set<number> = new Set();

  private activeSlotId = 'cover';
  private isPlaying = false;
  private isMuted = false;

  private importedTracks: Map<string, ImportedTrackInfo> = new Map();
  private currentAudioEl: HTMLAudioElement | null = null;
  private currentExternalSrc: string | null = null;
  private activeFadeTimers: Map<HTMLAudioElement, number> = new Map();
  private fadingOutEls: Set<HTMLAudioElement> = new Set();

  private getSlot(slotId: string): AudioTrackSlot {
    return getAudioTrackSlot(slotId);
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.isMuted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private scheduleTimer(fn: () => void, delayMs: number): void {
    const id = window.setTimeout(() => {
      this.pendingCleanupTimers.delete(id);
      fn();
    }, delayMs);
    this.pendingCleanupTimers.add(id);
  }

  private createNoiseBuffer(
    ctx: AudioContext,
    color: 'pink' | 'brown'
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    if (color === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 2.4;
      }
    } else {
      let b0 = 0,
        b1 = 0,
        b2 = 0,
        b3 = 0,
        b4 = 0,
        b5 = 0,
        b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  private disposeAmbientCluster(cluster: AmbientCluster): void {
    for (const src of cluster.sources) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    for (const node of cluster.nodes) {
      try {
        node.disconnect();
      } catch {
        // already disconnected
      }
    }
    try {
      cluster.gain.disconnect();
    } catch {
      // already disconnected
    }
  }

  private startAmbientBed(slot: AudioTrackSlot): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    this.stopAmbientBed(true);

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const profile = slot.ambientProfile;

    const clusterGain = ctx.createGain();
    clusterGain.gain.setValueAtTime(0.0001, now);
    clusterGain.gain.linearRampToValueAtTime(1, now + 0.95);
    clusterGain.connect(this.masterGain);

    // 1. Gently breathing room / tape / weather noise floor
    const noiseBuf = this.createNoiseBuffer(ctx, profile.noiseColor);
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuf;
    noiseSource.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'lowpass';
    noiseFilter.frequency.setValueAtTime(profile.filterHz, now);
    noiseFilter.Q.value = 0.7;

    const noiseLevel = ctx.createGain();
    noiseLevel.gain.value = profile.noiseGain;

    // Subtle slow breathing LFO on filter cutoff (evokes tray ripples / distant wind)
    const filterLfo = ctx.createOscillator();
    filterLfo.type = 'sine';
    filterLfo.frequency.setValueAtTime(profile.lfoRateHz, now);

    const filterLfoDepth = ctx.createGain();
    filterLfoDepth.gain.value = profile.filterHz * 0.14;
    filterLfo.connect(filterLfoDepth);
    filterLfoDepth.connect(noiseFilter.frequency);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseLevel);
    noiseLevel.connect(clusterGain);

    // 2. Ultra-restrained harmonic chamber resonance (sub-root + fifth + whisper overtone)
    const droneGain = ctx.createGain();
    droneGain.gain.value = profile.droneGain;

    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 260;

    const oscRoot = ctx.createOscillator();
    oscRoot.type = 'sine';
    oscRoot.frequency.setValueAtTime(profile.droneHz, now);

    const oscFifth = ctx.createOscillator();
    oscFifth.type = 'sine';
    oscFifth.frequency.setValueAtTime(profile.harmonicHz, now);

    const fifthGain = ctx.createGain();
    fifthGain.gain.value = 0.34;

    // Whisper-soft high overtone shimmer that swells slowly
    const oscShimmer = ctx.createOscillator();
    oscShimmer.type = 'sine';
    oscShimmer.frequency.setValueAtTime(profile.shimmerHz, now);

    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.0022, now);

    const shimmerLfo = ctx.createOscillator();
    shimmerLfo.type = 'sine';
    shimmerLfo.frequency.setValueAtTime(profile.lfoRateHz * 0.65, now);

    const shimmerLfoDepth = ctx.createGain();
    shimmerLfoDepth.gain.value = 0.0018;
    shimmerLfo.connect(shimmerLfoDepth);
    shimmerLfoDepth.connect(shimmerGain.gain);

    oscRoot.connect(droneFilter);
    oscFifth.connect(fifthGain);
    fifthGain.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(clusterGain);

    oscShimmer.connect(shimmerGain);
    shimmerGain.connect(clusterGain);

    const sources: AudioScheduledSourceNode[] = [
      noiseSource,
      filterLfo,
      oscRoot,
      oscFifth,
      oscShimmer,
      shimmerLfo,
    ];
    for (const src of sources) {
      src.start(now);
    }

    this.activeAmbient = {
      gain: clusterGain,
      sources,
      nodes: [
        noiseFilter,
        noiseLevel,
        filterLfoDepth,
        droneGain,
        droneFilter,
        fifthGain,
        shimmerGain,
        shimmerLfoDepth,
      ],
    };
  }

  private stopAmbientBed(smooth = true): void {
    const oldCluster = this.activeAmbient;
    this.activeAmbient = null;
    if (!oldCluster) return;

    if (this.ctx && smooth) {
      const now = this.ctx.currentTime;
      oldCluster.gain.gain.cancelScheduledValues(now);
      oldCluster.gain.gain.setValueAtTime(
        Math.max(0.0001, oldCluster.gain.gain.value),
        now
      );
      oldCluster.gain.gain.linearRampToValueAtTime(0.0001, now + 0.52);
      this.scheduleTimer(() => {
        this.disposeAmbientCluster(oldCluster);
      }, 560);
    } else {
      this.disposeAmbientCluster(oldCluster);
    }
  }

  private clearFadeForElement(audio: HTMLAudioElement): void {
    const existing = this.activeFadeTimers.get(audio);
    if (existing !== undefined) {
      window.clearInterval(existing);
      this.activeFadeTimers.delete(audio);
    }
  }

  private fadeAudioElement(
    audio: HTMLAudioElement,
    targetVol: number,
    durationMs: number,
    onDone?: () => void
  ): void {
    this.clearFadeForElement(audio);
    const startVol = audio.volume;
    const steps = 20;
    const interval = Math.max(16, Math.floor(durationMs / steps));
    let currentStep = 0;

    const timer = window.setInterval(() => {
      currentStep += 1;
      const t = Math.min(1, currentStep / steps);
      // Smooth ease-in-out curve for musical crossfade transitions
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const next = startVol + (targetVol - startVol) * eased;
      audio.volume = Math.max(0, Math.min(1, next));
      if (t >= 1) {
        this.clearFadeForElement(audio);
        onDone?.();
      }
    }, interval);

    this.activeFadeTimers.set(audio, timer);
  }

  private stopExternalAudio(smooth = true): void {
    const prev = this.currentAudioEl;
    this.currentAudioEl = null;
    this.currentExternalSrc = null;
    if (!prev) return;

    if (smooth) {
      this.fadingOutEls.add(prev);
      this.fadeAudioElement(prev, 0, 480, () => {
        prev.pause();
        prev.currentTime = 0;
        this.fadingOutEls.delete(prev);
      });
    } else {
      this.clearFadeForElement(prev);
      prev.pause();
      prev.currentTime = 0;
      this.fadingOutEls.delete(prev);
    }
  }

  private startExternalAudio(src: string): void {
    // Keep playing seamlessly without restarting if already playing the exact same track
    if (this.currentAudioEl && this.currentExternalSrc === src) {
      this.currentAudioEl.muted = this.isMuted;
      if (this.currentAudioEl.paused) {
        void this.currentAudioEl
          .play()
          .then(() => {
            if (this.currentAudioEl && this.currentExternalSrc === src) {
              this.fadeAudioElement(
                this.currentAudioEl,
                this.isMuted ? 0 : 0.68,
                520
              );
            }
          })
          .catch(() => {
            // Browser autoplay restriction prior to explicit gesture
          });
      }
      return;
    }

    this.stopExternalAudio(true);
    const audio = new Audio(src);
    audio.loop = true;
    audio.volume = 0;
    audio.muted = this.isMuted;
    this.currentAudioEl = audio;
    this.currentExternalSrc = src;
    void audio
      .play()
      .then(() => {
        if (this.currentAudioEl === audio) {
          this.fadeAudioElement(audio, this.isMuted ? 0 : 0.68, 720);
        } else {
          audio.pause();
        }
      })
      .catch(() => {
        // Browser autoplay policy prior to explicit user gesture
      });
  }

  private syncActiveSource(): void {
    if (!this.isPlaying) {
      this.stopAmbientBed(true);
      this.stopExternalAudio(true);
      return;
    }

    const slot = this.getSlot(this.activeSlotId);
    const imported = this.importedTracks.get(this.activeSlotId);
    const src = imported?.objectUrl ?? slot.src;

    if (src) {
      this.stopAmbientBed(true);
      this.startExternalAudio(src);
    } else {
      this.stopExternalAudio(true);
      this.startAmbientBed(slot);
    }
  }

  public setActiveSlot(slotId: string): void {
    if (this.activeSlotId === slotId) return;
    this.activeSlotId = slotId;
    if (this.isPlaying) {
      this.syncActiveSource();
    }
  }

  public togglePlay(): boolean {
    this.unlock();
    this.isPlaying = !this.isPlaying;
    this.syncActiveSource();
    return this.isPlaying;
  }

  public setPlaying(playing: boolean): void {
    if (this.isPlaying === playing) return;
    this.unlock();
    this.isPlaying = playing;
    this.syncActiveSource();
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(
        this.isMuted ? 0 : 1,
        now + 0.18
      );
    }
    if (this.currentAudioEl) {
      this.currentAudioEl.muted = this.isMuted;
      this.fadeAudioElement(
        this.currentAudioEl,
        this.isMuted ? 0 : 0.68,
        220
      );
    }
    return this.isMuted;
  }

  public importTrackFile(slotId: string, file: File): ImportedTrackInfo {
    const existing = this.importedTracks.get(slotId);
    if (existing) {
      URL.revokeObjectURL(existing.objectUrl);
    }
    const objectUrl = URL.createObjectURL(file);
    const info: ImportedTrackInfo = {
      slotId,
      fileName: file.name,
      objectUrl,
    };
    this.importedTracks.set(slotId, info);
    if (this.activeSlotId === slotId) {
      this.isPlaying = true;
      this.syncActiveSource();
    }
    return info;
  }

  public clearImportedTrack(slotId: string): void {
    const existing = this.importedTracks.get(slotId);
    if (existing) {
      URL.revokeObjectURL(existing.objectUrl);
      this.importedTracks.delete(slotId);
    }
    if (this.activeSlotId === slotId && this.isPlaying) {
      this.syncActiveSource();
    }
  }

  public getImportedMap(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of this.importedTracks.entries()) {
      out[k] = v.fileName;
    }
    return out;
  }

  public getState(): {
    isPlaying: boolean;
    isMuted: boolean;
    activeSlotId: string;
  } {
    return {
      isPlaying: this.isPlaying,
      isMuted: this.isMuted,
      activeSlotId: this.activeSlotId,
    };
  }

  /**
   * 极微弱、克制的交互拟音（柔和快门 / 纸页撕开 / 光学刻度轻触）
   */
  public playMicroSound(type: MicroSoundType): void {
    if (this.isMuted) return;
    this.unlock();
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;

    if (type === 'tap' || type === 'tick') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(type === 'tick' ? 760 : 520, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.028);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(
        type === 'tick' ? 0.022 : 0.028,
        now + 0.004
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.034);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.04);
      return;
    }

    if (type === 'shutter' || type === 'tear') {
      const duration = type === 'tear' ? 0.14 : 0.065;
      const sampleRate = this.ctx.sampleRate;
      const buffer = this.ctx.createBuffer(
        1,
        Math.floor(sampleRate * duration),
        sampleRate
      );
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const env = Math.pow(1 - i / data.length, type === 'tear' ? 1.4 : 2.8);
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(type === 'tear' ? 1450 : 980, now);
      filter.Q.value = type === 'tear' ? 1.1 : 1.8;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(type === 'tear' ? 0.05 : 0.042, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      return;
    }

    if (type === 'develop') {
      const freqs = [220, 329.63];
      freqs.forEach((f, i) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + i * 0.045);
        gain.gain.setValueAtTime(0.0001, now + i * 0.045);
        gain.gain.linearRampToValueAtTime(0.02, now + i * 0.045 + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.74);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + i * 0.045);
        osc.stop(now + 0.78);
      });
    }
  }

  public dispose(): void {
    for (const timerId of this.pendingCleanupTimers) {
      window.clearTimeout(timerId);
    }
    this.pendingCleanupTimers.clear();

    for (const timerId of this.activeFadeTimers.values()) {
      window.clearInterval(timerId);
    }
    this.activeFadeTimers.clear();

    for (const el of this.fadingOutEls) {
      el.pause();
      el.currentTime = 0;
    }
    this.fadingOutEls.clear();

    this.stopAmbientBed(false);
    this.stopExternalAudio(false);

    for (const item of this.importedTracks.values()) {
      URL.revokeObjectURL(item.objectUrl);
    }
    this.importedTracks.clear();

    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const audioEngine = new FixerAudioEngine();
