import { computed, inject, Injectable, signal } from '@angular/core';
import { buildBoard, newTarget } from './core/board';
import { resolveTap, TapResult } from './core/engine';
import { MODES } from './core/modes';
import { Cell, GameState, ModeName, Target } from './core/models';
import { SoundService } from './sound.service';

/** A transient rising "+pts / oops! / LEVEL UP" label. */
export interface FloatText {
  id: number;
  x: number;
  y: number;
  html: string;
  color: string;
  /** Extra class for special floats (e.g. the big centred level-up banner). */
  cls?: string;
}

/** Which overlay (if any) is showing. */
export type View = 'menu' | 'game' | 'end';

/** Why the run ended: the clock hit zero, or the kid tapped "I'm done!". */
export type EndReason = 'time' | 'done';

/**
 * Signal-backed game store. The pure engine (`core/`) owns all rules and mutates a
 * private `GameState`; the store mirrors that into signals for the template. This
 * keeps the logic framework-free and unit-testable while the UI stays reactive.
 */
@Injectable({ providedIn: 'root' })
export class GameStore {
  private readonly sound = inject(SoundService);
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

  /** Current level in the run (1-indexed). */
  readonly level = signal(1);
  /** Highest level reached this session — survives new games, like `topScore`. */
  readonly topLevel = signal(1);
  /** Bumped on every level-up so the board can play its one-shot "level up" pulse. */
  readonly levelUpTick = signal(0);

  /** Key of the target most recently swapped in, to trigger its `.swap` pop. */
  readonly swapKey = signal<string | null>(null);
  readonly view = signal<View>('menu');
  /** How the last run ended — picks the end card's title. */
  readonly endReason = signal<EndReason>('time');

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
  readonly levelLabel = computed(() => String(this.level()));
  readonly timebarWidth = computed(() => {
    if (this.isZen()) return 100;
    const startTime = MODES[this.modeName()].time;
    return Math.max(0, Math.min(100, (this.time() / startTime) * 100));
  });
  readonly timebarColor = computed(() => {
    const t = this.time();
    return t < 8 ? 'var(--soft)' : t < 15 ? 'var(--warn)' : 'var(--good)';
  });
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
    // If the panel resizes mid-run (e.g. a browser window drag on the web build),
    // re-measure the fit-to-height row count so the *next* level fills the new box.
    // The current board keeps its shape (its tracks are minmax(0,1fr) and still fit);
    // only the next level-up rebuild adopts the new count — responsive, no reflow jump.
    if (this.state) {
      const rows = this.fitRows(this.cols());
      this.state.rows = rows;
      this.rows.set(rows);
    }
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

  /** Show the mode-select menu (first load and the end card's "Change game"). */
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
      level: 1,
      cleared: 0,
      bestLevel: 1,
      rows,
    };
    this.modeName.set(mode);
    this.chosenMode.set(mode);
    this.swapKey.set(null);
    this.level.set(1);
    this.view.set('game');
    this.round.update((r) => r + 1);
    // `start()` always runs inside a tap on the start button — the one guaranteed
    // user gesture — so unlock audio here for later timer-driven sounds (times-up).
    this.sound.unlock();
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
      if (res.leveledUp) {
        // Whole board just refreshed into the next level: clear any stale swap pop,
        // announce it, and let the board pulse.
        this.sound.cheer();
        this.swapKey.set(null);
        this.levelUpTick.update((n) => n + 1);
        this.celebrateLevel(res.level ?? st.level, res.timeBonus ?? 0);
      } else {
        // Streak-aware pop: resolveTap already bumped the combo for this hit.
        this.sound.pop(st.combo);
        if (res.swapKey !== undefined) this.swapKey.set(res.swapKey);
      }
      this.sync();
    } else if (res.kind === 'miss') {
      this.sound.buzz();
      this.sync();
    }
    return res;
  }

  /** Spawn a transient float label at screen coords; it self-removes after 1s. */
  float(x: number, y: number, html: string, color: string, cls?: string): void {
    const id = ++this.floatId;
    this.floats.update((list) => [...list, { id, x, y: y - 12, html, color, cls }]);
    setTimeout(() => {
      this.floats.update((list) => list.filter((f) => f.id !== id));
    }, 1000);
  }

  /** Big centred "LEVEL n!" banner (+ time bonus in timed modes) on a level-up. */
  private celebrateLevel(level: number, bonus: number): void {
    if (typeof window === 'undefined') return;
    const x = window.innerWidth / 2;
    const y = window.innerHeight * 0.4;
    const bonusLine = bonus > 0 ? `<span class="lvl-bonus">+${bonus}s</span>` : '';
    this.float(x, y, `<b>LEVEL ${level}!</b>${bonusLine}`, 'var(--pop)', 'level');
  }

  /**
   * End the run and show the celebratory end card. `'time'` is the clock running
   * out; `'done'` is the kid choosing to stop ("I'm done!") — the only way a zen
   * run ends, since it has no clock. Both are wins; only the card title differs.
   */
  endGame(reason: EndReason = 'time'): void {
    const st = this.state;
    if (st) st.running = false;
    // The clock beating us gets the gentle sad slide; choosing "I'm done!" is a
    // win on the kid's own terms and keeps the celebration sound.
    if (reason === 'time') this.sound.sad();
    else this.sound.cheer();
    this.clearTimer();
    this.running.set(false);
    this.endReason.set(reason);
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
      this.endGame();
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
    this.level.set(st.level);
    this.topLevel.update((l) => Math.max(l, st.bestLevel));
  }

  private clearTimer(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
}
