import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { iconLabel } from '../core/icons';
import { GameStore } from '../game.store';
import { Icon } from './icon';

/**
 * The "Find these!" target cards. Tracking by `t.key` means a swapped-in target
 * (whose key changes) gets a fresh element and replays the `.swap` pop, while a
 * progress bump (same key) just updates the count in place.
 */
@Component({
  selector: 'app-targets',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Icon],
  template: `
    <div class="targets-label head-font">Find these!</div>
    <div class="targets" data-testid="targets">
      @for (t of store.targets(); track t.key) {
        <div class="target" [class.swap]="t.key === store.swapKey()" [attr.data-key]="t.key">
          <div class="swatch" [style.background]="t.color.v"></div>
          <div class="ticon"><app-icon [name]="t.name" [color]="t.color.v" /></div>
          <div class="t-meta">
            <div class="t-name">{{ t.color.n }} {{ label(t.name) }}</div>
            <div class="t-count"><span class="t-prog">{{ t.found }}/{{ t.total }}</span> found</div>
          </div>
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
