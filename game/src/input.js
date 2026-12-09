// Keyboard and mouse controls. This module only translates devices
// into named actions; the game rules in main.js decide what they mean.
//
//   Z or Left arrow    left flipper        / or Right arrow  right flipper
//   Space (hold)       charge the plunger, release to launch
//   A / D              nudge the table left / right
//   M                  mute                R                 restart
//   Mouse / touch      press the left or right half for that flipper

const KEY_ACTIONS = new Map([
  ['KeyZ', 'left'],
  ['ArrowLeft', 'left'],
  ['Slash', 'right'],
  ['ArrowRight', 'right'],
  ['Space', 'plunger'],
  ['KeyA', 'nudge-left'],
  ['KeyD', 'nudge-right'],
  ['KeyM', 'mute'],
  ['KeyR', 'restart'],
  ['Enter', 'confirm'],
  ['ShiftLeft', 'left'],
  ['ShiftRight', 'right'],
]);

export function bindInput(canvas, handlers) {
  const held = new Set();

  function press(action) {
    if (held.has(action)) return;
    held.add(action);
    handlers.onPress?.(action);
  }

  function release(action) {
    if (!held.delete(action)) return;
    handlers.onRelease?.(action);
  }

  window.addEventListener('keydown', (event) => {
    const action = KEY_ACTIONS.get(event.code);
    if (!action) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (!event.repeat) press(action);
  });

  window.addEventListener('keyup', (event) => {
    const action = KEY_ACTIONS.get(event.code);
    if (action) release(action);
  });

  window.addEventListener('blur', () => {
    for (const action of [...held]) release(action);
  });

  function halfAction(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    return x < 0.5 ? 'left' : 'right';
  }

  const pointerActions = new Map();
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    const action = halfAction(event);
    pointerActions.set(event.pointerId, action);
    press(action);
    handlers.onPointer?.();
  });
  const endPointer = (event) => {
    const action = pointerActions.get(event.pointerId);
    if (action) {
      pointerActions.delete(event.pointerId);
      release(action);
    }
  };
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    isHeld: (action) => held.has(action),
  };
}
