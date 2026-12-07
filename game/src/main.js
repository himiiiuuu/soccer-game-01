// Senja Strikers — main.js
// One job: run the match. The state machine (title, play, goal,
// halftime, full time), the clock, possession and switching the human
// between teammates, and the human's own pass and shoot. Everything
// visual is render.js, every decision is ai.js, the ball is physics.js.

import {
  BALL_RADIUS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  DISPLAY_HALF_MINUTES,
  GOAL_MOUTH_HALF,
  HALF_SECONDS,
  PITCH,
  PITCH_CENTER_X,
  PITCH_CENTER_Y,
  PLAYER_RADIUS,
  TEAMS,
  TUNING,
  mulberry32,
} from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Ball, distance } from './physics.js';
import { makeTeam, nearestPlayer } from './players.js';
import { TeamBrain } from './ai.js';
import { Renderer } from './render.js';
import { applyShot } from './demo.js';

const DISPLAY_PER_HALF = DISPLAY_HALF_MINUTES * 60; // 2700 display seconds
const CLOCK_RATE = DISPLAY_PER_HALF / HALF_SECONDS; // display seconds per real second

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.input = new Input(canvas);
    this.sound = new SoundBank();
    this.renderer = new Renderer(canvas);
    this.players = [...makeTeam('home'), ...makeTeam('away')];
    this.ball = new Ball();
    this.brains = {
      home: new TeamBrain('home'),
      away: new TeamBrain('away'),
    };
    this.state = 'title';
    this.stateTimer = 0;
    this.time = 0;
    this.elapsed = 0; // display seconds inside the current half
    this.half = 1;
    this.score = { home: 0, away: 0 };
    this.carrier = null;
    this.crowdExcitement = 0.15;
    this.confetti = [];
    this.lastGoalText = '';
    this.frozen = false; // demo screenshots hold one frame
    this.kickoffTeam = 'home';
    this.shotName = new URLSearchParams(window.location.search).get('shot') || '';
    this.startMatch();
    this.state = 'title';
  }

  startMatch() {
    this.score = { home: 0, away: 0 };
    this.half = 1;
    this.elapsed = 0;
    this.kickoffTeam = 'home';
    this.confetti = [];
    this.crowdExcitement = 0.15;
    this.lastGoalText = '';
    this.resetKickoff();
  }

  resetKickoff() {
    for (const p of this.players) {
      p.resetToHome();
      p.controlled = false;
    }
    this.ball.resetKickoff(this.kickoffTeam);
    this.carrier = null;
    // The kickoff team's forward starts with the ball at his feet.
    const taker = this.players.find(
      (p) => p.team === this.kickoffTeam && p.role === 'FW' && p.y < PITCH_CENTER_Y,
    );
    if (taker) {
      taker.x = PITCH_CENTER_X - (this.kickoffTeam === 'home' ? 30 : -30);
      taker.y = PITCH_CENTER_Y;
      this.giveBall(taker);
    }
    this.pickControlled();
    this.state = 'play';
    this.stateTimer = 0;
  }

  giveBall(player) {
    if (this.carrier) this.carrier.hasBall = false;
    this.carrier = player;
    player.hasBall = true;
    this.ball.lastTouch = player.team;
  }

  takeBall() {
    if (this.carrier) this.carrier.hasBall = false;
    this.carrier = null;
  }

  controlledPlayer() {
    return this.players.find((p) => p.controlled) || null;
  }

  // The human always plays SENJA FC. Control follows the ball: the
  // carrier when we have it, else the outfield player nearest the ball.
  pickControlled() {
    for (const p of this.players) p.controlled = false;
    let pick = null;
    if (this.carrier && this.carrier.team === 'home') {
      pick = this.carrier;
    } else {
      const outfield = this.players.filter((p) => p.team === 'home' && p.role !== 'GK');
      pick = nearestPlayer(outfield, this.ball.x, this.ball.y).player;
    }
    if (pick) pick.controlled = true;
  }

  clockText() {
    const total = (this.half - 1) * DISPLAY_PER_HALF + this.elapsed;
    const mm = Math.floor(total / 60);
    const ss = Math.floor(total % 60);
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }

  halfLabel() {
    if (this.state === 'fulltime') return 'FULL TIME';
    return this.half === 1 ? '1ST HALF' : '2ND HALF';
  }

  halftimeMessage() {
    return `SENJA ${this.score.home}  -  ${this.score.away} LAUT  •  Babak kedua segera dimulai`;
  }

  resultText() {
    if (this.score.home > this.score.away) return 'SENJA FC menang di Stadion Senja!';
    if (this.score.away > this.score.home) return 'LAUT FC mencuri kemenangan tandang.';
    return 'Imbang — kedua tim berbagi poin di Stadion Senja.';
  }

  // ---- actions the human and the AI both use ----

  pass(from, target) {
    if (!from.canKick()) return;
    from.markKick();
    const leadX = target.x + target.vx * TUNING.passLead;
    const leadY = target.y + target.vy * TUNING.passLead;
    const dx = leadX - this.ball.x;
    const dy = leadY - this.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    this.takeBall();
    this.ball.kick((dx / d) * TUNING.passSpeed, (dy / d) * TUNING.passSpeed, 0, from.team);
    this.sound.thump(0.7);
  }

  // A ground pass toward a point (used by mouse clicks).
  passToward(from, x, y) {
    if (!from.canKick()) return;
    from.markKick();
    const dx = x - this.ball.x;
    const dy = y - this.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    this.takeBall();
    this.ball.kick((dx / d) * TUNING.passSpeed, (dy / d) * TUNING.passSpeed, 0, from.team);
    this.sound.thump(0.7);
  }

  shoot(from, aimX = null, aimY = null) {
    if (!from.canKick()) return;
    from.markKick();
    const goalX = from.team === 'home' ? PITCH.right : PITCH.left;
    const tx = aimX !== null ? aimX : goalX;
    // Aim inside the mouth: near the far post when shooting from an
    // angle, near the middle when straight on.
    const ty = aimY !== null
      ? aimY
      : PITCH_CENTER_Y + (from.y > PITCH_CENTER_Y ? -1 : 1) * GOAL_MOUTH_HALF * 0.45;
    const dx = tx - this.ball.x;
    const dy = ty - this.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    this.takeBall();
    this.ball.kick(
      (dx / d) * TUNING.shootSpeed,
      (dy / d) * TUNING.shootSpeed,
      TUNING.shootRise,
      from.team,
    );
    this.sound.thump(1);
  }

  bestPassTarget(from) {
    const mates = this.players.filter(
      (p) => p.team === from.team && p !== from && p.role !== 'GK',
    );
    const dir = from.team === 'home' ? 1 : -1;
    let best = null;
    let bestScore = -Infinity;
    for (const mate of mates) {
      const ahead = (mate.x - from.x) * dir;
      const foe = nearestPlayer(
        this.players.filter((p) => p.team !== from.team),
        mate.x,
        mate.y,
      );
      const score = ahead * 0.7 + foe.distance * 1.2 - distance(from, mate) * 0.15;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    return best;
  }

  spawnConfetti(x, y) {
    const rng = mulberry32(77);
    const colors = ['#ffe066', '#ff7a1a', '#1f6bff', '#ffffff', '#51cf66', '#ff6b9d'];
    this.confetti = [];
    for (let i = 0; i < 160; i++) {
      this.confetti.push({
        x: x + (rng() - 0.5) * 260,
        y: y + (rng() - 0.5) * 160 - 40,
        vx: (rng() - 0.5) * 60,
        vy: 40 + rng() * 90,
        rot: rng() * Math.PI * 2,
        vr: (rng() - 0.5) * 6,
        color: colors[Math.floor(rng() * colors.length)],
      });
    }
  }

  onGoal(scoringTeam) {
    this.score[scoringTeam] += 1;
    this.takeBall();
    this.state = 'goal';
    this.stateTimer = 0;
    this.crowdExcitement = 1;
    const scorerName = TEAMS[scoringTeam].name;
    this.lastGoalText = `${scorerName} mencetak gol!`;
    const goalX = scoringTeam === 'home' ? PITCH.right : PITCH.left;
    this.spawnConfetti(goalX - (scoringTeam === 'home' ? 60 : -60), PITCH_CENTER_Y);
    for (const p of this.players) {
      if (p.team === scoringTeam) p.celebrating = 2.2;
    }
    this.sound.horn();
    this.sound.cheer(3);
    this.sound.whistle(1);
    // The team that conceded kicks off next.
    this.kickoffTeam = scoringTeam === 'home' ? 'away' : 'home';
  }

  // ---- per-frame update ----

  frame(dt) {
    this.time += dt;
    if (this.frozen) {
      this.renderer.draw(this);
      return;
    }
    this.crowdExcitement += (0.15 - this.crowdExcitement) * dt * 0.25;
    this.updateConfetti(dt);

    if (this.state === 'title') {
      if (this.input.pressedConfirm || this.input.clicked) {
        this.sound.unlock();
        this.sound.whistle(1);
        this.state = 'play';
      }
      this.idleDrift(dt);
      this.renderer.draw(this);
      this.input.endFrame();
      return;
    }

    if (this.state === 'fulltime') {
      if (this.input.pressedRestart || this.input.clicked) {
        this.startMatch();
      }
      this.renderer.draw(this);
      this.input.endFrame();
      return;
    }

    if (this.state === 'goal') {
      this.stateTimer += dt;
      this.stepPlayers(dt, true);
      this.ball.step(dt);
      if (this.stateTimer >= TUNING.goalCelebrateSeconds) this.resetKickoff();
      this.renderer.draw(this);
      this.input.endFrame();
      return;
    }

    if (this.state === 'halftime') {
      this.stateTimer += dt;
      if (this.stateTimer >= TUNING.halftimeSeconds) {
        this.half = 2;
        this.elapsed = 0;
        this.kickoffTeam = 'away';
        this.resetKickoff();
      }
      this.renderer.draw(this);
      this.input.endFrame();
      return;
    }

    // state === 'play'
    this.stateTimer += dt;
    this.elapsed += dt * CLOCK_RATE;
    if (this.elapsed >= DISPLAY_PER_HALF) {
      this.elapsed = DISPLAY_PER_HALF;
      if (this.half === 1) {
        this.state = 'halftime';
        this.stateTimer = 0;
        this.sound.whistle(2);
      } else {
        this.state = 'fulltime';
        this.stateTimer = 0;
        this.sound.whistle(3);
        this.sound.cheer(2);
      }
      this.renderer.draw(this);
      this.input.endFrame();
      return;
    }

    if (this.input.pressedMute) this.sound.toggleMute();
    if (this.input.pressedRestart) {
      this.startMatch();
      this.renderer.draw(this);
      this.input.endFrame();
      return;
    }

    this.handleHumanInput(dt);
    this.brains.home.think(dt, this);
    this.brains.away.think(dt, this);
    this.brains.home.drive(dt, this);
    this.brains.away.drive(dt, this);
    this.stepPlayers(dt, false);

    // The ball: carried, loose, or flying after a kick.
    if (this.carrier) {
      const c = this.carrier;
      const d = TUNING.dribbleDistance;
      this.ball.x = c.x + c.facingX * d;
      this.ball.y = c.y + c.facingY * d;
      this.ball.z = 0;
      this.ball.vx = c.vx;
      this.ball.vy = c.vy;
    } else {
      const scored = this.ball.step(dt);
      if (scored) {
        this.onGoal(scored);
        this.renderer.draw(this);
        this.input.endFrame();
        return;
      }
      this.tryCollectBall();
    }
    this.pickControlled();
    this.renderer.draw(this);
    this.input.endFrame();
  }

  // Players drift gently on the title screen so it feels alive.
  idleDrift(dt) {
    for (const p of this.players) {
      p.x = p.home.x + Math.sin(this.time * 0.7 + p.number) * 6;
      p.y = p.home.y + Math.cos(this.time * 0.5 + p.number * 1.7) * 5;
    }
  }

  stepPlayers(dt, celebrating) {
    for (const p of this.players) {
      if (!celebrating) p.step(dt);
      else {
        p.x += p.vx * dt * 0.2;
        p.y += p.vy * dt * 0.2;
      }
    }
    // Keep bodies apart.
    for (let i = 0; i < this.players.length; i++) {
      for (let j = i + 1; j < this.players.length; j++) {
        this.players[i].separateFrom(this.players[j]);
      }
    }
  }

  tryCollectBall() {
    if (this.ball.z > 26 || this.ball.speed() > 640) return;
    const near = nearestPlayer(this.players, this.ball.x, this.ball.y);
    if (near.distance < PLAYER_RADIUS + BALL_RADIUS + 6) {
      this.giveBall(near.player);
      this.sound.thump(0.35);
    }
  }

  handleHumanInput(dt) {
    const p = this.controlledPlayer();
    if (!p) return;
    const input = this.input;
    p.moveDirection(input.moveX, input.moveY, input.sprint, dt);
    if (!this.carrier || this.carrier !== p) return;
    if (input.pressedPass) {
      if (input.clicked) {
        const nearGoal = this.clickIsShot(input.clickX, input.clickY, p.team);
        if (nearGoal) this.shoot(p, input.clickX, input.clickY);
        else this.passToward(p, input.clickX, input.clickY);
      } else {
        const target = this.bestPassTarget(p);
        if (target) this.pass(p, target);
      }
    }
    if (input.pressedShoot) this.shoot(p);
  }

  clickIsShot(x, y, teamKey) {
    const goalX = teamKey === 'home' ? PITCH.right : PITCH.left;
    const nearX = teamKey === 'home' ? x > goalX - 130 : x < goalX + 130;
    return nearX && Math.abs(y - PITCH_CENTER_Y) < GOAL_MOUTH_HALF + 70;
  }

  updateConfetti(dt) {
    for (const c of this.confetti) {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      c.vy += 30 * dt;
    }
    this.confetti = this.confetti.filter((c) => c.y < CANVAS_HEIGHT + 20);
  }
}

function boot() {
  const canvas = document.getElementById('pitch');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const game = new Game(canvas);
  if (game.shotName) applyShot(game, game.shotName);
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    game.frame(dt);
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  // Expose the game for the browser console and for play-testing.
  window.senjaGame = game;
}

boot();
