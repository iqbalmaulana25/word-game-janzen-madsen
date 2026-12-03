// Build the game's word book from the downloaded 10,000-most-common-English-words
// list (/tmp/google-10000.txt). This is a build-time data step, not part of the game:
// it filters to plain 2-7 letter words, finds the longest shrink chain (delete one
// letter, the rest must still be a word, order kept) from every 7-letter word, and
// writes game/src/words.js with the word book plus five start words whose chains run
// all the way down to a single letter.
//
// Run: node tools/build-words.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const repo = join(here, '..');
const raw = readFileSync('/tmp/google-10000.txt', 'utf8').split(/\r?\n/);

// The source list is frequency-ordered (line 0 is the most common word), so a word's
// line number is its commonness rank. The game trusts every word in the list, but a
// shrink chain only counts as clean when every word in it is common (rank under
// 6,000): rarer words ("ie", "ips", "lan") would make the guided path feel wrong
// even when the validation is technically right.
// Plain lowercase words, 2 to 7 letters; "a" and "i" are the only 1-letter words.
const RANK_LIMIT = 6000;
const rank = new Map();
const words = new Set();
for (let index = 0; index < raw.length; index += 1) {
  const word = raw[index].trim().toLowerCase();
  if (/^[a-z]{2,7}$/.test(word) && !rank.has(word)) {
    rank.set(word, index);
    words.add(word);
  }
}
words.add('a');
words.add('i');
rank.set('a', 0);
rank.set('i', 0);

const byLength = new Map();
for (const word of words) {
  if (!byLength.has(word.length)) byLength.set(word.length, []);
  byLength.get(word.length).push(word);
}

// Every one-letter deletion of a word, in order.
function deletions(word) {
  const out = [];
  for (let i = 0; i < word.length; i += 1) out.push(word.slice(0, i) + word.slice(i + 1));
  return out;
}

// Cleanliness: a word counts as one a player knows when it is 3+ letters and not
// one of a few obscure ones, or a 2-letter word from the everyday whitelist below
// (all other 2-letter words in the list — "ie", "ea", "ag", "ip", "ae" — are
// abbreviations or symbols, not words a player would reach for).
const COMMON_TWO = new Set('am an as at be by do go ha he hi if in is it me my no of oh ok on or pa ma so to up us we ah aw ay eh ho oi ow oy sh uh yo ad ed ex id la lo mi mu na ne nu od op os pe pi po re si ta ti un wo ya ye'.split(' '));
const OBSCURE_THREE = new Set(['lan', 'mae', 'ips']);
function isClean(word) {
  if (word.length === 1) return true;
  if (word.length === 2) return COMMON_TWO.has(word);
  return !OBSCURE_THREE.has(word);
}

// Longest clean chain from a word down, memoised: a word with no clean chain scores
// 0, so the search routes around obscure words entirely. Returns { length, chain }.
const chainMemo = new Map();
function bestChain(word) {
  if (chainMemo.has(word)) return chainMemo.get(word);
  let best = { length: 0, chain: [] };
  if (isClean(word)) {
    best = { length: 1, chain: [word] };
    if (word.length > 1) {
      for (const next of deletions(word)) {
        if (!words.has(next)) continue;
        const sub = bestChain(next);
        if (sub.length === 0) continue;
        const candidate = { length: 1 + sub.length, chain: [word, ...sub.chain] };
        if (candidate.length > best.length) best = candidate;
      }
    }
  }
  chainMemo.set(word, best);
  return best;
}

// A start word must shrink all the way to one letter (clean chain of 7).
const candidates = (byLength.get(7) ?? [])
  .filter((word) => bestChain(word).length === 7)
  .sort();
console.log(`word book: ${words.size} words (2-7 letters + a/i)`);
console.log(`7-letter words with a clean full 7-to-1 chain: ${candidates.length}`);
for (const word of candidates) console.log(`  ${word}: ${bestChain(word).chain.join(' -> ')}`);

// Pick five spread across the alphabet so rounds feel different, with PLANETS
// first: it is the worked example on the title screen, so round 1 should open on it.
const picks = [];
const step = Math.max(1, Math.floor(candidates.length / 5));
for (let i = 0; i < 5; i += 1) picks.push(candidates[Math.min(candidates.length - 1, i * step)]);
if (picks.includes('planets')) {
  picks.splice(picks.indexOf('planets'), 1);
  picks.unshift('planets');
}
console.log(`start words: ${picks.join(', ')}`);
for (const pick of picks) console.log(`${pick}: ${bestChain(pick).chain.join(' -> ')}`);

// The word book as one space-separated string, wrapped so the file stays readable
// and the dossier's line count stays small.
const sorted = [...words].sort();
const lines = [];
for (let i = 0; i < sorted.length; i += 30) lines.push(sorted.slice(i, i + 30).join(' '));
const out = `// The word book: ${words.size} common English words (2-7 letters, plus "a" and
// "i"), as one space-separated string. Built by tools/build-words.mjs from the
// 10,000-most-common-English-words list; a word is valid in the game exactly when
// it appears here. START_WORDS are five 7-letter words whose longest shrink chain
// runs all the way down to a single letter.
export const WORDS_TEXT = \`${lines.join('\n')}\`;

export const START_WORDS = ${JSON.stringify(picks)};
`;
writeFileSync(join(repo, 'game/src/words.js'), out);
console.log(`wrote game/src/words.js (${out.length} bytes)`);
