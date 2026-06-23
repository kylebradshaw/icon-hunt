import { ICONS, TWEAKS } from './icons';

/**
 * Build a real SVG string for an icon, in a given colour and rotation.
 *
 * The core trick: the substitution is deliberately scoped to the quoted attribute
 * value `="C"` (not any bare `C`), because uppercase `C` is also the SVG cubic
 * Bézier path command — replacing every `C` would corrupt path data and paint a
 * blank tile. Rotation is purely visual noise and never affects matching.
 *
 * The viewBox is `0 0 256 256` to match the Phosphor icon coordinate space (see
 * `icons.ts`). Each icon's fixed `TWEAKS` transform (flip/skew/tilt — its "house
 * style") is applied on an inner `<g>`; the per-cell `rot` noise is a CSS
 * transform on the root `<svg>` so the two compose without interfering.
 */
export function iconSVG(name: string, color: string, rot = 0): string {
  const tweak = TWEAKS[name] ?? '';
  const paths = ICONS[name].replace(/="C"/g, `="${color}"`);
  return `<svg viewBox="0 0 256 256" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style="transform:rotate(${rot}deg)"><g transform="${tweak}">${paths}</g></svg>`;
}
