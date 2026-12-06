'use strict';
// Shared state, input, drawing helpers, and the paper-style menus and dialogs.

const W = 320, H = 180;
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
ctx.imageSmoothingEnabled = false;

const INK = '#22305e', PAPER = '#fbf6e4', RULE = '#c4d8ee', MARGIN = '#efa0a0',
  REDPEN = '#d23c3c', NAVY = '#2a3a78', MARK = '#ffe36b', SH = '#0d1430', GREEN = '#2f9a4a', FADED = '#8a90a8';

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
const mouse = { x: -1, y: -1, moved: false, click: false };
const KEYMAP = {
  ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right',
  ' ': 'action', e: 'action', E: 'action', Enter: 'enter',
  Escape: 'menu', Tab: 'menu', p: 'menu', P: 'menu',
  Backspace: 'back', x: 'back', X: 'back', q: 'back', Q: 'back',
  m: 'mute', M: 'mute',
};
const inOverlay = e => e.target && e.target.closest && e.target.closest('#hw');
addEventListener('keydown', e => {
  if (inOverlay(e)) return;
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
function clearKeys() { for (const k in keys) keys[k] = false; }
addEventListener('blur', clearKeys);
function toCanvas(e) {
  const r = cv.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * W / r.width;
  mouse.y = (e.clientY - r.top) * H / r.height;
}
cv.addEventListener('mousemove', e => { toCanvas(e); mouse.moved = true; });
cv.addEventListener('mousedown', e => { Sound.unlock(); toCanvas(e); mouse.click = true; pressed.any = true; });
const confirmPressed = () => pressed.enter || pressed.action || mouse.click;
const backPressed = () => pressed.back || pressed.menu;
const inRect = (x, y, w, h) => mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;

// ---------------- State ----------------
const SAVE_KEY = 'sophiasSchoolDay';
const G = {
  scene: 'intro', sceneT: 0, t: 0,
  fade: { a: 1, dir: -1, cb: null },
  music: { acc: 0, step: 0 }, musicOn: true,
  modals: [],
  char: 'sophia', pet: 'cat',
  day: 1, money: 5, inv: { pencil: 2, paper: 1 },
  classes: {}, hall: null,
  p: null, petObj: null, trail: [], cam: { x: 0 },
  floats: [], toast: null, shake: 0, near: null, promptRect: null,
  tray: null, lunchMenu: 'PIZZA', bookIdx: 0, petRot: 0,
  hasSave: false, dayStartMoney: 5,
};
const charDef = () => CHARACTERS[G.char];
const gameTitle = () => (G.char === 'miles' ? "MILES' SCHOOL DAY" : charDef().name + "'S SCHOOL DAY");
const gradedCount = () => SUBJECTS.filter(s => G.classes[s] && G.classes[s].status === 'graded').length;
const allGraded = () => gradedCount() === SUBJECTS.length;

function saveGame() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ char: G.char, pet: G.pet, day: G.day, money: G.money, inv: G.inv }));
  } catch (e) { /* storage unavailable */ }
}
function loadGame() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && CHARACTERS[s.char]) {
      G.char = s.char;
      G.pet = PETS.some(p => p.id === s.pet) ? s.pet : 'cat';
      G.day = Math.max(1, s.day | 0);
      G.money = Math.max(0, s.money | 0);
      G.inv = s.inv && typeof s.inv === 'object' ? s.inv : { pencil: 2, paper: 1 };
      G.hasSave = true;
    }
  } catch (e) { /* ignore */ }
}

function go(cb) {
  if (G.fade.dir === 1) return;
  G.fade.dir = 1;
  G.fade.cb = cb;
}
function setScene(s) { G.scene = s; G.sceneT = 0; G.modals = []; }

function addFloat(x, y, text, color = GREEN) { G.floats.push({ x, y, text, color, t: 1.2 }); }
function toast(text) { G.toast = { text, t: 2.4 }; }
function give(id, n = 1) { G.inv[id] = (G.inv[id] || 0) + n; }
const have = id => G.inv[id] || 0;

// ---------------- Text and paper ----------------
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
  if (o.shadow) Font.draw(ctx, s, x + (o.sd || sc), y + (o.sd || sc), o.shadow, sc);
  Font.draw(ctx, s, x, y, color, sc);
  return w;
}

function wrap(s, max) {
  const out = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      if (!line) line = w;
      else if ((line + ' ' + w).length <= max) line += ' ' + w;
      else { out.push(line); line = w; }
    }
    out.push(line);
  }
  return out;
}

// A sheet of school paper: ruled lines, a red margin, punched holes and an optional navy header.
function paper(x, y, w, h, o = {}) {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = 'rgba(8,10,30,0.4)'; ctx.fillRect(x + 3, y + 3, w, h);
  ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = o.fill || PAPER; ctx.fillRect(x, y, w, h);
  const top = y + (o.head ? 14 : 0);
  if (o.rules !== false) {
    ctx.fillStyle = RULE;
    for (let ry = y + (o.ruleOff ?? (o.head ? 25 : 10)); ry < y + h - 3; ry += (o.gap || 11)) ctx.fillRect(x + 2, ry, w - 4, 1);
  }
  if (o.margin !== false) { ctx.fillStyle = MARGIN; ctx.fillRect(x + (o.margin || 14), top, 1, y + h - top); }
  if (o.holes && h > 40) {
    ctx.fillStyle = '#3a4268';
    for (const f of [0.2, 0.5, 0.8]) pixelEllipse(ctx, x + 6, y + h * f, 2, 2);
  }
  if (o.head) {
    ctx.fillStyle = o.headCol || NAVY; ctx.fillRect(x, y, w, 14);
    txt(o.head, x + w / 2, y + 4, '#fff', { align: 'center' });
  }
}

function dim(a = 0.45) { ctx.fillStyle = `rgba(10,12,34,${a})`; ctx.fillRect(0, 0, W, H); }
function blink(rate = 2) { return Math.floor(G.t * rate * 2) % 2 === 0; }

function drawIcon(id, x, y, scale = 1) {
  const c = SPR.icons[id];
  if (!c) return;
  ctx.drawImage(c, Math.round(x), Math.round(y), c.width * scale, c.height * scale);
}

function drawStar(x, y, col = '#fff6c0') {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = col;
  ctx.fillRect(x, y - 2, 1, 5);
  ctx.fillRect(x - 2, y, 5, 1);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, 1, 1);
}

// Big red letter grade in a hand-drawn circle.
function drawGradeCircle(cx, cy, letter, scale = 4, r = 18) {
  ctx.fillStyle = REDPEN;
  for (let a = 0; a < Math.PI * 2.1; a += 0.04) {
    const rr = r + Math.sin(a * 3) * 0.8;
    ctx.fillRect(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr * 0.9), 2, 2);
  }
  txt(letter, cx + 1, cy - 3.5 * scale, REDPEN, { align: 'center', scale });
}

// ---------------- People and pets ----------------
function drawPerson(spr, x, y, yoff = 0, scale = 1) {
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#000';
  pixelEllipse(ctx, x, y, 5 * scale, 2 * scale);
  ctx.globalAlpha = 1;
  ctx.drawImage(spr, Math.round(x - spr.width * scale / 2), Math.round(y - (spr.height - 1 - yoff) * scale), spr.width * scale, spr.height * scale);
}

function drawFishBowl(x, y, dir) {
  x = Math.round(x); y = Math.round(y);
  ctx.globalAlpha = 0.85;
  ctx.fillStyle = '#7ec8f0'; pixelEllipse(ctx, x, y - 5, 6, 5);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#d6f0ff';
  ctx.fillRect(x - 4, y - 11, 9, 1);
  ctx.fillRect(x - 6, y - 7, 1, 4); ctx.fillRect(x + 6, y - 7, 1, 4);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 4, y - 8, 1, 2);
  const fx = x + Math.round(Math.sin(G.t * 2) * 2), fy = y - 5 + Math.round(Math.sin(G.t * 3));
  const s = Math.cos(G.t * 2) > 0 ? 1 : -1;
  ctx.fillStyle = '#ff8a2a';
  ctx.fillRect(fx - 1, fy - 1, 3, 2); ctx.fillRect(fx - 2 * s - (s < 0 ? 0 : 0), fy - 1, 1, 2);
  ctx.fillRect(fx - 3 * s, fy - 2, 1, 4);
  ctx.fillStyle = '#111'; ctx.fillRect(fx + s, fy - 1, 1, 1);
  if (Math.floor(G.t * 2) % 3 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(fx + 2 * s, fy - 3 - Math.floor((G.t * 6) % 3), 1, 1); }
  ctx.fillStyle = '#b8e4ff'; ctx.fillRect(x - 3, y, 7, 1);
}

function drawHamsterBall(x, y, dir) {
  x = Math.round(x); y = Math.round(y);
  const cy = y - 6;
  ctx.globalAlpha = 0.3; ctx.fillStyle = '#dff2ff'; pixelEllipse(ctx, x, cy, 6, 6); ctx.globalAlpha = 1;
  const s = dir === 'left' ? -1 : 1;
  ctx.fillStyle = '#e0a860'; ctx.fillRect(x - 3, cy - 1, 6, 4); ctx.fillRect(x - 2, cy - 2, 4, 1);
  ctx.fillStyle = '#fff0d8'; ctx.fillRect(x - 1 + s, cy + 1, 3, 2);
  ctx.fillStyle = '#c07840'; ctx.fillRect(x + s * 1, cy - 3, 1, 1);
  ctx.fillStyle = '#111'; ctx.fillRect(x + s * 2, cy - 1, 1, 1);
  ctx.fillStyle = '#ff9aa8'; ctx.fillRect(x + s * 3, cy, 1, 1);
  ctx.fillStyle = '#bfe4ff';
  for (let a = 0; a < Math.PI * 2; a += 0.35) ctx.fillRect(Math.round(x + Math.cos(a) * 6), Math.round(cy + Math.sin(a) * 6), 1, 1);
  ctx.fillStyle = '#ffffff';
  for (let k = 0; k < 2; k++) {
    const a = G.petRot * s + k * Math.PI;
    ctx.fillRect(Math.round(x + Math.cos(a) * 5), Math.round(cy + Math.sin(a) * 5), 1, 1);
  }
}

function drawPet(type, x, y, dir = 'right', moving = false, hover = true) {
  const P = SPR.pets;
  const f = Math.floor(G.t * 8) % 2 ? 'A' : 'B';
  x = Math.round(x); y = Math.round(y);
  const fly = type === 'bird' || type === 'dragon' || type === 'fish';
  ctx.globalAlpha = 0.22; ctx.fillStyle = '#000';
  pixelEllipse(ctx, x, y, fly ? 3 : 5, fly ? 1 : 2);
  ctx.globalAlpha = 1;
  const bob = Math.round(Math.sin(G.t * 3) * 2);
  if (type === 'cat') { const s = P.cat[dir][moving ? f : 'A']; ctx.drawImage(s, x - 6, y - s.height + 1); }
  else if (type === 'dog') { const s = P.dog[dir][moving ? f : 'S']; ctx.drawImage(s, x - 6, y - s.height + 1); }
  else if (type === 'bird') { const s = P.bird[dir][Math.floor(G.t * 10) % 2 ? 'A' : 'B']; ctx.drawImage(s, x - 5, y - (hover ? 16 : 1) + bob - s.height); }
  else if (type === 'dragon') { const s = P.dragon[dir][Math.floor(G.t * 5) % 2 ? 'A' : 'B']; ctx.drawImage(s, x - 7, y - (hover ? 12 : 1) + bob - s.height); }
  else if (type === 'fish') drawFishBowl(x, y - (hover ? 6 : 0) + bob, dir);
  else if (type === 'hamster') drawHamsterBall(x, y, dir);
}

// Speech bubble with an icon: '$' sellers, 'trade' traders, 'fight' bullies.
function drawBubble(x, y, kind) {
  x = Math.round(x); y = Math.round(y + Math.sin(G.t * 3 + x) * 1.2);
  const w = 13, h = 11, bx = x - 6, by = y - h - 3;
  ctx.fillStyle = '#1b1b2b';
  ctx.fillRect(bx + 1, by - 1, w - 2, h + 2); ctx.fillRect(bx - 1, by + 1, w + 2, h - 2); ctx.fillRect(bx, by, w, h);
  ctx.fillRect(x - 1, by + h, 3, 2); ctx.fillRect(x, by + h + 2, 1, 1);
  ctx.fillStyle = kind === 'fight' ? '#ffe8e0' : '#ffffff';
  ctx.fillRect(bx + 1, by, w - 2, h); ctx.fillRect(bx, by + 1, w, h - 2);
  ctx.fillRect(x, by + h, 1, 1);
  if (kind === '$') txt('$', x - 2, by + 2, GREEN);
  else if (kind === 'fight') drawIcon('glove', x - 3, by + 2);
  else if (kind === 'trade') drawIcon('trade', x - 3, by + 3);
}

function drawSpeech(x, y, text, maxChars = 30) {
  const lines = wrap(text, maxChars);
  const w = Math.max(...lines.map(l => Font.width(l))) + 8, h = lines.length * 9 + 5;
  const bx = Math.round(clamp(x - w / 2, 3, W - w - 3)), by = Math.round(y - h - 4);
  ctx.fillStyle = '#1b1b2b'; ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
  ctx.fillRect(Math.round(x) - 2, by + h, 5, 3);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by, w, h);
  ctx.fillRect(Math.round(x) - 1, by + h, 3, 2);
  lines.forEach((l, i) => txt(l, bx + 4, by + 3 + i * 9, INK));
}

// ---------------- Modals: menus and dialogs ----------------
function pushModal(m) { G.modals.push(m); return m; }
function popModal(m) {
  const i = m ? G.modals.lastIndexOf(m) : G.modals.length - 1;
  if (i >= 0) G.modals.splice(i, 1);
}
const topModal = () => G.modals[G.modals.length - 1];

// openMenu({ title, items: [{label, right, icon, dis, why, keep, act}] | () => [...], sub, w, onBack, noBack })
function openMenu(o) {
  const m = {
    kind: 'menu', o, sel: o.sel || 0,
    layout() {
      const items = typeof o.items === 'function' ? o.items() : o.items;
      const w = o.w || 210;
      const subText = typeof o.sub === 'function' ? o.sub() : o.sub;
      const sub = subText ? wrap(subText, Math.floor((w - 26) / 6)) : [];
      const h = 14 + 6 + sub.length * 10 + items.length * 12 + 14;
      const x = Math.round((W - w) / 2), y = Math.round(o.y ?? Math.max(4, (H - h) / 2));
      return { items, w, h, x, y, sub, top: y + 19 + sub.length * 10 };
    },
    update() {
      const L = this.layout(), n = L.items.length;
      if (n) {
        if (pressed.up) { this.sel = (this.sel + n - 1) % n; Sound.play('move'); }
        if (pressed.down) { this.sel = (this.sel + 1) % n; Sound.play('move'); }
      }
      let clicked = false;
      for (let i = 0; i < n; i++) {
        if (inRect(L.x + 4, L.top + i * 12 - 3, L.w - 8, 12)) {
          if (mouse.moved) this.sel = i;
          if (mouse.click) { this.sel = i; clicked = true; }
        }
      }
      this.sel = clamp(this.sel, 0, Math.max(0, n - 1));
      if ((pressed.action || pressed.enter || clicked) && n) this.choose(L.items[this.sel]);
      else if (backPressed() && !o.noBack) { popModal(this); Sound.play('move'); if (o.onBack) o.onBack(); }
    },
    choose(it) {
      if (it.dis) { Sound.play('nope'); if (it.why) toast(it.why); return; }
      if (!it.keep) popModal(this);
      Sound.play(it.sound || 'select');
      if (it.act) it.act(this);
    },
    render() {
      const L = this.layout();
      if (o.dim !== false) dim(0.35);
      paper(L.x, L.y, L.w, L.h, { head: o.title, rules: false, holes: true });
      L.sub.forEach((s, i) => txt(s, L.x + 20, L.y + 18 + i * 10, '#5a6080'));
      L.items.forEach((it, i) => {
        const ry = L.top + i * 12;
        ctx.fillStyle = RULE; ctx.fillRect(L.x + 2, ry + 9, L.w - 4, 1);
        if (i === this.sel) {
          ctx.fillStyle = MARK; ctx.fillRect(L.x + 17, ry - 2, L.w - 21, 11);
          txt('>', L.x + 9, ry, REDPEN);
        }
        let tx = L.x + 20;
        if (it.icon) { drawIcon(it.icon, tx, ry - 1); tx += 12; }
        txt(it.label, tx, ry, it.dis ? '#9aa0b4' : INK);
        if (it.right) txt(it.right, L.x + L.w - 6, ry, it.dis ? '#9aa0b4' : (it.rightCol || REDPEN), { align: 'right' });
      });
      ctx.fillStyle = MARGIN; ctx.fillRect(L.x + 14, L.y + 14, 1, L.h - 14);
      txt(o.foot || (o.noBack ? KEY('ENTER: CHOOSE', 'A: CHOOSE') : KEY('ENTER: CHOOSE   ESC: BACK', 'A: CHOOSE   B: BACK')), L.x + L.w / 2, L.y + L.h - 10, FADED, { align: 'center' });
    },
  };
  return pushModal(m);
}

// A dialogue box at the bottom of the screen, typed out letter by letter.
function say(who, text, cb) {
  const lines = wrap(text, 46), pages = [];
  for (let i = 0; i < lines.length; i += 3) pages.push(lines.slice(i, i + 3));
  return pushModal({
    kind: 'dialog', page: 0, t: 0,
    update(dt) {
      this.t += dt;
      if (confirmPressed() || pressed.back) {
        const total = pages[this.page].join(' ').length;
        if (this.t * 55 < total) this.t = 99;
        else if (this.page < pages.length - 1) { this.page++; this.t = 0; Sound.play('move'); }
        else { popModal(this); if (cb) cb(); }
      }
    },
    render() {
      const x = 10, y = 130, w = 300, h = 44;
      paper(x, y, w, h, { ruleOff: 16, gap: 11 });
      if (who) {
        const nw = Font.width(who) + 10;
        ctx.fillStyle = INK; ctx.fillRect(x + 17, y - 11, nw + 2, 11);
        ctx.fillStyle = NAVY; ctx.fillRect(x + 18, y - 10, nw, 10);
        txt(who, x + 23, y - 8, '#fff');
      }
      let n = Math.floor(this.t * 55);
      const pg = pages[this.page];
      pg.forEach((ln, i) => {
        txt(ln.slice(0, Math.max(0, n)), x + 20, y + 7 + i * 11, INK);
        n -= ln.length + 1;
      });
      if (n >= 0 && blink(1.5)) txt(this.page < pages.length - 1 ? '>>' : '>', x + w - 8, y + h - 10, REDPEN, { align: 'right' });
    },
  });
}
function sayAll(list, cb) {
  if (!list.length) { if (cb) cb(); return; }
  const [who, text] = list[0];
  say(who, text, () => sayAll(list.slice(1), cb));
}

function renderToast() {
  const T = G.toast;
  if (!T || T.t <= 0) return;
  const w = Font.width(T.text) + 12, x = Math.round((W - w) / 2), y = 16;
  ctx.globalAlpha = Math.min(1, T.t * 3);
  ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, w + 2, 13);
  ctx.fillStyle = '#fff6d0'; ctx.fillRect(x, y, w, 11);
  txt(T.text, x + 6, y + 2, INK);
  ctx.globalAlpha = 1;
}
