import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { iconLabel } from '../core/icons';
import { GameStore } from '../game.store';
import { Icon } from './icon';

/**
 * The "Find these!" target cards. Tracking by `t.key` means a swapped-in target
 * (whose key changes) gets a fresh element and replays the `.swap` pop, while a
 * progress bump (same key) just updates the count in place.
 *
 * Each card shows a single remaining-count badge that *decrements* as matches are
 * tapped (kid-friendlier than a "found x/y" fraction): the big number is simply
 * how many of this icon are still left to find.
 */
@Component({
  selector: 'app-targets',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="targets-label head-font">Find these!</div>
    <div class="targets" data-testid="targets">
      @for (t of store.targets(); track t.key) {
        <div
          class="target"
          [class.swap]="t.key === store.swapKey()"
          [class.cleared]="t.total - t.found <= 0"
          [attr.data-key]="t.key"
        >
          <div class="t-count" data-testid="t-remaining" aria-label="left to find">
            {{ t.total - t.found }}
          </div>
          <div class="ticon"><app-icon [name]="t.name" [color]="t.color.v" /></div>
          <div class="t-name">{{ t.color.n }} {{ label(t.name) }}</div>
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class Targets {
  protected readonly store = inject(GameStore);
  protected readonly label = iconLabel;
}
