// config.js — constants, fighter definitions and stage setup for Ember Clash.
// Every value here is original to this game.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 560;
export const GRAVITY = 0.9;
export const ROUND_TIME = 99;
export const ROUNDS_TO_WIN = 2;
export const SUPER_MAX = 100;

// P1 keys (WASD + F/G/H), P2 keys (arrows + , . /).
export const KEYS_P1 = {
  left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
  punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
};
export const KEYS_P2 = {
  left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
  punch: 'Comma', kick: 'Period', special: 'Slash',
};

// Move table: startup / active / recovery in frames (60fps), reach in px,
// damage, hitstun frames, knockback px, super gained on hit.
export const MOVES = {
  punch:   { startup: 4,  active: 4, recovery: 9,  reach: 78,  damage: 6,  hitstun: 13, knock: 6,  super: 9,  hitstop: 4 },
  kick:    { startup: 8,  active: 5, recovery: 15, reach: 108, damage: 11, hitstun: 18, knock: 13, super: 13, hitstop: 7 },
  special: { startup: 10, active: 8, recovery: 22, reach: 150, damage: 22, hitstun: 26, knock: 26, super: 0,  hitstop: 12 },
};

export const FIGHTERS = {
  ember: {
    id: 'ember',
    name: 'EMBER',
    fullName: 'Ember Voss',
    title: 'The Dockside Brawler',
    color: '#ff5a1f',
    dark: '#a32e00',
    glow: '#ffb347',
    skin: '#f2c184',
    specialName: 'INFERNO RUSH',
    specialColor: '#ff7a1a',
    walkSpeed: 4.6,
    jumpVel: -16.5,
    height: 148,
    width: 52,
    reach: 1.0,
    blurb: 'A dockworker who fights with furnace fists. Slow to anger, impossible to stop.',
  },
  frost: {
    id: 'frost',
    name: 'FROST',
    fullName: 'Frost Ilya',
    title: 'The Glacier Duelist',
    color: '#22c8f5',
    dark: '#075a80',
    glow: '#a5ecff',
    skin: '#e8dcc8',
    specialName: 'GLACIER LANCE',
    specialColor: '#37d5ff',
    walkSpeed: 5.2,
    jumpVel: -17.5,
    height: 142,
    width: 46,
    reach: 1.08,
    blurb: 'A duelist from the northern docks. Fast, cold, and always three steps ahead.',
  },
};

export const STAGE = {
  name: 'NEON HARBOR ARENA',
  sub: 'Dock 7 — The Crumbling Ring',
  // Eight floor tiles; heavy impacts crack them, three cracks drops one.
  tiles: 8,
  tileCracksToDrop: 3,
  crowdRows: 3,
};

export const ROUND_INTRO_FRAMES = 100; // "ROUND n" banner
export const FIGHT_FRAMES = 40;         // "FIGHT!" banner
export const KO_SLOWMO_FRAMES = 95;     // slow-motion hold on a KO
export const ROUND_END_FRAMES = 150;    // winner panel hold
