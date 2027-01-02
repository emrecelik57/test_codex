/* Commandes : manche flottant à gauche, caméra et boutons à droite ; clavier et souris en secours.
   Garder le doigt sur « frapper » déclenche le coup lourd ; glisser depuis un bouton tourne la caméra. */
const Input = (() => {
  const s = { mx: 0, my: 0, lx: 0, ly: 0, grap: false, touch: matchMedia('(pointer:coarse)').matches, sens: 1, idle: 9 }, press = {}, keys = {}, $ = id => document.getElementById(id);
  let enabled = false, stick = null, onPause = () => { }, hitT = 0; const looks = new Map();
  const fire = k => { press[k] = true; }, hitDown = () => { clearTimeout(hitT); hitT = setTimeout(() => { hitT = 0; fire('heavy'); }, 260); }, hitUp = () => { if (hitT) { clearTimeout(hitT); hitT = 0; fire('hit'); } };
  function init(pause, act) {
    onPause = pause; const pad = $('pad'), base = $('stick'), knob = $('knob'); document.body.classList.toggle('touch', s.touch);
    const look = (id, e) => { const p = looks.get(id); if (!p) return; const k = .0050 * s.sens; s.lx += (e.clientX - p.x) * k; s.ly += (e.clientY - p.y) * k; p.x = e.clientX; p.y = e.clientY; };
    const locked = () => document.pointerLockElement === pad;
    pad.addEventListener('pointerdown', e => {
      if (!enabled) return; e.preventDefault();
      if (e.pointerType === 'mouse') { if (locked()) { if (e.button === 2) s.grap = true; else if (e.button === 0) hitDown(); else fire('lock'); return; } try { const r = pad.requestPointerLock && pad.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch { } if (e.button === 2) s.grap = true; }
      else if (!s.touch) { s.touch = true; document.body.classList.add('touch'); }
      try { pad.setPointerCapture(e.pointerId); } catch { }
      if (e.pointerType !== 'mouse' && e.clientX < innerWidth * .46 && !stick) { const r = 58, x = clamp(e.clientX, r + 8, innerWidth * .5), y = clamp(e.clientY, r + 8, innerHeight - r - 8); stick = { id: e.pointerId, x, y }; base.style.transform = `translate(${x - r}px,${y - r}px)`; base.classList.add('on'); moveStick(e); } else looks.set(e.pointerId, { x: e.clientX, y: e.clientY });
    });
    const moveStick = e => { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const d = Math.hypot(dx, dy), m = 50; if (d > m) { dx *= m / d; dy *= m / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; const k = clamp((Math.min(d, m) / m - .14) / .72, 0, 1), l = Math.hypot(dx, dy) || 1; s.mx = dx / l * k; s.my = -dy / l * k; };
    pad.addEventListener('pointermove', e => { if (stick && e.pointerId === stick.id) moveStick(e); else look(e.pointerId, e); });
    const up = e => { if (stick && e.pointerId === stick.id) { stick = null; s.mx = s.my = 0; base.classList.remove('on'); knob.style.transform = ''; } looks.delete(e.pointerId); if (e.pointerType === 'mouse') { if (e.button === 2) s.grap = false; if (e.button === 0) hitUp(); } }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(n, up);
    document.addEventListener('mousemove', e => { if (locked()) { s.lx += e.movementX * .0024 * s.sens; s.ly += e.movementY * .0024 * s.sens; } }); document.addEventListener('pointerlockchange', () => { if (!locked()) s.grap = false; });
    const button = (id, down, upf) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); if (!enabled) return; try { b.setPointerCapture(e.pointerId); } catch { } b.classList.add('on'); looks.set(e.pointerId, { x: e.clientX, y: e.clientY }); down(); }); b.addEventListener('pointermove', e => look(e.pointerId, e)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, e => { if (!looks.delete(e.pointerId)) return; b.classList.remove('on'); upf && upf(); }); };
    button('bHit', hitDown, hitUp); button('bRoll', () => fire('roll')); button('bJump', () => fire('jump')); button('bGrap', () => s.grap = true, () => s.grap = false); button('bHeal', () => fire('heal')); button('bLock', () => fire('lock')); button('bAct', () => fire('act'));
    const axes = () => { const x = (keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0), y = (keys.KeyW || keys.ArrowUp || 0) - (keys.KeyS || keys.ArrowDown || 0), l = Math.hypot(x, y) || 1; if (!stick) { s.mx = x / l; s.my = y / l; } };
    const MAP = { Space: 'jump', ShiftLeft: 'roll', ShiftRight: 'roll', KeyR: 'heal', KeyQ: 'lock', Tab: 'lock', KeyC: 'heavy', KeyF: 'act', Enter: 'act', KeyX: 'hit' };
    addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) onPause(); return; } if (!enabled) return; if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = 1; if (MAP[e.code]) fire(MAP[e.code]); if (e.code === 'KeyE') s.grap = true; axes(); });
    addEventListener('keyup', e => { keys[e.code] = 0; if (e.code === 'KeyE') s.grap = false; axes(); });
    for (const n of ['contextmenu', 'selectstart', 'dragstart', 'gesturestart', 'dblclick']) document.addEventListener(n, e => { if (!e.target.closest('input,a')) e.preventDefault(); }); document.addEventListener('touchmove', e => { if (!e.target.closest('.sheet')) e.preventDefault(); }, { passive: false });
  }
  s.init = init; s.take = k => { const v = press[k]; press[k] = false; return v; }; s.fire = fire;
  s.enable = v => { enabled = v; if (!v) { s.mx = s.my = s.lx = s.ly = 0; s.grap = false; for (const k in press) press[k] = false; clearTimeout(hitT); hitT = 0; stick = null; looks.clear(); for (const k in keys) keys[k] = 0; $('stick').classList.remove('on'); document.querySelectorAll('.act').forEach(b => b.classList.remove('on')); if (document.pointerLockElement) document.exitPointerLock(); } };
  return s;
})();
