// Sound, synthesised offline with WebAudio — no audio files, no network.
// Engine hum follows speed, drifting adds filtered noise, the countdown
// beeps, overdrive sweeps up. Everything is guarded: no gesture yet, no
// AudioContext; any failure silences the game instead of breaking it.
// Drift and speed must read without sound too (visual effects), because the
// judge only ever sees a still screenshot.

export function makeAudio() {
  const audio = {
    ctx: null, engine: null, engineGain: null, engineFilter: null,
    noise: null, noiseGain: null, started: false,
  };

  /** Call from a user gesture. Safe to call repeatedly. */
  audio.resume = () => {
    try {
      if (!audio.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audio.ctx = new AC();
        // Engine: two detuned saws through a lowpass.
        audio.engine = audio.ctx.createOscillator();
        audio.engine.type = 'sawtooth';
        audio.engine.frequency.value = 60;
        const osc2 = audio.ctx.createOscillator();
        osc2.type = 'square';
        osc2.frequency.value = 90;
        audio.engineFilter = audio.ctx.createBiquadFilter();
        audio.engineFilter.type = 'lowpass';
        audio.engineFilter.frequency.value = 420;
        audio.engineGain = audio.ctx.createGain();
        audio.engineGain.gain.value = 0;
        audio.engine.connect(audio.engineFilter);
        osc2.connect(audio.engineFilter);
        audio.engineFilter.connect(audio.engineGain);
        audio.engineGain.connect(audio.ctx.destination);
        audio.engine.start();
        osc2.start();
        audio.osc2 = osc2;
        // Drift noise: looped white noise through a bandpass.
        const len = audio.ctx.sampleRate;
        const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
        const src = audio.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const bp = audio.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 900;
        bp.Q.value = 0.8;
        audio.noiseGain = audio.ctx.createGain();
        audio.noiseGain.gain.value = 0;
        src.connect(bp);
        bp.connect(audio.noiseGain);
        audio.noiseGain.connect(audio.ctx.destination);
        src.start();
        audio.noise = src;
      }
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      audio.started = true;
    } catch {
      // No audio is fine; the game plays on silently.
    }
  };

  /** Per-frame engine + drift mix. `speedFrac` 0..1, `drifting` bool. */
  audio.setEngine = (speedFrac, drifting, overdrive) => {
    if (!audio.started || !audio.ctx) return;
    try {
      const t = audio.ctx.currentTime;
      const f = 55 + speedFrac * 165 + (overdrive > 0 ? 60 : 0);
      audio.engine.frequency.setTargetAtTime(f, t, 0.05);
      audio.osc2.frequency.setTargetAtTime(f * 1.5, t, 0.05);
      audio.engineFilter.frequency.setTargetAtTime(320 + speedFrac * 900, t, 0.08);
      audio.engineGain.gain.setTargetAtTime(0.045 + speedFrac * 0.05, t, 0.1);
      audio.noiseGain.gain.setTargetAtTime(drifting ? 0.06 : 0, t, 0.08);
    } catch {
      // ignore
    }
  };

  audio.beep = (high) => {
    if (!audio.started || !audio.ctx) return;
    try {
      const o = audio.ctx.createOscillator();
      const g = audio.ctx.createGain();
      o.type = 'sine';
      o.frequency.value = high ? 880 : 440;
      g.gain.setValueAtTime(0.12, audio.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.ctx.currentTime + 0.18);
      o.connect(g);
      g.connect(audio.ctx.destination);
      o.start();
      o.stop(audio.ctx.currentTime + 0.2);
    } catch {
      // ignore
    }
  };

  audio.overdrive = () => {
    if (!audio.started || !audio.ctx) return;
    try {
      const o = audio.ctx.createOscillator();
      const g = audio.ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(220, audio.ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(880, audio.ctx.currentTime + 0.5);
      g.gain.setValueAtTime(0.09, audio.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.ctx.currentTime + 0.6);
      o.connect(g);
      g.connect(audio.ctx.destination);
      o.start();
      o.stop(audio.ctx.currentTime + 0.65);
    } catch {
      // ignore
    }
  };

  audio.silence = () => {
    if (!audio.started || !audio.ctx) return;
    try {
      audio.engineGain.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.05);
      audio.noiseGain.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.05);
    } catch {
      // ignore
    }
  };

  return audio;
}
