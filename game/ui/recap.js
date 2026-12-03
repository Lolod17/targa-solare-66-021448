/* TARGA SOLARE '66 — End-of-Run Steward's Telemetry Recap (Grade S/A/B, Pace Graph, Classification) */
window.Targa = window.Targa || {};

window.Targa.RecapUI = (function () {
  function render(root, session, champ, actions) {
    const res = session.results;
    const isLastRound = champ.mode !== 'championship' || champ.roundIndex >= window.Targa.CIRCUITS.length - 1;
    const nextLabel = champ.mode === 'championship' && !isLastRound
      ? 'PADDOCK REFIT & NEXT RACE [ENTER]'
      : 'RUN AGAIN [R]';

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="editorial-panel wide-panel">
          <div class="panel-top">
            <div>
              <div class="poster-kicker">CHECKERED FLAG · ${session.circuit.name.toUpperCase()}</div>
              <h2 class="panel-title">RACE STEWARD'S CLASSIFICATION & TELEMETRY</h2>
            </div>
            <div class="grade-stamp grade-${res.grade.toLowerCase()}">
              <span class="gs-label">STEWARD GRADE</span>
              <strong>${res.grade}</strong>
            </div>
          </div>

          <div class="recap-grid">
            <div class="recap-left">
              <div class="kpi-row">
                <div class="kpi-box"><span>FINISH</span><b>P${res.pos}/${res.classification.length}</b></div>
                <div class="kpi-box"><span>TOTAL TIME</span><b>${window.Targa.Race.formatTime(res.totalTime)}</b></div>
                <div class="kpi-box"><span>BEST LAP</span><b>${window.Targa.Race.formatTime(res.bestLap)}</b></div>
                <div class="kpi-box"><span>TOP SPEED</span><b>${res.topKmh} KM/H</b></div>
                <div class="kpi-box"><span>GROOVE LOCK</span><b>${res.groovePct}%</b></div>
                <div class="kpi-box"><span>APEX CLIPS</span><b>${res.apexClips}</b></div>
              </div>

              <div class="diagnostic-box">
                <div class="diag-title">STEWARD'S DIAGNOSTIC — WHAT HAPPENED</div>
                <p>${res.diagnostic}</p>
              </div>

              <div class="graph-box">
                <div class="diag-title">PACE (KM/H) & RUBBER GROOVE EFFICIENCY TRACE</div>
                <canvas id="recap-graph" width="460" height="126"></canvas>
              </div>
            </div>

            <div class="recap-right">
              <div class="section-label">OFFICIAL 8-CAR CLASSIFICATION</div>
              <table class="timing-table">
                <thead>
                  <tr><th>POS</th><th>DRIVER</th><th>TIME</th><th>GROOVE</th></tr>
                </thead>
                <tbody>
                  ${res.classification.map((row) => `
                    <tr class="${row.isPlayer ? 'player-row' : ''}">
                      <td><b>P${row.pos}</b></td>
                      <td>
                        <span class="dot" style="background:${row.driver.color}"></span>
                        #${row.driver.number} ${row.driver.name}
                      </td>
                      <td>${window.Targa.Race.formatTime(row.time)}</td>
                      <td>${row.groovePct}%</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="recap-footer">
            <button class="btn-primary" id="btn-recap-next">${nextLabel}</button>
            <button class="btn-secondary" id="btn-recap-retry">RETRY CIRCUIT [R]</button>
            <button class="btn-secondary" id="btn-recap-title">MAIN POSTER</button>
          </div>
        </div>
      </div>
    `;

    drawPaceGraph(root.querySelector('#recap-graph'), res.paceSamples);

    root.querySelector('#btn-recap-next').addEventListener('click', () => {
      if (champ.mode === 'championship' && !isLastRound) actions.onNextRefit();
      else actions.onRetry();
    });
    root.querySelector('#btn-recap-retry').addEventListener('click', () => actions.onRetry());
    root.querySelector('#btn-recap-title').addEventListener('click', () => actions.onTitle());
  }

  function drawPaceGraph(canvas, samples) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.fillStyle = '#EFE6D5';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(0, 0, W, H);

    // Grid lines
    ctx.strokeStyle = 'rgba(30, 27, 24, 0.12)';
    ctx.lineWidth = 1;
    for (let y = 26; y < H; y += 26) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    const pts = samples && samples.length >= 2
      ? samples
      : [{ kmh: 110, groove: 0.2 }, { kmh: 185, groove: 0.45 }, { kmh: 215, groove: 0.72 }, { kmh: 230, groove: 0.85 }];

    // Rubber Groove filled area (teal)
    ctx.fillStyle = 'rgba(46, 125, 107, 0.26)';
    ctx.beginPath();
    ctx.moveTo(10, H - 12);
    pts.forEach((s, i) => {
      const x = 10 + (i / (pts.length - 1)) * (W - 20);
      const y = (H - 12) - Math.min(1, s.groove) * (H - 28);
      ctx.lineTo(x, y);
    });
    ctx.lineTo(W - 10, H - 12);
    ctx.closePath();
    ctx.fill();

    // Speed line (vermilion)
    ctx.strokeStyle = '#D63B2F';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    pts.forEach((s, i) => {
      const x = 10 + (i / (pts.length - 1)) * (W - 20);
      const y = (H - 12) - Math.min(1, s.kmh / 255) * (H - 28);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    // Legend
    ctx.fillStyle = '#D63B2F';
    ctx.font = '700 10px monospace';
    ctx.fillText('— SPEED (KM/H)', 12, 14);
    ctx.fillStyle = '#2E7D6B';
    ctx.fillText('■ RUBBER GROOVE %', 124, 14);
  }

  return { render };
})();
