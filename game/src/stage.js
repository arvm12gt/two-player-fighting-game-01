// stage.js — the crumbling ring floor, the cheering crowd and hit particles.
// The floor is eight tiles: heavy impacts crack them, three cracks drops one
// and opens a ring-out gap. The crowd reacts to the excitement of the fight.

import { GROUND_Y, STAGE } from './config.js';

export class FloorTile {
  constructor(index, x, w) {
    this.index = index;
    this.x = x;
    this.w = w;
    this.cracks = 0;
    this.gone = false;
    this.dropY = 0;
  }

  crack() {
    if (this.gone) return false;
    this.cracks++;
    // Only the two edge tiles can drop: the ring-out hazard lives at the
    // corners. Middle tiles crack for show but hold.
    if (this.cracks >= STAGE.tileCracksToDrop && (this.index === 0 || this.index === STAGE.tiles - 1)) {
      this.gone = true;
      return true;
    }
    if (this.cracks > 2) this.cracks = 2;
    return false;
  }

  reset() {
    this.cracks = 0;
    this.gone = false;
    this.dropY = 0;
  }
}

export class RingFloor {
  constructor() {
    this.tiles = [];
    const left = 60;
    const w = (1280 - 120) / STAGE.tiles;
    for (let i = 0; i < STAGE.tiles; i++) {
      this.tiles.push(new FloorTile(i, left + i * w, w));
    }
  }

  tileAt(x) {
    for (const t of this.tiles) {
      if (x >= t.x && x < t.x + t.w) return t;
    }
    return null;
  }

  // Crack the tile under a point (a heavy landing spot). Returns the tile.
  crackAt(x) {
    const t = this.tileAt(x);
    if (t) t.crack();
    return t;
  }

  reset() { for (const t of this.tiles) t.reset(); }
  droppedCount() { return this.tiles.filter((t) => t.gone).length; }
  crackedCount() { return this.tiles.filter((t) => t.cracks > 0 && !t.gone).length; }
}

export class CrowdMember {
  constructor(x, y, hue) {
    this.x = x;
    this.y = y;
    this.baseY = y;
    this.hue = hue;
    this.phase = Math.random() * Math.PI * 2;
    this.excited = 0;
    this.armUp = Math.random() > 0.5;
  }

  update(excitement) {
    this.excited = Math.max(this.excited * 0.97, excitement);
    this.phase += 0.08 + this.excited * 0.25;
  }

  bounce() {
    return Math.abs(Math.sin(this.phase)) * (4 + this.excited * 16);
  }
}

export class Crowd {
  constructor() {
    this.members = [];
    this.excitement = 0;
    this.cheerText = '';
    this.cheerTimer = 0;
    const rows = [
      { y: 226, count: 26, hue: 0 },
      { y: 264, count: 30, hue: 1 },
      { y: 302, count: 34, hue: 2 },
    ];
    for (const row of rows) {
      for (let i = 0; i < row.count; i++) {
        const x = 40 + (i + 0.5) * ((1280 - 80) / row.count) + (Math.random() * 8 - 4);
        const palette = ['#e8b64c', '#7ec8e3', '#e38a7e', '#9be37e', '#c9a7e8', '#f2f2f2'];
        this.members.push(new CrowdMember(x, row.y, palette[(i + row.hue * 3) % palette.length]));
      }
    }
  }

  excite(amount) { this.excitement = Math.min(1, this.excitement + amount); }
  cheer(text) { this.cheerText = text; this.cheerTimer = 70; }

  update() {
    this.excitement *= 0.985;
    if (this.cheerTimer > 0) this.cheerTimer--;
    for (const m of this.members) m.update(this.excitement);
  }
}

// Floating hit sparks, damage numbers and the special projectile wave.
export class Particle {
  constructor(x, y, vx, vy, life, color, size, kind) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.life = life; this.maxLife = life;
    this.color = color; this.size = size; this.kind = kind || 'spark';
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    if (this.kind === 'spark') { this.vx *= 0.9; this.vy *= 0.9; }
    if (this.kind === 'ember') this.vy -= 0.12;
    this.life--;
  }
}

export class DamageNumber {
  constructor(x, y, text, color) {
    this.x = x; this.y = y; this.text = text; this.color = color; this.life = 55;
  }
  update() { this.y -= 1.1; this.life--; }
}

export class Wave {
  constructor(x, y, dir, color, owner) {
    this.x = x; this.y = y; this.dir = dir; this.color = color; this.owner = owner;
    this.speed = 11;
    this.life = 70;
    this.r = 22;
  }
  update() { this.x += this.speed * this.dir; this.life--; }
}

export class Effects {
  constructor() {
    this.particles = [];
    this.numbers = [];
    this.waves = [];
    this.shake = 0;
    this.flash = 0;
  }

  burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.particles.push(new Particle(x, y, Math.cos(a) * s, Math.sin(a) * s - 1, 22 + Math.random() * 14, color, 3 + Math.random() * 4, 'spark'));
    }
  }

  emberTrail(x, y, color) {
    this.particles.push(new Particle(x, y, (Math.random() - 0.5) * 2, -1 - Math.random() * 2, 30, color, 4 + Math.random() * 3, 'ember'));
  }

  damageNumber(x, y, text, color) {
    this.numbers.push(new DamageNumber(x, y, text, color));
  }

  addShake(amount) { this.shake = Math.min(16, this.shake + amount); }
  addFlash(frames) { this.flash = Math.max(this.flash, frames); }

  update() {
    this.particles = this.particles.filter((p) => { p.update(); return p.life > 0; });
    this.numbers = this.numbers.filter((n) => { n.update(); return n.life > 0; });
    this.waves = this.waves.filter((w) => { w.update(); return w.life > 0 && w.x > -40 && w.x < 1320; });
    this.shake *= 0.85;
    if (this.flash > 0) this.flash--;
  }

  clear() {
    this.particles = [];
    this.numbers = [];
    this.waves = [];
    this.shake = 0;
    this.flash = 0;
  }
}
