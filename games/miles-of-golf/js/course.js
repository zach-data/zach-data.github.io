'use strict';
// Hole definitions and the code that turns them into a pixel-art map.

const T = { ROUGH: 0, FRINGE: 1, FAIR: 2, GREEN: 3, TEE: 4, SAND: 5, WATER: 6 };

const BASE_PAL = {
  rough: '#3f8a3a', rough2: '#438f3d', rough3: '#3a8236', roughDark: '#2f6d2d', roughLight: '#56a24a',
  fringe: '#55a545', fringeDark: '#4c9a3f',
  fair1: '#6dbf4e', fair2: '#63b447', fairDark: '#5aa842',
  green1: '#86d860', green2: '#7dcf58', greenLight: '#97e270',
  sand: '#ead79c', sandDark: '#dcc589', sandLight: '#f6e8bb', sandLip: '#c4a866',
  water: '#3b8ad3', waterDeep: '#2f73bf', waterLight: '#7fc4ee', shore: '#2a5f8f',
  flowerW: '#f4f4ec', flowerY: '#f5d442',
};

const COURSES = [
  {
    id: 'mtsi', name: 'MT SI GOLF COURSE', line1: 'MT SI', line2: 'GOLF COURSE',
    blurb: ['SUNNY MEADOWS', 'BIG MOUNTAIN VIEWS', 'AND A DUCK POND'],
    scene: 'mtsi', pineRatio: 0.3, rocks: 0, flowers: 0.0022, pal: {},
    rangeGoal: 25,
    holes: [
      {
        name: 'THE MEADOW', par: 4, w: 640, h: 400, seed: 11, trees: 26,
        tee: { x: 80, y: 320 },
        fairways: [[[80, 320], [200, 290], [340, 230], [470, 150]]], fw: 30,
        green: { x: 520, y: 110, rx: 50, ry: 34 }, flag: { x: 532, y: 106 },
        bunkers: [{ x: 458, y: 170, rx: 22, ry: 11 }, { x: 586, y: 70, rx: 16, ry: 11 }, { x: 300, y: 276, rx: 24, ry: 12 }],
        water: [], ducks: false,
        divots: 6, pitches: 5, earth: 8, special: 'diamond',
      },
      {
        name: 'DUCK POND', par: 4, w: 640, h: 400, seed: 23, trees: 22,
        tee: { x: 90, y: 80 },
        fairways: [[[90, 80], [210, 100], [300, 150], [330, 185]], [[460, 296], [495, 312]]], fw: 30,
        green: { x: 520, y: 318, rx: 50, ry: 34 }, flag: { x: 512, y: 316 },
        bunkers: [{ x: 588, y: 346, rx: 18, ry: 11 }, { x: 455, y: 348, rx: 18, ry: 10 }, { x: 240, y: 70, rx: 20, ry: 10 }],
        water: [{ x: 405, y: 225, rx: 62, ry: 40 }], ducks: true,
        divots: 8, pitches: 6, earth: 10, special: 'chest',
      },
      {
        name: 'WILDFLOWER WAY', par: 5, w: 640, h: 400, seed: 61, trees: 26, flowers: 0.007,
        tee: { x: 60, y: 200 },
        fairways: [[[60, 200], [200, 186], [360, 214], [500, 200]]], fw: 30,
        green: { x: 565, y: 200, rx: 42, ry: 32 }, flag: { x: 572, y: 196 },
        bunkers: [{ x: 420, y: 252, rx: 22, ry: 10 }, { x: 540, y: 148, rx: 16, ry: 9 }, { x: 250, y: 146, rx: 20, ry: 10 }],
        water: [],
        divots: 7, pitches: 5, earth: 9, special: 'diamond',
      },
      {
        name: 'OAK GROVE', par: 4, w: 640, h: 400, seed: 67, trees: 36,
        tee: { x: 560, y: 340 },
        fairways: [[[560, 340], [440, 330], [330, 260], [250, 160]]], fw: 30,
        green: { x: 180, y: 92, rx: 46, ry: 32 }, flag: { x: 172, y: 88 },
        bunkers: [{ x: 252, y: 118, rx: 16, ry: 10 }, { x: 110, y: 120, rx: 16, ry: 10 }, { x: 400, y: 292, rx: 20, ry: 10 }],
        water: [],
        divots: 7, pitches: 5, earth: 9, special: 'chest',
      },
      {
        name: 'SUMMIT VIEW', par: 4, w: 640, h: 400, seed: 71, trees: 24,
        tee: { x: 80, y: 330 },
        fairways: [[[80, 330], [200, 300], [290, 250]], [[440, 132], [478, 112]]], fw: 30,
        green: { x: 520, y: 92, rx: 48, ry: 32 }, flag: { x: 526, y: 88 },
        bunkers: [{ x: 582, y: 112, rx: 14, ry: 10 }, { x: 222, y: 342, rx: 18, ry: 9 }, { x: 470, y: 150, rx: 14, ry: 8 }],
        water: [{ x: 375, y: 195, rx: 60, ry: 40 }],
        divots: 7, pitches: 6, earth: 9, special: 'goblin',
      },
    ],
  },
  {
    id: 'ridge', name: 'SNOQUALMIE RIDGE COUNTRY CLUB', line1: 'SNOQUALMIE RIDGE', line2: 'COUNTRY CLUB',
    blurb: ['TALL EVERGREENS', 'MOSSY BOULDERS', 'AND A ROCKY CREEK'],
    scene: 'ridge', pineRatio: 0.85, rocks: 9, flowers: 0.0012, rangeGoal: 30,
    pal: {
      rough: '#2f7a3e', rough2: '#33803f', rough3: '#2b7038', roughDark: '#215a2c', roughLight: '#4a9450',
      fringe: '#4a9a4a', fringeDark: '#418c42',
      fair1: '#5fb456', fair2: '#56a84e', fairDark: '#4e9c47',
      green1: '#7ccf6a', green2: '#73c562', greenLight: '#8edc7a',
      sand: '#efe6c8', sandDark: '#ddd2b0', sandLight: '#faf4e0', sandLip: '#bfb08a',
      water: '#357a9e', waterDeep: '#2a6688', waterLight: '#79b8d6', shore: '#22506b',
      flowerW: '#d8f0ff', flowerY: '#b088e0',
    },
    holes: [
      {
        name: 'CEDAR CHUTE', par: 4, w: 640, h: 400, seed: 31, trees: 40,
        tee: { x: 70, y: 90 },
        fairways: [[[70, 90], [200, 110], [300, 200], [330, 300], [410, 318]]], fw: 28,
        green: { x: 480, y: 320, rx: 46, ry: 32 }, flag: { x: 488, y: 316 },
        bunkers: [{ x: 382, y: 296, rx: 18, ry: 10 }, { x: 530, y: 280, rx: 16, ry: 9 }, { x: 240, y: 170, rx: 18, ry: 10 }],
        water: [], ducks: false,
        divots: 7, pitches: 5, earth: 8, special: 'diamond',
      },
      {
        name: 'RIDGE FALLS', par: 4, w: 640, h: 400, seed: 47, trees: 34,
        tee: { x: 80, y: 300 },
        fairways: [[[80, 300], [200, 320], [340, 320], [450, 250], [500, 180]]], fw: 30,
        green: { x: 520, y: 120, rx: 50, ry: 34 }, flag: { x: 528, y: 116 },
        bunkers: [{ x: 420, y: 302, rx: 20, ry: 10 }, { x: 584, y: 112, rx: 14, ry: 10 }, { x: 462, y: 165, rx: 16, ry: 9 }],
        water: [{ x: 300, y: 60, rx: 22, ry: 40 }, { x: 315, y: 140, rx: 20, ry: 42 }, { x: 330, y: 215, rx: 24, ry: 36 }],
        ducks: false,
        divots: 8, pitches: 6, earth: 10, special: 'chest',
      },
      {
        name: 'BOULDER BEND', par: 4, w: 640, h: 400, seed: 83, trees: 36, rocks: 16,
        tee: { x: 80, y: 330 },
        fairways: [[[80, 330], [220, 340], [360, 300], [440, 200]]], fw: 28,
        green: { x: 470, y: 100, rx: 46, ry: 32 }, flag: { x: 478, y: 96 },
        bunkers: [{ x: 382, y: 150, rx: 18, ry: 10 }, { x: 540, y: 122, rx: 15, ry: 9 }, { x: 300, y: 360, rx: 18, ry: 9 }],
        water: [],
        divots: 7, pitches: 5, earth: 9, special: 'diamond',
      },
      {
        name: 'FERN GULLY', par: 4, w: 640, h: 400, seed: 89, trees: 34,
        tee: { x: 90, y: 80 },
        fairways: [[[90, 80], [240, 120], [380, 170], [500, 250]]], fw: 30,
        green: { x: 540, y: 300, rx: 46, ry: 30 }, flag: { x: 546, y: 296 },
        bunkers: [{ x: 470, y: 334, rx: 16, ry: 9 }, { x: 600, y: 270, rx: 14, ry: 10 }, { x: 300, y: 104, rx: 18, ry: 9 }],
        water: [{ x: 300, y: 330, rx: 110, ry: 24 }],
        divots: 8, pitches: 5, earth: 9, special: 'goblin',
      },
      {
        name: 'ELK MEADOW', par: 5, w: 640, h: 400, seed: 97, trees: 32,
        tee: { x: 560, y: 330 },
        fairways: [[[560, 330], [420, 300], [300, 240], [200, 170], [150, 130]]], fw: 30,
        green: { x: 110, y: 82, rx: 44, ry: 30 }, flag: { x: 104, y: 78 },
        bunkers: [{ x: 182, y: 70, rx: 16, ry: 9 }, { x: 70, y: 124, rx: 12, ry: 9 }, { x: 350, y: 300, rx: 18, ry: 10 }],
        water: [],
        divots: 8, pitches: 6, earth: 10, special: 'chest',
      },
    ],
  },
];

const TC = {};
function setPalette(course) {
  for (const [k, v] of Object.entries({ ...BASE_PAL, ...course.pal })) TC[k] = hexToRgb(v);
}
setPalette(COURSES[0]);

// Wobbly ellipse distance: < 1 means inside.
function ellD(e, x, y) {
  const dx = (x - e.x) / e.rx, dy = (y - e.y) / e.ry;
  const d = Math.sqrt(dx * dx + dy * dy);
  const a = Math.atan2(dy, dx);
  return d / (1 + 0.07 * Math.sin(a * 3 + e.x * 0.1) + 0.04 * Math.sin(a * 5 + e.y * 0.1));
}

function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = ax + t * dx - px, qy = ay + t * dy - py;
  return Math.sqrt(qx * qx + qy * qy);
}

let _t = 0, _s = 0, _flowers = 0.002; // classify() output: terrain type + sub-shade

function classify(def, x, y) {
  _s = 0;
  for (const w of def.water) {
    const v = ellD(w, x, y);
    if (v < 1) { _t = T.WATER; _s = v > 0.95 ? 3 : v > 0.86 ? 2 : v < 0.55 ? 0 : 1; return; }
  }
  for (const b of def.bunkers) {
    const v = ellD(b, x, y);
    if (v < 1) { _t = T.SAND; _s = v > 0.84 ? 1 : 0; return; }
  }
  const gv = ellD(def.green, x, y);
  if (gv < 1) { _t = T.GREEN; return; }
  const te = def.tee;
  if (Math.abs(x - te.x) <= 18 && Math.abs(y - te.y) <= 10) { _t = T.TEE; return; }
  if (gv < 1.16) { _t = T.FRINGE; return; }
  if (Math.abs(x - te.x) <= 21 && Math.abs(y - te.y) <= 13) { _t = T.FRINGE; return; }
  let fd = 1e9;
  for (const line of def.fairways) {
    for (let i = 0; i < line.length - 1; i++) {
      fd = Math.min(fd, segDist(x, y, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]));
    }
  }
  const wob = def.fw + 4 * Math.sin(x * 0.045) + 3 * Math.sin(y * 0.06 + 1);
  if (fd < wob) { _t = T.FAIR; return; }
  if (fd < wob + 5) { _t = T.FRINGE; return; }
  _t = T.ROUGH;
}

function terrColor(x, y) {
  const n = hash2(x, y);
  switch (_t) {
    case T.ROUGH: {
      const v = Math.sin(x * 0.031) + Math.sin(y * 0.043 + x * 0.012);
      let c = v > 0.6 ? TC.rough2 : v < -0.8 ? TC.rough3 : TC.rough;
      if (n < 0.045 || hash2(x, y - 1) < 0.045) c = TC.roughDark;
      else if (n > 0.965) c = TC.roughLight;
      if (hash2(x * 7 + 3, y * 13 + 1) < _flowers) c = hash2(x, y * 3) < 0.5 ? TC.flowerW : TC.flowerY;
      return c;
    }
    case T.FRINGE: return n < 0.06 ? TC.fringeDark : TC.fringe;
    case T.FAIR: {
      const st = Math.floor((x + y) / 14) & 1;
      return n < 0.04 ? TC.fairDark : st ? TC.fair1 : TC.fair2;
    }
    case T.GREEN: {
      const st = Math.floor(x / 10) & 1;
      return n < 0.03 ? TC.greenLight : st ? TC.green1 : TC.green2;
    }
    case T.TEE: return (Math.floor(y / 5) & 1) ? TC.green1 : TC.green2;
    case T.SAND:
      if (_s === 1) return TC.sandLip;
      return n < 0.1 ? TC.sandDark : n > 0.95 ? TC.sandLight : TC.sand;
    case T.WATER:
      if (_s === 3) return TC.shore;
      if (_s === 2) return TC.waterLight;
      if (_s === 0) return TC.waterDeep;
      return (y % 7 === 0 && n < 0.35) ? TC.waterLight : TC.water;
  }
  return TC.rough;
}

// course: a COURSES entry, idx: hole number in it, opts.club: hide the golden club here.
function buildHole(course, idx, opts = {}) {
  const def = course.holes[idx];
  setPalette(course);
  _flowers = def.flowers || course.flowers;
  const MW = def.w, MH = def.h, rnd = mulberry32(def.seed);
  const terr = new Uint8Array(MW * MH);
  const bg = makeCanvas(MW, MH), g = bg.getContext('2d');
  const img = g.createImageData(MW, MH), d = img.data;

  for (let y = 0; y < MH; y++) {
    for (let x = 0; x < MW; x++) {
      classify(def, x, y);
      const i = y * MW + x;
      terr[i] = _t;
      const c = terrColor(x, y), j = i * 4;
      d[j] = c[0]; d[j + 1] = c[1]; d[j + 2] = c[2]; d[j + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);

  const terrAt = (x, y) => {
    x |= 0; y |= 0;
    if (x < 0 || y < 0 || x >= MW || y >= MH) return -1;
    return terr[y * MW + x];
  };
  const h = { kind: 'hole', course, idx, def, MW, MH, terr, terrAt, bg, trees: [], rocks: [], tasks: [], animals: [], flies: [] };
  const tee = def.tee, fl = def.flag;

  // --- Trees: a ring around the edge plus scattered ones in the rough.
  const okTree = (x, y) => {
    if (x < 4 || x > MW - 4 || y < 12 || y > MH - 2) return false;
    for (const [dx, dy] of [[0, 0], [11, 0], [-11, 0], [0, 8], [0, -14], [8, -8], [-8, -8]]) {
      const t = terrAt(x + dx, y + dy);
      if (t !== -1 && t !== T.ROUGH) return false;
    }
    if (dist(x, y, tee.x, tee.y) < 44) return false;
    return !h.trees.some(t => dist(x, y, t.x, t.y) < 17);
  };
  const addTree = (x, y) => {
    x = Math.round(x); y = Math.round(y);
    if (!okTree(x, y)) return false;
    const spr = rnd() < course.pineRatio ? SPR.pines[(rnd() * SPR.pines.length) | 0] : SPR.oaks[(rnd() * SPR.oaks.length) | 0];
    h.trees.push({ x, y, spr });
    return true;
  };
  for (let x = 10; x < MW - 6; x += 15 + rnd() * 6) { addTree(x, 16 + rnd() * 6); addTree(x, MH - 3 - rnd() * 5); }
  for (let y = 36; y < MH - 10; y += 15 + rnd() * 6) { addTree(6 + rnd() * 6, y); addTree(MW - 6 - rnd() * 6, y); }
  let interior = 0;
  for (let i = 0; i < 900 && interior < def.trees; i++) {
    if (addTree(30 + rnd() * (MW - 60), 40 + rnd() * (MH - 60))) interior++;
  }
  // Mossy boulders (Snoqualmie Ridge).
  for (let i = 0, n = 0, want = def.rocks ?? course.rocks; i < 600 && n < want; i++) {
    const x = Math.round(40 + rnd() * (MW - 80)), y = Math.round(50 + rnd() * (MH - 80));
    if (!okTree(x, y) || h.rocks.some(r => dist(r.x, r.y, x, y) < 40)) continue;
    h.rocks.push({ x, y, spr: SPR.rocks[n % SPR.rocks.length] });
    n++;
  }
  // Bake soft shadows into the background.
  g.fillStyle = '#0a2a10';
  g.globalAlpha = 0.28;
  for (const t of h.trees) pixelEllipse(g, t.x + 2, t.y, 9, 3);
  for (const r of h.rocks) pixelEllipse(g, r.x + 1, r.y, 7, 2);
  g.globalAlpha = 1;

  // --- Jobs for Miles.
  const place = (type, count, ok, minD) => {
    let n = 0;
    for (let i = 0; i < 6000 && n < count; i++) {
      const x = Math.round(20 + rnd() * (MW - 40)), y = Math.round(30 + rnd() * (MH - 50));
      if (!ok(x, y)) continue;
      if (h.tasks.some(o => dist(o.x, o.y, x, y) < minD)) continue;
      h.tasks.push({ type, x, y, done: false, t: 0 });
      n++;
    }
  };
  const all = (x, y, t, pts) => pts.every(([dx, dy]) => terrAt(x + dx, y + dy) === t);
  place('divot', def.divots, (x, y) => all(x, y, T.FAIR, [[0, 0], [-7, 0], [9, 0], [0, -6], [0, 4]]), 26);
  place('pitch', def.pitches, (x, y) => all(x, y, T.GREEN, [[0, 0], [-5, 0], [5, 0], [0, -4], [0, 4]]) &&
    dist(x, y, fl.x, fl.y) > 12, 14);
  place('earth', def.earth, (x, y) => all(x, y, T.ROUGH, [[0, 0], [-9, 0], [9, 0], [0, -7], [0, 6]]) &&
    x > 30 && x < MW - 30 && y > 44 && y < MH - 20 &&
    dist(x, y, tee.x, tee.y) > 40 && !h.trees.some(t => dist(t.x, t.y, x, y) < 15) &&
    !h.rocks.some(r => dist(r.x, r.y, x, y) < 15), 36);
  const earths = h.tasks.filter(t => t.type === 'earth');
  if (earths[0]) earths[0].special = def.special;
  if (opts.club && earths.length > 1) earths[1 + Math.floor(Math.random() * (earths.length - 1))].club = true;

  // --- Ambient life.
  // Ducks live on ponds; holes without water get beavers. Any of them can be hired to help.
  const DUCK_NAMES = ['QUACKERS', 'DUCKY', 'PUDDLES', 'WADDLES'], BEAVER_NAMES = ['BUCKY', 'CHOMPS', 'TIMBER'];
  const base = { mode: 'roam', helped: 0, cool: 0, retired: false, hs: 'follow', task: null, workT: 0, face: 1, wait: 0 };
  def.water.forEach((w, wi) => {
    for (let k = 0; k < 2; k++) {
      const ph = k * Math.PI + rnd();
      h.animals.push({ ...base, kind: 'duck', name: DUCK_NAMES[(idx + wi * 2 + k) % DUCK_NAMES.length], w, ph, sp: 0.12 + rnd() * 0.1,
        x: w.x + Math.cos(ph) * w.rx * 0.5, y: w.y + Math.sin(ph) * w.ry * 0.45 });
    }
  });
  if (!def.water.length) {
    for (let k = 0, tries = 0; k < 2 && tries < 400; tries++) {
      const x = 60 + rnd() * (MW - 120), y = 60 + rnd() * (MH - 100);
      if (terrAt(x, y) !== T.ROUGH || dist(x, y, tee.x, tee.y) < 80) continue;
      h.animals.push({ ...base, kind: 'beaver', name: BEAVER_NAMES[(idx + k) % BEAVER_NAMES.length], x, y, tx: x, ty: y });
      k++;
    }
  }
  for (let i = 0; i < 6; i++) {
    h.flies.push({
      bx: 60 + rnd() * (MW - 120), by: 60 + rnd() * (MH - 120), ph: rnd() * 10,
      col: ['#ffffff', '#ffe066', '#ffb0d0'][i % 3],
    });
  }
  return h;
}
