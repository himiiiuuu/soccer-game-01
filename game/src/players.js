// Senja Strikers — players.js
// One job: the footballers. A Player knows its team, its role, where
// its formation wants it, how fast it can run and how much sprint it
// has left. Movement, stamina and ball control live here; decisions
// live in ai.js and in the human input handling in main.js.

import { FORMATION, PLAYER_RADIUS, TEAMS, TUNING, anchorToPitch } from './config.js';
import { clampToPitch, distance } from './physics.js';

let NEXT_NUMBER = 1;

export class Player {
  constructor(teamKey, formationIndex, role, anchor) {
    this.team = teamKey;
    this.role = role;
    this.anchor = anchor;
    this.number = NEXT_NUMBER++;
    this.home = anchorToPitch(anchor, teamKey);
    const start = this.home;
    this.x = start.x;
    this.y = start.y;
    this.vx = 0;
    this.vy = 0;
    this.facingX = teamKey === 'home' ? 1 : -1;
    this.facingY = 0;
    this.stamina = 100;
    this.hasBall = false;
    this.controlled = false; // the human's player, ringed on screen
    this.celebrating = 0; // seconds left of a goal celebration jump
    this.kickCooldown = 0;
  }

  get teamDef() {
    return TEAMS[this.team];
  }

  resetToHome() {
    this.x = this.home.x;
    this.y = this.home.y;
    this.vx = 0;
    this.vy = 0;
    this.hasBall = false;
    this.celebrating = 0;
  }

  // Move toward a target point at up to `speed`, with acceleration
  // so players ease in and out instead of teleporting.
  moveToward(tx, ty, speed, dt) {
    const dx = tx - this.x;
    const dy = ty - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 2) {
      this.vx *= 0.8;
      this.vy *= 0.8;
      return;
    }
    const wantX = (dx / d) * speed;
    const wantY = (dy / d) * speed;
    this.vx += (wantX - this.vx) * Math.min(1, TUNING.accel * dt / speed);
    this.vy += (wantY - this.vy) * Math.min(1, TUNING.accel * dt / speed);
    if (d > 8) {
      this.facingX = dx / d;
      this.facingY = dy / d;
    }
  }

  moveDirection(dx, dy, sprinting, dt) {
    const wantSpeed = sprinting && this.stamina > 1
      ? TUNING.sprintSpeed
      : TUNING.walkSpeed;
    const mag = Math.hypot(dx, dy) || 1;
    const wantX = (dx / mag) * wantSpeed;
    const wantY = (dy / mag) * wantSpeed;
    const k = Math.min(1, TUNING.accel * dt / wantSpeed);
    this.vx += (wantX - this.vx) * k;
    this.vy += (wantY - this.vy) * k;
    if (Math.hypot(dx, dy) > 0.1) {
      this.facingX = dx / mag;
      this.facingY = dy / mag;
    }
    if (sprinting && Math.hypot(this.vx, this.vy) > TUNING.walkSpeed) {
      this.stamina = Math.max(0, this.stamina - TUNING.sprintDrain * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + TUNING.sprintRegen * dt);
    }
  }

  step(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // Players stay on the pitch (keepers may step a little behind
    // their line to collect a ball, handled by the clamp margin).
    const margin = this.role === 'GK' ? -14 : PLAYER_RADIUS;
    clampToPitch(this, margin);
    // Friction when nobody is driving the player.
    this.vx *= Math.exp(-6 * dt);
    this.vy *= Math.exp(-6 * dt);
    if (this.kickCooldown > 0) this.kickCooldown -= dt;
    if (this.celebrating > 0) this.celebrating -= dt;
  }

  // Keep two players from standing inside each other.
  separateFrom(other) {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    const d = Math.hypot(dx, dy);
    const min = PLAYER_RADIUS * 2 - 2;
    if (d > 0.01 && d < min) {
      const push = (min - d) / 2;
      const nx = dx / d;
      const ny = dy / d;
      this.x += nx * push;
      this.y += ny * push;
      other.x -= nx * push;
      other.y -= ny * push;
    }
  }

  canKick() {
    return this.kickCooldown <= 0;
  }

  markKick() {
    this.kickCooldown = 0.25;
  }
}

export function makeTeam(teamKey) {
  return FORMATION.map(
    (slot, i) => new Player(teamKey, i, slot.role, slot),
  );
}

export function nearestPlayer(players, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = distance(p, { x, y });
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return { player: best, distance: bestD };
}
