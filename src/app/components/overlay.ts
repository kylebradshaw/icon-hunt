import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { GameStore } from '../game.store';
import { MODES } from '../core/modes';
import { ModeName } from '../core/models';
import { Fireworks } from './fireworks';

/**
 * The single overlay card — shows the mode-select menu before/between games and
 * the win/lose end card after one. Visible whenever the view isn't `game`.
 */
@Component({
  selector: 'app-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Fireworks],
  template: `
    @if (store.view() !== 'game') {
      <div class="overlay" data-testid="overlay">
        @if (store.view() === 'end' && store.won()) {
          <app-fireworks />
        }
        <div class="card">
          @if (store.view() === 'menu') {
            <h2 class="head-font" [innerHTML]="menuTitle"></h2>
            <p>
              Look at the cards up top, then tap every matching icon on the big board. Watch out —
              some look <em>almost</em> right!
            </p>
            <div class="modes">
              @for (m of modes; track m.name) {
                <button
                  [class.on]="store.chosenMode() === m.name"
                  [attr.data-mode]="m.name"
                  (click)="store.chooseMode(m.name)"
                >
                  {{ m.label }}
                </button>
              }
            </div>
            <p style="font-size:14px">{{ desc() }}</p>
            <button class="act" style="margin-top:10px" (click)="store.start(store.chosenMode())">
              Let's play!
            </button>
          } @else {
            <h2 class="head-font" [innerHTML]="store.won() ? wonTitle : lostTitle"></h2>
            <div class="big">{{ store.score() }}</div>
            <div class="row">
              <div>spotted<b>{{ store.spotted() }}</b></div>
              <div>best streak<b>×{{ store.bestCombo() }}</b></div>
              <div>game<b style="font-size:18px">{{ store.modeLabel() }}</b></div>
            </div>
            <p>
              {{
                store.won()
                  ? 'You found every single one — amazing spotting!'
                  : 'So close! Tap play and try again.'
              }}
            </p>
            <div class="end-actions">
              <button class="act" (click)="store.start(store.modeName())">Play again</button>
              <button class="act ghost" (click)="store.showMenu()">Change game</button>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class Overlay {
  protected readonly store = inject(GameStore);

  protected readonly modes: { name: ModeName; label: string }[] = [
    { name: 'easy', label: 'Easy' },
    { name: 'go', label: 'Go!' },
    { name: 'wild', label: 'Wild!' },
  ];

  protected readonly desc = computed(() => MODES[this.store.chosenMode()].desc);

  protected readonly menuTitle = 'SPO<span>TT</span>ED!';
  protected readonly wonTitle = 'YOU DID <span>IT!</span>';
  protected readonly lostTitle = 'TIME<span>’S</span> UP!';
}
