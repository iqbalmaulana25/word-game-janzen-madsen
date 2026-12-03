// The word book, as a lookup: a word is valid exactly when it is in WORDS_TEXT.
// Also the shrink math the game and its autopilot share: every one-letter deletion
// of a word, which of them are words, and the longest clean chain down from a word.
import { START_WORDS, WORDS_TEXT } from './words.js';

const WORD_SET = new Set(WORDS_TEXT.split(/\s+/).filter(Boolean));

// The everyday 2-letter words (see tools/build-words.mjs): a chain only counts as
// clean when every word in it is one a player knows.
const COMMON_TWO = new Set('am an as at be by do go ha he hi if in is it me my no of oh ok on or pa ma so to up us we ah aw ay eh ho oi ow oy sh uh yo ad ed ex id la lo mi mu na ne nu od op os pe pi po re si ta ti un wo ya ye'.split(' '));
const OBSCURE_THREE = new Set(['lan', 'mae', 'ips']);

export function isCleanWord(word) {
  if (word.length === 1) return true;
  if (word.length === 2) return COMMON_TWO.has(word);
  return !OBSCURE_THREE.has(word);
}

/** True when the word is in the book. */
export function isWord(word) {
  return WORD_SET.has(word.toLowerCase());
}

/** Every one-letter deletion of a word, in order, keeping the other letters. */
export function deletions(word) {
  const out = [];
  for (let index = 0; index < word.length; index += 1) {
    out.push({ index, word: word.slice(0, index) + word.slice(index + 1) });
  }
  return out;
}

/** The deletions of `word` that are real words, as { index, word } pairs. */
export function shrinksOf(word) {
  return deletions(word).filter((d) => isWord(d.word));
}

// The longest clean chain down from a word, memoised. A word with no clean chain
// scores 0, so the search routes around obscure words entirely.
const chainMemo = new Map();
export function bestChain(word) {
  if (chainMemo.has(word)) return chainMemo.get(word);
  let best = { length: 0, chain: [] };
  if (isCleanWord(word)) {
    best = { length: 1, chain: [word] };
    if (word.length > 1) {
      for (const next of shrinksOf(word)) {
        const sub = bestChain(next.word);
        if (sub.length === 0) continue;
        const candidate = { length: 1 + sub.length, chain: [word, ...sub.chain] };
        if (candidate.length > best.length) best = candidate;
      }
    }
  }
  chainMemo.set(word, best);
  return best;
}

/** The deletion that keeps the longest clean chain alive (the autopilot's move). */
export function bestShrink(word) {
  let best = null;
  for (const next of shrinksOf(word)) {
    const chain = bestChain(next.word);
    if (best === null || chain.length > best.chain.length) best = { index: next.index, word: next.word, chain };
  }
  return best;
}

/** The start words, in book order: one per round, each with a clean chain to one letter. */
export function startWords() {
  return [...START_WORDS];
}

/** How many words the book holds (shown on the title screen). */
export function bookSize() {
  return WORD_SET.size;
}
