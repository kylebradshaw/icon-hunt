import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

/**
 * Two Vitest projects:
 *
 *  - `unit`   — pure game-logic specs (`*.unit.spec.ts`) in a Node environment.
 *               Deterministic via a seeded RNG; no DOM needed.
 *  - `render` — pixel-based icon/board render specs (`*.render.spec.ts`) in a REAL
 *               browser (Vitest browser mode, Playwright/Chromium provider). This
 *               preserves the original blank-tile detection: rasterise each icon to
 *               a canvas and count painted pixels — a geometry check (getBBox) would
 *               report bounds even for a path that fills nothing (how `moon` broke).
 */
export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/app/core/**/*.unit.spec.ts'],
        },
      },
      {
        test: {
          name: 'render',
          include: ['src/app/core/**/*.render.spec.ts'],
          browser: {
            enabled: true,
            provider: playwright(),
            headless: true,
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
});
