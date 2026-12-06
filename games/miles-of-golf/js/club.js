'use strict';
// The golden golf club: a celebration cutscene and a timing-based practice swing.

// ---------------- Cutscene ----------------
// back: the state to return to. bought: true when it came from the pro shop.
function startClubScene(back = 'play', bought = false) {
  G.cs = { t: 0, parts: [], back, bought };
  G.state = 'clubScene';
  G.sel = 0;
  Sound.play('fanfare');
}

function updateClubScene(dt) {
  const cs = G.cs;
  cs.t += dt;
  if (Math.random() < 0.5) {
    const cols = ['#e8402f', '#ffe066', '#3f86d6', '#3fd17a', '#ffffff', '#b56cf0'];
    cs.parts.push({ x: Math.random() * W, y: -4, vx: (Math.random() - 0.5) * 30, vy: 30 + Math.random() * 40, col: cols[(Math.random() * 6) | 0], life: 5 });
  }
  for (const q of cs.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }
  cs.parts = cs.parts.filter(q => q.life > 0 && q.y < H + 4);
  if (cs.t < 3) { if (cs.t > 0.5 && confirmPressed()) cs.t = 3; return; }
  const c = menuInput(2, W / 2, 156, 11, 140);
  if (c === 0) { Sound.play('select'); go(() => startSwing(cs.back)); }
  else if (c === 1) {
    Sound.play('select');
    G.state = cs.back;
    if (cs.back === 'shop') shopSay('ENJOY THE CLUB! PRESS ' + KEY('G', 'SWING') + ' TO PRACTICE ANY TIME.');
    else toast(KEY('PRESS G', 'TAP SWING') + ' TO PRACTICE ANY TIME.', 3);
  }
}

function renderClubScene() {
  const cs = G.cs, t = cs.t;
  ctx.fillStyle = '#1a1040'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(160, 80);
  ctx.rotate(t * 0.4);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.fillStyle = i % 2 ? 'rgba(255,220,100,0.22)' : 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 260, a, a + Math.PI / 6); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = '#ffe06640'; pixelEllipse(ctx, 160, 80, 34, 34);

  for (const q of cs.parts) { ctx.fillStyle = q.col; ctx.fillRect(Math.round(q.x), Math.round(q.y), 2, 2); }

  const rise = Math.min(t, 1) * 8;
  const bob = t > 1 ? Math.round(Math.sin(t * 4) * 2) : 0;
  const feetY = 148 - rise;
  // Club held high above the head.
  const cy = feetY - 57 - 20 + bob;
  drawIcon('club', 168, cy, 3);
  for (let i = 0; i < 3; i++) {
    const a = t * 3 + i * 2.1;
    drawStar(180 + Math.cos(a) * 18, cy + 10 + Math.sin(a) * 10);
  }
  drawChar(160, feetY, 'down', 'S', bob / 3, 3);

  if (t > 0.5) {
    const k = easeOutBounce(clamp((t - 0.5) / 0.8, 0, 1));
    txt('WOW!', W / 2, Math.round(lerp(-30, 8, k)), '#ffe066', { align: 'center', scale: 3, outline: '#3a2412', ow: 2 });
  }
  if (t > 1.3) txt(cs.bought ? 'YOU BOUGHT A GOLDEN GOLF CLUB!' : 'YOU FOUND A GOLDEN GOLF CLUB!', W / 2, 34, '#ffffff', { align: 'center', outline: '#1a1040' });
  if (t >= 3) {
    panel(90, 150, 140, 26, { alpha: 0.9 });
    drawMenu(['PRACTICE SWING!', 'MAYBE LATER'], W / 2, 156, 11);
  } else if (t > 1.8) {
    txt('IT SHINES LIKE THE SUN!', W / 2, 160, '#ffe066', { align: 'center', outline: '#1a1040' });
  }
  if (t < 0.35) { ctx.globalAlpha = 1 - t / 0.35; ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
}

// ---------------- Practice swing ----------------
const SW = { PX: 1.6, TEE: 56, GY: 142, MAX: 250, ZONE: 0.05 }; // ZONE: half-width of the green sweet spot

function startSwing(back) {
  G.sw = { phase: 'ready', v: 0, power: 0, acc: 0, t: 0, st: 0, ft: 0, yards: 0, carry: 0, T: 1, ballYds: 0, ballH: 0, cam: 0, label: '', back, newBest: false, trail: [] };
  G.state = 'swing';
}

function swingPressed() { return pressed.action || pressed.enter || mouse.click; }

function strike() {
  const s = G.sw;
  const off = s.acc, a = Math.abs(off);
  const factor = a < SW.ZONE ? 1 : 1 - Math.min(0.6, (a - SW.ZONE) * 4);
  s.yards = Math.max(4, Math.round(SW.MAX * s.power * factor * (0.97 + Math.random() * 0.06)));
  s.carry = s.yards * 0.85;
  s.T = 0.8 + s.carry / 120;
  s.label = a >= 0.14 ? 'SHANK!' : a < SW.ZONE ? 'PERFECT!' : off > 0 ? 'SLICE!' : 'HOOK!';
  if (s.power > 0.95 && a < SW.ZONE) s.label = 'MONSTER DRIVE!';
  s.phase = 'strike'; s.st = 0; s.trail = [];
  Sound.play('whoosh');
  setTimeout(() => Sound.play('thwack'), 120);
}

function updateSwing(dt) {
  const s = G.sw;
  s.t += dt;
  if (pressed.pause) { Sound.play('select'); go(() => { G.state = s.back; }); return; }
  switch (s.phase) {
    case 'ready':
      if (swingPressed()) { s.phase = 'power'; s.v = 0; Sound.play('move'); }
      break;
    case 'power':
      s.v += dt * 0.85;
      if (swingPressed()) { s.power = s.v; s.phase = 'acc'; Sound.play('move'); }
      else if (s.v >= 1) { s.v = 1; s.power = 1; s.phase = 'acc'; }
      break;
    case 'acc':
      s.v -= dt * 1.1;
      if (swingPressed()) { s.acc = s.v; strike(); }
      else if (s.v <= -0.15) { s.acc = -0.15; strike(); }
      break;
    case 'strike':
      s.st += dt;
      if (s.st > 0.18) { s.phase = 'flight'; s.ft = 0; }
      break;
    case 'flight': {
      s.ft += dt;
      if (s.ft < s.T) {
        const k = s.ft / s.T;
        s.ballYds = s.carry * k;
        s.ballH = (s.yards * 0.35 + 6) * 4 * k * (1 - k);
      } else {
        const k = Math.min(1, (s.ft - s.T) / 0.9);
        s.ballYds = s.carry + (s.yards - s.carry) * (1 - (1 - k) * (1 - k));
        s.ballH = 0;
        if (k >= 1) {
          s.phase = 'result';
          s.newBest = s.yards > G.bestYards;
          if (s.newBest) { G.bestYards = s.yards; save('milesOfGolfYards', s.yards); Sound.play('cheer'); }
          else Sound.play('coin');
        }
      }
      s.trail.push([s.ballYds, s.ballH]);
      if (s.trail.length > 14) s.trail.shift();
      break;
    }
    case 'result':
      if (swingPressed()) { s.phase = 'ready'; s.v = 0; s.ballYds = 0; s.ballH = 0; s.trail = []; }
      break;
  }
  const target = Math.max(0, SW.TEE + s.ballYds * SW.PX - 120);
  s.cam += (target - s.cam) * Math.min(1, dt * 6);
}

function clubAngle(s) {
  const a0 = Math.PI / 2 - 0.45;
  switch (s.phase) {
    case 'ready': return a0;
    case 'power': return a0 + s.v * 3.5;
    case 'acc': return a0 + s.power * 3.5;
    case 'strike': return lerp(a0 + s.power * 3.5, a0 - 2.6, Math.min(1, s.st / 0.18));
    default: return a0 - 2.6;
  }
}

function renderSwing() {
  const s = G.sw, crs = course(), style = crs.scene;
  for (let i = 0; i < SKY_DAY.length; i++) { ctx.fillStyle = SKY_DAY[i]; ctx.fillRect(0, i * 15, W, 15); }
  ctx.fillStyle = '#fff6c8'; pixelEllipse(ctx, 270 - s.cam * 0.05, 34, 11, 11);
  drawBackdrop(style, false, s.cam);
  for (let i = 0; i < 3; i++) drawCloud(((i * 140 - s.cam * 0.3 + G.t * 4) % 460 + 460) % 460 - 70, 20 + i * 12, false);
  ctx.fillStyle = style === 'ridge' ? '#4a9450' : '#69ad57';
  for (let x = 0; x < W; x++) {
    const wx = x + s.cam * 0.6, h = Math.round(122 + 4 * Math.sin(wx * 0.03));
    ctx.fillRect(x, h, 1, H - h);
  }
  // Fairway with mowing stripes that scroll with the camera.
  const P = crs.pal.fair1 ? [crs.pal.fair1, crs.pal.fair2] : [BASE_PAL.fair1, BASE_PAL.fair2];
  for (let x = 0; x < W; x++) {
    ctx.fillStyle = (Math.floor((x + s.cam) / 20) & 1) ? P[0] : P[1];
    ctx.fillRect(x, SW.GY, 1, 22);
  }
  ctx.fillStyle = crs.pal.rough || BASE_PAL.rough; ctx.fillRect(0, SW.GY + 22, W, H - SW.GY - 22);
  ctx.fillStyle = '#00000030'; ctx.fillRect(0, SW.GY, W, 1);
  // Yardage markers.
  for (let yd = 50; yd <= 350; yd += 50) {
    const x = Math.round(SW.TEE + yd * SW.PX - s.cam);
    if (x < -20 || x > W + 20) continue;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x, SW.GY - 10, 1, 12);
    ctx.fillStyle = yd % 100 ? '#3f86d6' : '#e8402f'; ctx.fillRect(x + 1, SW.GY - 10, 6, 4);
    txt(String(yd), x, SW.GY - 19, '#ffffff', { align: 'center', shadow: SH });
  }
  if (G.bestYards) {
    const x = Math.round(SW.TEE + G.bestYards * SW.PX - s.cam);
    ctx.fillStyle = '#ffe066'; ctx.fillRect(x, SW.GY + 2, 1, 6);
    txt('BEST', x, SW.GY + 10, '#ffe066', { align: 'center', shadow: SH });
  }

  // Golfer and club.
  const gx = Math.round(SW.TEE - 14 - s.cam), gy = SW.GY;
  drawChar(gx, gy, 'right', 'S', 0, 2);
  const a = clubAngle(s);
  const px = gx + 4, py = gy - 15;
  ctx.fillStyle = '#c0c8d0';
  for (let i = 0; i <= 11; i++) ctx.fillRect(Math.round(px + Math.cos(a) * i * 2), Math.round(py + Math.sin(a) * i * 2), 2, 2);
  ctx.fillStyle = '#f5c542'; ctx.fillRect(Math.round(px + Math.cos(a) * 23) - 1, Math.round(py + Math.sin(a) * 23) - 1, 4, 3);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(gx + 16, gy - 2, 1, 2); // tee

  // Ball and its trail.
  const preHit = s.phase === 'ready' || s.phase === 'power' || s.phase === 'acc' || (s.phase === 'strike' && s.st < 0.1);
  if (preHit) drawBall(gx + 15, gy - 4);
  else {
    ctx.fillStyle = '#ffffff60';
    for (const [yd, h] of s.trail) ctx.fillRect(Math.round(SW.TEE + yd * SW.PX - s.cam), Math.round(gy - 3 - h), 1, 1);
    const bx = SW.TEE + s.ballYds * SW.PX - s.cam;
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#000'; ctx.fillRect(Math.round(bx), gy, 3, 1); ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(bx), Math.round(gy - 3 - s.ballH), 2, 2);
  }

  // HUD.
  ctx.fillStyle = 'rgba(12,24,16,0.75)'; ctx.fillRect(0, 0, W, 13);
  drawIcon('club', 3, 3);
  txt('PRACTICE SWING', 14, 3, '#ffe066', { shadow: SH });
  txt('LONGEST: ' + G.bestYards + ' YDS', W - 4, 3, '#bff5d0', { align: 'right', shadow: SH });
  if (s.phase === 'flight') txt(Math.round(s.ballYds) + ' YDS', W / 2, 24, '#ffffff', { align: 'center', scale: 2, outline: SH });

  if (s.phase === 'ready' || s.phase === 'power' || s.phase === 'acc') {
    panel(40, 148, 240, 28, { alpha: 0.9 });
    const bx = v => Math.round(56 + (v + 0.15) / 1.15 * 208);
    ctx.fillStyle = '#0e1c14'; ctx.fillRect(56, 153, 208, 9);
    const pv = s.phase === 'power' ? s.v : s.phase === 'acc' ? s.power : 0;
    for (let x = bx(0); x < bx(pv); x++) {
      const k = (x - bx(0)) / (bx(1) - bx(0));
      ctx.fillStyle = k > 0.85 ? '#e8402f' : k > 0.6 ? '#f0a030' : '#ffe066';
      ctx.fillRect(x, 154, 1, 7);
    }
    ctx.fillStyle = '#3fd17a'; ctx.fillRect(bx(-SW.ZONE), 153, bx(SW.ZONE) - bx(-SW.ZONE), 9);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(bx(0), 152, 1, 11);
    if (s.phase !== 'ready') { ctx.fillStyle = '#ffffff'; ctx.fillRect(bx(s.v) - 1, 150, 3, 15); ctx.fillStyle = SH; ctx.fillRect(bx(s.v), 151, 1, 13); }
    const P = KEY('PRESS SPACE', 'TAP');
    const help = s.phase === 'ready' ? P + ' TO START YOUR SWING'
      : s.phase === 'power' ? P + ' TO SET YOUR POWER' : P + ' IN THE GREEN ZONE!';
    txt(help, W / 2, 165, '#ffffff', { align: 'center', shadow: SH });
  }
  if (s.phase === 'result') {
    panel(70, 40, 180, 64, { alpha: 0.92 });
    const col = s.label === 'PERFECT!' || s.label === 'MONSTER DRIVE!' ? '#3fd17a' : s.label === 'SHANK!' ? '#ff7a5c' : '#ffe066';
    txt(s.label, W / 2, 47, col, { align: 'center', scale: 2, shadow: SH });
    txt(s.yards + ' YARDS', W / 2, 66, '#ffffff', { align: 'center', shadow: SH });
    if (s.newBest && blink()) txt('NEW RECORD!', W / 2, 77, '#ffe066', { align: 'center', shadow: SH });
    txt(KEY('SPACE: AGAIN   ESC: BACK', 'TAP: AGAIN   MENU: BACK'), W / 2, 90, '#9fe0ff', { align: 'center', shadow: SH });
  } else if (s.phase !== 'flight') {
    txt(KEY('ESC: BACK', 'MENU: BACK'), W - 4, 16, 'rgba(255,255,255,0.7)', { align: 'right' });
  }
}
