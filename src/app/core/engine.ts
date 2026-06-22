import { pickReplacement } from './board';
import { WORDS } from './modes';
import { GameState } from './models';
import { defaultRng, rand, ri, Rng } from './rng';

/** The outcome of a tap — enough for the UI to animate and float text. */
export interface TapResult {
  kind: 'hit' | 'miss' | 'ignored';
  cellIndex: number;
  /** Points awarded (hit only). */
  points?: number;
  /** Celebratory word to float (hit only). */
  word?: string;
  /**
   * Present only when a hit *completed* a target. The key of the target swapped
   * in for the `.swap` animation, or `null` if the completed target was dropped
   * because no replacement group remained.
   */
  swapKey?: string | null;
}

/**
 * Resolve a tap on cell `index`, mutating `state`.
 *
 * HIT (the cell's `target` matches an active target): mark done, bump combo, add
 * `10 * combo` points, add time (unless zen), advance the target — completing it
 * promotes a replacement group via `pickReplacement`, or drops the target.
 * MISS: reset combo, subtract 2s (unless zen) — kept gentle for kids.
 */
export function resolveTap(state: GameState, index: number, rng: Rng = defaultRng): TapResult {
  if (!state.running) return { kind: 'ignored', cellIndex: index };
  const cell = state.cells[index];
  if (!cell || cell.done) return { kind: 'ignored', cellIndex: index };

  const t = cell.target ? state.targets.find((x) => x.key === cell.target) : undefined;

  if (t) {
    cell.done = true;
    state.combo++;
    const points = 10 * state.combo;
    state.score += points;
    t.found++;
    if (!state.cfg.zen) {
      state.time = Math.min(state.time + ri(state.cfg.addRange[0], state.cfg.addRange[1], rng), 99);
    }

    let swapKey: string | null | undefined;
    if (t.found >= t.total) {
      const used = new Set(state.targets.map((x) => x.key));
      const fresh = pickReplacement(state.cells, used, rng);
      if (fresh) {
        Object.assign(t, fresh);
        swapKey = t.key;
      } else {
        state.targets = state.targets.filter((x) => x !== t);
        swapKey = null;
      }
    }
    return { kind: 'hit', cellIndex: index, points, word: rand(WORDS, rng), swapKey };
  }

  // MISS
  state.combo = 0;
  if (!state.cfg.zen) state.time = Math.max(0, state.time - 2);
  return { kind: 'miss', cellIndex: index };
}

/**
 * Win when the target queue has emptied / every targeted cell is done. Mirrors the
 * original `checkWin` guard.
 */
export function checkWin(state: GameState): boolean {
  const remaining = state.targets.reduce((s, t) => s + (t.total - t.found), 0);
  if (remaining <= 0 && state.targets.every((t) => t.found >= t.total)) {
    const allDone = state.cells.every((s) => s.done || !s.target);
    if (state.targets.length === 0 || allDone) return true;
  }
  return false;
}
