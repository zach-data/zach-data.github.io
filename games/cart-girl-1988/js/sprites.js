'use strict';
// All pixel art is generated in code: portraits, golfers, carts, trees, drinks.

const INK = '#1a1014';

function flipH(src) {
  const c = makeCanvas(src.width, src.height), g = c.getContext('2d');
  g.translate(src.width, 0);
  g.scale(-1, 1);
  g.drawImage(src, 0, 0);
  return c;
}

function rot90(src, cw) {
  const c = makeCanvas(src.height, src.width), g = c.getContext('2d');
  if (cw) { g.translate(src.height, 0); g.rotate(Math.PI / 2); } else { g.translate(0, src.width); g.rotate(-Math.PI / 2); }
  g.drawImage(src, 0, 0);
  return c;
}

// Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour.
function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  const f = v => clamp(Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt)), 0, 255);
  return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}

// 1px dark outline around every opaque pixel.
function outline(c, col = INK) {
  const g = c.getContext('2d'), w = c.width, h = c.height;
  const img = g.getImageData(0, 0, w, h), s = img.data, out = new Uint8ClampedArray(s);
  const [r, gg, b] = hexToRgb(col);
  const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && s[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (s[i + 3]) continue;
      if (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1)) {
        out[i] = r; out[i + 1] = gg; out[i + 2] = b; out[i + 3] = 255;
      }
    }
  }
  g.putImageData(new ImageData(out, w, h), 0, 0);
  return c;
}

const SKINS = [['#f6d0aa', '#dea680'], ['#eab48c', '#cc8e66'], ['#c98c5c', '#a66a42'], ['#8c5c3a', '#6a412a']];

// ---------- Dialogue portraits (28x36, drawn at 2x) ----------
// mood: 0 frown, 1 neutral, 2 smile.
function buildPortrait(L, mood) {
  const c = makeCanvas(28, 36), g = c.getContext('2d');
  const R = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x + 2, y + 1, w, h); };
  const [sk, skD] = SKINS[L.skin || 0];
  const hair = L.hair, hairD = shade(hair, -0.35), hairH = shade(hair, 0.3);
  const sh = L.shirt, shD = shade(sh, -0.25);

  // Hair that hangs behind the head.
  if (L.big) { R(hair, 1, 4, 22, 20); R(hairD, 1, 21, 22, 2); R(hairH, 3, 6, 2, 1); R(hairH, 19, 6, 2, 1); }
  if (L.long) { R(hairD, 3, 8, 18, 19); R(hair, 4, 8, 16, 18); }
  if (L.jenny) { R(hair, 3, 8, 18, 15); R(hairD, 3, 21, 18, 2); R(hairH, 4, 12, 1, 6); }

  // Shoulders and polo shirt.
  R(shD, 0, 28, 24, 6); R(sh, 1, 27, 22, 7); R(sh, 3, 26, 18, 1);
  R(skD, 9, 21, 6, 5); // neck
  const col = L.collar || '#ffffff';
  R(col, 5, 25, 5, 2); R(col, 14, 25, 5, 2); R(col, 7, 27, 3, 1); R(col, 14, 27, 3, 1);
  R(sk, 10, 25, 4, 2); R(sk, 11, 27, 2, 1);
  R(shD, 12, 28, 1, 5); // placket
  if (L.jenny) { R('#ffffff', 16, 29, 1, 1); R('#ffffff', 18, 29, 1, 1); R('#ffffff', 16, 30, 3, 1); R('#ffffff', 17, 31, 1, 1); } // little heart logo

  // Head.
  for (let y = 5; y <= 22; y++) {
    const t = (y - 13.5) / 8.5;
    const hw = Math.round(7.5 * Math.sqrt(Math.max(0, 1 - t * t)));
    if (hw > 0) R(sk, 12 - hw, y, hw * 2, 1);
  }
  R(skD, 6, 19, 1, 2); R(skD, 17, 19, 1, 2);
  if (!L.jenny) { R(sk, 3, 13, 2, 3); R(skD, 3, 14, 1, 1); R(sk, 19, 13, 2, 3); R(skD, 20, 14, 1, 1); }

  // Hair on top.
  if (L.bald) {
    R(hair, 4, 11, 2, 5); R(hair, 18, 11, 2, 5); R(shade(sk, 0.25), 9, 6, 3, 1);
  } else {
    for (let y = 3; y <= 9; y++) {
      const t = (y - 9) / 6.2;
      const hw = Math.round(8.5 * Math.sqrt(Math.max(0, 1 - t * t)));
      R(hair, 12 - hw, y, hw * 2, 1);
    }
    R(hair, 4, 9, 2, 4); R(hair, 18, 9, 2, 4);
    R(hairH, 8, 4, 5, 1);
  }
  if (L.jenny) {
    // Black bob with blunt bangs.
    R(hair, 4, 9, 16, 2);
    R(hair, 4, 11, 3, 1); R(hair, 8, 11, 3, 1); R(hair, 13, 11, 3, 1); R(hair, 17, 11, 3, 1);
    R(hair, 3, 11, 3, 11); R(hair, 18, 11, 3, 11);
    R(hairH, 9, 9, 3, 1);
  }

  // Eyes.
  const ey = 14;
  if (L.jenny) {
    R(INK, 6, ey - 1, 4, 1); R(INK, 14, ey - 1, 4, 1);
    R('#2a1a24', 7, ey, 2, 3); R('#2a1a24', 15, ey, 2, 3);
    R('#ffffff', 7, ey, 1, 1); R('#ffffff', 15, ey, 1, 1);
    R('#f4a0a0', 5, ey + 4, 2, 1); R('#f4a0a0', 17, ey + 4, 2, 1);
  } else {
    R(L.bald ? skD : hairD, 7, ey - 2, 3, 1); R(L.bald ? skD : hairD, 14, ey - 2, 3, 1);
    R(INK, 8, ey, 2, 2); R(INK, 14, ey, 2, 2);
    R('#ffffff', 8, ey, 1, 1); R('#ffffff', 14, ey, 1, 1);
    if (L.lips) { R(INK, 7, ey - 1, 1, 1); R(INK, 16, ey - 1, 1, 1); }
  }
  if (L.glasses) {
    g.fillStyle = '#2a2a30';
    for (const x of [6, 13]) { g.fillRect(x + 2, ey - 1 + 1, 5, 1); g.fillRect(x + 2, ey + 2 + 1, 5, 1); g.fillRect(x + 2, ey + 1, 1, 3); g.fillRect(x + 6, ey + 1, 1, 3); }
    R('#2a2a30', 11, ey, 2, 1);
  }
  R(skD, 11, ey + 3, 2, 1); // nose

  // Mouth.
  const lip = L.lips || '#a0503a', my = 19;
  if (mood === 2) { R(lip, 9, my - 1, 1, 1); R(lip, 14, my - 1, 1, 1); R(lip, 10, my, 4, 1); if (L.jenny || L.lips) R('#ffffff', 11, my - 1, 2, 1); }
  else if (mood === 0) { R(lip, 10, my, 4, 1); R(lip, 9, my + 1, 1, 1); R(lip, 14, my + 1, 1, 1); }
  else R(lip, 10, my, 4, 1);
  if (L.mustache) { R(L.hair === '#d8d8d8' || L.hair === '#b0b0b0' ? '#c8c8c8' : hairD, 9, my - 2, 6, 1); R(hairD, 8, my - 1, 1, 1); R(hairD, 15, my - 1, 1, 1); }

  // Hats.
  const hc = L.hatCol, hd = hc ? shade(hc, -0.3) : null;
  if (L.hat === 'cap') {
    for (let y = 2; y <= 8; y++) {
      const t = (y - 8) / 6.5;
      const hw = Math.round(8.5 * Math.sqrt(Math.max(0, 1 - t * t)));
      R(hc, 12 - hw, y, hw * 2, 1);
    }
    R(hd, 2, 9, 20, 1); R(shade(hc, 0.3), 9, 3, 4, 1); R(hd, 11, 5, 2, 2);
  } else if (L.hat === 'visor') {
    const vy = L.jenny ? 6 : 7;
    R(hc, 4, vy, 16, 2); R(hd, 2, vy + 2, 20, 1); R(shade(hc, 0.35), 5, vy, 14, 1);
    if (L.jenny) { R('#ffffff', 10, vy, 1, 2); R('#ffffff', 13, vy, 1, 2); R('#ffffff', 11, vy + 1, 2, 1); }
  } else if (L.hat === 'bucket') {
    R(hc, 5, 1, 14, 8); R(hd, 2, 9, 20, 2); R(shade(hc, 0.25), 6, 2, 12, 1); R(hd, 5, 7, 14, 1);
  } else if (L.hat === 'band') {
    R(hc, 4, 8, 16, 2); R(shade(hc, 0.4), 4, 8, 16, 1);
  }
  return outline(c);
}

const portraitCache = {};
function portrait(L, mood, flip) {
  const key = (L.jenny ? 'jenny' : L.hair + L.shirt + L.hatCol + L.skin) + mood + (flip ? 'f' : '');
  if (!portraitCache[key]) {
    const p = buildPortrait(L, mood);
    portraitCache[key] = flip ? flipH(p) : p;
  }
  return portraitCache[key];
}

// ---------- Golfers on the course (12x20) ----------
function buildGolfer(L, frame) {
  const c = makeCanvas(13, 21), g = c.getContext('2d');
  const R = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x + 1, y + 1, w, h); };
  const [sk, skD] = SKINS[L.skin || 0];
  const sh = L.shirt, shD = shade(sh, -0.25), pants = L.pants || '#e8e0c8', hair = L.hair;
  if (L.long || L.big) R(hair, 2, 1, 7, 7);
  R(pants, 3, 11, 2, 5); R(pants, 6, 11, 2, 5); R(shade(pants, -0.25), 3, 11, 5, 1);
  R('#ffffff', 2, 16, 3, 1); R('#ffffff', 6, 16, 3, 1);
  R(sh, 2, 6, 7, 5); R(shD, 2, 10, 7, 1); R(L.collar || '#ffffff', 4, 6, 3, 1);
  R(sk, 3, 1, 5, 5); R(skD, 3, 5, 5, 1);
  R(INK, 4, 3, 1, 1); R(INK, 6, 3, 1, 1);
  if (!L.bald) R(hair, 3, 0, 5, 2); else { R(hair, 3, 2, 1, 2); R(hair, 7, 2, 1, 2); }
  const hc = L.hatCol;
  if (L.hat === 'cap') { R(hc, 3, 0, 5, 2); R(shade(hc, -0.3), 2, 2, 7, 1); }
  else if (L.hat === 'visor') { R(hc, 2, 1, 7, 1); }
  else if (L.hat === 'bucket') { R(hc, 3, -1, 5, 3); R(shade(hc, -0.3), 2, 1, 7, 1); }
  else if (L.hat === 'band') R(hc, 3, 1, 5, 1);
  if (frame === 0) {
    R(sk, 1, 7, 1, 3); R(sk, 9, 7, 1, 3);
    R('#c8c8d4', 9, 10, 1, 6); R('#70707c', 9, 16, 2, 1);
  } else {
    // Club resting on the shoulder.
    R(sk, 1, 7, 1, 2); R(sk, 8, 6, 2, 2);
    R('#c8c8d4', 10, 1, 1, 6); R('#70707c', 10, 0, 2, 1);
  }
  return outline(c);
}
const golferCache = {};
function golferSprite(gf, frame, flip) {
  const key = gf.id + frame + (flip ? 'f' : '');
  if (!golferCache[key]) {
    const s = buildGolfer(gf.look, frame);
    golferCache[key] = flip ? flipH(s) : s;
  }
  return golferCache[key];
}

// ---------- Jenny's beverage cart, top-down, facing right (26x16) ----------
function buildCartTop() {
  const c = makeCanvas(26, 16), g = c.getContext('2d');
  const R = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  R('#1e1e24', 3, 0, 5, 2); R('#1e1e24', 17, 0, 5, 2); R('#1e1e24', 3, 14, 5, 2); R('#1e1e24', 17, 14, 5, 2);
  R('#9a9a92', 1, 2, 24, 12);
  R('#f2f0e6', 1, 2, 23, 11);
  R('#ffffff', 2, 2, 21, 1);
  R('#d8283a', 1, 7, 24, 1); // red racing stripe
  // Cooler on the back.
  R('#2a5ab8', 1, 3, 7, 10); R('#3a7ad8', 2, 3, 5, 9); R('#ffffff', 2, 7, 5, 1);
  // Seat and Jenny.
  R('#c8a070', 8, 4, 4, 8);
  R('#d8283a', 9, 4, 4, 8); // red top (shoulders)
  R('#15121c', 10, 5, 4, 6); R('#3a3450', 11, 6, 1, 2);
  R('#e02a3a', 14, 5, 2, 6); // visor brim
  // Dash and steering wheel.
  R('#3a3a44', 16, 3, 2, 10); R('#202024', 17, 6, 2, 4);
  R('#e8e6dc', 19, 3, 5, 10); R('#ffffff', 19, 3, 5, 1);
  R('#f4e080', 24, 3, 1, 2); R('#f4e080', 24, 11, 1, 2); // headlights
  return { right: c, left: flipH(c), down: rot90(c, true), up: rot90(c, false) };
}

// ---------- Side view cart for the intro and title (52x36) ----------
function buildCartSide() {
  const c = makeCanvas(52, 36), g = c.getContext('2d');
  const R = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  // Canopy roof with fringe.
  R('#a01828', 3, 0, 42, 4); R('#e02a3a', 4, 0, 40, 3); R('#ff6070', 4, 0, 40, 1);
  for (let x = 4; x < 44; x += 4) { R('#ffffff', x, 4, 2, 2); R('#ffffff', x + 2, 4, 2, 1); }
  // Posts.
  R('#8a8a94', 8, 5, 2, 17); R('#8a8a94', 39, 5, 2, 15);
  // Cooler and drinks rack on the back.
  R('#2a5ab8', 1, 12, 10, 9); R('#3a7ad8', 2, 12, 8, 7); R('#ffffff', 2, 15, 8, 1);
  R('#7a5a20', 3, 9, 2, 3); R('#3a7a3a', 6, 9, 2, 3); R('#d02830', 8, 10, 2, 2);
  // Body.
  R('#9a9a92', 1, 21, 49, 7);
  R('#f2f0e6', 1, 20, 48, 7);
  R('#ffffff', 2, 20, 46, 1);
  R('#d8283a', 1, 24, 48, 1);
  R('#f2f0e6', 38, 17, 10, 4); R('#ffffff', 39, 17, 8, 1); // hood
  R('#f4e080', 48, 19, 2, 2); // headlight
  // Seat.
  R('#a07848', 12, 13, 3, 8); R('#c8a070', 13, 17, 14, 3);
  // Jenny.
  R('#d8283a', 18, 10, 7, 8); R('#a01828', 18, 16, 7, 2); // red top
  R('#f6d0aa', 24, 12, 7, 2); // arm to the wheel
  R('#202060', 20, 18, 9, 2); R('#f6d0aa', 28, 18, 2, 3); // shorts and leg
  R('#ffffff', 28, 21, 3, 1);
  R('#f6d0aa', 20, 3, 6, 7); // face
  R('#15121c', 17, 2, 7, 8); R('#15121c', 18, 1, 6, 1); R('#3a3450', 19, 2, 3, 1); // black bob
  R('#15121c', 24, 2, 2, 2);
  R('#e02a3a', 18, 2, 8, 1); R('#e02a3a', 26, 3, 3, 1); // visor
  R(INK, 25, 5, 1, 1); // eye
  R('#f4a0a0', 25, 7, 1, 1); // blush
  // Steering wheel.
  R('#3a3a44', 31, 9, 1, 9); R('#202024', 29, 8, 4, 2);
  // Wheels.
  for (const wx of [11, 40]) {
    R('#1e1e24', wx - 4, 26, 9, 9); R('#1e1e24', wx - 3, 25, 7, 11);
    R('#b8b8c0', wx - 1, 29, 3, 3); R('#ffffff', wx - 1, 29, 1, 1);
  }
  return outline(c);
}

// ---------- Trees and rocks (from the Miles of Golf courses) ----------
function makeOak(seed) {
  const c = makeCanvas(24, 30), g = c.getContext('2d'), rnd = mulberry32(seed);
  g.fillStyle = '#4a2e16'; g.fillRect(10, 17, 4, 12);
  g.fillStyle = '#6e4626'; g.fillRect(11, 17, 2, 12);
  g.fillStyle = '#3a2410'; g.fillRect(9, 28, 6, 1);
  const cx = 12, cy = 11, R = 10.5;
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const a = Math.atan2(dy, dx);
      const r = R + 1.2 * Math.sin(a * 7 + seed) + 0.5 * Math.sin(a * 3 + seed * 2);
      const d = Math.hypot(dx, dy);
      if (d > r) continue;
      let col;
      if (d > r - 1.1) col = '#1c4a22';
      else {
        const l = (-dx * 0.55 - dy * 0.8) / R + (rnd() - 0.5) * 0.35;
        col = l > 0.5 ? '#86d062' : l > 0.12 ? '#55a848' : l > -0.35 ? '#3d8c3c' : '#2b6b31';
      }
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
  }
  return { c, ax: 12, ay: 28 };
}

function makePine(seed) {
  const c = makeCanvas(20, 34), g = c.getContext('2d'), rnd = mulberry32(seed);
  g.fillStyle = '#4a2e16'; g.fillRect(9, 26, 3, 7);
  g.fillStyle = '#3a2410'; g.fillRect(8, 32, 5, 1);
  const tiers = [[0, 10, 1, 5], [6, 18, 2, 7.5], [13, 27, 3, 9.5]];
  for (let y = 0; y < 28; y++) {
    let hw = 0, bottom = false;
    for (const [s, e, a, b] of tiers) {
      if (y >= s && y <= e) {
        const v = a + (y - s) * (b - a) / (e - s);
        if (v > hw) { hw = v; bottom = (y === e); }
      }
    }
    if (!hw) continue;
    for (let x = 0; x < 20; x++) {
      const dx = x + 0.5 - 10;
      if (Math.abs(dx) > hw) continue;
      let col;
      if (Math.abs(dx) > hw - 1 || bottom) col = '#173f24';
      else {
        const l = -dx / hw * 0.6 + (rnd() - 0.5) * 0.4 - y / 60;
        col = l > 0.35 ? '#5fae55' : l > -0.1 ? '#3a8a45' : '#2a6a38';
      }
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
  }
  return { c, ax: 10, ay: 32 };
}

function makeRock(seed) {
  const c = makeCanvas(14, 10), g = c.getContext('2d'), rnd = mulberry32(seed);
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 14; x++) {
      const dx = (x + 0.5 - 7) / 6.5, dy = (y + 0.5 - 6) / 5;
      const d = Math.hypot(dx, dy) + 0.12 * Math.sin(x * 1.7 + seed);
      if (d > 1 || y > 8) continue;
      let col;
      if (d > 0.85 || y === 8) col = '#3a4048';
      else {
        const l = -dx * 0.5 - dy * 0.8 + (rnd() - 0.5) * 0.3;
        col = l > 0.4 ? '#c8ccd0' : l > 0 ? '#9aa0a8' : '#757c86';
      }
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
  }
  g.fillStyle = '#5a8a4a'; g.fillRect(3, 3, 2, 1); g.fillRect(9, 2, 1, 1);
  return { c, ax: 7, ay: 9 };
}

// ---------- Drinks ----------
// Shelf bottle for a pourable ingredient (12x26).
function buildShelfBottle(ing) {
  const c = makeCanvas(12, 26), g = c.getContext('2d');
  const R = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x + 1, y, w, h); };
  R(ing.cap, 3, 0, 4, 2);
  R(ing.glass, 4, 2, 2, 5);
  R(ing.glass, 3, 6, 4, 2);
  R(ing.glass, 1, 8, 8, 17);
  R(shade(ing.glass, 0.4), 2, 9, 1, 14);
  R(shade(ing.glass, -0.3), 8, 9, 1, 15);
  R('#f4ecd8', 1, 13, 8, 7); R(shade(ing.col, -0.2), 2, 15, 6, 1); R(shade(ing.col, -0.2), 2, 17, 4, 1);
  return outline(c);
}

// Cooler item, standing up (14x30).
function buildCoolerItem(d) {
  const c = makeCanvas(16, 31), g = c.getContext('2d');
  const R = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x + 1, y, w, h); };
  if (d.shape === 'bottle') {
    R('#c8a030', 5, 0, 4, 2);
    R(d.glass, 5, 2, 4, 7); R(d.glass, 4, 8, 6, 2); R(d.glass, 2, 10, 10, 20);
    R(shade(d.glass, 0.35), 3, 11, 1, 17);
    R(d.label, 2, 15, 10, 9); R(d.body, 3, 16, 8, 7);
    R(d.label, 5, 4, 4, 2);
  } else if (d.shape === 'can') {
    R('#c8ccd4', 2, 8, 10, 2); R('#e8ecf0', 3, 8, 8, 1);
    R(d.body, 2, 10, 10, 18); R(shade(d.body, 0.3), 3, 10, 1, 18); R(shade(d.body, -0.3), 11, 10, 1, 18);
    R(d.label, 2, 15, 10, 6);
    R('#a8acb4', 2, 28, 10, 2);
  } else {
    R('#2a6ad0', 5, 0, 4, 3);
    R('#d8f0ff', 4, 3, 6, 4); R('#d8f0ff', 2, 7, 10, 23);
    R('#ffffff', 3, 8, 1, 20);
    R('#2a6ad0', 2, 15, 10, 7); R('#ffffff', 4, 17, 6, 1);
  }
  return outline(c);
}

// Garnish icons (12x12).
function buildGarnish(id) {
  const c = makeCanvas(14, 14), g = c.getContext('2d');
  const R = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x + 1, y + 1, w, h); };
  if (id === 'lemon' || id === 'lime') {
    const rind = id === 'lemon' ? '#e8c020' : '#3a9a2a', pulp = id === 'lemon' ? '#fff27a' : '#a8e070';
    g.fillStyle = rind; pixelEllipse(g, 7, 7, 6, 6);
    g.fillStyle = '#fffbe8'; pixelEllipse(g, 7, 7, 5, 5);
    g.fillStyle = pulp; pixelEllipse(g, 7, 7, 4, 4);
    g.fillStyle = '#fffbe8'; g.fillRect(7, 3, 1, 9); g.fillRect(3, 7, 9, 1);
  } else if (id === 'celery') {
    R('#7ac850', 3, 4, 3, 9); R('#a8e070', 4, 4, 1, 9);
    R('#4a9a2a', 1, 0, 3, 3); R('#5ab838', 4, 0, 3, 4); R('#4a9a2a', 6, 1, 3, 2);
  } else {
    R('#3a6a1a', 6, 0, 1, 5); R('#3a6a1a', 7, 0, 3, 1);
    g.fillStyle = '#c8101e'; pixelEllipse(g, 6, 9, 4, 4);
    R('#ff8080', 3, 6, 2, 1);
  }
  return outline(c);
}

const SPR = {
  cart: buildCartTop(),
  cartSide: buildCartSide(),
  oaks: [makeOak(1), makeOak(7), makeOak(13)],
  pines: [makePine(3), makePine(9)],
  rocks: [makeRock(2), makeRock(5), makeRock(8)],
  shelf: Object.fromEntries(ING_IDS.map(id => [id, buildShelfBottle(INGS[id])])),
  cooler: Object.fromEntries(FIND_IDS.map(id => [id, buildCoolerItem(DRINKS[id])])),
  garn: Object.fromEntries(GARN_IDS.map(id => [id, buildGarnish(id)])),
};
