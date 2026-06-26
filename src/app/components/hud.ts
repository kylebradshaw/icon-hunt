import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GameStore } from '../game.store';

/** Full-width time meter, driven entirely by store signals. (Score/streak live in
 *  the masthead now.) */
@Component({
  selector: 'app-hud',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hud">
      <div class="meter time">
        <span class="lbl">time</span>
        <span class="val" data-testid="time">{{ store.timeLabel() }}</span>
        <div
          class="timebar"
          [style.width.%]="store.timebarWidth()"
          [style.background]="store.timebarColor()"
        ></div>
      </div>
    </div>
  `,
  styles: `
    :host {
      display: contents;
    }
  `,
})
export class Hud {
  protected readonly store = inject(GameStore);
}
