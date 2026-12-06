'use strict';
// Shared state, input, drawing helpers and fade transitions.

const W = 320, H = 180;
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const SH = '#1a0e14';

const SHIFT_HOLES = 6;   // holes in a shift
const TURN_AFTER = 3;    // the bar opens again after this hole
const HOLE_TIME = 80;    // seconds on each hole
const COOLDOWN = 3;      // a golfer can buy again this many holes later
const DRINK_LIMIT = 3;   // drinks per golfer per shift

// Touch controls turn on for phones/tablets (or ?touch=1); see touch.js.
const TOUCH = {
  on: /[?&]touch=1/.test(location.search) || matchMedia('(hover: none) and (pointer: coarse)').matches,
};
const KEY = (keyText, touchText) => (TOUCH.on ? touchText : keyText);

function fit() {
  let aw = innerWidth, ah = innerHeight;
  const portrait = TOUCH.on && ah > aw;
  document.body.classList.toggle('portrait', portrait);
  if (TOUCH.on) {
    if (portrait) ah -= Math.min(290, ah * 0.45);
    else aw -= 2 * clamp(aw * 0.18, 110, 160);
  }
  const s = Math.min(aw / W, ah / H);
  const k = s >= 1 && !TOUCH.on ? Math.floor(s) : s;
  cv.style.width = W * k + 'px';
  cv.style.height = H * k + 'px';
}
addEventListener('resize', fit);
fit();

// ---------------- Input ----------------
const keys = {}, pressed = {};
const mouse = { x: -1, y: -1, moved: false, click: false, down: false };
const KEYMAP = {
  ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  ' ': 'action', Enter: 'action', e: 'action', E: 'action', z: 'action', Z: 'action',
  Escape: 'back', Backspace: 'back', x: 'back', X: 'back', p: 'back', P: 'back', q: 'back', Q: 'back',
  m: 'music', M: 'music', h: 'honk', H: 'honk',
};
addEventListener('keydown', e => {
  Sound.unlock();
  const k = KEYMAP[e.key];
  if (k) {
    if (!keys[k]) pressed[k] = true;
    keys[k] = true;
    e.preventDefault();
  }
  if (!e.repeat) pressed.any = true;
});
addEventListener('keyup', e => { const k = KEYMAP[e.key]; if (k) keys[k] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; });
function toCanvas(e) {
  const r = cv.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * W / r.width;
  mouse.y = (e.clientY - r.top) * H / r.height;
}
cv.addEventListener('mousemove', e => { toCanvas(e); mouse.moved = true; });
cv.addEventListener('mousedown', e => { Sound.unlock(); toCanvas(e); mouse.click = true; mouse.down = true; mouse.moved = true; pressed.any = true; });
addEventListener('mouseup', () => { mouse.down = false; });
const hit = (x, y, w, h) => mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;
const hitR = r => r && hit(r.x, r.y, r.w, r.h);

// Up/down list navigation with mouse and touch. Returns the picked index or -1.
function navList(st, n, rects, opts = {}) {
  const up = opts.horizontal ? 'left' : 'up', down = opts.horizontal ? 'right' : 'down';
  if (pressed[up]) { st.sel = (st.sel - 1 + n) % n; Sound.play('move'); }
  if (pressed[down]) { st.sel = (st.sel + 1) % n; Sound.play('move'); }
  if (rects) {
    for (let i = 0; i < n; i++) {
      if (!hitR(rects[i])) continue;
      if (mouse.moved && st.sel !== i) st.sel = i;
      if (mouse.click) { st.sel = i; return i; }
    }
  }
  if (pressed.action) return st.sel;
  return -1;
}

// ---------------- Game state ----------------
const G = {
  state: 'intro', t: 0, st: 0, sel: 0,
  fade: { a: 1, dir: -1, cb: null },
  money: 0, rep: 3, shift: 1, courseIdx: 0, holeNum: 1,
  stock: {}, upg: {}, regulars: {}, stats: null,
  hole: null, cart: null, cam: { x: 0, y: 0 },
  toast: null, floats: [], hasSave: false, best: 0,
};

function startStock() {
  const s = {};
  for (const id of FIND_IDS) s[id] = 4;
  s.cola = s.lemonlime = s.rootbeer = 3;
  for (const id of ING_IDS) s[id] = 4;
  for (const id of GARN_IDS) s[id] = 6;
  return s;
}
const maxStock = id => (FIND_IDS.includes(id) && G.upg.cooler ? 20 : 12);

function newGame() {
  G.money = 30; G.rep = 3; G.shift = 1; G.upg = {}; G.stock = startStock(); G.courseIdx = 0;
}
function newShiftStats() {
  G.stats = { served: 0, sales: 0, tips: 0, best: 0, bestBy: '', missed: 0, startRep: G.rep };
  G.regulars = {};
}
function saveGame() {
  try {
    localStorage.setItem('cartGirl1988', JSON.stringify({
      money: G.money, rep: G.rep, shift: G.shift, stock: G.stock, upg: G.upg, courseIdx: G.courseIdx, best: G.best,
    }));
    G.hasSave = true;
  } catch (e) { /* storage unavailable */ }
}
function loadGame() {
  try {
    const d = JSON.parse(localStorage.getItem('cartGirl1988'));
    if (!d) return false;
    G.money = d.money | 0; G.rep = clamp(+d.rep || 3, 0, 5); G.shift = d.shift || 1;
    G.stock = { ...startStock(), ...d.stock }; G.upg = d.upg || {}; G.courseIdx = d.courseIdx || 0; G.best = d.best || 0;
    return true;
  } catch (e) { return false; }
}
try { G.hasSave = !!localStorage.getItem('cartGirl1988'); } catch (e) { /* ignore */ }

const addRep = n => { G.rep = clamp(G.rep + n, 0, 5); };
const shiftMul = () => Math.max(0.75, 1 - (G.shift - 1) * 0.05);

function setState(s) { G.state = s; G.st = 0; G.sel = 0; }
function go(cb) {
  if (G.fade.dir === 1) return;
  G.fade.dir = 1;
  G.fade.cb = cb;
}
function goState(s, fn) { go(() => { if (fn) fn(); setState(s); }); }

function toast(text, time = 2) { G.toast = { text, t: time }; }
function floatText(text, x, y, col = '#f0c850') { G.floats.push({ text, x, y, t: 0, col }); }

// ---------------- Drawing helpers ----------------
function txt(s, x, y, color = '#fff', o = {}) {
  s = String(s);
  const sc = o.scale || 1;
  const w = Font.width(s, sc);
  if (o.align === 'center') x = Math.round(x - w / 2);
  else if (o.align === 'right') x = Math.round(x - w);
  if (o.outline) {
    const ow = o.ow || 1;
    for (let dy = -ow; dy <= ow; dy += ow)
      for (let dx = -ow; dx <= ow; dx += ow)
        if (dx || dy) Font.draw(ctx, s, x + dx, y + dy, o.outline, sc);
  }
  if (o.shadow) Font.draw(ctx, s, x + (o.sd || 1), y + (o.sd || 1), o.shadow, sc);
  Font.draw(ctx, s, x, y, color, sc);
  return w;
}

function wrap(s, n) {
  const lines = [];
  let line = '';
  for (const w of String(s).split(' ')) {
    if (!line) line = w;
    else if ((line + ' ' + w).length <= n) line += ' ' + w;
    else { lines.push(line); line = w; }
  }
  if (line) lines.push(line);
  return lines;
}

function panel(x, y, w, h, o = {}) {
  const fill = o.fill || '#2a1830', edge = o.edge || '#f2e2b0', dark = '#0e0810';
  ctx.fillStyle = dark;
  ctx.fillRect(x + 1, y - 1, w - 2, h + 2);
  ctx.fillRect(x - 1, y + 1, w + 2, h - 2);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = edge;
  ctx.fillRect(x + 1, y, w - 2, 1); ctx.fillRect(x + 1, y + h - 1, w - 2, 1);
  ctx.fillRect(x, y + 1, 1, h - 2); ctx.fillRect(x + w - 1, y + 1, 1, h - 2);
  ctx.globalAlpha = o.alpha ?? 0.95;
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.globalAlpha = 1;
}

function dim(a = 0.45) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, 0, W, H); }
function blink(rate = 2) { return Math.floor(G.t * rate * 2) % 2 === 0; }

const STAR_ROWS = ['..#..', '.###.', '#####', '.###.', '.#.#.'];
function star(x, y, col) {
  ctx.fillStyle = col;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (STAR_ROWS[r][c] === '#') ctx.fillRect(x + c, y + r, 1, 1);
}
// n stars out of max (half stars allowed).
function stars(x, y, n, max = 5, on = '#f0c850', off = '#4a3a50') {
  for (let i = 0; i < max; i++) {
    star(x + i * 6, y, off);
    if (n >= i + 1) star(x + i * 6, y, on);
    else if (n >= i + 0.5) { ctx.save(); ctx.beginPath(); ctx.rect(x + i * 6, y, 3, 5); ctx.clip(); star(x + i * 6, y, on); ctx.restore(); }
  }
}

function heart(x, y, col = '#ff5a8a') { Font.draw(ctx, '@', x, y, col); }

// A pro shop bar menu board: dark wood frame, green chalkboard, brass nameplate.
const boardCache = {};
function boardBase(w, h) {
  const key = w + 'x' + h;
  if (boardCache[key]) return boardCache[key];
  const c = makeCanvas(w, h), g = c.getContext('2d');
  g.fillStyle = '#2a160a'; g.fillRect(0, 0, w, h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const grain = Math.sin(y * 0.9 + Math.sin(x * 0.05) * 3) + hash2(x, y) * 0.6;
      g.fillStyle = grain > 0.9 ? '#8e5a2e' : grain < -0.6 ? '#5e3618' : '#744622';
      g.fillRect(x, y, 1, 1);
    }
  }
  g.fillStyle = '#a8703a'; g.fillRect(1, 1, w - 2, 1); g.fillRect(1, 1, 1, h - 2);
  g.fillStyle = '#3a200c'; g.fillRect(1, h - 2, w - 2, 1); g.fillRect(w - 2, 1, 1, h - 2);
  // Chalkboard.
  g.fillStyle = '#0a1612'; g.fillRect(5, 5, w - 10, h - 10);
  for (let y = 6; y < h - 6; y++) {
    for (let x = 6; x < w - 6; x++) {
      const n = hash2(x * 3, y * 5);
      g.fillStyle = n < 0.06 ? '#1e3a30' : n > 0.97 ? '#2c4a3e' : '#17302a';
      g.fillRect(x, y, 1, 1);
    }
  }
  g.fillStyle = '#2a4a40'; g.fillRect(6, h - 7, w - 12, 1); g.fillRect(w - 7, 6, 1, h - 12);
  // Brass corner tacks.
  g.fillStyle = '#e0b850';
  for (const [x, y] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) g.fillRect(x, y, 2, 2);
  boardCache[key] = c;
  return c;
}
function board(x, y, w, h, title) {
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + 3, y + 3, w, h);
  ctx.drawImage(boardBase(w, h), x, y);
  if (title) {
    const tw = Font.width(title) + 16, px = Math.round(x + (w - tw) / 2);
    ctx.fillStyle = '#5a3a08'; ctx.fillRect(px - 1, y - 5, tw + 2, 15);
    ctx.fillStyle = '#e0b850'; ctx.fillRect(px, y - 4, tw, 13);
    ctx.fillStyle = '#fff0a8'; ctx.fillRect(px, y - 4, tw, 1);
    ctx.fillStyle = '#9a7020'; ctx.fillRect(px, y + 8, tw, 1);
    ctx.fillStyle = '#7a5410'; ctx.fillRect(px + 3, y + 1, 2, 2); ctx.fillRect(px + tw - 5, y + 1, 2, 2);
    txt(title, x + w / 2, y - 1, '#3a2408', { align: 'center' });
  }
}
// One line on a menu board, with a dotted leader to the price.
function menuLine(x, y, w, label, price, sel, o = {}) {
  if (sel) {
    ctx.fillStyle = 'rgba(240,200,80,0.16)'; ctx.fillRect(x - 4, y - 2, w + 8, 11);
    if (blink(3) || !o.blink) txt('>', x - 10, y, '#f0c850');
  }
  const col = o.col || (sel ? '#fff6d8' : '#e4d8bc');
  txt(label, x, y, col);
  if (price != null && price !== '') {
    const pw = Font.width(price);
    txt(price, x + w - pw, y, o.priceCol || '#f0c850');
    const lx = x + Font.width(label) + 4, rx = x + w - pw - 3;
    ctx.fillStyle = '#5a7468';
    for (let i = lx; i < rx; i += 3) ctx.fillRect(i, y + 6, 1, 1);
  }
}
// A chunky button. Returns true if clicked.
function button(x, y, w, h, label, sel, o = {}) {
  const base = o.col || '#d8283a';
  ctx.fillStyle = '#0e0810'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = shade(base, -0.35); ctx.fillRect(x, y, w, h);
  ctx.fillStyle = sel ? shade(base, 0.25) : base; ctx.fillRect(x, y, w, h - 2);
  ctx.fillStyle = shade(base, 0.45); ctx.fillRect(x + 1, y, w - 2, 1);
  if (sel) { ctx.fillStyle = '#f0c850'; ctx.fillRect(x - 1, y - 1, w + 2, 1); ctx.fillRect(x - 1, y + h, w + 2, 1); ctx.fillRect(x - 1, y - 1, 1, h + 2); ctx.fillRect(x + w, y - 1, 1, h + 2); }
  txt(label, x + w / 2, y + Math.round((h - 9) / 2) + 1, o.text || '#fff6e0', { align: 'center', shadow: SH });
}

function drawToast() {
  const tt = G.toast;
  if (!tt) return;
  const w = Font.width(tt.text) + 14;
  const a = clamp(tt.t * 3, 0, 1);
  ctx.globalAlpha = a;
  panel(Math.round(W / 2 - w / 2), 140, w, 15, { fill: '#2a1830', edge: '#f0c850' });
  txt(tt.text, W / 2, 144, '#fff6d8', { align: 'center' });
  ctx.globalAlpha = 1;
}
function updateToast(dt) {
  if (G.toast && (G.toast.t -= dt) <= 0) G.toast = null;
  for (const f of G.floats) f.t += dt;
  G.floats = G.floats.filter(f => f.t < 1.4);
}
function drawFloats() {
  for (const f of G.floats) {
    ctx.globalAlpha = clamp(1.4 - f.t, 0, 1);
    txt(f.text, f.x, f.y - f.t * 16, f.col, { align: 'center', outline: SH });
  }
  ctx.globalAlpha = 1;
}

// Sky, distant scenery and fairway behind dialogue scenes, cached per course.
const sceneCache = {};
function courseScene(course) {
  if (sceneCache[course.id]) return sceneCache[course.id];
  const c = makeCanvas(W, H), g = c.getContext('2d');
  const sky = ['#5aa8e8', '#6ab4ec', '#7cc0f0', '#90ccf2', '#a8d8f4', '#c0e4f6'];
  sky.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 12, W, 12); });
  g.fillStyle = '#ffffff';
  for (const [x, y, w] of [[30, 14, 30], [190, 22, 40], [270, 10, 24]]) {
    g.fillRect(x, y, w, 4); g.fillRect(x + 4, y - 3, w - 10, 3); g.fillRect(x + 8, y - 5, w / 3, 2);
  }
  const rnd = mulberry32(course.id === 'mtsi' ? 5 : 9);
  if (course.scene === 'mtsi') {
    // Big mountain.
    for (let x = 0; x < W; x++) {
      const h = 40 + Math.max(0, 36 - Math.abs(x - 170) * 0.42) + Math.sin(x * 0.07) * 3;
      g.fillStyle = '#7a8aa8'; g.fillRect(x, 82 - h, 1, h);
      const snow = Math.max(0, 14 - Math.abs(x - 170) * 0.22);
      g.fillStyle = '#f0f4ff'; g.fillRect(x, 82 - h, 1, snow);
      g.fillStyle = '#6a7a98'; if (x > 170) g.fillRect(x, 82 - h + snow, 1, h - snow);
    }
    g.fillStyle = '#4a8a48';
    for (let x = 0; x < W; x += 6) { const r = 5 + rnd() * 4; pixelEllipse(g, x, 82, r, r * 0.8); }
  } else {
    g.fillStyle = '#7a90a0';
    for (let x = 0; x < W; x++) { const h = 28 + Math.sin(x * 0.03) * 10 + Math.sin(x * 0.11) * 4; g.fillRect(x, 82 - h, 1, h); }
    for (let x = -4; x < W; x += 7) {
      const h = 18 + rnd() * 16;
      g.fillStyle = rnd() < 0.5 ? '#1e5a34' : '#25683c';
      for (let y = 0; y < h; y++) { const hw = Math.round((y / h) * 5); g.fillRect(x - hw, 84 - h + y, hw * 2 + 1, 1); }
    }
  }
  const fair = course.scene === 'mtsi' ? ['#56a84a', '#6dbf4e', '#63b447'] : ['#3f8a46', '#5fb456', '#56a84e'];
  g.fillStyle = fair[0]; g.fillRect(0, 82, W, H - 82);
  for (let i = 0; i < 6; i++) {
    g.fillStyle = fair[1 + (i & 1)];
    const y = 86 + i * i * 3;
    g.fillRect(0, y, W, 2 + i * 2);
  }
  // Distant flag.
  g.fillStyle = '#ffffff'; g.fillRect(212, 70, 1, 14);
  g.fillStyle = '#e02a3a'; g.fillRect(213, 70, 5, 3);
  sceneCache[course.id] = c;
  return c;
}
