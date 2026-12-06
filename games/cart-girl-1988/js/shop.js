'use strict';
// The 19th Hole: the pro shop bar where Mary restocks the cart and buys upgrades.

const SHOP_ROWS = 10;

function restockCost(item) {
  if (item.id === 'garnish') {
    const room = Math.max(...GARN_IDS.map(k => Math.max(0, 12 - G.stock[k])));
    const add = Math.min(item.qty, room);
    return { add, cost: add ? Math.ceil(item.cost * add / item.qty) : 0 };
  }
  const room = Math.max(0, maxStock(item.id) - G.stock[item.id]);
  const add = Math.min(item.qty, room);
  return { add, cost: add ? Math.ceil(item.cost * add / item.qty) : 0 };
}
// Fill everything to the top, in packs.
function topOffCost() {
  let cost = 0;
  for (const it of RESTOCK) {
    if (it.id === 'all') continue;
    const cur = it.id === 'garnish' ? Math.min(...GARN_IDS.map(k => G.stock[k])) : G.stock[it.id];
    const max = it.id === 'garnish' ? 12 : maxStock(it.id);
    cost += Math.ceil(it.cost * Math.max(0, max - cur) / it.qty);
  }
  return cost;
}
function applyRestock(it) {
  if (it.id === 'garnish') for (const k of GARN_IDS) G.stock[k] = Math.min(12, G.stock[k] + it.qty);
  else G.stock[it.id] = Math.min(maxStock(it.id), G.stock[it.id] + it.qty);
}

const Shop = {
  tab: 0, sel: 0, scroll: 0, nextHole: 1, msg: '', msgT: 0,
  // Starts on FILL CART when the cart needs stock, otherwise on TEE OFF.
  open(nextHole) { Object.assign(this, { tab: 0, sel: RESTOCK.length + (topOffCost() ? 0 : 1), scroll: 0, nextHole, msg: '', msgT: 0 }); saveGame(); },
  say(m) { this.msg = m; this.msgT = 2; },
  items() { return this.tab === 0 ? RESTOCK : UPGRADES; },
  // Stock every slot on the cart in one go, or as much as the cash covers.
  fillCart() {
    const cost = topOffCost();
    if (!cost) { Sound.play('nope'); this.say('THE CART IS ALREADY FULL!'); return false; }
    if (G.money < cost) {
      // Not enough for everything: fill the emptiest items first, one pack at a time.
      let spent = 0, bought = true;
      while (bought) {
        bought = false;
        const cur = r => (r.id === 'garnish' ? Math.min(...GARN_IDS.map(k => G.stock[k])) : G.stock[r.id]);
        for (const r of RESTOCK.slice(1).sort((a, b) => cur(a) - cur(b))) {
          const c = restockCost(r);
          if (c.add && G.money - spent >= c.cost) { spent += c.cost; applyRestock(r); bought = true; break; }
        }
      }
      if (!spent) { Sound.play('nope'); this.say('NOT ENOUGH CASH!'); return false; }
      G.money -= spent; Sound.play('buy'); this.say(`RESTOCKED WHAT $${spent} COULD BUY.`);
      return true;
    }
    G.money -= cost;
    for (const r of RESTOCK.slice(1)) {
      if (r.id === 'garnish') for (const k of GARN_IDS) G.stock[k] = 12;
      else G.stock[r.id] = maxStock(r.id);
    }
    Sound.play('buy'); this.say('FULLY STOCKED. LET\'S GO!');
    return true;
  },
  buy(i) {
    if (this.tab === 0) {
      const it = RESTOCK[i];
      if (it.id === 'all') { this.fillCart(); return; }
      const c = restockCost(it);
      if (!c.add) { Sound.play('nope'); this.say('NO ROOM FOR MORE.'); return; }
      if (G.money < c.cost) { Sound.play('nope'); this.say('NOT ENOUGH CASH!'); return; }
      G.money -= c.cost;
      applyRestock(it);
      Sound.play('buy');
    } else {
      const u = UPGRADES[i];
      if (G.upg[u.id]) { Sound.play('nope'); this.say('YOU ALREADY HAVE THAT.'); return; }
      if (G.money < u.cost) { Sound.play('nope'); this.say('NOT ENOUGH CASH!'); return; }
      G.money -= u.cost;
      G.upg[u.id] = true;
      Sound.play('sparkle');
      this.say(u.name + ' INSTALLED!');
    }
  },
};

function stateShop(dt) {
  const S = Shop, items = S.items(), n = items.length + 2; // then FILL CART and TEE OFF
  if ((S.msgT -= dt) <= 0) S.msg = '';
  if (pressed.left || pressed.right) { S.tab = 1 - S.tab; S.sel = 0; S.scroll = 0; Sound.play('move'); }
  // Clickable tabs.
  const tabR = [{ x: 18, y: 18, w: 70, h: 12 }, { x: 94, y: 18, w: 76, h: 12 }];
  tabR.forEach((r, i) => { if (hitR(r) && mouse.click && S.tab !== i) { S.tab = i; S.sel = 0; S.scroll = 0; Sound.play('move'); mouse.click = false; } });
  const rows = [];
  for (let i = 0; i < items.length; i++) {
    const vis = i - S.scroll;
    rows.push(vis >= 0 && vis < SHOP_ROWS ? { x: 14, y: 34 + vis * 10 - 2, w: 292, h: 10 } : null);
  }
  rows.push({ x: 104, y: 152, w: 88, h: 16 }, { x: 198, y: 152, w: 110, h: 16 });
  if (pressed.back) { S.sel = items.length + 1;Sound.play('move'); delete pressed.action; }
  const st = { sel: S.sel };
  const chosen = navList(st, n, rows);
  S.sel = st.sel;
  if (S.sel < items.length) {
    if (S.sel < S.scroll) S.scroll = S.sel;
    if (S.sel >= S.scroll + SHOP_ROWS) S.scroll = S.sel - SHOP_ROWS + 1;
  }
  if (chosen >= 0) {
    if (chosen === items.length) {
      if (S.fillCart()) S.sel = items.length + 1; // ready to tee off
    } else if (chosen === items.length + 1) {
      Sound.play('select');
      saveGame();
      goState('holeIntro', () => startHole(S.nextHole));
    } else S.buy(chosen);
  }
  drawShop();
}

function drawShop() {
  const S = Shop, items = S.items();
  ctx.fillStyle = '#2a160a'; ctx.fillRect(0, 0, W, H);
  board(4, 6, 312, 170, 'THE 19TH HOLE BAR');
  // Tabs.
  ['RESTOCK', 'UPGRADES'].forEach((t, i) => {
    const x = i ? 94 : 18, w = i ? 76 : 70;
    ctx.fillStyle = S.tab === i ? '#d8283a' : '#2a4a40';
    ctx.fillRect(x, 18, w, 12);
    txt(t, x + w / 2, 21, S.tab === i ? '#fff6d8' : '#a8c0b0', { align: 'center' });
  });
  txt(KEY('< > SWITCH', ''), 176, 21, '#5a7468');
  txt('CASH $' + G.money, 304, 21, '#f0c850', { align: 'right' });
  for (let v = 0; v < SHOP_ROWS; v++) {
    const i = v + S.scroll;
    if (i >= items.length) break;
    const it = items[i], y = 34 + v * 10, sel = S.sel === i;
    if (S.tab === 0) {
      if (it.id === 'all') {
        const c = topOffCost();
        menuLine(20, y, 280, it.name, c ? '$' + c : 'FULL', sel, { col: sel ? '#fff6d8' : '#90e0a0', priceCol: c ? '#f0c850' : '#5a7468' });
      } else {
        const c = restockCost(it);
        const cur = it.id === 'garnish' ? Math.min(...GARN_IDS.map(k => G.stock[k])) : G.stock[it.id];
        const max = it.id === 'garnish' ? 12 : maxStock(it.id);
        menuLine(20, y, 280, it.name, c.add ? '$' + c.cost : 'FULL', sel, { priceCol: c.add ? '#f0c850' : '#5a7468' });
        txt(`${cur}/${max}`, 220, y, cur === 0 ? '#ff7070' : cur < 3 ? '#ffd040' : '#a8c0b0', { align: 'right' });
      }
    } else {
      const owned = G.upg[it.id];
      menuLine(20, y, 280, it.name, owned ? 'OWNED' : '$' + it.cost, sel, { col: owned ? '#90e0a0' : undefined, priceCol: owned ? '#90e0a0' : '#f0c850' });
    }
  }
  if (S.scroll > 0) txt('^', 306, 34, '#f0c850');
  if (S.scroll + SHOP_ROWS < items.length) txt('V', 306, 124, '#f0c850');
  // Detail line.
  ctx.fillStyle = '#5a7468'; ctx.fillRect(14, 137, 292, 1);
  let detail = '';
  const fc = topOffCost();
  if (S.msg) detail = S.msg;
  else if (S.sel < items.length) {
    const it = items[S.sel];
    if (S.tab === 1) detail = it.desc;
    else if (it.id === 'all') detail = 'FILL EVERY SLOT ON THE CART.';
    else if (it.id === 'garnish') detail = 'LEMONS, LIMES, CELERY AND CHERRIES.';
    else { const c = restockCost(it); detail = c.add ? `+${c.add} FOR $${c.cost}` : 'ALREADY FULL.'; }
  } else if (S.sel === items.length) {
    detail = !fc ? 'EVERY SLOT ON THE CART IS FULL.' : G.money >= fc ? `STOCK UP EVERYTHING FOR $${fc}.` : `BUYS WHAT YOUR $${G.money} COVERS, EMPTIEST FIRST.`;
  } else detail = `HEAD OUT FOR HOLE ${S.nextHole}.`;
  txt(detail, 20, 141, S.msg ? '#ffd040' : '#c8e0d0');
  txt(`SHIFT ${G.shift}`, 16, 152, '#a8c0b0');
  stars(16, 162, Math.round(G.rep * 2) / 2);
  button(104, 152, 88, 16, fc ? `FILL CART $${fc}` : 'CART FULL', S.sel === items.length, { col: fc ? '#d8283a' : '#6a5a6a' });
  button(198, 152, 110, 16, `TEE OFF: HOLE ${S.nextHole}`, S.sel === items.length + 1, { col: '#2a9a4a' });
}
