'use strict';
// Menus, round flow (levels, summary, shop, final) and the main loop.

const titleCase = s => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()).replace(' Of ', ' of ');
function syncDocTitle() { document.title = titleCase(gameTitle()); }
syncDocTitle();

// ---------------- Character select ----------------
const CHAR_IDS = ['miles', 'sophia'];

function updateCharSelect() {
  const i = CHAR_IDS.indexOf(G.char);
  if (pressed.left || pressed.right) {
    G.char = CHAR_IDS[(i + 1) % 2];
    Sound.play('move'); syncDocTitle();
  }
  if (mouse.click) {
    const pick = mouse.x < W / 2 ? 'miles' : 'sophia';
    if (pick !== G.char) { G.char = pick; Sound.play('move'); syncDocTitle(); return; }
  }
  if (confirmPressed()) {
    Sound.play('select');
    save('milesOfGolfChar', G.char);
    syncDocTitle();
    if (!G.introSeen) { G.introSeen = true; G.introT = 0; G.state = 'intro'; }
    else toTitle();
  }
}

function renderCharSelect() {
  drawScene(G.t, { sunY: 46, style: course().scene });
  dim(0.15);
  txt('WHO WILL CARE FOR THE COURSE?', W / 2, 10, '#ffffff', { align: 'center', shadow: SH });
  CHAR_IDS.forEach((id, i) => {
    const x = i ? 210 : 110, on = G.char === id;
    const bob = on ? -Math.round(Math.abs(Math.sin(G.t * 5)) * 3) : 0;
    if (on) {
      ctx.fillStyle = 'rgba(255,224,102,0.25)'; pixelEllipse(ctx, x, 104, 24, 5);
    }
    if (!on) ctx.globalAlpha = 0.6;
    drawChar(x, 104, 'down', 'S', bob, 3, id);
    ctx.globalAlpha = 1;
    const name = CHARACTERS[id].name;
    txt(name, x, 112, on ? '#ffe066' : '#e8f0e0', { align: 'center', shadow: SH });
    if (on) {
      const w = Font.width(name), b = Math.round(Math.sin(G.t * 8));
      txt('>', x - w / 2 - 10 + b, 112, '#ffe066', { shadow: SH });
      txt('<', x + w / 2 + 5 - b, 112, '#ffe066', { shadow: SH });
    }
  });
  drawTitle(132);
  txt(KEY('LEFT / RIGHT TO CHOOSE, ENTER TO START', 'TAP TO CHOOSE, TAP AGAIN TO START'), W / 2, 166, '#ffffff', { align: 'center', shadow: SH });
}

// ---------------- Intro ----------------
function updateIntro(dt) {
  G.introT += dt;
  if ((pressed.any && G.introT > 0.3) || G.introT > 8.6) toTitle();
}

function renderIntro() {
  const t = G.introT, cd = charDef();
  drawScene(G.t, { sunY: lerp(132, 46, clamp(t / 3, 0, 1)), style: course().scene });
  const lines = [
    { s: 'A SUNNY MORNING AT THE GOLF COURSE...', t0: 0.4, t1: 2.7 },
    { s: cd.name + ' GRABS ' + cd.his + ' SHOVEL AND HEADS OUT!', t0: 2.9, t1: 5.3 },
  ];
  for (const L of lines) {
    if (t > L.t0 && t < L.t1) txt(L.s.slice(0, Math.floor((t - L.t0) * 24)), W / 2, 74, '#ffffff', { align: 'center', shadow: SH });
  }
  const walking = t > 2 && t < 5;
  const mx = t < 2 ? -16 : t < 5 ? lerp(-16, 140, (t - 2) / 3) : 140;
  drawChar(mx, 152, t < 5 ? 'right' : 'down', walking ? WALK[Math.floor(t * 9) % 4] : 'S', t > 5 && t < 5.25 ? -3 : 0);
  if (t > 5 && t < 6.6) {
    ctx.fillStyle = '#2b1d14'; ctx.fillRect(mx - 4, 119, 9, 11);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(mx - 3, 120, 7, 9);
    txt('!', mx - 2, 121, '#e04b3a');
    drawStar(mx + 14, 148 - Math.round(((t * 3) % 1) * 3));
  }
  if (t > 5.6) drawTitle(Math.round(lerp(-30, 26, easeOutBounce(clamp((t - 5.6) / 1.1, 0, 1)))));
  if (t > 6.9) txt('A LITTLE GROUNDSKEEPER ADVENTURE', W / 2, 54, '#ffffff', { align: 'center', shadow: SH });
  if (t > 1) txt('PRESS ANY KEY TO SKIP', W - 4, H - 9, 'rgba(255,255,255,0.6)', { align: 'right' });
}

// ---------------- Title ----------------
function toTitle() { G.state = 'title'; G.sel = 0; }
function titleItems() { return ['NEW GAME', 'PRACTICE SWING', 'CHANGE PLAYER', 'HOW TO PLAY', 'SOUND: ' + (Sound.on ? 'ON' : 'OFF')]; }

function updateTitle() {
  if (pressed.swing) { Sound.play('select'); go(() => startSwing('title')); return; }
  const c = menuInput(5, W / 2, 80, 12, 120);
  if (c === 0) { Sound.play('select'); G.state = 'courseSelect'; G.sel = G.courseIdx; }
  else if (c === 1) { Sound.play('select'); go(() => startSwing('title')); }
  else if (c === 2) { Sound.play('select'); G.state = 'charSelect'; }
  else if (c === 3) { Sound.play('select'); G.state = 'howto'; }
  else if (c === 4) { Sound.on = !Sound.on; Sound.play('select'); }
}

function renderTitle() {
  drawScene(G.t, { sunY: 46, style: course().scene });
  drawTitle(26);
  txt('A LITTLE GROUNDSKEEPER ADVENTURE', W / 2, 54, '#ffffff', { align: 'center', shadow: SH });
  panel(98, 74, 124, 64, { alpha: 0.75 });
  drawMenu(titleItems(), W / 2, 80, 12);
  drawChar(46, 156, Math.floor(G.t * 1.5) % 6 === 0 ? 'right' : 'down', 'S', Math.round(Math.sin(G.t * 3) * 0.6));
  txt(KEY('ARROWS + ENTER', 'TAP TO CHOOSE'), W / 2 - 30, H - 10, '#e8f0e0', { shadow: SH });
  if (G.best > 0) txt('BEST: $' + G.best, W - 6, H - 10, '#ffe066', { align: 'right', shadow: SH });
}

// ---------------- How to play ----------------
function updateHowto() {
  if (confirmPressed() || pressed.pause) { Sound.play('select'); G.state = 'title'; }
}

function renderHowto() {
  drawScene(G.t, { sunY: 46, style: course().scene });
  dim(0.2);
  panel(12, 6, 296, 168);
  txt('HOW TO PLAY', W / 2, 12, '#ffe066', { align: 'center', scale: 2, shadow: SH });
  const L = 24, L2 = 104;
  let y = 30;
  const row = (a, b) => { txt(a, L, y, '#9fe0ff', { shadow: SH }); txt(b, L2, y, '#ffffff', { shadow: SH }); y += 10; };
  if (TOUCH.on) {
    row('JOYSTICK', 'WALK OR DRIVE (RUN: GO FAST)');
    row('A BUTTON', 'DIG, FIX AND SWING');
    row('LEVELS', 'SWITCH LEVEL');
    row('SWING', 'PRACTICE SWING ANY TIME');
    row('MENU', 'PAUSE (OR TAP MENUS)');
  } else {
    row('ARROWS/WASD', 'WALK OR DRIVE (SHIFT: RUN)');
    row('SPACE / E', 'DIG, FIX AND SWING');
    row('TAB / L', 'SWITCH LEVEL');
    row('G', 'PRACTICE SWING ANY TIME');
    row('ESC / P', 'PAUSE');
  }
  y += 2;
  const line = (draw, s, money) => {
    draw(L + 4, y);
    txt(s, L + 16, y, '#fff', { shadow: SH });
    if (money) txt(money, 298, y, '#ffe066', { align: 'right', shadow: SH });
    y += 10;
  };
  line((x, yy) => drawDivot(x, yy + 4, false, 0), 'FIX DIVOTS ON THE FAIRWAY', '+$' + PAY.divot);
  line((x, yy) => drawPitch(x, yy + 5, false), 'FIX PITCH MARKS ON THE GREEN', '+$' + PAY.pitch);
  line((x, yy) => ctx.drawImage(SPR.earth, x - 5, yy + 1), 'DIG LOOSE EARTH FOR TREASURE!');
  line((x, yy) => drawIcon('club', x - 4, yy - 1), 'ONE SPOT HIDES A GOLDEN GOLF CLUB...');
  line((x, yy) => ctx.drawImage(SPR.duckLand, x - 3, yy), 'BUMP DUCKS OR BEAVERS TO HIRE HELP', '$' + HELPER_FEE);
  line((x, yy) => drawIcon('ball', x - 4, yy - 1), 'RANGE: GATHER BALLS, DODGE SHOTS!');
  line((x, yy) => drawIcon('coin', x - 4, yy - 1), 'SHOP + LOST & FOUND AFTER EACH LEVEL');
  line((x, yy) => drawStar(x, yy + 3), 'PONDS? JUST SWIM ACROSS!');
  if (blink()) txt(KEY('PRESS ENTER', 'TAP') + ' TO GO BACK', W / 2, 164, '#ffe066', { align: 'center', shadow: SH });
}

// ---------------- Course select ----------------
function updateCourseSelect() {
  if (pressed.pause) { Sound.play('select'); toTitle(); return; }
  if (pressed.left || pressed.right) { G.sel = 1 - G.sel; Sound.play('move'); }
  if (mouse.click && mouse.y > 26 && mouse.y < 150) {
    const pick = mouse.x < W / 2 ? 0 : 1;
    if (pick !== G.sel) { G.sel = pick; Sound.play('move'); return; }
    startRound(pick); return;
  }
  if (pressed.enter || pressed.action) startRound(G.sel);
}

function renderCourseSelect() {
  ctx.fillStyle = '#1f3a2a'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#244432';
  for (let x = -H; x < W; x += 16) for (let y = 0; y < H; y++) ctx.fillRect(x + y, y, 6, 1);
  txt('CHOOSE YOUR COURSE', W / 2, 8, '#ffe066', { align: 'center', scale: 2, shadow: SH });
  COURSES.forEach((crs, i) => {
    const x = i ? 166 : 14, y = 30, w = 140, h = 118, on = G.sel === i;
    panel(x, y - (on ? 2 : 0), w, h, { edge: on ? '#ffe066' : '#8a9a8a' });
    const yy = y - (on ? 2 : 0);
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 6, yy + 6, 128, 50); ctx.clip();
    ctx.translate(x + 6, yy + 6 - 10);
    ctx.scale(0.4, 0.4);
    drawScene(G.t, { sunY: 46, style: crs.scene });
    ctx.restore();
    ctx.fillStyle = '#0e1c14'; ctx.strokeStyle = '#0e1c14';
    ctx.fillRect(x + 5, yy + 5, 130, 1); ctx.fillRect(x + 5, yy + 56, 130, 1);
    ctx.fillRect(x + 5, yy + 5, 1, 52); ctx.fillRect(x + 134, yy + 5, 1, 52);
    txt(crs.line1, x + w / 2, yy + 62, on ? '#ffe066' : '#ffffff', { align: 'center', shadow: SH });
    txt(crs.line2, x + w / 2, yy + 72, on ? '#ffe066' : '#ffffff', { align: 'center', shadow: SH });
    crs.blurb.forEach((b, j) => txt(b, x + w / 2, yy + 86 + j * 9, '#9fe0ff', { align: 'center', shadow: SH }));
  });
  const ax = G.sel ? 236 : 84, ay = 152 + Math.round(Math.sin(G.t * 6));
  ctx.fillStyle = '#ffe066';
  for (let r = 0; r < 4; r++) ctx.fillRect(ax - r, ay + r, 1 + 2 * r, 1);
  if (blink()) txt(KEY('PRESS ENTER', 'TAP') + ' TO TEE OFF!', W / 2, 166, '#ffe066', { align: 'center', shadow: SH });
}

// ---------------- Round and levels ----------------
function startRound(ci) {
  Sound.play('select');
  G.courseIdx = ci;
  G.money = 0; G.coll = {}; G.returned = 0;
  G.upg = { shovel: 0, shoes: 0 };
  G.looks = { owned: {}, worn: {} };
  G.hasClub = false;
  G.gadgets = { detector: false };
  G.dog = false; G.dogObj = null;
  const crs = course();
  G.clubHole = 0; // the golden club is always buried somewhere on Hole 1
  G.levels = [
    ...crs.holes.map((hd, i) => ({ kind: 'hole', idx: i, name: 'HOLE ' + (i + 1) + ' - ' + hd.name })),
    { kind: 'range', idx: crs.holes.length, name: 'DRIVING RANGE' },
  ].map(l => ({ ...l, done: false, world: null, stats: null, p: null }));
  go(() => startLevel(0));
}

function startLevel(i) {
  G.cur = i;
  const L = G.levels[i];
  G.parts = []; G.floats = []; G.toast = null; G.popup = null; G.pendingClub = 0;
  const fresh = !L.world;
  if (fresh) {
    if (L.kind === 'hole') {
      L.world = buildHole(course(), L.idx, { club: !G.hasClub && G.clubHole === L.idx });
      const t = L.world.def.tee;
      L.p = { x: t.x, y: t.y + 2, dir: 'right', walkT: 0, moving: false, action: null };
    } else {
      L.world = buildRange(course());
    }
    L.stats = { earned: 0, divots: 0, pitches: 0, earth: 0, found: [], bonus: 0, digBonus: 0, earthTotal: 0, balls: 0, bonks: 0, helperJobs: 0, helperEarned: 0 };
  }
  G.stats = L.stats;
  if (L.kind === 'hole') {
    G.hole = L.world; G.range = null; G.p = L.p; G.p.action = null; G.p.moving = false;
    G.state = fresh ? 'holeIntro' : 'play';
    updateCam(0, true, G.hole, G.p.x, G.p.y);
    initDog(G.p.x, G.p.y);
  } else {
    G.range = L.world; G.hole = null; G.p = null;
    G.state = fresh ? 'rangeIntro' : 'rangePlay';
    updateCam(0, true, G.range, G.range.cart.x, G.range.cart.y);
    initDog(G.range.cart.x, G.range.cart.y);
  }
  if (!fresh) toast('BACK TO ' + L.name, 1.8);
}

function nextLevel() {
  const i = G.levels.findIndex(l => !l.done);
  if (i >= 0) { startLevel(i); return; }
  G.state = 'final';
  G.newBest = G.money > G.best;
  if (G.newBest) { G.best = G.money; save('milesOfGolfBest', G.best); }
}

const playStateOf = L => (L.kind === 'hole' ? 'play' : 'rangePlay');

function renderLevelWorld() {
  if (G.hole) { renderHoleWorld(); renderHoleHUD(); } else if (G.range) { renderRangeWorld(); renderRangeHUD(); }
}

// Level switcher (Tab).
function openLevels() { G.state = 'levels'; G.sel = G.cur; Sound.play('select'); G.lvMsg = ''; }

function updateLevels() {
  if (pressed.levels || pressed.pause) { G.state = playStateOf(curLevel()); Sound.play('select'); return; }
  const c = menuInput(G.levels.length, W / 2, 52, 12, 220);
  if (c < 0) return;
  const L = G.levels[c];
  if (c === G.cur) { G.state = playStateOf(L); Sound.play('select'); return; }
  if (L.done) { Sound.play('nope'); G.lvMsg = 'YOU ALREADY FINISHED THAT ONE THIS ROUND!'; return; }
  Sound.play('select');
  go(() => startLevel(c));
}

function renderLevels() {
  renderLevelWorld();
  dim(0.5);
  panel(24, 14, 272, 152);
  txt('CHOOSE A LEVEL', W / 2, 22, '#ffe066', { align: 'center', scale: 2, shadow: SH });
  G.levels.forEach((L, i) => {
    const y = 52 + i * 12, on = G.sel === i;
    const col = L.done ? '#7a8a7a' : on ? '#ffe066' : '#e8f0e0';
    if (on) txt('>', 52 + Math.round(Math.sin(G.t * 8)), y, '#ffe066', { shadow: SH });
    txt(L.name, 62, y, col, { shadow: SH });
    const st = L.done ? 'DONE' : i === G.cur ? 'HERE' : L.world ? 'STARTED' : '';
    txt(st, 268, y, L.done ? '#3fd17a' : i === G.cur ? '#ffe066' : '#9fe0ff', { align: 'right', shadow: SH });
  });
  txt(G.lvMsg || 'EACH LEVEL CAN BE FINISHED ONCE PER ROUND', W / 2, 132, G.lvMsg ? '#ff9a7a' : '#c8d0c0', { align: 'center', shadow: SH });
  txt(KEY('ENTER: GO    TAB: CLOSE', 'TAP: GO    LEVELS: CLOSE'), W / 2, 150, '#9fe0ff', { align: 'center', shadow: SH });
}

// ---------------- Pause ----------------
function openPause() { G.state = 'pause'; G.sel = 0; Sound.play('select'); }
function pauseItems() {
  return ['RESUME', 'SWITCH LEVEL', 'PRACTICE SWING', 'RESTART LEVEL', 'QUIT TO TITLE'];
}

function updatePause() {
  const resume = () => { G.state = playStateOf(curLevel()); };
  if (pressed.pause) { resume(); Sound.play('select'); return; }
  const items = pauseItems();
  const c = menuInput(items.length, W / 2, 50, 11, 130);
  if (c < 0) return;
  Sound.play('select');
  switch (items[c]) {
    case 'RESUME': resume(); break;
    case 'SWITCH LEVEL': resume(); openLevels(); break;
    case 'PRACTICE SWING': resume(); go(() => startSwing(playStateOf(curLevel()))); break;
    case 'RESTART LEVEL': {
      const L = curLevel();
      G.money = Math.max(0, G.money - L.stats.earned);
      for (const id of L.stats.found) if (id !== 'club' && G.coll[id] > 0) G.coll[id]--;
      L.world = null;
      go(() => startLevel(G.cur));
      break;
    }
    case 'QUIT TO TITLE': go(toTitle); break;
  }
}

function renderPause() {
  renderLevelWorld();
  dim(0.5);
  panel(40, 18, 240, 146);
  txt('PAUSED', W / 2, 26, '#ffe066', { align: 'center', scale: 2, shadow: SH });
  drawMenu(pauseItems(), W / 2, 50, 11);
  txt('TREASURE BAG', W / 2, 112, '#9fe0ff', { align: 'center', shadow: SH });
  drawCollection(54, 124, 5, 46, 14);
}

// ---------------- Summary ----------------
function updateSummary() {
  if (confirmPressed()) { Sound.play('select'); go(openShop); }
}

function renderSummary() {
  const L = curLevel(), st = G.stats;
  renderLevelWorld();
  dim(0.5);
  panel(36, 12, 248, 156);
  const Lx = 48, R = 272;
  let y = 54;
  const row = (a, b, col = '#ffffff') => { txt(a, Lx, y, col, { shadow: SH }); txt(b, R, y, '#ffe066', { align: 'right', shadow: SH }); y += 11; };
  if (L.kind === 'hole') {
    txt('HOLE ' + (L.idx + 1) + ' COMPLETE!', W / 2, 20, '#ffe066', { align: 'center', scale: 2, shadow: SH });
    txt(G.hole.def.name, W / 2, 39, '#9fe0ff', { align: 'center', shadow: SH });
    row('DIVOTS FIXED  ' + st.divots + ' X $' + PAY.divot, '$' + st.divots * PAY.divot);
    row('PITCH MARKS   ' + st.pitches + ' X $' + PAY.pitch, '$' + st.pitches * PAY.pitch);
    row('COURSE CARE BONUS', '$' + st.bonus);
    if (st.digBonus) row('TREASURE HUNTER BONUS', '$' + st.digBonus, '#bff5d0');
    else row('LOOSE EARTH DUG  ' + st.earth + '/' + st.earthTotal, '-', '#c8d0c0');
    if (st.helperJobs) row('ANIMAL HELP  ' + st.helperJobs + ' JOBS (HALF)', '$' + st.helperEarned, '#ffc8e0');
    ctx.fillStyle = 'rgba(242,226,176,0.4)'; ctx.fillRect(Lx, y, R - Lx, 1);
    y += 5;
    txt('TREASURES FOUND:', Lx, y, '#9fe0ff', { shadow: SH });
    y += 11;
    if (!st.found.length) txt('NONE THIS TIME', Lx, y, '#c8d0c0', { shadow: SH });
    st.found.slice(0, 20).forEach((id, i) => drawIcon(id, Lx + i * 11, y));
    y += 15;
  } else {
    txt('RANGE COMPLETE!', W / 2, 20, '#ffe066', { align: 'center', scale: 2, shadow: SH });
    txt('DRIVING RANGE', W / 2, 39, '#9fe0ff', { align: 'center', shadow: SH });
    row('BALLS RETURNED  ' + st.balls + ' X $1', '$' + st.balls);
    row('RANGE CREW BONUS', '$' + st.bonus);
    row('BONKED BY BALLS', String(st.bonks), '#ffb0a0');
    y += 30;
  }
  txt('TOTAL MONEY', Lx, y, '#ffffff', { shadow: SH });
  txt('$' + G.money, R, y, '#ffe066', { align: 'right', shadow: SH });
  if (blink()) txt(KEY('PRESS ENTER', 'TAP') + ' TO VISIT THE SHOP', W / 2, 154, '#ffe066', { align: 'center', shadow: SH });
}

// ---------------- Final ----------------
function updateFinal() {
  if (confirmPressed()) { Sound.play('select'); go(toTitle); }
}

function renderFinal() {
  drawScene(G.t, { sunY: 112, sunset: true, style: course().scene });
  panel(30, 6, 260, 128, { alpha: 0.88 });
  txt('WHAT A DAY, ' + charDef().name + '!', W / 2, 13, '#ffe066', { align: 'center', scale: 2, shadow: SH });
  txt('THE COURSE HAS NEVER LOOKED BETTER.', W / 2, 31, '#ffffff', { align: 'center', shadow: SH });
  txt('MONEY: $' + G.money + (G.newBest ? '  NEW BEST!' : '   BEST: $' + G.best), W / 2, 43, '#ffe066', { align: 'center', shadow: SH });
  txt('TREASURES RETURNED: ' + G.returned, W / 2, 53, '#bff5d0', { align: 'center', shadow: SH });
  if (G.bestYards) txt('LONGEST DRIVE: ' + G.bestYards + ' YDS', W / 2, 63, '#9fe0ff', { align: 'center', shadow: SH });
  txt('TREASURE BAG', W / 2, 76, '#9fe0ff', { align: 'center', shadow: SH });
  drawCollection(48, 88, 5, 48, 14);
  if (blink()) txt(KEY('PRESS ENTER', 'TAP TO FINISH'), W / 2, 121, '#ffe066', { align: 'center', shadow: SH });
  drawChar(140, 160, 'down', 'S', -Math.round(Math.abs(Math.sin(G.t * 5)) * 5));
  if (Math.floor(G.t * 2) % 2) drawStar(152, 138);
}

// ---------------- Main loop ----------------
function updateMusic(dt) {
  if (!Sound.on || !Sound.ctx || G.state === 'clubScene') return;
  const m = G.music;
  m.acc += dt;
  while (m.acc >= MUSIC.stepDur) {
    m.acc -= MUSIC.stepDur;
    const s = m.step;
    const n = MUSIC.mel[s % MUSIC.mel.length];
    if (n) Sound.tone(Sound.midi(n), 0.16, 'triangle', 0.03);
    if (s % 4 === 0) Sound.tone(Sound.midi(MUSIC.bass[(s / 4 | 0) % MUSIC.bass.length]), 0.3, 'triangle', 0.045);
    m.step++;
  }
}

const UPDATE = {
  charSelect: updateCharSelect, intro: updateIntro, title: updateTitle, howto: updateHowto,
  courseSelect: updateCourseSelect,
  holeIntro: updateHoleIntro, play: updatePlay, holeDone: updateHoleDone,
  rangeIntro: updateRangeIntro, rangePlay: updateRangePlay, rangeDone: updateRangeDone,
  animalOffer: updateAnimalOffer, dogAsk: updateDogAsk,
  levels: updateLevels, pause: updatePause, summary: updateSummary, shop: updateShop, final: updateFinal,
  clubScene: updateClubScene, swing: updateSwing,
};

function render() {
  ctx.clearRect(0, 0, W, H);
  switch (G.state) {
    case 'charSelect': renderCharSelect(); break;
    case 'intro': renderIntro(); break;
    case 'title': renderTitle(); break;
    case 'howto': renderHowto(); break;
    case 'courseSelect': renderCourseSelect(); break;
    case 'holeIntro': renderHoleWorld(); renderHoleIntro(); break;
    case 'play': renderHoleWorld(); renderHoleHUD(); break;
    case 'holeDone': renderHoleWorld(); renderHoleHUD(); renderHoleDone(); break;
    case 'rangeIntro': renderRangeWorld(); renderRangeIntro(); break;
    case 'rangePlay': renderRangeWorld(); renderRangeHUD(); break;
    case 'rangeDone': renderRangeWorld(); renderRangeHUD(); renderRangeDone(); break;
    case 'levels': renderLevels(); break;
    case 'animalOffer': renderAnimalOffer(); break;
    case 'dogAsk': renderDogAsk(); break;
    case 'pause': renderPause(); break;
    case 'summary': renderSummary(); break;
    case 'shop': renderShop(); break;
    case 'final': renderFinal(); break;
    case 'clubScene': renderClubScene(); break;
    case 'swing': renderSwing(); break;
  }
  if (G.fade.a > 0) {
    ctx.globalAlpha = G.fade.a;
    ctx.fillStyle = '#0b120d';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
}

function step(dt) {
  G.t += dt;
  const f = G.fade;
  if (f.dir === 1) {
    f.a += dt * 4;
    if (f.a >= 1) { f.a = 1; f.dir = -1; const cb = f.cb; f.cb = null; if (cb) cb(); }
  } else if (f.dir === -1) {
    f.a -= dt * 3;
    if (f.a <= 0) { f.a = 0; f.dir = 0; }
  }
  // Ignore new input while the screen is fading out.
  if (f.dir === 1) { for (const k in pressed) delete pressed[k]; mouse.click = false; }

  if (G.state !== 'intro') updateMusic(dt);
  UPDATE[G.state](dt);
  render();

  for (const k in pressed) delete pressed[k];
  mouse.click = false;
  mouse.moved = false;
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Testing hook: advance the game without waiting for the browser.
window.MilesOfGolf = {
  G, keys, pressed, startRound, startLevel,
  tick(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); },
};
