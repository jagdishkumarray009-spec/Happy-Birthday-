import { HAPPY_BIRTHDAY_MELODY, clampTimelineRange } from './birthdayLogic';
import {
  deleteCustomMusic,
  loadCustomMusic,
  saveCustomMusic,
  updateCustomMusicSettings,
} from './musicStorage';

export interface MusicPlaybackSnapshot {
  isPlaying: boolean;
  hasCustomTrack: boolean;
  trackName: string | null;
  currentTime: number;
  duration: number;
  startTime: number;
  endTime: number;
  volume: number;
  autoPlay: boolean;
  autoplayBlocked: boolean;
}

type MusicListener = (snapshot: MusicPlaybackSnapshot) => void;

/**
 * Dual-mode birthday audio engine:
 * - Plays a custom uploaded audio track (persisted in IndexedDB) with live seek, trim start/end loop, volume, and auto-start.
 * - Falls back seamlessly to the synthesized celesta "Happy Birthday" melody when no custom song is uploaded.
 * - Always provides crisp Web Audio celebratory sound effects on top.
 */
class BirthdayAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private noteIndex = 0;
  private isSynthPlaying = false;

  private audioEl: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;
  private hasCustomTrack = false;
  private trackName: string | null = null;
  private startTime = 0;
  private endTime = 0;
  private duration = 0;
  private volume = 0.75;
  private autoPlay = true;
  private autoplayBlocked = false;
  private initialized = false;
  private listeners = new Set<MusicListener>();

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioEl) {
      const el = new Audio();
      el.preload = 'metadata';
      el.volume = this.volume;

      el.addEventListener('loadedmetadata', () => {
        if (Number.isFinite(el.duration) && el.duration > 0) {
          this.duration = el.duration;
          const clamped = clampTimelineRange(
            this.startTime,
            this.endTime > 0 ? this.endTime : el.duration,
            el.duration,
          );
          this.startTime = clamped.startTime;
          this.endTime = clamped.endTime;
          if (el.currentTime < this.startTime || el.currentTime >= this.endTime) {
            el.currentTime = this.startTime;
          }
          this.emit();
        }
      });

      el.addEventListener('timeupdate', () => {
        const effectiveEnd = this.endTime > 0 ? this.endTime : el.duration;
        if (effectiveEnd > 0 && el.currentTime >= effectiveEnd - 0.08) {
          el.currentTime = this.startTime;
          if (!el.paused) {
            el.play().catch(() => {});
          }
        }
        this.emit();
      });

      el.addEventListener('play', () => {
        this.autoplayBlocked = false;
        this.emit();
      });

      el.addEventListener('pause', () => {
        this.emit();
      });

      el.addEventListener('ended', () => {
        el.currentTime = this.startTime;
        el.play().catch(() => {});
      });

      this.audioEl = el;
    }
    return this.audioEl;
  }

  public getSnapshot(): MusicPlaybackSnapshot {
    const isPlaying = this.hasCustomTrack
      ? Boolean(this.audioEl && !this.audioEl.paused)
      : this.isSynthPlaying;
    return {
      isPlaying,
      hasCustomTrack: this.hasCustomTrack,
      trackName: this.trackName,
      currentTime: this.audioEl ? this.audioEl.currentTime : 0,
      duration: this.duration,
      startTime: this.startTime,
      endTime: this.endTime,
      volume: this.volume,
      autoPlay: this.autoPlay,
      autoplayBlocked: this.autoplayBlocked,
    };
  }

  public subscribe(listener: MusicListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public async initFromStorage(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    const stored = await loadCustomMusic();
    if (!stored) {
      this.emit();
      return;
    }

    this.applyBlob(stored.blob, stored.name, {
      startTime: stored.startTime,
      endTime: stored.endTime,
      volume: stored.volume,
      autoPlay: stored.autoPlay,
    });

    if (stored.autoPlay) {
      await this.tryAutoStartOnOpen();
    }
  }

  private applyBlob(
    blob: Blob,
    name: string,
    opts: { startTime?: number; endTime?: number; volume?: number; autoPlay?: boolean },
  ): void {
    this.stopSynthMusic();
    const el = this.ensureAudioElement();
    if (!el) return;

    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
    }
    this.objectUrl = URL.createObjectURL(blob);
    this.hasCustomTrack = true;
    this.trackName = name;
    this.startTime = Math.max(0, opts.startTime ?? 0);
    this.endTime = Math.max(0, opts.endTime ?? 0);
    this.volume = Math.max(0, Math.min(1, opts.volume ?? this.volume));
    this.autoPlay = opts.autoPlay !== false;
    this.duration = 0;

    el.src = this.objectUrl;
    el.volume = this.volume;
    el.load();
    this.emit();
  }

  public async uploadCustomTrack(file: File): Promise<boolean> {
    if (!file.type.startsWith('audio/')) return false;
    this.applyBlob(file, file.name, {
      startTime: 0,
      endTime: 0,
      volume: this.volume,
      autoPlay: true,
    });
    await saveCustomMusic({
      name: file.name,
      mimeType: file.type,
      blob: file,
      startTime: 0,
      endTime: 0,
      volume: this.volume,
      autoPlay: true,
    });
    await this.startMusic();
    return true;
  }

  public async removeCustomTrack(): Promise<void> {
    const wasPlaying = this.getPlaying();
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.removeAttribute('src');
      this.audioEl.load();
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
    this.hasCustomTrack = false;
    this.trackName = null;
    this.startTime = 0;
    this.endTime = 0;
    this.duration = 0;
    this.autoplayBlocked = false;
    await deleteCustomMusic();
    if (wasPlaying) {
      this.startSynthMusic();
    }
    this.emit();
  }

  public seek(seconds: number): void {
    if (!this.hasCustomTrack || !this.audioEl) return;
    const maxTime = this.duration > 0 ? this.duration : seconds;
    const clamped = Math.max(0, Math.min(maxTime, seconds));
    this.audioEl.currentTime = clamped;
    this.emit();
  }

  public restartClip(): void {
    if (this.hasCustomTrack && this.audioEl) {
      this.audioEl.currentTime = this.startTime;
      this.audioEl.play().catch(() => {});
      this.emit();
    } else {
      this.noteIndex = 0;
      this.startSynthMusic();
    }
  }

  public setTimelineRange(startTime: number, endTime: number): void {
    const clamped = clampTimelineRange(startTime, endTime, this.duration);
    this.startTime = clamped.startTime;
    this.endTime = clamped.endTime;
    if (this.audioEl) {
      if (this.audioEl.currentTime < this.startTime || this.audioEl.currentTime > this.endTime) {
        this.audioEl.currentTime = this.startTime;
      }
    }
    if (this.hasCustomTrack) {
      updateCustomMusicSettings({ startTime: this.startTime, endTime: this.endTime }).catch(() => {});
    }
    this.emit();
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.audioEl) {
      this.audioEl.volume = this.volume;
    }
    if (this.masterGain) {
      this.masterGain.gain.value = 0.05 + this.volume * 0.3;
    }
    if (this.hasCustomTrack) {
      updateCustomMusicSettings({ volume: this.volume }).catch(() => {});
    }
    this.emit();
  }

  public setAutoPlay(enabled: boolean): void {
    this.autoPlay = enabled;
    if (this.hasCustomTrack) {
      updateCustomMusicSettings({ autoPlay: enabled }).catch(() => {});
    }
    this.emit();
  }

  public async tryAutoStartOnOpen(): Promise<boolean> {
    if (!this.hasCustomTrack || !this.autoPlay || !this.audioEl) {
      return false;
    }
    try {
      if (this.audioEl.currentTime < this.startTime) {
        this.audioEl.currentTime = this.startTime;
      }
      await this.audioEl.play();
      this.autoplayBlocked = false;
      this.emit();
      return true;
    } catch {
      // Browser blocked autoplay until first user gesture
      this.autoplayBlocked = true;
      this.emit();
      return false;
    }
  }

  public getPlaying(): boolean {
    if (this.hasCustomTrack && this.audioEl) {
      return !this.audioEl.paused;
    }
    return this.isSynthPlaying;
  }

  public async startMusic(): Promise<void> {
    if (this.hasCustomTrack && this.audioEl) {
      this.stopSynthMusic();
      const effectiveEnd = this.endTime > 0 ? this.endTime : this.duration;
      if (
        this.audioEl.currentTime < this.startTime ||
        (effectiveEnd > 0 && this.audioEl.currentTime >= effectiveEnd - 0.1)
      ) {
        this.audioEl.currentTime = this.startTime;
      }
      try {
        await this.audioEl.play();
        this.autoplayBlocked = false;
      } catch {
        this.autoplayBlocked = true;
      }
      this.emit();
      return;
    }
    this.startSynthMusic();
  }

  private startSynthMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isSynthPlaying) return;
    this.isSynthPlaying = true;
    this.noteIndex = 0;
    this.scheduleNextNote();
    this.emit();
  }

  private stopSynthMusic(): void {
    this.isSynthPlaying = false;
    if (this.musicTimer !== null) {
      window.clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public stopMusic(): void {
    if (this.hasCustomTrack && this.audioEl) {
      this.audioEl.pause();
    }
    this.stopSynthMusic();
    this.emit();
  }

  public toggleMusic(): boolean {
    if (this.getPlaying()) {
      this.stopMusic();
      return false;
    }
    this.startMusic();
    return true;
  }

  private scheduleNextNote(): void {
    if (!this.isSynthPlaying || !this.ctx || !this.masterGain) return;

    const note = HAPPY_BIRTHDAY_MELODY[this.noteIndex];
    const beatMs = 420;
    const durationSec = Math.max(0.18, (note.beats * beatMs) / 1000);
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(note.freq, now);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(note.freq * 2, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.value = 0.28;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.35, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec * 1.15);

    osc1.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec * 1.25);
    osc2.stop(now + durationSec * 1.25);

    this.noteIndex = (this.noteIndex + 1) % HAPPY_BIRTHDAY_MELODY.length;
    const pauseExtra = this.noteIndex === 0 ? 700 : 0;
    this.musicTimer = window.setTimeout(
      () => this.scheduleNextNote(),
      note.beats * beatMs + pauseExtra,
    );
  }

  public playUnlockChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const freqs = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    freqs.forEach((f, idx) => {
      const now = ctx.currentTime + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.28, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.9);
    });
  }

  public playWrongPasswordTone(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(175, now + 0.24);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.2, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playBlowCandles(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const bufferSize = Math.floor(ctx.sampleRate * 0.55);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.5);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.32, ctx.currentTime + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.52);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start();

    [783.99, 987.77, 1174.66].forEach((f, idx) => {
      const now = ctx.currentTime + 0.35 + idx * 0.09;
      const osc = ctx.createOscillator();
      const og = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      og.gain.setValueAtTime(0.0001, now);
      og.gain.exponentialRampToValueAtTime(0.18, now + 0.03);
      og.gain.exponentialRampToValueAtTime(0.0008, now + 0.9);
      osc.connect(og);
      og.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.95);
    });
  }

  public playCakeCut(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const now = ctx.currentTime + i * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.28, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.68);
    });
  }

  public playGiftOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const notes = [440, 554.37, 659.25, 880, 1108.73, 1318.5];
    notes.forEach((f, i) => {
      const now = ctx.currentTime + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.26, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.05);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.1);
    });
  }

  public playFireworkPop(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const bufferSize = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 2.2);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(650, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.22);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start();
  }
}

export const audioEngine = new BirthdayAudioEngine();
