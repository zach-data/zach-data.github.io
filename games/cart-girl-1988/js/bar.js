'use strict';
// The two prep minigames: mixing a cocktail at the cart bar, and finding a drink in the cooler.

const PART_PX = 16;      // pixels per recipe part in the glass
const GLASS_PARTS = 4;   // a full glass
const GLASS = { x: 144, w: 32, bottom: 100 };

const MIX_ROW0 = ING_IDS.map((id, i) => ({ id, x: 4 + i * 35, y: 113, w: 34, h: 34 }));
const MIX_ROW1 = [
  ...GARN_IDS.map((id, i) => ({ id, x: 4 + i * 35, y: 151, w: 34, h: 25 })),
  { id: 'dump', x: 146, y: 151, w: 64, h: 25 },
  { id: 'serve', x: 216, y: 151, w: 100, h: 25 },
];

const mixPar = id => {
  const d = DRINKS[id];
  return (5 + 2.5 * Object.keys(d.recipe).length + (d.garnish ? 1.5 : 0)) * shiftMul();
};
const speedScore = (t, par) => (t <= par ? 1 : clamp(1 - (t - par) / (par * 1.2), 0, 1));

const Mix = {
  setup(id) {
    Object.assign(this, { id, poured: {}, seq: [], garn: {}, used: {}, t: 0, row: 0, col: 0, pouring: null, spill: 0, msg: '', msgT: 0, done: false, pourSnd: 0 });
  },
  total() { return Object.values(this.poured).reduce((a, b) => a + b, 0); },
  say(m) { this.msg = m; this.msgT = 1.8; },
  score() {
    const d = DRINKS[this.id], r = d.recipe;
    let err = 0;
    for (const k of new Set([...Object.keys(r), ...Object.keys(this.poured)])) err += Math.abs((this.poured[k] || 0) - (r[k] || 0));
    let acc = 1 - err / 2.4;
    if (d.garnish && !this.garn[d.garnish]) acc -= 0.12;
    for (const k in this.garn) if (this.garn[k] && k !== d.garnish) acc -= 0.08;
    if (this.spill > 0.25) acc -= 0.1;
    return clamp(acc, 0, 1);
  },
};

function stateMix(dt) {
  const M = Mix;
  if (!M.done) M.t += dt;
  if ((M.msgT -= dt) <= 0) M.msg = '';
  // Keyboard / joystick cursor.
  const rowLen = M.row === 0 ? MIX_ROW0.length : MIX_ROW1.length;
  if (pressed.left) { M.col = (M.col - 1 + rowLen) % rowLen; Sound.play('move'); }
  if (pressed.right) { M.col = (M.col + 1) % rowLen; Sound.play('move'); }
  if (pressed.down && M.row === 0) { M.row = 1; M.col = Math.min(5, Math.floor(M.col * 6 / 9)); Sound.play('move'); }
  if (pressed.up && M.row === 1) { M.row = 0; M.col = Math.min(8, Math.round(M.col * 9 / 6)); Sound.play('move'); }
  // Mouse / touch.
  let under = null;
  MIX_ROW0.forEach((r, i) => { if (hitR(r)) under = [0, i]; });
  MIX_ROW1.forEach((r, i) => { if (hitR(r)) under = [1, i]; });
  if (under && (mouse.moved || mouse.click)) { M.row = under[0]; M.col = under[1]; }

  // Pouring: hold A on a bottle, or hold a finger/mouse on it.
  let pour = null;
  if (!M.done && M.row === 0 && (keys.action || (mouse.down && under && under[0] === 0))) pour = ING_IDS[M.col];
  if (pour && !M.used[pour]) {
    if (G.stock[pour] <= 0) {
      if (pressed.action || mouse.click) { Sound.play('nope'); M.say(`OUT OF ${INGS[pour].name}!`); }
      pour = null;
    } else { G.stock[pour]--; M.used[pour] = true; }
  }
  if (pour) {
    const rate = G.upg.shaker ? 1.0 : 1.5;
    M.poured[pour] = (M.poured[pour] || 0) + rate * dt;
    if (!M.seq.includes(pour)) M.seq.push(pour);
    const over = M.total() - (GLASS_PARTS + 0.5);
    if (over > 0) { M.poured[pour] -= over; M.spill += over; if (!M.msg) M.say('WHOA! OVERFLOW!'); }
    if ((M.pourSnd -= dt) <= 0) { M.pourSnd = 0.07; Sound.play('pour'); }
  }
  M.pouring = pour;

  // Taps on the bottom row.
  if (!M.done && M.row === 1 && (pressed.action || (mouse.click && under && under[0] === 1))) {
    const id = MIX_ROW1[M.col].id;
    if (GARN[id]) {
      if (M.garn[id]) { M.garn[id] = false; Sound.play('move'); }
      else if (G.stock[id] <= 0) { Sound.play('nope'); M.say(`NO ${GARN[id].name}S LEFT!`); }
      else { G.stock[id]--; M.garn[id] = true; Sound.play('clink'); }
    } else if (id === 'dump') {
      if (M.total() > 0 || Object.values(M.garn).some(Boolean)) {
        M.poured = {}; M.seq = []; M.garn = {}; M.spill = 0;
        Sound.play('splash'); M.say('DUMPED IT. START OVER!');
      }
    } else if (id === 'serve') {
      if (M.total() < 0.4) { Sound.play('nope'); M.say('THE GLASS IS EMPTY!'); }
      else {
        M.done = true;
        Sound.play('clink');
        Talk.serve(M.score(), speedScore(M.t, mixPar(M.id)));
      }
    }
  }
  drawMix();
}

function drawBarBackdrop() {
  ctx.fillStyle = '#183232'; ctx.fillRect(0, 0, W, 110);
  ctx.fillStyle = '#204442';
  for (let x = 0; x < W; x += 12) ctx.fillRect(x, 0, 1, 110);
  for (let y = 0; y < 110; y += 12) ctx.fillRect(0, y, W, 1);
  ctx.fillStyle = '#6a3e1e'; ctx.fillRect(0, 108, W, 72);
  ctx.fillStyle = '#8e5a2e'; ctx.fillRect(0, 108, W, 3);
  ctx.fillStyle = '#4a2a12'; ctx.fillRect(0, 111, W, 1); ctx.fillRect(0, 148, W, 2);
  ctx.fillStyle = '#5e3618';
  for (let y = 116; y < H; y += 7) ctx.fillRect(0, y, W, 1);
}

function drawNeon(text, x, y) {
  const on = Math.floor(G.t * 1.3) % 9 !== 0;
  ctx.globalAlpha = on ? 0.35 : 0.1;
  txt(text, x, y, '#ff60c0', { align: 'center', outline: '#ff60c0' });
  ctx.globalAlpha = 1;
  txt(text, x, y, on ? '#ffd0f0' : '#7a4a6a', { align: 'center' });
}

function drawGlass(M) {
  const gx = GLASS.x, gb = GLASS.bottom, top = gb - GLASS_PARTS * PART_PX;
  // Liquid layers, in pour order.
  let acc = 0, prevY = gb;
  for (const id of M.seq) {
    acc += M.poured[id] || 0;
    const y = Math.round(gb - Math.min(acc, GLASS_PARTS + 0.5) * PART_PX);
    if (y < prevY) { ctx.fillStyle = INGS[id].col; ctx.fillRect(gx, y, GLASS.w, prevY - y); }
    prevY = y;
  }
  const liquidTop = prevY;
  // Ice.
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#ffffff';
  for (const [ix, iy] of [[4, -16], [16, -12], [9, -26]]) ctx.fillRect(gx + ix, gb + iy, 8, 8);
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (const [ix, iy] of [[4, -16], [16, -12], [9, -26]]) { ctx.fillRect(gx + ix, gb + iy, 8, 1); ctx.fillRect(gx + ix, gb + iy, 1, 8); }
  // Glass.
  ctx.fillStyle = 'rgba(220,240,255,0.18)'; ctx.fillRect(gx, top - 8, GLASS.w, liquidTop - top + 8);
  ctx.fillStyle = '#e8f4ff';
  ctx.fillRect(gx - 1, top - 8, 1, GLASS.bottom - top + 10); ctx.fillRect(gx + GLASS.w, top - 8, 1, GLASS.bottom - top + 10);
  ctx.fillRect(gx - 1, gb + 1, GLASS.w + 2, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(gx + 3, top - 6, 1, gb - top + 4);
  // Part marks.
  for (let k = 1; k <= GLASS_PARTS; k++) {
    const y = gb - k * PART_PX;
    ctx.fillStyle = '#e8f4ff'; ctx.fillRect(gx - 5, y, 4, 1);
    txt(k, gx - 12, y - 3, '#a8c8d8');
  }
  // Garnish on the rim.
  const rimY = top - 8;
  if (M.garn.celery) ctx.drawImage(SPR.garn.celery, gx + 20, rimY - 10);
  if (M.garn.lemon) ctx.drawImage(SPR.garn.lemon, gx + GLASS.w - 8, rimY - 6);
  if (M.garn.lime) ctx.drawImage(SPR.garn.lime, gx - 6, rimY - 6);
  if (M.garn.cherry) ctx.drawImage(SPR.garn.cherry, gx + 9, rimY - 9);
  // Pouring bottle and stream.
  if (M.pouring) {
    ctx.fillStyle = INGS[M.pouring].col;
    ctx.fillRect(gx + 15, 22, 2, liquidTop - 22);
    ctx.save();
    ctx.translate(gx + 24, 14);
    ctx.rotate(-2.3);
    ctx.drawImage(SPR.shelf[M.pouring], -6, -14);
    ctx.restore();
  }
}

function drawMix() {
  const M = Mix, d = DRINKS[M.id];
  drawBarBackdrop();
  drawNeon('COCKTAILS', 160, 4);
  // Recipe card.
  board(6, 8, 120, 98);
  wrap(d.name, 17).forEach((l, i) => txt(l, 66, 14 + i * 9, '#fff6d8', { align: 'center' }));
  let y = d.name.length > 17 ? 34 : 28;
  ctx.fillStyle = '#5a7468'; ctx.fillRect(14, y - 3, 104, 1);
  for (const [k, n] of Object.entries(d.recipe)) {
    const got = M.poured[k] || 0;
    const close = Math.abs(got - n) < 0.25;
    menuLine(14, y, 104, INGS[k].name, String(n), false, { col: close ? '#90f090' : '#e4d8bc' });
    y += 11;
  }
  if (d.garnish) { txt('+ ' + GARN[d.garnish].name, 14, y + 2, M.garn[d.garnish] ? '#90f090' : '#e4d8bc'); }
  txt(KEY('HOLD SPACE: POUR', 'HOLD A: POUR'), 66, 92, '#7a9a8a', { align: 'center' });

  drawGlass(M);

  // Info panel.
  board(194, 8, 120, 98);
  txt('FOR ' + Talk.wg.g.name, 254, 14, '#ffd870', { align: 'center' });
  const s = Math.floor(M.t);
  txt(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 254, 26, '#fff6d8', { align: 'center', scale: 2 });
  const sp = speedScore(M.t, mixPar(M.id));
  ctx.fillStyle = '#0a1612'; ctx.fillRect(204, 46, 100, 6);
  ctx.fillStyle = sp > 0.7 ? '#60d060' : sp > 0.35 ? '#e0c040' : '#e04040'; ctx.fillRect(204, 46, Math.round(100 * sp), 6);
  txt('TIP TIMER', 254, 55, '#7a9a8a', { align: 'center' });
  const sel = M.row === 0 ? MIX_ROW0[M.col].id : MIX_ROW1[M.col].id;
  const selName = INGS[sel] ? INGS[sel].name : GARN[sel] ? GARN[sel].name : sel === 'dump' ? 'DUMP THE GLASS' : 'SERVE IT!';
  txt(selName, 254, 70, '#fff6d8', { align: 'center' });
  if (INGS[sel] || GARN[sel]) txt(`${G.stock[sel]} LEFT`, 254, 80, G.stock[sel] > 0 ? '#c8e0d0' : '#ff7070', { align: 'center' });
  if (M.msg) txt(M.msg, 254, 92, blink(4) ? '#ff8080' : '#ffd0d0', { align: 'center' });

  // Shelf of bottles.
  MIX_ROW0.forEach((r, i) => {
    const id = r.id, sel = M.row === 0 && M.col === i;
    ctx.fillStyle = sel ? 'rgba(240,200,80,0.25)' : 'rgba(0,0,0,0.15)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.globalAlpha = G.stock[id] > 0 || M.used[id] ? 1 : 0.35;
    ctx.drawImage(SPR.shelf[id], r.x + 2, r.y + (M.pouring === id ? 6 : 4));
    ctx.globalAlpha = 1;
    txt(G.stock[id], r.x + 32, r.y + 4, G.stock[id] > 0 ? '#fff6d8' : '#ff7070', { align: 'right' });
    txt(INGS[id].code, r.x + 32, r.y + 22, '#e4d8bc', { align: 'right' });
    if (sel) { ctx.fillStyle = '#f0c850'; ctx.fillRect(r.x, r.y, r.w, 1); ctx.fillRect(r.x, r.y + r.h - 1, r.w, 1); ctx.fillRect(r.x, r.y, 1, r.h); ctx.fillRect(r.x + r.w - 1, r.y, 1, r.h); }
  });
  MIX_ROW1.forEach((r, i) => {
    const sel = M.row === 1 && M.col === i;
    if (r.id === 'dump') { button(r.x, r.y + 2, r.w, r.h - 4, 'DUMP', sel, { col: '#6a5a6a' }); return; }
    if (r.id === 'serve') { button(r.x, r.y + 2, r.w, r.h - 4, 'SERVE!', sel, { col: '#2a9a4a' }); return; }
    ctx.fillStyle = M.garn[r.id] ? 'rgba(120,240,120,0.25)' : sel ? 'rgba(240,200,80,0.25)' : 'rgba(0,0,0,0.15)';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.globalAlpha = G.stock[r.id] > 0 || M.garn[r.id] ? 1 : 0.35;
    ctx.drawImage(SPR.garn[r.id], r.x + 2, r.y + 5);
    ctx.globalAlpha = 1;
    txt(G.stock[r.id], r.x + 32, r.y + 9, G.stock[r.id] > 0 ? '#fff6d8' : '#ff7070', { align: 'right' });
    if (sel) { ctx.fillStyle = '#f0c850'; ctx.fillRect(r.x, r.y, r.w, 1); ctx.fillRect(r.x, r.y + r.h - 1, r.w, 1); ctx.fillRect(r.x, r.y, 1, r.h); ctx.fillRect(r.x + r.w - 1, r.y, 1, r.h); }
  });
}

// ---------------- The cooler ----------------
const COOLER_COLS = 6, COOLER_ROWS = 2;
const coolerRect = i => ({ x: 44 + (i % COOLER_COLS) * 40, y: 46 + ((i / COOLER_COLS) | 0) * 50, w: 36, h: 46 });

const Cooler = {
  setup(id) {
    const items = [id];
    for (const k of FIND_IDS) {
      const n = k === id ? 0 : Math.min(G.stock[k], 2);
      for (let i = 0; i < n; i++) items.push(k);
    }
    const target = items.shift();
    shuffle(items);
    const list = [target, ...items].slice(0, COOLER_COLS * COOLER_ROWS);
    while (list.length < COOLER_COLS * COOLER_ROWS) list.push(null);
    Object.assign(this, { id, slots: shuffle(list), t: 0, mistakes: 0, msg: '', msgT: 0, done: false, shake: -1, shakeT: 0, sel: { sel: 0 } });
  },
  say(m) { this.msg = m; this.msgT = 1.6; },
};
const coolerPar = () => 4 * shiftMul();

function stateCooler(dt) {
  const C = Cooler, n = C.slots.length;
  if (!C.done) C.t += dt;
  if ((C.msgT -= dt) <= 0) C.msg = '';
  if ((C.shakeT -= dt) <= 0) C.shake = -1;
  const s = C.sel;
  if (pressed.left) { s.sel = (s.sel + n - 1) % n; Sound.play('move'); }
  if (pressed.right) { s.sel = (s.sel + 1) % n; Sound.play('move'); }
  if (pressed.up || pressed.down) { s.sel = (s.sel + COOLER_COLS) % n; Sound.play('move'); }
  let pickI = -1;
  for (let i = 0; i < n; i++) {
    if (!hitR(coolerRect(i))) continue;
    if (mouse.moved) s.sel = i;
    if (mouse.click) pickI = i;
  }
  if (pressed.action) pickI = s.sel;
  if (pickI >= 0 && !C.done) {
    const it = C.slots[pickI];
    if (!it) { Sound.play('nope'); C.say('JUST ICE!'); C.t += 0.5; }
    else if (it === C.id) {
      C.done = true;
      G.stock[it]--;
      C.slots[pickI] = null;
      Sound.play('can');
      Talk.serve(clamp(1 - C.mistakes * 0.34, 0, 1), speedScore(C.t, coolerPar()));
    } else {
      C.mistakes++; C.t += 1.5;
      C.shake = pickI; C.shakeT = 0.35;
      Sound.play('nope');
      C.say(`NOPE, THAT'S ${art(DRINKS[it].name)}!`);
    }
  }
  drawCooler();
}

function drawCooler() {
  const C = Cooler;
  ctx.drawImage(courseScene(COURSES[G.courseIdx]), 0, 0);
  dim(0.25);
  // Cooler box.
  ctx.fillStyle = INK; ctx.fillRect(29, 31, 262, 124);
  ctx.fillStyle = '#2a5ab8'; ctx.fillRect(30, 32, 260, 122);
  ctx.fillStyle = '#3a7ad8'; ctx.fillRect(30, 32, 260, 3);
  ctx.fillStyle = '#f2f0e6'; ctx.fillRect(34, 36, 252, 114);
  ctx.fillStyle = '#d8eef8'; ctx.fillRect(38, 40, 244, 106);
  for (let y = 40; y < 146; y += 6) {
    for (let x = 38 + ((y / 6) % 2) * 3; x < 282; x += 7) {
      ctx.fillStyle = hash2(x, y) < 0.5 ? '#c4e4f4' : '#eef8ff';
      ctx.fillRect(x, y, 5, 4);
    }
  }
  C.slots.forEach((it, i) => {
    const r = coolerRect(i), sel = i === C.sel.sel;
    const sx = C.shake === i ? Math.round(Math.sin(G.t * 60) * 2) : 0;
    if (it) {
      const spr = SPR.cooler[it];
      ctx.drawImage(spr, r.x + (r.w - spr.width) / 2 + sx, r.y + r.h - spr.height - 4);
      txt(DRINKS[it].code, r.x + r.w / 2 + sx, r.y + r.h - 18, '#ffffff', { align: 'center', outline: INK });
    }
    // Ice packed around the bottom.
    ctx.fillStyle = 'rgba(238,248,255,0.85)';
    ctx.fillRect(r.x + 2, r.y + r.h - 6, r.w - 4, 4);
    if (sel) {
      ctx.fillStyle = blink(3) ? '#f0c850' : '#d8283a';
      ctx.fillRect(r.x, r.y, r.w, 1); ctx.fillRect(r.x, r.y + r.h - 1, r.w, 1); ctx.fillRect(r.x, r.y, 1, r.h); ctx.fillRect(r.x + r.w - 1, r.y, 1, r.h);
    }
  });
  // Order banner.
  panel(40, 6, 240, 20, { fill: '#d8283a', edge: '#f0c850' });
  txt('FIND: ' + DRINKS[C.id].name, 48, 12, '#fff6d8');
  const s = C.t;
  txt(s.toFixed(1) + 'S', 272, 12, speedScore(s, coolerPar()) > 0.6 ? '#fff6d8' : '#ffd040', { align: 'right' });
  // Bottom bar.
  panel(40, 158, 240, 18, { fill: '#2a1830', edge: '#f0c850' });
  const it = C.slots[C.sel.sel];
  if (C.msg) txt(C.msg, W / 2, 163, '#ff9090', { align: 'center' });
  else txt(it ? DRINKS[it].name : 'JUST ICE', W / 2, 163, '#fff6d8', { align: 'center' });
}
