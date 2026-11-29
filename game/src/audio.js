// audio.js — synthesized sound effects and a small music loop, WebAudio only.
// No audio files: every sound is built from oscillators and noise at run time.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      return true;
    } catch {
      return false;
    }
  }

  unlock() { this.ensure(); }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted) this.stopMusic();
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch { /* audio is best-effort */ }
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass || 1800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter).connect(g).connect(this.ctx.destination);
      src.start(t);
    } catch { /* audio is best-effort */ }
  }

  punch() { this.noise(0.09, 0.5, 900); this.tone(160, 0.1, 'sine', 0.5, 60); }
  kick() { this.noise(0.14, 0.6, 600); this.tone(110, 0.16, 'sine', 0.6, 45); }
  block() { this.tone(320, 0.06, 'square', 0.18, 240); }
  whiff() { this.noise(0.06, 0.15, 2400); }
  special() {
    this.tone(220, 0.35, 'sawtooth', 0.4, 880);
    this.noise(0.3, 0.4, 3200);
  }
  ko() {
    this.tone(90, 0.7, 'sine', 0.8, 30);
    this.noise(0.6, 0.7, 500);
    this.tone(660, 0.5, 'triangle', 0.3, 1320);
  }
  roundStart() { this.tone(440, 0.12, 'square', 0.25); setTimeout(() => this.tone(660, 0.2, 'square', 0.25), 120); }
  select() { this.tone(520, 0.08, 'triangle', 0.3, 780); }
  cheer() { this.noise(0.9, 0.25, 4000); }

  startMusic() {
    if (!this.ctx || this.muted || this.musicTimer) return;
    // Driving bassline loop: A minor riff, 8 steps, ~132 BPM.
    const bass = [110, 0, 110, 130.8, 98, 0, 110, 164.8];
    const stepMs = 227;
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.ctx) return;
      const f = bass[this.musicStep % bass.length];
      if (f) this.tone(f, 0.2, 'triangle', 0.12);
      if (this.musicStep % 4 === 2) this.noise(0.03, 0.08, 6000);
      this.musicStep++;
    }, stepMs);
  }

  stopMusic() {
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
