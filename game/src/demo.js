// Senja Strikers — demo.js
// One job: frozen showcase moments for the screenshots. A `?shot=`
// query picks a moment — kickoff, open play, a goal celebration or
// full time — and the game arranges its players, ball, score and clock
// exactly there, then holds the frame so a screenshot catches the
// game at its best. These are the game's own states, rendered by the
// same loop that plays the match.

import { PITCH, PITCH_CENTER_X, PITCH_CENTER_Y } from './config.js';

export const SHOT_NAMES = ['kickoff', 'play', 'goal', 'fulltime'];

// Apply a demo moment to a fresh game. Returns true when a known
// moment was applied; the game then pauses on that frame.
export function applyShot(game, name) {
  if (!SHOT_NAMES.includes(name)) return false;
  if (name === 'kickoff') {
    game.startMatch();
    game.state = 'title';
    return true;
  }
  if (name === 'play') {
    game.startMatch();
    game.score = { home: 1, away: 0 };
    game.elapsed = 34 * 60 + 12; // 34:12 on the display clock
    game.half = 1;
    game.state = 'play';
    game.ball.place(PITCH_CENTER_X - 60, PITCH_CENTER_Y + 40);
    const fw = game.players.find((p) => p.team === 'home' && p.role === 'FW' && p.y > PITCH_CENTER_Y);
    const mate = game.players.find((p) => p.team === 'home' && p.role === 'FW' && p !== fw);
    const foe = game.players.find((p) => p.team === 'away' && p.role === 'DF');
    if (fw) {
      fw.x = PITCH_CENTER_X - 40;
      fw.y = PITCH_CENTER_Y + 40;
      fw.hasBall = true;
      game.carrier = fw;
    }
    if (mate) {
      mate.x = PITCH_CENTER_X + 130;
      mate.y = PITCH_CENTER_Y - 70;
    }
    if (foe) {
      foe.x = PITCH_CENTER_X + 10;
      foe.y = PITCH_CENTER_Y + 90;
    }
    game.frozen = true;
    return true;
  }
  if (name === 'goal') {
    game.startMatch();
    game.score = { home: 2, away: 1 };
    game.elapsed = 22 * 60 + 32; // 67:32 on the display clock (half 2)
    game.half = 2;
    game.state = 'goal';
    game.stateTimer = 1.1; // banner fully popped, confetti mid-air
    game.lastGoalText = 'SENJA FC membalikkan keadaan!';
    game.crowdExcitement = 1;
    game.ball.place(PITCH.right - 12, PITCH_CENTER_Y + 10);
    game.spawnConfetti(PITCH.right - 60, PITCH_CENTER_Y);
    for (const p of game.players) {
      if (p.team === 'home') p.celebrating = 1.4;
    }
    const scorer = game.players.find((p) => p.team === 'home' && p.role === 'FW');
    if (scorer) {
      scorer.x = PITCH.right - 110;
      scorer.y = PITCH_CENTER_Y - 30;
    }
    game.frozen = true;
    return true;
  }
  // fulltime
  game.startMatch();
  game.score = { home: 2, away: 1 };
  game.elapsed = 45 * 60; // 90:00 on the display clock (end of half 2)
  game.half = 2;
  game.state = 'fulltime';
  game.crowdExcitement = 0.5;
  game.ball.place(PITCH_CENTER_X, PITCH_CENTER_Y);
  game.frozen = true;
  return true;
}
