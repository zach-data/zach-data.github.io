'use strict';
// Walking around school: the hallway, the rooms, classmates, bullies, pickups and your pet.

const HALL_W = 1100;
const WALK = ['A', 'S', 'B', 'S'];
let AREA = null;

function newPlayer() { return { x: 50, y: 112, dir: 'right', frame: 'S', walkT: 0, inv: 0, moving: false, kx: 0, ky: 0, kt: 0 }; }

function nearPt(p, x, y, r) { const d = dist(p.x, p.y, x, y); return d < r ? d : Infinity; }
function nearRect(p, x, y, w, h, pad) {
  const dx = Math.max(x - p.x, 0, p.x - (x + w)), dy = Math.max(y - p.y, 0, p.y - (y + h));
  const d = Math.hypot(dx, dy);
  return d < pad ? d : Infinity;
}

// ---------------- Hallway state (fresh every day) ----------------
function mkNpc(kind, x, y, name, seed, girl, extra = {}) {
  const look = kind === 'bully' ? SPR.bullies[seed % SPR.bullies.length] : kidLook(seed, girl);
  return {
    kind, x, y, name, look, dir: 'down', frame: 'S', walkT: 0, vx: 0, range: null, pause: 0,
    solid: kind === 'seller' || kind === 'trader', say: null, sayT: 0, ...extra,
  };
}

function makeHall() {
  const h = { pickups: [], npcs: [], spawnT: 10 };
  [[258, 78, 'AVA', true], [658, 78, 'LEO', false]].forEach(([x, y, name, girl], i) =>
    h.npcs.push(mkNpc('seller', x, y, name, 20 + i * 7, girl, { stock: SELLERS[i] })));
  [[460, 154, 'MAYA', true], [860, 154, 'JAY', false]].forEach(([x, y, name, girl], i) =>
    h.npcs.push(mkNpc('trader', x, y, name, 40 + i * 5, girl, { offers: pickOffers(3) })));
  const lanes = [[150, 390, 122], [540, 780, 136], [790, 1040, 110], [300, 620, 146]];
  const nb = Math.min(4, 1 + G.day);
  for (let i = 0; i < nb; i++) {
    const [a, b, y] = lanes[i];
    const n = mkNpc('bully', lerp(a, b, Math.random()), y, 'BULLY', i, false);
    n.range = [a, b]; n.vx = (Math.random() < 0.5 ? -1 : 1) * 15;
    h.npcs.push(n);
  }
  for (let i = 0; i < 5; i++) {
    const n = mkNpc('kid', 100 + Math.random() * 900, 94 + Math.random() * 60, '', 60 + i * 13 + G.day * 3, i % 2 === 0);
    n.range = [40, HALL_W - 40]; n.vx = (Math.random() < 0.5 ? -1 : 1) * (22 + Math.random() * 12);
    h.npcs.push(n);
  }
  for (let i = 0; i < 5; i++) spawnPickup(h, 'pencil');
  for (let i = 0; i < 3; i++) spawnPickup(h, 'paper');
  return h;
}

function spawnPickup(h, type) {
  for (let tries = 0; tries < 40; tries++) {
    const x = 60 + Math.random() * (HALL_W - 100), y = 90 + Math.random() * 68;
    if (h.npcs.some(n => n.solid && dist(n.x, n.y, x, y) < 24)) continue;
    if (h.pickups.some(q => dist(q.x, q.y, x, y) < 26)) continue;
    if (G.p && G.scene === 'world' && AREA && AREA.id === 'hall' && dist(G.p.x, G.p.y, x, y) < 50) continue;
    h.pickups.push({ x, y, type, t: Math.random() * 6 });
    return;
  }
}

function hallArea() {
  const A = { id: 'hall', w: HALL_W, walk: [16, 72, HALL_W - 16, 162], solids: [], props: [], inter: [], npcs: G.hall.npcs, bg: drawHallBG };
  for (const r of ROOMS) {
    A.inter.push({
      near: p => (Math.abs(p.x - r.x) < 14 && p.y < 86 ? Math.abs(p.x - r.x) * 0.3 : Infinity),
      label: () => 'GO IN: ' + roomTitle(r.id),
      act: () => enterRoom(r.id),
    });
  }
  A.inter.push({
    near: p => (p.x < 46 && p.y < 86 ? 1 : Infinity),
    label: () => 'FRONT DOORS',
    act: () => say('', 'THE BUS TAKES YOU HOME AFTER YOU GET A GRADE FROM ALL 8 CLASSES. YOU HAVE ' + gradedCount() + ' SO FAR!'),
  });
  return A;
}
function roomTitle(id) {
  const r = ROOM_BY_ID[id], T = TEACHERS[id];
  return T ? r.sign + ' WITH ' + T.name : r.sign;
}

// ---------------- Rooms ----------------
function baseRoom(id) {
  return { id, w: W, walk: [12, 62, 308, 170], doorGap: [149, 171, 179], solids: [], props: [], inter: [], npcs: [], seats: [], bg: () => drawRoomBG(id) };
}

function addTable(A, x, y, w = 36, style = 'wood') {
  A.solids.push([x - w / 2, y - 9, w, 11]);
  A.props.push({ y: y + 2, draw: () => drawTable(x, y, w, style) });
  const sp = w > 50 ? [-w / 3, -w / 9, w / 9, w / 3] : [-w / 4, w / 4];
  for (const dx of sp) {
    const s = { x: Math.round(x + dx), y: y + 9, taken: false };
    A.seats.push(s);
    A.props.push({ y: s.y - 1, draw: () => drawChair(s.x, s.y, style) });
  }
  A.inter.push({ near: p => nearRect(p, x - w / 2, y - 9, w, 11, 14), label: () => tableLabel(A), act: () => tableAct(A) });
}

function seatClassmates(A, n, seed) {
  const r = mulberry32(seed);
  const free = A.seats.slice();
  for (let i = 0; i < n && free.length; i++) {
    const s = free.splice(Math.floor(r() * free.length), 1)[0];
    s.taken = true;
    const look = kidLook(100 + Math.floor(r() * 400), r() < 0.5);
    A.solids.push([s.x - 4, s.y - 3, 8, 4]);
    A.props.push({ y: s.y, draw: () => drawPerson(look.up.S, s.x, s.y, 2) });
  }
}

function addTeacher(A, id, x = 160, y = 68) {
  const T = TEACHERS[id];
  const n = { kind: 'teacher', x, y, spr: SPR.teachers[id], solid: true, name: T.name };
  A.npcs.push(n);
  A.teacher = n;
  A.inter.push({ near: p => nearPt(p, n.x, n.y, 22) * 0.5, label: () => 'TALK TO ' + T.name, act: () => talkTeacher(id) });
}

function classArea(id) {
  const A = baseRoom(id);
  const seed = SUBJECTS.indexOf(id) * 31 + G.day * 7;
  addTeacher(A, id);
  if (id === 'pe') {
    addTable(A, 276, 108, 40);
    addTable(A, 276, 144, 40);
    seatClassmates(A, 1, seed);
    A.props.push({ y: 120, draw: () => drawBall(60, 120, '#e8782a') });
    A.props.push({ y: 150, draw: () => drawBall(110, 150, '#e04040') });
    return A;
  }
  if (id === 'library') {
    A.solids.push([12, 70, 24, 84]);
    A.props.push({ y: 154, draw: () => drawSideShelf(12, 70, 84) });
    A.inter.push({ near: p => nearRect(p, 12, 70, 24, 84, 12), label: () => 'READ A BOOK FOR FUN', act: () => readForFun() });
    A.inter.push({ near: p => (p.y < 70 && (p.x < 130 || p.x > 190) ? 2 : Infinity), label: () => 'READ A BOOK FOR FUN', act: () => readForFun() });
    for (const [x, y] of [[110, 110], [220, 110], [110, 146], [220, 146]]) addTable(A, x, y, 40);
    seatClassmates(A, 3, seed);
    return A;
  }
  // teacher's desk
  A.solids.push([234, 56, 46, 14]);
  A.props.push({ y: 70, draw: () => drawDesk(234, 56, id) });
  if (id === 'music') {
    A.solids.push([16, 58, 36, 20]);
    A.props.push({ y: 78, draw: () => drawPiano(16, 58) });
    A.inter.push({ near: p => nearRect(p, 16, 58, 36, 20, 12), label: () => 'PLAY THE PIANO', act: () => playPiano() });
  }
  if (id === 'art') {
    A.solids.push([18, 66, 14, 16], [288, 112, 14, 16]);
    A.props.push({ y: 82, draw: () => drawEasel(18, 66, 0) }, { y: 128, draw: () => drawEasel(288, 112, 1) });
  }
  if (id === 'science') {
    A.solids.push([16, 60, 14, 12]);
    A.props.push({ y: 72, draw: () => drawPlant(23, 72) });
  }
  const style = id === 'coding' ? 'pc' : id === 'art' ? 'art' : 'wood';
  for (const [x, y] of [[64, 104], [160, 104], [256, 104], [64, 142], [160, 142], [256, 142]]) addTable(A, x, y, 36, style);
  seatClassmates(A, 4, seed);
  return A;
}

function lunchArea() {
  const A = baseRoom('lunch');
  A.walk[1] = 74;
  A.solids.push([40, 50, 240, 22]);
  A.inter.push({
    near: p => (p.y < 84 && p.x > 40 && p.x < 280 ? Math.abs(p.x - 160) * 0.05 : Infinity),
    label: () => (G.tray ? null : 'GET LUNCH'),
    act: () => getLunch(),
  });
  for (const [x, y] of [[96, 112], [224, 112], [96, 148], [224, 148]]) addTable(A, x, y, 84, 'lunch');
  seatClassmates(A, 6, G.day * 13 + 5);
  return A;
}

function recessArea() {
  const A = baseRoom('recess');
  A.walk = [10, 46, 310, 170];
  A.solids.push([40, 66, 4, 6], [96, 66, 4, 6]);
  A.props.push({ y: 72, draw: () => drawSwings(42, 40) });
  A.inter.push({ near: p => nearRect(p, 40, 50, 60, 30, 10), label: () => 'SWING ON THE SWINGS', act: () => startActivity('swing') });
  A.solids.push([226, 50, 34, 26]);
  A.props.push({ y: 76, draw: () => drawSlide(226, 40) });
  A.inter.push({ near: p => nearRect(p, 226, 50, 34, 26, 12), label: () => 'GO DOWN THE SLIDE', act: () => startActivity('slide') });
  A.inter.push({ near: p => nearRect(p, 132, 118, 56, 30, 4), label: () => 'BUILD A SANDCASTLE', act: () => startActivity('sand') });
  for (const [x, y, i] of [[20, 150, 0], [300, 120, 1], [292, 168, 2]]) {
    A.solids.push([x - 2, y - 3, 5, 4]);
    A.props.push({ y, draw: () => ctx.drawImage(SPR.oaks[i], x - 12, y - 28) });
  }
  for (let i = 0; i < 4; i++) {
    const n = mkNpc('kid', 40 + Math.random() * 240, 90 + i * 18, '', 200 + i * 11 + G.day, i % 2 === 1);
    n.range = [24, 296]; n.vx = (Math.random() < 0.5 ? -1 : 1) * (30 + Math.random() * 20);
    A.npcs.push(n);
  }
  return A;
}

function roomArea(id) {
  if (id === 'lunch') return lunchArea();
  if (id === 'recess') return recessArea();
  return classArea(id);
}

// ---------------- Moving between areas ----------------
function enterArea(id, from) {
  const p = G.p;
  if (id === 'hall') {
    AREA = hallArea();
    const r = ROOM_BY_ID[from];
    p.x = r ? r.x : 50; p.y = r ? 78 : 112; p.dir = r ? 'down' : 'right';
  } else {
    AREA = roomArea(id);
    p.x = 160; p.y = 166; p.dir = 'up';
  }
  p.frame = 'S'; p.kt = 0;
  G.floats = [];
  resetTrail();
}
function enterRoom(id) {
  Sound.play('door');
  go(() => enterArea(id));
}
function leaveRoom() {
  const from = AREA.id;
  Sound.play('door');
  go(() => enterArea('hall', from));
}

function resetTrail() {
  const p = G.p;
  G.trail = [];
  const back = p.dir === 'up' ? [0, 1] : p.dir === 'down' ? [0, -1] : p.dir === 'left' ? [1, 0] : [-1, 0];
  for (let i = 24; i >= 0; i--) G.trail.push({ x: p.x + back[0] * i * 0.75, y: p.y + back[1] * i * 0.75 });
  const t = G.trail[0];
  G.petObj = { x: t.x, y: t.y, dir: p.dir === 'left' ? 'left' : 'right', moving: false };
}

// ---------------- Collision ----------------
function blocked(x, y, soft = true) {
  const A = AREA, w = A.walk;
  if (x < w[0] || x > w[2] || y < w[1]) return true;
  let maxY = w[3];
  if (A.doorGap && x > A.doorGap[0] && x < A.doorGap[1]) maxY = A.doorGap[2];
  if (y > maxY) return true;
  if (!soft) return false;
  for (const s of A.solids) if (x + 4 > s[0] && x - 4 < s[0] + s[2] && y + 1 > s[1] && y - 3 < s[1] + s[3]) return true;
  for (const n of A.npcs) if (n.solid && Math.abs(n.x - x) < 8 && Math.abs(n.y - y) < 5) return true;
  return false;
}
function moveBy(mx, my) {
  const p = G.p, stuck = blocked(p.x, p.y);
  if (mx) { const nx = p.x + mx; if (!blocked(nx, p.y, !stuck)) p.x = nx; }
  if (my) { const ny = p.y + my; if (!blocked(p.x, ny, !stuck)) p.y = ny; }
}

// ---------------- Update ----------------
function updateWorld(dt) {
  const p = G.p;
  if (pressed.menu) { openPause(); return; }
  if (p.inv > 0) p.inv -= dt;
  if (G.shake > 0) G.shake -= dt;
  let dx = 0, dy = 0;
  if (p.kt > 0) { p.kt -= dt; moveBy(p.kx * dt, p.ky * dt); }
  else {
    dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  }
  p.moving = !!(dx || dy);
  if (p.moving) {
    const l = Math.hypot(dx, dy), sp = 66;
    moveBy(dx / l * sp * dt, dy / l * sp * dt);
    if (dx && (!dy || Math.abs(dx) >= Math.abs(dy))) p.dir = dx > 0 ? 'right' : 'left';
    else p.dir = dy > 0 ? 'down' : 'up';
    p.walkT += dt;
    p.frame = WALK[Math.floor(p.walkT * 8) % 4];
  } else { p.walkT = 0; p.frame = 'S'; }

  updatePet(dt);
  updateNpcs(dt);
  if (AREA.id === 'hall') updateHall(dt);
  for (const f of G.floats) { f.t -= dt; f.y -= 16 * dt; }
  G.floats = G.floats.filter(f => f.t > 0);

  if (G.fade.dir === 1) return;
  if (AREA.doorGap && p.y >= 175) { leaveRoom(); return; }
  if (AREA.id === 'hall' && keys.up && p.y <= AREA.walk[1] + 0.5) {
    const r = ROOMS.find(r => Math.abs(p.x - r.x) < 10);
    if (r) { enterRoom(r.id); return; }
  }
  G.near = findInteract();
  const pr = G.promptRect;
  const tapped = mouse.click && pr && inRect(pr[0] - 4, pr[1] - 4, pr[2] + 8, pr[3] + 8);
  if (G.near && (pressed.action || pressed.enter || tapped)) G.near.it.act();
}

function updatePet(dt) {
  const p = G.p, tr = G.trail, last = tr[tr.length - 1];
  if (dist(last.x, last.y, p.x, p.y) > 0.9) { tr.push({ x: p.x, y: p.y }); if (tr.length > 60) tr.shift(); }
  const tgt = tr[Math.max(0, tr.length - 20)];
  const q = G.petObj, ox = q.x, oy = q.y;
  q.x = lerp(q.x, tgt.x, Math.min(1, dt * 10));
  q.y = lerp(q.y, tgt.y + 1, Math.min(1, dt * 10));
  const vx = q.x - ox;
  q.moving = Math.hypot(vx, q.y - oy) > 0.12;
  if (Math.abs(vx) > 0.08) q.dir = vx > 0 ? 'right' : 'left';
  if (q.moving) G.petRot += dt * 9;
}

function updateNpcs(dt) {
  for (const n of AREA.npcs) {
    if (n.sayT > 0) n.sayT -= dt;
    if (!n.range) continue;
    if (n.pause > 0) { n.pause -= dt; n.frame = 'S'; continue; }
    n.x += n.vx * dt;
    if (n.x < n.range[0]) { n.x = n.range[0]; n.vx = Math.abs(n.vx); }
    if (n.x > n.range[1]) { n.x = n.range[1]; n.vx = -Math.abs(n.vx); }
    n.dir = n.vx > 0 ? 'right' : 'left';
    n.walkT += dt;
    n.frame = WALK[Math.floor(n.walkT * 7) % 4];
    if (Math.random() < dt * 0.2) n.pause = 0.6 + Math.random() * 1.6;
  }
}

function updateHall(dt) {
  const h = G.hall, p = G.p;
  for (const q of h.pickups) q.t += dt;
  h.spawnT -= dt;
  if (h.spawnT <= 0) {
    h.spawnT = 12;
    if (h.pickups.length < 8) spawnPickup(h, Math.random() < 0.6 ? 'pencil' : 'paper');
  }
  if (p.inv > 0) return;
  for (const n of h.npcs) {
    if (n.kind === 'bully' && Math.abs(n.x - p.x) < 9 && Math.abs(n.y - p.y) < 6) { bumpBully(n); break; }
  }
}

function bumpBully(n) {
  const p = G.p, lose = Math.min(5, G.money);
  G.money -= lose;
  addFloat(p.x, p.y - 22, lose ? '-$' + lose : 'OOF!', REDPEN);
  toast(lose ? 'YOU BUMPED INTO A BULLY! -$' + lose : 'YOU BUMPED INTO A BULLY!');
  n.say = ['HA HA!', 'WATCH IT!', 'MY MONEY NOW!'][Math.floor(Math.random() * 3)];
  n.sayT = 1.5; n.pause = 1.2;
  const d = Math.hypot(p.x - n.x, p.y - n.y) || 1;
  p.kx = (p.x - n.x) / d * 130; p.ky = (p.y - n.y) / d * 130; p.kt = 0.18;
  p.inv = 1.8;
  G.shake = 0.25;
  Sound.play('oof');
}

function pickUp(q) {
  G.hall.pickups.splice(G.hall.pickups.indexOf(q), 1);
  give(q.type);
  addFloat(q.x, q.y - 14, '+1 ' + ITEMS[q.type].name);
  Sound.play('pickup');
}

function interactables() {
  const out = AREA.inter.slice();
  if (AREA.id === 'hall') {
    for (const q of G.hall.pickups) out.push({ near: p => nearPt(p, q.x, q.y + 2, 14), label: () => 'PICK UP THE ' + ITEMS[q.type].name, act: () => pickUp(q) });
    for (const n of G.hall.npcs) {
      if (n.kind === 'seller') out.push({ near: p => nearPt(p, n.x, n.y, 20), label: () => 'SHOP WITH ' + n.name, act: () => openShop(n) });
      if (n.kind === 'trader') out.push({ near: p => nearPt(p, n.x, n.y, 20), label: () => 'TRADE WITH ' + n.name, act: () => openTrade(n) });
    }
  }
  return out;
}
function findInteract() {
  let best = null, bd = Infinity;
  for (const it of interactables()) {
    const d = it.near(G.p);
    if (d < bd) { const label = it.label(); if (label) { bd = d; best = { it, label }; } }
  }
  return best;
}

// ---------------- Render ----------------
function renderWorld() {
  const p = G.p;
  G.cam.x = AREA.id === 'hall' ? clamp(p.x - W / 2, 0, HALL_W - W) : 0;
  const sx = G.shake > 0 ? Math.round((Math.random() - 0.5) * 4) : 0;
  const cx = Math.round(G.cam.x) - sx;
  ctx.save();
  ctx.translate(-cx, 0);
  AREA.bg(cx);
  if (AREA.id === 'hall') for (const q of G.hall.pickups) if (q.x > cx - 20 && q.x < cx + W + 20) drawPickup(q);
  const list = AREA.props.slice();
  for (const n of AREA.npcs) list.push({ y: n.y, draw: () => drawNpc(n) });
  list.push({ y: G.petObj.y - 0.5, draw: () => drawPet(G.pet, G.petObj.x, G.petObj.y, G.petObj.dir, G.petObj.moving) });
  list.push({ y: p.y, draw: drawPlayer });
  list.sort((a, b) => a.y - b.y);
  for (const d of list) d.draw();
  for (const n of AREA.npcs) drawNpcBubble(n);
  for (const f of G.floats) {
    ctx.globalAlpha = Math.min(1, f.t * 2);
    txt(f.text, f.x, f.y, f.color, { align: 'center', outline: '#ffffff' });
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  renderHUD();
  if (!G.modals.length) renderPrompt();
  else G.promptRect = null;
}

function drawPlayer() {
  const p = G.p;
  if (p.inv > 0 && Math.floor(G.t * 12) % 2) return;
  drawPerson(SPR.chars[G.char][p.dir][p.frame], p.x, p.y, p.sit ? 2 : 0);
}

function drawNpc(n) {
  const spr = n.spr || n.look[n.dir][n.frame];
  drawPerson(spr, n.x, n.y);
}
function drawNpcBubble(n) {
  const spr = n.spr || n.look.down.S;
  const top = n.y - spr.height;
  if (n.sayT > 0 && n.say) { drawSpeech(n.x, top, n.say, 20); return; }
  if (n.kind === 'seller') drawBubble(n.x, top, '$');
  else if (n.kind === 'trader') drawBubble(n.x, top, 'trade');
  else if (n.kind === 'bully') drawBubble(n.x, top, 'fight');
}

function drawPickup(q) {
  const bob = Math.round(Math.sin(q.t * 3) * 1.5);
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; pixelEllipse(ctx, q.x, q.y + 2, 4, 1); ctx.globalAlpha = 1;
  drawIcon(q.type, q.x - 4, q.y - 8 + bob);
  if (Math.floor(q.t * 2) % 3 === 0) drawStar(q.x + 5, q.y - 9 + bob);
}

function renderHUD() {
  ctx.fillStyle = 'rgba(14,20,50,0.82)'; ctx.fillRect(0, 0, W, 12);
  drawIcon('coin', 3, 2); txt('$' + G.money, 13, 3, '#ffe36b');
  drawIcon('pencil', 46, 2); txt(have('pencil'), 56, 3, '#ffffff');
  drawIcon('paper', 72, 2); txt(have('paper'), 82, 3, '#ffffff');
  drawIcon('book', 100, 2); txt('CLASSES ' + gradedCount() + '/8', 111, 3, '#9fe0ff');
  if (G.tray) drawIcon('tray', 178, 3);
  const name = AREA.id === 'hall' ? 'HALLWAY' : ROOM_BY_ID[AREA.id].sign;
  txt(name, 248, 3, '#c8d0f0', { align: 'center' });
  txt('DAY ' + G.day, W - 4, 3, '#ffffff', { align: 'right' });
}

function renderPrompt() {
  G.promptRect = null;
  if (!G.near) return;
  const label = KEY('SPACE: ', 'A: ') + G.near.label;
  const w = Font.width(label) + 12, x = Math.round((W - w) / 2), y = H - 15;
  ctx.fillStyle = INK; ctx.fillRect(x - 1, y - 1, w + 2, 13);
  ctx.fillStyle = MARK; ctx.fillRect(x, y, w, 11);
  txt(label, x + 6, y + 2, INK);
  G.promptRect = [x, y, w, 11];
}

// ---------------- Drawing: hallway ----------------
const POSTERS = [['READ!', '#e05050'], ['KIND', '#3fb26a'], ['SMILE', '#f0a030'], ['ROAR!', '#5a7ae0'], ['WOW!', '#f070a0'], ['ART', '#8a6ad8'], ['SHARE', '#30b0c8'], ['LEARN', '#e05050'], ['FUN!', '#3fb26a']];

function drawHallBG(cx) {
  const x0 = cx, x1 = cx + W;
  ctx.fillStyle = '#efe2c0'; ctx.fillRect(x0, 0, W, 64);
  ctx.fillStyle = '#d8c89c'; ctx.fillRect(x0, 0, W, 5);
  ctx.fillStyle = '#c4b088'; ctx.fillRect(x0, 5, W, 1);
  // ceiling lights
  for (let lx = Math.floor(x0 / 80) * 80 + 40; lx < x1 + 40; lx += 80) { ctx.fillStyle = '#fffbe0'; ctx.fillRect(lx - 10, 1, 20, 3); }
  // lockers
  for (let lx = Math.floor(x0 / 12) * 12; lx < x1; lx += 12) {
    if (lx < 52 || lx > HALL_W - 24 || ROOMS.some(r => Math.abs(lx + 6 - r.x) < 26)) continue;
    drawLocker(lx, 26, (lx / 12) | 0);
  }
  ctx.fillStyle = '#8a9ad0'; ctx.fillRect(x0, 62, W, 2);
  // floor
  for (let tx = Math.floor(x0 / 16) * 16; tx < x1; tx += 16) {
    for (let ty = 64; ty < 166; ty += 16) {
      const alt = ((tx / 16) + (ty - 64) / 16) % 2 === 0;
      ctx.fillStyle = alt ? '#f2eee2' : '#dfe4ea';
      ctx.fillRect(tx, ty, 16, Math.min(16, 166 - ty));
      ctx.fillStyle = alt ? '#e2dccb' : '#cfd5de';
      for (let k = 0; k < 3; k++) {
        const hx = hash2(tx + k * 7, ty), hy = hash2(ty + k * 3, tx);
        ctx.fillRect(tx + Math.floor(hx * 15), ty + Math.floor(hy * Math.min(15, 165 - ty)), 1, 1);
      }
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x0, 64, W, 3);
  // bottom wall
  ctx.fillStyle = '#7a8fc8'; ctx.fillRect(x0, 166, W, 14);
  ctx.fillStyle = '#5a6ea8'; ctx.fillRect(x0, 166, W, 2);
  ctx.fillStyle = '#9aaee0'; for (let bx = Math.floor(x0 / 40) * 40; bx < x1; bx += 40) ctx.fillRect(bx, 170, 1, 10);
  // posters between doors
  for (let i = 0; i < ROOMS.length - 1; i++) {
    const px = ROOMS[i].x + 50;
    if (px < x0 - 30 || px > x1 + 30) continue;
    const [label, col] = POSTERS[i % POSTERS.length];
    ctx.fillStyle = '#ffffff'; ctx.fillRect(px - 16, 30, 32, 14);
    ctx.fillStyle = col; ctx.fillRect(px - 15, 31, 30, 12);
    txt(label, px, 34, '#ffffff', { align: 'center' });
    ctx.fillStyle = '#d23c3c'; ctx.fillRect(px - 1, 29, 2, 2);
  }
  for (const r of ROOMS) if (r.x > x0 - 50 && r.x < x1 + 50) drawDoor(r);
  if (x0 < 60) drawFrontDoors();
  // water fountain and trash can
  if (x0 < 1060 && x1 > 1040) drawFountain(1056, 52);
}

function drawLocker(x, y, i) {
  const col = i % 2 ? '#4a7ac8' : '#4472c0';
  ctx.fillStyle = '#2a4a8a'; ctx.fillRect(x, y, 12, 36);
  ctx.fillStyle = col; ctx.fillRect(x + 1, y + 1, 10, 34);
  ctx.fillStyle = '#6a9ae0'; ctx.fillRect(x + 1, y + 1, 10, 1);
  ctx.fillStyle = '#2a4a8a';
  for (let k = 0; k < 3; k++) ctx.fillRect(x + 3, y + 4 + k * 2, 6, 1);
  ctx.fillRect(x + 3, y + 26, 6, 1);
  ctx.fillStyle = '#c8d0e0'; ctx.fillRect(x + 8, y + 16, 2, 4);
}

function drawDoor(r) {
  const x = r.x, outside = r.id === 'recess';
  ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x - 14, 26, 28, 38);
  ctx.fillStyle = outside ? '#3a8a5a' : '#b07a40'; ctx.fillRect(x - 12, 28, 24, 36);
  if (outside) {
    ctx.fillStyle = '#a8e0ff'; ctx.fillRect(x - 10, 30, 9, 30); ctx.fillRect(x + 1, 30, 9, 30);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 9, 31, 2, 6); ctx.fillRect(x + 2, 31, 2, 6);
    ctx.fillStyle = '#5ab85a'; ctx.fillRect(x - 10, 52, 9, 8); ctx.fillRect(x + 1, 52, 9, 8);
  } else {
    ctx.fillStyle = '#c88e50'; ctx.fillRect(x - 12, 28, 24, 1);
    ctx.fillStyle = '#a8e0ff'; ctx.fillRect(x - 6, 32, 12, 10);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 5, 33, 3, 3);
    ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x - 12, 46, 24, 1);
    ctx.fillStyle = '#f2d060'; ctx.fillRect(x + 7, 46, 2, 3);
  }
  // sign
  const w = Font.width(r.sign) + 8;
  ctx.fillStyle = '#1a2450'; ctx.fillRect(x - w / 2 - 1, 13, w + 2, 12);
  ctx.fillStyle = NAVY; ctx.fillRect(x - w / 2, 14, w, 10);
  txt(r.sign, x, 16, '#ffffff', { align: 'center' });
  // status badge
  const c = G.classes[r.id];
  const bx = x + 15, by = 30;
  if (c) {
    if (c.status === 'graded') {
      ctx.fillStyle = INK; ctx.fillRect(bx - 1, by - 1, 12, 13);
      ctx.fillStyle = PAPER; ctx.fillRect(bx, by, 10, 11);
      txt(c.grade, bx + 3, by + 2, REDPEN);
    } else if (c.status === 'assigned') drawIcon('pencil', bx + 1, by + 1);
    else if (c.status === 'written' && blink(1.5)) drawIcon('paper', bx + 1, by + 1);
  } else if ((r.id === 'lunch' && G.lunchDone) || (r.id === 'recess' && G.recessDone)) drawIcon('check', bx + 2, by + 2);
}

function drawFrontDoors() {
  ctx.fillStyle = '#4a4a5a'; ctx.fillRect(16, 24, 30, 40);
  ctx.fillStyle = '#a8e0ff'; ctx.fillRect(18, 26, 12, 38); ctx.fillRect(32, 26, 12, 38);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(19, 27, 3, 10); ctx.fillRect(33, 27, 3, 10);
  ctx.fillStyle = '#c8c8d0'; ctx.fillRect(27, 44, 2, 6); ctx.fillRect(33, 44, 2, 6);
  ctx.fillStyle = '#d23c3c'; ctx.fillRect(20, 14, 22, 10);
  txt('EXIT', 31, 16, '#ffffff', { align: 'center' });
}

function drawFountain(x, y) {
  ctx.fillStyle = '#9aa8b8'; ctx.fillRect(x - 8, y - 10, 16, 6);
  ctx.fillStyle = '#c8d4e0'; ctx.fillRect(x - 7, y - 10, 14, 2);
  ctx.fillStyle = '#7a8898'; ctx.fillRect(x - 2, y - 4, 4, 10);
}

// ---------------- Drawing: rooms ----------------
const ROOM_STYLE = {
  math: { wall: '#bfe0c8', floor: ['#f4efe0', '#e6dfca'] },
  reading: { wall: '#f2d7b0', floor: ['#f4efe0', '#e8dcc4'] },
  science: { wall: '#c8dcf0', floor: ['#eef2f4', '#dde4ea'] },
  library: { wall: '#d8c8a8', floor: 'carpet' },
  coding: { wall: '#cfd0ee', floor: ['#eceaf4', '#dcdae8'] },
  music: { wall: '#f0c8d8', floor: ['#f6eee8', '#eadfd6'] },
  art: { wall: '#fff0b8', floor: ['#f4efe0', '#e6dfca'] },
  pe: { wall: '#d0d8e0', floor: 'wood' },
  lunch: { wall: '#f8e0c0', floor: ['#ffffff', '#f0c8c8'] },
};

function drawRoomBG(id) {
  if (id === 'recess') { drawPlaygroundBG(); return; }
  const st = ROOM_STYLE[id];
  ctx.fillStyle = st.wall; ctx.fillRect(0, 0, W, 56);
  ctx.fillStyle = shade(st.wall, -0.12); ctx.fillRect(0, 0, W, 4);
  ctx.fillStyle = shade(st.wall, -0.3); ctx.fillRect(0, 52, W, 4);
  // floor
  if (st.floor === 'wood') {
    for (let y = 56; y < 172; y += 6) {
      ctx.fillStyle = (y / 6) % 2 ? '#e0b070' : '#d8a864'; ctx.fillRect(0, y, W, 6);
      ctx.fillStyle = '#c09050';
      for (let x = (y * 7) % 48; x < W; x += 48) ctx.fillRect(x, y, 1, 6);
    }
    ctx.fillStyle = '#d23c3c'; ctx.fillRect(160, 56, 1, 116);
    ctx.fillStyle = '#d23c3c';
    for (let a = 0; a < Math.PI * 2; a += 0.05) ctx.fillRect(Math.round(160 + Math.cos(a) * 24), Math.round(114 + Math.sin(a) * 16), 1, 1);
    ctx.fillStyle = '#3a5ad0'; ctx.fillRect(12, 160, 296, 1); ctx.fillRect(12, 66, 296, 1);
  } else if (st.floor === 'carpet') {
    ctx.fillStyle = '#7a4a6a'; ctx.fillRect(0, 56, W, 116);
    ctx.fillStyle = '#8a5a7a';
    for (let y = 58; y < 172; y += 4) for (let x = (y % 8); x < W; x += 8) ctx.fillRect(x, y, 2, 1);
    ctx.fillStyle = '#e8b84a'; ctx.fillRect(130, 96, 60, 30);
    ctx.fillStyle = '#d04a4a'; ctx.fillRect(132, 98, 56, 26);
    ctx.fillStyle = '#4a8ad0'; ctx.fillRect(140, 104, 40, 14);
  } else {
    for (let ty = 56; ty < 172; ty += 12) for (let tx = 0; tx < W; tx += 12) {
      ctx.fillStyle = ((tx + ty - 56) / 12) % 2 ? st.floor[0] : st.floor[1];
      ctx.fillRect(tx, ty, 12, Math.min(12, 172 - ty));
    }
  }
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, 56, W, 2);
  // bottom wall with door gap
  ctx.fillStyle = shade(st.wall, -0.4); ctx.fillRect(0, 172, 146, 8); ctx.fillRect(174, 172, 146, 8);
  ctx.fillStyle = '#7a5a3a'; ctx.fillRect(146, 172, 28, 8);
  ctx.fillStyle = '#5a7a4a'; ctx.fillRect(150, 174, 20, 6);
  decorRoom(id);
}

function drawWindow(x, y, w = 36, h = 26) {
  ctx.fillStyle = '#f4f4f4'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#9ad8ff'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#d0f0ff'; ctx.fillRect(x + 2, y + 2, 6, 6);
  ctx.fillStyle = '#5ab85a'; ctx.fillRect(x, y + h - 6, w, 6);
  ctx.fillStyle = '#f4f4f4'; ctx.fillRect(x + w / 2 - 1, y, 2, h); ctx.fillRect(x, y + h / 2 - 1, w, 2);
}

function drawBoard(id, green) {
  const x = 96, y = 8, w = 128, h = 36;
  ctx.fillStyle = '#8a6a4a'; ctx.fillRect(x - 3, y - 3, w + 6, h + 7);
  ctx.fillStyle = green ? '#2f5a3a' : '#f8f8f8'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#b0b0b0'; ctx.fillRect(x + 4, y + h + 1, 30, 2);
  const ink = green ? '#f0f0e0' : '#2a4ab0';
  switch (id) {
    case 'math':
      txt(charDef().grade >= 4 ? '7 X 8 = 56' : '5 + 3 = 8', x + w / 2, y + 7, ink, { align: 'center' });
      txt(charDef().grade >= 4 ? '56 / 8 = 7' : '9 - 4 = 5', x + w / 2, y + 20, REDPEN, { align: 'center' });
      break;
    case 'reading':
      txt('ONCE UPON', x + w / 2, y + 7, ink, { align: 'center' });
      txt('A TIME...', x + w / 2, y + 20, REDPEN, { align: 'center' });
      break;
    case 'science':
      ctx.fillStyle = '#f0a030'; pixelEllipse(ctx, x + 30, y + 18, 8, 8);
      ctx.fillStyle = '#c87818';
      for (let a = 0; a < 6.3; a += 0.1) ctx.fillRect(Math.round(x + 30 + Math.cos(a) * 14), Math.round(y + 18 + Math.sin(a) * 4), 1, 1);
      txt('H2O', x + 70, y + 8, ink); txt('CO2', x + 92, y + 22, '#3fb26a');
      break;
    case 'coding':
      txt('IF HUNGRY:', x + 8, y + 5, ink); txt('  EAT()', x + 8, y + 15, '#3fb26a'); txt('REPEAT 3', x + 8, y + 25, REDPEN);
      break;
    case 'music':
      ctx.fillStyle = '#2a2a2a';
      for (let k = 0; k < 5; k++) ctx.fillRect(x + 8, y + 8 + k * 5, w - 16, 1);
      for (let k = 0; k < 6; k++) { const nx = x + 20 + k * 17, ny = y + 10 + ((k * 7) % 4) * 5; pixelEllipse(ctx, nx, ny + 4, 2, 2); ctx.fillRect(nx + 2, ny - 4, 1, 8); }
      break;
    case 'art': {
      const cols = ['#e05050', '#f0a030', '#f2e040', '#3fb26a', '#4aa8f0', '#8a6ad8'];
      cols.forEach((c, i) => { ctx.fillStyle = c; for (let a = Math.PI; a < Math.PI * 2; a += 0.03) ctx.fillRect(Math.round(x + 64 + Math.cos(a) * (30 - i * 3)), Math.round(y + 32 + Math.sin(a) * (24 - i * 3)), 2, 2); });
      ctx.fillStyle = '#f2c838'; pixelEllipse(ctx, x + 108, y + 9, 5, 5);
      break;
    }
  }
}

function drawShelfRow(x, y, w, seed) {
  ctx.fillStyle = '#6a4424'; ctx.fillRect(x, y, w, 16);
  ctx.fillStyle = '#4a2e16'; ctx.fillRect(x, y + 14, w, 2);
  const cols = ['#d84a4a', '#4a7ad8', '#3fb26a', '#f0a030', '#8a6ad8', '#f070a0', '#30b0c8', '#e8e0c0'];
  let bx = x + 1;
  let k = seed;
  while (bx < x + w - 2) {
    const bw = 2 + Math.floor(hash2(k, seed) * 3), bh = 9 + Math.floor(hash2(seed, k) * 4);
    ctx.fillStyle = cols[Math.floor(hash2(k * 3, 7) * cols.length)];
    ctx.fillRect(bx, y + 14 - bh, Math.min(bw, x + w - 1 - bx), bh);
    bx += bw + 1; k++;
  }
}
function drawSideShelf(x, y, h) {
  ctx.fillStyle = '#4a2e16'; ctx.fillRect(x, y - 6, 24, h + 6);
  for (let k = 0; k < Math.floor((h + 6) / 16); k++) drawShelfRow(x + 2, y - 4 + k * 16, 20, 50 + k * 9);
}

function decorRoom(id) {
  switch (id) {
    case 'math':
      drawWindow(20, 12); drawBoard(id);
      ctx.fillStyle = '#e05050'; for (let i = 0; i < 8; i++) ctx.fillRect(250 - i, 18 + i * 2, i * 2 + 1, 2);
      ctx.fillStyle = '#4a7ad8'; pixelEllipse(ctx, 276, 26, 7, 7);
      ctx.fillStyle = '#3fb26a'; ctx.fillRect(290, 20, 12, 12);
      drawClock(262, 44);
      break;
    case 'reading':
      drawWindow(250, 12); drawBoard(id);
      ctx.fillStyle = '#4a2e16'; ctx.fillRect(16, 6, 56, 44);
      drawShelfRow(18, 8, 52, 3); drawShelfRow(18, 24, 52, 11); drawShelfRow(18, 40 - 6, 52, 19);
      break;
    case 'science':
      drawWindow(250, 12); drawBoard(id, true);
      ctx.fillStyle = '#1a2040'; ctx.fillRect(20, 10, 56, 32);
      [['#f0a030', 26, 26, 4], ['#4aa8f0', 38, 20, 3], ['#e05050', 48, 30, 2], ['#c8a060', 62, 22, 5]].forEach(([c, px, py, r]) => { ctx.fillStyle = c; pixelEllipse(ctx, px, py, r, r); });
      ctx.fillStyle = '#ffffff'; for (let i = 0; i < 10; i++) ctx.fillRect(21 + Math.floor(hash2(i, 3) * 54), 11 + Math.floor(hash2(3, i) * 30), 1, 1);
      break;
    case 'library':
      ctx.fillStyle = '#4a2e16'; ctx.fillRect(0, 4, W, 50);
      for (let k = 0; k < 3; k++) { drawShelfRow(4, 6 + k * 16, 120, k * 17 + 1); drawShelfRow(196, 6 + k * 16, 120, k * 13 + 40); }
      ctx.fillStyle = '#f8f0d8'; ctx.fillRect(132, 10, 56, 24);
      txt('SHHH...', 160, 14, INK, { align: 'center' }); txt('READ!', 160, 24, REDPEN, { align: 'center' });
      break;
    case 'coding':
      drawWindow(20, 12); drawBoard(id, true);
      ctx.fillStyle = '#2a2a3a'; ctx.fillRect(252, 10, 50, 30);
      ctx.fillStyle = '#3fe07a'; txt('HELLO', 277, 15, '#3fe07a', { align: 'center' }); txt('WORLD', 277, 26, '#3fe07a', { align: 'center' });
      break;
    case 'music':
      drawWindow(250, 12); drawBoard(id);
      ctx.fillStyle = '#8a6ad8'; ctx.fillRect(22, 12, 40, 28);
      txt('LA LA', 42, 22, '#ffffff', { align: 'center' });
      break;
    case 'art':
      drawWindow(250, 12); drawBoard(id);
      [['#e05050', 40, 120], ['#4aa8f0', 120, 160], ['#f2c838', 200, 128], ['#3fb26a', 290, 150], ['#8a6ad8', 100, 80]].forEach(([c, px, py]) => {
        ctx.fillStyle = c; pixelEllipse(ctx, px, py, 3, 2); ctx.fillRect(px + 4, py + 1, 1, 1); ctx.fillRect(px - 5, py - 1, 1, 1);
      });
      ctx.fillStyle = '#ffffff'; ctx.fillRect(20, 12, 44, 30);
      ctx.fillStyle = '#4aa8f0'; ctx.fillRect(22, 14, 40, 16);
      ctx.fillStyle = '#3fb26a'; ctx.fillRect(22, 30, 40, 10);
      ctx.fillStyle = '#f2c838'; pixelEllipse(ctx, 52, 20, 3, 3);
      break;
    case 'pe':
      drawHoop(50); drawHoop(270);
      ctx.fillStyle = '#d23c3c'; ctx.fillRect(98, 12, 124, 18);
      txt('GO WILDCATS!', 160, 18, '#ffffff', { align: 'center' });
      break;
    case 'lunch':
      ctx.fillStyle = '#2a3a2a'; ctx.fillRect(196, 14, 96, 24);
      txt('TODAY:', 244, 17, '#f2e040', { align: 'center' });
      txt(G.lunchMenu, 244, 28, '#ffffff', { align: 'center' });
      drawWindow(20, 14, 30, 22); drawWindow(70, 14, 30, 22);
      drawPerson(SPR.teachers.lunch, 160, 51);
      drawCounter();
      break;
  }
}

function drawClock(x, y) {
  ctx.fillStyle = '#2a2a2a'; pixelEllipse(ctx, x, y - 10, 6, 6);
  ctx.fillStyle = '#ffffff'; pixelEllipse(ctx, x, y - 10, 5, 5);
  ctx.fillStyle = '#2a2a2a'; ctx.fillRect(x, y - 14, 1, 4); ctx.fillRect(x, y - 10, 3, 1);
}

function drawHoop(x) {
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 14, 8, 28, 20);
  ctx.fillStyle = '#d23c3c'; ctx.fillRect(x - 14, 8, 28, 1); ctx.fillRect(x - 14, 27, 28, 1); ctx.fillRect(x - 14, 8, 1, 20); ctx.fillRect(x + 13, 8, 1, 20);
  ctx.fillRect(x - 6, 18, 12, 6);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 5, 19, 10, 4);
  ctx.fillStyle = '#f08a30'; ctx.fillRect(x - 7, 28, 14, 2);
  ctx.fillStyle = '#e8e8e8'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 6 + i * 4, 30, 1, 8);
}

function drawCounter() {
  ctx.fillStyle = '#8a98a8'; ctx.fillRect(40, 50, 240, 22);
  ctx.fillStyle = '#c8d4e0'; ctx.fillRect(40, 50, 240, 6);
  ctx.fillStyle = '#6a7888'; ctx.fillRect(40, 70, 240, 2);
  const foods = ['#e05a3a', '#f2d060', '#7ac050', '#c8783a', '#f8f0d0'];
  for (let i = 0; i < 6; i++) {
    const fx = 56 + i * 38;
    if (Math.abs(fx + 12 - 160) < 14) continue;
    ctx.fillStyle = '#5a6878'; ctx.fillRect(fx, 51, 24, 4);
    ctx.fillStyle = foods[i % foods.length]; ctx.fillRect(fx + 1, 51, 22, 3);
  }
  for (let i = 0; i < 4; i++) { ctx.fillStyle = '#a8b8c8'; ctx.fillRect(250 + (i % 2), 62 - i * 2, 22, 2); }
}

function drawTable(x, y, w, style) {
  x = Math.round(x - w / 2);
  const top = style === 'lunch' ? '#c8d4e0' : style === 'art' ? '#e8dcc0' : '#c89058';
  const edge = style === 'lunch' ? '#8a98a8' : style === 'art' ? '#b8a888' : '#9a6a3a';
  ctx.fillStyle = edge; ctx.fillRect(x, y - 9, w, 11);
  ctx.fillStyle = top; ctx.fillRect(x, y - 9, w, 8);
  ctx.fillStyle = shade(top, 0.25); ctx.fillRect(x + 1, y - 9, w - 2, 1);
  ctx.fillStyle = '#4a3a2a'; ctx.fillRect(x + 1, y + 2, 2, 3); ctx.fillRect(x + w - 3, y + 2, 2, 3);
  if (style === 'pc') {
    for (const dx of [w / 4, w * 3 / 4]) {
      const mx = Math.round(x + dx);
      ctx.fillStyle = '#2a2a3a'; ctx.fillRect(mx - 5, y - 15, 10, 8);
      ctx.fillStyle = '#4ad0f0'; ctx.fillRect(mx - 4, y - 14, 8, 5);
      ctx.fillStyle = '#2a2a3a'; ctx.fillRect(mx - 1, y - 7, 2, 2);
    }
  }
  if (style === 'art') {
    ctx.fillStyle = '#e05050'; ctx.fillRect(x + 4, y - 6, 2, 2);
    ctx.fillStyle = '#4aa8f0'; ctx.fillRect(x + w - 8, y - 5, 3, 2);
  }
  if (style === 'lunch') {
    for (let k = 0; k < 3; k++) {
      const tx = x + 8 + k * 26;
      ctx.fillStyle = '#e8e0d0'; ctx.fillRect(tx, y - 8, 10, 5);
      ctx.fillStyle = ['#e05a3a', '#f2d060', '#7ac050'][k]; ctx.fillRect(tx + 1, y - 7, 4, 3);
    }
  }
}
function drawChair(x, y, style) {
  ctx.fillStyle = style === 'lunch' ? '#5a7aa8' : '#3a6ab0';
  ctx.fillRect(x - 4, y - 4, 8, 3);
  ctx.fillStyle = '#2a3a5a'; ctx.fillRect(x - 4, y - 1, 1, 2); ctx.fillRect(x + 3, y - 1, 1, 2);
}

function drawDesk(x, y, id) {
  ctx.fillStyle = '#7a4a26'; ctx.fillRect(x, y, 46, 14);
  ctx.fillStyle = '#a06a3a'; ctx.fillRect(x, y, 46, 9);
  ctx.fillStyle = '#c08a50'; ctx.fillRect(x + 1, y, 44, 1);
  ctx.fillStyle = '#e04040'; pixelEllipse(ctx, x + 8, y + 3, 2, 2);
  ctx.fillStyle = '#3fb26a'; ctx.fillRect(x + 8, y, 1, 1);
  ctx.fillStyle = '#f8f8f0'; ctx.fillRect(x + 18, y + 2, 10, 6);
  ctx.fillStyle = '#c4d8ee'; ctx.fillRect(x + 19, y + 4, 8, 1);
  if (id === 'science') {
    ctx.fillStyle = '#7ad0f0'; ctx.fillRect(x + 34, y - 4, 4, 7);
    ctx.fillStyle = '#7ae07a'; ctx.fillRect(x + 39, y - 2, 4, 5);
  } else if (id === 'coding') {
    ctx.fillStyle = '#2a2a3a'; ctx.fillRect(x + 32, y - 4, 10, 8);
    ctx.fillStyle = '#4ad0f0'; ctx.fillRect(x + 33, y - 3, 8, 5);
  } else {
    ctx.fillStyle = '#d84a4a'; ctx.fillRect(x + 34, y + 1, 8, 3);
    ctx.fillStyle = '#4a7ad8'; ctx.fillRect(x + 34, y + 4, 8, 3);
  }
}

function drawPiano(x, y) {
  ctx.fillStyle = '#1a1a22'; ctx.fillRect(x, y, 36, 20);
  ctx.fillStyle = '#2a2a34'; ctx.fillRect(x + 1, y + 1, 34, 8);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 2, y + 10, 32, 6);
  ctx.fillStyle = '#1a1a22'; for (let k = 0; k < 8; k++) ctx.fillRect(x + 3 + k * 4, y + 10, 1, 6);
  for (let k = 0; k < 7; k++) if (k !== 2 && k !== 6) ctx.fillRect(x + 5 + k * 4, y + 10, 2, 3);
}

function drawEasel(x, y, i) {
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(x + 2, y + 2, 1, 14); ctx.fillRect(x + 11, y + 2, 1, 14); ctx.fillRect(x + 6, y, 2, 16);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 14, 11);
  ctx.fillStyle = i ? '#f070a0' : '#4aa8f0'; pixelEllipse(ctx, x + 7, y + 5, 3, 3);
  ctx.fillStyle = '#3fb26a'; ctx.fillRect(x + 1, y + 8, 12, 2);
}

function drawPlant(x, y) {
  ctx.fillStyle = '#c86a3a'; ctx.fillRect(x - 5, y - 6, 10, 7);
  ctx.fillStyle = '#3fb26a'; pixelEllipse(ctx, x, y - 12, 7, 6);
  ctx.fillStyle = '#5ad05a'; pixelEllipse(ctx, x - 2, y - 14, 3, 3);
}

function drawBall(x, y, col) {
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; pixelEllipse(ctx, x, y + 1, 4, 1); ctx.globalAlpha = 1;
  ctx.fillStyle = col; pixelEllipse(ctx, x, y - 3, 4, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(x - 4, y - 3, 8, 1); ctx.fillRect(x, y - 7, 1, 8);
}

// ---------------- Drawing: playground ----------------
function drawPlaygroundBG() {
  ctx.fillStyle = '#8ad0ff'; ctx.fillRect(0, 0, W, 24);
  ctx.fillStyle = '#ffffff'; pixelEllipse(ctx, 60, 10, 14, 4); pixelEllipse(ctx, 230, 8, 18, 4);
  ctx.fillStyle = '#3d8c3c'; for (let x = 0; x < W; x += 14) pixelEllipse(ctx, x + 7, 24, 10, 8);
  ctx.fillStyle = '#6ac25a'; ctx.fillRect(0, 30, W, 142);
  ctx.fillStyle = '#5ab04a';
  for (let i = 0; i < 260; i++) ctx.fillRect(Math.floor(hash2(i, 1) * W), 32 + Math.floor(hash2(1, i) * 138), 1, 2);
  // fence
  ctx.fillStyle = '#a0a8b0'; ctx.fillRect(0, 28, W, 1); ctx.fillRect(0, 40, W, 1);
  for (let x = 0; x < W; x += 4) { ctx.fillRect(x, 28, 1, 13); }
  ctx.fillStyle = '#8a929a'; for (let x = 0; x < W; x += 40) ctx.fillRect(x, 26, 2, 16);
  // sandbox
  ctx.fillStyle = '#a07040'; ctx.fillRect(132, 118, 56, 30);
  ctx.fillStyle = '#f2d890'; ctx.fillRect(134, 120, 52, 26);
  ctx.fillStyle = '#e0c070'; for (let i = 0; i < 30; i++) ctx.fillRect(134 + Math.floor(hash2(i, 9) * 52), 120 + Math.floor(hash2(9, i) * 26), 1, 1);
  ctx.fillStyle = '#e05050'; ctx.fillRect(170, 128, 6, 5); ctx.fillStyle = '#4aa8f0'; ctx.fillRect(142, 136, 3, 6);
  // hopscotch
  ctx.fillStyle = '#ffffff';
  for (let k = 0; k < 4; k++) { const hx = 60 + k * 0, hy = 152 - k * 10; ctx.fillRect(hx, hy, 10, 1); ctx.fillRect(hx, hy + 9, 10, 1); ctx.fillRect(hx, hy, 1, 10); ctx.fillRect(hx + 9, hy, 1, 10); }
  // school wall at the bottom
  ctx.fillStyle = '#b8483a'; ctx.fillRect(0, 172, 146, 8); ctx.fillRect(174, 172, 146, 8);
  ctx.fillStyle = '#9a3a2e'; for (let x = 0; x < W; x += 8) ctx.fillRect(x, 175, 1, 3);
  ctx.fillStyle = '#5a3a1a'; ctx.fillRect(146, 172, 28, 8);
  ctx.fillStyle = '#a8e0ff'; ctx.fillRect(150, 174, 20, 6);
}

function drawSwings(x, y) {
  ctx.fillStyle = '#d23c3c'; ctx.fillRect(x - 2, y, 4, 32); ctx.fillRect(x + 54, y, 4, 32); ctx.fillRect(x - 2, y, 60, 3);
  for (let k = 0; k < 2; k++) {
    const sx = x + 14 + k * 26 + Math.round(Math.sin(G.t * 2 + k * 2) * 2);
    ctx.fillStyle = '#5a5a5a'; ctx.fillRect(x + 14 + k * 26, y + 3, 1, 20); ctx.fillRect(x + 20 + k * 26, y + 3, 1, 20);
    ctx.fillStyle = '#3a3a3a'; ctx.fillRect(sx - 1, y + 23, 10, 2);
  }
}

function drawSlide(x, y) {
  ctx.fillStyle = '#4a7ad8'; ctx.fillRect(x, y + 10, 3, 26); ctx.fillRect(x + 9, y + 10, 3, 26);
  ctx.fillStyle = '#6a9ae0'; for (let k = 0; k < 6; k++) ctx.fillRect(x, y + 13 + k * 4, 12, 1);
  ctx.fillStyle = '#f2c838';
  for (let k = 0; k < 24; k++) ctx.fillRect(x + 12 + k, y + 10 + Math.round(k * 1.05), 3, 4);
  ctx.fillStyle = '#e0a020'; ctx.fillRect(x, y + 8, 14, 3);
}
