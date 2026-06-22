/**
 * Random-number helpers, with an injectable RNG.
 *
 * Every random draw in the engine flows through these so tests can pass a seeded
 * `Rng` and get deterministic boards/targets. Defaults to `Math.random`, matching
 * the original game exactly.
 */

/** A function returning a float in [0, 1), like `Math.random`. */
export type Rng = () => number;

export const defaultRng: Rng = Math.random;

/** Pick a random element from an array. */
export const rand = <T>(arr: readonly T[], rng: Rng = defaultRng): T =>
  arr[Math.floor(rng() * arr.length)];

/** Random integer in [a, b] inclusive. */
export const ri = (a: number, b: number, rng: Rng = defaultRng): number =>
  Math.floor(rng() * (b - a + 1)) + a;

/**
 * A small seeded PRNG (mulberry32) — handy for deterministic tests. Not used by
 * the shipping game, which uses `Math.random`.
 */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
