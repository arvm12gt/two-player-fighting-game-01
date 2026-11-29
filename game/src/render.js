// render.js — every pixel of Ember Clash is drawn here with canvas vectors:
// the neon harbor arena, the crumbling ring, the crowd, two distinct fighters
// and the full HUD (health, super, timer, pips, combo, mission, controls).

import { VIEW_W, VIEW_H, GROUND_Y, STAGE } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
  }

  // ------------------------------------------------------------ backdrop
  drawArena(crowd, time) {
    const ctx = this.ctx;
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    sky.addColorStop(0, '#0b1030');
    sky.addColorStop(0.45, '#1b1445');
    sky.addColorStop(0.75, '#3a1c4d');
    sky.addColorStop(1, '#120a24');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Harbor skyline + cranes.
    ctx.fillStyle = '#0a0d22';
    const buildings = [60, 150, 260, 380, 520, 660, 800, 930, 1060, 1180];
    const heights = [120, 90, 150, 100, 170, 110, 140, 95, 160, 105];
    for (let i = 0; i < buildings.length; i++) {
      ctx.fillRect(buildings[i], 210 - heights[i], 86, heights[i]);
    }
    // Crane silhouettes.
    ctx.strokeStyle = '#0a0d22';
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(300, 210); ctx.lineTo(300, 40); ctx.lineTo(430, 40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(940, 210); ctx.lineTo(940, 55); ctx.lineTo(810, 55); ctx.stroke();
    // Neon windows.
    const winColors = ['#ff5a1f', '#22c8f5', '#ffd23f', '#ff4d6d'];
    for (let i = 0; i < 46; i++) {
      const bx = buildings[i % buildings.length] + 8 + ((i * 37) % 70);
      const by = 210 - heights[i % heights.length] + 12 + ((i * 53) % 70);
      ctx.fillStyle = winColors[i % winColors.length];
      ctx.globalAlpha = 0.55 + 0.35 * Math.sin(time * 0.05 + i);
      ctx.fillRect(bx, by, 7, 9);
    }
    ctx.globalAlpha = 1;

    // Stands sit below the HUD band (which ends at y ~176), so the crowd
    // never collides with health bars, super meters or the mission line.
    ctx.fillStyle = '#241a3d';
    ctx.fillRect(0, 186, VIEW_W, 150);
    ctx.fillStyle = '#1a1230';
    ctx.fillRect(0, 186, VIEW_W, 10);
    // Neon marquee on the stands fascia.
    ctx.save();
    ctx.font = '700 16px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#ff2e88';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ff7ad9';
    ctx.fillText('★ NEON HARBOR ARENA — DOCK 7 ★', VIEW_W / 2, 208);
    ctx.restore();

    this.drawCrowd(crowd);
  }

  drawCrowd(crowd) {
    const ctx = this.ctx;
    for (const m of crowd.members) {
      const bounce = m.bounce();
      const y = m.baseY - bounce;
      ctx.fillStyle = m.hue;
      ctx.beginPath();
      ctx.arc(m.x, y, 9, 0, Math.PI * 2);
      ctx.fill();
      // Body.
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(m.x - 8, y + 8, 16, 12);
      // Raised arms when excited.
      if (m.excited > 0.35) {
        ctx.strokeStyle = m.hue;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(m.x - 6, y + 8);
        ctx.lineTo(m.x - 12, y - 8 - bounce * 0.4);
        ctx.moveTo(m.x + 6, y + 8);
        ctx.lineTo(m.x + 12, y - 8 - bounce * 0.4);
        ctx.stroke();
      }
    }
    if (crowd.cheerTimer > 0 && crowd.cheerText) {
      ctx.save();
      ctx.font = '900 30px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.globalAlpha = Math.min(1, crowd.cheerTimer / 30);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ff2e88';
      ctx.lineWidth = 6;
      const cx = VIEW_W / 2 + Math.sin(crowd.cheerTimer * 0.3) * 6;
      ctx.strokeText(crowd.cheerText, cx, 152);
      ctx.fillText(crowd.cheerText, cx, 152);
      ctx.restore();
    }
  }

  drawFloor(floor) {
    const ctx = this.ctx;
    // Apron shadow under the ring.
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(40, GROUND_Y + 46, VIEW_W - 80, 60);
    for (const t of floor.tiles) {
      if (t.gone) {
        // Open gap: dark hole with warning glow.
        ctx.fillStyle = '#05030d';
        ctx.fillRect(t.x + 2, GROUND_Y, t.w - 4, 46);
        ctx.strokeStyle = '#ff2e2e';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.strokeRect(t.x + 4, GROUND_Y + 2, t.w - 8, 42);
        ctx.setLineDash([]);
        ctx.fillStyle = '#ff2e2e';
        ctx.font = '700 11px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GAP!', t.x + t.w / 2, GROUND_Y + 28);
        continue;
      }
      const grad = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y + 46);
      grad.addColorStop(0, '#7a5a34');
      grad.addColorStop(0.25, '#5d4225');
      grad.addColorStop(1, '#3c2a16');
      ctx.fillStyle = grad;
      ctx.fillRect(t.x + 1, GROUND_Y, t.w - 2, 46);
      ctx.strokeStyle = '#2a1c0e';
      ctx.lineWidth = 2;
      ctx.strokeRect(t.x + 1, GROUND_Y, t.w - 2, 46);
      // Neon edge strip.
      ctx.fillStyle = t.cracks > 0 ? '#ff9d00' : '#22c8f5';
      ctx.fillRect(t.x + 1, GROUND_Y, t.w - 2, 4);
      // Cracks.
      if (t.cracks > 0) {
        ctx.strokeStyle = '#1c1006';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(t.x + t.w * 0.3, GROUND_Y + 6);
        ctx.lineTo(t.x + t.w * 0.45, GROUND_Y + 24);
        ctx.lineTo(t.x + t.w * 0.35, GROUND_Y + 44);
        if (t.cracks >= 2) {
          ctx.moveTo(t.x + t.w * 0.7, GROUND_Y + 6);
          ctx.lineTo(t.x + t.w * 0.6, GROUND_Y + 30);
          ctx.lineTo(t.x + t.w * 0.75, GROUND_Y + 44);
        }
        ctx.stroke();
        ctx.fillStyle = '#ffdd55';
        ctx.font = '900 12px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('CRACKED', t.x + t.w / 2, GROUND_Y + 62);
      }
    }
  }

  // ------------------------------------------------------------ fighters
  drawFighter(f, time) {
    const ctx = this.ctx;
    const def = f.def;
    const dir = f.facing;
    ctx.save();
    ctx.translate(f.x, f.y);

    if (f.state === 'ko' || f.state === 'fall') {
      // Lying flat, tumbled.
      const ang = (f.state === 'fall' ? -0.5 : -1.35) * dir * Math.min(1, 0.3 + f.koFall);
      ctx.rotate(ang);
      ctx.translate(0, -6);
      this.drawBody(f, def, dir, 'ko', time);
      ctx.restore();
      // Dizzy stars.
      if (f.state === 'ko') {
        ctx.save();
        ctx.fillStyle = '#ffd23f';
        ctx.font = '900 20px Arial, sans-serif';
        ctx.textAlign = 'center';
        const sx = f.x + 30 * dir;
        ctx.fillText('✦', sx + Math.sin(time * 0.15) * 8, f.y - 150);
        ctx.fillText('✦', sx - 14, f.y - 132 + Math.cos(time * 0.12) * 5);
        ctx.restore();
      }
      return;
    }

    const bob = f.state === 'idle' ? Math.sin(time * 0.09 + f.x) * 2 : 0;
    ctx.translate(0, bob);
    this.drawBody(f, def, dir, f.state, time);
    ctx.restore();

    // Hit flash overlay.
    if (f.flash > 0) {
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(f.x, f.y - 70, 34, 66, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawBody(f, def, dir, state, time) {
    const ctx = this.ctx;
    const H = def.height;
    const hipY = -H * 0.45;
    const shoulderY = -H * 0.82;
    const headY = -H * 0.95;
    const frame = f.stateFrame;

    // Pose angles.
    let lean = 0, legF = 0, legB = 0, armF = 0.5, armB = 0.5, armExt = 0, legExt = 0, crouch = 0;
    if (state === 'walk') {
      const s = Math.sin(f.walkPhase);
      legF = s * 0.55; legB = -s * 0.55; armF = 0.4 + s * 0.2; armB = 0.4 - s * 0.2;
    } else if (state === 'jump') {
      legF = 0.9; legB = -0.5; armF = -0.4; armB = -0.7;
    } else if (state === 'punch') {
      const p = Math.min(1, frame / 5);
      armExt = p * 46;
      lean = 0.18; legF = 0.25; legB = -0.3;
    } else if (state === 'kick') {
      const p = frame < 8 ? frame / 8 : 1 - Math.max(0, frame - 13) / 10;
      legExt = Math.max(0, p) * 52;
      lean = -0.22; armF = -0.5; armB = 0.6;
    } else if (state === 'special') {
      armExt = 30; lean = 0.28; legF = 0.4; legB = -0.4;
    } else if (state === 'block') {
      armF = 1.1; armB = 1.1; crouch = 6; lean = -0.08;
    } else if (state === 'hit') {
      lean = -0.3; armF = -0.8; armB = -0.9; legF = -0.2; legB = 0.3;
    } else if (state === 'win') {
      armF = -2.4; armB = 0.3; lean = 0.06;
    } else if (state === 'ko') {
      lean = 0; armF = 0.3; armB = -0.4; legF = 0.15; legB = -0.1;
    }

    const hipX = 0;
    const hip = { x: hipX, y: hipY + crouch };
    const shoulder = { x: hip.x + lean * 40, y: shoulderY + crouch };
    const head = { x: shoulder.x + lean * 26, y: headY + crouch };

    // Special aura.
    if (state === 'special') {
      ctx.save();
      ctx.globalAlpha = 0.5 + 0.3 * Math.sin(time * 0.4);
      ctx.fillStyle = def.specialColor;
      ctx.beginPath();
      ctx.ellipse(hip.x, hip.y - 40, 58, 74, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Legs.
    const footFY = 0;
    const footFX = hip.x + Math.sin(legF) * 26 + legExt * dir;
    const footFY2 = legExt > 0 ? -34 : 0;
    limb(ctx, hip.x, hip.y, footFX, footFY + footFY2, 11, '#1e1b2e');
    limb(ctx, hip.x, hip.y, hip.x + Math.sin(legB) * 26, footFY, 11, '#171423');
    // Shoes.
    ctx.fillStyle = def.dark;
    ctx.beginPath(); ctx.arc(footFX, footFY + footFY2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hip.x + Math.sin(legB) * 26, footFY, 7, 0, Math.PI * 2); ctx.fill();

    // Torso.
    limb(ctx, hip.x, hip.y, shoulder.x, shoulder.y, 26, def.color);
    // Belt.
    ctx.fillStyle = def.dark;
    ctx.fillRect(hip.x - 15, hip.y - 5, 30, 8);

    // Back arm.
    const handB = { x: shoulder.x - dir * 16, y: shoulder.y + 34 + Math.sin(armB) * 10 };
    limb(ctx, shoulder.x, shoulder.y, handB.x, handB.y, 9, def.dark);
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(handB.x, handB.y, 7, 0, Math.PI * 2); ctx.fill();

    // Front arm (extended on punch / special).
    const handF = {
      x: shoulder.x + dir * (18 + armExt) + Math.sin(armF) * 8,
      y: shoulder.y + 26 + Math.cos(armF) * 12,
    };
    limb(ctx, shoulder.x, shoulder.y, handF.x, handF.y, 10, def.color);
    ctx.fillStyle = def.dark;
    ctx.beginPath(); ctx.arc(handF.x, handF.y, 9, 0, Math.PI * 2); ctx.fill();

    // Head.
    ctx.fillStyle = def.skin;
    ctx.beginPath(); ctx.arc(head.x, head.y, 15, 0, Math.PI * 2); ctx.fill();
    // Hair / crest: Ember gets flame spikes, Frost gets ice spikes.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    if (def.id === 'ember') {
      ctx.moveTo(head.x - 14, head.y - 6);
      ctx.lineTo(head.x - 18, head.y - 26);
      ctx.lineTo(head.x - 6, head.y - 16);
      ctx.lineTo(head.x - 2, head.y - 32);
      ctx.lineTo(head.x + 6, head.y - 16);
      ctx.lineTo(head.x + 16, head.y - 24);
      ctx.lineTo(head.x + 14, head.y - 4);
    } else {
      ctx.moveTo(head.x - 14, head.y - 8);
      ctx.lineTo(head.x - 20, head.y - 22);
      ctx.lineTo(head.x - 8, head.y - 14);
      ctx.lineTo(head.x - 4, head.y - 30);
      ctx.lineTo(head.x + 4, head.y - 14);
      ctx.lineTo(head.x + 18, head.y - 22);
      ctx.lineTo(head.x + 13, head.y - 6);
    }
    ctx.closePath();
    ctx.fill();
    // Eyes.
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.arc(head.x + dir * 6, head.y - 1, 2.4, 0, Math.PI * 2); ctx.fill();
    // Headband.
    ctx.fillStyle = def.glow;
    ctx.fillRect(head.x - 15, head.y - 8, 30, 4);
  }

  drawWave(w) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalAlpha = Math.min(1, w.life / 25);
    ctx.fillStyle = w.color;
    ctx.shadowColor = w.color;
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawEffects(fx) {
    const ctx = this.ctx;
    for (const w of fx.waves) this.drawWave(w);
    for (const p of fx.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      if (p.kind === 'spark') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 0.4);
        ctx.fillRect(-p.size, -1.5, p.size * 2, 3);
        ctx.fillRect(-1.5, -p.size, 3, p.size * 2);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    for (const n of fx.numbers) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, n.life / 20);
      ctx.font = '900 26px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 5;
      ctx.strokeText(n.text, n.x, n.y);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, n.x, n.y);
      ctx.restore();
    }
  }

  // ------------------------------------------------------------ HUD
  healthBar(ctx, x, y, w, hp, color, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    rr(ctx, x - 3, y - 3, w + 6, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#3a0d12';
    rr(ctx, x, y, w, 22, 4);
    ctx.fill();
    const pct = Math.max(0, hp / 100);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#ffd23f');
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, color);
    ctx.fillStyle = grad;
    const fw = Math.max(0, w * pct);
    if (flip) {
      rr(ctx, x + w - fw, y, fw, 22, 4);
    } else {
      rr(ctx, x, y, fw, 22, 4);
    }
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    rr(ctx, x, y, w, 22, 4);
    ctx.stroke();
  }

  superBar(ctx, x, y, w, val, color, full, flip) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    rr(ctx, x - 2, y - 2, w + 4, 14, 5);
    ctx.fill();
    ctx.fillStyle = '#101830';
    rr(ctx, x, y, w, 10, 4);
    ctx.fill();
    const fw = Math.max(0, w * (val / 100));
    ctx.fillStyle = full ? '#ffffff' : color;
    if (full) {
      ctx.shadowColor = color;
      ctx.shadowBlur = 12;
    }
    if (flip) {
      rr(ctx, x + w - fw, y, fw, 10, 4);
    } else {
      rr(ctx, x, y, fw, 10, 4);
    }
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#cfe8ff';
    ctx.lineWidth = 1;
    rr(ctx, x, y, w, 10, 4);
    ctx.stroke();
    if (full) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 11px Arial, sans-serif';
      if (flip) {
        ctx.textAlign = 'right';
        ctx.fillText('SUPER READY!', x - 8, y + 10);
      } else {
        ctx.textAlign = 'left';
        ctx.fillText('SUPER READY!', x + w + 8, y + 10);
      }
    }
  }

  drawHUD(game) {
    const ctx = this.ctx;
    const p1 = game.p1;
    const p2 = game.p2;

    // Name plates.
    ctx.textAlign = 'left';
    ctx.font = '900 20px Arial, sans-serif';
    ctx.fillStyle = p1.def.color;
    ctx.fillText('P1 · ' + p1.def.name, 24, 30);
    ctx.fillStyle = '#fff';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillText(p1.def.fullName + ' — ' + p1.def.title, 24, 48);
    ctx.textAlign = 'right';
    ctx.font = '900 20px Arial, sans-serif';
    ctx.fillStyle = p2.def.color;
    ctx.fillText(p2.def.name + ' · P2', 1256, 30);
    ctx.fillStyle = '#fff';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillText(p2.def.title + ' — ' + p2.def.fullName, 1256, 48);

    // Health bars.
    this.healthBar(ctx, 24, 58, 430, p1.hp, p1.def.color, false);
    this.healthBar(ctx, 826, 58, 430, p2.hp, p2.def.color, true);
    // HP numbers.
    ctx.font = '900 15px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff';
    ctx.fillText(Math.ceil(p1.hp) + ' HP', 24, 100);
    ctx.textAlign = 'right';
    ctx.fillText(Math.ceil(p2.hp) + ' HP', 1256, 100);

    // Round pips.
    for (let i = 0; i < 2; i++) {
      ctx.fillStyle = i < p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(30 + i * 22, 116, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i < p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(1250 - i * 22, 116, 8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.font = '700 11px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText('ROUNDS WON', 80, 120);
    ctx.textAlign = 'right';
    ctx.fillText('ROUNDS WON', 1200, 120);

    // Timer octagon.
    ctx.save();
    ctx.translate(640, 76);
    ctx.fillStyle = '#0b1030';
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 8) + (i * Math.PI) / 4;
      const px = Math.cos(a) * 42;
      const py = Math.sin(a) * 42;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = game.timer <= 10 ? '#ff4d4d' : '#fff';
    ctx.font = '900 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.ceil(game.timer)), 0, 2);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';

    // Super meters.
    this.superBar(ctx, 24, 132, 300, p1.super, p1.def.specialColor, p1.super >= 100, false);
    this.superBar(ctx, 956, 132, 300, p2.super, p2.def.specialColor, p2.super >= 100, true);
    ctx.font = '700 11px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText('SUPER · ' + p1.def.specialName, 24, 160);
    ctx.textAlign = 'right';
    ctx.fillText(p2.def.specialName + ' · SUPER', 1256, 160);

    // Mission line.
    ctx.textAlign = 'center';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('MISSION: FIRST TO ' + 2 + ' ROUNDS WINS THE MATCH  ·  ROUND ' + game.roundNumber + ' OF THE NIGHT', 640, 176);

    // Combo popups sit in the open floor band beside the fighters, clear of
    // the crowd rows above and the floor below.
    if (p1.combo >= 2) this.drawCombo(ctx, 140, 385, p1.combo, p1.def.color, 'P1');
    if (p2.combo >= 2) this.drawCombo(ctx, 1140, 385, p2.combo, p2.def.color, 'P2');

    // Stage + hazard status.
    ctx.textAlign = 'left';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillStyle = '#cfe8ff';
    const dropped = game.floor.droppedCount();
    const cracked = game.floor.crackedCount();
    ctx.fillText(STAGE.name + ' — ' + STAGE.sub, 24, 668);
    ctx.fillStyle = dropped > 0 ? '#ff6b6b' : '#ffd23f';
    ctx.fillText('RING: ' + dropped + ' TILE' + (dropped === 1 ? '' : 'S') + ' DOWN · ' + cracked + ' CRACKED — MIND THE GAP!', 24, 688);

    // Controls hint.
    ctx.textAlign = 'center';
    ctx.font = '700 12px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('P1  A/D MOVE · W JUMP · S BLOCK · F PUNCH · G KICK · H SUPER      |      P2  ←/→ MOVE · ↑ JUMP · ↓ BLOCK · , PUNCH · . KICK · / SUPER      |      ENTER START · M MUTE', 640, 708);
  }

  drawCombo(ctx, x, y, n, color, who) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.06);
    ctx.textAlign = 'center';
    ctx.font = '900 15px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(who + ' COMBO', 0, -16);
    ctx.font = '900 44px Arial, sans-serif';
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.fillStyle = color;
    ctx.fillText('×' + n, 0, 26);
    ctx.shadowBlur = 0;
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(n >= 10 ? 'UNSTOPPABLE!' : n >= 5 ? 'ON FIRE!' : 'KEEP IT GOING', 0, 48);
    ctx.restore();
  }

  drawBanner(text, sub, color, big) {
    const ctx = this.ctx;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = '900 ' + (big || 84) + 'px Arial, sans-serif';
    ctx.shadowColor = color;
    ctx.shadowBlur = 30;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 10;
    ctx.strokeText(text, 640, 330);
    ctx.fillStyle = color;
    ctx.fillText(text, 640, 330);
    ctx.shadowBlur = 0;
    if (sub) {
      ctx.font = '700 22px Arial, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.strokeText(sub, 640, 372);
      ctx.fillText(sub, 640, 372);
    }
    ctx.restore();
  }

  // ------------------------------------------------------------ screens
  drawTitle(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5,3,16,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = '900 96px Arial, sans-serif';
    ctx.shadowColor = '#ff5a1f';
    ctx.shadowBlur = 34;
    ctx.fillStyle = '#ff5a1f';
    ctx.fillText('EMBER', 640, 250);
    ctx.shadowColor = '#22c8f5';
    ctx.fillStyle = '#22c8f5';
    ctx.fillText('CLASH', 640, 340);
    ctx.shadowBlur = 0;
    ctx.font = '700 22px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('TWO FIGHTERS · ONE KEYBOARD · ONE CRUMBLING RING', 640, 388);
    ctx.font = '700 17px Arial, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('EMBER VOSS vs FROST ILYA — first to 2 rounds takes the night at Neon Harbor Arena', 640, 420);
    const blink = Math.sin(game.time * 0.12) > 0;
    if (blink) {
      ctx.font = '900 26px Arial, sans-serif';
      ctx.fillStyle = '#fff';
      ctx.fillText('PRESS ENTER OR CLICK START', 640, 480);
    }
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H super', 640, 530);
    ctx.fillText('P2: Arrows move/jump/block · , punch · . kick · / super', 640, 556);
    ctx.fillStyle = '#8fa3c8';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillText('An original game — no borrowed characters, art or music.', 640, 600);
  }

  drawSelect(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5,3,16,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = '900 52px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('CHOOSE YOUR FIGHTER', 640, 90);
    ctx.font = '700 17px Arial, sans-serif';
    ctx.fillStyle = '#ffd23f';
    ctx.fillText('P1 picks with A / D + F to lock in · P2 picks with ← / → + , to lock in', 640, 122);
    this.drawFighterCard(ctx, 300, 200, game.select.p1Choice, 'P1', game.select.p1Locked, game.time);
    this.drawFighterCard(ctx, 980, 200, game.select.p2Choice, 'P2', game.select.p2Locked, game.time);
    ctx.font = '900 44px Arial, sans-serif';
    ctx.fillStyle = '#ff4d6d';
    ctx.fillText('VS', 640, 330);
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillStyle = '#cfe8ff';
    ctx.fillText('Same fighter twice? Allowed — the mirror match swaps palettes.', 640, 620);
    ctx.fillText('Each fighter brings a different reach, speed and super: read your opponent.', 640, 646);
  }

  drawFighterCard(ctx, cx, y, defId, who, locked, time) {
    const def = { ember: null, frost: null }[defId] || null;
    const d = defId === 'ember'
      ? { name: 'EMBER', fullName: 'Ember Voss', title: 'The Dockside Brawler', color: '#ff5a1f', specialName: 'INFERNO RUSH', blurb: 'Furnace fists. Heavy hits, short reach, huge damage.' }
      : { name: 'FROST', fullName: 'Frost Ilya', title: 'The Glacier Duelist', color: '#22c8f5', specialName: 'GLACIER LANCE', blurb: 'Glacier speed. Longer reach, faster feet, lighter hits.' };
    ctx.save();
    ctx.translate(cx, y);
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, -160, -40, 320, 300, 14);
    ctx.fill();
    ctx.strokeStyle = locked ? '#ffd23f' : d.color;
    ctx.lineWidth = locked ? 5 : 3;
    rr(ctx, -160, -40, 320, 300, 14);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = d.color;
    ctx.font = '900 34px Arial, sans-serif';
    ctx.fillText(d.name, 0, 6);
    ctx.fillStyle = '#fff';
    ctx.font = '700 15px Arial, sans-serif';
    ctx.fillText(d.fullName + ' — ' + d.title, 0, 32);
    // Mini fighter silhouette.
    ctx.save();
    ctx.translate(0, 200);
    const fake = { def: { id: defId, color: d.color, dark: '#333', glow: '#fff', skin: '#f2c184', height: 132 }, state: 'idle', stateFrame: 0, facing: 1, x: 0, y: 0, walkPhase: time * 0.1, flash: 0 };
    this.drawBody(fake, fake.def, 1, 'idle', time);
    ctx.restore();
    ctx.fillStyle = '#ffd23f';
    ctx.font = '900 16px Arial, sans-serif';
    ctx.fillText('SUPER: ' + d.specialName, 0, 244);
    ctx.fillStyle = '#cfe8ff';
    ctx.font = '700 13px Arial, sans-serif';
    ctx.fillText(d.blurb, 0, 222, 280);
    ctx.font = '900 20px Arial, sans-serif';
    ctx.fillStyle = locked ? '#ffd23f' : '#fff';
    ctx.fillText(locked ? '✓ ' + who + ' LOCKED IN' : who + ' — PICK A FIGHTER', 0, -58);
    ctx.restore();
  }

  drawMatchEnd(game) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(5,3,16,0.62)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    const w = game.matchWinner;
    ctx.textAlign = 'center';
    ctx.font = '900 64px Arial, sans-serif';
    ctx.shadowColor = w.def.color;
    ctx.shadowBlur = 30;
    ctx.fillStyle = w.def.color;
    ctx.fillText(w.def.name + ' WINS THE MATCH!', 640, 300);
    ctx.shadowBlur = 0;
    ctx.font = '700 20px Arial, sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText(w.def.fullName + ' takes the night at ' + STAGE.name + ' — ' + w.roundsWon + ' rounds to ' + (w === game.p1 ? game.p2.roundsWon : game.p1.roundsWon), 640, 344);
    ctx.fillStyle = '#ffd23f';
    ctx.font = '700 17px Arial, sans-serif';
    ctx.fillText('Press ENTER to run it back — same keyboard, new grudge.', 640, 400);
  }
}
