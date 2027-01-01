/* Déroulé de la partie, affichage tête haute, boucle de rendu. */
const Game = (() => {
  const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const WAVES = [
    { name: 'Un pas dans la brume', hour: 0, list: ['marcheur'] },
    { name: 'Trois ombres au portail', hour: 0, list: ['marcheur', 'marcheur', 'marcheur'] },
    { name: 'Les Béliers', hour: 1, list: ['belier', 'belier', 'marcheur'] },
    { name: 'La forêt marche', hour: 1, list: ['souche', 'souche', 'marcheur'] },
    { name: 'La nuit la plus longue', hour: 2, list: ['souche', 'belier', 'belier', 'belier', 'souche'] },
    { name: 'Le Vieux Mont', hour: 2, list: ['mont', 'marcheur', 'marcheur'] }
  ];
  const TIPS = [
    { on: s => s.moved > 1.4, t: ['Glisse le pouce gauche pour courir', 'Cours avec ZQSD, regarde à la souris'] },
    { on: s => s.look > .8, t: ['Glisse le pouce droit pour regarder autour', 'Bouge la souris pour regarder autour'] },
    { on: s => s.swing > 1.1, t: ['Maintiens Grappin, puis relâche pour t’envoler', 'Maintiens E ou clic droit, puis relâche pour t’envoler'] },
    { on: s => s.gust > 0, t: ['En l’air, Saut te donne une bourrasque', 'En l’air, Espace te donne une bourrasque'] },
    { on: s => s.hits > 0, t: ['Fonce sur le cœur d’ambre et appuie sur Frapper', 'Fonce sur le cœur d’ambre et clique pour frapper'] }
  ];
  const g = { state: 'boot', wave: 0, score: 0, best: 0, tower: 100, calm, pace: 1 };
  let renderer, scene, cam, mini, miniBg, last = 0, time = 0, slow = 0, slowK = 1, stop = 0, queue = [], lull = 0, tip = 0, seen = {}, orbit = 0, maxCombo = 0, broken = 0, felled = 0, level = 2, auto = true, frames = [], toastT = 0, villagers;
  const store = { get(k, d) { try { const v = localStorage.getItem('brumegarde.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('brumegarde.' + k, JSON.stringify(v)); } catch { } } };

  /* ---------- Qualité ---------- */
  const LEVELS = [{ dpr: .8, sh: 0 }, { dpr: 1.1, sh: 1024 }, { dpr: 1.5, sh: 1536 }, { dpr: 2, sh: 2048 }];
  function quality(l) {
    level = clamp(l, 0, 3); const q = LEVELS[level], s = Fx.sun;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, q.dpr)); s.castShadow = q.sh > 0;
    if (q.sh && s.shadow.mapSize.x !== q.sh) { s.shadow.mapSize.set(q.sh, q.sh); if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } }
    resize();
  }
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    const px = renderer.domElement.height / (2 * Math.tan(cam.fov * Math.PI / 360)); World.setPixels(px); Fx.setPixels(px);
  }
  function watch(ms) {                                         // baisse la qualité si l'image ralentit
    if (!auto || g.state !== 'play') return; frames.push(ms); if (frames.length < 110) return;
    const m = frames.slice().sort((a, b) => a - b)[70]; frames = []; if (m > 25 && level > 0) quality(level - 1);
  }

  /* ---------- Habitants : ils flânent, et courent se cacher ---------- */
  function folk() {
    const b = new Batch(), N = 46; b.ground = false; b.lathe(0, 0, [[.36, 0], [.24, .8], [.16, 1.2]], 7, col('#ffffff')); b.lathe(0, 0, [[0, 1.15], [.17, 1.28], [.17, 1.45], [0, 1.58]], 7, col('#e8b894')); b.lathe(0, 0, [[.27, 1.44], [0, 1.78]], 7, col('#6a4636'));
    const m = new THREE.InstancedMesh(b.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), N), M = new THREE.Matrix4(), list = [], rn = rng(4); m.castShadow = true; m.frustumCulled = false; scene.add(m);
    for (let i = 0; i < N; i++) { const r = [47, 77.5, 92.6, 106, 123, 29][i % 6]; list.push({ r: r + (rn() - .5) * 3, a: rn() * TAU, v: (rn() < .5 ? -1 : 1) * (.8 + rn() * .8), k: 1, p: rn() * 9 }); m.setColorAt(i, col(pick(rn, ['#e0684f', '#2c7f8c', '#e4a93c', '#8c5a97', '#4d8f5c', '#f0e2c6']))); }
    const Q = new THREE.Quaternion(), P = V3(), S = V3(), E = new THREE.Euler();
    villagers = dt => {
      list.forEach((f, i) => {
        const x = Math.cos(f.a) * f.r, z = Math.sin(f.a) * f.r; let danger = false; for (const q of Giants.list) if (Math.hypot(q.root.position.x - x, q.root.position.z - z) < 42) danger = true;
        f.k = damp(f.k, danger ? 0 : 1, danger ? .9 : .5, dt); const v = f.v * (danger ? 4.5 : 1); f.a += v / f.r * dt; f.p += Math.abs(v) * dt * 5; const s = f.k < .08 ? 0 : Math.min(1, f.k * 3);
        M.compose(P.set(x, Math.abs(Math.sin(f.p)) * .12, z), Q.setFromEuler(E.set(0, -f.a + (v > 0 ? 0 : Math.PI), Math.sin(f.p) * .09)), S.setScalar(s * 1.05)); m.setMatrixAt(i, M);
      }); m.instanceMatrix.needsUpdate = true;
    };
  }

  /* ---------- Partie ---------- */
  const show = id => document.querySelectorAll('.sheet').forEach(s => s.hidden = s.id !== id);
  function toast(big, small = '', t = 2.6) { $('tBig').textContent = big; $('tSmall').textContent = small; $('toast').classList.add('on'); toastT = t; }
  const say = txt => { const e = document.createElement('b'); e.textContent = txt; e.style.top = ($('pops').children.length % 4) * 30 + 'px'; $('pops').append(e); setTimeout(() => e.remove(), 950); };
  function begin(wave = 0, score = 0) {
    Sound.start(); Giants.clear(); World.rebuild(); Hero.reset(World.gateAngle(0)); Hero.root.visible = true;
    Object.assign(g, { state: 'play', wave: wave - 1, score, tower: 100, pace: 1 }); maxCombo = broken = felled = 0; queue = []; seen = { moved: 0, look: 0, swing: 0, gust: 0, hits: 0 }; tip = wave > 0 || store.get('tuto', 0) ? 9 : 0; lull = 0; slow = stop = 0;
    document.body.classList.add('playing'); show(''); Input.enable(true); frames = []; nextWave();
  }
  function nextWave() {
    g.wave++; const n = g.wave, W = WAVES[n] || endless(n); Fx.hour(W.hour); g.pace = 1 + Math.max(0, n - 5) * .05;
    const first = n === 0 ? 0 : Math.floor(Math.random() * 5);
    queue = W.list.map((type, i) => ({ type, gate: (first + (n === 0 ? 0 : [0, 2, 4, 1, 3][i % 5])) % 5, at: n === 0 ? .5 : 1.5 + i * (n < 3 ? 5 : 7) }));
    lull = 0; toast(W.name, n < 6 ? `Vague ${n + 1} sur 6` : `Vague ${n + 1}`, 3.4); Sound.play('horn'); hud();
    if (W.list[0] === 'mont') setTimeout(() => { if (g.state === 'play' && g.wave === n) toast('Cinq cœurs à briser', 'Saute quand il frappe le sol', 3.5); }, 4200);
  }
  function endless(n) { const k = n - 5, list = []; for (let i = 0; i < 3 + Math.min(6, k); i++) list.push(pick(Math.random, ['marcheur', 'belier', 'souche', 'souche'])); if (k % 3 === 0) list.unshift('mont'); return { name: pick(Math.random, ['La brume insiste', 'Encore des pas', 'Les collines bougent']), hour: [3, 0, 1, 2][k % 4], list }; }
  function flow(dt) {
    for (let i = queue.length - 1; i >= 0; i--) { const q = queue[i]; q.at -= dt; if (q.at <= 0) { const o = Giants.spawn(q.type, q.gate, Math.random() * 6); if (g.wave === 0) { const a = World.axes[q.gate]; o.root.position.set(a[0] * 150, 0, a[1] * 150); } queue.splice(i, 1); } }
    if (!queue.length && !Giants.list.some(o => o.alive)) {
      if (!lull) {
        lull = g.wave === 5 ? 4.5 : 5; const saved = World.houses - World.lost, bonus = 200 + Math.round(saved / World.houses * 300); g.score += bonus;
        Hero.hp = Hero.max; g.tower = Math.min(100, g.tower + 15); toast('La brume recule', `+${bonus} pour ${saved} maisons debout sur ${World.houses}`, 3.6); Sound.play('win'); World.ringBell(.5); save(); hud(); if (g.wave === 5) Fx.hour(3);
      }
      lull -= dt; if (lull <= 0) g.wave === 5 ? finish(true) : nextWave();
    }
    const S = seen; S.moved += Math.hypot(Input.mx, Input.my) * dt; if (Input.idle < .1) S.look += dt; if (Hero.rope) S.swing += dt; S.gust = Hero.stats.gust || 0; S.hits = broken + (Hero.combo ? 1 : 0);
    if (tip < TIPS.length) { const q = TIPS[tip]; if (q.on(S)) { tip++; if (tip === TIPS.length) store.set('tuto', 1); } }
    const el = $('tip'), txt = tip < TIPS.length && toastT <= .4 ? TIPS[tip].t[Input.touch ? 0 : 1] : ''; if (txt) el.textContent = txt; el.classList.toggle('on', !!txt);
  }
  const save = () => { if (g.score > g.best) { g.best = g.score; store.set('best', g.best); } };
  function finish(win, why) {
    g.state = 'over'; save(); Input.enable(false); Sound.heat(0);
    setTimeout(() => {
      if (g.state !== 'over') return;
      $('oTitle').textContent = win ? 'L’aube se lève' : why === 'tower' ? 'Le Carillon s’est tu' : 'Isaure est tombée';
      $('oText').textContent = win ? 'Le Vieux Mont est redevenu colline. Brumegarde sonne à toute volée.' : why === 'tower' ? 'Sans sa cloche, la ville disparaît dans la brume.' : 'Une autre sonneuse ramasse déjà le marteau.';
      $('oStats').innerHTML = [['Score', g.score], ['Meilleur', g.best], ['Vague', g.wave + 1], ['Cœurs brisés', broken], ['Plus longue volée', '×' + maxCombo], ['Maisons debout', `${World.houses - World.lost}/${World.houses}`]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
      $('oMore').hidden = !win; $('oRetry').hidden = win || g.wave === 0; $('oRetry').textContent = `Reprendre à la vague ${g.wave + 1}`; document.body.classList.remove('playing'); show('over');
    }, win ? 900 : 2100);
  }
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch { } };
  Object.assign(g, {
    hitstop(t, s = 0) { stop = Math.max(stop, t); if (s) { slow = Math.max(slow, s); slowK = .35; } },
    onHit(c) { maxCombo = Math.max(maxCombo, c); const p = 50 * c; g.score += p; say(c > 1 ? `×${c}  +${p}` : `+${p}`); buzz(12); hud(); },
    onHeart(o, c, left) { broken++; maxCombo = Math.max(maxCombo, c); const p = 150 * c; g.score += p; say(`Cœur brisé  +${p}`); buzz([20, 30, 30]); if (left) toast(left > 1 ? `Encore ${left} cœurs` : 'Encore un cœur', o.T.name, 1.5); hud(); },
    onKill(o) { felled++; g.score += o.T.score; Hero.hp = Math.min(Hero.max, Hero.hp + 1); say(`${o.T.name}  +${o.T.score}`); slow = .8; slowK = .3; hud(); },
    onHurt() { const v = $('hurt'); v.classList.remove('on'); void v.offsetWidth; v.classList.add('on'); buzz(60); hud(); },
    onHouse() { hud(); },
    siege(n) { if (g.state !== 'play') return; g.tower = Math.max(0, g.tower - n); World.ringBell(.35); Sound.play('carillon'); $('tower').classList.remove('hit'); void $('tower').offsetWidth; $('tower').classList.add('hit'); hud(); if (g.tower <= 0) { Fx.puff(0, 30, 0, 40, 10, 12, '#dcc3ad', 4); Fx.rubble(0, 34, 0, 40, 14, 1.4, '#efe0c8'); this.lose('tower'); } },
    lose(why) { if (g.state === 'play') finish(false, why); },
    togglePause() { if (g.state === 'play') { g.state = 'pause'; Input.enable(false); document.body.classList.remove('playing'); show('pause'); Sound.pause(true); } else if (g.state === 'pause') { g.state = 'play'; document.body.classList.add('playing'); show(''); Input.enable(true); Sound.pause(false); last = performance.now(); } }
  });

  /* ---------- Affichage ---------- */
  function hud() {
    $('hp').innerHTML = [...Array(Hero.max)].map((_, i) => `<i class="${i < Hero.hp ? 'on' : ''}"></i>`).join(''); $('hp').setAttribute('aria-label', `${Hero.hp} lanternes sur ${Hero.max}`);
    $('tBar').style.width = g.tower + '%'; $('tower').classList.toggle('low', g.tower < 35); $('score').textContent = g.score.toLocaleString('fr-FR');
  }
  const marks = [], MP = V3(); let lastGusts = -1, lastCombo = -1;
  function overlay() {
    const w = innerWidth, h = innerHeight, r = $('aim'), T = Hero.target, sweet = Hero.dash ? null : Giants.nearest(Hero.pos, MP.set(Math.sin(Hero.cam.yaw), 0, Math.cos(Hero.cam.yaw)), 21);
    if (T && g.state === 'play') { MP.copy(T.p).project(cam); const ok = MP.z < 1; r.style.opacity = ok ? 1 : 0; if (ok) r.style.transform = `translate(${(MP.x * .5 + .5) * w}px,${(.5 - MP.y * .5) * h}px)`; r.classList.toggle('heart', !!T.heart); } else r.style.opacity = 0;
    $('bHit').classList.toggle('hot', !!sweet);
    if (Hero.gusts !== lastGusts) { lastGusts = Hero.gusts; $('gusts').innerHTML = [0, 1, 2].map(i => `<i class="${i < lastGusts ? 'on' : ''}"></i>`).join(''); }
    if (Hero.combo !== lastCombo) { lastCombo = Hero.combo; const c = $('combo'); c.textContent = lastCombo > 1 ? `Volée ×${lastCombo}` : ''; }
    let n = 0;
    for (const o of Giants.list) {
      if (!o.alive) continue; const e = marks[n] || (marks[n] = $('marks').appendChild(Object.assign(document.createElement('div'), { innerHTML: '<svg viewBox="0 0 24 24"><path d="M12 2 21 20 12 15 3 20Z"/></svg><span></span>' }))); n++;
      MP.copy(o.root.position); MP.y += o.H * 1.18; const d = Math.hypot(o.root.position.x - Hero.pos.x, o.root.position.z - Hero.pos.z); MP.applyMatrix4(cam.matrixWorldInverse); const behind = MP.z > 0; MP.applyMatrix4(cam.projectionMatrix);
      let x = MP.x, y = MP.y; if (behind) { x = -x; y = -Math.abs(y) - 1; } const off = behind || Math.abs(x) > .92 || Math.abs(y) > .86;
      if (off) { const k = Math.max(Math.abs(x) / .9, Math.abs(y) / .7, .001); x /= k; y /= k; if (Input.touch) y = Math.max(y, h > w ? -.3 : -.55); }
      e.style.display = d < 20 && !off ? 'none' : ''; e.style.transform = `translate(${(x * .5 + .5) * w}px,${(.5 - y * .5) * h}px)`; e.firstChild.style.transform = `rotate(${off ? Math.atan2(x * w, y * h) : Math.PI}rad)`; e.lastChild.textContent = Math.round(d) + ' m'; e.classList.toggle('siege', o.state === 'siege' || Math.hypot(o.root.position.x, o.root.position.z) < 34);
    }
    for (; n < marks.length; n++) marks[n].style.display = 'none';
  }
  function drawMini() {
    const S = mini.width, k = S / 2 / 212, c = mini.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, S, S); c.translate(S / 2, S / 2); c.rotate(Hero.cam.yaw + Math.PI); if (!miniBg) return; c.drawImage(miniBg, -S / 2, -S / 2);
    for (const s of World.solids) if (s.alive === false) { c.fillStyle = '#3b2a33'; c.fillRect(s.x * k - 2.5, s.z * k - 2.5, 5, 5); }
    for (const o of Giants.list) if (o.alive) { c.fillStyle = '#ff6a4d'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(o.root.position.x * k, o.root.position.z * k, o.T.boss ? 12 : 7, 0, TAU); c.fill(); c.stroke(); }
    c.translate(Hero.pos.x * k, Hero.pos.z * k); c.rotate(-Hero.face); c.fillStyle = '#ffd25e'; c.strokeStyle = '#2a1a2e'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 13); c.lineTo(9, -9); c.lineTo(0, -4); c.lineTo(-9, -9); c.closePath(); c.fill(); c.stroke();
  }
  function makeMini() {
    mini = $('mini'); miniBg = document.createElement('canvas'); const S = miniBg.width = miniBg.height = mini.width = mini.height = 232, k = S / 2 / 212, c = miniBg.getContext('2d'); c.translate(S / 2, S / 2);
    const disc = (r, f) => { c.fillStyle = f; c.beginPath(); c.arc(0, 0, r * k, 0, TAU); c.fill(); }; disc(212, 'rgba(18,62,70,.78)'); disc(173, '#f4e6cc'); disc(166, '#2b6f76'); disc(104, '#7fd0cf'); disc(94, '#2b6f76');
    c.strokeStyle = '#e3d3b4'; c.lineWidth = 15 * k; for (const [x, z] of World.axes) { c.beginPath(); c.moveTo(0, 0); c.lineTo(x * 176 * k, z * 176 * k); c.stroke(); } disc(27, '#e3d3b4'); c.fillStyle = '#ffd25e'; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); c.strokeStyle = '#2a1a2e'; c.lineWidth = 2; c.stroke();
    for (const s of World.solids) if (s.kind === 'house') { c.fillStyle = 'rgba(244,230,204,.4)'; c.fillRect(s.x * k - 2, s.z * k - 2, 4, 4); }
  }

  /* ---------- Boucle ---------- */
  let miniN = 0;
  function frame(t) {
    requestAnimationFrame(frame); const raw = (t - last) || 16; last = t; if (document.hidden) return; const real = clamp(raw / 1000, .001, .05); watch(raw); tickFrame(real);
  }
  function tickFrame(real, draw = true) {
    if (g.state !== 'pause') {
      let dt = real; if (stop > 0) { stop -= real; dt *= .04; } else if (slow > 0) { slow -= real; dt *= slowK; } time += dt;
      if (g.state === 'play' || g.state === 'over') {
        if (g.state === 'play') flow(dt); Giants.update(dt, time); Hero.update(dt, real); Hero.camera(real, cam, time);
        const near = Giants.list.reduce((a, o) => o.alive ? Math.min(a, Math.hypot(o.root.position.x - Hero.pos.x, o.root.position.z - Hero.pos.z)) : a, 999); if (g.state === 'play') Sound.heat(Giants.list.some(o => o.alive) ? clamp(1.15 - near / 130, .3, 1) : .08);
        World.update(dt, time, Fx.night); Fx.update(dt, time, Hero.pos, cam);
      } else {
        if (!calm) orbit += real * .035; Giants.update(dt, time); title(); World.update(dt, time, Fx.night); Fx.update(dt, time, focus, cam);
      }
      villagers(dt); if (toastT > 0) { toastT -= real; if (toastT <= 0) $('toast').classList.remove('on'); }
      if (g.state === 'play') { overlay(); if (++miniN % 4 === 0) drawMini(); }
    }
    if (draw) renderer.render(scene, cam);
  }
  const focus = V3();
  function title() {                                           // plan d'affiche derrière l'écran-titre
    const a = World.gateAngle(0) - .13 + Math.sin(orbit) * .05, port = innerHeight > innerWidth; cam.fov = port ? 74 : 50; cam.position.set(Math.cos(a) * 128, 27 + Math.sin(orbit * .7) * 1.5, Math.sin(a) * 128); focus.set(Math.cos(a) * 62, port ? 25 : 24, Math.sin(a) * 62); cam.lookAt(focus); cam.updateProjectionMatrix();
  }

  function boot(saved) {
    renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(60, 1, .3, 1100);
    Fx.init(scene); World.build(scene); Giants.init(scene); Hero.build(scene); Hero.root.visible = false; folk(); makeMini(); Input.init(() => g.togglePause());
    g.best = store.get('best', 0); Input.sens = store.get('sens', 1); Sound.on = store.get('son', true); const q = store.get('qual', 'auto'); auto = q === 'auto'; quality(auto ? (matchMedia('(pointer:coarse)').matches ? 2 : 3) : +q);
    addEventListener('resize', resize); document.addEventListener('visibilitychange', () => { if (document.hidden && g.state === 'play') g.togglePause(); last = performance.now(); });

    const on = (id, f) => $(id).addEventListener('click', f);
    on('play', () => { full(); begin(0); }); on('bPause', () => g.togglePause()); on('resume', () => g.togglePause()); on('restart', () => { Sound.pause(false); begin(0); }); on('oAgain', () => begin(0)); on('oRetry', () => begin(g.wave)); on('oMore', () => begin(6, g.score));
    const full = () => { if (!Input.touch) return; try { const r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen({ navigationUI: 'hide' }); if (r && r.catch) r.catch(() => { }); } catch { } };
    const sn = $('sens'), ql = $('qual'), so = $('son'); sn.value = Input.sens; ql.value = q; so.checked = Sound.on;
    sn.addEventListener('input', () => { Input.sens = +sn.value; store.set('sens', Input.sens); }); ql.addEventListener('change', () => { auto = ql.value === 'auto'; store.set('qual', ql.value); quality(auto ? 2 : +ql.value); }); so.addEventListener('change', () => { Sound.on = so.checked; store.set('son', so.checked); });
    window.claude?.hot?.snapshot?.(() => ({ wave: g.state === 'boot' || g.state === 'title' ? 0 : Math.max(0, g.wave), score: g.score }));

    $('best').textContent = g.best ? `Meilleur score : ${g.best.toLocaleString('fr-FR')}` : ''; g.state = 'title'; const o = Giants.spawn('souche', 0); o.root.position.set(World.axes[0][0] * 84, 0, World.axes[0][1] * 84); o.cool = 1e9; o.T = { ...o.T, speed: .001 }; o.yaw += Math.PI - .5;
    title(); renderer.compile(scene, cam); document.body.classList.add('ready'); const b = $('play'); b.disabled = false; b.textContent = 'Jouer';
    if (saved && saved.wave > 0) { b.textContent = `Reprendre à la vague ${saved.wave + 1}`; b.addEventListener('click', e => { e.stopImmediatePropagation(); begin(saved.wave, saved.score || 0); }, { capture: true, once: true }); }
    last = performance.now(); requestAnimationFrame(frame);
  }
  g.boot = boot; g.begin = begin; g.nextWave = nextWave; g.tick = tickFrame; g.dbg = () => ({ renderer, scene, cam, queue, level });
  return g;
})();

{
  const go = saved => setTimeout(() => {
    try { Game.boot(saved); } catch (e) { console.error(e); document.getElementById('play').textContent = 'La 3D n’a pas pu démarrer'; document.getElementById('best').textContent = 'Ouvre le jeu dans un navigateur récent, avec WebGL activé.'; }
  }, 30);
  const hot = window.claude?.hot; hot?.ready ? hot.ready(go) : go(hot?.data ?? {});
}
