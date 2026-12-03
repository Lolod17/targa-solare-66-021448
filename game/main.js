/* TARGA SOLARE '66 — Main Game Controller, Attract Mode, Camera & Screen Orchestrator */
(function () {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const uiRoot = document.getElementById('ui-root');

  let W = window.innerWidth;
  let H = window.innerHeight;
  let dpr = Math.min(2, window.devicePixelRatio || 1);

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  window.Targa.Input.init(canvas);

  const champ = window.Targa.Race.createChampionship();
  let screen = 'title'; // 'title' | 'almanac' | 'racing' | 'recap' | 'paddock'
  let session = null;
  let fx = window.Targa.FX.create();
  let cam = { x: 0, y: 0, zoom: 1.08 };
  let elapsed = 0;
  let pendingChoices = [];

  function startAttractSession(circuitIdx) {
    const circuit = window.Targa.CIRCUITS[circuitIdx] || window.Targa.CIRCUITS[0];
    session = window.Targa.Race.createSession(circuit, { ...champ, mode: 'single' });
    session.state = 'racing';
    fx = window.Targa.FX.create();
    window.Targa.WorldRender.bake(session.track);
    cam.x = session.playerCar.x;
    cam.y = session.playerCar.y;
  }

  function startRace(circuitIdx) {
    window.Targa.Audio.unlock();
    if (circuitIdx != null) champ.roundIndex = circuitIdx;
    const circuit = window.Targa.CIRCUITS[champ.roundIndex] || window.Targa.CIRCUITS[0];
    session = window.Targa.Race.createSession(circuit, champ);
    fx = window.Targa.FX.create();
    window.Targa.WorldRender.bake(session.track);
    cam.x = session.playerCar.x;
    cam.y = session.playerCar.y;
    screen = 'racing';
    uiRoot.innerHTML = '';
  }

  function showTitle() {
    screen = 'title';
    startAttractSession(champ.roundIndex);
    window.Targa.TitleUI.render(uiRoot, champ, {
      onStart: () => startRace(champ.roundIndex),
      onPreviewCircuit: (idx) => startAttractSession(idx),
      onOpenAlmanac: () => showAlmanac('circuits')
    });
  }

  function showAlmanac(tab) {
    screen = 'almanac';
    window.Targa.PaddockUI.renderAlmanac(uiRoot, champ, tab, () => showTitle());
  }

  function showRecap() {
    screen = 'recap';
    window.Targa.RecapUI.render(uiRoot, session, champ, {
      onRetry: () => startRace(champ.roundIndex),
      onTitle: () => showTitle(),
      onNextRefit: () => showPaddockRefit()
    });
  }

  function showPaddockRefit() {
    screen = 'paddock';
    champ.roundIndex = Math.min(window.Targa.CIRCUITS.length - 1, champ.roundIndex + 1);
    pendingChoices = window.Targa.Race.pickThreeUpgrades(champ.upgrades);
    const nextCircuit = window.Targa.CIRCUITS[champ.roundIndex];
    window.Targa.PaddockUI.renderRefit(uiRoot, champ, pendingChoices, nextCircuit, (picked) => {
      champ.upgrades.push(picked);
      startRace(champ.roundIndex);
    });
  }

  function update(dt) {
    elapsed += dt;

    // Global shortcuts
    if (window.Targa.Input.consume('KeyM')) {
      window.Targa.Audio.toggleMute();
    }
    if (screen === 'title' && window.Targa.Input.consume('Enter')) {
      startRace(champ.roundIndex);
    } else if (screen === 'almanac' && window.Targa.Input.consume('Escape')) {
      showTitle();
    } else if (screen === 'racing') {
      if (window.Targa.Input.consume('KeyR')) {
        startRace(champ.roundIndex);
        return;
      }
      if (window.Targa.Input.consume('Escape')) {
        showTitle();
        return;
      }
    } else if (screen === 'recap') {
      if (window.Targa.Input.consume('KeyR')) {
        startRace(champ.roundIndex);
        return;
      }
      if (window.Targa.Input.consume('Enter')) {
        const isLast = champ.mode !== 'championship' || champ.roundIndex >= window.Targa.CIRCUITS.length - 1;
        if (champ.mode === 'championship' && !isLast) showPaddockRefit();
        else startRace(champ.roundIndex);
        return;
      }
    } else if (screen === 'paddock') {
      if (window.Targa.Input.consume('Digit1') && pendingChoices[0]) {
        champ.upgrades.push(pendingChoices[0]);
        startRace(champ.roundIndex);
        return;
      }
      if (window.Targa.Input.consume('Digit2') && pendingChoices[1]) {
        champ.upgrades.push(pendingChoices[1]);
        startRace(champ.roundIndex);
        return;
      }
      if (window.Targa.Input.consume('Digit3') && pendingChoices[2]) {
        champ.upgrades.push(pendingChoices[2]);
        startRace(champ.roundIndex);
        return;
      }
    }

    window.Targa.Input.clearJustPressed();

    if (!session) return;

    if (screen === 'title' || screen === 'almanac') {
      // Live animated attract race in background!
      for (const car of session.cars) {
        const ctrl = window.Targa.AI.getControls(car, session.track, session.cars, dt, 0.96);
        window.Targa.Physics.updateCar(car, ctrl, session.track, session.cars, dt, elapsed, fx, null);
      }
      window.Targa.Physics.resolveCollisions(session.cars, fx);
      fx.update(dt);
      const target = session.cars[0];
      cam.x += (target.x - cam.x) * Math.min(1, dt * 4);
      cam.y += (target.y - cam.y) * Math.min(1, dt * 4);
      cam.zoom += (0.95 - cam.zoom) * Math.min(1, dt * 3);
      return;
    }

    if (screen === 'racing') {
      const controls = window.Targa.Input.getControls();
      window.Targa.Race.update(session, controls, dt, fx, champ);
      fx.update(dt);

      const p = session.playerCar;
      const leadX = p.x + p.vx * 0.24;
      const leadY = p.y + p.vy * 0.24;
      cam.x += (leadX - cam.x) * Math.min(1, dt * 7.5);
      cam.y += (leadY - cam.y) * Math.min(1, dt * 7.5);
      const targetZoom = 1.14 - Math.min(0.22, (p.speed / 500) * 0.20);
      cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 4);

      if (session.state === 'finished' && session.finishBannerTimer > 1.15 && session.results) {
        showRecap();
      }
    }
  }

  function render() {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = session ? session.circuit.theme.bg : '#E8D9BE';
    ctx.fillRect(0, 0, W, H);

    if (session) {
      ctx.save();
      const shakeX = session.shake ? (Math.random() - 0.5) * session.shake * 2 : 0;
      const shakeY = session.shake ? (Math.random() - 0.5) * session.shake * 2 : 0;
      ctx.translate(W * 0.5 + shakeX, H * 0.5 + shakeY);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      window.Targa.WorldRender.drawWorld(ctx, session.track);
      fx.drawParticles(ctx);
      window.Targa.CarRender.drawSlipstreamRibbons(ctx, session.cars, elapsed);

      // Draw cars (player last so player is always crisp on top)
      for (const car of session.cars) {
        if (!car.driver.isPlayer) window.Targa.CarRender.drawCar(ctx, car);
      }
      window.Targa.CarRender.drawCar(ctx, session.playerCar);

      // Finish gantry overhead arch
      window.Targa.WorldRender.drawFinishGantry(ctx, session.track, elapsed);

      // Inline world telemetry callouts
      fx.drawCallouts(ctx);
      ctx.restore();

      if (screen === 'racing') {
        window.Targa.HUD.draw(ctx, W, H, session);
      }
    }
    ctx.restore();
  }

  // Expose lightweight debug/playtest inspection handle (does not affect normal play)
  window.Targa.App = {
    getState: () => ({ screen, session, champ, fx, cam }),
    startRace,
    showTitle,
    showAlmanac,
    showPaddockRefit,
    showRecap
  };

  showTitle();
  window.Targa.Loop.start(update, render);
})();
