// Drawing only: the game's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled
// with the backdrop colour. Flat shapes and canvas text: letter tiles, the chain
// trail, the feedback line, and the title / round-end / game-over panels.
import { FIELD, FONT, HEARTS, PALETTE, ROUNDS } from './config.js';
import { PHASE_OVER, PHASE_PLAY, PHASE_ROUND_END, PHASE_TITLE, ROUND_DEAD_END, ROUND_GAME_DONE, ROUND_PERFECT } from './game.js';
import { bookSize } from './dictionary.js';

export const TILE = { size: 84, gap: 12, top: 268 };
const UNDO = { x: 1072, y: 640, width: 168, height: 44 };
const FLASH_MS = 450;

/** The tile rectangles for a word of `length` letters, in playfield coordinates. */
export function layoutTiles(length) {
  const total = length * TILE.size + (length - 1) * TILE.gap;
  const left = (FIELD.width - total) / 2;
  const rects = [];
  for (let index = 0; index < length; index += 1) {
    rects.push({ x: left + index * (TILE.size + TILE.gap), y: TILE.top, width: TILE.size, height: TILE.size, index });
  }
  return rects;
}

export function undoRect() {
  return { ...UNDO };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${weight ?? ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ?? ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + width, y, x + width, y + height, radius);
    context.arcTo(x + width, y + height, x, y + height, radius);
    context.arcTo(x, y + height, x, y, radius);
    context.arcTo(x, y, x + width, y, radius);
    context.closePath();
  }

  function drawHeader(state, best) {
    context.textBaseline = 'top';
    text('SHRINKWORD', 40, 26, 30, PALETTE.ink, 'left', '700 ');
    text(`ROUND ${state.round + 1} / ${ROUNDS}`, FIELD.width / 2, 30, 24, PALETTE.muted, 'center');
    text(`SCORE ${state.score}`, FIELD.width - 40, 26, 28, PALETTE.ink, 'right', '700 ');
    // Hearts sit under the score.
    let hearts = '';
    for (let i = 0; i < HEARTS; i += 1) hearts += i < state.hearts ? '♥' : '♡';
    context.fillStyle = PALETTE.heart;
    context.font = `28px ${FONT}`;
    context.textAlign = 'right';
    context.fillText(hearts, FIELD.width - 40, 62);
    text(`BEST ${best}`, FIELD.width - 40, 100, 20, PALETTE.muted, 'right');
  }

  function drawTiles(state, ui, now) {
    const rects = layoutTiles(state.word.length);
    context.textBaseline = 'alphabetic';
    for (const rect of rects) {
      const letter = state.word[rect.index];
      const hovered = ui.hoverTile === rect.index;
      context.fillStyle = hovered ? PALETTE.tileHover : PALETTE.tile;
      roundRect(rect.x, rect.y, rect.width, rect.height, 12);
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = PALETTE.tileEdge;
      context.stroke();
      // A recent move flashes its tile green (a word) or red (not a word).
      if (ui.flash && ui.flash.index === rect.index && now - ui.flash.at < FLASH_MS) {
        context.lineWidth = 4;
        context.strokeStyle = ui.flash.ok ? PALETTE.good : PALETTE.bad;
        roundRect(rect.x - 2, rect.y - 2, rect.width + 4, rect.height + 4, 14);
        context.stroke();
      }
      text(letter.toUpperCase(), rect.x + rect.width / 2, rect.y + 62, 52, PALETTE.ink, 'center', '700 ');
      text(String(rect.index + 1), rect.x + rect.width / 2, rect.y + rect.height + 26, 18, PALETTE.muted, 'center');
    }
  }

  function drawFeedback(state) {
    const color = state.messageKind === 'good' ? PALETTE.good : state.messageKind === 'bad' ? PALETTE.bad : PALETTE.ink;
    context.textBaseline = 'alphabetic';
    text(state.message, FIELD.width / 2, 448, 26, color, 'center', state.messageKind ? '700 ' : '');
  }

  function drawChain(state) {
    const trail = state.chain.map((w) => w.toUpperCase()).join('  →  ');
    context.textBaseline = 'alphabetic';
    text('THE SHRINK SO FAR', FIELD.width / 2, 516, 18, PALETTE.muted, 'center', '700 ');
    // Wrap the trail to two lines at most, keeping the newest words visible.
    const words = trail.split('  →  ');
    const lines = [''];
    for (const word of words) {
      const next = lines[lines.length - 1] === '' ? word : `${lines[lines.length - 1]}  →  ${word}`;
      context.font = `24px ${FONT}`;
      if (context.measureText(next).width > 1080 && lines.length < 2) lines.push(word);
      else lines[lines.length - 1] = next;
    }
    for (let i = 0; i < lines.length; i += 1) {
      text(lines[i], FIELD.width / 2, 552 + i * 34, 24, PALETTE.ink, 'center');
    }
  }

  function drawUndo() {
    context.fillStyle = PALETTE.paper;
    roundRect(UNDO.x, UNDO.y, UNDO.width, UNDO.height, 10);
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.panelEdge;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text('UNDO  (U)', UNDO.x + UNDO.width / 2, UNDO.y + 30, 20, PALETTE.ink, 'center', '700 ');
  }

  function drawPanel(title, lines, prompt, titleColor) {
    const width = 780;
    const height = 150 + lines.length * 36;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, width, height, 16);
    context.fill();
    context.lineWidth = 2;
    context.strokeStyle = PALETTE.panelEdge;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 44, titleColor ?? PALETTE.ink, 'center', '700 ');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 128 + index * 36, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 24, PALETTE.accent, 'center', '700 ');
  }

  const TITLE_LINES = [
    'THE TWIST: delete ONE letter. The letters left must still spell a real word.',
    'Shrink a 7-letter word down to ONE letter. +10 per shrink, +50 for a perfect shrink.',
    'Example:  PLANETS → PLANTS → PANTS → PAT → AT → A',
    'A wrong guess costs 1 of 3 hearts. 5 rounds. Book: 6,552 words.',
    'Click a letter, or press 1–7 to delete it. U undoes a move.',
  ];

  /** Paint one frame: the header and tiles, or a panel for the screen the game is on. */
  function draw(state, screen, best, ui, now) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === PHASE_TITLE) {
      context.textBaseline = 'alphabetic';
      text('SHRINKWORD', FIELD.width / 2, 118, 64, PALETTE.ink, 'center', '800 ');
      text('The word that shrinks.', FIELD.width / 2, 158, 26, PALETTE.accentInk, 'center');
      const lines = [...TITLE_LINES, `Best score: ${best}`];
      // Reuse the panel shape with the how-to lines; the prompt starts the game.
      const width = 900;
      const height = 150 + lines.length * 36;
      const x = (FIELD.width - width) / 2;
      const y = 196;
      context.fillStyle = PALETTE.panel;
      roundRect(x, y, width, height, 16);
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = PALETTE.panelEdge;
      context.stroke();
      text('HOW TO PLAY', FIELD.width / 2, y + 52, 26, PALETTE.ink, 'center', '700 ');
      for (let index = 0; index < lines.length; index += 1) {
        text(lines[index], FIELD.width / 2, y + 100 + index * 36, 21, index === 2 ? PALETTE.ink : PALETTE.muted, 'center', index === 2 ? '700 ' : '');
      }
      text('Press Space or click to start', FIELD.width / 2, y + height - 30, 24, PALETTE.accent, 'center', '700 ');
      return;
    }
    drawHeader(state, best);
    if (screen === PHASE_PLAY) {
      drawTiles(state, ui, now);
      drawFeedback(state);
      text(`${ui.ways} way${ui.ways === 1 ? '' : 's'} to shrink this word`, FIELD.width / 2, 486, 20, PALETTE.muted, 'center');
      drawChain(state);
      drawUndo();
      return;
    }
    if (screen === PHASE_ROUND_END) {
      const perfect = state.roundEnd === ROUND_PERFECT;
      const lines = [
        `The word is ${state.word.toUpperCase()}. Chain: ${state.chain.length} words.`,
        `Score ${state.score}  •  Rounds cleared ${state.roundsCleared} of ${ROUNDS}  •  Perfect shrinks ${state.perfects}`,
      ];
      drawPanel(perfect ? 'PERFECT SHRINK!' : 'DEAD END', lines, state.round + 1 >= ROUNDS ? 'Press Space for the final score' : `Press Space for Round ${state.round + 2}`, perfect ? PALETTE.good : PALETTE.ink);
      return;
    }
    // Game over.
    const done = state.roundEnd === ROUND_GAME_DONE;
    const lines = [
      `Score ${state.score}  •  Best ${best}`,
      `Rounds cleared ${state.roundsCleared} of ${ROUNDS}  •  Perfect shrinks ${state.perfects}  •  Longest chain ${state.bestChain} words`,
      `Book: ${bookSize()} words. Every round starts from a 7-letter word.`,
    ];
    drawPanel(done ? 'ALL ROUNDS DONE!' : 'GAME OVER', lines, 'Press Space to play again', done ? PALETTE.good : PALETTE.bad);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view: () => view };
}
