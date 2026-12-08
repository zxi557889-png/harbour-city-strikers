// ball.js — the ball: ground position, height above the ground, velocity.
// A shot rises (z velocity), gravity pulls it back; the shadow stays on the
// grass so the eye can read how high it is. Goals, posts and the touchlines
// are decided here, in one place.

import { BALL, PITCH } from './config.js';

export function createBall() {
  return {
    x: PITCH.cx,
    y: PITCH.cy,
    z: 0, // height above the grass, in pixels
    vx: 0,
    vy: 0,
    vz: 0,
    owner: null, // the player dribbling it, or null when loose
    lastTouch: null, // team key of the last player to touch it
    passTarget: null, // the player a pass is travelling to, or null
    shotBy: null, // team key of the last shot, for the keeper to read
    shooterName: '', // who struck the last shot, for the goal banner
    shotAge: 0, // seconds since the last shot was struck
    shield: 0, // seconds a new owner cannot be tackled (stops steal ping-pong)
  };
}

export function resetBall(ball, x, y) {
  ball.x = x;
  ball.y = y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.owner = null;
  ball.lastTouch = null;
  ball.passTarget = null;
  ball.shotBy = null;
  ball.shooterName = '';
  ball.shotAge = 0;
  ball.shield = 0;
}

// Kick the ball along the ground toward (tx, ty) at `speed` px/s.
export function kickGround(ball, tx, ty, speed, team) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = 0;
  ball.owner = null;
  ball.lastTouch = team;
}

// A shot: fast, rising, aimed at a point inside the goal mouth.
export function kickShot(ball, tx, ty, team, shooterName = '') {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * BALL.shotSpeed;
  ball.vy = (dy / len) * BALL.shotSpeed;
  ball.vz = BALL.shotRise;
  ball.owner = null;
  ball.lastTouch = team;
  ball.shotBy = team;
  ball.shooterName = shooterName;
  ball.shotAge = 0;
  ball.passTarget = null;
}

// Step the ball one frame. Returns an event string when something notable
// happens: 'goal-home', 'goal-away', 'post', 'out' (over a touchline), or ''.
export function stepBall(ball, dt) {
  if (ball.owner) {
    // Glued to the carrier's feet, just ahead of them.
    ball.x = ball.owner.x + ball.owner.faceX * 16;
    ball.y = ball.owner.y + ball.owner.faceY * 16;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    if (ball.shield > 0) ball.shield -= dt;
    return '';
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.shield > 0) ball.shield -= dt;
  if (ball.shotBy) ball.shotAge += dt;
  else ball.shotAge = 0;
  const damp = ball.z > 0 ? BALL.airFriction : BALL.friction;
  const f = Math.exp(-damp * dt);
  ball.vx *= f;
  ball.vy *= f;

  // Height: rise, then gravity brings it back to the grass.
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz * dt;
    ball.vz -= BALL.gravity * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }

  const r = BALL.radius;
  const inMouth = Math.abs(ball.y - PITCH.cy) < PITCH.goalHalf - 2;

  // Goal lines: through the mouth and under the bar is a goal.
  if (ball.x < PITCH.left - r) {
    if (inMouth && ball.z < BALL.crossbarZ) return 'goal-away';
    if (inMouth) return 'over-bar';
    return 'out-left';
  }
  if (ball.x > PITCH.right + r) {
    if (inMouth && ball.z < BALL.crossbarZ) return 'goal-home';
    if (inMouth) return 'over-bar';
    return 'out-right';
  }

  // The posts: a low ball clips the upright and bounces back in.
  if (ball.z < BALL.crossbarZ) {
    for (const py of [PITCH.cy - PITCH.goalHalf, PITCH.cy + PITCH.goalHalf]) {
      for (const px of [PITCH.left, PITCH.right]) {
        const dx = ball.x - px;
        const dy = ball.y - py;
        const d = Math.hypot(dx, dy);
        if (d < r + 5 && d > 0.01) {
          const nx = dx / d;
          const ny = dy / d;
          const dot = ball.vx * nx + ball.vy * ny;
          if (dot < 0) {
            ball.vx -= 2 * dot * nx;
            ball.vy -= 2 * dot * ny;
            ball.vx *= BALL.bounce;
            ball.vy *= BALL.bounce;
            ball.x = px + nx * (r + 5);
            ball.y = py + ny * (r + 5);
            return 'post';
          }
        }
      }
    }
  }

  // Touchlines: the ball stops dead and the match restarts it.
  if (ball.y < PITCH.top + r) {
    ball.y = PITCH.top + r;
    ball.vy = Math.abs(ball.vy) * 0.3;
  }
  if (ball.y > PITCH.bottom - r) {
    ball.y = PITCH.bottom - r;
    ball.vy = -Math.abs(ball.vy) * 0.3;
  }
  if (ball.x < PITCH.left + r && !inMouth) {
    ball.x = PITCH.left + r;
    ball.vx = Math.abs(ball.vx) * 0.3;
  }
  if (ball.x > PITCH.right - r && !inMouth) {
    ball.x = PITCH.right - r;
    ball.vx = -Math.abs(ball.vx) * 0.3;
  }
  return '';
}

// How fast the ball is travelling across the grass right now.
export function ballSpeed(ball) {
  return Math.hypot(ball.vx, ball.vy);
}
