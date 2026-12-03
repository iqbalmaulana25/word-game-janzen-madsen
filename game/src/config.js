// Every tuning number and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on
// the screen size.

export const FIELD = { width: 1280, height: 720 };

/** Points for one successful shrink (one letter deleted, a real word left). */
export const POINTS_PER_SHRINK = 10;
/** Bonus for shrinking a word all the way to a single letter. */
export const PERFECT_BONUS = 50;
/** How many rounds a game runs: one fresh 7-letter start word per round. */
export const ROUNDS = 5;
/** Wrong guesses allowed in one round before the game ends. */
export const HEARTS = 3;

/** The start words come from the word book (words.js): each has a clean chain down. */
export const PALETTE = {
  backdrop: '#efe7d6',
  paper: '#fbf7ec',
  ink: '#23201a',
  muted: '#6f6a5c',
  tile: '#fffdf6',
  tileEdge: '#d8cfb8',
  tileHover: '#ffe9a8',
  good: '#1e7d46',
  bad: '#b3372a',
  accent: '#c98a1b',
  accentInk: '#5c3d05',
  panel: '#fbf7ec',
  panelEdge: '#d8cfb8',
  heart: '#c0392b',
  heartEmpty: '#d8cfb8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'shrinkword.best';
