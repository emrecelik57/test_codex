/* La Veilleuse : course, esquive, grappin, marteau-cloche, cierges de soin. Cape simulée en tissu. */
const Hero = (() => {
  const pos = V3(), vel = V3(), cam = { yaw: 0, pitch: -.12, dist: 4.6, pos: V3(), look: V3(), fov: 58, shake: 0 };
  const RAD = .42, GRAV = 25, RANGE = 62, RUN = 6.6;
  const h = { pos, vel, cam, hp: 100, max: 100, st: 100, stMax: 100, heal: 4, healMax: 4, power: 1, state: 'move', t: 0, face: 0, ground: true, air: 0, rope: null, dash: null, target: null, lock: null, inv: 0, dead: false, combo: 0, fallFrom: 0, stDelay: 0, bell: V3(), tip: V3() };
  const tmp = V3(), tmp2 = V3(), dir = V3(), fw = V3(), rt = V3(), wish = V3(), mot = V3(), prev = V3();
  let A, ham, hamLocal, rope, hook, cloth, buf = null, bufT = 0, hit = null, scan = 0, stepPh = 0, lean = 0, trail, clink = 0, fallT = 0;

  const MOVES = {
    leger1: { clip: 'leger1', from: 3, to: 33, rate: 1.35, on: [10, 24], next: 23, cost: 13, dmg: 15, poise: 9, push: [5, 20, 3.2], chain: 'leger2' },
    leger2: { clip: 'leger2', from: 4, to: 34, rate: 1.4, on: [11, 24], next: 24, cost: 13, dmg: 16, poise: 10, push: [6, 18, 3.4], chain: 'leger3' },
    leger3: { clip: 'leger3', from: 4, to: 35, rate: 1.35, on: [15, 29], next: 30, cost: 17, dmg: 24, poise: 17, push: [8, 26, 4.2], chain: 'leger1' },
    lourd: { clip: 'lourd', from: 2, to: 42, rate: 1.15, on: [11, 26], next: 33, cost: 27, dmg: 42, poise: 34, push: [8, 24, 4.6], chain: 'leger1' },
    plonge: { clip: 'plonge', from: 0, to: 12, rate: 1.1, on: [6, 99], next: 99, cost: 18, dmg: 34, poise: 26 }
  };

  function build(scene) {
    A = h.actor = new Actors.Actor('hero', scene, 1, 1); A.play('idle');
    const m = Actors.models.hammer, mat = Matter.make('TRI', { tile: 1, env: 2 }); mat.userData.u.uDq.value.set(...m.lo, m.s); ham = new THREE.Mesh(m.g, mat); ham.matrixAutoUpdate = false; ham.frustumCulled = false; ham.castShadow = ham.receiveShadow = true; scene.add(ham);
    hamLocal = new THREE.Matrix4().compose(V3(-.097, -.022, .002), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), V3(1, 1, 1));
    rope = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, 1, 5).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: 0x191512, roughness: .5, metalness: .7 })); rope.visible = false; rope.frustumCulled = false; hook = new THREE.Mesh(new THREE.OctahedronGeometry(.11), new THREE.MeshStandardMaterial({ color: 0x8a6a3a, metalness: .9, roughness: .35 })); hook.visible = false; scene.add(rope, hook);
    makeCloth(scene); makeTrail(scene);
  }

  /* ---------- Cape : grille de points reliés (Verlet) ---------- */
  const CX = 9, CY = 13, CL = 1.02;
  function makeCloth(scene) {
    const n = CX * CY, g = new THREE.BufferGeometry(), uw = [], dat = [], idx = []; cloth = { p: new Float32Array(n * 3), o: new Float32Array(n * 3), first: true, ax: [] };
    for (let j = 0; j < CY; j++) for (let i = 0; i < CX; i++) { uw.push(i / (CX - 1) * 256, j / (CY - 1) * 256); dat.push(13, 210 - 60 * Math.abs(i / (CX - 1) - .5), 128, 0); }
    for (let j = 0; j < CY - 1; j++) for (let i = 0; i < CX - 1; i++) { const a = j * CX + i; idx.push(a, a + CX, a + 1, a + 1, a + CX, a + CX + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uw', new THREE.BufferAttribute(new Float32Array(uw), 2)); g.setAttribute('dat', new THREE.BufferAttribute(new Uint8Array(dat), 4)); g.setIndex(idx);
    cloth.mesh = new THREE.Mesh(g, Matter.make('CITY', { double: true })); cloth.mesh.frustumCulled = false; cloth.mesh.castShadow = cloth.mesh.receiveShadow = true; scene.add(cloth.mesh);
    cloth.caps = [[0, 2, .165], [2, 3, .16], [13, 14, .13], [14, 15, .10], [17, 18, .13], [18, 19, .10], [15, 16, .08], [19, 20, .08]];
  }
  const ca = V3(), cb = V3(), W = [];
  function stepCloth(dt, time) {
    const { p, o } = cloth, n = CX * CY, chest = A.bones[2], top = CX; const sub = 2, d = Math.min(dt, .033) / sub;
    const wx = .9 + Math.sin(time * 1.3) * .6, wz = .5 + Math.sin(time * .9 + 2) * .6;
    cloth.caps.forEach((c, k) => { W[k] = W[k] || [V3(), V3(), 0]; W[k][0].setFromMatrixPosition(A.bones[c[0]].matrixWorld); W[k][1].setFromMatrixPosition(A.bones[c[1]].matrixWorld); W[k][2] = c[2]; });
    for (let i = 0; i < CX; i++) { const u = i / (CX - 1) * 2 - 1; tmp.set(u * .185, .262 - Math.abs(u) * .03, -.105 - .035 * (1 - u * u)).applyMatrix4(chest.matrixWorld); cloth.ax[i] = [tmp.x, tmp.y, tmp.z]; }
    const jump = cloth.first || Math.hypot(p[0] - cloth.ax[0][0], p[1] - cloth.ax[0][1], p[2] - cloth.ax[0][2]) > 2.5;
    if (jump) { cloth.first = false; for (let j = 0; j < CY; j++) for (let i = 0; i < CX; i++) { const k = (j * CX + i) * 3, a = cloth.ax[i]; p[k] = o[k] = a[0]; p[k + 1] = o[k + 1] = a[1] - j * CL / (CY - 1); p[k + 2] = o[k + 2] = a[2]; } }
    const gy = h.ground || true ? City.topAt(pos.x, pos.z, pos.y + 1) : 0, floor = Math.min(pos.y, gy + .02) + .03;
    for (let s = 0; s < sub; s++) {
      for (let k = top; k < n; k++) { const q = k * 3, v = Math.floor(k / CX) / (CY - 1), f = Math.exp(-2.2 * d); const gust = Math.sin(time * 5.1 + k * .7) * .9; const X = p[q], Y = p[q + 1], Z = p[q + 2]; p[q] += (X - o[q]) * f + (wx * (1.6 + gust) * v) * d * d; p[q + 1] += (Y - o[q + 1]) * f - 9.8 * d * d; p[q + 2] += (Z - o[q + 2]) * f + (wz * (1.6 + gust) * v) * d * d; o[q] = X; o[q + 1] = Y; o[q + 2] = Z; }
      for (let i = 0; i < CX; i++) { p[i * 3] = cloth.ax[i][0]; p[i * 3 + 1] = cloth.ax[i][1]; p[i * 3 + 2] = cloth.ax[i][2]; }
      for (let it = 0; it < 4; it++) {
        const link = (a, b, L) => { a *= 3; b *= 3; const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.hypot(x, y, z) || 1e-6, e = (l - L) / l, wa = a < top * 3 ? 0 : 1, wb = b < top * 3 ? 0 : 1, w = wa + wb; if (!w) return; const k = e / w; p[a] += x * k * wa; p[a + 1] += y * k * wa; p[a + 2] += z * k * wa; p[b] -= x * k * wb; p[b + 1] -= y * k * wb; p[b + 2] -= z * k * wb; };
        for (let j = 0; j < CY; j++) { const wd = (.37 + .36 * j / (CY - 1)) / (CX - 1); for (let i = 0; i < CX; i++) { const k = j * CX + i; if (j) link(k - CX, k, CL / (CY - 1)); if (i && j) link(k - 1, k, wd); } }
        for (let k = top; k < n; k++) { const q = k * 3; for (const c of W) { const a = c[0], b = c[1], bx = b.x - a.x, by = b.y - a.y, bz = b.z - a.z, X = p[q] - a.x, Y = p[q + 1] - a.y, Z = p[q + 2] - a.z, t = clamp((X * bx + Y * by + Z * bz) / (bx * bx + by * by + bz * bz || 1), 0, 1), ex = X - bx * t, ey = Y - by * t, ez = Z - bz * t, l = Math.hypot(ex, ey, ez); if (l < c[2] && l > 1e-5) { const m = c[2] / l - 1; p[q] += ex * m; p[q + 1] += ey * m; p[q + 2] += ez * m; } } if (p[q + 1] < floor) { p[q + 1] = floor; } }
      }
    }
    const g = cloth.mesh.geometry; g.attributes.position.array.set(p); g.attributes.position.needsUpdate = true; g.computeVertexNormals();
  }

  /* ---------- Traînée du marteau ---------- */
  function makeTrail(scene) {
    const N = 14, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('k', new THREE.BufferAttribute(new Float32Array(N * 2), 1)); const idx = []; for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'attribute float k; varying float a; void main(){ a=k; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', fragmentShader: 'varying float a; void main(){ gl_FragColor=vec4(vec3(.50,.36,.24)*a*a*.55,0.); }' });
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 18; scene.add(o); trail = { o, N, pts: [], on: 0 };
  }
  function stepTrail(dt, active) {
    trail.on = damp(trail.on, active ? 1 : 0, active ? 30 : 9, dt); tmp.set(0, .42, 0).applyMatrix4(ham.userData.w); tmp2.set(0, .98, 0).applyMatrix4(ham.userData.w); trail.pts.unshift([tmp.x, tmp.y, tmp.z, tmp2.x, tmp2.y, tmp2.z]); if (trail.pts.length > trail.N) trail.pts.pop();
    const P = trail.o.geometry.attributes.position.array, K = trail.o.geometry.attributes.k.array; for (let i = 0; i < trail.N; i++) { const q = trail.pts[Math.min(i, trail.pts.length - 1)]; P.set(q, i * 6); K[i * 2] = 0; K[i * 2 + 1] = trail.on * (1 - i / (trail.N - 1)); } trail.o.visible = trail.on > .03; trail.o.geometry.attributes.position.needsUpdate = trail.o.geometry.attributes.k.needsUpdate = true;
  }

  /* ---------- Collisions ---------- */
  function collide(dt) {
    const x0 = pos.x, z0 = pos.z; let floor = City.groundAt(pos.x, pos.z), blocked = false; const drop = Math.max(0, -vel.y * dt), step = h.ground ? .62 : .32 + drop;
    const push = (nx, nz, depth, top) => { pos.x += nx * depth; pos.z += nz * depth; const vn = vel.x * nx + vel.z * nz; if (vn < 0) { vel.x -= vn * nx; vel.z -= vn * nz; } blocked = true; if (vn < -2 && top - pos.y < 2.3 && !h.ground && vel.y > -12) vel.y = Math.max(vel.y, 8.2); };
    if (floor < pos.y - 1.5 && h.ground === false) { }
    for (const s of City.near(pos.x, pos.z)) {
      const top = City.topOf(s, pos.x, pos.z, RAD); if (top === -Infinity || pos.y >= top) continue; if (s.open && pos.y < s.eave - .8) continue;
      if (top - pos.y <= step && vel.y <= 1) { floor = Math.max(floor, top); continue; }
      if (s.t) { const d = Math.hypot(pos.x - s.x, pos.z - s.z) || 1; push((pos.x - s.x) / d, (pos.z - s.z) / d, s.r + RAD - d, top); }
      else {
        const dx = pos.x - s.x, dz = pos.z - s.z, lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c, px = s.hw + RAD - Math.abs(lx), pz = s.hd + RAD - Math.abs(lz);
        if (s.flat === undefined && pos.y > s.eave - .2 && Math.min(px, pz) > .8) { floor = Math.max(floor, top); continue; }
        const g = Math.sign(px < pz ? lx : lz) || 1, [ax, az] = px < pz ? [g, 0] : [0, g]; push(ax * s.c + az * s.s, -ax * s.s + az * s.c, Math.min(px, pz), top);
      }
    }
    const wt = City.wallTop(pos.x, pos.z, RAD), r = Math.hypot(pos.x, pos.z);
    if (pos.y < wt) { if (wt - pos.y <= step && vel.y <= 1) floor = Math.max(floor, wt); else push(-pos.x / r, -pos.z / r, r - City.R.wallIn + RAD, wt); }
    if (r > City.R.wallOut - .6) push(-pos.x / r, -pos.z / r, r - City.R.wallOut + .6, 99);
    /* quais : on ne descend pas à pied dans l'eau, mais on peut en sortir */
    if (floor < -1) { if (pos.y < -1.0) { floor = City.WATER - .55; } }
    const was = h.ground;
    if (pos.y <= floor + (was && vel.y <= 0 ? .42 : .02) && vel.y <= .5) { const fall = -vel.y; pos.y = floor; vel.y = 0; h.ground = true; if (!was) landed(fall); } else h.ground = false;
    if (pos.y < -1.2 && blocked && h.ground) { vel.y = 9.4; h.ground = false; }
    if (Math.abs(pos.x - x0) + Math.abs(pos.z - z0) > 6) pos.set(x0, floor + 2, z0); h.blocked = blocked;
  }
  function landed(fall) {
    if (h.state === 'plunge') { const k = clamp((h.fallFrom - pos.y) / 12, .3, 1.6); Foes.blast(pos, 2.6 + k, 20 + 34 * k, 22 + 26 * k); Fx.ring(pos.x, pos.y, pos.z, 2.2 + k * 1.6, 20); Fx.sparks(h.bell.x, h.bell.y, h.bell.z, 16, 7); cam.shake = Math.max(cam.shake, .5 + k * .4); Sound.play('plunge', k); set('land'); A.play('plonge', { from: 12, fade: .04, rate: .6 }); h.inv = .25; return; }
    if (fall > 7) { Sound.play('land', clamp(fall / 24, .3, 1)); Fx.dust(pos.x, pos.y, pos.z, 5, 1.6, .55); }
    if (h.state === 'air' || h.state === 'move') { if (fall > 15) { set('land'); A.play('land', { fade: .05, rate: 1.0 }); vel.x *= .3; vel.z *= .3; } else set('move'); }
  }

  /* ---------- Grappin ---------- */
  const lookDir = (yaw, pitch, o) => o.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const YAWS = [0, .14, -.14, .34, -.34, .6, -.6], PITCH = [.05, .18, .34, .52, .75];
  function findAnchor() {
    const oy = pos.y + 1.4, aim = cam.pitch + .16; let best = null, bs = -1e9;
    for (const w of Foes.weak()) { tmp.copy(w.p).sub(pos); tmp.y -= 1.4; const d = tmp.length(); if (d > RANGE * .8 || d < 4) continue; tmp.divideScalar(d); const k = tmp.dot(lookDir(cam.yaw, aim, dir)); if (k < .93) continue; const q = City.ray(pos.x, oy, pos.z, tmp.x, tmp.y, tmp.z, d); if (q > 0 && q < d - 2.5) continue; const sc = 2.2 + (k - .93) * 14; if (sc > bs) { bs = sc; best = { p: w.p.clone(), foe: w.foe, bone: w.bone, local: w.local.clone(), weak: w }; } }
    for (const y of YAWS) for (const pi0 of PITCH) { const pi = clamp(aim + pi0 - .05, -.5, 1.2); lookDir(cam.yaw + y, pi, dir); const d = City.ray(pos.x, oy, pos.z, dir.x, dir.y, dir.z, RANGE); if (d < 6) continue; const up = dir.y * d, sc = 1.5 - Math.abs(y) * 1.5 - Math.abs(pi0 - .2) * .8 + clamp(up / 12, -.6, 1) + (d < 12 ? (d - 12) * .07 : -(d - 26) * .008); if (up > (h.ground ? 2.2 : -5) && sc > bs) { bs = sc; best = { p: V3(pos.x + dir.x * d, oy + dir.y * d, pos.z + dir.z * d) }; } }
    return best;
  }
  function attach() { const t = h.target || findAnchor(); if (!t || h.st < 6) return; h.st -= 6; h.stDelay = .4; h.rope = { ...t, p: t.p.clone(), t: 0, len: t.p.distanceTo(pos) }; tmp.copy(t.p).sub(pos).normalize(); vel.addScaledVector(tmp, 7); vel.y = Math.max(vel.y, h.ground ? 7.5 : vel.y + 2); h.ground = false; set('air'); A.play('grap', { fade: .12 }); Sound.play('grapple'); }
  function release(hop) { if (!h.rope) return; h.rope = null; if (hop) { vel.multiplyScalar(.66); vel.y = Math.max(vel.y, 0) + 7.6; } else if (vel.y > -4) vel.y += 3; if (h.state === 'air') A.play('fall', { fade: .25 }); }

  /* ---------- Actions ---------- */
  function set(s) { h.state = s; h.t = 0; if (s !== 'attack') hit = null; }
  const pay = n => { if (h.st <= 2) { Game.tired(); return false; } h.st = Math.max(0, h.st - n); h.stDelay = .75; return true; };
  function aimFace(max) { const t = h.lock || Foes.closest(pos, 4.6, wish.lengthSq() > .1 ? Math.atan2(wish.x, wish.z) : h.face); if (t && Math.hypot(t.pos.x - pos.x, t.pos.z - pos.z) < 14) { const q = t.aim(pos); h.face = turnTo(h.face, Math.atan2(q.x - pos.x, q.z - pos.z), max); return t; } if (wish.lengthSq() > .1) h.face = turnTo(h.face, Math.atan2(wish.x, wish.z), max); return null; }
  function attack(k) { const m = MOVES[k]; if (!pay(m.cost)) return false; const tgt = aimFace(9); hit = { m, k, done: new Set(), on: false }; h.state = 'attack'; h.t = 0; A.play(m.clip, { from: m.from, to: m.to, rate: m.rate, fade: .09, again: true }); hit.reach = tgt ? tgt.gap(pos) : 9; Sound.play(k === 'lourd' ? 'heave' : 'swing'); return true; }
  function plunge() { if (!pay(18)) return; set('plunge'); h.fallFrom = pos.y; h.rope = null; A.play('plonge', { to: 9, fade: .08, rate: 1.2 }); hit = { m: MOVES.plonge, k: 'plonge', done: new Set(), on: false }; vel.x *= .6; vel.z *= .6; vel.y = Math.min(vel.y, 2) - 6; Sound.play('heave'); }
  function homing() {
    lookDir(cam.yaw, cam.pitch, dir); let b = null, bs = .25;
    for (const w of Foes.weak()) { tmp.copy(w.p).sub(pos); tmp.y -= 1; const d = tmp.length(); if (d > 19) continue; const k = tmp.dot(dir) / d + (h.rope && h.rope.foe === w.foe ? .6 : 0) + (w.k > 1.5 ? .2 : 0) - d * .01; if (k > bs) { bs = k; b = w; } }
    if (!b || !pay(20)) return false; const sp = vel.length(); h.rope = null; h.dash = { w: b, t: 0, sp: Math.max(30, sp + 8), pow: sp }; set('dash'); A.play('plonge', { to: 8, fade: .06, rate: 1.5 }); Sound.play('heave'); return true;
  }
  function roll() { if (!pay(17)) return; if (wish.lengthSq() > .05) h.face = Math.atan2(wish.x, wish.z); set('roll'); h.inv = Math.max(h.inv, .42); A.play('roulade', { from: 7, to: 38, rate: 1.75, fade: .07, again: true }); Sound.play('roll'); Fx.dust(pos.x, pos.y, pos.z, 3, 1, .4); }
  function jump() { if (h.rope) { release(true); return; } if (!h.ground || !pay(8)) return; vel.y = 9.6; h.ground = false; set('air'); A.play('jump', { fade: .07 }); Sound.play('jump'); }
  function drink() { if (h.heal <= 0 || h.hp >= h.max) return; set('heal'); h.did = false; A.play('soin', { rate: .85, fade: .12 }); }

  function hurt(from, dmg, force = 7, heavy = false) {
    if (h.inv > 0 || h.dead || Game.state !== 'play') return false;
    h.hp -= dmg; h.inv = .75; h.rope = null; h.dash = null; buf = null; tmp.copy(pos).sub(from); tmp.y = 0; if (tmp.lengthSq() < .01) tmp.set(0, 0, 1); tmp.normalize(); vel.copy(tmp).multiplyScalar(force); vel.y = heavy ? 6.5 : 2.5; h.ground = false; h.face = Math.atan2(-tmp.x, -tmp.z); cam.shake = Math.max(cam.shake, heavy ? 1 : .5); Sound.play('hurt', heavy ? 1 : .6); Game.onHurt(dmg); Fx.sparks(pos.x, pos.y + 1.2, pos.z, 12, 5);
    if (h.hp <= 0) { h.hp = 0; h.dead = true; set('dead'); h.lock = null; A.play('mort', { fade: .12 }); Game.onDeath(); } else { set('hurt'); A.play('hurt', { fade: .05, rate: heavy ? .7 : 1.15, again: true }); }
    return true;
  }
  function strikeFoes() {
    const m = hit.m, f = A.frame; if (f < m.on[0] || f > m.on[1]) return; if (!hit.on) { hit.on = true; if (hit.k === 'lourd' || hit.k === 'leger3') Sound.play('whoosh'); }
    for (let i = 0; i <= 2; i++) { tmp2.lerpVectors(prev, h.bell, i / 2); const r = Foes.strike(tmp2, hit.k === 'lourd' ? .62 : .5, hit.done, m.dmg * h.power, m.poise); if (r) { onHit(r, hit.k === 'lourd' || hit.k === 'leger3' ? 1.4 : 1); } }
    tmp.set(pos.x + Math.sin(h.face) * .9, pos.y + 1, pos.z + Math.cos(h.face) * .9); const r = Foes.strike(tmp, .55, hit.done, m.dmg * h.power, m.poise); if (r) onHit(r, 1);
  }
  function onHit(r, k) { Game.hitstop(.045 + .035 * k); cam.shake = Math.max(cam.shake, .16 * k + (r.crit ? .3 : 0)); Fx.sparks(r.p.x, r.p.y, r.p.z, r.crit ? 26 : 12, r.crit ? 9 : 6); Fx.flash(r.p.x, r.p.y, r.p.z, r.crit ? .9 : .45); if (r.big) Fx.dust(r.p.x, r.p.y, r.p.z, 3, 1, .3); Sound.play(r.crit ? 'crit' : 'hit', k); }

  /* ---------- Simulation ---------- */
  function step(dt) {
    fw.set(Math.sin(cam.yaw), 0, Math.cos(cam.yaw)); rt.set(-fw.z, 0, fw.x); wish.set(0, 0, 0); if (!h.dead) wish.addScaledVector(fw, Input.my).addScaledVector(rt, Input.mx); const wl = Math.min(1, wish.length());
    h.t += dt; h.inv -= dt; bufT -= dt; if (h.stDelay > 0) h.stDelay -= dt; else h.st = Math.min(h.stMax, h.st + (h.ground ? 44 : 20) * dt);
    if (Input.take('hit')) { buf = 'hit'; bufT = .4; } if (Input.take('heavy')) { buf = 'heavy'; bufT = .5; } if (Input.take('roll')) { buf = 'roll'; bufT = .35; } if (Input.take('jump')) { buf = 'jump'; bufT = .22; } if (Input.take('heal')) { buf = 'heal'; bufT = .3; } if (bufT <= 0) buf = null;
    const s = h.state, free = s === 'move' || s === 'air' || (s === 'land' && h.t > .22), cancel = free || (s === 'attack' && A.frame > hit.m.next) || (s === 'roll' && A.frame > 31) || (s === 'hurt' && h.t > .42) || (s === 'heal' && h.did);
    if (!h.dead && buf && cancel) {
      const b = buf; if (b === 'roll' && h.ground) { buf = null; roll(); }
      else if (b === 'jump') { buf = null; if (h.ground || h.rope) jump(); }
      else if ((b === 'hit' || b === 'heavy') && !h.ground) { buf = null; if (!homing()) { if (pos.y - City.topAt(pos.x, pos.z, pos.y + .5) > 1.6) plunge(); } }
      else if (b === 'hit' && h.ground) { buf = null; attack(s === 'attack' ? hit.m.chain : 'leger1'); }
      else if (b === 'heavy' && h.ground) { buf = null; attack('lourd'); }
      else if (b === 'heal' && h.ground) { buf = null; drink(); }
    }
    if (h.rope && !Input.grap) release(false); else if (!h.rope && Input.grap && h.grapReady && !h.dead && (free || s === 'attack' || s === 'roll')) { h.grapReady = false; attach(); } if (!Input.grap) h.grapReady = true;

    const S = h.state;
    if (S === 'dash') {
      const d = h.dash; if (!d.w.foe.alive || h.t > .7) { h.dash = null; vel.multiplyScalar(.4); set('air'); A.play('fall'); }
      else { d.w.update(); tmp.copy(d.w.p).sub(pos); tmp.y -= 1; const L = tmp.length(); h.face = Math.atan2(tmp.x, tmp.z); if (L < 1.5 + d.sp * dt) { const r = Foes.smite(d.w, (26 + Math.min(34, d.pow) * 1.0) * h.power, 24 + d.pow * .6); onHit(r, 2); tmp.set(-Math.sin(h.face), 0, -Math.cos(h.face)); vel.copy(tmp).multiplyScalar(7); vel.y = 9.5; h.inv = Math.max(h.inv, .45); h.dash = null; h.grapReady = true; set('air'); A.play('fall', { fade: .2 }); } else { vel.copy(tmp).multiplyScalar(d.sp / L); pos.addScaledVector(vel, dt); h.ground = false; } animate(dt, wl); return; }
    }
    if (S === 'attack' || S === 'roll' || S === 'heal' || S === 'land' || S === 'hurt' || S === 'dead') {
      let tx = 0, tz = 0, k = 14;
      if (S === 'attack') { const m = hit.m, f = A.frame; if (f < m.on[0]) aimFace(5 * dt); if (f > m.push[0] && f < m.push[1]) { const t = h.lock || Foes.closest(pos, 5, h.face), g = t ? t.gap(pos) : 9, v = m.push[2] * (g < .7 ? .0 : g > 6 ? .8 : 1.15); tx = Math.sin(h.face) * v; tz = Math.cos(h.face) * v; } if (A.cur.done) { set('move'); } }
      if (S === 'roll') { const f = A.frame, v = f < 26 ? 8.0 : lerp(8, 1.5, (f - 26) / 12); tx = Math.sin(h.face) * v; tz = Math.cos(h.face) * v; k = 30; if (A.cur.done) set('move'); }
      if (S === 'heal') { tx = wish.x * 1.4; tz = wish.z * 1.4; if (!h.did && A.frame > 16) { h.did = true; h.heal--; h.hp = Math.min(h.max, h.hp + h.max * .48); Sound.play('heal'); Fx.embers(pos.x, pos.y + 1.1, pos.z, 16, .35, 1.6); Game.onHeal(); } if (A.cur.done) set('move'); }
      if (S === 'land' && h.t > .42) set('move'); if (S === 'hurt') { k = h.ground ? 7 : .4; if (A.cur.done && h.ground) set('move'); } if (S === 'dead') k = h.ground ? 5 : .3;
      vel.x = damp(vel.x, tx, k, dt); vel.z = damp(vel.z, tz, k, dt); vel.y -= GRAV * dt;
    } else if (h.ground && S !== 'plunge') {
      const wet = pos.y < City.WATER - .1, top = (wet ? 3 : RUN) * (wl > .92 ? 1 : wl * .62 + .1), on = wl > .05; vel.x = damp(vel.x, on ? wish.x / (wish.length() || 1) * top : 0, on ? 10 : 13, dt); vel.z = damp(vel.z, on ? wish.z / (wish.length() || 1) * top : 0, on ? 10 : 13, dt); vel.y -= GRAV * dt; h.air = 0;
      if (on) { const a = Math.atan2(wish.x, wish.z), o = h.face; h.face = damp(h.face, h.face + wrapAngle(a - h.face), 11, dt); lean = damp(lean, clamp(wrapAngle(h.face - o) / dt * .05, -.25, .25), 8, dt); } else lean = damp(lean, 0, 8, dt);
    } else {
      h.air += dt; const a = h.rope ? 22 : S === 'plunge' ? 5 : 15, sp = Math.hypot(vel.x, vel.z), along = vel.x * wish.x + vel.z * wish.z; if (sp < 8 || along < 0) { vel.x += wish.x * a * dt; vel.z += wish.z * a * dt; } else { const nx = vel.x + wish.x * a * dt, nz = vel.z + wish.z * a * dt, l = Math.hypot(nx, nz); vel.x = nx * sp / l; vel.z = nz * sp / l; }
      vel.y -= (h.rope ? 9 : S === 'plunge' ? 42 : GRAV) * dt; if (sp > 2 && S !== 'plunge') h.face = damp(h.face, h.face + wrapAngle(Math.atan2(vel.x, vel.z) - h.face), 6, dt); if (S === 'move') { set('air'); if (h.air > .12 || vel.y < -3) A.play('fall', { fade: .25 }); } else if (S === 'air' && !h.rope && vel.y < 0 && A.cur.k !== 'fall') A.play('fall', { fade: .3 });
    }
    if (h.rope) {
      const r = h.rope; r.t += dt; if (r.foe) { if (!r.foe.alive) release(); else r.foe.actor.bone(r.bone, r.p, r.local.x, r.local.y, r.local.z); }
      if (h.rope) { tmp.copy(r.p).sub(pos); tmp.y -= 1; const d = tmp.length(); tmp.divideScalar(d || 1); if (d < 2.6 || (r.t > .25 && d < 5 && vel.dot(tmp) < 0) || r.t > 5) release(true); else { vel.addScaledVector(tmp, (30 + Math.min(d, 40) * .3) * dt); r.len = Math.min(r.len, d); if (d > r.len + .2) { const o = vel.dot(tmp); if (o < 0) vel.addScaledVector(tmp, -o); } const v = vel.length(); if (v > 29) vel.multiplyScalar(lerp(1, 29 / v, Math.min(1, dt * 6))); } }
    }
    const v = vel.length(); if (!h.ground) vel.multiplyScalar(1 - Math.min(.5, v * v * .0011 * dt)); if (vel.y < -40) vel.y = -40;
    const n = Math.max(1, Math.ceil(v * dt / .35)); for (let i = 0; i < n; i++) { pos.addScaledVector(vel, dt / n); collide(dt / n); } Foes.push(h, RAD);
    animate(dt, wl);
  }
  function animate(dt, wl) {
    const S = h.state; if (S === 'move' && h.ground) { const sp = Math.hypot(vel.x, vel.z); if (sp < .5 || h.blocked && sp < 1) A.play('idle', { fade: .2 }); else if (sp < 2.7) A.play('marche', { rate: clamp(sp / Actors.clips.marche.v, .6, 2), fade: .2 }); else A.play('course', { rate: clamp(sp / (Actors.clips.course.v * 1.12), .7, 1.5), fade: .16 }); stepPh += sp * dt; if (stepPh > 1.25 && sp > 1) { stepPh = 0; clink ^= 1; Sound.play('step', clamp(sp / 7, .3, 1)); if (sp > 5 && Math.random() < .6) Fx.dust(pos.x, pos.y, pos.z, 1, .4, .22); } }
    A.step(dt); A.useRoot = S === 'roll' || S === 'attack'; A.pose();
    A.body.rotation.set(0, 0, 0); A.body.position.set(0, 0, 0); if (S === 'move') A.body.rotation.z = -lean * .8;
    if (h.rope) { tmp.copy(h.rope.p).sub(pos).normalize(); A.body.rotation.x = clamp(-tmp.y * .7 + .1, -.6, .5); A.body.position.y = .1; }
    A.root.position.copy(pos); A.root.rotation.y = h.face; A.sync(); prev.copy(h.bell); const W = ham.userData.w = ham.userData.w || new THREE.Matrix4(); W.multiplyMatrices(A.bones[8].matrixWorld, hamLocal); h.bell.set(-.13, .80, 0).applyMatrix4(W); ham.matrix.multiplyMatrices(W, Actors.models.hammer.bind); ham.matrixWorld.copy(ham.matrix);
    if (hit && (h.state === 'attack' || h.state === 'plunge')) strikeFoes();
  }
  const ba = V3(), bb = V3(), q1 = new THREE.Quaternion(), UP = V3(0, 1, 0);
  function late(dt, time) { // après la simulation : tissu, corde, traînée, lanterne
    stepCloth(dt, time); stepTrail(dt, hit && hit.on && A.frame < hit.m.on[1] + 2 || h.state === 'dash');
    A.u.uHit.value = Math.max(0, damp(A.u.uHit.value, 0, 6, dt)); const on = !!h.rope; rope.visible = hook.visible = on; if (on) { A.bone(12, ba, .09, -.03, 0); bb.copy(h.rope.p).sub(ba); const l = bb.length(); rope.position.copy(ba); rope.scale.set(1, l, 1); rope.quaternion.setFromUnitVectors(UP, bb.divideScalar(l)); hook.position.copy(h.rope.p); }
    A.bone(0, ba, .178, .875 - .86, .068); lantern.x = ba.x + Math.sin(h.face) * .62; lantern.y = ba.y + .25; lantern.z = ba.z + Math.cos(h.face) * .62;
  }
  const lantern = { x: 0, y: 0, z: 0, i: 5, d: .5 };

  /* ---------- Caméra ---------- */
  const cp = V3();
  function camera(dt, c, snap) {
    const portrait = innerHeight > innerWidth; if (h.lock && (!h.lock.alive || h.lock.pos.distanceTo(pos) > 62)) h.lock = null;
    cam.yaw -= Input.lx; cam.pitch = clamp(cam.pitch - Input.ly, -1.1, .95); const moved = Math.abs(Input.lx) + Math.abs(Input.ly); Input.lx = Input.ly = 0; Input.idle += dt; if (moved > .0005) Input.idle = 0;
    let big = 0;
    if (h.lock) { const t = h.lock.eye(), d = Math.hypot(t.x - pos.x, t.z - pos.z); big = clamp((t.y - pos.y - 2) / 12, 0, 1); if (Input.idle > .35) { cam.yaw = damp(cam.yaw, cam.yaw + wrapAngle(Math.atan2(t.x - pos.x, t.z - pos.z) - cam.yaw), 7, dt); cam.pitch = damp(cam.pitch, clamp(Math.atan2(t.y * .62 - 1.3 - pos.y, Math.max(3, d + 3)), -.35, .62) - .07, 5, dt); } }
    else if (Input.idle > 1.4 && Math.hypot(vel.x, vel.z) > 4 && Math.abs(Input.mx) > .2) cam.yaw = damp(cam.yaw, cam.yaw + wrapAngle(h.face - cam.yaw), .8, dt);
    const near = Foes.giantNear(pos, 30), sp = vel.length(); cam.dist = damp(cam.dist, (portrait ? 5.2 : 4.5) + (near ? 2.4 : 0) + big * 2 + (h.ground ? 0 : clamp(sp - 8, 0, 20) * .12), 2.5, dt); cam.fov = damp(cam.fov, (portrait ? 68 : 56) + clamp(sp - 9, 0, 22) * .55, 5, dt);
    const fx = Math.sin(cam.yaw) * Math.cos(cam.pitch), fy = Math.sin(cam.pitch), fz = Math.cos(cam.yaw) * Math.cos(cam.pitch), side = portrait ? .22 : .5; tmp.set(pos.x - Math.cos(cam.yaw) * side, pos.y + 1.62, pos.z + Math.sin(cam.yaw) * side); if (snap) cp.copy(tmp); cp.x = damp(cp.x, tmp.x, 18, dt); cp.z = damp(cp.z, tmp.z, 18, dt); cp.y = damp(cp.y, tmp.y, h.ground ? 9 : 16, dt);
    let d = cam.dist; const q = City.ray(cp.x, cp.y, cp.z, -fx, -fy, -fz, d + .4); if (q > 0) d = Math.max(.9, q - .35); h.camD = h.camD === undefined || snap ? d : d < h.camD ? damp(h.camD, d, 22, dt) : damp(h.camD, d, 4, dt); d = h.camD;
    c.position.set(cp.x - fx * d, cp.y - fy * d, cp.z - fz * d); const gy = City.topAt(c.position.x, c.position.z, c.position.y + .4); if (c.position.y < gy + .28) c.position.y = gy + .28;
    cam.shake = Math.max(0, cam.shake - dt * 1.9); const s = cam.shake * cam.shake * .32, T = performance.now() * .001; tmp.set(cp.x + fx * 6, cp.y + fy * 6, cp.z + fz * 6); c.up.set(0, 1, 0); c.lookAt(tmp); c.rotation.z += Math.sin(T * 47) * s * .22; c.position.x += Math.sin(T * 61) * s; c.position.y += Math.sin(T * 53 + 1) * s; if (Math.abs(c.fov - cam.fov) > .01) { c.fov = cam.fov; } c.updateProjectionMatrix(); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
  }
  function aimScan(dt) { scan -= dt; if (scan > 0) return; scan = .09; h.target = h.rope || h.dead ? null : findAnchor(); }
  function place(x, z, face) { pos.set(x, 0, z); vel.set(0, 0, 0); h.face = cam.yaw = face; cam.pitch = -.1; h.ground = true; h.rope = h.dash = h.lock = null; h.dead = false; h.state = 'move'; h.inv = 1; h.st = h.stMax; buf = null; hit = null; h.camD = undefined; cloth.first = true; A.lay.length = 0; A.cur = null; A.play('idle'); }
  function toggleLock() { if (h.lock) { h.lock = null; return; } h.lock = Foes.pickLock(pos, cam.yaw); }
  return Object.assign(h, { build, step, late, camera, hurt, place, aimScan, toggleLock, lantern, show: v => { A.show(v); ham.visible = v; cloth.mesh.visible = v; }, MOVES });
})();
