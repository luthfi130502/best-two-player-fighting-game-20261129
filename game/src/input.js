// Keyboard state for two players on one keyboard, plus the menu keys.
// Held keys live in a Set of KeyboardEvent.code values; edges (a key that
// went down this frame) are tracked so attacks fire once per press.

const held = new Set();
const pressed = new Set();
let anyKeyEdge = null;

export function initInput(target) {
  target.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      held.add(e.code);
      pressed.add(e.code);
      anyKeyEdge = e.code;
    }
  });
  target.addEventListener('keyup', (e) => held.delete(e.code));
  target.addEventListener('blur', () => held.clear());
}

export function endFrame() {
  pressed.clear();
  anyKeyEdge = null;
}

export function isHeld(code) {
  return held.has(code);
}

export function wasPressed(code) {
  return pressed.has(code);
}

export function anyPressed() {
  return anyKeyEdge;
}

// Per-player axes: -1 left, +1 right, 0 still.
export function axis(player) {
  if (player === 0) {
    return (isHeld('KeyD') ? 1 : 0) - (isHeld('KeyA') ? 1 : 0);
  }
  return (isHeld('ArrowRight') ? 1 : 0) - (isHeld('ArrowLeft') ? 1 : 0);
}

export function jumpHeld(player) {
  return player === 0 ? isHeld('KeyW') : isHeld('ArrowUp');
}

export function guardHeld(player) {
  return player === 0 ? isHeld('KeyS') : isHeld('ArrowDown');
}

export function attackPressed(player, kind) {
  if (player === 0) return wasPressed(kind === 'light' ? 'KeyF' : 'KeyG');
  return wasPressed(kind === 'light' ? 'KeyK' : 'KeyL');
}
