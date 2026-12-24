// soundSynth.js — all audio synthesized with WebAudio: birds/wind ambience, chimes, engine.
let ctx = null, master = null, engineOsc = null, engineGain = null, muted = false, birdTimer = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  // wind: filtered noise, slowly breathing
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
  const wind = ctx.createBufferSource(); wind.buffer = buffer; wind.loop = true;
  const windFilter = ctx.createBiquadFilter(); windFilter.type = 'lowpass'; windFilter.frequency.value = 420;
  const windGain = ctx.createGain(); windGain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(windGain.gain);
  wind.connect(windFilter); windFilter.connect(windGain); windGain.connect(master);
  wind.start(); lfo.start();
  // engine hum (gain driven by speed)
  engineOsc = ctx.createOscillator(); engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 55;
  const engineFilter = ctx.createBiquadFilter(); engineFilter.type = 'lowpass'; engineFilter.frequency.value = 320;
  engineGain = ctx.createGain(); engineGain.gain.value = 0;
  engineOsc.connect(engineFilter); engineFilter.connect(engineGain); engineGain.connect(master);
  engineOsc.start();
}
export function setMuted(value) { muted = value; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
export const isMuted = () => muted;
function tone(freq, t0, dur, type = 'sine', vol = 0.16, slideTo = null) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}
export function playPickup() { if (!ctx) return; const t = ctx.currentTime; tone(660, t, 0.16, 'triangle', 0.16); tone(880, t + 0.09, 0.22, 'triangle', 0.16); }
export function playDelivery() {
  if (!ctx) return; const t = ctx.currentTime;
  [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.11, 0.34, 'triangle', 0.17));
}
export function playShard() { if (!ctx) return; const t = ctx.currentTime; tone(1320, t, 0.2, 'sine', 0.13, 1760); }
export function playDiscover() {
  if (!ctx) return; const t = ctx.currentTime;
  tone(392, t, 0.5, 'triangle', 0.15); tone(587, t + 0.14, 0.6, 'triangle', 0.15); tone(784, t + 0.28, 0.8, 'sine', 0.12);
}
export function playTalk() { if (!ctx) return; const t = ctx.currentTime; tone(440, t, 0.09, 'square', 0.045); tone(554, t + 0.08, 0.11, 'square', 0.045); }
export function playStep(onRoad) {
  if (!ctx || muted) return; const t = ctx.currentTime;
  tone(onRoad ? 130 : 95, t, 0.07, 'sine', 0.05, 60);
}
export function playMount() { if (!ctx) return; const t = ctx.currentTime; tone(220, t, 0.22, 'sawtooth', 0.06, 330); }
export function updateEngine(speedRatio, riding) {
  if (!ctx || !engineGain) return;
  const target = riding ? 0.028 + speedRatio * 0.075 : 0;
  engineGain.gain.setTargetAtTime(muted ? 0 : target, ctx.currentTime, 0.09);
  engineOsc.frequency.setTargetAtTime(52 + speedRatio * 105, ctx.currentTime, 0.09);
}
// Occasional two-note bird chirps in daytime.
export function updateAmbience(dt, darkness) {
  if (!ctx || muted || darkness > 0.3) return;
  birdTimer -= dt;
  if (birdTimer <= 0) {
    birdTimer = 2.5 + Math.random() * 5;
    const t = ctx.currentTime, base = 2100 + Math.random() * 900;
    tone(base, t, 0.11, 'sine', 0.035, base * 1.25);
    tone(base * 1.12, t + 0.15, 0.13, 'sine', 0.032, base * 0.92);
  }
}
