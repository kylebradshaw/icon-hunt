import { describe, expect, it } from 'vitest';
import { COLORS } from './colors';
import { advanceLevel, resolveTap } from './engine';
import { configForLevel, MODES } from './modes';
import { Cell, ColorDef, GameState, Target } from './models';
import { mulberry32 } from './rng';

const red = COLORS.find((c) => c.n === 'red')!;
const blue = COLORS.find((c) => c.n === 'blue')!;

function target(name: string, color: ColorDef, total: number, found = 0): Target {
  return { name, color, key: name + color.n, total, found };
}
function cell(name: string, color: ColorDef, tgt: string | null, done = false): Cell {
  return { name, color, target: tgt, rot: 0, done };
}
function state(over: Partial<GameState> = {}): GameState {
  return {
    cfg: MODES.go,
    modeName: 'go',
    time: 30,
    startTime: 45,
    score: 0,
    combo: 0,
    bestCombo: 1,
    running: true,
    targets: [],
    cells: [],
    level: 1,
    cleared: 0,
    bestLevel: 1,
    rows: 6,
    ...over,
  };
}

describe('resolveTap — HIT', () => {
  it('marks the cell done, bumps the streak, scores 10×combo, advances the target', () => {
    const t = target('star', red, 2);
    const cells = [cell('star', red, t.key), cell('star', red, t.key)];
    const st = state({ targets: [t], cells });
    const r = resolveTap(st, 0, mulberry32(1));
    expect(r.kind).toBe('hit');
    expect(r.points).toBe(10);
    expect(cells[0].done).toBe(true);
    expect(st.combo).toBe(1);
    expect(st.score).toBe(10);
    expect(t.found).toBe(1);
    expect(st.time).toBeGreaterThan(30); // go mode adds 2–5s
  });

  it('consecutive hits raise the streak: points are 10, then 20', () => {
    const t = target('star', red, 3);
    const cells = [cell('star', red, t.key), cell('star', red, t.key), cell('star', red, t.key)];
    const st = state({ targets: [t], cells });
    expect(resolveTap(st, 0, mulberry32(1)).points).toBe(10);
    expect(resolveTap(st, 1, mulberry32(2)).points).toBe(20);
    expect(st.score).toBe(30);
    expect(st.combo).toBe(2);
  });

  it('rotation is visual-only: a rotated target cell still matches', () => {
    const t = target('star', red, 2);
    const c = cell('star', red, t.key);
    c.rot = 45;
    const st = state({ targets: [t], cells: [c, cell('star', red, t.key)] });
    expect(resolveTap(st, 0, mulberry32(1)).kind).toBe('hit');
  });
});

describe('resolveTap — MISS', () => {
  it('resets the streak and subtracts 2s (non-zen)', () => {
    const t = target('star', red, 2);
    const cells = [cell('star', red, t.key), cell('moon', blue, null)];
    const st = state({ targets: [t], cells, time: 30, combo: 4 });
    const r = resolveTap(st, 1);
    expect(r.kind).toBe('miss');
    expect(st.combo).toBe(0);
    expect(st.time).toBe(28);
  });
});

describe('zen (easy) mode', () => {
  it('never changes the clock on hit or miss', () => {
    const t = target('star', red, 2);
    const cells = [cell('star', red, t.key), cell('moon', blue, null)];
    const st = state({ cfg: MODES.easy, modeName: 'easy', time: 9999, targets: [t], cells });
    resolveTap(st, 0, mulberry32(1)); // hit (target not yet complete)
    expect(st.time).toBe(9999);
    resolveTap(st, 1); // miss
    expect(st.time).toBe(9999);
  });
});

describe('ignored taps', () => {
  it('ignores a finished cell and any tap while not running', () => {
    const t = target('star', red, 1);
    const done = state({ targets: [t], cells: [cell('star', red, t.key, true)] });
    expect(resolveTap(done, 0).kind).toBe('ignored');

    const stopped = state({ running: false, targets: [t], cells: [cell('star', red, t.key)] });
    expect(resolveTap(stopped, 0).kind).toBe('ignored');
  });
});

describe('the queue mechanic on completion', () => {
  it('promotes a replacement group (≥2 cells) and reports its key when the level is not yet done', () => {
    const t = target('star', red, 1);
    const cells = [cell('star', red, t.key), cell('moon', blue, null), cell('moon', blue, null)];
    // goal 4: completing one group (cleared → 1) does NOT finish the level, so the
    // queue promotes a replacement instead of advancing.
    const st = state({ targets: [t], cells });
    const r = resolveTap(st, 0, mulberry32(3));
    expect(r.kind).toBe('hit');
    expect(r.leveledUp).toBeUndefined();
    expect(r.swapKey).toBe('moon' + blue.n);
    expect(st.targets[0].key).toBe('moon' + blue.n);
    expect(st.targets[0].total).toBe(2);
    expect(cells.filter((c) => c.target === 'moon' + blue.n).length).toBe(2);
    expect(st.cleared).toBe(1);
  });

  it('advances the level (rather than dead-ending) when the last card empties before the goal', () => {
    const t = target('star', red, 1);
    const st = state({ targets: [t], cells: [cell('star', red, t.key)], rows: 6 });
    const r = resolveTap(st, 0, mulberry32(1));
    expect(r.kind).toBe('hit');
    expect(r.leveledUp).toBe(true);
    expect(st.level).toBe(2);
    expect(st.targets.length).toBe(configForLevel(MODES.go, 2).targets);
    expect(st.cells.length).toBe(MODES.go.grid * 6); // fresh full board
  });
});

describe('levelling up', () => {
  it('clearing `goal` groups advances the level, resets the counter, and adds the time bonus', () => {
    const t = target('star', red, 1);
    // Force the goal to 1 so a single completed group ends the level.
    const cfg = { ...MODES.go, goal: 1 };
    const st = state({ cfg, targets: [t], cells: [cell('star', red, t.key)], time: 30, rows: 6 });
    const r = resolveTap(st, 0, mulberry32(2));
    expect(r.leveledUp).toBe(true);
    expect(r.level).toBe(2);
    expect(r.timeBonus).toBe(MODES.go.levelBonus);
    expect(st.level).toBe(2);
    expect(st.cleared).toBe(0);
    expect(st.bestLevel).toBe(2);
    // The completing tap is itself a HIT, so time gains the per-hit add (2–5s) AND
    // then the level-up bonus on top.
    expect(st.time).toBeGreaterThan(30 + MODES.go.levelBonus);
    expect(st.time).toBeLessThanOrEqual(30 + MODES.go.addRange[1] + MODES.go.levelBonus);
  });

  it('advanceLevel rebuilds a same-shaped board of fresh targets and reports the bonus', () => {
    const st = state({ time: 40, rows: 7, level: 3, bestLevel: 3 });
    const bonus = advanceLevel(st, mulberry32(9));
    expect(st.level).toBe(4);
    expect(st.cleared).toBe(0);
    expect(st.bestLevel).toBe(4);
    expect(bonus).toBe(MODES.go.levelBonus);
    expect(st.time).toBe(40 + MODES.go.levelBonus);
    expect(st.cells.length).toBe(MODES.go.grid * 7);
    expect(st.targets.length).toBe(configForLevel(MODES.go, 4).targets);
    // every target's cells are present on the board
    for (const t of st.targets) {
      expect(st.cells.filter((c) => c.target === t.key).length).toBe(t.total);
    }
  });

  it('zen never gains time on a level-up (bonus 0)', () => {
    const st = state({ cfg: MODES.easy, modeName: 'easy', time: 9999, rows: 5 });
    const bonus = advanceLevel(st, mulberry32(1));
    expect(bonus).toBe(0);
    expect(st.time).toBe(9999);
    expect(st.level).toBe(2);
  });

  it('the level-up time bonus never pushes the clock over the 99 cap', () => {
    const st = state({ time: 97, rows: 6 });
    advanceLevel(st, mulberry32(1));
    expect(st.time).toBe(99);
  });
});

describe('configForLevel — the gentle ramp', () => {
  it('level 1 is exactly the base config', () => {
    const c = configForLevel(MODES.go, 1);
    expect(c.decoyTilt).toBeCloseTo(MODES.go.decoyTilt);
    expect(c.targets).toBe(MODES.go.targets);
    expect(c.grid).toBe(MODES.go.grid);
  });

  it('decoy density rises 0.03/level but is capped at +0.18 over base', () => {
    expect(configForLevel(MODES.go, 2).decoyTilt).toBeCloseTo(MODES.go.decoyTilt + 0.03);
    expect(configForLevel(MODES.go, 100).decoyTilt).toBeCloseTo(MODES.go.decoyTilt + 0.18);
  });

  it('at most one extra target card is ever added, first appearing at level 4', () => {
    expect(configForLevel(MODES.go, 3).targets).toBe(MODES.go.targets);
    expect(configForLevel(MODES.go, 4).targets).toBe(MODES.go.targets + 1);
    expect(configForLevel(MODES.go, 100).targets).toBe(MODES.go.targets + 1);
  });

  it('never changes the grid (tap-target size and the responsive board stay put)', () => {
    for (const m of ['easy', 'go', 'wild'] as const) {
      for (const lvl of [1, 5, 25, 200]) {
        expect(configForLevel(MODES[m], lvl).grid).toBe(MODES[m].grid);
      }
    }
  });
});
