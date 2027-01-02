/* Chef d'orchestre : chargement, écrans, déroulé de la partie, affichage, qualité automatique. */
const Game = (() => {
  const $ = id => document.getElementById(id), g = { state: 'load', time: 0, clock: 0, deaths: 0, kills: [], stop: 0, slowT: 0, slowK: 1, boss_: null, final: false, won: false };
  const FILES = ['city.bin', 'hero.bin', 'hammer.bin', 'cendreux.bin', 'racinier.bin', 'reclus.bin', 'pleureuse.bin', 'boss.bin', 'anim.bin', 'sky.jpg', ...[...Array(20)].map((_, i) => 't' + String(i).padStart(2, '0') + '.jpg')];
  const SAVE = 'brumegarde-cendres'; let cardT = 0, here = null, last = 0, acc = 0, frames = 0, fT = 0, auto = true, sayT = 0, titleA = 0, bossTrail = 1, tiredT = 0, slowFps = 0, fastFps = 0, scale = 1, hurtR = 0, nearAct = null;
  const load = () => { try { return JSON.parse(localStorage.getItem(SAVE)) || {}; } catch { return {}; } }, store = o => { try { localStorage.setItem(SAVE, JSON.stringify({ ...load(), ...o })); } catch { } };

  async function boot() {
    try {
      const bytes = +document.body.dataset.bytes || 15e6; await Files.load(FILES, bytes, k => { $('bar').style.transform = `scaleX(${k})`; $('pct').textContent = Math.round(k * 100) + ' %'; });
      $('pct').textContent = 'La ville se dresse…'; await new Promise(r => setTimeout(r, 30));
      const small = matchMedia('(pointer:coarse)').matches; await Matter.load(); await View.init($('view')); const sv = load(); if (sv.q !== undefined && sv.q >= 0) { auto = false; View.setLevel(sv.q); } else View.setLevel(small ? 1 : 2); if (sv.sound === false) Sound.on = false; if (sv.sens) Input.sens = sv.sens;
      Actors.loadClips(); for (const m of ['hero', 'hammer', 'cendreux', 'racinier', 'reclus', 'pleureuse', 'boss']) Actors.loadModel(m);
      City.build(View.scene); Fx.build(View.scene); Hero.build(View.scene); Foes.build(View.scene); Fx.extra.push(Hero.lantern); Input.init(() => g.state === 'play' ? pause() : g.state === 'pause' && resume()); setupUI(sv);
      here = City.braziers[0]; here.lit = true; toStart(); camera(0, true); $('load').classList.add('off'); show('title'); g.state = 'title'; requestAnimationFrame(t => { last = t; loop(t); });
    } catch (e) { console.error(e); $('pct').textContent = e.message === 'webgl2' ? 'Ce navigateur ne sait pas afficher la 3D nécessaire (WebGL 2).' : 'Chargement interrompu. Recharge la page pour réessayer.'; }
  }
  const show = id => { for (const s of ['title', 'pause', 'dead', 'win']) $(s).classList.toggle('on', s === id); document.body.classList.toggle('playing', g.state === 'play'); };
  function toStart() { const a = Math.atan2(-here.x, -here.z); Hero.place(here.x + Math.sin(a) * 1.2 + Math.cos(a) * 1.9, here.z + Math.cos(a) * 1.2 - Math.sin(a) * 1.9, a); }

  function setupUI(sv) {
    const q = $('quality'), s = $('sound'), names = ['Basse', 'Moyenne', 'Haute'], lab = () => { q.textContent = 'Image : ' + (auto ? 'automatique' : names[View.level].toLowerCase()); s.textContent = 'Son : ' + (Sound.on ? 'activé' : 'coupé'); }; lab();
    q.onclick = () => { if (auto) { auto = false; View.setLevel(0); } else if (View.level < 2) View.setLevel(View.level + 1); else auto = true; scale = 1; View.setScale(1); store({ q: auto ? -1 : View.level }); lab(); }; s.onclick = () => { Sound.on = !Sound.on; store({ sound: Sound.on }); lab(); }; $('sens').value = Input.sens; $('sens').oninput = e => { Input.sens = +e.target.value; store({ sens: Input.sens }); };
    $('new').onclick = () => { reset(); begin(); }; const c = $('cont'); c.hidden = !(sv.kills && sv.kills.length); c.onclick = () => { reset(); const v = load(); for (const k of v.kills || []) { const f = Foes.giants.find(q => q.kind === k); if (f) { f.alive = false; f.state = 'dead'; f.t = 99; f.actor.u.uDis.value = 1; f.actor.show(false); reward(k); } } here = City.braziers[v.at || 0] || here; here.lit = true; toStart(); begin(); };
    $('resume').onclick = resume; $('bPause').onclick = pause; $('quit').onclick = () => { reset(); g.state = 'title'; $('cont').hidden = !((load().kills || []).length); show('title'); }; $('again').onclick = revive; $('replay').onclick = () => { store({ kills: [], at: 0 }); reset(); g.state = 'title'; $('cont').hidden = true; show('title'); };
    addEventListener('resize', () => View.resize()); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (g.state === 'play') pause(); else Sound.pause(true); } else if (g.state !== 'pause') Sound.pause(false); });
  }
  function reset() { const b = Foes.giants.findIndex(q => q.kind === 'boss'); if (b >= 0) { Foes.giants[b].actor.dispose(View.scene); Foes.giants.splice(b, 1); } for (const f of Foes.giants) f.reset(); Foes.respawn(); Object.assign(g, { time: 0, deaths: 0, kills: [], boss_: null, final: false, won: false, slowT: 0, stop: 0 }); Object.assign(Hero, { max: 100, hp: 100, healMax: 4, heal: 4, power: 1, dead: false }); City.braziers.forEach((q, i) => q.lit = i === 0); here = City.braziers[0]; Fx.clear(); toStart(); boss(null, null, true); View.grade.red = View.grade.fade = 0; hud(true); }
  function begin() { Sound.start(); Sound.pause(false); g.state = 'play'; Input.enable(true); show(null); camera(0, true); say(g.kills.length ? 'La ronde reprend.' : 'La grande cloche s’est tue. Trois Mornes en gardent les battants.', 5); card(here.name); }
  function pause() { if (g.state !== 'play') return; g.state = 'pause'; Input.enable(false); show('pause'); Sound.pause(true); }
  function resume() { g.state = 'play'; Input.enable(true); show(null); Sound.pause(false); last = performance.now(); }
  function onDeath() { g.deaths++; Sound.play('death'); slow(1.2, .35); Input.enable(false); setTimeout(() => { if (Hero.dead && g.state === 'play') { g.state = 'dead'; show('dead'); } }, 2600); }
  function revive() { Hero.hp = Hero.max; Hero.heal = Hero.healMax; const b = Foes.giants.findIndex(q => q.kind === 'boss'); if (b >= 0 && Foes.giants[b].alive) { Foes.giants[b].actor.dispose(View.scene); Foes.giants.splice(b, 1); g.final = false; } Foes.respawn(); boss(null, null, true); toStart(); Fx.clear(); g.state = 'play'; Input.enable(true); View.grade.red = 0; show(null); camera(0, true); card(here.name); hud(true); }

  /* ---------- Événements ---------- */
  const BATTANT = ['premier', 'deuxième', 'troisième'];
  function reward(k) { g.kills.push(k); Hero.power += .16; Hero.max += 14; Hero.hp = Hero.max; Hero.healMax = Math.min(7, Hero.healMax + 1); Hero.heal = Hero.healMax; }
  function onKill(f) {
    if (f.kind === 'boss') { g.won = true; store({ kills: [], at: 0 }); setTimeout(() => { if (!g.won || Hero.dead) return; Sound.play('win'); g.state = 'win'; Input.enable(false); const m = Math.floor(g.time / 60), s = Math.floor(g.time % 60); $('score').textContent = `${m} min ${String(s).padStart(2, '0')} s de ronde, ${g.deaths ? g.deaths + (g.deaths > 1 ? ' chutes' : ' chute') : 'sans tomber une seule fois'}.`; show('win'); }, 7000); return; }
    reward(f.kind); store({ kills: g.kills, at: City.braziers.indexOf(here) }); setTimeout(() => { boss(null, f); say(`Le ${BATTANT[g.kills.length - 1]} battant est à toi. Tes coups portent plus loin.`, 5); if (g.kills.length === 3) setTimeout(() => say('Reviens au beffroi et sonne le glas.', 6), 5200); }, 4200);
  }
  const hitstop = t => { g.stop = Math.max(g.stop, t); }, slow = (t, k) => { g.slowT = t; g.slowK = k; };
  function say(t, d = 3) { const e = $('say'); e.textContent = t; e.classList.add('on'); sayT = d; }
  const told = {}; function tip(k, t, d) { if (!told[k]) { told[k] = 1; say(t, d); } }
  function card(t) { const e = $('card'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); const m = $('marks'); m.classList.add('off'); clearTimeout(cardT); cardT = setTimeout(() => m.classList.remove('off'), 3900); }
  function boss(f, from, force) { if (f) { g.boss_ = f; bossTrail = f.hp / f.max; $('bname').textContent = f.k.name; $('btitle').textContent = f.k.title; $('boss').classList.add('on'); if (!Hero.lock || !Hero.lock.big) Hero.lock = f; if (!g.final) tip('morne', 'Roule quand il lève le bras, frappe ses jambes, vise le cœur.', 4.5); } else if (force || g.boss_ === from) { g.boss_ = null; $('boss').classList.remove('on'); } }
  const onHurt = d => { hurtR = Math.min(1, .45 + d / 60); if (navigator.vibrate && Input.touch) try { navigator.vibrate(d > 20 ? 60 : 25); } catch { } }, onHeal = () => { }, tired = () => { if (tiredT <= 0) { tiredT = .6; Sound.play('tired'); $('st').classList.add('no'); setTimeout(() => $('st').classList.remove('no'), 350); } }, flash = k => { View.grade.expo = 1.45 + k; };

  function rules(dt) {
    g.time += dt; for (const b of City.braziers) { const d = Math.hypot(b.x - Hero.pos.x, b.z - Hero.pos.z); if (d < 3.2 && Hero.pos.y < 1.2 && b !== here && !Foes.giantNear(Hero.pos, 40)) { const first = !b.lit; b.lit = true; here = b; Hero.hp = Hero.max; Hero.heal = Hero.healMax; Sound.play('brazier'); Fx.embers(b.x, b.y, b.z, 30, .4, 4); card(b.name); say(first ? 'Brasero ranimé : ta ronde repartira d’ici.' : 'Forces et cierges refaits.', 3.2); store({ at: City.braziers.indexOf(b), kills: g.kills }); } else if (d < 3.2 && b === here && Hero.pos.y < 1.2 && (Hero.hp < Hero.max || Hero.heal < Hero.healMax) && !Foes.giantNear(Hero.pos, 40) && Hero.ground) { Hero.hp = Math.min(Hero.max, Hero.hp + dt * 60); if (Hero.hp >= Hero.max) Hero.heal = Hero.healMax; } }
    nearAct = null; if (g.kills.length === 3 && !g.final && Math.hypot(Hero.pos.x, Hero.pos.z) < 12.5 && Hero.pos.y < 2) nearAct = 'Sonner le glas';
    if (Input.take('act') && nearAct) { g.final = true; Sound.play('toll'); slow(.8, .5); Hero.cam.shake = 1; for (const s of Foes.husks) { s.alive = false; s.gone = true; s.actor.show(false); } const b = Foes.summonBoss(); Hero.lock = b; Fx.ring(b.pos.x, 0, b.pos.z, 8, 30); say('Il porte la grande cloche en guise de tête.', 4); }
    if (Input.take('lock')) Hero.toggleLock();
  }

  /* ---------- Affichage ---------- */
  const marks = [], mv = V3(); let hk = {};
  function setW(id, v) { v = Math.round(clamp(v, 0, 1) * 1000) / 1000; if (hk[id] !== v) { hk[id] = v; $(id).style.transform = `scaleX(${v})`; } }
  function setT(id, v) { if (hk[id] !== v) { hk[id] = v; $(id).textContent = v; } }
  let trail = 1;
  function hud(force, dt = .016) {
    const r = Hero.hp / Hero.max; trail = Math.max(r, trail - dt * .35); if (force) trail = r; setW('hpF', r); setW('hpT', trail); setW('stF', Hero.st / Hero.stMax); setT('cierges', Hero.heal); if (hk.mx !== Hero.max) { hk.mx = Hero.max; $('hp').style.setProperty('--w', Hero.max / 100); }
    if (g.boss_) { const b = g.boss_, q = b.hp / b.max; bossTrail = Math.max(q, bossTrail - dt * .12); setW('bF', q); setW('bT', bossTrail); setW('bP', b.state === 'down' ? 0 : b.poise / 100); }
    const a = nearAct || ''; if (hk.act !== a) { hk.act = a; $('bAct').textContent = a; $('bAct').classList.toggle('on2', !!a); }
    const list = []; if (g.state === 'play') { for (const f of Foes.giants) if (f.alive && f.state === 'sleep') list.push([f.home.x, 9, f.home.z, f.k.name]); if (g.kills.length === 3 && !g.final) list.push([0, 16, 0, 'Le beffroi']); }
    while (marks.length < 4) { const e = document.createElement('div'); e.className = 'mark'; e.innerHTML = '<i></i><span></span>'; $('marks').append(e); marks.push(e); }
    const W = innerWidth, H = innerHeight; marks.forEach((e, i) => { const m = list[i]; if (!m) { if (e.v) { e.v = 0; e.style.opacity = 0; } return; } const d = Math.hypot(m[0] - Hero.pos.x, m[2] - Hero.pos.z); mv.set(m[0], m[1], m[2]).applyMatrix4(View.camera.matrixWorldInverse); const back = mv.z > 0; mv.applyMatrix4(View.camera.projectionMatrix); let x = mv.x, y = mv.y; if (back) { x = -x || 1; x = Math.sign(x) * 2; y = -.1; } const out = Math.abs(x) > .9 || Math.abs(y) > .8; const ex = 1 - 170 / W; x = clamp(x, -ex, ex); y = clamp(y, -.1, .62); if (out) y += i * .13; e.v = 1; e.style.opacity = d < 34 ? 0 : out ? .55 : .9; e.style.transform = `translate(${(x * .5 + .5) * W}px,${(.5 - y * .5) * H}px)`; const t = `${m[3]} · ${Math.round(d)} m`; if (e.t !== t) { e.t = t; e.lastChild.textContent = t; } });
    const ret = $('ret'), t = Hero.target, L = Hero.lock; const p = L ? L.eye() : t && t.p; if (p && g.state === 'play') { mv.copy(p).project(View.camera); if (mv.z < 1) { ret.style.opacity = L ? 1 : t.foe ? .95 : .5; ret.className = L ? 'lock' : t.foe ? 'foe' : ''; ret.style.transform = `translate(${(mv.x * .5 + .5) * W}px,${(.5 - mv.y * .5) * H}px)`; } else ret.style.opacity = 0; } else ret.style.opacity = 0;
  }
  function camera(dt, snap) { Hero.camera(dt, View.camera, snap); }
  function titleCam(dt) { titleA += dt; const c = View.camera, p = Hero.pos, f = Hero.face, port = innerHeight > innerWidth, a = f + Math.PI - (port ? .30 : .55) + Math.sin(titleA * .13) * (port ? .07 : .16), d = port ? 4.6 : 3.3; c.position.set(p.x + Math.sin(a) * d, p.y + 1.05 + Math.sin(titleA * .2) * .1, p.z + Math.cos(a) * d); c.up.set(0, 1, 0); const s = port ? .55 : 1.35; c.lookAt(p.x + Math.sin(f) * 3 + Math.cos(f) * s, p.y + (port ? .1 : 1.75), p.z + Math.cos(f) * 3 - Math.sin(f) * s); c.fov = port ? 62 : 44; c.updateProjectionMatrix(); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert(); }

  /* ---------- Boucle ---------- */
  function tick(dt, draw = true) {
    g.clock += dt; let d = dt; if (g.stop > 0) { g.stop -= dt; d = dt * .04; } else if (g.slowT > 0) { g.slowT -= dt; d = dt * g.slowK; }
    const live = g.state === 'play' || g.state === 'dead' || g.state === 'win';
    if (live) { const n = d > .024 ? 2 : 1; for (let i = 0; i < n; i++) { Hero.step(d / n); } Foes.update(d, g.clock); if (g.state === 'play' && !Hero.dead) rules(d); Hero.aimScan(dt); }
    else if (g.state === 'title') { Hero.step(Math.min(d, .03)); }
    if (g.state !== 'pause') { if (g.state === 'title') titleCam(dt); else camera(dt); Hero.late(Math.max(d, .0005), g.clock); Fx.update(d, View.camera.position, g.clock); }
    const fight = g.boss_ && g.boss_.alive ? 1 : 0; g.heat = damp(g.heat || 0, fight ? (g.boss_.phase > 1 ? 1 : .75) : 0, .8, dt); Sound.heat(g.heat); Sound.wind(clamp((Hero.vel.length() - 9) / 18, 0, 1)); tiredT -= dt; if (sayT > 0) { sayT -= dt; if (sayT <= 0) $('say').classList.remove('on'); }
    hurtR = damp(hurtR, 0, 2.6, dt); const G = View.grade, low = clamp(1 - Hero.hp / Hero.max / .32, 0, 1); G.red = live ? Math.max(hurtR, low * (.32 + .1 * Math.sin(g.clock * 4)), Hero.dead ? .5 : 0) : 0; G.sat = damp(G.sat, Hero.dead ? .15 : .82, 1.5, dt); const cd = View.camera.getWorldDirection(mv), gl = Math.max(0, cd.dot(Matter.U.uSun.value)); G.expo = damp(G.expo, 1.5 - .62 * gl ** 5, 2.5, dt);
    if (draw) { hud(false, dt); View.follow(Hero.pos.x + Math.sin(Hero.cam.yaw) * 14, Hero.pos.z + Math.cos(Hero.cam.yaw) * 14); View.camera.getWorldDirection(mv); Matter.U.uNear.value.set(mv.x, mv.y, mv.z, g.state === 'title' ? 0 : (Hero.camD || 4) * .86); Foes.cull(); City.update(View.camera, dt); View.render(g.clock); }
  }
  function loop(t) {
    requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; if (raw <= 0) return; if (g.state === 'pause') { return; } tick(Math.min(raw, .05));
    if (auto && raw < .25) { acc += raw; frames++; if (acc > 1.6) { const fps = frames / acc; acc = frames = 0; if (fps < 38) { fastFps = 0; if (++slowFps >= 2) { slowFps = 0; if (scale > .72) { scale -= .12; View.setScale(scale); } else if (View.level > 0) { View.setLevel(View.level - 1); scale = 1; View.setScale(1); } else if (scale > .5) { scale -= .1; View.setScale(scale); } } } else { slowFps = 0; if (fps > 56 && scale < 1 && ++fastFps > 5) { fastFps = 0; scale = Math.min(1, scale + .1); View.setScale(scale); } } } }
  }
  return Object.assign(g, { boot, tick, hitstop, slow, say, tip, card, boss, onHurt, onHeal, onDeath, onKill, tired, flash, reset, begin, pause, resume, revive, reward, at: () => here });
})();
addEventListener('load', Game.boot);
