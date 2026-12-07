// Senja Strikers — ai.js
// One job: decide what every non-human player does. Teammates hold a
// shifting formation and offer themselves for a pass; opponents press
// the ball carrier, cover the goal, and shoot when they smell a chance.
// The goalkeeper tracks the line between the ball and its own goal.

import {
  PITCH,
  PITCH_CENTER_X,
  PITCH_CENTER_Y,
  TUNING,
} from './config.js';
import { distance } from './physics.js';
import { nearestPlayer } from './players.js';

function attackDirection(teamKey) {
  return teamKey === 'home' ? 1 : -1;
}

function ownGoalX(teamKey) {
  return teamKey === 'home' ? PITCH.left : PITCH.right;
}

function enemyGoalX(teamKey) {
  return teamKey === 'home' ? PITCH.right : PITCH.left;
}

export class TeamBrain {
  constructor(teamKey) {
    this.team = teamKey;
    this.timer = 0;
    this.plan = new Map(); // player number -> {x, y} target, refreshed on a beat
  }

  think(dt, game) {
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = TUNING.aiReaction;
    const { ball, players } = game;
    const mine = players.filter((p) => p.team === this.team);
    const theirs = players.filter((p) => p.team !== this.team);
    const carrier = players.find((p) => p.hasBall);
    const weHaveIt = carrier && carrier.team === this.team;
    const dir = attackDirection(this.team);

    for (const p of mine) {
      if (p.controlled) continue; // the human drives this one
      if (p.role === 'GK') {
        this.planGoalkeeper(p, ball, game);
        continue;
      }
      if (weHaveIt && carrier === p) {
        this.planCarrier(p, ball, theirs, game);
      } else if (weHaveIt) {
        this.planSupport(p, ball, dir, game);
      } else {
        this.planDefend(p, ball, carrier, mine, game);
      }
    }
  }

  planGoalkeeper(p, ball, game) {
    // Stand on the line between the ball and the middle of our goal,
    // a few steps off the line so a shot can be cut out.
    const gx = ownGoalX(this.team);
    const t = 0.22;
    const x = gx + (ball.x - gx) * t;
    const y = PITCH_CENTER_Y + (ball.y - PITCH_CENTER_Y) * 0.42;
    const clampedX = this.team === 'home'
      ? Math.max(PITCH.left - 12, Math.min(PITCH.left + 46, x))
      : Math.max(PITCH.right - 46, Math.min(PITCH.right + 12, x));
    this.plan.set(p.number, {
      x: clampedX,
      y: Math.max(PITCH.top + 20, Math.min(PITCH.bottom - 20, y)),
      speed: TUNING.gkDiveSpeed,
    });
  }

  planCarrier(p, ball, theirs, game) {
    // Dribble upfield, but pass when an opponent gets too close and a
    // teammate is open, and shoot once inside range.
    const gx = enemyGoalX(this.team);
    const distToGoal = Math.hypot(gx - p.x, PITCH_CENTER_Y - p.y);
    const nearestFoe = nearestPlayer(theirs, p.x, p.y);
    if (distToGoal < 300 && p.canKick()) {
      game.shoot(p);
      return;
    }
    if (nearestFoe.distance < 46 && p.canKick()) {
      const mate = this.openTeammate(p, game);
      if (mate) {
        game.pass(p, mate);
        return;
      }
    }
    // Head for goal, bending away from the nearest opponent.
    const away = nearestFoe.player
      ? { x: p.x - nearestFoe.player.x, y: p.y - nearestFoe.player.y }
      : { x: 0, y: 0 };
    const awayLen = Math.hypot(away.x, away.y) || 1;
    const dir = attackDirection(this.team);
    this.plan.set(p.number, {
      x: p.x + dir * 120 + (away.x / awayLen) * 40,
      y: PITCH_CENTER_Y + (p.y - PITCH_CENTER_Y) * 0.55 + (away.y / awayLen) * 40,
      speed: TUNING.walkSpeed,
    });
  }

  openTeammate(p, game) {
    const mates = game.players.filter(
      (q) => q.team === this.team && q !== p && q.role !== 'GK',
    );
    let best = null;
    let bestScore = -Infinity;
    for (const mate of mates) {
      // Prefer a teammate ahead of the ball and far from opponents.
      const ahead = (mate.x - p.x) * attackDirection(this.team);
      const foe = nearestPlayer(
        game.players.filter((q) => q.team !== this.team),
        mate.x,
        mate.y,
      );
      const score = ahead * 0.6 + foe.distance * 1.4;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    return best;
  }

  planSupport(p, ball, dir, game) {
    // Shift the formation toward the ball and push upfield, but keep
    // width so a pass always has somewhere to go.
    const shiftX = (ball.x - PITCH_CENTER_X) * 0.45;
    const shiftY = (ball.y - PITCH_CENTER_Y) * 0.25;
    const home = p.home;
    const x = home.x + shiftX + dir * 60;
    const y = home.y + shiftY;
    this.plan.set(p.number, {
      x: Math.max(PITCH.left + 20, Math.min(PITCH.right - 20, x)),
      y: Math.max(PITCH.top + 20, Math.min(PITCH.bottom - 20, y)),
      speed: TUNING.walkSpeed * 0.85,
    });
  }

  planDefend(p, ball, carrier, mine, game) {
    const foes = game.players.filter((q) => q.team !== this.team);
    const closest = nearestPlayer(mine, ball.x, ball.y);
    if (closest.player === p) {
      // The closest player presses the ball; sprint if it is close.
      const d = distance(p, ball);
      this.plan.set(p.number, {
        x: ball.x,
        y: ball.y,
        speed: d < 220 ? TUNING.sprintSpeed : TUNING.walkSpeed,
      });
      return;
    }
    // Everyone else drops goalside of the ball, between it and our goal.
    const gx = ownGoalX(this.team);
    const t = 0.55;
    const x = ball.x + (gx - ball.x) * t * 0.45 + (p.home.x - ball.x) * 0.25;
    const y = ball.y + (PITCH_CENTER_Y - ball.y) * 0.3 + (p.home.y - ball.y) * 0.25;
    this.plan.set(p.number, {
      x: Math.max(PITCH.left + 16, Math.min(PITCH.right - 16, x)),
      y: Math.max(PITCH.top + 16, Math.min(PITCH.bottom - 16, y)),
      speed: TUNING.walkSpeed * 0.9,
    });
  }

  // Run every frame: steer each AI player toward its current plan.
  drive(dt, game) {
    for (const p of game.players) {
      if (p.team !== this.team || p.controlled) continue;
      const target = this.plan.get(p.number);
      if (!target) continue;
      p.moveToward(target.x, target.y, target.speed, dt);
    }
  }
}
