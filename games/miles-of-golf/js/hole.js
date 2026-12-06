'use strict';
// Golf hole levels: walk around, fix divots and pitch marks, dig for treasure.

function holeBlocked(h, x, y) {
  const solid = (px, py) => {
    if (px < 8 || py < 20 || px > h.MW - 8 || py > h.MH - 4) return true;
    for (const tr of h.trees) {
      const dx = tr.x - px, dy = (tr.y - py) * 1.5;
      if (dx * dx + dy * dy < 25) return true;
    }
    for (const r of h.rocks) {
      const dx = r.x - px, dy = (r.y - 2 - py) * 1.6;
      if (dx * dx + dy * dy < 36) return true;
    }
    return false;
  };
  return solid(x - 3, y) || solid(x + 3, y) || solid(x, y - 2) || solid(x, y + 1);
}

function findTarget() {
  const p = G.p, v = DIRV[p.dir];
  const fx = p.x + v[0] * 6, fy = p.y + v[1] * 5 - 1;
  let best = null, bd = 14;
  for (const t of G.hole.tasks) {
    if (t.done || t.claimed) continue;
    const d = dist(fx, fy, t.x, t.y);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}

function taskLabel(t) { return t.type === 'divot' ? 'FIX DIVOT' : t.type === 'pitch' ? 'FIX PITCH MARK' : 'DIG'; }

function startAction(tg) {
  const p = G.p;
  const base = tg.type === 'earth' ? 0.9 : tg.type === 'divot' ? 1.0 : 0.7;
  p.action = { target: tg, t: 0, dur: base * DIG_MUL[G.upg.shovel], pt: 0 };
  const dx = tg.x - p.x, dy = tg.y - p.y;
  if (Math.abs(dx) > Math.abs(dy)) p.dir = dx > 0 ? 'right' : 'left';
  else p.dir = dy > 0 ? 'down' : 'up';
  Sound.play(tg.type === 'earth' ? 'dig' : 'scrub');
}

function burst(tg, n) {
  const cols = tg.type === 'earth' ? ['#8a5d36', '#5a3b22', '#b07c4a']
    : tg.type === 'divot' ? ['#d8c48a', '#6dbf4e', '#b8a060'] : ['#86d860', '#5a9a40'];
  for (let i = 0; i < n; i++) {
    G.parts.push({
      x: tg.x + (Math.random() - 0.5) * 6, y: tg.y - 1,
      vx: (Math.random() - 0.5) * 50, vy: -30 - Math.random() * 40, g: 160,
      life: 0.4 + Math.random() * 0.3, col: cols[(Math.random() * cols.length) | 0],
    });
  }
}

function checkRepairs() {
  const h = G.hole;
  if (!h.repairsDone && !h.tasks.some(t => t.type !== 'earth' && !t.done)) {
    h.repairsDone = true;
    setTimeout(() => { toast('ALL REPAIRS DONE! WALK TO THE FLAG.', 3.5); Sound.play('repairs'); }, 900);
  }
}

const inWater = (x, y) => G.hole && G.hole.terrAt(x, y) === T.WATER;

function finishAction() {
  const p = G.p, tg = p.action.target, h = G.hole;
  p.action = null;
  tg.done = true; tg.t = 0;
  if (tg.type === 'divot' || tg.type === 'pitch') {
    const pay = PAY[tg.type];
    addMoney(pay);
    if (tg.type === 'divot') G.stats.divots++; else G.stats.pitches++;
    floatText(tg.x, tg.y - 10, '+$' + pay, '#ffe066');
    sparkle(tg.x, tg.y - 2, 8);
    Sound.play('coin');
    checkRepairs();
    return;
  }
  G.stats.earth++;
  burst(tg, 10);
  if (tg.club && !G.hasClub) {
    G.hasClub = true;
    G.stats.found.push('club');
    G.popup = { item: TREASURE_BY_ID.club, t: 0, x: tg.x, y: tg.y };
    sparkle(tg.x, tg.y - 10, 16, ['#ffffff', '#ffe066', '#f5c542']);
    Sound.play('gem');
    G.pendingClub = 0.7; // short beat, then the cutscene
    return;
  }
  const item = tg.special ? TREASURE_BY_ID[tg.special] : rollTreasure();
  if (item.id !== 'worm') {
    G.coll[item.id] = (G.coll[item.id] || 0) + 1;
    G.stats.found.push(item.id);
  }
  G.popup = { item, t: 0, x: tg.x, y: tg.y };
  toast(item.id === 'worm' ? item.label : 'YOU FOUND ' + item.label);
  if (item.rare) { sparkle(tg.x, tg.y - 10, 12, ['#ffffff', '#bff0ff', '#ffe066']); Sound.play('gem'); }
  else Sound.play(item.id === 'worm' ? 'worm' : 'coin');
}

function completeHole() {
  const st = G.stats, h = G.hole;
  st.earthTotal = h.tasks.filter(t => t.type === 'earth').length;
  st.bonus = 10;
  st.digBonus = st.earth === st.earthTotal ? 10 : 0;
  G.money += st.bonus + st.digBonus;
  curLevel().done = true;
  G.state = 'holeDone';
  G.doneT = 0;
  G.p.dir = 'down';
  G.p.action = null;
  Sound.play('complete');
  confetti(h.def.flag.x, h.def.flag.y - 20);
}

// ---------------- Updates ----------------
function updateHoleFx(dt) {
  for (const t of G.hole.tasks) if (t.done) t.t += dt;
  updateAnimals(dt);
  if (G.p) updateDog(dt, G.p.x, G.p.y, G.p.dir, G.p.moving);
  updateFx(dt);
  updateCam(dt, false, G.hole, G.p.x, G.p.y);
}

function updateHoleIntro(dt) {
  updateHoleFx(dt);
  if (confirmPressed()) { Sound.play('select'); G.state = 'play'; }
}

function updatePlay(dt) {
  const h = G.hole, p = G.p;
  if (pressed.pause) { openPause(); return; }
  if (pressed.levels && !p.action && !G.pendingClub) { openLevels(); return; }
  if (pressed.swing && !p.action && !G.pendingClub) { Sound.play('select'); go(() => startSwing('play')); return; }
  if (G.pendingClub > 0) {
    G.pendingClub -= dt;
    updateHoleFx(dt);
    if (G.pendingClub <= 0) { G.pendingClub = 0; startClubScene(); }
    return;
  }
  if (p.action) {
    const a = p.action;
    const before = a.t;
    a.t += dt; a.pt -= dt;
    if (a.pt <= 0) { a.pt = 0.08; burst(a.target, 2); }
    if (a.target.type === 'earth' && Math.floor(a.t / 0.3) !== Math.floor(before / 0.3)) Sound.play('dig');
    if (a.t >= a.dur) finishAction();
  } else {
    let mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    let my = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    p.moving = !!(mx || my);
    if (p.moving) {
      const l = Math.hypot(mx, my); mx /= l; my /= l;
      let sp = (keys.run ? 100 : 62) * MOVE_MUL[G.upg.shoes];
      const ground = h.terrAt(p.x, p.y);
      if (ground === T.SAND || ground === T.WATER) sp *= 0.55; // wading through sand, swimming in ponds
      const nx = p.x + mx * sp * dt;
      if (!holeBlocked(h, nx, p.y)) p.x = nx;
      const ny = p.y + my * sp * dt;
      if (!holeBlocked(h, p.x, ny)) p.y = ny;
      if (Math.abs(mx) > Math.abs(my)) p.dir = mx > 0 ? 'right' : 'left';
      else p.dir = my > 0 ? 'down' : 'up';
      p.walkT += dt * sp / 7;
    } else p.walkT = 0;
    if (pressed.action) { const tg = findTarget(); if (tg) startAction(tg); }
  }
  updateHoleFx(dt);
  if (!p.action) checkAnimalTouch();
  if (h.repairsDone && !p.action && dist(p.x, p.y, h.def.flag.x, h.def.flag.y) < 16) completeHole();
}

function updateHoleDone(dt) {
  G.doneT += dt;
  updateHoleFx(dt);
  if (G.doneT > 2.6 || (G.doneT > 0.8 && (pressed.enter || pressed.action))) go(() => { G.state = 'summary'; });
}

// ---------------- Rendering ----------------
function drawEarth(task) {
  const { x, y } = task;
  if (task.done) { ctx.drawImage(SPR.dug, x - 5, y - 3); return; }
  ctx.drawImage(SPR.earth, x - 5, y - 4);
  const period = task.special ? 1.1 : 3.5;
  const ph = (G.t + x * 0.037 + y * 0.051) % period;
  if (ph < 0.3) drawStar(x + 3 - (task.special ? 0 : 1), y - 6 - Math.round(ph * 6));
  if (task.special && ((G.t * 1.7 + 0.5) % 1.1) < 0.25) drawStar(x - 4, y - 3, '#bff0ff');
}

function drawTool(p) {
  const a = p.action;
  if (!a) return;
  const up = Math.sin(a.t * 18) > 0;
  const x = Math.round(p.x), y = Math.round(p.y);
  const sx = p.dir === 'left' ? x - 8 : p.dir === 'right' ? x + 7 : p.dir === 'up' ? x - 7 : x + 7;
  const gold = G.upg.shovel >= 2;
  if (a.target.type === 'earth') {
    const o = up ? -3 : 0;
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(sx, y - 13 + o, 1, 9);
    ctx.fillStyle = '#5a3a1e'; ctx.fillRect(sx - 1, y - 14 + o, 3, 1);
    ctx.fillStyle = gold ? '#f5c542' : '#c0c8d0'; ctx.fillRect(sx - 1, y - 4 + o, 3, 3);
    ctx.fillStyle = gold ? '#c8962a' : '#8890a0'; ctx.fillRect(sx - 1, y - 2 + o, 3, 1);
  } else {
    const o = up ? -1 : 0;
    ctx.fillStyle = '#ddd'; ctx.fillRect(sx - 1, y - 9 + o, 4, 1);
    ctx.fillRect(sx - 1, y - 8 + o, 1, 1); ctx.fillRect(sx + 2, y - 8 + o, 1, 1);
    ctx.fillStyle = '#e8b030'; ctx.fillRect(sx - 1, y - 7 + o, 4, 4);
    ctx.fillStyle = '#b07c18'; ctx.fillRect(sx - 1, y - 4 + o, 4, 1);
  }
}

function renderHoleWorld() {
  const h = G.hole, p = G.p;
  const cx = Math.round(G.cam.x), cy = Math.round(G.cam.y);
  ctx.drawImage(h.bg, cx, cy, W, H, 0, 0, W, H);
  ctx.save();
  ctx.translate(-cx, -cy);
  const inView = (x, y, m = 30) => x > cx - m && x < cx + W + m && y > cy - m && y < cy + H + m;

  for (const w of h.def.water) {
    for (let i = 0; i < 16; i++) {
      const r = 0.25 + (i % 5) / 7;
      const px = Math.round(w.x + Math.cos(i * 2.39) * w.rx * r * 0.8);
      const py = Math.round(w.y + Math.sin(i * 2.39) * w.ry * r * 0.8);
      const ph = (G.t * 0.7 + i * 0.37) % 1;
      if (ph < 0.6) { ctx.fillStyle = '#a8dcf7'; ctx.fillRect(px + Math.round(ph * 5), py, 3, 1); }
    }
  }
  for (const t of h.tasks) {
    if (!inView(t.x, t.y)) continue;
    if (t.type === 'divot') drawDivot(t.x, t.y, t.done, t.t);
    else if (t.type === 'pitch') drawPitch(t.x, t.y, t.done);
    else drawEarth(t);
  }
  const tg = (G.state === 'play' && !p.action) ? findTarget() : null;
  if (tg && blink(3)) {
    ctx.fillStyle = '#ffffff';
    const bx = tg.x, by = tg.y - 1;
    for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.fillRect(bx + sx * 8 - (sx < 0 ? 0 : 2), by + sy * 6, 3, 1);
      ctx.fillRect(bx + sx * 8, by + sy * 6 - (sy < 0 ? 0 : 2), 1, 3);
    }
  }

  const list = [];
  for (const tr of h.trees) if (inView(tr.x, tr.y, 40)) list.push({ y: tr.y, f: () => ctx.drawImage(tr.spr.c, tr.x - tr.spr.ax, tr.y - tr.spr.ay) });
  for (const r of h.rocks) if (inView(r.x, r.y)) list.push({ y: r.y, f: () => ctx.drawImage(r.spr.c, r.x - r.spr.ax, r.y - r.spr.ay) });
  for (const a of h.animals) if (inView(a.x, a.y)) list.push({ y: a.y, f: () => drawAnimal(a) });
  if (G.dogObj) list.push({ y: G.dogObj.y, f: () => drawDog(inWater(G.dogObj.x, G.dogObj.y)) });
  const f = h.def.flag, tee = h.def.tee;
  list.push({ y: f.y, f: () => drawFlag(f.x, f.y, G.t, h.course.id === 'ridge' ? '#f0c020' : '#e8402f') });
  list.push({ y: tee.y, f: () => { drawTeeMarker(tee.x - 15, tee.y); drawTeeMarker(tee.x + 15, tee.y); } });
  list.push({ y: tee.y - 4, f: () => drawSign(tee.x - 30, tee.y - 4, String(h.idx + 1)) });
  list.push({
    y: p.y, f: () => {
      let frame = p.moving && !p.action ? WALK[Math.floor(p.walkT) % 4] : 'S';
      let yoff = 0;
      if (p.action) yoff = Math.sin(p.action.t * 18) > 0 ? 1 : 0;
      if (G.state === 'holeDone') { yoff = -Math.round(Math.abs(Math.sin(G.doneT * 7)) * 6); frame = 'S'; }
      if (inWater(p.x, p.y) && !p.action && G.state !== 'holeDone') { drawChar(p.x, p.y, p.dir, 'S', 0, 1, G.char, { swim: true }); return; }
      if (p.dir === 'up') drawTool(p);
      drawChar(p.x, p.y, p.dir, frame, yoff);
      if (p.dir !== 'up') drawTool(p);
    },
  });
  list.sort((a, b) => a.y - b.y);
  for (const o of list) o.f();

  for (const b of h.flies) {
    const x = b.bx + Math.sin(G.t * 0.5 + b.ph) * 40, y = b.by + Math.sin(G.t * 0.8 + b.ph * 2) * 20;
    if (!inView(x, y)) continue;
    const flap = Math.floor(G.t * 10 + b.ph) % 2;
    ctx.fillStyle = b.col;
    if (flap) { ctx.fillRect(Math.round(x) - 1, Math.round(y), 1, 1); ctx.fillRect(Math.round(x) + 1, Math.round(y), 1, 1); }
    else ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 1);
    ctx.fillStyle = '#2b1d14'; ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  if (p.action) {
    const k = clamp(p.action.t / p.action.dur, 0, 1);
    const bx = Math.round(p.x - 8), by = Math.round(p.y - 25);
    ctx.fillStyle = '#0e1c14'; ctx.fillRect(bx - 1, by - 1, 18, 4);
    ctx.fillStyle = '#ffe066'; ctx.fillRect(bx, by, Math.round(16 * k), 2);
  }
  if (G.popup) {
    const pp = G.popup, rise = Math.min(pp.t, 0.35) * 40;
    const x = pp.x - 4, y = pp.y - 12 - rise + Math.sin(pp.t * 6) * (pp.t > 0.35 ? 1 : 0);
    if (pp.item.rare) drawStar(x + 9, y - 1);
    drawIcon(pp.item.id, x, y);
  }
  drawFxWorld();
  ctx.restore();
}

function renderHoleHUD() {
  const h = G.hole, p = G.p;
  if (h.repairsDone) drawArrowTo(h.def.flag.x, h.def.flag.y, p.x, p.y, '#ff7a5c');
  else {
    let tg = null, bd = 1e9;
    for (const t of h.tasks) {
      if (t.done || t.type === 'earth') continue;
      const d = dist(p.x, p.y, t.x, t.y);
      if (d < bd) { bd = d; tg = t; }
    }
    if (tg) drawArrowTo(tg.x, tg.y, p.x, p.y, '#ffe066');
  }
  if (G.gadgets.detector) {
    for (const t of h.tasks) {
      if (t.done || t.type !== 'earth') continue;
      const sx = t.x - G.cam.x, sy = t.y - G.cam.y;
      if (sx > 8 && sx < W - 8 && sy > 20 && sy < H - 8) {
        const b = Math.round(Math.sin(G.t * 6 + t.x) * 1.5);
        ctx.fillStyle = SH; ctx.fillRect(Math.round(sx) - 3, Math.round(sy) - 15 + b, 7, 2);
        ctx.fillStyle = '#7ad0ff';
        for (let r = 0; r < 3; r++) ctx.fillRect(Math.round(sx) - 2 + r, Math.round(sy) - 14 + b + r, 5 - 2 * r, 1);
      } else drawArrowTo(t.x, t.y, p.x, p.y, '#7ad0ff', 3);
    }
  }
  hudBar();
  const gems = Object.values(G.coll).reduce((a, b) => a + b, 0) + (G.hasClub ? 1 : 0);
  drawIcon('emerald', 50, 3);
  txt(String(gems), 61, 3, '#bff5d0', { shadow: SH });
  if (h.repairsDone) {
    if (blink()) txt('WALK TO THE FLAG!', W / 2, 3, '#ff9a7a', { align: 'center', shadow: SH });
  } else {
    txt('HOLE ' + (h.idx + 1) + '  PAR ' + h.def.par, W / 2, 3, '#ffffff', { align: 'center', shadow: SH });
  }
  const left = type => h.tasks.filter(t => t.type === type && !t.done).length;
  drawDivot(W - 92, 8, false);
  txt(String(left('divot')), W - 82, 3, '#ffffff', { shadow: SH });
  drawPitch(W - 62, 8, false);
  txt(String(left('pitch')), W - 55, 3, '#ffffff', { shadow: SH });
  ctx.drawImage(SPR.earth, W - 38, 4);
  txt(String(left('earth')), W - 25, 3, '#ffffff', { shadow: SH });

  if (G.state === 'play' && !p.action && !G.pendingClub) {
    const tg = findTarget();
    if (tg) {
      const s = KEY('SPACE: ', 'A: ') + taskLabel(tg), w = Font.width(s) + 12;
      panel(Math.round(W / 2 - w / 2), H - 15, w, 12, { alpha: 0.85 });
      txt(s, W / 2, H - 12, '#ffffff', { align: 'center' });
    } else if (G.state === 'play' && G.t % 12 < 3) {
      if (!TOUCH.on) txt('TAB: SCORECARD', W - 4, H - 9, 'rgba(255,255,255,0.55)', { align: 'right' });
    }
  }
  const helper = animalHelper(h);
  if (helper && G.state === 'play') {
    const w = Font.width(helper.name) + 34;
    ctx.fillStyle = 'rgba(12,24,16,0.7)'; ctx.fillRect(2, 16, w, 11);
    ctx.drawImage(helper.kind === 'duck' ? SPR.duckLand : SPR.beaver, 4, 18);
    txt(helper.name + ' ' + (HELPER_JOBS - helper.helped), 16, 18, '#ffe066', { shadow: SH });
  }
  drawToast();
}

function renderHoleIntro() {
  const h = G.hole, def = h.def;
  dim(0.35);
  panel(46, 30, 228, 118);
  txt('HOLE ' + (h.idx + 1), W / 2, 38, '#ffe066', { align: 'center', scale: 2, shadow: SH });
  txt(def.name + '  -  PAR ' + def.par, W / 2, 57, '#9fe0ff', { align: 'center', shadow: SH });
  txt(h.course.name, W / 2, 67, '#c8d0c0', { align: 'center', shadow: SH });
  let y = 82;
  drawDivot(66, y + 4, false); txt('FIX ' + def.divots + ' DIVOTS ON THE FAIRWAY', 80, y, '#fff', { shadow: SH }); y += 13;
  drawPitch(66, y + 5, false); txt('FIX ' + def.pitches + ' PITCH MARKS ON THE GREEN', 80, y, '#fff', { shadow: SH }); y += 13;
  ctx.drawImage(SPR.earth, 61, y + 1); txt('DIG LOOSE EARTH FOR TREASURE', 80, y, '#fff', { shadow: SH });
  if (blink()) txt(KEY('PRESS ENTER', 'TAP') + ' TO START', W / 2, 134, '#ffe066', { align: 'center', shadow: SH });
}

function renderHoleDone() {
  const k = easeOutBounce(clamp(G.doneT / 0.8, 0, 1));
  txt('HOLE CARED FOR!', W / 2, Math.round(lerp(-20, 40, k)), '#ffe066', { align: 'center', scale: 2, outline: SH, ow: 1 });
}
