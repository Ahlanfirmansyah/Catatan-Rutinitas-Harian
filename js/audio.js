/* Efek suara menggunakan Web Audio API (tanpa file mp3 eksternal) */
let audioCtx = null;

function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, delay, duration, type = 'sine', volume = 0.12, slideTo = null) {
  if (!state.soundEnabled) return;
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playCheckSound() {
  playTone(880, 0, 0.14, 'sine', 0.13);
  playTone(1318.5, 0.055, 0.28, 'triangle', 0.12);
}

function playUncheckSound() {
  playTone(390, 0, 0.1, 'sine', 0.07, 270);
}

function playBuySound() {
  playTone(659.25, 0, 0.1, 'triangle', 0.11);
  playTone(987.77, 0.07, 0.12, 'triangle', 0.11);
  playTone(1318.5, 0.14, 0.22, 'sine', 0.11);
}

function playFanfareSound() {
  [
    [523.25, 0.00, 0.14],
    [659.25, 0.10, 0.14],
    [783.99, 0.20, 0.14],
    [1046.5, 0.30, 0.42],
  ].forEach(([f, t, d]) => playTone(f, t, d, 'triangle', 0.11));
}

function playErrorSound() {
  playTone(210, 0, 0.12, 'sawtooth', 0.04, 155);
}

function toggleSound() {
  state.soundEnabled = !state.soundEnabled;
  saveState();
  renderSoundButton();
  if (state.soundEnabled) playCheckSound();
  showToast(state.soundEnabled ? 'Suara aktif.' : 'Suara dimatikan.');
}
