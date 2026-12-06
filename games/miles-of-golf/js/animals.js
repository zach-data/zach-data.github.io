'use strict';
// Ducks and beavers you can hire as helpers, and Biscuit the course dog.

const HELPER_FEE = 10;
const HELPER_JOBS = 5;
const DOG_NAME = 'BISCUIT';

// ---------------- Ducks and beavers ----------------
function animalHelper(h) { return h.animals.find(a => a.mode === 'help'); }

function moveToward(o, tx, ty, sp, dt) {
  const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
  if (d < 1) return true;
  const k = Math.min(1, sp * dt / d);
  o.x += dx * k; o.y += dy * k;
  if (Math.abs(dx) > 0.5) o.face = dx > 0 ? 1 : -1;
  return d < 3;
}

function duckPathPoint(a) {
  return [a.w.x + Math.cos(a.ph) * a.w.rx * 0.5, a.w.y + Math.sin(a.ph) * a.w.ry * 0.45];
}

function updateAnimals(dt) {
  const h = G.hole, p = G.p;
  for (const a of h.animals) {
    a.cool -= dt;
    a.moving = false;
    if (a.mode === 'roam') {
      if (a.kind === 'duck') {
        a.ph += dt * a.sp;
        const [x, y] = duckPathPoint(a);
        a.face = -Math.sin(a.ph) < 0 ? -1 : 1;
        a.x = x; a.y = y;
      } else if (a.wait > 0) a.wait -= dt;
      else {
        a.moving = true;
        if (moveToward(a, a.tx, a.ty, 16, dt)) {
          a.wait = 1 + Math.random() * 3;
          for (let i = 0; i < 20; i++) {
            const nx = a.x + (Math.random() - 0.5) * 160, ny = a.y + (Math.random() - 0.5) * 120;
            if (nx > 40 && nx < h.MW - 40 && ny > 50 && ny < h.MH - 30 && h.terrAt(nx, ny) === T.ROUGH) { a.tx = nx; a.ty = ny; break; }
          }
        }
      }
    } else if (a.mode === 'leave') {
      a.moving = true;
      const [tx, ty] = a.kind === 'duck' ? duckPathPoint(a) : [a.tx, a.ty];
      if (moveToward(a, tx, ty, 50, dt)) a.mode = 'roam';
    } else if (a.mode === 'help') updateHelper(a, dt, h, p);
  }
}

function updateHelper(a, dt, h, p) {
  if (a.hs === 'follow') {
    const tx = p.x + 13, ty = p.y + 3, d = dist(a.x, a.y, tx, ty);
    if (d > 2) { a.moving = true; moveToward(a, tx, ty, clamp(d * 4, 40, 140), dt); }
    // Dart out to a nearby job when you get close to it.
    let best = null, bd = 1e9;
    for (const t of h.tasks) {
      if (t.done || t.claimed || t.club || (p.action && p.action.target === t)) continue;
      const dp = dist(p.x, p.y, t.x, t.y), da = dist(a.x, a.y, t.x, t.y);
      if (dp < 70 && da < 110 && da < bd) { bd = da; best = t; }
    }
    if (best) { a.task = best; best.claimed = a; a.hs = 'dash'; }
  } else if (a.hs === 'dash') {
    if (a.task.done) { a.task.claimed = null; a.task = null; a.hs = 'follow'; return; }
    a.moving = true;
    if (moveToward(a, a.task.x - 6 * a.face, a.task.y, 130, dt)) { a.hs = 'work'; a.workT = 0; a.pt = 0; }
  } else if (a.hs === 'work') {
    a.workT += dt; a.pt -= dt;
    if (a.pt <= 0) { a.pt = 0.1; burst(a.task, 2); if (a.kind === 'beaver' && Math.random() < 0.3) Sound.play('chomp'); }
    if (a.workT >= 1.1) finishHelperTask(a);
  }
}

function finishHelperTask(a) {
  const t = a.task, st = G.stats;
  t.done = true; t.t = 0; t.claimed = null;
  a.task = null; a.hs = 'follow'; a.helped++;
  let val, msg;
  if (t.type === 'earth') {
    st.earth++;
    const item = t.special ? TREASURE_BY_ID[t.special] : rollTreasure();
    val = Math.round((REWARD[item.id] || 0) * 0.5);
    msg = a.name + ' FOUND ' + item.label.replace('JUST ', '') + (val ? ' +$' + val : '');
    burst(t, 10);
    G.popup = { item, t: 0, x: t.x, y: t.y };
    if (item.rare) Sound.play('gem');
  } else {
    val = Math.round(PAY[t.type] * 0.5);
    msg = a.name + ' FIXED A ' + (t.type === 'divot' ? 'DIVOT' : 'PITCH MARK') + '! +$' + val;
    sparkle(t.x, t.y - 2, 6);
  }
  if (val) { addMoney(val); floatText(t.x, t.y - 10, '+$' + val, '#ffe066'); Sound.play('coin'); }
  st.helperJobs = (st.helperJobs || 0) + 1;
  st.helperEarned = (st.helperEarned || 0) + val;
  Sound.play(a.kind === 'duck' ? 'quack' : 'chomp');
  toast(msg, 2.6);
  checkRepairs();
  if (a.helped >= HELPER_JOBS) {
    a.mode = 'leave'; a.retired = true; a.hs = 'follow';
    if (a.kind === 'beaver') { a.tx = clamp(a.x + (Math.random() - 0.5) * 200, 50, G.hole.MW - 50); a.ty = clamp(a.y + 80, 60, G.hole.MH - 40); }
    setTimeout(() => toast(a.kind === 'duck' ? a.name + ' IS OFF TO GO SWIMMING!' : a.name + ' IS OFF TO BUILD A DAM!', 3), 1500);
  }
}

// Bumping into an animal: offer to hire it, or a friendly message.
function checkAnimalTouch() {
  const h = G.hole, p = G.p;
  for (const a of h.animals) {
    if (a.mode === 'help' || a.cool > 0 || dist(p.x, p.y, a.x, a.y) > 11) continue;
    a.cool = 4;
    Sound.play(a.kind === 'duck' ? 'quack' : 'chomp');
    if (a.retired) { toast(a.name + ' IS BUSY HAVING FUN NOW.'); return; }
    const cur = animalHelper(h);
    if (cur) { toast(cur.name + ' IS ALREADY HELPING YOU!'); return; }
    G.offer = { a };
    G.state = 'animalOffer';
    G.sel = 0;
    return;
  }
}

function updateAnimalOffer() {
  const a = G.offer.a;
  const close = () => { G.state = 'play'; a.cool = 5; };
  if (pressed.pause) { close(); return; }
  const c = menuInput(2, W / 2, 116, 12, 150);
  if (c === 1) { Sound.play('select'); close(); }
  else if (c === 0) {
    if (G.money < HELPER_FEE) { Sound.play('nope'); toast('YOU NEED $' + HELPER_FEE + ' TO HIRE ' + a.name + '.'); close(); return; }
    addMoney(-HELPER_FEE);
    a.mode = 'help'; a.hs = 'follow'; a.helped = 0;
    Sound.play('buy');
    toast(a.name + ' IS ON THE JOB!');
    G.state = 'play';
  }
}

function renderAnimalOffer() {
  const a = G.offer.a;
  renderHoleWorld(); renderHoleHUD();
  dim(0.45);
  panel(36, 36, 248, 104);
  const spr = a.kind === 'duck' ? SPR.duckLand : SPR.beaver;
  ctx.drawImage(spr, 50, 56 + Math.round(Math.sin(G.t * 5)), spr.width * 4, spr.height * 4);
  txt(a.name, 64, 86, '#ffe066', { align: 'center', shadow: SH });
  const msg = a.kind === 'duck'
    ? 'QUACK! FOR $' + HELPER_FEE + ' I WILL HELP WITH YOUR CHORES. YOU GET HALF OF WHAT I FIND!'
    : 'HI THERE! FOR $' + HELPER_FEE + ' I WILL CHEW THROUGH YOUR CHORES. YOU GET HALF OF WHAT I FIND!';
  wrapText(msg, 170).forEach((l, i) => txt(l, 102, 46 + i * 10, '#ffffff', { shadow: SH }));
  txt('I CAN DO ' + HELPER_JOBS + ' JOBS.', 102, 46 + 5 * 10, '#9fe0ff', { shadow: SH });
  drawMenu(['YES! HIRE FOR $' + HELPER_FEE, 'NO THANKS'], W / 2, 116, 12);
}

function drawAnimal(a) {
  const h = G.hole, x = Math.round(a.x), y = Math.round(a.y);
  const wet = h.terrAt(x, y) === T.WATER;
  let yoff = a.moving ? -(Math.floor(G.t * 10) % 2) : 0;
  if (a.mode === 'help' && a.hs === 'work') yoff = -Math.round(Math.abs(Math.sin(a.workT * 12)) * 2);
  if (!wet) { ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; pixelEllipse(ctx, x, y, 4, 1); ctx.globalAlpha = 1; }
  if (a.kind === 'duck') {
    const spr = wet ? (a.face < 0 ? SPR.duckL : SPR.duck) : (a.face < 0 ? SPR.duckLandL : SPR.duckLand);
    ctx.drawImage(spr, x - 3, y - 4 + yoff + (wet ? Math.round(Math.sin(G.t * 3 + a.ph)) : 0));
  } else {
    if (wet) {
      ctx.drawImage(a.face < 0 ? SPR.beaverL : SPR.beaver, 0, 0, 10, 3, x - 5, y - 3, 10, 3);
      ctx.fillStyle = '#d6f0ff'; ctx.fillRect(x - 6, y, 12, 1);
    } else ctx.drawImage(a.face < 0 ? SPR.beaverL : SPR.beaver, x - 5, y - 5 + yoff);
  }
  if (a.mode === 'help' && Math.floor(G.t * 1.5) % 4 === 0) txt('@', x - 2, y - 14, '#ff86bd');
  else if (a.mode === 'roam' && !a.retired && G.p && dist(G.p.x, G.p.y, a.x, a.y) < 40) {
    txt('?', x - 2, y - 14 + Math.round(Math.sin(G.t * 6)), '#ffe066', { outline: SH });
  }
}

// ---------------- Biscuit the dog ----------------
function initDog(x, y) {
  G.dogObj = G.dog ? { x: x - 14, y: y + 3, face: 1, moving: false, barkT: 3 + Math.random() * 5, heartT: 2 } : null;
}

// Follows behind (px, py); dir is the leader's facing.
function updateDog(dt, px, py, dir, leaderMoving, gap = 14) {
  const d = G.dogObj;
  if (!d) return;
  const v = DIRV[dir] || [0, 1];
  const tx = px - v[0] * gap + (v[0] === 0 ? -12 : 0), ty = py - v[1] * gap * 0.7 + 3;
  const dd = dist(d.x, d.y, tx, ty);
  if (dd > 220) { d.x = tx; d.y = ty; }
  d.moving = dd > 3;
  if (d.moving) moveToward(d, tx, ty, clamp(dd * 4, 30, 160), dt);
  d.barkT -= dt;
  if (d.barkT <= 0) {
    d.barkT = 7 + Math.random() * 9;
    floatText(d.x, d.y - 12, 'WOOF!', '#ffffff');
    Sound.play('woof');
  }
  if (!d.moving && !leaderMoving) {
    d.heartT -= dt;
    if (d.heartT <= 0) { d.heartT = 2.2; floatText(d.x, d.y - 12, '@', '#ff86bd'); }
  }
}

function drawDog(wet) {
  const d = G.dogObj;
  if (!d) return;
  const x = Math.round(d.x), y = Math.round(d.y);
  const frame = d.moving ? (Math.floor(G.t * 10) % 2 ? 'A' : 'B') : (Math.floor(G.t * 5) % 2 ? 'S' : 'T');
  const spr = SPR.dog[d.face < 0 ? 'left' : 'right'][frame];
  if (wet) {
    ctx.drawImage(spr, 0, 0, 13, 5, x - 6, y - 4 + Math.round(Math.sin(G.t * 4)), 13, 5);
    ctx.fillStyle = '#d6f0ff'; ctx.fillRect(x - 7, y + 1, 14, 1);
    return;
  }
  ctx.globalAlpha = 0.25; ctx.fillStyle = '#000'; pixelEllipse(ctx, x, y, 5, 1); ctx.globalAlpha = 1;
  ctx.drawImage(spr, x - 6, y - 8);
}

function drawSleepingDog(x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#b07a32'; pixelEllipse(ctx, 0, 0, 9, 4);
  ctx.fillStyle = '#dca354'; pixelEllipse(ctx, 0, -1, 8, 3);
  pixelEllipse(ctx, 7, -1, 4, 3);
  ctx.fillStyle = '#b07a32'; ctx.fillRect(5, -4, 3, 2);
  ctx.fillStyle = '#2a1a10'; ctx.fillRect(8, -1, 2, 1); ctx.fillRect(11, 0, 1, 1);
  ctx.fillStyle = '#e04b3a'; ctx.fillRect(4, -2, 1, 3);
  ctx.restore();
  const z = (G.t * 0.8) % 1;
  ctx.globalAlpha = 1 - z;
  txt('Z', x + 10 * s + z * 6, y - 8 * s - z * 10, '#ffffff', { shadow: SH });
  ctx.globalAlpha = 1;
}

// After the shop: bring Biscuit along or let him nap.
function updateDogAsk() {
  const c = menuInput(2, W / 2, 120, 12, 160);
  if (c < 0) return;
  G.dog = c === 0;
  Sound.play(G.dog ? 'woof' : 'select');
  go(() => openLevels('next'));
}

function renderDogAsk() {
  renderShop();
  dim(0.5);
  panel(50, 40, 220, 106);
  txt(DOG_NAME + ' THE COURSE DOG', W / 2, 48, '#ffe066', { align: 'center', shadow: SH });
  if (G.sel === 0) {
    const spr = SPR.dog.right[Math.floor(G.t * 5) % 2 ? 'S' : 'T'];
    ctx.drawImage(spr, W / 2 - 26, 62 - Math.round(Math.abs(Math.sin(G.t * 6)) * 3), 52, 36);
    txt('@', W / 2 + 26, 62, '#ff86bd');
  } else drawSleepingDog(W / 2 - 6, 88, 3);
  txt('WANTS TO COME ALONG!', W / 2, 104, '#ffffff', { align: 'center', shadow: SH });
  drawMenu(['COME ON, ' + DOG_NAME + '!', 'LET HIM SLEEP'], W / 2, 120, 12);
}
