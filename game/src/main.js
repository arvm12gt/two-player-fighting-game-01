// main.js — boot, the 60fps loop and per-screen rendering for Ember Clash.
// URL params (all optional, all local): ?demo=1 plays CPU vs CPU;
// ?showcase=ko|fight|intro|select|title stages a frozen frame for screenshots.

import { VIEW_W, VIEW_H, GROUND_Y, KEYS_P1, KEYS_P2, ROUND_INTRO_FRAMES } from './config.js';
import { Keyboard, PlayerPad, Clicker } from './input.js';
import { SoundBank } from './audio.js';
import { Game } from './game.js';
import { Renderer } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const sound = new SoundBank();
const game = new Game(sound);
const renderer = new Renderer(ctx);
const keyboard = new Keyboard();
const pad1 = new PlayerPad(keyboard, KEYS_P1);
const pad2 = new PlayerPad(keyboard, KEYS_P2);
const clicker = new Clicker(canvas);

if (params.get('demo') === '1') {
  game.demo = true;
  game.startMatch();
}
const showcase = params.get('showcase');
if (showcase) {
  game.stageShowcase(showcase);
  // One render pass up front so the frame exists even before the first tick.
  renderFrame();
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') {
    const muted = sound.toggleMute();
    document.getElementById('mute-note').textContent = muted ? 'MUTED (M to unmute)' : '';
  }
  if (e.code === 'Enter' && game.screen === 'fight') sound.unlock();
});

function renderFrame() {
  ctx.save();
  // Screen shake.
  if (game.fx.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * game.fx.shake, (Math.random() - 0.5) * game.fx.shake);
  }
  renderer.drawArena(game.crowd, game.time);
  renderer.drawFloor(game.floor);

  if (game.screen === 'title') {
    renderer.drawTitle(game);
    ctx.restore();
    return;
  }

  // Fighters stand on the ring for every screen except title and select
  // (on select the cards carry their own silhouettes).
  if (game.screen !== 'select') {
    renderer.drawFighter(game.p1, game.time);
    renderer.drawFighter(game.p2, game.time);
    renderer.drawEffects(game.fx);
  }

  if (game.screen === 'select') {
    renderer.drawSelect(game);
    ctx.restore();
    return;
  }

  renderer.drawHUD(game);

  if (game.screen === 'intro') {
    if (game.screenFrame <= ROUND_INTRO_FRAMES) {
      renderer.drawBanner('ROUND ' + game.roundNumber, game.p1.def.name + '  VS  ' + game.p2.def.name, '#ffffff', 76);
    } else {
      renderer.drawBanner('FIGHT!', 'First to 2 rounds takes the night', '#ffd23f', 96);
    }
  } else if (game.slowmoLeft > 0) {
    renderer.drawBanner('K.O.!', 'SLOW-MO ×0.25 — ' + game.koWinner.def.name + ' LANDS THE FINISHER', '#ff4d4d', 110);
  } else if (game.screen === 'roundEnd') {
    const w = game.koWinner;
    if (game.roundEndReason === 'DRAW') {
      renderer.drawBanner('DRAW', 'Nobody takes this round', '#ffffff', 84);
    } else {
      renderer.drawBanner(game.roundEndReason === 'TIME UP' ? 'TIME UP!' : 'K.O.!', (w ? w.def.name : '') + ' TAKES ROUND ' + game.roundNumber, '#ffd23f', 84);
    }
  } else if (game.screen === 'matchEnd') {
    renderer.drawMatchEnd(game);
  }

  // White flash on the KO impact.
  if (game.fx.flash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,' + (game.fx.flash / 14) + ')';
    ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  }
  ctx.restore();
}

function frame() {
  game.update(keyboard, pad1, pad2, clicker);
  renderFrame();
  keyboard.endFrame();
  clicker.endFrame();
  requestAnimationFrame(frame);
}

// Keep audio unlocked on first interaction; music starts with the match.
document.addEventListener('pointerdown', () => {
  sound.unlock();
  if (game.screen === 'fight') sound.startMusic();
}, { once: false });

requestAnimationFrame(frame);
