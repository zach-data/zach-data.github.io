'use strict';
// Driving range level: drive the ball-picker cart, dodge shots, return balls to the clubhouse.

const RANGE = {
  MW: 640, MH: 420, left: 64, right: 576, top: 40,
  house: { x: 262, y: 372, w: 116, h: 48 },
  drop: { x: 282, y: 342, w: 76, h: 24 },
};

function waterColor(v, y, n) {
  if (v > 0.95) return TC.shore;
  if (v > 0.86) return TC.waterLight;
  if (v < 0.55) return TC.waterDeep;
  return (y % 7 === 0 && n < 0.35) ? TC.waterLight : TC.water;
}

function buildRange(crs) {
  setPalette(crs);
  const { MW, MH } = RANGE;
  const ridge = crs.id === 'ridge';
  const rnd = mulberry32(ridge ? 77 : 55);
  const pond = ridge ? { x: 330, y: 160, rx: 46, ry: 24 } : null;
  const targets = ridge
    ? [{ x: 180, y: 240, r: 20, col: '#f0c020' }, { x: 470, y: 250, r: 22, col: '#e8402f' }, { x: 230, y: 100, r: 16, col: '#3f86d6' }]
    : [{ x: 200, y: 150, r: 22, col: '#e8402f' }, { x: 320, y: 250, r: 28, col: '#f0c020' }, { x: 450, y: 130, r: 20, col: '#3f86d6' }];

  const bg = makeCanvas(MW, MH), g = bg.getContext('2d');
  const img = g.createImageData(MW, MH), d = img.data;
  for (let y = 0; y < MH; y++) {
    for (let x = 0; x < MW; x++) {
      const n = hash2(x, y);
      let c;
      if (x < 56 || x >= 584) c = n < 0.06 ? TC.fringeDark : TC.fringe;
      else if (y >= 334 && x >= 232 && x < 408) c = (n < 0.08) ? [176, 168, 152] : [204, 196, 180];
      else {
        const st = ridge ? ((Math.floor(x / 32) + Math.floor(y / 32)) & 1) : (Math.floor(x / 24) & 1);
        c = n < 0.03 ? TC.fairDark : st ? TC.fair1 : TC.fair2;
        for (const t of targets) {
          const k = dist(x, y, t.x, t.y) / t.r;
          if (k < 1) c = (Math.floor(x / 6) & 1) ? TC.green1 : TC.green2;
          else if (k < 1.15) c = TC.fringe;
        }
        if (pond) {
          const v = ellD(pond, x, y);
          if (v < 1) c = waterColor(v, y, n);
        }
      }
      const j = (y * MW + x) * 4;
      d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  // Rope lines between the hitting bays and the field.
  g.fillStyle = '#f0f0f0';
  for (let y = 30; y < MH; y += 10) { g.fillRect(56, y, 1, 6); g.fillRect(583, y, 1, 6); }
  // Plaza edge.
  g.fillStyle = '#9a9282'; g.fillRect(232, 334, 176, 1);

  const golfers = [];
  let gi = 0;
  for (let y = 60; y < 330; y += 44) {
    for (const side of [1, -1]) {
      const x = side > 0 ? 34 : 606;
      g.fillStyle = '#1f5a36'; g.fillRect(x - 11, y - 7, 22, 14);
      g.fillStyle = '#2f8a4a'; g.fillRect(x - 10, y - 6, 20, 12);
      g.fillStyle = '#3f9a5a'; g.fillRect(x - 10, y - 6, 20, 1);
      // ball bucket
      const bx = x - side * 12;
      g.fillStyle = '#c83a2a'; g.fillRect(bx - 2, y - 3, 5, 5);
      g.fillStyle = '#ffffff'; g.fillRect(bx - 1, y - 4, 3, 1);
      if (rnd() < 0.78) {
        golfers.push({ x, y, side, spr: SPR.golfers[gi++ % SPR.golfers.length], timer: 0.5 + rnd() * 3, swingT: 0, launched: true });
      }
    }
  }

  // Trees along the far fence, and a few on the sides near the clubhouse.
  const trees = [];
  for (let x = 12; x < MW; x += 16 + Math.floor(rnd() * 6)) {
    const spr = rnd() < crs.pineRatio ? SPR.pines[(rnd() * SPR.pines.length) | 0] : SPR.oaks[(rnd() * SPR.oaks.length) | 0];
    trees.push({ x, y: 22 + Math.floor(rnd() * 8), spr });
  }
  g.fillStyle = '#0a2a10'; g.globalAlpha = 0.28;
  for (const t of trees) pixelEllipse(g, t.x + 2, t.y, 9, 3);
  g.globalAlpha = 1;

  const r = {
    kind: 'range', course: crs, MW, MH, bg, pond, targets, trees, golfers,
    flying: [], ground: [], goal: crs.rangeGoal, cap: crs.rangeGoal + 15, hopper: 0,
    cart: { x: 320, y: 326, vx: 0, vy: 0, dir: 'up', stun: 0 },
    wasInZone: true, fullWarned: false, goalWarned: false,
  };
  for (let i = 0; i < 22; i++) {
    const x = 80 + rnd() * 480, y = 50 + rnd() * 270;
    if (pond && ellD(pond, x, y) < 1.1) continue;
    r.ground.push({ x, y, vx: 0, vy: 0 });
  }
  return r;
}

function rangeBlocked(r, x, y) {
  if (x < RANGE.left + 6 || x > RANGE.right - 6 || y < RANGE.top || y > r.MH - 6) return true;
  const hs = RANGE.house;
  if (x > hs.x - 8 && x < hs.x + hs.w + 8 && y > hs.y - 6) return true;
  if (r.pond && ellD(r.pond, x, y) < 1.08) return true;
  return false;
}

function launchBall(r, gf) {
  if (r.flying.length + r.ground.length > 140) return;
  const x0 = gf.x + gf.side * 9, y0 = gf.y + 1;
  const x1 = clamp(x0 + gf.side * (40 + Math.random() * 480), 70, 570);
  const y1 = clamp(y0 + (Math.random() - 0.5) * 120, 44, 330);
  const span = Math.abs(x1 - x0);
  r.flying.push({ x0, y0, x1, y1, t: 0, dur: 0.7 + span / 300, peak: 14 + span * 0.16 });
  const sx = x0 - G.cam.x;
  if (sx > -20 && sx < W + 20) Sound.tone(700 + Math.random() * 200, 0.04, 'square', 0.02);
}

function updateRangeWorld(dt, active) {
  const r = G.range, c = r.cart;
  for (const gf of r.golfers) {
    gf.timer -= dt;
    if (gf.swingT > 0) {
      gf.swingT -= dt;
      if (!gf.launched && gf.swingT < 0.2) { gf.launched = true; launchBall(r, gf); }
    } else if (gf.timer <= 0) {
      gf.swingT = 0.45; gf.launched = false;
      gf.timer = 1.2 + Math.random() * 3.8;
    }
  }
  for (const b of r.flying) {
    b.t += dt;
    const s = Math.min(1, b.t / b.dur);
    const x = lerp(b.x0, b.x1, s), y = lerp(b.y0, b.y1, s), h = b.peak * 4 * s * (1 - s);
    if (active && s > 0.55 && h < 12 && c.stun <= 0 && Math.abs(x - c.x) < 11 && Math.abs(y - c.y) < 9) {
      c.stun = 1.0;
      c.vx = Math.sign(c.x - x || 1) * 50; c.vy = 0;
      Sound.play('bonk');
      floatText(c.x, c.y - 16, 'BONK!', '#ff7a5c');
      G.stats.bonks++;
      b.dead = true;
      r.ground.push({ x, y, vx: (Math.random() - 0.5) * 80, vy: (Math.random() - 0.5) * 80 });
      continue;
    }
    if (s >= 1) {
      b.dead = true;
      if (r.pond && ellD(r.pond, b.x1, b.y1) < 1) {
        for (let i = 0; i < 6; i++) G.parts.push({ x: b.x1, y: b.y1, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 30, g: 120, life: 0.4, col: '#bfe6ff' });
        const sx = b.x1 - G.cam.x, sy = b.y1 - G.cam.y;
        if (sx > 0 && sx < W && sy > 0 && sy < H) Sound.play('splash');
      } else {
        r.ground.push({ x: b.x1, y: b.y1, vx: (b.x1 - b.x0) / b.dur * 0.15, vy: (b.y1 - b.y0) / b.dur * 0.15 });
      }
    }
  }
  r.flying = r.flying.filter(b => !b.dead);
  for (const b of r.ground) {
    if (!b.vx && !b.vy) continue;
    b.x = clamp(b.x + b.vx * dt, 68, 572); b.y = clamp(b.y + b.vy * dt, 44, 330);
    const k = Math.max(0, 1 - 3 * dt);
    b.vx *= k; b.vy *= k;
    if (Math.abs(b.vx) + Math.abs(b.vy) < 2) b.vx = b.vy = 0;
  }
}

function updateRangeIntro(dt) {
  updateRangeWorld(dt, false);
  updateFx(dt);
  updateCam(dt, false, G.range, G.range.cart.x, G.range.cart.y);
  if (confirmPressed()) { Sound.play('select'); G.state = 'rangePlay'; }
}

function updateRangePlay(dt) {
  const r = G.range, c = r.cart;
  if (pressed.pause) { openPause(); return; }
  if (pressed.levels) { openLevels(); return; }
  if (pressed.swing) { Sound.play('select'); go(() => startSwing('rangePlay')); return; }
  updateRangeWorld(dt, true);

  if (c.stun > 0) {
    c.stun -= dt;
    c.vx *= Math.max(0, 1 - 6 * dt); c.vy *= Math.max(0, 1 - 6 * dt);
  } else {
    const mx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    const my = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
    const l = Math.hypot(mx, my) || 1;
    const max = 78 * MOVE_MUL[G.upg.shoes] * (keys.run ? 1.25 : 1);
    const acc = 240 * dt;
    c.vx += clamp(mx / l * max - c.vx, -acc, acc);
    c.vy += clamp(my / l * max - c.vy, -acc, acc);
  }
  const nx = c.x + c.vx * dt;
  if (rangeBlocked(r, nx, c.y)) c.vx = 0; else c.x = nx;
  const ny = c.y + c.vy * dt;
  if (rangeBlocked(r, c.x, ny)) c.vy = 0; else c.y = ny;
  if (c.stun <= 0 && Math.hypot(c.vx, c.vy) > 15) {
    c.dir = Math.abs(c.vx) > Math.abs(c.vy) ? (c.vx > 0 ? 'right' : 'left') : (c.vy > 0 ? 'down' : 'up');
  }

  // The picker on the front of the cart scoops up balls.
  const v = DIRV[c.dir];
  r.ground = r.ground.filter(b => {
    const dx = b.x - c.x, dy = b.y - c.y;
    const along = dx * v[0] + dy * v[1], across = Math.abs(-dx * v[1] + dy * v[0]);
    if (along > 5 && along < 15 && across < 9 && r.hopper < r.cap) {
      r.hopper++;
      Sound.play('tick');
      if (r.hopper === r.goal && !r.goalWarned) {
        r.goalWarned = true;
        toast('HOPPER READY! DRIVE TO THE CLUBHOUSE.', 3.5);
        setTimeout(() => Sound.play('repairs'), 150);
      }
      return false;
    }
    return true;
  });
  if (r.hopper >= r.cap && !r.fullWarned) { r.fullWarned = true; toast('THE HOPPER IS FULL!'); }

  const z = RANGE.drop;
  const inZone = c.x > z.x && c.x < z.x + z.w && c.y > z.y && c.y < z.y + z.h;
  if (inZone && !r.wasInZone) {
    if (r.hopper >= r.goal) completeRange();
    else toast('COLLECT ' + (r.goal - r.hopper) + ' MORE BALLS!');
  }
  r.wasInZone = inZone;
  updateDog(dt, c.x, c.y, c.dir, Math.hypot(c.vx, c.vy) > 15, 20);
  updateFx(dt);
  updateCam(dt, false, r, c.x, c.y);
}

function completeRange() {
  const r = G.range, st = G.stats;
  st.balls = r.hopper;
  st.bonus = 15;
  G.money += r.hopper + st.bonus;
  curLevel().done = true;
  G.state = 'rangeDone';
  G.doneT = 0;
  r.cart.vx = r.cart.vy = 0;
  Sound.play('dump');
  setTimeout(() => Sound.play('complete'), 400);
  confetti(r.cart.x, r.cart.y - 10);
}

function updateRangeDone(dt) {
  G.doneT += dt;
  updateRangeWorld(dt, false);
  const r = G.range;
  if (G.doneT < 1.2 && Math.random() < 0.6) {
    G.parts.push({ x: r.cart.x + (Math.random() - 0.5) * 8, y: r.cart.y, vx: (Math.random() - 0.5) * 50, vy: 20 + Math.random() * 20, g: 60, life: 0.4, col: '#ffffff' });
  }
  updateFx(dt);
  if (G.doneT > 2.6 || (G.doneT > 0.8 && (pressed.enter || pressed.action))) go(() => { G.state = 'summary'; });
}

// ---------------- Rendering ----------------
function drawClubhouse(crs) {
  const hs = RANGE.house, ridge = crs.id === 'ridge';
  const roof = ridge ? '#3f6a4a' : '#a0482e', roofD = ridge ? '#2c4e36' : '#7a3420', wall = ridge ? '#9aa0a8' : '#efe2c4';
  ctx.fillStyle = roofD; ctx.fillRect(hs.x - 2, hs.y - 2, hs.w + 4, 28);
  ctx.fillStyle = roof; ctx.fillRect(hs.x, hs.y, hs.w, 24);
  ctx.fillStyle = roofD;
  for (let y = hs.y + 4; y < hs.y + 24; y += 5) ctx.fillRect(hs.x, y, hs.w, 1);
  ctx.fillStyle = wall; ctx.fillRect(hs.x, hs.y + 24, hs.w, hs.h - 24);
  if (ridge) { ctx.fillStyle = '#6a4a2e'; for (let x = hs.x; x < hs.x + hs.w; x += 14) ctx.fillRect(x, hs.y + 24, 2, hs.h - 24); }
  ctx.fillStyle = '#3a5a7a';
  for (const wx of [hs.x + 10, hs.x + 30, hs.x + 76, hs.x + 96]) ctx.fillRect(wx, hs.y + 30, 10, 8);
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(hs.x + 50, hs.y + 28, 16, 20);
  ctx.fillStyle = '#f5c542'; ctx.fillRect(hs.x + 62, hs.y + 38, 1, 2);
  const label = 'CLUBHOUSE', lw = Font.width(label) + 6;
  ctx.fillStyle = '#2b1d14'; ctx.fillRect(hs.x + hs.w / 2 - lw / 2 - 1, hs.y + 6, lw + 2, 11);
  ctx.fillStyle = '#f2e2b0'; ctx.fillRect(hs.x + hs.w / 2 - lw / 2, hs.y + 7, lw, 9);
  txt(label, hs.x + hs.w / 2, hs.y + 8, '#3a2412', { align: 'center' });
}

function drawGolfer(gf) {
  const x = gf.x, y = gf.y, s = gf.side;
  ctx.globalAlpha = 0.28; ctx.fillStyle = '#000'; pixelEllipse(ctx, x, y, 5, 2); ctx.globalAlpha = 1;
  ctx.drawImage(s > 0 ? gf.spr.right : gf.spr.left, x - 6, y - 15);
  let ex, ey;
  if (gf.swingT > 0.2) { ex = x - s * 7; ey = y - 17; }
  else if (gf.swingT > 0) { ex = x + s * 7; ey = y - 17; }
  else { ex = x + s * 8; ey = y; }
  const hx = x + s * 2, hy = y - 7;
  ctx.fillStyle = '#c0c8d0';
  for (let i = 0; i <= 8; i++) ctx.fillRect(Math.round(lerp(hx, ex, i / 8)), Math.round(lerp(hy, ey, i / 8)), 1, 1);
  ctx.fillStyle = '#5a6470'; ctx.fillRect(Math.round(ex) - 1, Math.round(ey), 2, 1);
  if (gf.swingT > 0.2 || (gf.swingT <= 0 && gf.timer < 3)) drawBall(x + s * 9, y);
}

function drawCart(c) {
  const spr = SPR.carts[G.char][c.dir];
  const shake = c.stun > 0 ? Math.round(Math.sin(G.t * 60)) : 0;
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#000';
  pixelEllipse(ctx, c.x + 1, c.y + 4, spr.width / 2, 3);
  ctx.globalAlpha = 1;
  ctx.drawImage(spr, Math.round(c.x - spr.width / 2) + shake, Math.round(c.y - spr.height / 2));
  if (G.looks.worn.crown) { ctx.fillStyle = '#f5c542'; ctx.fillRect(Math.round(c.x) - 2 + shake, Math.round(c.y) - spr.height / 2 - 3, 5, 2); }
  if (c.stun > 0) {
    for (let i = 0; i < 3; i++) {
      const a = G.t * 6 + i * 2.1;
      drawStar(c.x + Math.cos(a) * 9, c.y - 12 + Math.sin(a) * 3, '#ffe066');
    }
  }
}

function renderRangeWorld() {
  const r = G.range, c = r.cart;
  const cx = Math.round(G.cam.x), cy = Math.round(G.cam.y);
  ctx.drawImage(r.bg, cx, cy, W, H, 0, 0, W, H);
  ctx.save();
  ctx.translate(-cx, -cy);
  const inView = (x, y, m = 30) => x > cx - m && x < cx + W + m && y > cy - m && y < cy + H + m;

  if (r.pond) {
    for (let i = 0; i < 10; i++) {
      const px = Math.round(r.pond.x + Math.cos(i * 2.39) * r.pond.rx * 0.5), py = Math.round(r.pond.y + Math.sin(i * 2.39) * r.pond.ry * 0.5);
      const ph = (G.t * 0.7 + i * 0.37) % 1;
      if (ph < 0.6) { ctx.fillStyle = '#a8dcf7'; ctx.fillRect(px + Math.round(ph * 5), py, 3, 1); }
    }
  }
  // Yardage signs (from each side's tee line).
  for (const [x, label] of [[156, '50'], [256, '100'], [384, '100'], [484, '50']]) drawSign(x, 44, label);
  const z = RANGE.drop;
  ctx.fillStyle = blink(1.5) ? '#ffe066' : '#f0b030';
  for (let x = z.x; x < z.x + z.w; x += 6) { ctx.fillRect(x, z.y, 3, 1); ctx.fillRect(x, z.y + z.h - 1, 3, 1); }
  for (let y = z.y; y < z.y + z.h; y += 6) { ctx.fillRect(z.x, y, 1, 3); ctx.fillRect(z.x + z.w - 1, y, 1, 3); }
  txt('DROP', z.x + z.w / 2, z.y + 9, '#ffe066', { align: 'center', shadow: SH });

  for (const b of r.ground) if (inView(b.x, b.y)) drawBall(b.x, b.y);
  for (const b of r.flying) {
    const s = Math.min(1, b.t / b.dur);
    const x = lerp(b.x0, b.x1, s), y = lerp(b.y0, b.y1, s);
    if (!inView(x, y)) continue;
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.fillRect(Math.round(x), Math.round(y) + 1, 2, 1); ctx.globalAlpha = 1;
  }
  const list = [];
  for (const t of r.trees) if (inView(t.x, t.y, 40)) list.push({ y: t.y, f: () => ctx.drawImage(t.spr.c, t.x - t.spr.ax, t.y - t.spr.ay) });
  for (const t of r.targets) list.push({ y: t.y, f: () => drawFlag(t.x, t.y, G.t, t.col) });
  for (const gf of r.golfers) if (inView(gf.x, gf.y)) list.push({ y: gf.y, f: () => drawGolfer(gf) });
  list.push({ y: c.y + 6, f: () => drawCart(c) });
  if (G.dogObj) list.push({ y: G.dogObj.y, f: () => drawDog(!!r.pond && ellD(r.pond, G.dogObj.x, G.dogObj.y) < 1) });
  list.push({ y: RANGE.house.y + RANGE.house.h, f: () => drawClubhouse(r.course) });
  list.sort((a, b) => a.y - b.y);
  for (const o of list) o.f();

  for (const b of r.flying) {
    const s = Math.min(1, b.t / b.dur);
    const x = lerp(b.x0, b.x1, s), y = lerp(b.y0, b.y1, s), h = b.peak * 4 * s * (1 - s);
    if (inView(x, y)) { ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(x), Math.round(y - h), 2, 2); }
  }
  drawFxWorld();
  ctx.restore();
}

function renderRangeHUD() {
  const r = G.range, c = r.cart;
  if (r.hopper >= r.goal) drawArrowTo(RANGE.drop.x + RANGE.drop.w / 2, RANGE.drop.y + 12, c.x, c.y, '#ff7a5c');
  hudBar();
  drawIcon('ball', 50, 3);
  txt(r.hopper + '/' + r.goal, 61, 3, r.hopper >= r.goal ? '#bff5d0' : '#ffffff', { shadow: SH });
  if (r.hopper >= r.goal) { if (blink()) txt('RETURN TO CLUBHOUSE!', W / 2 + 10, 3, '#ff9a7a', { align: 'center', shadow: SH }); }
  else txt('DRIVING RANGE', W / 2 + 10, 3, '#ffffff', { align: 'center', shadow: SH });
  txt('BONKS ' + G.stats.bonks, W - 4, 3, '#ffb0a0', { align: 'right', shadow: SH });
  if (G.state === 'rangePlay' && !TOUCH.on && G.t % 12 < 3 && !G.toast) txt('TAB: SCORECARD', W - 4, H - 9, 'rgba(255,255,255,0.55)', { align: 'right' });
  drawToast();
}

function renderRangeIntro() {
  const r = G.range;
  dim(0.35);
  panel(46, 30, 228, 118);
  txt('DRIVING RANGE', W / 2, 38, '#ffe066', { align: 'center', scale: 2, shadow: SH });
  txt(r.course.name, W / 2, 57, '#9fe0ff', { align: 'center', shadow: SH });
  let y = 74;
  drawIcon('ball', 64, y); txt('PICK UP ' + r.goal + ' BALLS WITH YOUR CART', 78, y, '#fff', { shadow: SH }); y += 13;
  drawStar(68, y + 3, '#ff9a7a'); txt('FLYING BALLS STUN YOUR CART!', 78, y, '#fff', { shadow: SH }); y += 13;
  ctx.fillStyle = '#a0482e'; ctx.fillRect(63, y, 9, 4); ctx.fillStyle = '#efe2c4'; ctx.fillRect(64, y + 4, 7, 3);
  txt('RETURN THEM TO THE CLUBHOUSE', 78, y, '#fff', { shadow: SH }); y += 13;
  txt('ARROWS TO DRIVE, SHIFT FOR TURBO', W / 2, y + 2, '#c8d0c0', { align: 'center', shadow: SH });
  if (blink()) txt(KEY('PRESS ENTER', 'TAP') + ' TO START', W / 2, 134, '#ffe066', { align: 'center', shadow: SH });
}

function renderRangeDone() {
  const k = easeOutBounce(clamp(G.doneT / 0.8, 0, 1));
  txt('BALLS RETURNED!', W / 2, Math.round(lerp(-20, 40, k)), '#ffe066', { align: 'center', scale: 2, outline: SH, ow: 1 });
}
