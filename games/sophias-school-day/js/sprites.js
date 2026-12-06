'use strict';
// Pixel art. Sophia and Miles are the same sprites as in Miles of Golf.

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
// Long black hair, a pink bow, and big round glasses.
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

const CHARACTERS = {
  sophia: {
    id: 'sophia', name: 'SOPHIA', age: 10, grade: 4, gradeName: '4TH GRADE', pal: SOPHIA_PAL,
    rows: { down: S_DOWN, up: S_UP, side: S_SIDE },
    legs: { front: S_LEGS_FRONT, side: S_LEGS_SIDE },
  },
  miles: {
    id: 'miles', name: 'MILES', age: 8, grade: 2, gradeName: '2ND GRADE', pal: MILES_PAL,
    rows: { down: [...HEAD_DOWN, ...BODY_FRONT], up: [...HEAD_UP, ...BODY_FRONT], side: [...HEAD_SIDE, ...BODY_SIDE] },
    legs: { front: LEGS_FRONT, side: LEGS_SIDE },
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

// ---------- Classmates ----------
const KID_SKIN = [['#f5c9a0', '#dc9f72'], ['#e0ac80', '#b98050'], ['#b07850', '#8a5a38'], ['#8a5a3a', '#6a4028'], ['#f6d2b4', '#dba98a']];
const KID_HAIR = ['#2b1d14', '#7a4a26', '#e0c070', '#c0502a', '#1c1824', '#5a3a20', '#3a2a1a'];
const KID_SHIRTS = [['#3fb26a', '#2a8048'], ['#f0a030', '#c07818'], ['#8a6ad8', '#6448b0'], ['#e05050', '#a83434'], ['#30b0c8', '#2080a0'], ['#f070a0', '#c84c7c'], ['#f2e040', '#c8b420'], ['#5a7ae0', '#3a58b8']];
const KID_PANTS = ['#3a4a7a', '#5a4a3a', '#2a2a3a', '#7a6a5a', '#4a6a8a'];

function kidPal(seed, girl) {
  const r = mulberry32(seed * 977 + 13);
  const pick = a => a[Math.floor(r() * a.length)];
  const [s, S] = pick(KID_SKIN), h = pick(KID_HAIR), [b, B] = pick(KID_SHIRTS);
  if (girl) {
    const [q, Q] = pick(KID_SHIRTS);
    const glasses = r() < 0.3;
    return { ...SOPHIA_PAL, s, S, h, H: h, b, B, q, Q, r: pick(KID_SHIRTS)[0], g: glasses ? '#2b1d14' : s, l: glasses ? '#d6f0ff' : s, p: S, o: '#4a3a2a' };
  }
  return { ...MILES_PAL, s, S, h, r: h, R: h, w: h, b, B, p: pick(KID_PANTS), o: '#3a2a1a' };
}
const kidCache = {};
function kidLook(seed, girl) {
  const k = seed + (girl ? 'g' : 'b');
  if (!kidCache[k]) kidCache[k] = buildChar({ ...(girl ? CHARACTERS.sophia : CHARACTERS.miles), id: 'kid' + k, pal: kidPal(seed, girl) });
  return kidCache[k];
}

// Bullies: frowny eyebrows and dark clothes.
const BULLY_HEAD_DOWN = HEAD_DOWN.map((r, i) => (i === 4 ? '.khsksskshk.' : r));
const BULLY_HEAD_SIDE = HEAD_SIDE.map((r, i) => (i === 4 ? '.khhhssksk..' : r));
const BULLY_PALS = [
  { r: '#2a2a2a', R: '#111111', w: '#4a4a4a', h: '#2a1a10', b: '#8a2a2a', B: '#601c1c', p: '#2a2a3a' },
  { r: '#5a2a6a', R: '#3a1a4a', w: '#7a4a8a', h: '#5a3a20', b: '#3a3a3a', B: '#202020', p: '#4a3a2a', s: '#b07850', S: '#8a5a38' },
  { r: '#7a5a20', R: '#5a3a10', w: '#9a7a40', h: '#7a5a20', b: '#2a4a2a', B: '#1a301a', p: '#2a2a2a', s: '#e0ac80', S: '#b98050' },
  { r: '#202a4a', R: '#101830', w: '#3a4a6a', h: '#1c1824', b: '#6a2a4a', B: '#4a1a30', p: '#3a3a3a', s: '#8a5a3a', S: '#6a4028' },
];
function bullyLook(i) {
  return buildChar({
    ...CHARACTERS.miles, id: 'bully' + i, pal: { ...MILES_PAL, ...BULLY_PALS[i % BULLY_PALS.length] },
    rows: { down: [...BULLY_HEAD_DOWN, ...BODY_FRONT], up: [...HEAD_UP, ...BODY_FRONT], side: [...BULLY_HEAD_SIDE, ...BODY_SIDE] },
  });
}

// ---------- Grown-ups (taller versions of the kid sprites) ----------
const TEACHER_LOOKS = {
  math: { base: 'woman', pal: { h: '#6a3a1a', H: '#8a5a30', g: '#c03040', l: '#d6f0ff', b: '#4a9a5a', B: '#2f7040', q: '#6a6a7a', Q: '#4a4a5a', r: '#6a3a1a', o: '#3a2a1a' } },
  reading: { base: 'man', mustache: true, pal: { r: '#b8b8b8', R: '#909090', w: '#d8d8d8', h: '#b8b8b8', b: '#8a5a3a', B: '#6a4028', p: '#3a3a4a', m: '#9a9a9a' } },
  science: { base: 'woman', pal: { h: '#c8502a', H: '#e07040', g: '#3a7ad0', l: '#d6f0ff', b: '#f4f4f4', B: '#c8c8d0', q: '#f4f4f4', Q: '#c8c8d0', r: '#c8502a', o: '#3a3a3a' } },
  library: { base: 'woman', pal: { h: '#d8d8e0', H: '#ffffff', g: '#7a4ac0', l: '#d6f0ff', b: '#8a5ac8', B: '#6a3ea8', q: '#4a4a6a', Q: '#3a3a5a', r: '#8a5ac8', o: '#3a2a1a' } },
  coding: { base: 'woman', pal: { h: '#1c1824', H: '#4e4862', g: '#2b1d14', l: '#bff0d0', b: '#2aa8a0', B: '#1a8078', q: '#3a3a5a', Q: '#2a2a4a', r: '#2aa8a0', s: '#e0ac80', S: '#b98050', o: '#2a2a2a' } },
  music: { base: 'woman', pal: { h: '#8a3a20', H: '#b05a30', b: '#f2c838', B: '#c8a020', q: '#f2c838', Q: '#c8a020', r: '#e05080', s: '#b07850', S: '#8a5a38', o: '#6a3a1a' } },
  art: { base: 'man', splat: true, pal: { r: '#7a3ab0', R: '#5a2a88', w: '#9a5ad0', h: '#1c1824', b: '#e8e0d0', B: '#c0b8a8', p: '#3a3a4a' } },
  pe: { base: 'woman', pal: { h: '#e8c060', H: '#f8e090', b: '#d83a3a', B: '#a82828', q: '#2a3a8a', Q: '#1a2a6a', r: '#ffffff', o: '#f4f4f4' } },
  lunch: { base: 'woman', pal: { h: '#f4f4f4', H: '#ffffff', b: '#ffffff', B: '#d0d0d0', q: '#7ac0e0', Q: '#5aa0c0', r: '#7ac0e0', s: '#e0ac80', S: '#b98050' } },
};

function buildAdult(look, name) {
  let rows, pal;
  if (look.base === 'man') {
    const b = BODY_FRONT;
    const head = look.mustache ? HEAD_DOWN.map((r, i) => (i === 7 ? '..ksmmmmsk..' : r)) : HEAD_DOWN;
    rows = [...head, b[0], b[1], b[2], b[2], b[3], b[4], b[4], b[5], '.kppk..kppk.', '.kppk..kppk.', '.kook..kook.'];
    pal = { ...MILES_PAL, ...look.pal };
  } else {
    const s = S_DOWN;
    rows = [...s.slice(0, 10), s[10], s[11], s[11], s[12], s[13], s[13], s[14], '...ks..sk...', '...ks..sk...', '..kook.kook.'];
    pal = { ...SOPHIA_PAL, ...look.pal };
    if (!look.pal.g) { pal.g = pal.s; pal.l = pal.s; }
  }
  const c = makeSprite(rows, pal, name);
  if (look.splat) {
    const g = c.getContext('2d');
    [[3, 10, '#e04b3a'], [8, 11, '#3a7ad0'], [5, 13, '#f2c838'], [9, 14, '#3fb26a'], [4, 15, '#e04b3a']].forEach(([x, y, col]) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); });
  }
  return c;
}

// ---------- Pets ----------
const CAT_A = [
  '.........o.o.',
  '........ooooo',
  'o.......oeoeo',
  'o.......oonoo',
  '.o.oooooooww.',
  '..ooOooOoow..',
  '...ooooooo...',
  '...o.o..o.o..',
  '...O.O..O.O..',
];
const CAT_B = [
  '.........o.o.',
  '........ooooo',
  '.o......oeoeo',
  'o.......oonoo',
  'o..oooooooww.',
  '..ooOooOoow..',
  '...ooooooo...',
  '..o..o.o..o..',
  '..O..O.O..O..',
];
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
const BIRD_A = [
  '..BB......',
  '..BBB.bb..',
  '...BBbbeby',
  '....bbbbb.',
  'bb.bbbbbb.',
  '.bbbwwbbb.',
  '..bbbbbb..',
  '....o.o...',
];
const BIRD_B = [
  '..........',
  '......bb..',
  '.....bbeby',
  '....bbbbb.',
  'bbbbBBbbb.',
  '.bbbwBBbb.',
  '..bbbBbb..',
  '....o.o...',
];
const DRAGON_A = [
  '...WW.........',
  '..WwwW....g.g.',
  '..WwwwW..ggggg',
  '...WwwW..ggegg',
  'g...WWgggggggo',
  '.g..ggggyyggg.',
  '..ggggyyyygg..',
  '...gggyyyyg...',
  '....gg..gg....',
  '....GG..GG....',
];
const DRAGON_B = [
  '..............',
  '..........g.g.',
  '.........ggggg',
  '.........ggegg',
  'g....ggggggggo',
  '.g.WwwwgyyGgg.',
  '..gWwwwwyygg..',
  '...WWWWyyyg...',
  '....gg..gg....',
  '....GG..GG....',
];

function lr(right) {
  const left = {};
  for (const k in right) left[k] = flipH(right[k]);
  return { right, left };
}
function buildPets() {
  const catPal = { o: '#f0a040', O: '#c87820', w: '#fff4e0', e: '#2b1d14', n: '#ff8fa0' };
  const dogPal = { b: '#dca354', B: '#b07a32', k: '#2a1a10', c: '#e04b3a', w: '#f6e0b0', r: '#ff6f8f' };
  const dog = (tail, legs) => makeSprite([...DOG_BODY[tail], ...DOG_TORSO, ...DOG_LEGS[legs]], dogPal, 'dog');
  const birdPal = { b: '#4aa8f0', B: '#2a78c0', e: '#111111', y: '#f6c21b', w: '#e8f6ff', o: '#f08a30' };
  const dragPal = { g: '#5ac85a', G: '#2f8a3a', W: '#8a4ac0', w: '#d8a0f0', y: '#f6e08a', e: '#111111', o: '#ff5a3a' };
  return {
    cat: lr({ A: makeSprite(CAT_A, catPal, 'cat'), B: makeSprite(CAT_B, catPal, 'cat') }),
    dog: lr({ A: dog('up', 'run1'), B: dog('down', 'run2'), S: dog('up', 'sit') }),
    bird: lr({ A: makeSprite(BIRD_A, birdPal, 'bird'), B: makeSprite(BIRD_B, birdPal, 'bird') }),
    dragon: lr({ A: makeSprite(DRAGON_A, dragPal, 'dragon'), B: makeSprite(DRAGON_B, dragPal, 'dragon') }),
  };
}

// ---------- Icons (8x8-ish) ----------
function shade(hex, f) {
  const [r, g, b] = hexToRgb(hex);
  const m = v => Math.round(clamp(f < 0 ? v * (1 + f) : v + (255 - v) * f, 0, 255));
  return '#' + [m(r), m(g), m(b)].map(v => v.toString(16).padStart(2, '0')).join('');
}

const SQUISH_SHAPES = {
  ball: (x, y) => (x - 4) ** 2 + (y - 4.5) ** 2 <= 15,
  cube: (x, y) => x >= 1 && x <= 7 && y >= 1 && y <= 8 && !((x === 1 || x === 7) && (y === 1 || y === 8)),
  drop: (x, y) => ((x - 4) ** 2) / 12 + ((y - 5.5) ** 2) / 8 <= 1 || (y >= 1 && y < 4 && Math.abs(x - 4) <= (y - 1) * 0.9),
  donut: (x, y) => { const d = (x - 4) ** 2 + (y - 4.5) ** 2; return d <= 15 && d > 2.5; },
  glob: (x, y) => { const a = Math.atan2(y - 4.5, x - 4); return Math.hypot(x - 4, y - 4.5) <= 3.4 + Math.sin(a * 3) * 0.8; },
};
function squishIcon(it) {
  const c = makeCanvas(9, 10), g = c.getContext('2d');
  const inside = SQUISH_SHAPES[it.shape];
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 9; x++) {
      if (!inside(x, y)) continue;
      let col = it.color === 'rainbow' ? ['#ff5a5a', '#ffa040', '#ffe040', '#5ad05a', '#4aa8f0', '#a060e0'][Math.floor((x + y) / 3) % 6] : it.color;
      const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
      if (edge) col = shade(it.color === 'rainbow' ? '#8a6ad8' : it.color, -0.35);
      g.fillStyle = col; g.fillRect(x, y, 1, 1);
    }
  }
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillRect(3, 3, 1, 1); g.fillRect(2, 4, 1, 1);
  return c;
}

function buildIcons() {
  const I = {};
  I.pencil = makeSprite([
    '......pp',
    '.....ypp',
    '....yyy.',
    '...yyy..',
    '..yyy...',
    '.tyy....',
    'tt......',
    'k.......',
  ], { p: '#ff8fb0', y: '#f6c21b', t: '#e8c090', k: '#2b2b2b' }, 'pencil');
  I.paper = makeSprite([
    'kkkkkk..',
    'kwwwwwk.',
    'kwbbbwwk',
    'kwwwwwwk',
    'kwbbbbwk',
    'kwwwwwwk',
    'kwbbbbwk',
    'kkkkkkkk',
  ], { k: '#5a6070', w: '#ffffff', b: '#9cc0ea' }, 'paper');
  I.coin = makeSprite([
    '..kkkk..',
    '.kyyyyk.',
    'kyyYYyyk',
    'kywyyyYk',
    'kywyyyYk',
    'kyyyyYYk',
    '.kyYYYk.',
    '..kkkk..',
  ], { k: '#8a5a10', y: '#ffd23a', Y: '#e0a020', w: '#fff6c0' }, 'coin');
  I.book = makeSprite([
    'kkkkkkk.',
    'krrrrrkw',
    'krwwrrkw',
    'krrrrrkw',
    'krrrrrkw',
    'krrrrrkw',
    'kkkkkkkw',
    '.wwwwwww',
  ], { k: '#5a1a1a', r: '#d84a4a', w: '#f4f0e0' }, 'book');
  I.check = makeSprite([
    '......g',
    '.....gg',
    'g...gg.',
    'gg.gg..',
    '.ggg...',
    '..g....',
  ], { g: '#2f9a4a' }, 'check');
  I.x = makeSprite([
    'rr..rr',
    '.rrrr.',
    '..rr..',
    '.rrrr.',
    'rr..rr',
  ], { r: '#d23c3c' }, 'x');
  I.glove = makeSprite([
    '.rrrr..',
    'rrwrrr.',
    'rwrrrrr',
    'rrrrrrr',
    '.rrrrr.',
    '..www..',
    '..www..',
  ], { r: '#e03a3a', w: '#f4f4f4' }, 'glove');
  I.trade = makeSprite([
    '....k..',
    'kkkkkk.',
    '....k..',
    '..k....',
    '.kkkkkk',
    '..k....',
  ], { k: '#2a5ac8' }, 'trade');
  I.tray = makeSprite([
    '........',
    '.rr..yy.',
    'rrrr.yy.',
    '.rr.....',
    'gggggggg',
    'gGGGGGGg',
  ], { r: '#e05a3a', y: '#ffd23a', g: '#a8b8c8', G: '#7a8a9a' }, 'tray');
  for (const id of SQUISHES) I[id] = squishIcon(ITEMS[id]);
  return I;
}

// ---------- Trees ----------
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
  return c;
}

const SPR = {
  chars: { sophia: buildChar(CHARACTERS.sophia), miles: buildChar(CHARACTERS.miles) },
  bullies: [0, 1, 2, 3].map(bullyLook),
  teachers: {},
  pets: buildPets(),
  icons: buildIcons(),
  oaks: [makeOak(1), makeOak(7), makeOak(13)],
};
for (const id in TEACHER_LOOKS) SPR.teachers[id] = buildAdult(TEACHER_LOOKS[id], id);
