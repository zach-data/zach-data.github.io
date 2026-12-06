'use strict';
// School life: classes, homework, grading, report cards, shopping, trading, lunch, recess and the library.

function newDay() {
  G.classes = {};
  for (const s of SUBJECTS) G.classes[s] = { status: 'none', a: null, draft: '', answers: [], res: null, grade: null };
  G.hall = makeHall();
  G.tray = null; G.lunchDone = false; G.recessDone = false;
  G.lunchMenu = LUNCHES[(G.day - 1) % LUNCHES.length];
  G.dayStartMoney = G.money;
  G.p = newPlayer();
}

// ---------------- Teachers and class ----------------
function talkTeacher(id) {
  const T = TEACHERS[id], c = G.classes[id];
  if (c.status === 'none') {
    const need = [];
    if (have('paper') < 1) need.push('1 PAPER');
    if (have('pencil') < 1) need.push('1 PENCIL');
    if (need.length) {
      say(T.name, 'WELCOME TO ' + T.subject + '! TO JOIN CLASS YOU NEED 1 PAPER AND 1 PENCIL FOR HOMEWORK. YOU STILL NEED ' + need.join(' AND ') + '. LOOK IN THE HALLWAY OR BUY SOME!');
      return;
    }
    say(T.name, GREET[id], () => go(() => startLesson(id)));
  } else if (c.status === 'assigned') {
    say(T.name, 'YOUR HOMEWORK IS: ' + c.a.topic.toUpperCase() + '. SIT AT ANY TABLE TO WRITE IT, THEN BRING IT BACK TO ME FOR A GRADE.');
  } else if (c.status === 'written') {
    say(T.name, 'YOU FINISHED YOUR HOMEWORK! LET ME GRADE IT...', () => showGrade(id));
  } else {
    say(T.name, 'YOU GOT ' + (c.grade === 'A' || c.grade === 'F' ? 'AN ' : 'A ') + c.grade + ' TODAY. THANKS FOR COMING TO ' + T.subject + '!');
  }
}

function startLesson(id) {
  const p = G.p, A = AREA;
  const seat = A.seats.filter(s => !s.taken).sort((a, b) => dist(a.x, a.y, 160, 110) - dist(b.x, b.y, 160, 110))[0];
  if (seat) { p.x = seat.x; p.y = seat.y; }
  p.dir = 'up'; p.frame = 'S'; p.sit = true;
  petBeside();
  const lines = lessonLines(id), T = TEACHERS[id];
  pushModal({
    kind: 'lesson', line: 0, t: 0,
    update(dt) {
      this.t += dt;
      if ((this.t > 0.35 && confirmPressed()) || this.t > 4.2) {
        this.line++; this.t = 0;
        if (this.line >= lines.length) { popModal(this); finishLesson(id); }
        else Sound.play('move');
      }
    },
    render() {
      const tch = A.teacher;
      tch.x = 160 + Math.round(Math.sin(G.t * 1.2) * 14);
      ctx.fillStyle = NAVY; ctx.fillRect(0, H - 22, W, 11);
      txt(T.subject + ' CLASS WITH ' + T.name, W / 2, H - 20, '#ffffff', { align: 'center' });
      if (lines[this.line]) drawSpeech(tch.x, tch.y - tch.spr.height - 2, lines[this.line], 34);
      txt((this.line + 1) + '/' + lines.length, W - 6, H - 20, '#ffffff', { align: 'right' });
    },
  });
}

function finishLesson(id) {
  const c = G.classes[id], T = TEACHERS[id], p = G.p;
  AREA.teacher.x = 160;
  p.sit = false;
  give('paper');
  addFloat(p.x, p.y - 24, '+1 PAPER');
  Sound.play('bell');
  c.a = makeAssignment(id);
  c.status = 'assigned';
  showAssignment(id, () => say(T.name, 'FIND A TABLE AND WRITE IT. THEN TURN IT IN TO ME FOR A GRADE!'));
}

function showAssignment(id, cb) {
  const c = G.classes[id], T = TEACHERS[id], a = c.a;
  const desc = wrap(a.prompt.toUpperCase(), 36);
  pushModal({
    kind: 'card', t: 0,
    update(dt) { this.t += dt; if (this.t > 0.4 && confirmPressed()) { popModal(this); if (cb) cb(); } },
    render() {
      dim(0.4);
      const w = 252, h = 58 + desc.length * 11 + 20, x = (W - w) / 2, y = Math.max(16, (H - h) / 2);
      paper(x, y, w, h, { head: 'HOMEWORK', holes: true, ruleOff: 25 });
      txt('CLASS: ' + T.subject, x + 20, y + 18, INK);
      txt(T.name, x + w - 8, y + 18, REDPEN, { align: 'right' });
      txt('TOPIC: ' + a.topic.toUpperCase(), x + 20, y + 29, NAVY);
      desc.forEach((l, i) => txt(l, x + 20, y + 40 + i * 11, INK));
      const goal = a.kind === 'math' ? 'ANSWER ALL 5' : 'WRITE ' + a.goal + ' WORDS';
      txt(goal, x + 20, y + 42 + desc.length * 11, GREEN);
      if (this.t > 0.4 && blink()) txt(KEY('PRESS ENTER', 'TAP OR PRESS A'), x + w / 2, y + h - 10, FADED, { align: 'center' });
    },
  });
}

// ---------------- Tables and homework ----------------
function homeworkLabel() { return SUBJECTS.some(s => G.classes[s].status === 'assigned') ? 'WRITE YOUR HOMEWORK' : null; }
function tableLabel(A) { return A.id === 'lunch' && G.tray ? 'EAT YOUR LUNCH' : homeworkLabel(); }
function tableAct(A) {
  if (A.id === 'lunch' && G.tray) { eatLunch(); return; }
  const list = SUBJECTS.filter(s => G.classes[s].status === 'assigned');
  if (!list.length) return;
  if (list.length === 1) { startHomework(list[0]); return; }
  openMenu({
    title: 'WHICH HOMEWORK?', w: 240,
    items: list.map(s => ({ label: TEACHERS[s].subject, right: G.classes[s].a.topic.toUpperCase().slice(0, 18), act: () => startHomework(s) })),
  });
}

function sitNearest() {
  const p = G.p;
  const s = (AREA.seats || []).filter(q => !q.taken).sort((a, b) => dist(a.x, a.y, p.x, p.y) - dist(b.x, b.y, p.x, p.y))[0];
  if (s && dist(s.x, s.y, p.x, p.y) < 30) { p.x = s.x; p.y = s.y; p.dir = 'up'; p.frame = 'S'; petBeside(); }
}
// Put the pet next to you when you sit down.
function petBeside() {
  const p = G.p, side = p.x > 160 ? -12 : 12;
  const spot = { x: p.x + side, y: p.y };
  G.trail = Array.from({ length: 25 }, () => ({ ...spot }));
  G.petObj = { x: spot.x, y: spot.y, dir: side > 0 ? 'left' : 'right', moving: false };
}

const hwRoot = document.getElementById('hw');
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
const titleCase = s => s.toLowerCase().replace(/(^|[\s.])([a-z])/g, (m, a, b) => a + b.toUpperCase());

function startHomework(id) {
  if (have('paper') < 1 || have('pencil') < 1) {
    say('', 'YOU NEED 1 PAPER AND 1 PENCIL TO WRITE YOUR HOMEWORK. FIND SOME IN THE HALLWAY OR BUY THEM FROM A STUDENT WITH A $ BUBBLE.');
    return;
  }
  sitNearest();
  const c = G.classes[id], a = c.a, T = TEACHERS[id];
  clearKeys();
  hwRoot.textContent = '';
  const sheet = el('div', 'sheet');
  const hdr = el('div', 'hdr');
  hdr.append(el('span', null, T.subject + ' HOMEWORK'), el('span', null, titleCase(T.name)));
  sheet.append(hdr);
  sheet.append(el('div', 'meta', 'Name: ' + titleCase(charDef().name) + '   ·   ' + charDef().gradeName.toLowerCase().replace(/^\w/, ch => ch.toUpperCase()) + '   ·   Topic: ' + a.topic));
  sheet.append(el('div', 'desc', a.prompt + (a.kind === 'essay' ? ' (' + a.goal + ' words)' : '')));
  const count = el('span', 'count');
  const warn = el('div', 'warn');
  let input, inputs = [];
  if (a.kind === 'math') {
    const ol = el('ol', 'math');
    a.problems.forEach((q, i) => {
      const li = el('li');
      li.append(el('span', 'q', q.a + ' ' + q.op + ' ' + q.b + ' ='));
      const inp = el('input');
      inp.type = 'text'; inp.inputMode = 'numeric'; inp.autocomplete = 'off'; inp.maxLength = 4;
      inp.value = c.answers[i] || '';
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); if (inputs[i + 1]) inputs[i + 1].focus(); else done.focus(); }
      });
      inp.addEventListener('input', update);
      inputs.push(inp);
      li.append(inp);
      ol.append(li);
    });
    sheet.append(ol);
  } else {
    input = el('textarea');
    input.placeholder = 'Start writing here...';
    input.value = c.draft || '';
    input.spellcheck = true;
    input.addEventListener('input', update);
    sheet.append(input);
  }
  sheet.append(warn);
  const foot = el('div', 'foot');
  const later = el('button', null, 'Save for later');
  const done = el('button', 'go', 'Turn it in');
  foot.append(count, later, done);
  sheet.append(foot);
  hwRoot.append(sheet);

  let warned = false;
  function update() {
    warned = false; warn.textContent = '';
    if (a.kind === 'math') {
      const filled = inputs.filter(i => i.value.trim()).length;
      count.textContent = filled + ' of 5 answered';
      count.classList.toggle('good', filled === 5);
    } else {
      const n = wordList(input.value).length;
      count.textContent = n + ' / ' + a.goal + ' words';
      count.classList.toggle('good', n >= a.goal);
    }
  }
  update();

  document.body.classList.add('writing');
  const modal = pushModal({ kind: 'homework', update() {}, render() { dim(0.55); } });
  function close() {
    document.body.classList.remove('writing');
    hwRoot.textContent = '';
    popModal(modal);
    clearKeys();
    for (const k in pressed) delete pressed[k];
  }
  function saveDraft() {
    if (a.kind === 'math') c.answers = inputs.map(i => i.value);
    else c.draft = input.value;
  }
  later.addEventListener('click', () => { saveDraft(); close(); });
  done.addEventListener('click', () => {
    saveDraft();
    const short = a.kind === 'math'
      ? inputs.filter(i => i.value.trim()).length < 3
      : wordList(input.value).length < a.goal * 0.3;
    if (short && !warned) {
      warned = true;
      warn.textContent = 'This looks unfinished, so it may get an F. Press "Turn it in" again to hand it in anyway.';
      return;
    }
    if (have('paper') < 1 || have('pencil') < 1) { close(); return; }
    G.inv.paper--; G.inv.pencil--;
    c.res = a.kind === 'math' ? gradeMath(c.answers, a) : gradeEssay(c.draft, a);
    c.status = 'written';
    close();
    Sound.play('write');
    say('', 'HOMEWORK FINISHED! (YOU USED 1 PAPER AND 1 PENCIL.) TAKE IT TO ' + T.name + ' IN THE ' + ROOM_BY_ID[id].sign + ' ROOM FOR A GRADE.');
  });
  hwRoot.onkeydown = e => {
    if (e.key === 'Escape') { e.preventDefault(); saveDraft(); close(); }
    else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); done.click(); }
  };
  // Phones only open the keyboard when the player taps the paper, so only focus on desktop.
  if (!TOUCH.on) setTimeout(() => (input || inputs[0]).focus(), 50);
}

// ---------------- Grades ----------------
function showGrade(id) {
  const c = G.classes[id], T = TEACHERS[id], r = c.res;
  c.grade = r.grade;
  c.status = 'graded';
  const comment = wrap(r.comment, 30);
  pushModal({
    kind: 'grade', t: 0, stamped: false,
    update(dt) {
      this.t += dt;
      if (!this.stamped && this.t > 0.7) {
        this.stamped = true;
        Sound.play('stamp');
        if (r.grade === 'A' || r.grade === 'B') setTimeout(() => Sound.play('cheer'), 250);
      }
      if (this.t > 0.9 && confirmPressed()) { popModal(this); afterGrade(id); }
    },
    render() {
      dim(0.45);
      const x = 30, y = 14, w = 260, h = 152;
      paper(x, y, w, h, { head: T.subject + ' HOMEWORK', holes: true });
      txt('NAME: ' + charDef().name, x + 20, y + 18, INK);
      txt('TOPIC: ' + c.a.topic.toUpperCase().slice(0, 24), x + 20, y + 29, INK);
      r.notes.forEach((nt, i) => {
        const ny = y + 44 + i * 11;
        drawIcon(nt.ok ? 'check' : 'x', x + 20, ny);
        txt(nt.text, x + 30, ny, nt.ok ? GREEN : REDPEN);
      });
      comment.forEach((l, i) => txt(l, x + 20, y + 106 + i * 10, REDPEN));
      txt('- ' + T.name, x + 20, y + 106 + comment.length * 10 + 2, REDPEN);
      if (this.stamped) {
        const k = clamp((this.t - 0.7) / 0.15, 0, 1);
        const sc = Math.round(lerp(8, 4, k));
        drawGradeCircle(x + 214, y + 62, r.grade, sc, Math.round(lerp(34, 20, k)));
        txt('WORTH $' + GRADE_CASH[r.grade], x + 214, y + 92, INK, { align: 'center' });
      }
      if (this.t > 0.9 && blink()) txt(KEY('ENTER', 'A'), x + w - 8, y + h - 10, FADED, { align: 'right' });
    },
  });
}

function afterGrade(id) {
  const T = TEACHERS[id];
  if (allGraded()) {
    Sound.play('fanfare');
    say(T.name, 'WOW, YOU HAVE A GRADE FROM ALL 8 CLASSES! HERE IS YOUR REPORT CARD.', () => go(() => setScene('report')));
  } else {
    toast('CLASSES DONE: ' + gradedCount() + ' OF 8');
  }
}

// ---------------- Shopping and trading ----------------
function openShop(n) {
  openMenu({
    title: n.name + "'S STAND", w: 236,
    sub: () => 'HI! YOU HAVE $' + G.money + '. WHAT WOULD YOU LIKE?',
    items: () => n.stock.map(id => {
      const it = ITEMS[id];
      return {
        label: it.name, icon: id, right: '$' + it.price, keep: true, sound: 'buy',
        dis: G.money < it.price, why: 'NOT ENOUGH MONEY!',
        act: () => { G.money -= it.price; give(id); toast('YOU GOT A ' + it.name + '! (YOU HAVE ' + have(id) + ')'); },
      };
    }),
  });
}

function partsText(obj) {
  return Object.entries(obj).map(([k, v]) => {
    if (k === 'money') return '$' + v;
    const s = ITEMS[k].short;
    return v > 1 ? v + ' ' + s + 'S' : s;
  }).join(' + ');
}
function canGive(obj) {
  return Object.entries(obj).every(([k, v]) => (k === 'money' ? G.money >= v : have(k) >= v));
}
function doTrade(o) {
  for (const [k, v] of Object.entries(o.give)) { if (k === 'money') G.money -= v; else G.inv[k] -= v; }
  for (const [k, v] of Object.entries(o.get)) { if (k === 'money') G.money += v; else give(k, v); }
  o.done = true;
  toast('TRADED! YOU GOT ' + partsText(o.get));
}
function openTrade(n) {
  openMenu({
    title: 'TRADE WITH ' + n.name, w: 272,
    sub: 'YOU GIVE ... FOR WHAT I GIVE. EACH TRADE WORKS ONCE A DAY.',
    items: () => n.offers.map(o => ({
      label: partsText(o.give) + ' FOR ' + partsText(o.get), keep: true, sound: 'buy',
      right: o.done ? 'DONE' : '', rightCol: GREEN,
      dis: o.done || !canGive(o.give), why: o.done ? 'YOU ALREADY MADE THAT TRADE.' : "YOU DON'T HAVE THAT YET.",
      act: () => doTrade(o),
    })),
  });
}

// ---------------- Free time: lunch, recess, library, piano ----------------
function getLunch() {
  G.tray = G.lunchMenu;
  Sound.play('pickup');
  say('LUNCH LADY', 'IT IS ' + G.lunchMenu + ' DAY! HERE IS YOUR TRAY. FIND A SEAT AT A TABLE AND ENJOY.');
}
function eatLunch() {
  sitNearest();
  startActivity('eat', () => { G.tray = null; G.lunchDone = true; });
}
function readForFun() {
  const b = FUN_BOOKS[G.bookIdx % FUN_BOOKS.length];
  G.bookIdx++;
  startActivity('read', null, b);
}
function playPiano() {
  Sound.play('piano');
  addFloat(G.p.x + (Math.random() * 16 - 8), G.p.y - 26, '*', ['#e05050', '#4aa8f0', '#f2c838', '#3fb26a'][Math.floor(Math.random() * 4)]);
}

const ACTIVITIES = {
  eat: { title: () => 'LUNCH: ' + (G.tray || G.lunchMenu), verb: 'TAKE A BITE', need: 6, sound: 'chomp', done: 'YUM! ALL DONE. GO ON TO WHATEVER IS NEXT WHEN YOU ARE READY.' },
  read: { title: b => b.title, verb: 'TURN THE PAGE', need: 4, sound: 'page', done: 'WHAT A FUN BOOK! COME BACK AND READ ANOTHER ANY TIME.' },
  swing: { title: () => 'THE SWINGS', verb: 'PUMP YOUR LEGS', need: 6, sound: 'whee', done: 'WHEEE! THAT WAS FUN. PLAY MORE OR HEAD BACK INSIDE.' },
  slide: { title: () => 'THE BIG SLIDE', verb: 'CLIMB UP', need: 5, sound: 'move', done: 'WHOOSH! WHAT A RIDE. PLAY MORE OR HEAD BACK INSIDE.' },
  sand: { title: () => 'THE SANDBOX', verb: 'ADD SAND', need: 5, sound: 'chomp', done: 'WHAT A GREAT SANDCASTLE! PLAY MORE OR HEAD BACK INSIDE.' },
};

function startActivity(kind, cb, book) {
  const A = ACTIVITIES[kind];
  pushModal({
    kind: 'activity', n: 0, t: 0, done: false,
    update(dt) {
      this.t += dt;
      if (backPressed() && !this.done) { popModal(this); return; }
      if (!confirmPressed() || this.t < 0.15) return;
      if (this.done) {
        popModal(this);
        if (kind === 'swing' || kind === 'slide' || kind === 'sand') G.recessDone = true;
        if (cb) cb();
        say('', A.done);
        return;
      }
      this.n++; this.t = 0;
      Sound.play(kind === 'slide' && this.n === A.need ? 'whee' : A.sound);
      if (this.n >= A.need) { this.done = true; Sound.play('coin'); }
    },
    render() {
      dim(0.4);
      const x = 40, y = 18, w = 240, h = 146;
      paper(x, y, w, h, { head: A.title(book), rules: false, margin: false });
      const k = this.n / A.need;
      const cx = x + w / 2, cy = y + 70;
      if (kind === 'eat') drawLunchTray(cx, cy, k);
      else if (kind === 'read') drawOpenBook(cx, cy, book, this.n);
      else if (kind === 'swing') drawSwingScene(cx, cy, k, this.t);
      else if (kind === 'slide') drawSlideScene(cx, cy, this.n, A.need, this.t);
      else if (kind === 'sand') drawSandcastle(cx, cy, this.n);
      for (let i = 0; i < A.need; i++) {
        ctx.fillStyle = i < this.n ? '#ff6f8f' : '#d8d0c0';
        txt('@', cx - A.need * 5 + i * 10 + 2, y + h - 26, i < this.n ? '#ff6f8f' : '#d8d0c0');
      }
      const msg = this.done ? KEY('ALL DONE! PRESS ENTER', 'ALL DONE! TAP OR PRESS A') : KEY('SPACE: ', 'A: ') + A.verb;
      if (!this.done || blink()) txt(msg, cx, y + h - 13, this.done ? GREEN : INK, { align: 'center' });
    },
  });
}

function drawLunchTray(cx, cy, k) {
  ctx.fillStyle = '#7a8a9a'; ctx.fillRect(cx - 56, cy - 30, 112, 60);
  ctx.fillStyle = '#a8b8c8'; ctx.fillRect(cx - 54, cy - 28, 108, 56);
  ctx.fillStyle = '#8a9aaa'; ctx.fillRect(cx - 6, cy - 28, 2, 56); ctx.fillRect(cx - 54, cy, 48, 2);
  const left = Math.max(0, 1 - k);
  const menu = G.tray || G.lunchMenu;
  const col = { PIZZA: '#f2b040', TACOS: '#e8c070', 'MAC AND CHEESE': '#f6d040', 'CHICKEN NUGGETS': '#d89040', SPAGHETTI: '#f0e0a0' }[menu] || '#f2b040';
  const fw = Math.round(44 * left), fh = Math.round(40 * left);
  if (fw > 0) {
    ctx.fillStyle = col; ctx.fillRect(cx + 26 - fw / 2, cy - fh / 2, fw, fh);
    ctx.fillStyle = menu === 'PIZZA' ? '#d84a3a' : menu === 'SPAGHETTI' ? '#d84a3a' : shade(col, -0.2);
    for (let i = 0; i < 5; i++) if (hash2(i, 4) < left) ctx.fillRect(cx + 26 - fw / 2 + Math.floor(hash2(i, 2) * Math.max(1, fw - 4)), cy - fh / 2 + Math.floor(hash2(2, i) * Math.max(1, fh - 4)), 4, 3);
  }
  if (k < 0.5) { ctx.fillStyle = '#5ab04a'; pixelEllipse(ctx, cx - 30, cy - 14, 10, 7); }
  if (k < 0.8) { ctx.fillStyle = '#f04040'; pixelEllipse(ctx, cx - 30, cy + 15, 6, 6); ctx.fillStyle = '#5ab04a'; ctx.fillRect(cx - 30, cy + 7, 2, 3); }
  ctx.fillStyle = '#4a7ad8'; ctx.fillRect(cx + 63, cy - 22, 28, 34);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(cx + 64, cy - 21, 26, 32);
  ctx.fillStyle = '#4a7ad8'; ctx.fillRect(cx + 64, cy - 6, 26, 10);
  ctx.fillStyle = '#d8e0f0'; for (let i = 0; i < 13; i++) ctx.fillRect(cx + 64 + i, cy - 28 + i / 2, 26 - i * 2, 1);
  txt('MILK', cx + 77, cy - 4, '#ffffff', { align: 'center' });
}

function drawOpenBook(cx, cy, book, n) {
  ctx.fillStyle = '#8a3a2a'; ctx.fillRect(cx - 100, cy - 44, 200, 84);
  ctx.fillStyle = '#fbf6e4'; ctx.fillRect(cx - 96, cy - 42, 94, 78); ctx.fillRect(cx + 2, cy - 42, 94, 78);
  ctx.fillStyle = '#d8d0b8'; ctx.fillRect(cx - 2, cy - 42, 4, 78);
  if (n === 0) {
    wrap(book.title, 14).forEach((l, i) => txt(l, cx - 49, cy - 30 + i * 10, NAVY, { align: 'center' }));
    txt('A FUN BOOK', cx - 49, cy + 16, FADED, { align: 'center' });
    ctx.fillStyle = '#f2c838'; pixelEllipse(ctx, cx + 49, cy - 4, 14, 14);
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(cx + 44, cy - 8, 2, 3); ctx.fillRect(cx + 52, cy - 8, 2, 3); ctx.fillRect(cx + 44, cy + 2, 10, 2);
    return;
  }
  const page = book.pages[Math.min(n - 1, book.pages.length - 1)];
  wrap(page, 14).forEach((l, i) => txt(l, cx - 92, cy - 36 + i * 10, INK));
  ctx.fillStyle = ['#4aa8f0', '#3fb26a', '#f070a0', '#f0a030'][n % 4];
  pixelEllipse(ctx, cx + 49, cy - 2, 20, 16);
  ctx.fillStyle = '#ffffff'; pixelEllipse(ctx, cx + 42, cy - 8, 4, 4); pixelEllipse(ctx, cx + 56, cy - 8, 4, 4);
  ctx.fillStyle = '#2a2a2a'; ctx.fillRect(cx + 42, cy - 8, 2, 2); ctx.fillRect(cx + 56, cy - 8, 2, 2); ctx.fillRect(cx + 44, cy + 4, 10, 2);
  txt(String(n), cx + 88, cy + 26, FADED, { align: 'right' });
}

function drawSwingScene(cx, cy, k, t) {
  ctx.fillStyle = '#d23c3c'; ctx.fillRect(cx - 50, cy - 40, 100, 3); ctx.fillRect(cx - 50, cy - 40, 3, 70); ctx.fillRect(cx + 47, cy - 40, 3, 70);
  const ang = Math.sin(G.t * 4) * (0.15 + k * 0.7);
  const px = cx + Math.sin(ang) * 40, py = cy - 37 + Math.cos(ang) * 40;
  ctx.strokeStyle = '#5a5a5a'; ctx.beginPath(); ctx.moveTo(cx, cy - 37); ctx.lineTo(px, py); ctx.stroke();
  ctx.fillStyle = '#3a3a3a'; ctx.fillRect(Math.round(px) - 6, Math.round(py), 12, 2);
  drawPerson(SPR.chars[G.char].down.S, px, py + 4, 0, 1);
  ctx.fillStyle = '#6ac25a'; ctx.fillRect(cx - 60, cy + 30, 120, 6);
}

function drawSlideScene(cx, cy, n, need, t) {
  ctx.fillStyle = '#6ac25a'; ctx.fillRect(cx - 80, cy + 30, 160, 6);
  ctx.fillStyle = '#4a7ad8'; ctx.fillRect(cx - 50, cy - 30, 3, 60); ctx.fillRect(cx - 38, cy - 30, 3, 60);
  for (let i = 0; i < 6; i++) ctx.fillRect(cx - 50, cy - 26 + i * 10, 15, 2);
  ctx.fillStyle = '#f2c838';
  for (let i = 0; i < 70; i++) ctx.fillRect(cx - 35 + i, cy - 30 + Math.round(i * 0.8), 4, 4);
  let px, py;
  if (n < need) { px = cx - 44; py = cy + 30 - n * (60 / need); }
  else { const s = clamp(t * 1.5, 0, 1); px = cx - 33 + s * 70; py = cy - 32 + s * 56; }
  drawPerson(SPR.chars[G.char][n < need ? 'up' : 'right'][n < need && n % 2 ? 'A' : 'S'], px, py, 0, 1);
}

function drawSandcastle(cx, cy, n) {
  ctx.fillStyle = '#f2d890'; ctx.fillRect(cx - 80, cy + 10, 160, 26);
  ctx.fillStyle = '#e0c070';
  const tw = [0, 1, 2, 3, 4, 5];
  if (n >= 1) ctx.fillRect(cx - 40, cy - 6, 80, 16);
  if (n >= 2) { ctx.fillRect(cx - 44, cy - 24, 16, 18); ctx.fillRect(cx + 28, cy - 24, 16, 18); }
  if (n >= 3) ctx.fillRect(cx - 12, cy - 36, 24, 30);
  if (n >= 4) { ctx.fillStyle = '#c8a050'; for (const t of tw) ctx.fillRect(cx - 12 + t * 4, cy - 40, 2, 4); ctx.fillStyle = '#5a3a1a'; ctx.fillRect(cx - 4, cy - 2, 8, 12); }
  if (n >= 5) { ctx.fillStyle = '#5a5a5a'; ctx.fillRect(cx, cy - 56, 1, 16); ctx.fillStyle = '#f070a0'; ctx.fillRect(cx + 1, cy - 56, 8, 5); }
  drawPet(G.pet, cx + 60, cy + 26, 'left', false);
}

// ---------------- Backpack menus ----------------
function openPause() {
  openMenu({
    title: 'BACKPACK', w: 200,
    items: () => [
      { label: 'BACK TO SCHOOL', act: () => {} },
      { label: 'MY REPORT CARD', icon: 'book', act: () => openTranscript() },
      { label: 'MY STUFF', icon: 'gumdrop', act: () => openStuff() },
      { label: 'MUSIC', right: G.musicOn ? 'ON' : 'OFF', keep: true, act: () => { G.musicOn = !G.musicOn; } },
      { label: 'HOW TO PLAY', act: () => openHowto() },
      { label: 'QUIT TO TITLE', act: () => openMenu({ title: 'QUIT TO TITLE?', w: 200, sub: 'TODAY WILL START OVER NEXT TIME. YOUR MONEY AND STUFF FROM FINISHED DAYS ARE SAVED.', items: [{ label: 'KEEP PLAYING', act: () => {} }, { label: 'QUIT', act: () => quitToTitle() }] }) },
    ],
  });
}

function quitToTitle() {
  G.money = G.dayStartMoney;
  loadGame();
  go(() => { setScene('title'); });
}

function openTranscript() {
  pushModal({
    kind: 'transcript',
    update() { if (confirmPressed() || backPressed()) popModal(this); },
    render() { dim(0.5); drawReportCard(false); },
  });
}

function openStuff() {
  pushModal({
    kind: 'stuff',
    update() { if (confirmPressed() || backPressed()) popModal(this); },
    render() {
      dim(0.5);
      const x = 40, y = 14, w = 240, h = 152;
      paper(x, y, w, h, { head: 'MY STUFF', holes: true, ruleOff: 30, gap: 12 });
      drawIcon('coin', x + 20, y + 20); txt('MONEY', x + 32, y + 21, INK); txt('$' + G.money, x + w - 10, y + 21, GREEN, { align: 'right' });
      const list = ['pencil', 'paper', ...SQUISHES];
      list.forEach((id, i) => {
        const ry = y + 33 + i * 12;
        drawIcon(id, x + 20, ry - 1);
        txt(ITEMS[id].name, x + 32, ry, have(id) ? INK : '#a8aec0');
        txt('X' + have(id), x + w - 10, ry, have(id) ? REDPEN : '#a8aec0', { align: 'right' });
      });
      const got = SQUISHES.filter(s => have(s)).length;
      txt('SQUISHIES COLLECTED: ' + got + ' OF ' + SQUISHES.length, x + w / 2, y + h - 12, NAVY, { align: 'center' });
    },
  });
}

const HOWTO = [
  'WALK WITH THE ARROW KEYS OR WASD (THE JOYSTICK ON A PHONE).',
  'PRESS SPACE (THE A BUTTON) TO PICK THINGS UP, TALK AND GO IN DOORS.',
  'TO JOIN A CLASS YOU NEED 1 PAPER AND 1 PENCIL. YOU GET 1 PAPER FOR GOING.',
  'WRITE YOUR HOMEWORK AT A TABLE, THEN TURN IT IN TO THE TEACHER.',
  'KIDS WITH A $ SELL STUFF. KIDS WITH ARROWS TRADE. AVOID KIDS WITH A GLOVE!',
  'GET A GRADE IN ALL 8 CLASSES, THEN TRADE YOUR REPORT CARD FOR MONEY.',
  'ESC OR TAB (MENU) OPENS YOUR BACKPACK. M TURNS MUSIC ON OR OFF.',
];
function openHowto(cb) {
  pushModal({
    kind: 'howto', t: 0,
    update(dt) { this.t += dt; if (this.t > 0.2 && (confirmPressed() || backPressed())) { popModal(this); if (cb) cb(); } },
    render() {
      dim(0.5);
      const x = 18, y = 8, w = 284, h = 164;
      paper(x, y, w, h, { head: 'HOW TO PLAY', holes: true, ruleOff: 26, gap: 10 });
      let ly = y + 19;
      for (const line of HOWTO) {
        const parts = wrap(line, 42);
        parts.forEach((l, i) => txt(l, x + 20, ly + i * 10, i ? INK : INK));
        txt('*', x + 9 + 8, ly, REDPEN, { align: 'right' });
        ly += parts.length * 10 + 2;
      }
      if (blink()) txt(KEY('PRESS ENTER', 'TAP TO CLOSE'), x + w / 2, y + h - 10, FADED, { align: 'center' });
    },
  });
}

// ---------------- Report card ----------------
function reportTotal() { return SUBJECTS.reduce((a, s) => a + (G.classes[s].grade ? GRADE_CASH[G.classes[s].grade] : 0), 0); }

function drawReportCard(final, extra) {
  const x = 18, y = 6, w = 284, h = 168;
  paper(x, y, w, h, { head: 'CASCADE VIEW ELEMENTARY SCHOOL', holes: true, rules: false, fill: '#fdf9ec' });
  txt(final ? 'REPORT CARD' : 'REPORT CARD (SO FAR)', x + w / 2, y + 18, REDPEN, { align: 'center' });
  const cd = charDef();
  txt('STUDENT: ' + cd.name, x + 20, y + 30, INK);
  txt(cd.gradeName, x + 150, y + 30, INK, { align: 'center' });
  txt('DAY ' + G.day, x + w - 10, y + 30, INK, { align: 'right' });
  const ty = y + 42;
  ctx.fillStyle = NAVY; ctx.fillRect(x + 16, ty - 2, w - 22, 10);
  txt('SUBJECT', x + 20, ty, '#ffffff'); txt('TEACHER', x + 112, ty, '#ffffff'); txt('GRADE', x + 210, ty, '#ffffff', { align: 'center' }); txt('$', x + w - 12, ty, '#ffffff', { align: 'right' });
  SUBJECTS.forEach((s, i) => {
    const ry = ty + 12 + i * 11, c = G.classes[s];
    if (i % 2) { ctx.fillStyle = '#eef2fa'; ctx.fillRect(x + 16, ry - 2, w - 22, 11); }
    txt(TEACHERS[s].subject, x + 20, ry, INK);
    txt(TEACHERS[s].name, x + 112, ry, '#5a6080');
    let g = '--', col = '#a8aec0';
    if (c.status === 'graded') { g = c.grade; col = REDPEN; }
    else if (c.status === 'written') { g = 'TURN IN'; col = '#c08020'; }
    else if (c.status === 'assigned') { g = 'HOMEWORK'; col = '#5a7ae0'; }
    txt(g, x + 210, ry, col, { align: 'center' });
    txt(c.grade ? '$' + GRADE_CASH[c.grade] : '', x + w - 12, ry, GREEN, { align: 'right' });
  });
  const fy = ty + 12 + 8 * 11 + 2;
  ctx.fillStyle = INK; ctx.fillRect(x + 16, fy - 3, w - 22, 1);
  txt('A=$5  B=$4  C=$2  D=$1  F=$0', x + 20, fy + 2, FADED);
  txt('TOTAL $' + reportTotal(), x + w - 12, fy + 2, GREEN, { align: 'right' });
  if (extra) extra(x, y, w, h, fy);
  else if (blink()) txt(KEY('PRESS ENTER TO CLOSE', 'TAP TO CLOSE'), x + w / 2, y + h - 10, FADED, { align: 'center' });
}
