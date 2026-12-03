/* TARGA SOLARE '66 — Bespoke 1966 Riviera Lithograph World Renderer + Persistent Rubber Layer */
window.Targa = window.Targa || {};

window.Targa.WorldRender = (function () {
  let staticCanvas = null;
  let rubberCanvas = null;
  let rubberCtx = null;
  let worldOffsetX = 0;
  let worldOffsetY = 0;
  let scale = 1;
  let bakedCircuitId = null;

  function bake(track) {
    const pad = 520;
    const w = Math.ceil((track.bounds.maxX - track.bounds.minX) + pad * 2);
    const h = Math.ceil((track.bounds.maxY - track.bounds.minY) + pad * 2);
    // Keep offscreen canvas crisp & fast (max ~2800px)
    scale = Math.min(1, 2600 / Math.max(w, h));
    const cw = Math.ceil(w * scale);
    const ch = Math.ceil(h * scale);
    worldOffsetX = -track.bounds.minX + pad;
    worldOffsetY = -track.bounds.minY + pad;
    bakedCircuitId = track.circuit.id;

    staticCanvas = document.createElement('canvas');
    staticCanvas.width = cw;
    staticCanvas.height = ch;
    const ctx = staticCanvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.translate(worldOffsetX, worldOffsetY);

    rubberCanvas = document.createElement('canvas');
    rubberCanvas.width = cw;
    rubberCanvas.height = ch;
    rubberCtx = rubberCanvas.getContext('2d');
    rubberCtx.scale(scale, scale);
    rubberCtx.translate(worldOffsetX, worldOffsetY);

    const th = track.circuit.theme;

    // 1. Warm Mediterranean parchment/hillside base
    ctx.fillStyle = th.bg;
    ctx.fillRect(track.bounds.minX - pad, track.bounds.minY - pad, w, h);

    // Subtle vintage lithograph contour bands & hillside meadows
    ctx.save();
    for (let i = 0; i < 14; i++) {
      const cx = (track.bounds.minX + track.bounds.maxX) * 0.5 + Math.sin(i * 2.1) * 780;
      const cy = (track.bounds.minY + track.bounds.maxY) * 0.5 + Math.cos(i * 1.7) * 440;
      const rx = 240 + (i % 4) * 140;
      const ry = 140 + (i % 3) * 95;
      ctx.fillStyle = i % 2 === 0 ? th.grass : th.grassAlt;
      ctx.globalAlpha = 0.24;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Fine lithograph contour rings
    ctx.globalAlpha = 0.14;
    ctx.strokeStyle = '#3B342C';
    ctx.lineWidth = 1.5;
    for (let r = 180; r < 1400; r += 110) {
      ctx.beginPath();
      ctx.ellipse(0, -120, r * 1.25, r * 0.72, 0.12, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Coastal Sea & Cliffs (if circuit has sea landmark)
    for (const lm of (track.circuit.landmarks || [])) {
      if (lm.type === 'sea') {
        drawSea(ctx, lm, th);
      }
    }

    // 3. Track Verge / Dusty Shoulder
    const samples = track.samples;
    const N = track.N;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer cliff/verge shadow
    traceCenterline(ctx, samples);
    ctx.strokeStyle = 'rgba(30, 27, 24, 0.20)';
    ctx.lineWidth = track.roadWidth + 46;
    ctx.stroke();

    // Warm ochre gravel shoulder
    traceCenterline(ctx, samples);
    ctx.strokeStyle = th.tarmacEdge;
    ctx.lineWidth = track.roadWidth + 32;
    ctx.stroke();

    // Crisp ink edge around tarmac
    traceCenterline(ctx, samples);
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = track.roadWidth + 8;
    ctx.stroke();

    // Main sunlit tarmac surface
    traceCenterline(ctx, samples);
    ctx.strokeStyle = th.tarmac;
    ctx.lineWidth = track.roadWidth;
    ctx.stroke();

    // Subtle light racing-surface crown highlight
    traceCenterline(ctx, samples);
    ctx.strokeStyle = 'rgba(255, 248, 232, 0.06)';
    ctx.lineWidth = track.roadWidth * 0.72;
    ctx.stroke();

    // Painted white-cream edge lines
    drawTrackEdgeLine(ctx, samples, track.halfWidth - 6, 'rgba(246, 239, 226, 0.72)', 2.5);
    drawTrackEdgeLine(ctx, samples, -(track.halfWidth - 6), 'rgba(246, 239, 226, 0.72)', 2.5);

    // Subtle vintage center dashed guide
    ctx.save();
    traceCenterline(ctx, samples);
    ctx.strokeStyle = 'rgba(246, 239, 226, 0.18)';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 22]);
    ctx.stroke();
    ctx.restore();

    // 4. Red-and-Cream Painted Corner Kerbs
    drawCornerKerbs(ctx, track, th);

    // 5. Painted Chalk Apex Markers
    drawApexMarkers(ctx, track);

    // 6. Iconic Checkered Start/Finish Line & Starting Grid Slots
    drawStartFinishGround(ctx, track);

    ctx.restore();

    // 7. Landmarks (Grandstands, Villas, Lighthouses, Sailboats)
    for (const lm of (track.circuit.landmarks || [])) {
      if (lm.type === 'grandstand') drawGrandstand(ctx, lm, th);
      else if (lm.type === 'villa') drawVilla(ctx, lm, th);
      else if (lm.type === 'lighthouse') drawLighthouse(ctx, lm);
      else if (lm.type === 'sailboat') drawSailboat(ctx, lm);
    }

    // 8. Cypress & Olive Trees
    for (const tr of track.trees) {
      drawTree(ctx, tr);
    }

    // Seed initial faint practice rubber on rubberCanvas
    seedRubberVisual(track);
  }

  function traceCenterline(ctx, samples) {
    ctx.beginPath();
    ctx.moveTo(samples[0].x, samples[0].y);
    for (let i = 1; i < samples.length; i++) {
      ctx.lineTo(samples[i].x, samples[i].y);
    }
    ctx.closePath();
  }

  function drawTrackEdgeLine(ctx, samples, offset, color, width) {
    ctx.beginPath();
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      const x = s.x + s.nx * offset;
      const y = s.y + s.ny * offset;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function drawCornerKerbs(ctx, track, th) {
    const N = track.N;
    const hw = track.halfWidth + 2;
    for (let i = 0; i < N; i++) {
      const s = track.samples[i];
      if (Math.abs(s.curvature) < 0.105) continue;
      const next = track.samples[(i + 1) % N];
      const side = s.apexSide;
      const p1x = s.x + s.nx * side * (hw - 4);
      const p1y = s.y + s.ny * side * (hw - 4);
      const p2x = next.x + next.nx * side * (hw - 4);
      const p2y = next.y + next.ny * side * (hw - 4);

      ctx.strokeStyle = i % 2 === 0 ? th.kerbA : th.kerbB;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();
    }
  }

  function drawApexMarkers(ctx, track) {
    for (const az of track.apexZones) {
      const s = track.samples[az.segIdx];
      const x = s.x + s.nx * az.side * (track.halfWidth + 18);
      const y = s.y + s.ny * az.side * (track.halfWidth + 18);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#F6EFE2';
      ctx.strokeStyle = '#1E1B18';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#D63B2F';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawStartFinishGround(ctx, track) {
    const s = track.samples[0];
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);

    // Checkered band across entire road
    const rows = 2;
    const cols = 12;
    const sq = track.roadWidth / cols;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#F7F1E3' : '#1E1B18';
        ctx.fillRect(-sq + r * sq, -track.halfWidth + c * sq, sq, sq);
      }
    }
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2;
    ctx.strokeRect(-sq, -track.halfWidth, sq * 2, track.roadWidth);

    // Painted cream starting grid boxes behind finish line
    ctx.strokeStyle = 'rgba(247, 241, 227, 0.55)';
    ctx.lineWidth = 2;
    for (let g = 0; g < 8; g++) {
      const row = Math.floor(g / 2);
      const col = g % 2 === 0 ? -1 : 1;
      const gx = -42 - row * 48;
      const gy = col * track.halfWidth * 0.36;
      ctx.beginPath();
      ctx.moveTo(gx + 14, gy - 11);
      ctx.lineTo(gx + 14, gy + 11);
      ctx.moveTo(gx + 14, gy - 11);
      ctx.lineTo(gx - 6, gy - 11);
      ctx.moveTo(gx + 14, gy + 11);
      ctx.lineTo(gx - 6, gy + 11);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSea(ctx, lm, th) {
    ctx.save();
    const left = lm.x - lm.w * 0.5;
    const top = lm.y - lm.h * 0.5;
    // Cliff edge
    ctx.fillStyle = th.cliff;
    ctx.fillRect(left, top - 28, lm.w, 38);
    // Turquoise sea
    ctx.fillStyle = th.water;
    ctx.fillRect(left, top, lm.w, lm.h);
    // Deep water band
    ctx.fillStyle = th.waterDeep;
    ctx.fillRect(left, top + 110, lm.w, lm.h - 110);
    // Scalloped shoreline foam
    ctx.strokeStyle = th.foam;
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (let x = left; x <= left + lm.w; x += 28) {
      const y = top + 6 + Math.sin(x * 0.025) * 6;
      if (x === left) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    // Subtle wave hatching lines
    ctx.strokeStyle = 'rgba(247, 241, 227, 0.25)';
    ctx.lineWidth = 2;
    for (let wy = top + 45; wy < top + lm.h - 20; wy += 44) {
      for (let wx = left + 40; wx < left + lm.w - 40; wx += 140) {
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + 24, wy - 5, wx + 48, wy);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawGrandstand(ctx, lm, th) {
    ctx.save();
    ctx.translate(lm.x, lm.y);
    ctx.rotate(lm.angle || 0);
    const w = (lm.seats || 5) * 34;
    const h = 44;
    // Shadow
    ctx.fillStyle = 'rgba(30, 27, 24, 0.22)';
    ctx.fillRect(-w * 0.5 + 6, -h * 0.5 + 6, w, h);
    // Stone base
    ctx.fillStyle = '#EFE5D1';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
    ctx.strokeRect(-w * 0.5, -h * 0.5, w, h);
    // Striped Riviera awning canopy
    const stripes = Math.floor(w / 16);
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? th.kerbA : '#F7EFE0';
      ctx.fillRect(-w * 0.5 + i * 16, -h * 0.5, 16, h * 0.55);
    }
    ctx.strokeRect(-w * 0.5, -h * 0.5, w, h * 0.55);
    // Colorful spectator dots/parasols along front terrace
    const colors = ['#D63B2F', '#2B7A8B', '#E3A738', '#3F6A4A', '#F6EFE2'];
    for (let i = 0; i < stripes * 2; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.arc(-w * 0.5 + 8 + i * 8, h * 0.28, 3.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawVilla(ctx, lm, th) {
    ctx.save();
    ctx.translate(lm.x, lm.y);
    ctx.rotate(lm.angle || 0);
    // Shadow
    ctx.fillStyle = 'rgba(30, 27, 24, 0.22)';
    ctx.fillRect(-34, -20, 74, 48);
    // Terracotta pitched roof
    ctx.fillStyle = th.roofA;
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-36, -24, 72, 48);
    ctx.strokeRect(-36, -24, 72, 48);
    // Ridge highlight
    ctx.fillStyle = th.roofB;
    ctx.fillRect(-34, -22, 68, 22);
    ctx.beginPath();
    ctx.moveTo(-36, 0);
    ctx.lineTo(36, 0);
    ctx.stroke();
    // Courtyard chimney
    ctx.fillStyle = '#F3E9D6';
    ctx.fillRect(14, -14, 10, 10);
    ctx.strokeRect(14, -14, 10, 10);
    ctx.restore();
  }

  function drawLighthouse(ctx, lm) {
    ctx.save();
    ctx.translate(lm.x, lm.y);
    ctx.fillStyle = 'rgba(30, 27, 24, 0.24)';
    ctx.beginPath();
    ctx.arc(6, 7, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F6EFE2';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D63B2F';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F7D36A';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSailboat(ctx, lm) {
    ctx.save();
    ctx.translate(lm.x, lm.y);
    ctx.rotate(lm.angle || 0);
    ctx.fillStyle = 'rgba(20, 50, 62, 0.28)';
    ctx.beginPath();
    ctx.ellipse(4, 5, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F7F1E3';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.quadraticCurveTo(0, -8, 18, 0);
    ctx.quadraticCurveTo(0, 8, -16, 0);
    ctx.fill();
    ctx.stroke();
    // Sail
    ctx.fillStyle = '#D63B2F';
    ctx.beginPath();
    ctx.moveTo(-2, -1);
    ctx.lineTo(12, -13);
    ctx.lineTo(12, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawTree(ctx, tr) {
    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.fillStyle = 'rgba(30, 27, 24, 0.20)';
    ctx.beginPath();
    ctx.ellipse(5, 6, tr.r * 0.95, tr.r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = tr.kind === 'cypress' ? '#365C41' : '#58784B';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, tr.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sunlit crown highlight
    ctx.fillStyle = tr.kind === 'cypress' ? '#4C7A57' : '#739460';
    ctx.beginPath();
    ctx.arc(-tr.r * 0.24, -tr.r * 0.24, tr.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function seedRubberVisual(track) {
    if (!rubberCtx) return;
    const N = track.N;
    rubberCtx.save();
    rubberCtx.lineCap = 'round';
    for (let i = 0; i < N; i++) {
      const s = track.samples[i];
      const next = track.samples[(i + 1) % N];
      if (Math.abs(s.curvature) < 0.08) continue;
      const off = Math.max(-0.55, Math.min(0.55, s.curvature * 1.4)) * track.halfWidth;
      rubberCtx.strokeStyle = 'rgba(26, 24, 21, 0.22)';
      rubberCtx.lineWidth = 16;
      rubberCtx.beginPath();
      rubberCtx.moveTo(s.x + s.nx * off, s.y + s.ny * off);
      rubberCtx.lineTo(next.x + next.nx * off, next.y + next.ny * off);
      rubberCtx.stroke();
    }
    rubberCtx.restore();
  }

  function flushRubberStrokes(track) {
    if (!rubberCtx || !track.rubberStrokes.length) return;
    rubberCtx.save();
    rubberCtx.lineCap = 'round';
    while (track.rubberStrokes.length > 0) {
      const st = track.rubberStrokes.pop();
      rubberCtx.strokeStyle = `rgba(22, 20, 18, ${st.alpha})`;
      rubberCtx.lineWidth = st.width;
      rubberCtx.beginPath();
      rubberCtx.moveTo(st.x1, st.y1);
      rubberCtx.lineTo(st.x2, st.y2);
      rubberCtx.stroke();
    }
    rubberCtx.restore();
  }

  function drawWorld(ctx, track) {
    if (!staticCanvas || bakedCircuitId !== track.circuit.id) {
      bake(track);
    }
    flushRubberStrokes(track);
    ctx.drawImage(
      staticCanvas,
      -worldOffsetX,
      -worldOffsetY,
      staticCanvas.width / scale,
      staticCanvas.height / scale
    );
    ctx.drawImage(
      rubberCanvas,
      -worldOffsetX,
      -worldOffsetY,
      rubberCanvas.width / scale,
      rubberCanvas.height / scale
    );
  }

  // Drawn ABOVE cars so cars pass dramatically underneath the checkered gantry!
  function drawFinishGantry(ctx, track, time) {
    const s = track.samples[0];
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);

    const hw = track.halfWidth + 14;

    // Overhead shadow
    ctx.fillStyle = 'rgba(22, 20, 18, 0.24)';
    ctx.fillRect(-10, -hw + 8, 28, hw * 2);

    // Stone gantry pillars on each side
    ctx.fillStyle = '#EFE5D1';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 2.5;
    ctx.fillRect(-14, -hw - 12, 28, 18);
    ctx.strokeRect(-14, -hw - 12, 28, 18);
    ctx.fillRect(-14, hw - 6, 28, 18);
    ctx.strokeRect(-14, hw - 6, 28, 18);

    // Overhead vintage racing banner bridge
    ctx.fillStyle = '#F6EFE2';
    ctx.fillRect(-13, -hw, 26, hw * 2);
    ctx.strokeRect(-13, -hw, 26, hw * 2);

    // Vermilion accent stripe
    ctx.fillStyle = '#D63B2F';
    ctx.fillRect(-13, -hw, 6, hw * 2);

    // Checkered ends
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#1E1B18' : '#F6EFE2';
      ctx.fillRect(-7, -hw + i * 7, 10, 7);
      ctx.fillRect(-7, hw - 28 + i * 7, 10, 7);
    }

    // Banner text rotated along the bridge (crisp margins inside checkered ends)
    ctx.save();
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#1E1B18';
    ctx.font = '900 9.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FINISH · TARGA ’66', 0, 2);
    ctx.restore();

    // Fluttering checkered flags on both pillars
    const flutter = Math.sin((time || 0) * 7) * 4;
    drawFlag(ctx, 4, -hw - 4, flutter);
    drawFlag(ctx, 4, hw + 4, -flutter);

    ctx.restore();
  }

  function drawFlag(ctx, x, y, wave) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#D63B2F';
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(18, -5 + wave * 0.5);
    ctx.lineTo(18, 6 + wave * 0.5);
    ctx.lineTo(0, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  return { bake, drawWorld, drawFinishGantry };
})();
