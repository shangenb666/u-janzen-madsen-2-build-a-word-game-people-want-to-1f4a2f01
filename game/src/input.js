// Wordfathom's input: keyboard and mouse, translated into world moves.
// The handler owns no game state; it calls back into main.js, which decides
// what each key means on the current screen.
import { COLS } from './config.js';

/**
 * Wire up keyboard and mouse on `canvas`.
 * `actions` is what main.js does with each gesture:
 *   move(dir), softDrop(), hardDrop(), bank(), pause(), toggleSound(),
 *   start(), restart(), clickColumn(col), clickAnywhere().
 * Returns a function that removes the listeners.
 */
export function attachInput(canvas, actions) {
  const onKey = (event) => {
    // Ignore keys typed with a modifier held, and repeats of the pause key.
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (key === 'ArrowLeft') {
      actions.move(-1);
      event.preventDefault();
    } else if (key === 'ArrowRight') {
      actions.move(1);
      event.preventDefault();
    } else if (key === 'ArrowDown') {
      actions.softDrop();
      event.preventDefault();
    } else if (key === ' ') {
      actions.hardDrop();
      event.preventDefault();
    } else if (key === 'b' || key === 'B') {
      actions.bank();
    } else if (key === 'p' || key === 'P') {
      actions.pause();
    } else if (key === 'm' || key === 'M') {
      actions.toggleSound();
    } else if (key === 'Enter') {
      actions.start();
    } else if (key === 'r' || key === 'R') {
      actions.restart();
    }
  };

  // One pointer handler covers mouse and touch alike, so a tap on a column
  // steers the letter just as a click does.
  const onPointer = (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    // A click on a button the renderer placed starts or restarts the game.
    if (actions.hitButton && actions.hitButton(x, y)) return;
    // A click on the well steers the falling letter to that column.
    const col = actions.columnAt ? actions.columnAt(x, y) : -1;
    if (col >= 0 && col < COLS) actions.clickColumn(col);
    else actions.clickAnywhere();
  };

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointer);
  return () => {
    window.removeEventListener('keydown', onKey);
    canvas.removeEventListener('pointerdown', onPointer);
  };
}
