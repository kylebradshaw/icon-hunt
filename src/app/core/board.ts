import { COLORS } from './colors';
import { NAMES } from './icons';
import { Cell, ColorDef, Mode, Target } from './models';
import { defaultRng, rand, ri, Rng } from './rng';

/** Pick a fresh, not-yet-used target (`name + color.n`). */
export function newTarget(used: Set<string>, rng: Rng = defaultRng): Target {
  let name: string;
  let color: ColorDef;
  let key: string;
  let tries = 0;
  do {
    name = rand(NAMES, rng);
    color = rand(COLORS, rng);
    key = name + color.n;
    tries++;
  } while (used.has(key) && tries < 40);
  used.add(key);
  return { name, color, key, total: 0, found: 0 };
}

/**
 * Build the board: the required target cells, plus decoys/fillers, then shuffled.
 *
 * `cfg.grid` is the column count. `rows` (default `cfg.grid`, i.e. a square board)
 * lets a tall screen request extra rows of tiles so the grid fills the panel with
 * real icons instead of a dead band — the extra cells are just more decoys/fillers,
 * which the queue mechanic (`pickReplacement`) can later promote. The count floor
 * stays `cols × cols`, so the pool is always large enough to hold every target cell.
 *
 * Mutates each target's `total`/`found`. Decoys (probability `cfg.decoyTilt`) are
 * deliberate near-misses — wrong colour/right shape, or right colour/wrong shape.
 * Decoys and fillers carry `target: null`. Icons never tilt: `rot` is always 0
 * (the field is kept so `iconSVG`/tests can still exercise rotation if needed).
 */
export function buildBoard(
  cfg: Mode,
  targets: Target[],
  rng: Rng = defaultRng,
  rows: number = cfg.grid,
): Cell[] {
  const cols = cfg.grid;
  const total = cols * rows;

  targets.forEach((t) => {
    t.total = ri(cfg.addRange[0] + 1, cfg.addRange[1] + 2, rng);
    t.found = 0;
  });

  const pool: Cell[] = [];
  targets.forEach((t) => {
    for (let i = 0; i < t.total; i++) {
      pool.push({ name: t.name, color: t.color, target: t.key, rot: 0, done: false });
    }
  });

  // No decoy/filler may share a target's shape+colour: such a tile would be a
  // visual twin of the target (rotation is cosmetic) yet carry `target: null`,
  // so it's unmatchable — tapping it just misses and never clears, and the HUD
  // count falls short of what's on the board. Reject any combo that lands on a
  // live target key (this also subsumes the old "differ from t" guards).
  const targetKeys = new Set(targets.map((t) => t.key));
  const isTargetKey = (name: string, c: ColorDef): boolean => targetKeys.has(name + c.n);

  while (pool.length < total) {
    if (rng() < cfg.decoyTilt) {
      // decoy: same shape wrong colour, OR same colour wrong shape (no rotation)
      const t = rand(targets, rng);
      if (rng() < 0.5) {
        let c: ColorDef;
        let tries = 0;
        do {
          c = rand(COLORS, rng);
        } while (isTargetKey(t.name, c) && ++tries < 40);
        pool.push({ name: t.name, color: c, target: null, rot: 0, done: false });
      } else {
        let n: string;
        let tries = 0;
        do {
          n = rand(NAMES, rng);
        } while (isTargetKey(n, t.color) && ++tries < 40);
        pool.push({ name: n, color: t.color, target: null, rot: 0, done: false });
      }
    } else {
      let n: string;
      let c: ColorDef;
      let tries = 0;
      do {
        n = rand(NAMES, rng);
        c = rand(COLORS, rng);
      } while (isTargetKey(n, c) && ++tries < 40);
      pool.push({ name: n, color: c, target: null, rot: 0, done: false });
    }
  }

  // Fisher–Yates shuffle
  for (let i = pool.length - 1; i > 0; i--) {
    const j = ri(0, i, rng);
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}

/**
 * The queue mechanic: scan the board for an un-found icon group (`name + color.n`)
 * with ≥2 remaining cells and promote it into a new target, marking those cells'
 * `target` keys live (mutates the cells). Returns the new target, or `null` if no
 * group qualifies.
 */
export function pickReplacement(
  cells: Cell[],
  used: Set<string>,
  rng: Rng = defaultRng,
): Target | null {
  const candidates: Record<string, { name: string; color: ColorDef; key: string; count: number }> =
    {};
  cells.forEach((s) => {
    if (s.done) return;
    const k = s.name + s.color.n;
    if (used.has(k)) return;
    candidates[k] = candidates[k] || { name: s.name, color: s.color, key: k, count: 0 };
    candidates[k].count++;
  });
  const list = Object.values(candidates).filter((c) => c.count >= 2);
  if (!list.length) return null;
  const pick = rand(list, rng);
  cells.forEach((s) => {
    if (!s.done && s.name + s.color.n === pick.key) {
      s.target = pick.key;
    }
  });
  return { name: pick.name, color: pick.color, key: pick.key, total: pick.count, found: 0 };
}
