// players.js — the footballers: their bodies, stamina, and brains.
// The home team is yours: you steer one player at a time (ringed), the rest
// run on the same AI as the away team. AI shapes a move — pass when pressed,
// shoot when open, press the carrier, hold a shape — instead of chasing.

import { AI, BALL, PITCH, PLAYER, SQUADS, STAMINA, TEAMS } from './config.js';
import { kickGround, kickShot } from './ball.js';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function buildSquad(teamKey) {
  const team = TEAMS[teamKey];
  return SQUADS[teamKey].map((tpl) => {
    const baseX = team.attacks === 1
      ? PITCH.left + tpl.fx * PITCH.width
      : PITCH.right - tpl.fx * PITCH.width;
    const baseY = PITCH.top + tpl.fy * PITCH.height;
    return {
      team: teamKey,
      role: tpl.role,
      num: tpl.num,
      name: tpl.name,
      homeX: baseX,
      homeY: baseY,
      x: baseX,
      y: baseY,
      vx: 0,
      vy: 0,
      faceX: team.attacks,
      faceY: 0,
      stamina: STAMINA.max,
      sprinting: false,
      kickTimer: 0,
      thinkTimer: Math.random() * 0.3,
      targetX: baseX,
      targetY: baseY,
    };
  });
}

export function resetSquadPositions(players, kickoffTeam) {
  for (const p of players) {
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.faceX = TEAMS[p.team].attacks;
    p.faceY = 0;
    p.kickTimer = 0;
    p.targetX = p.homeX;
    p.targetY = p.homeY;
  }
  // The kickoff taker starts on the ball at the centre spot.
  const taker = players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  if (taker) {
    taker.x = PITCH.cx - TEAMS[kickoffTeam].attacks * 14;
    taker.y = PITCH.cy;
  }
}

// Where a team's goal is, and where the goal it attacks is.
export function ownGoalX(teamKey) {
  return TEAMS[teamKey].attacks === 1 ? PITCH.left : PITCH.right;
}
export function attackGoalX(teamKey) {
  return TEAMS[teamKey].attacks === 1 ? PITCH.right : PITCH.left;
}
function attackGoalY() {
  return PITCH.cy;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// The best pass: a teammate ahead of the carrier, open and in a good lane.
// Scores direction, distance and how free the receiver is.
export function pickPassReceiver(carrier, mates, foes) {
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    if (m === carrier) continue;
    const dx = m.x - carrier.x;
    const dy = m.y - carrier.y;
    const d = Math.hypot(dx, dy);
    if (d < 40 || d > 620) continue;
    // Ahead of the carrier's facing counts double; backwards is a last resort.
    const facing = (dx * carrier.faceX + dy * carrier.faceY) / (d || 1);
    let score = facing * 2 + (1 - d / 620);
    // A receiver with a foe on his heels is a worse option.
    let nearestFoe = Infinity;
    for (const f of foes) nearestFoe = Math.min(nearestFoe, dist(m.x, m.y, f.x, f.y));
    score += Math.min(nearestFoe, 220) / 220;
    // Forwards up the pitch beat sideways balls.
    score += (m.x - carrier.x) * TEAMS[carrier.team].attacks * 0.0012;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

// Pass to a receiver, leading them so the ball travels to meet their run.
export function doPass(ball, carrier, receiver) {
  const lead = 0.28;
  const tx = receiver.x + receiver.vx * lead;
  const ty = receiver.y + receiver.vy * lead;
  kickGround(ball, tx, ty, BALL.passSpeed, carrier.team);
  ball.passTarget = receiver;
  carrier.kickTimer = PLAYER.kickCooldownSec;
  carrier.stamina = Math.min(STAMINA.max, carrier.stamina + STAMINA.passRefund);
  return receiver;
}

// Shoot at the far corner of the goal the carrier attacks.
export function doShoot(ball, carrier, rng) {
  const gx = attackGoalX(carrier.team);
  const corner = rng() < 0.5 ? -1 : 1;
  const gy = attackGoalY() + corner * (PITCH.goalHalf - 16);
  kickShot(ball, gx, gy, carrier.team, carrier.name);
  carrier.kickTimer = PLAYER.kickCooldownSec;
}

// Move a player toward (tx, ty) at up to `speed`, with smooth acceleration.
export function moveToward(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 2) {
    p.vx *= 0.8;
    p.vy *= 0.8;
    return;
  }
  const want = Math.min(speed, d * 6);
  const ax = (dx / d) * want - p.vx;
  const ay = (dy / d) * want - p.vy;
  const aLen = Math.hypot(ax, ay);
  const maxA = PLAYER.accel * dt;
  const scale = aLen > maxA ? maxA / aLen : 1;
  p.vx += ax * scale;
  p.vy += ay * scale;
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > speed) {
    p.vx = (p.vx / sp) * speed;
    p.vy = (p.vy / sp) * speed;
  }
  if (sp > 20) {
    p.faceX = p.vx / sp;
    p.faceY = p.vy / sp;
  }
}

// The speed a player can reach right now: sprinting costs stamina, tired
// legs are slow, and a carrier dribbles a touch slower than a free runner.
export function currentSpeed(p, sprinting, hasBall) {
  let speed = PLAYER.baseSpeed;
  if (sprinting && p.stamina > 0) speed = PLAYER.sprintSpeed;
  if (p.stamina < STAMINA.tiredBelow) speed = PLAYER.tiredSpeed;
  if (hasBall) speed *= 0.92;
  return speed;
}

// Spend or recover stamina for one frame.
export function stepStamina(p, sprinting, dt) {
  if (sprinting && p.stamina > 0) {
    p.stamina = Math.max(0, p.stamina - STAMINA.sprintDrain * dt);
  } else {
    p.stamina = Math.min(STAMINA.max, p.stamina + STAMINA.jogRegen * dt);
  }
  p.sprinting = sprinting && p.stamina > 0;
}

// One AI brain tick for a player who is not user-controlled.
export function thinkAI(p, all, ball, rng, dt) {
  p.thinkTimer -= dt;
  if (p.thinkTimer > 0) return;
  p.thinkTimer = 0.12 + rng() * 0.08;

  const mates = all.filter((q) => q.team === p.team);
  const foes = all.filter((q) => q.team !== p.team);
  const carrier = ball.owner;
  const myBall = carrier === p;
  const ourBall = carrier && carrier.team === p.team;
  const attackDir = TEAMS[p.team].attacks;
  const gx = attackGoalX(p.team);

  if (p.role === 'GK') {
    // The keeper shuffles along his line tracking the ball, and comes out
    // to smother a loose ball rolling into his box.
    const lx = ownGoalX(p.team) + (attackDir === 1 ? AI.gkLine : -AI.gkLine);
    let tx = lx;
    let ty = PITCH.cy + clamp((ball.y - PITCH.cy) * 0.42, -PITCH.goalHalf, PITCH.goalHalf);
    if (!carrier && dist(ball.x, ball.y, ownGoalX(p.team), PITCH.cy) < 190 && ball.z === 0) {
      tx = ball.x;
      ty = ball.y;
    }
    p.targetX = tx;
    p.targetY = ty;
    // A shot flying at the keeper's goal: dive across to cut it off.
    if (ball.shotBy && ball.shotBy !== p.team && ball.z < 60) {
      const t = (ownGoalX(p.team) - ball.x) / (ball.vx || 1);
      if (t > 0 && t < 0.9) {
        const iy = ball.y + ball.vy * t;
        if (Math.abs(iy - PITCH.cy) < PITCH.goalHalf + 30) {
          p.targetX = ownGoalX(p.team) + attackDir * 6;
          p.targetY = clamp(iy, PITCH.cy - PITCH.goalHalf - 10, PITCH.cy + PITCH.goalHalf + 10);
        }
      }
    }
    return;
  }

  if (myBall) {
    // With the ball: drive at the goal, pass when pressed, shoot when open.
    const goalDist = dist(p.x, p.y, gx, attackGoalY());
    let nearestFoe = Infinity;
    for (const f of foes) nearestFoe = Math.min(nearestFoe, dist(p.x, p.y, f.x, f.y));
    if (p.kickTimer <= 0) {
      if (goalDist < AI.shootRange && rng() < AI.shootChance * 0.3) {
        doShoot(ball, p, rng);
        return;
      }
      if (nearestFoe < 55 && rng() < AI.passWhenPressed) {
        const recv = pickPassReceiver(p, mates, foes);
        if (recv) {
          doPass(ball, p, recv);
          return;
        }
      }
    }
    // Dribble upfield, veering away from the nearest foe.
    let tx = gx;
    let ty = attackGoalY() + clamp((p.y - PITCH.cy) * 0.2, -90, 90);
    for (const f of foes) {
      const d = dist(p.x, p.y, f.x, f.y);
      if (d < 70) {
        ty += (p.y - f.y) * 0.9;
        tx += (p.x - f.x) * 0.4;
      }
    }
    p.targetX = tx;
    p.targetY = clamp(ty, PITCH.top + 20, PITCH.bottom - 20);
    return;
  }

  if (ourBall) {
    // Off the ball, on our attack: spread out, offer a lane, push up.
    const lane = (p.homeY - PITCH.cy) * AI.supportSpread;
    const push = clamp((ball.x - PITCH.left) * attackDir - 120, -80, 260);
    p.targetX = clamp(p.homeX + attackDir * push * 0.55, PITCH.left + 24, PITCH.right - 24);
    p.targetY = clamp(PITCH.cy + lane + (ball.y - PITCH.cy) * 0.18, PITCH.top + 20, PITCH.bottom - 20);
    return;
  }

  // Defending: the nearest two press the carrier, the rest hold a shape
  // between the ball and our goal.
  const pressers = [...mates]
    .filter((q) => q.role !== 'GK')
    .sort((a, b) => dist(a.x, a.y, ball.x, ball.y) - dist(b.x, b.y, ball.x, ball.y));
  const isPresser = carrier && pressers.indexOf(p) < 2 && dist(p.x, p.y, ball.x, ball.y) < AI.pressRadius + 160;
  if (isPresser) {
    // Press from the goal side so the carrier is forced wide, not through.
    const gxOwn = ownGoalX(p.team);
    const mx = (ball.x + gxOwn) / 2;
    const my = (ball.y + PITCH.cy) / 2;
    p.targetX = ball.x + (ball.x - mx) * 0.25;
    p.targetY = ball.y + (ball.y - my) * 0.25;
    // A defender who reaches a loose ball clears it upfield.
    if (!carrier && dist(p.x, p.y, ball.x, ball.y) < PLAYER.trapRadius + 6 && p.kickTimer <= 0) {
      kickGround(ball, gx, attackGoalY() + (rng() - 0.5) * 120, BALL.passSpeed, p.team);
      p.kickTimer = PLAYER.kickCooldownSec;
    }
    return;
  }
  // Hold shape: goal-side of the ball, near home position.
  const goalSide = clamp(ball.x - attackDir * 130, PITCH.left + 24, PITCH.right - 24);
  p.targetX = (p.homeX + goalSide) / 2;
  p.targetY = clamp((p.homeY + ball.y) / 2, PITCH.top + 20, PITCH.bottom - 20);
}

// Step one player's physics for a frame: move toward their target (or the
// user's keys) and keep them inside the pitch.
export function stepPlayer(p, dt) {
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.x = clamp(p.x, PITCH.left - 26, PITCH.right + 26);
  p.y = clamp(p.y, PITCH.top - 6, PITCH.bottom + 6);
  if (p.kickTimer > 0) p.kickTimer -= dt;
}
