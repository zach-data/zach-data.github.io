'use strict';
// Pro shop (upgrades and cosmetics) plus the Lost & Found, visited after every level.

const SHOP_ITEMS = [
  { id: 'shovel', kind: 'upgrade', names: ['SHARP SHOVEL', 'GOLDEN SHOVEL'], prices: [20, 45], desc: 'DIG AND FIX THINGS FASTER' },
  { id: 'shoes', kind: 'upgrade', names: ['SPEEDY SNEAKERS', 'ROCKET SHOES'], prices: [20, 45], desc: 'WALK AND DRIVE FASTER' },
  { id: 'detector', kind: 'gadget', name: 'METAL DETECTOR', price: 35, desc: 'ARROWS POINT TO BURIED TREASURE' },
  { id: 'club', kind: 'club', name: 'GOLDEN CLUB', price: 40, desc: 'MISSED IT ON HOLE 1? IT IS FOR SALE HERE!' },
  { id: 'shades', kind: 'look', name: 'COOL SUNGLASSES', price: 15, desc: 'LOOK SUPER COOL' },
  { id: 'cape', kind: 'look', name: 'HERO CAPE', price: 30, desc: 'EVERY HERO NEEDS A CAPE' },
  { id: 'crown', kind: 'look', name: 'GOLD CROWN', price: 40, desc: 'ROYALTY OF THE FAIRWAY' },
];
const THANKS = ['THANK YOU! THE OWNER WILL BE THRILLED!', 'WHAT A KIND THING TO DO!', 'I KNOW JUST WHO LOST THIS!', 'HONESTY PAYS! HERE YOU GO.'];

function openShop() {
  G.state = 'shop';
  G.sel = 0;
  G.shop = { tab: 0, msg: 'WELCOME TO THE PRO SHOP! TAKE A LOOK AROUND.' };
}

function shopRows() {
  if (G.shop.tab === 0) {
    // The golden club is only for sale once Hole 1 is finished without digging it up.
    const clubForSale = !G.hasClub && G.levels.length && G.levels[0].done;
    const rows = SHOP_ITEMS.filter(it => it.kind !== 'club' || clubForSale).map(it => {
      if (it.kind === 'upgrade') {
        const lvl = G.upg[it.id];
        if (lvl >= it.names.length) return { label: it.names[it.names.length - 1], right: 'OWNED', desc: it.desc + ' (MAXED)', it };
        return { label: it.names[lvl], right: '$' + it.prices[lvl], desc: it.desc, it, price: it.prices[lvl] };
      }
      if (it.kind === 'club') return { label: it.name, right: '$' + it.price, desc: it.desc, it, price: it.price };
      if (it.kind === 'gadget') {
        if (G.gadgets[it.id]) return { label: it.name, right: 'OWNED', desc: 'BEEP BEEP! IT FINDS EVERY BURIED TREASURE.', it };
        return { label: it.name, right: '$' + it.price, desc: it.desc, it, price: it.price };
      }
      const owned = G.looks.owned[it.id];
      if (owned) return { label: it.name, right: G.looks.worn[it.id] ? 'WEARING' : 'WEAR', desc: KEY('PRESS ENTER', 'TAP') + ' TO WEAR OR REMOVE', it };
      return { label: it.name, right: '$' + it.price, desc: it.desc, it, price: it.price };
    });
    rows.push({ label: 'CONTINUE', right: '>', desc: 'BACK TO WORK!', cont: true });
    return rows;
  }
  const rows = [];
  const total = Object.entries(G.coll).reduce((a, [id, n]) => a + (REWARD[id] || 0) * n, 0);
  rows.push({ label: 'RETURN EVERYTHING', right: '+$' + total, desc: 'HAND IN ALL YOUR FINDS AT ONCE', all: true, total });
  for (const t of TREASURES) {
    if (!REWARD[t.id] || !G.coll[t.id]) continue;
    rows.push({ label: t.name + ' X' + G.coll[t.id], right: '+$' + REWARD[t.id], desc: 'RETURN ONE ' + t.name + ' TO ITS OWNER', id: t.id });
  }
  if (G.hasClub) rows.push({ label: 'GOLD CLUB', right: 'KEEP', desc: 'THE OWNER SAYS YOU CAN KEEP IT!', id: 'club', keep: true });
  rows.push({ label: 'CONTINUE', right: '>', desc: 'BACK TO WORK!', cont: true });
  return rows;
}

const rowGap = rows => (rows.length > 9 ? 10 : 12);

function shopSay(msg) { G.shop.msg = msg; }

function updateShop() {
  const rows = shopRows();
  if (pressed.left || pressed.right) {
    G.shop.tab = 1 - G.shop.tab; G.sel = 0;
    shopSay(G.shop.tab ? 'FOUND SOMETHING ON THE COURSE? I WILL GET IT BACK TO ITS OWNER.' : 'WHAT CAN I GET YOU?');
    Sound.play('move');
    return;
  }
  if (mouse.click && mouse.y >= 10 && mouse.y < 22 && mouse.x > 126) {
    const tab = mouse.x < 214 ? 0 : 1;
    if (tab !== G.shop.tab) { G.shop.tab = tab; G.sel = 0; Sound.play('move'); return; }
  }
  if (pressed.pause) { leaveShop(); return; }
  G.sel = Math.min(G.sel, rows.length - 1);
  const c = menuInput(rows.length, 218, 32, rowGap(rows), 188);
  if (c < 0) return;
  const r = rows[c];
  if (r.cont) { leaveShop(); return; }
  if (G.shop.tab === 0) {
    const it = r.it;
    if (it.kind === 'look' && G.looks.owned[it.id]) {
      G.looks.worn[it.id] = !G.looks.worn[it.id];
      Sound.play('select');
      shopSay(G.looks.worn[it.id] ? 'LOOKING GOOD!' : 'MAYBE LATER THEN.');
      return;
    }
    if (r.price == null) { Sound.play('nope'); shopSay(it.kind === 'gadget' ? 'YOU ALREADY HAVE ONE OF THOSE!' : 'YOU ALREADY HAVE THE BEST ONE!'); return; }
    if (G.money < r.price) { Sound.play('nope'); shopSay('NOT ENOUGH MONEY YET. TRY THE LOST & FOUND!'); return; }
    G.money -= r.price;
    if (it.kind === 'upgrade') { G.upg[it.id]++; shopSay('GREAT CHOICE! YOU WILL BE SO QUICK.'); }
    else if (it.kind === 'club') {
      G.hasClub = true;
      G.sel = 0;
      Sound.play('buy');
      shopSay('IT SHINES LIKE THE SUN! TAKE GOOD CARE OF IT.');
      go(() => startClubScene('shop', true));
      return;
    }
    else if (it.kind === 'gadget') { G.gadgets[it.id] = true; shopSay('LISTEN FOR THE BEEP! FOLLOW THE BLUE ARROWS TO TREASURE.'); }
    else { G.looks.owned[it.id] = true; G.looks.worn[it.id] = true; shopSay('WOW, LOOKING SHARP!'); }
    Sound.play('buy');
    return;
  }
  if (r.keep) { Sound.play('nope'); shopSay('THAT CLUB IS ALL YOURS NOW!'); return; }
  if (r.all) {
    if (!r.total) { Sound.play('nope'); shopSay('NOTHING TO RETURN YET. KEEP DIGGING!'); return; }
    let n = 0;
    for (const id of Object.keys(G.coll)) { if (REWARD[id]) { n += G.coll[id]; G.coll[id] = 0; } }
    G.money += r.total; G.returned += n;
    Sound.play('gem');
    shopSay('SO MANY FINDS! HERE IS $' + r.total + '. THANK YOU!');
    return;
  }
  G.coll[r.id]--;
  G.money += REWARD[r.id];
  G.returned++;
  Sound.play('coin');
  shopSay(THANKS[Math.floor(Math.random() * THANKS.length)]);
}

function leaveShop() {
  Sound.play('select');
  if (G.levels.some(l => !l.done)) { G.state = 'dogAsk'; G.sel = 0; }
  else go(nextLevel);
}

// Word-wrap to a pixel width for the 5x7 font.
function wrapText(s, maxW) {
  const words = s.split(' '), lines = [];
  let line = '';
  for (const w of words) {
    const tryLine = line ? line + ' ' + w : w;
    if (Font.width(tryLine) > maxW && line) { lines.push(line); line = w; } else line = tryLine;
  }
  if (line) lines.push(line);
  return lines;
}

function renderShop() {
  // Wall and floor.
  ctx.fillStyle = '#6e4a2c'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#7e5634';
  for (let y = 0; y < 120; y += 10) ctx.fillRect(0, y, W, 9);
  ctx.fillStyle = '#5a3a22';
  for (let y = 9; y < 120; y += 10) for (let x = (y % 20 ? 0 : 24); x < W; x += 48) ctx.fillRect(x, y - 9, 1, 9);
  ctx.fillStyle = '#c8a878'; ctx.fillRect(0, 120, W, 60);
  ctx.fillStyle = '#b8986a';
  for (let x = 0; x < W; x += 16) ctx.fillRect(x, 120, 1, 60);
  // Shelf with goods.
  ctx.fillStyle = '#4a2e18'; ctx.fillRect(4, 60, 112, 3);
  ['emerald', 'ball', 'ruby', 'coin', 'sapphire', 'ball', 'diamond', 'chest', 'ball', 'amethyst'].forEach((id, i) => drawIcon(id, 8 + i * 11, 52));
  // Shopkeeper behind the counter.
  ctx.drawImage(SPR.keeper, 26, 74, 24, 32);
  ctx.fillStyle = '#4a2e18'; ctx.fillRect(0, 100, 118, 4);
  ctx.fillStyle = '#8a5a30'; ctx.fillRect(0, 104, 118, 22);
  ctx.fillStyle = '#6e4626'; for (let x = 6; x < 118; x += 14) ctx.fillRect(x, 104, 1, 22);
  ctx.fillStyle = '#f5c542'; ctx.fillRect(70, 96, 8, 4); ctx.fillStyle = '#c8962a'; ctx.fillRect(70, 99, 8, 1);
  // Biscuit napping on the floor.
  drawSleepingDog(36, 158, 1);
  // The player, showing off any cosmetics.
  drawChar(80, 174, 'down', 'S', Math.round(Math.sin(G.t * 3) * 0.5), 2);

  // Speech bubble.
  const lines = wrapText(G.shop.msg, 104);
  const bh = lines.length * 9 + 6;
  ctx.fillStyle = '#2b1d14'; ctx.fillRect(3, 5, 114, bh + 2);
  ctx.fillStyle = '#fff8e8'; ctx.fillRect(4, 6, 112, bh);
  ctx.fillRect(30, 6 + bh, 6, 3); ctx.fillStyle = '#2b1d14'; ctx.fillRect(36, 6 + bh, 1, 3);
  lines.forEach((l, i) => txt(l, 8, 10 + i * 9, '#3a2412'));

  // Panel with tabs.
  panel(122, 6, 194, 168);
  const tabs = ['PRO SHOP', 'LOST & FOUND'];
  tabs.forEach((t, i) => {
    const cx = i ? 262 : 166, on = G.shop.tab === i;
    txt(t, cx, 12, on ? '#ffe066' : '#8a9a8a', { align: 'center', shadow: SH });
    if (on) { ctx.fillStyle = '#ffe066'; ctx.fillRect(cx - Font.width(t) / 2, 21, Font.width(t), 1); }
  });
  ctx.fillStyle = '#8a9a8a'; ctx.fillRect(208, 11, 1, 9);
  const rows = shopRows();
  rows.forEach((r, i) => {
    const y = 32 + i * rowGap(rows), on = i === G.sel;
    if (on) { ctx.fillStyle = 'rgba(255,224,102,0.15)'; ctx.fillRect(126, y - 2, 186, rowGap(rows)); txt('>', 128 + Math.round(Math.sin(G.t * 8)), y, '#ffe066'); }
    let x = 136;
    if (r.id) { drawIcon(r.id, x, y - 1); x += 11; }
    const dimmed = r.price != null && G.money < r.price;
    txt(r.label, x, y, on ? '#ffe066' : '#e8f0e0', { shadow: SH });
    txt(r.right, 310, y, dimmed ? '#a07070' : (r.right === 'WEARING' || r.right === 'OWNED') ? '#bff5d0' : '#ffe066', { align: 'right', shadow: SH });
  });
  const sel = rows[Math.min(G.sel, rows.length - 1)];
  ctx.fillStyle = 'rgba(242,226,176,0.35)'; ctx.fillRect(128, 150, 182, 1);
  wrapText(sel.desc, 180).slice(0, 2).forEach((l, i) => txt(l, 219, 154 + i * 9, '#9fe0ff', { align: 'center', shadow: SH }));

  // Money badge over the floor.
  ctx.fillStyle = 'rgba(12,24,16,0.75)'; ctx.fillRect(4, 130, 46, 12);
  drawIcon('coin', 6, 132);
  txt('$' + G.money, 17, 133, '#ffe066', { shadow: SH });
  txt(KEY('ESC: DONE', 'MENU: DONE'), 4, 170, '#3a2412');
}
