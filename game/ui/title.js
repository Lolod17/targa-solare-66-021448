/* TARGA SOLARE '66 — Illustrated 1966 Vintage Racing Poster Title Screen */
window.Targa = window.Targa || {};

window.Targa.TitleUI = (function () {
  function render(root, champ, actions) {
    const circuits = window.Targa.CIRCUITS;
    const liveries = window.Targa.PLAYER_LIVERIES;
    const selectedCircuit = circuits[champ.roundIndex] || circuits[0];
    const bestRec = champ.bestLaps[selectedCircuit.id];

    root.innerHTML = `
      <div class="poster-screen">
        <div class="poster-card">
          <div class="poster-header">
            <div class="poster-kicker">GRAND PRIX MEDITERRANEO · EDITION MCMLXVI</div>
            <h1 class="poster-title">TARGA SOLARE <span class="title-year">'66</span></h1>
            <div class="poster-hook">DRIFT LAYS RUBBER ON LAP 1 — FLY ON LAP 3</div>
          </div>

          <div class="poster-grid">
            <div class="poster-col">
              <div class="section-label">SELECT RACE MODE</div>
              <div class="mode-list">
                <button class="mode-btn ${champ.mode === 'championship' ? 'active' : ''}" data-mode="championship">
                  <strong>GRAND CHAMPIONSHIP</strong>
                  <span>6 Circuits · 8 Rivals · Pick 1 of 3 Paddock Refits</span>
                </button>
                <button class="mode-btn ${champ.mode === 'single' ? 'active' : ''}" data-mode="single">
                  <strong>SINGLE CIRCUIT RACE</strong>
                  <span>3-Lap Pack Battle · Dynamic Rubber Groove</span>
                </button>
                <button class="mode-btn ${champ.mode === 'timeattack' ? 'active' : ''}" data-mode="timeattack">
                  <strong>TIME ATTACK TRIAL</strong>
                  <span>Solo Track · Sculpt Your Own Rubber Line</span>
                </button>
              </div>

              <div class="section-label" style="margin-top:12px;">SCUDERIA #07 LIVERY</div>
              <div class="livery-row">
                ${liveries.map((lv, i) => `
                  <button class="livery-chip ${i === champ.liveryIndex ? 'active' : ''}" data-livery="${i}">
                    <span class="swatch" style="background:${lv.color};border-color:#1E1B18"></span>
                    <span>${lv.name}</span>
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="poster-col">
              <div class="section-label">STARTING CIRCUIT (${champ.roundIndex + 1}/6)</div>
              <div class="circuit-picker">
                ${circuits.map((c, idx) => `
                  <button class="circuit-mini ${idx === champ.roundIndex ? 'active' : ''}" data-circuit="${idx}">
                    <span class="cm-num">0${idx + 1}</span>
                    <span class="cm-name">${c.name}</span>
                    <span class="cm-meta">${c.lengthKm}km</span>
                  </button>
                `).join('')}
              </div>

              <div class="circuit-brief">
                <div class="cb-top">
                  <strong>${selectedCircuit.name}</strong>
                  <span class="badge">${selectedCircuit.surface}</span>
                </div>
                <p>${selectedCircuit.description}</p>
                <div class="cb-stats">
                  <span>LAPS: <b>${selectedCircuit.laps}</b></span>
                  <span>ELEV: <b>${selectedCircuit.elevation}</b></span>
                  <span>BEST LAP: <b>${bestRec ? window.Targa.Race.formatTime(bestRec) : '--:--.--'}</b></span>
                </div>
              </div>
            </div>
          </div>

          <div class="poster-footer">
            <div class="footer-actions">
              <button class="btn-primary" id="btn-start-race">START GRAND PRIX [ENTER]</button>
              <button class="btn-secondary" id="btn-open-almanac">DRIVER'S ALMANAC (6 TRACKS · 8 RIVALS · 18 PARTS)</button>
            </div>
            <div class="key-strip">
              <span><b>WASD / ARROWS</b> Drive</span>
              <span><b>SPACE</b> Drift & Lay Rubber</span>
              <span><b>E</b> Slipstream Overdrive</span>
              <span><b>R</b> Instant Restart</span>
              <span><b>M</b> Mute Audio</span>
            </div>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        champ.mode = el.dataset.mode;
        render(root, champ, actions);
      });
    });
    root.querySelectorAll('[data-livery]').forEach((el) => {
      el.addEventListener('click', () => {
        champ.liveryIndex = Number(el.dataset.livery);
        render(root, champ, actions);
      });
    });
    root.querySelectorAll('[data-circuit]').forEach((el) => {
      el.addEventListener('click', () => {
        champ.roundIndex = Number(el.dataset.circuit);
        actions.onPreviewCircuit(champ.roundIndex);
        render(root, champ, actions);
      });
    });
    root.querySelector('#btn-start-race').addEventListener('click', () => actions.onStart());
    root.querySelector('#btn-open-almanac').addEventListener('click', () => actions.onOpenAlmanac());
  }

  return { render };
})();
