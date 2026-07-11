import { Injectable, signal } from '@angular/core';
import { buzzSpec, cheerSpec, popSpec, sadSpec, SoundSpec } from './core/sound';

const MUTE_KEY = 'spotted.muted';

/** Read the persisted mute choice; storage can be absent (Node tests) or throw
 *  (private browsing) — default to sound on. */
function readMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

/**
 * Realises the pure `core/sound` recipes with Web Audio. Everything is synthesised
 * (no audio assets): each `Tone` becomes an oscillator with a fast-attack /
 * exponential-decay gain envelope, each `Sparkle` a bandpassed white-noise burst.
 *
 * The `AudioContext` is created lazily and resumed inside user gestures — the
 * store calls `unlock()` from the start button so timer-driven sounds (the
 * times-up sad slide fires from the clock, not a tap) are already unlocked.
 * Environments without Web Audio (Node unit tests) silently no-op.
 */
@Injectable({ providedIn: 'root' })
export class SoundService {
  /** Parent-facing kill switch, persisted across sessions. */
  readonly muted = signal(readMuted());

  private ctx: AudioContext | null = null;
  private noise: AudioBuffer | null = null;

  toggleMuted(): void {
    const m = !this.muted();
    this.muted.set(m);
    try {
      localStorage.setItem(MUTE_KEY, m ? '1' : '0');
    } catch {
      /* storage unavailable — the toggle still works for this session */
    }
  }

  /** Call from a user gesture so autoplay policy lets later non-gesture sounds play. */
  unlock(): void {
    const ctx = this.ensureCtx();
    if (ctx && ctx.state === 'suspended') void ctx.resume().catch(() => {});
  }

  /** HIT — pitch climbs with the streak. */
  pop(combo = 1): void {
    this.play(popSpec(combo));
  }

  /** MISS — soft bzz. */
  buzz(): void {
    this.play(buzzSpec());
  }

  /** Level-up / "I'm done!" — fanfare + sparkles. */
  cheer(): void {
    this.play(cheerSpec());
  }

  /** Time's up — gentle wah-wah-waaah. */
  sad(): void {
    this.play(sadSpec());
  }

  private play(spec: SoundSpec): void {
    if (this.muted()) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});

    const t0 = ctx.currentTime + 0.01;
    for (const t of spec.tones) {
      const osc = ctx.createOscillator();
      osc.type = t.wave;
      osc.frequency.setValueAtTime(t.freq, t0 + t.at);
      if (t.freqEnd !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(t.freqEnd, t0 + t.at + t.dur);
      }
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, t0 + t.at);
      gain.gain.linearRampToValueAtTime(t.gain, t0 + t.at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + t.at + t.dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t0 + t.at);
      osc.stop(t0 + t.at + t.dur + 0.05);
    }

    for (const s of spec.sparkles ?? []) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(ctx);
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = s.band;
      band.Q.value = 1;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, t0 + s.at);
      gain.gain.linearRampToValueAtTime(s.gain, t0 + s.at + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + s.at + s.dur);
      src.connect(band).connect(gain).connect(ctx.destination);
      src.start(t0 + s.at);
      src.stop(t0 + s.at + s.dur + 0.05);
    }
  }

  private ensureCtx(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const g = globalThis as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const AC = g.AudioContext ?? g.webkitAudioContext;
    if (!AC) return null;
    try {
      this.ctx = new AC();
    } catch {
      return null;
    }
    return this.ctx;
  }

  /** Shared 0.3s white-noise buffer for the sparkle bursts, built once. */
  private noiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noise) {
      const len = Math.floor(ctx.sampleRate * 0.3);
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }
}
