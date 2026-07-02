import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GameStore } from '../game.store';

/** Full-width meter, driven entirely by store signals: the run's current LEVEL on
 *  the left (the star of the "level up" loop) and the clock on the right, over one
 *  timebar. (Score/streak live in the masthead.) */
@Component({
  selector: 'app-hud',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hud">
      <div class="meter time">
        <div class="gauge level">
          <span class="lbl">level</span>
          <span class="val" data-testid="level">{{ store.levelLabel() }}</span>
        </div>
        <div class="gauge clock">
          <span class="lbl">time</span>
          <span class="val" data-testid="time">{{ store.timeLabel() }}</span>
        </div>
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
