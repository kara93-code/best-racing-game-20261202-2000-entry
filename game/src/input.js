// Keyboard + mouse input. One object holds the live state; the game loop
// reads it once a frame and clears the edge-triggered `pressed` set. The
// race input mapping (keys -> throttle/steer/drift/nitro) lives here too, so
// the AI and the autopilot speak the same language as the player.

export function makeInput(canvas) {
  const input = {
    keys: new Set(),
    pressed: new Set(),
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    anyGesture: false,
  };
  const down = (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) e.preventDefault();
    if (!input.keys.has(k)) input.pressed.add(k);
    input.keys.add(k);
    input.anyGesture = true;
  };
  const up = (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    input.keys.delete(k);
  };
  const move = (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - r.left;
    input.mouse.y = e.clientY - r.top;
  };
  const click = (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = e.clientX - r.left;
    input.mouse.y = e.clientY - r.top;
    input.mouse.clicked = true;
    input.mouse.clickX = input.mouse.x;
    input.mouse.clickY = input.mouse.y;
    input.anyGesture = true;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', move);
  canvas.addEventListener('mousedown', click);
  input.detach = () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    canvas.removeEventListener('mousemove', move);
    canvas.removeEventListener('mousedown', click);
  };
  return input;
}

/** Map the live keys to a race input { throttle, steer, drift, nitro }. */
export function raceInput(input) {
  const k = input.keys;
  const up = k.has('w') || k.has('ArrowUp');
  const down = k.has('s') || k.has('ArrowDown');
  const left = k.has('a') || k.has('ArrowLeft');
  const right = k.has('d') || k.has('ArrowRight');
  return {
    throttle: up ? 1 : down ? -1 : 0,
    steer: (left ? -1 : 0) + (right ? 1 : 0),
    drift: k.has(' ') || k.has('Shift'),
    nitro: k.has('x') || k.has('X'),
  };
}

/** Clear edge-triggered state after the frame has read it. */
export function endFrame(input) {
  input.pressed.clear();
  input.mouse.clicked = false;
}
