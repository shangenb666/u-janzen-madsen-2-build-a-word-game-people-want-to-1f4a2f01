// Wordfathom's boot and loop: one canvas, one world, four screens.
//   title -> play -> (pause) -> over -> play ...
// A `?shot=start|play|end` URL draws one staged frame instead of playing, so
// the screenshots are real renders of the game code. The best score lives in
// localStorage and survives between visits.
import { COLS } from './config.js';
import { makeRng } from './random.js';
import {
  createWorld,
  dropOne,
  hardDrop,
  levelOf,
  moveFalling,
  resetWorld,
  stepWorld,
  swapBank,
} from './world.js';
import { buttons, createLayout, drawScene } from './render.js';
import { attachInput } from './input.js';
import {
  ensureAudio,
  isMuted,
  playBank,
  playLevel,
  playLock,
  playMove,
  playOver,
  playTarget,
  playWord,
  setMuted,
} from './audio.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'wordfathom-best';
const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d');

function readBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}

function writeBest(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // Private windows and sandboxes may refuse storage; the game plays on.
  }
}

// The world, seeded from the clock so every run deals different letters.
const world = createWorld(makeRng((Date.now() ^ Math.random() * 1e9) >>> 0));
world.best = readBest();
let screen = 'title';
let lastLevel = 1;
let lastFrame = performance.now();

/** Keep the canvas the size of its window, in CSS pixels. */
function fitCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  canvas.style.width = window.innerWidth + 'px';
  canvas.style.height = window.innerHeight + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

/** Start a fresh run from the title or the game-over screen. */
function startGame() {
  ensureAudio();
  resetWorld(world);
  world.best = readBest();
  lastLevel = 1;
  screen = 'play';
  announce('A new game has begun. Steer the falling letters and spell words.');
}

/** The well is full: record the best and show the end screen. */
function endGame() {
  screen = 'over';
  if (world.score > world.best) {
    world.best = world.score;
    writeBest(world.score);
  }
  playOver();
  announce('Game over. You scored ' + world.score + ' with ' + world.words + ' words.');
}

/** One animation frame: step the world, play its sounds, draw it. */
function frame(now) {
  const dt = Math.min(100, now - lastFrame);
  lastFrame = now;
  if (screen === 'play') {
    const before = { score: world.score, level: levelOf(world) };
    stepWorld(world, dt);
    if (world.score > before.score) {
      if (world.banner) playTarget();
      else playWord(world.found[0] ? world.found[0].length : 3);
    }
    if (levelOf(world) > before.level) playLevel();
    if (world.over) endGame();
  }
  drawScene(ctx, world, screen, now);
  requestAnimationFrame(frame);
}

// ---- input: what each gesture means on each screen ----

function columnAt(x, y) {
  const layout = createLayout(canvas.width, canvas.height);
  const { well } = layout;
  if (y < well.y || y > well.y + well.h) return -1;
  const col = Math.floor((x - well.x) / (layout.tile + layout.gap));
  return col >= 0 && col < COLS ? col : -1;
}

function hitButton(x, y) {
  for (const rect of [buttons.play, buttons.again]) {
    if (rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
      startGame();
      return true;
    }
  }
  return false;
}

// ---- screenshot mode: one staged frame, then stop. In shot mode no input
// is attached and no loop runs, so a stray keypress cannot disturb the frame.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

if (!shot) attachInput(canvas, {
  move(direction) {
    if (screen !== 'play' || !world.falling) return;
    ensureAudio();
    if (moveFalling(world, direction)) playMove();
  },
  softDrop() {
    if (screen !== 'play' || !world.falling) return;
    ensureAudio();
    const result = dropOne(world);
    if (result === 'word' || result === 'locked') playLock();
  },
  hardDrop() {
    if (screen !== 'play' || !world.falling) return;
    ensureAudio();
    const result = hardDrop(world);
    if (result === 'word' || result === 'locked') playLock();
  },
  bank() {
    if (screen !== 'play') return;
    ensureAudio();
    if (swapBank(world)) playBank();
  },
  pause() {
    if (screen === 'play') {
      screen = 'pause';
      announce('Paused.');
    } else if (screen === 'pause') {
      screen = 'play';
      lastFrame = performance.now();
    }
  },
  toggleSound() {
    ensureAudio();
    const muted = setMuted(!isMuted());
    announce(muted ? 'Sound off.' : 'Sound on.');
  },
  start() {
    if (screen === 'title' || screen === 'over') startGame();
  },
  restart() {
    if (screen === 'over' || screen === 'pause') startGame();
  },
  clickColumn(col) {
    if (screen === 'title' || screen === 'over') {
      startGame();
      return;
    }
    if (screen !== 'play' || !world.falling) return;
    ensureAudio();
    // Clicking a column steers the falling letter there, one step at a time
    // per click, so a click never teleports a letter through a wall.
    const direction = col > world.falling.col ? 1 : col < world.falling.col ? -1 : 0;
    if (direction !== 0 && moveFalling(world, direction)) playMove();
  },
  clickAnywhere() {
    if (screen === 'pause') {
      screen = 'play';
      lastFrame = performance.now();
    }
  },
  hitButton,
  columnAt,
});

if (shot) {
  const seed = Number(params.get('seed') ?? 1) || 1;
  const shotWorld = createWorld(makeRng(seed));
  shotWorld.best = 0;
  const staged = stageShot(shot, shotWorld);
  drawScene(ctx, shotWorld, staged.screen, staged.now);
  announce('Screenshot scene: ' + shot);
  document.title = 'Wordfathom — shot ' + shot;
} else {
  announce('Wordfathom. Letters fall, words rise. Press Enter to play.');
  requestAnimationFrame(frame);
}
