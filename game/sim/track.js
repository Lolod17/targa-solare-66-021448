/* TARGA SOLARE '66 — Closed Catmull-Rom Track Spline, Rubber-Groove Grid & Scenery Layout */
window.Targa = window.Targa || {};

window.Targa.Track = (function () {
  const LANES = 7;

  function catmullRom(p0, p1, p2, p3, t) {
    const t2 = t * t;
    const t3 = t2 * t;
    return {
      x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
      y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)
    };
  }

  function build(circuit) {
    const pts = circuit.points;
    const nPts = pts.length;
    const subSteps = 32;
    const raw = [];
    for (let i = 0; i < nPts; i++) {
      const p0 = pts[(i - 1 + nPts) % nPts];
      const p1 = pts[i];
      const p2 = pts[(i + 1) % nPts];
      const p3 = pts[(i + 2) % nPts];
      for (let j = 0; j < subSteps; j++) {
        raw.push({
          ...catmullRom(p0, p1, p2, p3, j / subSteps),
          ctrlIdx: i,
          ctrlT: j / subSteps
        });
      }
    }

    // Arc-length resample for uniform segments
    const cumLen = [0];
    let totalLen = 0;
    for (let i = 1; i <= raw.length; i++) {
      const a = raw[i - 1];
      const b = raw[i % raw.length];
      totalLen += Math.hypot(b.x - a.x, b.y - a.y);
      cumLen.push(totalLen);
    }

    const N = 420;
    const samples = [];
    let rIdx = 0;
    for (let i = 0; i < N; i++) {
      const targetS = (i / N) * totalLen;
      while (rIdx < raw.length - 1 && cumLen[rIdx + 1] < targetS) rIdx++;
      const a = raw[rIdx];
      const b = raw[(rIdx + 1) % raw.length];
      const segLen = Math.max(0.0001, cumLen[rIdx + 1] - cumLen[rIdx]);
      const frac = (targetS - cumLen[rIdx]) / segLen;
      samples.push({
        x: a.x + (b.x - a.x) * frac,
        y: a.y + (b.y - a.y) * frac,
        s: targetS,
        ctrlIdx: a.ctrlIdx
      });
    }

    // Tangents, normals, curvature, apex flags
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < N; i++) {
      const prev = samples[(i - 1 + N) % N];
      const curr = samples[i];
      const next = samples[(i + 1) % N];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      curr.tx = dx / len;
      curr.ty = dy / len;
      curr.nx = -curr.ty;
      curr.ny = curr.tx;
      curr.angle = Math.atan2(curr.ty, curr.tx);

      const p2 = samples[(i - 4 + N) % N];
      const n2 = samples[(i + 4) % N];
      const a1 = Math.atan2(curr.y - p2.y, curr.x - p2.x);
      const a2 = Math.atan2(n2.y - curr.y, n2.x - curr.x);
      let da = a2 - a1;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      curr.curvature = da;
      curr.isCorner = Math.abs(da) > 0.13;
      curr.apexSide = da > 0 ? 1 : -1;

      if (curr.x < minX) minX = curr.x;
      if (curr.x > maxX) maxX = curr.x;
      if (curr.y < minY) minY = curr.y;
      if (curr.y > maxY) maxY = curr.y;
    }

    // Mark named apex zones
    const apexZones = [];
    for (const ap of (circuit.apexes || [])) {
      let bestI = 0;
      let bestAbs = 0;
      for (let i = 0; i < N; i++) {
        if (samples[i].ctrlIdx === ap.idx && Math.abs(samples[i].curvature) > bestAbs) {
          bestAbs = Math.abs(samples[i].curvature);
          bestI = i;
        }
      }
      samples[bestI].apexName = ap.name;
      apexZones.push({ segIdx: bestI, name: ap.name, side: samples[bestI].apexSide });
    }

    // Rubber groove grid: N x LANES (float 0..1)
    const rubber = new Float32Array(N * LANES);

    // Deterministic scenery: cypress/olive trees & hay bales outside road
    const halfW = circuit.roadWidth * 0.5;
    const trees = [];
    let seed = circuit.id.split('').reduce((a, c) => a + c.charCodeAt(0) * 31, 1337);
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const margin = 360;
    for (let t = 0; t < 165; t++) {
      const tx = (minX - margin) + rand() * (maxX - minX + margin * 2);
      const ty = (minY - margin) + rand() * (maxY - minY + margin * 2);
      // Skip sea region or near buildings/grandstands
      let blocked = false;
      for (const lm of (circuit.landmarks || [])) {
        if (lm.type === 'sea' && Math.abs(tx - lm.x) < lm.w * 0.5 && Math.abs(ty - lm.y) < lm.h * 0.5 + 45) {
          blocked = true;
          break;
        }
        if (lm.type !== 'sea' && lm.type !== 'sailboat' && Math.hypot(tx - lm.x, ty - lm.y) < 125) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      // Check distance from track
      let minDist = Infinity;
      for (let i = 0; i < N; i += 3) {
        const d = Math.hypot(tx - samples[i].x, ty - samples[i].y);
        if (d < minDist) minDist = d;
      }
      if (minDist > halfW + 46 && minDist < 420) {
        trees.push({
          x: tx,
          y: ty,
          r: 10 + rand() * 11,
          kind: rand() > 0.42 ? 'cypress' : 'olive',
          shade: rand()
        });
      }
    }

    return {
      circuit,
      samples,
      N,
      totalLen,
      roadWidth: circuit.roadWidth,
      halfWidth: halfW,
      bounds: { minX, maxX, minY, maxY },
      apexZones,
      rubber,
      lanes: LANES,
      trees,
      rubberStrokes: [] // recent visual rubber segments to bake to offscreen canvas
    };
  }

  function findClosest(track, x, y, hintIdx) {
    const N = track.N;
    const samples = track.samples;
    let bestI = 0;
    let bestD2 = Infinity;

    if (hintIdx != null && hintIdx >= 0) {
      for (let off = -22; off <= 22; off++) {
        const i = (hintIdx + off + N) % N;
        const dx = x - samples[i].x;
        const dy = y - samples[i].y;
        const d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestI = i;
        }
      }
      if (bestD2 < (track.roadWidth * 2.2) ** 2) {
        return computeProjection(track, bestI, x, y);
      }
    }

    for (let i = 0; i < N; i++) {
      const dx = x - samples[i].x;
      const dy = y - samples[i].y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestI = i;
      }
    }
    return computeProjection(track, bestI, x, y);
  }

  function computeProjection(track, idx, x, y) {
    const s = track.samples[idx];
    const dx = x - s.x;
    const dy = y - s.y;
    const latDist = dx * s.nx + dy * s.ny;
    const latNorm = latDist / track.halfWidth;
    return { idx, sample: s, latDist, latNorm };
  }

  function laneBin(latNorm) {
    const clamped = Math.max(-0.99, Math.min(0.99, latNorm));
    return Math.floor(((clamped + 1) * 0.5) * LANES);
  }

  function sampleRubber(track, segIdx, latNorm) {
    if (Math.abs(latNorm) > 1.05) return 0;
    const bin = laneBin(latNorm);
    const val = track.rubber[segIdx * LANES + bin];
    // Blend slightly with adjacent lane for smooth feel
    const left = bin > 0 ? track.rubber[segIdx * LANES + bin - 1] : val;
    const right = bin < LANES - 1 ? track.rubber[segIdx * LANES + bin + 1] : val;
    return Math.min(1, val * 0.72 + (left + right) * 0.14);
  }

  function depositRubber(track, segIdx, latNorm, amount, x1, y1, x2, y2, width) {
    if (Math.abs(latNorm) > 0.98) return;
    const bin = laneBin(latNorm);
    const idx = segIdx * LANES + bin;
    track.rubber[idx] = Math.min(1, track.rubber[idx] + amount);
    // Spread softly to neighbor segments and adjacent lane for lush continuous groove
    const prevIdx = ((segIdx - 1 + track.N) % track.N) * LANES + bin;
    const nextIdx = ((segIdx + 1) % track.N) * LANES + bin;
    track.rubber[prevIdx] = Math.min(1, track.rubber[prevIdx] + amount * 0.65);
    track.rubber[nextIdx] = Math.min(1, track.rubber[nextIdx] + amount * 0.65);
    if (bin > 0) track.rubber[segIdx * LANES + bin - 1] = Math.min(1, track.rubber[segIdx * LANES + bin - 1] + amount * 0.35);
    if (bin < LANES - 1) track.rubber[segIdx * LANES + bin + 1] = Math.min(1, track.rubber[segIdx * LANES + bin + 1] + amount * 0.35);

    track.rubberStrokes.push({
      x1, y1, x2, y2,
      alpha: Math.min(0.55, 0.20 + amount * 2.8),
      width: width || 7
    });
  }

  function seedInitialRubber(track, intensity = 0.34) {
    // Practice-session rubber along racing line so Lap 1 has clear visual groove cue
    const N = track.N;
    for (let i = 0; i < N; i++) {
      const s = track.samples[i];
      const bias = Math.max(-0.55, Math.min(0.55, s.curvature * 1.35));
      const bin = laneBin(bias);
      const val = intensity * (0.55 + Math.min(0.45, Math.abs(s.curvature) * 2.2));
      track.rubber[i * LANES + bin] = val;
      if (bin > 0) track.rubber[i * LANES + bin - 1] = val * 0.5;
      if (bin < LANES - 1) track.rubber[i * LANES + bin + 1] = val * 0.5;
    }
  }

  return { build, findClosest, sampleRubber, depositRubber, seedInitialRubber };
})();
