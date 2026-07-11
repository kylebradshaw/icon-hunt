import { describe, expect, it } from 'vitest';
import { buzzSpec, cheerSpec, MAX_GAIN, popSpec, sadSpec, SoundSpec } from './sound';

const SPECS: [string, SoundSpec][] = [
  ['pop', popSpec()],
  ['pop @ combo 8', popSpec(8)],
  ['buzz', buzzSpec()],
  ['cheer', cheerSpec()],
  ['sad', sadSpec()],
];

describe('sound spec invariants', () => {
  it('every tone has sane timing and a safe, audible gain', () => {
    for (const [name, spec] of SPECS) {
      for (const t of spec.tones) {
        expect(t.at, `${name} tone at`).toBeGreaterThanOrEqual(0);
        expect(t.dur, `${name} tone dur`).toBeGreaterThan(0);
        expect(t.gain, `${name} tone gain`).toBeGreaterThan(0);
        expect(t.gain, `${name} tone gain cap`).toBeLessThanOrEqual(MAX_GAIN);
      }
      for (const s of spec.sparkles ?? []) {
        expect(s.at, `${name} sparkle at`).toBeGreaterThanOrEqual(0);
        expect(s.dur, `${name} sparkle dur`).toBeGreaterThan(0);
        expect(s.gain, `${name} sparkle gain`).toBeGreaterThan(0);
        expect(s.gain, `${name} sparkle gain cap`).toBeLessThanOrEqual(MAX_GAIN);
      }
    }
  });

  it('pitches (including glide targets) stay in a kid-friendly audible band', () => {
    for (const [name, spec] of SPECS) {
      for (const t of spec.tones) {
        expect(t.freq, `${name} freq`).toBeGreaterThanOrEqual(60);
        expect(t.freq, `${name} freq`).toBeLessThanOrEqual(10_000);
        if (t.freqEnd !== undefined) {
          expect(t.freqEnd, `${name} freqEnd`).toBeGreaterThanOrEqual(60);
          expect(t.freqEnd, `${name} freqEnd`).toBeLessThanOrEqual(10_000);
        }
      }
    }
  });
});

describe('popSpec (HIT)', () => {
  it('chirps upward — freqEnd above freq', () => {
    const [tone] = popSpec().tones;
    expect(tone.freqEnd).toBeGreaterThan(tone.freq);
  });

  it('climbs a semitone per combo step', () => {
    const semitone = 2 ** (1 / 12);
    expect(popSpec(2).tones[0].freq / popSpec(1).tones[0].freq).toBeCloseTo(semitone, 5);
    expect(popSpec(5).tones[0].freq / popSpec(4).tones[0].freq).toBeCloseTo(semitone, 5);
  });

  it('caps the climb at one octave so long streaks stay pleasant', () => {
    const base = popSpec(1).tones[0].freq;
    expect(popSpec(13).tones[0].freq).toBeCloseTo(base * 2, 5);
    expect(popSpec(99).tones[0].freq).toBeCloseTo(base * 2, 5);
  });

  it('stays a short blip', () => {
    for (const t of popSpec(8).tones) expect(t.dur).toBeLessThanOrEqual(0.2);
  });
});

describe('buzzSpec (MISS)', () => {
  it('is low, brief and gentle — a nudge, not a jolt', () => {
    const spec = buzzSpec();
    expect(spec.sparkles ?? []).toHaveLength(0);
    for (const t of spec.tones) {
      expect(t.freq).toBeLessThan(200);
      expect(t.dur).toBeLessThanOrEqual(0.3);
      expect(t.gain).toBeLessThanOrEqual(0.1); // markedly quieter than the pop
    }
  });

  it('droops downward', () => {
    for (const t of buzzSpec().tones) expect(t.freqEnd!).toBeLessThan(t.freq);
  });
});

describe('cheerSpec (celebration)', () => {
  it('the fanfare rises — successive arpeggio notes go up in time and pitch', () => {
    const arp = cheerSpec().tones.slice(0, 4);
    for (let i = 1; i < arp.length; i++) {
      expect(arp[i].at).toBeGreaterThan(arp[i - 1].at);
      expect(arp[i].freq).toBeGreaterThan(arp[i - 1].freq);
    }
  });

  it('has fireworks sparkles', () => {
    expect(cheerSpec().sparkles!.length).toBeGreaterThanOrEqual(2);
  });
});

describe('sadSpec (time up)', () => {
  it('the slide falls — successive notes go down, and the last one droops', () => {
    const tones = sadSpec().tones;
    for (let i = 1; i < tones.length; i++) {
      expect(tones[i].at).toBeGreaterThan(tones[i - 1].at);
      expect(tones[i].freq).toBeLessThan(tones[i - 1].freq);
    }
    const last = tones[tones.length - 1];
    expect(last.freqEnd!).toBeLessThan(last.freq);
  });

  it('is unmistakably different from the celebration (falls, no sparkles)', () => {
    expect(sadSpec().sparkles ?? []).toHaveLength(0);
  });
});
