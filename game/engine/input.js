/* TARGA SOLARE '66 — Responsive Keyboard + Mouse Input Manager */
window.Targa = window.Targa || {};

window.Targa.Input = (function () {
  const keys = Object.create(null);
  const justPressed = Object.create(null);
  let mouseSteer = 0;
  let mouseActive = false;
  let mouseDown = false;
  let mouseRightDown = false;

  const preventKeys = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '
  ]);

  function init(canvas) {
    window.addEventListener('keydown', (e) => {
      if (preventKeys.has(e.code) || preventKeys.has(e.key)) {
        e.preventDefault();
      }
      if (!keys[e.code]) {
        justPressed[e.code] = true;
      }
      keys[e.code] = true;
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyA' || e.code === 'KeyD') {
        mouseActive = false;
      }
    });

    window.addEventListener('keyup', (e) => {
      keys[e.code] = false;
    });

    window.addEventListener('blur', () => {
      for (const k in keys) keys[k] = false;
      mouseDown = false;
      mouseRightDown = false;
    });

    if (canvas) {
      canvas.addEventListener('mousemove', (e) => {
        if (!mouseDown && !mouseRightDown) return;
        const rect = canvas.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouseSteer = Math.max(-1, Math.min(1, nx * 1.45));
        mouseActive = true;
      });
      canvas.addEventListener('mousedown', (e) => {
        if (e.button === 0) mouseDown = true;
        if (e.button === 2) mouseRightDown = true;
      });
      window.addEventListener('mouseup', (e) => {
        if (e.button === 0) mouseDown = false;
        if (e.button === 2) mouseRightDown = false;
      });
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    }
  }

  function getControls() {
    const accel = (keys.ArrowUp || keys.KeyW || mouseDown) ? 1 : 0;
    const brake = (keys.ArrowDown || keys.KeyS) ? 1 : 0;
    const drift = (keys.Space || keys.ShiftLeft || keys.ShiftRight || mouseRightDown) ? 1 : 0;
    const boost = (keys.KeyE || keys.KeyX || keys.KeyF) ? 1 : 0;

    let steer = 0;
    if (keys.ArrowLeft || keys.KeyA) steer -= 1;
    if (keys.ArrowRight || keys.KeyD) steer += 1;
    if (steer === 0 && mouseActive && mouseDown) steer = mouseSteer;

    return { accel, brake, steer, drift, boost };
  }

  function consume(code) {
    if (justPressed[code]) {
      justPressed[code] = false;
      return true;
    }
    return false;
  }

  function clearJustPressed() {
    for (const k in justPressed) justPressed[k] = false;
  }

  return { init, getControls, consume, clearJustPressed };
})();
