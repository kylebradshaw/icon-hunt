import { describe, expect, it } from 'vitest';
import { COLORS } from './colors';
import { checkWin, resolveTap } from './engine';
import { MODES } from './modes';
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
    const t = target('star', red, 1);
    const c = cell('star', red, t.key);
    c.rot = 45;
    const st = state({ targets: [t], cells: [c] });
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
    resolveTap(st, 0, mulberry32(1)); // hit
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
  it('promotes a replacement group (≥2 cells) and reports its key', () => {
    const t = target('star', red, 1);
    const cells = [cell('star', red, t.key), cell('moon', blue, null), cell('moon', blue, null)];
    const st = state({ targets: [t], cells });
    const r = resolveTap(st, 0, mulberry32(3));
    expect(r.kind).toBe('hit');
    expect(r.swapKey).toBe('moon' + blue.n);
    expect(st.targets[0].key).toBe('moon' + blue.n);
    expect(st.targets[0].total).toBe(2);
    expect(cells.filter((c) => c.target === 'moon' + blue.n).length).toBe(2);
  });

  it('drops the last target (swapKey null) and the game is won', () => {
    const t = target('star', red, 1);
    const cells = [cell('star', red, t.key)];
    const st = state({ targets: [t], cells });
    const r = resolveTap(st, 0, mulberry32(1));
    expect(r.kind).toBe('hit');
    expect(r.swapKey).toBeNull();
    expect(st.targets.length).toBe(0);
    expect(checkWin(st)).toBe(true);
  });
});

describe('checkWin', () => {
  it('is false while any targeted cell is still unfound', () => {
    const t = target('star', red, 2, 1);
    const cells = [cell('star', red, t.key, true), cell('star', red, t.key, false)];
    expect(checkWin(state({ targets: [t], cells }))).toBe(false);
  });
});
