'use strict';
/* Les alliés : Boulon le robot, les tourelles de poche et les murs réflexes. Ils servent en survie comme en farming. */

/* Boulon : un petit costaud à deux jambes, canon au bras droit, pince au bras gauche. */
function creerRobot() {
  const g = new THREE.Group(), M = g.mat = matCartoon({ rugueux: 0.32, force: 0.9 }), Z = [Math.PI / 2, 0, 0], X = [0, 0, Math.PI / 2];
  const bloc = (f, x = 0, y = 0, z = 0, dans = g) => { const a = new Atelier(); f(a); const m = a.maille(M); m.position.set(x, y, z); dans.add(m); return m; };
  g.corps = bloc(a => {
    a.add(boite(1.02, 0.86, 0.78, 0.26, 5), '#f4f7ff', { p: [0, 0.1, 0], bas: '#a9bbdf' }); a.add(boite(0.7, 0.46, 0.14, 0.07, 5), '#ffb52e', { p: [0, 0.12, 0.37], bas: '#e07a1f' });
    a.add(cyl(0.15, 0.15, 0.08, 18), '#24346e', { p: [0, 0.14, 0.44], r: Z }); a.add(boule(0.11, 14), '#5affe0', { p: [0, 0.14, 0.47], e: [1, 1, 0.6], lum: 2.4 });
    a.add(boite(1.08, 0.12, 0.82, 0.05), '#24346e', { p: [0, -0.28, 0] }); a.add(boite(0.6, 0.6, 0.3, 0.1, 5), '#3c50a0', { p: [0, 0.14, -0.48], haut: '#6f8bea' });
    [-1, 1].forEach(s => { a.add(cyl(0.1, 0.14, 0.4, 12), '#24346e', { p: [s * 0.17, -0.05, -0.66] }); a.add(boule(0.24, 16), '#ffb52e', { p: [s * 0.62, 0.3, 0], bas: '#e07a1f' }); a.add(tore(0.2, 0.035, 18, 6), '#ffffff', { p: [s * 0.74, 0.3, 0], r: [0, Math.PI / 2, 0] }); });
  }, 0, 1.02);
  g.tete = bloc(a => {
    a.add(boite(0.92, 0.58, 0.68, 0.24, 5), '#f4f7ff', { p: [0, 0.3, 0], bas: '#b6c5e6' }); a.add(boite(0.74, 0.36, 0.16, 0.11, 5), '#101a3c', { p: [0, 0.3, 0.29] });
    [-1, 1].forEach(s => { a.add(boite(0.13, 0.2, 0.05, 0.05, 5), '#5affe0', { p: [s * 0.17, 0.31, 0.375], lum: 3 }); a.add(cyl(0.13, 0.13, 0.12, 16), '#ffb52e', { p: [s * 0.48, 0.3, 0], r: X }); });
    a.add(cyl(0.022, 0.03, 0.3, 8), '#24346e', { p: [0.26, 0.72, -0.05] }); a.add(boule(0.07, 10), '#ff4b7a', { p: [0.26, 0.9, -0.05], lum: 2.6 }); a.add(boite(0.3, 0.07, 0.5, 0.03), '#ffb52e', { p: [-0.05, 0.6, 0] });
  }, 0, 0.56, 0, g.corps);
  /* Le canon tourne autour de l'épaule droite. */
  g.canon = bloc(a => {
    a.add(cyl(0.14, 0.16, 0.42, 14), '#3c50a0', { p: [0, -0.06, 0.18], r: Z }); a.add(cyl(0.21, 0.18, 0.34, 18), '#f4f7ff', { p: [0, -0.06, 0.46], r: Z }); a.add(tore(0.17, 0.045, 20, 8), '#5affe0', { p: [0, -0.06, 0.65], lum: 2 }); a.add(cyl(0.11, 0.11, 0.2, 14), '#101a3c', { p: [0, -0.06, 0.62], r: Z });
  }, -0.72, 0.28, 0, g.corps);
  g.pince = bloc(a => {
    a.add(cyl(0.11, 0.13, 0.4, 12), '#3c50a0', { p: [0, -0.2, 0.05], r: [0.25, 0, 0] }); a.add(boule(0.17, 14), '#f4f7ff', { p: [0, -0.42, 0.12] }); [-1, 1].forEach(s => a.add(boite(0.08, 0.26, 0.14, 0.04), '#ffb52e', { p: [s * 0.12, -0.6, 0.16], r: [0.2, 0, -s * 0.35] }));
  }, 0.72, 0.28, 0, g.corps);
  g.fusees = [-1, 1].map(s => bloc(a => { a.add(boite(0.3, 0.26, 0.5, 0.08, 5), '#ff4b5c', { bas: '#a01f3a' }); [-0.07, 0.07].forEach(x => a.add(cyl(0.055, 0.055, 0.06, 12), '#ffe23d', { p: [x, 0, 0.25], r: Z, lum: 1.4 })); }, s * 0.5, 0.66, -0.12, g.corps));
  g.jambes = [-1, 1].map(s => bloc(a => { a.add(cyl(0.1, 0.12, 0.4, 12), '#3c50a0', { p: [0, -0.2, 0] }); a.add(boite(0.36, 0.24, 0.56, 0.1, 5), '#ffb52e', { p: [0, -0.46, 0.08], bas: '#e07a1f' }); a.add(boite(0.38, 0.08, 0.6, 0.03), '#24346e', { p: [0, -0.55, 0.08] }); }, s * 0.26, 0.6));
  g.flamme = creerFlamme(0.13, 0.7, '#59d8ff'); g.flamme.rotation.x = Math.PI; g.flamme.position.set(0, -0.25, -0.62); g.corps.add(g.flamme);
  return g;
}
/* Tourelle de poche : trépied et tête pivotante à deux canons. */
function creerCanon() {
  const g = new THREE.Group(), M = g.mat = matCartoon({ rugueux: 0.35, force: 0.9 }), a = new Atelier(), b = new Atelier(), Z = [Math.PI / 2, 0, 0];
  for (let i = 0; i < 3; i++) { const m = new Mat4().makeRotationY(i / 3 * TAU); a.add(boite(0.16, 0.95, 0.18, 0.05), '#3c50a0', { p: [0, 0.4, 0.42], r: [0.7, 0, 0], m, haut: '#6f8bea' }); a.add(boite(0.36, 0.12, 0.4, 0.05), '#24346e', { p: [0, 0.06, 0.78], m }); }
  a.add(cyl(0.3, 0.36, 0.26, 18), '#ffb52e', { p: [0, 0.82, 0], bas: '#e07a1f' }); a.add(tore(0.31, 0.04, 22, 6), '#5affe0', { p: [0, 0.96, 0], r: Z, lum: 2 }); g.add(a.maille(M));
  b.add(boite(0.68, 0.52, 0.72, 0.18, 5), '#f4f7ff', { p: [0, 0.3, 0], bas: '#a9bbdf' }); b.add(boite(0.4, 0.2, 0.1, 0.05, 5), '#101a3c', { p: [0, 0.38, 0.35] }); b.add(boule(0.075, 12), '#ff4b5c', { p: [0, 0.38, 0.41], lum: 2.8 }); b.add(boite(0.3, 0.34, 0.2, 0.06), '#ffb52e', { p: [0, 0.3, -0.42] });
  [-1, 1].forEach(s => { b.add(cyl(0.085, 0.085, 0.8, 12), '#5a6684', { p: [s * 0.4, 0.26, 0.36], r: Z, haut: '#c0cce6' }); b.add(tore(0.09, 0.03, 14, 6), '#5affe0', { p: [s * 0.4, 0.26, 0.76], lum: 1.8 }); b.add(boite(0.18, 0.24, 0.4, 0.06), '#ffb52e', { p: [s * 0.4, 0.26, 0.02] }); });
  g.tete = b.maille(M); g.tete.position.y = 0.98; g.add(g.tete); return g;
}

class Robot {
  constructor(sc) { this.m = creerRobot(); this.m.visible = false; sc.add(this.m); this.d = v3(0, 1, 0); this.pos = v3(); this.c = v3(); this.v = v3(); this.cap = v3(0, 0, 1); this.alt = 0; this.la = false; this.tir = 0; this.gre = 2; this.soin = 6; this.pas = 0; this.t = 0; this.guet = 0; this.recul = 0; this.joie = 0; this.compte = 0; }
  arriver(P, d) { this.d.copy(d); this.alt = 0; this.v.set(0, 0, 0); P.point(d, 0, this.pos); this.la = true; JEU.fx.part.gerbe(P.point(d, 1), 26, ['#5affe0', '#ffffff', '#ffb52e'], 9, 0.6, 0.6, 0.05, { f: 2 }); Son.jouer('mur', 0.8); }
  maj(dt, n) {
    const J = JEU, P = J.planete, ici = n > 0 && P && J.mode === 'pied' && J.vivant; this.m.visible = !!ici; if (!ici) { this.la = false; return; }
    const j = J.joueur, h = this.d, lieu = a => glisser(j.up, v3().copy(j.cap).applyAxisAngle(j.up, a), 3.3, P.R); this.t += dt; this.guet -= dt; this.recul = Math.max(0, this.recul - dt * 6); this.joie = Math.max(0, this.joie - dt);
    const base = lieu(1.05), ecart = Math.acos(clamp(h.dot(j.up), -1, 1)) * P.R; if (!this.la || ecart > 42) this.arriver(P, base);
    if (this.guet < 0) { this.guet = 0.22; this.cible = J.allies.cible(this.c, 38); this.veine = this.cible || J.survie ? null : J.proches.filter(o => o.vif && o.minerai && o.p.distanceTo(j.pos) < 17).sort((a, b) => a.p.distanceToSquared(this.pos) - b.p.distanceToSquared(this.pos))[0]; }
    if (this.cible && this.cible.mort) this.cible = null; if (this.veine && !this.veine.vif) this.veine = null;
    /* En combat il s'avance entre le joueur et l'ennemi, sans trop s'éloigner. */
    let but = base; const vise = this.cible ? this.cible.centre(v3()) : this.veine ? v3().copy(this.veine.p).addScaledVector(this.veine.d, this.veine.yc) : null;
    if (this.cible) { const t = v3().copy(vise).sub(j.pos).addScaledVector(j.up, -v3().copy(vise).sub(j.pos).dot(j.up)); const l = t.length(); if (l > 1) but = glisser(j.up, t.multiplyScalar(1 / l).applyAxisAngle(j.up, 0.45), Math.min(7.5, l * 0.45), P.R); }
    const v = v3().copy(but).sub(h).multiplyScalar(P.R); v.addScaledVector(h, -v.dot(h)); const l = v.length(); if (l > 0.7) v.multiplyScalar(Math.min(15, l * 2.6) / l); else v.set(0, 0, 0);
    this.v.addScaledVector(h, -this.v.dot(h)).lerp(v, 1 - Math.exp(-6 * dt)); h.addScaledVector(this.v, dt / P.R).normalize();
    for (const o of J.proches) if (o.vif && o.r > 0.3 && this.alt < o.h) { const x = _i1.copy(P.point(h, 0, _i2)).sub(o.p); x.addScaledVector(h, -x.dot(h)); const k = x.length(), m = o.r + 0.6; if (k < m && k > 0.01) h.addScaledVector(x, (m - k) / k / P.R).normalize(); }
    const vole = j.haut > 2.4 || P.mouille(h); this.alt = amorti(this.alt, vole ? Math.max(1, j.haut * 0.85) : 0, 5, dt); if (this.alt < 0.02) this.alt = 0; P.point(h, this.alt, this.pos); this.c.copy(this.pos).addScaledVector(h, 1.25);
    const vit = this.v.length(), face = vise ? v3().copy(vise).sub(this.c) : vit > 1.5 ? this.v.clone() : j.cap.clone(); face.addScaledVector(h, -face.dot(h)); if (face.lengthSq() > 1e-4) this.cap.lerp(face.normalize(), 1 - Math.exp(-10 * dt)); this.cap.addScaledVector(h, -this.cap.dot(h)).normalize();
    /* Pose. */
    const m = this.m; m.position.copy(this.pos); repere(h, this.cap, m.quaternion); this.pas += dt * vit * 1.7; const k = this.alt > 0.3 ? 0 : clamp(vit / 5);
    m.jambes.forEach((o, i) => { o.rotation.x = this.alt > 0.3 ? 0.5 : Math.sin(this.pas + i * Math.PI) * 0.8 * k; }); m.corps.position.y = 1.02 + Math.abs(Math.sin(this.pas)) * 0.09 * k + Math.sin(this.t * 2.4) * 0.025 + Math.abs(Math.sin(this.joie * 9)) * 0.35; m.corps.rotation.set(clamp(vit / 15) * 0.22, 0, Math.sin(this.pas) * 0.07 * k);
    m.tete.rotation.y = vise ? 0 : Math.sin(this.t * 0.9) * 0.4; m.pince.rotation.x = Math.sin(this.pas) * 0.7 * k - (this.joie > 0 ? 2.4 : 0); m.canon.rotation.x = vise ? -Math.asin(clamp(v3().copy(vise).sub(this.c).normalize().dot(h), -0.9, 0.9)) : 0.7; m.canon.position.z = -this.recul * 0.14; m.flamme.visible = this.alt > 0.3; m.fusees.forEach(f => { f.visible = n > 1; }); m.scale.setScalar(1 + Math.min(5, n - 1) * 0.05);
    /* Tir, grenades, soins. */
    this.tir -= dt; this.gre -= dt; this.soin -= dt; const ech = J.durete(), roq = J.pouv.escouade;
    if (vise && this.tir <= 0 && J.degage(this.c, vise)) {
      this.tir = 0.27 / (1 + 0.1 * Math.min(6, n - 1)); this.recul = 1; m.updateMatrixWorld(true); const b = m.canon.localToWorld(v3(0, -0.06, 0.8)), d = v3().copy(vise); if (this.cible && this.cible.v) d.addScaledVector(this.cible.v, b.distanceTo(vise) / 120); d.sub(b).normalize();
      const r = roq && ++this.compte % 4 === 0; J.proj.tirer(r ? 'missile' : 'clou', b, d.multiplyScalar(r ? 60 : 120), { ami: true, deg: (r ? 26 : 8 + 3 * n) * ech, vie: r ? 1 : 0.5, zone: r ? 3.4 : 0, src: 'robot' }); J.fx.part.emettre(b, v3(), '#5affe0', 0.07, 1.1, 0.2, { f: 2.2 }); Son.jouer('plasma', 0.28);
    }
    if (n > 1 && this.cible && this.gre <= 0 && this.c.distanceTo(vise) < 32) { this.gre = 4.6; const b = v3().copy(this.c).addScaledVector(h, 0.7), d = v3().copy(vise).sub(b), t = Math.min(1.1, d.length() / 42); J.proj.tirer('nova', b, d.normalize().multiplyScalar(42).addScaledVector(h, 7 * t), { ami: true, deg: (26 + 9 * n) * ech, zone: 4.6, vie: 2, poids: 14, src: 'robot' }); Son.jouer('nova', 0.5); }
    if (n > 2 && this.soin <= 0 && (J.bouclier < J.bouclierMax() || J.pv < J.pvMax())) { this.soin = 8; const s = 12 + 3 * n; if (J.bouclier < J.bouclierMax()) J.bouclier = Math.min(J.bouclierMax(), J.bouclier + s); else J.pv = Math.min(J.pvMax(), J.pv + s); J.rayons.trait(this.c, j.c, '#62e35a', 0.06, 0.35); J.fx.part.gerbe(j.c, 10, ['#62e35a', '#ffffff'], 4, 0.6, 0.4, 0.05, { f: 1.8 }); Son.jouer('soin', 0.5); }
  }
}

class Canon {
  constructor(sc, i) { this.i = i; this.m = creerCanon(); this.m.visible = false; sc.add(this.m); this.etat = 'absent'; this.d = v3(0, 1, 0); this.pos = v3(); this.cap = v3(0, 0, 1); this.t = 0; this.tir = 0; this.cote = 0; this.compte = 0; }
  poser() {
    const J = JEU, P = J.planete, j = J.joueur; let d = null;
    for (let k = 0; k < 24 && !d; k++) { const c = glisser(j.up, tangenteAuHasard(j.up), rand(5, 9), P.R), p = P.point(c); if (!P.mouille(c) && P.pente(c) < 0.6 && !J.proches.some(o => o.vif && o.r > 0 && o.p.distanceTo(p) < o.r + 1.3) && !J.allies.canons.some(o => o !== this && o.etat === 'pret' && o.pos.distanceTo(p) < 4)) d = c; }
    if (!d) return; this.d.copy(d); this.etat = 'tombe'; this.alt = 34; this.cap.copy(tangenteAuHasard(d)); this.m.visible = true; this.m.scale.setScalar(1);
  }
  maj(dt, n) {
    const J = JEU, P = J.planete, ok = n > this.i && P && J.mode === 'pied' && J.vivant;
    if (!ok) { this.m.visible = false; this.etat = 'absent'; return; }
    if (this.etat === 'absent') { this.poser(); return; }
    this.t += dt; this.m.position.copy(P.point(this.d, this.alt, this.pos)); repere(this.d, this.cap, this.m.quaternion);
    if (this.etat === 'tombe') { this.alt -= dt * 62; J.fx.part.emettre(this.pos, v3(), '#5affe0', 0.35, 0.8, 0.1, { f: 1.6 }); if (this.alt <= 0) { this.alt = 0; this.etat = 'pret'; J.fx.poussiere(P.point(this.d, 0.2), P.def.sol, 10, 0.8); J.fx.onde(P.point(this.d, 0.3), this.d, 3.5, '#5affe0', 0.4); Son.jouer('sol', 1); } return; }
    if (this.etat === 'replie') { const k = this.m.scale.x - dt * 3; this.m.scale.setScalar(Math.max(0.01, k)); if (k <= 0) this.etat = 'absent'; return; }
    if (this.pos.distanceTo(J.joueur.pos) > 34) { this.etat = 'replie'; return; }
    const o = v3().copy(this.pos).addScaledVector(this.d, 1.3), e = J.allies.cible(o, 34); this.tir -= dt; this.m.tete.position.y = 0.98 + Math.sin(this.t * 2) * 0.02;
    if (!e) { this.m.tete.rotation.set(0, Math.sin(this.t * 0.8) * 0.9, 0); return; }
    const c = e.centre(v3()), D = v3().copy(c).sub(o).normalize(), q = this.m.quaternion.clone().invert(), l = v3().copy(D).applyQuaternion(q); this.m.tete.rotation.set(0, 0, 0); this.m.tete.rotation.order = 'YXZ'; this.m.tete.rotation.y = Math.atan2(l.x, l.z); this.m.tete.rotation.x = -Math.asin(clamp(l.y, -0.9, 0.9));
    if (this.tir > 0 || !J.degage(o, c)) return; this.tir = 0.36; this.cote ^= 1; this.m.updateMatrixWorld(true);
    const b = this.m.tete.localToWorld(v3(this.cote ? 0.4 : -0.4, 0.26, 0.8)), r = J.pouv.escouade && ++this.compte % 4 === 0; J.proj.tirer(r ? 'missile' : 'clou', b, c.sub(b).normalize().multiplyScalar(r ? 60 : 115), { ami: true, deg: (r ? 28 : 9 + 3 * n) * J.durete(), vie: r ? 1 : 0.45, zone: r ? 3.4 : 0, src: 'canon' });
    J.fx.part.emettre(b, v3(), '#ffb52e', 0.08, 1.2, 0.2, { f: 2.2 }); Son.jouer('laser', J.volume(b) * 0.35);
  }
}

class Allies {
  constructor(sc) { this.robot = new Robot(sc); this.canons = [0, 1, 2].map(i => new Canon(sc, i)); this.repos = 0; }
  /* Niveau du robot : pouvoirs de la partie et améliorations de l'atelier s'ajoutent. */
  nivRobot() { return (JEU.pouv.robot || 0) + (JEU.niv.robot || 0); }
  vider() { this.robot.la = false; this.robot.m.visible = false; this.robot.cible = this.robot.veine = null; this.canons.forEach(c => { c.etat = 'absent'; c.m.visible = false; }); }
  /* Les alliés ne réveillent pas un camp endormi : ils attendent que le combat ait commencé. */
  cible(p, r) {
    const J = JEU, l = [], j = J.joueur; for (const e of J.ennemis) if (!e.mort && !e.cache && e.alerte) l.push(e);
    if (j.vientDeTirer > 0) for (const f of J.foreuses) if (!f.mort) l.push(f); if (J.boss && !J.boss.mort && !['dort', 'meurt'].includes(J.boss.etat)) l.push(J.boss);
    let b = null, s = r; for (const e of l) { const d = e.centre(_i1).distanceTo(p) - (e.e.r || 3); if (d < s && J.degage(p, e.centre(v3()))) { s = d; b = e; } } return b;
  }
  /* Des murs sortent de terre du côté du danger. */
  dresser(k) {
    const J = JEU, j = J.joueur, P = J.planete; if (!P || J.mode !== 'pied' || !J.vivant || j.haut > 2.5) return; const e = J.ennemis.filter(x => !x.mort && x.alerte).sort((a, b) => a.pos.distanceToSquared(j.pos) - b.pos.distanceToSquared(j.pos))[0], t = e ? v3().copy(e.pos).sub(j.pos) : j.cap.clone(); t.addScaledVector(j.up, -t.dot(j.up)); if (t.lengthSq() < 0.01) t.copy(j.cap); t.normalize();
    for (let i = 0; i < k; i++) { const a = (i - (k - 1) / 2) * 1.12, c = t.clone().applyAxisAngle(j.up, a), d = glisser(j.up, c, 4.6, P.R), R = P.sol(d) - 0.12, p = v3().copy(d).multiplyScalar(R).add(P.pos); if (J.murs.some(m => m.pos.distanceTo(p) < 1.6)) continue; const m = new Piece('mur', p, d, c.addScaledVector(d, -c.dot(d)).normalize()); m.d = d.clone(); m.R = R; J.murs.push(m); if (J.murs.length > MAX_PIECES) J.murs[0].blesser(1e9); J.fx.poussiere(p, P.def.sol, 6, 0.7); }
    Son.jouer('mur');
  }
  /* Appelé quand le joueur encaisse. */
  coup() { const J = JEU, n = J.pouv.fort; if (!n || this.repos > 0 || J.pv + J.bouclier > (J.pvMax() + J.bouclierMax()) * 0.6) return; this.repos = 16 - n * 3; this.dresser(1 + n); J.ui.annonce('Murs réflexes'); }
  maj(dt) { this.repos -= dt; const n = this.nivRobot(); this.robot.maj(dt, n); this.canons.forEach(c => c.maj(dt, JEU.pouv.canon || 0)); }
}
