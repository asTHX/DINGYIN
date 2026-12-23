import { getAudioTrackSlot, type AudioTrackSlot } from '../data/audioTracks';

export type MicroSoundType =
  | 'tap'
  | 'tick'
  | 'shutter'
  | 'develop'
  | 'tear'
  | 'stamp'
  | 'advance';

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

const BGM_NOMINAL_VOLUME = 0.56;

/**
 * 暗房分层混音声音引擎（100% 免费客户端方案）：
 * - BGM 轨道：内置 8 首无缝循环配乐或用户本地导入 MP3/WAV，切换页面自动等响感平滑淡入淡出
 * - 独立 SFX 总线（sfxGain + DynamicsCompressor 柔限幅）：与 BGM 彻底分离并提升拟音清晰度，
 *   提供机械双幕快门、湿纸擦拭摩擦、精密曝光刻度拨轮 tick、胶片过片棘轮与朱砂印章落印声
 */
class FixerAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private activeAmbient: AmbientCluster | null = null;
  private pendingCleanupTimers: Set<number> = new Set();
  private wipeNoiseBuffer: AudioBuffer | null = null;
  private lastWipeSoundAt = 0;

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

      // Dedicated tactile SFX bus with gentle limiter so foley reads clearly over BGM without harshness
      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 14;
      limiter.ratio.value = 4;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.09;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 1.15;
      this.sfxGain.connect(limiter);
      limiter.connect(this.masterGain);

      this.wipeNoiseBuffer = this.createNoiseBuffer(this.ctx, 'pink', 1.2);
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
    color: 'pink' | 'brown',
    durationSec = 3
  ): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(256, Math.floor(sampleRate * durationSec));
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
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.055;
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
    if (this.currentAudioEl && this.currentExternalSrc === src) {
      this.currentAudioEl.muted = this.isMuted;
      if (this.currentAudioEl.paused) {
        void this.currentAudioEl
          .play()
          .then(() => {
            if (this.currentAudioEl && this.currentExternalSrc === src) {
              this.fadeAudioElement(
                this.currentAudioEl,
                this.isMuted ? 0 : BGM_NOMINAL_VOLUME,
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
          this.fadeAudioElement(
            audio,
            this.isMuted ? 0 : BGM_NOMINAL_VOLUME,
            720
          );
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
        this.isMuted ? 0 : BGM_NOMINAL_VOLUME,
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
   * 擦拭显影时的柔和湿纸摩擦拟音（与手指滑动速度成比例，自动节流防过载）
   */
  public playWipeFriction(speedPx = 12): void {
    if (this.isMuted) return;
    const nowPerf = performance.now();
    if (nowPerf - this.lastWipeSoundAt < 58) return;
    this.lastWipeSoundAt = nowPerf;

    this.unlock();
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;
    if (!this.wipeNoiseBuffer) {
      this.wipeNoiseBuffer = this.createNoiseBuffer(this.ctx, 'pink', 1.2);
    }

    const ctx = this.ctx;
    const now = ctx.currentTime;
    const normSpeed = Math.max(0.25, Math.min(1, speedPx / 26));

    const src = ctx.createBufferSource();
    src.buffer = this.wipeNoiseBuffer;
    const offset = Math.random() * 0.85;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680 + normSpeed * 640, now);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    const peak = 0.14 + normSpeed * 0.11;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.016);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.082);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now, offset, 0.09);
  }

  /**
   * 独立混音的高清晰度暗房物理拟音（可穿透背景音乐且克制耐听）
   */
  public playMicroSound(type: MicroSoundType): void {
    if (this.isMuted) return;
    this.unlock();
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const bus = this.sfxGain;
    const now = ctx.currentTime;

    if (type === 'tap') {
      // Tactile damped mechanical switch click
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(175, now + 0.026);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.042);
      return;
    }

    if (type === 'tick') {
      // Halide-style crisp precision aperture/dial detent click
      const oscHi = ctx.createOscillator();
      const gainHi = ctx.createGain();
      oscHi.type = 'sine';
      oscHi.frequency.setValueAtTime(2150, now);
      oscHi.frequency.exponentialRampToValueAtTime(760, now + 0.014);

      gainHi.gain.setValueAtTime(0.0001, now);
      gainHi.gain.linearRampToValueAtTime(0.2, now + 0.002);
      gainHi.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

      oscHi.connect(gainHi);
      gainHi.connect(bus);
      oscHi.start(now);
      oscHi.stop(now + 0.022);

      const oscBody = ctx.createOscillator();
      const gainBody = ctx.createGain();
      oscBody.type = 'triangle';
      oscBody.frequency.setValueAtTime(420, now);
      oscBody.frequency.exponentialRampToValueAtTime(140, now + 0.018);
      gainBody.gain.setValueAtTime(0.0001, now);
      gainBody.gain.linearRampToValueAtTime(0.11, now + 0.002);
      gainBody.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

      oscBody.connect(gainBody);
      gainBody.connect(bus);
      oscBody.start(now);
      oscBody.stop(now + 0.026);
      return;
    }

    if (type === 'shutter') {
      // Authentic two-curtain mechanical SLR shutter snap
      const triggerCurtain = (delay: number, freq: number, level: number) => {
        const t = now + delay;
        const dur = 0.045;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 3.2);
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;

        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(freq, t);
        bp.Q.value = 1.6;

        const g = ctx.createGain();
        g.gain.setValueAtTime(level, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

        src.connect(bp);
        bp.connect(g);
        g.connect(bus);
        src.start(t);

        const body = ctx.createOscillator();
        const bodyG = ctx.createGain();
        body.type = 'triangle';
        body.frequency.setValueAtTime(freq * 0.18, t);
        body.frequency.exponentialRampToValueAtTime(68, t + 0.032);
        bodyG.gain.setValueAtTime(level * 0.65, t);
        bodyG.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);
        body.connect(bodyG);
        bodyG.connect(bus);
        body.start(t);
        body.stop(t + 0.04);
      };

      triggerCurtain(0, 2100, 0.28);
      triggerCurtain(0.022, 1180, 0.22);
      return;
    }

    if (type === 'advance') {
      // 35mm manual film-advance ratchet click sequence (for redacted note reveal)
      const offsets = [0, 0.034, 0.068, 0.112];
      offsets.forEach((dt, i) => {
        const t = now + dt;
        const isFinal = i === offsets.length - 1;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = isFinal ? 'triangle' : 'square';
        osc.frequency.setValueAtTime(isFinal ? 920 : 1520 + i * 140, t);
        osc.frequency.exponentialRampToValueAtTime(isFinal ? 240 : 480, t + 0.02);

        const filt = ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.setValueAtTime(isFinal ? 1100 : 2200, t);
        filt.Q.value = 1.5;

        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(isFinal ? 0.24 : 0.15, t + 0.002);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);

        osc.connect(filt);
        filt.connect(g);
        g.connect(bus);
        osc.start(t);
        osc.stop(t + 0.028);
      });
      return;
    }

    if (type === 'stamp') {
      // Crisp rubber-and-wood archival seal thud ("已定影" stamp)
      const thud = ctx.createOscillator();
      const thudGain = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(155, now);
      thud.frequency.exponentialRampToValueAtTime(48, now + 0.095);
      thudGain.gain.setValueAtTime(0.0001, now);
      thudGain.gain.linearRampToValueAtTime(0.34, now + 0.004);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      thud.connect(thudGain);
      thudGain.connect(bus);
      thud.start(now);
      thud.stop(now + 0.12);

      // Paper-ink contact slap
      const dur = 0.065;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / ch.length, 2.2);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1080, now);
      bp.Q.value = 1.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.24, now);
      ng.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(bus);
      src.start(now);
      return;
    }

    if (type === 'tear') {
      // Perforated fiber paper tear burst
      const duration = 0.15;
      const buffer = ctx.createBuffer(
        1,
        Math.floor(ctx.sampleRate * duration),
        ctx.sampleRate
      );
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const env = Math.pow(1 - i / data.length, 1.3);
        data[i] = (Math.random() * 2 - 1) * env;
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1650, now);
      filter.Q.value = 1.1;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      src.start(now);
      return;
    }

    if (type === 'develop') {
      // Warm luminous silver-gelatin completion resonance (D4 + A4 + F#5 gentle harmonics)
      const tones = [
        { freq: 293.66, delay: 0, peak: 0.14 },
        { freq: 440.0, delay: 0.055, peak: 0.12 },
        { freq: 587.33, delay: 0.11, peak: 0.085 },
      ];
      tones.forEach(({ freq, delay, peak }) => {
        const t = now + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(peak, t + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
        osc.connect(gain);
        gain.connect(bus);
        osc.start(t);
        osc.stop(t + 1.1);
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
      this.sfxGain = null;
      this.wipeNoiseBuffer = null;
    }
  }
}

export const audioEngine = new FixerAudioEngine();
