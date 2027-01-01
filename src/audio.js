let audioCtx = null;
let soundOn = true;
let musicOn = true;
let musicTimer = null;
let musicStep = 0;

// Soothing Eastern Pentatonic Scale (D4, E4, G4, A4, C5, D5, E5, G5)
const PENTA_NOTES = [293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
const MELODY_PATTERN = [0, 3, 2, 5, 4, 3, 1, 2, 0, 4, 6, 5, 3, 2, 1, 0];

export function isSoundOn() {
  return soundOn;
}

export function isMusicOn() {
  return musicOn;
}

export function toggleSound() {
  soundOn = !soundOn;
  if (!soundOn) stopAmbientMusic();
  else if (musicOn) startAmbientMusic();
  return soundOn;
}

export function toggleMusic() {
  musicOn = !musicOn;
  if (musicOn && soundOn) {
    ensureAudio();
    startAmbientMusic();
  } else {
    stopAmbientMusic();
  }
  return musicOn;
}

function playPluckNote(freq, vol = 0.028, dur = 1.65) {
  if (!audioCtx || !soundOn || !musicOn || audioCtx.state !== 'running') return;
  try {
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    const filt = audioCtx.createBiquadFilter();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(1100, t);
    filt.frequency.exponentialRampToValueAtTime(320, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(filt).connect(g).connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  } catch (_) {}
}

export function startAmbientMusic() {
  if (musicTimer || !musicOn || !soundOn) return;
  musicTimer = setInterval(() => {
    if (!audioCtx || audioCtx.state !== 'running' || !soundOn || !musicOn) return;
    if (document.hidden) return;
    const idx = MELODY_PATTERN[musicStep % MELODY_PATTERN.length];
    const freq = PENTA_NOTES[idx];
    playPluckNote(freq, 0.026, 1.8);
    // Occasional warm low drone note on phrase boundaries
    if (musicStep % 4 === 0) {
      playPluckNote(freq * 0.5, 0.018, 2.8);
    }
    musicStep++;
  }, 1150);
}

export function stopAmbientMusic() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

export function ensureAudio() {
  try {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    if (musicOn && soundOn) startAmbientMusic();
  } catch (_) {}
}

export function sfx(type, realm = 0) {
  if (!soundOn || !audioCtx) return;
  const t = audioCtx.currentTime;
  try {
    if (type === 'slash') {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520 + realm * 65, t);
      osc.frequency.exponentialRampToValueAtTime(120, t + 0.13);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    } else if (type === 'hit') {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(170, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.09);
      g.gain.setValueAtTime(0.13, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    } else if (type === 'qi') {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      const f = 440 + Math.random() * 240;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 1.4, t + 0.12);
      g.gain.setValueAtTime(0.04, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    } else if (type === 'break') {
      [261.6, 329.6, 392, 523.25, 659.25].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t + i * 0.06);
        g.gain.setValueAtTime(0.09, t + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.52);
        osc.connect(g).connect(audioCtx.destination);
        osc.start(t + i * 0.06);
        osc.stop(t + i * 0.06 + 0.55);
      });
    } else if (type === 'thunder') {
      const buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * 0.32), audioCtx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.8);
      }
      const src = audioCtx.createBufferSource();
      src.buffer = buf;
      const filt = audioCtx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 360;
      const g = audioCtx.createGain();
      g.gain.value = 0.22;
      src.connect(filt).connect(g).connect(audioCtx.destination);
      src.start(t);
    } else if (type === 'coin') {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987, t);
      osc.frequency.setValueAtTime(1318, t + 0.055);
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.23);
    } else if (type === 'regress') {
      [660, 520, 390, 290, 440, 880].forEach((freq, i) => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t + i * 0.07);
        g.gain.setValueAtTime(0.07, t + i * 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.32);
        osc.connect(g).connect(audioCtx.destination);
        osc.start(t + i * 0.07);
        osc.stop(t + i * 0.07 + 0.35);
      });
    }
  } catch (_) {}
}
