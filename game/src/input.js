// Riftwell Harvest — input. Keyboard steers, the mouse (hold) dives, and
// Space is the dash. Every key press is answered the same frame it lands.
export function createInput(canvas) {
  const keys = new Set();
  // Edge-triggered presses: a quick tap can land and lift between two
  // frames, so keydown also records the press here until it is consumed.
  const queued = new Set();
  let diveHeld = false;
  let dashQueued = false;
  let anyKey = false;

  function keyName(e) {
    // Lowercase everything so 'ArrowLeft' matches 'arrowleft' and
    // 'Enter' matches 'enter' in every caller.
    return e.key.toLowerCase();
  }

  window.addEventListener('keydown', (e) => {
    const k = keyName(e);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
      e.preventDefault();
    }
    if (k === ' ' && !e.repeat) dashQueued = true;
    if (!e.repeat) queued.add(k);
    keys.add(k);
    anyKey = true;
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(keyName(e));
  });
  window.addEventListener('blur', () => {
    keys.clear();
    diveHeld = false;
  });

  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) diveHeld = true;
    anyKey = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) diveHeld = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  function steer() {
    let x = 0;
    let y = 0;
    if (keys.has('arrowleft') || keys.has('a')) x -= 1;
    if (keys.has('arrowright') || keys.has('d')) x += 1;
    if (keys.has('arrowup') || keys.has('w')) y -= 1;
    if (keys.has('arrowdown') || keys.has('s')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  return {
    steer,
    get diving() {
      return diveHeld;
    },
    takeDash() {
      const d = dashQueued;
      dashQueued = false;
      return d;
    },
    pressed(k) {
      if (queued.has(k)) {
        queued.delete(k);
        return true;
      }
      return keys.has(k);
    },
    // Drop stale edge-presses (e.g. an R tapped mid-game must not
    // instantly restart the moment the game ends).
    clearPressed() {
      queued.clear();
    },
    // True once any key or click has happened since the last call.
    takeAnyKey() {
      const a = anyKey;
      anyKey = false;
      return a;
    },
  };
}
