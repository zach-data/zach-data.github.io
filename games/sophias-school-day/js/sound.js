'use strict';
// Tiny WebAudio synth for chiptune sound effects and music.

const Sound = {
  ctx: null,
  master: null,
  on: true,

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone(f, dur, type = 'square', vol = 0.06, delay = 0, slide = 0) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.linearRampToValueAtTime(Math.max(30, f + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  },

  noise(dur, vol = 0.1, freq = 800, delay = 0) {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, t = c.currentTime + delay;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = buf;
    const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = freq;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(this.master);
    s.start(t);
  },

  midi(m) { return 440 * Math.pow(2, (m - 69) / 12); },

  play(name) {
    switch (name) {
      case 'move': this.tone(660, 0.05, 'square', 0.04); break;
      case 'select':
        this.tone(784, 0.07, 'square', 0.05);
        this.tone(1175, 0.1, 'square', 0.05, 0.07);
        break;
      case 'pickup':
        this.tone(880, 0.06, 'square', 0.05);
        this.tone(1320, 0.12, 'square', 0.05, 0.06);
        break;
      case 'coin':
        this.tone(988, 0.07, 'square', 0.05);
        this.tone(1319, 0.18, 'square', 0.05, 0.07);
        break;
      case 'buy':
        [659, 880, 1319].forEach((f, i) => this.tone(f, 0.09, 'square', 0.05, i * 0.07));
        break;
      case 'nope':
        this.tone(180, 0.12, 'square', 0.06);
        this.tone(140, 0.18, 'square', 0.06, 0.12);
        break;
      case 'oof':
        this.tone(220, 0.25, 'square', 0.08, 0, -140);
        this.noise(0.1, 0.15, 1500);
        break;
      case 'bell':
        for (let i = 0; i < 12; i++) this.tone(i % 2 ? 1568 : 1319, 0.06, 'square', 0.03, i * 0.055);
        break;
      case 'door':
        this.tone(300, 0.07, 'triangle', 0.08);
        this.noise(0.08, 0.06, 900, 0.02);
        break;
      case 'page': this.noise(0.14, 0.05, 3200); break;
      case 'write':
        for (let i = 0; i < 5; i++) this.noise(0.05, 0.05, 4000, i * 0.07);
        break;
      case 'stamp':
        this.noise(0.08, 0.25, 600);
        this.tone(90, 0.14, 'triangle', 0.2, 0, -30);
        break;
      case 'chomp':
        this.noise(0.05, 0.08, 2500);
        this.noise(0.05, 0.08, 2500, 0.09);
        break;
      case 'whee':
        this.tone(500, 0.35, 'triangle', 0.07, 0, 600);
        break;
      case 'piano': {
        const notes = [60, 62, 64, 67, 69, 72, 74, 76];
        const n = notes[Math.floor(Math.random() * notes.length)];
        this.tone(this.midi(n), 0.6, 'triangle', 0.1);
        this.tone(this.midi(n + 12), 0.3, 'sine', 0.03);
        break;
      }
      case 'cheer':
        [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) => this.tone(f, 0.1, 'square', 0.045, i * 0.08));
        break;
      case 'fanfare':
        [[523, 0], [523, 0.12], [523, 0.24], [659, 0.36], [784, 0.6], [659, 0.84], [784, 0.96], [1047, 1.1]].forEach(([f, d], i, a) =>
          this.tone(f, i === a.length - 1 ? 0.8 : 0.14, 'square', 0.055, d));
        [[131, 0], [196, 0.36], [262, 0.6], [392, 1.1]].forEach(([f, d]) => this.tone(f, 0.4, 'triangle', 0.09, d));
        break;
      case 'honk':
        this.tone(330, 0.18, 'sawtooth', 0.05);
        this.tone(415, 0.18, 'sawtooth', 0.04);
        this.tone(330, 0.25, 'sawtooth', 0.05, 0.24);
        this.tone(415, 0.25, 'sawtooth', 0.04, 0.24);
        break;
    }
  },
};

// A bouncy little school-day tune. 0 = rest. Bass plays every 4 steps.
const MUSIC = {
  stepDur: 0.16,
  mel: [
    67, 0, 72, 0, 76, 0, 74, 72, 69, 0, 72, 0, 67, 0, 0, 0,
    65, 0, 69, 0, 72, 0, 71, 69, 67, 0, 0, 0, 0, 0, 0, 0,
    67, 0, 72, 0, 76, 0, 79, 0, 77, 76, 74, 0, 72, 0, 74, 0,
    76, 0, 74, 0, 71, 0, 67, 0, 72, 0, 0, 0, 0, 0, 0, 0,
  ],
  bass: [48, 48, 45, 45, 41, 41, 43, 43, 48, 48, 45, 45, 41, 43, 48, 48],
};
