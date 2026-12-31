'use strict';
/* Les vagues spéciales de la survie. Un sac d'épreuves et un sac de caprices, tirés sans répétition :
   vague 1 normale, puis épreuve, caprice, épreuve, boss, et on recommence. */

/* ---------- Une vague spéciale ---------- */
class Epreuve {
  constructor(S, v) { this.S = S; this.P = S.P; this.v = v; this.t = 0; this.fini = false; this.reussi = false; this.t0 = 1; }
  get vie() { return JEU.durete(); }
  /* Un endroit libre et sec, dans la zone. */
  lieu(a, b, o = JEU.joueur.up) { const P = this.P, S = this.S; for (let i = 0; i < 60; i++) { const d = glisser(o, tangenteAuHasard(o), rand(a, b), P.R); if (!P.mouille(d) && !P.bati(d, 3) && P.pente(d) < 0.7 && P.point(d).distanceTo(S.zone.pos) < S.zone.r - 6) return d; } return glisser(S.zone.d, tangenteAuHasard(S.zone.d), rand(6, 18), P.R); }
  /* Les ennemis qui restent, hors cibles spéciales. */
  reste() { return this.S.file.length + JEU.ennemis.filter(e => !e.mort && !e.fixe).length; }
  reussir(t, s) { if (this.fini) return; this.fini = this.reussi = true; if (t) JEU.ui.banniere(t, s); Son.jouer('victoire'); JEU.fx.part.gerbe(JEU.joueur.c, 40, ['#ffe23d', '#5affe0', '#ff5ae0', '#ffffff'], 13, 1.1, 0.5, 0.05, { f: 2, g: 6 }); }
  rater(t, s) { if (this.fini) return; this.fini = true; if (t) JEU.ui.banniere(t, s); Son.jouer('casse'); }
  composer(v) { return this.S.composer(v, this.budget ?? 0.65); }
  regler() {} maj() {} reperes() { return []; } texte() { return ''; } vaincu() {} retirer() {} vedette() { return null; } ou() { return null; }
}

/* ---------- Protéger un village ---------- */
class Siege extends Epreuve {
  static ok(S) { return S.P.villages.some(v => v.liste.length > 1 && v.d.distanceTo(S.zone.d) * S.P.R < 62 && v.b.filter(b => b.vif).length > 2); }
  constructor(S, v) {
    super(S, v); const P = this.P, V = this.V = P.villages.filter(v => v.liste.length > 1).sort((a, b) => a.d.distanceTo(S.zone.d) - b.d.distanceTo(S.zone.d))[0]; this.nom = `Sauve ${V.nom}`; this.sous = 'Ils viennent croquer le village'; this.budget = 0.8; this.d = V.d; this.pos = P.point(V.d); this.appat = this.pos.clone().addScaledVector(V.d, 2.4);
    this.pv = this.max = 1000 * (1 + v * 0.11); this.e = { nom: V.nom }; this.ami = true; S.zone.but = V.d.clone(); if (JEU.joueur.pos.distanceTo(this.pos) > 34) this.t0 = 7;
  }
  regler(e) { e.gourmand = Math.random() < 0.75; }
  ou() { return glisser(this.d, tangenteAuHasard(this.d), rand(23, 33), this.P.R); }
  touche(a, dir, L, r) { return this.fini ? -1 : rayonSphere(a, dir, L, this.appat, 2.9 + r); }
  souffle(p, d) { if (!this.fini && p.distanceTo(this.appat) < 7) this.blesser(d * 1.4); }
  blesser(d) { if (this.fini) return; this.pv -= d; if (JEU.temps - (this.tA || -9) > 8) { this.tA = JEU.temps; JEU.ui.annonce(`${this.V.nom} se fait croquer`); } if (this.pv <= 0) { this.appat = null; this.rater('Le village est croqué', 'Les habitants se sont mis à l’abri. Finis le travail'); } }
  maj() { if (!this.fini && !this.reste() && this.t > 3) { const M = JEU.merveilles; if (M) M.hab.l.forEach(h => { if (h.v === this.V) h.fete = 7; }); this.reussir(`${this.V.nom} est sauvé`, 'Les habitants font la fête. Un colis pour toi'); } }
  texte() { return this.fini ? '' : 'Protège le village'; }
  vedette() { return this.fini ? null : this; }
  reperes() { return this.fini ? [] : [{ id: 'village', i: 'i-maison', c: '#ffd23d', p: JEU.balise(this.pos, this.d, 7), pos: this.pos }]; }
}

/* ---------- Le Chapardeur : il file avec un sac plein ---------- */
class Voleur extends Ennemi {
  constructor(P, d, o = {}) {
    super('grunt', P, d, { alerte: true, alt: 0 }); this.libre = o.libre; this.zone = o.zone || null; this.e = { ...this.e, nom: 'Le Chapardeur', vit: 11, prime: o.libre ? 16 : 30, r: 1.15, yc: 1.05 }; this.pv = this.max = (o.libre ? 620 : 330) * JEU.durete(); this.vip = true; this.palier = 9; this.souffleT = 4; this.duree = o.duree || 40; this.tv = 0; this.m.scale.setScalar(1.15); this.alerte = true;
    const a = new Atelier(); a.add(boule(0.72, 16), '#b9813f', { p: [0, 0, 0], e: [1, 1.05, 0.9], bas: '#8a5426' }); a.add(cone(0.34, 0.5, 9), '#b9813f', { p: [0, 0.86, 0], r: [Math.PI, 0, 0] }); a.add(tore(0.2, 0.06, 12, 5), '#ffe14d', { p: [0, 0.68, 0], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 5; i++) a.add(boite(0.2, 0.2, 0.2, 0.04), ['#5affe0', '#ff5f9a', '#ffd23d'][i % 3], { p: [Math.cos(i * 1.3) * 0.2, 0.98 + (i % 2) * 0.1, Math.sin(i * 1.3) * 0.2], r: [i, i, 0], lum: 1.2 }); this.sac = a.maille(MAT.brillant); this.sac.position.set(0, 1.1, -0.95); this.m.add(this.sac);
  }
  teinter() { const c = this.m.mat.color; if (this.gel > 0) c.setRGB(0.45, 1.05, 1.7); else c.setRGB(1.9, 1.45, 0.4); }
  proie() { return JEU.cible(); }
  maj(dt) {
    this.teinter(); this.tv += dt; if (this.harpon || this.prise > 0 || this.gel > 0 || this.etourdi > 0) { this.fige(dt); return; } if (this.englue > 0) { this.englue -= dt; dt *= 0.45; }
    const J = JEU, P = this.P, h = P.haut(this.pos, this.up), D = v3().copy(J.cible()).sub(this.pos), l = D.length(), v = v3(); D.addScaledVector(h, -D.dot(h)).normalize(); this.t += dt; this.vu = 1; this.souffleT -= dt; this.change -= dt;
    /* Temps écoulé : il s'envole avec le butin. */
    if (this.tv > this.duree) { this.part = (this.part || 0) + dt; this.vr = 16 * this.part; this.alt += this.vr * dt; P.point(h, this.alt, this.pos); this.placer(); this.m.rotateY(this.t * 12); J.fx.part.emettre(this.pos.clone(), v3(), '#ffd23d', 0.5, 0.8, 0.1, { f: 2 }); if (this.alt > 45) { this.parti = true; this.mort = true; J.sc.remove(this.m); this.m.mat.dispose(); } return; }
    /* Il fuit, zigzague, puis s'arrête pour reprendre son souffle. */
    const las = this.souffleT < 0; if (this.souffleT < -1.1) this.souffleT = rand(3.2, 5); if (this.change < 0) { this.change = rand(0.7, 1.6); this.cote *= -1; if (Math.random() < 0.35 && this.alt <= 0) this.vr = 9; }
    if (l < 34) v.copy(D).negate(); else v.copy(D).multiplyScalar(0.3); v.addScaledVector(_i1.crossVectors(h, D), this.cote * 0.75); if (this.zone) { const c = v3().copy(this.zone.pos).sub(this.pos), k = c.length() / this.zone.r; if (k > 0.55) v.addScaledVector(c.normalize(), (k - 0.55) * 5); } v.addScaledVector(h, -v.dot(h)).normalize();
    this.v.addScaledVector(h, -this.v.dot(h)).lerp(v.multiplyScalar(las ? 1.2 : this.e.vit), 1 - Math.exp(-5 * dt)); const s = _i1.copy(this.pos).addScaledVector(this.v, dt).sub(P.pos).normalize(); if (P.mouille(s)) { this.v.multiplyScalar(-0.6); this.cote *= -1; } else h.copy(s); if (this.alt > 0 || this.vr > 0) { this.vr -= 24 * dt * J.pesanteur; this.alt = Math.max(0, this.alt + this.vr * dt); if (!this.alt) this.vr = 0; } P.point(h, this.alt, this.pos);
    for (const o of J.proches) if (o.vif && o.r > 0.3) { const q = _i1.copy(this.pos).sub(o.p); q.addScaledVector(h, -q.dot(h)); const k = q.length(), m = o.r + 0.8; if (k < m && k > 0.01) this.pos.addScaledVector(q, (m - k) / k); } if (this.alt < 1.5) for (const b of J.batis) b.gener(this, dt); this.up.copy(P.haut(this.pos, _i1));
    this.cap.lerp(this.v.lengthSq() > 2 ? _i2.copy(this.v).normalize() : D, 1 - Math.exp(-9 * dt)).addScaledVector(this.up, -this.cap.dot(this.up)).normalize(); this.placer(); if (las) this.m.scale.set(1.15, 1.15 + Math.sin(this.t * 14) * 0.07, 1.15); else this.m.scale.setScalar(1.15); this.sac.rotation.z = Math.sin(this.t * 11) * 0.2; this.animer(dt); if (Math.random() < dt * 9) J.fx.part.emettre(this.centre(v3()), v3(), '#ffe14d', 0.6, 0.5, 0.05, { f: 2.2 });
  }
  blesser(d) { if (this.mort) return; this.pv -= d; this.flash = 1; const n = Math.ceil(9 * clamp(this.pv / this.max)); if (n < this.palier && this.pv > 0) { this.palier = n; JEU.butins.lacher('cristal', this.centre(v3()), 2); } if (this.pv <= 0) this.mourir(true); }
}
class Chasse extends Epreuve {
  constructor(S, v) { super(S, v); this.nom = 'Attrape le Chapardeur'; this.sous = 'Il s’enfuit avec un sac plein'; this.budget = 0.62; this.o = new Voleur(this.P, this.lieu(15, 22), { zone: S.zone, duree: 42 }); JEU.ennemis.push(this.o); this.o.fixe = true; }
  maj() { const o = this.o; if (this.fini || !o.mort) return; if (o.parti) this.rater('Le Chapardeur a filé', 'Finis les autres'); else { const c = o.centre(v3()); JEU.butins.lacher('coeur', c, 2); JEU.butins.lacher('bouclier', c, 2); this.reussir('Chapardeur attrapé', 'Son sac était plein. Un colis arrive'); } }
  vedette() { return this.o.mort ? null : this.o; }
  texte() { return this.fini ? '' : `Il file dans ${Math.max(0, Math.ceil(this.o.duree - this.o.tv))} s`; }
  reperes() { const o = this.o; return o.mort ? [] : [{ id: 'vol', i: 'i-gemme', c: '#ffd23d', p: JEU.balise(o.pos, o.up, 3.4), pos: o.pos }]; }
}

/* ---------- Trois relais à activer, puis le satellite nettoie la planète ---------- */
class Signal extends Epreuve {
  constructor(S, v) {
    super(S, v); this.nom = 'Réveille le satellite'; this.sous = 'Reste dans les cercles : ils te protègent'; this.budget = 0.52; this.n = 0; this.ts = 7; const P = this.P; let o = JEU.joueur.up; const a = new Atelier(); a.add(cyl(0.5, 0.8, 0.5, 10), '#33407a', { p: [0, 0.25, 0] }); a.add(cyl(0.12, 0.16, 2.4, 8), '#dfe6f5', { p: [0, 1.6, 0] }); a.add(new THREE.SphereGeometry(0.95, 18, 8, 0, TAU, 0, 1.25), '#ffffff', { p: [0, 2.5, -0.2], r: [-2.3, 0, 0], bas: '#9fb4e6' }); a.add(new THREE.SphereGeometry(0.9, 18, 8, 0, TAU, 0, 1.25).scale(-1, 1, 1), '#6f86d6', { p: [0, 2.5, -0.2], r: [-2.3, 0, 0] }); a.add(cyl(0.04, 0.04, 0.9, 6), '#ff5f7f', { p: [0, 3, 0.35], r: [0.85, 0, 0] }); a.add(boule(0.14, 10), '#ff5f7f', { p: [0, 3.3, 0.68], lum: 2.4 }); this.geo = a.fin();
    this.l = [0, 1, 2].map(i => { let d; for (let k = 0; k < 14; k++) { d = this.lieu(14, 26, o); if (!this.l0 || this.l0.every(x => x.distanceTo(d) * P.R > 15)) break; } o = d; (this.l0 ??= []).push(d); const g = new THREE.Group(), m = new THREE.Mesh(this.geo, MAT.brillant), z = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 1.3, 40, 1, true).translate(0, 0.5, 0), matLueur('#5affe0', 0.5)), f = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 60, 10, 1, true).translate(0, 32, 0), matLueur('#5affe0', 0.5)); m.castShadow = true; m.scale.setScalar(1.3); f.visible = false; z.renderOrder = 3; g.add(m, z, f); g.position.copy(P.point(d)); repere(d, tangenteAuHasard(d), g.quaternion); JEU.sc.add(g); return { d, g, z, f, m, pos: g.position.clone(), k: 0, on: false }; });
  }
  maj(dt) {
    const J = JEU, j = J.joueur; if (this.tir !== undefined) { this.frappe(dt); return; } if (this.fini) return;
    this.abri = false; for (const o of this.l) { if (o.on) { o.m.rotation.y += dt * 1.5; continue; } const la = J.vivant && j.haut < 9 && o.pos.distanceTo(j.pos) < 5.2; if (la) this.abri = true; o.z.material.opacity = la ? 0.8 + Math.sin(J.temps * 9) * 0.2 : 0.42; o.z.scale.y = 1 + o.k * 2.4; if (!la && this.t < 45) continue; const av = Math.floor(o.k * 4); /* Au bout d'un moment, les relais se chargent tout seuls. */ o.k += la ? dt / 3.6 : dt / 14; if (Math.floor(o.k * 4) !== av) Son.jouer('vide', 0.7); if (o.k >= 1) { o.on = true; this.n++; o.z.visible = false; o.f.visible = true; Son.jouer('phare'); J.fx.onde(o.pos.clone().addScaledVector(o.d, 0.4), o.d, 9, '#5affe0', 0.7); if (this.n < 3) J.ui.annonce(`Relais ${this.n} sur 3 allumé`); } }
    /* Tant que les relais ne sont pas prêts, quelques traînards continuent d'arriver. */
    this.ts -= dt; if (this.n < 3 && !this.S.file.length && this.ts < 0 && this.reste() < 3) { this.ts = 7; this.S.file.push('grunt', 'kamikaze'); } if (this.n >= 3) { this.tir = 0; this.abri = true; this.S.file = []; J.ui.banniere('Le satellite tire', 'Mets-toi à l’aise'); Son.jouer('alarme'); }
  }
  frappe(dt) {
    const J = JEU, av = this.tir; this.tir += dt; const l = J.ennemis.filter(e => !e.mort); if (this.tir > 0.9 && Math.floor(av / 0.16) !== Math.floor(this.tir / 0.16) && l.length) { const e = l[0], c = e.centre(v3()), h = this.P.haut(c, v3()); J.rayons.trait(c.clone().addScaledVector(h, 70), c, '#5affe0', 0.7, 0.4); J.rayons.trait(c.clone().addScaledVector(h, 70), c, '#ffffff', 0.3, 0.4); J.fx.explosion(c, 1.3, ['#5affe0', '#ffffff', '#59d8ff']); J.fx.trembler(0.3); J.frapper({ type: 'ennemi', o: e }, e.max * 1.2, c, false, 'satellite'); }
    if (!l.length && this.tir > 1.2 || this.tir > 9) this.reussir('Zone nettoyée', 'Le satellite se rendort. Un colis arrive');
  }
  texte() { return this.fini ? '' : this.tir !== undefined ? 'Le satellite tire' : `Tiens-toi près des relais (${this.n}/3)`; }
  reperes() { return this.fini ? [] : this.l.map((o, i) => o.on ? null : { id: 'rel' + i, i: 'i-balise', c: '#5affe0', p: JEU.balise(o.pos, o.d, 5.5), pos: o.pos }).filter(Boolean); }
  retirer() { this.l.forEach(o => { JEU.sc.remove(o.g); [o.z, o.f].forEach(m => { m.geometry.dispose(); m.material.dispose(); }); }); this.geo.dispose(); }
}

/* ---------- Une soucoupe largue les ennemis : il faut la descendre ---------- */
class SoucoupeMere {
  constructor(P, d, o = {}) {
    Object.assign(this, { type: 'mere', titan: true, titanPetit: true, vip: true, P, up: d.clone(), alerte: true, traque: true, flash: 0, t: 0, h: 60, tl: 3, tt: 4, vu: 1 }); this.e = { nom: 'La Soucoupe', r: 3.6, yc: 0, prime: 34, deg: 12 }; this.pv = this.max = (o.pv || 620) * JEU.durete(); this.pos = P.point(d, this.h); this.v = v3(); this.larguer = o.larguer || (() => null);
    this.m = modeleEnnemi('soucoupe'); this.m.scale.setScalar(1.9); JEU.sc.add(this.m); this.rai = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 4.2, 1, 30, 1, true).translate(0, -0.5, 0), matLueur('#b8ff5a', 0.34)); this.rai.renderOrder = 3; JEU.sc.add(this.rai);
  }
  centre(s) { return s.copy(this.pos); }
  touche(a, dir, L, r) { const t = rayonSphere(a, dir, L, this.pos, 3.5 + r); return t < 0 ? null : { t, crit: _i2.copy(a).addScaledVector(dir, t + 2).sub(this.pos).dot(this.up) > 1 }; }
  maj(dt) {
    const J = JEU, P = this.P; this.t += dt; this.flash = Math.max(0, this.flash - dt * 6); this.m.mat.u.uFlash.value = this.flash * 0.4; const h = this.up, c = J.cible(), D = v3().copy(c).sub(this.pos); D.addScaledVector(h, -D.dot(h)); const l = D.length(); D.multiplyScalar(1 / (l || 1)); this.h = amorti(this.h, 13 + Math.sin(this.t * 1.1) * 1.4, 1.6, dt); const cote = v3().crossVectors(h, D); this.v.lerp(D.multiplyScalar(clamp((l - 15) / 6, -0.7, 1)).addScaledVector(cote, 0.7).multiplyScalar(6.5), 1 - Math.exp(-1.6 * dt)); h.addScaledVector(this.v, dt / P.R).normalize(); P.point(h, this.h, this.pos);
    this.m.position.copy(this.pos); this.m.quaternion.setFromUnitVectors(_Y, h); this.m.rotateY(this.t * 0.9); this.m.rotateX(Math.sin(this.t * 1.7) * 0.08); this.rai.position.copy(this.pos).addScaledVector(h, -1.2); this.rai.quaternion.copy(new Quat().setFromUnitVectors(_Y, h)); this.rai.scale.set(1, Math.max(1, this.h - 1.2), 1); this.rai.material.opacity = 0.75 + Math.sin(this.t * 7) * 0.2; if (this.h > 20) return;
    this.tl -= dt; if (this.tl < 0) { this.tl = 2.3; const t = this.larguer(); if (t) { const e = new Ennemi(t, P, h.clone(), { alerte: true, alt: this.h - 3 }); e.traque = true; e.vr = -2; J.ennemis.push(e); Son.jouer('ressort', J.volume(this.pos)); } }
    this.tt -= dt; if (this.tt < 0) { this.tt = 2.6; const p = this.pos.clone().addScaledVector(h, -1.4), d = v3().copy(c).sub(p).normalize(); for (let i = -1; i < 2; i++) J.proj.tirer('bave', p, d.clone().addScaledVector(cote, i * 0.13).normalize().multiplyScalar(30), { deg: this.e.deg * J.hargne(), vie: 3 }); Son.jouer('ennemi', J.volume(p)); }
    /* Sous le faisceau, on décolle. */
    const j = J.joueur; if (J.mode === 'pied' && J.vivant && !j.monture && this.up.distanceTo(j.up) * P.R < 3.4 && j.haut < this.h - 4) { j.vr = Math.max(j.vr, 5.5); j.auSol = false; }
  }
  blesser(d) { if (this.mort) return; this.pv -= d; this.flash = 1; if (this.pv <= 0) this.mourir(); }
  mourir() {
    this.mort = true; const J = JEU, P = this.P, p = this.pos.clone(), h = this.up.clone(), b = P.point(h, 0.5); this.retirer(); J.fx.explosion(p, 2, ['#b8ff5a', '#ffffff', '#59d8ff'], { debris: 12, couleurs: ['#8a5cff', '#dfe6f5', '#b8ff5a'] }); J.butins.lacher('cristal', p, 14); J.butins.lacher('coeur', p, 2);
    J.pouvoirs.retards.push({ t: 0.55, f: () => { J.fx.explosion(b, 2.6, ['#ffd23d', '#ff7a2f', '#ffffff'], { debris: 18, couleurs: ['#8a5cff', '#dfe6f5', '#ff5ae0'] }); J.fx.onde(b, h, 15, '#b8ff5a', 0.7); J.fx.trembler(0.8); J.degatsZone(b, 13, 150 * J.durete(), false, 'epave'); } }); J.victime(this);
  }
  retirer() { this.mort = true; JEU.sc.remove(this.m, this.rai); this.rai.geometry.dispose(); this.rai.material.dispose(); this.m.mat.dispose(); }
}
class Invasion extends Epreuve {
  constructor(S, v) { super(S, v); this.nom = 'Abats la soucoupe'; this.sous = 'Elle largue des renforts sans arrêt'; this.budget = 0.7; }
  composer(v) { this.stock = super.composer(v).filter(t => typeof t === 'string'); this.o = new SoucoupeMere(this.P, this.lieu(16, 24), { larguer: () => JEU.ennemis.filter(e => !e.mort).length < 9 ? this.stock.shift() : null }); JEU.ennemis.push(this.o); return []; }
  maj() { if (!this.fini && this.o.mort) { this.stock = []; this.reussir('Soucoupe abattue', 'Elle entraîne les autres dans sa chute'); } }
  texte() { return this.fini ? '' : 'Tire sur la soucoupe'; }
  reperes() { const o = this.o; return !o || o.mort ? [] : [{ id: 'souc', i: 'i-soucoupe', c: '#b8ff5a', p: JEU.balise(o.pos, o.up, 4), pos: o.pos }]; }
}

/* ---------- Des œufs à casser avant l'éclosion ---------- */
class Oeuf {
  constructor(P, d, duree, naitre) {
    Object.assign(this, { type: 'oeuf', fixe: true, P, up: d.clone(), alerte: false, t: 0, duree, naitre, flash: 0, vu: 0, k: 0.01 }); this.e = { nom: 'Œuf', r: 1.25, yc: 1.3, prime: 4, deg: 0 }; this.pv = this.max = 120 * JEU.durete(); this.pos = P.point(d, -0.1);
    const g = Oeuf.geo ??= (() => { const a = new Atelier(); a.add(tourne([[0, 0], [0.75, 0.1], [1.12, 0.75], [1.05, 1.5], [0.66, 2.25], [0, 2.6]], 22), '#c98fff', { bas: '#6a2cc0', haut: '#ffd0ff' }); for (let i = 0; i < 11; i++) { const u = i * 2.4, y = 0.45 + (i % 5) * 0.4, r = [0.98, 1.12, 1.06, 0.86, 0.6][i % 5]; a.add(boule(0.16 + (i % 3) * 0.05, 10), '#5affc0', { p: [Math.cos(u) * r, y, Math.sin(u) * r], e: [1, 1, 1], lum: 1.3 }); } for (let i = 0; i < 9; i++) { const u = i / 9 * TAU; a.add(capsule(0.16, 1.1, 6), '#4a2a5e', { p: [Math.cos(u) * 1.1, 0.18, Math.sin(u) * 1.1], r: [Math.PI / 2, 0, -u + 0.5] }); } return a.fin(); })();
    this.mat = matCartoon({ rugueux: 0.35, force: 0.6, lisere: '#d99bff' }); this.m = new THREE.Mesh(g, this.mat); this.m.castShadow = true; JEU.sc.add(this.m); this.placer();
  }
  placer() { this.m.position.copy(this.pos); repere(this.up, tangenteFixe(this.up), this.m.quaternion); const u = this.t / this.duree, a = u > 0.6 ? (u - 0.6) * 0.5 : 0.02; this.m.rotateZ(Math.sin(this.t * (6 + u * 18)) * a); const s = this.k * (0.95 + u * 0.3); this.m.scale.set(s, s * (1 + Math.sin(this.t * 5) * 0.03), s); this.mat.u.uFlash.value = this.flash * 0.5 + (u > 0.75 ? (Math.sin(this.t * 14) + 1) * 0.16 : 0); }
  centre(s) { return s.copy(this.pos).addScaledVector(this.up, 1.3); }
  touche(a, dir, L, r) { const t = rayonSphere(a, dir, L, this.centre(_i1), 1.3 + r); return t < 0 ? null : { t, crit: false }; }
  alerter() {}
  maj(dt) { this.t += dt; this.k = amorti(this.k, 1, 6, dt); this.flash = Math.max(0, this.flash - dt * 6); this.placer(); if (this.t < this.duree) return; this.eclos = true; this.briser(); this.naitre(this); }
  blesser(d) { if (this.mort) return; this.pv -= d; this.flash = 1; if (this.pv <= 0) { this.briser(); JEU.butins.lacher('cristal', this.centre(v3()), 4); JEU.victime(this); } }
  briser() { const c = this.centre(v3()); JEU.fx.explosion(c, 0.9, ['#5affc0', '#c98fff', '#ffffff'], { debris: 12, couleurs: ['#c98fff', '#ffd0ff', '#5affc0'] }); Son.jouer('casse', JEU.volume(c)); this.retirer(); }
  retirer() { this.mort = true; JEU.sc.remove(this.m); this.mat.dispose(); }
}
class Couvee extends Epreuve {
  constructor(S, v) {
    super(S, v); this.nom = 'Casse les œufs'; this.sous = 'Avant qu’ils n’éclosent'; this.budget = 0.55; this.casses = 0; let o = JEU.joueur.up; const n = this.n = v < 8 ? 4 : 5;
    this.l = Array.from({ length: n }, (_, i) => { const d = this.lieu(i ? 9 : 11, i ? 17 : 18, o); if (i % 2) o = d; const e = new Oeuf(this.P, d, 24 + i * 3.5, x => { for (const t of v > 7 ? ['costaud'] : ['grunt', 'kamikaze']) { const b = new Ennemi(t, this.P, x.up.clone(), { alerte: true, alt: 0.1 }); b.vr = 8; b.traque = true; JEU.ennemis.push(b); } JEU.ui.annonce('Un œuf a éclos'); }); JEU.ennemis.push(e); return e; });
  }
  maj() { if (this.fini) return; this.casses = this.l.filter(e => e.mort && !e.eclos).length; if (this.l.every(e => e.mort)) { if (this.casses >= this.n - 1) this.reussir('Plus un œuf', this.casses === this.n ? 'Tous cassés à temps. Un colis arrive' : 'Presque tous cassés à temps. Un colis arrive'); else this.rater('Ça a éclos', `${this.casses} œufs cassés sur ${this.n}`); } }
  texte() { return this.fini ? '' : `Casse les œufs (${this.casses}/${this.n})`; }
  reperes() { return this.l.map((e, i) => e.mort ? null : { id: 'oeuf' + i, i: 'i-oeuf', c: e.t / e.duree > 0.7 ? '#ff5f7f' : '#d9a0ff', p: JEU.balise(e.pos, e.up, 3.8), pos: e.pos }).filter(Boolean); }
}

/* ---------- Les caprices : la même bagarre, avec une règle qui change ---------- */
class Caprice extends Epreuve { constructor(S, v) { super(S, v); this.budget = 0.95; this.libre = true; } }
/* Des météores tombent là où un rond s'allume. Ils font bien plus mal aux Grignoteurs. */
class Meteores extends Caprice {
  constructor(S, v) { super(S, v); this.nom = 'Pluie de météores'; this.sous = 'Attire-les dans les ronds rouges'; this.tm = 2; this.l = []; }
  maj(dt) {
    const J = JEU, P = this.P; this.tm -= dt; if (this.tm < 0 && this.reste() > 0) { this.tm = 1.05; const l = J.ennemis.filter(e => !e.mort && e.pos.distanceTo(J.joueur.pos) < 45), d = l.length && Math.random() < 0.6 ? glisser(P.haut(pioche(l).pos, v3()), tangenteAuHasard(J.joueur.up), rand(0, 2), P.R) : this.lieu(5, 17), m = new THREE.Mesh(new THREE.CircleGeometry(4.6, 40).rotateX(-Math.PI / 2), matLueur('#ff4a3a', 0.55)); m.renderOrder = 3; m.position.copy(P.point(d, 0.35)); m.quaternion.setFromUnitVectors(_Y, d); J.sc.add(m); this.l.push({ d, m, t: 0, p: P.point(d, 0.4) }); }
    this.l = this.l.filter(o => {
      o.t += dt; const k = clamp(o.t / 1.35); o.m.scale.setScalar(0.3 + 0.7 * k); o.m.material.opacity = 0.5 + 0.4 * Math.sin(o.t * 22) * k; if (o.t > 0.75 && !o.c) { o.c = true; o.dep = o.p.clone().addScaledVector(o.d, 40).addScaledVector(tangenteAuHasard(o.d), 12); } if (o.c) { const q = _i1.lerpVectors(o.dep, o.p, clamp((o.t - 0.75) / 0.6)); for (let i = 0; i < 3; i++) J.fx.part.emettre(q.clone().add(_i2.set(rand(-0.5, 0.5), rand(-0.5, 0.5), rand(-0.5, 0.5))), v3(), pioche(['#ffd23d', '#ff7a2f', '#ffffff']), 0.4, 1.6, 0.2, { f: 2.4 }); }
      if (o.t < 1.35) return true; J.sc.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); J.fx.explosion(o.p, 1.5, ['#ffd23d', '#ff7a2f', '#ff4a3a'], { debris: 8, couleurs: ['#4a3b48', '#ff7a2f'] }); J.degatsZone(o.p, 5.6, 95 * J.durete(), false, 'meteore'); const x = J.joueur.c.distanceTo(o.p); if (x < 4.8 && J.mode === 'pied') J.blesser(17 * (1 - x / 9), o.p); return false;
    });
  }
  retirer() { this.l.forEach(o => { JEU.sc.remove(o.m); o.m.geometry.dispose(); o.m.material.dispose(); }); }
}
class Plume extends Caprice { constructor(S, v) { super(S, v); this.nom = 'Gravité plume'; this.sous = 'Tout le monde flotte, saute très haut'; this.budget = 1; } maj(dt) { JEU.pesanteur = amorti(JEU.pesanteur, 0.32, 3, dt); } retirer() { JEU.pesanteur = 1; } }
class Nuit extends Caprice { constructor(S, v) { super(S, v); this.nom = 'Nuit noire'; this.sous = 'Guette leurs yeux dans le noir'; this.budget = 0.72; JEU.nuit = 1; } maj(dt) { const J = JEU; J.nuit = 1; for (const e of J.ennemis) if (!e.mort && Math.random() < dt * 5) J.fx.part.emettre(e.centre(v3()).addScaledVector(e.up, e.e.r * 0.5), v3(), '#d4ff3a', 0.35, 0.7, 0.2, { f: 1.8 }); } retirer() { JEU.nuit = 0; } }
class Minis extends Caprice { constructor(S, v) { super(S, v); this.nom = 'Marée de minis'; this.sous = 'Tout petits, mais très nombreux'; } composer(v) { const l = this.S.composer(v, 0.8).map(t => typeof t === 'string' ? (t === 'costaud' ? 'grunt' : t) : t); return [...l, ...l, ...l.slice(0, l.length >> 1)].map(t => typeof t === 'string' ? (Math.random() < 0.5 ? t : pioche(['grunt', 'kamikaze'])) : 'grunt'); } gab() { return { ech: 0.56, pv: 0.34, vit: 1.15, deg: 0.4 }; } }
class Geants extends Caprice { constructor(S, v) { super(S, v); this.nom = 'Les gros bras'; this.sous = 'Peu nombreux, mais énormes'; } composer(v) { const n = 2 + Math.floor(v / 5), l = v > 6 ? ['grunt', 'costaud', 'bouclier', 'grunt'] : ['grunt', 'grunt', 'bouclier']; return Array.from({ length: n }, (_, i) => l[i % l.length]); } gab(t) { return { ech: 2.3, pv: t === 'costaud' ? 2 : 4.2, vit: 0.72, deg: 1.35 }; } }
class Ballons extends Caprice { constructor(S, v) { super(S, v); this.nom = 'Lâcher de ballons'; this.sous = 'Crève-les, la chute fera le reste'; } composer(v) { return this.S.composer(v, 0.95).map(t => t === 'drone' ? 'grunt' : t); } regler(e) { if (!e.champion && !e.vol) e.gonfler(); } }

const SACS = { epreuve: [Siege, Chasse, Signal, Invasion, Couvee], caprice: [Meteores, Ballons, Minis, Plume, Geants, Nuit] };
/* Tire la prochaine vague spéciale, sans jamais redonner la même avant d'avoir vidé le sac. */
function tirerEpreuve(S, v) {
  const r = v % 5; if (v < 2 || r === 0) return null; const q = r === 2 || r === 4 ? 'epreuve' : 'caprice', sac = S.sacs[q]; if (!sac.length) { sac.push(...[...SACS[q]].sort(() => Math.random() - 0.5)); if (sac[0] === S.derniere) sac.push(sac.shift()); }
  /* La première épreuve d'une partie présente le village voisin. */
  if (v === 2) { const k = sac.indexOf(Siege); if (k > 0) sac.unshift(...sac.splice(k, 1)); } if (v === 3) { const k = sac.findIndex(C => C === Geants || C === Nuit); if (k === 0) sac.push(sac.shift()); } const i = sac.findIndex(C => !C.ok || C.ok(S)); if (i < 0) return null; const C = sac.splice(i, 1)[0]; S.derniere = C; return new C(S, v);
}
