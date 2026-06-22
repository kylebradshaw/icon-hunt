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
 * Mutates each target's `total`/`found`. Decoys (probability `cfg.decoyTilt`) are
 * deliberate near-misses — wrong colour/right shape, right colour/wrong shape, or a
 * randomly rotated icon. Decoys and fillers carry `target: null`; rotation is pure
 * visual noise and never affects matching.
 */
export function buildBoard(cfg: Mode, targets: Target[], rng: Rng = defaultRng): Cell[] {
  const N = cfg.grid;
  const total = N * N;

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

  while (pool.length < total) {
    if (rng() < cfg.decoyTilt) {
      // decoy: same shape wrong colour, OR same colour wrong shape, OR rotated
      const t = rand(targets, rng);
      const roll = rng();
      if (roll < 0.4) {
        let c: ColorDef;
        do {
          c = rand(COLORS, rng);
        } while (c.n === t.color.n);
        pool.push({ name: t.name, color: c, target: null, rot: 0, done: false });
      } else if (roll < 0.7) {
        let n: string;
        do {
          n = rand(NAMES, rng);
        } while (n === t.name);
        pool.push({ name: n, color: t.color, target: null, rot: 0, done: false });
      } else {
        pool.push({
          name: rand(NAMES, rng),
          color: rand(COLORS, rng),
          target: null,
          rot: rand([0, 15, -15, 30, -30, 45], rng),
          done: false,
        });
      }
    } else {
      pool.push({
        name: rand(NAMES, rng),
        color: rand(COLORS, rng),
        target: null,
        rot: 0,
        done: false,
      });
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
