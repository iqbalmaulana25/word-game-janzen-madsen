// Boot and the one loop: the game is turn-based, so the loop reads input, applies
// moves, and paints every frame (hover highlights and the move flash need it). The
// game moves between four screens: title, play, round end and game over.
//
// ?shot=start|play|chain|end stages that scene instead of running the loop, paints
// it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY } from './config.js';
import { createGame, PHASE_OVER, PHASE_PLAY, PHASE_ROUND_END, PHASE_TITLE } from './game.js';
import { ACTION_CONFIRM, ACTION_UNDO, createInput } from './input.js';
import { createRenderer, layoutTiles, undoRect } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const game = createGame();
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  let best = readBest();
  // The end scene plays a real game to a real score: bank it as the best, so the
  // game-over panel shows the score it was earned with.
  if (scene.screen === PHASE_OVER && game.state.score > best) {
    best = game.state.score;
    saveBest(best);
  }
  function paint() {
    renderer.draw(game.state, scene.screen, best, { hoverTile: -1, flash: null, ways: game.waysToShrink() }, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let hoverTile = -1;
  let flash = null;
  let lastMessage = '';

  // Screen readers (and anyone watching the page's text) hear the screen changes and each move.
  function announce(message) {
    if (message !== lastMessage) {
      lastMessage = message;
      status.textContent = message;
    }
  }

  function endGameIfOver() {
    if (game.state.phase === PHASE_OVER && game.state.score > best) {
      best = game.state.score;
      saveBest(best);
    }
  }

  /** Client pixels to playfield coordinates, through the renderer's view. */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const view = renderer.view();
    return {
      x: (clientX - rect.left - view.x) / view.scale,
      y: (clientY - rect.top - view.y) / view.scale,
    };
  }

  function handlePointer() {
    const pointer = input.takePointer();
    const point = toField(pointer.x, pointer.y);
    hoverTile = -1;
    if (game.state.phase === PHASE_PLAY) {
      for (const tile of layoutTiles(game.state.word.length)) {
        if (point.x >= tile.x && point.x <= tile.x + tile.width && point.y >= tile.y && point.y <= tile.y + tile.height) {
          hoverTile = tile.index;
          if (pointer.clicked) {
            const before = game.state.word;
            game.deleteLetter(tile.index);
            flash = { index: tile.index, ok: game.state.word !== before, at: performance.now() };
          }
          return;
        }
      }
      const undo = undoRect();
      if (point.x >= undo.x && point.x <= undo.x + undo.width && point.y >= undo.y && point.y <= undo.y + undo.height) {
        if (pointer.clicked) game.undo();
      } else if (pointer.clicked) {
        // A click anywhere else during play does nothing: tiles are the move.
      }
    } else if (pointer.clicked) {
      game.advance();
      endGameIfOver();
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (game.state.phase !== PHASE_PLAY) {
        game.advance();
        endGameIfOver();
      }
    }
    if (actions & ACTION_UNDO && game.state.phase === PHASE_PLAY) game.undo();
    for (const index of input.takeDeletes()) {
      if (game.state.phase !== PHASE_PLAY) continue;
      const before = game.state.word;
      game.deleteLetter(index);
      flash = { index, ok: game.state.word !== before, at: performance.now() };
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    handlePointer();
    handleActions();
    endGameIfOver();
    announce(game.state.phase === PHASE_TITLE ? 'Shrinkword. Press Space or click to start.' : game.state.message);
    renderer.draw(game.state, game.state.phase, best, { hoverTile, flash, ways: game.waysToShrink() }, now);
  }

  announce('Shrinkword. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
