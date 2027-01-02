/* Les Mornes (géants), le Sonneur et les cendreux. Corps = capsules attachées aux os, pour frapper comme pour s'agripper. */
const Foes = (() => {
  const giants = [], husks = [], spawns = [], pool = [], rocks = [], waves = [], tears = [], spikes = []; let scene, rockGeo, rockMat, waveMesh = [], markMesh = [], spikeMesh = [], calm = 0;
  const a = V3(), b = V3(), c = V3(), d1 = V3(), M4 = new THREE.Matrix4();
  const CAPS = [[14, 15, .105, .85, 'jambe'], [15, 16, .09, .85, 'jambe'], [18, 19, .105, .85, 'jambe'], [19, 20, .09, .85, 'jambe'], [16, 16, .10, .8, 'pied'], [20, 20, .10, .8, 'pied'], [6, 7, .085, .9, 'bras'], [7, 8, .085, .9, 'bras'], [10, 11, .085, .9, 'bras'], [11, 12, .085, .9, 'bras'], [0, 2, .16, 1, 'tronc'], [2, 3, .19, 1, 'tronc'], [3, 4, .13, 1.3, 'tête']];
  const KINDS = {
    racinier: { name: 'Le Racinier', title: 'Celui qui porte les branches', hp: 720, scale: 8.2, rate: .62, walk: 1.0, dmg: 1, moves: { near: ['gpietine', 'gdouble', 'gpietine'], mid: ['gecrase', 'racines', 'gtranche', 'gdouble'], far: ['racines', 'jet'], high: ['gcoup', 'gbalaye'] }, weak: [[2, 0, .045, .15, 1.5, 'cœur'], [4, 0, .12, .05, 1.35, 'tête'], [2, 0, .23, -.30, 1.6, 'dos']] },
    reclus: { name: 'Le Reclus', title: 'Celui qui n’est jamais sorti', hp: 740, scale: 8.6, rate: .60, walk: .9, dmg: 1, moves: { near: ['gpietine', 'gdouble'], mid: ['gdouble', 'gecrase', 'gmarteau', 'appel'], far: ['appel', 'jet', 'pluie'], high: ['gcoup', 'gbalaye'] }, weak: [[2, 0, .045, .15, 1.5, 'cœur'], [4, 0, .13, .15, 1.5, 'chapelle']] },
    pleureuse: { name: 'La Pleureuse', title: 'Celle qui attend encore', hp: 720, scale: 8.8, rate: .74, walk: 1.25, dmg: .95, moves: { near: ['gpietine', 'gtranche', 'gdouble'], mid: ['gtranche', 'gecrase', 'pluie', 'gtranche'], far: ['pluie', 'racines'], high: ['gbalaye', 'gcoup'] }, weak: [[2, 0, .045, .13, 1.5, 'cœur'], [4, 0, .10, .07, 1.4, 'visage'], [2, 0, .19, -.25, 1.6, 'dos']] },
    boss: { name: 'Le Sonneur', title: 'Glas de Brumegarde', hp: 1450, scale: 10.5, rate: .60, walk: 1.0, dmg: 1.12, boss: true, moves: { near: ['gpietine', 'gdouble', 'glas'], mid: ['gdouble', 'gecrase', 'glas', 'gtranche'], far: ['glas', 'pluie', 'jet'], high: ['gbalaye', 'gcoup', 'pluie'] }, weak: [[2, 0, .045, .15, 1.5, 'cœur'], [4, .02, .05, .16, 1.5, 'fêlure'], [2, 0, .23, -.30, 1.6, 'dos']] }
  };
  /* Frappes : image d'impact, mains qui blessent, rayon de l'onde au sol. */
  const HITS = {
    gpietine: { clip: 'gpietine', rate: .85, impact: [26], at: [16], r: 4.4, dmg: 30, track: 14, lean: 0 }, gdouble: { clip: 'gdouble', rate: .92, impact: [32], at: [8, 12], r: 5.4, dmg: 38, wave: 13, track: 20, live: [28, 33], lean: .22 },
    gecrase: { clip: 'gecrase', rate: .78, impact: [25], at: [8, 12], r: 4.6, dmg: 36, track: 12, live: [19, 26], lean: .10 }, gmarteau: { clip: 'gmarteau', rate: .62, impact: [15], at: [8, 12], r: 4.4, dmg: 34, track: 7, live: [11, 16], lean: .1 },
    gtranche: { clip: 'gtranche', rate: .80, impact: [21], at: [8], r: 4.0, dmg: 32, track: 12, live: [12, 23], lean: .42 }, gcoup: { clip: 'gcoup', rate: .85, dmg: 30, track: 10, live: [6, 19], lean: 0, aim: true }, gbalaye: { clip: 'gbalaye', rate: .85, dmg: 32, track: 12, live: [14, 29], lean: 0, aim: true },
    racines: { clip: 'gecrase', rate: .72, impact: [25], at: [8, 12], r: 3.6, dmg: 30, track: 14, cast: 'racines', lean: .1 }, jet: { clip: 'gtranche', rate: .74, track: 14, cast: 'jet', castAt: 15, lean: .1 }, pluie: { clip: 'grugit', rate: .85, cast: 'pluie', castAt: 28, track: 20 }, appel: { clip: 'grugit', rate: .85, cast: 'appel', castAt: 27, track: 10 }, glas: { clip: 'grugit', rate: .9, cast: 'glas', castAt: 27, track: 22 }
  };

  function segDist(p, x, y) { d1.copy(y).sub(x); const t = clamp(c.copy(p).sub(x).dot(d1) / (d1.lengthSq() || 1), 0, 1); return c.copy(x).addScaledVector(d1, t).distanceTo(p); }

  class Body {
    weakPoint(w) { const o = { foe: this, bone: w[0], local: V3(w[1], w[2], w[3]), k: w[4], name: w[5], p: V3(), update() { this.foe.actor.bone(this.bone, this.p, this.local.x, this.local.y, this.local.z); return this; } }; return o; }
    eye() { return this.actor.bone(this.big ? 2 : 2, this._e = this._e || V3(), 0, .1, 0); }
  }

  /* ================= Géants ================= */
  class Giant extends Body {
    constructor(kind, x, z, R, inner = 0) {
      super(); const k = this.k = KINDS[kind]; this.kind = kind; this.big = true; this.home = { x, z, R, inner }; this.pos = V3(x, 0, z); this.actor = new Actors.Actor(kind, scene, k.scale, k.scale * .62); this.actor.mat.envMapIntensity = 2.9; this.weakL = k.weak.map(w => this.weakPoint(w)); this.reset();
    }
    reset() { this.hp = this.max = this.k.hp; this.poise = 100; this.alive = true; this.state = 'sleep'; this.t = 0; this.cd = 1; this.face = Math.atan2(-this.home.x, -this.home.z); const h = this.home; this.pos.set(h.x, 0, h.z); if (h.inner) this.pos.set(Math.cos(City.gateAngle(0) + Math.PI) * 22, 0, Math.sin(City.gateAngle(0) + Math.PI) * 22); this.actor.lay.length = 0; this.actor.cur = null; this.actor.play('ggenou', { from: 14, rate: 0 }); this.actor.u.uDis.value = 0; this.actor.u.uPulse.value = .25; this.actor.show(true); this.phase = 1; this.cur = null; this.done = new Set(); this.stepL = 0; this.place(); }
    place() { const A = this.actor; A.pose(); A.root.position.copy(this.pos); A.root.rotation.y = this.face; A.sync(); for (const w of this.weakL) w.update(); this.capP = this.capP || CAPS.map(() => [V3(), V3()]); CAPS.forEach((q, i) => { this.capP[i][0].setFromMatrixPosition(A.bones[q[0]].matrixWorld); this.capP[i][1].setFromMatrixPosition(A.bones[q[1]].matrixWorld); }); }
    wake() { this.state = 'roar'; this.t = 0; this.actor.play('grugit', { rate: .8, fade: .5 }); Sound.play('roar'); Game.boss(this); }
    aim(p) { let m = 1e9, o = this.pos; for (const i of [16, 20]) { this.actor.bone(i, a); const d = Math.hypot(a.x - p.x, a.z - p.z); if (d < m) { m = d; (this._a = this._a || V3()).copy(a); o = this._a; } } return o; }
    gap(p) { let m = 1e9; for (const i of [1, 3, 4, 5, 7, 9]) { const q = this.capP[i], y = Math.min(q[0].y, q[1].y) - CAPS[i][2] * this.k.scale; if (y > p.y + 2) continue; a.copy(p); a.y += 1; m = Math.min(m, segDist(a, q[0], q[1]) - CAPS[i][2] * this.k.scale); } return m; }
    damage(n, poise, crit) {
      if (!this.alive) return; if (this.state === 'sleep') this.wake(); const st = this.state === 'down'; this.hp -= n * (st ? 1.35 : 1); this.actor.u.uHit.value = crit ? 1.3 : .7; if (!st) this.poise -= poise;
      if (this.hp <= 0) return this.die(); if (this.poise <= 0 && !st) { this.state = 'down'; this.t = 0; this.cur = null; this.poise = 100; this.actor.play('ggenou', { rate: .9, fade: .2 }); Sound.play('groan'); Fx.dust(this.pos.x, 0, this.pos.z, 14, 5, 2.4); Hero.cam.shake = Math.max(Hero.cam.shake, .7); Game.say('Le Morne vacille : frappe le cœur !', 2.2); }
    }
    die() { this.alive = false; this.hp = 0; this.state = 'dead'; this.t = 0; this.cur = null; this.actor.play('gmort', { rate: .62, fade: .25 }); Sound.play('fall'); Game.slow(1.5, .28); Game.onKill(this); if (Hero.lock === this) Hero.lock = null; }
    pick() {
      const h = Hero.pos, s = this.k.scale, d = Math.hypot(h.x - this.pos.x, h.z - this.pos.z) / s, high = h.y > s * .42, M = this.k.moves; let L = high && d < 1.25 ? M.high : d < .5 ? M.near : d < 1.15 ? M.mid : M.far; let k; for (let i = 0; i < 4; i++) { k = L[Math.floor(Math.random() * L.length)]; if (k !== this.last) break; }
      if (L === M.far && Math.random() < .45) return null; if (k === 'appel' && husks.filter(q => q.alive && q.pos.distanceTo(this.pos) < 40).length >= 3) k = 'gdouble'; return k;
    }
    start(k) { const H = HITS[k]; this.cur = { k, H, hit: false, imp: 0, cast: false }; this.last = k; this.state = 'act'; this.t = 0; this.actor.play(H.clip, { rate: H.rate * (this.phase > 1 ? 1.14 : 1) * this.k.rate / .62, fade: .32, again: true }); Sound.play('warn', clamp(1.2 - Hero.pos.distanceTo(this.pos) / 60, .2, 1)); }
    hurtHero(from, dmg, force, heavy) { return Hero.hurt(from, dmg * this.k.dmg, force, heavy); }
    update(dt) {
      const h = Hero, A = this.actor, s = this.k.scale, hm = this.home; this.t += dt; const dx = h.pos.x - this.pos.x, dz = h.pos.z - this.pos.z, d = Math.hypot(dx, dz), ah = Math.hypot(h.pos.x - hm.x, h.pos.z - hm.z), want = Math.atan2(dx, dz); let pulse = 1, lean = 0, leanC = 0;
      const inside = ah < hm.R + 13 && !h.dead;
      switch (this.state) {
        case 'sleep': pulse = .25 + .1 * Math.sin(this.t * 1.5); if (inside && ah < hm.R + (hm.inner ? 8 : 1)) this.wake(); break;
        case 'roar': this.face = turnTo(this.face, want, dt * 1.2); pulse = 1.8; if (A.crossed(28)) { h.cam.shake = Math.max(h.cam.shake, .8); Fx.dust(this.pos.x, 0, this.pos.z, 16, 7, 2.2); } if (A.cur.done) { this.state = 'walk'; this.cd = .3; } break;
        case 'walk': {
          this.cd -= dt; if (!inside) { const bx = hm.x - this.pos.x, bz = hm.z - this.pos.z; if (Math.hypot(bx, bz) > 3 && !hm.inner) { this.face = turnTo(this.face, Math.atan2(bx, bz), dt * .8); this.go(dt, this.k.walk); } else A.play('gidle', { rate: .6, fade: .5 }); this.hp = Math.min(this.max, this.hp + dt * 40); if (this.hp >= this.max && ah > hm.R + 22) { this.state = 'sleep'; this.t = 0; A.play('ggenou', { rate: .5, fade: .6 }); Game.boss(null, this); } break; }
          const off = Math.abs(wrapAngle(want - this.face)); this.face = turnTo(this.face, want, dt * (this.phase > 1 ? 1.5 : 1.15)); const stop = s * .62; if (d > stop || off > .9) this.go(dt, d > stop ? this.k.walk * (this.phase > 1 ? 1.25 : 1) : .3); else A.play('gidle', { rate: .7, fade: .4 });
          if (this.cd <= 0 && off < .5 && h.dead === false) { const k = this.pick(); if (k) this.start(k); else this.cd = .8; } break;
        }
        case 'act': {
          const H = this.cur.H, f = A.frame; if (f < H.track) this.face = turnTo(this.face, want, dt * 1.1); pulse = f < (H.impact ? H.impact[0] : H.castAt || 20) ? 2.2 : 1.2; if (H.live && f > H.live[0] - 8 && f < H.live[1] + 8 || H.lean && !H.live) leanC = H.lean || 0;
          if (H.aim) { const up = clamp((h.pos.y - s * .95) / s, -.6, .5); lean = -up * .9; }
          if (H.live && f >= H.live[0] && f <= H.live[1] && !this.cur.hit) for (const i of H.at || [8, 12]) { A.bone(i, a, i === 8 ? -.08 : i === 12 ? .08 : 0, 0, 0); A.bone(i - 1, b); c.set(h.pos.x, clamp(a.y, h.pos.y + .2, h.pos.y + 1.6), h.pos.z); const q = Math.min(a.distanceTo(c), segDist(c.clone(), a.clone(), b.clone())); if (q < s * .125 + .4) { if (this.hurtHero(this.pos, H.dmg, 12, true)) this.cur.hit = true; } }
          if (H.impact && A.crossed(H.impact[0])) this.impact(H); if (H.cast && !this.cur.cast && f >= (H.castAt || H.impact[0])) { this.cur.cast = true; this.cast(H.cast); }
          if (A.cur.done) { this.state = 'walk'; this.cur = null; this.cd = (this.phase > 1 ? .35 : .75) + Math.random() * (this.phase > 1 ? .5 : .9); } break;
        }
        case 'down': pulse = 3.2 + Math.sin(this.t * 9) * .8; if (A.crossed(12)) { Sound.play('stomp', 1); h.cam.shake = Math.max(h.cam.shake, .6); } if (this.t > 5.2) { this.state = 'roar'; this.t = 0; A.play('grugit', { rate: 1.1, fade: .5 }); Sound.play('roar'); } break;
        case 'dead': pulse = Math.max(0, 2 - this.t * .5); if (A.crossed(56) || A.crossed(14)) { Sound.play('stomp', 1.2); Fx.ring(this.pos.x, 0, this.pos.z, 7, 34); h.cam.shake = 1; } if (this.t > 2.6) { A.u.uDis.value = clamp((this.t - 2.6) / 3.6, 0, 1); if (A.u.uDis.value < 1 && Math.random() < dt * 60) { const w = A.bone(Math.floor(Math.random() * 21), a); Fx.embers(w.x, w.y, w.z, 3, s * .12, 4); } } if (A.u.uDis.value >= 1) A.show(false); break;
      }
      if (this.phase === 1 && this.hp < this.max * .5 && this.alive) { this.phase = 2; if (this.state !== 'down') { this.state = 'roar'; this.cur = null; A.play('grugit', { rate: 1, fade: .3 }); Sound.play('roar'); } }
      if (this.poise < 100 && this.state !== 'down') this.poise = Math.min(100, this.poise + dt * 3.2);
      A.u.uPulse.value = damp(A.u.uPulse.value, pulse, 4, dt); A.u.uHit.value = damp(A.u.uHit.value, 0, 7, dt); A.add[1] = A.add[1] || { x: 0, y: 0, z: 0 }; A.add[4] = A.add[4] || { x: 0, y: 0, z: 0 }; A.add[1].x = damp(A.add[1].x, leanC + lean * .5, 5, dt); if (this.state === 'walk' || this.state === 'roar') { const q = clamp(wrapAngle(want - this.face), -.7, .7), e = clamp(-(h.pos.y + 1 - s * 1.4) / Math.max(4, d), -.5, .6); A.add[4].y = damp(A.add[4].y, q, 3, dt); A.add[4].x = damp(A.add[4].x, e * .5, 3, dt); } else { A.add[4].x = damp(A.add[4].x, 0, 3, dt); A.add[4].y = damp(A.add[4].y, 0, 3, dt); }
      const near = d < 130 || this.state === 'dead'; A.step(dt); if (near && A.visible) this.place();
    }
    go(dt, k) {
      const A = this.actor, c0 = Actors.clips.gmarche, rate = .62 * k, v = c0.v * this.k.scale * rate; A.play('gmarche', { rate, fade: .4 }); this.pos.x += Math.sin(this.face) * v * dt; this.pos.z += Math.cos(this.face) * v * dt; const hm = this.home; let x = this.pos.x - hm.x, z = this.pos.z - hm.z; const r = Math.hypot(x, z) || 1, lim = hm.R - 4; if (r > lim) { this.pos.x = hm.x + x / r * lim; this.pos.z = hm.z + z / r * lim; } if (hm.inner && r < hm.inner) { const t = hm.inner / r; this.pos.x = hm.x + x * t; this.pos.z = hm.z + z * t; }
      const n = c0.n, f = A.frame; for (const [q, i] of [[.25, 16], [.75, 20]]) if (A.cur.k === 'gmarche' && A.cur.prev < q * n && f >= q * n) { A.bone(i, a); Sound.play('stomp', clamp(1.1 - Hero.pos.distanceTo(this.pos) / 55, 0, .8)); Fx.dust(a.x, 0, a.z, 5, 2.4, 1.1); const dd = Math.hypot(a.x - Hero.pos.x, a.z - Hero.pos.z); Hero.cam.shake = Math.max(Hero.cam.shake, clamp(.5 - dd / 40, 0, .5)); if (dd < this.k.scale * .16 + .4 && Hero.pos.y < 1.5) this.hurtHero(a, 16, 8, false); }
    }
    impact(H) {
      for (const i of H.at) { this.actor.bone(i, a, i === 8 ? -.1 : i === 12 ? .1 : 0, 0, i > 12 ? .08 : 0); const gy = City.topAt(a.x, a.z, 2); Fx.ring(a.x, gy, a.z, H.r * .8, 18); Fx.dust(a.x, gy, a.z, 7, 4, 1.5); Fx.embers(a.x, gy + .6, a.z, 8, 1, 4); const q = Math.hypot(a.x - Hero.pos.x, a.z - Hero.pos.z); if (q < H.r && Hero.pos.y < gy + 2.2 && !this.cur.hit && this.hurtHero(a, H.dmg * lerp(1, .6, q / H.r), 12, true)) this.cur.hit = true; }
      Sound.play('slam', clamp(1.25 - Hero.pos.distanceTo(this.pos) / 60, .2, 1)); Hero.cam.shake = Math.max(Hero.cam.shake, clamp(1.15 - Hero.pos.distanceTo(this.pos) / 45, .2, 1)); if (H.wave && (this.k.boss || this.phase > 1)) { this.actor.bone(8, a); this.actor.bone(12, b); a.add(b).multiplyScalar(.5); wave(a.x, a.z, H.wave, 20 * this.k.dmg); }
    }
    cast(k) {
      const h = Hero.pos; if (k === 'glas') { this.actor.bone(4, a); Sound.play('toll', 1); Game.flash(.25); Game.tip('glas', 'Saute par-dessus l’onde !', 2.5); const n = this.phase > 1 ? 2 : 1; for (let i = 0; i < n; i++) waves.push({ x: this.pos.x, z: this.pos.z, r: 1.5, max: 30, v: 12, d: 17, hit: false, wait: i * 1.1 }); Hero.cam.shake = 1; }
      if (k === 'racines') { this.actor.bone(8, a); const ang = Math.atan2(h.x - a.x, h.z - a.z), n = 9; for (const o of this.phase > 1 ? [-.35, 0, .35] : [0]) for (let i = 0; i < n; i++) spikes.push({ x: a.x + Math.sin(ang + o) * (2 + i * 2.1), z: a.z + Math.cos(ang + o) * (2 + i * 2.1), t: -.12 * i - .1, s: .78 + i * .05, hit: false, a: Math.random() * 6 }); }
      if (k === 'jet') { this.actor.bone(8, a, -.12, 0, 0); const d = a.distanceTo(h), T = clamp(d / 24, .7, 1.7), G = 13; rocks.push({ p: a.clone(), v: V3((h.x + Hero.vel.x * T * .5 - a.x) / T, (h.y + .8 - a.y) / T + G * T / 2, (h.z + Hero.vel.z * T * .5 - a.z) / T), g: G, r: 1.15, t: 0, spin: Math.random() * 6, d: 30 }); Sound.play('whoosh'); }
      if (k === 'pluie') { const n = this.phase > 1 ? 12 : 8; for (let i = 0; i < n; i++) { const q = i < 2 ? [Hero.vel.x * .6, Hero.vel.z * .6] : [(Math.random() - .5) * 17, (Math.random() - .5) * 17]; tears.push({ x: h.x + q[0], z: h.z + q[1], t: 0, T: 1.25 + i * .16, d: 22 }); } Sound.play('weep'); }
      if (k === 'appel') { Sound.play('toll', .6); for (let i = 0; i < 2; i++) { const q = this.face + (i ? 1 : -1) * 1.1; const H = summon(this.pos.x + Math.sin(q) * 7, this.pos.z + Math.cos(q) * 7); H && Fx.embers(H.pos.x, .5, H.pos.z, 20, .5, 4); } }
    }
  }

  /* ================= Cendreux ================= */
  class Husk extends Body {
    constructor(act) { super(); this.actor = act; this.pos = V3(); this.vel = V3(); this.weakL = [this.weakPoint([2, .03, .01, .05, 1, 'braise'])]; }
    spawn(x, z, src) { this.pos.set(x, City.topAt(x, z, 2), z); this.vel.set(0, 0, 0); this.src = src; this.hp = this.max = 46; this.alive = true; this.state = src ? 'idle' : 'rise'; this.t = 0; this.cd = .5; this.fast = Math.random() < .45; this.face = Math.random() * 6; const A = this.actor; A.u.uDis.value = src ? 0 : .95; A.show(true); A.lay.length = 0; A.cur = null; A.play('hidle', { from: Math.random() * 80 }); this.sync(); return this; }
    sync() { const A = this.actor; A.pose(); A.root.position.copy(this.pos); A.root.rotation.y = this.face; A.sync(); this.weakL[0].update(); }
    aim() { return this.pos; } gap(p) { return Math.hypot(p.x - this.pos.x, p.z - this.pos.z) - .35; }
    damage(n, poise) { if (!this.alive) return; this.hp -= n; this.actor.u.uHit.value = 1.2; const q = Math.atan2(this.pos.x - Hero.pos.x, this.pos.z - Hero.pos.z), f = poise > 15 ? 6 : 2.6; this.vel.set(Math.sin(q) * f, 0, Math.cos(q) * f); if (this.hp <= 0) { this.alive = false; this.state = 'dead'; this.t = 0; this.actor.play('mort', { rate: 1.25, fade: .1 }); Sound.play('husk'); if (this.src) this.src.dead = true; if (Hero.lock === this) Hero.lock = null; } else if (this.state !== 'hit' || poise > 15) { this.state = 'hit'; this.t = 0; this.actor.play('hurt', { rate: 1.1, fade: .06, again: true }); } }
    update(dt) {
      const A = this.actor, h = Hero; this.t += dt; const dx = h.pos.x - this.pos.x, dz = h.pos.z - this.pos.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, dz); let sp = 0;
      switch (this.state) {
        case 'rise': A.u.uDis.value = Math.max(0, .95 - this.t * 1.1); if (this.t > .9) { this.state = 'chase'; A.u.uDis.value = 0; } break;
        case 'idle': if (d < 15 && Math.abs(h.pos.y - this.pos.y) < 5 && !h.dead) { this.state = 'chase'; this.t = 0; Sound.play('huskSee', clamp(1 - d / 25, .2, .8)); } break;
        case 'chase': {
          this.cd -= dt; if (d > 32 || h.dead) { this.state = 'idle'; A.play('hidle', { fade: .4 }); break; } this.face = turnTo(this.face, want, dt * 4.5); const far = d > 1.55; if (far) { sp = this.fast && d > 3.5 ? 3.9 : 1.75; if (sp > 2) A.play('course', { rate: .84, fade: .25 }); else A.play('marche', { rate: 1.45, fade: .25 }); } else A.play('hidle', { fade: .25 });
          if (d < 1.9 && this.cd <= 0 && Math.abs(h.pos.y - this.pos.y) < 1.4) { this.state = 'act'; this.t = 0; this.hitDone = false; A.play('hcoup', { rate: .72, fade: .14, again: true }); } break;
        }
        case 'act': { const f = A.frame; if (f < 5) { this.face = turnTo(this.face, want, dt * 3); } if (f > 5 && f < 11) sp = 2.2; if (f > 6 && f < 13 && !this.hitDone && d < 1.75 && Math.abs(wrapAngle(want - this.face)) < .9 && Math.abs(h.pos.y - this.pos.y) < 1.4) { this.hitDone = true; h.hurt(this.pos, 14, 4.5); } if (A.cur.done || f > 26) { this.state = 'chase'; this.cd = .7 + Math.random() * 1.1; } break; }
        case 'hit': if (A.cur.done) { this.state = 'chase'; this.cd = .35; } break;
        case 'dead': if (this.t > .5) { A.u.uDis.value = clamp((this.t - .5) / 1.5, 0, 1); if (A.u.uDis.value < .9 && Math.random() < dt * 26) Fx.embers(this.pos.x, this.pos.y + .5, this.pos.z, 1, .4, 1.8); } if (this.t > 2.1) { A.show(false); this.gone = true; } break;
      }
      this.vel.multiplyScalar(Math.exp(-7 * dt)); this.pos.x += (Math.sin(this.face) * sp + this.vel.x) * dt; this.pos.z += (Math.cos(this.face) * sp + this.vel.z) * dt;
      for (const s of City.near(this.pos.x, this.pos.z)) { const top = City.topOf(s, this.pos.x, this.pos.z, .35); if (top === -Infinity || top < this.pos.y + .5 || s.open) continue; const qx = this.pos.x - s.x, qz = this.pos.z - s.z; if (s.t) { const q = Math.hypot(qx, qz) || 1, o = s.r + .35 - q; this.pos.x += qx / q * o; this.pos.z += qz / q * o; } else { const lx = qx * s.c - qz * s.s, lz = qx * s.s + qz * s.c, px = s.hw + .35 - Math.abs(lx), pz = s.hd + .35 - Math.abs(lz), g = Math.sign(px < pz ? lx : lz) || 1, [ax, az] = px < pz ? [g * px, 0] : [0, g * pz]; this.pos.x += ax * s.c + az * s.s; this.pos.z += -ax * s.s + az * s.c; } }
      for (const o of husks) if (o !== this && o.alive) { const qx = this.pos.x - o.pos.x, qz = this.pos.z - o.pos.z, q = Math.hypot(qx, qz); if (q < .8 && q > .01) { this.pos.x += qx / q * (.8 - q) * .5; this.pos.z += qz / q * (.8 - q) * .5; } }
      this.pos.y = damp(this.pos.y, Math.max(City.groundAt(this.pos.x, this.pos.z), Math.min(this.pos.y + .6, City.topAt(this.pos.x, this.pos.z, this.pos.y + .5))), 12, dt); A.u.uHit.value = damp(A.u.uHit.value, 0, 7, dt); A.step(dt); if (d < 70) this.sync();
    }
  }
  function summon(x, z, src) { let q = husks.find(h => h.gone); if (!q) { if (husks.length >= 7) return null; const A = new Actors.Actor('cendreux', scene, 1.03, 1.5); q = new Husk(A); husks.push(q); } q.gone = false; return q.spawn(x, z, src); }

  /* ================= Projectiles, ondes, racines ================= */
  function wave(x, z, max, d) { waves.push({ x, z, r: 1.2, max, v: 12, d, hit: false, wait: 0 }); }
  function effects(dt, time) {
    for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; if (w.wait > 0) { w.wait -= dt; if (w.wait <= 0) { Sound.play('slam', .5); } continue; } w.r += w.v * dt; const q = Math.hypot(Hero.pos.x - w.x, Hero.pos.z - w.z); if (!w.hit && Math.abs(q - w.r) < .75 && Hero.pos.y < .95) { a.set(w.x, 0, w.z); if (Hero.hurt(a, w.d, 9, true)) w.hit = true; } if (Math.random() < dt * 60) for (let k = 0; k < 3; k++) { const g = Math.random() * TAU; Fx.dust(w.x + Math.cos(g) * w.r, 0, w.z + Math.sin(g) * w.r, 1, 1.6, .7); } if (w.r > w.max) waves.splice(i, 1); }
    waveMesh.forEach((m, i) => { const w = waves.filter(q => q.wait <= 0)[i]; m.visible = !!w; if (w) { m.position.set(w.x, .12, w.z); m.scale.set(w.r, 1, w.r); m.material.uniforms.k.value = 1 - w.r / w.max; } });
    for (let i = rocks.length - 1; i >= 0; i--) { const r = rocks[i]; r.t += dt; r.v.y -= r.g * dt; r.p.addScaledVector(r.v, dt); a.set(Hero.pos.x, clamp(r.p.y, Hero.pos.y, Hero.pos.y + 1.7), Hero.pos.z); const hit = a.distanceTo(r.p) < r.r + .45 && Hero.hurt(r.p, r.d, 11, true), g = City.topAt(r.p.x, r.p.z, r.p.y + 1); if (Math.random() < .5) Fx.add(0, r.p.x, r.p.y, r.p.z, 0, .3, 0, .4, .8, .9, .2, .19, .18, .4); if (hit || r.p.y < g + r.r * .5 || r.t > 5) { Fx.ring(r.p.x, Math.max(g, 0), r.p.z, 3, 16); Fx.dust(r.p.x, r.p.y, r.p.z, 8, 4, 1.2); Sound.play('crash', .8); Hero.cam.shake = Math.max(Hero.cam.shake, .4); rocks.splice(i, 1); } }
    rockGeo.forEach((m, i) => { const r = rocks[i]; m.visible = !!r; if (r) { m.position.copy(r.p); m.rotation.set(r.t * 4 + r.spin, r.t * 3, r.spin); } });
    for (let i = tears.length - 1; i >= 0; i--) { const t = tears[i]; t.t += dt; const k = t.t / t.T; if (k < 1) { const y = 26 * (1 - k) * (1 - k * .2) + .4; if (t.t > t.T - .9) Fx.add(1, t.x + (1 - k) * 4, y, t.z, 0, -2, 0, .5, -.5, .35, 5, 1.5, .25, .9); } else { const g = City.topAt(t.x, t.z); Fx.embers(t.x, g + .3, t.z, 14, .4, 5); Fx.ring(t.x, g, t.z, 2, 9); Fx.flash(t.x, g + .6, t.z, 1.6); Sound.play('burst', clamp(1 - Hero.pos.distanceTo(a.set(t.x, g, t.z)) / 30, .1, .7)); if (Math.hypot(t.x - Hero.pos.x, t.z - Hero.pos.z) < 2.3 && Math.abs(Hero.pos.y - g) < 2) Hero.hurt(a, t.d, 7); tears.splice(i, 1); } }
    markMesh.forEach((m, i) => { const t = tears[i]; m.visible = !!t; if (t) { m.position.set(t.x, City.topAt(t.x, t.z) + .1, t.z); m.scale.setScalar(2.3); m.material.uniforms.k.value = clamp(t.t / t.T, 0, 1); } });
    for (let i = spikes.length - 1; i >= 0; i--) { const s = spikes[i], o = s.t; s.t += dt; if (o < 0 && s.t >= 0) { Fx.dust(s.x, 0, s.z, 4, 2.2, .7); Sound.play('spike', clamp(1 - Math.hypot(s.x - Hero.pos.x, s.z - Hero.pos.z) / 26, .1, .8)); } if (s.t > .02 && s.t < .3 && !s.hit && Math.hypot(s.x - Hero.pos.x, s.z - Hero.pos.z) < 1.15 * s.s + .2 && Hero.pos.y < 2.2) { a.set(s.x, 0, s.z); if (Hero.hurt(a, 26, 6, true)) for (const q of spikes) q.hit = true; } if (s.t > 1.5) spikes.splice(i, 1); }
    let n = 0; for (const s of spikes) { if (s.t < 0 || n >= 30) continue; const k = s.t < .12 ? s.t / .12 : s.t > 1 ? 1 - (s.t - 1) / .5 : 1; for (let j = 0; j < 3 && n < 90; j++) { const q = s.a + j * 2.1; a.set(s.x + Math.cos(q) * .45, -2.6 * (1 - k) * s.s - .1, s.z + Math.sin(q) * .45); const e = new THREE.Euler(Math.cos(q + 1.6) * .42, q, Math.sin(q + 1.6) * .42); M4.compose(a, new THREE.Quaternion().setFromEuler(e), b.set(s.s, s.s * (1 - j * .22), s.s)); spikeMesh.setMatrixAt(n++, M4); } } spikeMesh.count = n; spikeMesh.visible = n > 0; spikeMesh.instanceMatrix.needsUpdate = true;
  }

  /* ================= Interface commune ================= */
  const all = () => [...giants, ...husks].filter(f => f.alive && f.actor.visible);
  const wl = []; function weak() { wl.length = 0; for (const f of all()) if (Math.hypot(f.pos.x - Hero.pos.x, f.pos.z - Hero.pos.z) < 62) for (const w of f.weakL) wl.push(w); return wl; }
  function strike(p, r, done, dmg, poise) {
    for (const h of husks) if (h.alive && !done.has(h)) { a.copy(h.pos); b.copy(a); b.y += 1.6; a.y += .2; if (segDist(p, a, b) < r + .42) { done.add(h); h.damage(dmg, poise); return { p: V3(h.pos.x, clamp(p.y, h.pos.y + .5, h.pos.y + 1.5), h.pos.z), crit: false }; } }
    for (const g of giants) if (g.alive && !done.has(g) && g.pos.distanceTo(Hero.pos) < 24) { for (const w of g.weakL) if (w.p.distanceTo(p) < r + g.k.scale * .085) { done.add(g); const st = g.state === 'down', k = st && w.name === 'cœur' ? 2.3 : w.k; g.damage(dmg * k, poise, true); return { p: w.p.clone(), crit: true, big: true }; } for (let i = 0; i < CAPS.length; i++) { const q = g.capP[i], R = CAPS[i][2] * g.k.scale; if (segDist(p, q[0], q[1]) < r + R) { done.add(g); g.damage(dmg * CAPS[i][3], poise, false); return { p: p.clone(), crit: false, big: true }; } } }
    return null;
  }
  function smite(w, dmg, poise) { const f = w.foe, st = f.big && f.state === 'down', k = f.big ? (st && w.name === 'cœur' ? 2.3 : w.k) : 1.2; f.damage(dmg * k, poise, true); return { p: w.p.clone(), crit: true, big: f.big }; }
  function blast(p, r, dmg, poise) { let n = 0; for (const h of husks) if (h.alive && h.pos.distanceTo(p) < r + .4) { h.damage(dmg, poise + 10); n++; } for (const g of giants) if (g.alive && g.gap(p) < r - .8) { g.damage(dmg, poise, false); n++; } if (n) Game.hitstop(.07); return n; }
  function closest(p, max, yaw) { let o = null, m = max; for (const f of all()) { const g = f.gap(p), q = Math.abs(wrapAngle(Math.atan2(f.aim(p).x - p.x, f.aim(p).z - p.z) - yaw)); if (Math.abs(f.pos.y - p.y) > 3 && !f.big) continue; const s = g + q * .9; if (g < max && q < 1.9 && s < m + 1.7) { m = s - 1.7; o = f; } } return o; }
  function pickLock(p, yaw) { let o = null, m = 1e9; for (const f of all()) { const d = Math.hypot(f.pos.x - p.x, f.pos.z - p.z); if (d > (f.big ? 55 : 24)) continue; const q = Math.abs(wrapAngle(Math.atan2(f.pos.x - p.x, f.pos.z - p.z) - yaw)), s = d * (f.big ? .35 : 1) + q * 14; if (q < 1.5 && s < m) { m = s; o = f; } } return o; }
  function push(h, R) { for (const g of giants) { if (!g.alive || g.pos.distanceTo(h.pos) > 22) continue; for (const i of [1, 3, 4, 5, 0, 2, 10]) { const q = g.capP[i], r = CAPS[i][2] * g.k.scale * .85 + R, y = clamp(h.pos.y + .9, Math.min(q[0].y, q[1].y), Math.max(q[0].y, q[1].y)); if (Math.abs(y - h.pos.y - .9) > r) continue; const t = Math.abs(q[1].y - q[0].y) < .01 ? 0 : (y - q[0].y) / (q[1].y - q[0].y), x = lerp(q[0].x, q[1].x, t), z = lerp(q[0].z, q[1].z, t), dx = h.pos.x - x, dz = h.pos.z - z, d = Math.hypot(dx, dz); if (d < r && d > .001) { h.pos.x += dx / d * (r - d); h.pos.z += dz / d * (r - d); } } } for (const k of husks) if (k.alive) { const dx = h.pos.x - k.pos.x, dz = h.pos.z - k.pos.z, d = Math.hypot(dx, dz); if (d < .68 && d > .001 && Math.abs(h.pos.y - k.pos.y) < 1.4 && h.state !== 'roll') { h.pos.x += dx / d * (.68 - d); h.pos.z += dz / d * (.68 - d); } } }
  const giantNear = (p, d) => giants.find(g => g.alive && g.state !== 'sleep' && g.pos.distanceTo(p) < d);

  function build(s) {
    scene = s; City.places.forEach((p, i) => { const g = new Giant(['pleureuse', 'reclus', 'racinier'][i], p.x, p.z, City.ARENA - 2); g.place_ = p; giants.push(g); });
    const r = rng(91); const put = (x, z) => spawns.push({ x, z, dead: false });
    for (let k = 0; k < City.GATES; k++) { const [ux, uz] = City.axes[k]; for (const q of k ? [56, 84, 118, 142] : [122, 84, 60]) { const o = (r() - .5) * 9; put(ux * q - uz * o, uz * q + ux * o); if (r() < .45) put(ux * (q + 3) + uz * o, uz * (q + 3) - ux * o); } } for (const r0 of [63, 124]) for (let i = 0; i < 9; i++) { const g = i / 9 * TAU + .2, [x, z] = City.at(g, r0); if (!City.places.some(p => Math.hypot(p.x - x, p.z - z) < 31) && City.topAt(x, z) < .3) put(x, z); }
    const ico = new THREE.IcosahedronGeometry(1.1, 2), P = ico.attributes.position, rr = rng(3), mm = new Map(); for (let i = 0; i < P.count; i++) { const key = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(2)).join(); if (!mm.has(key)) mm.set(key, .78 + rr() * .4); const k = mm.get(key); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k); } ico.computeVertexNormals(); const fill = (g, L) => g.setAttribute('dat', new THREE.BufferAttribute(new Uint8Array(g.attributes.position.count * 4).map((_, i) => [L, 200, 128, 0][i % 4]), 4));
    fill(ico, 8); const rm = Matter.make('TRI', { tile: 1 }); rockGeo = [0, 1, 2].map(() => { const m = new THREE.Mesh(ico, rm); m.castShadow = true; m.visible = false; m.frustumCulled = false; scene.add(m); return m; });
    const cone = new THREE.ConeGeometry(.21, 3.3, 9, 16).translate(0, 1.6, 0), Q = cone.attributes.position; for (let i = 0; i < Q.count; i++) { const y = Q.getY(i); const k = 1 + .28 * Math.sin(y * 9 + Math.atan2(Q.getZ(i), Q.getX(i)) * 3); Q.setX(i, Q.getX(i) * k + Math.sin(y * 1.7) * .26 + y * y * .05); Q.setZ(i, Q.getZ(i) * k + Math.cos(y * 2.3) * .17); } cone.computeVertexNormals(); fill(cone, 9); spikeMesh = new THREE.InstancedMesh(cone, Matter.make('TRI', { tile: 1 }), 90); spikeMesh.castShadow = true; spikeMesh.frustumCulled = false; spikeMesh.count = 0; scene.add(spikeMesh);
    const ringM = (fs) => new THREE.ShaderMaterial({ uniforms: { ...Matter.U, k: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide, vertexShader: 'varying vec3 o; void main(){ o=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 o; uniform float k,uTime; void main(){ float r=length(o.xz); ' + fs + ' }' });
    const wg = new THREE.CylinderGeometry(1, 1.0, 1.5, 64, 1, true).translate(0, .7, 0); waveMesh = [0, 1, 2].map(() => { const m = new THREE.Mesh(wg, ringM('float y=o.y/1.45; float a=pow(1.-clamp(y,0.,1.),2.2); gl_FragColor=vec4(vec3(2.6,.85,.2)*a*k*1.1,0.);')); m.frustumCulled = false; m.renderOrder = 17; m.visible = false; scene.add(m); return m; });
    const mg = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); markMesh = [...Array(12)].map(() => { const m = new THREE.Mesh(mg, ringM('if(r>1.) discard; float e=smoothstep(.10,.0,abs(r-.94))+smoothstep(.16,0.,abs(r-k))*.8*step(r,.95)+.12*k; gl_FragColor=vec4(vec3(1.9,.45,.08)*e*(.35+k*.8),0.);')); m.frustumCulled = false; m.renderOrder = 17; m.visible = false; scene.add(m); return m; });
  }
  /* On ne dessine que ce qui se voit ; les ombres seulement de près. */
  const fd = V3(); function cull() {
    const c = View.camera.position; View.camera.getWorldDirection(fd); const one = (f, near, far, sh) => { if (!f.actor.visible) return; const x = f.pos.x - c.x, z = f.pos.z - c.z, d = Math.hypot(x, z), m = f.actor.mesh; m.castShadow = d < sh; m.visible = d < near || (d < far && (x * fd.x + z * fd.z) / d > .1); };
    for (const g of giants) one(g, 42, 135, 62); for (const h of husks) one(h, 9, 70, 26);
  }
  function update(dt, time) {
    for (const g of giants) g.update(dt); for (const h of husks) if (!h.gone) { h.update(dt); if (h.src && h.alive && h.pos.distanceTo(Hero.pos) > 62) { h.src.on = false; h.gone = true; h.actor.show(false); } }
    calm -= dt; if (calm < 0) { calm = .3; const fight = giantNear(Hero.pos, 45); for (const s of spawns) { if (s.dead || s.on) continue; const d = Math.hypot(s.x - Hero.pos.x, s.z - Hero.pos.z); if (d < 44 && d > (s.seen ? 20 : 0) && !fight) { const q = summon(s.x, s.z, s); if (!q) break; s.on = true; s.seen = true; } } }
    effects(dt, time);
  }
  function respawn() { for (const s of spawns) { s.dead = false; s.on = false; s.seen = true; } for (const h of husks) { h.gone = true; h.alive = false; h.actor.show(false); } for (const g of giants) if (g.alive) g.reset(); waves.length = rocks.length = tears.length = spikes.length = 0; for (const s of spawns) s.seen = false; }
  function summonBoss() { const g = new Giant('boss', 0, 0, 33, 13.5); giants.push(g); g.actor.u.uPulse.value = 0; g.wake(); return g; }
  return { giants, husks, spawns, waves, rocks, tears, spikes, build, cull, update, weak, strike, smite, blast, closest, pickLock, push, giantNear, respawn, summonBoss, KINDS, HITS };
})();
