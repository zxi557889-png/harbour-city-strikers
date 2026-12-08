// main.js — boot and the game loop. Fixed-step simulation (60 Hz) with a
// render every animation frame, so play feels the same on any display.
// Exposes window.__soccer for scripted playtests: phase, score, clock,
// ball, controlled player, and the live positions of both teams.

import { VIEW } from './config.js';
import { createInput } from './input.js';
import { createMatch, matchView, startMatch, stepMatch } from './match.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import { unlockAudio } from './audio.js';
import { mulberry32 } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 20261207);
const match = createMatch(mulberry32(seed));
const input = createInput(canvas);
applyShot(match, params);

// The title screen is the entry point; a shot can start the match itself.
const status = document.getElementById('status');
let lastStatus = '';
function announce() {
  const view = matchView(match);
  const text = view.phase === 'play'
    ? `Harbour City ${view.score.home}, Ember Town ${view.score.away}, ${view.clockText} left.`
    : view.phase;
  if (text !== lastStatus) {
    status.textContent = text;
    lastStatus = text;
  }
}

// A debug handle for playtests (and nothing else): read-only state.
window.__soccer = {
  match,
  input,
  get phase() { return match.phase; },
  get score() { return { ...match.score }; },
  get clock() { return match.clock; },
  get ball() {
    return { x: match.ball.x, y: match.ball.y, z: match.ball.z, owner: match.ball.owner ? match.ball.owner.name : null };
  },
  get controlled() {
    const p = match.controlled;
    return p ? { name: p.name, x: p.x, y: p.y, stamina: p.stamina } : null;
  },
  get players() {
    return match.players.map((p) => ({ team: p.team, name: p.name, x: p.x, y: p.y }));
  },
  start: () => startMatch(match),
};

// First gesture unlocks the sound; the game needs no click to start the loop.
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;
  while (acc >= STEP) {
    stepMatch(match, input, STEP);
    acc -= STEP;
  }
  render(ctx, match, matchView(match), now / 1000);
  announce();
}

requestAnimationFrame(frame);
