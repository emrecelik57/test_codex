'use strict';
/* Le héros à pied : gravité sphérique, course, jetpack, planeur, glissade, armes et murs. */

const ARMES = [
  { nom: 'Sulfateuse Moulinette', court: 'Moulinette', deg: 9, cadence: 17, ecart: 0.02, vit: 165, son: 'plasma', chauffe: 0.0092 },
  { nom: 'Pompe Bourrasque', court: 'Bourrasque', deg: 12, plombs: 9, cadence: 1.35, ecart: 0.062, vit: 120, son: 'pompe', chargeur: 6, recharge: 1.5 },
  { nom: 'Lance-Nova', court: 'Lance-Nova', deg: 105, cadence: 1.5, ecart: 0.004, vit: 46, son: 'nova', chargeur: 4, recharge: 1.9, zone: 6.5 },
];
const PUISSANCE = [1, 1.28, 1.6, 2, 2.5];

class Joueur {
  constructor(sc, tenue) {
    this.sc = sc;
    this.pos = v3(); this.v = v3(); this.up = v3(0, 1, 0); this.cap = v3(0, 0, 1); this.face = v3(0, 0, 1); this.c = v3();
    this.tangage = 0; this.vr = 0; this.alt = 0; this.auSol = true; this.carb = 1; this.arme = 0;
    this.etats = ARMES.map(a => ({ chauffe: 0, grille: false, balles: a.chargeur || 0, recharge: 0, delai: 0 }));
    this.tourne = 0; this.tir = 0; this.dash = 0; this.dashDelai = 0; this.jet = 0; this.plane = false; this.pas = 0; this.zoom = 0; this.saut = 0; this.brule = 0; this.look = v3(0, 0, 1);
    this.habiller(tenue);
  }
  habiller(t) {
    if (this.perso) this.sc.remove(this.perso.racine);
    this.perso = new Perso(t);
    this.sc.add(this.perso.racine);
  }
  poser(P, d, cap, alt = 0) {
    this.up.copy(d); P.point(d, alt, this.pos);
    this.cap.copy(cap).addScaledVector(d, -cap.dot(d)).normalize(); this.face.copy(this.cap);
    this.v.set(0, 0, 0); this.vr = 0; this.alt = alt; this.auSol = alt < 0.05; this.c.copy(this.pos).addScaledVector(this.up, 1.15);
  }
  droite(s) { return s.crossVectors(this.cap, this.up); }
  regard() { return this.look.copy(this.cap).multiplyScalar(Math.cos(this.tangage)).addScaledVector(this.up, Math.sin(this.tangage)); }

  maj(dt, C) {
    const J = JEU, P = J.planete, h = P.haut(this.pos, this.up);
    this.cap.addScaledVector(h, -this.cap.dot(h)).normalize();
    const s = lerp(1, 0.55, this.zoom);
    this.cap.applyAxisAngle(h, -C.dx * s); this.tangage = clamp(this.tangage - C.dy * s, -1.25, 1.3);
    const dr = this.droite(v3());

    /* Déplacement horizontal. */
    const veut = v3().addScaledVector(this.cap, C.z).addScaledVector(dr, C.x);
    if (veut.lengthSq() > 1) veut.normalize();
    const d0 = _i1.copy(this.pos).sub(P.pos).normalize(), eau = this.alt < 0.3 && P.mouille(d0);
    const tire = C.tir && !this.plane;
    let vit = (C.court && !this.zoom && C.z > -0.1 ? 12.5 : 8.2) * (tire && this.arme === 0 ? 0.82 : 1) * (eau ? 0.62 : 1) * lerp(1, 0.62, this.zoom);
    if (this.plane) vit = 18;
    this.dash -= dt; this.dashDelai -= dt;
    if (C.dash && this.dashDelai <= 0) { this.dash = 0.24; this.dashDelai = 1.1; this.dirDash = veut.lengthSq() > 0.1 ? veut.clone().normalize() : this.cap.clone(); Son.jouer('dash'); }
    this.v.addScaledVector(h, -this.v.dot(h));
    if (this.dash > 0) { this.v.copy(this.dirDash.addScaledVector(h, -this.dirDash.dot(h)).normalize()).multiplyScalar(30); J.fx.part.emettre(this.c, v3(), J.tenue().c4, 0.3, 1.1, 0.1, { f: 1.4 }); }
    else this.v.lerp(veut.multiplyScalar(vit), 1 - Math.exp(-(this.auSol ? 12 : this.plane ? 2.2 : 4) * dt));

    /* Saut, sac-fusée, planeur. */
    this.jet = 0; this.saut -= dt;
    if (C.sautAppuye) this.saut = 0.13;
    if (this.saut > 0 && this.auSol) { this.vr = 11; this.auSol = false; this.saut = 0; Son.jouer('saut'); }
    if (!this.auSol) {
      const jetMax = J.jetMax();
      if (C.saut && this.vr < 6.5 && this.carb > 0 && !this.plane) { this.vr = Math.min(9.5, this.vr + 52 * dt); this.carb -= dt / jetMax; this.jet = 1; J.fx.part.gerbe(_i1.copy(this.pos).addScaledVector(h, 0.9).addScaledVector(this.face, -0.35), 1, ['#59d8ff', '#ffffff'], 1.6, 0.35, 0.42, 0.06, { f: 1.8, dir: h.clone().negate(), pousse: 4 }); }
      const ouvre = this.alt > 9 && this.alt < 40 && this.vr < -9;
      if (ouvre && !this.plane) { this.plane = true; Son.jouer('dash', 0.8); }
      if (this.plane && (this.alt < 2.2 || C.sautAppuye)) { this.plane = false; }
      this.vr -= 25 * dt;
      if (this.plane) this.vr = amorti(this.vr, C.z > 0.3 ? -8.5 : -5.5, 5, dt);
      this.vr = Math.max(this.vr, -34);
    } else this.carb = Math.min(1, this.carb + dt * 0.9);

    /* Intégration sur la sphère. */
    const r0 = this.pos.distanceTo(P.pos), av = P.sol(d0), d = _i2.copy(this.pos).addScaledVector(this.v, dt).sub(P.pos).normalize();
    let sol = P.sol(d);
    const monte = (sol - av) / Math.max(0.02, this.v.length() * dt);
    if (this.auSol && monte > 1.1) { d.lerp(d0, clamp((monte - 1.1) * 0.35, 0, 0.75)).normalize(); sol = P.sol(d); }
    for (const m of J.murs) { const l = m.local(this.pos, _i3); if (Math.abs(l.x) < 2.4 && Math.abs(l.z) < 0.55 && l.y > 3) sol = Math.max(sol, m.pos.distanceTo(P.pos) + 3.32); }
    let r = r0 + this.vr * dt;
    if (this.auSol) { if (sol > r0 - 0.35 - this.v.length() * dt * 1.3) { r = sol; this.vr = 0; } else { this.auSol = false; r = r0; } }
    if (r <= sol) {
      if (!this.auSol) { const choc = -this.vr; this.perso.atterri = clamp(choc / 16); if (choc > 7) { Son.jouer(eau ? 'plouf' : 'sol', clamp(choc / 18)); J.fx.poussiere(P.point(d, 0.15), eau ? '#e8fbff' : P.def.sol, 7, 0.45); if (choc > 20) J.fx.trembler(0.4); } }
      r = sol; this.vr = 0; this.auSol = true; this.plane = false;
    }
    this.pos.copy(d).multiplyScalar(r).add(P.pos); h.copy(d); this.alt = r - sol;
    this.collisions(P, h);

    /* Lave et acide. */
    this.brule -= dt;
    if (P.def.eau !== 'eau' && this.alt < 0.4 && P.mouille(h) && this.brule < 0) {
      this.brule = 0.5; J.blesser(P.def.eau === 'lave' ? 14 : 9, this.pos, true); this.vr = 14; this.auSol = false; Son.jouer('surchauffe', 0.7);
      J.fx.part.gerbe(this.pos, 14, P.def.merCol, 7, 0.6, 0.7, 0.1, { f: 2, dir: h, pousse: 1, g: 14 });
    }
    /* Pas. */
    const vh = this.v.length();
    if (this.auSol && vh > 2) { this.pas += dt * vh; if (this.pas > 3.1) { this.pas = 0; Son.jouer(eau ? 'plouf' : 'pas', eau ? 0.35 : 1); J.fx.poussiere(this.pos, eau ? '#e8fbff' : P.def.sol, vh > 10 ? 3 : 1, 0.28); } }

    this.zoom = amorti(this.zoom, C.vise && !this.plane ? 1 : 0, 12, dt);
    this.c.copy(this.pos).addScaledVector(h, 1.15);
    this.armer(dt, C, tire);
    this.pose(dt, tire);
  }

  collisions(P, h) {
    const J = JEU, pousse = (c, m) => { const l = _i1.copy(this.pos).sub(c); l.addScaledVector(h, -l.dot(h)); const k = l.length(); if (k < m && k > 1e-3) { this.pos.addScaledVector(l, (m - k) / k); const n = l.multiplyScalar(1 / k), vn = this.v.dot(n); if (vn < 0) this.v.addScaledVector(n, -vn); return true; } };
    for (const o of J.proches) {
      if (!o.vif) continue;
      if (o.ressort) { if (this.vr <= 0.1 && this.alt < 1.7 * o.e && this.pos.distanceTo(o.p) < 2.2 * o.e) { this.vr = 23; this.auSol = false; this.carb = 1; this.plane = false; o.rebond = 1; J.rebonds.add(o); Son.jouer('ressort'); J.fx.onde(_i2.copy(o.p).addScaledVector(h, 1.4).clone(), h, 3.2, '#ff8a6a', 0.4); } continue; }
      if (o.r > 0 && this.alt < o.h) pousse(o.p, o.r + 0.42);
    }
    for (const f of J.foreuses) if (!f.mort && this.alt < 7) pousse(f.pos, 3);
    if (J.navette.etat === 'sol' && this.alt < 2.4) pousse(J.navette.pos, 2.5);
    for (const m of J.murs) { const l = m.local(this.pos, _i3); if (Math.abs(l.x) < 2.45 && Math.abs(l.z) < 0.6 && l.y > -0.8 && l.y < 3) { const s = l.z >= 0 ? 1 : -1, n = _i1.set(0, 0, 1).applyQuaternion(m.m.quaternion).multiplyScalar(s); this.pos.addScaledVector(n, 0.6 - Math.abs(l.z)); const vn = this.v.dot(n); if (vn < 0) this.v.addScaledVector(n, -vn); } }
    if (J.boss && !J.boss.mort) { const l = _i1.copy(this.pos).sub(J.boss.pos), k = l.length(); if (k < 5.8) { this.pos.addScaledVector(l, (5.8 - k) / k); } }
  }

  choisir(i) {
    if (i === this.arme || JEU.niv['arme' + i] < 0) return;
    this.arme = i; this.tourne = 0; this.tir = 0.18; this.perso.recul = 1; Son.jouer('arme');
  }
  armer(dt, C, tire) {
    const J = JEU, a = ARMES[this.arme], e = this.etats[this.arme];
    this.tir -= dt;
    this.etats.forEach((x, i) => {
      x.delai -= dt;
      if (ARMES[i].chauffe) { if (x.delai < -0.25 || x.grille) x.chauffe = Math.max(0, x.chauffe - dt * (x.grille ? 0.5 : 0.62)); if (x.grille && x.chauffe < 0.02) x.grille = false; }
      if (x.recharge > 0 && i === this.arme) { x.recharge -= dt; if (x.recharge <= 0) { x.balles = ARMES[i].chargeur; Son.jouer('arme'); } }
    });
    if (C.recharge && a.chargeur && e.balles < a.chargeur && e.recharge <= 0) { e.recharge = a.recharge; Son.jouer('arme'); }
    if (this.arme === 0) this.tourne = clamp(this.tourne + (tire && !e.grille ? dt * 3.6 : -dt * 1.7)); else this.tourne = Math.max(0, this.tourne - dt * 3);
    this.vientDeTirer = Math.max(0, (this.vientDeTirer || 0) - dt);
    if (C.mur) this.batir();
    if (!tire || this.tir > 0) return;
    if (this.arme === 0) { if (e.grille) { if (C.tirAppuye) Son.jouer('vide'); return; } if (this.tourne < 0.8) return; }
    else if (e.recharge > 0) return;
    else if (e.balles <= 0) { e.recharge = a.recharge; Son.jouer('vide'); return; }

    this.tir = 1 / a.cadence; e.delai = 0; this.vientDeTirer = 1.1;
    const L = this.regard(), b = this.perso.armes[this.arme].localToWorld(v3().copy(this.perso.armes[this.arme].userData.bouche)), but = J.visee(L, 120), k = PUISSANCE[J.niv['arme' + this.arme]];
    const n = a.plombs || 1, base = v3().copy(but).sub(b).normalize();
    if (base.dot(L) < 0.3) base.copy(L);
    const ec = a.ecart * (this.zoom > 0.5 ? 0.5 : 1);
    for (let i = 0; i < n; i++) {
      const d = base.clone().add(_i1.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(ec)).normalize();
      if (this.arme === 2) { const D = but.distanceTo(b), t = Math.min(D / a.vit, 1.2); J.proj.tirer('nova', b, d.multiplyScalar(a.vit).addScaledVector(this.up, 7 * t), { ami: true, joueur: true, deg: a.deg * k, zone: a.zone, vie: 2.4, poids: 14 }); }
      else J.proj.tirer(this.arme ? 'plomb' : 'plasma', b, d.multiplyScalar(a.vit * (n > 1 ? rand(0.85, 1.1) : 1)), { ami: true, joueur: true, deg: a.deg * k, vie: this.arme ? 0.32 : 0.75 });
    }
    const c = MUNITIONS[this.arme === 0 ? 'plasma' : this.arme === 1 ? 'plomb' : 'nova'].c;
    J.fx.part.emettre(b, v3(), c, 0.07, this.arme ? 2.6 : rand(1, 1.7), 0.4, { f: 2.4 }); J.fx.eclairer(b, c, this.arme ? 90 : 34, 14);
    if (this.arme === 0) J.fx.part.emettre(_i2.copy(b).addScaledVector(L, -0.9), this.droite(v3()).multiplyScalar(rand(2, 4)).addScaledVector(this.up, rand(2, 4)), '#ffd83d', 0.5, 0.13, 0.08, { f: 1.4, g: 18 });
    this.perso.recul = this.arme ? 1.6 : Math.max(this.perso.recul, 0.6);
    this.tangage = clamp(this.tangage + (this.arme ? 0.022 : rand(0, 0.0035)), -1.25, 1.3); if (!this.arme) this.cap.applyAxisAngle(this.up, rand(-0.0028, 0.0028));
    J.fx.trembler(this.arme ? 0.34 : 0.1);
    if (this.arme === 1 && !this.auSol) { this.v.addScaledVector(this.cap, -7); if (L.dot(this.up) < -0.4) this.vr = Math.max(this.vr, 7); }
    Son.jouer(a.son);
    if (a.chauffe) { e.chauffe += a.chauffe; if (e.chauffe >= 1) { e.chauffe = 1; e.grille = true; Son.jouer('surchauffe'); J.fx.poussiere(b, '#ffffff', 8, 0.35); } }
    else if (--e.balles <= 0) e.recharge = a.recharge;
  }
  batir() {
    const J = JEU, P = J.planete;
    if (J.mats < 10) { Son.jouer('non'); J.ui.annonce('Pas assez de matériaux : casse des arbres ou des rochers'); return; }
    if (this.alt > 5) return;
    const d = glisser(this.up, this.cap, 2.9, P.R), p = P.point(d, -0.12), cap = this.cap.clone();
    if (J.murs.some(m => m.pos.distanceTo(p) < 1.4)) { Son.jouer('non'); return; }
    J.mats -= 10; J.stats.murs++;
    J.murs.push(new Mur(P, p, d, cap.addScaledVector(d, -cap.dot(d)).normalize()));
    if (J.murs.length > 14) J.murs[0].blesser(1e9);
    Son.jouer('mur'); J.fx.part.gerbe(P.point(d, 0.6), 14, ['#38d8ff', '#ffd83d'], 5, 0.45, 0.4, 0.05, { f: 1.8 });
  }
  pose(dt, tire) {
    const combat = tire || this.vientDeTirer > 0 || this.zoom > 0.3 || this.plane, vit = this.v.length();
    const but = combat || vit < 0.6 ? (combat ? this.cap : this.face) : _i1.copy(this.v).normalize();
    this.face.addScaledVector(this.up, -this.face.dot(this.up)).normalize();
    const an = Math.atan2(_i2.crossVectors(this.face, but).dot(this.up), this.face.dot(but));
    this.face.applyAxisAngle(this.up, an * (1 - Math.exp(-(combat ? 22 : 13) * dt))).normalize();
    const R = this.perso.racine;
    R.position.copy(this.pos); repere(this.up, this.face, R.quaternion);
    const g = _i2.crossVectors(this.up, this.face);
    this.perso.actif = this.arme;
    this.perso.maj(dt, { vx: -this.v.dot(g), vz: this.v.dot(this.face), sol: this.auSol, vr: this.vr, tangage: combat ? this.tangage : this.tangage * 0.3, arme: this.arme, tourne: this.tourne, jet: this.jet, plane: this.plane });
    R.updateMatrixWorld(true);
  }

  /* Caméra par-dessus l'épaule, qui se rapproche si le relief gêne. */
  camera(vue) {
    const P = JEU.planete, z = this.zoom, L = this.regard().clone(), dr = this.droite(v3()), piv = v3().copy(this.pos).addScaledVector(this.up, lerp(1.95, 1.8, z)).addScaledVector(dr, lerp(1.05, 0.8, z));
    this.distCam = amorti(this.distCam ?? 4.6, this.plane || this.alt > 14 ? 8.5 : lerp(5, 2.5, z), 6, JEU.dt);
    let D = this.distCam;
    for (let i = 0; i < 12; i++) { vue.pos.copy(piv).addScaledVector(L, -D); if (P.altitude(vue.pos) > 0.4 && !JEU.proches.some(o => o.vif && o.r > 1.5 && vue.pos.distanceTo(_i1.copy(o.p).addScaledVector(o.d, o.yc)) < o.rc + 0.5)) break; D *= 0.8; }
    vue.q.setFromRotationMatrix(_bm.lookAt(vue.pos, _i1.copy(vue.pos).add(L), this.up));
    vue.fov = lerp(66, 46, z) + (JEU.calme ? 0 : clamp((this.v.length() - 9) / 20) * 9);
    vue.avance = D;
  }
}

/* ---------- Navette ---------- */
class Navette {
  constructor(sc) {
    this.m = creerNavette(); sc.add(this.m);
    this.pos = v3(); this.v = v3(); this.q = new Quat(); this.regard = new Quat(); this.d = v3(0, 1, 0);
    this.etat = 'sol'; this.t = 0; this.roulis = 0; this.elan = 0; this.gaz = 0; this.tir = 0; this.cote = 0; this.missiles = 4; this.rm = 0; this.flash = 0; this.turbo = false; this.dist = 15;
  }
  avant(s) { return s.set(0, 0, 1).applyQuaternion(this.regard); }
  garer(P, d, cap) { this.P = P; this.d.copy(d); this.etat = 'sol'; P.point(d, this.m.hauteur, this.pos); repere(d, cap, this.q); this.v.set(0, 0, 0); this.gaz = 0; this.m.visible = true; this.afficher(1); }
  afficher(dt) {
    this.m.position.copy(this.pos); this.m.quaternion.copy(this.q);
    this.flash = Math.max(0, this.flash - dt * 6); this.m.mat.u.uFlash.value = this.flash * 0.6;
    this.m.flammes.forEach(f => { f.visible = this.gaz > 0.03; f.scale.set(1, this.gaz * rand(0.85, 1.15), 1); });
    this.m.patins.visible = this.etat !== 'vol';
  }
  /* Cherche un terrain plat, sec et dégagé autour d'une direction. */
  terrain(P, d) {
    const t = tangenteAuHasard(d);
    for (let i = 0; i < 70; i++) {
      const c = i ? glisser(d, t.clone().applyAxisAngle(d, i * 2.4), 1.6 * Math.sqrt(i) * 1.7, P.R) : d.clone();
      if (P.relief(c) < P.mer + 0.9 || P.pente(c) > 0.3) continue;
      const p = P.point(c, 0);
      if (P.decors.some(o => o.vif && o.r > 0 && o.p.distanceTo(p) < o.r + 4.2)) continue;
      if (JEU.foreuses.some(f => !f.mort && f.pos.distanceTo(p) < 9) || JEU.coffres.some(k => k.pos.distanceTo(p) < 5)) continue;
      return c;
    }
    return null;
  }
  animer(vers, q, duree, etat, fin, arc = 0) { Object.assign(this, { etat, t: 0, duree, de: this.pos.clone(), qa: this.q.clone(), vers, qb: q, fin, arc }); }
  atterrir(P) {
    const d = this.terrain(P, P.haut(this.pos, v3()));
    if (!d) { JEU.ui.annonce('Pas de terrain plat ici'); Son.jouer('non'); return; }
    const cap = this.avant(v3()); this.P = P; this.d.copy(d);
    this.animer(P.point(d, this.m.hauteur), repere(d, cap.addScaledVector(d, -cap.dot(d)).normalize(), new Quat()), clamp(this.pos.distanceTo(P.point(d)) / 22, 1, 2.2), 'pose', () => {
      this.etat = 'sol'; this.gaz = 0; JEU.fx.poussiere(P.point(d, 0.3), P.def.sol, 18, 1.3); JEU.fx.trembler(0.3); Son.jouer('sol'); JEU.descendre();
    });
    Son.jouer('decolle', 0.6);
  }
  decoller() {
    const P = this.P, f = v3(0, 0, 1).applyQuaternion(this.q);
    this.animer(P.point(this.d, 19).addScaledVector(f, 9), this.q.clone().multiply(new Quat().setFromAxisAngle(v3(1, 0, 0), -0.3)), 1.35, 'monte', () => { this.etat = 'vol'; this.regard.copy(this.q); this.v.copy(this.d).multiplyScalar(11).addScaledVector(f, 13); });
    Son.jouer('decolle'); JEU.fx.poussiere(P.point(this.d, 0.3), P.def.sol, 24, 1.5);
  }
  appeler(P, J) {
    const d = this.terrain(P, glisser(J.up, J.cap, 11, P.R));
    if (!d) { JEU.ui.annonce('Pas de terrain plat à proximité'); Son.jouer('non'); return; }
    const cap = J.cap.clone().addScaledVector(d, -J.cap.dot(d)).normalize(), g = v3().crossVectors(d, cap);
    this.P = P; this.d.copy(d); P.point(d, 62, this.pos).addScaledVector(g, 70); repere(d, g.clone().negate(), this.q);
    this.animer(P.point(d, this.m.hauteur), repere(d, g.negate(), new Quat()), 1.9, 'pose', () => { this.etat = 'sol'; this.gaz = 0; JEU.fx.poussiere(P.point(d, 0.3), P.def.sol, 18, 1.3); Son.jouer('sol'); });
    this.arrive = true; Son.jouer('decolle', 0.7); JEU.ui.annonce('Navette en approche');
  }
  maj(dt, C) {
    if (this.etat === 'pose' || this.etat === 'monte') {
      this.t += dt; const k = clamp(this.t / this.duree), e = this.etat === 'pose' ? 1 - (1 - k) ** 2.4 : k * k * (3 - 2 * k);
      this.pos.lerpVectors(this.de, this.vers, e); this.q.slerpQuaternions(this.qa, this.qb, doux(0, 0.85, k)); this.regard.slerp(this.q, 1 - Math.exp(-4 * dt)); this.gaz = this.etat === 'pose' ? lerp(0.9, 0.35, k) : lerp(0.4, 1.2, k);
      this.v.set(0, 0, 0);
      if (this.P && this.P.altitude(this.pos) < 8 && Math.random() < dt * 40) JEU.fx.poussiere(this.P.point(this.P.haut(this.pos, _i3), 0.3), this.P.def.sol, 2, 1);
      if (k >= 1) this.fin();
    } else if (this.etat === 'vol' && C) this.voler(dt, C);
    this.afficher(dt);
  }
  voler(dt, C) {
    const J = JEU, P = J.planete, q = new Quat(), X = v3(1, 0, 0), Z = v3(0, 0, 1);
    const lacet = -C.dx * 0.85 - C.x * 1.35 * dt, tang = C.dy * 0.85;
    this.regard.multiply(q.setFromAxisAngle(_Y, lacet)).multiply(q.setFromAxisAngle(X, tang));
    const f = this.avant(v3());
    const alt = P ? P.altitude(this.pos) : 1e9, air = P ? doux(85, 35, alt) : 0;
    /* Près du sol, la navette se remet à l'horizontale toute seule. */
    if (P && air > 0) {
      const h = P.haut(this.pos, v3()), g = X.clone().applyQuaternion(this.regard), y = _Y.clone().applyQuaternion(this.regard), k = Math.abs(f.dot(h));
      if (k < 0.96) { const a = Math.atan2(g.dot(h), y.dot(h)); this.regard.multiply(q.setFromAxisAngle(Z, -a * (1 - Math.exp(-2.6 * air * (1 - k) * dt)))); }
    }
    this.regard.normalize();
    this.roulis = amorti(this.roulis, clamp((-lacet / Math.max(dt, 0.004)) * 0.42, -1.05, 1.05), 5, dt);
    this.elan = Math.max(0, this.elan - dt * 0.42); this.turbo = C.court && C.z >= 0;
    const niv = 1 + J.niv.navette * 0.16, croise = lerp(66, 36, air) * niv, boost = lerp(185, 74, air) * niv;
    const vise = (this.turbo ? boost : C.z > 0 ? croise * C.z : C.z < 0 ? -14 : P ? 0 : 7) + this.elan * lerp(270, 40, air);
    this.v.lerp(v3().copy(f).multiplyScalar(vise), 1 - Math.exp(-(this.elan > 0.5 ? 5 : 1.9) * dt));
    this.pos.addScaledVector(this.v, dt);
    const vit = this.v.length(); this.gaz = amorti(this.gaz, clamp(vit / 90, 0.15, 1) * (this.turbo ? 1.5 : 0.85) + this.elan * 0.8, 8, dt);

    if (P) {
      const h = P.haut(this.pos, v3()), a = P.altitude(this.pos), vn = this.v.dot(h);
      if (a < 14 && vn < 0) this.v.addScaledVector(h, -vn * (1 - Math.exp(-6 * (1 - a / 14) * dt)));
      if (a < 3.4) { this.pos.addScaledVector(h, 3.4 - a); if (vn < 0) { if (vn < -26) { J.blesser(clamp(-vn * 0.2, 4, 18), null, true); J.fx.trembler(0.6); Son.jouer('sol'); } this.v.addScaledVector(h, -vn * 1.25); } }
      if (a < 9 && vit > 12 && Math.random() < dt * 30) J.fx.poussiere(P.point(h, 0.3), P.mouille(h) ? '#e8fbff' : P.def.sol, 1, 1.4);
      for (const o of J.proches) if (o.vif && a < o.h + 3 && Number.isFinite(o.pv) && this.pos.distanceTo(_i1.copy(o.p).addScaledVector(h, o.yc)) < o.rc + 2.6) { J.casser(o, 1e9); this.v.multiplyScalar(0.8); J.fx.trembler(0.35); }
    }
    this.q.slerp(q.copy(this.regard).multiply(new Quat().setFromAxisAngle(Z, this.roulis)), 1 - Math.exp(-11 * dt));

    /* Canons jumelés et missiles. */
    this.tir -= dt; this.rm += dt; if (this.missiles < 4 && this.rm > 2.4) { this.missiles++; this.rm = 0; }
    const but = C.tir || C.viseAppuye ? J.visee(f, 340) : null, k = PUISSANCE[J.niv.navette];
    if (C.tir && this.tir <= 0) {
      this.tir = 0.095; this.cote ^= 1; this.m.updateMatrixWorld(true);
      const b = this.m.localToWorld(v3().copy(this.m.bouches[this.cote])), d = v3().copy(but).sub(b).normalize();
      J.proj.tirer('laser', b, d.multiplyScalar(430).add(this.v), { ami: true, deg: 21 * k, vie: 0.95 }); J.fx.part.emettre(b, this.v, '#ff8a2a', 0.07, 2.6, 0.6, { f: 2.4 }); Son.jouer('laser');
    }
    if (C.viseAppuye && this.missiles > 0) {
      this.missiles--; this.rm = 0;
      const c = J.verrou(f, 330, 0.9), b = v3().copy(this.pos).addScaledVector(_Y.clone().applyQuaternion(this.q), -1.4), d = f.clone().add(v3(rand(-0.2, 0.2), rand(-0.2, 0.2), rand(-0.2, 0.2))).normalize();
      J.proj.tirer('missile', b, d.multiplyScalar(150 + Math.max(0, this.v.dot(f))), { ami: true, deg: 130 * k, zone: 9, vie: 2.6, guide: c, virage: 7 }); Son.jouer('missile');
    }
  }
  camera(vue, dt) {
    const f = this.avant(v3()), y = _Y.clone().applyQuaternion(this.regard), P = JEU.planete, vit = this.v.length();
    this.dist = amorti(this.dist, 14.5 + clamp(vit / 260) * 5, 3, dt);
    vue.pos.copy(this.pos).addScaledVector(f, -this.dist).addScaledVector(y, 4.7);
    if (P) { const a = P.altitude(vue.pos); if (a < 1.6) vue.pos.addScaledVector(P.haut(vue.pos, _i1), 1.6 - a); }
    vue.q.copy(this.regard).multiply(new Quat(0, 1, 0, 0));
    vue.fov = 62 + (JEU.calme ? 0 : clamp(vit / 260) * 26); vue.avance = this.dist;
  }
}
