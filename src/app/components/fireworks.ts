import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  viewChild,
} from '@angular/core';

/** One glowing particle: position, velocity, colour and remaining life. */
interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
}

/** Candy palette (matches the board colours) for the bursts. */
const BURST_COLORS = [
  '#ff4d4d',
  '#ff8a2b',
  '#f0a500',
  '#26c281',
  '#3aa8ff',
  '#9b5de5',
  '#ff5d9e',
];

/**
 * A full-screen celebratory fireworks layer, shown when the board is cleared.
 *
 * Pure `<canvas>` + requestAnimationFrame so it costs nothing when not mounted
 * (the overlay only renders it on a win). It is purely decorative and
 * `pointer-events: none`, so the win-card buttons underneath stay tappable.
 *
 * Carsickness guard: honours `prefers-reduced-motion` — when the user prefers
 * reduced motion we skip the animation entirely (a moving-car screen full of
 * flying sparks is exactly what that setting is for).
 */
@Component({
  selector: 'app-fireworks',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<canvas #cv aria-hidden="true"></canvas>`,
  styles: `
    :host {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
    }
    canvas {
      width: 100%;
      height: 100%;
      display: block;
    }
  `,
})
export class Fireworks implements AfterViewInit, OnDestroy {
  private readonly canvasRef = viewChild.required<ElementRef<HTMLCanvasElement>>('cv');

  private ctx: CanvasRenderingContext2D | null = null;
  private raf = 0;
  private sparks: Spark[] = [];
  private lastLaunch = 0;
  private width = 0;
  private height = 0;
  private dpr = 1;

  ngAfterViewInit(): void {
    const reduce =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return; // no animation when reduced motion is requested

    const canvas = this.canvasRef().nativeElement;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) return;

    this.resize();
    addEventListener('resize', this.resize);
    // Seed a couple of immediate bursts so the celebration starts at once.
    this.burst(this.width * 0.3, this.height * 0.4);
    this.burst(this.width * 0.7, this.height * 0.35);
    this.raf = requestAnimationFrame(this.frame);
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.raf);
    removeEventListener('resize', this.resize);
  }

  private readonly resize = (): void => {
    const canvas = this.canvasRef().nativeElement;
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.width = canvas.clientWidth;
    this.height = canvas.clientHeight;
    canvas.width = Math.round(this.width * this.dpr);
    canvas.height = Math.round(this.height * this.dpr);
    this.ctx?.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  };

  /** Explode ~36 sparks outward from (x, y) in one random colour. */
  private burst(x: number, y: number): void {
    const color = BURST_COLORS[Math.floor(Math.random() * BURST_COLORS.length)];
    const count = 34 + Math.floor(Math.random() * 14);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.2;
      const speed = 1.6 + Math.random() * 3.4;
      const max = 50 + Math.floor(Math.random() * 35);
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: max,
        max,
        color,
      });
    }
  }

  private readonly frame = (t: number): void => {
    const ctx = this.ctx;
    if (!ctx) return;

    // Launch a fresh burst at the top-ish of the screen a few times a second.
    if (t - this.lastLaunch > 550) {
      this.lastLaunch = t;
      this.burst(this.width * (0.18 + Math.random() * 0.64), this.height * (0.2 + Math.random() * 0.4));
    }

    // Trailing fade rather than a hard clear, for a glowy look.
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.clearRect(0, 0, this.width, this.height);

    ctx.globalCompositeOperation = 'lighter';
    const next: Spark[] = [];
    for (const s of this.sparks) {
      s.life--;
      if (s.life <= 0) continue;
      s.vy += 0.05; // gravity
      s.vx *= 0.985;
      s.vy *= 0.985;
      s.x += s.vx;
      s.y += s.vy;
      const alpha = s.life / s.max;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.6 * alpha + 0.6, 0, Math.PI * 2);
      ctx.fill();
      next.push(s);
    }
    this.sparks = next;
    ctx.globalAlpha = 1;

    this.raf = requestAnimationFrame(this.frame);
  };
}
