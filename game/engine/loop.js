/* TARGA SOLARE '66 — Fixed-Timestep 60Hz Game Loop */
window.Targa = window.Targa || {};

window.Targa.Loop = (function () {
  const FIXED_DT = 1 / 60;
  let acc = 0;
  let lastTime = 0;
  let running = false;
  let updateFn = null;
  let renderFn = null;

  function start(onUpdate, onRender) {
    updateFn = onUpdate;
    renderFn = onRender;
    running = true;
    lastTime = performance.now();
    requestAnimationFrame(tick);
  }

  function tick(now) {
    if (!running) return;
    let dt = (now - lastTime) / 1000;
    lastTime = now;
    if (dt > 0.1) dt = 0.1;
    acc += dt;
    while (acc >= FIXED_DT) {
      updateFn(FIXED_DT);
      acc -= FIXED_DT;
    }
    renderFn(acc / FIXED_DT);
    requestAnimationFrame(tick);
  }

  function stop() { running = false; }

  return { start, stop, FIXED_DT };
})();
