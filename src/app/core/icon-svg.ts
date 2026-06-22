import { ICONS } from './icons';

/**
 * Build a real SVG string for an icon, in a given colour and rotation.
 *
 * The core trick: the substitution is deliberately scoped to the quoted attribute
 * value `="C"` (not any bare `C`), because uppercase `C` is also the SVG cubic
 * Bézier path command — replacing every `C` would corrupt path data and paint a
 * blank tile. Rotation is purely visual noise and never affects matching.
 */
export function iconSVG(name: string, color: string, rot = 0): string {
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" preserveAspectRatio="xMidYMid meet" style="transform:rotate(${rot}deg)">${ICONS[name].replace(/="C"/g, `="${color}"`)}</svg>`;
}
