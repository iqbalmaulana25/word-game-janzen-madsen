// The game's rules and state, with no drawing and no browser in it: rounds, the
// current word, the shrink chain, hearts, score and messages. deleteLetter() is the
// one move: delete one letter; the letters left, in order, must still spell a word.
// A round ends when the word reaches one letter (a perfect shrink) or when no
// deletion leaves a word (a dead end); three wrong guesses in a round end the game.
import { HEARTS, PERFECT_BONUS, POINTS_PER_SHRINK, ROUNDS } from './config.js';
import { bestChain, isWord, shrinksOf, startWords } from './dictionary.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_OVER = 'over';

export const ROUND_PERFECT = 'perfect';
export const ROUND_DEAD_END = 'deadEnd';
export const ROUND_HEARTS_OUT = 'heartsOut';
export const ROUND_GAME_DONE = 'gameDone';

export function createGame() {
  const starts = startWords();
  const state = {
    phase: PHASE_TITLE,
    round: 0,
    word: '',
    chain: [],
    score: 0,
    hearts: HEARTS,
    message: '',
    messageKind: '',
    roundEnd: '',
    roundsCleared: 0,
    perfects: 0,
    shrinks: 0,
    bestChain: 0,
  };
  // Snapshots for undo: the state before each move (word, score, hearts, chain).
  let undoStack = [];

  function snapshot() {
    undoStack.push({ word: state.word, score: state.score, hearts: state.hearts, chain: [...state.chain] });
    if (undoStack.length > 60) undoStack.shift();
  }

  function startRound(round) {
    state.round = round;
    state.word = starts[round % starts.length];
    state.chain = [state.word];
    state.hearts = HEARTS;
    state.phase = PHASE_PLAY;
    state.message = `Round ${round + 1} of ${ROUNDS}: shrink ${state.word.toUpperCase()}!`;
    state.messageKind = '';
    undoStack = [];
  }

  function endRound(kind) {
    state.roundEnd = kind;
    if (kind === ROUND_PERFECT) {
      state.perfects += 1;
      state.roundsCleared += 1;
      state.message = `PERFECT SHRINK! ${state.word.toUpperCase()} is one letter. +${PERFECT_BONUS} bonus.`;
    } else if (kind === ROUND_DEAD_END) {
      state.roundsCleared += 1;
      state.message = `Dead end: ${state.word.toUpperCase()} cannot shrink any further. Round banked.`;
    } else if (kind === ROUND_HEARTS_OUT) {
      state.message = `Out of hearts. The word stopped at ${state.word.toUpperCase()}.`;
    }
    state.messageKind = kind === ROUND_HEARTS_OUT ? 'bad' : 'good';
    state.phase = kind === ROUND_HEARTS_OUT ? PHASE_OVER : PHASE_ROUND_END;
  }

  function deleteLetter(index) {
    if (state.phase !== PHASE_PLAY) return;
    if (index < 0 || index >= state.word.length) return;
    const candidate = state.word.slice(0, index) + state.word.slice(index + 1);
    if (!isWord(candidate)) {
      snapshot();
      state.hearts -= 1;
      state.message = `"${candidate.toUpperCase()}" is not a word. Heart lost.`;
      state.messageKind = 'bad';
      if (state.hearts <= 0) endRound(ROUND_HEARTS_OUT);
      return;
    }
    snapshot();
    state.word = candidate;
    state.chain.push(candidate);
    state.score += POINTS_PER_SHRINK;
    state.shrinks += 1;
    state.bestChain = Math.max(state.bestChain, state.chain.length);
    if (candidate.length === 1) {
      state.score += PERFECT_BONUS;
      state.message = `"${candidate.toUpperCase()}" — one letter left!`;
      state.messageKind = 'good';
      endRound(ROUND_PERFECT);
      return;
    }
    const ways = shrinksOf(candidate).length;
    state.message = `"${candidate.toUpperCase()}" is a word! +${POINTS_PER_SHRINK}. ${ways} way${ways === 1 ? '' : 's'} to shrink.`;
    state.messageKind = 'good';
    if (ways === 0) endRound(ROUND_DEAD_END);
  }

  function undo() {
    if (state.phase !== PHASE_PLAY) return;
    const snap = undoStack.pop();
    if (!snap) return;
    state.word = snap.word;
    state.score = snap.score;
    state.hearts = snap.hearts;
    state.chain = snap.chain;
    state.message = 'Undone. The word is back.';
    state.messageKind = '';
  }

  function advance() {
    if (state.phase === PHASE_TITLE) {
      state.score = 0;
      state.roundsCleared = 0;
      state.perfects = 0;
      state.shrinks = 0;
      state.bestChain = 0;
      startRound(0);
    } else if (state.phase === PHASE_ROUND_END) {
      if (state.round + 1 >= ROUNDS) {
        state.roundEnd = ROUND_GAME_DONE;
        state.phase = PHASE_OVER;
        state.message = `All ${ROUNDS} rounds done.`;
      } else {
        startRound(state.round + 1);
      }
    } else if (state.phase === PHASE_OVER) {
      state.score = 0;
      state.roundsCleared = 0;
      state.perfects = 0;
      state.shrinks = 0;
      state.bestChain = 0;
      startRound(0);
    }
  }

  /** How many ways the current word can shrink (shown as a hint). */
  function waysToShrink() {
    return state.phase === PHASE_PLAY ? shrinksOf(state.word).length : 0;
  }

  /** The longest clean chain the current word still has (the autopilot's guide). */
  function chainLeft() {
    return bestChain(state.word).length;
  }

  return { state, startRound, deleteLetter, undo, advance, waysToShrink, chainLeft };
}
