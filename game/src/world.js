// Wordfathom's world: the well, the falling letter, and the rules that turn
// letters into words. Nothing here draws anything or listens to keys; it only
// holds state and steps it forward, so the screenshots can drive it with
// scripted moves and get exactly the same game a player gets.
import {
  CLEAR_MS,
  COLS,
  EXTRA_WORD_BONUS,
  FALL_MIN_MS,
  FALL_START_MS,
  FALL_STEP_MS,
  GOLDEN_CHANCE,
  LENGTH_MULT,
  MIN_WORD,
  POINTS_PER_LEVEL,
  POPUP_MS,
  ROWS,
  TARGET_BONUS,
  TARGET_WORDS,
} from './config.js';
import { isWord, letterValue } from './words.js';
import { drawLetter } from './random.js';

/** One tile in the well: a letter, and whether it is golden (worth triple). */
export function makeTile(letter, golden) {
  return { letter, golden: Boolean(golden) };
}

/** A fresh world: an empty well, level 1, no score, waiting for the first letter. */
export function createWorld(rng) {
  return {
    rng,
    // grid[row][col], row 0 at the top; null is an empty cell.
    grid: Array.from({ length: ROWS }, () => Array(COLS).fill(null)),
    // The letter now falling: { letter, col, row, golden } or null.
    falling: null,
    // The letter held in the bank (B to swap), or null; and whether this
    // falling letter has already used its one swap.
    banked: null,
    swapped: false,
    // The next letter, shown to the player so they can plan ahead.
    next: null,
    score: 0,
    best: 0,
    words: 0,
    // The words forged so far, most recent first, for the end screen.
    found: [],
    // Tiles glowing because they spell a word: [{ row, col }] plus a timer.
    clearing: [],
    clearTimer: 0,
    // Floating "+points" popups: { text, row, col, timer }.
    popups: [],
    // A banner shown across the well, e.g. "TARGET FORGED! +150".
    banner: null,
    bannerTimer: 0,
    // How many words the last clear scored at once (for the combo display).
    lastCombo: 0,
    over: false,
    // Milliseconds until the falling letter drops one row on its own.
    fallTimer: 0,
    // Letters dropped so far; the fall speed reads the level from the score.
    dropped: 0,
  };
}

/** The level from the score: one level every POINTS_PER_LEVEL points. */
export function levelOf(world) {
  return 1 + Math.floor(world.score / POINTS_PER_LEVEL);
}

/** The word this level asks the player to forge. */
export function targetOf(world) {
  return TARGET_WORDS[(levelOf(world) - 1) % TARGET_WORDS.length];
}

/** Milliseconds per falling row at the current level. */
export function fallMs(world) {
  return Math.max(FALL_MIN_MS, FALL_START_MS - FALL_STEP_MS * (levelOf(world) - 1));
}

/** The lowest empty row in `col`, or -1 when the column is full to the top. */
function landingRow(world, col) {
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    if (world.grid[row][col] === null) return row;
  }
  return -1;
}

/** Deal the next falling letter; the well is full when it has nowhere to go. */
function spawn(world) {
  const letter = world.next ?? drawLetter(world.rng);
  const golden = world.rng() < GOLDEN_CHANCE;
  world.next = drawLetter(world.rng);
  // The letter starts in the top cell of its column, so that cell must be free.
  let col = Math.floor(COLS / 2);
  if (world.grid[0][col] !== null) {
    col = -1;
    for (let c = 0; c < COLS; c += 1) {
      if (world.grid[0][c] === null) {
        col = c;
        break;
      }
    }
  }
  if (col === -1) {
    world.falling = null;
    world.over = true;
    return;
  }
  world.falling = { letter, col, row: 0, golden };
  world.swapped = false;
  world.fallTimer = fallMs(world);
}

/** Start (or restart) a run: empty the well and deal the first letters. */
export function resetWorld(world) {
  world.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  world.falling = null;
  world.banked = null;
  world.swapped = false;
  world.next = null;
  world.score = 0;
  world.words = 0;
  world.found = [];
  world.clearing = [];
  world.clearTimer = 0;
  world.popups = [];
  world.banner = null;
  world.bannerTimer = 0;
  world.lastCombo = 0;
  world.over = false;
  world.fallTimer = 0;
  world.dropped = 0;
  spawn(world);
}

/** Can the falling letter slide into `col`? It rides above the stack. */
export function canMove(world, col) {
  const falling = world.falling;
  if (!falling || world.over) return false;
  if (col < 0 || col >= COLS) return false;
  return world.grid[falling.row][col] === null;
}

/** Slide the falling letter left (-1) or right (+1), if the cell is free. */
export function moveFalling(world, direction) {
  const falling = world.falling;
  if (!falling) return false;
  if (canMove(world, falling.col + direction)) {
    falling.col += direction;
    return true;
  }
  return false;
}

/** Drop the falling letter one row now; lock it in when it can go no further. */
export function dropOne(world) {
  const falling = world.falling;
  if (!falling || world.over) return 'none';
  const below = falling.row + 1;
  if (below >= ROWS || world.grid[below][falling.col] !== null) {
    return lockFalling(world);
  }
  falling.row = below;
  return 'moved';
}

/** Lock the falling letter into the well and look for words. Returns what happened. */
export function lockFalling(world) {
  const falling = world.falling;
  if (!falling) return 'none';
  world.grid[falling.row][falling.col] = makeTile(falling.letter, falling.golden);
  world.falling = null;
  world.dropped += 1;
  const found = findWords(world);
  if (found.length > 0) {
    startClear(world, found);
    return 'word';
  }
  if (!world.over) spawn(world);
  return 'locked';
}

/** Drop the falling letter straight to its landing cell. */
export function hardDrop(world) {
  const falling = world.falling;
  if (!falling || world.over) return 'none';
  const row = landingRow(world, falling.col);
  if (row === -1) {
    world.over = true;
    world.falling = null;
    return 'over';
  }
  falling.row = row;
  return lockFalling(world);
}

/**
 * Swap the falling letter with the banked one (B). The first swap of a run
 * banks the letter and deals a fresh one; later swaps trade the two. One
 * swap per falling letter, so the bank is a plan, not a free redraw.
 */
export function swapBank(world) {
  const falling = world.falling;
  if (!falling || world.over || world.swapped) return false;
  const held = world.banked;
  world.banked = { letter: falling.letter, golden: falling.golden };
  if (held === null) {
    spawn(world);
  } else {
    falling.letter = held.letter;
    falling.golden = held.golden;
  }
  world.swapped = true;
  return true;
}

/**
 * Find every word in the well: for each row and each column, take the longest
 * run of filled cells and look for the longest dictionary word inside it as a
 * contiguous run of letters. Returns matches: { word, cells: [{row, col}] }.
 * A run that holds no word scores nothing and stays put.
 */
export function findWords(world) {
  const matches = [];
  const scan = (cells) => {
    // cells: the run's tiles in reading order, each { row, col, letter }.
    const text = cells.map((c) => c.letter).join('');
    for (let len = Math.min(text.length, 8); len >= MIN_WORD; len -= 1) {
      for (let start = 0; start + len <= text.length; start += 1) {
        const word = text.slice(start, start + len);
        if (isWord(word)) {
          matches.push({ word, cells: cells.slice(start, start + len) });
          return;
        }
      }
    }
  };
  // Rows, left to right.
  for (let row = 0; row < ROWS; row += 1) {
    let run = [];
    for (let col = 0; col <= COLS; col += 1) {
      const tile = col < COLS ? world.grid[row][col] : null;
      if (tile) run.push({ row, col, letter: tile.letter });
      else {
        if (run.length >= MIN_WORD) scan(run);
        run = [];
      }
    }
  }
  // Columns, top to bottom.
  for (let col = 0; col < COLS; col += 1) {
    let run = [];
    for (let row = 0; row <= ROWS; row += 1) {
      const tile = row < ROWS ? world.grid[row][col] : null;
      if (tile) run.push({ row, col, letter: tile.letter });
      else {
        if (run.length >= MIN_WORD) scan(run);
        run = [];
      }
    }
  }
  return matches;
}

/** Mark the matched tiles as clearing and score them; the timer clears them. */
function startClear(world, matches) {
  const seen = new Set();
  const cells = [];
  let points = 0;
  let targetHit = false;
  for (const match of matches) {
    let value = 0;
    for (const cell of match.cells) {
      const key = cell.row + ',' + cell.col;
      if (seen.has(key)) continue;
      seen.add(key);
      cells.push(cell);
      const tile = world.grid[cell.row][cell.col];
      value += letterValue(tile.letter) * (tile.golden ? 3 : 1);
    }
    const mult = LENGTH_MULT[match.word.length] ?? 1;
    points += Math.round(value * mult);
    if (match.word === targetOf(world)) targetHit = true;
    world.found.unshift(match.word);
    world.words += 1;
  }
  if (matches.length > 1) points += EXTRA_WORD_BONUS * (matches.length - 1);
  if (targetHit) {
    points += TARGET_BONUS;
    world.banner = 'TARGET FORGED: ' + targetOf(world) + '  +' + TARGET_BONUS;
    world.bannerTimer = 1600;
  }
  world.score += points;
  world.lastCombo = matches.length;
  world.clearing = cells;
  world.clearTimer = CLEAR_MS;
  // The popup floats from the middle of the cleared word, so two clears in a
  // row never stack their "+points" on the same tile.
  const midCol = Math.round(cells.reduce((sum, c) => sum + c.col, 0) / cells.length);
  const topRow = Math.min(...cells.map((c) => c.row));
  world.popups.push({ text: '+' + points, row: topRow, col: midCol, timer: POPUP_MS });
}

/** Clear the glowing tiles and let the letters above them fall into the gaps. */
function finishClear(world) {
  for (const cell of world.clearing) world.grid[cell.row][cell.col] = null;
  world.clearing = [];
  world.clearTimer = 0;
  for (let col = 0; col < COLS; col += 1) {
    let write = ROWS - 1;
    for (let row = ROWS - 1; row >= 0; row -= 1) {
      const tile = world.grid[row][col];
      if (tile) {
        world.grid[write][col] = tile;
        if (write !== row) world.grid[row][col] = null;
        write -= 1;
      }
    }
  }
  // A fall can complete a new word: chains pay out before the next letter.
  const chained = findWords(world);
  if (chained.length > 0) {
    startClear(world, chained);
    return;
  }
  if (!world.over) spawn(world);
}

/** Advance the world by `ms`: the fall timer, the clear glow, popups, banner. */
export function stepWorld(world, ms) {
  if (world.over) return;
  if (world.bannerTimer > 0) {
    world.bannerTimer -= ms;
    if (world.bannerTimer <= 0) world.banner = null;
  }
  for (const popup of world.popups) popup.timer -= ms;
  world.popups = world.popups.filter((p) => p.timer > 0);
  if (world.clearing.length > 0) {
    world.clearTimer -= ms;
    if (world.clearTimer <= 0) finishClear(world);
    return;
  }
  if (!world.falling) return;
  world.fallTimer -= ms;
  while (world.fallTimer <= 0 && world.falling && !world.over) {
    world.fallTimer += fallMs(world);
    if (dropOne(world) !== 'moved') break;
  }
}
