import { buildBoard, newTarget, pickReplacement } from './board';
import { configForLevel, MODES, WORDS } from './modes';
import { GameState, Target } from './models';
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
   * Present only when a hit *completed* a target (and did NOT trigger a level-up).
   * The key of the target swapped in for the `.swap` animation, or `null` if the
   * completed target was dropped because no replacement group remained.
   */
  swapKey?: string | null;
  /** True when this hit finished the level and a fresh, harder board was built. */
  leveledUp?: boolean;
  /** The level just reached (present only when `leveledUp`). */
  level?: number;
  /** Seconds granted by the level-up (timed modes only; present when `leveledUp`). */
  timeBonus?: number;
}

/**
 * Advance to the next level, mutating `state`: bump the level, apply the gentle
 * per-level difficulty ramp (`configForLevel`), grant a level-up time bonus (timed
 * modes only), and build a fresh same-shaped board of new targets. Returns the time
 * bonus granted (0 in zen) so the caller can float it.
 *
 * Pure apart from `rng`; the board keeps `state.rows` so it stays the same shape the
 * store measured for this device (responsive fit-to-height is untouched).
 */
export function advanceLevel(state: GameState, rng: Rng = defaultRng): number {
  state.level++;
  state.cleared = 0;
  state.bestLevel = Math.max(state.bestLevel, state.level);

  const cfg = configForLevel(MODES[state.modeName], state.level);
  state.cfg = cfg;

  let bonus = 0;
  if (!cfg.zen) {
    bonus = cfg.levelBonus;
    state.time = Math.min(state.time + bonus, 99);
  }

  const used = new Set<string>();
  const targets: Target[] = [];
  for (let i = 0; i < cfg.targets; i++) targets.push(newTarget(used, rng));
  state.targets = targets;
  state.cells = buildBoard(cfg, targets, rng, state.rows || cfg.grid);
  return bonus;
}

/**
 * Resolve a tap on cell `index`, mutating `state`.
 *
 * HIT (the cell's `target` matches an active target): mark done, bump combo, add
 * `10 * combo` points, add time (unless zen). Completing a target counts toward the
 * level: once `cfg.goal` groups are cleared — or the board runs out of promotable
 * groups — the level advances (fresh, gently harder board). Otherwise the queue
 * promotes a replacement group (`pickReplacement`) or drops the target.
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

    const result: TapResult = { kind: 'hit', cellIndex: index, points, word: rand(WORDS, rng) };

    if (t.found >= t.total) {
      // A whole target group is cleared. Count it toward the level.
      state.cleared++;
      if (state.cleared >= state.cfg.goal) {
        result.timeBonus = advanceLevel(state, rng);
        result.leveledUp = true;
        result.level = state.level;
      } else {
        const used = new Set(state.targets.map((x) => x.key));
        const fresh = pickReplacement(state.cells, used, rng);
        if (fresh) {
          Object.assign(t, fresh);
          result.swapKey = t.key;
        } else {
          state.targets = state.targets.filter((x) => x !== t);
          result.swapKey = null;
          // No group left to promote and no cards remain: the board is spent, so
          // advance the level rather than dead-ending on an uncompletable board.
          if (state.targets.length === 0) {
            result.timeBonus = advanceLevel(state, rng);
            result.leveledUp = true;
            result.level = state.level;
            result.swapKey = undefined;
          }
        }
      }
    }
    return result;
  }

  // MISS
  state.combo = 0;
  if (!state.cfg.zen) state.time = Math.max(0, state.time - 2);
  return { kind: 'miss', cellIndex: index };
}
