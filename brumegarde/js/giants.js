/* Les Mornes : géants de pierre et de mousse sortis de la brume.
   Chacun porte des cœurs d'ambre ; quand le dernier se brise, il retourne à la terre. */
const Giants = (() => {
  let scene, heartMat, heartHot;
  const list = [], rocks = [], A = V3(), B = V3(), D = V3();
  const TYPES = {
    marcheur: { name: 'Marcheur', H: 17, speed: 4.6, hearts: 1, hp: 2, legs: 2, stone: '#8d95a3', moss: '#d8b04e', siege: 4, score: 300 },
    souche: { name: 'Porte-souche', H: 23, speed: 3.9, hearts: 3, hp: 2, legs: 2, stone: '#7a6a72', moss: '#7fa055', siege: 6, score: 700, throws: true },
    belier: { name: 'Bélier', H: 11, speed: 8, hearts: 1, hp: 3, legs: 4, stone: '#b57f68', moss: '#e8c98a', siege: 4, score: 400, charges: true },
    mont: { name: 'Le Vieux Mont', H: 34, speed: 3, hearts: 5, hp: 4, legs: 4, stone: '#66708c', moss: '#8fb08a', siege: 9, score: 3000, throws: true, boss: true }
  };
  const init = sc => { scene = sc; heartMat = new THREE.MeshBasicMaterial({ color: '#ff9c2a', fog: false }); heartHot = new THREE.MeshBasicMaterial({ color: '#fff4d0', fog: false }); };

  class Giant {
    constructor(type, gate, offset = 0) {
      const T = this.T = TYPES[type]; this.type = type; this.H = T.H; this.gate = gate; this.seed = Math.random() * 99;
      this.root = new THREE.Group(); this.mat = new THREE.MeshLambertMaterial({ vertexColors: true }); this.eyeMat = new THREE.MeshBasicMaterial({ color: '#c8fff4' });
      this.parts = []; this.hearts = []; this.slots = []; this.feet = [];
      T.legs === 2 ? this.biped() : this.quad();
      const order = this.slots.sort(() => Math.random() - .5);
      if (T.boss) order.sort((a, b) => a.k - b.k);
      for (let i = 0; i < T.hearts; i++) this.addHeart(order[i % order.length]);
      const a = World.gateAngle(gate), r = 206 + offset; this.root.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      this.yaw = Math.atan2(-Math.cos(a), -Math.sin(a)); this.root.rotation.y = this.yaw;
      this.state = 'march'; this.t = 0; this.phase = Math.random() * 6; this.alive = true; this.flash = 0; this.stagger = 0; this.cool = 2; this.agg = 0; this.rest = 0; this.v = 0; this.rise = 1;
      scene.add(this.root); this.root.updateMatrixWorld(true);
    }
    group(p, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }
    rocks(g, defs, extra) {                       // defs : [x,y,z, rx,ry,rz] en mètres
      const b = new Batch(); b.ground = false; const s = col(this.T.stone), m = col(this.T.moss);
      defs.forEach((d, i) => { addRock(b, ...d, this.seed + i * 3.1, tint(s, .9 + ((i * 37) % 10) / 45), m, .17); this.parts.push({ obj: g, c: V3(d[0], d[1], d[2]), r: (d[3] + d[4] + d[5]) / 3 * .96, w: V3() }); });
      extra && extra(b); const o = new THREE.Mesh(b.geometry(), this.mat); o.castShadow = o.receiveShadow = true; g.add(o);
    }
    eye(g, x, y, z, r) { const e = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), this.eyeMat); e.position.set(x, y, z); e.scale.z = .5; g.add(e); }
    biped() {
      const H = this.H, u = H / 17, big = this.type === 'souche', body = this.body = this.group(this.root, 0, H * .42, 0);
      this.rocks(body, [[0, .2 * u, 0, 2.3 * u, 1.5 * u, 1.9 * u], [0, 2.9 * u, .1 * u, (big ? 3.5 : 2.9) * u, 2.6 * u, 2.3 * u], [0, 5.3 * u, -.3 * u, (big ? 3.7 : 3.2) * u, 1.9 * u, 2.1 * u], [-3.2 * u, 5.5 * u, 0, 1.5 * u, 1.3 * u, 1.5 * u], [3.2 * u, 5.5 * u, 0, 1.5 * u, 1.3 * u, 1.5 * u]], b => {
        if (big) {                                // souche et rejets sur les épaules
          b.lathe(0, -1.2 * u, [[1.7 * u, 5.4 * u], [1.1 * u, 7.5 * u], [1.25 * u, 9 * u], [0, 8.8 * u]], 9, [col('#6b4a46'), col('#6b4a46'), col('#d9b98a')]);
          for (const [x, y, z, r] of [[1.4, 9.6, -1.6, 1.1], [-1.5, 9, -.6, .9], [.1, 10.6, -1.3, 1.2]]) addRock(b, x * u, y * u, z * u, r * u, r * .8 * u, r * u, x * 9, col('#7f9f4c'), col('#b4c863'), .15);
        } else for (let i = 0; i < 3; i++) { const x = (i - 1) * 1.7 * u; b.lathe(x, -.6 * u, [[.16 * u, 6.6 * u], [.05 * u, 8.4 * u]], 5, col('#f3ece0')); addRock(b, x, 8.6 * u, -.6 * u, .55 * u, .75 * u, .55 * u, i, col('#e2a83e'), col('#f4cf6a'), .2); }
      });
      const head = this.head = this.group(body, 0, 7.1 * u, .9 * u);
      this.rocks(head, [[0, .9 * u, 0, 1.25 * u, 1.5 * u, 1.2 * u], [0, 2.3 * u, -.1 * u, 1.6 * u, .55 * u, 1.45 * u]]);
      for (const s of [-1, 1]) this.eye(head, s * .5 * u, 1.05 * u, 1.12 * u, .27 * u);
      this.arms = [-1, 1].map(s => { const a = this.group(body, s * 3.7 * u, 5.3 * u, 0), f = this.group(a, 0, -3.8 * u, 0); this.rocks(a, [[0, -1.7 * u, 0, 1 * u, 2.1 * u, 1 * u]]); this.rocks(f, [[0, -1.6 * u, 0, 1.15 * u, 2 * u, 1.15 * u], [0, -4 * u, .2 * u, 1.55 * u, 1.5 * u, 1.55 * u]]); f.userData.hand = V3(0, -4 * u, 0); return { a, f, s }; });
      this.legs = [-1, 1].map(s => { const l = this.group(this.root, s * 1.55 * u, H * .42, 0), k = this.group(l, 0, -3.5 * u, 0); this.rocks(l, [[0, -1.5 * u, 0, 1.25 * u, 2 * u, 1.3 * u]]); this.rocks(k, [[0, -1.4 * u, 0, 1.15 * u, 1.8 * u, 1.15 * u], [0, -2.95 * u, .45 * u, 1.45 * u, .7 * u, 1.9 * u]]); return { l, k, s }; });
      this.slots.push({ g: body, p: [0, 3.4 * u, -2.5 * u], k: 0 }, { g: body, p: [0, 3.6 * u, 2.5 * u], k: 1 }, { g: body, p: [3.4 * u, 7 * u, 0], k: 2 }, { g: body, p: [-3.4 * u, 7 * u, 0], k: 3 });
      if (big) this.slots.push({ g: this.legs[0].k, p: [-1.4 * u, -.4 * u, 0], k: 4 }, { g: this.legs[1].k, p: [1.4 * u, -.4 * u, 0], k: 5 });
      this.hr = .85 * Math.sqrt(u); this.girth = 3.6 * u;
    }
    quad() {
      const H = this.H, u = H / 11, boss = this.T.boss, body = this.body = this.group(this.root, 0, H * .5, 0);
      this.rocks(body, [[0, .4 * u, 2.9 * u, 2.9 * u, 2.7 * u, 2.6 * u], [0, .9 * u, 0, 3.1 * u, 2.9 * u, 3 * u], [0, .4 * u, -3 * u, 2.7 * u, 2.5 * u, 2.6 * u]], b => {
        if (boss) {                               // un hameau et son moulin, emportés jadis
          const y = 3.5 * u, w = col('#f0e2c6'), d = col('#4b3445');
          b.lathe(0, -.4 * u, [[1.15 * u, y - .6 * u], [.85 * u, y + 1.7 * u]], 10, w); b.lathe(0, -.4 * u, [[1.15 * u, y + 1.6 * u], [0, y + 2.9 * u]], 10, col('#8c4e63'));
          for (let i = 0; i < 4; i++) { const q = i / 4 * TAU + .4, c = Math.cos(q), s = Math.sin(q), P = (a, e) => [(c * a - s * e) * u, y + 1.5 * u + (s * a + c * e) * u, .75 * u]; b.quad(P(0, -.12), P(2, -.28), P(2, .28), P(0, .12), d); b.quad(P(0, .12), P(2, .28), P(2, -.28), P(0, -.12), d); }
          for (const [x, z, k] of [[-1.4, 2.5, 1], [1.5, 2.2, .8], [1.4, -2.6, 1.1], [-1.5, -2.7, .9]]) { b.lathe(x * u, z * u, [[.14 * u, 2.2 * u], [.07 * u, 4 * u]], 5, d); b.lathe(x * u, z * u, [[.8 * k * u, 3.2 * u], [0, 5 * k * u]], 7, col('#4f8f6a')); }
        } else for (let i = 0; i < 6; i++) addRock(b, Math.sin(i * 2.4) * .8 * u, 3.5 * u, (i - 2.5) * 1.1 * u, .5 * u, (.9 + (i % 2) * .5) * u, .5 * u, i, tint(col(this.T.stone), 1.15), col(this.T.moss), .25);
      });
      const head = this.head = this.group(body, 0, .5 * u, 5 * u);
      this.rocks(head, [[0, 0, .6 * u, 1.55 * u, 1.45 * u, 1.9 * u], ...(boss ? [[0, -.6 * u, 2.1 * u, 1.1 * u, .8 * u, 1.1 * u]] : [[-1.7 * u, .9 * u, .4 * u, .95 * u, .95 * u, .8 * u], [1.7 * u, .9 * u, .4 * u, .95 * u, .95 * u, .8 * u], [0, 1.2 * u, 1.6 * u, 1.4 * u, .55 * u, .9 * u]])]);
      for (const s of [-1, 1]) this.eye(head, s * .75 * u, .25 * u, 2.15 * u, .24 * u);
      this.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, z]) => { const l = this.group(this.root, s * 2.1 * u, H * .45, z * 2.9 * u), k = this.group(l, 0, -2.5 * u, 0); this.rocks(l, [[0, -1 * u, 0, 1.05 * u, 1.7 * u, 1.15 * u]]); this.rocks(k, [[0, -1.2 * u, 0, .95 * u, 1.5 * u, 1 * u]]); return { l, k, s, z }; });
      this.slots.push({ g: body, p: [0, .7 * u, -5.5 * u], k: 0 });
      if (boss) this.slots.push({ g: body, p: [3 * u, .9 * u, 0], k: 1 }, { g: body, p: [-3 * u, .9 * u, 0], k: 2 }, { g: head, p: [0, 1.7 * u, .9 * u], k: 3 }, { g: body, p: [0, 3.3 * u, -2.4 * u], k: 4 });
      else this.slots.push({ g: body, p: [2.9 * u, 1.3 * u, 0], k: 1 }, { g: body, p: [-2.9 * u, 1.3 * u, 0], k: 2 });
      this.hr = boss ? 1.45 : .8; this.girth = 3.6 * u;
    }
    addHeart(slot) {
      const g = this.group(slot.g, ...slot.p), r = this.hr, m = new THREE.Mesh(new THREE.OctahedronGeometry(r, 0), heartMat); m.scale.set(.85, 1.25, .85); g.add(m);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: Fx.glow, color: '#ff8a2a', transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, fog: false })); halo.scale.setScalar(r * 6); g.add(halo);
      const b = new Batch(); b.ground = false; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; addRock(b, Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.35, 0, r * .42, r * .42, r * .42, i, tint(col(this.T.stone), .7), null, .25); }
      const ringM = new THREE.Mesh(b.geometry(), this.mat); const n = V3(...slot.p); if (Math.abs(n.y) < 6 * this.H / 17 || Math.abs(n.z) > Math.abs(n.x)) n.y = 0; ringM.quaternion.setFromUnitVectors(V3(0, 0, 1), n.normalize()); g.add(ringM);
      this.hearts.push({ giant: this, obj: g, mesh: m, halo, hp: this.T.hp, max: this.T.hp, alive: true, world: g.getWorldPosition(V3()), hot: 0 });
    }

    /* ---------- Comportement ---------- */
    update(dt, time) {
      const p = this.root.position; this.t += dt; this.flash = Math.max(0, this.flash - dt * 4);
      this.mat.emissive.setRGB(.5 * this.flash, .28 * this.flash, .1 * this.flash);
      if (this.state === 'dying') return this.die(dt);
      const H = this.H, r = Math.hypot(p.x, p.z), hx = Hero.pos.x - p.x, hz = Hero.pos.z - p.z, d = Math.hypot(hx, hz), hy = Hero.pos.y;
      const live = !Hero.dead && Game.state === 'play'; this.cool -= dt; this.rest -= dt; let speed = 0, tx = 0, tz = 0;
      const seat = this.T.boss ? 27 : 13 + H * .42;
      if (this.stagger > 0) { this.stagger -= dt; if (this.state !== 'march') this.state = 'march'; }
      else if (this.state === 'march') {
        const inside = d < 30 + H * .5 && hy < H * 1.5 && live;
        if (inside && this.rest <= 0 && this.agg <= 0) this.agg = 7; if (this.agg > 0) { this.agg -= dt; if (this.agg <= 0 || !inside) { this.agg = 0; this.rest = 5; } }
        if (this.cool <= 0 && live && this.choose(d, hx, hz, hy, r < seat + 4)) { }
        else if (r < seat + 4) { this.face(-p.x, -p.z, dt); if (this.cool <= 0 && Game.state === 'play') this.begin('siege', 1.1); }
        else {
          if (this.agg > 0 && r > 34) { tx = hx; tz = hz; speed = d > H * .45 ? 1.15 : 0; }
          else {
            const [ux, uz] = World.axes[this.gate], lat = Math.abs(p.x * uz - p.z * ux), ar = lat > 7 ? r : Math.max(r - 14, 0); tx = ux * ar - p.x; tz = uz * ar - p.z; if (lat > 7 && r < 42) { tx = -p.x; tz = -p.z; } speed = 1;
          }
          this.face(tx, tz, dt); speed *= this.T.speed * Game.pace;
        }
      } else speed = this.act(dt, d, hx, hz, hy, H);
      this.v = damp(this.v, speed, 4, dt);
      for (const o of list) if (o !== this && o.alive) { const ox = p.x - o.root.position.x, oz = p.z - o.root.position.z, q = Math.hypot(ox, oz) || 1, m = (this.girth + o.girth) * 1.05; if (q < m) { p.x += ox / q * (m - q) * dt * 1.5; p.z += oz / q * (m - q) * dt * 1.5; } }
      const px = p.x, pz = p.z; p.x += Math.sin(this.yaw) * this.v * dt; p.z += Math.cos(this.yaw) * this.v * dt; this.trample(px, pz, dt);
      this.root.rotation.y = this.yaw; this.pose(dt, time); this.root.updateMatrixWorld(true);
      for (const q of this.parts) { q.w.copy(q.c); q.obj.localToWorld(q.w); }
      for (const h of this.hearts) if (h.alive) { h.obj.getWorldPosition(h.world); h.hot = Math.max(0, h.hot - dt * 3); h.mesh.material = h.hot > .1 ? heartHot : heartMat; h.mesh.rotation.y += dt * 1.6; h.halo.scale.setScalar(this.hr * (5.2 + Math.sin(time * 4 + h.max) * .8 + h.hot * 6)); }
    }
    face(x, z, dt, k = 1) { const e = wrapAngle(Math.atan2(x, z) - this.yaw), m = (this.T.legs === 4 && !this.T.boss ? 1.5 : .95) * k * dt; this.yaw += clamp(e, -m, m); return Math.abs(e); }
    choose(d, hx, hz, hy, seated) {
      const H = this.H, e = Math.abs(wrapAngle(Math.atan2(hx, hz) - this.yaw));
      if (d < H * .6 && hy < H * .28) return this.begin('stomp', .85);
      if (this.T.legs === 2 && d < H * .72 && hy < H * 1.05 && e < 1.5) return this.begin('swipe', .7);
      if (seated) return false;                  // arrivé au Carillon, il ne pense plus qu'à lui
      if (this.T.charges && d > 14 && d < 62 && hy < 12 && e < .8) return this.begin('charge', .95);
      if (this.T.throws && d > H * .9 && d < 85 && e < 1.2 && Math.random() < .5) return this.begin('throw', 1.1);
      this.cool = .25; return false;
    }
    begin(s, wind) { this.side = wrapAngle(Math.atan2(Hero.pos.x - this.root.position.x, Hero.pos.z - this.root.position.z) - this.yaw) > 0 ? 1 : -1; this.state = s; this.t = 0; this.wind = wind; this.done = false; const v = vol(this.root.position); Sound.play('warn', v); if (s !== 'siege') this.eyeMat.color.set('#ff5a4a'); return true; }
    end(cool) { this.state = 'march'; this.cool = cool; this.eyeMat.color.set('#c8fff4'); }
    act(dt, d, hx, hz, hy, H) {
      const p = this.root.position, w = this.wind, t = this.t;
      if (this.state === 'stomp') {
        if (t < w) this.face(hx, hz, dt, .6);
        else if (!this.done) { this.done = true; const R = H * (this.T.boss ? 1.25 : .85); slam(p, R, this.T.boss ? 1 : .8); if (d < R && hy < World.groundAt(Hero.pos.x, Hero.pos.z) + 1.4) Hero.hurt(p, 17); }
        if (t > w + .8) this.end(1.5); return 0;
      }
      if (this.state === 'swipe') {
        if (t < w) { this.face(hx, hz, dt, 1.2); this.side = wrapAngle(Math.atan2(hx, hz) - this.yaw) > 0 ? 1 : -1; }
        else if (t < w + .45) { const a = this.arms[this.side > 0 ? 1 : 0]; a.f.localToWorld(A.copy(a.f.userData.hand)); B.copy(Hero.pos); B.y += 1; if (A.distanceTo(B) < H * .2 + .8 && !this.done && Hero.hurt(p, 20)) this.done = true; }
        if (t > w + .9) this.end(1.3); return 0;
      }
      if (this.state === 'charge') {
        if (t < w) { this.face(hx, hz, dt, 1.6); return 0; }
        if (t < w + 2) { this.face(hx, hz, dt, .22); if (d < 6.5 && hy < 9) Hero.hurt(p, 24); if (Math.random() < dt * 20) Fx.puff(p.x, 0, p.z, 2, 3, 3.5); const r = Math.hypot(p.x, p.z); if (r < 15 || (r > 160 && !World.inGate(p.x, p.z))) { this.stagger = 3; this.end(2); slam(p, 8, .6); } return 25; }
        this.end(3); return 0;
      }
      if (this.state === 'throw') {
        if (t < w) { this.face(hx, hz, dt, 1); if (t > .25 && !this.held) this.held = true; }
        else if (!this.done) {
          this.done = true; this.held = false; (this.arms ? this.arms[1].f : this.head).getWorldPosition(A); A.y += H * .12;
          const T = clamp(d / 34, .9, 2.1), m = new THREE.Mesh(new THREE.DodecahedronGeometry(this.T.boss ? 2.4 : 1.6, 0), this.mat.clone()); m.material.vertexColors = false; m.material.color.set(this.T.stone); m.castShadow = true; m.position.copy(A); scene.add(m);
          B.copy(Hero.pos).addScaledVector(Hero.vel, .35 * T); rocks.push({ m, v: V3((B.x - A.x) / T, (B.y - A.y) / T + 11 * T, (B.z - A.z) / T), t: 0, boss: this.T.boss }); Sound.play('swing');
        }
        if (t > w + .7) this.end(this.T.boss ? 2.2 : 4); return 0;
      }
      if (this.state === 'siege') {
        if (t >= w && !this.done) { this.done = true; Game.siege(this.T.siege); Fx.rubble(p.x * .45, H * .5, p.z * .45, 7, 8, .7, '#efe0c8'); Fx.puff(p.x * .45, H * .45, p.z * .45, 6, 3, 4); Hero.cam.shake = Math.max(Hero.cam.shake, vol(p) * .5); }
        if (t > w + .7) this.end(1.6); return 0;
      }
      return 0;
    }
    trample(px, pz, dt) {                         // un géant hors de l'avenue traverse les maisons
      const p = this.root.position, R = this.girth * .8, boost = this.state === 'charge';
      for (const [ox, oz] of [[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]]) for (const s of World.near(p.x + ox, p.z + oz)) {
        if (s.alive === undefined) { if (s.t) { const dx = p.x - s.x, dz = p.z - s.z, q = Math.hypot(dx, dz) || 1, m = s.r + R * .7; if (q < m) { p.x += dx / q * (m - q); p.z += dz / q * (m - q); } } continue; }
        if (!s.alive || World.topOf(s, p.x + ox, p.z + oz, .5) === -Infinity) continue;
        World.smash(s); const v = vol(p); Sound.play('crash', v); Hero.cam.shake = Math.max(Hero.cam.shake, v * .8); Fx.puff(s.x, 1, s.z, 22, 7, 8, '#dcc3ad', 5); Fx.rubble(s.x, 5, s.z, 20, 11, .9, '#c9b3a0'); if (!boost) this.v *= .35; Game.onHouse();
      }
      const r = Math.hypot(p.x, p.z), W = World.R; if (r > W.wallIn - R && r < W.wallOut + R && World.avenue(p.x, p.z) > World.AV - 2) { if (r < 169) { p.x *= (W.wallIn - R) / r; p.z *= (W.wallIn - R) / r; } else { p.x = px; p.z = pz; const [ux, uz] = World.axes[this.gate], k = p.x * ux + p.z * uz; p.x = lerp(p.x, ux * k, dt); p.z = lerp(p.z, uz * k, dt); } }
      if (r < 14) { p.x *= 14 / r; p.z *= 14 / r; }
    }
    pose(dt, time) {
      const H = this.H, st = this.state, two = this.T.legs === 2, stride = H * (two ? .3 : .42), K = (o, x, k = 9, z = 0, y = 0) => { o.rotation.x = damp(o.rotation.x, x, k, dt); o.rotation.z = damp(o.rotation.z, z, k, dt); o.rotation.y = damp(o.rotation.y, y, k, dt); };
      const old = this.phase, mv = clamp(this.v / this.T.speed, 0, 1.3); this.phase += this.v / stride * dt;
      const s = Math.sin(this.phase), c = Math.cos(this.phase), br = Math.sin(time * 1.5 + this.seed) * .02, w = this.wind, t = this.t, wk = w ? smooth(0, w * .8, t) : 0, hk = w ? smooth(w, w + .28, t) : 0;
      if (Math.floor(old / Math.PI + .5) !== Math.floor(this.phase / Math.PI + .5) && this.v > .6) { const p = this.root.position, v = vol(p) * (this.T.boss ? 1.4 : 1); Sound.play('step', v); Hero.cam.shake = Math.max(Hero.cam.shake, v * v * .42); const q = s > 0 ? 1 : -1; Fx.puff(p.x + Math.cos(this.yaw) * q * H * .1, .2, p.z - Math.sin(this.yaw) * q * H * .1, 4, H * .1, H * .13); }
      const sag = this.stagger > 0 ? 1 : 0;
      if (two) {
        this.body.position.y = damp(this.body.position.y, H * (.42 - Math.abs(s) * .012 * mv - sag * .06 - (st === 'stomp' ? hk * .05 : 0)), 8, dt);
        this.legs.forEach((g, i) => { const q = i ? -s : s, e = i ? -c : c; let a = -q * .42 * mv, b = Math.max(0, e) * .65 * mv; if (st === 'stomp' && i) { a = lerp(0, -1.05, wk) * (1 - hk); b = 1.1 * wk * (1 - hk); } if (sag) { a = -.35; b = .7; } K(g.l, a, 12); K(g.k, b, 12); });
        let lean = .1 + br + sag * .35, tw = s * .07 * mv, k = 6;
        const arm = this.arms.map((_, i) => ({ x: (i ? s : -s) * .38 * mv + .05, z: 0, f: -.25 }));
        if (st === 'swipe') { const q = this.side > 0 ? 1 : 0, sg = this.side, hh = clamp((Hero.pos.y - this.root.position.y) / H, 0, 1); k = 15; tw = lerp(0, sg * .75, wk) + lerp(0, -sg * 1.7, hk) * (t > w ? 1 : 0); arm[q].x = -lerp(.75, 1.9, hh); arm[q].z = sg * lerp(.2, 1.1, wk) * (1 - hk * .8); arm[q].f = -.15; }
        if (st === 'siege' || st === 'throw') { k = 12; const u = -2.7 * wk + hk * 1.7; arm[1].x = u; arm[1].f = -.35; if (st === 'siege') arm[0].x = u; lean += -.25 * wk + .5 * hk; }
        if (st === 'stomp') { arm[0].z = -.7 * wk; arm[1].z = .7 * wk; }
        K(this.body, lean, k, Math.sin(this.phase) * .035 * mv, tw);
        this.arms.forEach((g, i) => { K(g.a, arm[i].x, k, arm[i].z + g.s * .12); K(g.f, arm[i].f, k); });
        K(this.head, -lean * .7 + (sag ? .5 : 0), 5, 0, this.agg > 0 ? clamp(wrapAngle(Math.atan2(Hero.pos.x - this.root.position.x, Hero.pos.z - this.root.position.z) - this.yaw), -.9, .9) : Math.sin(time * .6 + this.seed) * .25);
      } else {
        let bx = br, by = H * .5; const rear = st === 'stomp' || st === 'siege' ? wk * (1 - hk) : 0; bx -= rear * .42; by += rear * H * .1 - (st === 'charge' && t < w ? .04 * H : 0) - sag * H * .08;
        this.body.position.y = damp(this.body.position.y, by + Math.abs(s) * H * .012 * mv, 12, dt); K(this.body, bx, 12, s * .03 * mv);
        this.legs.forEach((g, i) => { const q = (i === 0 || i === 3) ? s : -s, e = (i === 0 || i === 3) ? c : -c; let a = -q * .5 * mv, b = Math.max(0, e) * .8 * mv; if (g.z > 0 && rear > .02) { a = -1.1 * rear; b = 1.3 * rear; } if (sag) { a = g.z * .5; b = -g.z * .4; } K(g.l, a, 16); K(g.k, b, 16); g.l.position.y = damp(g.l.position.y, H * .45 + (g.z > 0 ? rear * H * .17 : 0), 12, dt); });
        K(this.head, st === 'charge' ? .5 : st === 'throw' ? -.5 * wk + .8 * hk : sag ? .5 : Math.sin(time * .8 + this.seed) * .08, 8, 0, Math.sin(time * .5 + this.seed) * .18);
      }
    }
    die(dt) {
      const k = clamp(this.t / 2.1, 0, 1), p = this.root.position, H = this.H;
      this.body.position.y = lerp(H * .42, H * .1, smooth(0, .7, k)); this.body.rotation.x = lerp(this.body.rotation.x, 1.1, dt * 2.2); this.head.rotation.x = lerp(this.head.rotation.x, .9, dt * 3);
      if (this.arms) this.arms.forEach(a => { a.a.rotation.z = lerp(a.a.rotation.z, a.s * .9, dt * 2); }); this.legs.forEach(l => { l.l.position.y = lerp(l.l.position.y, H * .14, dt * 2.4); l.l.rotation.x = lerp(l.l.rotation.x, -1.3, dt * 2); l.k.rotation.x = lerp(l.k.rotation.x, 1.6, dt * 2); });
      p.y = -H * .42 * smooth(.5, 1, k); this.root.updateMatrixWorld(true);
      if (Math.random() < dt * 14) { const q = pick(Math.random, this.parts); A.copy(q.c); q.obj.localToWorld(A); Fx.rubble(A.x, Math.max(1, A.y), A.z, 3, 6, H * .05, this.T.stone); Fx.puff(A.x, Math.max(.5, A.y), A.z, 3, H * .2, H * .2); }
      if (!this.boomed && k > .42) { this.boomed = true; slam(p, H * .9, .9, true); Fx.spark(p.x, H * .3, p.z, 60, H * .55, true); }
      if (k >= 1) { this.gone = true; this.dispose(); }
    }
    dispose() { scene.remove(this.root); this.root.traverse(o => { if (o.isMesh) o.geometry.dispose(); if (o.isSprite) o.material.dispose(); }); this.mat.dispose(); this.eyeMat.dispose(); }
  }

  const vol = p => clamp(1.15 - Math.hypot(p.x - Hero.pos.x, p.z - Hero.pos.z) / 95, 0, 1);
  function slam(p, R, v, soft) { const k = vol(p); Sound.play('slam', k * v); Hero.cam.shake = Math.max(Hero.cam.shake, k * v); Fx.ring(p.x, .2, p.z, R, soft ? '#fff2d8' : '#ffb59c', .55); Fx.puff(p.x, .3, p.z, 20, R * .55, R * .3, '#dcc3ad', 3); if (!soft) Fx.rubble(p.x, .5, p.z, 8, 9, .5); }

  function update(dt, time) {
    for (let i = list.length - 1; i >= 0; i--) { list[i].update(dt, time); if (list[i].gone) list.splice(i, 1); }
    for (let i = rocks.length - 1; i >= 0; i--) {
      const r = rocks[i]; r.t += dt; r.v.y -= 22 * dt; r.m.position.addScaledVector(r.v, dt); r.m.rotation.x += dt * 4; r.m.rotation.z += dt * 3; const p = r.m.position, big = r.boss ? 7 : 5;
      B.copy(Hero.pos); B.y += 1; const direct = p.distanceTo(B) < (r.boss ? 3.6 : 2.8);
      if (direct || (r.t > .3 && p.y < World.topAt(p.x, p.z) + 1) || p.y < -20) {
        if (p.distanceTo(B) < big) Hero.hurt(p, 15);
        Sound.play('slam', vol(p) * .6); Fx.puff(p.x, p.y, p.z, 12, 4, 4); Fx.rubble(p.x, p.y + .5, p.z, 9, 9, .7); Hero.cam.shake = Math.max(Hero.cam.shake, vol(p) * .4); scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); rocks.splice(i, 1);
      }
    }
  }
  function hitHeart(h, dmg, combo) {
    h.hp -= dmg; h.hot = 1; h.giant.flash = .6; const w = h.world; Fx.spark(w.x, w.y, w.z, 14, 11); Game.hitstop(.06);
    if (h.hp > 0) { Game.onHit(combo); return; }
    h.alive = false; h.obj.visible = false; Fx.spark(w.x, w.y, w.z, 44, 19); Fx.ring(w.x, w.y, w.z, 6, '#ffcf7a', .4); Sound.play('shatter'); Game.hitstop(.1, .5); h.giant.stagger = h.giant.T.boss ? 2.4 : 1.8; h.giant.eyeMat.color.set('#c8fff4');
    const left = h.giant.hearts.filter(q => q.alive).length; Game.onHeart(h.giant, combo, left);
    if (!left) { h.giant.alive = false; h.giant.state = 'dying'; h.giant.t = 0; h.giant.eyeMat.color.set('#39424a'); Game.onKill(h.giant); }
  }
  function* hearts() { for (const g of list) if (g.alive) for (const h of g.hearts) if (h.alive) yield h; }
  function nearest(pos, dir, range) {
    let best = null, bs = 1e9; for (const h of hearts()) { A.copy(h.world).sub(pos); A.y -= 1; const d = A.length(); if (d > range) continue; const k = A.dot(dir) / (d || 1); if (k < -.1 && d > 8) continue; const s = d * (1.6 - k); if (s < bs) { bs = s; best = h; } } return best;
  }
  function ray(ox, oy, oz, dir, max) {
    let best = null, bd = max; for (const g of list) { if (!g.alive) continue; const p = g.root.position; A.set(p.x - ox, 0, p.z - oz); if (A.lengthSq() > (max + g.H) ** 2) continue;
      for (const q of g.parts) { D.set(q.w.x - ox, q.w.y - oy, q.w.z - oz); const t = D.dot(dir); if (t < 0) continue; const m = D.lengthSq() - t * t, r2 = q.r * q.r; if (m > r2) continue; const d = t - Math.sqrt(r2 - m); if (d > 0 && d < bd) { bd = d; best = { d, obj: q.obj }; } } } return best;
  }
  function push(h, dt) {
    for (const g of list) { if (!g.alive) continue; const p = g.root.position; if (Math.abs(p.x - h.pos.x) > g.H || Math.abs(p.z - h.pos.z) > g.H) continue;
      for (const q of g.parts) { A.copy(h.pos); A.y += .8; A.sub(q.w); const m = q.r + .7, d = A.length(); if (d >= m || d < .01) continue; A.divideScalar(d); h.pos.addScaledVector(A, m - d); const vn = h.vel.dot(A); if (vn < 0) h.vel.addScaledVector(A, -vn); if (A.y > .55) { h.vel.y = Math.max(h.vel.y, 0); h.ground = true; h.pos.x += Math.sin(g.yaw) * g.v * dt; h.pos.z += Math.cos(g.yaw) * g.v * dt; } } }
  }
  function clear() { list.forEach(g => g.dispose()); list.length = 0; rocks.forEach(r => scene.remove(r.m)); rocks.length = 0; }
  const spawn = (type, gate, off) => { const g = new Giant(type, gate, off); list.push(g); return g; };
  return { init, TYPES, list, spawn, update, hitHeart, hearts, nearest, ray, push, clear };
})();
