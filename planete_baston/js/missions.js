'use strict';
/* Les contrats propres à une planète, la marée de lave, les largages et le mode survie. */

/* ---------- Le ver des dunes : plonge, bondit, puis serpente en surface ---------- */
class Ver {
  constructor(P, d, o = {}) {
    Object.assign(this, { type: 'ver', titan: true, P, d: d.clone(), up: d.clone(), h: -7, camp: -7, alerte: true, vol: true, traque: true, cache: true, vu: 0, flash: 0, etat: 'dessous', te: 0, t: 0, bonds: 0, contact: 0, feu: 1, vr: 0 });
    this.e = { nom: o.nom || 'Grande Nouille', r: 2.1, yc: 0, prime: 40, deg: 18 };
    this.teintes = o.teintes || { boum: ['#ffe9a8', '#ff8f3a', '#a35aff'], bris: ['#ffc04a', '#ff8f3a', '#7a2cf0'], brule: 1 }; this.vif = 1; appliquerMutation(this, o.mut); this.pv = this.max = 2300 * ROBUSTE * JEU.durete() * (this.gros || 1); this.n = this.n0 = o.n || 13; this.m = (o.modele || creerVer)(this.n); JEU.sc.add(this.m);
    this.pos = P.point(d, this.h); this.cap = tangenteAuHasard(d); this.avant = this.cap.clone(); this.trace = []; for (let i = 0; i < 70; i++) this.trace.push(v3().copy(this.pos).addScaledVector(this.cap, -i * 0.6)); this.suite();
  }
  visible(p) { return this.P.altitude(p) > -1.3; }
  corps() { return [this.m.tete, ...this.m.anneaux.slice(0, this.n)]; }
  centre(s) { if (this.visible(this.pos)) return s.copy(this.pos); for (const a of this.m.anneaux) if (a.visible && this.visible(a.position)) return s.copy(a.position); return s.copy(this.pos); }
  distance(p) { let b = 1e9; for (const o of this.corps()) if (this.visible(o.position)) b = Math.min(b, o.position.distanceTo(p) - 1.8 * o.scale.x); return b; }
  touche(a, dir, L, r) {
    let b = null; this.corps().forEach((o, i) => { if (!this.visible(o.position)) return; const t = rayonSphere(a, dir, L, o.position, (i ? 1.75 : 2.2) * o.scale.x + r); if (t >= 0 && (!b || t < b.t)) b = { t, crit: !i }; }); return b;
  }
  alerter() {}
  /* Les anneaux suivent la trace laissée par la tête. */
  suite() {
    const T = this.trace; let k = 0, l = 0, prec = this.pos; this.m.tete.position.copy(this.pos); repere(this.up, this.avant, this.m.tete.quaternion);
    this.m.anneaux.forEach((o, i) => {
      o.visible = i < this.n; const but = (i + 1) * 2.35 - 0.2; let a = k ? T[k - 1] : this.pos;
      while (k < T.length - 1 && l + a.distanceTo(T[k]) < but) { l += a.distanceTo(T[k]); a = T[k]; k++; }
      const s = a.distanceTo(T[k]) || 1; o.position.lerpVectors(a, T[k], clamp((but - l) / s)); o.scale.setScalar(1 - (i / this.n0) * 0.5); repere(this.P.haut(o.position, _i1), _i2.copy(prec).sub(o.position).normalize(), o.quaternion); prec = o.position;
    });
  }
  passer(e) { this.etat = e; this.te = 0; }
  maj(dt) {
    const J = JEU, P = this.P, c = J.cible(), h = P.haut(this.pos, this.up), cd = P.haut(c, v3()), loin = Math.acos(clamp(cd.dot(h), -1, 1)) * P.R, rage = (1 + (1 - this.pv / this.max) * 0.45) * this.vif, vers = v3().copy(cd).addScaledVector(h, -cd.dot(h)).normalize();
    this.t += dt; this.te += dt; this.contact -= dt; this.vu = Math.max(0, this.vu - dt); this.flash = Math.max(0, this.flash - dt * 6); this.m.mat.u.uFlash.value = this.flash * 0.35; const col = this.m.mat.color; if (this.brule) col.setRGB(1.3, 0.75, 0.55); else col.setRGB(1, 1, 1);
    let vit = 0, H = this.h; const avant = this.pos.clone();
    if (this.etat === 'dessous') {
      vit = (loin > 40 ? 34 : 17) * rage; const an = Math.atan2(v3().crossVectors(this.cap, vers).dot(h), this.cap.dot(vers)); this.cap.applyAxisAngle(h, clamp(an, -2.9 * dt, 2.9 * dt)); H = amorti(this.h, -6, 3, dt);
      if (Math.random() < dt * 40 && this.pos.distanceTo(J.cam.position) < 120) J.fx.poussiere(P.point(h, 0.3).add(_i1.set(rand(-2, 2), rand(-2, 2), rand(-2, 2))), P.def.sol, 2, 1.3);
      if (J.vivant && J.mode === 'pied' && this.te > 1.3 / rage && loin < 24) { if (this.bonds >= 3) { this.bonds = 0; this.passer('surface'); this.sens = Math.random() < 0.5 ? 1 : -1; Son.jouer('rugir', 0.5); } else { this.passer('prepare'); J.fx.trembler(0.7); Son.jouer('sol', 1); J.fx.onde(P.point(h, 0.4), h, 7, '#ff8a2a', 0.7); } }
    } else if (this.etat === 'prepare') {
      if (Math.random() < dt * 60) J.fx.poussiere(P.point(h, 0.3), P.def.sol, 4, 1.7);
      if (this.te > 0.65 / rage) { this.bonds++; this.d0 = h.clone(); this.cap.copy(vers); this.lb = clamp(loin + rand(13, 19), 24, 44); this.passer('bond'); J.fx.explosion(P.point(h, 0.6), 1.5, ['#ffe9a8', '#f2b45a', '#ff8f3a'], { debris: 10, couleurs: [P.def.sol4.bas, P.def.sol4.haut] }); Son.jouer('rugir', 0.35); }
    } else if (this.etat === 'bond') {
      const k = Math.min(1, this.te / (this.lb / (20 * rage))), d = glisser(this.d0, this.cap0 = this.te - dt <= 0.001 ? this.cap.clone().addScaledVector(this.d0, -this.cap.dot(this.d0)).normalize() : this.cap0, this.lb * k, P.R);
      H = -6 + Math.sin(k * Math.PI) * 17; h.copy(d); this.cap.copy(this.cap0);
      if (!this.plonge && k > 0.5 && H < 0.6) { this.plonge = true; J.fx.explosion(P.point(h, 0.6), 1.3, ['#ffe9a8', '#f2b45a', '#ff8f3a'], { debris: 8, couleurs: [P.def.sol4.bas] }); }
      if (k >= 1) { this.plonge = false; this.passer('dessous'); }
    } else {
      /* En surface : il tourne autour du joueur et crache. C'est le moment de vider ses chargeurs. */
      vit = 12 * rage; const g = v3().crossVectors(h, vers).multiplyScalar(this.sens); this.cap.lerp(g.addScaledVector(vers, clamp((loin - 15) / 7, -1, 1)).addScaledVector(v3().crossVectors(h, this.cap), Math.sin(this.t * 3.2) * 0.7).normalize(), 1 - Math.exp(-3.5 * dt)); H = amorti(this.h, 1.35, 3, dt);
      this.feu -= dt; if (this.feu < 0 && J.vivant && J.mode === 'pied') { this.feu = 1.15 / rage; const b = v3().copy(this.pos).addScaledVector(h, 1.4), d = v3().copy(c).sub(b).normalize(); for (let i = -1; i <= 1; i++) J.proj.tirer('gros', b, d.clone().applyAxisAngle(h, i * 0.2).multiplyScalar(23), { deg: 11, vie: 3 }); Son.jouer('ennemi', J.volume(b)); }
      if (this.te > 7.5) this.passer('dessous');
    }
    this.cap.addScaledVector(h, -this.cap.dot(h)).normalize(); if (vit) h.copy(glisser(h, this.cap, vit * dt, P.R)); this.h = H; P.point(h, H, this.pos); this.d.copy(h);
    const m = _i3.copy(this.pos).sub(avant); if (m.lengthSq() > 1e-5) this.avant.lerp(m.normalize(), 1 - Math.exp(-14 * dt)).normalize();
    if (this.pos.distanceTo(this.trace[0]) > 0.6) { this.trace.unshift(this.pos.clone()); if (this.trace.length > 90) this.trace.pop(); }
    this.suite(); this.cache = !this.corps().some(o => this.visible(o.position));
    if (!this.cache && this.contact < 0) for (const o of this.corps()) if (this.visible(o.position)) {
      if (J.mode === 'pied' && J.vivant && o.position.distanceTo(J.joueur.c) < 1.9 * o.scale.x + 0.7) { this.contact = 0.9; const n = v3().copy(J.joueur.c).sub(o.position); n.addScaledVector(J.joueur.up, -n.dot(J.joueur.up)).normalize(); J.blesser(this.e.deg, o.position); J.joueur.v.copy(n).multiplyScalar(17); J.joueur.elan = 0.6; J.joueur.vr = 11; J.joueur.auSol = false; break; }
      for (const x of J.murs) if (x.milieu(_i3).distanceTo(o.position) < 3.6) x.blesser(900 * dt + 40);
    }
  }
  blesser(d) {
    if (this.mort) return; this.pv -= d; this.flash = 1; this.vu = 3;
    const n = Math.max(1, Math.ceil(clamp(this.pv / this.max) * this.n0)); while (this.n > n) { const a = this.m.anneaux[--this.n]; if (this.visible(a.position)) { JEU.fx.explosion(a.position.clone(), 1.1, this.teintes.boum, { debris: 7, couleurs: this.teintes.bris }); JEU.butins.lacher('cristal', a.position, 2); } a.visible = false; }
    if (this.pv <= 0) this.mourir();
  }
  mourir() { if (this.mort) return; this.mort = true; const J = JEU; this.corps().forEach((o, i) => J.pouvoirs.retards.push({ t: i * 0.07, f: () => J.fx.explosion(o.position.clone(), i ? 1.2 : 3, this.teintes.boum, { debris: 9, couleurs: this.teintes.bris }) })); const p = this.P.point(this.d, 2); J.butins.lacher('cristal', p, 26); J.butins.lacher('coeur', p, 2); J.sc.remove(this.m); Son.jouer('rugir', 0.8); J.victime(this); }
  retirer() { this.mort = true; JEU.sc.remove(this.m); this.m.mat.dispose(); }
}

/* ---------- Missions ---------- */
class Mission {
  constructor(P) { this.P = P; this.fini = false; this.objets = []; this.force = P.id && JEU.champs[P.id] ? JEU.champs[P.id].danger : 1; }
  ajoute(m) { JEU.sc.add(m); this.objets.push(m); return m; }
  maj() {} reperes() { return []; } ancres() { return []; } interagir() { return null; } vedette() { return null; } vaincu() {}
  gagner(delai = 1.2) { if (this.fini) return; this.fini = true; JEU.pouvoirs.retards.push({ t: delai, f: () => { if (JEU.ferme) JEU.ferme.contratFini(); } }); }
  retirer() { this.objets.forEach(o => JEU.sc.remove(o)); }
}
/* Givrale : deux relais de quatre phares, au grappin et au sac-fusée, avec une bagarre entre chaque. */
class MissionPhares extends Mission {
  constructor(P) {
    super(P); this.l = []; this.n = 0; this.t = 0; this.acquis = 0; this.gardes = []; const pts = [P.depart, ...P.camps, P.depart], total = 8, haut = [5, 9, 13, 8, 7, 14, 19, 11, 9, 16, 22, 15]; let reste = 17, i = 0, a = pts[0];
    while (this.l.length < total && i < pts.length - 1) {
      const b = pts[i + 1], an = Math.acos(clamp(a.dot(b), -1, 1)) * P.R, tg = v3().copy(b).addScaledVector(a, -a.dot(b)).normalize(); let x = reste;
      for (; x < an && this.l.length < total; x += 30) { const d = glisser(a, tg, x, P.R), k = this.l.length, m = this.ajoute(creerPhare()), pos = P.point(d, haut[k]); m.position.copy(pos); m.quaternion.setFromUnitVectors(_Y, d); m.allume(false); this.l.push({ m, pos, d, h: haut[k], on: false }); }
      reste = x - an; a = b; i++;
    }
    this.duree = 11;
  }
  maj(dt) {
    const J = JEU, S = this.suivant(); this.l.forEach((o, i) => { o.m.position.copy(o.pos).addScaledVector(o.d, Math.sin(J.temps * 1.6 + i) * 0.3); o.m.children.forEach((c, k) => { if (k < 2) c.rotation.y += dt * (o.on ? 2.4 : 0.7); }); o.m.scale.setScalar(i === S ? 1 + Math.sin(J.temps * 5) * 0.12 : 1); });
    if (this.fini) return;
    if (this.gardes.length) {
      this.gardes = this.gardes.filter(e => !e.mort); if (!J.vivant || J.mode !== 'pied') { this.gardes.forEach(e => e.retirer()); J.ennemis = J.ennemis.filter(e => !e.mort); this.gardes = []; }
      if (!this.gardes.length) { if (this.n === this.l.length) { J.ui.banniere('Tous allumés', 'Givrale retrouve sa lumière'); this.gagner(1.5); } else if (J.vivant) { J.ui.banniere('Relais gagné', 'Cap sur les phares suivants'); Son.jouer('coffre'); } }
      return;
    }
    if (J.mode !== 'pied' || !J.vivant) { if (this.n > this.acquis) this.eteindre(); return; }
    const o = this.l[S];
    if (o && o.pos.distanceTo(J.joueur.c) < 3.6) {
      o.on = true; o.m.allume(true); this.n++; this.t = this.duree; J.joueur.carb = 1; Son.jouer('phare', [1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.888, 2, 2.245, 2.52, 2.67, 3][this.n - 1] || 2); J.fx.part.gerbe(o.pos, 30, ['#ffe23d', '#ffffff', '#ffb52e'], 13, 0.9, 0.7, 0.05, { f: 2.2 }); J.fx.flash(o.pos, 3, '#fff0c0', 0.25);
      if (this.n === 1) J.ui.banniere('C’est parti', `${this.duree} secondes entre chaque phare. Vise-les au grappin`); if (this.n % 4 === 0) this.garde(o);
    }
    if (this.n > this.acquis) { const s = Math.ceil(this.t); this.t -= dt; if (this.t < 4 && Math.ceil(this.t) !== s) Son.jouer('vide'); if (this.t <= 0) { this.eteindre(); J.ui.banniere('Ça s’est éteint', 'Reprends ce relais, un peu plus vite'); Son.jouer('casse'); } }
  }
  eteindre() { this.n = this.acquis; this.l.forEach((o, i) => { if (i >= this.n && o.on) { o.on = false; o.m.allume(false); } }); }
  garde(o) {
    this.acquis = this.n; const L = [['grunt', 'grunt', 'drone', 'kamikaze'], ['grunt', 'grunt', 'drone', 'drone', 'bouclier'], ['grunt', 'grunt', 'tireur', 'bouclier', 'drone', 'costaud']][Math.min(2, this.n / 4 - 1 + (this.force > 2 ? 1 : 0))];
    L.forEach((t, i) => { const e = new Ennemi(t, this.P, glisser(o.d, tangenteAuHasard(o.d), rand(12, 20), this.P.R), { camp: 40, alt: 30 + i * 4, alerte: true }); e.traque = true; this.gardes.push(e); JEU.ennemis.push(e); });
    JEU.ui.banniere('Ils veulent souffler les phares', 'Bats-les pour garder ce relais'); Son.jouer('alarme');
  }
  suivant() { return this.gardes.length || this.fini ? -1 : this.l.findIndex(o => !o.on); }
  ancres() { const c = JEU.joueur.c; return this.l.filter(o => o.pos.distanceTo(c) > 6); }
  texte() { return { s: this.gardes.length ? 'Protège les phares allumés' : this.n > this.acquis ? `Phare suivant : ${Math.max(0, Math.ceil(this.t))} s` : 'Rallume les phares à la suite', n: this.n, max: this.l.length }; }
  reperes() { const i = this.suivant(); if (i < 0) return []; const o = this.l[i]; return [{ id: 'ph' + i, i: 'i-phare', c: '#ffe23d', p: o.pos.distanceTo(JEU.joueur.c) < 70 ? v3().copy(o.pos).addScaledVector(o.d, 3) : JEU.balise(o.pos, o.d, 3), pos: o.pos }]; }
}
/* Sucrelin : tenir trois vagues autour du Grand Gâteau. */
class MissionGateau extends Mission {
  constructor(P) {
    super(P); this.d = P.camps[0]; this.pos = P.point(this.d, -0.05); this.up = this.d; this.appat = this.pos.clone().addScaledVector(this.d, 2.6); this.e = { nom: 'Grand Gâteau' }; this.pv = this.max = 1100; this.etat = 'attente'; this.vague = 0; this.t = 0; this.flash = 0; this.ami = true;
    this.m = this.ajoute(creerGateau()); this.m.position.copy(this.pos); repere(this.d, tangenteFixe(this.d), this.m.quaternion); this.solide = { pos: this.pos, r: 4.1, h: 7 };
  }
  maj(dt) {
    const J = JEU; this.flash = Math.max(0, this.flash - dt * 5); this.m.mat.u.uFlash.value = this.flash * 0.4; const u = this.pv / this.max; this.m.mat.color.setRGB(1, 0.5 + 0.5 * u, 0.5 + 0.5 * u); this.m.flammes.scale.set(1, 1 + Math.sin(J.temps * 13) * 0.012, 1);
    if (this.etat !== 'siege' || this.fini) return;
    if (!J.vivant || J.mode !== 'pied') { this.rate('Reviens le défendre, il t’a attendu'); return; }
    const reste = J.ennemis.filter(e => e.gourmand && !e.mort).length; this.t -= dt;
    if (reste === 0 && this.t > 3) this.t = 3;
    if (this.t > 0) return;
    if (this.vague >= 3) { if (reste) { this.t = 0.5; return; } this.m.flammes.visible = true; J.ui.banniere('Le gâteau est sauvé', 'Tu as droit à une part'); this.gagner(1.5); return; }
    this.vague++; this.t = 24; const L = [['grunt', 'grunt', 'kamikaze', 'kamikaze'], ['grunt', 'grunt', 'grunt', 'drone', 'drone'], ['kamikaze', 'kamikaze', 'kamikaze', 'bouclier', 'grunt', 'grunt'], ['drone', 'drone', 'drone', 'bouclier', 'costaud'], ['costaud', 'bouclier', 'bouclier', 'kamikaze', 'kamikaze', 'grunt', 'grunt', 'tireur']][Math.min(4, this.vague - 1 + Math.min(2, this.force - 1))], t0 = tangenteAuHasard(this.d);
    L.forEach((t, i) => { const d = glisser(this.d, t0.clone().applyAxisAngle(this.d, rand(-0.6, 0.6) + (i % 2) * (this.vague > 2 ? 2.6 : 1.2)), rand(24, 32), this.P.R); J.ennemis.push(new Ennemi(t, this.P, d, { camp: 20, alt: 34 + i * 5, alerte: true, gourmand: true })); });
    J.ui.banniere(`Vague ${this.vague} sur 3`, this.vague === 1 ? 'Murs et tours protègent aussi le gâteau' : ''); Son.jouer('alarme');
  }
  interagir() {
    if (this.etat !== 'attente' || JEU.joueur.pos.distanceTo(this.pos) > 8) return null;
    return { t: 'Allumer les bougies', f: () => { this.etat = 'siege'; this.vague = 0; this.t = 2.5; this.pv = this.max; this.m.flammes.visible = true; JEU.mats = Math.min(999, JEU.mats + 60); JEU.ui.banniere('Les Grignoteurs ont faim', 'Défends le Grand Gâteau. +60 matériaux'); Son.jouer('coffre'); } };
  }
  touche(a, dir, L, r) { return this.etat === 'siege' ? rayonSphere(a, dir, L, this.appat, 3.3 + r) : -1; }
  souffle(p, d) { if (this.etat === 'siege' && p.distanceTo(this.appat) < 7) this.blesser(d * 1.4); }
  blesser(d) { if (this.etat !== 'siege' || this.fini) return; this.pv -= d; this.flash = 1; if (JEU.temps - (this.tA || -9) > 7) { this.tA = JEU.temps; JEU.ui.annonce('Le gâteau se fait croquer'); } if (this.pv <= 0) this.rate('Le gâteau a été mangé. Rallume les bougies'); }
  rate(t) { this.etat = 'attente'; this.pv = this.max; this.m.flammes.visible = false; JEU.ennemis.forEach(e => { if (e.gourmand) e.retirer(); }); JEU.ennemis = JEU.ennemis.filter(e => !e.mort); if (JEU.vivant) { JEU.ui.banniere('Raté', t); Son.jouer('casse'); } }
  vedette() { return this.etat === 'siege' ? this : null; }
  texte() { return { s: this.etat === 'siege' ? 'Défends le Grand Gâteau' : 'Rejoins le Grand Gâteau', n: this.etat === 'siege' ? Math.max(0, this.vague - (this.fini ? 0 : 1)) : 0, max: 3 }; }
  reperes() { return this.fini ? [] : [{ id: 'gat', i: 'i-gateau', c: '#ff9ad0', p: JEU.balise(this.pos, this.d, 8.5), pos: this.pos }]; }
}
/* Fournaise : trois champions, pendant que la lave monte et descend. */
const CHAMPIONS = [
  { nom: 'Turbo le Pressé', type: 'grunt', affixe: 'turbo', pv: 13, vit: 1.7, ech: 1.75 },
  { nom: 'Bunker', type: 'bouclier', affixe: 'bunker', pv: 8, vit: 0.9, ech: 1.8 },
  { nom: 'Chef Brasier', type: 'costaud', affixe: 'brasier', pv: 4.4, vit: 1, ech: 1.45 },
];
class MissionChampions extends Mission {
  constructor(P) { super(P); this.fait = 0; this.l = CHAMPIONS.slice(0, this.force > 2 ? 3 : 2).map((c, i) => { const e = new Ennemi(c.type, P, glisser(P.camps[i], tangenteAuHasard(P.camps[i]), 19, P.R), { camp: 60 + i, champion: c }); JEU.ennemis.push(e); return e; }); this.maree = new Maree(P); }
  maj(dt) { this.maree.maj(dt); }
  vaincu(e) {
    if (!this.l.includes(e)) return; this.fait++; const r = this.l.length - this.fait; JEU.butins.lacher('cristal', e.pos, 10);
    if (r) { JEU.ui.banniere(`${e.e.nom} au tapis`, r > 1 ? `Encore ${r} champions` : 'Plus qu’un champion'); Son.jouer('coffre'); } else this.gagner(1.2);
  }
  texte() { return { s: this.maree.alerte ? 'La lave monte : prends de la hauteur' : 'Bats les champions', n: this.fait, max: this.l.length }; }
  reperes() { return this.l.map((e, i) => (!e.mort ? { id: 'ch' + i, i: 'i-boss', c: '#ff8a4a', p: JEU.balise(e.pos, e.up, 6), pos: e.pos } : null)).filter(Boolean); }
  retirer() { super.retirer(); this.maree.retirer(); this.l.forEach(e => { if (!e.mort) e.retirer(); }); JEU.ennemis = JEU.ennemis.filter(e => !e.mort); }
}
const MISSIONS = { phares: MissionPhares, gateau: MissionGateau, champions: MissionChampions };

/* Marée de lave : une nappe qui monte de quelques mètres, puis se retire. */
class Maree {
  constructor(P) {
    this.P = P; this.t = 0; this.cycle = 52; this.alerte = false; const g = new THREE.IcosahedronGeometry(1, 28), n = g.attributes.position.count; g.setAttribute('aProf', new THREE.BufferAttribute(new Float32Array(n).fill(0.9), 1));
    /* Le nuanceur de la mer lit la position en mètres : on la construit au bon rayon et on ne change que l'échelle. */
    this.r0 = P.R + P.mer; g.scale(this.r0, this.r0, this.r0); this.m = new THREE.Mesh(g, P.eau.material); this.m.position.copy(P.pos); this.m.visible = false; this.m.renderOrder = 1; JEU.sc.add(this.m);
  }
  maj(dt) {
    const J = JEU, P = this.P; if (J.mode !== 'pied' && this.t < 30) { P.maree = 0; this.m.visible = false; return; }
    const avant = this.t; this.t = (this.t + dt) % this.cycle; const t = this.t, k = doux(35, 38.5, t) * (1 - doux(46.5, 49.5, t));
    if (avant < 30 && t >= 30) { this.alerte = true; Son.jouer('alarme'); J.ui.banniere('La lave monte', Commandes.tactile ? 'Grimpe : tour, rampe ou grappin' : `Grimpe : tour (${Commandes.touche('KeyX')}), rampe (${Commandes.touche('KeyG')}) ou grappin (${Commandes.touche('KeyC')})`); J.mats = Math.max(J.mats, 50); }
    if (t > 47 || t < 30) this.alerte = false; P.maree = 4.6 * k; this.m.visible = k > 0.002; this.m.scale.setScalar((this.r0 + P.maree) / this.r0);
    if (k > 0.05 && k < 0.95 && Math.random() < dt * 8) J.fx.trembler(0.25);
  }
  retirer() { this.P.maree = 0; JEU.sc.remove(this.m); this.m.geometry.dispose(); }
}

/* ---------- Largage : un coffre descend sous un ballon ---------- */
class Largage {
  constructor(P, d) {
    this.P = P; this.d = d.clone(); this.h = 52; this.m = creerCoffre(); this.ballon = creerBallon(); this.t = 0; repere(d, tangenteAuHasard(d), this.m.quaternion); this.ballon.quaternion.copy(this.m.quaternion); JEU.sc.add(this.m, this.ballon);
    this.c = { m: this.m, i: -1, d: this.d, pos: P.point(d, this.h), up: this.d, t: 0, ouvert: false, largage: true }; JEU.coffres.push(this.c); JEU.ui.annonce('Largage en approche'); Son.jouer('decolle', 0.5);
  }
  maj(dt) {
    this.t += dt; if (this.h > 0) { this.h = Math.max(0, this.h - (this.h > 14 ? 13 : 6) * dt); this.P.point(this.d, this.h, this.c.pos); this.m.position.copy(this.c.pos); this.ballon.position.copy(this.c.pos).addScaledVector(this.d, 0.9); if (!this.h) { this.fin = 0; JEU.fx.poussiere(this.c.pos, this.P.def.sol, 14, 0.9); Son.jouer('sol'); } return true; }
    this.fin += dt; this.ballon.position.addScaledVector(this.d, (4 + this.fin * 14) * dt); if (this.fin < 4) return true; JEU.sc.remove(this.ballon); return false;
  }
  retirer() { JEU.sc.remove(this.ballon, this.m); }
}

/* ---------- Zone de survie : dehors, la tempête fait mal ---------- */
class Zone {
  constructor(P, d, r = 46) {
    this.P = P; this.d = d.clone(); this.but = d.clone(); this.r = r; this.tic = 0;
    this.m = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 36), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: U.temps, uBruit: { value: TEX_BRUIT }, uH: { value: this.d }, uL: { value: 1 } },
      vertexShader: 'varying vec3 vP,vV,vN; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*position); vec4 w=modelMatrix*vec4(position,1.); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: GLSL_BRUIT + 'varying vec3 vP,vV,vN; uniform float uT,uL; uniform vec3 uH; void main(){ float f=pow(1.-abs(dot(normalize(vN),vV)),2.); float a=bruit(vP*7.+uT*.2).r*.6+bruit(vP*15.-uT*.35).g*.4; float l=smoothstep(.022,.0,abs(a-.5))*uL; float ext=gl_FrontFacing?1.:0., bas=smoothstep(mix(.3,.6,ext),.0,abs(dot(vN,normalize(uH)))); gl_FragColor=vec4(mix(vec3(.36,.16,.95),vec3(.95,.8,1.5),l),clamp((.05+f*.12)*uL+bas*.26+l*(.02+.1*ext+bas*.45),0.,.8)); }',
    })); this.m.renderOrder = 3; this.m.scale.setScalar(this.r); JEU.sc.add(this.m); this.placer();
  }
  placer() { this.pos = this.P.point(this.d, 0, this.pos || v3()); this.m.position.copy(this.pos); }
  /* La tempête se déplace de préférence vers un village ou un monument. */
  bouger() { const P = this.P, l = P.villages.filter(v => { const k = v.d.distanceTo(this.d) * P.R; return k > 20 && k < 85; }); if (l.length && Math.random() < 0.8) { this.but = pioche(l).d.clone(); return; } for (let i = 0; i < 40; i++) { const d = glisser(this.d, tangenteAuHasard(this.d), rand(38, 52), P.R); if (P.relief(d) > P.mer + 1 && P.pente(d) < 0.6) { this.but = d; return; } } }
  dehors(p) { return p.distanceTo(this.pos) > this.r; }
  maj(dt) {
    const J = JEU, l = Math.acos(clamp(this.d.dot(this.but), -1, 1)) * this.P.R; this.bouge = l > 0.3;
    if (this.bouge) { const t = v3().copy(this.but).addScaledVector(this.d, -this.d.dot(this.but)).normalize(); this.d.copy(glisser(this.d, t, Math.min(l, 3.6 * dt), this.P.R)); this.placer(); }
    this.tic -= dt; const e = J.vivant && this.dehors(J.joueur.c); if (e && this.tic < 0) { this.tic = 0.6; J.blesser(6, null, true); if (J.temps - (this.tA || -9) > 5) { this.tA = J.temps; J.ui.annonce('Tu es dans la tempête : reviens dans la zone'); } }
  }
  retirer() { JEU.sc.remove(this.m); this.m.geometry.dispose(); }
}

/* ---------- Survie : des vagues sans fin, un pouvoir entre chaque, un record à battre ---------- */
const COUT_VAGUE = { grunt: 1, kamikaze: 1, drone: 1.4, tireur: 2, bouclier: 2.2, costaud: 4 };
class Survie {
  constructor(P) { this.P = P; this.parcours = [P.id]; this.portails = null; this.vague = 0; this.etat = 'pause'; this.t = 6; this.choix = 2.4; this.choisis = 0; this.score = 0; this.file = []; this.ts = 0; this.stagne = 0; this.zone = new Zone(P, P.depart); this.maree = P.def.eau === 'lave' ? new Maree(P) : null; this.largages = []; this.epreuve = null; this.sacs = { epreuve: [], caprice: [] }; }
  /* Les premières vagues laissent le temps de s'installer ; après la neuvième, la pente reste douce. */
  composer(v, part = 1) {
    const l = [], ok = ['grunt', 'kamikaze', ...(v > 2 ? ['drone'] : []), ...(v > 4 ? ['tireur', 'bouclier'] : []), ...(v > 6 ? ['costaud'] : [])], dispo = [...ok, ...this.P.def.ennemis.filter(t => ok.includes(t) && t !== 'grunt')]; let b = v < 7 ? 2.2 + v * 1.75 : v < 10 ? 2.3 * v + 3.5 - (10 - v) : 23.2 + (v - 9) * 1.1;
    if (v % 10 === 0) { l.push(TITANS_SURVIE[(v / 10 - 1) % TITANS_SURVIE.length]); b *= 0.5; } else if (v % 5 === 0) { l.push(CHAMPIONS[((v / 5) | 0) % 3]); b *= 0.6; }
    b *= part; while (b > 0.5) { const t = Math.random() < 0.3 ? 'grunt' : pioche(dispo); if (COUT_VAGUE[t] > b + 0.6) { l.push('grunt'); b -= 1; continue; } l.push(t); b -= COUT_VAGUE[t]; }
    return l;
  }
  /* Vagues 1 à 3 : tout arrive du même côté. 4 à 6 : de deux côtés. Ensuite, de partout. */
  cap() { const h = JEU.joueur.up, v = this.vague; if (v > 6 || !this.front) return tangenteAuHasard(h); const t = v3().copy(this.front).addScaledVector(h, -this.front.dot(h)).normalize(); if (v > 3 && Math.random() < 0.5) t.negate(); return t.applyAxisAngle(h, rand(-0.5, 0.5)); }
  lieu(a = 17, b = 32) { const J = JEU, P = this.P; let d; for (let i = 0; i < 40; i++) { d = glisser(J.joueur.up, i < 22 ? this.cap() : tangenteAuHasard(J.joueur.up), rand(a, b), P.R); if (!P.mouille(d) && !P.bati(d, 1.5) && P.point(d).distanceTo(this.zone.pos) < this.zone.r - 3) return d; } return glisser(this.zone.d, tangenteAuHasard(this.zone.d), rand(4, 20), P.R); }
  apparaitre(t) {
    const J = JEU, X = this.epreuve, d = X && X.ou() || this.lieu(); if (TITANS[t]) { const T = TITANS[t]; const x = T.fais(this.P, d, {}); J.ennemis.push(x, ...(x.autres || [])); J.ui.banniere(T.nom, T.sous); Son.jouer('rugir'); return; }
    const c = typeof t === 'object' ? t : null, e = new Ennemi(c ? c.type : t, this.P, d, { camp: 30, alt: 30 + rand(12), alerte: true, champion: c, gab: X && X.gab && !c ? X.gab(t) : null }); e.traque = true; if (X) X.regler(e); J.ennemis.push(e); if (c) J.ui.banniere(c.nom, 'Un champion entre dans la zone');
  }
  maj(dt) {
    const J = JEU; this.zone.maj(dt); if (this.portails && this.portails.maj(dt)) return; if (this.maree) this.maree.maj(dt); this.largages = this.largages.filter(l => l.maj(dt)); if (!J.vivant) return;
    if (this.etat === 'pause') {
      if (this.choix > 0) { this.choix -= dt; if (this.choix <= 0) { J.pouvoirs.dus = Math.max(1, J.pouvoirs.dus); if (!J.pouvoirs.proposer(true)) this.choix = 0.2; } return; }
      this.t -= dt; if (this.t > 0) return; this.fermerPortails(); this.vague++; if (J.merveilles) J.merveilles.vague(); const X = this.epreuve = tirerEpreuve(this, this.vague); this.file = X ? X.composer(this.vague) : this.composer(this.vague); this.etat = 'combat'; this.ts = 0; this.stagne = 0; this.front = tangenteAuHasard(J.joueur.up); if (X) { this.ts = X.t0; J.ui.banniere(X.nom, X.sous); } else J.ui.banniere(`Vague ${this.vague}`, { 1: 'Ils arrivent tous du même côté', 4: 'Attention, ils arrivent de deux côtés', 7: 'Cette fois, ils tombent de partout' }[this.vague] || ''); Son.jouer('alarme'); return;
    }
    const vifs = J.ennemis.filter(e => !e.mort); this.ts -= dt; this.stagne += dt;
    if (this.file.length && this.ts < 0 && vifs.length < ([4, 5, 6, 7, 9, 11, 12, 12, 12, 10, 10, 11, 11, 11, 11, 11, 11, 11, 11, 12, 12, 12, 12, 12][this.vague - 1] || 13) * (this.epreuve instanceof Minis ? 1.7 : 1)) { this.ts = this.epreuve instanceof Minis ? 0.25 : this.vague < 5 ? 1 : 0.5; this.apparaitre(this.file.shift()); this.stagne = 0; }
    /* Un traînard coincé loin du joueur retombe du ciel tout près. */
    if (this.stagne > 14) { this.stagne = 8; vifs.forEach(e => { if (e.aspirer && !e.champion && e.pos.distanceTo(J.joueur.pos) > 38) { const d = this.lieu(12, 22); e.up.copy(d); e.alt = 26; e.vr = 0; this.P.point(d, 26, e.pos); } }); }
    const X = this.epreuve; if (X) { X.t += dt; X.maj(dt); if (!J.vivant) return; } if (!this.file.length && !J.ennemis.some(e => !e.mort) && (!X || X.libre || X.fini)) this.finVague();
  }
  finVague() {
    const J = JEU, v = this.vague, X = this.epreuve, gagne = !!X && X.reussi; this.etat = 'pause'; this.t = v < 4 ? 10 : 8; this.choix = 1.3; const b = 100 * v + (gagne ? 150 + 25 * v : 0); this.score += b; if (gagne) J.stats.epreuves = (J.stats.epreuves || 0) + 1; this.finEpreuve(); J.mats = Math.min(999, J.mats + 40); if (v > 7) { const c = J.joueur.c.clone().addScaledVector(J.joueur.cap, 2); J.butins.lacher('coeur', c, v > 11 ? 2 : 1); J.butins.lacher('bouclier', c); } J.ui.banniere('Vague repoussée', `+${b} points et 40 matériaux`); Son.jouer('coffre'); J.fx.part.gerbe(J.joueur.c, 30, ['#ffe23d', '#5affe0', '#ff5ae0'], 11, 1, 0.5, 0.05, { f: 2, g: 6 });
    if (gagne || v === 1 || v % 5 === 0) this.largages.push(new Largage(this.P, this.lieu(7, 14))); if (v % 5 === 0) this.ouvrirPortails(); else if (v > 3 && v % 3 === 0) { this.zone.bouger(); J.ui.annonce('La zone se déplace : suis-la'); }
  }
  /* ---------- Voyage : toutes les cinq vagues, deux portails mènent à d'autres planètes. La vague, les pouvoirs et le score suivent le joueur. ---------- */
  ouvrirPortails() {
    const J = JEU, vus = n => this.parcours.lastIndexOf(n.id), l = J.planetes.filter(p => p !== this.P).sort((a, b) => vus(a) - vus(b) || Math.random() - 0.5).slice(0, 2); this.t = 24; this.portails = new Portails(this.P, l, this); J.ui.banniere('Les portails s’ouvrent', 'Change de planète, ou reste ici');
  }
  finEpreuve() { if (this.epreuve) { this.epreuve.retirer(); this.epreuve = null; } }
  neuve(P) { return !this.parcours.includes(P.id); }
  fermerPortails() { if (this.portails) { this.portails.retirer(); this.portails = null; } }
  voyager(P) {
    const J = JEU, neuve = this.neuve(P), tours = J.murs.filter(m => m.type === 'tour' && !m.mort).reduce((s, m) => s + 30 + 15 * (m.niveau - 1), 0); this.fermerPortails(); this.finEpreuve(); this.zone.retirer(); if (this.maree) this.maree.retirer(); this.largages.forEach(l => l.retirer()); this.largages = [];
    this.P = P; this.parcours.push(P.id); J.voyager(P, tours); this.zone = new Zone(P, P.depart); this.maree = P.def.eau === 'lave' ? new Maree(P) : null; this.front = null; this.etat = 'pause'; this.t = 9; if (neuve) { this.choix = 2.2; this.score += 250; }
    J.ui.banniere(P.nom, neuve ? `Nouvelle planète : un pouvoir en plus. Vague ${this.vague + 1}, on continue` : `Vague ${this.vague + 1}, on continue`); if (tours) J.ui.fil(`Tours démontées : +${tours} matériaux`);
  }
  vaincu(e) { if (this.epreuve) this.epreuve.vaincu(e); const n = Math.round(e.e.prime * 10 * JEU.pouvoirs.multCombo()); this.score += n; return n; }
  texte() { const X = this.epreuve, mot = X && X.texte(); if (mot) return { t: `Vague ${this.vague}`, s: mot, n: 0, max: 0 }; const r = JEU.ennemis.filter(e => !e.mort).length + this.file.length; return { t: `Vague ${Math.max(1, this.vague + (this.etat === 'pause' ? 1 : 0))}`, s: this.portails ? `Portails ouverts : ${Math.max(0, Math.ceil(this.t))} s` : this.etat === 'pause' ? `Prépare-toi : ${Math.max(0, Math.ceil(this.t))} s` : `${r} Grignoteur${r > 1 ? 's' : ''} à vaincre`, n: 0, max: 0 }; }
  reperes() { const J = JEU, l = this.portails ? this.portails.reperes() : []; if (this.epreuve) l.push(...this.epreuve.reperes()); if ((this.zone.dehors(J.joueur.c) || this.zone.bouge) && !l.some(o => o.id === 'village')) l.push({ id: 'zone', i: 'i-zone', c: '#b79aff', p: J.balise(this.P.point(this.zone.but), this.zone.but, 5), pos: this.P.point(this.zone.but) }); return l; }
  retirer() { this.fermerPortails(); this.finEpreuve(); this.zone.retirer(); if (this.maree) this.maree.retirer(); this.largages.forEach(l => l.retirer()); }
}
/* Deux arches qui montrent la planète d'arrivée. On les franchit à pied. */
class Portails {
  constructor(P, dest, S) {
    const J = JEU, j = J.joueur; this.P = P; this.S = S; this.t = 0;
    this.l = dest.map((Q, i) => {
      let d = null; for (let k = 0; k < 60 && !d; k++) { const a = (i ? 1 : -1) * (0.5 + k * 0.05), c = glisser(j.up, v3().copy(j.cap).applyAxisAngle(j.up, a), 11 + (k % 5) * 1.5, P.R), p = P.point(c); if (!P.mouille(c) && !P.bati(c, 3) && P.pente(c) < 0.5 && p.distanceTo(S.zone.pos) < S.zone.r - 4 && !J.proches.some(o => o.vif && o.r > 0 && o.p.distanceTo(p) < o.r + 3) && !J.murs.some(m => m.pos.distanceTo(p) < 6)) d = c; }
      d = d || glisser(S.zone.d, tangenteFixe(S.zone.d), i ? 7 : -7, P.R); const pos = P.point(d, 0), m = creerPortail(Q), f = v3().copy(j.pos).sub(pos); m.position.copy(pos); repere(d, f.addScaledVector(d, -f.dot(d)).normalize(), m.quaternion); J.sc.add(m); J.fx.onde(pos.clone().addScaledVector(d, 0.3), d, 5, Q.def.ciel[1], 0.6); return { Q, d, pos, m, c: pos.clone().addScaledVector(d, 1.9) };
    }); Son.jouer('coffre');
  }
  maj(dt) {
    const J = JEU; this.t += dt; const k = doux(0, 0.7, this.t);
    for (const o of this.l) { o.m.scale.setScalar(Math.max(0.01, k)); o.m.boule.rotation.y += dt * 0.5; o.m.voile.rotation.z -= dt * 0.8; o.m.voile.material.opacity = 0.55 + Math.sin(this.t * 4) * 0.12; if (Math.random() < dt * 14) J.fx.part.emettre(o.c.clone().add(_i1.copy(tangenteAuHasard(o.d)).multiplyScalar(rand(0.5, 2))), o.d.clone().multiplyScalar(2), pioche([o.Q.def.ciel[1], o.Q.def.sol, '#ffffff']), 0.8, 0.4, 0.05, { f: 1.8 }); }
    if (k >= 1 && J.vivant && J.etat === 'jeu') for (const o of this.l) if (o.c.distanceTo(J.joueur.c) < 1.9) { this.S.voyager(o.Q); return true; } return false;
  }
  reperes() { return this.l.map((o, i) => ({ id: 'port' + i, i: 'i-planete', c: MINERAIS[o.Q.id].haut, p: v3().copy(o.pos).addScaledVector(o.d, 5), pos: o.pos, t: o.Q.nom + (this.S.neuve(o.Q) ? ' (+1 pouvoir)' : '') })); }
  retirer() { this.l.forEach(o => { JEU.sc.remove(o.m); o.m.traverse(x => { if (x.geometry) x.geometry.dispose(); }); o.m.voile.material.dispose(); }); }
}
