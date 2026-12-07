// Senja Strikers — config.js
// One job: every number that tunes the game lives here, so the pitch,
// the teams and the feel can be read (and changed) in one place.

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

// The pitch sits inside the stands. All play coordinates are in canvas space.
export const PITCH = {
  left: 100,
  top: 64,
  right: 1180,
  bottom: 656,
};
export const PITCH_WIDTH = PITCH.right - PITCH.left;
export const PITCH_HEIGHT = PITCH.bottom - PITCH.top;
export const PITCH_CENTER_X = (PITCH.left + PITCH.right) / 2;
export const PITCH_CENTER_Y = (PITCH.top + PITCH.bottom) / 2;

// Goals: a mouth in the middle of each end line, with a shallow net behind it.
export const GOAL_MOUTH_HALF = 78;
export const GOAL_DEPTH = 30;
export const GOAL_CROSSBAR_Z = 34;

export const TEAMS = {
  home: {
    key: 'home',
    name: 'SENJA FC',
    short: 'SEN',
    kit: '#ff7a1a',
    kitDark: '#c85a00',
    trim: '#fff3e0',
    socks: '#7a2d00',
  },
  away: {
    key: 'away',
    name: 'LAUT FC',
    short: 'LAU',
    kit: '#1f6bff',
    kitDark: '#0f3fa8',
    trim: '#e8f1ff',
    socks: '#0a2463',
  },
};

// A match is two halves of this many real seconds; the clock on screen is
// scaled so each half reads as 45:00, like a real football half.
export const HALF_SECONDS = 60;
export const DISPLAY_HALF_MINUTES = 45;

export const PLAYER_RADIUS = 13;
export const BALL_RADIUS = 8;

export const TUNING = {
  walkSpeed: 195, // px per second
  sprintSpeed: 295,
  sprintDrain: 34, // stamina per second while sprinting
  sprintRegen: 22, // stamina per second while not sprinting
  accel: 1500,
  ballFriction: 0.62, // per second, exponential damping
  ballBounce: 0.62, // wall bounce keeps this much speed
  dribbleDistance: 24, // ball sits this far ahead of its carrier
  passSpeed: 520,
  passLead: 0.35, // seconds of the receiver's motion to lead by
  shootSpeed: 780,
  shootRise: 260, // initial upward speed of a shot, px/s
  gravity: 620, // pulls the ball's height back down, px/s^2
  gkDiveSpeed: 330,
  aiReaction: 0.12, // seconds between AI decisions
  goalCelebrateSeconds: 3.0,
  halftimeSeconds: 3.5,
};

// Formation anchors, as fractions of the pitch (0..1 across, 0..1 down),
// from the home team's point of view; the away team mirrors them.
export const FORMATION = [
  { role: 'GK', x: 0.045, y: 0.5 },
  { role: 'DF', x: 0.26, y: 0.26 },
  { role: 'DF', x: 0.26, y: 0.74 },
  { role: 'FW', x: 0.58, y: 0.3 },
  { role: 'FW', x: 0.58, y: 0.7 },
];

export function anchorToPitch(anchor, teamKey) {
  const x = teamKey === 'home' ? anchor.x : 1 - anchor.x;
  return {
    x: PITCH.left + x * PITCH_WIDTH,
    y: PITCH.top + anchor.y * PITCH_HEIGHT,
  };
}

// Small deterministic RNG so demo screenshots render the same crowd
// and confetti every time.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
