import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
} from '@angular/core';
import { GameStore } from '../game.store';
import { MODES } from '../core/modes';
import { ModeName } from '../core/models';
import { isWebPlatform } from '../platform';
import { Fireworks } from './fireworks';

/**
 * The single overlay card — shows the mode-select menu before/between games and a
 * celebratory "how far you got" end card when the run ends: the clock running out
 * ("GREAT RUN!") or the kid tapping "I'm done!" ("ALL DONE!" — the only way a zen
 * run ends, since it has no clock). Visible whenever the view isn't `game`.
 */
@Component({
  selector: 'app-overlay',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Fireworks],
  template: `
    @if (store.view() !== 'game') {
      <div class="overlay" data-testid="overlay" (keydown)="onKey($event)">
        @if (store.view() === 'end') {
          <app-fireworks />
        }
        <div class="card">
          @if (store.view() === 'menu') {
            <h2 class="head-font" [innerHTML]="menuTitle"></h2>
            <p>
              Look at the cards up top, then tap every matching icon on the big board. Watch out —
              some look <em>almost</em> right! Clear a few to <b>level up</b> — each level gets a
              little trickier.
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
            <h2 class="head-font" [innerHTML]="endTitle()"></h2>
            <p class="end-kicker">you reached</p>
            <div class="big" data-testid="end-level">Level {{ store.level() }}</div>
            <div class="row">
              <div>score<b>{{ store.score() }}</b></div>
              <div>best streak<b>×{{ store.bestCombo() }}</b></div>
              <div>best level<b>{{ store.topLevel() }}</b></div>
            </div>
            <p>
              {{
                store.level() >= store.topLevel()
                  ? 'A new best — amazing spotting!'
                  : 'Great spotting! Can you get even further?'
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
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly web = isWebPlatform();

  constructor() {
    // When a modal opens (menu or end card), move focus to its first button so
    // the keyboard player lands inside the dialog. Web only — see isWebPlatform.
    effect(() => {
      const v = this.store.view();
      if (!this.web || v === 'game') return;
      requestAnimationFrame(() => this.buttons()[0]?.focus());
    });
  }

  /** All focusable buttons currently in the overlay, in DOM order. */
  private buttons(): HTMLButtonElement[] {
    return Array.from(this.host.nativeElement.querySelectorAll<HTMLButtonElement>('.overlay button'));
  }

  /** Trap Tab / Shift+Tab so focus cycles within the modal's buttons. */
  protected onKey(ev: KeyboardEvent): void {
    if (ev.key !== 'Tab') return;
    const btns = this.buttons();
    if (!btns.length) return;
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    let next = (ev.shiftKey ? i - 1 : i + 1) % btns.length;
    if (next < 0) next = btns.length - 1;
    ev.preventDefault();
    btns[next].focus();
  }

  protected readonly modes: { name: ModeName; label: string }[] = [
    { name: 'easy', label: 'Easy' },
    { name: 'go', label: 'Go!' },
    { name: 'wild', label: 'Wild!' },
  ];

  protected readonly desc = computed(() => MODES[this.store.chosenMode()].desc);

  protected readonly menuTitle = 'SPO<span>TT</span>ED!';
  /** "ALL DONE!" answers the kid's "I'm done!"; a clock-out stays "GREAT RUN!". */
  protected readonly endTitle = computed(() =>
    this.store.endReason() === 'done' ? 'ALL <span>DONE!</span>' : 'GREAT <span>RUN!</span>',
  );
}
