import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { iconSVG } from '../core/icon-svg';

/**
 * Renders one color-templated icon. The SVG comes from the fixed `ICONS` map with
 * a controlled colour/rotation, so `bypassSecurityTrustHtml` is safe here and
 * avoids Angular's sanitizer stripping the `transform:rotate(...)` style.
 *
 * The host is the sized box; global CSS sizes `app-icon` per context.
 */
@Component({
  selector: 'app-icon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="ic" [innerHTML]="svg()"></span>`,
  styles: `
    :host {
      display: block;
      line-height: 0;
    }
    .ic {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class Icon {
  readonly name = input.required<string>();
  readonly color = input.required<string>();
  readonly rot = input(0);

  private readonly sanitizer = inject(DomSanitizer);

  readonly svg = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(iconSVG(this.name(), this.color(), this.rot())),
  );
}
