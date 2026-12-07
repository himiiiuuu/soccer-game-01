// Senja Strikers — input.js
// One job: turn the keyboard and the mouse into one clean input state
// the game loop can read: a move direction, and edge-triggered actions
// (pass, shoot, sprint, confirm, mute) that fire exactly once per press.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.moveX = 0;
    this.moveY = 0;
    this.sprint = false;
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseInside = false;
    // Edge-triggered actions, consumed by the game loop each frame.
    this.pressedPass = false;
    this.pressedShoot = false;
    this.pressedConfirm = false;
    this.pressedMute = false;
    this.pressedRestart = false;
    this.clicked = false;
    this.clickX = 0;
    this.clickY = 0;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    canvas.addEventListener('mousemove', (e) => this.onMouseMove(e));
    canvas.addEventListener('mouseleave', () => {
      this.mouseInside = false;
    });
    canvas.addEventListener('mousedown', (e) => this.onMouseDown(e));
    // Stop the page scrolling on arrows / space while playing.
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
    });
  }

  onKeyDown(e) {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    this.keys.add(k);
    if (k === 'x' || k === 'k') this.pressedPass = true;
    if (k === ' ' || k === 'z' || k === 'j') this.pressedShoot = true;
    if (k === 'enter') this.pressedConfirm = true;
    if (k === 'm') this.pressedMute = true;
    if (k === 'r') this.pressedRestart = true;
    this.recomputeMove();
  }

  onKeyUp(e) {
    this.keys.delete(e.key.toLowerCase());
    this.recomputeMove();
  }

  recomputeMove() {
    const left = this.keys.has('a') || this.keys.has('arrowleft');
    const right = this.keys.has('d') || this.keys.has('arrowright');
    const up = this.keys.has('w') || this.keys.has('arrowup');
    const down = this.keys.has('s') || this.keys.has('arrowdown');
    let x = (right ? 1 : 0) - (left ? 1 : 0);
    let y = (down ? 1 : 0) - (up ? 1 : 0);
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.SQRT2;
      x *= inv;
      y *= inv;
    }
    this.moveX = x;
    this.moveY = y;
    this.sprint = this.keys.has('shift');
  }

  canvasPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  onMouseMove(e) {
    const p = this.canvasPoint(e);
    this.mouseX = p.x;
    this.mouseY = p.y;
    this.mouseInside = true;
  }

  onMouseDown(e) {
    const p = this.canvasPoint(e);
    this.clickX = p.x;
    this.clickY = p.y;
    this.clicked = true;
    // A click during play is a pass toward the click; a click on the
    // opponent's goal mouth is a shot. The game loop decides which.
    this.pressedPass = true;
  }

  // Called at the end of each frame so a press never fires twice.
  endFrame() {
    this.pressedPass = false;
    this.pressedShoot = false;
    this.pressedConfirm = false;
    this.pressedMute = false;
    this.pressedRestart = false;
    this.clicked = false;
  }
}
