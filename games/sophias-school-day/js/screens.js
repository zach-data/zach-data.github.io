'use strict';
// Intro, title, character and pet pickers, the bus ride, the report card and the end of the day.

const DAY_NAMES = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'];
const dayName = () => DAY_NAMES[(G.day - 1) % 5];

// ---------------- Street, bus and school art ----------------
const SCHOOL_WX = 1040; // where the school sits in the bus ride's world

function drawStreet(off, school) {
  // sky
  const sky = ['#7ec8f8', '#8ed0f8', '#a0d8f8', '#b4e0f8', '#c8e8f4'];
  sky.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * 18, W, 18); });
  ctx.fillStyle = '#c8e8f4'; ctx.fillRect(0, 90, W, 40);
  ctx.fillStyle = '#fff2a0'; pixelEllipse(ctx, 276, 24, 12, 12);
  ctx.fillStyle = '#ffe060'; pixelEllipse(ctx, 276, 24, 10, 10);
  for (let i = 0; i < 4; i++) {
    const cx = ((i * 110 - off * 0.08) % 440 + 440) % 440 - 60;
    ctx.fillStyle = '#ffffff'; pixelEllipse(ctx, cx, 20 + i * 9, 16, 4); pixelEllipse(ctx, cx + 10, 17 + i * 9, 9, 4);
  }
  // hills
  for (let x = 0; x < W; x++) {
    const wx = x + off * 0.2;
    const hy = 92 + Math.round(Math.sin(wx * 0.02) * 8 + Math.sin(wx * 0.047) * 5);
    ctx.fillStyle = '#7cc068'; ctx.fillRect(x, hy, 1, 130 - hy);
  }
  for (let x = 0; x < W; x++) {
    const wx = x + off * 0.35;
    const hy = 104 + Math.round(Math.sin(wx * 0.03 + 1) * 6);
    ctx.fillStyle = '#5aa850'; ctx.fillRect(x, hy, 1, 130 - hy);
  }
  // houses and trees
  const slot = 74;
  const first = Math.floor(off / slot) - 1;
  for (let i = first; i < first + 7; i++) {
    const wx = i * slot;
    if (school && wx > SCHOOL_WX - 120) continue;
    const sx = Math.round(wx - off);
    if (hash2(i, 3) < 0.55) drawHouse(sx + 10, 128, i);
    else ctx.drawImage(SPR.oaks[i & 1 ? 1 : 2], sx + 20, 100);
  }
  if (school) drawSchool(Math.round(SCHOOL_WX - off), 128);
  // sidewalk and road
  ctx.fillStyle = '#d8d4c8'; ctx.fillRect(0, 128, W, 9);
  ctx.fillStyle = '#b8b4a8';
  for (let x = -((off) % 16); x < W; x += 16) ctx.fillRect(Math.round(x), 128, 1, 9);
  ctx.fillStyle = '#9a968a'; ctx.fillRect(0, 137, W, 2);
  ctx.fillStyle = '#4a4a52'; ctx.fillRect(0, 139, W, 30);
  ctx.fillStyle = '#f2d040';
  for (let x = -(off % 32); x < W; x += 32) ctx.fillRect(Math.round(x), 153, 16, 2);
  ctx.fillStyle = '#9a968a'; ctx.fillRect(0, 169, W, 2);
  ctx.fillStyle = '#5aa850'; ctx.fillRect(0, 171, W, 9);
}

function drawHouse(x, base, i) {
  const cols = ['#e8a0a0', '#a0c8e8', '#f0e0a0', '#b8e0b0', '#d8c0f0'];
  const roof = ['#a0403a', '#5a4a8a', '#3a6a8a', '#8a5a3a'];
  const w = 44, h = 26;
  ctx.fillStyle = cols[Math.floor(hash2(i, 5) * cols.length)]; ctx.fillRect(x, base - h, w, h);
  ctx.fillStyle = roof[Math.floor(hash2(i, 9) * roof.length)];
  for (let k = 0; k < 14; k++) ctx.fillRect(x - 3 + k * 2, base - h - k, w + 6 - k * 4, 1);
  ctx.fillStyle = '#7a4a26'; ctx.fillRect(x + 18, base - 14, 8, 14);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 5, base - 20, 9, 8); ctx.fillRect(x + 30, base - 20, 9, 8);
  ctx.fillStyle = '#9ad8ff'; ctx.fillRect(x + 6, base - 19, 7, 6); ctx.fillRect(x + 31, base - 19, 7, 6);
}

function drawSchool(x, base) {
  const w = 220, h = 84, top = base - h;
  // flagpole
  ctx.fillStyle = '#d0d0d0'; ctx.fillRect(x - 14, top - 30, 2, h + 30);
  ctx.fillStyle = '#d23c3c'; ctx.fillRect(x - 12, top - 30 + Math.round(Math.sin(G.t * 4)), 16, 10);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 8, top - 27 + Math.round(Math.sin(G.t * 4)), 6, 4);
  // building
  ctx.fillStyle = '#8a2e24'; ctx.fillRect(x - 4, top - 6, w + 8, 8);
  ctx.fillStyle = '#b8483a'; ctx.fillRect(x, top, w, h);
  ctx.fillStyle = '#9a3a2e';
  for (let y = top + 3; y < base; y += 5) for (let bx = x + ((y / 5) % 2 ? 0 : 6); bx < x + w; bx += 12) ctx.fillRect(bx, y, 1, 4);
  for (let y = top + 7; y < base; y += 5) ctx.fillRect(x, y, w, 1);
  // windows
  for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) {
    if (r === 1 && (c === 2 || c === 3)) continue;
    const wx = x + 12 + c * 34, wy = top + 10 + r * 34;
    ctx.fillStyle = '#f4f0e0'; ctx.fillRect(wx - 1, wy - 1, 22, 20);
    ctx.fillStyle = '#9ad8ff'; ctx.fillRect(wx, wy, 20, 18);
    ctx.fillStyle = '#f4f0e0'; ctx.fillRect(wx + 9, wy, 2, 18); ctx.fillRect(wx, wy + 8, 20, 2);
  }
  // sign and doors
  const sw = Font.width('CASCADE VIEW ELEMENTARY') + 10;
  ctx.fillStyle = '#f8f4e8'; ctx.fillRect(x + w / 2 - sw / 2, top + 30, sw, 11);
  txt('CASCADE VIEW ELEMENTARY', x + w / 2, top + 32, NAVY, { align: 'center' });
  ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x + w / 2 - 16, base - 32, 32, 32);
  ctx.fillStyle = '#a8e0ff'; ctx.fillRect(x + w / 2 - 14, base - 30, 13, 30); ctx.fillRect(x + w / 2 + 1, base - 30, 13, 30);
  ctx.fillStyle = '#c8c8d0'; ctx.fillRect(x + w / 2 - 20, base - 2, 40, 2);
}

// Side view of the bus, facing right. (x, y) is the top-left of the body.
function drawBus(x, y, o = {}) {
  x = Math.round(x); y = Math.round(y);
  const by = y + (o.bob || 0);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x + 2, y + 48, 136, 3);
  ctx.fillStyle = '#1b1b1b'; ctx.fillRect(x - 1, by - 1, 122, 42); ctx.fillRect(x + 120, by + 14, 16, 27);
  ctx.fillStyle = '#f6c21b'; ctx.fillRect(x, by, 120, 40); ctx.fillRect(x + 120, by + 15, 15, 25);
  ctx.fillStyle = '#ffe070'; ctx.fillRect(x + 1, by + 1, 118, 2);
  ctx.fillStyle = '#e0a810'; ctx.fillRect(x, by + 34, 135, 6);
  ctx.fillStyle = '#1b1b1b'; ctx.fillRect(x, by + 22, 135, 1); ctx.fillRect(x, by + 33, 135, 1);
  txt('SCHOOL BUS', x + 50, by + 25, '#1b1b1b', { align: 'center' });
  // windows with kids
  for (let i = 0; i < 6; i++) {
    const wx = x + 4 + i * 16;
    ctx.fillStyle = '#1b1b1b'; ctx.fillRect(wx - 1, by + 4, 15, 14);
    ctx.fillStyle = '#bfe6ff'; ctx.fillRect(wx, by + 5, 13, 12);
    if (i === 4) {
      ctx.drawImage(SPR.chars[G.char].right.S, 0, 0, 12, 11, wx + 1, by + 7, 12, 11);
    } else if (i === 5) {
      ctx.save(); ctx.beginPath(); ctx.rect(wx, by + 5, 13, 12); ctx.clip();
      drawPet(G.pet, wx + 6, by + (G.pet === 'bird' || G.pet === 'dragon' ? 38 : G.pet === 'fish' ? 26 : 18), 'right', false);
      ctx.restore();
    } else if (o.kids !== false) {
      const look = kidLook(300 + i * 17, i % 2 === 0);
      ctx.drawImage(look.right.S, 0, 0, 12, 10, wx + 1, by + 8, 12, 9);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(wx + 1, by + 6, 3, 2);
  }
  // door
  const dx = x + 101;
  ctx.fillStyle = '#1b1b1b'; ctx.fillRect(dx - 1, by + 3, 16, 32);
  if (o.door) { ctx.fillStyle = '#3a3a4a'; ctx.fillRect(dx, by + 4, 14, 30); ctx.fillStyle = '#bfe6ff'; ctx.fillRect(dx, by + 4, 3, 30); ctx.fillRect(dx + 11, by + 4, 3, 30); }
  else { ctx.fillStyle = '#bfe6ff'; ctx.fillRect(dx, by + 4, 6, 30); ctx.fillRect(dx + 8, by + 4, 6, 30); }
  // windshield, lights, bumper
  ctx.fillStyle = '#bfe6ff'; ctx.fillRect(x + 117, by + 5, 3, 12);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 133, by + 20, 3, 4);
  ctx.fillStyle = '#e04040'; ctx.fillRect(x + 1, by + 6, 2, 3); ctx.fillRect(x + 1, by + 28, 2, 3);
  ctx.fillStyle = '#3a3a3a'; ctx.fillRect(x - 2, by + 38, 140, 3);
  // stop sign arm
  if (o.stop) {
    ctx.fillStyle = '#1b1b1b'; ctx.fillRect(x + 90, by + 28, 6, 1);
    ctx.fillStyle = '#ffffff'; pixelEllipse(ctx, x + 84, by + 28, 7, 6);
    ctx.fillStyle = '#d23c3c'; pixelEllipse(ctx, x + 84, by + 28, 6, 5);
  }
  // wheels
  for (const wx of [x + 24, x + 110]) {
    ctx.fillStyle = '#1b1b1b'; pixelEllipse(ctx, wx, y + 42, 8, 8);
    ctx.fillStyle = '#9a9aa8'; pixelEllipse(ctx, wx, y + 42, 4, 4);
    const a = (o.spin || 0);
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(Math.round(wx + Math.cos(a) * 3), Math.round(y + 42 + Math.sin(a) * 3), 1, 1);
    ctx.fillRect(Math.round(wx - Math.cos(a) * 3), Math.round(y + 42 - Math.sin(a) * 3), 1, 1);
  }
}

// ---------------- Intro and title ----------------
function updateIntro() {
  if (G.sceneT > 0.4 && (pressed.any || mouse.click)) {
    Sound.unlock();
    Sound.play('select');
    go(() => setScene('title'));
  }
}
function renderTitleBackdrop() {
  const off = G.t * 55;
  drawStreet(off, false);
  drawBus(92, 102, { bob: Math.floor(G.t * 8) % 2, spin: off / 8 });
}
function renderIntro() {
  renderTitleBackdrop();
  const t = G.sceneT;
  const k = easeOutBounce(clamp(t / 1.3, 0, 1));
  const title = gameTitle();
  const i = title.indexOf(' ');
  const top = title.slice(0, i), bot = title.slice(i + 1);
  const ty = lerp(-40, 22, k);
  txt(top, W / 2, ty, '#ffe36b', { align: 'center', scale: 3, outline: INK, ow: 2 });
  txt(bot, W / 2, ty + 28, '#ffffff', { align: 'center', scale: 3, outline: INK, ow: 2 });
  if (t > 1.6) {
    txt('A DAY AT CASCADE VIEW ELEMENTARY', W / 2, ty + 56, INK, { align: 'center', outline: '#ffffff' });
    if (blink(1.2)) txt(KEY('PRESS ANY KEY', 'TAP TO START'), W / 2, 92, REDPEN, { align: 'center', outline: '#ffffff' });
  }
}

function updateTitle() {
  if (!G.modals.length && G.fade.dir !== 1) openTitleMenu();
}
function renderTitle() {
  renderTitleBackdrop();
  txt(gameTitle(), W / 2, 8, '#ffe36b', { align: 'center', scale: 2, outline: INK, ow: 2 });
}
function openTitleMenu() {
  const items = [];
  if (G.hasSave) items.push({ label: 'CONTINUE: DAY ' + G.day, right: charDef().name, act: () => go(() => startBus()) });
  items.push({ label: G.hasSave ? 'NEW GAME' : 'START SCHOOL', act: () => go(() => setScene('charSelect')) });
  items.push({ label: 'HOW TO PLAY', act: () => openHowto() });
  items.push({ label: 'MUSIC', right: G.musicOn ? 'ON' : 'OFF', keep: true, act: () => { G.musicOn = !G.musicOn; } });
  openMenu({ title: 'MAIN MENU', w: 190, y: 40, items: () => items.map(it => (it.label === 'MUSIC' ? { ...it, right: G.musicOn ? 'ON' : 'OFF' } : it)), noBack: true, dim: false });
}

// ---------------- Pick a student and a pet ----------------
G.pick = 0;
function updateCharSelect() {
  const ids = ['sophia', 'miles'];
  if (G.sceneT < 0.05) G.pick = ids.indexOf(G.char) < 0 ? 0 : ids.indexOf(G.char);
  if (pressed.left || pressed.right) { G.pick = 1 - G.pick; Sound.play('move'); }
  let clicked = false;
  for (let i = 0; i < 2; i++) {
    if (inRect(24 + i * 146, 30, 126, 124)) { if (mouse.moved) G.pick = i; if (mouse.click) { G.pick = i; clicked = true; } }
  }
  if (pressed.action || pressed.enter || clicked) {
    G.char = ids[G.pick];
    Sound.play('select');
    go(() => setScene('petSelect'));
  }
  if (backPressed()) go(() => setScene('title'));
}
function renderCharSelect() {
  ctx.fillStyle = '#2a3a78'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#33468a'; for (let y = 0; y < H; y += 8) ctx.fillRect(0, y, W, 1);
  txt('WHO IS GOING TO SCHOOL TODAY?', W / 2, 12, '#ffffff', { align: 'center', shadow: SH });
  ['sophia', 'miles'].forEach((id, i) => {
    const cd = CHARACTERS[id], sel = G.pick === i;
    const x = 24 + i * 146, y = 30 - (sel ? Math.round(Math.abs(Math.sin(G.t * 4)) * 2) : 0);
    if (sel) { ctx.fillStyle = MARK; ctx.fillRect(x - 4, y - 4, 134, 132); }
    paper(x, y, 126, 124, { head: 'STUDENT ID', rules: false, margin: false });
    ctx.fillStyle = '#d8e8f8'; ctx.fillRect(x + 8, y + 20, 44, 54);
    ctx.fillStyle = '#b8c8e0'; ctx.fillRect(x + 8, y + 66, 44, 8);
    const spr = SPR.chars[id].down[sel ? WALK[Math.floor(G.t * 6) % 4] : 'S'];
    ctx.drawImage(spr, x + 30 - spr.width, y + 72 - spr.height * 2, spr.width * 2, spr.height * 2);
    txt(cd.name, x + 58, y + 24, NAVY, { scale: 1 });
    txt('AGE ' + cd.age, x + 58, y + 38, INK);
    txt(cd.gradeName, x + 58, y + 50, INK);
    txt('CVES', x + 58, y + 62, FADED);
    ctx.fillStyle = RULE; ctx.fillRect(x + 8, y + 82, 110, 1);
    txt(id === 'sophia' ? 'BLACK HAIR, GLASSES' : 'RED CAP, BIG SMILE', x + 63, y + 88, '#5a6080', { align: 'center' });
    txt(id === 'sophia' ? 'LOVES READING' : 'LOVES RECESS', x + 63, y + 100, '#5a6080', { align: 'center' });
    for (let k = 0; k < 14; k++) { ctx.fillStyle = k % 3 ? INK : '#ffffff'; ctx.fillRect(x + 20 + k * 6, y + 112, k % 2 ? 2 : 3, 6); }
  });
  txt(KEY('LEFT/RIGHT TO PICK   ENTER TO CHOOSE', 'TAP A CARD TO CHOOSE'), W / 2, 166, '#c8d0f0', { align: 'center' });
}

function petTile(i) { return [32 + (i % 3) * 88, 44 + Math.floor(i / 3) * 58, 80, 52]; }
function updatePetSelect() {
  if (G.sceneT < 0.05) G.pick = Math.max(0, PETS.findIndex(p => p.id === G.pet));
  if (pressed.left) { G.pick = (G.pick + 5) % 6; Sound.play('move'); }
  if (pressed.right) { G.pick = (G.pick + 1) % 6; Sound.play('move'); }
  if (pressed.up || pressed.down) { G.pick = (G.pick + 3) % 6; Sound.play('move'); }
  let clicked = false;
  for (let i = 0; i < 6; i++) {
    const [x, y, w, h] = petTile(i);
    if (inRect(x, y, w, h)) { if (mouse.moved) G.pick = i; if (mouse.click) { G.pick = i; clicked = true; } }
  }
  if (pressed.action || pressed.enter || clicked) {
    G.pet = PETS[G.pick].id;
    Sound.play('select');
    G.day = 1; G.money = 5; G.inv = { pencil: 2, paper: 1 };
    G.hasSave = true;
    saveGame();
    go(() => startBus());
  }
  if (backPressed()) go(() => setScene('charSelect'));
}
function renderPetSelect() {
  ctx.fillStyle = '#2a3a78'; ctx.fillRect(0, 0, W, H);
  paper(20, 10, 280, 162, { head: 'PICK A PET BUDDY', holes: true, rules: false });
  txt('YOUR PET FOLLOWS YOU ALL DAY.', W / 2, 30, '#5a6080', { align: 'center' });
  PETS.forEach((p, i) => {
    const [x, y, w, h] = petTile(i), sel = G.pick === i;
    ctx.fillStyle = sel ? MARK : '#eef2fa'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = sel ? REDPEN : RULE; ctx.fillRect(x, y + h - 1, w, 1);
    ctx.save();
    ctx.translate(x + w / 2, y + 36);
    ctx.scale(2, 2);
    drawPet(p.id, 0, 0, 'right', sel, false);
    ctx.restore();
    txt(p.name, x + w / 2, y + h - 10, sel ? REDPEN : INK, { align: 'center' });
  });
  txt(KEY('ARROWS TO PICK   ENTER TO CHOOSE', 'TAP A PET TO CHOOSE'), W / 2, 160, FADED, { align: 'center' });
}

// ---------------- Bus ride ----------------
function startBus() {
  newDay();
  saveGame();
  setScene('bus');
  G.bus = { off: 0, done: false };
  Sound.play('honk');
}
function busOff(t) { return 900 * (1 - Math.pow(1 - clamp(t / 5, 0, 1), 3)); }
function updateBus() {
  const t = G.sceneT;
  if (G.sceneT > 0.5 && (pressed.action || pressed.enter || mouse.click || pressed.menu)) { arriveAtSchool(); return; }
  if (t > 9 && !G.bus.done) arriveAtSchool();
}
function arriveAtSchool() {
  if (G.bus.done) return;
  G.bus.done = true;
  go(() => {
    setScene('world');
    enterArea('hall');
    Sound.play('bell');
    say('', 'DAY ' + G.day + ' AT CVES, HOME OF THE WILDCATS! GET A GRADE IN ALL 8 CLASSES. YOU NEED 1 PAPER AND 1 PENCIL FOR EACH CLASS, SO PICK THEM UP IN THE HALLWAY.');
  });
}
function renderBus() {
  const t = G.sceneT, off = busOff(t);
  drawStreet(off, true);
  const moving = t < 5;
  const busX = 40;
  const door = t > 5.3, stop = t > 5.1;
  // walking from the bus door to the school door
  let px = null, py = 0, dir = 'right';
  if (t > 5.6) {
    const s = clamp((t - 5.6) / 2.6, 0, 1);
    const sx = busX + 108, sy = 150, ex = SCHOOL_WX - off + 110, ey = 128;
    if (s < 0.5) { px = lerp(sx, ex, s * 2); py = lerp(sy, sy, 0); dir = 'right'; }
    else { px = ex; py = lerp(sy, ey, (s - 0.5) * 2); dir = 'up'; }
    if (s >= 1) px = null;
  }
  drawBus(busX, 104, { bob: moving ? Math.floor(G.t * 8) % 2 : 0, spin: off / 8, door, stop });
  if (px !== null) {
    const fr = WALK[Math.floor(G.t * 8) % 4];
    drawPet(G.pet, dir === 'right' ? px - 14 : px - 4, dir === 'right' ? py + 1 : py + 10, 'right', true);
    drawPerson(SPR.chars[G.char][dir][fr], px, py);
  }
  ctx.fillStyle = 'rgba(14,20,50,0.8)'; ctx.fillRect(0, 0, W, 14);
  txt('DAY ' + G.day + ' - ' + dayName(), W / 2, 4, '#ffe36b', { align: 'center' });
  if (t < 4) txt('RIDING THE BUS TO SCHOOL...', W / 2, 20, INK, { align: 'center', outline: '#ffffff' });
  txt(KEY('ENTER: SKIP', 'TAP: SKIP'), W - 4, 4, '#c8d0f0', { align: 'right' });
}

// ---------------- Report card and end of day ----------------
function updateReport() {
  const R = G.report || (G.report = { paid: false, t: 0, shown: 0 });
  R.t += 1 / 60;
  const total = reportTotal();
  if (R.paid && R.shown < total) {
    R.tick = (R.tick || 0) + 1;
    if (R.tick % 4 === 0) { R.shown++; Sound.play('coin'); }
  }
  if (G.sceneT < 0.5 || !confirmPressed()) return;
  if (!R.paid) {
    R.paid = true;
    G.money += total;
    if (!total) Sound.play('nope');
  } else if (R.shown >= total) {
    go(() => { G.report = null; setScene('dayEnd'); saveProgressAfterDay(); });
  } else R.shown = total;
}
function saveProgressAfterDay() {
  G.day++;
  saveGame();
}
function renderReport() {
  ctx.fillStyle = '#5a3a24'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#6a4a2e'; for (let y = 0; y < H; y += 10) ctx.fillRect(0, y, W, 1);
  const R = G.report || { paid: false, shown: 0 };
  drawReportCard(true, (x, y, w, h, fy) => {
    const total = reportTotal();
    const label = !R.paid ? 'TRADE IN FOR $' + total : 'YOU GOT $' + R.shown + '!';
    const bw = Font.width(label) + 16, bx = x + w / 2 - bw / 2, by = fy + 13;
    ctx.fillStyle = INK; ctx.fillRect(bx - 1, by - 1, bw + 2, 13);
    ctx.fillStyle = R.paid ? '#c8f0c8' : (blink(1.5) ? MARK : '#fff0a0'); ctx.fillRect(bx, by, bw, 11);
    txt(label, x + w / 2, by + 2, R.paid ? GREEN : INK, { align: 'center' });
    if (R.paid && R.shown >= total && blink()) txt(KEY('PRESS ENTER', 'TAP TO GO ON'), x + w - 10, y + h - 10, FADED, { align: 'right' });
  });
}

function updateDayEnd() {
  if (G.sceneT > 0.6 && confirmPressed()) go(() => startBus());
  if (G.sceneT > 0.6 && pressed.menu) go(() => setScene('title'));
}
function renderDayEnd() {
  const off = G.t * 40;
  drawStreet(off, false);
  ctx.fillStyle = 'rgba(255,140,80,0.25)'; ctx.fillRect(0, 0, W, H);
  drawBus(-20 + ((G.t * 30) % 380) - 40, 102, { bob: Math.floor(G.t * 8) % 2, spin: off / 8 });
  const x = 60, y = 14, w = 200, h = 96;
  paper(x, y, w, h, { head: 'SCHOOL IS OUT!', holes: true, ruleOff: 27 });
  const done = G.day - 1;
  txt('DAY ' + done + ' COMPLETE!', x + w / 2, y + 19, REDPEN, { align: 'center' });
  txt('MONEY: $' + G.money, x + 22, y + 32, INK);
  txt('EARNED TODAY: $' + Math.max(0, G.money - G.dayStartMoney), x + 22, y + 43, GREEN);
  txt('SQUISHIES: ' + SQUISHES.reduce((a, s) => a + have(s), 0), x + 22, y + 54, INK);
  txt('PENCILS ' + have('pencil') + '   PAPER ' + have('paper'), x + 22, y + 65, INK);
  if (blink()) txt(KEY('ENTER: RIDE TO DAY ' + G.day, 'TAP: GO TO DAY ' + G.day), x + w / 2, y + h - 11, FADED, { align: 'center' });
}
