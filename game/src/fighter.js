// fighter.js — one combatant: movement, attacks, blocking, hit reactions and KO.
// A fighter is a small state machine driven once per frame by its pad (or a bot).

import { GROUND_Y, GRAVITY, MOVES } from './config.js';

export const FIGHTER_STATES = [
  'idle', 'walk', 'jump', 'punch', 'kick', 'special',
  'block', 'hit', 'ko', 'win', 'fall',
];

export class Fighter {
  constructor(def, side, x) {
    this.def = def;
    this.side = side; // 1 = faces right, -1 = faces left
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.hp = 100;
    this.super = 0;
    this.state = 'idle';
    this.stateFrame = 0;
    this.facing = side;
    this.onGround = true;
    this.blocking = false;
    this.attackHasHit = false;
    this.roundsWon = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.flash = 0;      // white hit flash frames
    this.walkPhase = 0;
    this.koFall = 0;     // KO tumble angle progress
  }

  get move() {
    if (this.state === 'punch') return MOVES.punch;
    if (this.state === 'kick') return MOVES.kick;
    if (this.state === 'special') return MOVES.special;
    return null;
  }

  get busy() {
    return ['punch', 'kick', 'special', 'hit', 'ko', 'fall'].includes(this.state);
  }

  get attackActiveFrame() {
    const m = this.move;
    if (!m) return false;
    const f = this.stateFrame;
    return f >= m.startup && f < m.startup + m.active;
  }

  resetForRound(x) {
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.hp = 100;
    this.state = 'idle';
    this.stateFrame = 0;
    this.onGround = true;
    this.blocking = false;
    this.attackHasHit = false;
    this.combo = 0;
    this.comboTimer = 0;
    this.flash = 0;
    this.koFall = 0;
  }

  startAttack(kind) {
    this.state = kind;
    this.stateFrame = 0;
    this.attackHasHit = false;
    if (kind === 'special') this.super = 0;
  }

  takeHit(damage, knock, hitstun, attacker) {
    if (this.state === 'ko' || this.state === 'fall') return false;
    if (this.blocking && this.onGround) {
      // Chip damage only, small pushback, no stun.
      this.hp = Math.max(0, this.hp - 1);
      this.x += knock * 0.4 * this.facing * -1;
      this.super = Math.min(100, this.super + 3);
      return 'blocked';
    }
    this.hp = Math.max(0, this.hp - damage);
    this.state = 'hit';
    this.stateFrame = 0;
    this.hitstunLeft = hitstun;
    this.x += knock * this.facing * -1;
    this.flash = 5;
    this.super = Math.min(100, this.super + 5);
    if (attacker) {
      attacker.combo += 1;
      attacker.comboTimer = 90;
      attacker.super = Math.min(100, attacker.super + (this.move ? 0 : 0));
    }
    return 'hit';
  }

  startKo() {
    this.state = 'ko';
    this.stateFrame = 0;
    this.koFall = 0;
    this.vy = -11;
    this.onGround = false;
  }

  startWin() {
    this.state = 'win';
    this.stateFrame = 0;
  }

  // One simulation step. pad may be null (bot / frozen). Returns events.
  update(pad, opponent, floor) {
    const events = [];
    this.stateFrame++;
    if (this.flash > 0) this.flash--;
    if (this.comboTimer > 0) {
      this.comboTimer--;
      if (this.comboTimer === 0) this.combo = 0;
    }

    if (this.state === 'ko' || this.state === 'fall') {
      this.koFall = Math.min(1, this.koFall + 0.06);
      this.vy += GRAVITY * 0.7;
      this.y += this.vy;
      this.x += this.vx;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
      }
      return events;
    }

    if (this.state === 'hit') {
      this.hitstunLeft--;
      this.x += this.vx;
      this.vx *= 0.8;
      if (this.hitstunLeft <= 0) {
        this.state = 'idle';
        this.stateFrame = 0;
      }
      this.applyFloor(floor, events);
      return events;
    }

    // Attack states run their own timeline, then recover.
    const m = this.move;
    if (m) {
      const total = m.startup + m.active + m.recovery;
      if (this.state === 'special' && this.stateFrame === m.startup) {
        events.push({ type: 'special-fire', fighter: this });
      }
      if (this.stateFrame >= total) {
        this.state = 'idle';
        this.stateFrame = 0;
      }
      this.applyFloor(floor, events);
      return events;
    }

    // Free control.
    this.facing = opponent.x >= this.x ? 1 : -1;
    if (!pad) { this.applyFloor(floor, events); return events; }

    this.blocking = pad.blockHeld() && this.onGround;
    if (this.blocking) {
      this.state = 'block';
      this.vx = 0;
    } else if (pad.jumpPressed() && this.onGround) {
      this.state = 'jump';
      this.vy = -this.def.jumpVel;
      this.onGround = false;
      events.push({ type: 'jump', fighter: this });
    } else if (pad.punchPressed()) {
      this.startAttack('punch');
      events.push({ type: 'whiff', fighter: this });
    } else if (pad.kickPressed()) {
      this.startAttack('kick');
      events.push({ type: 'whiff', fighter: this });
    } else if (pad.specialPressed() && this.super >= 100) {
      this.startAttack('special');
      events.push({ type: 'special', fighter: this });
    } else {
      const ax = pad.axis();
      if (ax !== 0 && this.onGround) {
        this.state = 'walk';
        this.walkPhase += 0.25;
        this.x += ax * this.def.walkSpeed;
      } else if (this.onGround) {
        this.state = 'idle';
      }
    }

    // Gravity and landing.
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      const ax = pad.axis();
      this.x += ax * this.def.walkSpeed * 0.55;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        this.state = 'idle';
        this.stateFrame = 0;
      }
    }

    this.applyFloor(floor, events);
    return events;
  }

  // Falling through a dropped floor tile ends the round by ring-out.
  // Only a fighter knocked back (in hitstun) over an open gap falls: the
  // gap is a corner hazard you get thrown into, never a trap you walk into.
  applyFloor(floor, events) {
    if (!floor) return;
    const tile = floor.tileAt(this.x);
    if (this.onGround && tile && tile.gone && this.y >= GROUND_Y && this.state === 'hit') {
      this.state = 'fall';
      this.stateFrame = 0;
      this.vy = 0;
      this.onGround = false;
      events.push({ type: 'ring-out', fighter: this });
    }
    // Keep fighters inside the arena walls.
    this.x = Math.max(70, Math.min(1210, this.x));
  }
}
