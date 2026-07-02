import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GameStore } from '../game.store';

/** Renders the transient rising "+pts / oops!" labels from the store. */
@Component({
  selector: 'app-float-layer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (f of store.floats(); track f.id) {
      <div
        class="float"
        [class.level]="f.cls === 'level'"
        [style.left.px]="f.x"
        [style.top.px]="f.y"
        [style.color]="f.color"
        [innerHTML]="f.html"
      ></div>
    }
  `,
})
export class FloatLayer {
  protected readonly store = inject(GameStore);
}
