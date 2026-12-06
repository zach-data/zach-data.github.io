'use strict';
// Tiny WebAudio synth: chiptune sound effects and two looping songs.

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
      case 'move': this.tone(660, 0.05, 'square', 0.035); break;
      case 'select':
        this.tone(784, 0.07, 'square', 0.05);
        this.tone(1175, 0.1, 'square', 0.05, 0.07);
        break;
      case 'back': this.tone(520, 0.08, 'square', 0.04, 0, -200); break;
      case 'blipJ': this.tone(1320, 0.025, 'square', 0.018); break;
      case 'blipG': this.tone(620, 0.03, 'square', 0.02); break;
      case 'pour': this.noise(0.08, 0.035, 1400 + Math.random() * 600); break;
      case 'clink':
        this.tone(2093, 0.12, 'sine', 0.05);
        this.tone(2637, 0.1, 'sine', 0.03, 0.03);
        break;
      case 'can':
        this.noise(0.05, 0.12, 5000);
        this.noise(0.25, 0.05, 3000, 0.05);
        break;
      case 'splash': this.noise(0.3, 0.1, 1200); this.tone(500, 0.15, 'sine', 0.05, 0, -300); break;
      case 'tip':
        this.noise(0.04, 0.1, 6000);
        [1319, 1568, 2093].forEach((f, i) => this.tone(f, 0.12, 'square', 0.04, 0.05 + i * 0.07));
        break;
      case 'buy':
        [659, 880, 1319].forEach((f, i) => this.tone(f, 0.09, 'square', 0.05, i * 0.07));
        break;
      case 'nope':
        this.tone(180, 0.12, 'square', 0.06);
        this.tone(140, 0.18, 'square', 0.06, 0.12);
        break;
      case 'putt': this.noise(0.06, 0.03, 260); break;
      case 'honk':
        this.tone(440, 0.12, 'square', 0.05);
        this.tone(440, 0.16, 'square', 0.05, 0.16);
        break;
      case 'hole':
        [[523, 0], [659, 0.1], [784, 0.2], [1047, 0.32]].forEach(([f, d]) => this.tone(f, 0.18, 'square', 0.05, d));
        break;
      case 'fanfare':
        [[523, 0], [523, 0.12], [523, 0.24], [659, 0.36], [784, 0.6], [659, 0.84], [784, 0.96], [1047, 1.1]].forEach(([f, d], i, a) =>
          this.tone(f, i === a.length - 1 ? 0.8 : 0.14, 'square', 0.05, d));
        [[131, 0], [196, 0.36], [262, 0.6], [392, 1.1]].forEach(([f, d]) => this.tone(f, 0.4, 'triangle', 0.09, d));
        break;
      case 'drop': this.tone(220, 0.08, 'triangle', 0.08, 0, -80); break;
      case 'sparkle':
        [1568, 1976, 2349, 3136].forEach((f, i) => this.tone(f, 0.1, 'square', 0.03, i * 0.06));
        break;
    }
  },
};

// Two looping songs. 0 = rest. Bass notes last two steps each.
const SONGS = {
  title: {
    step: 0.135,
    mel: [
      76, 0, 79, 76, 0, 74, 72, 0, 74, 0, 76, 0, 72, 0, 69, 0,
      76, 0, 79, 81, 0, 79, 76, 0, 74, 76, 74, 72, 71, 0, 0, 0,
      81, 0, 79, 0, 76, 0, 79, 0, 77, 0, 76, 0, 74, 0, 72, 0,
      74, 0, 76, 0, 72, 0, 71, 72, 69, 0, 0, 0, 0, 0, 0, 0,
    ],
    bass: [45, 45, 45, 45, 41, 41, 41, 41, 43, 43, 43, 43, 40, 40, 40, 40,
      45, 45, 45, 45, 41, 41, 41, 41, 43, 43, 43, 43, 40, 40, 45, 45],
  },
  course: {
    step: 0.16,
    mel: [
      72, 0, 76, 79, 0, 76, 77, 0, 74, 0, 77, 81, 79, 0, 0, 0,
      72, 0, 76, 79, 84, 0, 83, 81, 79, 77, 76, 74, 72, 0, 0, 0,
      77, 0, 81, 0, 79, 0, 76, 0, 74, 0, 77, 0, 76, 0, 72, 0,
      74, 76, 77, 79, 81, 0, 79, 0, 76, 0, 74, 0, 72, 0, 0, 0,
    ],
    bass: [48, 48, 55, 55, 53, 53, 50, 50, 48, 48, 55, 55, 53, 55, 48, 48,
      53, 53, 48, 48, 50, 50, 55, 55, 53, 53, 48, 48, 50, 55, 48, 48],
  },
};

const Music = {
  on: true, song: 'title', acc: 0, step: 0,
  set(song) { if (song !== this.song) { this.song = song; this.step = 0; this.acc = 0; } },
  tick(dt) {
    if (!this.on || !Sound.ctx || Sound.ctx.state !== 'running') return;
    const s = SONGS[this.song];
    this.acc += dt;
    while (this.acc >= s.step) {
      this.acc -= s.step;
      const i = this.step % s.mel.length;
      const m = s.mel[i];
      if (m) Sound.tone(Sound.midi(m), s.step * 1.6, 'square', 0.022);
      if (i % 2 === 0) {
        const b = s.bass[(i / 2) % s.bass.length];
        Sound.tone(Sound.midi(b), s.step * 1.8, 'triangle', 0.07);
      }
      if (i % 4 === 2) Sound.noise(0.03, 0.012, 7000);
      this.step++;
    }
  },
};
