import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { GameStore } from '../game.store';
import { Icon } from './icon';

/**
 * The tappable grid. Each cell keeps its winning key in `data-target` (or empty
 * for a decoy/filler) so e2e can find a guaranteed match without seeding the RNG.
 * A correct tap settles the cell into its persistent `found` state (signal-bound),
 * which pops it and fades it out (staying upright); a miss gets a one-shot `bad` shake.
 */
@Component({
  selector: 'app-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="board-wrap">
      <div class="board" data-testid="board" [style.grid-template-columns]="cols()">
        @for (cell of store.cells(); track $index) {
          <div
            class="cell"
            [class.found]="cell.done"
            [attr.data-target]="cell.target || ''"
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
  protected readonly cols = computed(() => `repeat(${this.store.grid()},1fr)`);

  protected onTap(index: number, ev: Event): void {
    const el = ev.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;

    const res = this.store.tap(index);
    if (res.kind === 'hit') {
      // the pop + fade is driven by the reactive `.found` class (see styles.css)
      this.store.float(cx, cy, `<b>${res.word}</b>+${res.points}`, 'var(--good-deep)');
    } else if (res.kind === 'miss') {
      el.classList.add('bad');
      setTimeout(() => el.classList.remove('bad'), 400);
      this.store.float(cx, cy, 'oops!', 'var(--soft)');
    }
  }
}
