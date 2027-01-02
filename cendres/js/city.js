/* La ville noyée de cendre : rues en anneaux, canal, remparts, trois grandes places et le beffroi.
   Chaque obstacle est une « colonne » (emprise + hauteur) : même calcul pour marcher, grimper, viser et cadrer. */
const City = (() => {
  const R = { plaza: 34, canalIn: 94, canalOut: 106, wallIn: 165, wallOut: 173, wallH: 25.6, edge: 176 };
  const GATES = 5, AV = 9, WATER = -1.35, BED = -2.4;
  const gateAngle = k => k * TAU / GATES + .31, mid = k => gateAngle(k) + TAU / GATES / 2;
  const axes = [...Array(GATES)].map((_, k) => [Math.cos(gateAngle(k)), Math.sin(gateAngle(k))]);
  const at = (a, r) => [Math.cos(a) * r, Math.sin(a) * r];
  const ARENA = 27, places = [[0, 'La Collégiale engloutie'], [2, 'La Fonderie aux cloches'], [3, 'Le Champ des tombes']].map(([k, name]) => ({ k, name, x: at(mid(k), 66)[0], z: at(mid(k), 66)[1], a: mid(k) }));
  const solids = [], CELL = 10, GRID = 42, grid = [...Array(GRID * GRID)].map(() => []);
  const cellOf = v => clamp(Math.floor(v / CELL + GRID / 2), 0, GRID - 1);
  const mods = {}, inst = {}, braziers = [], lamps = [];
  let geo, mat, water, group, lodT = 0;

  function addSolid(s) {
    const r = s.rad = s.t ? s.r : Math.hypot(s.hw, s.hd);
    for (let i = cellOf(s.x - r - 1); i <= cellOf(s.x + r + 1); i++) for (let j = cellOf(s.z - r - 1); j <= cellOf(s.z + r + 1); j++) grid[i * GRID + j].push(s);
    solids.push(s); return s;
  }
  const near = (x, z) => grid[cellOf(x) * GRID + cellOf(z)];
  function avenue(x, z) { let b = 1e9; for (const [ux, uz] of axes) if (x * ux + z * uz > 0) b = Math.min(b, Math.abs(x * uz - z * ux)); return b; }
  function groundAt(x, z) { const r = Math.hypot(x, z); return r > R.canalIn && r < R.canalOut && avenue(x, z) > 9.4 ? BED : 0; }
  const roofShape = t => t < .62 ? lerp(1, .3, t / .62) : lerp(.3, 0, clamp((t - .62) / .38, 0, 1));
  function topOf(s, x, z, pad = 0) {
    const dx = x - s.x, dz = z - s.z;
    if (s.t) return dx * dx + dz * dz > (s.r + pad) * (s.r + pad) ? -Infinity : s.h;
    const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
    if (Math.abs(lx) > s.hw + pad || Math.abs(lz) > s.hd + pad) return -Infinity;
    return s.flat !== undefined ? s.flat : s.eave + s.rh * roofShape(Math.min(1, Math.abs(s.axis ? lx : lz) / s.span));
  }
  const inGate = (x, z) => avenue(x, z) < 8;
  function wallTop(x, z, pad = 0) { const r = Math.hypot(x, z); return r > R.wallIn - pad && r < R.wallOut + pad ? R.wallH : -Infinity; }
  function topAt(x, z, y = 1e9) { let h = Math.max(groundAt(x, z), wallTop(x, z)); for (const s of near(x, z)) { if (s.open && y < s.eave - .6) continue; const t = topOf(s, x, z); if (t > h) h = t; } return h; }
  function ray(ox, oy, oz, dx, dy, dz, max) {
    let prev = 0;
    for (let d = .35; d <= max; d += d < 9 ? .45 : 1) {
      const y = oy + dy * d; if (y > 62 && dy > 0) return -1;
      if (y < topAt(ox + dx * d, oz + dz * d, y)) { let a = prev, b = d; for (let i = 0; i < 6; i++) { const m = (a + b) / 2, yy = oy + dy * m; if (yy < topAt(ox + dx * m, oz + dz * m, yy)) b = m; else a = m; } return a; }
      prev = d;
    }
    return -1;
  }

  /* ---------- Pose des modules ---------- */
  function put(k, x, z, a = 0, s = 1, y = 0, solid = true) {
    const m = mods[k], c = Math.cos(a), n = Math.sin(a), e = { x, y, z, a, s, m: new THREE.Matrix4().makeRotationY(a).scale(V3(s, s, s).divideScalar(256)).setPosition(x, y, z), r: Math.hypot(m.b[3] - m.b[0], m.b[4] - m.b[1], m.b[5] - m.b[2]) * .5 * s, h: (m.b[4] + m.b[1]) * .5 * s + y };
    (inst[k] = inst[k] || { list: [], near: null }).list.push(e);
    if (solid) for (const q of m.s) {
      const wx = x + (q.x * c + q.z * n) * s, wz = z + (-q.x * n + q.z * c) * s, o = { x: wx, z: wz, c, s: n, kind: k };
      if (q.r !== undefined) Object.assign(o, { t: 1, r: q.r * s, h: q.h * s + y }); else Object.assign(o, { t: 0, hw: q.hw * s, hd: q.hd * s });
      if (q.flat !== undefined) o.flat = q.flat * s + y; else if (q.eave !== undefined) Object.assign(o, { eave: q.eave * s, rh: q.rh * s, span: q.span * s, axis: q.axis, open: q.open });
      addSolid(o);
    }
    return e;
  }
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

  function layout() {
    const rnd = rng(7719), clear = [];
    for (const p of places) { clear.push([p.x, p.z, ARENA]); clear.push([...at(p.a, 88), 12]); }
    for (const k of [1, 4]) clear.push([...at(mid(k), 63), 13]);
    for (let k = 0; k < GATES; k++) clear.push([...at(mid(k), 139), 12]);
    put('beffroi', 0, 0, .31); addSolid({ t: 1, x: 0, z: 0, r: 4.2, h: 50 });
    for (const [r, f] of [[42, -1], [57, -1], [69, 1], [85, 1], [115, -1], [133, -1], [146, 1]]) {
      let a = rnd(); const end = a + TAU; let last = -1;
      while (a < end) {
        let v; do v = Math.floor(rnd() * 8); while (v === last); last = v; const ruin = rnd() < .17, key = ruin ? 'ruine' + (v & 1) : 'maison' + v, w = mods[key].z[0] * 2 + .25, da = w / (r - 4.8);
        if (a + da > end) break; const m = a + da / 2, [x, z] = at(m, r), e = [a, a + da].map(q => avenue(...at(q, r)));
        if (Math.min(...e, avenue(x, z)) < AV + 1.2) { a += .7 / r; continue; }
        if (clear.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + w * .42)) { a += 1 / r; continue; }
        put(key, x, z, Math.PI / 2 - m + (f < 0 ? Math.PI : 0) + (rnd() - .5) * .07); a += da + (rnd() < .2 ? 2.6 + rnd() * 2.6 : .05) / r;
      }
    }
    /* Trois grandes places */
    { const p = places[0], [x, z] = at(p.a, 88); put('collegiale', x, z, face(x, z, 0, 0)); for (let i = 0; i < 9; i++) { const a = p.a + Math.PI + (i - 4) * .36, q = 21 + rnd() * 4, X = p.x + Math.cos(a) * q, Z = p.z + Math.sin(a) * q; put('tombe' + (i % 3), X, Z, rnd() * .5 + a); } for (const s of [-1, 1]) { const X = p.x + Math.cos(p.a + s * 1.35) * 20, Z = p.z + Math.sin(p.a + s * 1.35) * 20; put('gisant', X, Z, face(X, Z, p.x, p.z)); } }
    { const p = places[1], [x, z] = at(p.a, 86); put('fonderie', x, z, face(x, z, 0, 0)); for (let i = 0; i < 7; i++) { const a = p.a + Math.PI + (i - 3) * .5, q = 23, X = p.x + Math.cos(a) * q, Z = p.z + Math.sin(a) * q; put(['debris0', 'caisse', 'charrette', 'debris1', 'tonneau', 'debris0', 'caisse'][i], X, Z, rnd() * 6); } }
    { const p = places[2]; put('arbre2', ...at(p.a, 84), 1, 1.35); put('gisant', ...at(p.a, 77), face(...at(p.a, 77), 0, 0)); for (let i = 0; i < 46; i++) { const a = rnd() * TAU, q = 12 + Math.sqrt(rnd()) * 15, X = p.x + Math.cos(a) * q, Z = p.z + Math.sin(a) * q; if (avenue(X, Z) < 11 || Math.hypot(X, Z) < 46 || solids.some(s => Math.hypot(s.x - X, s.z - Z) < s.rad + 1.6)) continue; put('tombe' + Math.floor(rnd() * 3), X, Z, Math.round(rnd() * 2) * .1 + p.a, .95 + rnd() * .25); } for (let i = 0; i < 4; i++) { const a = p.a + (i - 1.5) * 1.1 + Math.PI, X = p.x + Math.cos(a) * 24, Z = p.z + Math.sin(a) * 24; if (Math.hypot(X, Z) > 46 && avenue(X, Z) > 11) put('arbre' + (i & 1), X, Z, rnd() * 6, .8 + rnd() * .3); } }
    put('halle', ...at(mid(1), 63), -mid(1)); { const [x, z] = at(mid(4), 63); put('arbre2', x, z, 2, 1.15); for (let i = 0; i < 5; i++) { const a = i * 1.25; put(['debris1', 'tombe2', 'charrette', 'debris0', 'tombe2'][i], x + Math.cos(a) * 8, z + Math.sin(a) * 8, a * 2); } }
    /* Remparts, portes, ponts */
    for (let k = 0; k < GATES; k++) {
      const g = gateAngle(k), [x, z] = at(g, 169); put('porte', x, z, Math.PI / 2 - g); const [bx, bz] = at(g, 100); put('pont', bx, bz, Math.PI / 2 - g);
      const n = 15, a0 = g + 17.5 / 169, a1 = g + TAU / GATES - 17.5 / 169; for (let i = 0; i < n; i++) { const a = a0 + (i + .5) * (a1 - a0) / n, [X, Z] = at(a, 169); put(rnd() < .2 ? 'rempart1' : 'rempart0', X, Z, Math.PI / 2 - a + (rnd() < .5 ? Math.PI : 0), 1.0); }
      for (let i = 0; i < 5; i++) { const s = (i - 2) * 3.6, [ux, uz] = axes[k]; put('debris' + (i & 1), x - ux * (2 + rnd() * 2) - uz * s, z - uz * 2 + ux * s, rnd() * 6, 1.5 + rnd() * .7); }
    }
    /* Mobilier des rues */
    const free = (x, z, m) => !solids.some(s => Math.hypot(s.x - x, s.z - z) < s.rad + m) && !places.some(p => Math.hypot(p.x - x, p.z - z) < 20);
    for (let k = 0; k < GATES; k++) { const [ux, uz] = axes[k]; for (const r of [40, 52, 74, 90, 110, 128, 150]) for (const s of [-1, 1]) { const o = 7.6, x = ux * r - uz * s * o, z = uz * r + ux * s * o, q = rnd(); if (q < .36) { put('reverbere', x, z, face(x, z, ux * r, uz * r) - Math.PI / 2, 1, 0, false); addSolid({ t: 1, x, z, r: .22, h: 3.3 }); if (rnd() < .55) lamps.push([x + (ux * r - x) * .095, 3.0, z + (uz * r - z) * .095]); } else if (q < .8) put(pick(rnd, ['debris0', 'debris1', 'charrette', 'caisse', 'tonneau', 'tonneau']), x, z, rnd() * 6, .9 + rnd() * .3); else if (q < .9 && r > 60) put('arbre1', x, z, rnd() * 6, .7 + rnd() * .3); } }
    for (let i = 0; i < 70; i++) { const a = rnd() * TAU, r = pick(rnd, [50, 63, 77, 91, 109, 124, 139, 154]), [x, z] = at(a, r + rnd() * 3 - 1.5); if (avenue(x, z) > 8 && free(x, z, 1.4)) put(pick(rnd, ['debris0', 'debris1', 'tonneau', 'caisse', 'charrette', 'arbre1', 'tombe1']), x, z, rnd() * 6, .8 + rnd() * .35); }
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + .1, [x, z] = at(a, i % 2 ? 108.6 : 91.6); if (avenue(x, z) > 13 && free(x, z, 1)) put(i % 3 ? 'reverbere' : 'arbre1', x, z, rnd() * 6, i % 3 ? 1 : .8, 0, false); }
    /* Braseros : départ, entrée de chaque place, pied du beffroi */
    const fire = (x, z, name) => { put('brasero', x, z, rnd() * 6, 1.25); braziers.push({ x, y: 1.5, z, name, lit: false }); };
    const [ux, uz] = axes[0]; fire(ux * 146 - uz * 3.2, uz * 146 + ux * 3.2, 'Porte du Levant'); fire(...at(gateAngle(0) + .16, 21), 'Parvis du beffroi');
    for (const p of places) { const q = at(p.a, 41.5); fire(...at(p.a + .17, 37.5), p.name); }
  }

  /* ---------- Sol, quais, eau ---------- */
  function terrain() {
    const pos = [], dat = [], idx = [], rings = [0, 6, 12, 18, 24, 30, 36, 42, 48, 54, 60, 66, 72, 78, 84, 90, 94], rings2 = [106, 112, 120, 128, 136, 144, 152, 160, 166, 178, 200, 260, 420], S = 120;
    const ring = (list) => { const base = pos.length / 3; for (const r of list) for (let i = 0; i <= S; i++) { const a = i / S * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r, av = avenue(x, z); let ao = 1; for (const s of near(x, z)) { const d = Math.hypot(s.x - x, s.z - z) - s.rad * .75; ao = Math.min(ao, .62 + .38 * clamp(d / 3, 0, 1)); } const ar = places.some(p => Math.hypot(p.x - x, p.z - z) < 24) || r < 30; pos.push(x, r > 180 ? -(r - 180) * .05 : 0, z); dat.push(clamp(1.3 - av / 9, 0, 1) * 255 * (r < 180 ? 1 : 0), ao * 255, 0, ar && r < 30 ? 255 : 0); } for (let j = 0; j < list.length - 1; j++) for (let i = 0; i < S; i++) { const a = base + j * (S + 1) + i, b = a + S + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } };
    ring(rings); ring(rings2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('dat', new THREE.BufferAttribute(new Uint8Array(dat), 4)); g.setIndex(idx);
    /* dat.x sert de « route » dans le nuanceur du sol : on le passe dans vD.x via le canal y */
    const d = g.attributes.dat.array; for (let i = 0; i < d.length; i += 4) { const road = d[i], ao = d[i + 1], sq = d[i + 3]; d[i] = 6; d[i + 1] = road; d[i + 2] = 128 + (ao / 255) * 127; d[i + 3] = sq; }
    const ground = new THREE.Mesh(g, Matter.make('GROUND')); ground.receiveShadow = true; ground.frustumCulled = false; group.add(ground);
    /* murs de quai */
    const P = [], N = [], UW = [], DT = [], I = []; for (const [r, s] of [[R.canalIn, 1], [R.canalOut, -1]]) for (let i = 0; i < 180; i++) { const a = i / 180 * TAU, b = (i + 1) / 180 * TAU, m = (a + b) / 2; if (avenue(...at(m, r)) < 8.6) continue; const o = P.length / 3; for (const [q, y, e, v] of [[a, -2.6, 0, .25], [b, -2.6, 0, .25], [b, .18, 0, 1], [a, .18, 0, 1], [a, .18, -.7, 1], [b, .18, -.7, 1], [b, -.02, -.7, .8], [a, -.02, -.7, .8]]) { const R2 = r + e * s, top = e !== 0; P.push(Math.cos(q) * R2, y, Math.sin(q) * R2); N.push(Math.cos(q) * s * (top ? 0 : 1), 0, Math.sin(q) * s * (top ? 0 : 1)); UW.push(q * r * 256 % 32000, (top ? R2 : y) * 256); DT.push(0, v * 255, 150, 0); } const f = s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; I.push(...f.map(k => o + k)); const o2 = P.length / 3; for (const [q, e] of [[a, 0], [b, 0], [b, -.7], [a, -.7]]) { const R2 = r + e * s; P.push(Math.cos(q) * R2, .18, Math.sin(q) * R2); N.push(0, 1, 0); UW.push(q * r * 256 % 32000, e * 256); DT.push(0, 255, 170, 0); } I.push(...(s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).map(k => o2 + k)); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); q.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); q.setAttribute('uw', new THREE.BufferAttribute(new Float32Array(UW), 2)); q.setAttribute('dat', new THREE.BufferAttribute(new Uint8Array(DT), 4)); q.setIndex(I); const qm = Matter.make('CITY', { double: true }); const quay = new THREE.Mesh(q, qm); quay.receiveShadow = true; group.add(quay);
    const w = new THREE.RingGeometry(R.canalIn - .5, R.canalOut + .5, 140, 1).rotateX(-Math.PI / 2); w.setAttribute('dat', new THREE.BufferAttribute(new Uint8Array(w.attributes.position.count * 4).map((_, i) => [8, 255, 128, 0][i % 4]), 4)); water = new THREE.Mesh(w, Matter.make('WATER', { env: 1.3 })); water.position.y = WATER; water.receiveShadow = true; group.add(water);
  }

  function build(scene) {
    const f = Files.open('city.bin'), h = f.head; let p = f.at; const B = h.len.map(l => { const q = [p, l]; p += l; return q; }), n = h.n;
    const cut = (T, i) => new T(f.buf.slice(B[i][0], B[i][0] + B[i][1]));
    const at_ = { position: new THREE.BufferAttribute(cut(Int16Array, 0), 4), normal: new THREE.BufferAttribute(cut(Int8Array, 1), 4, true), uw: new THREE.BufferAttribute(cut(Int16Array, 2), 2), dat: new THREE.BufferAttribute(cut(Uint8Array, 3), 4) }, idx = new THREE.BufferAttribute(cut(Uint32Array, 4), 1);
    Files.drop('city.bin'); for (const m of h.m) mods[m.k] = m; group = new THREE.Group(); scene.add(group); mat = Matter.make('CITY');
    layout(); terrain();
    for (const k in inst) {
      const L = inst[k], mk = (key) => { const m = mods[key], g = new THREE.BufferGeometry(); for (const a in at_) g.setAttribute(a, at_[a]); g.setIndex(idx); g.setDrawRange(m.i, m.c); const o = new THREE.InstancedMesh(g, mat, L.list.length); o.frustumCulled = false; o.receiveShadow = true; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(o); return o; };
      L.near = mk(k); const far = mods[k + '_']; L.far = far ? mk(k + '_') : null;
      const sh = L.sh = mk(far ? k + '_' : k); sh.castShadow = true; sh.receiveShadow = false; sh.userData.n = 0; sh.onBeforeShadow = () => { sh.count = sh.userData.n; }; sh.onAfterShadow = () => { sh.count = 0; }; sh.count = 0;
      L.small = L.list[0].r < 4;
    }
  }
  const fr = new THREE.Frustum(), pm = new THREE.Matrix4(), sph = new THREE.Sphere();
  function update(cam, dt, force) {
    lodT -= dt; if (lodT > 0 && !force) return; lodT = .12; const q = View.q; pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm); const c = cam.position, D = [26, 40, 56][View.level];
    for (const k in inst) {
      const L = inst[k]; let a = 0, b = 0, s = 0; const A = L.near.instanceMatrix.array, F = L.far && L.far.instanceMatrix.array, S = L.sh.instanceMatrix.array;
      for (const e of L.list) {
        const d = Math.hypot(e.x - c.x, e.z - c.z) - e.r * .5; if (d > (L.small ? 78 : q.far)) continue;
        if (d < 58 && !(L.small && d > 34)) { e.m.toArray(S, s * 16); s++; }
        sph.center.set(e.x, e.h, e.z); sph.radius = e.r * 1.05 + 2; if (!fr.intersectsSphere(sph)) continue;
        if (F && d > D) { e.m.toArray(F, b * 16); b++; } else { e.m.toArray(A, a * 16); a++; }
      }
      const set = (o, n) => { if (!o) return; o.visible = n > 0; if (o !== L.sh) o.count = n; else o.userData.n = n; if (n) { o.instanceMatrix.clearUpdateRanges && o.instanceMatrix.clearUpdateRanges(); o.instanceMatrix.needsUpdate = true; } };
      set(L.near, a); set(L.far, b); set(L.sh, s);
    }
  }
  return { R, GATES, axes, gateAngle, mid, at, places, ARENA, AV, WATER, solids, near, avenue, groundAt, topOf, wallTop, topAt, ray, inGate, build, update, braziers, lamps, mods, get group() { return group; } };
})();
