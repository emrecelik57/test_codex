'use strict';
/* Les titans : un gros monstre par planète, chacun avec sa façon de se battre. On les appelle à la balise. */

/* ---------- Mutations : à partir du danger 2, un titan revient avec une surprise ---------- */
const MUTATIONS = [
  { id: 'furieux', nom: 'furieux', fem: 'furieuse', texte: 'Ce titan bouge et frappe plus vite' },
  { id: 'blinde', nom: 'blindé', fem: 'blindée', pl: 'blindés', texte: 'Ce titan encaisse beaucoup plus' },
  { id: 'geant', nom: 'géant', fem: 'géante', pl: 'géants', texte: 'Encore plus gros, et il frappe plus fort' },
  { id: 'meute', nom: 'chef de meute', fem: 'cheffe de meute', pl: 'chefs de meute', texte: 'Ce titan appelle du monde pendant le combat' },
];
function appliquerMutation(t, mut) {
  t.gros = 1; if (!mut) return; t.mut = mut.id; t.e.nom += ' ' + (/Nouille|Blizzarde|Gélatine|Sakura|Boréale|Enclume/.test(t.e.nom) ? mut.fem : mut.nom);
  if (mut.id === 'furieux') t.vif = 1.25; else if (mut.id === 'blinde') t.gros = 1.45; else if (mut.id === 'geant') { t.gros = 1.2; t.geant = 1.3; t.e.deg *= 1.25; } else t.tMeute = 9;
}
/* Le chef de meute fait tomber des renforts toutes les quinze secondes. */
function majMeute(t, dt) {
  if (t.tMeute === undefined || !JEU.vivant || (t.tMeute -= dt) > 0) return; t.tMeute = 15; if (JEU.ennemis.length > 11) return;
  ['grunt', 'kamikaze', 'drone'].forEach((x, i) => JEU.ennemis.push(new Ennemi(x, t.P, glisser(JEU.joueur.up, tangenteAuHasard(JEU.joueur.up), rand(16, 26), t.P.R), { alt: 30 + i * 6, alerte: true, camp: -8 }))); JEU.ui.annonce('Des renforts tombent du ciel');
}

/* ---------- Ondes au sol et chutes de roches, partagées par les titans ---------- */
class Ravage {
  constructor(P, c) { this.P = P; this.c = c; this.ondes = []; this.met = []; }
  onde(d, deg, portee = 34, calme) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 72), matLueur(this.c, 2.4)); m.renderOrder = 4; JEU.sc.add(m); this.ondes.push({ m, d: d.clone(), s: 3, deg, portee }); if (calme) { JEU.fx.poussiere(this.P.point(d, 0.3), this.P.def.sol, 10, 1.4); return; } JEU.fx.explosion(this.P.point(d, 0.5), 1.5, [this.c, '#ffffff', this.c]); JEU.fx.trembler(0.7); }
  roche(d, deg, r = 4) {
    const P = this.P, pt = P.point(d, 0.25), g = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 40), matLueur(this.c, 2)); g.position.copy(pt); g.quaternion.setFromUnitVectors(v3(0, 0, 1), d); g.scale.setScalar(r); g.renderOrder = 4;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1), new THREE.MeshBasicMaterial({ color: new Color(this.c).multiplyScalar(1.8) })); JEU.sc.add(g, b); this.met.push({ g, b, d: d.clone(), pt, t: 0, deg, r });
  }
  maj(dt) {
    const J = JEU, P = this.P;
    this.ondes = this.ondes.filter(o => {
      o.s += dt * 16; const R = P.sol(o.d) + 0.5, a = o.s / R; o.m.position.copy(o.d).multiplyScalar(R * Math.cos(a)).add(P.pos); o.m.quaternion.setFromUnitVectors(v3(0, 0, 1), o.d); o.m.scale.setScalar(R * Math.sin(a)); o.m.material.opacity = clamp((o.portee - o.s) / 12);
      if (!o.vu && J.mode === 'pied' && J.vivant) { const x = Math.acos(clamp(P.haut(J.joueur.pos, v3()).dot(o.d), -1, 1)) * R; if (Math.abs(x - o.s) < 1 && J.joueur.haut < 1.15) { o.vu = true; J.blesser(o.deg, P.point(o.d)); J.joueur.vr = 9; J.joueur.auSol = false; } }
      if (o.s > o.portee) { J.sc.remove(o.m); return false; } return true;
    });
    this.met = this.met.filter(o => {
      o.t += dt; const k = o.t / 1.3; o.g.material.opacity = 0.35 + 0.65 * k; o.g.scale.setScalar(o.r * (1.25 - 0.25 * k)); o.b.position.copy(o.pt).addScaledVector(o.d, 52 * (1 - k * k)); o.b.rotation.x += dt * 6; J.fx.part.emettre(o.b.position, v3(), this.c, 0.45, 2, 0.2, { f: 1.6 });
      if (k < 1) return true; J.sc.remove(o.g, o.b); J.fx.explosion(o.pt, 1.05, [this.c, '#ffffff', this.c]); const x = o.pt.distanceTo(J.cible()); if (x < o.r + 0.6) J.blesser(o.deg * (1 - x / 10), o.pt); J.murs.forEach(m => { if (m.milieu(_i3).distanceTo(o.pt) < 4.5) m.blesser(130); }); return false;
    });
  }
  retirer() { this.ondes.forEach(o => JEU.sc.remove(o.m)); this.met.forEach(o => JEU.sc.remove(o.g, o.b)); this.ondes = []; this.met = []; }
}

/* ---------- Socle commun ---------- */
class Titan {
  constructor(P, d, o, f) {
    Object.assign(this, { type: 'titan', titan: true, P, d: d.clone(), up: d.clone(), camp: -7, alerte: true, vol: true, traque: true, vu: 0, flash: 0, t: 0, te: 0, etat: 'arrive', contact: 0, alt: 46, vr: 0, vif: 1, n: 0, phase: 0 });
    this.e = { nom: f.nom, r: f.r, yc: f.yc, prime: 40, deg: f.deg * (JEU.survie ? 1 : JEU.hargne()) }; appliquerMutation(this, o.mut); this.ech = (o.ech || 1) * (this.geant || 1); this.e.r *= this.ech; this.e.yc *= this.ech;
    this.pv = this.max = f.pv * ROBUSTE * JEU.durete() * this.gros; this.pos = P.point(d, this.alt); this.cap = tangenteAuHasard(d); this.v = v3(); this.rav = new Ravage(P, f.c); this.couleurs = f.couleurs;
    this.m = f.modele(); this.m.scale.setScalar(this.ech); JEU.sc.add(this.m); this.placer();
  }
  centre(s) { return s.copy(this.pos).addScaledVector(this.up, this.e.yc); }
  distance(p) { return this.centre(_i3).distanceTo(p) - this.e.r; }
  alerter() {} arracher() {}
  placer() { this.m.position.copy(this.pos); repere(this.up, this.cap, this.m.quaternion); }
  passer(e) { this.etat = e; this.te = 0; this.n = 0; }
  bouche(x, y, z) { return v3().copy(this.pos).addScaledVector(this.cap, z * this.ech).addScaledVector(this.up, y * this.ech).addScaledVector(v3().crossVectors(this.up, this.cap), x * this.ech); }
  /* Direction et distance au sol jusqu'au joueur. */
  vers() { const c = JEU.cible(), D = v3().copy(c).sub(this.pos); D.addScaledVector(this.up, -D.dot(this.up)); const l = D.length(); return { D: D.multiplyScalar(1 / (l || 1)), l }; }
  tourner(D, k, dt) { this.cap.lerp(D, 1 - Math.exp(-k * dt)).addScaledVector(this.up, -this.cap.dot(this.up)).normalize(); }
  avancer(v, dt) { this.up.copy(this.P.haut(v3().copy(this.pos).addScaledVector(v, dt), v3())); this.d.copy(this.up); this.P.point(this.up, this.alt, this.pos); }
  cogner(r, deg, force = 17) { const J = JEU; if (this.contact > 0 || J.mode !== 'pied' || !J.vivant || this.centre(_i1).distanceTo(J.joueur.c) > r) return false; this.contact = 1; const n = v3().copy(J.joueur.c).sub(this.pos); n.addScaledVector(J.joueur.up, -n.dot(J.joueur.up)).normalize(); J.blesser(deg, this.pos); J.joueur.v.copy(n).multiplyScalar(force); J.joueur.elan = 0.6; J.joueur.vr = 11; J.joueur.auSol = false; return true; }
  base(dt) {
    this.t += dt; this.te += dt; this.contact -= dt; this.vu = Math.max(0, this.vu - dt); this.flash = Math.max(0, this.flash - dt * 6); this.m.mat.u.uFlash.value = this.flash * 0.1; const c = this.m.mat.color; if (this.brule) c.setRGB(1.3, 0.8, 0.6); else c.setRGB(1, 1, 1);
    this.rav.maj(dt); majMeute(this, dt); const ph = this.pv < this.max * 0.33 ? 2 : this.pv < this.max * 0.66 ? 1 : 0; if (ph > this.phase) { this.phase = ph; Son.jouer('rugir', 0.7); JEU.fx.trembler(0.8); JEU.butins.lacher('coeur', this.pos, 1); JEU.butins.lacher('bouclier', this.pos, 1); }
  }
  /* Chute depuis le ciel : une onde à l'impact. */
  tomber(dt) { this.vr -= 60 * dt; this.alt += this.vr * dt; if (this.alt <= 0) { this.alt = 0; this.vr = 0; this.rav.onde(this.up, this.e.deg * 0.8, 24); JEU.fx.poussiere(this.P.point(this.up, 0.3), this.P.def.sol, 24, 1.8); Son.jouer('boum'); this.passer('marche'); } this.P.point(this.up, this.alt, this.pos); }
  blesser(d) { if (this.mort) return; this.pv -= d; this.flash = 1; this.vu = 3; if (this.pv <= 0) this.mourir(); }
  mourir() {
    if (this.mort) return; this.mort = true; const J = JEU, c = this.centre(v3()), r = this.e.r; this.rav.retirer(); Son.jouer('rugir', 0.8);
    for (let i = 0; i < 6; i++) { const p = v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(r * 0.8).add(c); J.pouvoirs.retards.push({ t: i * 0.1, f: () => J.fx.explosion(p, i ? 1.4 : 3.2, ['#ffffff', ...this.couleurs.slice(0, 2)], { debris: 10, couleurs: this.couleurs }) }); }
    J.butins.lacher('cristal', c, 26); J.butins.lacher('coeur', c, 2); J.sc.remove(this.m); this.m.mat.dispose(); J.victime(this);
  }
  retirer() { this.mort = true; this.rav.retirer(); JEU.sc.remove(this.m); this.m.mat.dispose(); }
}

/* ---------- Verdane : Barbaque, le bélier à foreuse. Il charge tout droit ; un mur ou un rocher l'assomme. ---------- */
function creerBelier() {
  const g = new THREE.Group(), M = g.mat = matCartoon({ rugueux: 0.42, force: 0.9, lisere: '#ffb08a' }), a = new Atelier(), c = '#d8442f', cb = '#7d1a2c', ch = '#ff8a4a', f = '#3c3268', Z = [Math.PI / 2, 0, 0];
  g.corps = new THREE.Group(); g.add(g.corps);
  a.add(boule(2, 26), c, { p: [0, 2.7, -0.5], e: [0.98, 0.92, 1.35], bas: cb, haut: ch }); a.add(boule(1.65, 24), c, { p: [0, 3.3, 0.9], e: [1.12, 1, 0.95], bas: cb, haut: ch });
  a.add(tore(1.72, 0.26, 30, 8), f, { p: [0, 3, 0.1], r: [0.1, 0, 0], haut: '#8a7fd0' }); a.add(tore(1.62, 0.22, 30, 8), f, { p: [0, 2.75, -1.6], r: [-0.1, 0, 0], haut: '#8a7fd0' });
  for (let i = 0; i < 6; i++) a.add(cone(0.32, 1.1, 7), '#ffe2b0', { p: [0, 4.5 - i * 0.12, 0.9 - i * 0.65], r: [-0.45, 0, 0], bas: '#c98a48' });
  a.add(cyl(0.5, 0.36, 1, 16), f, { p: [0, 3, -3], r: [-Math.PI / 2, 0, 0] }); a.add(boule(0.4, 16), '#5affe0', { p: [0, 3, -3.45], lum: 2.4 }); [-1, 1].forEach(s => { a.add(cyl(0.17, 0.22, 1.1, 12), '#5a6684', { p: [s * 0.95, 4.1, -1.7], r: [-0.7, 0, 0] }); });
  g.corps.add(a.maille(M));
  const t = new Atelier(); t.add(boule(1.12, 24), c, { p: [0, 0, 0.3], e: [1, 0.95, 1.1], bas: cb, haut: ch }); t.add(boite(1.5, 0.7, 0.7, 0.28, 5), '#ffd0a8', { p: [0, -0.45, 1.1], bas: '#c98a68' });
  [-1, 1].forEach(s => { t.add(boule(0.34, 16), '#ffffff', { p: [s * 0.55, 0.35, 1.05], lum: 0.3 }); t.add(boule(0.17, 12), '#c8ff2a', { p: [s * 0.55, 0.33, 1.33], lum: 2 }); t.add(boite(0.75, 0.22, 0.35, 0.1), cb, { p: [s * 0.52, 0.68, 1.12], r: [0, 0, s * 0.45] }); t.add(tore(0.62, 0.26, 18, 9, 4.2), '#ffe2b0', { p: [s * 1.25, 0.35, 0.1], r: [0, Math.PI / 2, 0.6], bas: '#b8803f' }); t.add(cone(0.14, 0.6, 7), '#ffffff', { p: [s * 0.45, -0.75, 1.35], r: [0.3, 0, 0] }); });
  g.tete = t.maille(M); g.tete.position.set(0, 3.1, 2.1); g.corps.add(g.tete);
  const k = new Atelier(); k.add(cone(0.62, 2.2, 16), '#cfd6ea', { p: [0, 1.1, 0], bas: '#6a6f9c' }); for (let i = 0; i < 13; i++) { const u = i / 13, w = u * TAU * 2.2; k.add(boite(0.24, 0.13, 0.3, 0.04), '#ffd83d', { p: [Math.cos(w) * (0.6 - u * 0.52), 0.1 + u * 1.9, Math.sin(w) * (0.6 - u * 0.52)], r: [0, -w, 0] }); }
  g.corne = k.maille(M); g.corne.position.set(0, 0.42, 1.15); g.corne.rotation.x = 1.25; g.tete.add(g.corne);
  g.pattes = [[1, 1.3], [-1, 1.3], [1, -1.7], [-1, -1.7]].map(([s, z]) => { const p = new Atelier(); p.add(capsule(0.46, 0.9), c, { p: [0, -0.7, 0], bas: cb }); p.add(cyl(0.48, 0.6, 0.55, 14), f, { p: [0, -1.65, 0.05] }); const m = p.maille(M); m.position.set(s * 1.25, 2, z); g.corps.add(m); return m; });
  return g;
}
class Belier extends Titan {
  constructor(P, d, o = {}) { super(P, d, o, { nom: 'Barbaque', r: 2.5, yc: 2.7, deg: 26, pv: 2900, c: '#ff8a4a', couleurs: ['#d8442f', '#ff8a4a', '#3c3268', '#ffe2b0'], modele: creerBelier }); this.charges = 0; }
  touche(a, dir, L, r) {
    const e = this.ech, sonne = this.etat === 'sonne', q = rayonSphere(a, dir, L, this.bouche(0, 3, -3.4), 0.75 * e + r), t = rayonSphere(a, dir, L, this.bouche(0, 3.2, 2.6), 1.35 * e + r), c = rayonSphere(a, dir, L, this.bouche(0, 2.8, -0.3), 2.35 * e + r);
    const m = Math.min(...[q, t, c].map(x => (x < 0 ? 1e9 : x))); if (m > 1e8) return null; if (sonne) return { t: m, crit: true }; if (m === q) return { t: q, crit: true };
    /* De face, la corne dévie les balles. */
    return { t: m, crit: false, pare: m === t && dir.dot(this.cap) < -0.6 && this.etat !== 'arrive' };
  }
  maj(dt) {
    this.base(dt); const J = JEU, P = this.P, h = this.up, w = this.vif * (1 + this.phase * 0.12), { D, l } = this.vers(), v = v3(); let allure = 0;
    if (this.etat === 'arrive') this.tomber(dt);
    else if (this.etat === 'marche') {
      this.tourner(D, 3, dt); allure = l > 15 ? 6.5 : l < 9 ? -3 : 0; v.copy(this.cap).multiplyScalar(allure * w); if (this.cogner(this.e.r + 1.1, this.e.deg * 0.6)) this.te = 0;
      if (this.te > 1.5 / w && J.vivant && l < 62) { this.charges = 1 + (this.phase > 0 ? 1 : 0) + (this.phase > 1 ? 1 : 0); this.passer(this.phase && Math.random() < 0.35 ? 'saute' : 'vise'); Son.jouer('alarme', 0.6); }
    } else if (this.etat === 'vise') {
      const pret = 1 / w; if (this.te < pret * 0.75) this.tourner(D, 9, dt); this.m.corps.rotation.x = 0.14; if (Math.random() < dt * 40) J.fx.poussiere(this.bouche(rand(-1.2, 1.2), 0.2, -2), P.def.sol, 2, 1);
      if (Math.sin(this.te * 34) > 0) for (let i = 1; i < 8; i++) J.rayons.trait(P.point(glisser(h, this.cap, i * 5 - 2, P.R), 0.5), P.point(glisser(h, this.cap, i * 5 + 1.4, P.R), 0.5), '#ff3b55', 0.16, 0.05);
      if (this.te > pret) { this.passer('charge'); this.charges--; Son.jouer('rugir', 0.5); }
    } else if (this.etat === 'charge') {
      allure = 34; v.copy(this.cap).multiplyScalar(allure * w); J.fx.poussiere(this.bouche(rand(-1, 1), 0.3, -2), P.def.sol, 1, 1.5); if (this.cogner(this.e.r + 1.5, this.e.deg, 24)) J.fx.trembler(0.8);
      const nez = this.bouche(0, 2, 3); let choc = null; for (const m of [...J.murs]) if (m.milieu(_i3).distanceTo(nez) < 3.4) { m.blesser(1e9); choc = 1; }
      for (const o of J.proches) if (o.vif && o.r > 0.3 && Number.isFinite(o.pv) && _i3.copy(o.p).addScaledVector(o.d, 1.5).distanceTo(nez) < o.r + 2.2) { const gros = o.r > 1.1; J.casser(o, 1e9); if (gros) choc = 1; }
      if (choc) { this.passer('sonne'); this.charges = 0; J.fx.explosion(nez, 1.8, ['#ffe9a0', '#ff8a4a', '#ffffff']); J.fx.trembler(1); Son.jouer('boum'); if (J.temps - (this.tA || -99) > 12) { this.tA = J.temps; J.ui.annonce('Il est sonné : tire'); } }
      else if (this.te > 1.25 / w) this.passer(this.charges > 0 ? 'vise' : 'derape');
    } else if (this.etat === 'derape') { allure = 14 * Math.max(0, 1 - this.te / 0.9); v.copy(this.cap).multiplyScalar(allure); if (Math.random() < dt * 50) J.fx.poussiere(this.bouche(0, 0.3, 1.5), P.def.sol, 2, 1.4); if (this.te > 1.5) this.passer('marche'); }
    else if (this.etat === 'sonne') { if (Math.random() < dt * 22) J.fx.part.emettre(this.bouche(0, 5.2, 2), tangenteAuHasard(h).multiplyScalar(3), '#ffe23d', 0.6, 0.6, 0.05, { f: 2 }); if (this.te > 3.8) this.passer('marche'); }
    else if (this.etat === 'saute') {
      if (this.te < 0.5) { this.tourner(D, 8, dt); this.m.corps.rotation.x = 0.2; if (this.te + dt >= 0.5) { this.portee = Math.min(l, 30); } }
      else { const k = Math.min(1, (this.te - 0.5) / 0.95); this.alt = Math.sin(k * Math.PI) * 12; v.copy(this.cap).multiplyScalar(this.portee / 0.95); if (k >= 1) { this.alt = 0; this.rav.onde(h, this.e.deg * 0.9, 34); for (let i = 0; i < 3 + this.phase; i++) this.rav.roche(glisser(J.joueur.up, tangenteAuHasard(h), rand(0, 9), P.R), this.e.deg * 0.8); Son.jouer('boum'); this.passer('derape'); } }
    }
    if (this.etat !== 'arrive') this.avancer(v, dt); if (!['vise', 'saute'].includes(this.etat)) this.m.corps.rotation.x = amorti(this.m.corps.rotation.x, this.etat === 'charge' ? 0.1 : this.etat === 'sonne' ? -0.12 : 0, 8, dt);
    this.m.corps.rotation.z = this.etat === 'sonne' ? Math.sin(this.t * 7) * 0.09 : 0; this.pas = (this.pas || 0) + dt * Math.abs(allure) * 0.8; this.m.pattes.forEach((p, i) => { p.rotation.x = this.alt > 0.5 ? 0.7 : Math.sin(this.pas + (i % 3 ? Math.PI : 0)) * 0.7 * clamp(Math.abs(allure) / 6); }); this.m.corps.position.y = Math.abs(Math.sin(this.pas)) * 0.25 * clamp(Math.abs(allure) / 8); this.m.corne.rotation.y += dt * (this.etat === 'charge' ? 34 : this.etat === 'vise' ? 22 : 4); this.placer();
  }
}

/* ---------- Givrale : Blizzarde, la dragonne. Elle tourne, lâche ses bombes, pique, puis se pose. ---------- */
function creerDragonne(n) {
  const M = matCartoon({ rugueux: 0.35, lisere: '#e8faff', force: 1 }), g = new THREE.Group(), c = '#5fb8f0', cb = '#2b5fc4', ch = '#e9fbff'; g.mat = M; let a = new Atelier();
  a.add(boule(1.5, 24), c, { p: [0, 0.1, -0.1], e: [1, 0.9, 1.15], bas: cb, haut: ch }); a.add(boite(1.7, 0.8, 1.9, 0.36, 5), c, { p: [0, -0.15, 1.5], bas: cb, haut: ch }); a.add(boite(1.4, 0.3, 1.7, 0.14, 5), '#1b2f78', { p: [0, -0.62, 1.4] }); a.add(boite(1.1, 0.12, 1.4, 0.05), '#8ff4ff', { p: [0, -0.46, 1.5], lum: 1.8 });
  for (let i = 0; i < 5; i++) [-1, 1].forEach(s => a.add(cone(0.13, 0.5, 6), '#ffffff', { p: [s * 0.72, -0.62, 0.9 + i * 0.34], r: [Math.PI, 0, 0] }));
  [-1, 1].forEach(s => { a.add(boule(0.36, 16), '#ffffff', { p: [s * 0.88, 0.62, 0.7], lum: 0.3 }); a.add(boule(0.2, 12), '#ff4bd8', { p: [s * 0.98, 0.66, 0.98], lum: 2.6 }); a.add(boite(0.8, 0.2, 0.5, 0.09), '#1b2f78', { p: [s * 0.86, 0.98, 0.8], r: [0.1, 0, -s * 0.4] }); a.add(cone(0.24, 2, 8), '#dff6ff', { p: [s * 0.75, 1.35, -0.9], r: [-1, 0, -s * 0.25], bas: '#7fb8f0' }); a.add(cone(0.16, 1.1, 7), '#dff6ff', { p: [s * 1.3, 0.35, -0.7], r: [-1.2, 0, -s * 0.9] }); a.add(boule(0.12, 8), '#1b2f78', { p: [s * 0.4, 0.2, 2.42] }); });
  g.tete = a.maille(M); g.add(g.tete); a = new Atelier(); a.add(boule(1.45, 20), c, { e: [1, 0.95, 0.95], bas: '#eafcff', haut: '#3a86dc' }); a.add(tore(1.36, 0.16, 24, 8), '#dff6ff', { bas: '#8fc4f0' }); a.add(cone(0.4, 1.6, 6), '#bff2ff', { p: [0, 1.75, -0.2], r: [-0.5, 0, 0], lum: 0.7, haut: '#ffffff' });
  const geo = a.fin(); g.anneaux = Array.from({ length: n }, () => { const m = new THREE.Mesh(geo, M); m.castShadow = true; g.add(m); return m; });
  /* Deux ailes de glace sur le deuxième anneau. */
  const A = new Atelier(), s = new THREE.Shape(); s.moveTo(0, 0.7); s.quadraticCurveTo(3.2, 2.4, 7, 1.2); s.quadraticCurveTo(5.8, 0.2, 5.4, -1.3); s.quadraticCurveTo(4.2, -0.3, 3.4, -2); s.quadraticCurveTo(2.2, -0.6, 1.2, -1.7); s.quadraticCurveTo(0.8, -0.6, 0, -0.7);
  A.add(new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 8 }), '#8fe0ff', { r: [Math.PI / 2, 0, 0], bas: '#8fe0ff', haut: '#e9fbff', lum: 0.25 }); A.add(cyl(0.1, 0.22, 7, 8), '#2b5fc4', { p: [3.4, 0, 1.55], r: [0, 0.03, -Math.PI / 2] });
  const ga = A.fin(); g.ailes = [1, -1].map(k => { const o = new THREE.Group(), m = new THREE.Mesh(ga, M); if (k < 0) m.rotation.z = Math.PI; m.castShadow = true; o.add(m); o.position.set(k * 0.9, 0.5, 0); g.anneaux[1].add(o); o.k = k; return o; });
  return g;
}
class Dragonne extends Ver {
  constructor(P, d, o = {}) {
    super(P, d, { nom: 'Blizzarde', n: 12, modele: creerDragonne, mut: o.mut, teintes: { boum: ['#ffffff', '#8fe8ff', '#4a8ff0'], bris: ['#bff2ff', '#5fb8f0', '#ffffff'] } });
    this.pv = this.max = 2900 * ROBUSTE * JEU.durete() * this.gros; this.h = 48; this.etat = 'vole'; this.bombe = 1.6; this.rav = new Ravage(P, '#8fe8ff'); this.e.deg = 19 * (JEU.survie ? 1 : JEU.hargne()) * (this.geant ? 1.25 : 1); this.up.copy(d); P.point(d, this.h, this.pos); this.trace.forEach((t, i) => t.copy(this.pos).addScaledVector(this.cap, -i * 0.6)); this.suite();
  }
  suite() { super.suite(); if (this.m.ailes) { const b = this.etat === 'pose' ? 0.25 : Math.sin(this.t * (this.etat === 'pique' ? 3 : 6)) * 0.55; this.m.ailes.forEach(o => { o.rotation.z = o.k * (b + 0.15); }); } }
  maj(dt) {
    const J = JEU, P = this.P, c = J.cible(), h = P.haut(this.pos, this.up), cd = P.haut(c, v3()), loin = Math.acos(clamp(cd.dot(h), -1, 1)) * P.R, rage = (1 + (1 - this.pv / this.max) * 0.35) * this.vif, vers = v3().copy(cd).addScaledVector(h, -cd.dot(h)).normalize(), avant = this.pos.clone();
    this.t += dt; this.te += dt; this.contact -= dt; this.rav.maj(dt); majMeute(this, dt); this.vu = Math.max(0, this.vu - dt); this.flash = Math.max(0, this.flash - dt * 6); this.m.mat.u.uFlash.value = this.flash * 0.12; const col = this.m.mat.color; if (this.brule) col.setRGB(1.3, 0.75, 0.6); else col.setRGB(1, 1, 1);
    let H = this.h, vit = 0; const g = v3().crossVectors(h, vers).multiplyScalar(this.sens ||= 1);
    if (this.etat === 'vole') {
      vit = 21 * rage; H = amorti(this.h, 13 + Math.sin(this.t * 1.3) * 2.5, 1.6, dt); this.cap.lerp(g.addScaledVector(vers, clamp((loin - 24) / 9, -1, 1)).normalize(), 1 - Math.exp(-2.6 * dt)); this.bombe -= dt;
      if (this.bombe < 0 && J.vivant && J.mode === 'pied') { this.bombe = 1.15 / rage; const f = P.haut(v3().copy(c).addScaledVector(J.vitesse(), Math.random() < 0.6 ? 1.1 : 0), v3()), t = glisser(f, tangenteAuHasard(f), rand(0, 3), P.R); this.rav.roche(t, this.e.deg * 0.8, 3.6); Son.jouer('gel', 0.6); }
      if (this.te > 7 / rage && this.h < 20 && J.vivant && J.mode === 'pied') { this.piques = 2 + (this.pv < this.max * 0.5 ? 1 : 0); this.passer('arme'); Son.jouer('rugir', 0.5); }
    } else if (this.etat === 'arme') {
      vit = 10; H = amorti(this.h, 15, 3, dt); this.cap.lerp(vers, 1 - Math.exp(-6 * dt)); J.fx.part.gerbe(this.m.tete.position, 2, ['#8fe8ff', '#ffffff'], 5, 0.5, 0.8, 0.1, { f: 2 });
      if (this.te > 0.95 / rage) { this.d0 = h.clone(); this.cap.copy(vers); this.l1 = clamp(loin, 8, 40); this.lb = this.l1 * 2; this.h0 = this.h; this.passer('pique'); Son.jouer('dash', 1); }
    } else if (this.etat === 'pique') {
      const k = Math.min(1, this.te / (this.lb / (30 * rage))), dep = v3().copy(this.cap0 ||= this.cap.clone().addScaledVector(this.d0, -this.cap.dot(this.d0)).normalize()); h.copy(glisser(this.d0, dep, this.lb * k, P.R)); this.cap.copy(dep).addScaledVector(h, -dep.dot(h)).normalize(); const u = 2 * k - 1; H = 1.2 + (this.h0 - 1.2) * u * u; if (H < 4) J.fx.poussiere(P.point(h, 0.3), '#ffffff', 2, 1.4);
      if (k >= 1) { this.cap0 = null; if (--this.piques > 0) this.passer('arme'); else { this.passer('pose'); this.sens *= -1; } }
    } else {
      /* Posée : elle reprend son souffle en crachant du givre. */
      vit = 9 * rage; H = amorti(this.h, 1.3, 2.4, dt); this.cap.lerp(g.addScaledVector(vers, clamp((loin - 16) / 7, -1, 1)).normalize(), 1 - Math.exp(-3 * dt)); this.feu -= dt;
      if (this.feu < 0 && this.h < 4 && J.vivant && J.mode === 'pied') { this.feu = 1.3 / rage; const b = v3().copy(this.pos).addScaledVector(h, 0.6), d = v3().copy(c).sub(b).normalize(); for (let i = -2; i <= 2; i++) J.proj.tirer('givre', b, d.clone().applyAxisAngle(h, i * 0.16).multiplyScalar(24), { deg: this.e.deg * 0.55, vie: 2.4 }); Son.jouer('gel', J.volume(b)); }
      if (this.te > 7.5) { this.passer('vole'); this.bombe = 1; }
    }
    this.cap.addScaledVector(h, -this.cap.dot(h)).normalize(); if (vit) h.copy(glisser(h, this.cap, vit * dt, P.R)); this.h = H; P.point(h, H, this.pos); this.d.copy(h);
    const m = _i3.copy(this.pos).sub(avant); if (m.lengthSq() > 1e-5) this.avant.lerp(m.normalize(), 1 - Math.exp(-12 * dt)).normalize(); if (this.pos.distanceTo(this.trace[0]) > 0.6) { this.trace.unshift(this.pos.clone()); if (this.trace.length > 90) this.trace.pop(); }
    this.suite(); this.cache = false;
    if (this.contact < 0 && J.mode === 'pied' && J.vivant) for (const o of this.corps()) if (o.position.distanceTo(J.joueur.c) < 1.7 * o.scale.x + 0.7) { this.contact = 0.9; const n = v3().copy(J.joueur.c).sub(o.position); n.addScaledVector(J.joueur.up, -n.dot(J.joueur.up)).normalize(); J.blesser(this.e.deg, o.position); J.joueur.v.copy(n).multiplyScalar(16); J.joueur.elan = 0.6; J.joueur.vr = 10; J.joueur.auSol = false; break; }
  }
  mourir() { this.rav.retirer(); super.mourir(); }
  retirer() { this.rav.retirer(); super.retirer(); }
}

/* ---------- Sucrelin : Maxi Gélatine. Chaque morceau vaincu se coupe en deux, jusqu'aux plus petits. ---------- */
const matGelee = c => matCartoon({ rugueux: 0.12, force: 1.3, lisere: '#ffffff', transparent: true, opacite: 0.9 });
function creerGelee(c, couronne) {
  const g = new THREE.Group(), M = g.mat = matGelee(), a = new Atelier(), b = new Atelier(), clair = '#' + new Color(c).lerp(new Color('#ffffff'), 0.55).getHexString(), sombre = '#' + new Color(c).multiplyScalar(0.55).getHexString();
  /* Le noyau de bonbons est opaque : on le voit à travers. */
  [[0.5, 0.9, 0.3, '#ffd23d'], [-0.6, 1.2, -0.2, '#5affe0'], [0.1, 1.6, -0.5, '#ff4b5c'], [-0.3, 0.6, 0.5, '#8fee5a']].forEach(([x, y, z, k]) => b.add(boule(0.26, 12), k, { p: [x, y, z], lum: 0.6 })); [-1, 1].forEach(s => { b.add(boule(0.36, 18), '#ffffff', { p: [s * 0.62, 1.75, 1.42], e: [1, 1.15, 0.6], lum: 0.4 }); b.add(boule(0.19, 14), '#2a1040', { p: [s * 0.62, 1.74, 1.66], e: [1, 1.3, 0.5] }); b.add(boule(0.06, 8), '#ffffff', { p: [s * 0.62 + 0.07, 1.86, 1.76], lum: 2 }); });
  b.add(boite(1.1, 0.34, 0.2, 0.15, 5), '#5b1440', { p: [0, 1.02, 1.72] }); for (let i = 0; i < 4; i++) b.add(boite(0.18, 0.16, 0.12, 0.04), '#ffffff', { p: [-0.36 + i * 0.24, 1.12, 1.8] });
  if (couronne) { b.add(cyl(0.95, 0.8, 0.45, 20), '#ffd23d', { p: [0, 3.05, 0], bas: '#d9942a' }); for (let i = 0; i < 7; i++) { const t = i / 7 * TAU; b.add(cone(0.26, 0.75, 6), '#ffd23d', { p: [Math.cos(t) * 0.85, 3.6, Math.sin(t) * 0.85] }); b.add(boule(0.13, 8), i % 2 ? '#ff3fae' : '#5affe0', { p: [Math.cos(t) * 0.85, 4, Math.sin(t) * 0.85], lum: 1.4 }); } }
  g.mou = new THREE.Group(); const n = new THREE.Mesh(b.fin(), MAT.brillant); n.castShadow = true; a.add(boule(1.95, 32), c, { p: [0, 1.5, 0], e: [1.04, 0.86, 1.04], bas: sombre, haut: clair, lum: 0.3 }); a.add(boule(1.2, 20), c, { p: [0, 0.35, 0], e: [1.6, 0.35, 1.6], bas: sombre, haut: c }); const p = a.maille(M); p.renderOrder = 2; g.mou.add(n, p); g.add(g.mou); return g;
}
class Gelee extends Titan {
  constructor(P, d, o = {}) {
    const t = o.taille ?? 3, tout = [2200, 420, 420, 1500][t] || 420; super(P, d, { ...o, ech: [0, 0.62, 1.05, 1.9][t] }, { nom: 'Maxi Gélatine', r: 1.85, yc: 1.6, deg: [0, 11, 16, 23][t], pv: t === 3 ? tout : t === 2 ? 620 : 260, c: '#ff7ac8', couleurs: ['#ff7ac8', '#ffc6df', '#ffd23d', '#ffffff'], modele: () => creerGelee(['', '#ffb52e', '#b06bff', '#ff5fae'][t], t === 3) });
    if (o.fort) { this.gros = o.fort; this.pv = this.max *= o.fort; this.vif = o.vif; }
    this.taille = t; this.e.prime = [0, 6, 14, 30][t]; if (t < 3) { this.titanPetit = true; this.alt = 0.1; this.vr = 9; this.etat = 'vole'; this.dir = o.dir; }
    this.groupe = o.groupe || { e: { nom: this.e.nom }, l: [], reste: 0, get pv() { return this.l.reduce((a, x) => a + (x.mort ? 0 : Math.max(0, x.pv) + x.reserve), 0); } }; this.groupe.l.push(this); this.reserve = (t === 3 ? 2 * (620 + 2 * 260) : t === 2 ? 2 * 260 : 0) * JEU.durete() * this.gros; if (!this.groupe.max) this.groupe.max = this.pv + this.reserve; this.attente = rand(0.3, 1);
  }
  touche(a, dir, L, r) { const t = rayonSphere(a, dir, L, this.centre(_i1), this.e.r + r); if (t < 0) return null; const p = _i2.copy(a).addScaledVector(dir, t + this.e.r * 0.3).sub(_i1).dot(this.up); return { t, crit: p > this.e.r * 0.35 }; }
  maj(dt) {
    this.base(dt); const J = JEU, P = this.P, h = this.up, { D, l } = this.vers(), w = this.vif * [1, 1.35, 1.1, 0.95][this.taille]; let ecr = 1;
    if (this.etat === 'arrive') { this.tomber(dt); if (this.etat === 'marche') this.gelee = 1; }
    else if (this.etat === 'marche') {
      this.tourner(D, 5, dt); ecr = 1 - 0.22 * doux(0.35, 0, this.attente - this.te) + Math.sin(this.t * 5) * 0.03; if (this.te > this.attente) { this.etat = 'vole'; this.vr = [0, 12, 13, 15][this.taille]; this.alt = 0.05; this.dir = l < 60 ? D.clone().applyAxisAngle(h, rand(-0.3, 0.3)) : D.clone(); this.pas = clamp(l / 1.1, 3, [0, 13, 15, 19][this.taille]) * w; Son.jouer('ressort', J.volume(this.pos) * 0.6); }
    } else {
      this.vr -= 26 * dt; this.alt = Math.max(0, this.alt + this.vr * dt); const v = v3().copy(this.dir || D).addScaledVector(h, -(this.dir || D).dot(h)).normalize().multiplyScalar(this.pas || 9); this.avancer(v, dt); ecr = 1 + clamp(Math.abs(this.vr) / 34) * 0.28;
      if (this.alt <= 0) {
        this.vr = 0; this.passer('marche'); this.attente = rand(0.45, 0.85) / w * (this.taille === 3 ? 1.5 : 1); this.gelee = 1; J.fx.part.gerbe(P.point(h, 0.4), 10 + this.taille * 6, this.couleurs, 7 + this.taille * 2, 0.6, 0.5 * this.taille, 0.1, { dir: h, pousse: 0.6, g: 14 }); Son.jouer('plouf', J.volume(this.pos)); if (this.taille === 3) this.rav.onde(h, this.e.deg * 0.8, 26);
        if (this.taille === 3 && ++this.sauts % 3 === 0) for (let i = 0; i < 7; i++) J.proj.tirer('bonbon', this.centre(v3()).addScaledVector(h, 2), tangenteAuHasard(h).multiplyScalar(rand(6, 13)).addScaledVector(h, 15), { deg: this.e.deg * 0.7, zone: 3, vie: 4, poids: 16 });
      }
    }
    this.sauts ??= 0; this.cogner(this.e.r + 0.9, this.e.deg, 15); this.gelee = Math.max(0, (this.gelee || 0) - dt * 1.7); const s = ecr - Math.sin(this.gelee * 16) * this.gelee * 0.2, x = 1 / Math.sqrt(Math.max(0.4, s)); this.m.mou.scale.set(x, s, x); P.point(h, this.alt, this.pos); this.placer();
  }
  mourir() {
    if (this.mort) return; const J = JEU, t = this.taille, h = this.up; if (t > 1) { const a = tangenteAuHasard(h); for (const s of [1, -1]) { const dir = a.clone().multiplyScalar(s), g = new Gelee(this.P, glisser(h, dir, 1.4 * this.ech, this.P.R), { taille: t - 1, groupe: this.groupe, dir, fort: this.gros, vif: this.vif }); J.ennemis.push(g); } this.reserve = 0; }
    if (t > 1) { this.mort = true; const c = this.centre(v3()); this.rav.retirer(); J.fx.explosion(c, 1.8, this.couleurs, { debris: 16, couleurs: this.couleurs }); Son.jouer('plouf', 1); if (t === 3) { J.butins.lacher('coeur', c, 1); J.butins.lacher('bouclier', c, 1); J.ui.annonce('Elle s’est coupée en deux'); } J.butins.lacher('cristal', c, 6); J.sc.remove(this.m); this.m.mat.dispose(); J.ennemis = J.ennemis.filter(e => !e.mort); return; }
    const reste = this.groupe.l.some(x => x !== this && !x.mort); if (reste) { this.mort = true; const c = this.centre(v3()); this.rav.retirer(); J.fx.explosion(c, 1, this.couleurs, { debris: 8, couleurs: this.couleurs }); J.butins.lacher('cristal', c, 4); J.sc.remove(this.m); this.m.mat.dispose(); J.victime(this); return; }
    this.derniere = true; super.mourir();
  }
}

/* ---------- Fournaise : le Colosse. Quatre plaques le protègent ; casse-les pour ouvrir son cœur. ---------- */
function creerColosse() {
  const g = new THREE.Group(), M = g.mat = matCartoon({ rugueux: 0.6, force: 0.9, lisere: '#ffb06a' }), p = '#4a3b4a', pb = '#241c2c', ph = '#7d6474', l = '#ff7a1f'; g.corps = new THREE.Group(); g.add(g.corps);
  const bloc = (f, x, y, z, dans = g.corps) => { const a = new Atelier(); f(a); const m = a.maille(M); m.position.set(x, y, z); dans.add(m); return m; }, roc = (a, r, k, pos, e, s) => a.add(bosse(r, 2, 0.28, s, true), k, { p: pos, e, bas: pb, haut: ph });
  bloc(a => { roc(a, 1.9, p, [0, 0.4, 0], [1.35, 1.05, 0.95], 11); roc(a, 1.2, p, [0, -1.3, 0], [1.1, 0.8, 0.9], 12); [[0.9, 1.2, 1.35, 0.5], [-1, 0.9, 1.4, -0.4], [0.2, -0.9, 1.1, 0.2]].forEach(([x, y, z, r]) => a.add(boite(1.1, 0.16, 0.2, 0.06), l, { p: [x, y, z], r: [0, 0, r], lum: 1.8 })); [-1, 1].forEach(s => { roc(a, 0.95, p, [s * 2.4, 1.3, 0], [1, 0.9, 1], 14 + s); a.add(cone(0.35, 1.3, 6), l, { p: [s * 2.5, 2.4, -0.1], r: [0, 0, -s * 0.3], lum: 1.2, haut: '#ffe23d' }); }); }, 0, 4.1, 0);
  g.coeur = bloc(a => { a.add(boule(0.85, 20), '#ff5a1a', { lum: 2, haut: '#ffe23d' }); a.add(tore(1.05, 0.2, 24, 8), '#ffd23d', { lum: 0.5 }); }, 0, 4.4, 1.55);
  g.tete = bloc(a => { roc(a, 0.95, p, [0, 0.2, 0], [1.1, 0.85, 1], 21); a.add(boite(1.25, 0.24, 0.3, 0.08), '#1a1220', { p: [0, 0.3, 0.8] }); [-1, 1].forEach(s => { a.add(boite(0.38, 0.16, 0.14, 0.05), '#ffe23d', { p: [s * 0.32, 0.3, 0.93], r: [0, 0, s * 0.25], lum: 3 }); a.add(cone(0.24, 1.1, 6), '#ffe2b0', { p: [s * 0.95, 0.75, 0], r: [0, 0, -s * 0.7], bas: '#7a5a48' }); }); a.add(boite(0.8, 0.14, 0.2, 0.05), l, { p: [0, -0.2, 0.88], lum: 2 }); }, 0, 6.3, 0.35);
  g.bras = [1, -1].map(s => { const b = bloc(a => { roc(a, 0.62, p, [0, -0.9, 0], [0.9, 1.5, 0.9], 30 + s); a.add(tore(0.5, 0.12, 16, 6), l, { p: [0, -1.9, 0], r: [Math.PI / 2, 0, 0], lum: 2 }); a.add(boite(1.7, 1.5, 1.7, 0.4, 5), '#5a6684', { p: [0, -2.9, 0.1], bas: '#2c3350', haut: '#b9c5e2' }); a.add(boite(1.8, 0.3, 1.8, 0.1), '#ffb52e', { p: [0, -2.4, 0.1] }); }, s * 2.75, 5.1, 0.1); b.s = s; return b; });
  g.jambes = [1, -1].map(s => bloc(a => { roc(a, 0.75, p, [0, -0.7, 0], [0.95, 1.2, 0.95], 40 + s); a.add(boite(1.35, 0.7, 1.7, 0.25, 5), '#5a6684', { p: [0, -1.75, 0.2], bas: '#2c3350', haut: '#b9c5e2' }); }, s * 1.05, 2.1, 0, g));
  g.plaques = [0, 1, 2, 3].map(() => { const a = new Atelier(); a.add(boite(2.1, 2.5, 0.45, 0.2, 5), '#ffb52e', { bas: '#c9621f', haut: '#ffe27a' }); a.add(boite(1.5, 1.8, 0.2, 0.1, 5), '#5b2436', { p: [0, 0, 0.2] }); a.add(boule(0.32, 12), '#ff5a1a', { p: [0, 0, 0.32], lum: 2.4 }); [[-0.8, 1], [0.8, 1], [-0.8, -1], [0.8, -1]].forEach(([x, y]) => a.add(boule(0.13, 8), '#fff3d0', { p: [x, y, 0.24] })); const m = a.maille(M); g.add(m); return m; });
  return g;
}
class Colosse extends Titan {
  constructor(P, d, o = {}) { super(P, d, o, { nom: 'Le Colosse', r: 2.7, yc: 4.2, deg: 24, pv: 2800, c: '#ff7a1f', couleurs: ['#ff7a1f', '#4a3b4a', '#ffd23d', '#5a6684'], modele: creerColosse }); this.pl = this.m.plaques.map(() => 150 * JEU.durete()); this.pmax = this.pl[0]; this.rot = 0; this.angle = 0; this.maree = P.def.eau === 'lave' ? new Maree(P) : null; }
  nPl() { return this.pl.filter(x => x > 0).length; }
  posPl(i, s) { const a = this.rot + i * TAU / 4; return s.copy(this.pos).addScaledVector(this.up, 4 * this.ech).addScaledVector(this.cap, Math.cos(a) * 3.7 * this.ech).addScaledVector(v3().crossVectors(this.up, this.cap), Math.sin(a) * 3.7 * this.ech); }
  touche(a, dir, L, r) {
    let b = null; this.pl.forEach((pv, i) => { if (pv <= 0) return; const t = rayonSphere(a, dir, L, this.posPl(i, _i1), 1.45 * this.ech + r); if (t >= 0 && (!b || t < b.t)) b = { t, crit: false }; });
    const n = rayonSphere(a, dir, L, this.bouche(0, 4.4, 1.5), 1.35 * this.ech + r), c = rayonSphere(a, dir, L, this.bouche(0, 4.3, 0), 2.75 * this.ech + r), k = this.etat === 'ouvert', t = n >= 0 && (c < 0 || n < c + 1.4) ? n : c;
    if (t >= 0 && (!b || t < b.t)) b = k ? { t, crit: t === n } : { t, crit: false, pare: true }; return b;
  }
  /* Un coup près d'une plaque l'abîme ; le corps ne souffre que cœur ouvert. */
  blesser(d, point) {
    if (this.mort) return; if (this.etat !== 'ouvert' && this.nPl()) { let k = -1, s = 1e9; this.pl.forEach((pv, i) => { if (pv <= 0) return; const x = point ? this.posPl(i, _i1).distanceTo(point) : i; if (x < s) { s = x; k = i; } }); if (k < 0) return; this.pl[k] -= d; this.flash = 0.5; this.vu = 3; this.pv = Math.max(1, this.pv - d * 0.25); if (this.pl[k] <= 0) { const p = this.posPl(k, v3()); JEU.fx.explosion(p, 1.6, ['#ffe27a', '#ff7a1f', '#ffffff'], { debris: 12, couleurs: ['#ffb52e', '#5b2436', '#ffe27a'] }); Son.jouer('casse'); if (!this.nPl()) { this.passer('ouvert'); this.duree = 9; JEU.ui.annonce('Son cœur est à nu : tire'); Son.jouer('coffre'); } } return; }
    super.blesser(d);
  }
  maj(dt) {
    this.base(dt); if (this.maree) this.maree.maj(dt); const J = JEU, P = this.P, h = this.up, w = this.vif * (1 + this.phase * 0.14), { D, l } = this.vers(), v = v3(), m = this.m; let allure = 0, bras = [0, 0], pli = 0;
    if (this.etat === 'arrive') this.tomber(dt);
    else if (this.etat === 'marche') { this.tourner(D, 2.4, dt); allure = l > 13 ? 4.6 : 0; v.copy(this.cap).multiplyScalar(allure * w); if (this.te > 1.9 / w && J.vivant) { const L = ['poing', 'lance', ...(l < 34 ? ['laser'] : [])].filter(x => x !== this.dernier); this.dernier = pioche(L); this.passer(this.dernier); if (this.dernier === 'laser') { Son.jouer('visee', 1); this.angle = 0.9; this.sens = Math.random() < 0.5 ? 1 : -1; } } }
    else if (this.etat === 'poing') { this.tourner(D, 2, dt); const k = this.te % (1.15 / w) * w, i = (this.te * w / 1.15 | 0); bras[i % 2] = k < 0.75 ? -2.7 * doux(0, 0.7, k) : lerp(-2.7, 0.5, clamp((k - 0.75) / 0.12)); if (k > 0.86 && this.n <= i) { this.n++; this.rav.onde(glisser(h, this.cap, 4 * this.ech, P.R), this.e.deg * 0.9, 40); if (this.n > 1 + this.phase) this.passer('marche'); } }
    else if (this.etat === 'lance') { this.tourner(D, 5, dt); const k = this.te % (0.9 / w) * w; bras[1] = k < 0.55 ? -2.9 * doux(0, 0.5, k) : lerp(-2.9, 0.2, clamp((k - 0.55) / 0.15)); if (k > 0.6 && this.n <= (this.te * w / 0.9 | 0)) { this.n++; const b = this.bouche(-2.6, 6.5, 1.5), c = J.cible(), t = clamp(b.distanceTo(c) / 26, 0.7, 1.7); for (let i = -1; i <= 1; i++) { const d = v3().copy(c).addScaledVector(J.vitesse(), t * 0.5).sub(b).multiplyScalar(1 / t).applyAxisAngle(h, i * 0.17); J.proj.tirer('braise', b, d.addScaledVector(h, 7 * t), { deg: this.e.deg * 0.7, zone: 3.8, vie: 4, poids: 14 }); } Son.jouer('nova', 0.8); if (this.n > 2 + this.phase) this.passer('marche'); } }
    else if (this.etat === 'laser') {
      /* Deux rayons tournent au ras du sol : saute, ou mets un mur entre vous. */
      const pret = 0.9; bras = [-1.5, -1.5]; if (this.te > pret) this.angle += dt * 1.15 * w * this.sens; const o = this.bouche(0, 1.1, 0), feu = this.te > pret;
      for (const s of [0, Math.PI]) { const d = this.cap.clone().applyAxisAngle(h, this.angle + s); let bout = 27; for (const x of J.murs) { const t = x.touche(o, d, bout); if (t >= 0) { bout = t; if (feu) x.blesser(160 * dt); } } const fin = P.point(glisser(h, d, bout, P.R), 1.1); if (feu || Math.sin(this.te * 40) > 0) { J.rayons.trait(o, fin, '#ff5a1a', feu ? 0.34 : 0.05, 0.03); if (feu) J.rayons.trait(o, fin, '#fff3a8', 0.13, 0.03); } if (feu) { J.fx.part.gerbe(fin, 1, ['#ff8a2a', '#ffe23d'], 5, 0.4, 0.6, 0.05, { f: 2 }); const q = v3().copy(J.joueur.c).sub(o); q.addScaledVector(h, -q.dot(h)); const lq = q.length(), an = q.dot(d); if (J.mode === 'pied' && an > 0 && lq < bout + 0.4 && lq > 2 && Math.sqrt(Math.max(0, lq * lq - an * an)) < 0.75 && J.joueur.haut < 1.3 && this.contact < 0) { this.contact = 0.55; J.blesser(this.e.deg * 0.7, this.pos); J.joueur.vr = 9; J.joueur.auSol = false; } } }
      if (feu && Math.random() < dt * 14) Son.jouer('laser', J.volume(o) * 0.5); if (this.te > pret + 4.6) this.passer('marche');
    } else if (this.etat === 'ouvert') { pli = 1; bras = [0.5, 0.5]; if (Math.random() < dt * 20) J.fx.part.emettre(this.bouche(rand(-1, 1), 4.4, 1.8), v3().copy(h).multiplyScalar(4), pioche(['#ffe23d', '#ff7a1f']), 0.7, 0.8, 0.1, { f: 2.2 }); if (this.te > this.duree) { this.pl = this.pl.map(() => this.pmax * (1 + this.phase * 0.2)); this.passer('marche'); J.ui.annonce('Ses plaques reviennent'); Son.jouer('mur'); this.rav.onde(h, this.e.deg * 0.8, 22); } }
    if (this.etat !== 'arrive') this.avancer(v, dt); this.cogner(this.e.r + 1.2, this.e.deg * 0.6); this.rot += dt * (this.etat === 'ouvert' ? 0 : 0.9 + this.phase * 0.35); this.pas = (this.pas || 0) + dt * allure * 0.75; const q = clamp(allure / 4);
    this.genou = amorti(this.genou || 0, pli, 5, dt); m.corps.position.y = -1.1 * this.genou + Math.abs(Math.sin(this.pas)) * 0.2 * q; m.corps.rotation.set(0.22 * this.genou, 0, Math.sin(this.pas) * 0.06 * q); m.jambes.forEach((o, i) => { o.rotation.x = Math.sin(this.pas + i * Math.PI) * 0.55 * q - this.genou * 0.7; }); m.bras.forEach((o, i) => { this['b' + i] = amorti(this['b' + i] || 0, bras[i] || Math.sin(this.pas + (i ? 0 : Math.PI)) * 0.45 * q, 22, dt); o.rotation.x = this['b' + i]; o.rotation.z = -o.s * (this.etat === 'laser' ? 0.9 : 0.1); });
    m.coeur.scale.setScalar(this.etat === 'ouvert' ? 1.15 + Math.sin(this.t * 9) * 0.12 : 0.8); m.plaques.forEach((o, i) => { o.visible = this.pl[i] > 0; const a = this.rot + i * TAU / 4; o.position.set(Math.sin(a) * 3.7, 4 + Math.sin(this.t * 2 + i) * 0.2, Math.cos(a) * 3.7); o.rotation.y = a; }); this.placer();
  }
  mourir() { if (this.maree) { this.maree.retirer(); this.maree = null; } super.mourir(); }
  retirer() { if (this.maree) { this.maree.retirer(); this.maree = null; } super.retirer(); }
}

/* ---------- Qui habite où ---------- */
const TITANS = {
  verdane: { nom: 'Barbaque', sous: 'Il fonce tout droit : fais-lui percuter un mur ou un rocher', fais: (P, d, o) => new Belier(P, d, o) },
  ambrelune: { nom: 'Grande Nouille', fem: 1, sous: 'Le ver bondit, puis serpente : vise la tête', fais: (P, d, o) => new Ver(P, d, o) },
  givrale: { nom: 'Blizzarde', fem: 1, sous: 'Évite ses piqués, vide ton chargeur quand elle se pose', fais: (P, d, o) => new Dragonne(P, d, o) },
  sucrelin: { nom: 'Maxi Gélatine', fem: 1, sous: 'Chaque morceau se coupe en deux : garde des munitions', fais: (P, d, o) => new Gelee(P, d, o) },
  fournaise: { nom: 'Le Colosse', sous: 'Casse ses quatre plaques pour ouvrir son cœur', fais: (P, d, o) => new Colosse(P, d, o) },
  necroz: { nom: 'Goinfrax', sous: 'Vise sa gueule quand elle s’ouvre', fais: null },
};
const TITANS_SURVIE = ['ambrelune', 'verdane', 'sucrelin', 'givrale', 'fournaise'];
