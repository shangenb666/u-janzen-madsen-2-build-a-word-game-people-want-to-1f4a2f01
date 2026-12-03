// A tiny seeded random number generator (mulberry32), so the game can run the
// same way twice when a seed is given: real play seeds it from the clock, and
// the screenshot scenes seed it from a fixed number.
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one element of `items` using `rng`, which must return [0, 1). */
export function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/**
 * Draw a letter the way English deals them: common letters turn up far more
 * often than rare ones, so the well usually holds something a word can be
 * made from. The weights follow rough letter frequency, not Scrabble counts:
 * 98 tiles in the bag, E the commonest at 12 and Q, Z, J, X, K the rarest.
 */
const LETTER_BAG =
  'EEEEEEEEEEEE' + // E x12
  'AAAAAAAAA' + // A x9
  'IIIIIIIII' + // I x9
  'OOOOOOOO' + // O x8
  'NNNNNN' + // N x6
  'RRRRRR' + // R x6
  'TTTTTT' + // T x6
  'LLLL' + // L x4
  'SSSS' + // S x4
  'UUUU' + // U x4
  'DDDD' + // D x4
  'GGG' + // G x3
  'BB' + 'CC' + 'MM' + 'PP' + 'FF' + 'HH' + 'VV' + 'WW' + 'YY' + // x2 each
  'K' + 'J' + 'X' + 'Q' + 'Z'; // x1 each

/** Draw one letter from the bag with `rng`. */
export function drawLetter(rng) {
  return LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)];
}
