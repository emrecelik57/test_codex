/* Personnages : maillage sculpté, 21 os, animations issues de capture de mouvement. */
const Actors = (() => {
  const clips = {}, models = {}; let par; const NB = 21;
  const J = ['hip', 'abdomen', 'chest', 'neck', 'head', 'rCollar', 'rShldr', 'rForeArm', 'rHand', 'lCollar', 'lShldr', 'lForeArm', 'lHand', 'rButtock', 'rThigh', 'rShin', 'rFoot', 'lButtock', 'lThigh', 'lShin', 'lFoot'];
  const B = {};
  function loadClips() {
    const f = Files.open('anim.bin'), all = new Int16Array(f.buf.slice(f.at));
    for (const c of f.head.c) clips[c.k] = { n: c.n, loop: c.l, v: c.v, q: all.subarray(c.o, c.o + c.n * NB * 4), p: all.subarray(c.o + c.n * NB * 4, c.o + c.n * (NB * 4 + 3)) };
  }
  function loadModel(name) {
    const f = Files.open(name + '.bin'), h = f.head; let p = f.at; const cut = (T, l) => { const a = new T(f.buf.slice(p, p + l)); p += l; return a; };
    const g = new THREE.BufferGeometry(), A = (k, a, n, nm) => g.setAttribute(k, new THREE.BufferAttribute(a, n, nm));
    A('position', cut(Uint16Array, h.len[0]), 4); A('normal', cut(Int8Array, h.len[1]), 4, true); A('dat', cut(Uint8Array, h.len[2]), 4); A('skinIndex', cut(Uint8Array, h.len[3]), 4); A('skinWeight', cut(Uint8Array, h.len[4]), 4, true); g.setIndex(new THREE.BufferAttribute(cut(h.i32 ? Uint32Array : Uint16Array, h.len[5]), 1)); g.setDrawRange(0, h.i);
    par = h.par; Files.drop(name + '.bin'); return models[name] = { g, sk: h.sk, lo: h.lo, s: h.s, bind: new THREE.Matrix4().makeScale(h.s, h.s, h.s).setPosition(...h.lo) };
  }
  J.length && ['hip', 'abdomen', 'chest', 'neck', 'head'].forEach((n, i) => B[n] = i);

  class Actor {
    constructor(name, scene, scale = 1, tile = 1) {
      const m = this.m = models[name]; this.scale = scale; this.root = new THREE.Group(); this.root.scale.setScalar(scale); this.body = new THREE.Group(); this.root.add(this.body); scene.add(this.root);
      this.bones = m.sk.map((p, i) => { const b = new THREE.Bone(), q = par[i] < 0 ? null : m.sk[par[i]]; b.position.set(...(q ? p.map((v, k) => v - q[k]) : [0, 0, 0])); return b; });
      this.bones.forEach((b, i) => par[i] < 0 ? this.body.add(b) : this.bones[par[i]].add(b));
      const inv = m.sk.map(p => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
      this.mat = Matter.make('TRI', { tile }); this.u = this.mat.userData.u; this.u.uDq.value.set(...m.lo, m.s);
      const mesh = this.mesh = new THREE.SkinnedMesh(m.g, this.mat); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; mesh.bind(new THREE.Skeleton(this.bones, inv), m.bind); scene.add(mesh);
      this.q = [...Array(NB)].map(() => new THREE.Quaternion()); this.p = V3(); this.add = {}; this.lay = []; this.cur = null; this.hipY = m.sk[0][1]; this.feetK = 1; this.visible = true;
    }
    /* Lance une animation ; renvoie la piste. */
    play(k, { fade = .16, rate = 1, from = 0, to = 0, hold = true, again = false } = {}) {
      if (!again && this.cur && this.cur.k === k && this.cur.c.loop) { this.cur.rate = rate; return this.cur; }
      const c = clips[k], t = { k, c, t: from, rate, w: 0, fade: 1 / Math.max(.001, fade), to: to || c.n - 1, done: false, hold, prev: from }; this.lay.push(t); if (this.lay.length > 4) this.lay.shift(); this.cur = t; if (this.lay.length === 1) t.w = 1; return t;
    }
    get frame() { return this.cur ? this.cur.t : 0; }
    crossed(f) { const c = this.cur; return c && c.prev < f && c.t >= f; }
    step(dt) {
      for (const l of this.lay) { l.prev = l.t; l.t += dt * 30 * l.rate; if (l.c.loop) { if (l.t >= l.c.n) { l.t %= l.c.n; l.prev = l.t - 1e-3; } } else if (l.t >= l.to) { l.t = l.to; l.done = true; } l.w = Math.min(1, l.w + dt * l.fade); }
      while (this.lay.length > 1 && this.lay[1].w >= 1) this.lay.shift();
    }
    pose() {
      const K = 1 / 32767; let first = true;
      for (const l of this.lay) {
        const c = l.c, f0 = Math.floor(l.t), f1 = c.loop ? (f0 + 1) % c.n : Math.min(c.n - 1, f0 + 1), a = l.t - f0, w = first ? 1 : l.w * l.w * (3 - 2 * l.w);
        for (let b = 0; b < NB; b++) {
          const i = (f0 * NB + b) * 4, j = (f1 * NB + b) * 4, Q = c.q; let x = Q[i], y = Q[i + 1], z = Q[i + 2], q = Q[i + 3], X = Q[j], Y = Q[j + 1], Z = Q[j + 2], W = Q[j + 3]; if (x * X + y * Y + z * Z + q * W < 0) { X = -X; Y = -Y; Z = -Z; W = -W; }
          x = (x + (X - x) * a) * K; y = (y + (Y - y) * a) * K; z = (z + (Z - z) * a) * K; q = (q + (W - q) * a) * K; const o = this.q[b];
          if (first) o.set(x, y, z, q); else { const s = o.x * x + o.y * y + o.z * z + o.w * q < 0 ? -1 : 1; o.set(o.x + (x * s - o.x) * w, o.y + (y * s - o.y) * w, o.z + (z * s - o.z) * w, o.w + (q * s - o.w) * w); }
          o.normalize();
        }
        const pi = f0 * 3, pj = f1 * 3, P = c.p, e = 1 / 4096, px = lerp(P[pi], P[pj], a) * e, py = lerp(P[pi + 1], P[pj + 1], a) * e, pz = lerp(P[pi + 2], P[pj + 2], a) * e; if (first) this.p.set(px, py, pz); else { this.p.x = lerp(this.p.x, px, w); this.p.y = lerp(this.p.y, py, w); this.p.z = lerp(this.p.z, pz, w); } first = false;
      }
      for (let b = 0; b < NB; b++) this.bones[b].quaternion.copy(this.q[b]);
      for (const k in this.add) { const e = this.add[k]; if (Math.abs(e.x) + Math.abs(e.y) + Math.abs(e.z) < 1e-4) continue; eu.set(e.x, e.y, e.z, 'YXZ'); tq.setFromEuler(eu); this.bones[k].quaternion.multiply(tq); }
      this.bones[0].position.set(this.useRoot ? 0 : this.p.x, this.p.y, this.useRoot ? 0 : this.p.z);
    }
    /* Déplacement propre à l'animation entre deux images (repère local). */
    motion(out) { const l = this.cur, P = l.c.p, g = (t, k) => { const f = Math.floor(t), h = Math.min(l.c.n - 1, f + 1); return lerp(P[f * 3 + k], P[h * 3 + k], t - f) / 4096; }; return out.set(g(l.t, 0) - g(l.prev, 0), 0, g(l.t, 2) - g(l.prev, 2)).multiplyScalar(this.scale); }
    bone(i, out, x = 0, y = 0, z = 0) { return out.set(x, y, z).applyMatrix4(this.bones[i].matrixWorld); }
    sync() { this.root.updateMatrixWorld(true); }
    show(v) { if (this.visible === v) return; this.visible = v; this.mesh.visible = v; }
    dispose(scene) { scene.remove(this.root, this.mesh); this.mesh.skeleton.dispose(); this.mat.dispose(); }
  }
  const eu = new THREE.Euler(), tq = new THREE.Quaternion();
  const JB = { hip: 0, abdomen: 1, chest: 2, neck: 3, head: 4 };
  return { Actor, loadClips, loadModel, clips, models, J: JB, get order() { return par; } };
})();
