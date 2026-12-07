// Senja Strikers — render.js
// One job: everything the eye sees. The pitch and its markings, the
// stands and the crowd, the goals and nets, the players and the ball
// (with its shadow, so a rising shot reads), the scoreboard and clock,
// and the big banners for goals, half time and full time.

import {
  BALL_RADIUS,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  GOAL_DEPTH,
  GOAL_MOUTH_HALF,
  PITCH,
  PITCH_CENTER_X,
  PITCH_CENTER_Y,
  PLAYER_RADIUS,
  TEAMS,
  mulberry32,
} from './config.js';

const CROWD_COLORS = ['#ffd9a0', '#ffb3c1', '#b3d9ff', '#c8f7c5', '#f7f7f7', '#ffe066', '#e0aaff'];
const STRIPES = 12;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.crowd = this.buildCrowd();
  }

  buildCrowd() {
    const rng = mulberry32(20261207);
    const dots = [];
    // Top, bottom and side stands, plus the corners.
    const areas = [
      { x0: 10, y0: 6, x1: 1270, y1: 54 },
      { x0: 10, y0: 666, x1: 1270, y1: 714 },
      { x0: 6, y0: 60, x1: 90, y1: 660 },
      { x0: 1190, y0: 60, x1: 1274, y1: 660 },
    ];
    for (const a of areas) {
      const count = Math.floor(((a.x1 - a.x0) * (a.y1 - a.y0)) / 260);
      for (let i = 0; i < count; i++) {
        dots.push({
          x: a.x0 + rng() * (a.x1 - a.x0),
          y: a.y0 + rng() * (a.y1 - a.y0),
          r: 2.2 + rng() * 2.4,
          color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)],
          phase: rng() * Math.PI * 2,
          jump: 0.6 + rng() * 0.9,
        });
      }
    }
    return dots;
  }

  draw(game) {
    const ctx = this.ctx;
    this.drawStands(ctx, game);
    this.drawPitch(ctx);
    this.drawGoals(ctx);
    this.drawPlayers(ctx, game);
    this.drawBall(ctx, game);
    this.drawConfetti(ctx, game);
    this.drawScoreboard(ctx, game);
    this.drawBottomBar(ctx, game);
    if (game.state === 'title') this.drawTitle(ctx, game);
    if (game.state === 'goal') this.drawGoalBanner(ctx, game);
    if (game.state === 'halftime') this.drawCenterBanner(ctx, 'HALF TIME', game.halftimeMessage());
    if (game.state === 'fulltime') this.drawFullTime(ctx, game);
  }

  drawStands(ctx, game) {
    ctx.fillStyle = '#12233d';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    // Floodlight glow at the corners.
    const glow = ctx.createRadialGradient(60, 30, 10, 60, 30, 260);
    glow.addColorStop(0, 'rgba(255, 244, 200, 0.20)');
    glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 320, 300);
    const glow2 = ctx.createRadialGradient(1220, 30, 10, 1220, 30, 260);
    glow2.addColorStop(0, 'rgba(255, 244, 200, 0.20)');
    glow2.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glow2;
    ctx.fillRect(960, 0, 320, 300);
    // The crowd: each dot bounces higher the more excited the stands are.
    const excitement = game.crowdExcitement;
    const t = game.time;
    for (const d of this.crowd) {
      const bounce = Math.max(0, Math.sin(t * 6 + d.phase)) * excitement * 7 * d.jump;
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y - bounce, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Advertising boards between the stands and the pitch.
    ctx.fillStyle = '#0b1526';
    ctx.fillRect(96, 58, 1088, 6);
    ctx.fillRect(96, 650, 1088, 6);
    // Board text lives left and right of the scoreboard, never under it,
    // each on a dark chip so the crowd dots never swallow it.
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    const leftText = 'SENJA STRIKERS';
    const rightText = 'MAKE.FUN';
    const leftW = ctx.measureText(leftText).width;
    const rightW = ctx.measureText(rightText).width;
    ctx.fillStyle = 'rgba(8, 18, 34, 0.85)';
    this.roundRect(ctx, 108, 30, leftW + 16, 20, 5);
    ctx.fill();
    this.roundRect(ctx, 1172 - rightW - 16, 30, rightW + 16, 20, 5);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.textAlign = 'left';
    ctx.fillText(leftText, 116, 41);
    ctx.textAlign = 'right';
    ctx.fillText(rightText, 1164, 41);
  }

  drawPitch(ctx) {
    // Mown stripes.
    for (let i = 0; i < STRIPES; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#2f9e44' : '#2b8f3e';
      const x = PITCH.left + (i * (PITCH.right - PITCH.left)) / STRIPES;
      ctx.fillRect(x, PITCH.top, (PITCH.right - PITCH.left) / STRIPES + 1, PITCH.bottom - PITCH.top);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 2;
    // Outer boundary.
    ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
    // Halfway line and centre circle + spot.
    ctx.beginPath();
    ctx.moveTo(PITCH_CENTER_X, PITCH.top);
    ctx.lineTo(PITCH_CENTER_X, PITCH.bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(PITCH_CENTER_X, PITCH_CENTER_Y, 78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(PITCH_CENTER_X, PITCH_CENTER_Y, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes, six-yard boxes and penalty spots, both ends.
    for (const side of [1, -1]) {
      const edgeX = side === 1 ? PITCH.left : PITCH.right;
      const dir = side === 1 ? 1 : -1;
      ctx.strokeRect(
        Math.min(edgeX, edgeX + dir * 150), PITCH_CENTER_Y - 150, 150, 300,
      );
      ctx.strokeRect(
        Math.min(edgeX, edgeX + dir * 58), PITCH_CENTER_Y - 88, 58, 176,
      );
      ctx.beginPath();
      ctx.arc(edgeX + dir * 105, PITCH_CENTER_Y, 70, side === 1 ? -Math.PI * 0.42 : Math.PI * 0.58, side === 1 ? Math.PI * 0.42 : Math.PI * 1.42);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(edgeX + dir * 105, PITCH_CENTER_Y, 4, 0, Math.PI * 2);
      ctx.fill();
      // Corner arcs.
      ctx.beginPath();
      ctx.arc(edgeX, PITCH.top, 14, side === 1 ? 0 : Math.PI / 2, side === 1 ? Math.PI / 2 : Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(edgeX, PITCH.bottom, 14, side === 1 ? -Math.PI / 2 : Math.PI, side === 1 ? 0 : Math.PI * 1.5);
      ctx.stroke();
    }
  }

  drawGoals(ctx) {
    for (const side of ['left', 'right']) {
      const x = side === 'left' ? PITCH.left : PITCH.right;
      const dir = side === 'left' ? -1 : 1;
      // Net: a shallow box behind the line, drawn with a mesh.
      ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.fillRect(
        Math.min(x, x + dir * GOAL_DEPTH),
        PITCH_CENTER_Y - GOAL_MOUTH_HALF,
        GOAL_DEPTH,
        GOAL_MOUTH_HALF * 2,
      );
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const gx = x + (dir * GOAL_DEPTH * i) / 4;
        ctx.beginPath();
        ctx.moveTo(gx, PITCH_CENTER_Y - GOAL_MOUTH_HALF);
        ctx.lineTo(gx, PITCH_CENTER_Y + GOAL_MOUTH_HALF);
        ctx.stroke();
      }
      for (let i = 0; i <= 6; i++) {
        const gy = PITCH_CENTER_Y - GOAL_MOUTH_HALF + (GOAL_MOUTH_HALF * 2 * i) / 6;
        ctx.beginPath();
        ctx.moveTo(Math.min(x, x + dir * GOAL_DEPTH), gy);
        ctx.lineTo(Math.max(x, x + dir * GOAL_DEPTH), gy);
        ctx.stroke();
      }
      // Posts and crossbar.
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 3, PITCH_CENTER_Y - GOAL_MOUTH_HALF - 3, 6, 8);
      ctx.fillRect(x - 3, PITCH_CENTER_Y + GOAL_MOUTH_HALF - 5, 6, 8);
      ctx.fillRect(Math.min(x, x + dir * GOAL_DEPTH) - 2, PITCH_CENTER_Y - GOAL_MOUTH_HALF - 4, GOAL_DEPTH + 4, 5);
    }
  }

  drawPlayers(ctx, game) {
    // Shadows first, then bodies, so nobody's shadow covers a teammate.
    for (const p of game.players) this.drawPlayerShadow(ctx, p);
    for (const p of game.players) this.drawPlayer(ctx, p, game);
  }

  drawPlayerShadow(ctx, p) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.beginPath();
    ctx.ellipse(p.x + 3, p.y + PLAYER_RADIUS - 2, PLAYER_RADIUS * 0.9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPlayer(ctx, p, game) {
    const team = TEAMS[p.team];
    const jump = p.celebrating > 0 ? Math.abs(Math.sin(p.celebrating * 10)) * 10 : 0;
    const y = p.y - jump;
    // Control ring for the human's player, plus a small direction arrow.
    if (p.controlled) {
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, y, PLAYER_RADIUS + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.moveTo(p.x + p.facingX * (PLAYER_RADIUS + 16), y + p.facingY * (PLAYER_RADIUS + 16));
      ctx.lineTo(
        p.x + p.facingX * (PLAYER_RADIUS + 6) - p.facingY * 5,
        y + p.facingY * (PLAYER_RADIUS + 6) + p.facingX * 5,
      );
      ctx.lineTo(
        p.x + p.facingX * (PLAYER_RADIUS + 6) + p.facingY * 5,
        y + p.facingY * (PLAYER_RADIUS + 6) - p.facingX * 5,
      );
      ctx.closePath();
      ctx.fill();
    }
    // Body: kit circle with trim ring, head, and shirt number.
    ctx.fillStyle = team.kitDark;
    ctx.beginPath();
    ctx.arc(p.x, y, PLAYER_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.kit;
    ctx.beginPath();
    ctx.arc(p.x, y, PLAYER_RADIUS - 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = team.trim;
    ctx.beginPath();
    ctx.arc(p.x, y - 4, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222222';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.number), p.x, y + 5);
    // A tiny stamina arc under a sprinting player.
    if (p.stamina < 99 && p.controlled) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, y, PLAYER_RADIUS + 11, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * p.stamina) / 100);
      ctx.stroke();
    }
    // Goalkeeper gloves: white dots on the hands side.
    if (p.role === 'GK') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x - 8, y + 6, 3, 0, Math.PI * 2);
      ctx.arc(p.x + 8, y + 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBall(ctx, game) {
    const b = game.ball;
    // The shadow stays on the grass and shrinks as the ball rises,
    // which is what makes a shot read as rising.
    const h = Math.min(1, b.z / 90);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.32 - h * 0.18})`;
    ctx.beginPath();
    ctx.ellipse(b.x + 2, b.y + 3, BALL_RADIUS * (1 - h * 0.35), BALL_RADIUS * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    const y = b.y - b.z;
    ctx.fillStyle = '#f8f9fa';
    ctx.beginPath();
    ctx.arc(b.x, y, BALL_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Patches that spin with the ball, so speed is visible.
    ctx.fillStyle = '#222222';
    const a = b.spin;
    for (let i = 0; i < 3; i++) {
      const ang = a + (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(ang) * 4.5, y + Math.sin(ang) * 4.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // A faint trail when the ball is flying fast.
    if (b.speed() > 420) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * 0.045, y - b.vy * 0.045);
      ctx.lineTo(b.x, y);
      ctx.stroke();
    }
  }

  drawConfetti(ctx, game) {
    if (!game.confetti.length) return;
    for (const c of game.confetti) {
      ctx.fillStyle = c.color;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillRect(-3, -2, 6, 4);
      ctx.restore();
    }
  }

  drawScoreboard(ctx, game) {
    const w = 460;
    const h = 44;
    const x = (CANVAS_WIDTH - w) / 2;
    const y = 8;
    ctx.fillStyle = 'rgba(8, 18, 34, 0.88)';
    this.roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = TEAMS.home.kit;
    ctx.fillText('SENJA', x + 118, y + h / 2 + 1);
    ctx.textAlign = 'left';
    ctx.fillStyle = TEAMS.away.kit;
    ctx.fillText('LAUT', x + w - 118, y + h / 2 + 1);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${game.score.home}  -  ${game.score.away}`, x + w / 2, y + h / 2 + 1);
    // Clock + half, under the score.
    ctx.fillStyle = 'rgba(8, 18, 34, 0.88)';
    this.roundRect(ctx, x + w / 2 - 92, y + h + 4, 184, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(`${game.clockText()}   ${game.halfLabel()}`, x + w / 2, y + h + 17);
  }

  drawBottomBar(ctx, game) {
    if (game.state === 'title' || game.state === 'fulltime') return;
    const p = game.controlledPlayer();
    ctx.textBaseline = 'middle';
    // Stamina bar for the controlled player.
    if (p) {
      const w = 170;
      const x = 16;
      const y = CANVAS_HEIGHT - 30;
      ctx.fillStyle = 'rgba(8, 18, 34, 0.8)';
      this.roundRect(ctx, x - 6, y - 11, w + 12, 22, 6);
      ctx.fill();
      ctx.fillStyle = '#222';
      ctx.fillRect(x, y - 6, w, 12);
      const frac = Math.max(0, p.stamina / 100);
      ctx.fillStyle = frac > 0.35 ? '#51cf66' : '#ffa94d';
      ctx.fillRect(x, y - 6, w * frac, 12);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`SPRINT  #${p.number}`, x + w + 16, y + 1);
    }
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('WASD gerak  •  SHIFT sprint  •  X oper  •  SPASI tembak  •  Klik: oper ke arah klik  •  M bisu', CANVAS_WIDTH - 16, CANVAS_HEIGHT - 19);
  }

  drawTitle(ctx, game) {
    ctx.fillStyle = 'rgba(6, 14, 28, 0.62)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('SENJA STRIKERS', CANVAS_WIDTH / 2, 218);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('Sepak bola lima lawan lima di bawah lampu stadion', CANVAS_WIDTH / 2, 268);
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillStyle = '#d7e3f4';
    ctx.fillText('SENJA FC  vs  LAUT FC  •  2 babak × 45 menit  •  Gol terbanyak menang', CANVAS_WIDTH / 2, 302);
    // Controls card.
    ctx.fillStyle = 'rgba(8, 18, 34, 0.9)';
    this.roundRect(ctx, CANVAS_WIDTH / 2 - 300, 336, 600, 132, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText('WASD / panah — gerak     SHIFT — sprint (stamina)', CANVAS_WIDTH / 2, 366);
    ctx.fillText('X — oper ke teman     SPASI — tembak ke gawang', CANVAS_WIDTH / 2, 394);
    ctx.fillText('Klik mouse — oper ke arah klik (klik dekat gawang = tembak)', CANVAS_WIDTH / 2, 422);
    ctx.fillText('R — ulang pertandingan     M — bisu', CANVAS_WIDTH / 2, 450);
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 24px system-ui, sans-serif';
    const pulse = 0.7 + 0.3 * Math.sin(game.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillText('Tekan ENTER atau klik untuk kick-off', CANVAS_WIDTH / 2, 516);
    ctx.globalAlpha = 1;
    void game;
  }

  drawGoalBanner(ctx, game) {
    const t = game.stateTimer;
    const pop = Math.min(1, t * 4);
    ctx.save();
    ctx.translate(CANVAS_WIDTH / 2, 250);
    ctx.scale(pop, pop);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.strokeText('GOOOL!', 0, 0);
    ctx.fillStyle = '#ffe066';
    ctx.fillText('GOOOL!', 0, 0);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(game.lastGoalText, 0, 62);
    ctx.restore();
  }

  drawCenterBanner(ctx, title, sub) {
    ctx.fillStyle = 'rgba(6, 14, 28, 0.55)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.fillText(title, CANVAS_WIDTH / 2, 320);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#d7e3f4';
    ctx.fillText(sub, CANVAS_WIDTH / 2, 368);
  }

  drawFullTime(ctx, game) {
    ctx.fillStyle = 'rgba(6, 14, 28, 0.72)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 60px system-ui, sans-serif';
    ctx.fillText('FULL TIME', CANVAS_WIDTH / 2, 240);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(`SENJA ${game.score.home}  -  ${game.score.away} LAUT`, CANVAS_WIDTH / 2, 312);
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillStyle = '#d7e3f4';
    ctx.fillText(game.resultText(), CANVAS_WIDTH / 2, 360);
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Tekan R atau klik untuk main lagi', CANVAS_WIDTH / 2, 420);
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
