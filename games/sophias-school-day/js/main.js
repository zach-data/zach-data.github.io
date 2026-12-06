'use strict';
// Scenes, music and the main loop.

const SCENES = {
  intro: { update: updateIntro, render: renderIntro },
  title: { update: updateTitle, render: renderTitle },
  charSelect: { update: updateCharSelect, render: renderCharSelect },
  petSelect: { update: updatePetSelect, render: renderPetSelect },
  bus: { update: updateBus, render: renderBus },
  world: { update: updateWorld, render: renderWorld },
  report: { update: updateReport, render: renderReport },
  dayEnd: { update: updateDayEnd, render: renderDayEnd },
};

function updateMusic(dt) {
  if (!G.musicOn || !Sound.ctx || Sound.ctx.state !== 'running') return;
  const m = G.music;
  m.acc += dt;
  while (m.acc >= MUSIC.stepDur) {
    m.acc -= MUSIC.stepDur;
    const s = m.step;
    const n = MUSIC.mel[s % MUSIC.mel.length];
    if (n) Sound.tone(Sound.midi(n), 0.15, 'triangle', 0.028);
    if (s % 4 === 0) Sound.tone(Sound.midi(MUSIC.bass[(s / 4 | 0) % MUSIC.bass.length]), 0.3, 'triangle', 0.04);
    m.step++;
  }
}

function step(dt) {
  G.t += dt;
  G.sceneT += dt;
  if (G.toast) { G.toast.t -= dt; if (G.toast.t <= 0) G.toast = null; }
  const f = G.fade;
  if (f.dir === 1) {
    f.a += dt * 4;
    if (f.a >= 1) { f.a = 1; f.dir = -1; const cb = f.cb; f.cb = null; if (cb) cb(); }
  } else if (f.dir === -1) {
    f.a -= dt * 3;
    if (f.a <= 0) { f.a = 0; f.dir = 0; }
  }
  // Ignore new input while the screen is fading out.
  if (f.dir === 1) { for (const k in pressed) delete pressed[k]; mouse.click = false; }
  if (pressed.mute) { G.musicOn = !G.musicOn; toast(G.musicOn ? 'MUSIC ON' : 'MUSIC OFF'); }

  updateMusic(dt);
  const m = topModal();
  if (m) m.update(dt);
  else SCENES[G.scene].update(dt);

  ctx.clearRect(0, 0, W, H);
  SCENES[G.scene].render();
  for (const md of G.modals) md.render();
  renderToast();
  if (f.a > 0) {
    ctx.globalAlpha = f.a;
    ctx.fillStyle = '#0d1430';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }

  for (const k in pressed) delete pressed[k];
  mouse.click = false;
  mouse.moved = false;
}

loadGame();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Testing hook: advance the game without waiting for the browser.
window.SchoolDay = {
  G, keys, pressed, mouse, newDay, startBus, enterArea, gradeEssay, gradeMath,
  get area() { return AREA; },
  tick(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt); },
};
