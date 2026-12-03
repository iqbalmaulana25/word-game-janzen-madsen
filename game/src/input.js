// Keyboard and pointer input. One-shot presses (confirm, undo, delete a letter)
// are queued and taken once by the loop, so a press between two frames is never
// lost and never counted twice. Pointer position is kept in client pixels; the
// caller converts it to playfield coordinates with the renderer's view.

export const ACTION_CONFIRM = 1;
export const ACTION_UNDO = 2;

const CONFIRM = new Set(['Space', 'Enter']);
const UNDO = new Set(['KeyU', 'Backspace']);
const DIGITS = new Map([
  ['Digit1', 0], ['Digit2', 1], ['Digit3', 2], ['Digit4', 3],
  ['Digit5', 4], ['Digit6', 5], ['Digit7', 6],
  ['Numpad1', 0], ['Numpad2', 1], ['Numpad3', 2], ['Numpad4', 3],
  ['Numpad5', 4], ['Numpad6', 5], ['Numpad7', 6],
]);

export function createInput(target) {
  let actions = 0;
  let deletes = [];
  let pointer = { x: -1, y: -1, clicked: false };

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (UNDO.has(event.code)) {
      if (!event.repeat) actions |= ACTION_UNDO;
    } else if (DIGITS.has(event.code)) {
      if (!event.repeat) deletes.push(DIGITS.get(event.code));
    } else return;
    event.preventDefault();
  });
  target.addEventListener('pointermove', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
  });
  target.addEventListener('pointerdown', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.clicked = true;
  });

  return {
    /** The queued one-shot actions since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The queued letter indexes to delete since the last call. */
    takeDeletes() {
      const taken = deletes;
      deletes = [];
      return taken;
    },
    /** The pointer's client position, and whether it was clicked since the last call. */
    takePointer() {
      const taken = pointer;
      pointer = { x: taken.x, y: taken.y, clicked: false };
      return taken;
    },
  };
}
