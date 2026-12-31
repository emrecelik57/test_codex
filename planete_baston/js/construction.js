'use strict';
/* Ce que le joueur pose ou lance : murs, rampes, tours, câble du grappin, trous noirs. */

/* `max` : combien tiennent debout en même temps. `delai` : attente avant la pièce suivante. `vie` : secondes avant de s'éteindre. */
const PIECES = {
  mur: { nom: 'Mur', cout: 12, pv: 150, max: 4, delai: 0.5, vie: 20 },
  rampe: { nom: 'Rampe', cout: 10, pv: 180, max: 6, delai: 0.2, vie: 40 },
  tour: { nom: 'Tour', cout: 60, pv: 360, max: 2, delai: 1.2, vie: 0 },
};
const RAMPE = { l: 2.4, h: 3.4 };
const _p1 = v3(), _p2 = v3(), _p3 = v3();

/* Une pièce a sa base à l'origine locale, Y vers le haut et Z vers l'avant du constructeur. Elle arrête les tirs ennemis, jamais ceux du joueur. */
class Piece {
  constructor(type, pos, up, cap) {
    Object.assign(this, { type, pos: pos.clone(), up: up.clone(), cap: cap.clone(), t: 0, tir: rand(0.6), flash: 0 });
    this.pv = this.max = PIECES[type].pv;
    this.camp = 0; this.couleurs = null; this.batirModele();
    this.m.position.copy(pos); repere(up, cap, this.m.quaternion); this.inv = this.m.quaternion.clone().invert();
    JEU.sc.add(this.m); this.maj(0);
  }
  batirModele() {
    if (this.type === 'mur') { this.m = creerMur(); return; }
    Piece.geo.rampe = Piece.geo.rampe || creerRampe(); this.mat = matCartoon({ rugueux: 0.6 }); this.m = new THREE.Mesh(Piece.geo.rampe, this.mat); this.m.castShadow = this.m.receiveShadow = true;
  }
  local(p, s) { return s.copy(p).sub(this.pos).applyQuaternion(this.inv); }
  get pousse() { return clamp(this.t / 0.17); }
  /* Hauteur du dessus sous le point local l, ou null si on n'est pas au-dessus de la pièce. */
  dessus(l) {
    const x = Math.abs(l.x), z = Math.abs(l.z);
    if (this.type === 'mur') return x < 2.4 && z < 0.55 ? 3.32 : null;
    return x < 2.25 && z < RAMPE.l + 0.1 ? clamp((l.z + RAMPE.l) / (RAMPE.l * 2)) * RAMPE.h : null;
  }
  /* Surface sur laquelle le joueur peut marcher : jamais trop haute pour ses pieds. */
  marche(l) { const h = this.dessus(l); return h !== null && h <= l.y + 0.8 ? h : null; }
  /* Repousse le joueur hors du volume ; renvoie la correction locale ou null. */
  bloque(l) {
    if (l.y < -1) return null;
    if (this.type === 'mur') return Math.abs(l.x) < 2.45 && Math.abs(l.z) < 0.6 && l.y < 2.5 ? _p3.set(0, 0, (l.z >= 0 ? 0.6 : -0.6) - l.z) : null;
    const lx = 2.35, lz = RAMPE.l + 0.35; if (Math.abs(l.x) > lx || Math.abs(l.z) > lz) return null;
    const h = this.dessus(l) ?? RAMPE.h, e = h - l.y; if (e < 0.8 || e > 2.1) return null;
    const dx = lx - Math.abs(l.x), dz = lz - l.z; return dx < dz ? _p3.set(l.x >= 0 ? dx : -dx, 0, 0) : _p3.set(0, 0, dz);
  }
  touche(a, dir, L) {
    const p = this.local(a, _p1), d = _p2.copy(dir).applyQuaternion(this.inv);
    if (this.type === 'mur') {
      if (Math.abs(d.z) < 1e-5) return -1;
      const t = -p.z / d.z, x = p.x + d.x * t, y = p.y + d.y * t; return t >= 0 && t <= L && Math.abs(x) < 2.3 && y > -0.3 && y < 3.4 ? t : -1;
    }
    const k = RAMPE.h / (RAMPE.l * 2), n = d.y - k * d.z; if (Math.abs(n) < 1e-5) return -1;
    const t = (k * (p.z + RAMPE.l) - p.y) / n, x = p.x + d.x * t, z = p.z + d.z * t; return t >= 0 && t <= L && Math.abs(x) < 2.1 && Math.abs(z) < RAMPE.l ? t : -1;
  }
  milieu(s) { return s.copy(this.pos).addScaledVector(this.up, 1.6); }
  /* Les murs et les rampes s'usent tout seuls : ils servent à passer un moment difficile, pas à s'enfermer. */
  user() { const v = PIECES[this.type].vie; if (v && this.t > v) { this.blesser(1e9); return 1; } return v ? clamp((this.t - v + 4) / 4) * (0.55 + 0.45 * Math.sin(this.t * 14)) : 0; }
  maj(dt) {
    this.t += dt; const k = this.pousse, u = this.user(); if (this.mort) return;
    this.m.scale.set(1, Math.max(0.02, k * (1 + Math.sin(k * Math.PI) * 0.25)), 1);
    if (this.mat) { this.flash = Math.max(0, this.flash - dt * 6); this.mat.u.uFlash.value = this.flash * 0.5; const v = Math.min(this.pv / this.max, 1 - u * 0.7); this.mat.color.setRGB(1, 0.45 + 0.55 * v, 0.4 + 0.6 * v); }
    else this.m.u.uD.value = Math.max(1 - this.pv / this.max, u * 0.8);
  }
  blesser(d) {
    if (this.mort) return; this.pv -= d; this.flash = 1;
    if (this.pv <= 0) { const c = this.milieu(v3()); this.retirer(); JEU.fx.part.gerbe(c, 26, ['#38d8ff', '#ffffff', '#ffd49a'], 8, 0.6, 0.45, 0.05, { f: 1.6 }); JEU.fx.deb.jeter(c, this.type === 'tour' ? 22 : 9, this.couleurs || ['#e9eef5', '#ffd83d', '#f0c88a'], 7, this.type === 'tour' ? 0.5 : 0.32); Son.jouer('casse', 0.6); }
  }
  retirer() { this.mort = true; JEU.sc.remove(this.m); if (this.mat) this.mat.dispose(); }
  /* Pose une pièce ; au-delà du maximum, la plus ancienne du même type (et du même camp) se replie. */
  static poser(type, p, d, cap, R, camp = 0) {
    const J = JEU, m = type === 'tour' ? new Tour(p, d, cap) : new Piece(type, p, d, cap); m.d = d.clone(); m.R = R; m.camp = camp; J.murs.push(m);
    const l = J.murs.filter(x => !x.mort && x.type === type && x.camp === camp), n = PIECES[type].max + (J.pouv.bastion ? 1 : 0); if (l.length > n) l[0].blesser(1e9); return m;
  }
}
Piece.geo = {};

/* ---------- Câble du grappin ---------- */
class Cable {
  constructor(sc) {
    this.g = new THREE.Group(); this.g.visible = false; sc.add(this.g);
    this.fil = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 7, 1, true).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: new Color('#5affe0').multiplyScalar(1.8) }));
    const a = new Atelier(); a.add(boule(0.16, 12), '#ffd83d', { lum: 0.6 });
    for (let i = 0; i < 3; i++) { const t = i / 3 * TAU; a.add(cone(0.07, 0.42, 6), '#ffffff', { p: [Math.cos(t) * 0.17, 0.12, Math.sin(t) * 0.17], r: [Math.sin(t) * 0.7, 0, -Math.cos(t) * 0.7], lum: 0.5 }); }
    this.croc = new THREE.Mesh(a.fin(), MAT.brillant); this.g.add(this.fil, this.croc); this.fil.frustumCulled = false;
  }
  tendre(a, b) {
    const d = _p1.copy(b).sub(a), l = d.length(); if (l < 0.05) return; d.multiplyScalar(1 / l); this.g.visible = true;
    this.fil.position.copy(a); this.fil.quaternion.setFromUnitVectors(_Y, d); this.fil.scale.set(1, l, 1); this.croc.position.copy(b); this.croc.quaternion.copy(this.fil.quaternion);
  }
  cacher() { this.g.visible = false; }
}

/* ---------- Rayons brefs : sniper, éclairs, visées ennemies ---------- */
class Rayons {
  constructor(sc) {
    this.l = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(Rayons.geo, matLueur('#fff', 1)); m.visible = false; m.renderOrder = 5; m.frustumCulled = false; sc.add(m); return { m, t: 0, d: 1, e: 1 }; }); this.i = 0;
  }
  trait(a, b, c, e = 0.06, d = 0.2) {
    const o = this.l[this.i = (this.i + 1) % this.l.length], v = _p1.copy(b).sub(a), l = v.length(); if (l < 0.01) return;
    o.m.position.copy(a); o.m.quaternion.setFromUnitVectors(_Y, v.multiplyScalar(1 / l)); o.l = l; o.e = e; o.t = o.d = d; o.neuf = true; o.m.material.color.set(c).multiplyScalar(2.6); o.m.visible = true; o.m.scale.set(e, l, e);
  }
  eclair(a, b, c = '#8fd8ff') {
    const n = 4, p = v3().copy(a), q = v3(), l = a.distanceTo(b);
    for (let i = 1; i <= n; i++) { q.lerpVectors(a, b, i / n); if (i < n) q.add(_p2.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(l * 0.11)); this.trait(p, q, c, 0.07, 0.17); p.copy(q); }
  }
  /* Un trait s'affiche au moins une image, même quand le téléphone tourne à 30 images par seconde. */
  maj(dt) { for (const o of this.l) if (o.m.visible) { if (o.neuf) { o.neuf = false; o.m.material.opacity = 1; continue; } o.t -= dt; if (o.t <= 0) { o.m.visible = false; continue; } const k = o.t / o.d; o.m.scale.set(o.e * k, o.l, o.e * k); o.m.material.opacity = k; } }
}
Rayons.geo = new THREE.CylinderGeometry(1, 1, 1, 7, 1, true).translate(0, 0.5, 0);

/* ---------- Trou noir : aspire les ennemis, puis implose ---------- */
class TrouNoir {
  constructor(p, deg) {
    const J = JEU, P = J.planete; this.pos = p.clone(); this.deg = deg; this.t = 0; this.duree = 2.7; this.r = 13; this.tic = 0;
    this.up = P ? P.haut(p, v3()) : v3(0, 1, 0); if (P) { const a = P.altitude(p); if (a < 2.6) this.pos.addScaledVector(this.up, 2.6 - a); }
    this.g = new THREE.Group(); this.g.position.copy(this.pos); this.g.quaternion.setFromUnitVectors(_Y, this.up);
    const noir = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshBasicMaterial({ color: '#07030f' })); this.g.add(noir);
    this.disques = [['#b06bff', 1.25, 2.3, 0.3], ['#ff7be0', 1.6, 1.9, -0.45], ['#6fdcff', 2.1, 2.25, 0.1]].map(([c, a, b, i]) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 48), matLueur(c, 1.7)); m.rotation.x = Math.PI / 2 + i; m.renderOrder = 5; this.g.add(m); return m; });
    J.sc.add(this.g); Son.jouer('aspire');
  }
  maj(dt) {
    const J = JEU; this.t += dt; const k = Math.min(1, this.t * 4) * (this.t > this.duree - 0.25 ? Math.max(0, (this.duree - this.t) / 0.25) : 1);
    this.g.scale.setScalar(Math.max(0.01, k * (1.15 + Math.sin(this.t * 17) * 0.05))); this.disques.forEach((d, i) => { d.rotation.z += dt * (7 - i * 2); });
    for (let i = 0; i < 2; i++) { const v = v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), p = v3().copy(this.pos).addScaledVector(v, rand(5, 10)); J.fx.part.emettre(p, v.multiplyScalar(-17), pioche(['#b06bff', '#ff7be0', '#6fdcff']), 0.42, 0.4, 0.05, { f: 2 }); }
    this.tic -= dt; const tic = this.tic < 0; if (tic) this.tic = 0.3;
    for (const e of [...J.ennemis]) {
      if (e.mort || !e.aspirer) continue; const d = e.centre(_p1).distanceTo(this.pos);
      if (d < this.r + e.e.r) { e.aspirer(this.pos, dt); if (tic && d < 6) J.frapper({ type: 'ennemi', o: e }, this.deg * 0.16, e.centre(v3()), true, 'trou'); }
    }
    for (const b of J.butins.l) { const d = _p1.copy(this.pos).sub(b.m.position), l = d.length(); if (l < this.r) b.v.addScaledVector(d, 60 * dt / (l || 1)); }
    if (this.t < this.duree) return true;
    J.sc.remove(this.g); J.fx.explosion(this.pos, 1.9, ['#e0b8ff', '#b06bff', '#6fdcff'], { debris: 12, couleurs: ['#b06bff', '#33255f', '#ffffff'] }); J.degatsZone(this.pos, 8, this.deg * 1.5, false, 'trou'); return false;
  }
  retirer() { JEU.sc.remove(this.g); }
}
