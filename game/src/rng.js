// Seeded randomness for LANTERNFALL.
// The game never calls Math.random during play: every spawn, gust and
// star position comes from one mulberry32 stream, so a screenshot seed
// replays the exact same run on any machine.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Roll a number in [min, max) from a stream.
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

// Pick one entry of an array from a stream.
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

// True with probability p (0..1) from a stream.
export function chance(rng, p) {
  return rng() < p;
}
