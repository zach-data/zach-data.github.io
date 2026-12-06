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
      case 'dig':
        this.noise(0.12, 0.14, 700);
        this.tone(120, 0.1, 'triangle', 0.15, 0, -50);
        break;
      case 'scrub': this.noise(0.25, 0.05, 2500); break;
      case 'coin':
        this.tone(988, 0.07, 'square', 0.05);
        this.tone(1319, 0.18, 'square', 0.05, 0.07);
        break;
      case 'gem':
        [784, 988, 1175, 1568, 1976].forEach((f, i) => this.tone(f, 0.14, 'square', 0.045, i * 0.07));
        break;
      case 'worm': this.tone(330, 0.3, 'triangle', 0.12, 0, -160); break;
      case 'repairs':
        [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.16, 'square', 0.05, i * 0.09));
        break;
      case 'complete':
        [[523, 0], [659, 0.12], [784, 0.24], [659, 0.36], [784, 0.48], [1047, 0.6]].forEach(([f, d]) =>
          this.tone(f, d === 0.6 ? 0.5 : 0.13, 'square', 0.05, d));
        [[262, 0], [392, 0.24], [523, 0.6]].forEach(([f, d]) => this.tone(f, 0.3, 'triangle', 0.08, d));
        break;
      case 'fanfare':
        [[523, 0], [523, 0.12], [523, 0.24], [659, 0.36], [784, 0.6], [659, 0.84], [784, 0.96], [1047, 1.1]].forEach(([f, d], i, a) =>
          this.tone(f, i === a.length - 1 ? 0.8 : 0.14, 'square', 0.055, d));
        [[131, 0], [196, 0.36], [262, 0.6], [392, 1.1]].forEach(([f, d]) => this.tone(f, 0.4, 'triangle', 0.09, d));
        [1568, 1976, 2349, 3136].forEach((f, i) => this.tone(f, 0.1, 'square', 0.03, 1.2 + i * 0.06));
        break;
      case 'bonk':
        this.tone(260, 0.22, 'square', 0.08, 0, -160);
        this.noise(0.08, 0.12, 3500);
        break;
      case 'tick': this.tone(1500, 0.03, 'square', 0.025); break;
      case 'thwack':
        this.noise(0.06, 0.25, 6000);
        this.tone(900, 0.06, 'square', 0.06, 0, -500);
        break;
      case 'whoosh': this.noise(0.25, 0.06, 1800); break;
      case 'splash': this.noise(0.3, 0.1, 1200); this.tone(500, 0.15, 'sine', 0.05, 0, -300); break;
      case 'dump':
        for (let i = 0; i < 8; i++) this.tone(1200 + Math.random() * 800, 0.03, 'square', 0.025, i * 0.05);
        break;
      case 'buy':
        [659, 880, 1319].forEach((f, i) => this.tone(f, 0.09, 'square', 0.05, i * 0.07));
        break;
      case 'nope':
        this.tone(180, 0.12, 'square', 0.06);
        this.tone(140, 0.18, 'square', 0.06, 0.12);
        break;
      case 'quack':
        this.tone(520, 0.08, 'sawtooth', 0.05, 0, -200);
        this.tone(480, 0.1, 'sawtooth', 0.05, 0.12, -220);
        break;
      case 'woof':
        this.tone(260, 0.07, 'square', 0.05, 0, -80);
        this.tone(230, 0.09, 'square', 0.05, 0.12, -90);
        break;
      case 'chomp':
        this.noise(0.05, 0.08, 2500);
        this.noise(0.05, 0.08, 2500, 0.09);
        break;
      case 'beep': this.tone(1760, 0.05, 'sine', 0.03); break;
      case 'cheer':
        [784, 988, 1175, 1568, 1175, 1568].forEach((f, i) => this.tone(f, 0.1, 'square', 0.045, i * 0.08));
        break;
    }
  },
};

// A gentle looping tune. 0 = rest. Bass plays every 4 steps.
const MUSIC = {
  stepDur: 0.17,
  mel: [
    72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 74, 0, 71, 0, 74, 0,
    72, 0, 76, 0, 79, 0, 84, 0, 83, 0, 79, 0, 0, 0, 0, 0,
    76, 0, 77, 0, 79, 0, 76, 0, 74, 0, 72, 0, 74, 0, 76, 0,
    77, 0, 76, 0, 74, 0, 71, 0, 72, 0, 0, 0, 0, 0, 0, 0,
  ],
  bass: [48, 55, 43, 50, 48, 55, 43, 50, 48, 55, 43, 50, 41, 43, 48, 48],
};
