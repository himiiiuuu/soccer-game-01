// Senja Strikers — physics.js
// One job: the ball. Its flight (including height on shots), friction,
// bounces off the pitch walls, and the only two ways a match changes
// score: the ball crossing a goal line inside the mouth, low enough
// to go under the crossbar.

import {
  BALL_RADIUS,
  GOAL_CROSSBAR_Z,
  GOAL_DEPTH,
  GOAL_MOUTH_HALF,
  PITCH,
  PITCH_CENTER_Y,
  TUNING,
} from './config.js';

export class Ball {
  constructor() {
    this.resetKickoff('home');
    this.lastTouch = null; // team key that last touched the ball
    this.spin = 0;
  }

  resetKickoff(kickoffTeam) {
    this.x = (PITCH.left + PITCH.right) / 2;
    this.y = PITCH_CENTER_Y;
    this.z = 0;
    this.vx = 0;
    this.vy = 0;
    this.vz = 0;
    this.kickoffTeam = kickoffTeam;
    this.lastTouch = null;
  }

  // Place the ball for a demo screenshot, frozen mid-flight or at rest.
  place(x, y, z = 0, vx = 0, vy = 0, vz = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.vx = vx;
    this.vy = vy;
    this.vz = vz;
  }

  kick(vx, vy, vz, teamKey) {
    this.vx = vx;
    this.vy = vy;
    this.vz = vz;
    this.lastTouch = teamKey;
  }

  speed() {
    return Math.hypot(this.vx, this.vy);
  }

  // Returns 'home' | 'away' when a goal is scored, else null.
  // The ball is left where it crossed so the celebration can show it
  // inside the net; the caller resets it for the next kickoff.
  step(dt) {
    const damp = Math.exp(-TUNING.ballFriction * dt);
    this.vx *= damp;
    this.vy *= damp;
    if (Math.abs(this.vx) < 4) this.vx = 0;
    if (Math.abs(this.vy) < 4) this.vy = 0;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Height: a shot rises, gravity brings it back to the grass.
    this.z += this.vz * dt;
    this.vz -= TUNING.gravity * dt;
    if (this.z <= 0) {
      this.z = 0;
      if (this.vz < -120) this.vz = -this.vz * 0.3; // a small bounce
      else this.vz = 0;
    }
    this.spin += this.speed() * dt * 0.02;

    const inMouth = Math.abs(this.y - PITCH_CENTER_Y) < GOAL_MOUTH_HALF - 2;
    // Left goal line: the away team attacks left, so a ball crossing
    // here low enough is an away goal.
    if (this.x < PITCH.left - BALL_RADIUS) {
      if (inMouth && this.z < GOAL_CROSSBAR_Z) return 'away';
      this.x = PITCH.left - BALL_RADIUS;
      this.vx = Math.abs(this.vx) * TUNING.ballBounce;
    }
    if (this.x > PITCH.right + BALL_RADIUS) {
      if (inMouth && this.z < GOAL_CROSSBAR_Z) return 'home';
      this.x = PITCH.right + BALL_RADIUS;
      this.vx = -Math.abs(this.vx) * TUNING.ballBounce;
    }
    // End walls behind the goals and the touchlines.
    if (this.x < PITCH.left - GOAL_DEPTH) {
      this.x = PITCH.left - GOAL_DEPTH;
      this.vx = Math.abs(this.vx) * TUNING.ballBounce;
    }
    if (this.x > PITCH.right + GOAL_DEPTH) {
      this.x = PITCH.right + GOAL_DEPTH;
      this.vx = -Math.abs(this.vx) * TUNING.ballBounce;
    }
    if (this.y < PITCH.top + BALL_RADIUS) {
      this.y = PITCH.top + BALL_RADIUS;
      this.vy = Math.abs(this.vy) * TUNING.ballBounce;
    }
    if (this.y > PITCH.bottom - BALL_RADIUS) {
      this.y = PITCH.bottom - BALL_RADIUS;
      this.vy = -Math.abs(this.vy) * TUNING.ballBounce;
    }
    return null;
  }
}

export function clampToPitch(p, margin = 0) {
  p.x = Math.max(PITCH.left + margin, Math.min(PITCH.right - margin, p.x));
  p.y = Math.max(PITCH.top + margin, Math.min(PITCH.bottom - margin, p.y));
  return p;
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
