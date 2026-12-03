// The screenshot scenes behind ?shot=start|play|chain|end. Each one plays the real
// rules forward with an autopilot that always takes the deletion keeping the longest
// clean chain alive, so the frame is what a short game really looks like and the
// same seed always gives the same frame. The end scene plays round 1 perfectly,
// then spends round 2's three hearts on wrong guesses, so the game-over screen
// shows a real score.
import { PHASE_OVER, PHASE_PLAY, PHASE_TITLE } from './game.js';
import { bestShrink, shrinksOf } from './dictionary.js';

/** The first deletion of `word` that is NOT a word (a wrong guess, deterministic). */
function firstWrongIndex(word) {
  const valid = new Set(shrinksOf(word).map((d) => d.index));
  for (let index = 0; index < word.length; index += 1) {
    if (!valid.has(index)) return index;
  }
  return -1;
}

function playPerfectly(game) {
  while (game.state.phase === PHASE_PLAY) {
    const move = bestShrink(game.state.word);
    if (move === null) break;
    game.deleteLetter(move.index);
  }
}

/**
 * Set `game` to the named scene (start, play, chain or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, game) {
  if (name === 'play' || name === 'chain') {
    game.advance();
    const targetLength = name === 'chain' ? 3 : game.state.word.length - 3;
    while (game.state.phase === PHASE_PLAY && game.state.word.length > targetLength) {
      const move = bestShrink(game.state.word);
      if (move === null) break;
      game.deleteLetter(move.index);
    }
    return { screen: PHASE_PLAY };
  }
  if (name === 'end') {
    game.advance();
    playPerfectly(game);
    if (game.state.phase === 'roundEnd') game.advance();
    // Three wrong guesses in round 2 spend its hearts and end the game.
    for (let wrong = 0; wrong < 3; wrong += 1) {
      const index = firstWrongIndex(game.state.word);
      if (index === -1) break;
      game.deleteLetter(index);
    }
    return { screen: PHASE_OVER };
  }
  return { screen: PHASE_TITLE };
}
