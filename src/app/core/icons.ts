import { IconName } from './models';

/**
 * Icon library — color-templated SVG path strings.
 *
 * The colour slot is written as the **quoted attribute value** `"C"`
 * (`fill="C"` / `stroke="C"`). `iconSVG()` substitutes only `="C"`, never a bare
 * `C`, because uppercase `C` is also the SVG path command for a cubic Bézier
 * curve — replacing every `C` would corrupt path data and paint a blank tile.
 *
 * Second trap: a malformed arc (`a`/`A`) whose radius can't span its endpoints,
 * or whose flags are mis-packed, can render **zero fill area** — blank even though
 * the path "parses". This is how `moon` once broke. Verify new arc-based icons
 * visually and run the render tests (`*.render.spec.ts`).
 */
export const ICONS: Record<string, string> = {
  apple: `<path d="M50 22c4-10 14-12 18-10-2 6-8 10-14 10 8-2 16 4 16 18 0 18-12 32-20 32-3 0-5-2-8-2s-5 2-8 2c-8 0-20-14-20-32 0-14 10-20 18-18-4-2-6-6-6-10 8 0 14 4 16 10z" fill="C"/>`,
  star: `<path d="M50 12 61 38 89 40 67 58 74 86 50 70 26 86 33 58 11 40 39 38z" fill="C"/>`,
  heart: `<path d="M50 84C20 64 12 44 12 32 12 20 22 14 31 14c8 0 15 5 19 12 4-7 11-12 19-12 9 0 19 6 19 18 0 12-8 32-38 52z" fill="C"/>`,
  umbrella: `<path d="M50 14c22 0 40 16 42 34H8C10 30 28 14 50 14z" fill="C"/><path d="M50 14v54c0 8-4 14-12 14s-12-6-12-12" fill="none" stroke="C" stroke-width="6" stroke-linecap="round"/>`,
  bolt: `<path d="M56 8 26 54h18l-8 38 34-50H50z" fill="C"/>`,
  leaf: `<path d="M82 18C40 18 18 44 18 78c34 0 64-22 64-60zM30 78C44 56 60 44 74 38" fill="C"/>`,
  fish: `<path d="M14 50c14-20 44-20 58 0-14 20-44 20-58 0z" fill="C"/><path d="M72 50 92 34v32z" fill="C"/><circle cx="34" cy="46" r="3.5" fill="#ffffff"/>`,
  moon: `<path d="M62 18a38 38 0 1 0 0 64a30 30 0 1 1 0-64z" fill="C"/>`,
  key: `<circle cx="34" cy="34" r="18" fill="none" stroke="C" stroke-width="9"/><path d="M46 46 84 84M72 72l10-4M64 64l8-4" stroke="C" stroke-width="9" fill="none" stroke-linecap="round"/>`,
  flower: `<circle cx="50" cy="50" r="11" fill="C"/><g fill="C"><ellipse cx="50" cy="24" rx="11" ry="16"/><ellipse cx="50" cy="76" rx="11" ry="16"/><ellipse cx="24" cy="50" rx="16" ry="11"/><ellipse cx="76" cy="50" rx="16" ry="11"/></g>`,
  rocket: `<path d="M50 8c16 10 22 30 22 48l-10 10H38L28 56C28 38 34 18 50 8z" fill="C"/><path d="M38 66 24 88l16-8M62 66 76 88l-16-8" fill="C"/><circle cx="50" cy="42" r="7" fill="#ffffff"/>`,
  cloud: `<path d="M28 70a18 18 0 010-36 24 24 0 0146-6 16 16 0 012 42z" fill="C"/>`,
  anchor: `<circle cx="50" cy="20" r="9" fill="none" stroke="C" stroke-width="6"/><path d="M50 29v50M30 50H70M22 64c4 16 24 22 28 14M78 64c-4 16-24 22-28 14" stroke="C" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  gem: `<path d="M30 20h40l18 22-38 42-38-42z" fill="C"/><path d="M12 42h76M30 20 50 84 70 20" stroke="#ffffff" stroke-width="3" fill="none"/>`,
  bell: `<path d="M50 14c14 0 22 12 22 28v16l8 12H20l8-12V42c0-16 8-28 22-28z" fill="C"/><circle cx="50" cy="84" r="7" fill="C"/>`,
  crown: `<path d="M14 72 22 32l16 18 12-26 12 26 16-18 8 40z" fill="C"/>`,
};

/** All icon names, eligible as targets and decoys automatically. */
export const NAMES: IconName[] = Object.keys(ICONS);
