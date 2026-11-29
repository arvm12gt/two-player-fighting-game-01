// input.js — keyboard state for two players on one keyboard, plus mouse clicks.
// Tracks held keys and edge-triggered presses (consumed once per frame).

export class Keyboard {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.anyKey = null;
    this.onKeyDown = (e) => {
      if (e.repeat) return;
      this.held.add(e.code);
      this.pressed.add(e.code);
      this.anyKey = e.code;
      // Keep arrows / space from scrolling the page.
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
    };
    this.onKeyUp = (e) => this.held.delete(e.code);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  isHeld(code) { return this.held.has(code); }
  wasPressed(code) { return this.pressed.has(code); }
  endFrame() { this.pressed.clear(); this.anyKey = null; }
}

// Reads one player's mapped actions out of a Keyboard.
export class PlayerPad {
  constructor(keyboard, map) {
    this.kb = keyboard;
    this.map = map;
  }

  axis() {
    let a = 0;
    if (this.kb.isHeld(this.map.left)) a -= 1;
    if (this.kb.isHeld(this.map.right)) a += 1;
    return a;
  }

  jumpPressed() { return this.kb.wasPressed(this.map.jump); }
  blockHeld() { return this.kb.isHeld(this.map.block); }
  punchPressed() { return this.kb.wasPressed(this.map.punch); }
  kickPressed() { return this.kb.wasPressed(this.map.kick); }
  specialPressed() { return this.kb.wasPressed(this.map.special); }
}

// Simple click / tap tracker for menu buttons.
export class Clicker {
  constructor(canvas) {
    this.x = -1;
    this.y = -1;
    this.clicked = false;
    canvas.addEventListener('pointerdown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.y = (e.clientY - r.top) * (canvas.height / r.height);
      this.clicked = true;
    });
  }

  inside(x, y, w, h) {
    return this.clicked && this.x >= x && this.x <= x + w && this.y >= y && this.y <= y + h;
  }

  endFrame() { this.clicked = false; }
}
