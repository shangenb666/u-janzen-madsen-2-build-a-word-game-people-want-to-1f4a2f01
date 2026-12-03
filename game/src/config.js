// Wordfathom tuning: every number that shapes how the game feels lives here,
// so the world, the renderer and the screenshots all read the same values.
export const COLS = 5;
export const ROWS = 8;
export const MIN_WORD = 3;

// The game's name and tagline, shared by the header and the page title.
export const GAME_NAME = 'WORDFATHOM';
export const TAGLINE = 'Letters fall. Words rise.';

// How fast a letter falls, in milliseconds per row: quicker as the level rises.
export const FALL_START_MS = 950;
export const FALL_STEP_MS = 55;
export const FALL_MIN_MS = 300;

// A word clears only after it has glowed for this long, so the player sees it.
export const CLEAR_MS = 450;
// Floating "+points" popups fade after this long.
export const POPUP_MS = 1100;

// Score: each cleared word pays the sum of its letter values, times a length
// multiplier, plus a bonus for every extra word cleared at the same moment.
export const LENGTH_MULT = { 3: 1, 4: 1.5, 5: 2, 6: 2.5, 7: 3, 8: 3.5 };
export const EXTRA_WORD_BONUS = 25;
// Forging the level's target word pays this on top of the word's own points.
export const TARGET_BONUS = 150;
// One level every 300 points.
export const POINTS_PER_LEVEL = 300;

// A golden letter is worth three times its face value and shows up this often.
export const GOLDEN_CHANCE = 0.1;

// One target word per level; forming it anywhere in the well pays the bonus.
// They are all common words, short enough to fit a row or a column.
export const TARGET_WORDS = [
  'CLOUD', 'OCEAN', 'LIGHT', 'STORM', 'BRAVE', 'MUSIC', 'DREAM', 'FLAME',
  'RIVER', 'HEART', 'GOLDEN', 'SILVER', 'MEADOW', 'HARBOR', 'LANTERN', 'JOURNEY',
];

// The well's look: deep water at night, warm parchment letters, gold for luck.
export const COLORS = {
  backgroundTop: '#0b1e2d',
  backgroundBottom: '#071018',
  wellFill: '#0e2a3d',
  wellEdge: '#1d4a63',
  gridLine: '#16384c',
  tile: '#f2e3c2',
  tileEdge: '#c9a86a',
  tileText: '#2b2118',
  tileValue: '#7a5c2e',
  goldTile: '#ffd76a',
  goldEdge: '#e0a92e',
  goldText: '#4a3200',
  fallingShadow: 'rgba(0,0,0,0.45)',
  clearGlow: '#7dffb0',
  clearTile: '#b8ffcf',
  hudText: '#dceef5',
  hudDim: '#7fa3b5',
  accent: '#ffd76a',
  accentDim: '#e0a92e',
  danger: '#ff7a6b',
  panelFill: 'rgba(8, 26, 38, 0.92)',
  panelEdge: '#2a6a86',
  buttonFill: '#e0a92e',
  buttonText: '#241a05',
};
