'use strict';
// Shared game state, input and drawing helpers.

const W = 320, H = 180;
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;
const SH = '#0b1a10'; // text shadow colour

// Touch controls turn on for phones/tablets (or ?touch=1); see touch.js.
const TOUCH = {
  on: /[?&]touch=1/.test(location.search) || matchMedia('(hover: none) and (pointer: coarse)').matches,
};
// Pick the keyboard or the touch wording for an on-screen hint.
const KEY = (keyText, touchText) => (TOUCH.on ? touchText : keyText);

function fit() {
  let aw = innerWidth, ah = innerHeight;
  const portrait = TOUCH.on && ah > aw;
  document.body.classList.toggle('portrait', portrait);
  if (TOUCH.on) {
    // Leave room for the on-screen controls: below the game in portrait, beside it in landscape.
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
const mouse = { x: -1, y: -1, moved: false, click: false };
const KEYMAP = {
  ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  ' ': 'action', e: 'action', E: 'action', Enter: 'enter',
  Escape: 'pause', p: 'pause', P: 'pause', Shift: 'run',
  Tab: 'levels', l: 'levels', L: 'levels', g: 'swing', G: 'swing',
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
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
function toCanvas(e) {
  const r = cv.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * W / r.width;
  mouse.y = (e.clientY - r.top) * H / r.height;
}
cv.addEventListener('mousemove', e => { toCanvas(e); mouse.moved = true; });
cv.addEventListener('mousedown', e => { Sound.unlock(); toCanvas(e); mouse.click = true; pressed.any = true; });
const confirmPressed = () => pressed.enter || pressed.action || mouse.click;

// ---------------- Data ----------------
const TREASURES = [
  { id: 'worm', name: 'WORM', label: 'JUST A WIGGLY WORM!', w: 16 },
  { id: 'ball', name: 'GOLF BALL', label: 'AN OLD GOLF BALL!', w: 22 },
  { id: 'coin', name: 'COIN', label: 'AN ANTIQUE COIN!', w: 18 },
  { id: 'emerald', name: 'EMERALD', label: 'AN EMERALD!', w: 12, rare: true },
  { id: 'sapphire', name: 'SAPPHIRE', label: 'A SAPPHIRE!', w: 10, rare: true },
  { id: 'amethyst', name: 'AMETHYST', label: 'AN AMETHYST!', w: 9, rare: true },
  { id: 'ruby', name: 'RUBY', label: 'A RUBY!', w: 7, rare: true },
  { id: 'diamond', name: 'DIAMOND', label: 'A SPARKLING DIAMOND!', w: 3, rare: true },
  { id: 'chest', name: 'CHEST', label: 'A PIRATE TREASURE CHEST!', w: 1.5, rare: true },
  { id: 'goblin', name: 'GOBLIN CHEST', label: 'A SPOOKY GOBLIN CHEST!', w: 1.2, rare: true },
  { id: 'club', name: 'GOLD CLUB', label: 'A GOLDEN GOLF CLUB!', w: 0, rare: true, keeper: true },
];
const TREASURE_BY_ID = Object.fromEntries(TREASURES.map(t => [t.id, t]));
// What the Lost & Found pays for returning each treasure.
const REWARD = { ball: 2, coin: 4, emerald: 8, sapphire: 10, amethyst: 9, ruby: 12, diamond: 25, chest: 40, goblin: 50 };
const PAY = { divot: 5, pitch: 3 };
const DIRV = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] };
const WALK = ['A', 'S', 'B', 'S'];
const DIG_MUL = [1, 0.7, 0.45];   // action time per shovel level
const MOVE_MUL = [1, 1.22, 1.45]; // speed per shoe level

function rollTreasure() {
  const total = TREASURES.reduce((a, t) => a + t.w, 0);
  let r = Math.random() * total;
  for (const t of TREASURES) { if (!t.w) continue; r -= t.w; if (r <= 0) return t; }
  return TREASURES[0];
}

const G = {
  state: 'charSelect', t: 0, introT: 0, introSeen: false,
  char: 'miles', courseIdx: 0,
  money: 0, coll: {}, returned: 0,
  levels: [], cur: 0, hole: null, range: null, p: null, stats: null,
  cam: { x: 0, y: 0 }, parts: [], floats: [], toast: null, popup: null,
  sel: 0, doneT: 0,
  fade: { a: 1, dir: -1, cb: null },
  music: { acc: 0, step: 0 },
  best: 0, bestYards: 0, newBest: false,
  upg: { shovel: 0, shoes: 0 },
  looks: { owned: {}, worn: {} },
  hasClub: false, pendingClub: 0,
  gadgets: { detector: false },
  dog: false, dogObj: null,
};
try {
  G.best = +localStorage.getItem('milesOfGolfBest') || 0;
  G.bestYards = +localStorage.getItem('milesOfGolfYards') || 0;
  G.char = localStorage.getItem('milesOfGolfChar') || 'miles';
} catch (e) { /* storage unavailable */ }
if (!CHARACTERS[G.char]) G.char = 'miles';

const charDef = () => CHARACTERS[G.char];
const course = () => COURSES[G.courseIdx];
const curLevel = () => G.levels[G.cur];
const gameTitle = () => charDef().name + ' OF GOLF';
function save(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { /* ignore */ } }

function go(cb) {
  if (G.fade.dir === 1) return;
  G.fade.dir = 1;
  G.fade.cb = cb;
}

function addMoney(n) {
  G.money += n;
  if (G.stats) G.stats.earned += n;
}

// ---------------- Text and panels ----------------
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

function panel(x, y, w, h, o = {}) {
  const fill = o.fill || '#1f3a2a', edge = o.edge || '#f2e2b0', dark = '#0e1c14';
  ctx.fillStyle = dark;
  ctx.fillRect(x + 1, y - 1, w - 2, h + 2);
  ctx.fillRect(x - 1, y + 1, w + 2, h - 2);
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = edge;
  ctx.fillRect(x + 1, y, w - 2, 1); ctx.fillRect(x + 1, y + h - 1, w - 2, 1);
  ctx.fillRect(x, y + 1, 1, h - 2); ctx.fillRect(x + w - 1, y + 1, 1, h - 2);
  ctx.globalAlpha = o.alpha ?? 0.94;
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
  ctx.globalAlpha = 1;
}

function dim(a = 0.45) { ctx.fillStyle = `rgba(0,0,0,${a})`; ctx.fillRect(0, 0, W, H); }
function blink(rate = 2) { return Math.floor(G.t * rate * 2) % 2 === 0; }

function drawStar(x, y, col = '#fff6c0') {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = col;
  ctx.fillRect(x, y - 2, 1, 5);
  ctx.fillRect(x - 2, y, 5, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, 1, 1);
}

function drawIcon(id, x, y, scale = 1) {
  const c = SPR.icons[id];
  ctx.drawImage(c, Math.round(x), Math.round(y), c.width * scale, c.height * scale);
}

// ---------------- Characters (with shop cosmetics) ----------------
const charCache = {};
function composeChar(dir, frame, who = G.char) {
  const lk = G.looks.worn, cd = CHARACTERS[who];
  const key = who + dir + frame + (lk.shades ? 1 : 0) + (lk.cape ? 1 : 0) + (lk.crown ? 1 : 0);
  if (charCache[key]) return charCache[key];
  const spr = SPR.chars[who][dir][frame];
  const c = makeCanvas(14, spr.height + 3), g = c.getContext('2d');
  const CAPE = '#d8303a', CAPED = '#9a1e28', cy = cd.capeY;
  if (lk.cape && dir !== 'up') {
    g.fillStyle = CAPED;
    if (dir === 'down') { g.fillRect(0, cy, 1, 6); g.fillRect(13, cy, 1, 6); }
    else if (dir === 'right') { g.fillRect(1, cy, 3, 7); g.fillStyle = CAPE; g.fillRect(2, cy, 2, 6); }
    else { g.fillRect(10, cy, 3, 7); g.fillStyle = CAPE; g.fillRect(10, cy, 2, 6); }
  }
  g.drawImage(spr, 1, 3);
  if (lk.cape && dir === 'up') {
    g.fillStyle = CAPE; g.fillRect(3, cy, 8, 6);
    g.fillStyle = CAPED; g.fillRect(3, cy + 6, 8, 1); g.fillRect(3, cy, 1, 6); g.fillRect(10, cy, 1, 6);
  }
  if (lk.shades && dir !== 'up') {
    const [x, y, w, h] = cd.shades[dir];
    g.fillStyle = '#111'; g.fillRect(x, y, w, h);
    g.fillStyle = '#7ad0ff'; g.fillRect(x, y, 1, 1); g.fillRect(x + w - 2, y, 1, 1);
  }
  if (lk.crown) {
    g.fillStyle = '#f5c542';
    g.fillRect(4, 0, 1, 1); g.fillRect(6, 0, 2, 1); g.fillRect(9, 0, 1, 1);
    g.fillRect(4, 1, 6, 1);
    g.fillStyle = '#c8962a'; g.fillRect(4, 2, 6, 1);
    g.fillStyle = '#e04b3a'; g.fillRect(6, 2, 2, 1);
  }
  charCache[key] = c;
  return c;
}

// Feet at (x, y). opts.swim draws only head and shoulders with ripples.
function drawChar(x, y, dir, frame, yoff = 0, scale = 1, who = G.char, opts = {}) {
  const c = composeChar(dir, frame, who);
  if (opts.swim) {
    const cut = CHARACTERS[who].capeY + 2;
    const bob = Math.round(Math.sin(G.t * 4));
    ctx.drawImage(c, 0, 0, 14, cut, Math.round(x - 7), Math.round(y - cut + 3 + bob), 14, cut);
    ctx.fillStyle = '#d6f0ff';
    const r = 6 + Math.floor((G.t * 3) % 3);
    ctx.fillRect(Math.round(x - r), Math.round(y + 3 + bob), 3, 1);
    ctx.fillRect(Math.round(x + r - 2), Math.round(y + 3 + bob), 3, 1);
    ctx.fillStyle = '#ffffff80'; ctx.fillRect(Math.round(x - 5), Math.round(y + 2 + bob), 10, 1);
    return;
  }
  ctx.globalAlpha = 0.28; ctx.fillStyle = '#000';
  pixelEllipse(ctx, x, y, 5 * scale, 2 * scale);
  ctx.globalAlpha = 1;
  ctx.drawImage(c, Math.round(x - 7 * scale), Math.round(y + (yoff - (c.height - 1)) * scale), 14 * scale, c.height * scale);
}

// ---------------- Course pieces ----------------
function drawCloud(cx, cy, ss) {
  ctx.fillStyle = ss ? '#e9a4a0' : '#d6ebfa';
  pixelEllipse(ctx, cx, cy + 2, 16, 5); pixelEllipse(ctx, cx - 10, cy + 3, 9, 4); pixelEllipse(ctx, cx + 11, cy + 3, 10, 4);
  ctx.fillStyle = ss ? '#fbd0c0' : '#ffffff';
  pixelEllipse(ctx, cx, cy, 14, 5); pixelEllipse(ctx, cx - 9, cy + 2, 8, 3); pixelEllipse(ctx, cx + 10, cy + 2, 9, 3);
}

function drawFlag(x, y, t, col = '#e8402f') {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = '#1b1b1b'; ctx.fillRect(x - 2, y - 1, 5, 2);
  ctx.fillStyle = '#f4f4f4'; ctx.fillRect(x, y - 24, 1, 24);
  ctx.fillStyle = '#ffe066'; ctx.fillRect(x, y - 25, 1, 1);
  for (let c = 0; c < 10; c++) {
    const hgt = Math.max(1, Math.round(7 * (1 - c / 11)));
    const off = Math.round(Math.sin(t * 6 - c * 0.7) * 1.2);
    const top = y - 24 + Math.round((7 - hgt) / 2) + off;
    ctx.fillStyle = col;
    ctx.fillRect(x + 1 + c, top, 1, hgt);
    ctx.fillStyle = '#ffffff40';
    ctx.fillRect(x + 1 + c, top, 1, 1);
  }
}

function drawSign(x, y, label) {
  const w = Math.max(12, Font.width(label) + 6);
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x, y - 8, 2, 9);
  ctx.fillRect(x + 1 - Math.round(w / 2) - 1, y - 18, w + 2, 11);
  ctx.fillStyle = '#a8692e'; ctx.fillRect(x + 1 - Math.round(w / 2), y - 17, w, 9);
  txt(label, x + 1, y - 16, '#fff6d8', { align: 'center' });
}

function drawTeeMarker(x, y) {
  ctx.fillStyle = '#8a1e14'; ctx.fillRect(x - 1, y - 1, 3, 3);
  ctx.fillStyle = '#e8402f'; ctx.fillRect(x - 1, y - 2, 3, 2);
  ctx.fillStyle = '#ffb0a0'; ctx.fillRect(x - 1, y - 2, 1, 1);
}

function drawDivot(x, y, done, t) {
  if (!done) {
    ctx.fillStyle = '#3a2414'; ctx.fillRect(x - 4, y - 1, 8, 3);
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - 3, y - 2, 7, 3);
    ctx.fillStyle = '#4a3020'; ctx.fillRect(x - 3, y, 7, 1);
    ctx.fillStyle = '#3f7f2f'; ctx.fillRect(x + 4, y - 5, 4, 2);
    ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x + 4, y - 3, 4, 1);
  } else if (t < 5) {
    ctx.globalAlpha = Math.min(1, (5 - t) / 2);
    ctx.fillStyle = '#cdb878'; ctx.fillRect(x - 3, y - 2, 7, 3);
    ctx.fillStyle = '#7fc85a';
    ctx.fillRect(x - 2, y - 2, 1, 1); ctx.fillRect(x + 1, y - 1, 1, 1); ctx.fillRect(x + 3, y, 1, 1);
    ctx.globalAlpha = 1;
  }
}

function drawPitch(x, y, done) {
  if (done) return;
  ctx.fillStyle = '#4d8a35';
  ctx.fillRect(x - 2, y - 3, 4, 1); ctx.fillRect(x - 3, y - 2, 1, 3); ctx.fillRect(x + 2, y - 2, 1, 3);
  ctx.fillStyle = '#6b4a2b'; ctx.fillRect(x - 2, y - 2, 4, 3);
  ctx.fillStyle = '#3a2a18'; ctx.fillRect(x - 1, y - 1, 2, 1);
}

function drawBall(x, y) {
  ctx.fillStyle = '#8a9098'; ctx.fillRect(Math.round(x), Math.round(y) + 1, 2, 1);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
}

// ---------------- Backdrops (title, intro, menus) ----------------
const SKY_DAY = ['#4aa3e6', '#5cb0ea', '#6fbdee', '#84c9f1', '#9bd5f3', '#b3e0f3', '#cfe9ef', '#f2e9c4'];
const SKY_SUNSET = ['#3b3a7a', '#5a4590', '#8a4f98', '#c0598f', '#e86f7d', '#f6916a', '#fbb36a', '#fdd58a'];
const FAR_TREES = [24, 52, 63, 110, 180, 205, 232, 296];
// Mt Si's rocky face, as (x, top-y) points.
const MTSI = [[-10, 108], [20, 98], [45, 80], [62, 64], [78, 50], [90, 40], [98, 44], [108, 34], [118, 42], [126, 40],
  [140, 54], [160, 66], [190, 82], [230, 96], [270, 104], [330, 110]];

function heightAt(pts, x) {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    if (x >= x0 && x <= x1) return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
  }
  return 200;
}

// Background mountains for a scene style ('mtsi' or 'ridge'). ox = parallax scroll.
function drawBackdrop(style, ss, ox = 0) {
  if (style === 'ridge') {
    const far = ss ? '#5a5a7a' : '#5f8f8a', near = ss ? '#3a4a4a' : '#3c6e5c';
    for (let x = 0; x < W; x++) {
      const wx = x + ox * 0.3;
      const k = ((wx % 7) + 7) % 7, spike = k < 4 ? k * 3 : (7 - k) * 3;
      const h = Math.round(86 + 7 * Math.sin(wx * 0.025) - spike);
      ctx.fillStyle = far; ctx.fillRect(x, h, 1, H - h);
    }
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#e8f4f0'; ctx.fillRect(0, 94, W, 6); ctx.globalAlpha = 1;
    for (let x = 0; x < W; x++) {
      const wx = x + ox * 0.5;
      const k = ((wx % 9) + 9) % 9, spike = k < 5 ? k * 3 : (9 - k) * 3.5;
      const h = Math.round(104 + 5 * Math.sin(wx * 0.04 + 1) - spike);
      ctx.fillStyle = near; ctx.fillRect(x, h, 1, H - h);
    }
  } else {
    for (let x = 0; x < W; x++) {
      const wx = x + ox * 0.15;
      const mx = ((wx % 400) + 400) % 400;
      const h = Math.round(heightAt(MTSI, mx));
      const shade = mx > 108 && mx < 200;
      ctx.fillStyle = ss ? (shade ? '#5a4a6a' : '#7a6a88') : (shade ? '#6c7c92' : '#8798ad');
      ctx.fillRect(x, h, 1, H - h);
      if (h < 60) { ctx.fillStyle = ss ? '#f8d8e0' : '#f2f6fa'; ctx.fillRect(x, h, 1, Math.round((60 - h) * 0.5) + 2); }
      if (hash2(mx, 7) < 0.25 && h < 100) { ctx.fillStyle = ss ? '#4a3a5a' : '#5a6a7e'; ctx.fillRect(x, h + 8 + (mx % 9), 1, 4); }
    }
  }
}

function drawScene(t, o = {}) {
  const ss = !!o.sunset;
  const style = o.style || 'mtsi';
  const sky = ss ? SKY_SUNSET : SKY_DAY;
  for (let i = 0; i < sky.length; i++) { ctx.fillStyle = sky[i]; ctx.fillRect(0, i * 15, W, 15); }
  const sy = Math.round(o.sunY ?? 46);
  ctx.fillStyle = ss ? '#ff9a4a' : '#ffe68a'; pixelEllipse(ctx, 250, sy, 14, 14);
  ctx.fillStyle = ss ? '#ffc870' : '#fff6c8'; pixelEllipse(ctx, 250, sy, 11, 11);
  drawBackdrop(style, ss);
  const cys = [18, 36, 26, 48];
  for (let i = 0; i < 4; i++) drawCloud(((i * 107 + t * (4 + i)) % 420) - 50, cys[i], ss);

  const ridgeA = x => Math.round(104 + 4 * Math.sin(x * 0.02) + 3 * Math.sin(x * 0.051 + 2));
  const ridgeB = x => Math.round(118 + 5 * Math.sin(x * 0.027 + 1) + 3 * Math.sin(x * 0.07));
  ctx.fillStyle = ss ? '#6a7a6a' : (style === 'ridge' ? '#5a9a6a' : '#8cc47a');
  for (let x = 0; x < W; x++) { const h = ridgeA(x); ctx.fillRect(x, h, 1, H - h); }
  for (const tx of FAR_TREES) {
    const h = ridgeB(tx);
    if (style === 'ridge') {
      ctx.fillStyle = ss ? '#2a3a30' : '#24583a';
      for (let r = 0; r < 14; r++) ctx.fillRect(tx - Math.floor(r / 3), h - 14 + r, 1 + 2 * Math.floor(r / 3), 1);
    } else {
      ctx.fillStyle = ss ? '#3a4a3a' : '#3d8a45'; pixelEllipse(ctx, tx, h - 6, 5, 6);
      ctx.fillStyle = ss ? '#4f5f45' : '#55a552'; pixelEllipse(ctx, tx - 1, h - 8, 3, 3);
    }
  }
  ctx.fillStyle = ss ? '#55704a' : (style === 'ridge' ? '#4a9450' : '#69ad57');
  for (let x = 0; x < W; x++) { const h = ridgeB(x); ctx.fillRect(x, h, 1, H - h); }

  ctx.fillStyle = ss ? '#4a8a3c' : '#58a845'; ctx.fillRect(0, 134, W, H - 134);
  ctx.fillStyle = ss ? '#52933f' : '#62b34c';
  for (let x = -40; x < W + 40; x += 28) {
    for (let y = 134; y < H; y++) ctx.fillRect(x + Math.round((y - 134) * 0.5), y, 14, 1);
  }
  ctx.fillStyle = ss ? '#3e7a33' : '#4a9640'; ctx.fillRect(0, 134, W, 1);
  ctx.fillStyle = '#c4a866'; pixelEllipse(ctx, 214, 168, 20, 6);
  ctx.fillStyle = ss ? '#e8c890' : '#ead79c'; pixelEllipse(ctx, 214, 168, 18, 5);
  ctx.fillStyle = ss ? '#6cbf4e' : '#86d860'; pixelEllipse(ctx, 272, 150, 30, 7);
  drawFlag(272, 150, t);
}

function drawTitle(y, title = gameTitle()) {
  const sc = title.length > 13 ? 3 : 3;
  txt(title, W / 2, y + 2, '#3a2412', { align: 'center', scale: sc });
  txt(title, W / 2, y, '#ffe066', { align: 'center', scale: sc, outline: '#3a2412', ow: 2 });
  const w = Font.width(title, sc), x0 = Math.round(W / 2 - w / 2);
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < title.length; i++) {
    const gl = GLYPHS[title[i]];
    if (!gl) continue;
    for (let c = 0; c < 5; c++) if (gl[0] & (16 >> c)) ctx.fillRect(x0 + i * 6 * sc + c * sc, y, sc, 1);
  }
  ctx.globalAlpha = 1;
}

// ---------------- Menus ----------------
function menuInput(n, cx, y0, gap, w) {
  if (pressed.up) { G.sel = (G.sel + n - 1) % n; Sound.play('move'); }
  if (pressed.down) { G.sel = (G.sel + 1) % n; Sound.play('move'); }
  for (let i = 0; i < n; i++) {
    const ry = y0 + i * gap - 3;
    const inside = mouse.x >= cx - w / 2 && mouse.x <= cx + w / 2 && mouse.y >= ry && mouse.y < ry + gap;
    if (inside && mouse.moved && G.sel !== i) { G.sel = i; Sound.play('move'); }
    if (inside && mouse.click) { G.sel = i; return i; }
  }
  if (pressed.enter || pressed.action) return G.sel;
  return -1;
}

function drawMenu(items, cx, y0, gap) {
  items.forEach((s, i) => {
    const on = i === G.sel;
    txt(s, cx, y0 + i * gap, on ? '#ffe066' : '#e8f0e0', { align: 'center', shadow: SH });
    if (on) {
      const w = Font.width(s), bob = Math.round(Math.sin(G.t * 8));
      txt('>', cx - w / 2 - 10 + bob, y0 + i * gap, '#ffe066', { shadow: SH });
      txt('<', cx + w / 2 + 5 - bob, y0 + i * gap, '#ffe066', { shadow: SH });
    }
  });
}

// ---------------- World effects shared by holes and the range ----------------
function sparkle(x, y, n = 8, cols = ['#fff6c0', '#ffe066', '#ffffff']) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    G.parts.push({ x, y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40 - 10, g: 30, life: 0.5 + Math.random() * 0.3, col: cols[i % cols.length] });
  }
}
function confetti(x, y, n = 50) {
  const cols = ['#e8402f', '#ffe066', '#3f86d6', '#3fd17a', '#ffffff', '#b56cf0'];
  for (let i = 0; i < n; i++) {
    G.parts.push({
      x: x + (Math.random() - 0.5) * 20, y, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 80, g: 120,
      life: 1.2 + Math.random() * 0.8, col: cols[i % cols.length], size: 2,
    });
  }
}
function floatText(x, y, s, col) { G.floats.push({ x, y, s, col, life: 1.1 }); }
function toast(s, life = 2.4) { G.toast = { s, life }; }

function updateCam(dt, snap, world, px, py) {
  const tx = clamp(px - W / 2, 0, world.MW - W), ty = clamp(py - H / 2 - 6, 0, world.MH - H);
  if (snap) { G.cam.x = tx; G.cam.y = ty; return; }
  const k = Math.min(1, dt * 7);
  G.cam.x += (tx - G.cam.x) * k;
  G.cam.y += (ty - G.cam.y) * k;
}

function updateFx(dt) {
  G.parts = G.parts.filter(q => (q.life -= dt) > 0);
  for (const q of G.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; }
  G.floats = G.floats.filter(f => (f.life -= dt) > 0);
  for (const f of G.floats) f.y -= 14 * dt;
  if (G.toast && (G.toast.life -= dt) <= 0) G.toast = null;
  if (G.popup && (G.popup.t += dt) > 1.6) G.popup = null;
}

// Particles and floating text, drawn inside the world transform.
function drawFxWorld() {
  for (const q of G.parts) { ctx.fillStyle = q.col; const s = q.size || 1; ctx.fillRect(Math.round(q.x), Math.round(q.y), s, s); }
  for (const fl of G.floats) {
    ctx.globalAlpha = Math.min(1, fl.life * 2);
    txt(fl.s, fl.x, fl.y, fl.col, { align: 'center', outline: SH });
    ctx.globalAlpha = 1;
  }
}

// Edge-of-screen arrow pointing at a world position that is off screen.
function drawArrowTo(tx, ty, fromX, fromY, col, size = 5) {
  const sx = tx - G.cam.x, sy = ty - G.cam.y;
  if (sx > 8 && sx < W - 8 && sy > 20 && sy < H - 8) return;
  const px = fromX - G.cam.x, py = fromY - G.cam.y - 8;
  const a = Math.atan2(sy - py, sx - px), ca = Math.cos(a), sa = Math.sin(a);
  const hw = W / 2 - 12, hh = (H - 13) / 2 - 10, cxm = W / 2, cym = 13 + (H - 13) / 2;
  const k = Math.min(hw / Math.max(Math.abs(ca), 1e-6), hh / Math.max(Math.abs(sa), 1e-6));
  const bob = Math.sin(G.t * 6) * 2;
  const ax = cxm + ca * (k + bob), ay = cym + sa * (k + bob);
  const tri = (s, c) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(ax + ca * s * 1.2, ay + sa * s * 1.2);
    ctx.lineTo(ax - ca * s * 0.8 - sa * s, ay - sa * s * 0.8 + ca * s);
    ctx.lineTo(ax - ca * s * 0.8 + sa * s, ay - sa * s * 0.8 - ca * s);
    ctx.closePath();
    ctx.fill();
  };
  tri(size + 2, SH);
  tri(size, col);
}

function drawToast() {
  if (!G.toast) return;
  const s = G.toast.s, w = Font.width(s) + 14;
  panel(Math.round(W / 2 - w / 2), H - 34, w, 14, { fill: '#3a2a12', alpha: 0.9 });
  txt(s, W / 2, H - 30, '#ffe066', { align: 'center', shadow: SH });
}

function hudBar() {
  ctx.fillStyle = 'rgba(12,24,16,0.75)'; ctx.fillRect(0, 0, W, 13);
  ctx.fillStyle = 'rgba(242,226,176,0.35)'; ctx.fillRect(0, 13, W, 1);
  drawIcon('coin', 3, 3);
  txt('$' + G.money, 14, 3, '#ffe066', { shadow: SH });
}

// Grid of treasure types with counts.
function drawCollection(x0, y0, cols, cw, rh) {
  TREASURES.filter(t => t.id !== 'worm').forEach((t, i) => {
    const x = x0 + (i % cols) * cw, y = y0 + Math.floor(i / cols) * rh;
    const n = t.id === 'club' ? (G.hasClub ? 1 : 0) : (G.coll[t.id] || 0);
    if (!n) ctx.globalAlpha = 0.35;
    drawIcon(t.id, x, y);
    txt('X' + n, x + 11, y + 1, n ? '#ffffff' : '#9aa89a', { shadow: SH });
    ctx.globalAlpha = 1;
  });
}
