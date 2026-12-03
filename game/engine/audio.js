/* TARGA SOLARE '66 — Web Audio API Vintage Inline-6 Engine, Tire Screech & Flag Synth */
window.Targa = window.Targa || {};

window.Targa.Audio = (function () {
  let ctx = null;
  let master = null;
  let engineOsc1 = null;
  let engineOsc2 = null;
  let engineGain = null;
  let screechNoise = null;
  let screechFilter = null;
  let screechGain = null;
  let windGain = null;
  let muted = false;
  let started = false;

  function unlock() {
    if (started) {
      if (ctx && ctx.state === 'suspended') ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.28;
      master.connect(ctx.destination);

      // Dual-oscillator 1966 inline-6 engine purr
      engineOsc1 = ctx.createOscillator();
      engineOsc2 = ctx.createOscillator();
      engineOsc1.type = 'sawtooth';
      engineOsc2.type = 'triangle';
      engineOsc1.frequency.value = 68;
      engineOsc2.frequency.value = 136;

      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 460;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;

      engineOsc1.connect(engineFilter);
      engineOsc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(master);

      engineOsc1.start();
      engineOsc2.start();

      // Noise buffer for tire screech & slipstream wind
      const bufSize = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

      screechNoise = ctx.createBufferSource();
      screechNoise.buffer = buf;
      screechNoise.loop = true;

      screechFilter = ctx.createBiquadFilter();
      screechFilter.type = 'bandpass';
      screechFilter.frequency.value = 1350;
      screechFilter.Q.value = 5.5;

      screechGain = ctx.createGain();
      screechGain.gain.value = 0.0;

      screechNoise.connect(screechFilter);
      screechFilter.connect(screechGain);
      screechGain.connect(master);
      screechNoise.start();

      // Wind slipstream whoosh
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = buf;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 520;
      windFilter.Q.value = 1.4;
      windGain = ctx.createGain();
      windGain.gain.value = 0.0;
      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      windSrc.start();

      started = true;
    } catch (err) {
      // Audio unavailable in headless environments
    }
  }

  function updateEngine(speedRatio, driftAmt, draftAmt, active) {
    if (!started || !ctx || muted) return;
    const now = ctx.currentTime;
    if (!active) {
      engineGain.gain.setTargetAtTime(0, now, 0.08);
      screechGain.gain.setTargetAtTime(0, now, 0.08);
      windGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const baseFreq = 58 + speedRatio * 158;
    engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
    engineOsc2.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.04);
    engineGain.gain.setTargetAtTime(0.14 + speedRatio * 0.12, now, 0.05);

    const screech = Math.max(0, Math.min(1, driftAmt)) * 0.14;
    screechGain.gain.setTargetAtTime(screech, now, 0.04);
    screechFilter.frequency.setTargetAtTime(1150 + speedRatio * 550, now, 0.05);

    const wind = Math.max(0, Math.min(1, draftAmt)) * 0.18;
    windGain.gain.setTargetAtTime(wind, now, 0.06);
  }

  function playTone(freq, dur, type = 'triangle', vol = 0.22, slideTo = null) {
    if (!started || !ctx || muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playApexClip() {
    playTone(587.33, 0.09, 'triangle', 0.24, 880);
    setTimeout(() => playTone(880, 0.14, 'sine', 0.22, 1174.66), 55);
  }

  function playCountdown(finalGo) {
    if (finalGo) {
      playTone(880, 0.28, 'sawtooth', 0.22, 1046.5);
    } else {
      playTone(440, 0.14, 'triangle', 0.20);
    }
  }

  function playLapFanfare(finalLap) {
    const notes = finalLap ? [523.25, 659.25, 783.99, 1046.5] : [523.25, 659.25, 783.99];
    notes.forEach((n, i) => setTimeout(() => playTone(n, 0.16, 'triangle', 0.22), i * 85));
  }

  function playOverdrive() {
    playTone(260, 0.26, 'sawtooth', 0.18, 620);
  }

  function playBump() {
    playTone(110, 0.11, 'square', 0.22, 48);
  }

  function toggleMute() {
    muted = !muted;
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.28, ctx.currentTime, 0.03);
    return muted;
  }

  function isMuted() { return muted; }

  return {
    unlock, updateEngine, playApexClip, playCountdown,
    playLapFanfare, playOverdrive, playBump, toggleMute, isMuted
  };
})();
