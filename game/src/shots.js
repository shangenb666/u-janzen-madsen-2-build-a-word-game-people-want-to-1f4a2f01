// Wordfathom's screenshot scenes: the three frames the dossier carries, each
// one a real game state played forward through the world's own rules with
// scripted drops, so the frame is what the game really looks like — never a
// mock-up. The same seed always gives the same frame.
//   start: the title screen over a demo well.
//   play:  a round in full swing: a deep well, the target word one letter
//          short, and a golden W clearing two words at the same moment.
//   end:   the well filled to the top and the game-over screen.
import { COLS } from './config.js';
import { hardDrop, resetWorld, stepWorld, swapBank } from './world.js';

/**
 * Drop one letter into a column through the real lock path: it falls to its
 * landing cell, locks in, and the world looks for words, exactly as a
 * player's drop would. Returns what the lock did ('locked', 'word', 'over').
 */
function dropLetter(world, letter, col, golden = false) {
  world.falling = { letter, col, row: 0, golden };
  world.swapped = false;
  return hardDrop(world);
}

/** Fill a column from the bottom with `letters`, one drop each. */
function fillColumn(world, col, letters) {
  for (const letter of letters) dropLetter(world, letter, col);
}

// Letters that never spell a word together: only rare consonants, so a well
// filled with them in the same order stays wordless in every row and column.
const DEAD_COLUMN = ['Q', 'Z', 'X', 'J', 'V', 'K', 'Q', 'Z'];

/** The demo well behind the title screen: two rows of keyboard letters. */
function stageStart(world) {
  resetWorld(world);
  for (let col = 0; col < COLS; col += 1) {
    dropLetter(world, 'QWERT'[col], col);
  }
  for (let col = 0; col < COLS; col += 1) {
    dropLetter(world, 'ASDFG'[col], col);
  }
  return { screen: 'title', now: 200 };
}

/**
 * A round in full swing. SEA and CAT are already forged, so the score, the
 * forged count and the recent list all carry a history; the well then fills
 * five deep with the target word CLOUD one letter short along the bottom —
 * C L O U under a golden C, a stray F holding the last column. The frame
 * catches a golden W landing on that column: ELBOW clears across the row
 * while WOLF clears down the column, both glowing at once. The fill stacks
 * are spelled so no row or column reads as a word before that last drop.
 */
function stagePlay(world) {
  resetWorld(world);
  dropLetter(world, 'S', 0);
  dropLetter(world, 'E', 1);
  dropLetter(world, 'A', 2);
  // Let SEA finish clearing before the next word is forged.
  stepFor(world, 500);
  dropLetter(world, 'C', 0);
  dropLetter(world, 'A', 1);
  dropLetter(world, 'T', 2);
  // Let CAT finish clearing and its popup fade. The dealt letter idles:
  // 700 ms is not enough of its 950 ms step for it to fall a row.
  stepFor(world, 500);
  stepFor(world, 700);
  // Fill the well column by column, bottom tile first. The first drop also
  // banks the dealt letter, so the BANK slot is in play in the frame.
  dropLetter(world, 'C', 0, true);
  swapBank(world);
  dropLetter(world, 'V', 0);
  dropLetter(world, 'B', 0);
  dropLetter(world, 'E', 0);
  dropLetter(world, 'K', 0);
  dropLetter(world, 'L', 1);
  dropLetter(world, 'T', 1);
  dropLetter(world, 'P', 1);
  dropLetter(world, 'L', 1);
  dropLetter(world, 'Z', 1);
  dropLetter(world, 'O', 2);
  dropLetter(world, 'X', 2);
  dropLetter(world, 'J', 2);
  dropLetter(world, 'B', 2);
  dropLetter(world, 'F', 2);
  dropLetter(world, 'W', 2, true);
  dropLetter(world, 'U', 3);
  dropLetter(world, 'R', 3);
  dropLetter(world, 'M', 3);
  dropLetter(world, 'O', 3);
  dropLetter(world, 'G', 3);
  dropLetter(world, 'F', 4);
  dropLetter(world, 'L', 4);
  dropLetter(world, 'O', 4);
  // The golden W: ELBOW across, WOLF down, one lock and two clears.
  dropLetter(world, 'W', 4, true);
  // Both words are glowing now; render before the clear timer runs out.
  return { screen: 'play', now: 200 };
}

/** Forge SEA for a score, then fill the well with dead letters until it tops out. */
function stageEnd(world) {
  resetWorld(world);
  dropLetter(world, 'S', 0);
  dropLetter(world, 'E', 1);
  dropLetter(world, 'A', 2);
  // Let SEA finish clearing and its popup fade before the well fills.
  stepFor(world, 1200);
  for (let col = 0; col < COLS; col += 1) fillColumn(world, col, DEAD_COLUMN);
  return { screen: 'over', now: 200 };
}

/** Advance the world without drawing, in small fixed steps. */
function stepFor(world, ms) {
  stepWorld(world, ms);
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the fixed clock to draw it with.
 */
export function stageShot(name, world) {
  if (name === 'play') return stagePlay(world);
  if (name === 'end') return stageEnd(world);
  return stageStart(world);
}
