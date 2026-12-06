'use strict';
// Conversations with golfers: the pitch, the order, and the tip.

function canMake(id) {
  const d = DRINKS[id];
  if (d.kind === 'find') return G.stock[id] > 0;
  return Object.keys(d.recipe).every(k => G.stock[k] > 0);
}

function chooseDrink(g) {
  const prefs = PREFS[g.type];
  const ids = Object.keys(prefs);
  let r = Math.random() * ids.reduce((a, k) => a + prefs[k], 0);
  for (const id of ids) { r -= prefs[id]; if (r <= 0) return id; }
  return ids[0];
}

// Something close to what they asked for that we still have.
function substitute(id) {
  const d = DRINKS[id];
  let pool;
  if (d.kind === 'find') pool = FIND_IDS.filter(k => DRINKS[k].cat === d.cat || (d.cat === 'water' && DRINKS[k].cat === 'soda'));
  else pool = MIX_IDS.filter(k => (DRINKS[k].recipe.vodka || DRINKS[k].recipe.gin ? 1 : 0) === (d.recipe.vodka || d.recipe.gin ? 1 : 0));
  pool = pool.filter(k => k !== id && canMake(k));
  if (!pool.length) pool = [...FIND_IDS, ...MIX_IDS].filter(k => k !== id && canMake(k));
  return pool.length ? pick(pool) : null;
}

function approachScore(g, style, sit) {
  let s = STYLE_SCORE[g.type][style];
  if (style === 'compliment') s += sit === 'good' ? 1 : sit === 'bad' ? -1 : 0;
  if (style === 'tease') s += sit === 'bad' ? 1 : sit === 'good' ? -0.75 : 0;
  if (G.upg.neon) s += 0.35;
  if (G.hole && G.hole.greenAnger) s -= 0.5;
  s += (Math.random() - 0.5) * 0.5;
  return s >= 1.2 ? 2 : s >= 0 ? 1 : 0;
}

const Talk = {
  wg: null, q: [], cur: null, shown: 0, sel: 0, mood: -1, face: 1, order: null, result: null,

  start(wg) { goState('talk', () => this.setup(wg)); },

  setup(wg) {
    Object.assign(this, { wg, q: [], cur: null, shown: 0, sel: 0, mood: -1, face: 1, order: null, result: null });
    const rec = G.regulars[wg.g.id];
    if (wg.state === 'cool') {
      this.say('g', pick(LINES.cool), 1);
      this.say('j', `NO PROBLEM! I'LL CATCH YOU AROUND HOLE ${rec.last + COOLDOWN}.`);
      this.then(() => this.end());
    } else if (wg.state === 'limit') {
      this.say('g', pick(LINES.limit), 2);
      this.say('j', pick(LINES.limitJ));
      this.then(() => { wg.state = 'gone'; this.end(); });
    } else if (wg.state === 'meh') {
      this.say('g', pick(LINES.meh), 1);
      this.say('j', pick(LINES.mehJ));
      this.then(() => { wg.state = 'gone'; this.end(); });
    } else {
      this.q.push({ choice: APPROACHES.map(a => a.line), pick: i => this.approach(i) });
    }
    this.next();
  },

  say(who, text, face) { this.q.push({ who, text, face }); },
  then(fn) { this.q.push({ fn }); },
  next() {
    for (;;) {
      const b = this.q.shift();
      if (!b) { this.cur = null; return; }
      if (b.fn) { b.fn(); continue; }
      this.cur = b; this.shown = 0; this.sel = 0;
      if (b.face != null) this.face = b.face;
      return;
    }
  },

  approach(i) {
    const a = APPROACHES[i], wg = this.wg, g = wg.g;
    const mood = this.mood = approachScore(g, a.id, wg.sit);
    this.say('j', a.line);
    this.say('g', reactionLine(g, a.id, wg.sit, mood), mood);
    if (mood === 0 && Math.random() < 0.4) {
      this.say('g', pick(REACT.decline), 0);
      this.then(() => { wg.state = 'gone'; addRep(-0.1); this.end(); });
    } else {
      this.then(() => this.orderFlow());
    }
  },

  orderFlow() {
    const id = chooseDrink(this.wg.g);
    this.say('g', fmt(pick(LINES.order), id));
    if (canMake(id)) {
      this.say('j', fmt(pick(LINES.reply), id));
      this.then(() => this.startPrep(id, 1));
      return;
    }
    this.say('j', `OH NO... I'M ALL OUT OF ${DRINKS[id].kind === 'mix' ? 'THE FIXINGS FOR ' : ''}${DRINKS[id].name}!`);
    const sub = substitute(id);
    const opts = [];
    if (sub) opts.push(`HOW ABOUT ${art(DRINKS[sub].name)} INSTEAD?`);
    opts.push('SORRY! I\'LL RESTOCK AT THE TURN.');
    const miss = () => { addRep(-0.4); G.stats.missed++; this.wg.state = 'gone'; this.end(); };
    this.q.push({
      choice: opts,
      pick: i => {
        this.say('j', opts[i]);
        if (sub && i === 0) {
          if (Math.random() < (this.mood >= 1 ? 0.8 : 0.45)) {
            this.say('g', pick(LINES.subYes), 1);
            this.then(() => this.startPrep(sub, 0.75));
          } else {
            this.say('g', pick(LINES.subNo), 0);
            this.then(miss);
          }
        } else {
          this.say('g', fmt(pick(LINES.outNo), id), 0);
          this.then(miss);
        }
      },
    });
  },

  startPrep(id, mul) {
    this.order = { id, mul };
    if (DRINKS[id].kind === 'mix') goState('mix', () => Mix.setup(id));
    else goState('cooler', () => Cooler.setup(id));
  },

  // Called by the mixing and cooler screens.
  serve(acc, speed) { goState('talk', () => this.finish(acc, speed)); },

  finish(acc, speed) {
    const d = DRINKS[this.order.id], g = this.wg.g;
    const q = 0.6 * acc + 0.4 * speed;
    const moodMul = [0.45, 0.9, 1.35][this.mood];
    const repMul = 0.7 + G.rep * 0.1;
    let pct = (0.1 + 0.9 * q) * moodMul * repMul * this.order.mul * (G.upg.boombox ? 1.15 : 1);
    if (acc < 0.25) pct = 0;
    const tip = Math.max(0, Math.round(d.price * pct + (this.mood === 2 && q > 0.8 ? 2 : 0)));
    G.money += d.price + tip;
    const st = G.stats;
    st.served++; st.sales += d.price; st.tips += tip;
    if (tip > st.best) { st.best = tip; st.bestBy = g.name; }
    addRep(q >= 0.75 ? 0.2 : q < 0.4 ? -0.3 : 0.05);
    const rec = G.regulars[g.id] || (G.regulars[g.id] = { count: 0, last: 0, name: g.name });
    rec.count++; rec.last = G.holeNum;
    this.wg.state = 'done';
    Object.assign(this, { q: [], cur: null });
    this.result = { name: d.name, acc, speed, price: d.price, tip };
    const tier = q >= 0.75 ? 'great' : q >= 0.45 ? 'ok' : acc < speed ? 'badMix' : 'badSlow';
    const face = tier === 'great' ? 2 : tier === 'ok' ? (this.mood === 0 ? 1 : 2) : 0;
    const [gl, jl] = pick(BANTER[tier]);
    this.q.push({ result: true, face });
    this.say('g', gl, face);
    this.say('j', jl);
    this.then(() => this.end());
    this.next();
    Sound.play('tip');
  },

  end() { goState('play'); },
};

function stateTalk(dt) {
  const T = Talk, b = T.cur;
  if (b) {
    if (b.choice) {
      const rects = b.choice.map((_, i) => ({ x: 8, y: 117 + i * 11 - 2, w: 304, h: 11 }));
      const i = navList(T, b.choice.length, rects);
      if (i >= 0) { Sound.play('select'); const p = b.pick; T.cur = null; p(i); T.next(); }
    } else if (b.result) {
      if (pressed.action || mouse.click) { Sound.play('move'); T.next(); }
    } else if (b.text) {
      const before = Math.floor(T.shown);
      T.shown += dt * 60;
      if (Math.floor(T.shown) !== before && Math.floor(T.shown) % 3 === 0 && T.shown < b.text.length) Sound.play(b.who === 'j' ? 'blipJ' : 'blipG');
      if (pressed.action || mouse.click) {
        if (T.shown < b.text.length) T.shown = b.text.length;
        else { Sound.play('move'); T.next(); }
      }
    }
  }
  drawTalk();
}

function drawTalk() {
  const T = Talk, wg = T.wg, g = wg.g, b = T.cur;
  ctx.drawImage(courseScene(COURSES[G.courseIdx]), 0, 0);
  // Jenny's cart parked behind her.
  ctx.drawImage(SPR.cartSide, 64, 58);
  const talking = b && b.who && T.shown < (b.text || '').length;
  const jy = 42 + (talking && b.who === 'j' && Math.floor(G.t * 10) % 2 ? -1 : 0);
  const gy = 42 + (talking && b.who === 'g' && Math.floor(G.t * 10) % 2 ? -1 : 0);
  ctx.drawImage(portrait(JENNY, 2), 6, jy, 56, 72);
  ctx.drawImage(portrait(g.look, T.face, true), 258, gy, 56, 72);

  // Who you're talking to.
  panel(84, 6, 152, 46, { fill: '#2a1830' });
  txt(g.name, 160, 10, '#ffd870', { align: 'center' });
  txt(g.job, 160, 19, '#c8b8d8', { align: 'center' });
  const sl = wrap(wg.sitLine, 24);
  sl.slice(0, 2).forEach((l, i) => txt(l, 160, 30 + i * 9, '#e8e0f0', { align: 'center' }));

  // Dialogue box.
  panel(6, 112, 308, 64, { fill: '#1c1024', edge: '#f0c850' });
  if (b && b.choice) {
    b.choice.forEach((line, i) => {
      const sel = i === T.sel;
      if (sel) { ctx.fillStyle = 'rgba(240,200,80,0.18)'; ctx.fillRect(9, 115 + i * 11, 302, 11); txt('>', 12, 117 + i * 11, '#f0c850'); }
      txt(line, 22, 117 + i * 11, sel ? '#fff6d8' : '#c8b8d8');
    });
  } else if (b && b.text) {
    const name = b.who === 'j' ? 'JENNY' : g.name;
    const nw = Font.width(name) + 10, nx = b.who === 'j' ? 12 : 308 - nw;
    panel(nx, 105, nw, 12, { fill: b.who === 'j' ? '#d8283a' : '#3a5ab8', edge: '#f0c850' });
    txt(name, nx + nw / 2, 108, '#fff6d8', { align: 'center' });
    let left = Math.floor(T.shown);
    wrap(b.text, 48).forEach((l, i) => {
      const part = l.slice(0, Math.max(0, left));
      left -= l.length + 1;
      txt(part, 16, 124 + i * 11, '#fff6e8');
    });
    if (T.shown >= b.text.length && blink(2)) txt('>', 300, 164, '#f0c850');
  } else if (b && b.result) {
    txt(KEY('PRESS SPACE TO CONTINUE', 'TAP TO CONTINUE'), W / 2, 140, '#c8b8d8', { align: 'center' });
  }
  if (b && b.result) drawResult(T.result);
}

function drawResult(r) {
  board(84, 18, 152, 88, 'SERVED!');
  txt(r.name, W / 2, 30, '#fff6d8', { align: 'center' });
  txt('ACCURACY', 98, 44, '#c8e0d0'); stars(190, 45, Math.round(r.acc * 6) / 2, 3);
  txt('SPEED', 98, 55, '#c8e0d0'); stars(190, 56, Math.round(r.speed * 6) / 2, 3);
  menuLine(98, 68, 124, 'PRICE', '$' + r.price, false);
  menuLine(98, 79, 124, 'TIP', '$' + r.tip, false, { priceCol: r.tip >= r.price ? '#80f080' : '#f0c850' });
  menuLine(98, 92, 124, 'TOTAL', '$' + (r.price + r.tip), false, { col: '#fff6d8' });
}
