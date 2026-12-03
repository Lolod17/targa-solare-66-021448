/* TARGA SOLARE '66 — Paddock Refit (Pick 1 of 3) + 6-Circuit Calendar & Driver's Almanac Codex */
window.Targa = window.Targa || {};

window.Targa.PaddockUI = (function () {
  function drawCircuitSVG(circuit) {
    const pts = circuit.points;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const w = Math.max(1, maxX - minX);
    const h = Math.max(1, maxY - minY);
    const pad = 12;
    const sc = Math.min((120 - pad * 2) / w, (68 - pad * 2) / h);
    const ox = 60 - ((minX + maxX) * 0.5) * sc;
    const oy = 34 - ((minY + maxY) * 0.5) * sc;
    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${(p.x * sc + ox).toFixed(1)},${(p.y * sc + oy).toFixed(1)}`).join(' ') + ' Z';
    const fx = (pts[0].x * sc + ox).toFixed(1);
    const fy = (pts[0].y * sc + oy).toFixed(1);
    return `<svg viewBox="0 0 120 68" class="track-svg"><path d="${d}" fill="none" stroke="#1E1B18" stroke-width="5.5" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#D63B2F" stroke-width="2.2" stroke-linejoin="round"/><circle cx="${fx}" cy="${fy}" r="3.8" fill="#F6EFE2" stroke="#1E1B18" stroke-width="1.8"/></svg>`;
  }

  function renderRefit(root, champ, choices, nextCircuit, onPick) {
    const circuits = window.Targa.CIRCUITS;
    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="editorial-panel wide-panel">
          <div class="panel-top">
            <div>
              <div class="poster-kicker">GRAND CHAMPIONSHIP · PADDOCK GARAGE</div>
              <h2 class="panel-title">PADDOCK REFIT — PICK 1 OF 3 ENGINEERING UPGRADES</h2>
            </div>
            <div class="champ-pill">
              <span>ROUND ${champ.roundIndex + 1}/6</span>
              <b>${champ.totalPoints} PTS</b>
              <span>PARTS: ${champ.upgrades.length}/18</span>
            </div>
          </div>

          <div class="refit-grid">
            ${choices.map((u, idx) => `
              <div class="refit-card" data-pick="${idx}">
                <div class="rc-top">
                  <span class="rc-cat cat-${u.category.toLowerCase()}">${u.category.toUpperCase()}</span>
                  <span class="rc-tag">${u.tag}</span>
                </div>
                <h3>${u.name}</h3>
                <p>${u.desc}</p>
                <div class="rc-footer">
                  <span class="rc-rarity">${u.rarity} Spec</span>
                  <button class="btn-pick">INSTALL PART [${idx + 1}]</button>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="calendar-strip">
            <div class="section-label">1966 GRAND CHAMPIONSHIP CALENDAR · NEXT: ${nextCircuit.name.toUpperCase()}</div>
            <div class="cal-cards">
              ${circuits.map((c, idx) => {
                const done = champ.completedCircuits[c.id];
                const isNext = idx === champ.roundIndex;
                return `
                  <div class="cal-item ${done ? 'done' : ''} ${isNext ? 'next' : ''}">
                    <div class="cal-head">
                      <span>R${idx + 1}</span>
                      <b>${done ? `P${done.pos} (${done.grade})` : (isNext ? 'NEXT' : `${c.lengthKm}km`)}</b>
                    </div>
                    ${drawCircuitSVG(c)}
                    <div class="cal-name">${c.name}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-pick]').forEach((card) => {
      card.addEventListener('click', () => {
        const u = choices[Number(card.dataset.pick)];
        onPick(u);
      });
    });
  }

  function renderAlmanac(root, champ, activeTab, onClose) {
    const tab = activeTab || 'circuits';
    const circuits = window.Targa.CIRCUITS;
    const drivers = window.Targa.DRIVERS;
    const upgrades = window.Targa.UPGRADES;
    const ownedIds = new Set(champ.upgrades.map((u) => u.id));

    let bodyHtml = '';
    if (tab === 'circuits') {
      bodyHtml = `<div class="almanac-grid-3">${circuits.map((c, i) => `
        <div class="almanac-card">
          <div class="ac-head"><span>0${i + 1} · ${c.region}</span><b>${c.lengthKm} KM</b></div>
          ${drawCircuitSVG(c)}
          <h4>${c.name}</h4>
          <p>${c.description}</p>
          <div class="ac-meta"><span>${c.surface}</span><span>${c.elevation}</span></div>
        </div>
      `).join('')}</div>`;
    } else if (tab === 'drivers') {
      bodyHtml = `<div class="almanac-grid-4">${drivers.map((d) => `
        <div class="almanac-card">
          <div class="ac-head">
            <span class="num-pill" style="background:${d.color};color:#F6EFE2">#${d.number}</span>
            <b>${d.country}</b>
          </div>
          <h4>${d.fullName}</h4>
          <div class="ac-sub">${d.team} · ${d.chassis}</div>
          <div class="trait-badge">${d.trait}</div>
          <p>${d.traitDesc}</p>
          <div class="mini-bars">
            <div><span>SPD</span><i><b style="width:${d.stats.topSpeed}%"></b></i></div>
            <div><span>GRP</span><i><b style="width:${d.stats.grip}%"></b></i></div>
          </div>
        </div>
      `).join('')}</div>`;
    } else {
      bodyHtml = `<div class="almanac-grid-3">${upgrades.map((u) => `
        <div class="almanac-card ${ownedIds.has(u.id) ? 'owned' : ''}">
          <div class="ac-head"><span class="rc-cat cat-${u.category.toLowerCase()}">${u.category}</span><b>${u.tag}</b></div>
          <h4>${u.name}</h4>
          <p>${u.desc}</p>
        </div>
      `).join('')}</div>`;
    }

    root.innerHTML = `
      <div class="modal-backdrop">
        <div class="editorial-panel wide-panel">
          <div class="panel-top">
            <div>
              <div class="poster-kicker">TARGA SOLARE '66 · OFFICIAL STEWARD'S CODEX</div>
              <h2 class="panel-title">DRIVER'S ALMANAC</h2>
            </div>
            <button class="btn-secondary" id="btn-close-almanac">BACK TO TITLE [ESC]</button>
          </div>
          <div class="tab-bar">
            <button class="tab-btn ${tab === 'circuits' ? 'active' : ''}" data-tab="circuits">6 CIRCUITS</button>
            <button class="tab-btn ${tab === 'drivers' ? 'active' : ''}" data-tab="drivers">8 RIVAL DRIVERS</button>
            <button class="tab-btn ${tab === 'parts' ? 'active' : ''}" data-tab="parts">18 PADDOCK PARTS</button>
          </div>
          <div class="almanac-scroll">${bodyHtml}</div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-tab]').forEach((b) => {
      b.addEventListener('click', () => renderAlmanac(root, champ, b.dataset.tab, onClose));
    });
    root.querySelector('#btn-close-almanac').addEventListener('click', onClose);
  }

  return { renderRefit, renderAlmanac };
})();
