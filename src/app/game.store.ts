import { computed, Injectable, signal } from '@angular/core';
import { buildBoard, newTarget } from './core/board';
import { checkWin, resolveTap, TapResult } from './core/engine';
import { MODES } from './core/modes';
import { Cell, GameState, ModeName, Target } from './core/models';

/** A transient rising "+pts / oops!" label. */
export interface FloatText {
  id: number;
  x: number;
  y: number;
  html: string;
  color: string;
}

/** Which overlay (if any) is showing. */
export type View = 'menu' | 'game' | 'end';

/**
 * Signal-backed game store. The pure engine (`core/`) owns all rules and mutates a
 * private `GameState`; the store mirrors that into signals for the template. This
 * keeps the logic framework-free and unit-testable while the UI stays reactive.
 */
@Injectable({ providedIn: 'root' })
export class GameStore {
  private state: GameState | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private floatId = 0;

  // --- reactive projection of GameState ---
  readonly cells = signal<Cell[]>([]);
  readonly targets = signal<Target[]>([]);
  readonly score = signal(0);
  /** Highest score reached this session — survives every new game and `showMenu`,
   *  only resetting when the app is reloaded (this is a root singleton). */
  readonly topScore = signal(0);
  readonly combo = signal(0);
  readonly time = signal(0);
  readonly running = signal(false);
  readonly bestCombo = signal(1);
  readonly modeName = signal<ModeName>('easy');
  readonly chosenMode = signal<ModeName>('easy');

  /** Key of the target most recently swapped in, to trigger its `.swap` pop. */
  readonly swapKey = signal<string | null>(null);
  readonly view = signal<View>('menu');
  readonly won = signal(false);

  /** Bumped on every `start()` — lets the UI react to a *new game* (e.g. reset
   * keyboard focus to the first square) without coupling to `cells` churn. */
  readonly round = signal(0);
  readonly floats = signal<FloatText[]>([]);

  // --- derived HUD values (replace the old imperative updateHUD) ---
  // NB: derive from signals only (modeName/time/combo), never the plain `state`
  // field — a computed that reads a non-signal won't recompute reactively.
  readonly isZen = computed(() => !!MODES[this.modeName()].zen);
  readonly comboFlat = computed(() => this.combo() < 2);
  readonly comboLabel = computed(() => '×' + (this.combo() || 1));
  readonly timeLabel = computed(() => (this.isZen() ? '∞' : String(Math.ceil(this.time()))));
  readonly timebarWidth = computed(() => {
    if (this.isZen()) return 100;
    const startTime = MODES[this.modeName()].time;
    return Math.max(0, Math.min(100, (this.time() / startTime) * 100));
  });
  readonly timebarColor = computed(() => {
    const t = this.time();
    return t < 8 ? 'var(--soft)' : t < 15 ? 'var(--warn)' : 'var(--good)';
  });
  readonly spotted = computed(() => this.cells().filter((c) => c.done).length);
  readonly modeLabel = computed(() => MODES[this.modeName()].label);

  /** Column count for the current mode (the board is `cols` wide). */
  readonly cols = computed(() => MODES[this.modeName()].grid);
  /** Row count of the board actually in play. Fixed for the life of a game (set by
   *  `start()`); a tall screen gets more rows than `cols` so the grid fills the
   *  panel with real tiles. Defaults to a square until the first game builds. */
  readonly rows = signal(0);

  /** Last-measured usable grid area (px) and gap, reported by the board component's
   *  ResizeObserver. `start()` reads these to pick a fit-to-square row count. */
  private panelW = 0;
  private panelH = 0;
  private panelGap = 6;

  /** Board component reports the grid's content box + gap whenever layout changes. */
  setPanel(width: number, height: number, gap: number): void {
    this.panelW = width;
    this.panelH = height;
    this.panelGap = gap;
  }

  /**
   * How many rows to build for a `cols`-wide board so cells stay ~square and fill
   * the measured panel height. Floors at `cols` (never fewer than the old square —
   * keeps the pool big enough for every target) and caps so cells never fall below
   * a comfortable tap size. Falls back to a square if the panel isn't measured yet.
   */
  private fitRows(cols: number): number {
    const { panelW: w, panelH: h, panelGap: g } = this;
    if (w <= 0 || h <= 0) return cols;
    const cellW = (w - (cols - 1) * g) / cols;
    if (cellW <= 0) return cols;
    const square = Math.round((h + g) / (cellW + g));
    const MIN_CELL = 40; // don't shrink tap targets below this to squeeze in a row
    const maxRows = Math.floor((h + g) / (MIN_CELL + g));
    return Math.max(cols, Math.min(square, Math.max(cols, maxRows)));
  }

  /** Show the mode-select menu (first load and "New game"). */
  showMenu(): void {
    if (this.state) this.state.running = false;
    this.clearTimer();
    this.running.set(false);
    this.view.set('menu');
  }

  /** Choose a mode in the menu (without starting). */
  chooseMode(mode: ModeName): void {
    this.chosenMode.set(mode);
  }

  /** Start a fresh game in the given mode. */
  start(mode: ModeName): void {
    const cfg = MODES[mode];
    const used = new Set<string>();
    const targets: Target[] = [];
    for (let i = 0; i < cfg.targets; i++) targets.push(newTarget(used));
    // Pick a fit-to-height row count now and keep it for the whole game so the grid
    // template (see board component) and the cell pool always agree on the shape.
    const rows = this.fitRows(cfg.grid);
    const cells = buildBoard(cfg, targets, undefined, rows);
    this.rows.set(rows);
    this.state = {
      cfg,
      modeName: mode,
      time: cfg.time,
      startTime: cfg.time,
      score: 0,
      combo: 0,
      bestCombo: 1,
      running: true,
      targets,
      cells,
    };
    this.modeName.set(mode);
    this.chosenMode.set(mode);
    this.swapKey.set(null);
    this.won.set(false);
    this.view.set('game');
    this.round.update((r) => r + 1);
    this.sync();
    this.clearTimer();
    // 100ms heartbeat: sample best combo, then tick the clock (no-op in zen).
    this.timer = setInterval(() => {
      const st = this.state;
      if (st) st.bestCombo = Math.max(st.bestCombo, st.combo);
      this.tick();
    }, 100);
  }

  /** Resolve a tap on cell `index`; returns the result so the view can animate. */
  tap(index: number): TapResult {
    const st = this.state;
    if (!st) return { kind: 'ignored', cellIndex: index };
    const res = resolveTap(st, index);
    if (res.kind === 'hit') {
      if (res.swapKey !== undefined) this.swapKey.set(res.swapKey);
      this.sync();
      if (checkWin(st)) this.endGame(true);
    } else if (res.kind === 'miss') {
      this.sync();
    }
    return res;
  }

  /** Spawn a transient float label at screen coords; it self-removes after 1s. */
  float(x: number, y: number, html: string, color: string): void {
    const id = ++this.floatId;
    this.floats.update((list) => [...list, { id, x, y: y - 12, html, color }]);
    setTimeout(() => {
      this.floats.update((list) => list.filter((f) => f.id !== id));
    }, 1000);
  }

  endGame(won: boolean): void {
    const st = this.state;
    if (st) st.running = false;
    this.clearTimer();
    this.running.set(false);
    this.won.set(won);
    this.view.set('end');
  }

  private tick(): void {
    const st = this.state;
    if (!st) return;
    this.bestCombo.set(st.bestCombo);
    if (!st.running || st.cfg.zen) return;
    st.time -= 0.1;
    if (st.time <= 0) {
      st.time = 0;
      this.sync();
      this.endGame(false);
      return;
    }
    this.sync();
  }

  /** Mirror the mutable GameState into signals (new array refs so `@for` updates). */
  private sync(): void {
    const st = this.state;
    if (!st) return;
    this.cells.set([...st.cells]);
    this.targets.set([...st.targets]);
    this.score.set(st.score);
    // Track the running session high; score only ever climbs within a game, so the
    // max here is the peak. Equal values won't notify (signal === equality).
    this.topScore.update((t) => Math.max(t, st.score));
    this.combo.set(st.combo);
    this.time.set(st.time);
    this.running.set(st.running);
    this.bestCombo.set(st.bestCombo);
  }

  private clearTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
