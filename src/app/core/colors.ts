import { ColorDef } from './models';

/**
 * Bright, kid-readable colours. The display name (`n`) shows up on the target
 * cards, so keep it a plain word a young reader knows. New colours are
 * automatically eligible as targets and decoys.
 */
export const COLORS: ColorDef[] = [
  { n: 'red', v: '#ff4d4d' },
  { n: 'orange', v: '#ff8a2b' },
  { n: 'yellow', v: '#f0a500' },
  { n: 'green', v: '#26c281' },
  { n: 'blue', v: '#3aa8ff' },
  { n: 'purple', v: '#9b5de5' },
  { n: 'pink', v: '#ff5d9e' },
];
