'use strict';
/* Vie en plus pour tous les boss : ils doivent durer assez longtemps pour montrer leurs attaques. */
const ROBUSTE = 1.45;
/* Les Grignoteurs : troupes au sol, foreuses, boss, et le trafic spatial. */

/* Les géométries sont construites une fois par espèce, puis partagées. */
const _protos = {};
function modeleEnnemi(type, elite) {
  const cle = type + (elite ? '+' : ''), p = _protos[cle] || (_protos[cle] = creerEnnemi(type, elite));
  const g = new THREE.Group(), M = matCartoon({ rugueux: 0.45, force: 0.55, lisere: '#d99bff' }), copie = new Map();
  p.children.forEach(o => { const c = o.clone(); c.material = M; g.add(c); copie.set(o, c); });
  ['bras', 'roule', 'pavois'].forEach(k => { if (p[k]) g[k] = copie.get(p[k]); });
  ['jambes', 'rotors', 'brasDeux'].forEach(k => { if (p[k]) g[k] = p[k].map(o => copie.get(o)); });
  g.mat = M; g.bouche = p.bouche; g.couleur = p.couleur;
  return g;
}

/* Segment contre sphère : distance du premier contact, ou -1. */
function rayonSphere(a, dir, L, c, r) {
  const x = c.x - a.x, y = c.y - a.y, z = c.z - a.z, t = x * dir.x + y * dir.y + z * dir.z, d2 = x * x + y * y + z * z - t * t;
  if (d2 > r * r) return -1;
  const h = Math.sqrt(r * r - d2), t0 = t - h;
  if (t0 > L || t + h < 0) return -1;
  return Math.max(0, t0);
}

class Ennemi {
  constructor(type, P, d, o = {}) {
    const ch = this.champion = o.champion || null, E = ESPECES[type], ech = ch ? ch.ech || 1.7 : o.gab ? o.gab.ech : 1;
    const e = this.e = ch ? { ...E, nom: ch.nom, r: E.r * ech, yc: E.yc * ech, vit: E.vit * (ch.vit || 1), deg: E.deg * 1.35, prime: 22, pv: E.pv * (ch.pv || 7) } : o.gab ? { ...E, r: E.r * o.gab.ech, yc: E.yc * o.gab.ech, vit: E.vit * o.gab.vit, deg: E.deg * o.gab.deg, pv: E.pv * o.gab.pv, prime: Math.max(1, Math.round(E.prime * Math.sqrt(o.gab.pv))) } : E;
    this.type = type; this.P = P; this.camp = o.camp ?? -1; this.gourmand = !!o.gourmand;
    this.pv = this.max = e.pv * JEU.durete();
    this.m = modeleEnnemi(type, P.def.boss || !!ch); this.m.scale.setScalar(ech); this.ech = ech; this.garde = type === 'bouclier';
    this.froid = 0; this.gel = 0; this.etourdi = 0; this.brule = null; this.prise = 0; this.charge = 0; this.calme = 9;
    this.up = d.clone(); this.pos = P.point(d, 0);
    this.alt = o.alt || 0; this.vr = 0; this.v = v3();
    this.cap = tangenteAuHasard(d);
    this.maison = d.clone(); this.but = null; this.alerte = !!o.alerte;
    this.t = rand(10); this.feu = rand(0.8, 2.4); this.rafale = 0; this.cote = Math.random() < 0.5 ? 1 : -1; this.change = rand(1, 3);
    this.vol = type === 'drone' ? rand(4.5, 7.5) : 0; this.meche = 0; this.flash = 0; this.pas = 0; this.recul = 0;
    if (this.vol && !this.alt) this.alt = this.vol;
    this.vu = 0;
    JEU.sc.add(this.m);
    this.placer();
  }
  centre(s) { return s.copy(this.pos).addScaledVector(this.up, this.e.yc); }
  touche(a, dir, L, r) {
    const t = rayonSphere(a, dir, L, this.centre(_i1), this.e.r + r);
    if (this.ballon) { const k = rayonSphere(a, dir, L, _i2.copy(this.pos).addScaledVector(this.up, this.e.yc + this.e.r + 2.5), 1.35 + r); if (k >= 0 && (t < 0 || k < t)) return { t: k, crit: false }; }
    if (t < 0) return null;
    /* Le pavois arrête ce qui vient de face : il faut contourner, exploser ou l'arracher au grappin. */
    if (this.garde && !(this.gel > 0) && !(this.etourdi > 0) && dir.dot(this.cap) < -0.45) return { t: Math.max(0, t - 0.5), crit: false, pare: true };
    /* Point faible : le tiers supérieur du corps. */
    const p = _i2.copy(a).addScaledVector(dir, t + this.e.r * 0.4).sub(_i1).dot(this.up);
    return { t, crit: p > this.e.r * 0.42 };
  }
  bouche(s) { return this.m.localToWorld(s.copy(this.m.bouche)); }
  alerter() {
    if (this.alerte) return;
    this.alerte = true; this.feu = rand(0.7, 1.7);
    JEU.ennemis.forEach(o => { if (o.camp === this.camp && !o.alerte) { o.alerte = true; o.feu = rand(0.9, 2.4); } });
  }
  /* Lâcher de ballons : il descend doucement, et tombe de haut si on crève le ballon. */
  gonfler() { const m = this.ballon = creerBallon(); m.scale.setScalar(0.8); JEU.sc.add(m); }
  crever() { const b = this.ballon; if (!b) return; this.ballon = null; JEU.sc.remove(b); this.chute = this.alt > 6; this.vr = -3; Son.jouer('pouf', JEU.volume(this.pos)); JEU.fx.part.gerbe(b.position.clone().addScaledVector(this.up, 1.5), 12, ['#ff4f86', '#ffffff'], 7, 0.4, 0.5, 0.05, { f: 1.6 }); }
  /* Le trou noir soulève et attire ; les gros résistent. */
  aspirer(p, dt) {
    const P = this.P, d = v3().copy(p).sub(this.centre(_i1)), l = d.length(), k = (this.champion ? 0.18 : this.type === 'costaud' ? 0.4 : 1); this.prise = 0.12; this.alerte = true;
    if (l < 0.6) return; this.pos.addScaledVector(d, Math.min(1, 15 * k * dt / l)); this.alt = Math.max(0, P.altitude(this.pos)); P.haut(this.pos, this.up); this.vr = 2;
  }
  /* Immobilisé : gelé, étourdi, tiré par le grappin ou pris dans un trou noir. */
  fige(dt) {
    const P = this.P, J = JEU; this.flash = Math.max(0, this.flash - dt * 7); this.m.mat.u.uFlash.value = this.flash * 0.5; this.vu = Math.max(0, this.vu - dt); this.charge = 0; if (this.ballon) this.crever();
    if (this.harpon) { this.etourdi = Math.max(this.etourdi, 1.5); this.placer(); this.m.rotateX(Math.sin(this.t * 20) * 0.3); this.t += dt; return; }
    if (this.prise > 0) { this.prise -= dt; this.t += dt; this.placer(); this.m.rotateY(this.t * 7); this.m.rotateX(0.4); return; }
    if (this.gel > 0) { this.gel -= dt; if (this.gel <= 0) this.froid = 0; } else { this.etourdi -= dt; this.t += dt; }
    if (this.vol && this.gel <= 0) this.alt = Math.max(1, this.alt); else if (this.alt > 0) { this.vr -= 24 * dt * JEU.pesanteur; this.alt = Math.max(0, this.alt + this.vr * dt); if (!this.alt) this.vr = 0; }
    P.haut(this.pos, this.up); P.point(this.up, this.alt, this.pos); this.placer();
    if (this.gel <= 0) { this.m.rotateZ(Math.sin(this.t * 9) * 0.16); if (Math.random() < dt * 8) J.fx.part.emettre(this.centre(v3()).addScaledVector(this.up, this.e.r + 0.4), tangenteAuHasard(this.up).multiplyScalar(2), '#ffe23d', 0.5, 0.35, 0.05, { f: 2 }); }
  }
  teinter() { const c = this.m.mat.color; if (this.gel > 0) c.setRGB(0.45, 1.05, 1.7); else if (this.brule) c.setRGB(1.35, 0.72, 0.5); else { const k = clamp(this.froid); c.setRGB(1 - k * 0.4, 1, 1 + k * 0.35); } }
  /* Les gourmands de Sucrelin préfèrent le gâteau, sauf si le joueur est tout près. */
  proie() { const J = JEU, R = this.gourmand && J.repas(), g = R && R.appat, r = J.allies.robot; if (!g && r.la && (this.leurre ??= Math.random() < 0.28) && !this.champion && r.c.distanceTo(this.pos) < 40) return r.c; return g && this.pos.distanceTo(J.cible()) > 11 ? g : J.cible(); }
  maj(dt) {
    this.teinter(); if (this.harpon || this.prise > 0 || this.gel > 0 || this.etourdi > 0) { this.fige(dt); return; }
    this.froid = Math.max(0, this.froid - dt * 0.12); dt *= 1 - 0.55 * clamp(this.froid); if (this.englue > 0) { this.englue -= dt; dt *= 0.32; } this.calme += dt;
    const J = JEU, P = this.P, e = this.e, c = this.proie(), h = P.haut(this.pos, this.up), D = v3().copy(c).sub(this.pos), dist = D.length(), v = v3();
    if (this.champion) this.majChampion(dt, dist);
    this.t += dt; this.change -= dt; this.feu -= dt; this.vu = Math.max(0, this.vu - dt);
    const plat = D.addScaledVector(h, -D.dot(h)).length();
    D.multiplyScalar(1 / (plat || 1));
    if (!this.alerte && J.vivant && dist < (J.mode === 'pied' ? 34 : 46) && Math.random() < dt * 4 && J.degage(this.centre(v3()), c)) this.alerter();
    if (this.alerte && ((dist > 95 && !this.traque) || !J.vivant)) { this.alerte = false; this.but = null; }
    const cote = v3().crossVectors(h, D).multiplyScalar(this.cote);
    if (this.change < 0) { this.change = rand(1.2, 3.2); if (Math.random() < 0.55) this.cote *= -1; if (this.type === 'grunt' && this.alerte && this.alt <= 0 && Math.random() < 0.4) this.vr = 8; }

    let vit = e.vit;
    if (!this.alerte) {
      if (!this.but || this.change < 0.05) this.but = glisser(this.maison, tangenteAuHasard(this.maison), rand(2, 11), P.R);
      v.copy(this.but).sub(h).addScaledVector(h, -v.dot(h));
      const l = v.length() * P.R;
      if (l > 1.2) v.normalize(); else v.set(0, 0, 0);
      vit *= 0.38;
    } else if (this.type === 'kamikaze') {
      v.copy(D); vit *= dist < 20 ? 1.15 : 1;
      if ((dist < 2.7 || (plat < 2.8 && dist < 9) || (this.gourmand && dist < 5.6)) && this.alt < 2.5) this.meche += dt; else this.meche = Math.max(0, this.meche - dt);
      if (this.meche > 0.32) { this.exploser(); return; }
    } else if (this.type === 'drone') {
      v.copy(cote).multiplyScalar(0.9).addScaledVector(D, clamp((plat - 13) / 6, -1, 1));
    } else {
      const ideal = J.joueur.creux > 1.5 && J.mode === 'pied' ? 3.4 : this.type === 'costaud' ? 11 : this.type === 'tireur' ? 27 : this.type === 'bouclier' ? 6 : 15;
      v.copy(cote).multiplyScalar(this.type === 'tireur' && this.charge > 0 ? 0 : 0.65).addScaledVector(D, clamp((plat - ideal) / 5, -1, 1));
    }
    if (v.lengthSq() > 1) v.normalize();
    for (const o of J.ennemis) if (o !== this) { const l = o.pos.distanceTo(this.pos), m = (o.e.r + e.r) * 1.25; if (l < m && l > 0.01) v.addScaledVector(_i1.copy(this.pos).sub(o.pos).addScaledVector(h, -_i1.dot(h)), 0.9 / l); }
    this.v.addScaledVector(h, -this.v.dot(h)).lerp(v.multiplyScalar(vit), 1 - Math.exp(-5 * dt));

    /* Déplacement collé à la surface. */
    const suiv = _i1.copy(this.pos).addScaledVector(this.v, dt).sub(P.pos).normalize();
    if (!this.vol && P.maree < 0.1 && P.mouille(suiv)) { this.v.multiplyScalar(-0.5); this.cote *= -1; this.but = null; }
    else this.pos.copy(suiv);
    if (this.pos.lengthSq() > 2) this.pos.sub(P.pos).normalize();
    h.copy(this.pos);
    if (this.vol) { const cible = this.vol + Math.sin(this.t * 1.7) * 0.7; this.alt = amorti(this.alt, cible, this.alt > 14 ? 1.1 : 3, dt); }
    else if (this.alt > 0 || this.vr > 0) {
      if (this.ballon) { this.vr = 0; this.alt -= 3.4 * dt; if (this.alt < 0.3) { this.crever(); this.chute = false; } } else this.vr -= 24 * dt * JEU.pesanteur; this.alt += this.vr * dt;
      if (this.alt <= 0) { if (this.vr < -14) { J.fx.poussiere(P.point(h, 0.2), P.def.sol, 10, 0.8); J.fx.onde(P.point(h, 0.3), h, 3, '#d4ff3a'); Son.jouer('sol', J.volume(P.point(h))); } this.alt = 0; this.vr = 0; if (this.chute) { this.chute = false; this.etourdi = 1.2; this.blesser(this.max * 0.6); if (this.mort) return; } }
      else if (this.ballon) { this.ballon.position.copy(P.point(h, this.alt + this.e.yc * 2 + 0.4, _i2)); this.ballon.quaternion.copy(this.m.quaternion); } else if (this.alt > 6) J.fx.part.emettre(P.point(h, this.alt + 1), v3(), '#d4ff3a', 0.45, 0.9, 0.1, { f: 1.6 });
    }
    /* Un trou ne fait pas sauter l'image : il y descend, ou en ressort, en un clin d'œil. */
    if (!this.vol && P.trouee()) { const s = P.sol(h), q = (this.solv ?? s) - s; this.solv = s; this.lisse = (this.lisse || 0) + (Math.abs(q) > 0.3 ? q : 0); this.lisse *= Math.exp(-9 * dt); if (Math.abs(this.lisse) < 0.02) this.lisse = 0; } else if (this.lisse) this.lisse = 0;
    P.point(h, this.alt + (this.lisse || 0), this.pos);
    for (const o of J.proches) if (o.vif && o.r > 0.3 && !this.vol) { const l = _i1.copy(this.pos).sub(o.p); l.addScaledVector(h, -l.dot(h)); const k = l.length(), m = o.r + e.r * 0.7; if (k < m && k > 0.01) this.pos.addScaledVector(l, (m - k) / k); }
    if (!this.vol) for (const o of J.murs) if (o.type === 'tour') { const l = _i1.copy(this.pos).sub(o.pos); l.addScaledVector(h, -l.dot(h)); const k = l.length(), m = 3.5 + e.r; if (k < m && k > 0.01) this.pos.addScaledVector(l, (m - k) / k); }
    if (!this.vol && this.alt < 1.5) for (const b of J.batis) b.gener(this, dt);

    /* Orientation et tir. */
    const face = this.alerte ? D : this.v.lengthSq() > 0.3 ? _i2.copy(this.v).normalize() : this.cap;
    this.cap.lerp(face, 1 - Math.exp(-7 * dt)).addScaledVector(h, -this.cap.dot(h)).normalize();
    this.placer();
    if (this.type === 'tireur') this.viserLong(dt, dist, c);
    else if (this.alerte && this.type !== 'kamikaze' && this.feu <= 0 && dist < 62 && this.alt < 12) this.tirer(dist, c);
    this.animer(dt);
  }
  /* Tireur : un laser prévient, puis le coup part vite et fort. */
  viserLong(dt, dist, c) {
    const J = JEU; if (!this.alerte || dist > 75 || this.alt > 12) { this.charge = 0; return; }
    const p = this.bouche(v3());
    if (this.charge <= 0) { if (this.feu <= 0) { if (J.degage(p, c)) { this.charge = 1.35; Son.jouer('visee', J.volume(p)); } else this.feu = 0.6; } return; }
    this.charge -= dt; const d = this.vise = (this.vise && this.charge < 1.3 ? this.vise.lerp(c, 1 - Math.exp(-(this.charge > 0.32 ? 9 : 0) * dt)) : c.clone());
    if (this.charge > 0.32 || Math.sin(this.t * 60) > 0) J.rayons.trait(p, v3().copy(d).sub(p).multiplyScalar(1.15).add(p), '#ff2f4a', this.charge > 0.32 ? 0.025 : 0.06, 0.04);
    if (this.charge <= 0) { this.feu = rand(2.2, 3.6); this.recul = 1; const v = v3().copy(d).sub(p).normalize(); J.proj.tirer('dard', p, v.multiplyScalar(125), { deg: this.e.deg * J.hargne(), vie: 1 }); J.fx.part.emettre(p, v3(), '#ff3b55', 0.12, 2, 0.2, { f: 2.4 }); Son.jouer('rayon', J.volume(p) * 0.6); }
  }
  /* Les affixes des champions. */
  majChampion(dt, dist) {
    const J = JEU, a = this.champion.affixe; if (!this.alerte) return; this.tc = (this.tc ?? 3) - dt;
    if (a === 'bunker' && this.calme > 4 && this.pv < this.max) { this.pv = Math.min(this.max, this.pv + this.max * 0.05 * dt); if (Math.random() < dt * 9) J.fx.part.emettre(this.centre(v3()), this.up.clone().multiplyScalar(4), '#62e35a', 0.7, 0.5, 0.05, { f: 1.8 }); }
    if (this.tc > 0) return;
    if (a === 'turbo') { this.tc = rand(2, 3); this.cote *= -1; this.v.addScaledVector(v3().crossVectors(this.up, this.cap).multiplyScalar(this.cote).addScaledVector(this.cap, dist > 14 ? 0.9 : -0.3).normalize(), 34); J.fx.part.gerbe(this.centre(v3()), 14, ['#3affd8', '#ffffff'], 6, 0.4, 1, 0.1, { f: 1.8 }); Son.jouer('dash', J.volume(this.pos)); }
    else if (a === 'brasier') { this.tc = rand(2.4, 3.4); const p = this.centre(v3()).addScaledVector(this.up, this.e.r), t = J.cible(); for (let i = -1; i <= 1; i++) { const d = v3().copy(t).sub(p), l = d.length(); d.normalize().applyAxisAngle(this.up, i * 0.24); J.proj.tirer('braise', p, d.multiplyScalar(26).addScaledVector(this.up, 14 * clamp(l / 48)), { deg: 17, zone: 4, vie: 3, poids: 14 }); } Son.jouer('nova', J.volume(p)); }
    else { this.tc = rand(5, 7); if (dist < 40) { const n = this.P.haut(this.pos, v3()); J.fx.onde(this.pos.clone().addScaledVector(n, 0.4), n, 13, '#38a6ff', 0.5); Son.jouer('sol', 1); J.fx.trembler(0.5); if (dist < 12 && J.mode === 'pied' && J.joueur.haut < 1.2) { J.blesser(14, this.pos); J.joueur.vr = 11; J.joueur.auSol = false; } } }
  }
  arracher() { if (!this.garde) return; this.garde = false; const p = this.centre(v3()).addScaledVector(this.cap, 1.2); this.m.pavois.visible = false; JEU.fx.deb.jeter(p, 9, ['#38a6ff', '#ffd83d', '#ffffff'], 9, 0.4); Son.jouer('casse', 0.8); }
  tirer(dist, c) {
    const J = JEU, p = this.bouche(v3());
    if (!this.rafale) {
      if (!J.degage(p, c)) { this.feu = 0.5; return; }
      this.rafale = this.type === 'costaud' ? 4 : this.type === 'drone' ? 3 : Math.random() < 0.35 ? 2 : 1;
    }
    const gros = this.type === 'costaud', vit = gros ? 24 : 30, k = J.hargne();
    const but = v3().copy(c).addScaledVector(J.vitesse(), (dist / vit) * rand(0.1, 0.85));
    const d = but.sub(p).normalize(), f = 0.045;
    d.x += rand(-f, f); d.y += rand(-f, f); d.z += rand(-f, f);
    J.proj.tirer(gros ? 'gros' : 'bave', p, d.normalize().multiplyScalar(J.mode === 'navette' ? vit * 2.4 : vit), { deg: this.e.deg * k, vie: 3 });
    J.fx.part.emettre(p, v3(), gros ? '#ff3fae' : '#c8ff2a', 0.12, 1.3, 0.2, { f: 2 });
    Son.jouer('ennemi', J.volume(p) * 0.8);
    this.recul = 1;
    if (gros) this.m.bouche.x *= -1;
    this.feu = --this.rafale > 0 ? (gros ? 0.24 : 0.17) : rand(1.5, 2.9) * (gros ? 1.1 : 1);
  }
  placer() { this.m.position.copy(this.pos); repere(this.up, this.cap, this.m.quaternion); }
  animer(dt) {
    const m = this.m, v = this.v.length();
    this.flash = Math.max(0, this.flash - dt * 7); this.recul = Math.max(0, this.recul - dt * 6);
    m.mat.u.uFlash.value = this.type === 'kamikaze' && this.meche > 0 ? (Math.sin(this.t * 45) > 0 ? 0.7 : 0) : this.flash * 0.5;
    this.pas += dt * v * 1.9;
    if (m.jambes) {
      m.jambes.forEach((j, i) => { const s = Math.sin(this.pas + i * Math.PI); j.rotation.x = this.alt > 0.1 ? 0.5 : s * 0.75 * clamp(v / 3); j.position.y = (this.type === 'costaud' ? 1.2 : 0.58) + Math.max(0, Math.cos(this.pas + i * Math.PI)) * 0.14 * clamp(v / 3); });
      m.position.addScaledVector(this.up, Math.abs(Math.sin(this.pas)) * 0.1 * clamp(v / 3) + Math.sin(this.t * 3) * 0.02);
      m.rotateZ(Math.sin(this.pas) * 0.07 * clamp(v / 3));
    }
    if (m.bras) { m.bras.rotation.x = this.alerte ? -Math.asin(clamp(_i1.copy(this.charge > 0 && this.vise ? this.vise : JEU.cible()).sub(this.pos).normalize().dot(this.up), -0.9, 0.9)) : 0.5; m.bras.position.z = 0.05 - this.recul * 0.2; }
    if (m.brasDeux) m.brasDeux.forEach((b, i) => { b.rotation.x = this.alerte ? -0.55 + this.recul * 0.25 : Math.sin(this.pas + i * Math.PI) * 0.3; });
    if (m.roule) { m.roule.rotation.x += dt * v * 1.35; if (this.alerte && this.t % 0.08 < dt) JEU.fx.part.emettre(this.centre(v3()), v3(), '#ffb52e', 0.3, 0.55, 0.05, { f: 1.8, g: -3 }); }
    if (m.rotors) { m.rotors.forEach(r => { r.rotation.y += dt * 32; }); m.rotateX(clamp(v / 9) * 0.25); m.rotateZ(this.cote * 0.18 * clamp(v / 9)); }
  }
  blesser(d, point, crit) {
    if (this.mort) return;
    if (this.ballon) this.crever(); this.alerter(); this.pv -= d; this.flash = 1; this.vu = 3.5; this.calme = 0;
    if (this.type === 'costaud' || this.champion ? d > 60 : d > 20) this.v.addScaledVector(_i1.copy(this.pos).sub(JEU.cible()).normalize(), 5);
    if (this.pv <= 0) this.mourir(crit);
  }
  mourir(crit) {
    if (this.mort) return; if (this.ballon) this.crever();
    this.mort = true;
    const J = JEU, c = this.centre(v3()), gros = this.type === 'costaud' || !!this.champion;
    J.sc.remove(this.m); this.m.mat.dispose();
    J.fx.explosion(c, gros ? 1.5 : 0.72, ['#a35aff', '#7a2cf0', '#ff3fae'], { debris: gros ? 20 : 9, couleurs: [this.m.couleur, '#352c5e', '#a35aff', '#ffffff'] });
    Son.jouer('mort', J.volume(c));
    J.butins.lacher('cristal', c, this.e.prime);
    const r = Math.random();
    if (r < 0.17) J.butins.lacher('coeur', c); else if (r < 0.36) J.butins.lacher('bouclier', c);
    J.victime(this, crit);
  }
  exploser() {
    const J = JEU, c = this.centre(v3());
    this.mort = true; J.sc.remove(this.m); this.m.mat.dispose();
    J.fx.explosion(c, 1.15, ['#ffd23d', '#ff4a5f', '#ff8a2a'], { debris: 9, couleurs: ['#ff4a5f', '#352c5e'] });
    const d = c.distanceTo(J.cible());
    if (d < 5.5) J.blesser(this.e.deg * (1 - (d / 5.5) * 0.55), c);
    J.murs.forEach(m => { if (m.milieu(_i3).distanceTo(c) < 5.5) m.blesser(140); }); J.batis.forEach(b => { if (b.pos.distanceTo(c) < b.ray + 3) b.blesser(220); });
    const R = J.repas(); if (R) R.souffle(c, this.e.deg);
  }
  retirer() { this.mort = true; if (this.ballon) JEU.sc.remove(this.ballon); JEU.sc.remove(this.m); this.m.mat.dispose(); }
}

/* ---------- Foreuse : l'objectif de chaque camp ---------- */
class Foreuse {
  constructor(P, i) {
    this.P = P; this.i = i; this.d = P.camps[i]; this.up = this.d.clone();
    this.pos = P.point(this.d, 0); this.pv = this.max = 620 * JEU.durete();
    this.m = creerForeuse(); this.m.position.copy(this.pos);
    repere(this.up, tangenteAuHasard(this.up), this.m.quaternion);
    this.t = rand(9); this.flash = 0; this.vu = 0; this.mal = 1; this.renfort = false; this.e = { nom: 'Foreuse' };
    JEU.sc.add(this.m);
  }
  centre(s) { return s.copy(this.pos).addScaledVector(this.up, 4.1); }
  touche(a, dir, L, r) {
    const n = rayonSphere(a, dir, L, this.centre(_i1), 1.35 + r), t = rayonSphere(a, dir, L, _i1.copy(this.pos).addScaledVector(this.up, 6.2), 2.1 + r), b = rayonSphere(a, dir, L, _i1.copy(this.pos).addScaledVector(this.up, 1.7), 2.3 + r);
    const m = Math.min(...[n, t, b].map(x => (x < 0 ? 1e9 : x)));
    return m > 1e8 ? null : { t: m, crit: n >= 0 && n <= m + 1.2 };
  }
  maj(dt) {
    if (this.mort) { this.mal = Math.max(0, this.mal - dt * 0.3); this.P.uSol.uMal.value[this.i].w = 25 * this.mal; return; }
    this.t += dt; this.flash = Math.max(0, this.flash - dt * 6); this.vu = Math.max(0, this.vu - dt);
    this.m.mat.u.uFlash.value = this.flash * 0.3;
    this.m.foret.rotation.y -= dt * 6.5;
    this.m.foret.position.y = Math.sin(this.t * 2.2) * 0.35 - 0.1;
    this.m.noyau.scale.setScalar(1 + Math.sin(this.t * 5) * 0.07);
    if (Math.random() < dt * 11 && this.pos.distanceTo(JEU.cam.position) < 90) JEU.fx.part.gerbe(_i1.copy(this.pos).addScaledVector(this.up, 0.4), 1, ['#ff3fae', '#ff9ae0'], 5, 0.7, 0.35, 0.05, { f: 2, g: 9, dir: this.up, pousse: 1 });
    if (this.pv < this.max * 0.5 && Math.random() < dt * 9) JEU.fx.part.emettre(this.centre(v3()).add(_i1.set(rand(-1, 1), rand(-1, 1), rand(-1, 1))), this.up.clone().multiplyScalar(4), '#4a3f55', 1.3, 0.9, 2.6, { fumee: 1 });
  }
  blesser(d) {
    if (this.mort) return;
    this.pv -= d; this.flash = 1; this.vu = 4;
    JEU.ennemis.forEach(o => { if (o.camp === this.i) o.alerter(); });
    if (this.pv < this.max * 0.5 && !this.renfort) { this.renfort = true; JEU.renforts(this); }
    if (this.pv <= 0) {
      this.mort = true;
      const c = this.centre(v3()), J = JEU;
      J.sc.remove(this.m);
      J.fx.explosion(c, 3, ['#ffd23d', '#ff3fae', '#ff8a2a'], { debris: 34, couleurs: ['#7a2cf0', '#3c3268', '#ffd83d', '#ff3fae'] });
      J.fx.onde(_i2.copy(this.pos).addScaledVector(this.up, 0.5).clone(), this.up, 26, '#8fffb0', 1.3);
      J.butins.lacher('cristal', c, 16); J.butins.lacher('coeur', c, 2); J.butins.lacher('bouclier', c, 2);
      J.foreuseDetruite(this);
    }
  }
  retirer() { JEU.sc.remove(this.m); }
}

/* ---------- Goinfrax, le boss ---------- */
class Boss {
  constructor(P) {
    this.P = P; this.d = P.camps[0].clone(); this.up = this.d.clone(); this.h = 7.4;
    this.pos = P.point(this.d, this.h); this.cap = tangenteAuHasard(this.d);
    this.pv = this.max = 8600 * ROBUSTE * JEU.durete(); this.e = { nom: 'Goinfrax le Dévoreur' };
    this.m = creerBoss(); JEU.sc.add(this.m);
    this.etat = 'dort'; this.t = 0; this.te = 0; this.ouvert = 0; this.phase = 0; this.flash = 0; this.dernier = ''; this.ondes = []; this.met = []; this.n = 0; this.mains = [0, 0]; this.alt = 0;
    this.placer();
  }
  centre(s) { return s.copy(this.pos); }
  placer() { this.m.position.copy(this.pos); repere(this.up, this.cap, this.m.quaternion); }
  touche(a, dir, L, r) {
    if (this.etat === 'dort' || this.etat === 'meurt') return null;
    const n = this.ouvert > 0.5 ? rayonSphere(a, dir, L, _i1.copy(this.pos).addScaledVector(this.cap, 2), 3.1 + r) : -1, c = rayonSphere(a, dir, L, this.pos, 5 + r);
    if (n >= 0 && (c < 0 || n < c + 3)) return { t: n, crit: true };
    if (c >= 0) return { t: c, crit: false };
    for (const o of this.m.mains) { const t = rayonSphere(a, dir, L, o.getWorldPosition(_i1), 1.7 + r); if (t >= 0) return { t, crit: false }; }
    return null;
  }
  passer(e) { this.etat = e; this.te = 0; this.n = 0; }
  maj(dt) {
    const J = JEU, P = this.P, c = J.cible(), h = P.haut(this.pos, this.up), D = v3().copy(c).sub(this.pos), dist = D.length();
    this.t += dt; this.te += dt; this.flash = Math.max(0, this.flash - dt * 6);
    this.m.mat.u.uFlash.value = this.flash * 0.13;
    const plat = D.addScaledVector(h, -D.dot(h)).normalize(), rapide = 1 + this.phase * 0.22;
    if (this.etat === 'dort') {
      this.ouvert = 0.06 + Math.sin(this.t * 1.4) * 0.05;
      if (J.vivant && dist < 58) { this.passer('reveil'); Son.jouer('rugir'); J.fx.trembler(1); J.ui.banniere('Goinfrax le Dévoreur', 'Vise sa gueule quand elle s’ouvre'); }
    } else if (this.etat === 'meurt') { this.mourirSuite(dt); return; }
    else {
      if (!J.vivant) { this.passer('dort'); this.pv = Math.min(this.max, this.pv + this.max * 0.25); }
      this.cap.lerp(plat, 1 - Math.exp(-2.4 * dt)).addScaledVector(h, -this.cap.dot(h)).normalize();
      const but = Math.acos(clamp(h.dot(this.d), -1, 1)) * P.R, v = v3();
      if (dist > 24 && but < 17) v.copy(this.cap).multiplyScalar(3.4 * rapide); else if (dist < 13) v.copy(this.cap).multiplyScalar(-2.6);
      this.pos.addScaledVector(v, dt);
      let bouche = 0;
      if (this.etat === 'reveil') { bouche = this.te < 1.6 ? 1 : 0; if (this.te > 2.2) this.passer('repos'); }
      else if (this.etat === 'repos') {
        bouche = this.te < 2.7 / rapide ? 1 : 0;
        if (this.te > 3.2 / rapide) { let l = ['salve', 'onde', 'meteores', 'spirale'].filter(x => x !== this.dernier); this.dernier = pioche(l); this.passer(this.dernier); if (this.dernier !== 'onde') Son.jouer('alarme', 0.5); }
      } else if (this.etat === 'salve') {
        bouche = 1;
        if (this.te > 0.6 + this.n * 0.32) {
          const b = _i3.copy(this.pos).addScaledVector(this.cap, 5.5).clone(), a = (this.n - 2.5) * 0.5, d = this.cap.clone().applyAxisAngle(h, a).addScaledVector(h, 0.35).normalize();
          J.proj.tirer('orbe', b, d.multiplyScalar(15 + this.phase * 2), { deg: 19, zone: 3.2, vie: 5.5, guide: 'joueur', virage: 1.25 }); Son.jouer('nova', 0.6);
          if (++this.n > 5 + this.phase) this.passer('repos');
        }
      } else if (this.etat === 'spirale') {
        bouche = 1;
        if (this.te > 0.6 + this.n * 0.07) {
          const b = _i3.copy(this.pos).addScaledVector(this.cap, 5).clone(), d = _i2.copy(c).sub(b).normalize().clone().applyAxisAngle(h, Math.sin(this.n * 0.42) * 0.55);
          J.proj.tirer('gros', b, d.multiplyScalar(25), { deg: 10, vie: 3 }); if (this.n % 3 === 0) Son.jouer('ennemi', 0.7);
          if (++this.n > 38 + this.phase * 10) this.passer('repos');
        }
      } else if (this.etat === 'onde') {
        const n = 2 + this.phase, k = this.te % 1.25;
        this.mains[this.n % 2] = k < 0.75 ? doux(0, 0.6, k) * 6 : lerp(6, -5.2, clamp((k - 0.75) / 0.13));
        if (k > 0.86 && this.n <= (this.te / 1.25 | 0)) {
          const pt = P.point(_i1.copy(this.pos).sub(P.pos).normalize().clone(), 0.4);
          const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 72), matLueur('#ff3fae', 2.4)); m.renderOrder = 4; J.sc.add(m);
          this.ondes.push({ m, d: this.up.clone(), s: 3, touche: false });
          J.fx.explosion(pt, 1.7, ['#ff9ae0', '#ff3fae', '#7a2cf0']); J.fx.trembler(0.7);
          if (++this.n > n) this.passer('repos');
        }
      } else if (this.etat === 'meteores') {
        if (this.te > 0.4 + this.n * 0.34) {
          const d = P.haut(c, v3()), t = tangenteAuHasard(d), cible = glisser(d, t, this.n % 3 ? rand(3, 11) : rand(0, 1.5), P.R), pt = P.point(cible, 0.25);
          const g = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), matLueur('#ff3fae', 2)); g.position.copy(pt); g.quaternion.setFromUnitVectors(v3(0, 0, 1), cible); g.scale.setScalar(4); g.renderOrder = 4; J.sc.add(g);
          const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2, 1), new THREE.MeshBasicMaterial({ color: new Color('#ff7a2f').multiplyScalar(2) })); J.sc.add(b);
          this.met.push({ g, b, d: cible, pt, t: 0 });
          if (++this.n > 8 + this.phase * 3) this.passer('repos');
        }
      }
      this.ouvert = amorti(this.ouvert, bouche, 9, dt);
      const ph = this.pv < this.max * 0.33 ? 2 : this.pv < this.max * 0.66 ? 1 : 0;
      if (ph > this.phase) { this.phase = ph; Son.jouer('rugir'); J.fx.trembler(1); J.ui.banniere(ph === 2 ? 'Goinfrax est furieux' : 'Goinfrax appelle du renfort', ''); J.renfortsBoss(ph); }
    }
    /* Hauteur, mâchoire, mains. */
    const d = P.haut(this.pos, h);
    P.point(d, this.h + Math.sin(this.t * 1.3) * 0.6, this.pos);
    this.placer();
    this.m.haut.rotation.x = -this.ouvert * 0.52; this.m.bas.rotation.x = this.ouvert * 0.42;
    this.m.noyau.scale.setScalar(0.94 + Math.sin(this.t * 7) * 0.03);
    this.m.mains.forEach((o, i) => { if (this.etat !== 'onde') this.mains[i] = amorti(this.mains[i], 0, 4, dt); const s = i ? -1 : 1; o.position.set(s * (8 + Math.sin(this.t * 1.1 + i) * 0.4), -1 + this.mains[i] + Math.sin(this.t * 1.7 + i * 2) * 0.5, 2.4 + Math.abs(this.mains[i]) * 0.2); o.rotation.set(this.etat === 'onde' ? 1.2 : 0.25, 0, -s * 0.25); });
    this.majOndes(dt); this.majMeteores(dt);
  }
  majOndes(dt) {
    const J = JEU, P = this.P, R = P.R + this.P.relief(this.d) + 0.5;
    this.ondes = this.ondes.filter(o => {
      o.s += dt * 17; const a = o.s / R;
      o.m.position.copy(o.d).multiplyScalar(R * Math.cos(a)).add(P.pos); o.m.quaternion.setFromUnitVectors(v3(0, 0, 1), o.d); o.m.scale.setScalar(R * Math.sin(a)); o.m.material.opacity = clamp((46 - o.s) / 14);
      if (!o.touche && J.mode === 'pied' && J.vivant) { const x = Math.acos(clamp(P.haut(J.joueur.pos, v3()).dot(o.d), -1, 1)) * R; if (Math.abs(x - o.s) < 1 && J.joueur.haut < 1.15) { o.touche = true; J.blesser(24, this.pos); J.joueur.vr = 9; J.joueur.auSol = false; } }
      if (o.s > 46) { J.sc.remove(o.m); return false; }
      return true;
    });
  }
  majMeteores(dt) {
    const J = JEU;
    this.met = this.met.filter(o => {
      o.t += dt; const k = o.t / 1.35;
      o.g.material.opacity = 0.35 + 0.65 * k; o.g.scale.setScalar(4 * (1.25 - 0.25 * k));
      o.b.position.copy(o.pt).addScaledVector(o.d, 58 * (1 - k * k)); o.b.rotation.x += dt * 6;
      J.fx.part.emettre(o.b.position, v3(), '#ff8a2a', 0.45, 2.2, 0.2, { f: 1.6 });
      if (k >= 1) { J.sc.remove(o.g, o.b); J.fx.explosion(o.pt, 1.15); const x = o.pt.distanceTo(J.cible()); if (x < 4.6) J.blesser(23 * (1 - x / 10), o.pt); J.murs.forEach(m => { if (m.milieu(_i3).distanceTo(o.pt) < 5) m.blesser(150); }); return false; }
      return true;
    });
  }
  blesser(d, p, crit) {
    if (this.etat === 'dort' || this.etat === 'meurt') return;
    this.pv -= crit ? d * 1.35 : d * 0.5; this.flash = 1;
    if (this.pv <= 0) { this.pv = 0; this.passer('meurt'); this.ondes.forEach(o => JEU.sc.remove(o.m)); this.met.forEach(o => JEU.sc.remove(o.g, o.b)); this.ondes = []; this.met = []; JEU.ennemis.forEach(o => o.mourir()); Son.jouer('rugir'); }
  }
  mourirSuite(dt) {
    this.ouvert = amorti(this.ouvert, 1.25, 3, dt);
    this.m.haut.rotation.x = -this.ouvert * 0.6; this.m.bas.rotation.x = this.ouvert * 0.5;
    this.m.rotation.z += Math.sin(this.t * 40) * 0.02; this.m.mat.u.uFlash.value = clamp(this.te / 4) * (0.4 + 0.4 * Math.sin(this.t * 30));
    if (this.te > this.n * 0.24) { this.n++; JEU.fx.explosion(v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(5).add(this.pos), 1.4, ['#ffd23d', '#ff3fae', '#ff8a2a'], { debris: 5, couleurs: ['#ff7a2f', '#ffd23d', '#ffffff'] }); }
    if (this.te > 4.2) {
      JEU.fx.explosion(this.pos, 7, ['#ffffff', '#ffd23d', '#ff3fae'], { debris: 60, couleurs: ['#ff7a2f', '#ffd23d', '#ffffff', '#ff3fae'] });
      JEU.fx.onde(this.pos.clone(), this.up, 60, '#8fffb0', 2);
      JEU.butins.lacher('cristal', this.pos, 40); this.retirer(); JEU.bossVaincu();
    }
  }
  retirer() { this.mort = true; JEU.sc.remove(this.m); this.ondes.forEach(o => JEU.sc.remove(o.m)); this.met.forEach(o => JEU.sc.remove(o.g, o.b)); }
}

/* ---------- Espace : soucoupes, astéroïdes, anneaux turbo, poussières ---------- */
class Soucoupe {
  constructor(p) {
    this.type = 'soucoupe'; this.e = ESPECES.soucoupe; this.m = modeleEnnemi('soucoupe'); this.pos = p.clone(); this.v = v3(); this.camp = -9; this.alerte = true;
    this.pv = this.max = this.e.pv * (1 + JEU.nbLibres() * 0.15); this.feu = rand(1, 3); this.rafale = 0; this.t = rand(9); this.flash = 0; this.vu = 0; this.cote = v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(); this.up = v3(0, 1, 0);
    this.m.scale.setScalar(1.35); JEU.sc.add(this.m);
  }
  centre(s) { return s.copy(this.pos); }
  touche(a, dir, L, r) { const t = rayonSphere(a, dir, L, this.pos, 3.6 + r); return t < 0 ? null : { t, crit: false }; }
  alerter() {}
  maj(dt) {
    const J = JEU, c = J.cible(), D = v3().copy(c).sub(this.pos), dist = D.length(), v = v3();
    this.t += dt; this.feu -= dt; this.flash = Math.max(0, this.flash - dt * 7); this.vu = Math.max(0, this.vu - dt);
    this.m.mat.u.uFlash.value = this.flash * 0.7;
    D.multiplyScalar(1 / (dist || 1));
    if (Math.random() < dt * 0.6) this.cote.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();
    const vj = J.vitesse();
    v.copy(vj).multiplyScalar(0.86).addScaledVector(D, clamp((dist - 62) / 26, -1, 1) * this.e.vit).addScaledVector(this.cote, 26);
    for (const P of J.planetes) { const a = _i1.copy(this.pos).sub(P.pos), l = a.length(); if (l < P.R + 55) v.addScaledVector(a, 90 / l); }
    this.v.lerp(v, 1 - Math.exp(-1.7 * dt)); this.pos.addScaledVector(this.v, dt);
    this.m.position.copy(this.pos);
    const q = repere(_i2.copy(U.haut.value).addScaledVector(D, 0.35).normalize().clone(), D, new Quat()); this.m.quaternion.slerp(q, 1 - Math.exp(-4 * dt));
    if (this.feu < 0 && dist < 210 && J.vivant && J.mode === 'navette') {
      if (!this.rafale) this.rafale = 3;
      const p = this.pos.clone().addScaledVector(D, 4), vit = 150, but = c.clone().addScaledVector(v3().copy(vj).sub(this.v), (dist / vit) * rand(0.4, 1.05)), d = but.sub(p).normalize();
      J.proj.tirer('spatial', p, d.multiplyScalar(vit).add(this.v), { deg: this.e.deg, vie: 2 }); Son.jouer('ennemi', clamp(1 - dist / 190));
      this.feu = --this.rafale > 0 ? 0.16 : rand(1.7, 3.2);
    }
    if (dist > 520) this.retirer();
  }
  blesser(d) {
    this.pv -= d; this.flash = 1; this.vu = 4;
    if (this.pv <= 0 && !this.mort) { this.retirer(); JEU.fx.explosion(this.pos, 3.2, ['#a35aff', '#ff3fae', '#ffd23d'], { debris: 14, couleurs: ['#7a2cf0', '#352c5e', '#c8ff2a'] }); JEU.butins.lacher('cristal', this.pos, this.e.prime); if (Math.random() < 0.5) JEU.butins.lacher('bouclier', this.pos); Son.jouer('mort', 0.8); JEU.victime(this); }
  }
  mourir() { this.blesser(1e9); }
  retirer() { this.mort = true; if (this.ballon) JEU.sc.remove(this.ballon); JEU.sc.remove(this.m); this.m.mat.dispose(); }
}

class Espace {
  constructor(sc, planetes, q) {
    const r = alea(1234), P = id => planetes.find(p => p.id === id);
    this.voies = [['verdane', 'ambrelune'], ['verdane', 'givrale'], ['verdane', 'sucrelin'], ['verdane', 'fournaise'], ['ambrelune', 'fournaise'], ['givrale', 'necroz'], ['ambrelune', 'necroz'], ['sucrelin', 'fournaise']].map(([a, b]) => [P(a), P(b)]);
    /* Astéroïdes : trois essaims et quelques solitaires. */
    const n = Math.round(210 * q.densite), a = new Atelier();
    a.add(bosse(1, 2, 0.5, 88, true), '#a08a9c', { bas: '#5f5278', haut: '#d6c2b8' });
    [[0.6, 0.55, 0.5], [-0.75, 0.1, 0.55], [0.2, -0.75, -0.5]].forEach(p => a.add(new THREE.OctahedronGeometry(0.2), '#59e0ff', { p, lum: 1.6 }));
    this.im = new THREE.InstancedMesh(a.fin(), MAT.objet, n); this.im.frustumCulled = false; this.l = [];
    const nids = [v3(520, 120, 250), v3(-450, 90, 400), v3(170, 80, -980), v3(570, 450, 1370), v3(-400, -130, -490)], m = new Mat4(), s = v3();
    for (let i = 0; i < n; i++) {
      const c = nids[i % nids.length], p = v3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(30 + r() * 190).add(c), t = 2.5 + Math.pow(r(), 2.4) * 12;
      const k = new Quat().setFromEuler(new THREE.Euler(r() * 6, r() * 6, r() * 6));
      if (planetes.some(o => o.pos.distanceTo(p) < o.R + 45)) p.addScaledVector(c, 0.4);
      this.l.push({ p, r: t, pv: t * 26, i, q: k, vif: true });
      this.im.setMatrixAt(i, m.compose(p, k, s.set(t, t, t)));
    }
    sc.add(this.im);
    /* Anneaux turbo le long des voies. */
    const g = new Atelier();
    g.add(tore(10, 0.55, 48, 10), '#ffd83d', { bas: '#ff8a2a' });
    g.add(tore(10, 0.24, 48, 8), '#5affe0', { p: [0, 0, 0.55], lum: 2.4 }); g.add(tore(10, 0.24, 48, 8), '#5affe0', { p: [0, 0, -0.55], lum: 2.4 });
    for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; g.add(boite(1.7, 0.9, 1.9, 0.25), '#f2f6ff', { p: [Math.cos(t) * 10, Math.sin(t) * 10, 0], r: [0, 0, t + Math.PI / 2] }); }
    const geo = g.fin(); this.anneaux = [];
    this.voies.forEach(([A, B]) => {
      const d = B.pos.clone().sub(A.pos), L = d.length(); d.multiplyScalar(1 / L);
      const u0 = A.R + 110, u1 = L - B.R - 110;
      for (let i = 0; i < 4; i++) { const x = new THREE.Mesh(geo, MAT.brillant); x.position.copy(A.pos).addScaledVector(d, lerp(u0, u1, i / 3)); x.quaternion.setFromUnitVectors(v3(0, 0, 1), d); sc.add(x); this.anneaux.push({ m: x, t: 0, axe: d.clone() }); }
    });
    /* Poussières filantes pour sentir la vitesse. */
    const np = 260, pos = new Float32Array(np * 6); this.pp = Array.from({ length: np }, () => v3(rand(-90, 90), rand(-90, 90), rand(-90, 90)));
    this.pg = new THREE.BufferGeometry(); this.pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.poussieres = new THREE.LineSegments(this.pg, new THREE.LineBasicMaterial({ color: new Color('#bfe4ff'), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.poussieres.frustumCulled = false; sc.add(this.poussieres);
    this.vague = 2.5;
  }
  touche(a, dir, L, r) {
    let b = null;
    for (const o of this.l) { if (!o.vif || Math.abs(o.p.x - a.x) > L + o.r + 5) continue; const t = rayonSphere(a, dir, L, o.p, o.r * 1.02 + r); if (t >= 0 && (!b || t < b.t)) b = { t, o }; }
    return b;
  }
  casser(o, d) {
    o.pv -= d;
    if (o.pv > 0 || !o.vif) return;
    o.vif = false; this.im.setMatrixAt(o.i, new Mat4().makeScale(0, 0, 0)); this.im.instanceMatrix.needsUpdate = true;
    JEU.fx.explosion(o.p, clamp(o.r / 3, 1, 4), ['#59e0ff', '#ffffff', '#d6c2b8'], { debris: 12, couleurs: ['#a08a9c', '#d6c2b8', '#59e0ff'] });
    JEU.butins.lacher('cristal', o.p, Math.round(2 + o.r));
  }
  maj(dt) {
    const J = JEU, N = J.navette, libre = !J.planete, c = J.cam.position;
    this.poussieres.visible = J.mode === 'navette' && libre;
    if (this.poussieres.visible) {
      const v = N.v, p = this.pg.attributes.position.array, k = 0.018;
      this.pp.forEach((o, i) => {
        ['x', 'y', 'z'].forEach(x => { const d = o[x] - c[x]; if (d > 90) o[x] -= 180 * Math.ceil((d - 90) / 180); else if (d < -90) o[x] += 180 * Math.ceil((-d - 90) / 180); });
        p.set([o.x, o.y, o.z, o.x + v.x * k + 0.12, o.y + v.y * k, o.z + v.z * k], i * 6);
      });
      this.pg.attributes.position.needsUpdate = true;
    }
    for (const a of this.anneaux) {
      a.t = Math.max(0, a.t - dt); a.m.scale.setScalar(1 + a.t * 0.18);
      if (J.mode === 'navette' && !a.t && a.m.position.distanceToSquared(N.pos) < 115) { a.t = 1.5; N.elan = 1; Son.jouer('anneau'); J.fx.part.gerbe(N.pos, 26, ['#5affe0', '#ffd83d'], 34, 0.6, 1.6, 0.1, { f: 2 }); J.stats.anneaux++; }
    }
    if (J.mode !== 'navette' || !libre || !J.vivant) return;
    for (const o of this.l) if (o.vif) {
      const d = _i1.copy(N.pos).sub(o.p), L = d.length(), m = o.r + 2.6;
      if (L < m) { d.multiplyScalar(1 / L); N.pos.addScaledVector(d, m - L); const vn = N.v.dot(d); if (vn < 0) { N.v.addScaledVector(d, -1.6 * vn); J.blesser(clamp(-vn * 0.14, 3, 16), o.p); J.fx.impact(o.p.clone().addScaledVector(d, o.r), d, '#ffd23d'); } this.casser(o, 60); }
    }
    this.vague -= dt;
    const n = J.ennemis.filter(e => e.type === 'soucoupe').length;
    if (this.vague < 0 && n === 0) {
      this.vague = rand(6, 11);
      const nb = 1 + Math.min(3, J.nbLibres()) + (Math.random() < 0.4 ? 1 : 0);
      for (let i = 0; i < nb; i++) J.ennemis.push(new Soucoupe(N.pos.clone().addScaledVector(N.avant(_i3), 230).add(v3(rand(-70, 70), rand(-50, 50), rand(-70, 70)))));
      J.ui.annonce('Soucoupes en approche'); Son.jouer('alarme', 0.8);
    }
  }
}
