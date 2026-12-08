// config.js — every tuning number, colour and name for Harbour City Strikers.
// One place to tune the whole game: pitch size, teams, speeds, stamina, ball.

export const VIEW = { width: 1280, height: 800 };

// The pitch rectangle and its markings, in canvas pixels.
export const PITCH = {
  left: 80,
  top: 96,
  right: 1200,
  bottom: 704,
  goalHalf: 62, // half the width of a goal mouth
  goalDepth: 26,
  boxDepth: 150, // penalty box depth from the goal line
  boxHalf: 168, // half the height of the penalty box
  sixDepth: 64, // six-yard box depth
  sixHalf: 104,
  spot: 108, // penalty spot distance from the goal line
  centreR: 82,
  cornerR: 22,
};
PITCH.cx = (PITCH.left + PITCH.right) / 2;
PITCH.cy = (PITCH.top + PITCH.bottom) / 2;
PITCH.width = PITCH.right - PITCH.left;
PITCH.height = PITCH.bottom - PITCH.top;

export const MATCH = {
  durationSec: 180, // a 3-minute match
  winGoals: 3, // first to 3 ends the match early
  goalCelebrateSec: 3.2,
  kickoffPauseSec: 1.4,
  countdownSec: 3,
};

// The two teams. Original names, original kits.
export const TEAMS = {
  home: {
    key: 'home',
    name: 'HARBOUR CITY',
    short: 'HAR',
    shirt: '#2f7de1',
    trim: '#ffffff',
    shorts: '#123a6e',
    socks: '#2f7de1',
    attacks: 1, // attacks the right-hand goal
    crowd: '#7db4f2',
  },
  away: {
    key: 'away',
    name: 'EMBER TOWN',
    short: 'EMB',
    shirt: '#e14b3c',
    trim: '#ffd23e',
    shorts: '#5e130c',
    socks: '#e14b3c',
    attacks: -1, // attacks the left-hand goal
    crowd: '#f2a097',
  },
};

// Squad templates: role, shirt number, name, home position (fractions of the
// pitch, measured from the team's own goal line towards the goal it attacks).
export const SQUADS = {
  home: [
    { role: 'GK', num: 1, name: 'ASH', fx: 0.03, fy: 0.50 },
    { role: 'DF', num: 4, name: 'JUNO', fx: 0.22, fy: 0.24 },
    { role: 'DF', num: 5, name: 'BRAM', fx: 0.22, fy: 0.76 },
    { role: 'MF', num: 8, name: 'REX', fx: 0.46, fy: 0.34 },
    { role: 'MF', num: 7, name: 'KAI', fx: 0.46, fy: 0.66 },
    { role: 'FW', num: 9, name: 'MILO', fx: 0.68, fy: 0.50 },
  ],
  away: [
    { role: 'GK', num: 1, name: 'ORIN', fx: 0.03, fy: 0.50 },
    { role: 'DF', num: 3, name: 'SOL', fx: 0.22, fy: 0.24 },
    { role: 'DF', num: 6, name: 'PETRA', fx: 0.22, fy: 0.76 },
    { role: 'MF', num: 8, name: 'DARA', fx: 0.46, fy: 0.34 },
    { role: 'MF', num: 10, name: 'VEX', fx: 0.46, fy: 0.66 },
    { role: 'FW', num: 11, name: 'NIA', fx: 0.68, fy: 0.50 },
  ],
};

export const PLAYER = {
  radius: 13,
  gkRadius: 15,
  baseSpeed: 168, // px per second, jogging
  sprintSpeed: 238,
  tiredSpeed: 126, // below the tired line the legs go heavy
  accel: 1500,
  trapRadius: 26, // how close the ball must be to trap it
  kickCooldownSec: 0.35,
};

export const STAMINA = {
  max: 100,
  sprintDrain: 26, // per second while sprinting
  jogRegen: 15, // per second while not sprinting
  passRefund: 7, // shaping a move pays the passer back
  tiredBelow: 25, // under this, no sprint and slower running
};

export const BALL = {
  radius: 9,
  friction: 0.62, // exponential damping per second on the ground
  airFriction: 0.18,
  gravity: 520, // px/s^2 pulling the ball's height back down
  maxSpeed: 900,
  dribbleSpeed: 175, // the ball glued to a carrier's feet
  passSpeed: 560, // a pass that travels
  shotSpeed: 880,
  shotRise: 300, // upward velocity that makes a shot rise
  crossbarZ: 46, // a ball higher than this sails over the bar
  bounce: 0.55, // how much speed survives a post bounce
};

export const AI = {
  pressRadius: 260, // defenders start pressing inside this range
  shootRange: 300, // inside this, a carrier may shoot
  shootChance: 0.55, // per second of being in range and open
  passWhenPressed: 0.75, // chance to pass instead of dribbling on
  gkLine: 26, // how far off the line the keeper stands
  gkDiveSpeed: 330,
  supportSpread: 0.9, // how wide off-ball runners hold their shape
};

// Crowd stands: two strips above and below the pitch.
export const CROWD = {
  top: { y0: 8, y1: 84 },
  bottom: { y0: 716, y1: 792 },
  density: 7, // one spectator every N pixels along a row
  rows: 3,
};

export const PALETTE = {
  grassA: '#3da33f',
  grassB: '#37973a',
  line: 'rgba(255,255,255,0.92)',
  net: 'rgba(255,255,255,0.55)',
  board: 'rgba(10,18,28,0.88)',
  boardEdge: 'rgba(255,255,255,0.25)',
  banner: '#ffd23e',
  ink: '#0d1520',
};
