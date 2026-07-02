import { describe, expect, it } from 'vitest';
import { buildBoard, newTarget, pickReplacement } from './board';
import { COLORS } from './colors';
import { MODES } from './modes';
import { Cell, ColorDef, ModeName, Target } from './models';
import { mulberry32, Rng } from './rng';

const red = COLORS.find((c) => c.n === 'red')!;
const blue = COLORS.find((c) => c.n === 'blue')!;

function cell(name: string, color: ColorDef, target: string | null, done = false): Cell {
  return { name, color, target, rot: 0, done };
}

function seededTargets(modeName: ModeName, rng: Rng): Target[] {
  const cfg = MODES[modeName];
  const used = new Set<string>();
  const targets: Target[] = [];
  for (let i = 0; i < cfg.targets; i++) targets.push(newTarget(used, rng));
  return targets;
}

describe('buildBoard', () => {
  const modes: ModeName[] = ['easy', 'go', 'wild'];

  for (const m of modes) {
    it(`${m}: produces exactly grid×grid cells`, () => {
      const rng = mulberry32(42);
      const targets = seededTargets(m, rng);
      const cells = buildBoard(MODES[m], targets, rng);
      expect(cells.length).toBe(MODES[m].grid * MODES[m].grid);
    });
  }

  it('respects an explicit row count: produces cols×rows cells (tall screens get more tiles)', () => {
    // A tall device asks for more rows than columns; the pool must fill exactly and
    // still never place an unmatchable twin of a target.
    for (const m of modes) {
      const cols = MODES[m].grid;
      for (const rows of [cols, cols + 2, cols + 4]) {
        const rng = mulberry32(5);
        const targets = seededTargets(m, rng);
        const keys = new Set(targets.map((t) => t.key));
        const cells = buildBoard(MODES[m], targets, rng, rows);
        expect(cells.length).toBe(cols * rows);
        for (const c of cells) {
          if (keys.has(c.name + c.color.n)) expect(c.target).toBe(c.name + c.color.n);
        }
      }
    }
  });

  it('places exactly t.total cells per target, each the right shape+colour', () => {
    const rng = mulberry32(7);
    const targets = seededTargets('go', rng);
    const cells = buildBoard(MODES.go, targets, rng);
    for (const t of targets) {
      const mine = cells.filter((c) => c.target === t.key);
      expect(mine.length).toBe(t.total);
      for (const c of mine) {
        expect(c.name).toBe(t.name);
        expect(c.color.n).toBe(t.color.n);
      }
    }
  });

  it('every non-null cell target is a live target key; decoys/fillers carry null', () => {
    const rng = mulberry32(99);
    const targets = seededTargets('wild', rng);
    const keys = new Set(targets.map((t) => t.key));
    const cells = buildBoard(MODES.wild, targets, rng);
    for (const c of cells) {
      if (c.target === null) continue; // decoy/filler — never matchable
      expect(keys.has(c.target)).toBe(true);
    }
  });

  // Regression: a decoy/filler must never share a target's shape+colour while
  // carrying `target: null`. Such a tile is a visual twin of the target (rotation
  // is cosmetic) but is unmatchable — tapping it is a MISS that never clears it,
  // and the HUD "left" count is short of what's on the board. (Reported as: "1
  // orange cactus left, but 2 showing; clicking one did nothing.")
  it('never places an unmatchable twin of an active target', () => {
    for (let seed = 0; seed < 300; seed++) {
      for (const m of modes) {
        const rng = mulberry32(seed);
        const targets = seededTargets(m, rng);
        const keys = new Set(targets.map((t) => t.key));
        const cells = buildBoard(MODES[m], targets, rng);
        for (const c of cells) {
          const key = c.name + c.color.n;
          // a cell that looks exactly like a target MUST be that live target
          if (keys.has(key)) expect(c.target).toBe(key);
        }
      }
    }
  });

  it('the on-board count of each target equals its total (HUD matches the board)', () => {
    for (let seed = 0; seed < 300; seed++) {
      for (const m of modes) {
        const rng = mulberry32(seed);
        const targets = seededTargets(m, rng);
        const cells = buildBoard(MODES[m], targets, rng);
        for (const t of targets) {
          const lookAlike = cells.filter((c) => c.name + c.color.n === t.key).length;
          expect(lookAlike).toBe(t.total);
        }
      }
    }
  });
});

describe('pickReplacement (the queue mechanic)', () => {
  it('promotes only a group with ≥2 remaining cells and marks them live', () => {
    const cells = [
      cell('star', red, null),
      cell('star', red, null),
      cell('star', red, null),
      cell('moon', blue, null), // lone — not eligible
    ];
    const fresh = pickReplacement(cells, new Set(), mulberry32(1));
    expect(fresh).not.toBeNull();
    expect(fresh!.key).toBe('star' + red.n);
    expect(fresh!.total).toBe(3);
    expect(cells.filter((c) => c.target === fresh!.key).length).toBe(3);
  });

  it('returns null when no un-found group has ≥2 cells', () => {
    const cells = [cell('star', red, null), cell('moon', blue, null)];
    expect(pickReplacement(cells, new Set(), mulberry32(1))).toBeNull();
  });

  it('ignores done cells and already-used keys', () => {
    const cells = [
      cell('star', red, null, true), // done — not counted
      cell('star', red, null, true),
      cell('moon', blue, null),
      cell('moon', blue, null),
    ];
    const used = new Set(['moon' + blue.n]); // moon already a target
    expect(pickReplacement(cells, used, mulberry32(1))).toBeNull();
  });
});
