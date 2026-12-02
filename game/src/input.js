// TETHER SNAP input: keyboard + mouse with same-frame edge triggers.
export function createInputController(canvas) {
  const keys = new Set();
  const controller = {
    keys,
    snapQueued: false,
    restartQueued: false,
    startQueued: false,
    muteQueued: false,
    pauseQueued: false,
    anyKeyQueued: false,
  };

  const moveCodes = new Set([
    'KeyW', 'KeyA', 'KeyS', 'KeyD',
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  ]);

  function onKeyDown(event) {
    if (moveCodes.has(event.code) || event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    keys.add(event.code);
    controller.anyKeyQueued = true;
    if (event.code === 'Space') controller.snapQueued = true;
    if (event.code === 'KeyR') controller.restartQueued = true;
    if (event.code === 'KeyM') controller.muteQueued = true;
    if (event.code === 'KeyP') controller.pauseQueued = true;
    if (event.code === 'Enter' || event.code === 'Space') controller.startQueued = true;
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onMouseDown(event) {
    event.preventDefault();
    controller.snapQueued = true;
    controller.startQueued = true;
    controller.anyKeyQueued = true;
  }

  function onBlur() {
    keys.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);

  // Unit movement vector from held keys, normalized so diagonals match cardinals.
  controller.moveVector = function moveVector() {
    let x = 0;
    let y = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    return { x, y };
  };

  controller.consumeSnap = function consumeSnap() {
    const q = controller.snapQueued;
    controller.snapQueued = false;
    return q;
  };

  controller.consumeRestart = function consumeRestart() {
    const q = controller.restartQueued;
    controller.restartQueued = false;
    return q;
  };

  controller.consumeMute = function consumeMute() {
    const q = controller.muteQueued;
    controller.muteQueued = false;
    return q;
  };

  controller.consumePause = function consumePause() {
    const q = controller.pauseQueued;
    controller.pauseQueued = false;
    return q;
  };

  controller.consumeStart = function consumeStart() {
    const q = controller.startQueued;
    controller.startQueued = false;
    return q;
  };

  return controller;
}
