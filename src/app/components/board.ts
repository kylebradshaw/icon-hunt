import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { GameStore } from '../game.store';
import { isWebPlatform } from '../platform';
import { Icon } from './icon';

/**
 * The tappable grid. Each cell keeps its winning key in `data-target` (or empty
 * for a decoy/filler) so e2e can find a guaranteed match without seeding the RNG.
 * A correct tap settles the cell into its persistent `found` state (signal-bound),
 * which pops it and fades it out (staying upright); a miss gets a one-shot `bad` shake.
 *
 * Keyboard play (web only — see `isWebPlatform`): the board uses a roving
 * `tabindex` so exactly one cell is focusable at a time. Arrow keys move the
 * focus (`focused` signal), Space/Enter taps the focused cell, and focus is
 * re-applied to the real DOM element so the focus shadow follows along and the
 * game is fully playable from the keyboard. Focus resets to the first square on
 * each new game (`store.round`). On native iOS this is all inert (touch only).
 */
@Component({
  selector: 'app-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="board-wrap" [class.levelup]="leveling()">
      <div
        #boardEl
        class="board"
        data-testid="board"
        [style.grid-template]="gridTemplate()"
        (keydown)="onKey($event)"
      >
        @for (cell of store.cells(); track $index) {
          <div
            #cellEl
            class="cell"
            [class.found]="cell.done"
            [class.kbd-focus]="kbd && $index === focused()"
            [attr.data-target]="cell.target || ''"
            [attr.tabindex]="kbd ? ($index === focused() ? 0 : -1) : null"
            [attr.role]="kbd ? 'button' : null"
            (click)="onTap($index, $event)"
          >
            <app-icon [name]="cell.name" [color]="cell.color.v" [rot]="cell.rot" />
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class Board {
  protected readonly store = inject(GameStore);
  /** `rows × cols` tracks of `minmax(0,1fr)` so cells shrink to fit instead of
   *  forcing the board wider/taller than the screen. Columns come from the mode;
   *  rows are the fit-to-height count the store chose for this game (a tall screen
   *  gets extra rows). `rows` is 0 before the first game — fall back to a square. */
  protected readonly gridTemplate = computed(() => {
    const cols = this.store.cols();
    const rows = this.store.rows() || cols;
    return `repeat(${rows}, minmax(0, 1fr)) / repeat(${cols}, minmax(0, 1fr))`;
  });

  /** Keyboard-first play is web-only; touch builds stay touch-only. */
  protected readonly kbd = isWebPlatform();
  /** Index of the currently focused square (roving tabindex). */
  protected readonly focused = signal(0);
  /** True for the ~0.6s the board plays its one-shot "level up" pulse. */
  protected readonly leveling = signal(false);
  private levelTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly cellEls = viewChildren<ElementRef<HTMLElement>>('cellEl');
  private readonly boardEl = viewChild<ElementRef<HTMLElement>>('boardEl');

  constructor() {
    // Report the grid's usable box + gap to the store whenever layout changes, so
    // the next new game can pick a row count that fills the panel with square-ish
    // tiles. Portrait is enforced, so this mostly fires once at startup per device.
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const el = this.boardEl()?.nativeElement;
      if (!el || typeof ResizeObserver === 'undefined') return;
      const report = (): void => {
        const g = parseFloat(getComputedStyle(el).columnGap) || 0;
        this.store.setPanel(el.clientWidth, el.clientHeight, g);
      };
      report();
      const ro = new ResizeObserver(report);
      ro.observe(el);
      destroyRef.onDestroy(() => ro.disconnect());
    });

    // A new game (round bump) returns focus to the first square.
    effect(() => {
      this.store.round();
      this.focused.set(0);
    });
    // Carry real DOM focus to the focused square so the focus shadow follows and
    // assistive tech tracks it — only while actually playing on the web.
    effect(() => {
      const i = this.focused();
      if (!this.kbd || this.store.view() !== 'game') return;
      this.cellEls()[i]?.nativeElement.focus();
    });

    // Play the board's one-shot "level up" pulse whenever the store bumps its tick.
    // Skip the initial value so a fresh game doesn't pulse before the first level.
    let prevTick = this.store.levelUpTick();
    effect(() => {
      const tick = this.store.levelUpTick();
      if (tick === prevTick) return;
      prevTick = tick;
      if (this.levelTimer) clearTimeout(this.levelTimer);
      this.leveling.set(true);
      this.levelTimer = setTimeout(() => this.leveling.set(false), 620);
    });
    destroyRef.onDestroy(() => {
      if (this.levelTimer) clearTimeout(this.levelTimer);
    });
  }

  protected onKey(ev: KeyboardEvent): void {
    if (!this.kbd) return;
    const n = this.store.cols();
    const total = this.store.cells().length;
    const i = this.focused();
    let next = i;

    switch (ev.key) {
      case 'ArrowRight':
        if (i % n !== n - 1) next = i + 1;
        break;
      case 'ArrowLeft':
        if (i % n !== 0) next = i - 1;
        break;
      case 'ArrowDown':
        next = i + n;
        break;
      case 'ArrowUp':
        next = i - n;
        break;
      case ' ':
      case 'Spacebar': // older WebKit
      case 'Enter':
        ev.preventDefault();
        this.selectFocused();
        return;
      default:
        return;
    }
    ev.preventDefault();
    if (next >= 0 && next < total) this.focused.set(next);
  }

  protected onTap(index: number, ev: Event): void {
    this.applyTap(index, ev.currentTarget as HTMLElement);
  }

  /** Tap whichever square currently holds keyboard focus. */
  private selectFocused(): void {
    const el = this.cellEls()[this.focused()]?.nativeElement;
    if (el) this.applyTap(this.focused(), el);
  }

  /** Shared hit/miss resolution + float, from either a click or the keyboard. */
  private applyTap(index: number, el: HTMLElement): void {
    this.focused.set(index); // carry focus to the last-touched square
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;

    const res = this.store.tap(index);
    if (res.kind === 'hit') {
      // the pop + fade is driven by the reactive `.found` class (see styles.scss)
      this.store.float(cx, cy, `<b>${res.word}</b>+${res.points}`, 'var(--good-deep)');
    } else if (res.kind === 'miss') {
      el.classList.add('bad');
      setTimeout(() => el.classList.remove('bad'), 400);
      this.store.float(cx, cy, 'oops!', 'var(--soft)');
    }
  }
}
