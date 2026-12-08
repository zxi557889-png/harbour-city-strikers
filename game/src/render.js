// render.js — everything the eye sees: the pitch and its markings, the two
// stands full of a reacting crowd, the players and their kits, the ball with
// its shadow, the scoreboard and clock, and the title, goal and full-time
// screens. Plain canvas 2D, no images.

import { BALL, CROWD, MATCH, PALETTE, PITCH, TEAMS, VIEW } from './config.js';
import { PHASES } from './match.js';
import { mulberry32, range } from './random.js';

// The crowd is built once from a seed: fixed seats, team colours mixed in,
// each with a jump phase so a goal sets off a wave across the stands.
function buildCrowd(seed) {
  const rng = mulberry32(seed);
  const fans = [];
  for (const side of [CROWD.top, CROWD.bottom]) {
    const rows = CROWD.rows;
    for (let r = 0; r < rows; r++) {
      const y = side.y0 + ((side.y1 - side.y0) * (r + 0.5)) / rows;
      for (let x = PITCH.left + 6; x < PITCH.right - 6; x += CROWD.density) {
        const homeFan = rng() < 0.55;
        fans.push({
          x: x + range(rng, -2, 2),
          y,
          r: range(rng, 3.2, 4.6),
          home: homeFan,
          phase: range(rng, 0, Math.PI * 2),
          speed: range(rng, 6, 11),
          wave: range(rng, 0, Math.PI * 2),
        });
      }
    }
  }
  return fans;
}

const crowd = buildCrowd(20261207);

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  // Mowing stripes across the grass.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.grassA : PALETTE.grassB;
    const x = PITCH.left + (PITCH.width * i) / stripes;
    ctx.fillRect(x, PITCH.top, PITCH.width / stripes + 1, PITCH.height);
  }
  ctx.strokeStyle = PALETTE.line;
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.width, PITCH.height);

  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH.cx, PITCH.top);
  ctx.lineTo(PITCH.cx, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, PITCH.centreR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.line;
  ctx.beginPath();
  ctx.arc(PITCH.cx, PITCH.cy, 5, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, six-yard boxes, spots and corner arcs, both ends.
  for (const dir of [1, -1]) {
    const gx = dir === 1 ? PITCH.left : PITCH.right;
    const s = dir;
    ctx.strokeRect(
      Math.min(gx, gx + s * PITCH.boxDepth),
      PITCH.cy - PITCH.boxHalf,
      PITCH.boxDepth,
      PITCH.boxHalf * 2,
    );
    ctx.strokeRect(
      Math.min(gx, gx + s * PITCH.sixDepth),
      PITCH.cy - PITCH.sixHalf,
      PITCH.sixDepth,
      PITCH.sixHalf * 2,
    );
    ctx.beginPath();
    ctx.arc(gx + s * PITCH.spot, PITCH.cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // The arc outside the box, where the wall stands for a free kick.
    ctx.beginPath();
    ctx.arc(gx + s * PITCH.spot, PITCH.cy, 68, dir === 1 ? -0.9 : Math.PI - 0.9, dir === 1 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
  }
  // Corner arcs: a quarter circle inside the pitch at each corner.
  const corners = [
    { cx: PITCH.left, cy: PITCH.top, a0: 0, a1: Math.PI / 2 },
    { cx: PITCH.right, cy: PITCH.top, a0: Math.PI / 2, a1: Math.PI },
    { cx: PITCH.right, cy: PITCH.bottom, a0: Math.PI, a1: Math.PI * 1.5 },
    { cx: PITCH.left, cy: PITCH.bottom, a0: Math.PI * 1.5, a1: Math.PI * 2 },
  ];
  for (const c of corners) {
    ctx.beginPath();
    ctx.arc(c.cx, c.cy, PITCH.cornerR, c.a0, c.a1);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of ['left', 'right']) {
    const gx = side === 'left' ? PITCH.left : PITCH.right;
    const depth = side === 'left' ? -PITCH.goalDepth : PITCH.goalDepth;
    const x0 = Math.min(gx, gx + depth);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(x0, PITCH.cy - PITCH.goalHalf, PITCH.goalDepth, PITCH.goalHalf * 2);
    // Net mesh.
    ctx.strokeStyle = PALETTE.net;
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + (PITCH.goalDepth * i) / 5, PITCH.cy - PITCH.goalHalf);
      ctx.lineTo(x0 + (PITCH.goalDepth * i) / 5, PITCH.cy + PITCH.goalHalf);
      ctx.stroke();
    }
    for (let i = 1; i < 9; i++) {
      ctx.beginPath();
      ctx.moveTo(x0, PITCH.cy - PITCH.goalHalf + (PITCH.goalHalf * 2 * i) / 9);
      ctx.lineTo(x0 + PITCH.goalDepth, PITCH.cy - PITCH.goalHalf + (PITCH.goalHalf * 2 * i) / 9);
      ctx.stroke();
    }
    // The posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, PITCH.cy - PITCH.goalHalf);
    ctx.lineTo(gx + depth, PITCH.cy - PITCH.goalHalf);
    ctx.lineTo(gx + depth, PITCH.cy + PITCH.goalHalf);
    ctx.lineTo(gx, PITCH.cy + PITCH.goalHalf);
    ctx.stroke();
  }
}

function drawCrowd(ctx, time, excite) {
  // Stand boards behind the fans.
  ctx.fillStyle = '#20242e';
  ctx.fillRect(0, CROWD.top.y0 - 8, VIEW.width, CROWD.top.y1 - CROWD.top.y0 + 8);
  ctx.fillRect(0, CROWD.bottom.y0, VIEW.width, CROWD.bottom.y1 - CROWD.bottom.y0 + 8);
  const waveX = ((time * 260) % (PITCH.width + 400)) - 200 + PITCH.left;
  for (const fan of crowd) {
    // A goal sends a wave across the stands; otherwise fans bob gently.
    const wave = excite > 0.05
      ? Math.max(0, 1 - Math.abs(fan.x - waveX) / 130) * excite
      : 0;
    const bob = Math.sin(time * fan.speed + fan.phase) * (1.5 + excite * 5 + wave * 12);
    const lift = excite * 6 + wave * 14;
    ctx.fillStyle = fan.home ? TEAMS.home.crowd : TEAMS.away.crowd;
    ctx.beginPath();
    ctx.arc(fan.x, fan.y - lift + bob * 0.4, fan.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Advertising boards between the stands and the pitch.
  ctx.fillStyle = '#101725';
  ctx.fillRect(PITCH.left, CROWD.top.y1 - 2, PITCH.width, 8);
  ctx.fillRect(PITCH.left, CROWD.bottom.y0 - 6, PITCH.width, 8);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOUR CITY STRIKERS  •  PLAY THE BEAUTIFUL GAME  •  EMBER TOWN', PITCH.cx, CROWD.bottom.y0 - 6 + 7);
}

function drawPlayer(ctx, p, isControlled, time) {
  const team = TEAMS[p.team];
  const radius = p.role === 'GK' ? 15 : 13;
  // Soft shadow on the grass.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + radius * 0.8, radius, radius * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  // The control ring, pulsing gently, marks the player you steer.
  if (isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, radius + 7 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - radius - 16);
    ctx.lineTo(p.x - 6, p.y - radius - 26);
    ctx.lineTo(p.x + 6, p.y - radius - 26);
    ctx.closePath();
    ctx.fill();
  }
  // Body: shirt with trim, shorts, head.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, radius - 1, 0, Math.PI * 2);
  ctx.stroke();
  // Facing tick: where the player is looking (and will pass).
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + p.faceX * (radius + 5), p.y + p.faceY * (radius + 5));
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${radius}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Name tag under the controlled player only, to keep the pitch readable.
  if (isControlled) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(10,18,28,0.85)';
    const label = `${p.name}  #${p.num}`;
    const w = ctx.measureText(label).width + 12;
    roundRect(ctx, p.x - w / 2, p.y + radius + 8, w, 18, 9);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, p.x, p.y + radius + 17.5);
  }
}

function drawBall(ctx, ball) {
  // Shadow on the grass shrinks as the ball rises.
  const lift = ball.z;
  const shadowScale = Math.max(0.35, 1 - lift / 160);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL.radius * 0.7, BALL.radius * shadowScale, BALL.radius * 0.45 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, drawn `z` pixels above its shadow so a shot reads.
  const by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Pentagon spots, so it reads as a ball at speed.
  ctx.fillStyle = '#1c2733';
  ctx.beginPath();
  ctx.arc(ball.x - 2, by - 2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 4, by + 3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x + 1, by - 5, 1.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, view) {
  const w = 460;
  const h = 62;
  const x = (VIEW.width - w) / 2;
  const y = 6;
  ctx.fillStyle = PALETTE.board;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.boardEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Home (you) on the left, away on the right.
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText('HARBOUR CITY', x + 168, y + 20);
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillText('EMBER TOWN', x + w - 168, y + 20);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${view.score.home}  –  ${view.score.away}`, x + w / 2, y + 21);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd23e';
  const clock = view.phase === PHASES.FULLTIME ? 'FULL TIME' : view.clockText;
  ctx.fillText(clock, x + w / 2, y + 47);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.textAlign = 'right';
  ctx.fillText(`FIRST TO ${MATCH.winGoals}`, x + w - 14, y + 47);
  ctx.textAlign = 'left';
  ctx.fillText(view.phase === PHASES.PLAY ? 'LIVE' : view.phase.toUpperCase(), x + 14, y + 47);
}

function drawStaminaBar(ctx, match) {
  const p = match.controlled;
  if (!p || match.phase === PHASES.TITLE || match.phase === PHASES.FULLTIME) return;
  const x = 24;
  const y = VIEW.height - 44;
  const w = 220;
  ctx.fillStyle = 'rgba(10,18,28,0.8)';
  roundRect(ctx, x - 10, y - 8, w + 20, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`STAMINA  ${p.name} #${p.num}`, x, y + 2);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, x, y + 12, w, 8, 4);
  ctx.fill();
  const frac = Math.max(0, p.stamina / 100);
  ctx.fillStyle = frac > 0.25 ? '#57d977' : '#ff5a4e';
  roundRect(ctx, x, y + 12, Math.max(8, w * frac), 8, 4);
  ctx.fill();
}

function drawHints(ctx, match) {
  if (match.hintT <= 0 || match.phase !== PHASES.PLAY) return;
  ctx.fillStyle = 'rgba(10,18,28,0.75)';
  const text = 'WASD / ARROWS move  •  CLICK the pitch to run there  •  SPACE pass  •  X shoot  •  SHIFT sprint';
  ctx.font = '13px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 24;
  roundRect(ctx, (VIEW.width - w) / 2, VIEW.height - 30, w, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.width / 2, VIEW.height - 19);
}

function drawBanner(ctx, text, sub, color) {
  ctx.fillStyle = 'rgba(10,18,28,0.72)';
  ctx.fillRect(0, VIEW.height / 2 - 74, VIEW.width, 148);
  ctx.fillStyle = color;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, VIEW.width / 2, VIEW.height / 2 - 12);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(sub, VIEW.width / 2, VIEW.height / 2 + 52);
}

function drawTitle(ctx, match, time) {
  ctx.fillStyle = 'rgba(8,14,24,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('THE BEAUTIFUL GAME, IN THREE MINUTES', VIEW.width / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillText('HARBOUR CITY', VIEW.width / 2, 300);
  ctx.font = 'bold 96px system-ui, sans-serif';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText('STRIKERS', VIEW.width / 2, 396);
  ctx.fillStyle = '#ffffff';
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillText('Harbour City (blue, you)  vs  Ember Town (red)', VIEW.width / 2, 470);
  ctx.fillText('First to 3 goals, or the most when the clock hits 0:00.', VIEW.width / 2, 500);
  const pulse = 0.75 + Math.sin(time * 4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffd23e';
  roundRect(ctx, VIEW.width / 2 - 190, 540, 380, 56, 28);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#0d1520';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('▶  KICK OFF  (ENTER / CLICK)', VIEW.width / 2, 568);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('WASD move  •  SPACE pass  •  X shoot  •  SHIFT sprint  •  CLICK pitch to run there', VIEW.width / 2, 632);
  ctx.fillText('Pass to shape the move — sprinting drains stamina, passing gives some back.', VIEW.width / 2, 658);
}

function drawFullTime(ctx, view) {
  ctx.fillStyle = 'rgba(8,14,24,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const won = view.score.home > view.score.away;
  const drawn = view.score.home === view.score.away;
  ctx.fillStyle = won ? '#57d977' : drawn ? '#ffd23e' : '#ff7a6e';
  ctx.font = 'bold 88px system-ui, sans-serif';
  ctx.fillText(won ? 'YOU WIN!' : drawn ? 'A DRAW' : 'EMBER TOWN WIN', VIEW.width / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(`HARBOUR CITY  ${view.score.home} – ${view.score.away}  EMBER TOWN`, VIEW.width / 2, 350);
  ctx.font = '20px system-ui, sans-serif';
  if (view.goals.length === 0) {
    ctx.fillText('No goals — a goalless classic. The crowd still loved it.', VIEW.width / 2, 420);
  } else {
    const line = view.goals
      .map((g, i) => `${i + 1}. ${g.team === 'home' ? 'HAR' : 'EMB'} ${g.minute}'`)
      .join('    ');
    ctx.fillText(`Goals:  ${line}`, VIEW.width / 2, 420);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '17px system-ui, sans-serif';
  ctx.fillText(`Passes ${view.stats.passes}  •  Shots ${view.stats.shots}  •  Tackles ${view.stats.tackles}`, VIEW.width / 2, 462);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('Press R or click to play again', VIEW.width / 2, 540);
}

// The whole frame, in phase order.
export function render(ctx, match, view, time) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = '#1c2b1d';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawCrowd(ctx, time, view.crowdExcite);
  drawPitch(ctx);
  drawGoals(ctx);
  // The ball under the players, so a dribble reads.
  drawBall(ctx, match.ball);
  for (const p of match.players) {
    drawPlayer(ctx, p, p === match.controlled && match.phase === PHASES.PLAY, time);
  }
  drawScoreboard(ctx, view);
  drawStaminaBar(ctx, match);
  drawHints(ctx, match);

  if (view.phase === PHASES.TITLE) drawTitle(ctx, match, time);
  if (view.phase === PHASES.COUNTDOWN) {
    const n = Math.max(1, Math.ceil(view.phaseT));
    drawBanner(ctx, String(n), 'Kick-off…', '#ffffff');
  }
  if (view.phase === PHASES.GOAL) {
    const homeGoal = view.lastEvent === 'goal-home';
    drawBanner(
      ctx,
      'GOAL!',
      `${view.scorerName} scores for ${homeGoal ? 'HARBOUR CITY' : 'EMBER TOWN'}  •  ${view.score.home} – ${view.score.away}`,
      homeGoal ? '#57d977' : '#ff7a6e',
    );
  }
  if (view.phase === PHASES.PAUSED) {
    drawBanner(ctx, 'PAUSED', 'Press P to carry on', '#ffffff');
  }
  if (view.phase === PHASES.FULLTIME) drawFullTime(ctx, view);
}
