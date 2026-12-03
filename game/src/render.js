// Wordfathom's renderer: everything the player sees, drawn on one canvas.
// It reads the world and a screen name ('title', 'play', 'pause', 'over') and
// draws the well, the tiles, the HUD and the screens. The layout adapts to the
// window, and the screenshot scenes reuse it with a fixed clock.
import { COLS, COLORS, GAME_NAME, POPUP_MS, ROWS, TAGLINE } from './config.js';
import { letterValue } from './words.js';
import { levelOf, targetOf } from './world.js';

/** The clickable buttons the last draw placed, for the mouse handler. */
export const buttons = { play: null, again: null };

/** Where everything sits, from the canvas size. */
export function createLayout(width, height) {
  const side = 250;
  const top = 84;
  const gap = 6;
  // Each row costs a tile plus a gap, and the well adds one more gap, so the
  // tile must fit (height - top - margin) rows of (tile + gap) plus that gap.
  const availH = height - top - 24;
  const availW = width - side * 2 - 80;
  const tile = Math.max(
    28,
    Math.floor(Math.min((availH - gap) / ROWS - gap, (availW - gap) / COLS - gap)),
  );
  const wellW = COLS * (tile + gap) + gap;
  const wellH = ROWS * (tile + gap) + gap;
  const wellX = Math.floor((width - wellW) / 2);
  const wellY = top;
  return {
    width,
    height,
    tile,
    gap,
    well: { x: wellX, y: wellY, w: wellW, h: wellH },
    left: { x: 24, y: top, w: side - 24, h: wellH },
    right: { x: width - side, y: top, w: side - 24, h: wellH },
    // Where a tile at (row, col) is drawn.
    cell(col, row) {
      return {
        x: wellX + gap + col * (tile + gap),
        y: wellY + gap + row * (tile + gap),
        size: tile,
      };
    },
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTile(ctx, x, y, size, letter, value, golden, glow) {
  ctx.save();
  if (glow) {
    ctx.shadowColor = COLORS.clearGlow;
    ctx.shadowBlur = 18 + 10 * glow;
  }
  ctx.fillStyle = golden ? COLORS.goldTile : glow ? COLORS.clearTile : COLORS.tile;
  roundRect(ctx, x, y, size, size, Math.max(6, size * 0.12));
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = golden ? COLORS.goldEdge : COLORS.tileEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = golden ? COLORS.goldText : COLORS.tileText;
  ctx.font = `700 ${Math.floor(size * 0.52)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, x + size / 2, y + size / 2 + 1);
  if (value > 1) {
    ctx.fillStyle = COLORS.tileValue;
    ctx.font = `700 ${Math.floor(size * 0.22)}px system-ui, sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(String(value), x + size - 5, y + size - 4);
  }
  ctx.restore();
}

/** Slow bubbles rising through the water, placed by a fixed formula of time. */
function drawBubbles(ctx, width, height, now) {
  ctx.save();
  for (let i = 0; i < 26; i += 1) {
    const seed = i * 97 + 13;
    const speed = 12 + (seed % 23);
    const x = (seed * 53) % width;
    const period = (height + 80) / speed;
    const age = ((now / 1000 + i * 1.7) % period) / period;
    const y = height + 40 - age * (height + 80);
    const r = 2 + (seed % 5);
    ctx.globalAlpha = 0.10 + 0.10 * (1 - age);
    ctx.strokeStyle = '#9fd8e8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWell(ctx, world, layout, now) {
  const { well } = layout;
  const clearing = new Set(world.clearing.map((c) => c.row + ',' + c.col));
  const pulse = world.clearing.length > 0 ? 0.5 + 0.5 * Math.sin(now / 90) : 0;
  ctx.save();
  ctx.fillStyle = COLORS.wellFill;
  roundRect(ctx, well.x, well.y, well.w, well.h, 14);
  ctx.fill();
  ctx.strokeStyle = COLORS.wellEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  // Grid lines.
  ctx.strokeStyle = COLORS.gridLine;
  ctx.lineWidth = 1;
  for (let c = 1; c < COLS; c += 1) {
    const x = well.x + layout.gap + c * (layout.tile + layout.gap) - layout.gap / 2;
    ctx.beginPath();
    ctx.moveTo(x, well.y + 8);
    ctx.lineTo(x, well.y + well.h - 8);
    ctx.stroke();
  }
  for (let r = 1; r < ROWS; r += 1) {
    const y = well.y + layout.gap + r * (layout.tile + layout.gap) - layout.gap / 2;
    ctx.beginPath();
    ctx.moveTo(well.x + 8, y);
    ctx.lineTo(well.x + well.w - 8, y);
    ctx.stroke();
  }
  // Locked tiles.
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const tile = world.grid[row][col];
      if (!tile) continue;
      const cell = layout.cell(col, row);
      const glowing = clearing.has(row + ',' + col) ? pulse : 0;
      drawTile(ctx, cell.x, cell.y, cell.size, tile.letter, letterValue(tile.letter), tile.golden, glowing);
    }
  }
  // The falling letter, with a faint ghost where it will land.
  const falling = world.falling;
  if (falling) {
    let land = falling.row;
    while (land + 1 < ROWS && world.grid[land + 1][falling.col] === null) land += 1;
    if (land !== falling.row) {
      const ghost = layout.cell(falling.col, land);
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.strokeStyle = COLORS.hudText;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      roundRect(ctx, ghost.x + 2, ghost.y + 2, ghost.size - 4, ghost.size - 4, 8);
      ctx.stroke();
      ctx.restore();
    }
    const cell = layout.cell(falling.col, falling.row);
    ctx.save();
    ctx.shadowColor = COLORS.fallingShadow;
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 5;
    drawTile(ctx, cell.x, cell.y, cell.size, falling.letter, letterValue(falling.letter), falling.golden, 0);
    ctx.restore();
  }
  // Floating score popups.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const popup of world.popups) {
    const age = 1 - popup.timer / POPUP_MS;
    const cell = layout.cell(popup.col, popup.row);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.fillStyle = COLORS.accent;
    ctx.font = `800 ${Math.floor(layout.tile * 0.42)}px system-ui, sans-serif`;
    ctx.fillText(popup.text, cell.x + cell.size / 2, cell.y - age * 26);
    ctx.restore();
  }
  // The target-forged banner.
  if (world.banner) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.bannerTimer / 400);
    ctx.fillStyle = COLORS.panelFill;
    const bw = Math.min(well.w + 40, 460);
    const bx = well.x + (well.w - bw) / 2;
    const by = well.y + well.h / 2 - 26;
    roundRect(ctx, bx, by, bw, 52, 12);
    ctx.fill();
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.accent;
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(world.banner, bx + bw / 2, by + 27);
    ctx.restore();
  }
  ctx.restore();
}

function panelTitle(ctx, x, y, text) {
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

function drawLeftPanel(ctx, world, layout) {
  const { left } = layout;
  let y = left.y + 8;
  ctx.save();
  ctx.textAlign = 'left';
  panelTitle(ctx, left.x, y, 'SCORE');
  y += 40;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText(String(world.score), left.x, y);
  y += 44;
  panelTitle(ctx, left.x, y, 'BEST');
  y += 24;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(String(Math.max(world.best, world.score)), left.x, y);
  y += 48;
  panelTitle(ctx, left.x, y, 'LEVEL');
  y += 40;
  ctx.fillStyle = COLORS.accent;
  ctx.font = '800 40px system-ui, sans-serif';
  ctx.fillText(String(levelOf(world)), left.x, y);
  y += 48;
  panelTitle(ctx, left.x, y, 'TARGET WORD  ·  +150');
  y += 30;
  const target = targetOf(world);
  for (let i = 0; i < target.length; i += 1) {
    const size = 34;
    drawTile(ctx, left.x + i * (size + 5), y, size, target[i], 0, false, 0);
  }
  y += 34 + 34;
  panelTitle(ctx, left.x, y, 'WORDS FORGED');
  y += 30;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(String(world.words), left.x, y);
  y += 40;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '400 13px system-ui, sans-serif';
  const lines = [
    'Steer each falling letter',
    'into a column. Spell a word',
    'of 3+ letters in a row or a',
    'column and it clears.',
    '',
    'Longer words pay more.',
    'Golden letters pay triple.',
  ];
  for (const line of lines) {
    ctx.fillText(line, left.x, y);
    y += 19;
  }
  ctx.restore();
}

function drawRightPanel(ctx, world, layout) {
  const { right } = layout;
  let y = right.y + 8;
  ctx.save();
  ctx.textAlign = 'left';
  panelTitle(ctx, right.x, y, 'NEXT');
  y += 12;
  if (world.next) {
    drawTile(ctx, right.x, y, 52, world.next, 0, false, 0);
  }
  y += 52 + 30;
  panelTitle(ctx, right.x, y, 'BANK  ·  press B');
  y += 12;
  if (world.banked) {
    drawTile(ctx, right.x, y, 52, world.banked.letter, 0, world.banked.golden, 0);
  } else {
    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    roundRect(ctx, right.x, y, 52, 52, 8);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  y += 52 + 34;
  panelTitle(ctx, right.x, y, 'RECENT WORDS');
  y += 26;
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '700 19px system-ui, sans-serif';
  for (const word of world.found.slice(0, 8)) {
    ctx.fillText(word, right.x, y);
    y += 26;
  }
  if (world.found.length === 0) {
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = '400 14px system-ui, sans-serif';
    ctx.fillText('No words yet —', right.x, y);
    y += 20;
    ctx.fillText('spell your first!', right.x, y);
  }
  y = right.y + right.h - 96;
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '400 13px system-ui, sans-serif';
  const controls = ['← →  move', '↓  soft drop', 'Space  hard drop', 'B  bank letter', 'P  pause', 'M  sound'];
  for (const line of controls) {
    ctx.fillText(line, right.x, y);
    y += 19;
  }
  ctx.restore();
}

function drawHeader(ctx, layout) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(GAME_NAME, 24, 48);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '400 15px system-ui, sans-serif';
  ctx.fillText(TAGLINE, 340, 48);
  ctx.restore();
}

function drawOverlay(ctx, layout, lines, buttonLabel) {
  const { width, height } = layout;
  ctx.save();
  ctx.fillStyle = 'rgba(4, 14, 22, 0.72)';
  ctx.fillRect(0, 0, width, height);
  const pw = 620;
  const ph = 84 + lines.length * 30 + (buttonLabel ? 86 : 20);
  const px = (width - pw) / 2;
  const py = (height - ph) / 2;
  ctx.fillStyle = COLORS.panelFill;
  roundRect(ctx, px, py, pw, ph, 16);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  let y = py + 52;
  for (const line of lines) {
    ctx.fillStyle = line.bold ? COLORS.hudText : COLORS.hudDim;
    ctx.font = line.bold
      ? '800 30px system-ui, sans-serif'
      : '400 17px system-ui, sans-serif';
    ctx.fillText(line.text, width / 2, y);
    y += line.bold ? 44 : 30;
  }
  if (buttonLabel) {
    const bw = 260;
    const bh = 52;
    const bx = (width - bw) / 2;
    const by = py + ph - 70;
    ctx.fillStyle = COLORS.buttonFill;
    roundRect(ctx, bx, by, bw, bh, 12);
    ctx.fill();
    ctx.fillStyle = COLORS.buttonText;
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(buttonLabel, width / 2, by + bh / 2 + 1);
    ctx.textBaseline = 'alphabetic';
    const rect = { x: bx, y: by, w: bw, h: bh };
    ctx.restore();
    return rect;
  }
  ctx.restore();
  return null;
}

/** The title screen: the rules, the controls and the twist, over a demo well. */
function drawTitle(ctx, world, layout) {
  buttons.play = drawOverlay(ctx, layout, [
    { text: GAME_NAME, bold: true },
    { text: 'Letters fall into the well. You steer them. Words rise out of it.' },
    { text: 'Spell a word of 3+ letters in a row or a column — it clears for points.' },
    { text: 'Longer words pay more. Golden letters pay triple. Chains pay extra.' },
    { text: 'Forge the target word each level for +150. Bank a letter with B.' },
    { text: 'The well fills to the top and the game is over. How deep can you go?' },
    { text: '← → move · ↓ soft drop · Space hard drop · B bank · P pause · M sound' },
  ], '▶  PLAY');
}

/** The game-over screen: the score, the best, and the words the run forged. */
function drawOver(ctx, world, layout) {
  const isBest = world.score > 0 && world.score >= world.best;
  const lines = [
    { text: 'THE WELL IS FULL', bold: true },
    { text: 'Score  ' + world.score + (isBest ? '  ·  NEW BEST!' : '  ·  Best ' + world.best) },
    { text: world.words + ' words forged' + (world.found.length > 0 ? ': ' + world.found.slice(0, 6).join(', ') : '') },
    { text: 'Press R or click below to dive again.' },
  ];
  buttons.again = drawOverlay(ctx, layout, lines, '↻  PLAY AGAIN');
}

function drawPause(ctx, layout) {
  drawOverlay(ctx, layout, [
    { text: 'PAUSED', bold: true },
    { text: 'Press P or click anywhere to keep playing.' },
  ], null);
}

/** Draw one frame. `now` is milliseconds, used for the clear glow and bubbles. */
export function drawScene(ctx, world, screen, now) {
  const layout = createLayout(ctx.canvas.width, ctx.canvas.height);
  buttons.play = null;
  buttons.again = null;
  const gradient = ctx.createLinearGradient(0, 0, 0, layout.height);
  gradient.addColorStop(0, COLORS.backgroundTop);
  gradient.addColorStop(1, COLORS.backgroundBottom);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, layout.width, layout.height);
  drawBubbles(ctx, layout.width, layout.height, now);
  drawHeader(ctx, layout);
  drawWell(ctx, world, layout, now);
  drawLeftPanel(ctx, world, layout);
  drawRightPanel(ctx, world, layout);
  if (screen === 'title') drawTitle(ctx, world, layout);
  else if (screen === 'over') drawOver(ctx, world, layout);
  else if (screen === 'pause') drawPause(ctx, layout);
}
