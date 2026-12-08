// audio.js — every sound is synthesised with WebAudio: no audio files, no
// network. Kick thump, referee whistle, goal cheer (crowd noise swell) and
// UI clicks. The context is created lazily on the first user gesture, so the
// page never complains about autoplay.

let ctx = null;
let master = null;
let murmur = null;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

// Call from any pointer/key gesture so later sounds are allowed to play.
export function unlockAudio() {
  const c = ensureContext();
  if (c && c.state === 'suspended') c.resume();
  startMurmur();
}

// A very quiet looping crowd murmur under play, built from filtered noise.
function startMurmur() {
  if (!ctx || murmur) return;
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 420;
  filter.Q.value = 0.6;
  const gain = ctx.createGain();
  gain.gain.value = 0.018;
  src.connect(filter).connect(gain).connect(master);
  src.start();
  murmur = src;
}

// A short low thump: a kicked ball, a post clang's body, a trapped pass.
export function playKick(strength = 1) {
  const c = ensureContext();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(48, t + 0.12);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.55 * strength, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + 0.18);
}

// The referee's whistle: two piercing tones with a little vibrato.
export function playWhistle(blasts = 1) {
  const c = ensureContext();
  if (!c) return;
  for (let b = 0; b < blasts; b++) {
    const t0 = c.currentTime + b * 0.55;
    const osc = c.createOscillator();
    osc.type = 'square';
    osc.frequency.value = 2350;
    const lfo = c.createOscillator();
    lfo.frequency.value = 32;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 90;
    lfo.connect(lfoGain).connect(osc.frequency);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.03);
    gain.gain.setValueAtTime(0.12, t0 + 0.32);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
    osc.connect(gain).connect(master);
    osc.start(t0);
    lfo.start(t0);
    osc.stop(t0 + 0.5);
    lfo.stop(t0 + 0.5);
  }
}

// A goal cheer: crowd noise swelling up, then a happy two-note horn.
export function playCheer() {
  const c = ensureContext();
  if (!c) return;
  const t = c.currentTime;
  const len = Math.floor(c.sampleRate * 2.2);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 1.5;
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.4;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.5, t + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 2.1);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
  // A little air-horn on top: two notes, C then G.
  [523, 784].forEach((freq, i) => {
    const t0 = t + 0.15 + i * 0.28;
    const osc = c.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.07, t0 + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + 0.35);
  });
}

// A soft UI click for buttons and menu moves.
export function playClick() {
  const c = ensureContext();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = 880;
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.12, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + 0.08);
}
