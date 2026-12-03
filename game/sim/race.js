/* TARGA SOLARE '66 — Race Session, Telemetry Recorder & Championship Progression */
window.Targa = window.Targa || {};

window.Targa.Race = (function () {
  function createChampionship() {
    return {
      mode: 'championship', // 'championship' | 'single' | 'timeattack'
      roundIndex: 0,
      totalPoints: 0,
      upgrades: [],
      liveryIndex: 0,
      completedCircuits: {},
      bestLaps: loadRecords(),
      standings: window.Targa.DRIVERS.map((d) => ({ id: d.id, name: d.name, number: d.number, color: d.color, pts: 0 }))
    };
  }

  function loadRecords() {
    try {
      return JSON.parse(localStorage.getItem('targa_solare_records_v1') || '{}');
    } catch (e) {
      return {};
    }
  }

  function saveRecords(records) {
    try {
      localStorage.setItem('targa_solare_records_v1', JSON.stringify(records));
    } catch (e) {}
  }

  function createSession(circuit, champ) {
    const track = window.Targa.Track.build(circuit);
    window.Targa.Track.seedInitialRubber(track, 0.20);

    const livery = window.Targa.PLAYER_LIVERIES[champ.liveryIndex || 0];
    const drivers = champ.mode === 'timeattack'
      ? [window.Targa.DRIVERS[0]]
      : window.Targa.DRIVERS;

    // Player starts P5 in Championship/Single for thrilling overtakes, P1 in Time Attack
    const ordered = drivers.slice();
    if (ordered.length > 4) {
      const p = ordered.shift();
      ordered.splice(4, 0, p);
    }

    const cars = ordered.map((d, idx) => {
      const drv = d.isPlayer
        ? { ...d, color: livery.color, stripe: livery.stripe, number: livery.num }
        : d;
      return window.Targa.Physics.createCar(drv, track, idx, champ.upgrades);
    });

    const playerCar = cars.find((c) => c.driver.isPlayer);

    return {
      circuit,
      track,
      cars,
      playerCar,
      state: 'countdown', // 'countdown' | 'racing' | 'finished'
      countdownTimer: 2.4,
      lastCountDigit: 3,
      raceTime: 0,
      hitStop: 0,
      shake: 0,
      telemetry: {
        paceSamples: [], // sampled every 0.5s: { t, kmh, groove, pos }
        sampleTimer: 0,
        keyMoments: []
      },
      finishBannerTimer: 0,
      results: null
    };
  }

  function update(session, controls, dt, fx, champ) {
    if (session.hitStop > 0) {
      session.hitStop -= dt;
      return;
    }
    if (session.shake > 0) session.shake = Math.max(0, session.shake - dt * 24);

    if (session.state === 'countdown') {
      session.countdownTimer -= dt;
      const digit = Math.ceil(session.countdownTimer);
      if (digit < session.lastCountDigit && digit > 0) {
        session.lastCountDigit = digit;
        window.Targa.Audio.playCountdown(false);
      }
      if (session.countdownTimer <= 0) {
        session.state = 'racing';
        window.Targa.Audio.playCountdown(true);
        if (fx) fx.addCallout(session.playerCar.x, session.playerCar.y - 32, 'LIGHTS OUT · GO!', '#D63B2F', 1.25);
      }
      window.Targa.Audio.updateEngine(0.15 + controls.accel * 0.25, 0, 0, true);
      return;
    }

    if (session.state === 'racing') {
      session.raceTime += dt;
      const diffScale = 0.94 + session.circuit.difficulty * 0.025;

      for (const car of session.cars) {
        const ctrl = car.driver.isPlayer && !car.finished
          ? controls
          : window.Targa.AI.getControls(car, session.track, session.cars, dt, diffScale);

        window.Targa.Physics.updateCar(car, ctrl, session.track, session.cars, dt, session.raceTime, fx, (type, payload) => {
          if (type === 'lap' && payload.driver.isPlayer) {
            const isFinal = payload.lap === session.circuit.laps;
            window.Targa.Audio.playLapFanfare(isFinal);
            if (fx) {
              fx.addCallout(
                payload.x, payload.y - 34,
                isFinal ? 'FINAL LAP · RUBBER HOT!' : `LAP ${payload.lap}/${session.circuit.laps}`,
                isFinal ? '#D63B2F' : '#1E1B18',
                1.25
              );
            }
            session.telemetry.keyMoments.push(`Lap ${payload.lap - 1} clocked in ${formatTime(payload.lapTimes[payload.lapTimes.length - 1])}`);
          } else if (type === 'finish' && payload.driver.isPlayer) {
            finishRace(session, champ, fx);
          } else if (type === 'apex') {
            session.shake = Math.max(session.shake, 3.2);
          }
        });
      }

      window.Targa.Physics.resolveCollisions(session.cars, fx);

      // Compute rankings & overtakes
      const ranked = getRanked(session.cars);
      ranked.forEach((c, i) => {
        const rank = i + 1;
        if (c.driver.isPlayer && rank < c.lastRank && session.raceTime > 2.5) {
          c.overtakes++;
          if (fx) fx.addCallout(c.x, c.y - 30, `OVERTAKE · P${rank}!`, '#2E7D6B', 1.05);
          session.telemetry.keyMoments.push(`Overtake for P${rank} at ${formatTime(session.raceTime)}`);
        }
        c.lastRank = rank;
      });

      // Audio update for player
      const p = session.playerCar;
      window.Targa.Audio.updateEngine(
        Math.min(1, p.kmh / 245),
        p.isDrifting ? p.driftAmount : 0,
        p.draftStrength,
        true
      );

      // Record telemetry every 0.6s
      session.telemetry.sampleTimer += dt;
      if (session.telemetry.sampleTimer >= 0.6) {
        session.telemetry.sampleTimer = 0;
        session.telemetry.paceSamples.push({
          t: session.raceTime,
          kmh: p.kmh,
          groove: p.grooveFactor,
          pos: p.lastRank
        });
      }
    } else if (session.state === 'finished') {
      session.finishBannerTimer += dt;
      // Coast cars softly under AI after checkered flag
      for (const car of session.cars) {
        const ctrl = window.Targa.AI.getControls(car, session.track, session.cars, dt, 0.72);
        window.Targa.Physics.updateCar(car, ctrl, session.track, session.cars, dt, session.raceTime, fx, null);
      }
      window.Targa.Audio.updateEngine(0.2, 0, 0, false);
    }
  }

  function finishRace(session, champ, fx) {
    session.state = 'finished';
    session.finishBannerTimer = 0;
    window.Targa.Audio.playLapFanfare(true);
    if (fx) fx.addCallout(session.playerCar.x, session.playerCar.y - 36, 'CHECKERED FLAG!', '#D63B2F', 1.4);

    const ranked = getRanked(session.cars);
    const pIdx = ranked.findIndex((c) => c.driver.isPlayer);
    const pos = pIdx + 1;
    const p = session.playerCar;

    // Estimate finish times for AI cars still on track
    const classification = ranked.map((c, idx) => {
      let t = c.finishTime;
      if (!c.finished) {
        const remLaps = Math.max(0.02, session.circuit.laps - c.progress);
        t = session.raceTime + remLaps * (session.circuit.parTime / session.circuit.laps);
      }
      return {
        pos: idx + 1,
        driver: c.driver,
        time: t,
        bestLap: isFinite(c.bestLap) ? c.bestLap : t / session.circuit.laps,
        groovePct: Math.round((c.grooveSum / Math.max(1, c.grooveSamples)) * 100),
        isPlayer: !!c.driver.isPlayer
      };
    });

    const groovePct = Math.round((p.grooveSum / Math.max(1, p.grooveSamples)) * 100);
    const grade = computeGrade(pos, groovePct, p.apexClips, session.raceTime, session.circuit.parTime);
    const ptsTable = [12, 9, 7, 5, 4, 3, 2, 1];
    const ptsEarned = ptsTable[Math.min(ptsTable.length - 1, pos - 1)];

    // Update championship records
    if (champ) {
      champ.totalPoints += ptsEarned;
      champ.completedCircuits[session.circuit.id] = { pos, grade, time: session.raceTime };
      const prevBest = champ.bestLaps[session.circuit.id];
      if (!prevBest || p.bestLap < prevBest) {
        champ.bestLaps[session.circuit.id] = p.bestLap;
        saveRecords(champ.bestLaps);
      }
      classification.forEach((row, i) => {
        const st = champ.standings.find((s) => s.id === row.driver.id);
        if (st) st.pts += ptsTable[Math.min(ptsTable.length - 1, i)];
      });
      champ.standings.sort((a, b) => b.pts - a.pts);
    }

    // Build steward's diagnostic note
    let diagnostic = '';
    if (pos === 1 && groovePct >= 30) {
      diagnostic = `Masterful rubber-groove pace (${groovePct}% efficiency) with ${p.apexClips} clean apex clips and ${p.topKmh} KM/H peak speed.`;
    } else if (pos <= 3) {
      diagnostic = `Podium finish! Laying thicker rubber on Lap 1 corners will unlock +15% exit traction on Lap 3 for P1.`;
    } else {
      diagnostic = `Lost time off the darkened groove (${groovePct}% efficiency). Tuck into rival slipstreams on the main straight before corners.`;
    }

    session.results = {
      pos,
      grade,
      ptsEarned,
      totalTime: session.raceTime,
      bestLap: isFinite(p.bestLap) ? p.bestLap : session.raceTime / session.circuit.laps,
      topKmh: p.topKmh,
      groovePct,
      apexClips: p.apexClips,
      overtakes: p.overtakes,
      classification,
      diagnostic,
      paceSamples: session.telemetry.paceSamples
    };
  }

  function computeGrade(pos, groovePct, apexClips, totalTime, parTime) {
    let score = 0;
    if (pos === 1) score += 52;
    else if (pos === 2) score += 42;
    else if (pos === 3) score += 34;
    else score += Math.max(10, 32 - pos * 4);
    score += Math.min(25, groovePct * 0.6);
    score += Math.min(15, apexClips * 2.5);
    if (totalTime <= parTime * 1.05) score += 12;
    if (score >= 82) return 'S';
    if (score >= 68) return 'A';
    if (score >= 52) return 'B';
    return 'C';
  }

  function getRanked(cars) {
    return cars.slice().sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.progress - a.progress;
    });
  }

  function pickThreeUpgrades(owned) {
    const ownedIds = new Set(owned.map((u) => u.id));
    const pool = window.Targa.UPGRADES.filter((u) => !ownedIds.has(u.id));
    const shuffled = pool.slice().sort(() => Math.random() - 0.5);
    // Try to give 3 different categories for rich decision making
    const picked = [];
    const seenCat = new Set();
    for (const u of shuffled) {
      if (!seenCat.has(u.category)) {
        picked.push(u);
        seenCat.add(u.category);
      }
      if (picked.length === 3) break;
    }
    while (picked.length < 3 && shuffled.length > picked.length) {
      const next = shuffled.find((u) => !picked.includes(u));
      if (next) picked.push(next);
      else break;
    }
    return picked;
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return '0:00.00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    const ms = Math.floor((sec % 1) * 100);
    return `${m}:${String(s).padStart(2, '0')}.${String(ms).padStart(2, '0')}`;
  }

  return { createChampionship, createSession, update, getRanked, pickThreeUpgrades, formatTime };
})();
