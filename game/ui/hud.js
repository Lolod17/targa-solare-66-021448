/* TARGA SOLARE '66 — Editorial Parchment & Ink Racing HUD (Speedometer, Lap, Minimap, Groove, Finish) */
window.Targa = window.Targa || {};

window.Targa.HUD = (function () {
  function draw(ctx, W, H, session) {
    const p = session.playerCar;
    const circuit = session.circuit;
    const ranked = window.Targa.Race.getRanked(session.cars);
    const pos = ranked.findIndex((c) => c.driver.isPlayer) + 1;

    ctx.save();

    // 1. TOP-LEFT: Race Position, Lap Counter, Circuit & Clock (Cream/Ink Editorial Card)
    drawCard(ctx, 18, 16, 294, 82);

    // Vermilion Position Stamp
    ctx.fillStyle = '#D63B2F';
    ctx.fillRect(18, 16, 76, 82);
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 16, 76, 82);

    ctx.fillStyle = '#F6EFE2';
    ctx.font = '700 10px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('POSITION', 56, 33);
    ctx.font = '900 34px Georgia, serif';
    ctx.fillText(`${pos}`, 48, 68);
    ctx.font = '700 13px Georgia, serif';
    ctx.fillText(`/${session.cars.length}`, 73, 68);
    ctx.font = '700 9px monospace';
    ctx.fillText(`#${p.driver.number} SOLARE`, 56, 88);

    // Lap Counter & Timing
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E1B18';
    ctx.font = '900 13px Georgia, serif';
    ctx.fillText(circuit.name.toUpperCase(), 106, 34);

    ctx.font = '900 22px Georgia, serif';
    ctx.fillStyle = p.lap === circuit.laps ? '#D63B2F' : '#1E1B18';
    ctx.fillText(`LAP ${Math.min(p.lap, circuit.laps)}/${circuit.laps}`, 106, 61);

    ctx.font = '700 12px monospace';
    ctx.fillStyle = '#4A433B';
    ctx.fillText(`TIME ${window.Targa.Race.formatTime(session.raceTime)}`, 106, 84);

    // Live distance to Finish Line
    const remSegs = (session.track.N - p.segIdx) % session.track.N;
    const metersToFinish = Math.max(0, Math.round((remSegs / session.track.N) * circuit.lengthKm * 1000));
    ctx.textAlign = 'right';
    ctx.font = '700 11px monospace';
    ctx.fillStyle = p.lap === circuit.laps && metersToFinish < 700 ? '#D63B2F' : '#2E7D6B';
    ctx.fillText(`FINISH ${metersToFinish}m`, 302, 84);

    // 2. TOP-CENTER: Live Slipstream / Groove Status Banner (when active!)
    if (p.draftStrength > 0.22 || p.overdriveTimer > 0 || p.grooveFactor > 0.45) {
      let label = '';
      let accent = '#2B7A8B';
      if (p.overdriveTimer > 0) {
        label = `OVERDRIVE ACTIVE · +${Math.round(p.kmh * 0.14)} KM/H`;
        accent = '#D63B2F';
      } else if (p.draftStrength > 0.22) {
        label = `SLIPSTREAM DRAFT · +${Math.round(p.draftStrength * 28)} KM/H`;
        accent = '#255D96';
      } else {
        label = `RUBBER GROOVE LOCK · +${Math.round(p.grooveFactor * 22)}% GRIP`;
        accent = '#2E7D6B';
      }
      ctx.font = '900 12px Georgia, serif';
      const bw = Math.max(248, ctx.measureText(label).width + 34);
      const bx = (W - bw) * 0.5;
      drawCard(ctx, bx, 16, bw, 32);
      ctx.fillStyle = accent;
      ctx.fillRect(bx, 16, 8, 32);
      ctx.fillStyle = '#1E1B18';
      ctx.textAlign = 'center';
      ctx.fillText(label, W * 0.5 + 4, 36);
    }

    // 3. TOP-RIGHT: Illustrated Circuit Minimap + Rubber Saturation Readout
    const mapW = 196;
    const mapH = 128;
    const mapX = W - mapW - 18;
    const mapY = 16;
    drawCard(ctx, mapX, mapY, mapW, mapH);

    ctx.fillStyle = '#1E1B18';
    ctx.font = '700 9.5px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('CIRCUIT MAP', mapX + 10, mapY + 15);
    const avgRub = computeTrackRubberPct(session.track);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#D63B2F';
    ctx.fillText(`GROOVE ${avgRub}%`, mapX + mapW - 10, mapY + 15);

    drawMinimap(ctx, session, mapX + 12, mapY + 22, mapW - 24, mapH - 30);

    // 4. BOTTOM-RIGHT: Analog-Digital Speedometer Dial + Rubber Grip + Overdrive Gauge
    const hudX = W - 266;
    const hudY = H - 134;
    drawCard(ctx, hudX, hudY, 248, 118);

    // Analog tachometer/speed dial on left half of card
    const cx = hudX + 60;
    const cy = hudY + 62;
    const r = 44;

    ctx.fillStyle = '#EFE6D5';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dial arc ticks
    const startA = Math.PI * 0.78;
    const endA = Math.PI * 2.22;
    for (let t = 0; t <= 12; t++) {
      const a = startA + (t / 12) * (endA - startA);
      ctx.strokeStyle = t >= 10 ? '#D63B2F' : '#1E1B18';
      ctx.lineWidth = t % 3 === 0 ? 2.2 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
      ctx.lineTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3));
      ctx.stroke();
    }

    // Needle
    const spdNorm = Math.min(1, p.kmh / 260);
    const needleA = startA + spdNorm * (endA - startA);
    ctx.strokeStyle = '#D63B2F';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(needleA) * (r - 11), cy + Math.sin(needleA) * (r - 11));
    ctx.stroke();
    ctx.fillStyle = '#1E1B18';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();

    // Digital speed readout right inside dial bottom
    ctx.fillStyle = '#1E1B18';
    ctx.font = '900 20px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${p.kmh}`, cx, cy + 20);
    ctx.font = '700 8.5px monospace';
    ctx.fillStyle = '#595047';
    ctx.fillText(`KM/H · G${p.gear}`, cx, cy + 31);

    // Right half of speedometer card: Rubber Grip & Slipstream Overdrive Bars
    const gx = hudX + 116;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1E1B18';
    ctx.font = '800 10px Georgia, serif';
    ctx.fillText('RUBBER GROOVE GRIP', gx, hudY + 26);

    const gPct = Math.round(p.grooveFactor * 100);
    drawBar(ctx, gx, hudY + 32, 118, 14, p.grooveFactor, p.offTrack ? '#C88D32' : '#2E7D6B');
    ctx.font = '700 9.5px monospace';
    ctx.fillStyle = '#4A433B';
    ctx.fillText(p.offTrack ? 'OFF-LINE DUST' : `${gPct}% TRACTION`, gx, hudY + 58);

    ctx.fillStyle = '#1E1B18';
    ctx.font = '800 10px Georgia, serif';
    ctx.fillText('SLIPSTREAM BOOST [E]', gx, hudY + 78);
    const boostVal = p.overdriveTimer > 0 ? 1 : p.overdriveCharge;
    drawBar(ctx, gx, hudY + 84, 118, 14, boostVal, p.overdriveCharge >= 0.35 || p.overdriveTimer > 0 ? '#D63B2F' : '#255D96');
    ctx.font = '700 9.5px monospace';
    ctx.fillStyle = p.overdriveCharge >= 0.35 ? '#D63B2F' : '#595047';
    ctx.fillText(p.overdriveTimer > 0 ? 'FIRING!' : (p.overdriveCharge >= 0.35 ? 'READY — PRESS E' : 'DRAFT TO CHARGE'), gx, hudY + 110);

    // 5. BOTTOM-LEFT: Compact Keybind & Controls Strip
    drawCard(ctx, 18, H - 46, 374, 30);
    ctx.fillStyle = '#1E1B18';
    ctx.font = '700 10.5px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('WASD/ARROWS Drive · SPACE Drift · E Boost · R Restart', 28, H - 27);

    // 6. COUNTDOWN LIGHTS (when in countdown state)
    if (session.state === 'countdown') {
      const cw = 260;
      const ch = 84;
      const lx = (W - cw) * 0.5;
      const ly = H * 0.24;
      drawCard(ctx, lx, ly, cw, ch);
      ctx.fillStyle = '#1E1B18';
      ctx.font = '900 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('STARTER GANTRY · GET READY', W * 0.5, ly + 22);
      const lit = Math.max(0, 4 - Math.ceil(session.countdownTimer));
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < lit ? '#D63B2F' : '#D5CBB7';
        ctx.strokeStyle = '#1E1B18';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(lx + 70 + i * 60, ly + 52, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawCard(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(30, 27, 24, 0.85)';
    ctx.fillRect(x + 4, y + 4, w, h);
    ctx.fillStyle = '#F6EFE2';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.2;
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
  }

  function drawBar(ctx, x, y, w, h, val, color) {
    ctx.fillStyle = '#E5DAC5';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.6;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * Math.min(1, val)), h - 2);
    ctx.strokeRect(x, y, w, h);
  }

  function drawMinimap(ctx, session, x, y, w, h) {
    const tr = session.track;
    const b = tr.bounds;
    const bw = Math.max(1, b.maxX - b.minX);
    const bh = Math.max(1, b.maxY - b.minY);
    const sc = Math.min(w / bw, h / bh) * 0.88;
    const ox = x + w * 0.5 - ((b.minX + b.maxX) * 0.5) * sc;
    const oy = y + h * 0.5 - ((b.minY + b.maxY) * 0.5) * sc;

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < tr.N; i += 2) {
      const s = tr.samples[i];
      const px = s.x * sc + ox;
      const py = s.y * sc + oy;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 6.5;
    ctx.stroke();
    ctx.strokeStyle = '#B8AD99';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Finish line tick
    const f = tr.samples[0];
    ctx.fillStyle = '#D63B2F';
    ctx.fillRect(f.x * sc + ox - 3, f.y * sc + oy - 3, 6, 6);

    // Rival & Player dots
    for (const c of session.cars) {
      const px = c.x * sc + ox;
      const py = c.y * sc + oy;
      ctx.fillStyle = c.driver.color;
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, c.driver.isPlayer ? 5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function computeTrackRubberPct(track) {
    let sum = 0;
    const len = track.rubber.length;
    for (let i = 0; i < len; i++) sum += track.rubber[i];
    return Math.min(100, Math.round((sum / (len * 0.28)) * 100));
  }

  return { draw };
})();
