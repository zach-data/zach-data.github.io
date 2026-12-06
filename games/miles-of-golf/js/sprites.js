'use strict';
// All pixel art is defined here as text grids or generated procedurally.

function makeSprite(rows, pal, name) {
  const h = rows.length, w = rows[0].length;
  rows.forEach((r, i) => {
    if (r.length !== w) console.warn('Sprite row width mismatch', name, i, r.length, w);
  });
  const c = makeCanvas(w, h), g = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const col = pal[rows[y][x]];
      if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
    }
  }
  return c;
}

function flipH(src) {
  const c = makeCanvas(src.width, src.height), g = c.getContext('2d');
  g.translate(src.width, 0);
  g.scale(-1, 1);
  g.drawImage(src, 0, 0);
  return c;
}

// ---------- Miles ----------
const MILES_PAL = {
  k: '#2b1d14', r: '#e04b3a', R: '#a8322a', w: '#ff9a8a',
  h: '#7a4a26', s: '#f5c9a0', S: '#dc9f72', e: '#2b1d14',
  b: '#3f86d6', B: '#2c63a8', p: '#d8b878', o: '#6b4426',
};

const HEAD_DOWN = [
  '...kkkkkk...',
  '..krrrrrrk..',
  '.krrrrwrrrk.',
  '.kRRRRRRRRk.',
  '.khsssssshk.',
  '.kssessessk.',
  '.kSssssssSk.',
  '..kssSSssk..',
];
const HEAD_UP = [
  '...kkkkkk...',
  '..krrrrrrk..',
  '.krrrrrrrrk.',
  '.krrrrrrrrk.',
  '.khhhhhhhhk.',
  '.khhhhhhhhk.',
  '.kshhhhhhsk.',
  '..khhhhhhk..',
];
const HEAD_SIDE = [
  '...kkkkkk...',
  '..krrrrrrk..',
  '.krrrrrwrrk.',
  '.kRRRRRRRRRk',
  '.khhhssssk..',
  '.khhsssesk..',
  '.khSssssssk.',
  '..kssssSk...',
];
const BODY_FRONT = [
  '..kbbbbbbk..',
  '.kbbbbbbbbk.',
  'kbbbbbbbbbbk',
  'ksBbbbbbbBsk',
  '.kppppppppk.',
  '.kpppkkpppk.',
];
const BODY_SIDE = [
  '...kbbbbk...',
  '..kbbbbbbk..',
  '..kbbbbbbk..',
  '..kbbsbbbk..',
  '..kppppppk..',
  '..kppkpppk..',
];
const LEGS_FRONT = {
  S: ['.kppk..kppk.', '.kook..kook.'],
  A: ['.kppk..kook.', '.kook.......'],
  B: ['.kook..kppk.', '.......kook.'],
};
const LEGS_SIDE = {
  S: ['..kppkkppk..', '..kook.kook.'],
  A: ['..kppk.kppk.', '.kook...kook'],
  B: ['...kpppk....', '...koook....'],
};

// ---------- Sophia ----------
// Taller "chibi" head: long black hair, a pink bow, and big round purple glasses.
const SOPHIA_PAL = {
  k: '#2b1d14', h: '#1c1824', H: '#4e4862', s: '#f6d2b4', S: '#dba98a', p: '#f7a0b8',
  g: '#b04fd0', l: '#d6f0ff', w: '#ffffff', e: '#2b1d14', m: '#d0506e',
  b: '#ff86bd', B: '#d85d98', q: '#ffffff', Q: '#cfd4e6', o: '#8a4ac8', r: '#ff4f8b',
};
const S_DOWN = [
  '...kkkkkk...',
  '..khhhhhhkrr',
  '.khhHHhhhhrr',
  'khhhhhhhhhhk',
  'hggggssggggh',
  'hgweggggewgh',
  'hglegssgelgh',
  'hggggssggggh',
  'hhpssssssphh',
  '.hkssmmsskh.',
  'hkbbbbbbbbkh',
  'hkbbbbbbbbkh',
  'hsBbbbbbbBsh',
  '.kqqqqqqqqk.',
  'kqQqqQqqQqqk',
];
const S_UP = [
  '...kkkkkk...',
  'rrkhhhhhhk..',
  'rrhhhhHhhhk.',
  'khhhhhhhhhhk',
  'khhhHhhhhhhk',
  'khhhhhhhhhhk',
  'khhhhhhhhhhk',
  'khhhhhhhhhhk',
  'khhhhhhhhhhk',
  'khhhhhhhhhhk',
  'kbhhhhhhhhbk',
  'kbhhhhhhhhbk',
  'ksbhhhhhhbsk',
  '.kqqqqqqqqk.',
  'kqQqqQqqQqqk',
];
const S_SIDE = [
  '...kkkkkk...',
  'rrkhhhhhhk..',
  'rrhhhHHhhhk.',
  '.khhhhhhhhhk',
  '.khhhhgggg..',
  '.khhhhgwegs.',
  '.khhhhglegs.',
  '.khhhhgggg..',
  '.khhhhspsss.',
  '.khhhhssmk..',
  '.hhkbbbbk...',
  '.hhkbbbbbk..',
  '.hhkbbsbbk..',
  '..kqqqqqqk..',
  '.kqQqqQqqQk.',
];
const S_LEGS_FRONT = {
  S: ['...ks..sk...', '..kook.kook.'],
  A: ['...ks..kook.', '..kook......'],
  B: ['..kook..sk..', '.......kook.'],
};
const S_LEGS_SIDE = {
  S: ['...ks.ks....', '..kook.kook.'],
  A: ['...ks..ks...', '..kook..kook'],
  B: ['....kss.....', '....kook....'],
};

// shades: [x, y, w, h] in the 14-wide character canvas (sprite drawn at x=1, y=3).
// capeY: canvas row where the shoulders start.
const CHARACTERS = {
  miles: {
    id: 'miles', name: 'MILES', his: 'HIS', hair: '#7a4a26', pal: MILES_PAL, capeY: 11,
    shades: { down: [4, 8, 6, 1], right: [7, 8, 3, 1], left: [4, 8, 3, 1] },
    rows: {
      down: [...HEAD_DOWN, ...BODY_FRONT], up: [...HEAD_UP, ...BODY_FRONT], side: [...HEAD_SIDE, ...BODY_SIDE],
    },
    legs: { front: LEGS_FRONT, side: LEGS_SIDE },
  },
  sophia: {
    id: 'sophia', name: 'SOPHIA', his: 'HER', hair: '#1c1824', pal: SOPHIA_PAL, capeY: 13,
    shades: { down: [2, 7, 10, 4], right: [7, 7, 4, 4], left: [3, 7, 4, 4] },
    rows: { down: S_DOWN, up: S_UP, side: S_SIDE },
    legs: { front: S_LEGS_FRONT, side: S_LEGS_SIDE },
  },
};

function buildChar(d) {
  const out = { down: {}, up: {}, right: {}, left: {} };
  for (const f of ['S', 'A', 'B']) {
    out.down[f] = makeSprite([...d.rows.down, ...d.legs.front[f]], d.pal, d.id + 'down' + f);
    out.up[f] = makeSprite([...d.rows.up, ...d.legs.front[f]], d.pal, d.id + 'up' + f);
    out.right[f] = makeSprite([...d.rows.side, ...d.legs.side[f]], d.pal, d.id + 'side' + f);
    out.left[f] = flipH(out.right[f]);
  }
  return out;
}

// Grown-up golfers at the range and the shopkeeper reuse the kid template with new colours.
const GOLFER_PALS = [
  { r: '#ffffff', R: '#c8c8c8', w: '#ffffff', b: '#e8e8e8', B: '#b8b8c0', p: '#3a3a4a' },
  { r: '#2a4a8a', R: '#1a3060', w: '#4a6aaa', b: '#f0a030', B: '#c07818', p: '#d8d0c0' },
  { r: '#202020', R: '#000000', w: '#404040', b: '#40a060', B: '#2a7a48', p: '#606878', s: '#b07850', S: '#8a5a38' },
  { r: '#d04080', R: '#902858', w: '#f070a0', b: '#80c8f0', B: '#5098c8', p: '#ffffff', h: '#e0c070' },
  { r: '#e8e0c0', R: '#b8b090', w: '#ffffff', b: '#d04040', B: '#a02828', p: '#2a3a5a', h: '#c0c0c0' },
];
function buildGolfers() {
  return GOLFER_PALS.map((o, i) => {
    const right = makeSprite([...HEAD_SIDE, ...BODY_SIDE, ...LEGS_SIDE.S], { ...MILES_PAL, ...o }, 'golfer' + i);
    return { right, left: flipH(right) };
  });
}
function buildShopkeeper() {
  return makeSprite([...HEAD_DOWN, ...BODY_FRONT, ...LEGS_FRONT.S],
    { ...MILES_PAL, r: '#2e7d4f', R: '#1e5a38', w: '#5aa878', h: '#b0b0b0', b: '#f0e0b0', B: '#c8b080' }, 'keeper');
}

function rot90(src, cw) {
  const c = makeCanvas(src.height, src.width), g = c.getContext('2d');
  if (cw) { g.translate(src.height, 0); g.rotate(Math.PI / 2); } else { g.translate(0, src.width); g.rotate(-Math.PI / 2); }
  g.drawImage(src, 0, 0);
  return c;
}

// Ball-picker cart, top-down, facing right. Picker gang on the front, cage over the driver.
function buildCart(hair) {
  const c = makeCanvas(22, 16), g = c.getContext('2d');
  g.fillStyle = '#1e1e24';
  g.fillRect(3, 0, 5, 2); g.fillRect(12, 0, 5, 2); g.fillRect(3, 14, 5, 2); g.fillRect(12, 14, 5, 2);
  g.fillStyle = '#8a6a10'; g.fillRect(1, 2, 17, 12);
  g.fillStyle = '#f2c230'; g.fillRect(2, 2, 15, 11);
  g.fillStyle = '#ffe27a'; g.fillRect(2, 2, 15, 1);
  g.fillStyle = '#d8a820'; g.fillRect(13, 3, 4, 10);
  g.fillStyle = '#3a3a44'; g.fillRect(4, 4, 7, 8);
  g.fillStyle = hair; g.fillRect(6, 6, 4, 4);
  g.fillStyle = '#5a6270';
  for (let x = 3; x <= 12; x += 3) g.fillRect(x, 3, 1, 10);
  g.fillRect(3, 3, 10, 1); g.fillRect(3, 12, 10, 1);
  g.fillStyle = '#4a4f58'; g.fillRect(18, 0, 1, 16);
  for (let y = 0; y < 16; y += 3) {
    g.fillStyle = '#b8c0c8'; g.fillRect(19, y, 3, 2);
    g.fillStyle = '#6a7078'; g.fillRect(19, y + 2, 3, 1);
  }
  return { right: c, left: flipH(c), down: rot90(c, true), up: rot90(c, false) };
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

// ---------- Treasure icons (8x8) ----------
const GEM_ROWS = [
  '..kkkk..',
  '.kwccck.',
  'kwccccck',
  'kcccccCk',
  '.kcccCk.',
  '..kcCk..',
  '...kk...',
  '........',
];
function gem(c, C) { return makeSprite(GEM_ROWS, { k: '#1a1a2a', w: '#ffffff', c, C }, 'gem'); }

function buildIcons() {
  return {
    emerald: gem('#3fd17a', '#1f8a4a'),
    sapphire: gem('#4f86f7', '#2a4fb0'),
    amethyst: gem('#b56cf0', '#7a3ab0'),
    ruby: gem('#f2445e', '#a81f38'),
    diamond: gem('#e6fbff', '#8fcfe6'),
    coin: makeSprite([
      '..kkkk..',
      '.kyyyyk.',
      'kyywyyYk',
      'kyywyyYk',
      'kyywyyYk',
      'kyyyyYYk',
      '.kYYYYk.',
      '..kkkk..',
    ], { k: '#7a5a1a', y: '#f5c542', Y: '#c8962a', w: '#fff6c0' }, 'coin'),
    ball: makeSprite([
      '..kkkk..',
      '.kwwwwk.',
      'kwwgwwwk',
      'kwwwwgwk',
      'kwgwwwwk',
      'kwwwwwgk',
      '.kgwwgk.',
      '..kkkk..',
    ], { k: '#5a6470', w: '#ffffff', g: '#c8d0d8' }, 'ball'),
    chest: makeSprite([
      '.kkkkkk.',
      'kbbbbbbk',
      'kBBBBBBk',
      'kyyyyyyk',
      'kbbyybbk',
      'kbbbbbbk',
      'kBBBBBBk',
      '.kkkkkk.',
    ], { k: '#3a2412', b: '#a8692e', B: '#7a4a1e', y: '#f5c542' }, 'chest'),
    club: makeSprite([
      '......gk',
      '.....gk.',
      '....gk..',
      '...gk...',
      '..gk....',
      'YYk.....',
      'YYYk....',
      '.kk.....',
    ], { k: '#5a6470', g: '#e0e8f0', Y: '#f5c542' }, 'club'),
    goblin: makeSprite([
      'g.kkkk.g',
      'gkGGGGkg',
      'kGyGGyGk',
      'kGGGGGGk',
      'kppyyppk',
      'kGGGGGGk',
      'kGwGwGwk',
      '.kkkkkk.',
    ], { k: '#1a2a14', g: '#9be05a', G: '#3f7a2e', y: '#ffe94a', p: '#7a3ab0', w: '#ffffff' }, 'goblin'),
    worm: makeSprite([
      '........',
      '........',
      '..pp....',
      '.pPPp..p',
      'pP..Ppp.',
      'p.......',
      '........',
      '........',
    ], { p: '#f08aa0', P: '#c8607a' }, 'worm'),
  };
}

// ---------- Ground objects ----------
function buildEarth() {
  return makeSprite([
    '...cccc...',
    '..cbbbbc..',
    '.cbbgbbbb.',
    'abbbbbbgba',
    '.aaaaaaaa.',
  ], { a: '#5a3b22', b: '#8a5d36', c: '#b07c4a', g: '#b0b0a0' }, 'earth');
}
function buildDug() {
  return makeSprite([
    '.aaaaaaaa.',
    'abkkkkkkba',
    'abkkkkkkba',
    '.aaaaaaaa.',
  ], { a: '#8a5d36', b: '#5a3b22', k: '#2e1c10' }, 'dug');
}
function buildDuckLand() {
  return makeSprite([
    '....ww.',
    '....wko',
    'wwwwww.',
    '.wwwww.',
    '..o.o..',
  ], { w: '#ffffff', k: '#222222', o: '#f0a020' }, 'duckLand');
}
function buildBeaver() {
  return makeSprite([
    '....bbbb..',
    '..bbbbbbkb',
    'TTbbbbbbbn',
    'TTbbbbbbw.',
    'TTbBbbBb..',
    '...o..o...',
  ], { b: '#8a5a30', B: '#6a4224', T: '#4a3020', k: '#111111', n: '#2a1a10', w: '#ffffff', o: '#3a2414' }, 'beaver');
}
const DOG_BODY = {
  up: ['.........BB..', '........bbbb.', 'b.......bkbbk', '.b.....cbbbr.'],
  down: ['.........BB..', '........bbbb.', '........bkbbk', 'bb.....cbbbr.'],
};
const DOG_TORSO = ['..bbbbbbcw...', '..bBbbbbbw...', '..BbbbbbbB...'];
const DOG_LEGS = {
  run1: ['..b.b...b.b..', '..B.B...B.B..'],
  run2: ['.b...b.b...b.', '.B...B.B...B.'],
  sit: ['..bb....bb...', '..BB....BB...'],
};
function buildDog() {
  const pal = { b: '#dca354', B: '#b07a32', k: '#2a1a10', c: '#e04b3a', w: '#f6e0b0', r: '#ff6f8f' };
  const mk = (tail, legs) => makeSprite([...DOG_BODY[tail], ...DOG_TORSO, ...DOG_LEGS[legs]], pal, 'dog');
  const right = { A: mk('up', 'run1'), B: mk('down', 'run2'), S: mk('up', 'sit'), T: mk('down', 'sit') };
  const left = {};
  for (const k in right) left[k] = flipH(right[k]);
  return { right, left };
}
function buildDuck() {
  return makeSprite([
    '....ww.',
    '....wko',
    'wwwwww.',
    '.wwwww.',
    '..bbb..',
  ], { w: '#ffffff', k: '#222222', o: '#f0a020', b: '#a8dcf7' }, 'duck');
}

// ---------- Trees (procedural pixel art) ----------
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

const SPR = {
  chars: { miles: buildChar(CHARACTERS.miles), sophia: buildChar(CHARACTERS.sophia) },
  carts: { miles: buildCart(CHARACTERS.miles.hair), sophia: buildCart(CHARACTERS.sophia.hair) },
  golfers: buildGolfers(),
  keeper: buildShopkeeper(),
  rocks: [makeRock(2), makeRock(5), makeRock(8)],
  icons: buildIcons(),
  earth: buildEarth(),
  dug: buildDug(),
  duck: buildDuck(),
  oaks: [makeOak(1), makeOak(7), makeOak(13)],
  pines: [makePine(3), makePine(9)],
};
SPR.duckL = flipH(SPR.duck);
SPR.duckLand = buildDuckLand();
SPR.duckLandL = flipH(SPR.duckLand);
SPR.beaver = buildBeaver();
SPR.beaverL = flipH(SPR.beaver);
SPR.dog = buildDog();
