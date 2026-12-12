// audio.js — every sound is synthesised with WebAudio: no audio files at all.
// Steps tap, hedges thunk, the key chimes, thorns hiss and the gate arpeggiates.
let ctx = null, muted = false;
export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }
function ensure() {
  if (muted) return null;
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noise(dur, gain = 0.08, delay = 0) {
  const ac = ensure(); if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 12345;
  for (let i = 0; i < data.length; i++) { seed = (seed * 1103515245 + 12345) & 0x7fffffff; data[i] = (seed / 0x40000000 - 1) * (1 - i / data.length); }
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 2400;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination); src.start(t0);
}
export const sfx = {
  step() { tone(180, 0.05, 'triangle', 0.035, 120); },
  bump() { tone(85, 0.12, 'sine', 0.16, 55); noise(0.07, 0.05); },
  locked() { tone(140, 0.1, 'square', 0.05); tone(110, 0.14, 'square', 0.05, null, 0.09); },
  key() { tone(1318, 0.16, 'sine', 0.12); tone(1760, 0.24, 'sine', 0.12, null, 0.1); },
  unlock() { tone(392, 0.14, 'triangle', 0.12); tone(587, 0.2, 'triangle', 0.12, null, 0.12); noise(0.18, 0.04, 0.05); },
  cut() { noise(0.12, 0.14); tone(880, 0.08, 'square', 0.04, 440, 0.03); },
  thorn() { noise(0.22, 0.13); tone(620, 0.2, 'sawtooth', 0.06, 210); },
  'hedge-open'() { noise(0.4, 0.06); tone(220, 0.4, 'triangle', 0.05, 330); },
  'hedge-close'() { noise(0.4, 0.06); tone(330, 0.4, 'triangle', 0.05, 196); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.34, 'triangle', 0.13, null, i * 0.11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.11, null, i * 0.16)); },
};
export function playEvent(type) { if (sfx[type]) sfx[type](); }
