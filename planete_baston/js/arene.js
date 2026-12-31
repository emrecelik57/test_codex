'use strict';
/* L'arène : des combats en équipe de trois contre trois sur une grande planète, avec des robots, des amis, ou les deux.
   Un seul appareil (l'hôte) décide de l'objectif, du score et des robots ; chacun décide de son propre personnage. Seul, on est son propre hôte. */

const COUL_CAMP = { ami: '#3fb0ff', rival: '#ff5a5f' };
/* Force des armes entre joueurs : un combat doit durer quelques secondes. */
const K_ARENE = 0.5, CRIT_ARENE = 1.45, REVIENT = 4.5, PROTEGE = 2.2;
const PRENOMS = ['Zappy', 'Moka', 'Turbo', 'Pixel', 'Biscotte', 'Raviole', 'Cactus', 'Nougat', 'Boulon', 'Cosmo', 'Pépite', 'Zigzag', 'Farfelu', 'Wasabi', 'Comète', 'Gadget', 'Ratatouille', 'Kiwi', 'Mistral', 'Bobine'];
const RANGS = [[0, 'Recrue'], [60, 'Bagarreur'], [150, 'Cogneur'], [280, 'Champion'], [450, 'Terreur'], [700, 'Légende']];
const rangDe = e => RANGS.filter(r => e >= r[0]).pop();

/* Comment chaque robot se bat : une arme, une distance favorite, un rythme. */
const STYLES = [
  { id: 'rafale', arme: 0, ideal: 17, portee: 34, cad: 7, deg: 21, vit: 110, vie: 0.42, type: 'plasma', salve: 1.3, pause: 0.7 },
  { id: 'choc', arme: 1, ideal: 7, portee: 14, cad: 1, deg: 12, vit: 100, vie: 0.2, type: 'plomb', plombs: 7, ecart: 0.075, salve: 9, pause: 0 },
  { id: 'bombe', arme: 2, ideal: 21, portee: 36, cad: 0.72, deg: 92, vit: 42, vie: 2.2, type: 'nova', zone: 4.6, poids: 14, salve: 9, pause: 0 },
  { id: 'guet', arme: 3, ideal: 34, portee: 62, cad: 0.42, deg: 118, type: 'rayon', charge: 1.05, salve: 9, pause: 0 },
];

/* ---------- Un combattant : robot, ou joueur à distance ---------- */
class Combattant {
  constructor(A, o) {
    Object.assign(this, { A, id: o.id, nom: o.nom, camp: o.camp, robot: !!o.robot, local: !!o.local, moi: false, idTenue: o.tenue, style: STYLES[o.style || 0], niv: o.niv ?? 0.4 });
    this.perso = new Perso(TENUES.find(t => t.id === o.tenue) || TENUES[0]); this.m = this.perso.racine; JEU.sc.add(this.m); const c = COUL_CAMP[A.relation(this.camp)], M = this.perso.mat; M.u.uLisere.value.set(c).multiplyScalar(1.5);
    this.anneau = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 32).rotateX(-Math.PI / 2), matTrace(c)); this.anneau.material.opacity = 0.8; this.anneau.renderOrder = 2; JEU.sc.add(this.anneau);
    this.e = { nom: this.nom, r: 0.72, yc: 1.05, deg: 10, prime: 0 }; this.max = 100; this.maxB = 100; this.up = v3(0, 1, 0); this.pos = v3(); this.v = v3(); this.cap = v3(1, 0, 0); this.face = v3(1, 0, 0); this.c = v3(); this.alerte = true; this.arme = this.style.arme; this.pres = []; this.stats = { ko: 0, morts: 0, pts: 0 }; this.tampon = [];
  }
  get P() { return this.A.P; }
  centre(s) { return s.copy(this.pos).addScaledVector(this.up, 1.05); }
  touche(a, dir, L, r) {
    const t = rayonSphere(a, dir, L, _i1.copy(this.pos).addScaledVector(this.up, 0.95), 0.68 + r), u = rayonSphere(a, dir, L, _i1.copy(this.pos).addScaledVector(this.up, 1.85), 0.4 + r); if (t < 0 && u < 0) return null;
    return u >= 0 && (t < 0 || u < t) ? { t: u, crit: true } : { t, crit: false };
  }
  blesser(d) { this.pv -= d; }
  /* Part de vie affichée au-dessus de la tête : vie et bouclier ensemble. */
  get part() { return clamp((this.pv + this.bouclier) / (this.max + this.maxB)); }
  renaitre(tout) {
    const A = this.A, n = A.rang(this); this.d0 = A.depart(this.camp, n); this.up.copy(this.d0); this.alt = tout ? 0 : 12; this.vr = 0; this.v.set(0, 0, 0); this.auSol = this.alt === 0; this.P.point(this.up, this.alt, this.pos); this.cap.copy(A.versCentre(this.up)); this.face.copy(this.cap); this.c.copy(this.pos).addScaledVector(this.up, 1.15);
    this.pv = this.max; this.bouclier = this.maxB; this.mort = false; this.protege = tout ? 0 : PROTEGE; this.flash = 0; this.vu = 0; this.repos = 9; this.porte = false; this.cible = null; this.erreur = 1; this.feu = rand(0.4, 1); this.salve = 0; this.charge = 0; this.dash = 0; this.dashDelai = rand(1, 4); this.pense = 0; this.cote = Math.random() < 0.5 ? 1 : -1; this.bloque = 0; this.tMur = 0; this.tampon = []; this.m.visible = true; this.anneau.visible = true;
  }
  /* Seul le propriétaire enlève de la vie. */
  encaisser(d, par) {
    if (this.mort) return; const b = Math.min(this.bouclier, d); this.bouclier -= b; this.pv -= d - b; this.repos = 0; this.flash = 1; this.vu = 3.5; if (!this.cible || Math.random() < 0.4) { const f = this.A.qui(par); if (f && !f.mort) { this.cible = f; this.erreur = Math.max(this.erreur, 0.5); } }
    if (this.pv <= 0) this.A.annoncerKo(this, par);
  }
  tomber() { this.mort = true; this.tMort = this.A.attente(); this.stats.morts++; this.m.visible = this.anneau.visible = false; const t = this.perso.tenue, c = this.centre(v3()); JEU.fx.explosion(c, 1, ['#ffffff', COUL_CAMP[this.A.relation(this.camp)], t.c1], { debris: 14, couleurs: [t.c1, t.c2, t.c3] }); Son.jouer('mort', JEU.volume(c)); }

  maj(dt) {
    this.vu = Math.max(0, this.vu - dt); this.flash = Math.max(0, this.flash - dt * 7); this.protege = Math.max(0, this.protege - dt);
    if (this.mort) { if (this.local) { this.tMort -= dt; if (this.tMort <= 0) { this.renaitre(); this.A.dire({ k: 'vit', id: this.id }); } } return; }
    if (this.local) { this.repos += dt; if (this.repos > 5) this.bouclier = Math.min(this.maxB, this.bouclier + 16 * dt); this.agir(dt); } else this.suivre(dt);
    this.c.copy(this.pos).addScaledVector(this.up, 1.15); this.poser(dt);
  }
  poser(dt) {
    const f = this.face, vit = this.v.length(), but = this.cible || this.tirant > 0 || vit < 0.6 ? this.cap : _i1.copy(this.v).normalize(); this.tirant = Math.max(0, (this.tirant || 0) - dt); f.addScaledVector(this.up, -f.dot(this.up)).normalize(); const an = Math.atan2(_i2.crossVectors(f, but).dot(this.up), f.dot(but)); f.applyAxisAngle(this.up, an * (1 - Math.exp(-14 * dt))).normalize();
    this.m.position.copy(this.pos); repere(this.up, f, this.m.quaternion); const g = _i2.crossVectors(this.up, f); this.perso.actif = this.arme; this.perso.maj(dt, { vx: -this.v.dot(g), vz: this.v.dot(f), sol: this.auSol, vr: this.vr, tangage: this.tangage || 0, arme: this.arme, tourne: this.tirant > 0 && !this.arme ? 1 : 0, jet: this.jet ? 1 : 0, plane: false });
    this.perso.mat.u.uFlash.value = this.protege > 0 ? 0.25 + 0.25 * Math.sin(JEU.temps * 18) : this.flash * 0.45; const s = this.P.sol(this.up); this.anneau.position.copy(this.up).multiplyScalar(s + 0.12).add(this.P.pos); this.anneau.quaternion.setFromUnitVectors(_Y, this.up);
  }

  /* ---------- Joueur à distance : on glisse entre les positions reçues, avec un léger retard ---------- */
  recevoir(s, t) { this.tampon.push({ t, ...s }); if (this.tampon.length > 12) this.tampon.shift(); this.pv = s.pv; this.bouclier = s.bo; this.arme = s.arme; this.dash = s.dash ? 0.1 : 0; if (s.mort && !this.mort) { this.mort = true; this.m.visible = this.anneau.visible = false; } else if (!s.mort && this.mort && (this.tRevient = (this.tRevient || 0) + 1) > 6) { this.tRevient = 0; this.renaitre(); } if (!this.mort) this.tRevient = 0; }
  suivre(dt) {
    const T = this.tampon; if (!T.length) return; const t = this.A.horloge - 0.15; while (T.length > 2 && T[1].t < t) T.shift(); const a = T[0], b = T[1] || a, k = b === a ? 0 : clamp((t - a.t) / Math.max(0.01, b.t - a.t), 0, 1.6), p = _i3.lerpVectors(a.p, b.p, k).clone();
    if (p.distanceTo(this.pos) > 14) this.pos.copy(p); this.v.copy(p).sub(this.pos).multiplyScalar(1 / Math.max(dt, 0.01)); this.pos.copy(p); this.P.haut(this.pos, this.up); this.vr = this.v.dot(this.up); this.v.addScaledVector(this.up, -this.vr).clampLength(0, 32); this.cap.lerpVectors(a.c, b.c, clamp(k)).addScaledVector(this.up, -this.cap.dot(this.up)).normalize(); this.tangage = lerp(a.ta, b.ta, clamp(k)); this.auSol = !!b.sol; this.jet = !!b.jet; if (b.tir) this.tirant = 0.3; if (b.prot) this.protege = 0.2;
  }

  /* ---------- Robot ---------- */
  agir(dt) {
    const A = this.A, P = this.P, h = this.up; this.pense -= dt; this.feu -= dt; this.dashDelai -= dt; this.dash -= dt; this.tMur -= dt;
    if (A.etat !== 'jeu') { this.v.multiplyScalar(Math.exp(-6 * dt)); this.bouger(dt, 0); return; }
    if (this.pense <= 0) this.reflechir();
    if (this.cible && (this.cible.mort || this.cible.protege > 0.6)) this.cible = null;
    const o = this.objectif, v = v3(); let vit = 8.6 * lerp(0.86, 1, this.niv);
    if (o) { v.copy(o.d).sub(h); v.addScaledVector(h, -v.dot(h)); const l = v.length() * P.R, c = this.cible, D = c ? c.pos.distanceTo(this.pos) : 99;
      if (l > (o.r || 1.5)) v.normalize(); else v.set(0, 0, 0);
      /* En combat, le robot tourne autour de sa cible, sauf si l'objectif presse. */
      if (c && !o.presse && D < this.style.portee) { const t = v3().copy(c.pos).sub(this.pos); t.addScaledVector(h, -t.dot(h)).normalize(); const s = v3().crossVectors(h, t).multiplyScalar(this.cote), k = clamp((D - this.style.ideal) / 5, -1, 1); v.multiplyScalar(o.poids ?? 0.55).addScaledVector(s, 0.7).addScaledVector(t, k * 0.8); if (v.lengthSq() > 1) v.normalize(); }
      else if (o.presse || l > 26) vit = 12; }
    if (this.porte) vit *= 0.8; else if (this.dashDelai <= 0 && v.lengthSq() > 0.5 && (this.repos < 0.4 || (o && (o.frappe || (o.presse && Math.random() < 0.4))))) { this.dash = 0.22; this.dashDelai = lerp(6, 3, this.niv); this.dirDash = v.clone().normalize(); }
    if (this.dash > 0) this.v.copy(this.dirDash).multiplyScalar(27); else this.v.addScaledVector(h, -this.v.dot(h)).lerp(v.multiplyScalar(vit * (P.mouille(h) && this.alt < 0.3 ? 0.62 : 1)), 1 - Math.exp(-(this.auSol ? 9 : 3) * dt));
    this.bouger(dt, vit); this.combattre(dt);
  }
  bouger(dt, vit) {
    const P = this.P, h = this.up, av = this.pos.clone(), r0 = this.pos.distanceTo(P.pos), sol0 = r0 - this.alt; let d = v3().copy(this.pos).addScaledVector(this.v, dt).sub(P.pos).normalize(), sol = P.sol(d); const pas = this.v.length() * dt, monte = (sol - P.sol(h)) / Math.max(0.03, pas);
    if (this.auSol && monte > 1.3 && pas > 0.01) { this.auSol = false; this.vr = 9.5; }
    for (const m of JEU.murs) { if (m.pos.distanceToSquared(this.pos) > 60) continue; const x = m.type === 'rampe' ? m.marche(m.local(this.pos, _i3)) : null; if (x !== null) sol = Math.max(sol, m.pos.distanceTo(P.pos) + x); }
    if (this.auSol) { if (sol < sol0 - 0.5 - pas * 1.3) { this.auSol = false; this.vr = 0; this.alt = r0 - sol; } else this.alt = 0; } if (!this.auSol) { this.vr -= 25 * dt; let r = r0 + this.vr * dt; if (this.jet && this.vr < 5) this.vr += 48 * dt; if (r <= sol) { r = sol; this.auSol = true; this.vr = 0; this.alt = 0; if (this.porte !== undefined && this.tombe) this.tombe = false; } else this.alt = r - sol; }
    h.copy(d); this.pos.copy(d).multiplyScalar(sol + this.alt).add(P.pos);
    const pousse = (p, m) => { const l = _i1.copy(this.pos).sub(p); l.addScaledVector(h, -l.dot(h)); const k = l.length(); if (k < m && k > 1e-3) { this.pos.addScaledVector(l, (m - k) / k); return true; } return false; };
    let gene = false; for (const o of this.pres) if (o.r > 0 && this.alt < o.h) { if (o.ressort) { if (this.alt < 1.6 && this.vr <= 0.1 && this.pos.distanceTo(o.p) < 2 * o.e) { this.vr = 21; this.auSol = false; this.alt = Math.max(this.alt, 0.1); o.rebond = 1; JEU.rebonds.add(o); } } else if (pousse(o.p, o.r + 0.45)) gene = true; }
    for (const o of this.A.solides) if (this.alt < o.h && pousse(o.pos, o.r + 0.45)) gene = true;
    for (const m of JEU.murs) { const k = m.bloque(m.local(this.pos, _i3)); if (k) { this.pos.add(_i1.copy(k).applyQuaternion(m.m.quaternion)); gene = true; } }
    for (const f of this.A.l) if (f !== this && !f.mort) pousse(f.pos, 0.95);
    P.haut(this.pos, h); if (vit && this.v.length() > 3 && this.pos.distanceTo(av) < pas * 0.4) this.bloque += dt; else this.bloque = Math.max(0, this.bloque - dt * 2);
    if ((this.bloque > 0.25 || (gene && Math.random() < dt * 3)) && this.auSol) { this.vr = 11; this.auSol = false; this.bloque = 0; this.cote *= -1; this.jet = Math.random() < 0.5; } if (this.auSol || this.vr < -6 || this.alt > 6) this.jet = false;
  }
  reflechir() {
    const A = this.A, P = this.P; this.pense = lerp(0.42, 0.2, this.niv) * rand(0.8, 1.2); this.pres = A.voisins(this.pos, 11); this.objectif = A.mode.but(this); if (Math.random() < 0.2) this.cote *= -1; if (this.auSol && this.cible && Math.random() < 0.16 + this.niv * 0.12) { this.vr = 11; this.auSol = false; }
    let b = null, s = 1e9; const o = this.centre(v3()); for (const f of A.l) { if (f.camp === this.camp || f.mort || f.protege > 0.6) continue; const D = f.pos.distanceTo(this.pos); if (D > Math.max(30, this.style.portee + 4)) continue; const x = D * (f.porte ? 0.35 : 1) * (f === this.cible ? 0.7 : 1); if (x < s && A.libre(o, f.centre(v3()))) { s = x; b = f; } }
    if (b !== this.cible) { this.cible = b; this.erreur = 1; this.feu = Math.max(this.feu, lerp(0.65, 0.22, this.niv)); this.charge = 0; }
    /* Un petit mur quand ça chauffe. */
    if (b && this.repos < 0.5 && this.pv + this.bouclier < 110 && this.tMur <= 0 && this.auSol && Math.random() < 0.3 + this.niv * 0.3) { this.tMur = rand(9, 16); const t = v3().copy(b.pos).sub(this.pos); t.addScaledVector(this.up, -t.dot(this.up)).normalize(); const d = glisser(this.up, t, 2.8, P.R), R = P.sol(d) - 0.12; const m = Piece.poser('mur', v3().copy(d).multiplyScalar(R).add(P.pos), d, t.addScaledVector(d, -t.dot(d)).normalize(), R, this.camp); A.piecePosee(m); }
  }
  combattre(dt) {
    const A = this.A, S = this.style, c = A.mode.cible ? A.mode.cible(this) || this.cible : this.cible; this.erreur = Math.max(lerp(0.34, 0.1, this.niv), this.erreur - dt * lerp(0.55, 1.3, this.niv));
    if (!c) { if (this.v.lengthSq() > 1) this.cap.lerp(_i1.copy(this.v).normalize(), 1 - Math.exp(-6 * dt)); this.cap.addScaledVector(this.up, -this.cap.dot(this.up)).normalize(); this.tangage = 0; this.charge = 0; return; }
    const o = this.centre(v3()).addScaledVector(this.up, 0.25), p = c.centre(v3()), D = o.distanceTo(p); if (S.vit && c.v) p.addScaledVector(c.v, D / S.vit * rand(0.5, 1)); if (S.poids) p.addScaledVector(this.up, 0.5 * 14 * (D / S.vit) ** 2 - 0.8);
    this.derive = this.derive || v3(); if (Math.random() < dt * 4) this.derive.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)); p.addScaledVector(this.derive, this.erreur * (1.1 + D * 0.055)); const dir = p.sub(o).normalize(), pl = v3().copy(dir).addScaledVector(this.up, -dir.dot(this.up)).normalize(); this.cap.lerp(pl, 1 - Math.exp(-11 * dt)).addScaledVector(this.up, -this.cap.dot(this.up)).normalize(); this.tangage = Math.asin(clamp(dir.dot(this.up), -0.95, 0.95));
    if (D > S.portee || this.protege > 0.5 || this.cap.dot(pl) < 0.9) { this.charge = 0; return; }
    if (S.type === 'rayon') {
      if (this.charge <= 0) { if (this.feu <= 0 && A.libre(o, c.centre(v3()))) { this.charge = S.charge; Son.jouer('visee', JEU.volume(o)); this.vise = dir.clone(); } return; }
      this.charge -= dt; if (this.charge > 0.28) this.vise.lerp(dir, 1 - Math.exp(-7 * dt)).normalize(); const b = this.bouche(); if (this.charge > 0) { if (this.charge > 0.28 || Math.sin(JEU.temps * 60) > 0) JEU.rayons.trait(b, v3().copy(b).addScaledVector(this.vise, Math.min(D + 4, 60)), COUL_CAMP[A.relation(this.camp)], 0.02, 0.03); return; } this.feu = 1 / S.cad * rand(0.85, 1.25); this.tirant = 0.4; this.perso.recul = 1.6; A.rayon(this, b, this.vise.clone(), S.deg); return;
    }
    this.salve += dt; if (this.salve > S.salve) { if (this.salve > S.salve + S.pause) this.salve = 0; return; } if (this.feu > 0) return; if (!A.libre(o, c.centre(v3()))) { this.feu = 0.25; return; }
    this.feu = 1 / S.cad * rand(0.95, 1.1); this.tirant = 0.4; this.perso.recul = Math.max(this.perso.recul, S.arme ? 1.5 : 0.5); const b = this.bouche(), n = S.plombs || 1;
    for (let i = 0; i < n; i++) { const w = dir.clone(); if (S.ecart) w.add(_i1.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(S.ecart)).normalize(); JEU.proj.tirer(S.type, b, w.multiplyScalar(S.vit), { camp: this.camp, auteur: this.id, deg: S.deg, vie: S.vie, zone: S.zone || 0, poids: S.poids || 0 }); }
    Son.jouer(ARMES[S.arme].son, JEU.volume(b) * 0.55); JEU.fx.part.emettre(b, v3(), MUNITIONS[S.type].c, 0.07, S.arme ? 2 : 1.2, 0.3, { f: 2.2 });
  }
  bouche() { this.m.updateMatrixWorld(true); const w = this.perso.armes[this.arme]; return w.localToWorld(v3().copy(w.userData.bouche)); }
  retirer() { JEU.sc.remove(this.m, this.anneau); this.perso.jeter(); this.anneau.geometry.dispose(); this.anneau.material.dispose(); }
}

/* Le joueur de cet appareil, vu comme un combattant parmi les autres. */
class Moi {
  constructor(A, o) { Object.assign(this, { A, id: o.id, nom: A.reseau ? o.nom : 'Toi', camp: o.camp, robot: false, local: true, moi: true, idTenue: o.tenue, stats: { ko: 0, morts: 0, pts: 0 }, porte: false, protege: 0, e: { nom: o.nom, r: 0.62, yc: 1.05 } }); }
  get pos() { return JEU.joueur.pos; } get up() { return JEU.joueur.up; } get c() { return JEU.joueur.c; } get v() { return JEU.joueur.v; } get cap() { return JEU.joueur.cap; } get mort() { return !JEU.vivant; } get pv() { return JEU.pv; } get bouclier() { return JEU.bouclier; }
  centre(s) { return s.copy(JEU.joueur.c); }
  touche(a, dir, L, r) { if (JEU.joueur.dash > 0) return null; const t = rayonSphere(a, dir, L, JEU.joueur.c, 0.62 + r); return t < 0 ? null : { t, crit: false }; }
  encaisser(d, par) { if (JEU.joueur.dash > 0) return; const f = this.A.qui(par); this.par = par; this.tPar = JEU.temps; JEU.blesser(d, f ? f.pos : null); }
  tomber() {}
  maj(dt) { this.protege = Math.max(0, this.protege - dt); if (this.protege > 0) JEU.joueur.perso.mat.u.uFlash.value = 0.25 + 0.25 * Math.sin(JEU.temps * 18); }
  retirer() {}
}

/* ---------- La partie ---------- */
class Arene {
  /* equipe : [{ id, nom, camp, tenue, robot, style, niv }], moi : identifiant du joueur local */
  constructor(P, o) {
    this.P = P; this.hote = o.hote !== false; this.reseau = o.reseau || null; this.camp = o.equipe.find(f => f.id === o.moi).camp; this.fiche = MODES.find(m => m.id === o.mode); this.score = [0, 0]; this.t = this.fiche.duree; this.etat = 'compte'; this.compte = 4.2; this.horloge = 0; this.mur = 0; this.tEnvoi = 0; this.paquet = []; this.fil = 0; this.cases = new Map();
    for (const d of P.decors) { const k = this.cle(d.p); (this.cases.get(k) || this.cases.set(k, []).get(k)).push(d); }
    this.zone = new Zone(P, P.depart, ARENE.rayon); this.zone.m.material.uniforms.uL.value = 0.22; this.bases = [0, 1].map(c => { const m = creerBase(COUL_CAMP[this.relation(c)], c); const d = P.bases[c]; m.position.copy(P.point(d, 0)); repere(d, this.versCentre(d), m.quaternion); JEU.sc.add(m); return m; });
    /* Ce qu'on ne traverse pas : les colonnes des bases, les nids et les phares. */
    this.solides = []; P.bases.forEach(d => { const t = this.versCentre(d), g = v3().crossVectors(d, t); for (const s of [-1, 1]) this.solides.push({ pos: P.point(glisser(glisser(d, t, -5.4, P.R), g, s * 7.4, P.R), 0), r: 0.85, h: 8 }); });
    this.l = []; for (const f of o.equipe) this.l.push(f.id === o.moi ? (this.moi = new Moi(this, f)) : new Combattant(this, { ...f, local: f.robot && this.hote })); this.l.forEach(f => f.moi || f.renaitre(true)); this.trier(); this.mode = new this.fiche.classe(this);
    if (o.cours) { this.t = clamp(+o.cours.t || 0, 0, 600); this.score = [0, 1].map(i => clamp(+o.cours.sc[i] || 0, 0, 100)); this.etat = 'jeu'; } if (this.reseau) this.reseau.brancher(this);
  }
  /* Une place change de main : un robot cède la sienne à un joueur, ou l'inverse. */
  remplacer(id, f) { const i = this.l.findIndex(x => x.id === id); if (i < 0 || this.l[i].moi) return; const v = this.l[i]; v.porte = false; if (this.hote) this.mode.tombe(v); v.retirer(); v.mort = true; const n = this.l[i] = new Combattant(this, { ...f, local: f.robot && this.hote }); n.renaitre(true); n.protege = PROTEGE; this.trier(); }
  robotNeuf(camp) { const l = complete(this.l.filter(f => f.camp !== camp).map(f => ({ id: f.id, nom: f.nom, camp: f.camp, tenue: f.idTenue })).concat(this.l.filter(f => f.camp === camp).slice(0, 2).map(f => ({ id: f.id, nom: f.nom, camp, tenue: f.idTenue }))), JEU.carriere.etoiles); return { ...l[l.length - 1], id: 'r' + (Math.random() * 1e6 | 0) }; }
  changerHote(oui) { this.hote = oui; for (const f of this.l) if (f.robot) { f.local = oui; f.tampon = []; if (oui) { f.alt = Math.max(0, this.P.altitude(f.pos)); f.auSol = f.alt < 0.1; f.vr = 0; if (f.mort) f.tMort = REVIENT; } } }
  relation(c) { return c === this.camp ? 'ami' : 'rival'; }
  qui(id) { return this.l.find(f => f.id === id) || null; }
  trier() { JEU.ennemis = this.l.filter(f => f.camp !== this.camp && !f.mort && !f.moi); }
  rang(f) { return this.l.filter(x => x.camp === f.camp).indexOf(f); }
  attente() { return REVIENT; }
  versCentre(d) { const t = v3(0, 1, 0).addScaledVector(d, -d.y); return t.lengthSq() < 1e-4 ? v3(d.x > 0 ? -1 : 1, 0, 0) : t.normalize(); }
  depart(camp, n) { const d = this.P.bases[camp], t = this.versCentre(d), g = v3().crossVectors(d, t); return glisser(glisser(d, t, n === 0 ? 8 : 6, this.P.R), g, [0, 4.6, -4.6][Math.max(0, n)] || 0, this.P.R); }

  /* ---------- Voisinage et tirs ---------- */
  cle(p) { return Math.floor((p.x - this.P.pos.x) / 14) * 4096 + Math.floor((p.z - this.P.pos.z) / 14); }
  voisins(p, r) { const l = [], X = this.P.pos.x, Z = this.P.pos.z; for (let x = Math.floor((p.x - X - r) / 14); x <= Math.floor((p.x - X + r) / 14); x++) for (let z = Math.floor((p.z - Z - r) / 14); z <= Math.floor((p.z - Z + r) / 14); z++) { const c = this.cases.get(x * 4096 + z); if (c) for (const d of c) if (d.p.distanceToSquared(p) < (r + d.rc) ** 2) l.push(d); } return l; }
  /* Ligne de vue : relief et gros abris. */
  libre(a, b) {
    if (!JEU.degage(a, b)) return false; const d = v3().copy(b).sub(a), L = d.length(); d.multiplyScalar(1 / (L || 1)); for (const o of this.voisins(v3().copy(a).lerp(b, 0.5), L / 2)) if (o.rc > 1.2 && !o.ressort && rayonSphere(a, d, L, _i1.copy(o.p).addScaledVector(o.d, o.yc), o.rc * 0.9) >= 0) return false; return true;
  }
  /* Premier obstacle sur le trajet d'un tir : adversaire, mur adverse, boule, abri ou sol. */
  collision(a, dir, L, r, o) {
    const camp = o.camp ?? this.camp; let t = L + 1, f = null, crit = false, m = null, quoi = '';
    for (const x of this.l) { if (x.camp === camp || x.mort) continue; const k = x.touche(a, dir, L, r); if (k && k.t < t) { t = k.t; f = x; crit = k.crit; quoi = 'f'; } }
    for (const x of JEU.murs) { if (x.camp === camp) continue; const k = x.touche(a, dir, L); if (k >= 0 && k < t) { t = k; m = x; quoi = 'm'; } }
    if (this.mode.touche) { const k = this.mode.touche(a, dir, L, r); if (k >= 0 && k < t) { t = k; quoi = 'b'; } }
    for (const x of this.voisins(a, 2 + L)) { if (!x.rc || x.ressort && x.h < 1) continue; const k = rayonSphere(a, dir, L, _i1.copy(x.p).addScaledVector(x.d, x.yc), x.r > 0 ? Math.min(x.rc, x.r + 0.6) : 0); if (x.r > 0 && k >= 0 && k < t) { t = k; quoi = 'd'; } }
    if (this.P.altitude(_i1.copy(a).addScaledVector(dir, Math.min(t, L))) < 0) { let b = 0, c = Math.min(t, L); for (let i = 0; i < 5; i++) { const x = (b + c) / 2; if (this.P.altitude(_i1.copy(a).addScaledVector(dir, x)) < 0) c = x; else b = x; } if (b < t) { t = b; quoi = 's'; } }
    if (!quoi) return null; const point = v3().copy(a).addScaledVector(dir, t);
    if (!o.zone) { if (quoi === 'f') { if (!o.fantome) this.degats(f, o.deg * K_ARENE * (crit ? CRIT_ARENE : 1), o.auteur ?? this.moi.id, crit, point); } else if (quoi === 'm') m.blesser(o.deg * 1.3); else if (quoi === 'b') this.mode.pousser(dir, o.fantome ? 0 : o.deg, o.auteur ?? this.moi.id); }
    return { point, o: null };
  }
  explosion(o, p) {
    const camp = o.camp ?? this.camp, auteur = o.auteur ?? this.moi.id, f = d => 1 - d / o.zone * 0.6; JEU.fx.explosion(p, o.zone / 5, ['#ff9aea', '#ff3fd0', '#8a4fff']);
    if (!o.fantome) for (const x of [...this.l]) if (x.camp !== camp && !x.mort) { const d = Math.max(0, x.centre(_i1).distanceTo(p) - 0.7); if (d < o.zone) this.degats(x, o.deg * K_ARENE * f(d), auteur, false, x.centre(v3())); }
    for (const m of JEU.murs) if (m.camp !== camp && m.milieu(_i3).distanceTo(p) < o.zone + 1.5) m.blesser(o.deg * 1.5);
    if (this.mode.souffle) this.mode.souffle(p, o.zone, o.fantome ? 0 : o.deg, auteur);
    const j = JEU.joueur; if (auteur === this.moi.id && JEU.vivant) { const d = j.c.distanceTo(p); if (d < 4.5) { j.vr = Math.max(j.vr, 15 * (1 - d / 7)); j.auSol = false; } }
  }
  /* Tir instantané du sniper, pour un robot ou pour le joueur. */
  rayon(f, b, dir, deg, bout = 70) {
    const camp = f.camp, c = COUL_CAMP[this.relation(camp)]; for (let t = 1.5; t < bout; t += 1.5) if (this.P.altitude(_i1.copy(b).addScaledVector(dir, t)) < 0) { bout = t; break; } for (const m of JEU.murs) if (m.camp !== camp) { const t = m.touche(b, dir, bout); if (t >= 0) { bout = t; m.blesser(deg); } } for (const x of this.voisins(v3().copy(b).addScaledVector(dir, bout / 2), bout / 2)) if (x.rc > 1.2 && !x.ressort) { const t = rayonSphere(b, dir, bout, _i1.copy(x.p).addScaledVector(x.d, x.yc), x.rc * 0.85); if (t >= 0) bout = t; }
    if (this.mode.touche) { const t = this.mode.touche(b, dir, bout, 0.2); if (t >= 0) this.mode.pousser(dir, deg, f.id); } const fin = v3().copy(b).addScaledVector(dir, bout);
    for (const x of [...this.l]) if (x.camp !== camp && !x.mort) { const k = x.touche(b, dir, bout, 0.14); if (k) this.degats(x, deg * K_ARENE * (k.crit ? CRIT_ARENE : 1), f.id, k.crit, v3().copy(b).addScaledVector(dir, k.t)); }
    this.traitRayon(b, fin, c); this.dire({ k: 'ray', b: nb3(b, this.P), f: nb3(fin, this.P), c: camp });
  }
  traitRayon(b, f, c) { JEU.rayons.trait(b, f, c, 0.09, 0.3); JEU.rayons.trait(b, f, '#ffffff', 0.03, 0.2); JEU.fx.impact(f, v3().copy(b).sub(f).normalize(), c); Son.jouer('aiguille', JEU.volume(b) * 0.8); }

  /* ---------- Dégâts et K.-O. ---------- */
  degats(f, d, auteur, crit, point) {
    if (this.etat !== 'jeu' || f.mort || d <= 0) return; if (f.protege > 0) { Son.jouer('pare', JEU.volume(point) * 0.6); return; }
    if (auteur === this.moi.id && !f.moi) { JEU.ui.nombre(point, d, crit); JEU.ui.touche(crit, false); if (JEU.temps - (this.tT || 0) > 0.05) { this.tT = JEU.temps; Son.jouer(crit ? 'critique' : 'touche'); } f.vu = 3.5; }
    if (f.local) f.encaisser(d, auteur); else { f.flash = 1; this.dire({ k: 'mal', a: f.id, d: Math.round(d * 10) / 10, par: auteur }); }
  }
  /* Appelé chez le propriétaire de la victime, puis transmis à tous. */
  annoncerKo(f, par) { this.ko(f.id, par); this.dire({ k: 'ko', id: f.id, par }); }
  ko(id, par) {
    const f = this.qui(id), a = this.qui(par); if (!f || (f.mort && !f.moi)) return; if (!f.moi) f.tomber(); else f.stats.morts++; f.porte = false; this.mode.tombe(f); this.trier();
    if (a && a !== f) { a.stats.ko++; if (a.moi) { JEU.ui.touche(false, true); JEU.stats.kills++; JEU.pouvoirs.combo.n++; JEU.pouvoirs.combo.t = 4.5; Son.jouer('combo', 1); JEU.ui.annonce(`Tu as mis ${f.nom} K.-O.`); } } JEU.ui.fil(a && a !== f ? `${a.nom} a mis ${f.nom} K.-O.` : `${f.nom} est K.-O.`);
  }
  tomberMoi() { const m = this.moi, par = JEU.temps - (m.tPar ?? -9) < 6 ? m.par : null, f = this.qui(par); JEU.ui.banniere('Pulvérisé', f ? `par ${f.nom}` : 'Reste dans l’arène'); this.annoncerKo(m, par); m.par = null; }
  note(f) { return f.stats.pts * 3 + f.stats.ko - f.stats.morts * 0.3; }
  /* Personne ne bouge avant le signal ; celui qui porte Bidou ne peut ni courir ni s'envoler. */
  brider(C) { if (this.etat === 'compte') Object.assign(C, { x: 0, z: 0, tir: false, tirAppuye: false, saut: false, sautAppuye: false, dash: false, mur: false, rampe: false, grappin: false }); if (this.moi.porte) { C.court = C.dash = C.grappin = false; JEU.joueur.plane = false; } }
  /* ---------- Déroulement ---------- */
  /* `dire` : un vrai but, annoncé en grand à tout le monde. */
  marquer(camp, n, f, dire) {
    this.score[camp] = Math.min(this.fiche.but, this.score[camp] + n); if (f) f.stats.pts++; if (dire) { if (this.hote) this.dire({ k: 'pt', ca: camp, n, f: f ? f.id : null }); const nous = camp === this.camp; JEU.ui.banniere(this.mode.cri[nous ? 0 : 1], `${this.score[this.camp]} à ${this.score[1 - this.camp]}`); Son.jouer(nous ? 'coffre' : 'alarme'); }
    if (this.hote && (this.score[camp] >= this.fiche.but || this.prolonge)) this.finir();
  }
  finir() { if (this.etat === 'fin') return; if (this.hote) this.dire({ k: 'fin', sc: this.score }); const a = this.score[this.camp], b = this.score[1 - this.camp]; this.etat = 'fin'; this.compte = 3.4; this.issue = a > b ? 'Victoire' : a < b ? 'Défaite' : 'Égalité'; JEU.ui.banniere(this.issue, `${a} à ${b}`); Son.jouer(a > b ? 'victoire' : a < b ? 'casse' : 'coffre'); if (a > b) JEU.feteT = 5; this.diffuser(); }
  engager() { this.mode.centrer(); this.replacer(); this.etat = 'compte'; this.compte = 3.2; }
  replacer() { for (const f of this.l) { if (f.moi) JEU.placerArene(false); else if (f.local) f.renaitre(true); } this.trier(); }
  maj(dt) {
    this.horloge += dt; this.zone.maj(dt); this.bases.forEach(b => b.maj(dt)); this.reste = (this.reste || 0) + 1.6 * dt; if (this.reste >= 1) { this.reste--; JEU.mats = Math.min(60, JEU.mats + 1); }
    if (this.etat === 'compte') { const a = Math.ceil(this.compte - 0.2); this.compte -= dt; const n = Math.ceil(this.compte - 0.2); if (n !== a && n > 0 && n < 4) { JEU.ui.titre(String(n)); Son.jouer('visee'); } if (this.compte <= 0.2) { this.etat = 'jeu'; JEU.ui.titre('Baston !'); Son.jouer('alarme'); } }
    else if (this.etat === 'jeu') { if (this.hote) { this.t -= dt; if (this.t <= 0) { this.t = 0; if (this.score[0] !== this.score[1] || this.prolonge) this.finir(); else { this.prolonge = true; this.t = 45; JEU.ui.banniere('Prolongation', 'Le premier qui marque gagne'); Son.jouer('alarme'); this.dire({ k: 'prol' }); } } } else this.t = Math.max(0, this.t - dt); }
    else if (this.etat === 'fin') { this.compte -= dt; if (this.compte <= 0) { JEU.finArene(); return; } }
    for (const f of this.l) f.maj(dt); this.trier(); this.mode.maj(dt); if (this.reseau) this.reseau.maj(dt);
  }
  /* ---------- Réseau : sans effet quand on joue seul ---------- */
  dire(o) { if (this.reseau) this.reseau.envoyer(o); }
  diffuser() { if (this.reseau) this.reseau.presse = true; }
  piecePosee(m) { this.dire({ k: 'mur', ty: m.type, p: nb3(m.pos, this.P), c: nb3v(m.cap), R: Math.round(m.R * 100) / 100, ca: m.camp }); }

  texte() { const T = this.mode.texte(); return { t: this.fiche.nom, s: this.etat === 'compte' ? 'Prépare-toi' : T, n: 0, max: 0 }; }
  reperes() { return this.mode.reperes(); }
  retirer() { this.l.forEach(f => f.retirer()); this.zone.retirer(); this.bases.forEach(b => { JEU.sc.remove(b); b.jeter(); }); this.mode.retirer(); }
}
/* Positions raccourcies pour le réseau, comptées depuis le centre de la planète. */
const nb3 = (p, P) => [p.x - P.pos.x, p.y - P.pos.y, p.z - P.pos.z].map(x => Math.round(x * 100) / 100), nb3v = v => [v.x, v.y, v.z].map(x => Math.round(x * 1000) / 1000), lire3 = (a, P) => v3(a[0], a[1], a[2]).add(P.pos);

/* ---------- Modèles ---------- */
function creerBase(c, camp) {
  const g = new THREE.Group(), a = new Atelier(), F = '#e9e4ff', S = '#6a5bb0'; g.anneaux = [];
  a.add(cyl(9.2, 9.6, 0.5, 48), S, { p: [0, -0.12, 0] }); a.add(tore(9.2, 0.14, 72, 8), c, { p: [0, 0.16, 0], r: [Math.PI / 2, 0, 0], lum: 1.7 }); a.add(tore(6, 0.06, 60, 6), c, { p: [0, 0.16, 0], r: [Math.PI / 2, 0, 0], lum: 1.2 });
  for (const s of [-1, 1]) { a.add(boite(1.1, 6.6, 1.1, 0.2, 5), F, { p: [s * 7.4, 3.3, -5.4], bas: '#a99ae0' }); a.add(boite(1.3, 0.5, 1.3, 0.12), S, { p: [s * 7.4, 6.7, -5.4] }); a.add(new THREE.OctahedronGeometry(0.75), c, { p: [s * 7.4, 8.1, -5.4], e: [0.8, 1.4, 0.8], lum: 1.8 }); a.add(boite(1.7, 3.8, 0.1, 0.03), c, { p: [s * 7.4, 4.3, -4.8], bas: S }); a.add(boite(0.5, 1.6, 0.14, 0.05), '#ffffff', { p: [s * 7.4, 4.8, -4.72], r: [0, 0, s * 0.5] }); }
  a.add(boite(14, 0.7, 0.8, 0.16), F, { p: [0, 6.2, -5.4], bas: '#a99ae0' }); a.add(boite(12.6, 0.16, 0.9, 0.05), c, { p: [0, 5.75, -5.4], lum: 1.6 });
  const M = matCartoon({ rugueux: 0.5 }), m = a.maille(M); m.receiveShadow = true; g.add(m); const h = new THREE.Mesh(new THREE.CylinderGeometry(9.1, 9.1, 2.2, 56, 1, true).translate(0, 1.1, 0), matLueur(c, 0.35)); h.renderOrder = 3; g.add(h);
  g.maj = () => { h.material.opacity = 0.7 + Math.sin(JEU.temps * 2) * 0.2; }; g.jeter = () => { m.geometry.dispose(); M.dispose(); h.geometry.dispose(); h.material.dispose(); }; return g;
}
/* Bidou : une grosse peluche vivante qui dort tout le temps, avec son bonnet de nuit. */
function creerBidou(c) {
  const g = new THREE.Group(), M = g.mat = matCartoon({ rugueux: 0.6, force: 0.9 }), a = new Atelier(), P = '#fff3e2';
  a.add(boule(0.78, 22), P, { p: [0, 0.72, 0], e: [1.05, 0.95, 1], bas: '#e7c9b0' }); a.add(boule(0.5, 18), c, { p: [0, 0.6, 0.34], e: [1, 0.95, 0.75], bas: c }); for (const s of [-1, 1]) { a.add(boule(0.2, 12), P, { p: [s * 0.72, 0.62, 0.18], e: [0.8, 1.1, 0.8] }); a.add(boule(0.24, 12), P, { p: [s * 0.4, 0.13, 0.34], e: [1, 0.75, 1.3] }); a.add(boule(0.11, 10), c, { p: [s * 0.4, 0.12, 0.62], e: [1, 0.8, 0.5] }); a.add(boule(0.2, 12), P, { p: [s * 0.5, 1.42, -0.02] }); a.add(tore(0.1, 0.03, 12, 6, Math.PI), '#3a2a4a', { p: [s * 0.25, 1.16, 0.68], r: [0.25, s * 0.3, Math.PI] }); a.add(boule(0.1, 10), '#ff9ab0', { p: [s * 0.43, 0.98, 0.62], e: [1, 0.7, 0.5] }); }
  a.add(boule(0.09, 10), '#3a2a4a', { p: [0, 1.05, 0.77], e: [1.2, 0.8, 0.7] }); a.add(cone(0.56, 1.0, 18), c, { p: [0.08, 1.72, -0.05], r: [0, 0, -0.35] }); a.add(tore(0.5, 0.12, 24, 8), '#ffffff', { p: [0, 1.36, -0.02], r: [Math.PI / 2, 0.15, 0] }); a.add(boule(0.17, 12), '#ffffff', { p: [0.48, 2.12, -0.05] });
  g.corps = a.maille(M); g.add(g.corps); return g;
}
function creerNid(c) {
  const a = new Atelier(); a.add(cyl(1.5, 1.8, 0.5, 28), '#6a5bb0', { p: [0, 0.35, 0] }); a.add(tore(1.45, 0.3, 28, 10), '#fff3e2', { p: [0, 0.68, 0], r: [Math.PI / 2, 0, 0] }); a.add(cyl(1.35, 1.35, 0.2, 26), c, { p: [0, 0.62, 0] }); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; a.add(boule(0.16, 8), c, { p: [Math.cos(t) * 1.75, 0.62, Math.sin(t) * 1.75], lum: 1.2 }); } return a.maille(MAT.objet);
}
function creerBoulet() { const g = new THREE.Group(), M = g.mat = matCartoon({ rugueux: 0.65, force: 0.8, lisere: '#ffd23d' }), a = new Atelier(); a.add(bosse(1.7, 3, 0.09, 41, true), '#6a5a8a', { bas: '#4a3d66', haut: '#9a86c8' }); for (let i = 0; i < 9; i++) { const d = v3(Math.sin(i * 2.4) * Math.cos(i), Math.cos(i * 1.7), Math.sin(i * 1.1)).normalize(); a.add(new THREE.OctahedronGeometry(0.42), i % 2 ? '#ffd23d' : '#5affe0', { p: [d.x * 1.55, d.y * 1.55, d.z * 1.55], e: [1, 0.6, 1], lum: 1.5 }); } g.add(a.maille(M)); return g; }
/* But de la Météoboule : un trou noir couché dans le sol, entouré d'un anneau. */
function creerBut(c) {
  const g = new THREE.Group(), a = new Atelier(); a.add(tore(4.6, 0.42, 48, 10), '#e9e4ff', { p: [0, 0.3, 0], r: [Math.PI / 2, 0, 0], bas: '#a99ae0' }); a.add(tore(4.6, 0.2, 48, 8), c, { p: [0, 0.66, 0], r: [Math.PI / 2, 0, 0], lum: 1.8 }); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; a.add(cone(0.4, 1.8, 10), '#e9e4ff', { p: [Math.cos(t) * 5.1, 0.9, Math.sin(t) * 5.1], r: [Math.sin(t) * 0.35, 0, -Math.cos(t) * 0.35], haut: c }); } g.add(a.maille(MAT.objet));
  const f = new THREE.Mesh(new THREE.CircleGeometry(4.4, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0a0418' })); f.position.y = 0.2; g.add(f); g.tours = [[4.2, 3.2, c, 0.5], [3.1, 2.2, '#b06bff', 0.7], [2.0, 1.2, '#ffffff', 0.45]].map(([r, q, k, o], i) => { const m = new THREE.Mesh(new THREE.RingGeometry(q, r, 40, 1, 0, 5.2).rotateX(-Math.PI / 2), matLueur(k, o)); m.position.y = 0.26 + i * 0.03; m.renderOrder = 3; g.add(m); return m; }); return g;
}
function creerPhare3() {
  const g = new THREE.Group(), a = new Atelier(), F = '#e9e4ff'; a.add(cyl(1.5, 1.9, 0.8, 24), '#6a5bb0', { p: [0, 0.3, 0] }); a.add(cyl(0.65, 1.1, 5, 18), F, { p: [0, 3, 0], bas: '#a99ae0' }); a.add(tore(0.95, 0.14, 24, 8), '#ffd23d', { p: [0, 5.5, 0], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 3; i++) { const t = i / 3 * TAU; a.add(boite(0.24, 2.3, 0.24, 0.07), F, { p: [Math.cos(t) * 0.85, 6.5, Math.sin(t) * 0.85], r: [Math.sin(t) * -0.25, 0, Math.cos(t) * 0.25] }); } g.add(a.maille(MAT.objet));
  g.mc = matCartoon({ rugueux: 0.3, force: 1.2 }); const b = new Atelier(); b.add(new THREE.OctahedronGeometry(0.8), '#ffffff', { e: [0.85, 1.4, 0.85], lum: 1.5 }); g.cristal = b.maille(g.mc); g.cristal.position.y = 7; g.add(g.cristal);
  g.rayon = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 60, 16, 1, true).translate(0, 37, 0), matLueur('#ffffff', 0.35)); g.rayon.renderOrder = 4; g.add(g.rayon); g.cercle = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 1.6, 64, 1, true).translate(0, 0.7, 0), matLueur('#ffffff', 0.5)); g.cercle.renderOrder = 3; g.add(g.cercle); return g;
}

/* ---------- Rapt de Bidou ---------- */
class ModeBidou {
  constructor(A) {
    this.A = A; this.cri = ['Bidou est à nous', 'Ils ont volé Bidou']; const P = A.P; this.l = [0, 1].map(c => { const d = P.bases[c], coul = COUL_CAMP[A.relation(c)], nid = creerNid(coul), m = creerBidou(coul); nid.position.copy(P.point(d, 0.1)); repere(d, A.versCentre(d), nid.quaternion); JEU.sc.add(nid, m); return { camp: c, d: d.clone(), nid, m, pn: P.point(d, 0.95), pos: P.point(d, 0.95), up: d.clone(), cap: A.versCentre(d), etat: 'nid', par: null, t: 0 }; });
  }
  maj(dt) {
    const A = this.A, P = A.P;
    for (const b of this.l) {
      if (A.hote && A.etat === 'jeu') {
        if (b.etat === 'sol') { b.t -= dt; if (b.t <= 0) this.changer(b, 'nid', null, 'retour'); }
        for (const f of A.l) { if (f.mort || b.etat === 'porte') continue; const p = f.pos.distanceTo(b.etat === 'nid' ? P.point(b.d, 0, _i1) : b.pos); if (f.camp !== b.camp && p < 2.9 && !f.porte && !(f.protege > 1)) { this.changer(b, 'porte', f.id); break; } if (f.camp === b.camp && b.etat === 'sol' && p < 2.6) { f.stats.pts++; this.changer(b, 'nid', f.id, 'sauve'); break; } }
        if (b.etat === 'porte') { const f = A.qui(b.par); if (!f || f.mort) this.lacher(b); else if (f.pos.distanceTo(P.point(this.l[f.camp].d, 0, _i1)) < 4.6) { this.changer(b, 'nid', f.id, 'but'); A.marquer(f.camp, 1, f, true); A.diffuser(); } }
      }
      const f = b.etat === 'porte' ? A.qui(b.par) : null; if (f && !f.mort) { b.up.copy(f.up); b.pos.copy(f.pos).addScaledVector(f.up, 1.5).addScaledVector(f.cap, -0.55); b.cap.copy(f.cap); } else if (b.etat === 'nid') { b.pos.copy(b.pn); b.up.copy(b.d); }
      const k = b.etat === 'porte' ? 0.62 : 1; b.m.position.copy(b.pos); repere(b.up, b.cap, b.m.quaternion); b.m.scale.set(k, k * (1 + Math.sin(JEU.temps * 2.2 + b.camp) * 0.035), k); b.tz = (b.tz || 0) - dt; if (b.tz < 0) { b.tz = 0.8; JEU.fx.part.emettre(b.pos.clone().addScaledVector(b.up, 2 * k), b.up.clone().multiplyScalar(1.2).add(tangenteAuHasard(b.up).multiplyScalar(0.5)), '#ffffff', 1.4, 0.22, 0.4, { f: 1.2 }); }
    }
    for (const f of A.l) f.porte = this.l.some(b => b.etat === 'porte' && b.par === f.id);
  }
  changer(b, etat, par, info) {
    const A = this.A, f = A.qui(par), notre = b.camp === A.camp; b.etat = etat; b.par = etat === 'porte' ? par : null; if (etat === 'sol') b.t = 14;
    if (etat === 'porte') { JEU.ui.annonce(f && f.moi ? 'Tu portes Bidou : rentre à ta base' : `${f ? f.nom : 'Quelqu’un'} emporte ${notre ? 'notre' : 'leur'} Bidou`); Son.jouer(notre ? 'alarme' : 'anneau'); } else if (info === 'sauve') { JEU.ui.annonce(notre ? 'Notre Bidou est rentré' : 'Leur Bidou est rentré'); Son.jouer('soin'); }
    if (A.hote) A.diffuser();
  }
  lacher(b) { const P = this.A.P, f = this.A.qui(b.par); if (f) { b.up.copy(f.up); P.point(b.up, 0.05, b.pos); } this.changer(b, 'sol', null); JEU.ui.annonce(b.camp === this.A.camp ? 'Notre Bidou est par terre' : 'Leur Bidou est par terre'); }
  tombe(f) { if (this.A.hote) for (const b of this.l) if (b.etat === 'porte' && b.par === f.id) this.lacher(b); }
  /* Rôles : un gardien, les autres attaquent ; tout le monde aide quand un Bidou se promène. */
  but(f) {
    const A = this.A, P = A.P, eux = this.l[1 - f.camp], nous = this.l[f.camp], r = A.rang(f); if (f.porte) return { d: P.bases[f.camp], r: 1, presse: true };
    if (nous.etat !== 'nid' && (r !== 1 || nous.etat === 'sol')) return { d: P.haut(nous.pos, v3()), r: 1, presse: nous.etat === 'sol', poids: 0.9 }; if (eux.etat === 'porte') { const p = A.qui(eux.par); return { d: p ? glisser(p.up, tangenteFixe(p.up), 4 * (r - 1), P.R) : eux.d, r: 5 }; }
    if (r === 2 && f.niv > 0.15 && Math.random() < 0.97) { const b = P.bases[f.camp], g = v3().crossVectors(b, A.versCentre(b)); return { d: glisser(glisser(b, A.versCentre(b), 11, P.R), g, Math.sin(JEU.temps * 0.4 + f.camp) * 8, P.R), r: 3, poids: 0.35 }; }
    const D = f.pos.distanceTo(eux.pos); return { d: P.haut(eux.pos, v3()), r: 0.8, presse: D < 16 || !f.cible, poids: 0.8 };
  }
  texte() { const A = this.A; if (A.moi.porte) return 'Ramène Bidou dans ton nid'; const n = this.l[A.camp]; return n.etat === 'porte' ? 'Rattrape le voleur de Bidou' : n.etat === 'sol' ? 'Va toucher ton Bidou pour le ramener' : 'Va chercher Bidou dans le nid adverse'; }
  reperes() { const A = this.A; return this.l.filter(b => !(b.etat === 'porte' && b.par === A.moi.id)).map(b => ({ id: 'bid' + b.camp, i: 'i-bidou', c: COUL_CAMP[A.relation(b.camp)], p: JEU.balise(b.pos, b.up, 3), pos: b.pos })).concat(A.moi.porte ? [{ id: 'nid', i: 'i-phare', c: '#ffe23d', p: JEU.balise(A.P.point(A.P.bases[A.camp]), A.P.bases[A.camp], 5), pos: A.P.point(A.P.bases[A.camp]), t: 'Ton nid' }] : []); }
  ecrire() { return this.l.map(b => [['nid', 'porte', 'sol'].indexOf(b.etat), b.par, ...nb3(b.pos, this.A.P), Math.round(b.t * 10) / 10]); }
  lire(s) { s.forEach((x, i) => { const b = this.l[i], e = ['nid', 'porte', 'sol'][x[0]]; if (e !== b.etat || x[1] !== b.par) this.changer(b, e, x[1], e === 'nid' && b.etat === 'sol' ? 'sauve' : ''); b.t = x[5]; if (e === 'sol') { b.pos.copy(lire3(x.slice(2, 5), this.A.P)); this.A.P.haut(b.pos, b.up); } }); }
  retirer() { this.l.forEach(b => { JEU.sc.remove(b.m, b.nid); b.m.traverse(o => o.geometry && o.geometry.dispose()); b.m.mat.dispose(); b.nid.geometry.dispose(); }); }
}

/* ---------- Météoboule ---------- */
class ModeBoulet {
  constructor(A) {
    this.A = A; this.cri = ['But', 'But adverse']; const P = A.P; this.m = creerBoulet(); JEU.sc.add(this.m); this.r = 1.7; this.pos = v3(); this.v = v3(); this.vr = 0; this.up = v3(0, 1, 0); this.rot = new Quat(); this.pause = 0; this.der = [null, null];
    this.buts = P.buts.map((d, c) => { const m = creerBut(COUL_CAMP[A.relation(c)]); m.position.copy(P.point(d, 0.05)); m.scale.set(1.25, 1, 1.25); repere(d, A.versCentre(d), m.quaternion); JEU.sc.add(m); return { d, m, pos: P.point(d, 0) }; }); this.centrer();
  }
  centrer() { this.pause = 0; this.corr = null; this.up.set(0, 1, 0); this.alt = 9; this.vr = 0; this.v.set(0, 0, 0); this.A.P.point(this.up, this.r + this.alt, this.pos); this.der = [null, null]; }
  centre(s) { return s.copy(this.pos); }
  touche(a, dir, L, r) { return this.pause > 0 ? -1 : rayonSphere(a, dir, L, this.pos, this.r + r); }
  /* Le dernier de chaque équipe à avoir touché la boule est noté : c'est lui qui aura marqué. */
  noter(id) { const f = this.A.qui(id); if (f) this.der[f.camp] = id; }
  pousser(dir, deg, id) { if (this.pause > 0 || !deg) return; this.noter(id); const k = deg * 0.1; this.v.addScaledVector(dir, k); const u = this.v.dot(this.up); this.v.addScaledVector(this.up, -u); this.vr += Math.max(0, u) * 0.6 + k * 0.12; this.v.clampLength(0, 34); if (!this.A.hote && this.A.reseau) this.A.reseau.impulsion.addScaledVector(dir, k); }
  /* Poussée venue d'un autre joueur. */
  recevoirElan(e, id) { const k = e.length(); if (k > 0.05) this.pousser(e.multiplyScalar(1 / k), Math.min(k, 40) / 0.1, id); }
  souffle(p, zone, deg, id) { const d = v3().copy(this.pos).sub(p), l = d.length(); if (l < zone + this.r + 1) this.pousser(d.multiplyScalar(1 / (l || 1)), deg * (1 - l / (zone + this.r + 2) * 0.6), id); }
  maj(dt) {
    const A = this.A, P = A.P; this.buts.forEach(b => b.m.tours.forEach((t, i) => { t.rotation.y -= dt * (1.4 + i * 0.9); }));
    if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) { if (A.hote) { if (A.etat === 'jeu') { A.engager(); A.dire({ k: 'engage' }); A.diffuser(); } } else this.pause = 0.01; } this.m.visible = false; return; }
    this.m.visible = true; const h = this.up, av = this.pos.clone();
    /* Contacts : on pousse la boule avec le corps, et très fort avec un dash. */
    for (const f of A.l) { if (f.mort) continue; const n = v3().copy(this.pos).sub(f.centre(_i1)), l = n.length(), m = this.r + 0.75; if (l < m) { n.multiplyScalar(1 / (l || 1)); const rel = f.v.dot(n) - this.v.dot(n), dash = f.moi ? JEU.joueur.dash > 0 : f.dash > 0; if (rel > 0 || l < m - 0.4) { this.v.addScaledVector(n, Math.max(rel, 1.5) * (dash ? 1.15 : 1.05)); if (dash && !(this.tDash > A.horloge)) { this.tDash = A.horloge + 0.3; this.vr += 5; JEU.fx.impact(this.pos.clone(), n, '#ffd23d'); Son.jouer('sol', JEU.volume(this.pos)); } this.noter(f.id); } this.pos.addScaledVector(n, (m - l) * 0.6); if (f.moi && JEU.joueur.pos.distanceTo(this.pos) < m) JEU.joueur.pos.addScaledVector(n, -(m - l) * 0.4); } }
    this.v.addScaledVector(h, -this.v.dot(h)); const tx = tangenteFixe(h), tz = v3().crossVectors(h, tx), s0 = P.sol(h), gx = (P.sol(glisser(h, tx, 1.2, P.R)) - s0) / 1.2, gz = (P.sol(glisser(h, tz, 1.2, P.R)) - s0) / 1.2;
    if (this.alt <= 0.02) { this.v.addScaledVector(tx, -gx * 6 * dt).addScaledVector(tz, -gz * 6 * dt).multiplyScalar(Math.exp(-(P.mouille(h) ? 1.1 : 0.42) * dt)); }
    /* La boule revient doucement vers l'axe des buts, et les trous noirs l'attirent quand elle passe tout près. */
    const cote = h.z * P.R; if (Math.abs(cote) > 16) { const t = v3(0, 0, -Math.sign(cote)); t.addScaledVector(h, -t.dot(h)); this.v.addScaledVector(t, Math.min(9, (Math.abs(cote) - 16) * 0.45) * dt); }
    for (const b of this.buts) { const D = this.pos.distanceTo(b.pos); if (D < 17) { const t = v3().copy(b.pos).sub(this.pos); t.addScaledVector(h, -t.dot(h)).normalize(); this.v.addScaledVector(t, 18 * (1 - D / 19) * dt); } } this.v.clampLength(0, 34);
    const d = v3().copy(this.pos).addScaledVector(this.v, dt).sub(P.pos).normalize(), sol = P.sol(d); this.vr -= 24 * dt; let r = s0 + this.alt + this.vr * dt; if (r <= sol) { r = sol; this.vr = this.vr < -5 ? -this.vr * 0.42 : Math.max(0, (sol - s0) / dt * 0.25); if (this.vr > 9) this.vr = 9; } this.alt = r - sol; h.copy(d); this.pos.copy(d).multiplyScalar(r + this.r * 0.92).add(P.pos);
    for (const o of A.voisins(this.pos, 4)) if (o.r > 0 && !o.ressort && this.alt < o.h) { const n = v3().copy(this.pos).sub(o.p); n.addScaledVector(h, -n.dot(h)); const l = n.length(), m = o.r + this.r; if (l < m) { n.multiplyScalar(1 / (l || 1)); this.pos.addScaledVector(n, m - l); const vn = this.v.dot(n); if (vn < 0) this.v.addScaledVector(n, -1.55 * vn); } }
    for (const w of JEU.murs) { const l = w.local(this.pos, v3()); if (w.type === 'mur' && Math.abs(l.x) < 3.2 && Math.abs(l.z) < this.r + 0.3 && l.y < 4.4) { const n = v3(0, 0, l.z >= 0 ? 1 : -1).applyQuaternion(w.m.quaternion); this.pos.addScaledVector(n, this.r + 0.3 - Math.abs(l.z)); const vn = this.v.dot(n); if (vn < 0) { this.v.addScaledVector(n, -1.6 * vn); w.blesser(20 - vn * 6); } } }
    const loin = Math.acos(clamp(this.up.y, -1, 1)) * P.R; if (loin > 72) { const t = A.versCentre(this.up), vn = this.v.dot(t); if (vn < 3) this.v.addScaledVector(t, 6 - vn); }
    const dep = v3().copy(this.pos).sub(av), l = dep.length(); if (l > 1e-4 && l < 6) { const ax = v3().crossVectors(h, dep.multiplyScalar(1 / l)); if (ax.lengthSq() > 0.01) this.rot.premultiply(_iqa.setFromAxisAngle(ax.normalize(), l / this.r)).normalize(); }
    this.m.position.copy(this.pos); this.m.quaternion.copy(this.rot); if (this.v.length() > 14 && Math.random() < dt * 40) JEU.fx.part.emettre(this.pos.clone(), v3(), '#ffd23d', 0.4, 1.4, 0.1, { f: 1.6 });
    if (this.corr) { this.pos.addScaledVector(this.corr, Math.min(1, dt * 6)); this.corr.multiplyScalar(Math.max(0, 1 - dt * 6)); }
    if (A.hote && A.etat === 'jeu') this.buts.forEach((b, c) => { if (this.pause <= 0 && this.alt < 3 && this.pos.distanceTo(b.pos) < 5.8) { this.avaler(c); A.dire({ k: 'but', c }); A.marquer(1 - c, 1, A.qui(this.der[1 - c]), true); A.diffuser(); } });
  }
  avaler(c) { this.pause = 2.6; const p = this.buts[c].pos.clone().addScaledVector(this.buts[c].d, 1); JEU.fx.explosion(p, 3.2, ['#b06bff', COUL_CAMP[this.A.relation(1 - c)], '#ffffff'], { debris: 16, couleurs: ['#6a5a8a', '#ffd23d', '#5affe0'] }); JEU.fx.onde(p, this.buts[c].d, 16, COUL_CAMP[this.A.relation(1 - c)], 0.9); Son.jouer('implose' in Son ? 'implose' : 'boum', 1); JEU.fx.trembler(0.5); this.m.visible = false; }
  tombe() {}
  but(f) {
    const A = this.A, P = A.P, r = A.rang(f), cible = this.buts[1 - f.camp].d, nous = this.buts[f.camp].d, b = this.up; if (this.pause > 0) return { d: f.up, r: 3 };
    const dir = v3().copy(cible).sub(b); dir.addScaledVector(b, -dir.dot(b)); if (dir.lengthSq() < 1e-6) dir.copy(tangenteFixe(b)); dir.normalize(); const danger = this.pos.distanceTo(this.buts[f.camp].pos) < 26;
    /* Le gardien reste entre la boule et son trou noir. */
    if (r === 2 && !danger) { const t = v3().copy(b).sub(nous); t.addScaledVector(nous, -t.dot(nous)).normalize(); return { d: glisser(nous, t, Math.max(9, this.pos.distanceTo(this.buts[f.camp].pos) * 0.48), P.R), r: 2, poids: 0.7 }; }
    const g = v3().crossVectors(b, dir), ec = v3().copy(b).sub(f.up), derriere = ec.dot(dir) > 0, aligne = ec.normalize().dot(dir) > 0.86 && this.pos.distanceTo(f.pos) < 6.5; if (aligne) return { d: glisser(b, dir, 4, P.R), r: 0.5, presse: true, frappe: true, poids: 1 }; const d = glisser(glisser(b, dir, derriere ? (r === 1 ? 2 : -3) : -6.5, P.R), g, derriere ? 0 : (r === 1 ? -4 : 4), P.R); return { d, r: 0.5, presse: this.pos.distanceTo(f.pos) > 14 || !derriere, poids: 1 };
  }
  cible(f) { if (this.pause > 0) return null; const D = this.pos.distanceTo(f.pos), pr = f.cible ? f.cible.pos.distanceTo(f.pos) : 99; if (D > f.style.portee || (pr < 11 && f.repos < 2)) return null; const but = this.buts[1 - f.camp].pos, a = v3().copy(this.pos).sub(f.pos).normalize(), b = v3().copy(but).sub(this.pos).normalize(); return a.dot(b) > 0.25 ? this : null; }
  texte() { return this.pause > 0 ? 'La boule revient au centre' : 'Pousse la boule dans le trou noir adverse'; }
  reperes() { const A = this.A, l = [], b = this.buts[1 - A.camp]; if (this.pause <= 0) l.push({ id: 'boule', i: 'i-boule', c: '#ffe23d', p: JEU.balise(this.pos, this.up, 3.4), pos: this.pos }); l.push({ id: 'but', i: 'i-zone', c: COUL_CAMP.rival, p: JEU.balise(b.pos, b.d, 4), pos: b.pos, t: 'But' }); return l; }
  ecrire() { return [...nb3(this.pos, this.A.P), ...[this.v.x, this.v.y, this.v.z, this.vr, this.alt, this.pause].map(x => Math.round(x * 100) / 100)]; }
  lire(s) { const p = lire3(s, this.A.P), e = p.distanceTo(this.pos); this.v.set(s[3], s[4], s[5]); this.vr = s[6]; if (s[8] <= 0 && this.pause > 0) this.pause = 0; if (e > 5) { this.pos.copy(p); this.A.P.haut(p, this.up); this.alt = s[7]; this.corr = null; } else this.corr = p.sub(this.pos); }
  retirer() { JEU.sc.remove(this.m); this.m.traverse(o => o.geometry && o.geometry.dispose()); this.m.mat.dispose(); this.buts.forEach(b => { JEU.sc.remove(b.m); b.m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }); }
}

/* ---------- Trois Phares ---------- */
class ModePhares {
  constructor(A) { this.A = A; this.cri = ['Phare allumé', 'Phare perdu']; const P = A.P; this.pts = [0, 0]; this.l = P.phares.map((d, i) => { const m = creerPhare3(), pos = P.point(d, 0); m.position.copy(pos); repere(d, tangenteFixe(d), m.quaternion); JEU.sc.add(m); A.solides.push({ pos, r: 1.6, h: 7 }); return { d, m, pos, k: 0, camp: -1, i, c: new Color('#ffffff') }; }); }
  presents(o, c) { return this.A.l.filter(f => f.camp === c && !f.mort && f.pos.distanceTo(o.pos) < 8.4).length; }
  maj(dt) {
    const A = this.A;
    for (const o of this.l) {
      if (A.etat === 'jeu') { const n = this.presents(o, 1) - this.presents(o, 0); if (n) { o.k = clamp(o.k + Math.sign(n) * (0.22 + 0.1 * Math.min(3, Math.abs(n))) * dt, -1, 1); if (A.hote) { if (o.k >= 1 && o.camp !== 1) this.prendre(o, 1); else if (o.k <= -1 && o.camp !== 0) this.prendre(o, 0); else if (o.camp >= 0 && Math.sign(o.k) !== (o.camp ? 1 : -1)) { o.camp = -1; A.diffuser(); } } } else if (o.camp >= 0) o.k = amorti(o.k, o.camp ? 1 : -1, 0.5, dt); if (A.hote && o.camp >= 0) this.pts[o.camp] += dt * 0.62; }
      const v = Math.abs(o.k) < 0.04 ? '#ffffff' : COUL_CAMP[A.relation(o.k > 0 ? 1 : 0)]; o.c.lerp(_cph.set(v), 1 - Math.exp(-5 * dt)); o.m.cristal.rotation.y += dt * 1.4; o.m.cristal.position.y = 7 + Math.sin(JEU.temps * 2 + o.i) * 0.2; o.m.mc.color.copy(o.c); o.m.rayon.material.color.copy(o.c).multiplyScalar(o.camp >= 0 ? 0.55 : 0.12); o.m.cercle.material.color.copy(o.c).multiplyScalar(0.35 + Math.abs(o.k) * 0.4);
    }
    if (A.hote && A.etat === 'jeu') for (const c of [0, 1]) while (this.pts[c] >= 1) { this.pts[c]--; A.marquer(c, 1); }
  }
  prendre(o, c) { o.camp = c; const A = this.A; this.annoncer(o); for (const f of A.l) if (f.camp === c && !f.mort && f.pos.distanceTo(o.pos) < 8.4) f.stats.pts++; A.diffuser(); }
  annoncer(o) { const n = o.camp === this.A.camp; JEU.ui.annonce(n ? 'Phare allumé' : 'L’adversaire a allumé un phare'); Son.jouer(n ? 'phare' : 'alarme'); JEU.fx.onde(o.pos.clone().addScaledVector(o.d, 0.4), o.d, 9, COUL_CAMP[n ? 'ami' : 'rival'], 0.8); }
  tombe() {}
  but(f) { const P = this.A.P; let b = null, s = 1e9; for (const o of this.l) { const nous = this.presents(o, f.camp) - (f.pos.distanceTo(o.pos) < 8.4 ? 1 : 0), eux = this.presents(o, 1 - f.camp), pris = o.camp === f.camp && Math.abs(o.k) > 0.95, x = f.pos.distanceTo(o.pos) + (pris ? (eux ? 6 : 70) : 0) + nous * 34 - (o === f.phare ? 12 : 0); if (x < s) { s = x; b = o; } } f.phare = b; const a = f.id.length * 2 + this.A.rang(f) * 2.1; return { d: glisser(b.d, tangenteFixe(b.d).applyAxisAngle(b.d, a + JEU.temps * 0.15), 4.2, P.R), r: 1.6, presse: f.pos.distanceTo(b.pos) > 20 && !f.cible, poids: f.pos.distanceTo(b.pos) > 8 ? 1 : 0.5 }; }
  texte() { const A = this.A, n = this.l.filter(o => o.camp === A.camp).length; return n ? `${n} phare${n > 1 ? 's' : ''} sur 3, à ${A.fiche.but} points c’est gagné` : 'Reste près d’un phare pour l’allumer'; }
  reperes() { return this.l.map(o => ({ id: 'ph' + o.i, i: 'i-phare', c: o.camp < 0 ? '#ffffff' : COUL_CAMP[this.A.relation(o.camp)], p: JEU.balise(o.pos, o.d, 9), pos: o.pos })); }
  ecrire() { return this.l.map(o => [Math.round(o.k * 100) / 100, o.camp]); }
  lire(s) { s.forEach((x, i) => { const o = this.l[i]; o.k = Math.abs(o.k - x[0]) > 0.15 ? x[0] : lerp(o.k, x[0], 0.3); if (x[1] !== o.camp) { o.camp = x[1]; if (x[1] >= 0) this.annoncer(o); } }); }
  retirer() { this.l.forEach(o => { JEU.sc.remove(o.m); o.m.mc.dispose(); o.m.traverse(x => { if (x.geometry) x.geometry.dispose(); }); }); }
}
const _iqa = new Quat(), _cph = new Color();
const MODES = [
  { id: 'bidou', nom: 'Rapt de Bidou', icone: 'i-bidou', c: '#ff8fd0', but: 3, duree: 240, classe: ModeBidou, texte: 'Va chercher le gros Bidou endormi dans le nid adverse et ramène-le dans le tien. Trois Bidous et c’est gagné.' },
  { id: 'boule', nom: 'Météoboule', icone: 'i-boule', c: '#ffd23d', but: 3, duree: 240, classe: ModeBoulet, texte: 'Pousse la météorite dans le trou noir adverse, à coups de tirs, d’épaule et de dash. Trois buts et c’est gagné.' },
  { id: 'phares', nom: 'Trois Phares', icone: 'i-phare', c: '#5affe0', but: 100, duree: 240, classe: ModePhares, texte: 'Reste près d’un phare pour l’allumer à tes couleurs. Chaque phare allumé rapporte des points. Le premier à 100 gagne.' },
];

/* Compose une partie seul : deux robots avec toi, trois en face. Leur niveau suit tes étoiles. */
function complete(l, etoiles) {
  const m = v => { for (let i = v.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [v[i], v[j]] = [v[j], v[i]]; } return v; }, noms = m(PRENOMS.filter(n => !l.some(f => f.nom === n))), pris = new Set(l.map(f => f.tenue)), tenues = m(TENUES.map(t => t.id).filter(t => !pris.has(t))), niv = clamp(0.08 + etoiles / 620, 0.08, 1);
  for (const camp of [0, 1]) { const s = m([0, 1, 2, 3]).filter((x, i, v) => !(x === 3 && niv < 0.25) || v.length < 4); let i = 0; while (l.filter(f => f.camp === camp).length < 3) { const n = noms.pop(); l.push({ id: 'r' + l.length + camp, nom: n, camp, tenue: tenues.pop() || 'gus', robot: true, style: s[i++ % s.length], niv: clamp(niv + rand(-0.08, 0.08) + (camp === 0 ? 0.05 : 0), 0.05, 1) }); } }
  return l;
}
const equipeSolo = mode => ({ mode, moi: 'moi', hote: true, equipe: complete([{ id: 'moi', nom: 'Toi', camp: 0, tenue: JEU.idTenue }], JEU.carriere.etoiles) });
