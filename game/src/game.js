// game.js — the match itself: screens, rounds, combat resolution, combos,
// super meter, the crumbling ring, slow-motion KO and the staged showcase
// frames used for screenshots (real game state, rendered by the same code).

import {
  VIEW_W, VIEW_H, GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN, SUPER_MAX,
  FIGHTERS, STAGE, ROUND_INTRO_FRAMES, FIGHT_FRAMES,
  KO_SLOWMO_FRAMES, ROUND_END_FRAMES, MOVES,
} from './config.js';
import { Fighter } from './fighter.js';
import { RingFloor, Crowd, Effects, Wave } from './stage.js';

export const SCREENS = ['title', 'select', 'intro', 'fight', 'roundEnd', 'matchEnd'];

export class Game {
  constructor(sound) {
    this.sound = sound;
    this.screen = 'title';
    this.time = 0;
    this.p1 = new Fighter(FIGHTERS.ember, 1, 420);
    this.p2 = new Fighter(FIGHTERS.frost, -1, 860);
    this.floor = new RingFloor();
    this.crowd = new Crowd();
    this.fx = new Effects();
    this.roundNumber = 1;
    this.timer = ROUND_TIME;
    this.timerFrames = 0;
    this.screenFrame = 0;
    this.hitstop = 0;
    this.timeScale = 1;
    this.slowmoLeft = 0;
    this.koWinner = null;
    this.matchWinner = null;
    this.roundEndReason = '';
    this.select = { p1Choice: 'ember', p2Choice: 'frost', p1Locked: false, p2Locked: false };
    this.demo = false;   // CPU vs CPU attract mode
    this.frozen = false; // staged screenshot frame: render, never advance
    this.botCooldown = { p1: 0, p2: 0 };
  }

  startMatch() {
    this.p1 = new Fighter(FIGHTERS[this.select.p1Choice], 1, 420);
    this.p2 = new Fighter(FIGHTERS[this.select.p2Choice], -1, 860);
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.roundNumber = 1;
    this.startRound();
  }

  startRound() {
    this.floor.reset();
    this.fx.clear();
    this.crowd.excitement = 0.3;
    this.p1.resetForRound(420);
    this.p2.resetForRound(860);
    this.timer = ROUND_TIME;
    this.timerFrames = 0;
    this.hitstop = 0;
    this.timeScale = 1;
    this.slowmoLeft = 0;
    this.koWinner = null;
    this.roundEndReason = '';
    this.screen = 'intro';
    this.screenFrame = 0;
    this.sound.roundStart();
  }

  // ------------------------------------------------------------ input routing
  update(kb, pad1, pad2, clicker) {
    if (this.frozen) return; // staged screenshot frame: render, never advance
    this.time++;
    this.crowd.update();
    this.fx.update();
    if (this.screen === 'title') {
      if (kb.wasPressed('Enter') || kb.wasPressed('Space') || clicker.clicked) {
        this.sound.unlock();
        this.sound.select();
        this.screen = 'select';
        this.screenFrame = 0;
        this.select = { p1Choice: 'ember', p2Choice: 'frost', p1Locked: false, p2Locked: false };
      }
      return;
    }

    if (this.screen === 'select') {
      this.updateSelect(kb, pad1, pad2);
      return;
    }

    if (this.screen === 'matchEnd') {
      if (kb.wasPressed('Enter')) {
        this.screen = 'title';
        this.screenFrame = 0;
      }
      return;
    }

    if (this.screen === 'intro') {
      this.screenFrame++;
      if (this.screenFrame > ROUND_INTRO_FRAMES + FIGHT_FRAMES) {
        this.screen = 'fight';
        this.screenFrame = 0;
      }
      return;
    }

    if (this.screen === 'roundEnd') {
      this.screenFrame++;
      // Winner celebrates; loser stays down.
      if (this.koWinner) this.koWinner.update(null, this.koWinner === this.p1 ? this.p2 : this.p1, null);
      if (this.screenFrame > ROUND_END_FRAMES) {
        if (this.p1.roundsWon >= ROUNDS_TO_WIN || this.p2.roundsWon >= ROUNDS_TO_WIN) {
          this.matchWinner = this.p1.roundsWon >= ROUNDS_TO_WIN ? this.p1 : this.p2;
          this.screen = 'matchEnd';
          this.screenFrame = 0;
        } else {
          this.roundNumber++;
          this.startRound();
        }
      }
      return;
    }

    // ---- fight screen ----
    if (this.slowmoLeft > 0) {
      this.slowmoLeft--;
      this.timeScale = 0.25;
      if (this.slowmoLeft === 0) {
        this.timeScale = 1;
        this.endRound('KO');
      }
    }
    if (this.hitstop > 0) {
      this.hitstop--;
      return; // frozen frames: hits read.
    }

    // Timer ticks once a second.
    this.timerFrames++;
    if (this.timerFrames >= 60) {
      this.timerFrames = 0;
      this.timer--;
      if (this.timer <= 0) {
        this.endRound('TIME');
        return;
      }
    }

    const p1Pad = this.demo ? this.botPad(this.p1, this.p2, 'p1') : pad1;
    const p2Pad = this.demo ? this.botPad(this.p2, this.p1, 'p2') : pad2;

    const events1 = this.p1.update(p1Pad, this.p2, this.floor);
    const events2 = this.p2.update(p2Pad, this.p1, this.floor);
    this.handleEvents(events1);
    this.handleEvents(events2);

    this.resolveHits(this.p1, this.p2);
    this.resolveHits(this.p2, this.p1);
    this.resolveWaves();

    // Passive super trickle keeps meters moving.
    this.p1.super = Math.min(SUPER_MAX, this.p1.super + 0.02);
    this.p2.super = Math.min(SUPER_MAX, this.p2.super + 0.02);

    // Ring-out check is raised inside Fighter.applyFloor via events.
    if (this.p1.state === 'fall' || this.p2.state === 'fall') {
      const fallen = this.p1.state === 'fall' ? this.p1 : this.p2;
      const winner = fallen === this.p1 ? this.p2 : this.p1;
      this.koWinner = winner;
      this.roundEndReason = 'RING-OUT';
      this.screen = 'roundEnd';
      this.screenFrame = 0;
      this.sound.ko();
      this.crowd.excite(1);
      this.crowd.cheer('RING-OUT!');
    }
  }

  updateSelect(kb, pad1, pad2) {
    const s = this.select;
    if (!s.p1Locked) {
      if (pad1 && kb.wasPressed('KeyA')) { s.p1Choice = s.p1Choice === 'ember' ? 'frost' : 'ember'; this.sound.select(); }
      if (pad1 && kb.wasPressed('KeyD')) { s.p1Choice = s.p1Choice === 'ember' ? 'frost' : 'ember'; this.sound.select(); }
      if (pad1 && kb.wasPressed('KeyF')) { s.p1Locked = true; this.sound.select(); }
    }
    if (!s.p2Locked) {
      if (pad2 && kb.wasPressed('ArrowLeft')) { s.p2Choice = s.p2Choice === 'ember' ? 'frost' : 'ember'; this.sound.select(); }
      if (pad2 && kb.wasPressed('ArrowRight')) { s.p2Choice = s.p2Choice === 'ember' ? 'frost' : 'ember'; this.sound.select(); }
      if (pad2 && kb.wasPressed('Comma')) { s.p2Locked = true; this.sound.select(); }
    }
    if (s.p1Locked && s.p2Locked) this.startMatch();
  }

  handleEvents(events) {
    for (const e of events) {
      if (e.type === 'whiff') this.sound.whiff();
      if (e.type === 'jump') { /* hop sound is the music */ }
      if (e.type === 'special') {
        this.sound.special();
        this.crowd.excite(0.5);
      }
      if (e.type === 'special-fire') {
        const f = e.fighter;
        const foe = f === this.p1 ? this.p2 : this.p1;
        this.fx.waves.push(new Wave(f.x + f.facing * 60, f.y - 80, f.facing, f.def.specialColor, f));
        this.fx.burst(f.x + f.facing * 60, f.y - 80, f.def.specialColor, 10, 5);
        this.fx.addShake(4);
      }
      if (e.type === 'ring-out') {
        this.crowd.excite(1);
        this.crowd.cheer('OFF THE RING!');
      }
    }
  }

  // Melee hit resolution: active frames + reach + facing.
  resolveHits(att, def) {
    if (!att.attackActiveFrame || att.attackHasHit) return;
    const m = att.move;
    const reach = m.reach * att.def.reach;
    const dx = (def.x - att.x) * att.facing;
    const vertical = Math.abs(def.y - att.y) < 110;
    if (dx > -10 && dx < reach && vertical) {
      att.attackHasHit = true;
      const wasBlocking = def.blocking && def.onGround;
      const result = def.takeHit(m.damage, m.knock, m.hitstun, att);
      att.super = Math.min(SUPER_MAX, att.super + m.super);
      this.hitstop = m.hitstop;
      this.fx.addShake(m === MOVES.kick ? 6 : 3);
      const hx = att.x + att.facing * reach * 0.7;
      const hy = att.y - 85;
      if (result === 'blocked') {
        this.sound.block();
        this.fx.burst(hx, hy, '#9fd8ff', 8, 4);
        this.fx.damageNumber(def.x, def.y - 150, 'BLOCK', '#9fd8ff');
      } else {
        if (m === MOVES.kick) this.sound.kick(); else this.sound.punch();
        this.fx.burst(hx, hy, att.def.glow, 16, 7);
        this.fx.damageNumber(def.x, def.y - 150, '-' + m.damage, '#ffd23f');
        this.crowd.excite(m === MOVES.kick ? 0.35 : 0.2);
        if (att.combo >= 5) this.crowd.cheer('COMBO ×' + att.combo + '!');
        // Heavy hits crack the ring under the victim.
        if (m === MOVES.kick || m === MOVES.special) {
          const tile = this.floor.crackAt(def.x);
          if (tile && tile.gone) {
            this.crowd.excite(0.6);
            this.crowd.cheer('THE RING BREAKS!');
            this.fx.burst(def.x, GROUND_Y + 20, '#c98a4b', 18, 6);
            this.sound.ko();
          }
        }
      }
      if (def.hp <= 0) this.startKo(att, def);
    }
  }

  resolveWaves() {
    for (const w of this.fx.waves) {
      const foe = w.owner === this.p1 ? this.p2 : this.p1;
      const dx = Math.abs(foe.x - w.x);
      if (dx < 55 && Math.abs(foe.y - 80 - w.y) < 90 && foe.state !== 'ko' && foe.state !== 'fall') {
        const result = foe.takeHit(22, 26, 26, w.owner);
        w.life = 0;
        this.fx.burst(w.x, w.y, w.color, 20, 8);
        this.fx.addShake(9);
        this.hitstop = 10;
        if (result === 'blocked') this.sound.block();
        else this.sound.kick();
        if (foe.hp <= 0) this.startKo(w.owner, foe);
      }
    }
  }

  startKo(winner, loser) {
    loser.startKo();
    winner.startWin();
    this.koWinner = winner;
    this.slowmoLeft = KO_SLOWMO_FRAMES;
    this.sound.ko();
    this.sound.cheer();
    this.crowd.excite(1);
    this.crowd.cheer('K.O.!');
    this.fx.addShake(14);
    this.fx.addFlash(8);
    this.fx.burst(loser.x, loser.y - 90, winner.def.glow, 30, 9);
  }

  endRound(reason) {
    if (reason === 'KO') {
      this.koWinner.roundsWon++;
      this.roundEndReason = 'K.O.';
    } else if (reason === 'TIME') {
      const winner = this.p1.hp === this.p2.hp ? null : (this.p1.hp > this.p2.hp ? this.p1 : this.p2);
      if (winner) {
        winner.roundsWon++;
        this.koWinner = winner;
        winner.startWin();
        this.roundEndReason = 'TIME UP';
      } else {
        this.roundEndReason = 'DRAW';
      }
    }
    this.screen = 'roundEnd';
    this.screenFrame = 0;
  }

  // ------------------------------------------------------------ demo bot
  // Movement is decided every frame; attacks / jumps / blocks only when the
  // decision cooldown expires, so the bot walks up and then trades blows.
  botPad(me, foe, key) {
    const dist = Math.abs(foe.x - me.x);
    const dir = foe.x > me.x ? 1 : -1;
    const cd = this.botCooldown;
    if (!this.botAction) this.botAction = { p1: 'none', p2: 'none' };
    if (cd[key] <= 0) {
      const r = Math.random();
      let action = 'none';
      if (dist < 115) {
        if (me.super >= 100 && r < 0.3) action = 'special';
        else if (r < 0.55) action = 'punch';
        else if (r < 0.8) action = 'kick';
        else action = 'block';
      } else if (r < 0.08) {
        action = 'jump';
      } else if (r < 0.14) {
        action = 'block';
      }
      this.botAction[key] = action;
      cd[key] = 16 + Math.floor(Math.random() * 20);
    } else {
      cd[key]--;
    }
    const action = this.botAction[key];
    const closing = dist > 120;
    return {
      axis: () => (closing ? dir : (action === 'block' ? 0 : (Math.random() < 0.15 ? -dir : 0))),
      jumpPressed: () => action === 'jump',
      blockHeld: () => action === 'block',
      punchPressed: () => action === 'punch',
      kickPressed: () => action === 'kick',
      specialPressed: () => action === 'special',
    };
  }

  // ------------------------------------------------------------ showcase staging
  // Builds a real fight state and freezes it, so a screenshot is a render of
  // the game's own code at a dramatic moment. Called from main.js by URL.
  stageShowcase(kind) {
    this.startMatch();
    this.screen = 'fight';
    this.screenFrame = 0;
    if (kind === 'ko') {
      // Poster frame: round 2, both supers full, P1 on a x12 combo, P2
      // reeling from the finishing kick, slow-mo KO banner, a tile down.
      this.roundNumber = 2;
      this.p1.roundsWon = 1;
      this.p2.roundsWon = 0;
      this.timer = 47;
      this.p1.hp = 62;
      this.p2.hp = 9;
      this.p1.super = 100;
      this.p2.super = 100;
      this.p1.combo = 12;
      this.p1.comboTimer = 90;
      this.p1.x = 560;
      this.p2.x = 700;
      this.p2.state = 'hit';
      this.p2.stateFrame = 3;
      this.p2.hitstunLeft = 14;
      this.p2.flash = 4;
      this.p1.state = 'kick';
      this.p1.stateFrame = 9;
      this.p1.facing = 1;
      this.p2.facing = -1;
      this.slowmoLeft = 60;
      this.timeScale = 0.25;
      this.koWinner = this.p1;
      this.floor.tiles[6].cracks = 2;
      this.floor.tiles[6].gone = true;
      this.floor.tiles[2].cracks = 2;
      this.crowd.excitement = 1;
      this.crowd.cheer('K.O.!');
      this.fx.burst(660, 470, '#ffb347', 26, 8);
      this.fx.damageNumber(700, 400, '-11', '#ffd23f');
      this.fx.addShake(6);
      this.fx.waves.push(new Wave(820, 480, 1, '#ff7a1a', this.p1));
    } else if (kind === 'fight') {
      // Mid-fight: round 1, both healthy, P1 mid-kick into P2's block.
      this.roundNumber = 1;
      this.timer = 63;
      this.p1.hp = 78;
      this.p2.hp = 84;
      this.p1.super = 65;
      this.p2.super = 42;
      this.p1.combo = 5;
      this.p1.comboTimer = 80;
      this.p1.x = 540;
      this.p2.x = 660;
      this.p1.state = 'kick';
      this.p1.stateFrame = 9;
      this.p1.facing = 1;
      this.p2.facing = -1;
      this.p2.state = 'block';
      this.p2.blocking = true;
      this.floor.tiles[5].cracks = 1;
      this.crowd.excitement = 0.7;
      this.fx.burst(640, 470, '#9fd8ff', 10, 5);
      this.fx.damageNumber(660, 410, 'BLOCK', '#9fd8ff');
    } else if (kind === 'intro') {
      this.roundNumber = 2;
      this.p1.roundsWon = 1;
      this.screen = 'intro';
      this.screenFrame = 95;
    } else if (kind === 'select') {
      this.screen = 'select';
      this.select = { p1Choice: 'ember', p2Choice: 'frost', p1Locked: true, p2Locked: false };
    } else if (kind === 'title') {
      this.screen = 'title';
    }
    this.frozen = true;
  }
}
