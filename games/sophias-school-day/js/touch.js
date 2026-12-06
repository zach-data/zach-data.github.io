'use strict';
// On-screen controls for phones and tablets: a joystick, A and B buttons, and a MENU button.
// They feed the same keys/pressed state as the keyboard.

(function () {
  const root = document.createElement('div');
  root.id = 'touch';
  root.innerHTML =
    '<div id="rotate">TURN YOUR PHONE SIDEWAYS FOR A BIGGER VIEW</div>' +
    '<div id="tbtns"><button data-k="menu">MENU</button></div>' +
    '<div id="stick"><div id="knob"></div></div>' +
    '<div id="abtns"><button data-k="back" class="b">B</button><button data-k="action" class="a">A</button></div>';
  document.body.appendChild(root);

  function enable() {
    if (document.body.classList.contains('touch')) return;
    TOUCH.on = true;
    document.body.classList.add('touch');
    fit();
  }
  if (TOUCH.on) { TOUCH.on = false; enable(); }
  addEventListener('touchstart', e => { if (!inOverlay(e)) enable(); }, { passive: true });
  // iOS only lets audio start from a touch gesture.
  addEventListener('touchend', () => Sound.unlock(), { passive: true });
  document.addEventListener('gesturestart', e => e.preventDefault());

  const capture = (el, id) => { try { el.setPointerCapture(id); } catch (e) { /* pointer already gone */ } };
  const press = k => { if (!keys[k]) pressed[k] = true; keys[k] = true; pressed.any = true; };

  // ---- Joystick ----
  const stick = root.querySelector('#stick'), knob = root.querySelector('#knob');
  const DIRS = ['up', 'down', 'left', 'right'];
  let stickId = null;

  function setStick(e) {
    const r = stick.getBoundingClientRect();
    const R = r.width / 2;
    const dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
    const d = Math.hypot(dx, dy);
    const want = { up: false, down: false, left: false, right: false };
    if (d > R * 0.28) {
      const walking = G.scene === 'world' && !G.modals.length;
      if (walking) {
        if (dx > d * 0.38) want.right = true; else if (dx < -d * 0.38) want.left = true;
        if (dy > d * 0.38) want.down = true; else if (dy < -d * 0.38) want.up = true;
      } else if (Math.abs(dx) > Math.abs(dy)) want[dx > 0 ? 'right' : 'left'] = true;
      else want[dy > 0 ? 'down' : 'up'] = true;
    }
    for (const k of DIRS) { if (want[k]) press(k); else keys[k] = false; }
    const m = Math.min(d, R * 0.6) / (d || 1);
    knob.style.transform = 'translate(' + dx * m + 'px,' + dy * m + 'px)';
  }
  function releaseStick() {
    stickId = null;
    for (const k of DIRS) keys[k] = false;
    knob.style.transform = '';
    stick.classList.remove('on');
  }
  stick.addEventListener('pointerdown', e => {
    e.preventDefault();
    enable(); Sound.unlock();
    stickId = e.pointerId;
    capture(stick, e.pointerId);
    stick.classList.add('on');
    setStick(e);
  });
  stick.addEventListener('pointermove', e => { if (e.pointerId === stickId) setStick(e); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stick.addEventListener(ev, e => { if (e.pointerId === stickId) releaseStick(); });
  }

  // ---- Buttons ----
  for (const b of root.querySelectorAll('button')) {
    const k = b.dataset.k;
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      enable(); Sound.unlock();
      if (navigator.vibrate) navigator.vibrate(8);
      capture(b, e.pointerId);
      press(k);
      b.classList.add('on');
    });
    const up = () => { keys[k] = false; b.classList.remove('on'); };
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, up);
  }

  // ---- Tapping the game screen works like a mouse click ----
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    e.preventDefault();
    enable(); Sound.unlock();
    toCanvas(e);
    mouse.moved = true; mouse.click = true; pressed.any = true;
  });

  addEventListener('blur', releaseStick);
})();
