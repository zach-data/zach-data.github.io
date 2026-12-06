'use strict';
// Intro, menus, shift flow and the main loop.

// ---------------- 1988 sunset backdrop ----------------
const SKY = ['#1a0a2e', '#2a0e44', '#46105a', '#6a1466', '#9a1e6a', '#c8306a', '#e8506a', '#f87a5a', '#ffa850'];
function drawSunset(t, scroll) {
  SKY.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * 11, W, 11); });
  for (let i = 0; i < 24; i++) {
    const x = (hash2(i, 1) * W) | 0, y = (hash2(i, 2) * 40) | 0;
    if (Math.sin(t * 3 + i) > -0.3) { ctx.fillStyle = '#ffe8ff'; ctx.fillRect(x, y, 1, 1); }
  }
  // Striped sun.
  const R = 34, cy = 99;
  for (let y = -R; y <= 0; y++) {
    const yy = cy + y, k = (y + R) / R;
    if (y > -20 && ((yy + Math.floor(t * 8)) % 6) < 1 + (y + 20) / 7) continue;
    const hw = Math.round(Math.sqrt(R * R - y * y));
    ctx.fillStyle = k < 0.35 ? '#fff27a' : k < 0.65 ? '#ffb050' : '#ff6a8a';
    ctx.fillRect(160 - hw, yy, hw * 2, 1);
  }
  // Treeline silhouette.
  ctx.fillStyle = '#2a0a30';
  for (let x = 0; x < W; x++) {
    const h = 5 + Math.abs(Math.sin(x * 0.21)) * 5 + (hash2(x >> 2, 9) > 0.7 ? 6 : 0);
    ctx.fillRect(x, 99 - h, 1, h + 1);
  }
  // Fairway in perspective, mowed stripes rolling toward you.
  for (let y = 100; y < H; y++) {
    const z = 1 / (y - 97);
    const s = Math.floor(z * 60 + scroll) & 1;
    const fade = clamp((y - 100) / 70, 0, 1);
    ctx.fillStyle = s ? (fade < 0.3 ? '#1e5a3a' : '#2e8a3e') : (fade < 0.3 ? '#1a4a34' : '#267a38');
    ctx.fillRect(0, y, W, 1);
  }
  ctx.fillStyle = '#ff8ad0'; ctx.fillRect(0, 100, W, 1);
  // Flag on the horizon.
  ctx.fillStyle = '#ffffff'; ctx.fillRect(262, 88, 1, 12);
  ctx.fillStyle = '#e02a3a'; ctx.fillRect(263, 88, 5, 3);
}

function drawLogo(t, introT) {
  const word = 'CART GIRL';
  const x0 = Math.round(W / 2 - Font.width(word, 3) / 2);
  for (let i = 0; i < word.length; i++) {
    const lt = clamp((introT - 1.6 - i * 0.07) / 0.6, 0, 1);
    if (lt <= 0) continue;
    const y = Math.round(lerp(-30, 12, easeOutBounce(lt)));
    txt(word[i], x0 + i * 18, y, '#fff6e8', { scale: 3, outline: '#d8283a', ow: 2 });
  }
  const yt = clamp((introT - 2.6) / 0.5, 0, 1);
  if (yt > 0) {
    const x = Math.round(lerp(W + 40, W / 2 - Font.width('1988', 3) / 2, 1 - Math.pow(1 - yt, 3)));
    txt('1988', x + 2, 42, '#30e0e0', { scale: 3 });
    txt('1988', x, 40, '#ff60c0', { scale: 3, outline: '#2a0a30' });
  }
}

const Intro = { started: false };
function stateIntro(dt) {
  const t = G.st;
  const cartX = lerp(-120, 108, 1 - Math.pow(1 - clamp((t - 0.3) / 2.2, 0, 1), 3));
  const moving = t < 2.5;
  drawSunset(G.t, G.t * (moving ? 2.5 : 0.4));
  ctx.drawImage(SPR.cartSide, Math.round(cartX), 96 + (moving && Math.floor(G.t * 12) % 2 ? 1 : 0), 104, 72);
  drawLogo(G.t, t);
  if (t > 3.3) {
    if (blink(1.5)) txt(KEY('PRESS SPACE', 'TAP TO START'), W / 2, 66, '#fff6e8', { align: 'center', outline: '#2a0a30' });
    txt('A BEVERAGE CART ADVENTURE', W / 2, 78, '#ffd0f0', { align: 'center', outline: '#2a0a30' });
  }
  if (t > 1 && !Intro.sfx) { Intro.sfx = true; Sound.play('honk'); }
  if (pressed.any || mouse.click) {
    if (t < 3.3) G.st = 3.4;
    else { Sound.play('select'); goState('title'); }
  }
}

// ---------------- Title menu ----------------
function titleOptions() {
  const o = [];
  if (G.hasSave) o.push('CONTINUE');
  o.push('NEW GAME', 'HOW TO PLAY', 'MUSIC: ' + (Music.on ? 'ON' : 'OFF'));
  return o;
}
function stateTitle() {
  drawSunset(G.t, G.t * 0.4);
  ctx.drawImage(SPR.cartSide, 18, 96, 104, 72);
  drawLogo(G.t, 9);
  const opts = titleOptions();
  const bx = 176, by = 82, bw = 132, bh = 18 + opts.length * 13;
  board(bx, by, bw, bh, 'MENU');
  const rects = opts.map((_, i) => ({ x: bx + 8, y: by + 12 + i * 13 - 3, w: bw - 16, h: 13 }));
  const i = navList(G, opts.length, rects);
  opts.forEach((o, k) => menuLine(bx + 22, by + 12 + k * 13, bw - 34, o, '', G.sel === k));
  if (i < 0) return;
  const o = opts[i];
  Sound.play('select');
  if (o === 'CONTINUE') { loadGame(); goState('course'); }
  else if (o === 'NEW GAME') { newGame(); goState('course'); }
  else if (o === 'HOW TO PLAY') goState('howto');
  else { Music.on = !Music.on; }
}

const HOWTO = [
  ['DRIVE TO GOLFERS WITH A', '!', 'BUBBLE.'],
  ['PICK ONE OF 5 WAYS TO OFFER A DRINK.'],
  ['READ THE ROOM: A STAR MEANS A GOOD SHOT,'],
  ['A STORM CLOUD MEANS A BAD ONE.'],
  ['MIX COCKTAILS: POUR THE PARTS ON THE CARD.'],
  ['GRAB BEERS AND SODAS FROM THE COOLER.'],
  ['FAST AND ACCURATE = BIGGER TIPS.'],
  ['A GOLFER CAN BUY AGAIN 3 HOLES LATER.'],
  ['RUN OUT OF STOCK AND YOUR STARS DROP.'],
  ['RESTOCK AND UPGRADE AT THE 19TH HOLE BAR.'],
  ['STAY OFF THE GREENS! DRIVE TO THE NEXT TEE.'],
];
function stateHowto() {
  drawSunset(G.t, G.t * 0.4);
  board(10, 10, 300, 162, 'HOW TO PLAY');
  HOWTO.forEach((l, i) => txt(l.join(' '), 22, 22 + i * 10, i % 2 ? '#e4d8bc' : '#fff6d8'));
  txt(KEY('ARROWS: DRIVE  SPACE: TALK/POUR  ESC: MENU', 'STICK: DRIVE  A: TALK/POUR  B: MENU'), W / 2, 136, '#90e0a0', { align: 'center' });
  txt(KEY('M: MUSIC   H: HONK', 'TAP THE SCREEN TO PICK THINGS'), W / 2, 147, '#90e0a0', { align: 'center' });
  if (blink(1.5)) txt(KEY('PRESS SPACE', 'TAP TO GO BACK'), W / 2, 160, '#f0c850', { align: 'center' });
  if (pressed.action || pressed.back || mouse.click) { Sound.play('back'); goState('title'); }
}

// ---------------- Course select ----------------
const thumbCache = {};
function courseThumb(i) {
  if (thumbCache[i]) return thumbCache[i];
  const m = buildMap(COURSES[i], 0);
  const c = makeCanvas(128, 80), g = c.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.drawImage(m.bg, 0, 0, 128, 80);
  g.imageSmoothingEnabled = false;
  for (const t of m.trees) g.drawImage(t.spr.c, t.x / 5 - 3, t.y / 5 - 6, t.spr.c.width / 4, t.spr.c.height / 4);
  thumbCache[i] = c;
  return c;
}
function stateCourse() {
  drawSunset(G.t, G.t * 0.4);
  board(6, 8, 308, 166, `SHIFT ${G.shift}: PICK A COURSE`);
  const rects = COURSES.map((_, i) => ({ x: 14 + i * 150, y: 20, w: 142, h: 132 }));
  const st = { sel: G.courseIdx };
  const i = navList(st, COURSES.length, rects, { horizontal: true });
  if (pressed.up || pressed.down) st.sel = 1 - st.sel;
  G.courseIdx = st.sel;
  COURSES.forEach((c, k) => {
    const r = rects[k], sel = k === G.courseIdx;
    if (sel) { ctx.fillStyle = 'rgba(240,200,80,0.16)'; ctx.fillRect(r.x, r.y, r.w, r.h); }
    ctx.fillStyle = sel ? '#f0c850' : '#2a4a40';
    ctx.fillRect(r.x + 6, r.y + 4, 130, 82);
    ctx.drawImage(courseThumb(k), r.x + 7, r.y + 5);
    txt(c.line1, r.x + r.w / 2, r.y + 90, sel ? '#fff6d8' : '#e4d8bc', { align: 'center' });
    txt(c.line2, r.x + r.w / 2, r.y + 99, sel ? '#fff6d8' : '#e4d8bc', { align: 'center' });
    wrap(c.blurb, 23).forEach((l, j) => txt(l, r.x + r.w / 2, r.y + 110 + j * 8, '#90b0a0', { align: 'center' }));
  });
  txt(`${SHIFT_HOLES} HOLES. THE BAR OPENS BEFORE HOLE 1 AND HOLE ${TURN_AFTER + 1}.`, W / 2, 160, '#c8e0d0', { align: 'center' });
  if (i >= 0) {
    Sound.play('select');
    newShiftStats();
    goState('shop', () => Shop.open(1));
  }
  if (pressed.back) { Sound.play('back'); goState('title'); }
}

// ---------------- Pause, regulars log, stock ----------------
function pauseOptions() { return ['RESUME', 'REGULARS LOG', 'CART STOCK', 'MUSIC: ' + (Music.on ? 'ON' : 'OFF'), 'QUIT TO TITLE']; }
function statePause() {
  drawWorld(false);
  dim(0.5);
  const opts = pauseOptions();
  board(96, 34, 128, 90, 'PAUSED');
  const rects = opts.map((_, i) => ({ x: 104, y: 47 + i * 14 - 3, w: 112, h: 14 }));
  const i = navList(G, opts.length, rects);
  opts.forEach((o, k) => menuLine(116, 47 + k * 14, 96, o, '', G.sel === k));
  if (pressed.back) { Sound.play('back'); setState('play'); return; }
  if (i < 0) return;
  Sound.play('select');
  if (i === 0) setState('play');
  else if (i === 1) setState('regulars');
  else if (i === 2) setState('stockView');
  else if (i === 3) Music.on = !Music.on;
  else { saveGame(); goState('title'); }
}

function stateRegulars() {
  drawWorld(false);
  dim(0.5);
  board(16, 14, 288, 156, 'REGULARS LOG');
  const recs = Object.values(G.regulars).sort((a, b) => b.last - a.last);
  txt('GOLFER', 26, 26, '#90b0a0'); txt('DRINKS', 128, 26, '#90b0a0'); txt('LAST', 180, 26, '#90b0a0'); txt('NEXT', 236, 26, '#90b0a0');
  if (!recs.length) txt('NO SALES YET THIS SHIFT.', W / 2, 80, '#e4d8bc', { align: 'center' });
  recs.slice(0, 11).forEach((r, i) => {
    const y = 38 + i * 10;
    const next = r.count >= DRINK_LIMIT ? 'DONE' : r.last + COOLDOWN > SHIFT_HOLES ? '-' : r.last + COOLDOWN <= G.holeNum ? 'NOW' : 'HOLE ' + (r.last + COOLDOWN);
    txt(r.name, 26, y, '#fff6d8');
    txt(r.count, 150, y, '#f0c850', { align: 'right' });
    txt('HOLE ' + r.last, 180, y, '#e4d8bc');
    txt(next, 236, y, next === 'NOW' ? '#90e0a0' : '#e4d8bc');
  });
  if (blink(1.5)) txt(KEY('ESC: BACK', 'TAP TO GO BACK'), W / 2, 158, '#f0c850', { align: 'center' });
  if (pressed.back || pressed.action || mouse.click) { Sound.play('back'); setState('pause'); G.sel = 1; }
}

function stateStockView() {
  drawWorld(false);
  dim(0.5);
  board(16, 14, 288, 156, 'CART STOCK');
  const col = (ids, x, title) => {
    txt(title, x, 26, '#90b0a0');
    ids.forEach((id, i) => {
      const n = G.stock[id];
      txt(ITEM_NAME(id), x, 38 + i * 10, '#e4d8bc');
      txt(n, x + 120, 38 + i * 10, n === 0 ? '#ff7070' : n < 3 ? '#ffd040' : '#fff6d8', { align: 'right' });
    });
  };
  col(FIND_IDS, 26, 'COOLER');
  txt('GARNISH', 26, 112, '#90b0a0');
  GARN_IDS.forEach((id, i) => { txt(GARN[id].name.split(' ')[0], 26 + (i % 2) * 64, 124 + ((i / 2) | 0) * 10, '#e4d8bc'); txt(G.stock[id], 80 + (i % 2) * 64, 124 + ((i / 2) | 0) * 10, '#fff6d8', { align: 'right' }); });
  col(ING_IDS, 160, 'BAR');
  if (blink(1.5)) txt(KEY('ESC: BACK', 'TAP TO GO BACK'), W / 2, 158, '#f0c850', { align: 'center' });
  if (pressed.back || pressed.action || mouse.click) { Sound.play('back'); setState('pause'); G.sel = 2; }
}

// ---------------- End of shift ----------------
const Report = {
  open() {
    Sound.play('fanfare');
    const s = G.stats;
    G.best = Math.max(G.best, s.sales + s.tips);
    this.newBest = s.sales + s.tips >= G.best && s.sales + s.tips > 0;
    G.shift++;
    saveGame();
  },
};
function stateReport() {
  drawSunset(G.t, G.t * 0.4);
  const s = G.stats;
  board(40, 10, 240, 162, 'SHIFT REPORT');
  const rows = [
    ['DRINKS SERVED', String(s.served)],
    ['SALES', '$' + s.sales],
    ['TIPS', '$' + s.tips],
    ['BEST TIP', s.best ? `$${s.best} ${s.bestBy}` : '-'],
    ['MISSED SALES', String(s.missed)],
    ['CASH ON HAND', '$' + G.money],
  ];
  rows.forEach(([a, b], i) => menuLine(56, 24 + i * 12, 208, a, b, false));
  txt('REPUTATION', 56, 98, '#e4d8bc'); stars(234, 99, Math.round(G.rep * 2) / 2);
  const d = G.rep - s.startRep;
  txt(d > 0.05 ? 'THE REGULARS LOVE YOU!' : d < -0.05 ? 'WORD GETS AROUND. DO BETTER!' : 'A SOLID DAY ON THE COURSE.', W / 2, 112, '#90e0a0', { align: 'center' });
  if (Report.newBest) txt('NEW BEST SHIFT!', W / 2, 122, blink(3) ? '#ff60c0' : '#fff6d8', { align: 'center' });
  const opts = ['NEXT SHIFT', 'SAVE AND QUIT'];
  const rects = opts.map((_, i) => ({ x: 56 + i * 108, y: 140, w: 100, h: 18 }));
  const i = navList(G, 2, rects, { horizontal: true });
  opts.forEach((o, k) => button(rects[k].x, rects[k].y, rects[k].w, rects[k].h, o, G.sel === k, { col: k ? '#6a5a6a' : '#2a9a4a' }));
  if (i === 0) { Sound.play('select'); goState('course'); }
  else if (i === 1) { Sound.play('select'); goState('title'); }
}

// ---------------- Main loop ----------------
const STATES = {
  intro: stateIntro, title: stateTitle, howto: stateHowto, course: stateCourse,
  shop: stateShop, holeIntro: stateHoleIntro, play: statePlay, pause: statePause,
  regulars: stateRegulars, stockView: stateStockView,
  talk: stateTalk, mix: stateMix, cooler: stateCooler, report: stateReport,
};
const TITLE_SONG = { intro: 1, title: 1, howto: 1, course: 1, report: 1 };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.t += dt; G.st += dt;
  if (G.fade.dir === 1) { for (const k in pressed) delete pressed[k]; mouse.click = false; }
  if (pressed.music) { Music.on = !Music.on; if (G.state !== 'title' && G.state !== 'intro') toast('MUSIC ' + (Music.on ? 'ON' : 'OFF'), 1.2); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  STATES[G.state](dt);
  if (G.state !== 'play') updateToast(dt);
  if (G.state !== 'play' && G.toast && G.state !== 'pause') drawToast();
  const f = G.fade;
  if (f.dir) {
    f.a += f.dir * dt * 3.2;
    if (f.dir === 1 && f.a >= 1) { f.a = 1; f.dir = -1; const cb = f.cb; f.cb = null; if (cb) cb(); }
    else if (f.dir === -1 && f.a <= 0) { f.a = 0; f.dir = 0; }
  }
  if (f.a > 0) { ctx.fillStyle = `rgba(14,6,18,${f.a})`; ctx.fillRect(0, 0, W, H); }
  Music.set(TITLE_SONG[G.state] ? 'title' : 'course');
  Music.tick(dt);
  for (const k in pressed) delete pressed[k];
  mouse.click = false; mouse.moved = false;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
