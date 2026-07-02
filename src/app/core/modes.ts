import { Mode, ModeName } from './models';

/**
 * Difficulty presets — the *starting* difficulty for a run. Smaller grids + bigger
 * tiles than a typical hunt (easier to tap in a moving car). Easy is "zen" — no
 * clock — so a carsick kid can put it down any time; guard all time logic with
 * `if (!cfg.zen)`.
 *
 * A run is a sequence of levels: clear `goal` target-groups to advance. Each level
 * nudges the difficulty up gently via `configForLevel` — `grid` never changes (so
 * tap-target size and the responsive fit-to-height board stay put), only the decoy
 * density and, eventually, one extra target card.
 */
export const MODES: Record<ModeName, Mode> = {
  easy: {
    grid: 5,
    time: 9999,
    targets: 2,
    addRange: [2, 4],
    decoyTilt: 0.25,
    goal: 3,
    levelBonus: 0,
    zen: true,
    label: 'Easy',
    desc: 'Easy — no timer. Spot a few to level up, over and over. Stop whenever.',
  },
  go: {
    grid: 6,
    time: 45,
    targets: 3,
    addRange: [2, 5],
    decoyTilt: 0.4,
    goal: 4,
    levelBonus: 8,
    label: 'Go!',
    desc: 'Go! — a friendly timer. Clear each level to keep going. How far can you get?',
  },
  wild: {
    grid: 7,
    time: 40,
    targets: 3,
    addRange: [2, 4],
    decoyTilt: 0.6,
    goal: 4,
    levelBonus: 8,
    label: 'Wild!',
    desc: 'Wild! — bigger board, trickier look-alikes. Level up as far as you can!',
  },
};

/**
 * The gentle per-level ramp. Level 1 is the mode's base config; each level after
 * nudges difficulty up within kid-safe caps:
 *
 * - `decoyTilt` (near-miss density) rises 0.03/level, capped at +0.18 over base.
 * - one extra target card appears at level 4 (capped at base + 1) — never more, so
 *   the "find these" row stays legible for a small child.
 * - `grid` is deliberately untouched: the column count sets tile size and the
 *   responsive board math, so it must stay constant for the whole run.
 *
 * Pure and total — safe to unit-test with any level ≥ 1.
 */
export function configForLevel(base: Mode, level: number): Mode {
  const step = Math.max(0, level - 1);
  const decoyTilt = Math.min(base.decoyTilt + step * 0.03, base.decoyTilt + 0.18);
  const targets = Math.min(base.targets + Math.floor(step / 3), base.targets + 1);
  return { ...base, decoyTilt, targets };
}

/** Celebratory words shown on a hit. */
export const WORDS = ['YAY!', 'NICE!', 'WOW!', 'YES!', 'COOL!', 'SWEET!', 'GOT IT!'];
