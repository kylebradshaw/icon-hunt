import { Capacitor } from '@capacitor/core';

/**
 * Runtime context detection.
 *
 * The same codebase ships as a PWA (browser) and as a native iOS app via
 * Capacitor. `Capacitor.getPlatform()` returns `'web'` in the browser and
 * `'ios'`/`'android'` inside the native shell, so we can light up
 * keyboard-first play (focus ring, arrow/space navigation) only on the web,
 * where a physical keyboard is expected — touch builds stay touch-only.
 */
export function isWebPlatform(): boolean {
  return Capacitor.getPlatform() === 'web';
}
