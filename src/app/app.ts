import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { Board } from './components/board';
import { FloatLayer } from './components/float-layer';
import { Hud } from './components/hud';
import { Overlay } from './components/overlay';
import { Targets } from './components/targets';
import { GameStore } from './game.store';
import { SoundService } from './sound.service';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Hud, Targets, Board, Overlay, FloatLayer],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  protected readonly store = inject(GameStore);
  protected readonly sound = inject(SoundService);

  ngOnInit(): void {
    this.store.showMenu();
  }
}
