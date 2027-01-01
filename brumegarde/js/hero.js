/* Isaure, la sonneuse : course, sauts, grappin, charge au marteau-cloche. */
const Hero = (() => {
  const pos = V3(0, 0, 24), vel = V3(), cam = { yaw: 0, pitch: -.1, dist: 8, pos: V3(), look: V3(), fov: 68, shake: 0 };
  const RAD = .5, GRAV = 27, RANGE = 88;
  const h = { pos, vel, cam, hp: 5, max: 5, gusts: 3, ground: true, rope: null, dash: null, inv: 0, face: 0, air: 0, target: null, dead: false, combo: 0, comboT: 0, stats: {} };
  const root = new THREE.Group(), bits = {}, tmp = V3(), tmp2 = V3(), dir = V3(), anchor = V3();
  let ropeMesh, hook, cape, capeBase, trail, phase = 0, hitAnim = 0, hitCd = 0, gustT = 0, scan = 0, onTop = 0, lean = 0;

  /* ---------- Modèle ---------- */
  function build(scene) {
    const grad = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat); grad.needsUpdate = true;
    const mat = (c, o) => new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...o });
    const skin = mat('#b97a56'), hair = mat('#c2502f'), tunic = mat('#1f6f78'), cloth = mat('#f4e6cc'), boot = mat('#5b3340'), gold = mat('#e7ad45', { emissive: '#5a3200' }), dark = mat('#2a2035'), yellow = mat('#f8bb36', { side: THREE.DoubleSide, emissive: '#3a2200' });
    const line = new THREE.MeshBasicMaterial({ color: '#2a1a2e', side: THREE.BackSide });
    const add = (g, geo, m, x = 0, y = 0, z = 0, out = .025) => {
      const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o);
      if (out) { geo.computeBoundingBox(); const q = geo.boundingBox.getSize(V3()), l = new THREE.Mesh(geo, line); l.scale.set(1 + out * 2 / q.x, 1 + out * 2 / q.y, 1 + out * 2 / q.z); o.add(l); }
      return o;
    };
    const G = (p, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
    const ball = (r, a = 1, b = 1, c = 1) => new THREE.SphereGeometry(r, 14, 10).scale(a, b, c), cyl = (a, b, l) => new THREE.CylinderGeometry(a, b, l, 10).translate(0, -l / 2, 0);
    const hips = bits.hips = G(root, 0, .92, 0), body = bits.body = G(hips, 0, 0, 0);
    add(body, new THREE.CylinderGeometry(.2, .27, .56, 10).scale(1, 1, .8), tunic, 0, .3, 0);
    add(body, new THREE.CylinderGeometry(.24, .36, .3, 10).scale(1, 1, .85), tunic, 0, -.05, 0);
    add(body, new THREE.CylinderGeometry(.262, .27, .09, 10).scale(1, 1, .85), gold, 0, .08, 0, 0);
    add(body, new THREE.TorusGeometry(.19, .09, 7, 12).rotateX(Math.PI / 2), yellow, 0, .57, 0);
    const head = bits.head = G(body, 0, .66, 0);
    add(head, ball(.235, 1, 1.05, .98), skin, 0, .2, 0);
    for (const [x, y, z, r] of [[0, .36, -.05, .25], [.19, .28, -.1, .18], [-.19, .28, -.1, .18], [0, .2, -.2, .24], [.14, .42, .06, .14], [-.12, .43, .07, .15], [.17, .1, -.19, .16], [-.17, .1, -.19, .16]]) add(head, ball(r), hair, x, y, z);
    for (const s of [-1, 1]) { add(head, ball(.034, .8, 1.35, .5), dark, s * .088, .19, .222, 0); add(head, ball(.011), cloth, s * .088 + .01, .21, .24, 0); add(head, new THREE.TorusGeometry(.066, .02, 6, 12), gold, s * .085, .335, .2, 0); }
    for (const s of [-1, 1]) {
      const n = s < 0 ? 'R' : 'L', arm = bits['arm' + n] = G(body, s * .27, .5, 0), fore = bits['fore' + n] = G(arm, 0, -.27, 0);
      add(arm, cyl(.075, .068, .28), cloth); add(fore, cyl(.07, .06, .26), s > 0 ? gold : skin); add(fore, ball(.075), boot, 0, -.29, 0);
      if (s > 0) add(fore, new THREE.CylinderGeometry(.11, .11, .1, 12).rotateZ(Math.PI / 2), dark, .05, -.12, 0);
      const leg = bits['leg' + n] = G(hips, s * .12, -.05, 0), shin = bits['shin' + n] = G(leg, 0, -.42, 0);
      add(leg, cyl(.11, .085, .44), cloth); add(shin, cyl(.1, .085, .4), boot); add(shin, ball(.1, .95, .65, 1.45), boot, 0, -.4, .05);
    }
    const ham = bits.ham = G(bits.foreR, 0, -.3, .02); ham.rotation.x = Math.PI / 2;
    add(ham, new THREE.CylinderGeometry(.03, .035, 1.15, 7), boot, 0, .32, 0);
    const bell = new THREE.LatheGeometry([[0, .3], [.1, .28], [.15, .18], [.19, 0], [.27, -.14], [.285, -.2], [.22, -.2], [0, -.05]].reverse().map(p => new THREE.Vector2(...p)), 14);
    add(ham, bell.rotateZ(-Math.PI / 2), gold, .05, .9, 0);

    const cg = new THREE.PlaneGeometry(.5, 1.05, 5, 6); cg.translate(0, -.525, 0); capeBase = Float32Array.from(cg.attributes.position.array);
    cape = new THREE.Mesh(cg, yellow); cape.castShadow = true; cape.frustumCulled = false; cape.position.set(0, .58, -.17); body.add(cape);
    root.scale.setScalar(1.12); scene.add(root);

    ropeMesh = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 1, 5).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: '#ffe2a0' })); ropeMesh.visible = false; ropeMesh.frustumCulled = false;
    hook = new THREE.Mesh(new THREE.OctahedronGeometry(.24), new THREE.MeshBasicMaterial({ color: '#ffd27a' })); hook.visible = false; scene.add(ropeMesh, hook);

    const N = 12, tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 6), 3));
    const idx = []; for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); tg.setIndex(idx);
    trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); trail.frustumCulled = false; trail.userData = { N, pts: [...Array(N)].map(() => pos.clone()), k: 0 }; scene.add(trail);
  }

  /* ---------- Collisions ---------- */
  function collide(dt) {
    const x0 = pos.x, z0 = pos.z;
    let floor = World.groundAt(pos.x, pos.z), wallHit = false;
    const drop = Math.max(0, -vel.y * dt), step = h.ground ? .75 : .35 + drop;
    const push = (nx, nz, depth, top) => {
      pos.x += nx * depth; pos.z += nz * depth; const vn = vel.x * nx + vel.z * nz; if (vn < 0) { vel.x -= vn * nx; vel.z -= vn * nz; }
      wallHit = true;                                          // petit rétablissement au bord d'un toit
      if (vn < -2 && top - pos.y < 2.6 && !h.ground && vel.y > -14) vel.y = Math.max(vel.y, 9.5);
    };
    for (const s of World.near(pos.x, pos.z)) {
      const top = World.topOf(s, pos.x, pos.z, RAD); if (top === -Infinity || pos.y >= top) continue;
      if (top - pos.y <= step && vel.y <= 1) { floor = Math.max(floor, top); continue; }
      if (s.t) { const d = Math.hypot(pos.x - s.x, pos.z - s.z) || 1; push((pos.x - s.x) / d, (pos.z - s.z) / d, s.r + RAD - d, top); }
      else {
        const dx = pos.x - s.x, dz = pos.z - s.z, lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c, px = s.hw + RAD - Math.abs(lx), pz = s.hd + RAD - Math.abs(lz);
        /* Sous la pente d'un toit mais au-dessus de la gouttière : on remonte au lieu d'être éjectée. */
        if (s.flat === undefined && pos.y > s.eave - .2 && Math.min(px, pz) > .9) { floor = Math.max(floor, top); continue; }
        const g = Math.sign(px < pz ? lx : lz) || 1, [ax, az] = px < pz ? [g, 0] : [0, g];
        push(ax * s.c + az * s.s, -ax * s.s + az * s.c, Math.min(px, pz), top);
      }
    }
    const wt = World.wallTop(pos.x, pos.z, RAD);
    if (pos.y < wt) {
      if (wt - pos.y <= step && vel.y <= 1) floor = Math.max(floor, wt);
      else { const r = Math.hypot(pos.x, pos.z), out = r > (World.R.wallIn + World.R.wallOut) / 2 ? 1 : -1, nx = pos.x / r * out, nz = pos.z / r * out; push(nx, nz, out > 0 ? World.R.wallOut + RAD - r : r - World.R.wallIn + RAD, wt); }
    }
    const was = h.ground;
    if (pos.y <= floor + (was && vel.y <= 0 ? .55 : .02) && vel.y <= .5) {
      const fall = -vel.y;
      pos.y = floor; vel.y = 0; h.ground = true;
      if (!was) { if (fall > 9) { Sound.play('land', clamp(fall / 26, .3, 1)); Fx.puff(pos.x, pos.y, pos.z, 5, 1.5, .9); } bits.land = Math.min(1, fall / 24); }
    } else h.ground = false;
    onTop = floor;
    if (Math.abs(pos.x - x0) + Math.abs(pos.z - z0) > 6) pos.set(x0, floor + 2, z0);
    return wallHit;
  }

  /* ---------- Grappin ---------- */
  const lookDir = (yaw, pitch, o) => o.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const YAWS = [0, .16, -.16, .38, -.38, .66, -.66], PITCH = [.06, .2, .36, .55, .8];
  function findAnchor() {
    const oy = pos.y + 1.5, aim = cam.pitch + .12; let best = null, bs = -1e9;
    for (const hh of Giants.hearts()) {                        // un cœur visible attire la visée
      tmp.copy(hh.world).sub(pos); tmp.y -= 1.5; const d = tmp.length(); if (d > RANGE || d < 5) continue;
      tmp.divideScalar(d); const k = tmp.dot(lookDir(cam.yaw, aim, dir)); if (k < .93) continue;
      const q = World.ray(pos.x, oy, pos.z, tmp.x, tmp.y, tmp.z, d); if (q > 0 && q < d - 3) continue;
      const sc = 2.2 + (k - .93) * 14; if (sc > bs) { bs = sc; best = { p: hh.world.clone(), obj: hh.obj, local: V3(), heart: hh }; }
    }
    for (const y of YAWS) for (const p of PITCH) {
      const pi = clamp(aim + p - .06, -.5, 1.25); lookDir(cam.yaw + y, pi, dir);
      let d = World.ray(pos.x, oy, pos.z, dir.x, dir.y, dir.z, RANGE), g = Giants.ray(pos.x, oy, pos.z, dir, d > 0 ? d : RANGE);
      if (g) d = g.d; if (d < 7) continue;
      const up = dir.y * d, sc = 1.5 - Math.abs(y) * 1.5 - Math.abs(p - .25) * .8 + clamp(up / 14, -.6, 1) + (d < 14 ? (d - 14) * .07 : -(d - 30) * .006) + (g ? .15 : 0);
      if (up > (h.ground ? 2.5 : -6) && sc > bs) { bs = sc; tmp.set(pos.x + dir.x * d, oy + dir.y * d, pos.z + dir.z * d); best = { p: tmp.clone(), obj: g && g.obj, local: g && g.obj.worldToLocal(tmp.clone()) }; }
    }
    return best;
  }
  function attach() {
    const t = h.target || findAnchor(); if (!t) return;
    h.rope = { ...t, p: t.p.clone(), t: 0, len: t.p.distanceTo(pos) }; h.dash = null;
    tmp.copy(t.p).sub(pos).normalize(); vel.addScaledVector(tmp, 9); vel.y = Math.max(vel.y, h.ground ? 8.5 : vel.y + 2); h.ground = false;
    Sound.play('grapple'); h.stats.grap = (h.stats.grap || 0) + 1;
  }
  function release(hop) {
    if (!h.rope) return; h.rope = null;
    if (hop) { vel.multiplyScalar(.72); vel.y = Math.max(vel.y, 0) + 9; } else if (vel.y > -4) vel.y += 3.5;
  }

  /* ---------- Combat ---------- */
  function strike() {
    if (hitCd > 0) return; hitCd = .34; hitAnim = 1; Sound.play('swing');
    lookDir(cam.yaw, cam.pitch, dir);
    const t = Giants.nearest(pos, dir, 21);
    if (t) { h.rope = null; h.dash = { heart: t, t: 0, speed: Math.max(48, vel.length()), power: vel.length() }; }
    else if (!h.ground) { dir.y = Math.max(dir.y, -.3); vel.addScaledVector(dir, 5); }
  }
  function impact(d) {
    const heart = d.heart, dmg = d.power > 30 ? 3 : d.power > 17 ? 2 : 1;
    h.combo++; h.comboT = 0; h.dash = null; hitAnim = 1;
    tmp.copy(pos).sub(heart.world); tmp.y = 0; if (tmp.lengthSq() < .01) tmp.set(-Math.sin(h.face), 0, -Math.cos(h.face)); tmp.normalize();
    vel.copy(tmp).multiplyScalar(10); vel.y = 15; h.gusts = Math.min(3, h.gusts + 1); h.inv = Math.max(h.inv, .45);
    cam.shake = Math.max(cam.shake, .45);
    Giants.hitHeart(heart, dmg, h.combo); Sound.play('hit', h.combo);
  }
  function hurt(from, force = 15, n = 1) {
    if (h.inv > 0 || h.dash || h.dead || Game.state !== 'play') return false;
    h.hp -= n; h.inv = 1.5; h.rope = null; h.combo = 0;
    tmp.copy(pos).sub(from); tmp.y = 0; tmp.normalize(); vel.copy(tmp).multiplyScalar(force); vel.y = 10; h.ground = false;
    cam.shake = 1; Sound.play('hurt'); Game.onHurt(); if (h.hp <= 0) { h.dead = true; Game.lose('hero'); }
    return true;
  }

  /* ---------- Un pas de simulation ---------- */
  const wish = V3(), fw = V3(), rt = V3();
  function step(dt) {
    fw.set(Math.sin(cam.yaw), 0, Math.cos(cam.yaw)); rt.set(-fw.z, 0, fw.x);
    wish.set(0, 0, 0); if (!h.dead) wish.addScaledVector(fw, Input.my).addScaledVector(rt, Input.mx);
    const wet = pos.y < World.WATER - .2 && h.ground;
    if (h.dash) {
      const d = h.dash; d.t += dt; if (!d.heart.alive || d.t > .75) { h.dash = null; vel.multiplyScalar(.5); }
      else {
        tmp.copy(d.heart.world).sub(pos); tmp.y -= .9; const L = tmp.length(); if (L < 2.3 + d.speed * dt) { impact(d); return; }
        vel.copy(tmp).multiplyScalar(d.speed / L); pos.addScaledVector(vel, dt); h.ground = false; h.air += dt; return;
      }
    }
    if (h.ground) {
      const top = wet ? 6 : 12.5, k = wish.lengthSq() > .01 ? 9 : 11, sp = Math.hypot(vel.x, vel.z);
      const kk = sp > top + 2 ? 2.6 : k;                       // garde une partie de l'élan à l'atterrissage
      vel.x = damp(vel.x, wish.x * top, kk, dt); vel.z = damp(vel.z, wish.z * top, kk, dt);
      h.gusts = 3; h.air = 0;
    } else {
      h.air += dt; gustT += dt; if (gustT > 1.7 && h.gusts < 3) { gustT = 0; h.gusts++; }
      const a = h.rope ? 30 : 24, sp = Math.hypot(vel.x, vel.z), along = (vel.x * wish.x + vel.z * wish.z);
      if (sp < 17 || along < 0) { vel.x += wish.x * a * dt; vel.z += wish.z * a * dt; }
      else { const nx = vel.x + wish.x * a * dt, nz = vel.z + wish.z * a * dt, l = Math.hypot(nx, nz); vel.x = nx * sp / l; vel.z = nz * sp / l; }
      vel.y -= (h.rope ? 11 : GRAV) * dt;
    }
    if (h.rope) {
      const r = h.rope; r.t += dt; if (r.obj) { r.p.copy(r.local); r.obj.localToWorld(r.p); }
      if (r.heart && !r.heart.alive) release(); else {
        tmp.copy(r.p).sub(pos); tmp.y -= 1; const d = tmp.length(); tmp.divideScalar(d || 1);
        if (d < 3.4 || (r.t > .25 && d < 6 && vel.dot(tmp) < 0) || r.t > 6) release(true);
        else {
          vel.addScaledVector(tmp, (34 + Math.min(d, 40) * .35) * dt);
          r.len = Math.min(r.len, d); if (d > r.len + .2) { const o = vel.dot(tmp); if (o < 0) vel.addScaledVector(tmp, -o); }
          const s = vel.length(); if (s > 38) vel.multiplyScalar(lerp(1, 38 / s, Math.min(1, dt * 6)));
        }
      }
    }
    const s = vel.length(); vel.multiplyScalar(1 - Math.min(.5, s * s * .00016 * dt * (h.ground ? 0 : 1) * 8)); if (vel.y < -46) vel.y = -46;
    pos.addScaledVector(vel, dt);
    const r = Math.hypot(pos.x, pos.z); if (r > 214) { const k = (r - 214) * 14 * dt; vel.x -= pos.x / r * k * 6; vel.z -= pos.z / r * k * 6; if (r > 221) { pos.x *= 221 / r; pos.z *= 221 / r; } }
    collide(dt); Giants.push(h, dt);
  }

  function update(dt, real) {
    /* Regard */
    Input.idle += real; cam.yaw -= Input.lx; cam.pitch = clamp(cam.pitch - Input.ly, -1.15, .85); Input.lx = Input.ly = 0;
    const sp2 = Math.hypot(vel.x, vel.z);
    if (Input.touch && Input.idle > .7 && sp2 > 5 && !h.dead) {
      const k = clamp(Input.idle - .7, 0, 1) * (h.rope ? 1.5 : 1), d = wrapAngle(Math.atan2(vel.x, vel.z) - cam.yaw);
      if (Math.abs(d) < 2.5) cam.yaw += d * (1 - Math.exp(-1.5 * k * dt)); cam.pitch = damp(cam.pitch, h.rope ? .06 : -.1, .8 * k, dt);
    }
    if (h.dash) { tmp.copy(h.dash.heart.world).sub(pos); cam.yaw += wrapAngle(Math.atan2(tmp.x, tmp.z) - cam.yaw) * (1 - Math.exp(-5 * dt)); }

    hitCd -= dt; h.inv -= dt;
    if (!h.dead) {
      if (Input.hit) strike();
      if (Input.jump) {
        if (h.ground || (h.air < .12 && vel.y <= 0)) { vel.y = 12.5; h.ground = false; h.air = 1; Sound.play('gust', .5); }
        else if (h.rope) { release(); vel.y += 5; }
        else if (h.gusts > 0) { h.gusts--; gustT = 0; vel.y = Math.max(vel.y, 0) + 10; vel.x += wish.x * 9; vel.z += wish.z * 9; Sound.play('gust'); Fx.puff(pos.x, pos.y, pos.z, 6, 2, 1.1, '#ffffff', 0); Fx.ring(pos.x, pos.y - .2, pos.z, 2.6, '#dff6ff', .35); h.stats.gust = (h.stats.gust || 0) + 1; }
      }
      if (Input.grap && !h.rope && !h.held && !h.dash) { attach(); h.held = true; }
      if (!Input.grap) { if (h.rope) release(); h.held = false; }
    } else h.rope = null;
    Input.hit = Input.jump = false;

    const n = Math.max(1, Math.ceil(dt / .0112)); for (let i = 0; i < n; i++) step(dt / n);
    if (h.ground) { h.comboT += dt; if (h.comboT > .9) h.combo = 0; }
    if (--scan <= 0) { scan = 4; h.target = h.rope || h.dead ? null : findAnchor(); }
    Sound.wind(vel.length()); animate(dt);
  }

  /* ---------- Animation ---------- */
  const rot = (n, x, y = 0, z = 0, k = 14, dt = .016) => { const r = bits[n].rotation; r.x = damp(r.x, x, k, dt); r.y = damp(r.y, y, k, dt); r.z = damp(r.z, z, k, dt); };
  function animate(dt) {
    const sp = Math.hypot(vel.x, vel.z), run = clamp(sp / 11, 0, 1.25);
    const goal = h.dash || h.rope || sp > 1 ? Math.atan2(vel.x, vel.z) : h.face, turn = wrapAngle(goal - h.face);
    h.face += turn * (1 - Math.exp(-12 * dt)); lean = damp(lean, clamp(turn * 1.2, -.5, .5), 6, dt);
    root.position.copy(pos); root.rotation.set(0, h.face, 0); root.visible = !(h.inv > 0 && !h.dash && h.hp > 0 && Math.sin(h.inv * 40) > .3 && h.inv > .5);
    hitAnim = Math.max(0, hitAnim - dt * 2.9); bits.land = damp(bits.land || 0, 0, 7, dt); phase += dt * (5 + sp * .85);
    const s = Math.sin(phase), c = Math.cos(phase); let hipY = .92 - bits.land * .3;
    if (h.dead) { rot('hips', -1.45, 0, 0, 5, dt); hipY = .25; rot('armL', 0, 0, 1.3, 5, dt); rot('armR', 0, 0, -1.3, 5, dt); rot('legL', .1, 0, .2, 5, dt); rot('legR', -.1, 0, -.2, 5, dt); }
    else if (h.ground && !h.dash) {
      rot('hips', .1 + run * .22, 0, -lean * .6, 12, dt); hipY += Math.abs(c) * .07 * run - .03;
      rot('legL', s * .95 * run, 0, .03, 30, dt); rot('legR', -s * .95 * run, 0, -.03, 30, dt); rot('shinL', Math.max(0, -c) * 1.35 * run + bits.land, 0, 0, 30, dt); rot('shinR', Math.max(0, c) * 1.35 * run + bits.land, 0, 0, 30, dt);
      rot('armL', -s * .8 * run - .1, 0, .22, 20, dt); rot('foreL', -.5 - run * .6, 0, 0, 20, dt); rot('armR', s * .35 * run + .15, 0, -.3, 20, dt); rot('foreR', -.75, 0, 0, 20, dt); rot('body', Math.sin(phase * .5) * .03, -s * .14 * run, 0, 12, dt);
    } else {
      const up = clamp(vel.y / 16, -1, 1), sw = h.rope ? 1 : 0;
      rot('hips', h.dash ? 1.15 : sw ? .75 - up * .35 : .3 + sp * .012 - up * .1, 0, -lean, 8, dt);
      rot('legL', sw ? .75 : -.55 + up * .4, 0, .06, 9, dt); rot('legR', sw ? .35 : .35, 0, -.06, 9, dt); rot('shinL', sw ? .45 : 1.1, 0, 0, 9, dt); rot('shinR', sw ? .9 : .55, 0, 0, 9, dt);
      if (sw) { rot('armL', -2.75, 0, -.12, 20, dt); rot('foreL', -.08, 0, 0, 20, dt); } else { rot('armL', -.5 - up * .6, 0, .95, 9, dt); rot('foreL', -.4, 0, 0, 9, dt); }
      rot('armR', .5, 0, -.65, 9, dt); rot('foreR', -.6, 0, 0, 9, dt); rot('body', 0, 0, 0, 9, dt);
    }
    if (hitAnim > 0 || h.dash) { const k = h.dash ? 0 : 1 - hitAnim; bits.armR.rotation.set(lerp(-3.1, 1, smooth(0, .4, k)), 0, -.15); bits.foreR.rotation.x = -.15; bits.body.rotation.y = lerp(.7, -.7, smooth(0, .45, k)); }
    bits.hips.position.y = damp(bits.hips.position.y, hipY, 18, dt); rot('head', -bits.hips.rotation.x * .75, 0, 0, 12, dt);

    /* Cape */
    const a = cape.geometry.attributes.position, fly = clamp(vel.length() / 22, .12, 1), t = performance.now() * .001;
    for (let i = 0; i < a.count; i++) {
      const x = capeBase[i * 3], y = -capeBase[i * 3 + 1], ang = fly * 1.25 * (h.ground ? .8 : .7) - bits.hips.rotation.x * .5, w = Math.sin(t * (6 + fly * 9) - y * 5 + x * 3) * .09 * y * (.5 + fly);
      a.setXYZ(i, x * (1 + y * .75), -Math.cos(ang) * y + w * .3, -Math.sin(ang) * y - .2 * Math.min(1, y * 1.5) + w + Math.abs(x) * .14);
    }
    a.needsUpdate = true; cape.geometry.computeVertexNormals();

    /* Corde */
    ropeMesh.visible = hook.visible = !!h.rope;
    if (h.rope) {
      root.updateMatrixWorld(true); bits.foreL.localToWorld(tmp.set(0, -.3, 0)); const k = clamp(h.rope.t / .09, 0, 1); tmp2.copy(h.rope.p).sub(tmp).multiplyScalar(k); const L = tmp2.length();
      ropeMesh.position.copy(tmp); ropeMesh.scale.set(1, L, 1); ropeMesh.quaternion.setFromUnitVectors(anchor.set(0, 1, 0), tmp2.divideScalar(L || 1)); hook.position.copy(tmp).addScaledVector(tmp2, L);
      if (k === 1 && !h.rope.bit) { h.rope.bit = 1; Sound.play('bite'); Fx.spark(h.rope.p.x, h.rope.p.y, h.rope.p.z, 4, 4); }
    }
    /* Traînée */
    const u = trail.userData; u.k = damp(u.k, h.dash || hitAnim > .6 ? 1 : 0, 10, dt);
    u.pts.pop(); u.pts.unshift(tmp.copy(pos).clone()); u.pts[0].y += 1.1;
    const tp = trail.geometry.attributes.position, tc = trail.geometry.attributes.color;
    for (let i = 0; i < u.N; i++) { const p = u.pts[i], q = 1 - i / u.N, w = .42 * q * u.k; tp.setXYZ(i * 2, p.x, p.y + w, p.z); tp.setXYZ(i * 2 + 1, p.x, p.y - w, p.z); for (const o of [0, 1]) tc.setXYZ(i * 2 + o, q * u.k, q * u.k * .62, q * u.k * .2); }
    tp.needsUpdate = tc.needsUpdate = true;
  }

  /* ---------- Caméra ---------- */
  const shakeV = V3(), back = V3();
  function camera(dt, c, time) {
    const sp = vel.length(), port = innerHeight > innerWidth;
    lookDir(cam.yaw, cam.pitch, dir); tmp.copy(pos); tmp.y += 2.1;
    cam.look.x = damp(cam.look.x, tmp.x, 26, dt); cam.look.z = damp(cam.look.z, tmp.z, 26, dt); cam.look.y = damp(cam.look.y, tmp.y, 16, dt);
    const want = (port ? 8.6 : 7.2) + clamp(sp - 12, 0, 26) * .1;
    /* Près du sol, la caméra s'arrête au ras des pavés et seul le regard continue de monter. */
    const low = Math.asin(clamp((cam.look.y - World.groundAt(cam.look.x, cam.look.z) - .7) / (want + .6), 0, 1)); lookDir(cam.yaw, Math.min(cam.pitch, low), back);
    let d = World.ray(cam.look.x, cam.look.y, cam.look.z, -back.x, -back.y, -back.z, want + .6); d = d < 0 ? want : Math.max(1.3, d - .6);
    cam.dist = d < cam.dist ? damp(cam.dist, d, 22, dt) : damp(cam.dist, d, 4, dt);
    cam.pos.copy(cam.look).addScaledVector(back, -cam.dist); cam.pos.y = Math.max(cam.pos.y, World.groundAt(cam.pos.x, cam.pos.z) + .35);
    cam.shake = Math.max(0, cam.shake - dt * 1.7); const k = cam.shake * cam.shake * (Game.calm ? .15 : .55);
    shakeV.set(Math.sin(time * 61) * k, Math.sin(time * 73 + 1) * k, Math.sin(time * 67 + 2) * k);
    c.position.copy(cam.pos).add(shakeV); tmp.copy(cam.pos).add(dir).addScaledVector(shakeV, .6); c.lookAt(tmp);
    cam.fov = damp(cam.fov, (port ? 76 : 62) + clamp(sp - 14, 0, 28) * .42, 5, dt); c.fov = cam.fov; c.updateProjectionMatrix();
  }
  function reset(yaw = World.gateAngle(0)) {
    pos.set(Math.cos(yaw) * 21, 0, Math.sin(yaw) * 21); vel.set(0, 0, 0); cam.yaw = Math.PI / 2 - yaw; cam.pitch = -.06; h.face = cam.yaw; cam.look.copy(pos); cam.look.y += 2.1; cam.dist = 8;
    Object.assign(h, { hp: h.max, gusts: 3, ground: true, rope: null, dash: null, inv: 0, air: 0, dead: false, combo: 0, comboT: 0, held: false, stats: {} }); trail.userData.pts.forEach(p => p.copy(pos));
  }
  return Object.assign(h, { build, update, camera, reset, hurt, root, get under() { return onTop; } });
})();
