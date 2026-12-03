/* TARGA SOLARE '66 — Drift, Rubber-Groove Grip & Slipstream Overdrive Physics */
window.Targa = window.Targa || {};

window.Targa.Physics = (function () {
  const MAX_WORLD_SPEED = 495; // maps to ~248 KM/H

  function computeCarMods(driver, upgrades) {
    const mods = {
      topSpeed: 1 + (driver.stats.topSpeed - 84) * 0.0045,
      accel: 1 + (driver.stats.accel - 83) * 0.005,
      grip: 1 + (driver.stats.grip - 84) * 0.005,
      braking: 1,
      turnRate: 1,
      grooveBonus: 0.22,
      rubberRate: 1.0,
      dustResist: 0,
      draftCharge: 1.0,
      draftSpeed: 0.14,
      boostDuration: 1.0,
      driftControl: 1.0,
      kerbGrip: 0,
      apexBoost: 0
    };
    if (upgrades && driver.isPlayer) {
      for (const u of upgrades) {
        const d = u.statDelta || {};
        for (const k in d) {
          mods[k] = (mods[k] || 0) + d[k];
        }
      }
    }
    return mods;
  }

  function createCar(driver, track, gridIndex, upgrades) {
    const N = track.N;
    const row = Math.floor(gridIndex / 2);
    const col = gridIndex % 2 === 0 ? -1 : 1;
    const segIdx = (N - 4 - row * 4 + N) % N;
    const s = track.samples[segIdx];
    const lat = col * track.halfWidth * 0.36;

    return {
      driver,
      mods: computeCarMods(driver, upgrades),
      x: s.x + s.nx * lat,
      y: s.y + s.ny * lat,
      prevX: s.x + s.nx * lat,
      prevY: s.y + s.ny * lat,
      vx: 0,
      vy: 0,
      angle: s.angle,
      speed: 0,
      kmh: 0,
      gear: 1,
      steerAngle: 0,
      driftAmount: 0,
      isDrifting: false,
      grooveFactor: 0,
      offTrack: false,
      onKerb: false,
      draftTarget: null,
      draftStrength: 0,
      overdriveCharge: 0.25, // 0..1
      overdriveTimer: 0,
      segIdx,
      latNorm: lat / track.halfWidth,
      lap: 1,
      maxSegReached: 0,
      progress: -row * 0.01,
      finished: false,
      finishTime: 0,
      lapStartTime: 0,
      lapTimes: [],
      bestLap: Infinity,
      grooveSamples: 0,
      grooveSum: 0,
      topKmh: 0,
      apexClips: 0,
      lastApexSeg: -1,
      overtakes: 0,
      lastRank: gridIndex + 1,
      aiLaneOffset: driver.ai ? driver.ai.lanePref : 0,
      aiLaneTimer: 0,
      bumpCooldown: 0
    };
  }

  function updateCar(car, controls, track, allCars, dt, raceTime, fx, onEvent) {
    car.prevX = car.x;
    car.prevY = car.y;
    if (car.bumpCooldown > 0) car.bumpCooldown -= dt;

    const proj = window.Targa.Track.findClosest(track, car.x, car.y, car.segIdx);
    const prevSeg = car.segIdx;
    car.segIdx = proj.idx;
    car.latNorm = proj.latNorm;

    const absLat = Math.abs(proj.latNorm);
    car.onKerb = absLat > 0.86 && absLat <= 1.08;
    car.offTrack = absLat > 1.08;

    // Sample rubber groove right beneath the tires
    const rawGroove = window.Targa.Track.sampleRubber(track, car.segIdx, car.latNorm);
    car.grooveFactor += (rawGroove - car.grooveFactor) * Math.min(1, dt * 10);

    // Slipstream detection: look for any car ahead within 240px and aligned
    car.draftTarget = null;
    car.draftStrength = 0;
    const fxDir = Math.cos(car.angle);
    const fyDir = Math.sin(car.angle);
    const draftRange = 245 * car.mods.draftCharge;

    for (const other of allCars) {
      if (other === car) continue;
      const dx = other.x - car.x;
      const dy = other.y - car.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 28 && dist < draftRange && car.speed > 120) {
        const fwdDot = (dx * fxDir + dy * fyDir) / dist;
        if (fwdDot > 0.90) {
          const strength = (1 - dist / draftRange) * ((fwdDot - 0.90) / 0.10);
          if (strength > car.draftStrength) {
            car.draftStrength = Math.min(1, strength * 1.35);
            car.draftTarget = other;
          }
        }
      }
    }

    // Charge Overdrive via Slipstream + clean Groove Lock
    if (car.draftStrength > 0.15) {
      car.overdriveCharge = Math.min(1, car.overdriveCharge + dt * 0.24 * car.draftStrength * car.mods.draftCharge);
    }
    if (car.grooveFactor > 0.45 && !car.offTrack && car.speed > 180) {
      car.overdriveCharge = Math.min(1, car.overdriveCharge + dt * 0.055 * car.grooveFactor);
    }

    // Activate Overdrive boost
    if (controls.boost && car.overdriveCharge >= 0.35 && car.overdriveTimer <= 0) {
      car.overdriveTimer = (1.15 + car.overdriveCharge * 1.1) * car.mods.boostDuration;
      car.overdriveCharge = 0;
      if (car.driver.isPlayer) {
        window.Targa.Audio.playOverdrive();
        if (fx) fx.addCallout(car.x, car.y - 26, 'OVERDRIVE!', '#D63B2F', 1.15);
      }
    }
    if (car.overdriveTimer > 0) car.overdriveTimer -= dt;

    // Steering & drift physics
    const speedNorm = Math.min(1, car.speed / MAX_WORLD_SPEED);
    const driftHeld = controls.drift > 0.5 && car.speed > 140;
    const steerSmooth = Math.min(1, dt * 13);
    car.steerAngle += (controls.steer - car.steerAngle) * steerSmooth;

    const grooveGripMult = 1 + car.grooveFactor * car.mods.grooveBonus;
    const dustPenalty = car.offTrack ? (0.48 * (1 - car.mods.dustResist)) : (car.onKerb ? 0.08 * (1 - car.mods.kerbGrip) : 0);
    const turnPower = (2.65 * car.mods.turnRate) * (0.45 + 0.65 * Math.min(1, car.speed / 160)) * (driftHeld ? 1.36 : 1.0);
    car.angle += car.steerAngle * turnPower * dt * (0.85 + grooveGripMult * 0.15);

    const cosA = Math.cos(car.angle);
    const sinA = Math.sin(car.angle);
    const forwardVel = car.vx * cosA + car.vy * sinA;
    const lateralVel = -car.vx * sinA + car.vy * cosA;

    // Max speed & acceleration boosted by groove, slipstream, and overdrive
    let topSpd = MAX_WORLD_SPEED * car.mods.topSpeed;
    if (car.grooveFactor > 0.2) topSpd *= (1 + car.grooveFactor * 0.09);
    if (car.draftStrength > 0.1) topSpd *= (1 + car.draftStrength * car.mods.draftSpeed);
    if (car.overdriveTimer > 0) topSpd *= 1.16;
    if (car.offTrack) topSpd *= (0.64 + car.mods.dustResist * 0.18);

    const accelForce = 375 * car.mods.accel * (1 + car.grooveFactor * 0.18) * (car.overdriveTimer > 0 ? 1.38 : 1.0);
    const brakeForce = 510 * car.mods.braking;

    let newFwd = forwardVel;
    if (controls.accel > 0) {
      const pull = Math.max(0.18, 1 - (newFwd / topSpd) * 0.72);
      newFwd += accelForce * pull * dt;
    }
    if (controls.brake > 0) {
      if (newFwd > 25) newFwd -= brakeForce * dt;
      else newFwd = Math.max(-110, newFwd - 180 * dt);
    }

    // Natural drag & off-track resistance
    const drag = (0.38 + dustPenalty * 1.45) * dt;
    newFwd *= Math.max(0, 1 - drag);
    if (newFwd > topSpd) newFwd += (topSpd - newFwd) * Math.min(1, dt * 4.5);

    // Lateral friction (lower when drifting so tail slides gracefully)
    const baseGrip = (driftHeld ? 3.2 * car.mods.driftControl : 7.8) * car.mods.grip * grooveGripMult * (1 - dustPenalty * 0.55);
    const newLat = lateralVel * Math.exp(-baseGrip * dt);

    car.vx = cosA * newFwd - sinA * newLat;
    car.vy = sinA * newFwd + cosA * newLat;
    car.x += car.vx * dt;
    car.y += car.vy * dt;

    // Soft barrier clamp so cars never escape the world
    if (Math.abs(proj.latDist) > track.halfWidth * 1.65) {
      const sign = Math.sign(proj.latDist);
      const maxD = track.halfWidth * 1.65;
      car.x = proj.sample.x + proj.sample.nx * sign * maxD;
      car.y = proj.sample.y + proj.sample.ny * sign * maxD;
      car.vx *= 0.72;
      car.vy *= 0.72;
    }

    car.speed = Math.hypot(car.vx, car.vy);
    car.kmh = Math.round(car.speed * 0.50);
    if (car.kmh > car.topKmh) car.topKmh = car.kmh;
    car.gear = Math.min(5, Math.max(1, Math.floor(car.kmh / 46) + 1));

    const slip = Math.abs(lateralVel) / Math.max(80, car.speed);
    car.driftAmount = Math.min(1, slip * 2.6 + (driftHeld && Math.abs(car.steerAngle) > 0.25 ? 0.35 : 0));
    car.isDrifting = car.driftAmount > 0.32 && car.speed > 130 && !car.offTrack;

    // CORE HOOK: Lay persistent rubber into the track surface!
    if (!car.offTrack && car.speed > 95) {
      const layStrength = (car.isDrifting ? 0.048 : 0.016) * car.mods.rubberRate * (dt * 60);
      const rearX = car.x - cosA * 12;
      const rearY = car.y - sinA * 12;
      const prevRearX = car.prevX - cosA * 12;
      const prevRearY = car.prevY - sinA * 12;
      window.Targa.Track.depositRubber(
        track, car.segIdx, car.latNorm, layStrength,
        prevRearX, prevRearY, rearX, rearY,
        car.isDrifting ? 10 : 6.5
      );
    }

    // Telemetry sampling
    car.grooveSamples++;
    car.grooveSum += car.grooveFactor;

    // Apex Clip detection (near named corner apex at speed on inside half)
    if (car.driver.isPlayer && car.speed > 160 && !car.offTrack) {
      for (const az of track.apexZones) {
        const dSeg = Math.abs(car.segIdx - az.segIdx);
        if (dSeg <= 4 && car.lastApexSeg !== az.segIdx) {
          const onInside = Math.sign(car.latNorm) === az.side || Math.abs(car.latNorm) < 0.45;
          if (onInside) {
            car.lastApexSeg = az.segIdx;
            car.apexClips++;
            car.overdriveCharge = Math.min(1, car.overdriveCharge + 0.18);
            if (car.mods.apexBoost > 0) {
              car.vx *= 1.07;
              car.vy *= 1.07;
            }
            window.Targa.Audio.playApexClip();
            if (fx) {
              const pct = Math.round(car.grooveFactor * 22);
              const label = pct >= 6
                ? `GROOVE APEX! +${pct}% GRIP`
                : `APEX CLIP · ${az.name.toUpperCase()}`;
              fx.addCallout(car.x, car.y - 28, label, '#1E1B18', 1.05);
            }
            if (onEvent) onEvent('apex', az.name);
          }
        }
      }
    }

    // Particles
    if (fx) {
      if (car.isDrifting && Math.random() < 0.72) {
        const rx = car.x - cosA * 13 + (Math.random() - 0.5) * 8;
        const ry = car.y - sinA * 13 + (Math.random() - 0.5) * 8;
        fx.addSmoke(rx, ry, -car.vx * 0.12, -car.vy * 0.12, car.grooveFactor > 0.4 ? '#383632' : '#EFE8DA');
      } else if (car.offTrack && car.speed > 75 && Math.random() < 0.85) {
        const rx = car.x - cosA * 12;
        const ry = car.y - sinA * 12;
        fx.addDust(rx, ry, track.circuit.theme.dust);
      }
      if (car.overdriveTimer > 0 && Math.random() < 0.9) {
        fx.addFlame(car.x - cosA * 16, car.y - sinA * 16, -cosA * 70, -sinA * 70);
      }
    }

    // Lap & progress tracking
    const N = track.N;
    if (car.segIdx > car.maxSegReached && car.segIdx - car.maxSegReached < N * 0.45) {
      car.maxSegReached = car.segIdx;
    }
    // Crossed finish line (from high segment > 0.82*N to low segment < 0.18*N)
    if (prevSeg > N * 0.82 && car.segIdx < N * 0.18 && car.maxSegReached > N * 0.65) {
      const lapTime = raceTime - car.lapStartTime;
      car.lapTimes.push(lapTime);
      if (lapTime < car.bestLap) car.bestLap = lapTime;
      car.lapStartTime = raceTime;
      car.maxSegReached = car.segIdx;
      car.lastApexSeg = -1;

      if (car.lap >= track.circuit.laps) {
        if (!car.finished) {
          car.finished = true;
          car.finishTime = raceTime;
          if (onEvent) onEvent('finish', car);
        }
      } else {
        car.lap++;
        if (onEvent) onEvent('lap', car);
      }
    }

    const lapFrac = car.segIdx / N;
    // Handle starting grid behind line cleanly
    const adjustedFrac = (car.lap === 1 && car.maxSegReached < N * 0.2 && car.segIdx > N * 0.8)
      ? lapFrac - 1
      : lapFrac;
    car.progress = (car.finished ? track.circuit.laps + 1 : car.lap - 1) + adjustedFrac;
  }

  function resolveCollisions(cars, fx) {
    const minDist = 22;
    for (let i = 0; i < cars.length; i++) {
      for (let j = i + 1; j < cars.length; j++) {
        const a = cars[i];
        const b = cars[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.01 && d < minDist) {
          const nx = dx / d;
          const ny = dy / d;
          const push = (minDist - d) * 0.55;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const sep = rvx * nx + rvy * ny;
          if (sep < 0) {
            const imp = -sep * 0.55;
            a.vx -= nx * imp;
            a.vy -= ny * imp;
            b.vx += nx * imp;
            b.vy += ny * imp;
            if ((a.driver.isPlayer || b.driver.isPlayer) && a.bumpCooldown <= 0) {
              a.bumpCooldown = 0.25;
              window.Targa.Audio.playBump();
              if (fx) fx.addSparks((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
            }
          }
        }
      }
    }
  }

  return { createCar, updateCar, resolveCollisions, MAX_WORLD_SPEED };
})();
