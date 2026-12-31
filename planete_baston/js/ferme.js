'use strict';
/* Le mode farming : gisements, camps qui reviennent, contrats à la suite, titan à la balise, extracteurs et danger qui monte. */

const CONTRATS_PAR_TITAN = 3, DANGER_MAX = 20;
/* Le premier tour de chaque planète suit un ordre choisi ; ensuite, les contrats sont tirés au sort. */
const PREMIERS = { verdane: ['recolte', 'voleur', 'elite'], ambrelune: ['chasse', 'largage', 'soucoupe'], givrale: ['phares', 'recolte', 'oeufs'], sucrelin: ['gateau', 'voleur', 'foreuses'], fournaise: ['champions', 'recolte', 'defense'], necroz: ['oeufs', 'defense', 'soucoupe'] };
const SPECIAUX = { givrale: 'phares', sucrelin: 'gateau', fournaise: 'champions' };
/* Chaque planète a un monstre et un maître. Ils se relaient à la balise, et on peut choisir dans la pause. */
const auMaitre = id => { const E = JEU.champs[id]; return id === 'necroz' && !E.titans ? false : E.maitre ?? E.titans % 2 === 1; };
const ficheTitan = (id, m = auMaitre(id)) => TITANS[(m ? 'm_' : '') + id];
/* Au milieu d'une phrase, « Le Colosse » perd sa majuscule. */
const leTitan = (id, m) => ficheTitan(id, m).nom.replace(/^(Le|Ton) /, x => x.toLowerCase());
const accorder = (T, mot) => (T.pl ? 'sont ' : 'est ') + mot + (T.fem ? 'e' : '') + (T.pl ? 's' : '');
const champVierge = id => ({ danger: 1, max: 1, serie: id === 'necroz' ? CONTRATS_PAR_TITAN : 0, tour: 0, contrat: null, titans: 0, ext: 0, extT: 0 });

/* ---------- Extracteurs : ils produisent même quand le jeu est fermé ---------- */
const Extracteurs = {
  max: 8, plafond: n => 90 * n, cout: n => ({ g: 50 + 60 * n, mats: 40 + 20 * n, min: 15 + 25 * n }),
  /* Un minerai toutes les vingt secondes et par niveau. */
  stock(id) { const E = JEU.champs[id]; return E.ext ? clamp(Math.floor((Date.now() - E.extT) / 20000 * E.ext), 0, this.plafond(E.ext)) : 0; },
  ramasser(id) { const E = JEU.champs[id], n = this.stock(id); if (!n) return 0; E.extT = Date.now(); JEU.gagnerMin(id, n); return n; },
  payable(id) { const c = this.cout(JEU.champs[id].ext); return JEU.gemmes >= c.g && JEU.mats >= c.mats && JEU.min[id] >= c.min; },
  construire(id) { const E = JEU.champs[id], c = this.cout(E.ext); if (E.ext >= this.max || !this.payable(id)) return false; this.ramasser(id); JEU.gemmes -= c.g; JEU.mats -= c.mats; JEU.min[id] -= c.min; E.ext++; E.extT = Date.now(); JEU.sauver(); return true; },
};

function creerBalise() {
  const g = new THREE.Group(), a = new Atelier(); a.add(cyl(1.7, 2.1, 0.4, 8), '#3c50a0', { p: [0, 0.2, 0], haut: '#6f8bea' }); a.add(cyl(1.2, 1.4, 0.3, 8), '#f4f7ff', { p: [0, 0.5, 0] }); a.add(cyl(0.42, 0.62, 2.4, 8), '#3c50a0', { p: [0, 1.8, 0], haut: '#6f8bea' }); a.add(tore(0.75, 0.14, 24, 8), '#ffb52e', { p: [0, 3.05, 0], r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 3; i++) { const m = new Mat4().makeRotationY(i / 3 * TAU); a.add(boite(0.22, 1.7, 0.3, 0.08), '#ffb52e', { p: [0, 3.7, 0.85], r: [0.32, 0, 0], m, bas: '#e07a1f' }); a.add(boite(0.36, 0.7, 0.3, 0.08), '#24346e', { p: [0, 0.85, 1.35], m }); }
  g.add(a.maille(MAT.brillant)); g.voyants = [0, 1, 2].map(i => { const t = i / 3 * TAU + Math.PI / 3, b = new Atelier(), c = new Atelier(), p = [Math.sin(t) * 1.45, 0.6, Math.cos(t) * 1.45]; b.add(boule(0.24, 14), '#ffe23d', { p, lum: 2.4 }); c.add(boule(0.22, 14), '#1a2550', { p }); const on = b.maille(MAT.brillant), off = c.maille(MAT.brillant); g.add(on, off); return { on, off }; });
  const n = new Atelier(); n.add(new THREE.OctahedronGeometry(0.62), '#ff3fae', { e: [0.8, 1.3, 0.8], lum: 1.8, haut: '#ffb0e4' }); g.noyau = n.maille(MAT.brillant); g.noyau.position.y = 4.1; g.add(g.noyau);
  g.rayon = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 70, 14, 1, true).translate(0, 39, 0), matLueur('#ff3fae', 0.8)); g.rayon.renderOrder = 3; g.add(g.rayon); return g;
}
function creerExtracteur(m) {
  const g = new THREE.Group(), a = new Atelier(); a.add(cyl(1.5, 1.8, 0.36, 10), '#24346e', { p: [0, 0.18, 0], haut: '#4a64b8' }); for (let i = 0; i < 4; i++) { const k = new Mat4().makeRotationY(i / 4 * TAU + 0.4); a.add(boite(0.24, 2.5, 0.26, 0.07), '#ffb52e', { p: [0, 1.45, 1.05], r: [-0.3, 0, 0], m: k, bas: '#e07a1f' }); }
  a.add(cyl(0.72, 0.85, 0.7, 14), '#f4f7ff', { p: [0, 2.75, 0], bas: '#a9bbdf' }); a.add(tore(0.75, 0.09, 24, 6), '#5affe0', { p: [0, 2.6, 0], r: [Math.PI / 2, 0, 0], lum: 1.8 }); g.add(a.maille(MAT.brillant));
  const c = new Atelier(); c.add(cone(0.42, 1.8, 10), '#cfd6ea', { p: [0, 1.3, 0], r: [Math.PI, 0, 0], bas: '#6a6f9c' }); g.foret = c.maille(MAT.brillant); g.add(g.foret);
  const b = new Atelier(); b.add(cyl(0.62, 0.62, 0.2, 16), '#24346e', { p: [2.1, 0.12, 0] }); b.add(cyl(0.62, 0.62, 0.16, 16), '#ffb52e', { p: [2.1, 1.6, 0] }); g.add(b.maille(MAT.brillant)); const t = new Atelier(); t.add(cyl(0.5, 0.5, 1.3, 16), m.c, { lum: 0.9, haut: m.haut, bas: m.bas }); g.plein = t.maille(MAT.brillant); g.plein.position.set(2.1, 0.86, 0); g.add(g.plein); return g;
}
/* Plan au sol tant que l'extracteur n'est pas construit. */
function creerPlan() { const m = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.8, 40).rotateX(-Math.PI / 2), matLueur('#5affe0', 1.1)); m.renderOrder = 3; return m; }

/* ---------- Un contrat : un objectif court, une prime ---------- */
class Contrat {
  constructor(F, s) {
    Object.assign(this, { F, P: F.P, type: s.type, n: s.n || 0, t: 0, l: [] }); const d = F.E.danger, m = deMin(F.P.id);
    if (s.type === 'recolte') { this.max = 6 + Math.min(6, d); this.s = `Récolte ${this.max} cristaux ${m}`; }
    else if (s.type === 'foreuses') { this.max = Math.min(F.P.sites.length, d < 3 ? 2 : 3); this.s = `Détruis ${this.max} foreuses`; }
    else if (s.type === 'chasse') { this.max = 10 + 2 * Math.min(8, d); this.s = `Vaincs ${this.max} Grignoteurs`; }
    else if (s.type === 'elite') { this.max = 1; const c = pioche(CHAMPIONS); this.e = new Ennemi(c.type, this.P, F.lieu(42, 62), { camp: 50, champion: c }); JEU.ennemis.push(this.e); this.s = `Trouve et bats ${c.nom}`; }
    else if (s.type === 'voleur') { this.max = 1; this.e = new Voleur(this.P, F.lieu(18, 28), { libre: true, duree: Infinity }); JEU.ennemis.push(this.e); this.s = 'Attrape le Chapardeur'; }
    else if (s.type === 'soucoupe') { this.max = 1; let k = 4 + Math.min(5, d); this.e = new SoucoupeMere(this.P, F.lieu(24, 34), { pv: 1000, larguer: () => k-- > 0 ? F.type() : null }); JEU.ennemis.push(this.e); this.s = 'Abats la soucoupe'; }
    else if (s.type === 'oeufs') { this.max = 4 + Math.min(3, d >> 1); const o = F.lieu(28, 44); this.o = Array.from({ length: this.max }, () => new Oeuf(this.P, F.lieu(4, 15, o), Infinity)); JEU.ennemis.push(...this.o); this.s = `Casse ${this.max} œufs`; }
    else if (s.type === 'largage') { this.max = 1; this.d = F.lieu(38, 56); this.s = 'Rejoins le largage et ouvre-le'; this.l = [new Largage(this.P, this.d)]; }
    else if (s.type === 'defense') { this.max = 30; this.n = 0; this.d = F.lieu(34, 52); this.pos = this.P.point(this.d, 0.3); this.s = 'Tiens la zone'; this.r = 10; this.anneau = new THREE.Mesh(new THREE.CylinderGeometry(this.r, this.r, 3.4, 56, 1, true).translate(0, 0.6, 0), matLueur('#5affe0', 0.5)); this.anneau.position.copy(this.pos); this.anneau.quaternion.setFromUnitVectors(_Y, this.d); this.anneau.renderOrder = 3; JEU.sc.add(this.anneau); this.tv = 0; }
    else { this.max = 1; this.obj = JEU.obj = new MISSIONS[s.type](this.P); if (s.type === 'gateau') F.fermer(0); }
  }
  plus(k = 1) { if (this.fini) return; this.n += k; this.F.noter(); if (this.n >= this.max) this.F.contratFini(); }
  evenement(q, x) { if ((q === 'mine' && this.type === 'recolte') || (q === 'foreuse' && this.type === 'foreuses') || (q === 'vaincu' && (this.type === 'chasse' && x.type !== 'oeuf' || this.type === 'oeufs' && x.type === 'oeuf'))) this.plus(); else if (q === 'vaincu' && x === this.e) this.plus(); }
  maj(dt) {
    const J = JEU; this.t += dt; this.l = this.l.filter(o => o.maj(dt) || (o.pose = true, !o.c.ouvert));
    if (this.type === 'largage' && !this.fini) { const c = this.l[0] && this.l[0].c; if (!c || c.ouvert) { this.plus(); return; } if (!this.garde && J.mode === 'pied' && J.joueur.pos.distanceTo(c.pos) < 26) { this.garde = true; J.ui.annonce('C’est un piège : ils veulent ton coffre'); Son.jouer('alarme'); const k = 4 + Math.min(4, this.F.E.danger); for (let i = 0; i < k; i++) this.F.lacher(this.F.type(), glisser(this.d, tangenteAuHasard(this.d), rand(9, 18), this.P.R), 26 + i * 4); } }
    if (this.type === 'defense' && !this.fini) {
      const dans = J.mode === 'pied' && J.vivant && J.joueur.pos.distanceTo(this.pos) < this.r + 1; this.anneau.material.opacity = dans ? 0.75 + Math.sin(J.temps * 5) * 0.2 : 0.4; if (!dans) return;
      const av = Math.floor(this.n); this.n += dt; if (Math.floor(this.n) !== av && this.max - this.n < 4) Son.jouer('vide'); this.tv -= dt; if (this.tv < 0 && J.ennemis.filter(e => e.alerte && !e.mort).length < 9) { this.tv = 5.5; const k = 2 + Math.min(3, this.F.E.danger / 2 | 0); for (let i = 0; i < k; i++) this.F.lacher(this.F.type(), glisser(this.d, tangenteAuHasard(this.d), rand(13, 22), this.P.R), 24 + i * 5); } if (this.n >= this.max) this.F.contratFini();
    }
  }
  texte() { if (this.obj) return this.obj.texte(); const n = Math.min(this.max, Math.floor(this.n)); return { s: this.type === 'defense' ? (JEU.joueur.pos.distanceTo(this.pos) < this.r + 1 ? `Tiens la zone : encore ${this.max - n} s` : 'Rejoins la zone à tenir') : this.max > 1 ? `${this.s} (${n}/${this.max})` : this.s }; }
  reperes() {
    const J = JEU, r = (id, i, c, pos, up, h) => ({ id, i, c, p: J.balise(pos, up, h), pos }); if (this.obj) return this.obj.reperes(); if (this.fini) return [];
    if (this.type === 'recolte') { const c = J.cible(); let b = null, s = 1e9; for (const o of this.P.mines) if (o.vif) { const d = o.p.distanceToSquared(c); if (d < s) { s = d; b = o; } } return b && s > 90 ? [r('mine', 'i-minerai', MINERAIS[this.P.id].haut, b.p, b.d, 2.6)] : []; }
    if (this.type === 'voleur' || this.type === 'soucoupe') return this.e.mort ? [] : [r('cible', this.type === 'voleur' ? 'i-gemme' : 'i-soucoupe', this.type === 'voleur' ? '#ffd23d' : '#b8ff5a', this.e.pos, this.e.up, 4)]; if (this.type === 'oeufs') return this.o.map((e, i) => e.mort ? null : r('oeuf' + i, 'i-oeuf', '#d9a0ff', e.pos, e.up, 3.8)).filter(Boolean);
    if (this.type === 'elite') return this.e.mort ? [] : [r('elite', 'i-boss', '#ff8a4a', this.e.pos, this.e.up, 6)]; if (this.type === 'defense') return [r('zone', 'i-zone', '#5affe0', this.pos, this.d, 5)]; return [];
  }
  retirer() { this.fini = true; if (this.obj) { this.obj.retirer(); if (JEU.obj === this.obj) JEU.obj = null; } if (this.anneau) JEU.sc.remove(this.anneau); this.l.forEach(o => { if (!o.c.ouvert) { o.retirer(); JEU.coffres = JEU.coffres.filter(c => c !== o.c); } else JEU.sc.remove(o.ballon); }); if (this.e && !this.e.mort) { this.e.retirer(); } if (this.o) this.o.forEach(e => e.mort || e.retirer()); }
}

class Ferme {
  constructor(P) {
    this.P = P; this.id = P.id; this.E = JEU.champs[P.id]; this.objets = []; this.camps = P.camps.map(() => ({ vif: false, t: 0 })); this.patrouille = 26; this.titan = null; this.suite = 0; this.tContrat = 1.6;
    const h = P.depart, a = tangenteFixe(h), pose = (m, ang, dist, haut = 0) => { const d = glisser(h, a.clone().applyAxisAngle(h, ang), dist, P.R), pos = P.point(d, haut); m.position.copy(pos); repere(d, tangenteFixe(d), m.quaternion); JEU.sc.add(m); this.objets.push(m); return { m, d, pos }; };
    this.balise = pose(creerBalise(), 0.6, 10.5, -0.05); this.ext = pose(creerExtracteur(MINERAIS[P.id]), 1.95, 11, -0.05); this.plan = pose(creerPlan(), 1.95, 11, 0.12); this.solides = [{ pos: this.balise.pos, r: 2.3, h: 4 }, { pos: this.ext.pos, r: 2, h: 3 }];
    P.sites.forEach(i => this.installer(i)); if (this.E.serie < CONTRATS_PAR_TITAN && this.E.contrat) this.ouvrirContrat(this.E.contrat);
    const n = Extracteurs.stock(P.id); if (n > 20) JEU.pouvoirs.retards.push({ t: 5, f: () => JEU.ui.annonce(`Ton extracteur a produit ${n} ${deMin(P.id)}`) }); this.voyants();
  }
  get mult() { return 1 + (this.E.danger - 1) * 0.35; }
  type() { const l = [...this.P.def.ennemis, ...(this.E.danger > 2 ? ['bouclier', 'tireur'] : []), ...(this.E.danger > 4 ? ['costaud'] : [])]; return pioche(l); }
  noter() { const c = this.contrat; this.E.contrat = c && !c.fini ? { type: c.type, n: ['recolte', 'foreuses', 'chasse'].includes(c.type) ? c.n : 0 } : null; }
  /* Un endroit sec et plat autour du joueur. */
  lieu(a, b, h = null) { const P = this.P, o = h || (JEU.mode === 'pied' ? JEU.joueur.up : P.depart); for (let i = 0; i < 80; i++) { const d = glisser(o, tangenteAuHasard(o), rand(a, b), P.R); if (P.relief(d) > P.mer + 1 && P.pente(d) < 0.45 && !P.bati(d, 4) && !P.decors.some(x => x.vif && x.r > 1.6 && x.d.dot(d) > 0.9985)) return d; } return glisser(P.depart, tangenteAuHasard(P.depart), 14, P.R); }
  lacher(t, d, alt, alerte = true, camp = 45) { if (this.P.mouille(d)) return null; const e = new Ennemi(t, this.P, d, { camp, alt, alerte }); JEU.ennemis.push(e); return e; }

  /* ---------- Camps ---------- */
  installer(i, neuf) {
    const J = JEU, P = this.P, c = P.camps[i], d = this.E.danger; this.camps[i] = { vif: true, t: 0 }; if (J.foreuses.some(f => f.i === i && !f.mort)) return; J.foreuses = J.foreuses.filter(f => f.i !== i); J.foreuses.push(new Foreuse(P, i)); P.uSol.uMal.value[i].w = 25;
    const n = Math.min(9, 3 + Math.min(4, d) + (P.id === 'verdane' && d === 1 ? 0 : 1) + (i % 2)); for (let k = 0; k < n; k++) { const q = glisser(c, tangenteAuHasard(c), rand(7, 17), P.R); if (!P.mouille(q)) J.ennemis.push(new Ennemi(k < 2 ? P.def.ennemis[k] : this.type(), P, q, { camp: i })); }
    if (neuf) J.ui.annonce('Une nouvelle foreuse s’est posée');
  }
  fermer(i) { this.camps[i] = { vif: false, t: 1e9 }; JEU.foreuses = JEU.foreuses.filter(f => { if (f.i !== i) return true; if (!f.mort) f.retirer(); this.P.uSol.uMal.value[i].w = 0; return false; }); JEU.ennemis = JEU.ennemis.filter(e => { if (e.camp !== i) return true; e.retirer(); return false; }); }
  foreuse(f) {
    const J = JEU, c = f.centre(v3()); this.camps[f.i] = { vif: false, t: 80 }; J.fx.trembler(1); J.ennemis.filter(e => e.camp === f.i && !e.mort).forEach((e, i) => J.pouvoirs.retards.push({ t: 0.25 + i * 0.13, f: () => { if (!e.mort) e.mourir(); } }));
    J.butins.lacher('min_' + this.id, c, 7, this.valeur(2)); if (Math.random() < 0.5) J.butins.lacher('min_' + this.autre(), c, 3, this.valeur(2)); J.pouvoirs.gagner(30); J.ui.banniere('Foreuse détruite', 'Elle reviendra dans un moment'); Son.jouer('coffre'); this.evenement('foreuse', f); J.sauver();
  }
  autre() { return pioche(Object.keys(MINERAIS).filter(k => k !== this.id && JEU.champs[k].titans > 0)) || this.id; }
  valeur(n) { return Math.max(1, Math.round(n * this.mult * (1 + 0.25 * JEU.niv.recolte))); }

  /* ---------- Gisements ---------- */
  mine(o, c) { o.retour = JEU.temps + rand(55, 80); JEU.butins.lacher('min_' + this.id, c, 3, this.valeur(1)); JEU.pouvoirs.gagner(4); Son.jouer('gemme'); this.evenement('mine', o); }

  /* ---------- Contrats ---------- */
  evenement(q, x) { if (this.contrat) this.contrat.evenement(q, x); }
  prochain() { const E = this.E, l = PREMIERS[this.id]; if (E.tour < l.length) return l[E.tour]; const p = ['recolte', 'foreuses', 'chasse', 'elite', 'largage', 'defense', 'voleur', 'soucoupe', 'oeufs', ...(SPECIAUX[this.id] ? [SPECIAUX[this.id], SPECIAUX[this.id]] : [])].filter(t => t !== E.dernier && t !== E.avant); return pioche(p); }
  ouvrirContrat(s) { this.contrat = new Contrat(this, s); this.noter(); }
  contratFini() {
    const J = JEU, E = this.E, c = this.contrat; if (!c || c.fini) return; c.fini = true; E.avant = E.dernier; E.dernier = c.type; E.tour++; E.serie = Math.min(CONTRATS_PAR_TITAN, E.serie + 1); E.contrat = null; J.stats.contrats = (J.stats.contrats || 0) + 1;
    const g = Math.round((18 + 4 * E.serie) * (1 + (E.danger - 1) * 0.2)), m = this.valeur(12); J.gemmes += g; J.gagnerMin(this.id, m); J.pouvoirs.gagner(70); if (c.type === 'gateau') this.camps[0].t = 20; Son.jouer('victoire'); J.fx.part.gerbe(J.cible(), 34, ['#ffe23d', '#5affe0', '#ff5ae0'], 12, 1.1, 0.6, 0.05, { f: 2.2, g: 6 }); if (J.allies.robot.la) J.allies.robot.joie = 1.6;
    const pret = E.serie >= CONTRATS_PAR_TITAN; J.ui.banniere('Contrat rempli', `+${g} cristaux, +${m} ${deMin(this.id)}`); this.tContrat = 4.5; J.pouvoirs.retards.push({ t: 0.05, f: () => { c.retirer(); if (this.contrat === c) this.contrat = null; } }); this.voyants(); J.sauver();
    if (pret) J.pouvoirs.retards.push({ t: 4.6, f: () => { if (JEU.ferme === this) { J.ui.banniere('La balise est chargée', this.id === 'necroz' && !this.E.titans ? 'Appelle Goinfrax quand tu es prêt' : `Appelle ${leTitan(this.id)}, ou choisis un autre adversaire dans Pause`); Son.jouer('rugir', 0.5); } } });
  }
  /* Un contrat qui ne plaît pas se change, sans prime. */
  passer() { const c = this.contrat, E = this.E; if (!c || c.fini || this.titan) return; c.retirer(); this.contrat = null; if (c.type === 'gateau') this.camps[0].t = 20; E.avant = E.dernier; E.dernier = c.type; E.tour++; E.contrat = null; this.tContrat = 0.6; JEU.sauver(); }
  voyants() { const n = this.E.serie, m = this.balise.m; m.voyants.forEach((v, i) => { v.on.visible = i < n; v.off.visible = i >= n; }); m.rayon.visible = n >= CONTRATS_PAR_TITAN && !this.titan; }

  /* ---------- Titan ---------- */
  appeler() {
    const J = JEU, P = this.P, T = ficheTitan(this.id), E = this.E, mut = E.danger > 1 ? pioche(MUTATIONS.filter(m => m.id !== 'meute' || !auMaitre(this.id))) : null; if (this.titan) return; J.ennemis.filter(e => e.camp === 45 && !e.mort).forEach(e => e.retirer()); J.ennemis = J.ennemis.filter(e => !e.mort);
    if (T.fais) { const t = T.fais(P, this.lieu(24, 32), { mut }); J.ennemis.push(t, ...(t.autres || [])); this.titan = t.groupe || t; J.ui.banniere(this.titan.e.nom, mut ? mut.texte : T.sous); } else { J.boss = this.titan = new Boss(P); J.ui.banniere('Goinfrax a répondu', 'Il t’attend dans son repaire'); }
    Son.jouer('rugir'); J.fx.trembler(1); this.balise.m.noyau.visible = false; this.voyants();
  }
  vivant() { const t = this.titan; return !!t && (t.l ? t.l.some(x => !x.mort) : !t.mort); }
  repartir() { const t = this.titan; if (!t) return; (t.l || [t]).forEach(x => { if (!x.mort) x.retirer(); }); JEU.ennemis = JEU.ennemis.filter(e => !e.mort); if (JEU.boss === t) JEU.boss = null; this.titan = null; this.balise.m.noyau.visible = true; this.voyants(); const T = ficheTitan(this.id); JEU.ui.annonce(`${T.nom} ${accorder(T, 'reparti')}. La balise est encore chargée`); }
  titanVaincu() {
    const J = JEU, E = this.E, P = this.P, prem = !E.titans, T = ficheTitan(this.id), m = auMaitre(this.id); this.titan = null; this.balise.m.noyau.visible = true; E.titans++; E.maitre = !m; E.serie = 0; E.contrat = null; this.tContrat = 9; const p = v3().copy(J.cible()).addScaledVector(J.joueur.up, 3), g = Math.round(40 * this.mult);
    J.gemmes += g; J.butins.lacher('min_' + this.id, p, 14, this.valeur(4)); if (this.id !== 'necroz' && J.champs.necroz.titans) J.butins.lacher('min_necroz', p, 4, this.valeur(1)); J.pv = J.pvMax(); J.bouclier = J.bouclierMax(); J.pouvoirs.dus++; J.feteT = 6; P.ouverts = []; J.poserCoffres(P); if (J.allies.robot.la) J.allies.robot.joie = 3;
    let mieux = false; if (E.danger === E.max && E.max < DANGER_MAX) { E.max++; E.danger = E.max; mieux = true; } Son.jouer('victoire'); this.voyants();
    J.ui.banniere(`${T.nom} ${accorder(T, 'vaincu')}`, `+${g} cristaux. ${mieux ? `Danger ${E.danger} : butin ×${String(Math.round(this.mult * 100) / 100).replace('.', ',')}` : 'Les coffres sont de nouveau pleins'}`);
    if (prem) { P.libre = true; const n = J.nbLibres(); if (this.id === 'necroz') { J.gagne = true; J.finT = 7; } else if (n === LIBRES_POUR_BOSS && !J.gagne) J.pouvoirs.retards.push({ t: 6, f: () => { J.ui.banniere('Le champ de force est tombé', 'Goinfrax t’attend sur Nécroz'); Son.jouer('rugir', 0.7); } }); } J.sauver();
  }
  /* Monstre ou maître : on choisit son prochain combat. */
  changerRival() { if (this.titan || (this.id === 'necroz' && !this.E.titans)) return; this.E.maitre = !auMaitre(this.id); JEU.sauver(); }
  changerDanger(k) { const E = this.E, n = clamp(E.danger + k, 1, E.max); if (n === E.danger || this.titan) return; E.danger = n; this.P.sites.forEach(i => { if (this.camps[i].vif) { this.fermer(i); this.installer(i); } }); JEU.sauver(); }

  /* ---------- Boucle ---------- */
  maj(dt) {
    const J = JEU, P = this.P, E = this.E, pied = J.mode === 'pied' && J.vivant, c = J.cible(), t = J.temps, B = this.balise.m; B.noyau.rotation.y += dt * (E.serie >= CONTRATS_PAR_TITAN ? 3 : 0.8); B.noyau.position.y = 4.1 + Math.sin(t * 2) * 0.12; const x = this.ext.m; x.visible = E.ext > 0; this.plan.m.visible = !E.ext; if (E.ext) { x.foret.rotation.y -= dt * 5; x.foret.position.y = Math.sin(t * 2.4) * 0.12; x.plein.scale.y = Math.max(0.03, Extracteurs.stock(this.id) / Extracteurs.plafond(E.ext)); x.plein.position.y = 0.22 + 0.65 * x.plein.scale.y; } else this.plan.m.material.opacity = 0.5 + Math.sin(t * 3) * 0.3;
    this.ti = (this.ti || 0) - dt; if (this.ti < 0) { this.ti = 0.7; for (const o of P.mines) if (!o.vif && t > (o.retour || 0) && o.p.distanceTo(c) > 15) { o.vif = true; o.pv = o.pv0 ?? o.pv; P.majDecor(o); } }
    if (this.titan) { if (!this.vivant()) this.titanVaincu(); else if (!J.vivant || (J.mode !== 'pied' && this.titan !== J.boss) || (this.titan !== J.boss && (this.titan.l || [this.titan]).every(e => e.mort || e.pos.distanceTo(c) > 150))) this.repartir(); return; }
    this.camps.forEach((k, i) => { if (k.vif || !P.sites.includes(i)) return; k.t -= dt; if (k.t < 0 && P.point(P.camps[i], 0, _i1).distanceTo(c) > 40) this.installer(i, pied); });
    if (this.contrat) this.contrat.maj(dt); else if (E.serie < CONTRATS_PAR_TITAN && (this.tContrat -= dt) < 0) { this.ouvrirContrat({ type: this.prochain(), n: 0 }); if (t > 6) { const s = this.contrat.obj ? this.contrat.texte().s : this.contrat.s; J.ui.annonce(`Contrat ${E.serie + 1} sur ${CONTRATS_PAR_TITAN} : ${s}`); } }
    /* Une patrouille tombe du ciel de temps en temps, sauf près de la balise. */
    if (pied && !J.obj) { this.patrouille -= dt; if (this.patrouille < 0) { this.patrouille = rand(26, 38); if (J.ennemis.filter(e => e.alerte && !e.mort).length < 3 && J.joueur.pos.distanceTo(this.balise.pos) > 24) { const k = 2 + Math.min(4, E.danger / 2 + 0.5 | 0), d = J.joueur.up; for (let i = 0; i < k; i++) this.lacher(this.type(), glisser(d, tangenteAuHasard(d), rand(20, 32), P.R), 32 + i * 6); J.ui.annonce('Une patrouille te tombe dessus'); } } }
    /* Les traînards d'une patrouille abandonnée ne restent pas indéfiniment. */
    if (this.ti === 0.7) J.ennemis = J.ennemis.filter(e => { if (e.camp !== 45 || e.pos.distanceTo(c) < 110) return true; e.retirer(); return false; });
  }
  interagir() {
    const J = JEU, j = J.joueur, E = this.E, m = deMin(this.id); if (this.titan) return null;
    if (j.pos.distanceTo(this.balise.pos) < 4.6) return E.serie >= CONTRATS_PAR_TITAN ? { t: `Appeler ${leTitan(this.id)}`, f: () => this.appeler() } : { t: `Balise : ${E.serie} contrat${E.serie > 1 ? 's' : ''} sur ${CONTRATS_PAR_TITAN}`, f: () => J.ui.annonce('Remplis des contrats pour charger la balise') };
    if (j.pos.distanceTo(this.ext.pos) < 4.4) { const n = Extracteurs.stock(this.id); if (n > 0) return { t: `Récupérer ${n} ${m}`, f: () => { Extracteurs.ramasser(this.id); Son.jouer('coffre'); J.sauver(); } }; if (E.ext) return { t: 'Extracteur en marche', f: () => J.ui.annonce('Améliore-le dans Pause, onglet Planète') }; const c = Extracteurs.cout(0); return { t: `Extracteur : ${c.g} cristaux, ${c.mats} matériaux, ${c.min} ${m}`, f: () => { if (Extracteurs.construire(this.id)) { Son.jouer('mur'); J.fx.explosion(this.ext.pos, 1.2, ['#5affe0', '#ffffff']); J.ui.banniere('Extracteur construit', 'Il produit même quand tu ne joues pas'); } else { Son.jouer('non'); J.ui.annonce('Il te manque des ressources'); } } }; }
    return null;
  }
  vedette() { return this.vivant() && this.titan.etat !== 'dort' ? this.titan : null; }
  texte() {
    const E = this.E, t = `${this.P.nom} · danger ${E.danger}`, p = { t, n: E.serie, max: CONTRATS_PAR_TITAN }; if (this.titan) return { ...p, s: `Vaincs ${leTitan(this.id)}` };
    if (E.serie >= CONTRATS_PAR_TITAN) return { ...p, s: `Appelle ${leTitan(this.id)} à la balise` }; return { ...p, s: this.contrat ? this.contrat.texte().s : 'Nouveau contrat dans un instant' };
  }
  reperes() {
    const J = JEU, c = J.cible(), E = this.E, l = []; if (this.titan) { (this.titan.l || [this.titan]).forEach((e, i) => { if (!e.mort && !e.cache && e !== J.boss && e.pos.distanceTo(c) > 24) l.push({ id: 'ti' + i, i: 'i-boss', c: '#ffb54a', p: e.centre(v3()).addScaledVector(e.up, 5), pos: e.pos }); }); return l; }
    if (this.contrat) l.push(...this.contrat.reperes()); if (E.serie >= CONTRATS_PAR_TITAN && this.balise.pos.distanceTo(c) > 9) l.push({ id: 'bal', i: 'i-balise', c: '#ff7ac8', p: J.balise(this.balise.pos, this.balise.d, 6), pos: this.balise.pos });
    if (E.ext && Extracteurs.stock(this.id) >= Extracteurs.plafond(E.ext) * 0.5 && this.ext.pos.distanceTo(c) > 9) l.push({ id: 'ext', i: 'i-extracteur', c: MINERAIS[this.id].haut, p: J.balise(this.ext.pos, this.ext.d, 5), pos: this.ext.pos }); return l;
  }
  retirer() { if (this.titan) { (this.titan.l || [this.titan]).forEach(x => { if (!x.mort) x.retirer(); }); this.titan = null; } if (this.contrat) { this.noter(); this.contrat.retirer(); this.contrat = null; } this.objets.forEach(o => JEU.sc.remove(o)); this.P.maree = 0; }
}
