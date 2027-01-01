'use strict';
/* Le héros à pied : gravité sphérique, course, jetpack, planeur, glissade, armes et murs. */

const ARMES = [
  { nom: 'Sulfateuse Moulinette', court: 'Moulinette', deg: 9, cadence: 17, ecart: 0.02, vit: 165, son: 'plasma', chauffe: 0.0092 },
  { nom: 'Pompe Bourrasque', court: 'Bourrasque', deg: 12, plombs: 9, cadence: 1.35, ecart: 0.062, vit: 120, son: 'pompe', chargeur: 6, recharge: 1.5 },
  { nom: 'Lance-Nova', court: 'Lance-Nova', deg: 105, cadence: 1.5, ecart: 0.004, vit: 46, son: 'nova', chargeur: 4, recharge: 1.9, zone: 6.5 },
  { nom: 'Sniper Aiguille', court: 'Aiguille', deg: 155, cadence: 0.95, ecart: 0, son: 'rayon', chargeur: 5, recharge: 1.8, rayon: true, lunette: true },
  { nom: 'Trou noir de poche', court: 'Trou noir', deg: 60, cadence: 0.8, ecart: 0, vit: 38, son: 'graviton', chargeur: 2, recharge: 4.2, zone: 13 },
];
const TYPES_TIR = ['plasma', 'plomb', 'nova', 'aiguille', 'graviton'];
const GRAPPIN = { portee: 62, vit: 40, delai: 1.7 };
/* Dégâts selon le niveau : cinq raretés, puis des niveaux de maîtrise. */
const puissance = n => [1, 1.28, 1.6, 2, 2.5][n] || 2.5 + (n - 4) * 0.22;

class Joueur {
  constructor(sc, tenue) {
    this.sc = sc; this.perche = 0; this.haut = 0; this.sur = null; this.elan = 0; this.grap = null; this.grapDelai = 0; this.delaiPiece = 0; this.cable = new Cable(sc); this.trans = 0; this.monture = null; this.geant = 0; this.taille = 0;
    this.pos = v3(); this.v = v3(); this.up = v3(0, 1, 0); this.cap = v3(0, 0, 1); this.face = v3(0, 0, 1); this.c = v3();
    this.tangage = 0; this.vr = 0; this.alt = 0; this.auSol = true; this.carb = 1; this.arme = 0;
    this.etats = ARMES.map(a => ({ chauffe: 0, grille: false, balles: a.chargeur || 0, recharge: 0, delai: 0 }));
    this.tourne = 0; this.tir = 0; this.dash = 0; this.dashDelai = 0; this.jet = 0; this.plane = false; this.pas = 0; this.zoom = 0; this.saut = 0; this.brule = 0; this.look = v3(0, 0, 1);
    this.habiller(tenue);
  }
  habiller(t) {
    if (this.perso) { this.sc.remove(this.perso.racine); this.perso.jeter(); }
    this.perso = new Perso(t);
    this.sc.add(this.perso.racine);
  }
  /* Les skins de la boutique laissent une traînée de lumière. */
  aura(dt) { const a = this.perso.tenue.aura; if (!a || !this.perso.racine.visible) return; this.tAura = (this.tAura || 0) - dt; if (this.tAura > 0) return; this.tAura = 0.07; const p = v3().copy(this.pos).addScaledVector(this.up, rand(0.1, 1.7)).addScaledVector(tangenteAuHasard(this.up), rand(0.35, 0.65)); JEU.fx.part.emettre(p, v3().copy(this.up).multiplyScalar(rand(0.4, 1.2)), pioche(a), rand(0.5, 0.9), 0.11, 0.01, { f: 1.8 }); }
  poser(P, d, cap, alt = 0) {
    this.up.copy(d); P.point(d, alt, this.pos);
    this.cap.copy(cap).addScaledVector(d, -cap.dot(d)).normalize(); this.face.copy(this.cap);
    this.descendre(); this.outil = false; this.creux = 0; this.geant = this.taille = 0; this.perso.racine.scale.setScalar(1); this.v.set(0, 0, 0); this.vr = 0; this.alt = alt; this.auSol = alt < 0.05; this.perche = 0; this.haut = alt; this.sur = null; this.finGrappin(); this.dedans = this.monte = null; this.c.copy(this.pos).addScaledVector(this.up, 1.15);
  }
  /* Une monture prend la place de la marche : boule géante, grosse bête ou canon à bonhomme. */
  enfourcher(m) { this.descendre(); this.outil = false; this.finGrappin(); this.monture = m; m.fin = false; this.plane = false; this.dash = 0; this.dedans = this.monte = null; this.auSol = true; }
  descendre() { const m = this.monture; if (!m) return; this.monture = null; if (m.montee) { m.montee = false; m.attente = 60; } else m.retirer(); }
  grandir(t) { this.geant = t; }
  get ech() { return 1 + 2 * this.taille; }
  majTaille(dt) { this.geant = Math.max(0, (this.geant || 0) - dt); const av = this.taille; this.taille = amorti(this.taille || 0, this.geant > 0 ? 1 : 0, 5, dt); if (this.taille < 0.01 && !this.geant) this.taille = 0; if (av && !this.taille) JEU.ui.annonce('Tu reprends ta taille normale'); this.perso.racine.scale.setScalar(this.ech); }
  droite(s) { return s.crossVectors(this.cap, this.up); }
  regard() { return this.look.copy(this.cap).multiplyScalar(Math.cos(this.tangage)).addScaledVector(this.up, Math.sin(this.tangage)); }

  maj(dt, C) {
    const J = JEU, P = J.planete, h = P.haut(this.pos, this.up);
    this.cap.addScaledVector(h, -this.cap.dot(h)).normalize();
    const s = lerp(1, ARMES[this.arme].lunette ? 0.3 : 0.55, this.zoom);
    const A = J.reglages.aide ? J.assister(dt, C, s) : null; this.cap.applyAxisAngle(h, A ? -A.dx : -C.dx * s); this.tangage = clamp(this.tangage - (A ? A.dy : C.dy * s), -1.25, 1.3);
    const dr = this.droite(v3()); if (this.geant > 0 || this.taille > 0) this.majTaille(dt);
    if (this.monture) { this.finGrappin(); if (!this.monture.mener(this, dt, C)) this.monture = null; this.dashDelai -= dt; this.brule = 0.5; this.zoom = amorti(this.zoom, C.vise ? 1 : 0, 12, dt); this.sur = null; this.c.copy(this.pos).addScaledVector(this.up, 1.15); this.armer(dt, { ...C, mur: false, rampe: false, tour: false }, C.tir); this.pose(dt, C.tir); return; }

    /* Déplacement horizontal. */
    const veut = v3().addScaledVector(this.cap, C.z).addScaledVector(dr, C.x);
    if (veut.lengthSq() > 1) veut.normalize();
    const d0 = v3().copy(this.pos).sub(P.pos).normalize(), eau = this.haut < 0.3 && P.mouille(d0);
    const tire = C.tir && !this.plane;
    let vit = (C.court && !this.zoom && C.z > -0.1 ? 12.5 : 8.2) * (tire && this.arme === 0 ? 0.82 : 1) * (eau ? 0.62 : 1) * lerp(1, 0.62, this.zoom);
    vit *= (1 + 0.35 * this.taille) * (J.gouts.menthe > 0 ? 1.28 : 1); if (this.plane) vit = 18;
    this.dash -= dt; this.dashDelai -= dt;
    if (C.dash && this.dashDelai <= 0) { this.dash = 0.24; this.dashDelai = 1.1 * (1 - 0.18 * J.pouv.dash); this.dashVus = new Set(); this.dirDash = veut.lengthSq() > 0.1 ? veut.clone().normalize() : this.cap.clone(); Son.jouer('dash'); }
    this.v.addScaledVector(h, -this.v.dot(h));
    if (this.dash > 0) { this.v.copy(this.dirDash.addScaledVector(h, -this.dirDash.dot(h)).normalize()).multiplyScalar(30); J.fx.part.emettre(this.c, v3(), J.tenue().c4, 0.3, 1.1, 0.1, { f: 1.4 }); }
    else this.v.lerp(veut.multiplyScalar(vit), 1 - Math.exp(-(this.auSol ? 12 : this.plane ? 2.2 : this.elan > 0 ? 0.9 : 4) * dt));
    this.elan -= dt; this.grapDelai -= dt; this.delaiPiece -= dt;
    if (this.dash > 0 && J.pouv.dash) J.pouvoirs.charge(this);
    if (C.grappin) this.lancerGrappin();
    const treuil = this.majGrappin(dt, C);

    /* Saut, sac-fusée, planeur. À l'intérieur d'une tour, sauter prend l'ascenseur jusqu'au toit. */
    this.jet = 0; this.saut -= dt;
    if (C.sautAppuye) this.saut = 0.13;
    if (this.dedans && !this.monte && !treuil && (this.saut > 0 || this.vr > 0)) { this.monte = this.dedans; this.saut = 0; Son.jouer('ressort', 0.6); }
    const lift = this.monte; if (lift && (lift.mort || treuil)) this.monte = null; else if (lift) { const l = lift.local(this.pos, _i3); if (l.y > TOUR.h + 0.25) { this.monte = this.dedans = null; this.vr = 1.5; } else { this.auSol = false; this.plane = false; this.vr = 9.5; this.v.copy(lift.pos).sub(this.pos); this.v.addScaledVector(h, -this.v.dot(h)).multiplyScalar(7); } }
    if (this.monte) this.jet = 0; else
    if (treuil) this.auSol = false;
    else if (this.saut > 0 && this.auSol) { this.vr = J.gouts.ballon > 0 ? 15 : J.pesanteur < 0.6 ? 14 : 11; this.auSol = false; this.saut = 0; Son.jouer('saut'); }
    if (treuil || this.monte) this.plane = false;
    else if (!this.auSol) {
      const jetMax = J.jetMax();
      if (C.saut && this.vr < 6.5 && this.carb > 0 && !this.plane) { this.vr = Math.min(9.5, this.vr + 52 * dt); this.carb -= dt / jetMax; this.jet = 1; J.fx.part.gerbe(_i1.copy(this.pos).addScaledVector(h, 0.9).addScaledVector(this.face, -0.35), 1, ['#59d8ff', '#ffffff'], 1.6, 0.35, 0.42, 0.06, { f: 1.8, dir: h.clone().negate(), pousse: 4 }); }
      const ouvre = this.alt > 9 && this.alt < 40 && this.vr < -9;
      if (ouvre && !this.plane) { this.plane = true; Son.jouer('dash', 0.8); }
      if (this.plane && (this.alt < 2.2 || C.sautAppuye)) { this.plane = false; }
      this.vr -= 25 * dt * J.pesanteur;
      if (this.plane) this.vr = amorti(this.vr, C.z > 0.3 ? -8.5 : -5.5, 5, dt);
      this.vr = Math.max(this.vr, -34);
    } else this.carb = Math.min(1, this.carb + dt * 0.9);

    /* Intégration sur la sphère. */
    const r0 = this.pos.distanceTo(P.pos), av = P.sol(d0), d = v3().copy(this.pos).addScaledVector(this.v, dt).sub(P.pos).normalize();
    let sol = P.sol(d);
    const monte = (sol - av) / Math.max(0.02, this.v.length() * dt);
    if (P.fouille && P.fouille.t.size) sol = this.paroi(P, d0, d, sol, av, r0, dt); this.creux = P.creux(d);
    if (this.auSol && monte > 1.1 && !(this.creux > 0.05)) { d.lerp(d0, clamp((monte - 1.1) * 0.35, 0, 0.75)).normalize(); sol = P.sol(d); }
    /* Rampes, tours et murs : on marche sur la plus haute surface à portée de pas. */
    const terre = sol; let sur = null;
    if (J.murs.length) { const q = v3().copy(d).multiplyScalar(r0).add(P.pos); for (const m of J.murs) { if (m.pos.distanceToSquared(q) > 90) continue; const x = m.marche(m.local(q, _i3)); if (x === null) continue; const R = m.pos.distanceTo(P.pos) + x; if (R > sol) { sol = R; sur = m; } } }
    if (J.batis.length) { const q = v3().copy(d).multiplyScalar(r0).add(P.pos); for (const m of J.batis) { if (m.pos.distanceToSquared(q) > (m.ray + m.h + 2) ** 2) continue; const x = m.marche(m.local(q, _i3)); if (x === null) continue; const R = m.monde(_i3.x, x, _i3.z, _i3).distanceTo(P.pos); if (R > sol) { sol = R; sur = m; } } }
    let r = r0 + this.vr * dt;
    if (this.auSol) { if (sol > r0 - 0.35 - this.v.length() * dt * 1.3) { r = sol; this.vr = 0; } else { this.auSol = false; r = r0; } }
    if (r <= sol) {
      if (!this.auSol) { const choc = -this.vr; if (choc > 9 && J.pouv.semelles && !treuil) J.pouvoirs.seisme(this, choc); if (this.meteore) { this.meteore = 0; const c = P.point(d, 0.6); J.fx.explosion(c, 1.7, ['#ffffff', '#ffd23d', '#59d8ff'], { debris: 10, couleurs: [P.def.sol, '#ffd23d'] }); J.fx.onde(P.point(d, 0.4), d, 11, '#ffd23d', 0.55); J.fx.trembler(0.9); if (J.merveilles) J.degatsZone(c, 9, 130 * J.merveilles.force(), false, 'canon'); } this.perso.atterri = clamp(choc / 16); if (choc > 7) { Son.jouer(eau ? 'plouf' : 'sol', clamp(choc / 18)); J.fx.poussiere(P.point(d, 0.15), eau ? '#e8fbff' : P.def.sol, 7, 0.45); if (choc > 20) J.fx.trembler(0.4); } }
      r = sol; this.vr = 0; this.auSol = true; this.plane = false;
    }
    this.pos.copy(d).multiplyScalar(r).add(P.pos); h.copy(d); this.alt = r - sol; this.perche = sol - terre; this.haut = r - terre; this.sur = this.alt < 0.3 ? sur : null;
    this.collisions(P, h);

    /* Lave et acide. */
    this.brule -= dt;
    if (P.def.eau !== 'eau' && this.haut < 0.4 && P.mouille(h) && this.brule < 0) {
      this.brule = 0.5; J.blesser(P.def.eau === 'lave' && P.maree < 0.1 ? 14 : 9, this.pos, true); this.vr = 14; this.auSol = false; Son.jouer('surchauffe', 0.7);
      J.fx.part.gerbe(this.pos, 14, P.def.merCol, 7, 0.6, 0.7, 0.1, { f: 2, dir: h, pousse: 1, g: 14 });
    }
    /* Pas. */
    const vh = this.v.length();
    if (this.auSol && vh > 2) { this.pas += dt * vh; if (this.taille > 0.5 && this.pas > 3.1) { this.pas = -2; J.fx.trembler(0.22); Son.jouer('sol', 0.7); J.fx.onde(v3().copy(this.pos).addScaledVector(h, 0.4), h, 5, '#ff9ccb', 0.35); J.merveilles.ecraser(this.pos, 4.6, 70, { vus: new Map() }, null, 'geant', true); } if (this.pas > 3.1) { this.pas = 0; Son.jouer(eau ? 'plouf' : 'pas', eau ? 0.35 : 1); J.fx.poussiere(this.pos, eau ? '#e8fbff' : P.def.sol, vh > 10 ? 3 : 1, 0.28); } }

    this.zoom = amorti(this.zoom, C.vise && !this.plane ? 1 : 0, 12, dt);
    this.c.copy(this.pos).addScaledVector(h, 1.15 * this.ech);
    this.armer(dt, C, tire);
    this.pose(dt, tire);
  }

  collisions(P, h) {
    const J = JEU, pousse = (c, m) => { const l = _i1.copy(this.pos).sub(c); l.addScaledVector(h, -l.dot(h)); const k = l.length(); if (k < m && k > 1e-3) { this.pos.addScaledVector(l, (m - k) / k); const n = l.multiplyScalar(1 / k), vn = this.v.dot(n); if (vn < 0) this.v.addScaledVector(n, -vn); return true; } };
    for (const o of J.proches) {
      if (!o.vif) continue;
      if (o.ressort) { if (this.vr <= 0.1 && this.haut < 1.7 * o.e && this.pos.distanceTo(o.p) < 2.2 * o.e) { this.vr = 23; this.auSol = false; this.carb = 1; this.plane = false; o.rebond = 1; J.rebonds.add(o); Son.jouer('ressort'); J.fx.onde(_i2.copy(o.p).addScaledVector(h, 1.4).clone(), h, 3.2, '#ff8a6a', 0.4); } continue; }
      if (o.r > 0 && this.haut < o.h) { if (this.taille > 0.5 && Number.isFinite(o.pv)) { if (o.p.distanceTo(this.pos) < o.r + 1.6) J.casser(o, 1e9); } else pousse(o.p, o.r + 0.42); }
    }
    for (const f of J.foreuses) if (!f.mort && this.haut < 7) pousse(f.pos, 3);
    if (J.obj && J.obj.solide && this.haut < J.obj.solide.h) pousse(J.obj.solide.pos, J.obj.solide.r); if (J.ferme || J.arene) for (const s of (J.ferme || J.arene).solides) if (this.haut < s.h) pousse(s.pos, s.r);
    if (J.merveilles) J.merveilles.solide(this);
    if (J.navette.etat === 'sol' && this.haut < 2.4) pousse(J.navette.pos, 2.5);
    if (this.dedans && this.dedans.mort) this.dedans = null;
    for (const m of J.murs) { if (m === this.sur && m.type !== 'tour') continue; const l0 = m.local(this.pos, _i3); if (m.type === 'tour' && m.pousse >= 1 && this.dedans !== m && this.monte !== m && m.dansCarre(l0, TOUR.i - 0.35) && m.dedans(l0)) this.dedans = m; const k = m.bloque(l0); if (this.dedans === m && !k && !m.dansCarre(l0, TOUR.i) || this.dedans === m && (l0.y < -1 || l0.y > TOUR.h - 0.5)) this.dedans = null; if (!k) continue; const n = _i1.copy(k).applyQuaternion(m.m.quaternion); this.pos.add(n); const l = n.length(); if (l > 1e-5) { n.multiplyScalar(1 / l); const vn = this.v.dot(n); if (vn < 0) this.v.addScaledVector(n, -vn); } }
    for (const m of J.batis) { if (m.pos.distanceToSquared(this.pos) > (m.ray + m.h + 2) ** 2) continue; const l = m.local(this.pos, _i3), x = l.x, y = l.y, z = l.z; if (!m.sortir(l, 0.4 + 0.9 * this.taille, 1.8 * this.ech) && !m.plafond) continue; if (m.plafond && this.vr > 0) this.vr = -1; const n = _i1.set(l.x - x, 0, l.z - z).applyQuaternion(m.q); this.pos.copy(l).applyQuaternion(m.q).add(m.pos); const k = n.length(); if (k > 1e-5) { n.multiplyScalar(1 / k); const vn = this.v.dot(n); if (vn < 0) this.v.addScaledVector(n, -vn); } }
    if (J.boss && !J.boss.mort) { const l = _i1.copy(this.pos).sub(J.boss.pos), k = l.length(); if (k < 5.8) { this.pos.addScaledVector(l, (5.8 - k) / k); } }
  }

  choisir(i) {
    if (this.outil) this.prendreForet(false); if (i === this.arme || JEU.niv['arme' + i] < 0) return;
    this.arme = i; this.tourne = 0; this.tir = 0.18; this.perso.recul = 1; Son.jouer('arme');
  }
  armer(dt, C, tire) {
    const J = JEU, a = ARMES[this.arme], e = this.etats[this.arme], frais = 1 + 0.3 * J.pouv.frais;
    this.tir -= dt;
    this.etats.forEach((x, i) => {
      x.delai -= dt;
      if (ARMES[i].chauffe) { if (x.delai < -0.25 || x.grille) x.chauffe = Math.max(0, x.chauffe - dt * (x.grille ? 0.5 : 0.62)); if (x.grille && x.chauffe < 0.02) x.grille = false; }
      if (x.recharge > 0 && i === this.arme) { x.recharge -= dt * frais; if (x.recharge <= 0) { x.balles = ARMES[i].chargeur; Son.jouer('arme'); } }
    });
    if (C.creuser) this.prendreForet();
    if (C.recharge && a.chargeur && e.balles < a.chargeur && e.recharge <= 0) { e.recharge = a.recharge; Son.jouer('arme'); }
    if (this.outil) { /* la foreuse règle sa propre vitesse */ } else if (this.arme === 0) this.tourne = clamp(this.tourne + (tire && !e.grille ? dt * 3.6 : -dt * 1.7)); else this.tourne = Math.max(0, this.tourne - dt * 3);
    this.vientDeTirer = Math.max(0, (this.vientDeTirer || 0) - dt);
    if (this.delaiPiece <= 0) { if (C.mur) this.batir('mur'); else if (C.rampe) this.batir('rampe'); else if (C.tour) this.batir('tour'); }
    if (this.outil) { this.forer(dt, C, tire); return; }
    if (!tire || this.tir > 0) return;
    if (this.arme === 0) { if (e.grille) { if (C.tirAppuye) Son.jouer('vide'); return; } if (this.tourne < 0.8) return; }
    else if (e.recharge > 0) return;
    else if (e.balles <= 0) { e.recharge = a.recharge; Son.jouer('vide'); return; }

    this.tir = 1 / a.cadence; e.delai = 0; this.vientDeTirer = 1.1;
    const L = this.regard(), b = this.perso.armes[this.arme].localToWorld(v3().copy(this.perso.armes[this.arme].userData.bouche)), but = J.visee(L, a.lunette ? 200 : 120), k = puissance(J.niv['arme' + this.arme]);
    const double = Math.random() < 0.16 * J.pouv.double, n = (a.plombs || 1) * (double && !a.rayon ? 2 : 1), base = v3().copy(but).sub(b).normalize();
    if (base.dot(L) < 0.3) base.copy(L);
    const ec = Math.max(a.ecart, double ? 0.03 : 0) * (this.zoom > 0.5 ? 0.5 : 1), reb = J.pouv.ricochet;
    if (a.rayon) for (let i = 0; i < (double ? 2 : 1); i++) J.percer(b, but, a.deg * k);
    else
    for (let i = 0; i < n; i++) {
      const d = base.clone().add(_i1.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(ec)).normalize();
      if (this.arme === 2) { const D = but.distanceTo(b), t = Math.min(D / a.vit, 1.2); J.proj.tirer('nova', b, d.multiplyScalar(a.vit).addScaledVector(this.up, 7 * t), { ami: true, joueur: true, deg: a.deg * k, zone: a.zone, vie: 2.4, poids: 14 }); }
      else if (this.arme === 4) { const D = but.distanceTo(b); J.proj.tirer('graviton', b, d.multiplyScalar(a.vit), { ami: true, joueur: true, deg: a.deg * k, zone: a.zone, vie: clamp(D / a.vit, 0.25, 1.5) }); }
      else J.proj.tirer(this.arme ? 'plomb' : 'plasma', b, d.multiplyScalar(a.vit * (n > 1 ? rand(0.85, 1.1) : 1)), { ami: true, joueur: true, deg: a.deg * k, vie: this.arme ? 0.32 : 0.75, reb });
    }
    const c = MUNITIONS[TYPES_TIR[this.arme]].c;
    J.fx.part.emettre(b, v3(), c, 0.07, this.arme ? 2.6 : rand(1, 1.7), 0.4, { f: 2.4 }); J.fx.eclairer(b, c, this.arme ? 90 : 34, 14);
    if (this.arme === 0) J.fx.part.emettre(_i2.copy(b).addScaledVector(L, -0.9), this.droite(v3()).multiplyScalar(rand(2, 4)).addScaledVector(this.up, rand(2, 4)), '#ffd83d', 0.5, 0.13, 0.08, { f: 1.4, g: 18 });
    this.perso.recul = this.arme ? 1.6 : Math.max(this.perso.recul, 0.6);
    this.tangage = clamp(this.tangage + (this.arme ? 0.022 : rand(0, 0.0035)), -1.25, 1.3); if (!this.arme) this.cap.applyAxisAngle(this.up, rand(-0.0028, 0.0028));
    J.fx.trembler(this.arme ? 0.34 : 0.1);
    if (this.arme === 1 && !this.auSol) { this.v.addScaledVector(this.cap, -7); if (L.dot(this.up) < -0.4) this.vr = Math.max(this.vr, 7); }
    Son.jouer(a.son);
    if (a.chauffe) { e.chauffe += a.chauffe / frais; if (e.chauffe >= 1) { e.chauffe = 1; e.grille = true; Son.jouer('surchauffe'); J.fx.poussiere(b, '#ffffff', 8, 0.35); } }
    else if (--e.balles <= 0) e.recharge = a.recharge;
  }
  /* Construction : la pièce part des pieds du joueur, et les rampes s'enchaînent quand on garde la touche. */
  prixPiece(type) { return Math.ceil(PIECES[type].cout * (JEU.pouv.bastion ? 0.5 : 1)); }
  tourProche(r = 5.4) { let b = null, s = r; for (const m of JEU.murs) if (m.type === 'tour' && !m.mort) { const d = m.pos.distanceTo(this.pos); if (d < s + (this.sur === m ? 9 : 0)) { s = d; b = m; } } return b; }
  refuser(t, d = 0.7) { this.delaiPiece = d; Son.jouer('non'); JEU.ui.annonce(t); return false; }
  batir(type) {
    const J = JEU, P = J.planete, cout = this.prixPiece(type); this.delaiPiece = 0.2;
    if (type === 'tour') { if (J.arene) return this.refuser('Pas de tour dans l’arène'); const T = this.tourProche(); if (T) return this.ameliorerTour(T); }
    if (J.mats < cout) return this.refuser(J.arene ? 'Plus assez de matériaux : ils reviennent tout seuls' : `Il te faut ${cout} matériaux : casse des arbres ou des rochers`);
    if (this.alt > 4) return;
    const pieds = this.pos.distanceTo(P.pos) - Math.max(0, this.alt), haut = this.perche > 0.3, sur = this.sur; let d, R, cap = this.cap.clone();
    if (type === 'tour') {
      /* Une tour se pose au sol, bien à plat, et jamais à côté d'une autre. */
      if (haut) return this.refuser('Une tour se pose sur le sol'); d = glisser(this.up, cap, 5.2, P.R); cap.addScaledVector(d, -cap.dot(d)).normalize(); const c = v3().crossVectors(d, cap); let mi = 1e9, ma = -1e9;
      for (const [x, z] of [[0, 0], [2.6, 2.6], [-2.6, 2.6], [2.6, -2.6], [-2.6, -2.6], [0, -3.6]]) { const q = glisser(glisser(d, cap, z, P.R), c, x, P.R), h = P.sol(q); mi = Math.min(mi, h); ma = Math.max(ma, h); }
      if (P.mouille(d)) return this.refuser('Une tour ne tient pas dans l’eau'); if (ma - mi > 2) return this.refuser('Le terrain est trop penché ici'); R = ma - 0.12; const p = v3().copy(d).multiplyScalar(R).add(P.pos);
      if (J.murs.some(m => m.type === 'tour' && m.pos.distanceTo(p) < 14)) return this.refuser('Trop près de ton autre tour'); if (P.bati(d, 3.5)) return this.refuser('Pas de place entre les maisons'); const gene = J.proches.filter(o => o.vif && o.p.distanceTo(p) < o.r + 3.6); if (gene.some(o => o.r > 1.8 || !Number.isFinite(o.pv) || o.minerai) || J.coffres.some(k => k.pos.distanceTo(p) < 4.5) || (J.ferme && J.ferme.solides.some(o => o.pos.distanceTo(p) < o.r + 4)) || (J.navette.etat === 'sol' && J.navette.pos.distanceTo(p) < 6.5)) return this.refuser('Il n’y a pas la place ici'); gene.forEach(o => J.casser(o, 1e6));
    } else if (type === 'rampe') {
      if (sur && sur.type === 'rampe' && sur.cap.dot(cap) > 0.6) { d = glisser(sur.d, sur.cap, RAMPE.l * 2, P.R + this.perche); R = sur.R + RAMPE.h; cap = sur.cap.clone(); }
      else { d = glisser(this.up, cap, RAMPE.l + 0.5, P.R); R = pieds - 0.1; }
    } else { d = glisser(this.up, cap, haut ? 1.6 : 2.9, P.R); R = haut ? pieds - 0.1 : P.sol(d) - 0.12; }
    const p = v3().copy(d).multiplyScalar(R).add(P.pos);
    if (J.murs.some(m => m.type === type && m.pos.distanceTo(p) < 1.4)) return;
    if (type !== 'tour' && J.murs.some(m => m.type === 'tour' && m.pos.distanceTo(p) < 4.6 && m.local(p, _i3).y < TOUR.h - 1)) { if (type === 'rampe') Son.jouer('non'); return; }
    J.mats -= cout; J.stats.murs++; this.delaiPiece = PIECES[type].delai;
    const m = Piece.poser(type, p, d, cap.addScaledVector(d, -cap.dot(d)).normalize(), R, this.camp || 0); if (J.arene) J.arene.piecePosee(m); if (type === 'tour' && !this.vuTour) { this.vuTour = true; J.ui.annonce('Entre par la porte, puis saute pour monter sur le toit'); }
    Son.jouer('mur'); J.fx.part.gerbe(v3().copy(p).addScaledVector(d, 0.6), 14, ['#38d8ff', '#ffd83d'], 5, 0.45, 0.4, 0.05, { f: 1.8 });
  }
  ameliorerTour(T) {
    const J = JEU; if (T.pousse < 1) return; if (T.niveau >= TOUR.max) return this.refuser('Cette tour est au niveau maximum'); const c = coutTour(T.niveau); if (J.mats < c) return this.refuser(`Il te faut ${c} matériaux pour améliorer la tour`);
    J.mats -= c; this.delaiPiece = 0.6; T.ameliorer();
  }

  /* ---------- Grappin : on s'accroche au décor, on ramène les petits ennemis ---------- */
  cibleGrappin() {
    const J = JEU, L = this.regard().clone(), a = v3().copy(J.cam.position).addScaledVector(L, J.vue.avance + 0.6); let b = null, s = 1e9;
    for (const x of J.ancres()) { const D = v3().copy(x.pos).sub(a), t = D.dot(L); if (t < 2 || t > GRAPPIN.portee + 18) continue; const e = Math.sqrt(Math.max(0, D.lengthSq() - t * t)); if (e < 2 + t * 0.06 && e / t < s) { s = e / t; b = { p: x.pos.clone(), ancre: x }; } }
    if (b) return b;
    const m = J.premier(a, L, GRAPPIN.portee, 0.45); let t = m ? m.t : 1e9, mur = null;
    for (const x of [...J.murs, ...J.batis]) { const k = x.touche(a, L, GRAPPIN.portee); if (k >= 0 && k < t) { t = k; mur = x; } }
    const v = J.verrou(L, GRAPPIN.portee, 0.997); if (v && v.type && !mur && (!m || m.type !== 'ennemi') && v.centre(_i1).distanceTo(a) < t + 2) return { p: v.centre(v3()), o: v, type: 'ennemi' };
    /* Rien ou du sol tout près : on cherche un arbre, un rocher ou un toit voisin du viseur. */
    const fixe = mur || (m && ['sol', 'decor'].includes(m.type)), colle = fixe && v3().copy(a).addScaledVector(L, t).distanceTo(this.c) < 4.5;
    if (t > 1e8 || colle || (fixe && !mur && m.type === 'sol' && t < 9)) {
      let k = 0.985, b = null;
      for (const o of J.proches) { if (!o.vif || !o.rc || o.h < 2.2) continue; const c = v3().copy(o.p).addScaledVector(o.d, Math.min(o.h, o.yc + o.rc * 0.6)), D = v3().copy(c).sub(a), l = D.length(); if (l < 9 || l > GRAPPIN.portee) continue; const x = D.dot(L) / l; if (x > k && J.degage(a, D.multiplyScalar(0.96).add(a))) { k = x; b = c; } }
      if (b) return { p: b, type: 'decor' };
    }
    if (t > 1e8 || colle) return null;
    const p = v3().copy(a).addScaledVector(L, t); return mur ? { p, type: 'mur' } : { p, o: m.o, type: m.type };
  }
  lancerGrappin() {
    if (this.grap) { this.lacher(); return; }
    if (this.grapDelai > 0) return;
    const c = this.cibleGrappin(); if (!c) { this.grapDelai = 0.35; Son.jouer('vide'); JEU.ui.annonce('Rien à accrocher : vise un décor, un ennemi ou une paroi'); return; }
    const petit = c.type === 'ennemi' && c.o.aspirer && c.o.type !== 'costaud' && !c.o.champion;
    this.grap = { ...c, etat: 'vole', t: 0, petit, k: 0 }; this.plane = false; JEU.stats.grappins++; Son.jouer('grappin');
  }
  finGrappin(delai = 0) { if (this.grap && this.grap.o) this.grap.o.harpon = false; this.grap = null; this.grapDelai = delai; if (this.cable) this.cable.cacher(); }
  lacher() { const e = this.grap && this.grap.etat === 'tire'; this.finGrappin(GRAPPIN.delai * 0.6 * (1 - 0.22 * JEU.pouv.grappin)); if (e) { this.elan = 1.3; this.vr = Math.max(this.vr * 0.7, 9); } }
  /* Renvoie vrai tant que le câble tire le joueur. */
  majGrappin(dt, C) {
    const g = this.grap; if (!g) return false; const J = JEU, h = this.up, delai = GRAPPIN.delai * (1 - 0.22 * J.pouv.grappin); g.t += dt;
    if (g.o && g.type === 'ennemi' && g.o.mort) { this.finGrappin(0.4); return false; }
    if (g.ancre) g.p.copy(g.ancre.pos); else if (g.type === 'ennemi' || g.type === 'boss') g.o.centre(g.p);
    const main = v3().copy(this.c).addScaledVector(this.face, 0.35), D = v3().copy(g.p).sub(main), l = D.length();
    if (g.etat === 'vole') {
      g.k = Math.min(1, g.k + dt * 190 / Math.max(8, l)); this.cable.tendre(main, v3().lerpVectors(main, g.p, g.k)); if (g.k < 1) return false;
      Son.jouer('accroche'); g.etat = g.petit ? 'ramene' : 'tire'; g.t = 0; g.l = l;
      if (g.petit) { g.o.harpon = true; if (g.o.garde) g.o.arracher(); J.frapper({ type: 'ennemi', o: g.o }, 12 + 14 * J.pouv.grappin, g.p.clone(), true, 'grappin'); if (g.o.mort) { this.finGrappin(0.4); return false; } }
      else { this.auSol = false; this.carb = 1; }
    }
    this.cable.tendre(main, g.p); D.multiplyScalar(1 / (l || 1));
    if (g.etat === 'ramene') {
      const e = g.o, P = J.planete, but = v3().copy(this.pos).addScaledVector(this.cap, 3.4), d = v3().copy(but).sub(e.pos), k = d.length();
      if (k < 1.3 || g.t > 1.3) { e.alt = Math.max(0, P.altitude(e.pos)); e.vr = 4; e.etourdi = 1.7 + 0.3 * J.pouv.grappin; this.finGrappin(delai * 0.7); return false; }
      e.pos.addScaledVector(d, Math.min(1, 52 * dt / k)); const a = P.altitude(e.pos); P.haut(e.pos, e.up); if (a < 0.4) e.pos.addScaledVector(e.up, 0.4 - a); e.alt = Math.max(0.05, a); return false;
    }
    /* Tiré vers la cible : vitesse droite, sans gravité. */
    const vit = GRAPPIN.vit * (1 + 0.1 * J.pouv.grappin) * Math.min(1, 0.45 + g.t * 3), stop = g.ancre ? 2.6 : g.type === 'ennemi' ? g.o.e.r + 1.8 : g.type === 'foreuse' ? 5 : g.type === 'boss' ? 6.6 : 2;
    g.bloque = l > (g.min ?? 1e9) - 0.05 ? (g.bloque || 0) + dt : 0; g.min = Math.min(g.min ?? 1e9, l);
    if (l < stop || g.t > 2.6 || g.bloque > 0.3 || C.sautAppuye) {
      const arrive = l < stop + 0.5, v = D.dot(h); this.finGrappin(g.ancre ? 0.12 : delai); this.elan = 1.2; this.saut = 0; this.auSol = false; this.vr = g.ancre ? 11 : C.sautAppuye ? Math.max(this.vr * 0.7, 10) : arrive ? clamp(4 + v * 9, 5, 12) : 4; this.v.multiplyScalar(arrive && !g.ancre ? 0.3 : 0.75);
      if (arrive && ['ennemi', 'foreuse', 'boss'].includes(g.type)) { J.frapper({ type: g.type, o: g.o, crit: false }, 55 + 45 * J.pouv.grappin, g.p.clone(), true, 'grappin'); if (g.o.aspirer && !g.o.mort) g.o.etourdi = Math.max(g.o.etourdi, 1.1); this.vr = 12; this.v.copy(D).addScaledVector(h, -v).multiplyScalar(-10); J.fx.explosion(v3().copy(g.p).addScaledVector(D, -1), 0.7, ['#5affe0', '#ffffff', '#ffd83d']); }
      if (arrive && J.pouv.catapulte) J.pouvoirs.seisme(this, 26);
      return false;
    }
    this.v.copy(D).multiplyScalar(vit); this.vr = this.v.dot(h); this.v.addScaledVector(h, -this.vr); this.dash = 0; if (this.vr > -2) this.vr += 1.5;
    J.fx.part.emettre(this.c, v3(), '#5affe0', 0.3, 0.7, 0.08, { f: 1.4 }); return true;
  }
  pose(dt, tire) {
    const combat = tire || this.vientDeTirer > 0 || this.zoom > 0.3 || this.plane || !!this.grap, vit = this.v.length();
    const but = combat || vit < 0.6 ? (combat ? this.cap : this.face) : _i1.copy(this.v).normalize();
    this.face.addScaledVector(this.up, -this.face.dot(this.up)).normalize();
    const an = Math.atan2(_i2.crossVectors(this.face, but).dot(this.up), this.face.dot(but));
    this.face.applyAxisAngle(this.up, an * (1 - Math.exp(-(combat ? 22 : 13) * dt))).normalize();
    const R = this.perso.racine;
    R.position.copy(this.pos); repere(this.up, this.face, R.quaternion);
    const g = _i2.crossVectors(this.up, this.face);
    const arme = this.outil ? 5 : this.arme; this.perso.actif = arme;
    this.perso.maj(dt, { vx: -this.v.dot(g), vz: this.v.dot(this.face), sol: this.auSol, vr: this.vr, tangage: combat ? this.tangage : this.tangage * 0.3, arme, tourne: this.tourne, jet: this.jet, plane: this.plane });
    R.updateMatrixWorld(true);
  }

  /* Caméra par-dessus l'épaule, qui se rapproche si le relief gêne. */
  camera(vue) {
    const P = JEU.planete, z = this.zoom, L = this.regard().clone(), dr = this.droite(v3()), piv = v3().copy(this.pos).addScaledVector(this.up, lerp(1.95, ARMES[this.arme].lunette ? 2.25 : 1.8, z) * this.ech).addScaledVector(dr, lerp(1.05, ARMES[this.arme].lunette ? 0.25 : 0.8, z) * this.ech);
    const lun = ARMES[this.arme].lunette ? doux(0.35, 0.8, z) : 0; this.lunette = lun; this.perso.racine.visible = JEU.vivant && lun < 0.55;
    this.distCam = amorti(this.distCam ?? 4.6, this.monture ? lerp(this.monture.recul || 8, lun ? 0.4 : 5, z) : this.taille > 0.3 ? lerp(10, lun ? 1 : 6, z) : this.plane || this.haut > 14 + this.perche ? 8.5 : this.grap ? 6.4 : lerp(5, lun ? 0.4 : 2.5, z), 6, JEU.dt);
    let D = this.distCam; const T = this.dedans || this.monte;
    /* Dans une maison ou contre un mur, la caméra reste du même côté que le joueur. */
    if (!T && !this.monture && JEU.batis.length) { const t0 = v3().copy(this.pos).addScaledVector(this.up, 1.7), o = v3().copy(piv).sub(t0), l = o.length(), av = v3().copy(L).negate(); o.multiplyScalar(1 / l); let k = l; for (const b of JEU.batis) { const t = b.touche(t0, o, l + 0.25); if (t >= 0) k = Math.min(k, Math.max(0, t - 0.25)); } if (k < l) piv.copy(t0).addScaledVector(o, k); for (const b of JEU.batis) { const t = b.touche(piv, av, D + 0.3); if (t >= 0) D = Math.min(D, Math.max(0.05, t - 0.3)); } this.serre = D < this.distCam; } else this.serre = false;
    /* Dans une tour, la caméra reste entre les murs et passe en vue à la première personne si elle est trop près. */
    if (T) { const l = T.local(piv, _i3), M = TOUR.i - 0.3, yM = this.monte ? 99 : TOUR.h - 0.75, b = v3().copy(l), x = clamp(l.x, -M, M), z = clamp(l.z, l.z < -TOUR.i ? -9 : -M, M); piv.add(b.set(x - l.x, 0, z - l.z).applyQuaternion(T.m.quaternion)); for (let i = 0; i < 14; i++) { const q = T.local(_i1.copy(piv).addScaledVector(L, -D), _i3); if ((Math.abs(q.x) < M && q.z < M && (q.z > -M || Math.abs(q.x) < TOUR.porte - 0.25) || q.y > TOUR.h + 0.4) && q.y < Math.max(yM, q.y > TOUR.h + 0.4 ? 99 : 0) && q.y > TOUR.sol + 0.2) break; D *= 0.82; } vue.pos.copy(piv).addScaledVector(L, -D); if (D < 1.25) { this.perso.racine.visible = false; D = Math.min(D, 0.35); vue.pos.copy(piv).addScaledVector(L, -D); } }
    else for (let i = 0; i < 12; i++) { vue.pos.copy(piv).addScaledVector(L, -D); if (P.altitude(vue.pos) > 0.4 && !(JEU.merveilles && !this.monture && JEU.merveilles.gene(vue.pos)) && !JEU.proches.some(o => o.vif && o.r > 1.5 && vue.pos.distanceTo(_i1.copy(o.p).addScaledVector(o.d, o.yc)) < o.rc + 0.5) && !JEU.murs.some(m => m.type === 'tour' && m.dansCarre(m.local(vue.pos, _i3), TOUR.e + 0.35) && _i3.y < TOUR.h + 1.1 && _i3.y > -1)) break; D *= 0.8; }
    /* Au fond d'un trou, la caméra reste dans le trou, avec le joueur sous les yeux. */
    if (this.creux > 0.8 && !T && !this.monture) { for (let t = 0.35; t < D; t += 0.3) if (P.altitude(_i1.copy(piv).addScaledVector(L, -t)) < 0.5) { D = Math.max(0.05, t - 0.35); break; } vue.pos.copy(piv).addScaledVector(L, -D); }
    if (D < 1.25 && this.creux > 0.8 && !T) { this.perso.racine.visible = false; D = Math.min(D, 0.3); vue.pos.copy(piv).addScaledVector(L, -D); }
    if (this.serre && D < 1.15) { this.perso.racine.visible = false; D = Math.min(D, 0.3); vue.pos.copy(piv).addScaledVector(L, -D); }
    vue.q.setFromRotationMatrix(_bm.lookAt(vue.pos, _i1.copy(vue.pos).add(L), this.up));
    vue.fov = lerp(66, ARMES[this.arme].lunette ? 21 : 46, z) + (JEU.calme ? 0 : clamp((this.v.length() - 9) / 20) * 9);
    vue.avance = D;
  }
}

Object.assign(Joueur.prototype, OUTIL_JOUEUR);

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
      if (P.relief(c) < P.mer + 0.9 || P.pente(c) > 0.3 || P.creux(c) > 0.1 || (P.trouee() && [0, 1, 2, 3].some(k => P.creux(glisser(c, t.clone().applyAxisAngle(c, k * 1.57), 3, P.R)) > 0.3))) continue;
      const p = P.point(c, 0);
      if (P.decors.some(o => o.vif && o.r > 0 && o.p.distanceTo(p) < o.r + 4.2)) continue;
      if (P.bati(c, 4) || JEU.foreuses.some(f => !f.mort && f.pos.distanceTo(p) < 9) || JEU.coffres.some(k => k.pos.distanceTo(p) < 5) || (JEU.ferme && JEU.ferme.solides.some(s => s.pos.distanceTo(p) < s.r + 5))) continue;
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
    const but = C.tir || C.viseAppuye ? J.visee(f, 340) : null, k = puissance(J.niv.navette);
    if (C.tir && this.tir <= 0) {
      this.tir = 0.095; this.cote ^= 1; this.m.updateMatrixWorld(true);
      const b = this.m.localToWorld(v3().copy(this.m.bouches[this.cote])), d = v3().copy(but).sub(b).normalize();
      J.proj.tirer('laser', b, d.multiplyScalar(430).add(this.v), { ami: true, deg: 21 * k, vie: 0.95, src: 'navette' }); J.fx.part.emettre(b, this.v, '#ff8a2a', 0.07, 2.6, 0.6, { f: 2.4 }); Son.jouer('laser');
    }
    if (C.viseAppuye && this.missiles > 0) {
      this.missiles--; this.rm = 0;
      const c = J.verrou(f, 330, 0.9), b = v3().copy(this.pos).addScaledVector(_Y.clone().applyQuaternion(this.q), -1.4), d = f.clone().add(v3(rand(-0.2, 0.2), rand(-0.2, 0.2), rand(-0.2, 0.2))).normalize();
      J.proj.tirer('missile', b, d.multiplyScalar(150 + Math.max(0, this.v.dot(f))), { ami: true, deg: 130 * k, zone: 9, vie: 2.6, guide: c, virage: 7, src: 'navette' }); Son.jouer('missile');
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
