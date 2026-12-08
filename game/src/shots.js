// shots.js — screenshot staging: `?shot=start|play|goal|end` puts the game
// into a fixed, readable state for a still image. Live play never uses it.
// `?seed=` fixes the crowd and the AI's dice so a shot can be retaken.

import { PHASES } from './match.js';
import { MATCH, PITCH } from './config.js';
import { mulberry32 } from './random.js';

function stagePlay(match) {
  // Mid-match: 1–0 to Harbour City, 1:23 gone, the ball at Milo's feet on
  // the edge of the box and Ember Town pressing — a live game at a glance.
  match.score = { home: 1, away: 0 };
  match.clock = MATCH.durationSec - 83;
  match.goals = [{ team: 'home', scorer: 'MILO', minute: 1 }];
  match.phase = PHASES.PLAY;
  match.phaseT = 0;
  match.hintT = 14;
  const ball = match.ball;
  const milo = match.players.find((p) => p.name === 'MILO');
  const vex = match.players.find((p) => p.name === 'VEX');
  const dara = match.players.find((p) => p.name === 'DARA');
  const kai = match.players.find((p) => p.name === 'KAI');
  const rex = match.players.find((p) => p.name === 'REX');
  const nia = match.players.find((p) => p.name === 'NIA');
  if (milo) {
    milo.x = PITCH.right - 300;
    milo.y = PITCH.cy - 40;
    milo.faceX = 1;
    milo.faceY = 0.2;
    ball.owner = milo;
    ball.lastTouch = 'home';
    // Hold the staged moment for the still: the pressers cannot steal it
    // before the shutter.
    ball.shield = 5;
    match.controlled = milo;
  }
  if (vex) {
    vex.x = PITCH.right - 250;
    vex.y = PITCH.cy + 10;
  }
  if (dara) {
    dara.x = PITCH.right - 380;
    dara.y = PITCH.cy + 90;
  }
  if (kai) {
    kai.x = PITCH.cx + 60;
    kai.y = PITCH.cy - 130;
  }
  if (rex) {
    rex.x = PITCH.cx - 40;
    rex.y = PITCH.cy + 140;
  }
  if (nia) {
    nia.x = PITCH.right - 420;
    nia.y = PITCH.cy - 110;
  }
  match.crowdExcite = 0.25;
}

function stageGoal(match) {
  // The moment after the winner: 2–1, Kai has just scored, the crowd is up
  // and the GOAL! banner is on screen.
  match.score = { home: 2, away: 1 };
  match.clock = MATCH.durationSec - 131;
  match.goals = [
    { team: 'home', scorer: 'MILO', minute: 1 },
    { team: 'away', scorer: 'NIA', minute: 2 },
    { team: 'home', scorer: 'KAI', minute: 3 },
  ];
  match.lastEvent = 'goal-home';
  match.scorerName = 'KAI';
  match.phase = PHASES.GOAL;
  match.phaseT = MATCH.goalCelebrateSec - 0.4;
  match.crowdExcite = 1;
  match.hintT = 0;
  const kai = match.players.find((p) => p.name === 'KAI');
  if (kai) {
    kai.x = PITCH.right - 190;
    kai.y = PITCH.cy - 30;
    match.controlled = kai;
  }
  // The ball sits in the back of the net where the shot put it.
  const ball = match.ball;
  ball.x = PITCH.right + 14;
  ball.y = PITCH.cy - 20;
  ball.z = 0;
  ball.owner = null;
  ball.lastTouch = 'home';
}

function stageEnd(match) {
  // Full time: Harbour City win 3–1, the scorers listed, play-again prompt.
  match.score = { home: 3, away: 1 };
  match.clock = 0;
  match.goals = [
    { team: 'home', scorer: 'MILO', minute: 1 },
    { team: 'away', scorer: 'NIA', minute: 2 },
    { team: 'home', scorer: 'KAI', minute: 2 },
    { team: 'home', scorer: 'REX', minute: 3 },
  ];
  match.stats = { passes: 34, shots: 9, tackles: 12 };
  match.phase = PHASES.FULLTIME;
  match.phaseT = 0;
  match.crowdExcite = 0.6;
  match.hintT = 0;
  match.lastEvent = '';
}

export function applyShot(match, query) {
  const shot = query.get('shot');
  const seed = Number(query.get('seed') || 7);
  match.rng = mulberry32(seed);
  if (shot === 'play') stagePlay(match);
  else if (shot === 'goal') stageGoal(match);
  else if (shot === 'end') stageEnd(match);
  // 'start' (or nothing) leaves the title screen as it is.
}
