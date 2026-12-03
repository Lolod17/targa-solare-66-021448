/* TARGA SOLARE '66 — Rubber-Seeking, Drafting & Overtaking AI Drivers */
window.Targa = window.Targa || {};

window.Targa.AI = (function () {
  function getControls(car, track, allCars, dt, difficultyScale) {
    const ai = car.driver.ai || { skill: 0.88, aggression: 0.7, grooveBias: 0.8, lanePref: 0 };
    const N = track.N;

    // Dynamic lookahead based on speed
    const lookSteps = Math.round(9 + (car.speed / 480) * 14);
    const targetIdx = (car.segIdx + lookSteps) % N;
    const farIdx = (car.segIdx + lookSteps + 12) % N;
    const sTarget = track.samples[targetIdx];
    const sFar = track.samples[farIdx];

    // Pick ideal lateral offset: seek highest rubber groove if Lap >= 2, else apex-hug
    car.aiLaneTimer -= dt;
    if (car.aiLaneTimer <= 0) {
      car.aiLaneTimer = 0.35 + Math.random() * 0.25;
      let bestLane = ai.lanePref;
      if (Math.abs(sTarget.curvature) > 0.12) {
        bestLane = sTarget.apexSide * 0.46;
      } else if (car.lap >= 2 && ai.grooveBias > 0.65) {
        let bestRub = -1;
        for (let b = 1; b < track.lanes - 1; b++) {
          const val = track.rubber[targetIdx * track.lanes + b];
          if (val > bestRub) {
            bestRub = val;
            bestLane = ((b + 0.5) / track.lanes) * 2 - 1;
          }
        }
      }
      // Overtake weave if slower car directly ahead
      for (const other of allCars) {
        if (other === car) continue;
        const dx = other.x - car.x;
        const dy = other.y - car.y;
        const d = Math.hypot(dx, dy);
        if (d < 78 && other.progress > car.progress) {
          bestLane = other.latNorm > 0 ? -0.45 : 0.45;
          break;
        }
      }
      car.aiLaneOffset += (bestLane - car.aiLaneOffset) * 0.55;
    }

    const tx = sTarget.x + sTarget.nx * car.aiLaneOffset * track.halfWidth * 0.78;
    const ty = sTarget.y + sTarget.ny * car.aiLaneOffset * track.halfWidth * 0.78;

    const desiredAngle = Math.atan2(ty - car.y, tx - car.x);
    let diff = desiredAngle - car.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const steer = Math.max(-1, Math.min(1, diff * 2.65));

    // Corner speed planning
    const upcomingCurve = Math.max(Math.abs(sTarget.curvature), Math.abs(sFar.curvature));
    const skillFactor = (0.86 + ai.skill * 0.15) * (difficultyScale || 1.0);
    const cornerSpeed = upcomingCurve > 0.22 ? 255 : (upcomingCurve > 0.13 ? 345 : 510);
    const targetSpeed = cornerSpeed * skillFactor;

    let accel = car.speed < targetSpeed ? 1 : 0.2;
    let brake = car.speed > targetSpeed + 55 ? 0.75 : 0;
    const drift = (upcomingCurve > 0.18 && Math.abs(diff) > 0.34 && car.speed > 210) ? 1 : 0;
    const boost = (upcomingCurve < 0.08 && car.overdriveCharge > 0.78 && Math.random() < 0.04) ? 1 : 0;

    return { accel, brake, steer, drift, boost };
  }

  return { getControls };
})();
