// match.js — the match itself: phases, clock, score, kickoffs, goals and the
// full-time whistle. It owns the state machine; players.js owns the bodies
// and ball.js owns the ball.

import { BALL, MATCH, PITCH, PLAYER, TEAMS } from './config.js';
import { createBall, resetBall, stepBall } from './ball.js';
import {
  attackGoalX,
  buildSquad,
  currentSpeed,
  doPass,
  doShoot,
  moveToward,
  pickPassReceiver,
  resetSquadPositions,
  stepPlayer,
  stepStamina,
  thinkAI,
} from './players.js';
import { playCheer, playKick, playWhistle } from './audio.js';

export const PHASES = {
  TITLE: 'title',
  COUNTDOWN: 'countdown',
  PLAY: 'play',
  GOAL: 'goal',
  FULLTIME: 'fulltime',
  PAUSED: 'paused',
};

export function createMatch(rng) {
  const match = {
    rng,
    phase: PHASES.TITLE,
    phaseT: 0,
    clock: MATCH.durationSec,
    score: { home: 0, away: 0 },
    goals: [], // { team, scorer, minute } in order
    players: [...buildSquad('home'), ...buildSquad('away')],
    ball: createBall(),
    controlled: null, // the home player you steer right now
    kickoffTeam: 'home',
    lastEvent: '', // 'goal-home' | 'goal-away' | '' for the banner
    scorerName: '',
    pausedFrom: PHASES.PLAY,
    hintT: 0, // how long the control hints stay on screen
    crowdExcite: 0, // 0..1, drives the crowd's jumping
    stats: { passes: 0, shots: 0, tackles: 0 },
    earlyFinish: false, // set when a goal takes a team to the win target
  };
  resetBall(match.ball, PITCH.cx, PITCH.cy);
  match.controlled = match.players.find((p) => p.team === 'home' && p.role === 'FW');
  return match;
}

function teamOf(match, key) {
  return match.players.filter((p) => p.team === key);
}

// Give the whistle to the team that just conceded and reset for a kickoff.
function setupKickoff(match, kickoffTeam) {
  match.kickoffTeam = kickoffTeam;
  resetSquadPositions(match.players, kickoffTeam);
  resetBall(match.ball, PITCH.cx, PITCH.cy);
  const taker = match.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  match.ball.owner = taker || null;
  match.ball.shield = 1.0; // a kickoff taker gets a beat before the press arrives
  if (taker) taker.faceX = TEAMS[kickoffTeam].attacks;
  match.controlled = pickControlled(match);
  match.phase = PHASES.COUNTDOWN;
  match.phaseT = MATCH.kickoffPauseSec;
}

// Who you steer: the carrier when we have the ball, else the home player
// nearest the ball. Control follows the ball, never a fixed shirt.
export function pickControlled(match) {
  const home = teamOf(match, 'home');
  const ball = match.ball;
  if (ball.owner && ball.owner.team === 'home') return ball.owner;
  if (ball.passTarget && ball.passTarget.team === 'home') return ball.passTarget;
  let best = home[0];
  let bestD = Infinity;
  for (const p of home) {
    if (p.role === 'GK') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function startMatch(match) {
  match.score = { home: 0, away: 0 };
  match.goals = [];
  match.clock = MATCH.durationSec;
  match.stats = { passes: 0, shots: 0, tackles: 0 };
  match.crowdExcite = 0;
  match.hintT = 14;
  match.lastEvent = '';
  setupKickoff(match, 'home');
  playWhistle(1);
}

function goalScored(match, teamKey) {
  const team = TEAMS[teamKey];
  match.score[teamKey]++;
  // The shooter is whoever struck the ball last; fall back to the team.
  const scorer = match.ball.shooterName || '';
  match.goals.push({ team: teamKey, scorer: scorer || '—', minute: matchMinute(match) });
  match.scorerName = scorer || team.name;
  match.lastEvent = teamKey === 'home' ? 'goal-home' : 'goal-away';
  match.phase = PHASES.GOAL;
  match.phaseT = MATCH.goalCelebrateSec;
  match.crowdExcite = 1;
  playCheer();
  playWhistle(1);
}

export function matchMinute(match) {
  const played = MATCH.durationSec - match.clock;
  return Math.max(1, Math.ceil(played / 60));
}

function clockText(match) {
  const t = Math.max(0, Math.ceil(match.clock));
  return `${String(Math.floor(t / 60)).padStart(1, '0')}:${String(t % 60).padStart(2, '0')}`;
}

// A defender's foot on a loose ball near the carrier wins it back — but a
// player who has just won or trapped the ball is shielded for a moment, so
// the ball is not stolen back frame after frame.
function tryTackle(match, p) {
  const ball = match.ball;
  if (ball.shield > 0) return;
  if (ball.owner && ball.owner.team !== p.team) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < PLAYER.trapRadius + 4 && p.kickTimer <= 0) {
      ball.owner = p;
      ball.lastTouch = p.team;
      ball.passTarget = null;
      ball.shotBy = null;
      ball.shooterName = '';
      ball.shield = 0.9;
      p.kickTimer = PLAYER.kickCooldownSec;
      match.stats.tackles++;
      playKick(0.5);
      match.controlled = pickControlled(match);
    }
  }
}

// A loose ball rolling into a player is trapped; a pass arriving at its
// target is trapped too.
function tryTrap(match, p) {
  const ball = match.ball;
  if (ball.owner || ball.z > 26) return;
  const d = Math.hypot(p.x - ball.x, p.y - ball.y);
  const isTarget = ball.passTarget === p;
  const slowEnough = Math.hypot(ball.vx, ball.vy) < 640 || isTarget;
  if (d < PLAYER.trapRadius && slowEnough) {
    ball.owner = p;
    ball.lastTouch = p.team;
    ball.passTarget = null;
    ball.shotBy = null;
    ball.shooterName = '';
    ball.shield = 0.6;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    playKick(0.35);
    match.controlled = pickControlled(match);
  }
}

function goalkeeperSave(match, gk) {
  const ball = match.ball;
  if (ball.owner || !ball.shotBy || ball.shotBy === gk.team) return;
  if (ball.z > BALL.crossbarZ + 30) return;
  // The keeper needs a beat to react: a shot struck close in beats him.
  if (ball.shotAge < 0.15) return;
  const gx = attackGoalX(ball.shotBy);
  const approaching = (gx === PITCH.right && ball.vx > 0) || (gx === PITCH.left && ball.vx < 0);
  if (!approaching) return;
  const d = Math.hypot(gk.x - ball.x, gk.y - ball.y);
  if (d < 26 && Math.hypot(ball.vx, ball.vy) > 200) {
    // Parried away: the keeper smothers it and the danger is gone.
    ball.owner = gk;
    ball.lastTouch = gk.team;
    ball.shotBy = null;
    ball.shooterName = '';
    ball.shield = 0.9;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    playKick(0.7);
    match.controlled = pickControlled(match);
  }
}

// One frame of the match. `input` is the object from input.js.
export function stepMatch(match, input, dt) {
  input.poll();
  match.phaseT -= dt;
  if (match.hintT > 0) match.hintT -= dt;
  match.crowdExcite = Math.max(0, match.crowdExcite - dt * 0.22);

  // Pause toggles out of play and back.
  if (input.pausePressed && (match.phase === PHASES.PLAY || match.phase === PHASES.PAUSED)) {
    if (match.phase === PHASES.PLAY) {
      match.pausedFrom = PHASES.PLAY;
      match.phase = PHASES.PAUSED;
    } else {
      match.phase = match.pausedFrom;
    }
  }

  if (match.phase === PHASES.TITLE) {
    if (input.startPressed || input.clickX !== null) {
      startMatch(match);
    }
    input.consumeEdges();
    return;
  }

  if (match.phase === PHASES.PAUSED) {
    input.consumeEdges();
    return;
  }

  if (match.phase === PHASES.FULLTIME) {
    if (input.restartPressed || input.clickX !== null) {
      startMatch(match);
    }
    input.consumeEdges();
    return;
  }

  if (match.phase === PHASES.COUNTDOWN) {
    if (match.phaseT <= 0) {
      match.phase = PHASES.PLAY;
      match.phaseT = 0;
    }
    input.consumeEdges();
    return;
  }

  if (match.phase === PHASES.GOAL) {
    // The crowd keeps jumping while the banner is up. A goal that took a
    // team to the win target ends the match instead of kicking off again.
    if (match.phaseT <= 0) {
      if (match.earlyFinish) {
        match.phase = PHASES.FULLTIME;
        match.phaseT = 0;
        match.earlyFinish = false;
        playWhistle(3);
      } else {
        const conceder = match.lastEvent === 'goal-home' ? 'away' : 'home';
        match.lastEvent = '';
        setupKickoff(match, conceder);
      }
    }
    input.consumeEdges();
    return;
  }

  // ---- PLAY ----
  match.clock -= dt;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = PHASES.FULLTIME;
    match.phaseT = 0;
    playWhistle(3);
    input.consumeEdges();
    return;
  }

  const ball = match.ball;
  const controlled = match.controlled;

  // Your player: keyboard runs them, a click sets a run-to point, Space
  // passes, X shoots. Sprinting drains stamina; passing pays some back.
  if (controlled) {
    const keyMove = input.moveX !== 0 || input.moveY !== 0;
    if (keyMove) input.runTarget = null; // keys override a clicked run-to
    let mx = input.moveX;
    let my = input.moveY;
    if (!keyMove && input.runTarget) {
      const dx = input.runTarget.x - controlled.x;
      const dy = input.runTarget.y - controlled.y;
      const d = Math.hypot(dx, dy);
      if (d > 10) {
        mx = dx / d;
        my = dy / d;
      } else {
        input.runTarget = null;
      }
    }
    const hasBall = ball.owner === controlled;
    const sprinting = input.sprint && (mx !== 0 || my !== 0);
    const speed = currentSpeed(controlled, sprinting, hasBall);
    if (mx !== 0 || my !== 0) {
      moveToward(controlled, controlled.x + mx * 40, controlled.y + my * 40, speed, dt);
    } else {
      controlled.vx *= 0.85;
      controlled.vy *= 0.85;
    }
    stepStamina(controlled, sprinting, dt);

    if (input.clickX !== null && input.clickX > PITCH.left && input.clickX < PITCH.right
      && input.clickY > PITCH.top && input.clickY < PITCH.bottom) {
      input.runTarget = { x: input.clickX, y: input.clickY };
    }

    if (hasBall && controlled.kickTimer <= 0) {
      if (input.passPressed) {
        const mates = teamOf(match, 'home');
        const foes = teamOf(match, 'away');
        const recv = pickPassReceiver(controlled, mates, foes);
        if (recv) {
          doPass(ball, controlled, recv);
          match.stats.passes++;
          playKick(0.8);
        }
      } else if (input.shootPressed) {
        doShoot(ball, controlled, match.rng);
        match.stats.shots++;
        playKick(1);
      }
    }
  }

  // Everyone else thinks, then moves.
  for (const p of match.players) {
    if (p === controlled) continue;
    thinkAI(p, match.players, ball, match.rng, dt);
    const hasBall = ball.owner === p;
    const sprinting = ball.owner && ball.owner.team !== p.team
      && Math.hypot(p.x - ball.x, p.y - ball.y) < 130 && p.stamina > 40;
    const speed = currentSpeed(p, sprinting, hasBall);
    moveToward(p, p.targetX, p.targetY, speed, dt);
    stepStamina(p, sprinting, dt);
    stepPlayer(p, dt);
  }
  stepPlayer(controlled, dt);

  // Ball first: it may cross the line, hit a post or go out.
  const event = stepBall(ball, dt);
  if (event === 'goal-home' || event === 'goal-away') {
    goalScored(match, event === 'goal-home' ? 'home' : 'away');
    if (match.score.home >= MATCH.winGoals || match.score.away >= MATCH.winGoals) {
      // First to three ends the match at once, after the celebration.
      match.phase = PHASES.GOAL;
      match.phaseT = MATCH.goalCelebrateSec;
      match.earlyFinish = true;
    }
    input.consumeEdges();
    return;
  }
  if (event === 'post') playKick(0.9);
  if (event === 'over-bar' || event.startsWith('out')) {
    // Dead ball: a quick restart from the nearest keeper.
    const restartTeam = ball.lastTouch === 'home' ? 'away' : 'home';
    const gk = match.players.find((p) => p.team === restartTeam && p.role === 'GK');
    if (gk) {
      ball.owner = gk;
      ball.lastTouch = restartTeam;
      ball.passTarget = null;
      ball.shotBy = null;
      ball.shooterName = '';
      match.controlled = pickControlled(match);
    }
  }

  // Traps, tackles and keeper saves, for every player.
  for (const p of match.players) {
    tryTrap(match, p);
    tryTackle(match, p);
    if (p.role === 'GK') goalkeeperSave(match, p);
  }

  input.consumeEdges();
}

// Read-only snapshot for the renderer and the debug hook.
export function matchView(match) {
  return {
    phase: match.phase,
    clockText: clockText(match),
    clock: match.clock,
    score: match.score,
    goals: match.goals,
    lastEvent: match.lastEvent,
    scorerName: match.scorerName,
    crowdExcite: match.crowdExcite,
    hintT: match.hintT,
    stats: match.stats,
    controlled: match.controlled,
    phaseT: match.phaseT,
  };
}
