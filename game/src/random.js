// random.js — a tiny seeded RNG (mulberry32) so screenshot staging and the
// crowd can be reproduced exactly from a seed, while live play uses Math.random.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A number in [min, max) from a supplied rng function.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one element of an array with a supplied rng function.
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// Shuffle a copy of an array in place, with a supplied rng function.
export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
