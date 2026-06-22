/**
 * Shared types for the SPOTTED game core.
 *
 * The whole engine is framework-agnostic (no Angular, no DOM) so it can be unit
 * tested directly under Vitest with a seeded RNG. The Angular layer
 * (`game.store.ts`) is a thin signal projection over `GameState`.
 */

/** A board colour: `n` is the kid-facing display name, `v` is the hex value. */
export interface ColorDef {
  n: string;
  v: string;
}

/** Display name of an icon — a key of `ICONS`. */
export type IconName = string;

/** The three difficulty presets. */
export type ModeName = 'easy' | 'go' | 'wild';

/** Configuration for one difficulty preset. */
export interface Mode {
  grid: number;
  time: number;
  targets: number;
  /** [min, max] seconds added on a hit (and the subtract floor) — see engine. */
  addRange: [number, number];
  /** Probability a filler tile is built as a deliberate near-miss decoy. */
  decoyTilt: number;
  /** Easy is "zen": no clock, no time penalties (a carsick kid can stop anytime). */
  zen?: boolean;
  label: string;
  desc: string;
}

/**
 * One board cell. `target` carries the winning key (`name + color.n`) when this
 * cell is part of an active target, or `null` for a decoy/filler. `rot` is purely
 * visual noise and never affects matching.
 */
export interface Cell {
  name: IconName;
  color: ColorDef;
  target: string | null;
  rot: number;
  done: boolean;
}

/**
 * An active "find these!" target. Identity is `key = name + color.n`: the same
 * shape in a different colour is a different target, matched exactly on `key`.
 */
export interface Target {
  name: IconName;
  color: ColorDef;
  key: string;
  total: number;
  found: number;
}

/** The complete mutable game state the pure engine operates on. */
export interface GameState {
  cfg: Mode;
  modeName: ModeName;
  time: number;
  startTime: number;
  score: number;
  combo: number;
  bestCombo: number;
  running: boolean;
  targets: Target[];
  cells: Cell[];
}
