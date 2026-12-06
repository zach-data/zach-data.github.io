'use strict';
// Driving the beverage cart around a hole and finding thirsty golfers.

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const dirOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));

function startHole(n) {
  G.holeNum = n;
  const course = COURSES[G.courseIdx];
  const m = buildMap(course, (n - 1) % course.holes.length);
  const end = m.path[m.path.length - 1];
  const h = G.hole = {
    ...m, num: n, par: m.def.par, time: HOLE_TIME, golfers: [],
    sign: { x: Math.round(end[0]), y: Math.round(end[1]) },
    greenWarned: false, greenAnger: false, near: null, nearSign: false,
    ended: false, endT: 0, leaving: false, puttT: 0,
  };
  const p0 = m.path[0], p1 = m.path[1];
  G.cart = { x: p0[0], y: p0[1], vx: 0, vy: 0, dir: dirOf(p1[0] - p0[0], p1[1] - p0[1]) };
  for (let i = 0; i < 200 && cartBlocked(G.cart.x, G.cart.y); i++) {
    G.cart.x = p0[0] + Math.cos(i * 2.4) * i * 0.6;
    G.cart.y = p0[1] + Math.sin(i * 2.4) * i * 0.6;
  }
  placeGolfers(h);
  updateCam(true);
}

function okSpot(h, x, y) {
  const t = h.terrAt(x, y);
  if (t !== T.FAIR && t !== T.ROUGH && t !== T.FRINGE && t !== T.TEE && t !== T.PATH) return false;
  if (x < 24 || y < 34 || x > h.MW - 24 || y > h.MH - 16) return false;
  if (h.terrAt(x, y - 10) === T.WATER || h.terrAt(x - 6, y) === T.WATER || h.terrAt(x + 6, y) === T.WATER) return false;
  if (h.trees.some(tr => dist(tr.x, tr.y, x, y) < 15) || h.rocks.some(r => dist(r.x, r.y, x, y) < 14)) return false;
  if (h.golfers.some(g => dist(g.x, g.y, x, y) < 12)) return false;
  if (G.cart && dist(G.cart.x, G.cart.y, x, y) < 44) return false;
  return dist(h.sign.x, h.sign.y, x, y) > 22;
}

function findSpot(h, x, y) {
  for (let i = 0; i < 90; i++) {
    const r = i * 0.9, a = i * 2.4;
    const px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r);
    if (okSpot(h, px, py)) return [px, py];
  }
  return null;
}

function makeWorldGolfer(g, x, y) {
  const rec = G.regulars[g.id], n = G.holeNum;
  let state = 'thirsty';
  if (rec && rec.count >= DRINK_LIMIT) state = 'limit';
  else if (rec && n - rec.last < COOLDOWN) state = 'cool';
  else if (Math.random() < (rec ? 0.25 : 0.08)) state = 'meh';
  const r = Math.random();
  const sit = r < 0.36 ? 'good' : r < 0.72 ? 'bad' : 'meh';
  return { g, x, y, state, sit, sitLine: pick(SITUATIONS[sit]), swingT: 1 + Math.random() * 4, frame: 0 };
}

function placeGolfers(h) {
  const def = h.def, fw = def.fairways[0], gr = def.green;
  const spots = [
    [def.tee.x + (Math.random() < 0.5 ? -30 : 30), def.tee.y + 16],
    alongLine(fw, 0.3 + Math.random() * 0.15),
    alongLine(fw, 0.65 + Math.random() * 0.15),
  ];
  if (def.fairways[1]) spots.push(alongLine(def.fairways[1], 0.5));
  const ang = Math.random() * Math.PI * 2;
  spots.push([gr.x + Math.cos(ang) * (gr.rx + 14), gr.y + Math.sin(ang) * (gr.ry + 12)]);
  shuffle(spots);
  spots.length = Math.min(spots.length, 3 + (Math.random() < 0.55 ? 1 : 0));
  const roster = shuffle(GOLFERS.slice());
  let ri = 0;
  for (const s of spots) {
    const base = findSpot(h, s[0], s[1]);
    if (!base) continue;
    h.golfers.push(makeWorldGolfer(roster[ri++], base[0], base[1]));
    if (Math.random() < 0.45 && okSpot(h, base[0] + 14, base[1] + 2)) {
      h.golfers.push(makeWorldGolfer(roster[ri++], base[0] + 14, base[1] + 2));
    }
  }
}

// ---------------- Cart movement ----------------
function solidAt(x, y) {
  const h = G.hole, t = h.terrAt(x, y);
  if (t === -1 || t === T.WATER) return true;
  for (const tr of h.trees) if (Math.abs(x - tr.x) < 5 && y > tr.y - 5 && y < tr.y + 3) return true;
  for (const r of h.rocks) if (Math.abs(x - r.x) < 7 && y > r.y - 6 && y < r.y + 2) return true;
  for (const g of h.golfers) if (Math.abs(x - g.x) < 5 && y > g.y - 6 && y < g.y + 2) return true;
  return false;
}
const CART_PTS = [[0, 0], [9, 0], [-9, 0], [0, 6], [0, -5], [7, 5], [-7, 5], [7, -4], [-7, -4]];
const cartBlocked = (x, y) => x < 12 || y < 14 || x > G.hole.MW - 12 || y > G.hole.MH - 8 || CART_PTS.some(([dx, dy]) => solidAt(x + dx, y + dy));

const TERRAIN_SPEED = { [T.PATH]: 1.2, [T.FAIR]: 1, [T.FRINGE]: 1, [T.ROUGH]: 0.85, [T.SAND]: 0.45, [T.GREEN]: 0.6, [T.TEE]: 0.85, [T.WATER]: 0.3 };

function updateCart(dt) {
  const c = G.cart, h = G.hole;
  let ix = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), iy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
  if (h.ended) ix = iy = 0;
  const l = Math.hypot(ix, iy) || 1;
  const terr = h.terrAt(c.x, c.y);
  const max = (G.upg.motor ? 110 : 78) * (TERRAIN_SPEED[terr] ?? 1);
  const tx = ix / l * max, ty = iy / l * max;
  const k = Math.min(1, dt * (ix || iy ? 5 : 7));
  c.vx += (tx - c.vx) * k; c.vy += (ty - c.vy) * k;
  const nx = c.x + c.vx * dt, ny = c.y + c.vy * dt;
  if (!cartBlocked(nx, ny)) { c.x = nx; c.y = ny; }
  else if (!cartBlocked(nx, c.y)) { c.x = nx; c.vy *= 0.5; }
  else if (!cartBlocked(c.x, ny)) { c.y = ny; c.vx *= 0.5; }
  else { c.vx *= 0.3; c.vy *= 0.3; }
  const sp = Math.hypot(c.vx, c.vy);
  if (sp > 8 && (ix || iy)) c.dir = dirOf(ix, iy);
  if (sp > 10 && (h.puttT -= dt) <= 0) { h.puttT = 0.16; Sound.play('putt'); }
  if (terr === T.GREEN && !h.greenWarned) {
    h.greenWarned = true; h.greenAnger = true;
    addRep(-0.25);
    toast('HEY! KEEP THE CART OFF THE GREEN!', 2.5);
    Sound.play('nope');
  }
}

function updateCam(snap) {
  const c = G.cart, h = G.hole;
  const tx = clamp(c.x - W / 2, 0, h.MW - W), ty = clamp(c.y - H / 2 + 6, 0, h.MH - H);
  if (snap) { G.cam.x = tx; G.cam.y = ty; return; }
  G.cam.x += (tx - G.cam.x) * 0.18; G.cam.y += (ty - G.cam.y) * 0.18;
}

function endHole(msg) {
  const h = G.hole;
  if (h.ended) return;
  h.ended = true; h.endT = 1.5;
  toast(msg, 1.8);
  Sound.play('hole');
}
function afterHole() {
  const n = G.hole.num;
  if (n >= SHIFT_HOLES) goState('report', () => Report.open());
  else if (n === TURN_AFTER) goState('shop', () => Shop.open(n + 1));
  else goState('holeIntro', () => startHole(n + 1));
}

function statePlay(dt) {
  const h = G.hole, c = G.cart;
  updateToast(dt);
  if (h.ended) {
    if ((h.endT -= dt) <= 0 && !h.leaving) { h.leaving = true; afterHole(); }
  } else {
    if (pressed.back) { Sound.play('back'); setState('pause'); drawWorld(); return; }
    if ((h.time -= dt) <= 0) { h.time = 0; endHole('TIME! THE GROUPS MOVED ON.'); }
  }
  updateCart(dt);
  updateCam(false);
  for (const g of h.golfers) {
    if ((g.swingT -= dt) <= 0) { g.frame = 1 - g.frame; g.swingT = g.frame ? 0.9 : 2.5 + Math.random() * 4; }
  }
  // Who's in reach?
  h.near = null;
  let best = 28;
  for (const g of h.golfers) {
    if (g.state === 'done' || g.state === 'gone') continue;
    const d = dist(c.x, c.y, g.x, g.y - 4);
    if (d < best) { best = d; h.near = g; }
  }
  h.nearSign = !h.near && dist(c.x, c.y, h.sign.x, h.sign.y) < 24;
  if (pressed.honk) Sound.play('honk');
  if (!h.ended && pressed.action) {
    if (h.near) { Sound.play('select'); Talk.start(h.near); }
    else if (h.nearSign) endHole('ON TO THE NEXT TEE!');
  }
  drawWorld(true);
}

// ---------------- Drawing ----------------
function drawBubble(x, y, kind) {
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = INK; ctx.fillRect(x - 5, y - 6, 11, 10); ctx.fillRect(x - 1, y + 4, 2, 2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 4, y - 5, 9, 8); ctx.fillRect(x, y + 3, 1, 2);
  if (kind === 'thirsty') Font.draw(ctx, '!', x - 2, y - 5, '#e02a3a');
  else if (kind === 'done') Font.draw(ctx, '@', x - 2, y - 5, '#ff5a8a');
  else if (kind === 'cool' || kind === 'limit') {
    ctx.fillStyle = '#d02830'; ctx.fillRect(x - 2, y - 3, 4, 5);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, y - 1, 4, 1);
    ctx.fillStyle = '#3a3a44'; ctx.fillRect(x, y - 5, 1, 2);
    if (kind === 'limit') { ctx.fillStyle = '#2a2a30'; for (let i = 0; i < 7; i++) ctx.fillRect(x - 3 + i, y - 4 + i, 1, 1); }
  } else {
    ctx.fillStyle = '#5a5a66';
    for (let i = 0; i < 3; i++) ctx.fillRect(x - 3 + i * 3, y - 1, 1, 1);
  }
}

function drawEmote(x, y, sit) {
  x = Math.round(x); y = Math.round(y);
  if (sit === 'good') { star(x, y, INK); star(x - 1, y - 1, '#ffe040'); }
  else if (sit === 'bad') {
    ctx.fillStyle = '#5a5a66'; ctx.fillRect(x, y, 6, 3); ctx.fillRect(x + 1, y - 1, 4, 5);
    ctx.fillStyle = '#c8c8d0'; ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillRect(x + 3, y, 1, 1); ctx.fillRect(x + 4, y + 2, 1, 1);
  }
}

function drawFlag(cx, cy) {
  const f = G.hole.def.flag, x = f.x - cx, y = f.y - cy;
  ctx.fillStyle = '#1a2a1a'; pixelEllipse(ctx, x, y, 2, 1);
  ctx.fillStyle = '#f4f4f4'; ctx.fillRect(x, y - 18, 1, 18);
  const wv = Math.floor(G.t * 4) % 2;
  ctx.fillStyle = '#e02a3a'; ctx.fillRect(x + 1, y - 18, 6, 2); ctx.fillRect(x + 1, y - 16, 4 + wv, 2);
}

function drawSign(cx, cy) {
  const s = G.hole.sign, x = s.x - cx, y = s.y - cy;
  ctx.fillStyle = '#3a2410'; ctx.fillRect(x - 1, y - 12, 3, 12);
  const w = 54;
  ctx.fillStyle = INK; ctx.fillRect(x - w / 2 - 1, y - 23, w + 2, 13);
  ctx.fillStyle = '#8e5a2e'; ctx.fillRect(x - w / 2, y - 22, w, 11);
  ctx.fillStyle = '#a8703a'; ctx.fillRect(x - w / 2, y - 22, w, 1);
  Font.draw(ctx, 'NEXT TEE>', x - w / 2 + 1, y - 20, '#fff4d0');
}

function drawCart(cx, cy) {
  const c = G.cart, spr = SPR.cart[c.dir];
  const x = Math.round(c.x - cx), y = Math.round(c.y - cy);
  if (G.upg.neon) {
    ctx.fillStyle = `rgba(255,60,200,${0.28 + 0.12 * Math.sin(G.t * 5)})`;
    pixelEllipse(ctx, x, y + 2, spr.width / 2 + 5, spr.height / 2 + 4);
  }
  ctx.fillStyle = 'rgba(10,30,10,0.35)';
  pixelEllipse(ctx, x + 1, y + 4, spr.width / 2, spr.height / 2 - 1);
  ctx.drawImage(spr, x - (spr.width >> 1), y - (spr.height >> 1));
  if (G.upg.boombox && Math.floor(G.t * 1.5) % 2 === 0) {
    const ny = y - 14 - ((G.t * 10) % 6);
    Font.draw(ctx, "'", x + 6, ny, '#ffe040');
  }
}

function drawGolfer(g, cx, cy) {
  const flip = G.cart.x < g.x;
  const spr = golferSprite(g.g, g.frame, flip);
  const x = Math.round(g.x - cx), y = Math.round(g.y - cy);
  ctx.fillStyle = 'rgba(10,30,10,0.35)';
  pixelEllipse(ctx, x, y, 5, 2);
  ctx.drawImage(spr, x - 6, y - 19);
}

function edgeArrow(tx, ty, col) {
  const cx = W / 2, cy = H / 2 + 6;
  const dx = tx - cx, dy = ty - cy;
  const s = Math.min((W / 2 - 10) / Math.abs(dx || 1e-6), (H / 2 - 16) / Math.abs(dy || 1e-6));
  const x = cx + dx * s, y = cy + dy * s;
  const a = Math.atan2(dy, dx);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(a);
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-5, -5); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(-4, -3.5); ctx.lineTo(-4, 3.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawHUD() {
  const h = G.hole;
  ctx.fillStyle = 'rgba(26,14,28,0.78)'; ctx.fillRect(0, 0, W, 11);
  txt(`HOLE ${h.num}/${SHIFT_HOLES}  PAR ${h.par}`, 4, 2, '#fff4d0');
  const s = Math.ceil(h.time), mm = Math.floor(s / 60), ss = String(s % 60).padStart(2, '0');
  txt(`${mm}:${ss}`, W / 2, 2, s <= 15 && blink(2) ? '#ff5050' : '#ffffff', { align: 'center' });
  txt('$' + G.money, W - 4, 2, '#f0c850', { align: 'right' });
  stars(W - 10 - Font.width('$' + G.money) - 30, 3, Math.round(G.rep * 2) / 2);
}

function drawWorld(prompts) {
  const h = G.hole, c = G.cart, def = h.def;
  const cx = Math.round(G.cam.x), cy = Math.round(G.cam.y);
  ctx.drawImage(h.bg, -cx, -cy);
  const list = [];
  const vis = (x, y) => x > cx - 30 && x < cx + W + 30 && y > cy - 4 && y < cy + H + 40;
  for (const t of h.trees) if (vis(t.x, t.y)) list.push({ y: t.y, f: () => ctx.drawImage(t.spr.c, t.x - t.spr.ax - cx, t.y - t.spr.ay - cy) });
  for (const r of h.rocks) if (vis(r.x, r.y)) list.push({ y: r.y, f: () => ctx.drawImage(r.spr.c, r.x - r.spr.ax - cx, r.y - r.spr.ay - cy) });
  for (const g of h.golfers) list.push({ y: g.y, f: () => drawGolfer(g, cx, cy) });
  list.push({ y: def.flag.y, f: () => drawFlag(cx, cy) });
  list.push({ y: h.sign.y, f: () => drawSign(cx, cy) });
  list.push({ y: c.y + 5, f: () => drawCart(cx, cy) });
  list.sort((a, b) => a.y - b.y);
  for (const o of list) o.f();

  // Bubbles over golfers.
  for (const g of h.golfers) {
    const x = g.x - cx, y = g.y - cy - 26 + (g.state === 'thirsty' ? Math.round(Math.sin(G.t * 5 + g.x) * 1.5) : 0);
    if (x < -10 || x > W + 10 || y < -10 || y > H + 10) continue;
    drawBubble(x, y, g.state);
    if (g.state === 'thirsty') drawEmote(x + 8, y - 4, g.sit);
  }

  if (prompts) {
    // Pager: arrows to thirsty golfers off screen. The next tee is always marked.
    if (G.upg.pager) {
      for (const g of h.golfers) {
        if (g.state !== 'thirsty') continue;
        const sx = g.x - cx, sy = g.y - cy;
        if (sx < 0 || sx > W || sy < 12 || sy > H) edgeArrow(sx, sy, '#ffe040');
      }
    }
    const sx = h.sign.x - cx, sy = h.sign.y - cy;
    if (sx < 0 || sx > W || sy < 12 || sy > H) edgeArrow(sx, sy, '#ff7088');

    if (!h.ended && (h.near || h.nearSign)) {
      const label = h.near ? `${KEY('SPACE', 'A')}: TALK TO ${h.near.g.name}` : `${KEY('SPACE', 'A')}: NEXT HOLE`;
      const w = Font.width(label) + 12;
      panel(Math.round(W / 2 - w / 2), H - 18, w, 14, { fill: '#2a1830', edge: '#f0c850' });
      txt(label, W / 2, H - 15, '#fff6d8', { align: 'center' });
    }
    drawHUD();
  }
  drawToast();
  drawFloats();
}

// ---------------- Hole intro card ----------------
function stateHoleIntro(dt) {
  drawWorld(false);
  const h = G.hole;
  const slide = Math.min(1, G.st * 4);
  const y = Math.round(lerp(-90, 40, easeOutBounce(slide)));
  board(80, y, 160, 92, 'HOLE ' + h.num);
  txt(h.def.name, W / 2, y + 16, '#fff6d8', { align: 'center', scale: 1 });
  txt(`PAR ${h.par}`, W / 2, y + 28, '#f0c850', { align: 'center' });
  const thirsty = h.golfers.filter(g => g.state === 'thirsty').length;
  txt(`${h.golfers.length} GOLFERS OUT`, W / 2, y + 42, '#c8e0d0', { align: 'center' });
  txt(`${thirsty} LOOK THIRSTY`, W / 2, y + 52, '#c8e0d0', { align: 'center' });
  txt(`${HOLE_TIME} SECONDS`, W / 2, y + 66, '#c8e0d0', { align: 'center' });
  if (G.st > 0.6 && blink(2)) txt(KEY('PRESS SPACE', 'TAP A'), W / 2, y + 78, '#f0c850', { align: 'center' });
  if (G.st > 3.2 || (G.st > 0.4 && (pressed.action || mouse.click))) { Sound.play('select'); setState('play'); }
}
