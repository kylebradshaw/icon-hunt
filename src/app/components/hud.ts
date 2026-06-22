import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GameStore } from '../game.store';

/** Time / score / streak meters, driven entirely by store signals. */
@Component({
  selector: 'app-hud',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="hud">
      <div class="meter stat time">
        <div class="lbl">time</div>
        <div class="val" data-testid="time">{{ store.timeLabel() }}</div>
        <div
          class="timebar"
          [style.width.%]="store.timebarWidth()"
          [style.background]="store.timebarColor()"
        ></div>
      </div>
      <div class="meter stat">
        <div class="lbl">score</div>
        <div class="val" data-testid="score">{{ store.score() }}</div>
      </div>
      <div class="meter stat combo" [class.flat]="store.comboFlat()">
        <div class="lbl">streak</div>
        <div class="val" data-testid="streak">{{ store.comboLabel() }}</div>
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
