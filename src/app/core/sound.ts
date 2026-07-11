/**
 * Sound "recipes" — every game sound as pure data, in the same spirit as the rest
 * of `core/`: no Web Audio, no Angular, no DOM, so the shapes are unit-testable in
 * Node. The shell (`sound.service.ts`) realises a `SoundSpec` with oscillators.
 *
 * Everything here is tuned for a small kid in a car: short, bright, and gentle —
 * the miss sound especially must never be harsh or scary.
 */

/** Oscillator wave shape (mirrors Web Audio's `OscillatorType`). */
export type Wave = 'sine' | 'square' | 'triangle' | 'sawtooth';

/** One pitched note: an oscillator with a gain envelope and optional pitch glide. */
export interface Tone {
  wave: Wave;
  /** Start offset from the sound's beginning (seconds). */
  at: number;
  /** How long the note sounds (seconds). */
  dur: number;
  /** Starting pitch (Hz). */
  freq: number;
  /** Pitch to glide to across the note (Hz); omit for a steady pitch. */
  freqEnd?: number;
  /** Peak gain (0..1); the envelope rises fast then decays to silence. */
  gain: number;
}

/** A short filtered-noise burst — the fireworks "crackle" layer of the cheer. */
export interface Sparkle {
  at: number;
  dur: number;
  gain: number;
  /** Bandpass centre frequency (Hz). */
  band: number;
}

/** A complete sound, ready for the shell to schedule. */
export interface SoundSpec {
  tones: Tone[];
  sparkles?: Sparkle[];
}

/** Safety ceiling for any single tone/sparkle — headphone-in-the-back-seat proof. */
export const MAX_GAIN = 0.4;

/**
 * HIT — a bubbly *pop*: a fast upward sine chirp. Each combo step raises the pitch
 * a semitone (capped at +1 octave) so a streak audibly climbs with the ×combo.
 */
export function popSpec(combo = 1): SoundSpec {
  const steps = Math.min(Math.max(combo - 1, 0), 12);
  const base = 420 * 2 ** (steps / 12);
  return {
    tones: [{ wave: 'sine', at: 0, dur: 0.1, freq: base, freqEnd: base * 2.2, gain: 0.35 }],
  };
}

/**
 * MISS — a soft *bzz*: two slightly-detuned low squares (the detune makes the
 * beating "buzz" texture) drooping downward. Quiet and brief; a nudge, not a jolt.
 */
export function buzzSpec(): SoundSpec {
  return {
    tones: [
      { wave: 'square', at: 0, dur: 0.2, freq: 130, freqEnd: 95, gain: 0.07 },
      { wave: 'square', at: 0, dur: 0.2, freq: 137, freqEnd: 100, gain: 0.05 },
    ],
  };
}

/**
 * CELEBRATION (level-up and "I'm done!") — a rising C-major fanfare (C5 E5 G5 C6),
 * a held top note with a warm third under it, and fireworks-crackle sparkles.
 */
export function cheerSpec(): SoundSpec {
  const C5 = 523.25;
  const E5 = 659.25;
  const G5 = 783.99;
  const C6 = 1046.5;
  const arpeggio: Tone[] = [C5, E5, G5, C6].map((freq, i) => ({
    wave: 'triangle',
    at: i * 0.09,
    dur: 0.22,
    freq,
    gain: 0.22,
  }));
  return {
    tones: [
      ...arpeggio,
      { wave: 'triangle', at: 0.4, dur: 0.55, freq: C6, gain: 0.24 },
      { wave: 'triangle', at: 0.4, dur: 0.55, freq: E5, gain: 0.12 },
    ],
    sparkles: [
      { at: 0.42, dur: 0.14, gain: 0.1, band: 5200 },
      { at: 0.58, dur: 0.14, gain: 0.08, band: 6400 },
      { at: 0.74, dur: 0.18, gain: 0.07, band: 7600 },
    ],
  };
}

/**
 * TIME'S UP — a gentle "wah-wah-waaah": three descending notes, the last one
 * drooping. Sad enough to read as "the clock beat us", soft enough to invite
 * "Play again" rather than tears.
 */
export function sadSpec(): SoundSpec {
  return {
    tones: [
      { wave: 'triangle', at: 0, dur: 0.3, freq: 311.13, gain: 0.2 },
      { wave: 'triangle', at: 0.32, dur: 0.3, freq: 277.18, gain: 0.2 },
      { wave: 'triangle', at: 0.64, dur: 0.8, freq: 246.94, freqEnd: 207.65, gain: 0.2 },
    ],
  };
}
