import { Mode, ModeName } from './models';

/**
 * Difficulty presets. Smaller grids + bigger tiles than a typical hunt (easier
 * to tap in a moving car). Easy is "zen" — no clock — so a carsick kid can put it
 * down any time; guard all time logic with `if (!cfg.zen)`.
 */
export const MODES: Record<ModeName, Mode> = {
  easy: {
    grid: 5,
    time: 9999,
    targets: 2,
    addRange: [2, 4],
    decoyTilt: 0.25,
    zen: true,
    label: 'Easy',
    desc: 'Easy — no timer. Take your time and spot them all.',
  },
  go: {
    grid: 6,
    time: 45,
    targets: 3,
    addRange: [2, 5],
    decoyTilt: 0.4,
    label: 'Go!',
    desc: 'Go! — a friendly timer. Every match adds lots of time.',
  },
  wild: {
    grid: 7,
    time: 40,
    targets: 3,
    addRange: [2, 4],
    decoyTilt: 0.6,
    label: 'Wild!',
    desc: 'Wild! — bigger board and trickier look-alikes. For pros!',
  },
};

/** Celebratory words shown on a hit. */
export const WORDS = ['YAY!', 'NICE!', 'WOW!', 'YES!', 'COOL!', 'SWEET!', 'GOT IT!'];
