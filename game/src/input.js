// input.js — keyboard and mouse, read by the match loop every frame.
// Keyboard: WASD or arrows to run, Shift to sprint, Space to pass, X to
// shoot, P to pause, R to restart at full time, Enter to start. Mouse: click
// the pitch to run the controlled player there, click buttons on the menus.

export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    moveX: 0, // -1..1, from keyboard
    moveY: 0,
    sprint: false,
    passPressed: false, // edge-triggered: true for one frame
    shootPressed: false,
    pausePressed: false,
    restartPressed: false,
    startPressed: false,
    // Mouse, in canvas pixels.
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clickX: null, // last click position, consumed by the match
    clickY: null,
    // A run-to target set by clicking the pitch, or null.
    runTarget: null,
  };

  const KEYMAP = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
    Space: 'pass', KeyX: 'shoot', KeyK: 'shoot',
    KeyP: 'pause', Escape: 'pause',
    KeyR: 'restart', Enter: 'start',
  };

  function edge(name) {
    if (!keys.has(name)) {
      keys.add(name);
      if (name === 'pass') input.passPressed = true;
      if (name === 'shoot') input.shootPressed = true;
      if (name === 'pause') input.pausePressed = true;
      if (name === 'restart') input.restartPressed = true;
      if (name === 'start') input.startPressed = true;
    }
  }

  window.addEventListener('keydown', (e) => {
    const name = KEYMAP[e.code];
    if (!name) return;
    if (name === 'pass' || name === 'start') e.preventDefault();
    edge(name);
  });
  window.addEventListener('keyup', (e) => {
    const name = KEYMAP[e.code];
    if (name) keys.delete(name);
  });
  window.addEventListener('blur', () => keys.clear());

  function toCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    const p = toCanvas(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    input.clickX = p.x;
    input.clickY = p.y;
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = toCanvas(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
  });
  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
  });
  // Keep the page from scrolling or selecting while playing.
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  // Recompute the held movement vector from the key set. Called each frame.
  input.poll = function poll() {
    const left = keys.has('left') ? 1 : 0;
    const right = keys.has('right') ? 1 : 0;
    const up = keys.has('up') ? 1 : 0;
    const down = keys.has('down') ? 1 : 0;
    let x = right - left;
    let y = down - up;
    const len = Math.hypot(x, y);
    if (len > 0) {
      x /= len;
      y /= len;
    }
    input.moveX = x;
    input.moveY = y;
    input.sprint = keys.has('sprint');
  };

  // Clear the one-frame edge flags after the match has read them.
  input.consumeEdges = function consumeEdges() {
    input.passPressed = false;
    input.shootPressed = false;
    input.pausePressed = false;
    input.restartPressed = false;
    input.startPressed = false;
    input.clickX = null;
    input.clickY = null;
  };

  return input;
}
