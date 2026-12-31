'use strict';
/* Les maîtres : un duelliste par planète, chacun avec son art. Ils annoncent leurs coups ; on esquive, on vide leur garde, on punit. */

/* ---------- Signes : traces au sol qui annoncent un coup, et arcs de lame ---------- */
const GEO_SIGNES = { plat: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), filet: new THREE.RingGeometry(0.93, 1, 48, 1, -Math.PI / 2 - 1.25, 2.5).rotateX(-Math.PI / 2), fin: new THREE.RingGeometry(0.8, 1, 40, 1, -Math.PI / 2 - 0.9, 1.8).rotateX(-Math.PI / 2) };
/* Petits objets lancés : une seule géométrie par sorte, gardée en mémoire. */
const OBJETS = {}, objetLance = (nom, f) => { const g = OBJETS[nom] || (OBJETS[nom] = (() => { const a = new Atelier(); f(a); return a.fin(); })()), m = new THREE.Mesh(g, MAT.objet); m.castShadow = true; return m; };
/* Les traces sont peintes, pas lumineuses : elles restent lisibles sur la neige comme sur le sable. */
const matTrace = c => new THREE.MeshBasicMaterial({ color: new Color(c), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 });
class Signes {
  constructor(P, c) { this.P = P; this.c = c; this.l = []; }
  ajouter(m, M, t, f, garde) { JEU.sc.add(m); const s = { m, M, t: 0, d: t, f, garde }; this.l.push(s); return s; }
  /* Bande qui épouse le sol, de d vers dir. */
  bande(d, dir, L, large, t) {
    const P = this.P, g = new THREE.Group(), M = matTrace(this.c), n = Math.max(3, Math.ceil(L / 2.6)); let a = P.point(d, 0.24);
    for (let i = 1; i <= n; i++) { const q = glisser(d, dir, L * i / n, P.R), b = P.point(q, 0.24), m = new THREE.Mesh(GEO_SIGNES.plat, M), v = v3().copy(b).sub(a), l = v.length(); m.position.copy(a).lerp(b, 0.5); repere(q, v.normalize(), m.quaternion); m.scale.set(large, 1, l * 1.02); m.renderOrder = 4; g.add(m); a = b; }
    return this.ajouter(g, M, t, k => { M.opacity = 0.2 + 0.35 * k + (k > 0.8 ? 0.25 : 0); });
  }
  /* Cercle fixe et cercle qui grandit : quand ils se touchent, ça frappe. Les deux rubans suivent le relief et passent au-dessus de l'eau. */
  rond(d, r, t, simple) {
    const P = this.P, N = r > 6 ? 56 : 36, K = clamp(Math.ceil(r / 1.5), 2, 8), pas = (r + 0.2) / K, H = new Float32Array((K + 1) * N), M = matTrace(this.c), g = new THREE.BufferGeometry(), pos = new Float32Array(N * 12), ix = [], e1 = v3(), e2 = v3(), q = v3(), l = clamp(r * 0.028, 0.09, 0.2), eau = P.R + P.mer + P.maree;
    d = d.clone(); for (let c = 0; c < (simple ? 1 : 2); c++) for (let i = 0; i < N; i++) { const o = c * N * 2, a = o + i * 2, b = o + (i + 1) % N * 2; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.boundingSphere = new THREE.Sphere(v3(), r + 4);
    const rayon = (i, x) => { const an = i / N * TAU, k = x / P.R, c = Math.sin(k); return q.copy(d).multiplyScalar(Math.cos(k)).addScaledVector(e1, Math.cos(an) * c).addScaledVector(e2, Math.sin(an) * c); };
    const releve = () => { e1.copy(tangenteFixe(d)); e2.crossVectors(d, e1); g.boundingSphere.center.copy(d).multiplyScalar(P.R); for (let k = 0; k <= K; k++) for (let i = 0; i < N; i++) H[k * N + i] = Math.max(P.sol(rayon(i, k * pas)), eau) + 0.2; };
    const ruban = (o, x) => { for (let j = 0; j < 2; j++) { const y = Math.max(0.02, x + (j ? l : -l)), f = Math.min(K - 1e-4, y / pas), k = f | 0; for (let i = 0; i < N; i++) { rayon(i, y).multiplyScalar(lerp(H[k * N + i], H[(k + 1) * N + i], f - k)); const u = (o * N * 2 + i * 2 + j) * 3; pos[u] = q.x; pos[u + 1] = q.y; pos[u + 2] = q.z; } } };
    const m = new THREE.Mesh(g, M); m.position.copy(P.pos); m.renderOrder = 4; releve(); if (!simple) ruban(1, r); ruban(0, 0.1);
    const s = this.ajouter(m, M, t, k => { ruban(0, r * k); g.attributes.position.needsUpdate = true; M.opacity = 0.5 + 0.5 * k; }); s.geo = g; s.vers = q2 => { d.copy(q2); releve(); if (!simple) ruban(1, r); }; return s;
  }
  /* Arc de lame : il balaie de la droite vers la gauche, ou l'inverse. */
  taille(c, haut, avant, r, roulis = 0, sens = 1, coul = this.c, t = 0.24, tour = 1) {
    const g = new THREE.Group(), M = matLueur(coul, 1), m = new THREE.Mesh(r > 7 ? GEO_SIGNES.filet : GEO_SIGNES.fin, M), n = new THREE.Mesh(GEO_SIGNES.filet, matLueur('#ffffff', 0.7)); n.scale.setScalar(1.01); g.add(m); m.add(n); g.position.copy(c); repere(haut, avant, g.quaternion); g.rotateZ(roulis); g.scale.setScalar(r); m.renderOrder = n.renderOrder = 6;
    return this.ajouter(g, M, t, k => { m.rotation.y = sens * lerp(-1.3, 0.9, 1 - (1 - k) * (1 - k)) * tour; M.opacity = n.material.opacity = (1 - k * k) * 0.8; });
  }
  maj(dt) { this.l = this.l.filter(s => { s.t += dt; const k = s.t / s.d; if (k >= 1) { this.oter(s); return false; } s.f(k); return true; }); }
  oter(s) { JEU.sc.remove(s.m); if (s.geo) s.geo.dispose(); s.m.traverse(o => { if (o.material && o.material !== MAT.objet) o.material.dispose(); }); }
  vider() { this.l.forEach(s => this.oter(s)); this.l = []; }
}

/* ---------- Nuée : des orbes lents qui suivent la courbure de la planète ---------- */
class Nuee {
  constructor(P, c) { this.P = P; this.l = []; this.repit = 0; this.max = 170; this.im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: new Color(c).multiplyScalar(1.25) }), this.max); this.im.count = 0; this.im.frustumCulled = false; JEU.sc.add(this.im); this.mx = new Mat4(); }
  jeter(d, dir, v, deg, o = {}) { if (this.l.length < this.max) this.l.push({ d: d.clone(), dir: dir.clone(), v, deg, s: o.s || 0, vie: o.vie || 4.5, t: 0, r: o.r || 0.42, h: o.h || 1.1 }); }
  maj(dt, maitre) {
    const J = JEU, P = this.P, q = new Quat(), e = v3(), p = v3(), pied = J.mode === 'pied' && J.vivant; let n = 0; this.repit -= dt;
    this.l = this.l.filter(o => {
      o.t += dt; o.s += o.v * dt; if (o.t > o.vie) return false; P.point(glisser(o.d, o.dir, o.s, P.R), o.h, p);
      if (pied && this.repit <= 0 && p.distanceTo(J.joueur.c) < o.r + 0.6) { if (J.joueur.dash > 0) maitre.esquivee(); else { this.repit = 0.4; J.blesser(o.deg, p); J.fx.impact(p, J.joueur.up, '#bff2ff'); return false; } }
      for (const m of J.murs) if (m.milieu(_i3).distanceToSquared(p) < 4.4) { m.blesser(o.deg * 0.8); J.fx.impact(p, J.joueur.up, '#bff2ff'); return false; }
      const k = o.r * clamp(o.t * 5) * clamp((o.vie - o.t) * 4); this.im.setMatrixAt(n++, this.mx.compose(p, q, e.set(k, k, k))); return true;
    });
    this.im.count = n; this.im.instanceMatrix.needsUpdate = true;
  }
  retirer() { JEU.sc.remove(this.im); this.im.geometry.dispose(); this.im.material.dispose(); this.im.dispose(); this.l = []; }
}

/* ---------- Socle des maîtres ---------- */
class Maitre extends Titan {
  constructor(P, d, o, f) {
    super(P, d, o, f); this.fiche = f; this.pan = this.m.pantin; this.si = new Signes(P, f.trace || f.c); this.garde = 0; this.tGarde = 0; this.moral = f.moral || 0.2; this.p2 = false; this.maitre = true; this.pavois = 1e9; this.etourdi = 0; this.sens = Math.random() < 0.5 ? 1 : -1; this.attente = 1; this.k = this.vers(); this.vit = v3(); this.tw = 0; this.w = 1; this.pieges = []; this.lames = []; this.repos = f.repos || 0.9; this.hTete = f.hTete || 1.62; this.sol = true;
  }
  /* ---------- Corps et coups reçus ---------- */
  touche(a, dir, L, r) {
    if (this.cache) return null; const e = this.ech, garde = (t, u) => u >= 0 && (t < 0 || u < t) ? u : t, tete = rayonSphere(a, dir, L, this.bouche(0, this.hTete, 0.05), 0.42 * e + r); let t = garde(rayonSphere(a, dir, L, this.centre(_i1), this.e.r + r), rayonSphere(a, dir, L, this.bouche(0, 0.5, 0), 0.5 * e + r)); const b = garde(t, tete); if (b < 0) return null;
    return { t: b, crit: this.etat === 'brise' || b === tete, pare: this.pare(dir) };
  }
  pare() { return this.etat === 'mue'; }
  blesser(d) { if (this.mort || this.etat === 'mue') return; super.blesser(d); if (!this.mort) this.entamer(d / (this.max * this.moral)); }
  /* La garde se vide sous les tirs et les esquives parfaites. À zéro, le maître est à genoux. */
  entamer(q) { if (['brise', 'mue', 'arrive'].includes(this.etat) || this.cache) return; this.garde += q; this.tGarde = 2.4; if (this.garde >= 1) this.briser(); }
  briser() { const J = JEU; this.garde = 0; this.finir(); this.passer('brise'); this.duree = 3.4; J.ui.annonce('Garde brisée : vide ton chargeur'); Son.jouer('casse', 1); J.fx.explosion(this.centre(v3()), 1.1, ['#ffffff', ...this.couleurs.slice(0, 2)], { debris: 8, couleurs: this.couleurs }); J.fx.trembler(0.6); J.butins.lacher('bouclier', this.pos, 1); }
  /* Range tout ce qu'un coup interrompu laisserait derrière lui. */
  finir() { this.si.vider(); this.cache = false; this.m.visible = true; }

  /* ---------- Coups portés ---------- */
  enFace() { return JEU.mode === 'pied' && JEU.vivant; }
  frappe(deg, force = 13, haut = 8, dir) {
    const J = JEU, j = J.joueur; if (!this.enFace() || this.contact > 0) return false; if (j.dash > -0.07) { this.esquivee(); return false; }
    this.contact = 0.4; const n = dir ? dir.clone() : v3().copy(j.c).sub(this.pos); n.addScaledVector(j.up, -n.dot(j.up)).normalize(); J.blesser(this.e.deg * deg, this.pos); if (force) { j.v.copy(n).multiplyScalar(force); j.elan = 0.4; j.vr = Math.max(j.vr, haut); j.auSol = false; } J.fx.impact(j.c, n.clone().negate(), this.fiche.c); return true;
  }
  /* Une ruée au bon moment : le temps ralentit et sa garde en prend un coup. */
  esquivee() { const J = JEU; if (J.temps - (this.tEsq ?? -9) < 0.6) return; this.tEsq = J.temps; J.lent = 0.3; Son.jouer('anneau', 0.7); J.ui.fil('Esquive parfaite'); J.fx.part.gerbe(J.joueur.c, 16, ['#ffffff', '#5affe0'], 7, 0.45, 0.4, 0.05, { f: 2.4 }); this.entamer(0.2); }
  arc(r, demi, deg, o = {}) {
    const { D, l } = this.vers(), c = this.pos.clone().addScaledVector(this.up, (o.y ?? 1.1) * this.ech); this.si.taille(c, this.up, this.cap, r, o.roulis || 0, o.sens || 1, o.c, o.t, o.tour); Son.jouer(o.son || 'lame', o.vol || 0.9);
    if (l < r + 0.4 && D.dot(this.cap) > Math.cos(demi) && JEU.joueur.haut < (o.haut ?? 2.6)) return this.frappe(deg, o.f, o.v); return false;
  }
  /* Le joueur est-il dans une bande ? Renvoie sa position le long de celle-ci, ou null. */
  dansBande(d, dir, large) { const j = JEU.joueur, q = v3().copy(j.pos).sub(this.P.point(d, 0, _i1)), h = v3().crossVectors(d, dir), x = q.dot(h); return Math.abs(x) < large / 2 + 0.35 ? q.dot(dir) : null; }
  zone(d, r, deg, o = {}) { const J = JEU, p = this.P.point(d, 0.6); if (o.boum !== false) J.fx.explosion(p, r / 3.4, [this.fiche.c, '#ffffff', this.couleurs[1]]); J.murs.forEach(m => { if (m.milieu(_i3).distanceTo(p) < r + 1) m.blesser(90); }); if (p.distanceTo(J.joueur.c) < r + 0.7 && J.joueur.haut < (o.haut ?? 3.2)) { const n = v3().copy(J.joueur.c).sub(p); return this.frappe(deg, o.f, o.v, n.lengthSq() > 0.1 ? n : null); } return false; }
  /* Tir instantané : les murs et les rochers l'arrêtent. */
  feu(o, dir, L, large, deg, c = this.fiche.c, e = 0.14) {
    const J = JEU; let bout = L; for (const m of J.murs) { const t = m.touche(o, dir, bout); if (t >= 0) { bout = t; m.blesser(this.e.deg * deg * 1.6); } } for (const x of J.proches) if (x.vif && x.rc > 0.6) { const t = rayonSphere(o, dir, bout, _i2.copy(x.p).addScaledVector(x.d, x.yc), x.rc * 0.8); if (t > 1) { bout = t; J.casser(x, 40); } }
    const f = v3().copy(o).addScaledVector(dir, bout); J.rayons.trait(o, f, c, e, 0.22); J.rayons.trait(o, f, '#ffffff', e * 0.4, 0.14); J.fx.impact(f, dir.clone().negate(), c); const q = v3().copy(J.cible()).sub(o), a = q.dot(dir); if (a > 0 && a < bout + 0.5 && Math.sqrt(Math.max(0, q.lengthSq() - a * a)) < large) return this.frappe(deg, 9, 5, dir); return false;
  }
  viseur(o, dir, L, e) { let bout = L; for (const m of JEU.murs) { const t = m.touche(o, dir, bout); if (t >= 0) bout = t; } JEU.rayons.trait(o, v3().copy(o).addScaledVector(dir, bout), this.fiche.c, e, 0.03); }

  /* ---------- Ruée le long d'une bande ---------- */
  viserRuee(L, large, t, dir) { this.r = { d: this.up.clone(), dir: (dir || this.k.D).clone(), L, s: 0, large }; this.r.dir.addScaledVector(this.up, -this.r.dir.dot(this.up)).normalize(); this.si.bande(this.r.d, this.r.dir, L, large, t); this.cap.copy(this.r.dir); }
  ruer(dt, vit, deg, o = {}) {
    const r = this.r, a = r.s; r.s = Math.min(r.L, r.s + vit * dt); const x = this.dansBande(r.d, r.dir, r.large); if (x !== null && x > a - 1.3 && x < r.s + 1.3 && JEU.joueur.haut < (o.haut ?? 2.6)) this.frappe(deg, o.f, o.v);
    this.up.copy(glisser(r.d, r.dir, r.s, this.P.R)); this.cap.copy(r.dir).multiplyScalar(Math.cos(r.s / this.P.R)).addScaledVector(r.d, -Math.sin(r.s / this.P.R)).normalize(); this.d.copy(this.up); this.P.point(this.up, this.alt, this.pos); this.vite = vit; JEU.fx.part.gerbe(this.centre(v3()), 2, this.couleurs, 3, 0.4, 0.5, 0.05, { f: 1.8 }); return r.s >= r.L;
  }

  /* ---------- Pièges lancés, lames qui filent au sol ---------- */
  piege(d, r, t, deg, o = {}) { const P = this.P, m = o.modele ? o.modele() : null, p1 = P.point(d, o.y ?? 0.3), p0 = o.de || p1; if (m) JEU.sc.add(m); this.pieges.push({ d: d.clone(), r, t: 0, d1: t, deg, m, p0: p0.clone(), p1, vol: o.vol || 0.7, s: this.si.rond(d, r, t, o.simple), o }); }
  lame(dir, couchee, v = 22, deg = 0.8) { const M = matLueur(this.fiche.c, 1.2), m = new THREE.Mesh(GEO_SIGNES.fin, M), n = new THREE.Mesh(GEO_SIGNES.filet, matLueur('#ffffff', 0.9)); m.add(n); m.renderOrder = n.renderOrder = 6; JEU.sc.add(m); this.lames.push({ d: this.up.clone(), dir: dir.clone().addScaledVector(this.up, -dir.dot(this.up)).normalize(), s: 1.5, v, couchee, deg, m, L: 38 }); Son.jouer('lame', 0.8); }
  majLances(dt) {
    const J = JEU, P = this.P, R = P.R;
    this.pieges = this.pieges.filter(p => { p.t += dt; const k = clamp(p.t / p.vol); if (p.m) { p.m.position.lerpVectors(p.p0, p.p1, k).addScaledVector(p.d, Math.sin(k * Math.PI) * (p.o.arc ?? 5)); p.m.rotation.x += dt * (k < 1 ? 12 : 0); if (p.o.maj) p.o.maj(p, dt); } if (p.t < p.d1) return true; if (p.m) this.jeterModele(p.m); this.zone(p.d, p.r, p.deg, p.o); if (p.o.fin) p.o.fin(p); return false; });
    this.lames = this.lames.filter(o => {
      const a = o.s; o.s += o.v * dt; if (o.s > o.L) { this.jeterModele(o.m, true); return false; } const d = glisser(o.d, o.dir, o.s, R), c = v3().copy(o.dir).multiplyScalar(Math.cos(o.s / R)).addScaledVector(o.d, -Math.sin(o.s / R)).normalize(), e = clamp(o.s / 5, 0.3, 1);
      P.point(d, o.couchee ? 0.75 : 1.5, o.m.position); repere(d, c, o.m.quaternion); if (!o.couchee) o.m.rotateZ(Math.PI / 2); const r = o.couchee ? 3.8 : 2.6; o.m.scale.set(r * e, 1, r * e); o.m.position.addScaledVector(c, -r * 0.8); o.m.material.opacity = clamp((o.L - o.s) / 8);
      if (!o.vu) { const x = this.dansBande(o.d, o.dir, o.couchee ? 6.4 : 1); if (x !== null && x > a - 0.5 && x < o.s + 0.6 && J.joueur.haut < (o.couchee ? 1.15 : 3.4)) { o.vu = true; this.frappe(o.deg, 11, 7, c); } }
      for (const m of J.murs) if (m.milieu(_i3).distanceTo(P.point(d, 1.2, _i1)) < 2.4) { m.blesser(160); this.jeterModele(o.m, true); return false; } return true;
    });
  }
  jeterModele(m, garde) { JEU.sc.remove(m); m.traverse(o => { if (o.material === MAT.objet) return; if (o.material) o.material.dispose(); if (!garde && o.geometry) o.geometry.dispose(); }); }

  /* ---------- Déplacements ---------- */
  roder(dt, dist, vit, lat = 0.7, k = 8) { const { D, l } = this.k, c = v3().crossVectors(this.up, D).multiplyScalar(this.sens), r = clamp((l - dist) / 4, -1, 1); this.tourner(D, k, dt); this.vit.copy(D).multiplyScalar(r * (l > dist + 12 ? vit * 2 : vit)).addScaledVector(c, (1 - Math.abs(r)) * vit * lat); }
  /* i-ème temps d'un coup, à t secondes : vrai une seule fois. */
  top(i, t) { if (this.n === i && this.tw >= t) { this.n++; return true; } return false; }
  geste(nom, k) { if (this.pan) this.pan.geste(nom, k); }
  souffler(t, texte) { this.passer('souffle'); this.duree = t; if (texte) JEU.ui.annonce(texte); }
  pioche(l) { l = l.filter(([n, p]) => p > 0 && n !== this.dernier); let x = Math.random() * l.reduce((a, b) => a + b[1], 0); for (const [n, p] of l) if ((x -= p) <= 0) return n; return l.length ? l[0][0] : null; }
  peut() { return true; }

  /* ---------- Vie du maître ---------- */
  base(dt) {
    this.t += dt; this.te += dt; this.contact -= dt; this.tGarde -= dt; if (this.tGarde < 0) this.garde = Math.max(0, this.garde - dt * 0.07); this.vu = Math.max(0, this.vu - dt); this.flash = Math.max(0, this.flash - dt * 6); this.m.mat.u.uFlash.value = this.flash * 0.09; this.teinter(this.m.mat.color); this.rav.maj(dt); this.si.maj(dt); this.majLances(dt); majMeute(this, dt);
    const ph = this.pv < this.max * 0.33 ? 2 : this.pv < this.max * 0.66 ? 1 : 0; if (ph > this.phase) { this.phase = ph; JEU.butins.lacher('coeur', this.pos, 1); JEU.butins.lacher('bouclier', this.pos, 1); }
  }
  teinter(c) { if (this.brule) c.setRGB(1.3, 0.8, 0.6); else c.setRGB(1, 1, 1); }
  maj(dt) {
    this.base(dt); if (this.mort) return; const J = JEU, e = this.etat; this.w = this.vif * (this.p2 ? 1.1 : 1); this.tw = this.te * this.w; this.k = this.vers(); this.vit.set(0, 0, 0); this.vite = 0;
    if (e === 'arrive') { this.geste('chute'); this.tomber(dt); this.sol = this.alt < 0.2; if (this.etat === 'marche') this.attente = 0.9; }
    else if (e === 'mue') this.muer(dt);
    else if (e === 'brise' || e === 'souffle') { this.geste(e, 7); this.descendre(dt); if (e === 'brise' && Math.random() < dt * 9) J.fx.part.emettre(this.bouche(rand(-0.5, 0.5), this.hTete + 0.5, 0), v3().copy(this.up).multiplyScalar(1.5), '#ffe23d', 0.6, 0.35, 0.05, { f: 2.4 }); if (this.te > this.duree) { this.passer('marche'); this.attente = 0.35; } }
    else if (e === 'marche') {
      if (!this.p2 && !this.groupe && this.pv < this.max * 0.5) this.passer('mue');
      else { this.marcher(dt); if (this.te > this.attente && this.enFace() && this.peut()) { const a = this.k.l > 60 ? null : this.choisir(); if (a) { this.dernier = a; this.passer(a); this.attente = this.repos / this.w * rand(0.7, 1.3); if (Math.random() < 0.5) this.sens *= -1; } } }
    } else this[e](dt);
    if (this.mort) return; this.cap.addScaledVector(this.up, -this.cap.dot(this.up)).normalize(); if (e !== 'arrive') this.avancer(this.vit, dt); this.animer(dt); this.placer(); this.elaguer(dt);
  }
  descendre(dt) { this.alt = Math.max(0, this.alt - dt * 12); }
  /* Rien ne reste debout sur le passage d'un maître. */
  elaguer(dt) { this.tel = (this.tel || 0) - dt; if (this.tel > 0 || this.alt > 2) return; this.tel = 0.12; for (const o of JEU.proches) if (o.vif && o.rc && Number.isFinite(o.pv) && o.rc < 3.2 && o.p.distanceTo(this.pos) < this.e.r + o.r * 0.6) JEU.casser(o, 1e4); }
  animer(dt) { const g = v3().crossVectors(this.up, this.cap), v = this.vite ? v3().copy(this.cap).multiplyScalar(this.vite) : this.vit; this.pan.maj(dt, v.dot(g) / this.ech, v.dot(this.cap) / this.ech, this.alt < 0.25); }
  muer(dt) {
    const J = JEU; this.geste('mue', 7); this.descendre(dt); this.tourner(this.k.D, 5, dt); if (this.n === 0) { this.n = 1; this.finir(); J.ui.banniere(...this.fiche.mue); Son.jouer('visee', 1); } const c = this.centre(v3()); if (this.n === 1) for (let i = 0; i < 2; i++) { const o = v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(4 * this.ech); J.fx.part.emettre(v3().copy(c).add(o), o.multiplyScalar(-2), pioche(this.couleurs), 0.5, 0.6, 0.1, { f: 2.2 }); }
    if (this.top(1, 1.5)) { this.p2 = true; this.garde = 0; this.transformer(); this.rav.onde(this.up, this.e.deg * 0.7, 30); J.fx.explosion(c, 2.4, ['#ffffff', ...this.couleurs.slice(0, 2)]); Son.jouer('boum', 1); Son.jouer('rugir', 0.6); J.fx.trembler(1); } if (this.tw > 2.3) { this.passer('marche'); this.attente = 0.3; }
  }
  transformer() {}
  jeter() { this.rav.retirer(); this.si.vider(); this.pieges.forEach(p => { if (p.m) this.jeterModele(p.m); }); this.lames.forEach(o => this.jeterModele(o.m, true)); this.pieges = []; this.lames = []; this.m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  mourir() { if (this.mort) return; this.pv = 0; this.jeter(); super.mourir(); }
  retirer() { if (!this.mort) this.jeter(); super.retirer(); }
}

/* ---------- Verdane : Sakura Tranchevent. Sabre : elle renvoie les tirs, traverse le terrain et retarde ses coups. ---------- */
class Sabreuse extends Maitre {
  constructor(P, d, o = {}) { super(P, d, { ...o, ech: 1.7 }, { nom: 'Sakura Tranchevent', r: 0.62, yc: 1.05, deg: 20, pv: 3500, c: '#ff7ac0', couleurs: ['#ff7ac0', '#fff4fa', '#c02a62', '#ffd23d'], modele: creerSabreuse, mue: ['Mille pétales', 'Deux lames, et elle disparaît : guette ton dos'], moral: 0.3 }); this.coups = 0; }
  pare(dir) { return this.etat === 'mue' || (this.etat === 'parade' && dir.dot(this.cap) < -0.2); }
  /* En parade, elle renvoie les balles. À trop insister, elle contre. */
  blesser(d) {
    if (this.etat !== 'parade' || this.mort) return super.blesser(d); const J = JEU; this.pv = Math.max(1, this.pv - d); this.coups++; if (J.temps - (this.tr || 0) > 0.24) { this.tr = J.temps; const b = this.bouche(0, 1.2, 0.7); J.proj.tirer('dard', b, v3().copy(J.cible()).sub(b).normalize().applyAxisAngle(this.up, rand(-0.05, 0.05)).multiplyScalar(40), { deg: this.e.deg * 0.3, vie: 1.6 }); }
    if (!this.dit) { this.dit = true; J.ui.annonce('Elle renvoie tes balles : tire quand elle attaque'); } if (this.coups > 16) { this.passer('contre'); }
  }
  marcher(dt) { this.geste('repos'); this.roder(dt, 8.5, 5.4, 0.9); }
  choisir() { const l = this.k.l; if (l > 26) return 'fente'; return this.pioche([['approche', l < 15 ? 3 : 1], ['fente', 2.4], ['vent', l > 6 ? 2 : 0.6], ['iai', l < 14 ? 1.8 : 0], ['parade', this.dernier === 'contre' ? 0 : 1.6], ['eclipse', this.p2 ? 3.2 : 0]]); }
  parade(dt) { if (this.n === 0) { this.n = 1; this.coups = 0; Son.jouer('fil', 0.8); } this.geste('garde', 16); this.roder(dt, 5, 2.6, 1); if (Math.random() < dt * 14) JEU.fx.part.emettre(this.bouche(rand(-0.6, 0.9), 1.3, 0.55), v3(), '#ffffff', 0.25, 0.4, 0.05, { f: 2.6 }); if (this.tw > 1.7) this.passer(this.k.l < 7 ? 'taillade' : 'marche'); }
  contre(dt) { this.geste(this.n < 2 ? 'perce' : 'perceFin', 24); if (this.top(0, 0)) { this.viserRuee(clamp(this.k.l + 6, 8, 22), 2.2, 0.42 / this.w); Son.jouer('fil', 1); } if (this.tw > 0.42) { if (this.n === 1) { this.n = 2; Son.jouer('lame', 1); } if (this.ruer(dt, 62, 0.95)) this.souffler(0.8); } }
  approche(dt) { this.geste('perce', 12); const { D, l } = this.k; this.tourner(D, 12, dt); this.vit.copy(D).multiplyScalar(clamp((l - 2.6) * 4, 0, 17) * this.w); if (l < 3.8 || this.te > 1.1) this.passer('taillade'); }
  taillade(dt) {
    const { D, l } = this.k, w = this.tw, fin = this.p2 ? 1.3 : 1.55; if (w < 0.3 || (w > 0.45 && w < 0.72) || (w > 0.9 && w < fin - 0.15)) this.tourner(D, 7, dt); const av = u => { if (w > u - 0.12 && w < u + 0.05 && l > 2.4) this.vit.copy(this.cap).multiplyScalar(15); }; av(0.36); av(0.76); av(fin);
    this.geste(w < 0.34 ? 'hautD' : w < 0.5 ? 'tailleG' : w < 0.74 ? 'hautG' : w < 1 ? 'tailleD' : w < fin ? 'hautD' : 'tour', w < 0.34 || (w > 0.5 && w < 0.74) || (w > 1 && w < fin) ? 12 : 34);
    if (this.top(0, 0.36)) this.arc(4.7, 1.25, 0.75, { roulis: 0.35, sens: 1 }); if (this.top(1, 0.76)) this.arc(4.7, 1.25, 0.75, { roulis: -0.35, sens: -1 }); if (this.top(2, fin - 0.55)) this.si.rond(this.up, 6, 0.55 / this.w); if (this.top(3, fin)) { this.arc(6, 3.2, 1.15, { tour: 2.4, t: 0.32, f: 17 }); if (this.p2) this.arc(6, 3.2, 0, { tour: 2.4, t: 0.32, sens: -1, roulis: 0.2, vol: 0.3 }); }
    if (w > fin + 0.1 && w < fin + 0.32) this.cap.applyAxisAngle(this.up, dt * 22); if (w > fin + 0.4) this.souffler(this.p2 ? 0.8 : 1.15);
  }
  fente(dt) {
    const T = this.p2 ? 0.46 : 0.62, n = this.p2 ? 3 : 2; this.c = this.n === 0 ? 0 : this.c; this.geste(this.n % 2 ? 'perce' : 'perceFin', this.n % 2 ? 14 : 30);
    if (this.n === 0 || (this.n % 2 === 0 && this.tw > 0.22)) { if (this.c >= n) { this.souffler(0.95); return; } this.c++; this.te = this.tw = 0; this.n = this.n + 1; this.viserRuee(clamp(this.k.l + 7, 9, 26), 2.2, T / this.w); Son.jouer('fil', 0.7); }
    else if (this.n % 2 === 1 && this.tw > T) { if (this.r.s === 0) { Son.jouer('lame', 1); JEU.rayons.trait(this.centre(v3()), this.P.point(glisser(this.r.d, this.r.dir, Math.min(this.r.L, this.k.l), this.P.R), 1.4), '#ff9ad4', 0.06, 0.2); } if (this.ruer(dt, 64, 0.85)) { this.n++; this.te = 0; } }
  }
  /* Lames de vent : la couchée se saute, la debout s'évite de côté. */
  vent(dt) { const n = this.p2 ? 5 : 3, pas = this.p2 ? 0.42 : 0.55, k = this.tw - 0.45, i = Math.floor(k / pas); this.tourner(this.k.D, 10, dt); const c = (i + 1) % 2 === 0; this.geste(k < 0 ? 'hautD' : (k % pas) < pas * 0.45 ? (c ? 'tailleD' : 'tailleG') : c ? 'hautD' : 'hautG', 22); if (k >= 0 && this.n <= i && i < n) { this.n++; this.lame(this.k.D, i % 2 === 0, 23 * this.w); } if (i >= n) this.souffler(0.7); }
  /* Iaï : tout ce qui touche le sol autour d'elle est tranché. */
  iai(dt) {
    const T = this.p2 ? 1.05 : 1.3, w = this.tw; if (this.top(0, 0)) { this.si.rond(this.up, 14, T / this.w); Son.jouer('fil', 1); JEU.ui.annonce('Saute au bon moment'); } this.geste(w < T ? 'fourreau' : 'tour', w < T ? 9 : 40); if (w < T) { this.tourner(this.k.D, 6, dt); if (Math.random() < dt * 30) { const a = tangenteAuHasard(this.up); JEU.fx.part.emettre(this.P.point(glisser(this.up, a, rand(3, 13), this.P.R), rand(0.2, 1.5)), a.multiplyScalar(-6), pioche(['#ff9ad4', '#ffffff']), 0.7, 0.3, 0.05, { f: 1.8 }); } }
    if (this.top(1, T)) { const c = this.P.point(this.up, 0.9); [0, 1, 2].forEach(i => this.si.taille(c, this.up, this.cap.clone().applyAxisAngle(this.up, i * TAU / 3), 14, rand(-0.03, 0.03), 1, '#ffffff', 0.3, 1.6)); Son.jouer('lame', 1); JEU.fx.trembler(0.7); if (this.k.l < 14.3 && JEU.joueur.haut < 1.3) this.frappe(1.35, 14, 10); } if (w > T + 0.4) this.souffler(1.3);
  }
  /* Elle se dissout en pétales et reparaît derrière toi. */
  eclipse(dt) {
    const J = JEU, n = 3; this.c = this.n === 0 ? 0 : this.c; const petales = () => J.fx.part.gerbe(this.centre(v3()), 26, ['#ff9ad4', '#ffffff', '#ff5fa8'], 8, 0.8, 0.35, 0.05, { f: 1.6, frein: 2 });
    if (this.n % 3 === 0) { if (this.c >= n) { this.finir(); this.souffler(1.1); return; } petales(); this.cache = true; this.m.visible = false; this.n++; this.c++; this.te = this.tw = 0; Son.jouer('dash', 0.8); }
    else if (this.n % 3 === 1 && this.tw > (this.c === 1 ? 0.5 : 0.28)) { const j = J.joueur, a = v3().copy(j.cap).addScaledVector(j.up, -j.cap.dot(j.up)).normalize().negate().applyAxisAngle(j.up, rand(-0.5, 0.5)); this.up.copy(glisser(j.up, a, 3.1, this.P.R)); this.P.point(this.up, 0, this.pos); this.k = this.vers(); this.cap.copy(this.k.D); this.cache = false; this.m.visible = true; petales(); this.si.rond(this.up, 4.6, 0.5 / this.w); Son.jouer('fil', 1); this.n++; this.te = this.tw = 0; }
    else if (this.n % 3 === 2) { this.geste(this.tw < 0.44 ? (this.c % 2 ? 'hautD' : 'hautG') : this.c % 2 ? 'tailleG' : 'tailleD', this.tw < 0.44 ? 20 : 36); this.tourner(this.k.D, 5, dt); if (this.tw > 0.5 && !this.cp) { this.cp = true; this.arc(4.6, 1.5, 0.85, { sens: this.c % 2 ? 1 : -1, roulis: 0.3 }); } if (this.tw > 0.72) { this.cp = false; this.n++; } }
  }
  finir() { super.finir(); this.cp = false; }
  transformer() { this.pan.lame2.visible = true; }
}

/* ---------- Ambrelune : Colt Cactus. Sur sa monture il tourne et tire ; à pied, il dégaine. ---------- */
const creerDynamite = () => objetLance('dynamite', a => { [-0.13, 0, 0.13].forEach(x => a.add(cyl(0.09, 0.09, 0.6, 10), '#e0412f', { p: [x, 0, Math.abs(x) * -0.6] })); a.add(tore(0.24, 0.04, 14, 6), '#ffd23d', { r: [Math.PI / 2, 0, 0], e: [1, 1, 0.8] }); a.add(cyl(0.02, 0.02, 0.24, 5), '#fff6e0', { p: [0, 0.4, 0] }); a.add(boule(0.09, 8), '#ffe23d', { p: [0, 0.54, 0], lum: 3 }); });
class Cowboy extends Maitre {
  constructor(P, d, o = {}) { super(P, d, { ...o, ech: 1.55 }, { nom: 'Colt Cactus', r: 0.62, yc: 1.05, deg: 19, pv: 3000, c: '#ff5a3a', couleurs: ['#ff8a3a', '#4fb04a', '#ffd23d', '#7a4424'], modele: creerCowboy, mue: ['Sa monture revient', 'Turbo allumé : fais-le tomber une deuxième fois'], moral: 0.34, hTete: 1.72 }); this.selleMax = 850 * ROBUSTE * JEU.durete() * this.gros; this.monter(this.selleMax); }
  monter(n) { this.selle = n; this.m.selle.visible = this.pan.assis = true; this.h = 1.28; this.e.yc = (this.h + 0.9) * this.ech; this.pan.racine.position.y = this.h; this.hTete = 1.72 + this.h; }
  tomberSelle() { const J = JEU; this.selle = 0; this.m.selle.visible = this.pan.assis = false; this.h = 0; this.e.yc = 1.05 * this.ech; this.pan.racine.position.y = 0; this.hTete = 1.72; J.fx.explosion(this.pos.clone().addScaledVector(this.up, 2), 1.7, ['#ffffff', '#ffd23d', '#ff8a3a'], { debris: 16, couleurs: ['#7f8cc0', '#dfe6ff', '#ff8a3a'] }); this.briser(); this.duree = 3; J.ui.annonce('Désarçonné : vide ton chargeur'); }
  touche(a, dir, L, r) { const b = super.touche(a, dir, L, r); if (!this.selle || this.cache) return b; const t = rayonSphere(a, dir, L, this.bouche(0, 1.7, 0), 1.05 * this.ech + r); return t >= 0 && (!b || t < b.t) ? { t, crit: false, pare: this.pare(dir) } : b; }
  blesser(d) { if (this.mort || this.etat === 'mue') return; if (!this.selle) return super.blesser(d); this.selle -= d; const g = this.garde; super.blesser(d * 0.4); if (this.mort) return; this.garde = Math.min(g + 0.02, 0.95); if (this.selle <= 0) this.tomberSelle(); }
  entamer(q) { if (this.selle && q > 0.15) { this.selle -= this.selleMax * 0.12; if (this.selle <= 0) this.tomberSelle(); return; } super.entamer(q); }
  marcher(dt) { this.geste(this.selle ? 'rene' : 'repos'); if (this.selle) this.roder(dt, 16, 13 * this.w, 1, 5); else this.roder(dt, 13, 5.5, 0.9); }
  choisir() { const l = this.k.l; return this.selle ? this.pioche([['cavale', 3], ['charge', l > 8 ? 2.6 : 1], ['dynamite', 1.6], ['lasso', l < 24 ? 1.6 : 0]]) : this.pioche([['degaine', l < 40 ? 3 : 0], ['rafale', 2.2], ['dynamite', 1.4], ['lasso', l < 22 ? 2 : 0], ['roulade', l < 9 ? 3 : 0.8]]); }
  canon() { return this.pan.arme.localToWorld(v3(0, 0.08, 0.55)); }
  /* Au galop, une balle à chaque foulée. */
  cavale(dt) { this.roder(dt, 16, 14 * this.w, 1, 5); this.geste('vise', 16); const n = this.p2 ? 7 : 5, i = Math.floor((this.tw - 0.35) / 0.42); if (i >= this.n && this.n < n) { this.n++; const b = this.canon(), t = b.distanceTo(JEU.cible()) / 44, d = v3().copy(JEU.cible()).addScaledVector(JEU.vitesse(), t * rand(0, 1)).sub(b).normalize(); JEU.proj.tirer('dard', b, d.multiplyScalar(44), { deg: this.e.deg * 0.5, vie: 2 }); Son.jouer('colt', 0.8); JEU.fx.part.gerbe(b, 5, ['#ffd23d', '#ffffff'], 6, 0.2, 0.4, 0.05, { f: 2.4 }); } if (this.n >= n && this.tw > 0.35 + n * 0.42 + 0.2) this.passer('marche'); }
  charge(dt) { const n = this.p2 ? 3 : 2; this.c = this.n === 0 ? 0 : this.c; this.geste('rene', 12); if (this.n % 2 === 0 && (this.n === 0 || this.tw > 0.25)) { if (this.c >= n) { this.passer('marche'); return; } this.c++; this.n++; this.te = this.tw = 0; this.viserRuee(clamp(this.k.l + 12, 16, 34), 3, 0.7 / this.w); Son.jouer('decolle', 0.35); } else if (this.n % 2 === 1 && this.tw > 0.7) { if (this.p2 && Math.random() < dt * 9) this.piege(this.up, 2.2, 1.1, 0.5, { boum: true }); if (this.ruer(dt, 38, 1, { f: 18, v: 11 })) { this.n++; this.te = 0; } } }
  /* Le duel : la visée te suit, se fige, puis le coup part. Il faut se ruer quand elle se fige. */
  degaine(dt) {
    const T = this.p2 ? [1, 0.55, 0.85, 0.42] : [1.15, 0.6, 0.95], G = 0.3; if (this.n === 0) { this.n = 1; this.c = 0; this.dirV = this.cap.clone(); Son.jouer('cloche', 1); if (!this.dit) { this.dit = true; JEU.ui.annonce('Esquive quand son viseur se fige'); } } const t = T[this.c], o = this.canon(), but = v3().copy(JEU.cible()).sub(o).normalize();
    if (this.tw < t) { this.tourner(this.k.D, 9, dt); this.geste(this.c === 0 && this.tw < 0.6 ? 'holster' : 'vise', 18); this.dirV.lerp(but, 1 - Math.exp(-13 * dt)).normalize(); this.viseur(o, this.dirV, 60, 0.025); this.fige = false; } else { if (!this.fige) { this.fige = true; Son.jouer('vide', 1); } this.viseur(o, this.dirV, 60, 0.075); }
    if (this.tw > t + G) { this.feu(o, this.dirV, 60, 0.85, 1.05, '#ffd23d', 0.2); Son.jouer('colt', 1); JEU.fx.trembler(0.3); this.geste('recul', 40); this.c++; this.te = this.tw = 0; if (this.c >= T.length) this.souffler(1.1); }
  }
  rafale(dt) { this.geste('deux', 16); this.tourner(this.k.D, 6, dt); if (this.top(0, 0)) Son.jouer('arme', 1); const n = this.p2 ? 4 : 3, i = Math.floor((this.tw - 0.5) / 0.5); if (i >= this.n - 1 && this.n <= n && this.tw > 0.5) { const b = this.canon(), d = v3().copy(JEU.cible()).sub(b).normalize(), pair = this.n % 2; this.n++; for (let k = -3; k <= 3; k++) JEU.proj.tirer('dard', b, d.clone().applyAxisAngle(this.up, (k + (pair ? 0 : 0.5)) * 0.25).multiplyScalar(27), { deg: this.e.deg * 0.36, vie: 2.2 }); Son.jouer('colt', 1); } if (this.n > n && this.tw > 0.5 + n * 0.5 + 0.2) this.souffler(0.9); }
  roulade(dt) { this.geste('roule', 20); if (this.n === 0) { this.n = 1; this.rd = v3().crossVectors(this.up, this.k.D).multiplyScalar(this.sens).addScaledVector(this.k.D, -0.6).normalize(); this.cap.copy(this.rd); Son.jouer('dash', 0.8); } if (this.te < 0.42) { this.vit.copy(this.rd).multiplyScalar(21); this.pan.racine.rotation.x = this.te / 0.42 * TAU; this.pan.racine.position.y = 0.4; } else { this.pan.racine.rotation.x = 0; this.pan.racine.position.y = this.h * 1; this.passer(Math.random() < 0.6 ? 'rafale' : 'degaine'); } }
  dynamite(dt) { const n = this.p2 ? 6 : 4; if (this.selle) this.roder(dt, 16, 11, 1, 5); else this.roder(dt, 13, 3, 1); this.geste(this.tw % 0.28 < 0.14 ? 'lance' : 'lanceFin', 24); if (this.tw > 0.35 + this.n * 0.26 && this.n < n) { const j = JEU.joueur, a = tangenteAuHasard(j.up), av = v3().copy(JEU.vitesse()); this.piege(this.n ? glisser(j.up, av.lengthSq() > 4 && this.n % 2 ? av.addScaledVector(j.up, -av.dot(j.up)).normalize() : a, rand(3, 7.5), this.P.R) : j.up, 3.6, 1.7, 0.95, { de: this.centre(v3()), modele: creerDynamite, y: 0.4, maj: p => { if (Math.random() < 0.5) JEU.fx.part.emettre(p.m.position, v3().copy(p.d).multiplyScalar(3), '#ffe23d', 0.25, 0.3, 0.05, { f: 2.6 }); }, f: 15, v: 11 }); this.n++; Son.jouer('dash', 0.5); } if (this.n >= n && this.tw > 0.35 + n * 0.26 + 0.4) this.passer('marche'); }
  /* Lasso : s'il t'attrape, il te ramène à portée de botte. */
  lasso(dt) {
    const J = JEU, j = J.joueur, o = this.canon(), lien = (b, e = 0.09) => J.rayons.trait(o, b, '#ff8a3a', e, 0.035);
    if (this.n === 0) { this.tourner(this.k.D, 9, dt); this.geste('lance', 10); const c = this.bouche(-0.4, this.hTete + 0.7, 0), a = this.t * 14; for (let i = 0; i < 4; i++) { const p = u => c.clone().addScaledVector(this.cap, Math.cos(u) * 1.3).addScaledVector(v3().crossVectors(this.up, this.cap), Math.sin(u) * 1.3); J.rayons.trait(p(a + i * 1.57), p(a + (i + 1) * 1.57), '#ff8a3a', 0.09, 0.035); } if (this.top(0, 0.75)) { this.o0 = o.clone(); this.dirV = v3().copy(J.cible()).sub(o).normalize(); this.ll = 0; Son.jouer('fouet', 1); } }
    else if (this.n === 1) { this.geste('lanceFin', 30); this.ll += 42 * dt; const b = this.o0.clone().addScaledVector(this.dirV, this.ll); lien(b); J.fx.part.emettre(b, v3(), '#ffd9a0', 0.15, 0.7, 0.4, { f: 2 }); let mur = J.murs.some(m => m.touche(this.o0, this.dirV, this.ll) >= 0); if (this.enFace() && !mur && b.distanceTo(j.c) < 1.35) { if (j.dash > -0.07) { this.esquivee(); this.n = 3; this.te = 0; } else { this.n = 2; this.te = 0; Son.jouer('accroche', 1); J.ui.annonce('Il te tient'); } } else if (this.ll > 26 || mur) { this.n = 3; this.te = 0; } }
    else if (this.n === 2) { lien(j.c.clone()); this.tourner(this.k.D, 12, dt); if (this.k.l > 2.8 && this.te < 0.9 && this.enFace()) { j.v.copy(this.k.D).multiplyScalar(-27); j.elan = 0.15; } else { this.geste('brise', 30); if (this.k.l < 5) { this.contact = 0; this.arc(4.5, 1.6, 0.9, { c: '#ffd23d', f: 19, v: 12, son: 'boum' }); } this.souffler(0.7); } }
    else this.souffler(1.4);
  }
  muer(dt) { const a = this.n; if (a === 0) { this.dit2 = true; Son.jouer('fouet', 1); } super.muer(dt); }
  transformer() { this.selleMax *= 0.8; this.monter(this.selleMax); this.turbo = true; }
  animer(dt) {
    super.animer(dt); const s = this.m.selle; if (!s.visible) return; const v = this.vite || this.vit.length(), r = clamp(v / 14); this.pas = (this.pas || 0) + dt * (4 + v * 0.75) * (v > 0.5 ? 1 : 0); const g = Math.abs(Math.sin(this.pas)) * 0.2 * r; s.corps.position.y = g; this.pan.racine.position.y = this.h + g; s.corps.rotation.x = r * 0.12; s.cou.rotation.x = 0.2 + r * 0.35 + Math.sin(this.pas * 2) * 0.08; if (this.vite || this.etat === 'cavale') this.cap.normalize();
    s.pattes.forEach((m, i) => { const f = this.pas + i * Math.PI; m.c.set(m.k * 0.36, 0.08 + Math.max(0, -Math.sin(f)) * 0.55 * r, -0.05 + Math.cos(f) * 0.8 * r); if (this.alt > 0.3) m.c.set(m.k * 0.5, 0.35, i ? 0.4 : -0.3); m.h.y = 1.5 + g; m.poser(m.h, m.c, _pp.set(0, 0, -1)); m.pied.position.copy(m.c); }); if (this.turbo) [-1, 1].forEach(k => JEU.fx.part.emettre(this.bouche(k * 0.42, 1.65, -1.3), v3().copy(this.cap).multiplyScalar(-9), pioche(['#5affe0', '#ffffff', '#ff8a3a']), 0.25, 0.8, 0.1, { f: 2.2 }));
  }
}

/* ---------- Givrale : Dame Boréale. Elle ne touche jamais le sol : pluie d'orbes, rayon qui suit, aiguilles sous tes pieds. ---------- */
class Sorciere extends Maitre {
  constructor(P, d, o = {}) { super(P, d, { ...o, ech: 1.75 }, { nom: 'Dame Boréale', r: 0.7, yc: 1.05, deg: 17, pv: 3300, c: '#8ff0ff', trace: '#2a6cff', couleurs: ['#8ff0ff', '#ffffff', '#3a6fd8', '#bfeaff'], modele: creerSorciere, mue: ['Nuit polaire', 'Sa lune t’attire : cours, ne t’arrête plus'], moral: 0.3, hTete: 1.95, repos: 0.75 }); this.nu = new Nuee(P, '#4a9dff'); this.vol = true; }
  base(dt) { super.base(dt); this.nu.maj(dt, this); if (this.p2 && !this.mort) this.graviter(dt); }
  /* La lune tire doucement tout le monde vers elle. */
  graviter(dt) { const j = JEU.joueur; if (!this.enFace() || this.etat === 'brise' || this.k.l > 34 || this.k.l < 3 || j.dash > 0) return; j.v.addScaledVector(this.k.D, -13 * dt * (j.auSol ? 1.5 : 1)); if (Math.random() < dt * 12) JEU.fx.part.emettre(j.pos.clone().addScaledVector(j.up, rand(0.1, 2)), v3().copy(this.k.D).multiplyScalar(-9), '#bfeaff', 0.6, 0.25, 0.05, { f: 2 }); }
  marcher(dt) { this.geste('repos', 6); this.flotter(dt, 2.2); this.roder(dt, 16, 5, 0.8, 6); if (this.k.l < 6.5 && this.enFace() && this.te > 0.25) this.passer('eclat'); }
  flotter(dt, h) { this.alt = amorti(this.alt, h + Math.sin(this.t * 1.7) * 0.35, 2.4, dt); }
  choisir() { const l = this.k.l; if (l > 34) return 'eclat'; return this.pioche([['spirale', 2.6], ['aiguilles', 2.4], ['rayon', 2.2], ['cage', 1.8], ['pulsation', l < 22 ? 1.8 : 0.4]]); }
  /* Trop près d'elle : tout éclate, et elle reparaît plus loin. */
  eclat(dt) { const J = JEU; this.flotter(dt, 1.4); this.geste('appelle', 14); if (this.top(0, 0)) this.si.rond(this.up, 5.5, 0.7 / this.w); if (this.top(1, 0.7)) { if (this.k.l < 9) this.zone(this.up, 5.5, 0.9, { f: 18 }); Son.jouer('gel', 1); J.fx.part.gerbe(this.centre(v3()), 30, ['#ffffff', '#8ff0ff'], 11, 0.7, 0.5, 0.05, { f: 1.8 }); this.cache = true; this.m.visible = false; } if (this.top(2, 1.05)) { const j = J.joueur, a = v3().crossVectors(j.up, this.k.D).multiplyScalar(this.sens).addScaledVector(this.k.D, -0.4).normalize(); this.up.copy(glisser(j.up, a, 17, this.P.R)); this.P.point(this.up, this.alt, this.pos); this.k = this.vers(); this.cap.copy(this.k.D); this.finir(); J.fx.part.gerbe(this.centre(v3()), 30, ['#ffffff', '#8ff0ff'], 8, 0.7, 0.5, 0.05, { f: 1.8 }); this.passer('marche'); this.attente = 0.3; } }
  spirale(dt) {
    this.flotter(dt, 3); this.geste('tourne', 9); this.cap.applyAxisAngle(this.up, dt * 3.2); const pas = 0.13, fin = this.p2 ? 4.2 : 3.4; this.pan.vite = 4; if (this.tw > 0.55 && this.tw < fin) { this.ts = (this.ts || 0) - dt; if (this.ts < 0) { this.ts = pas / this.w; this.an = (this.an || 0) + 0.27; const b = this.p2 ? 4 : 3; if ((this.no = (this.no || 0) + 1) % 8 < 4) for (let i = 0; i < b; i++) this.nu.jeter(this.up, tangenteFixe(this.up).applyAxisAngle(this.up, this.an * (this.sens) + i / b * TAU), 9.5, this.e.deg * 0.55, { s: 1.2, vie: 3.6 }); if (this.p2 && this.no % 10 === 0) for (let i = 0; i < 12; i++) this.nu.jeter(this.up, tangenteFixe(this.up).applyAxisAngle(this.up, i / 12 * TAU + this.te), 6, this.e.deg * 0.55, { s: 1.2, vie: 4.4, r: 0.6 }); if (Math.random() < 0.35) Son.jouer('gel', 0.25); } } if (this.tw > fin + 0.3) { this.pan.vite = 1.1; this.souffler(0.9); }
  }
  /* Une file de pointes sort du sol et court vers toi. */
  aiguilles(dt) {
    this.flotter(dt, 1.2); const v = this.p2 ? 3 : 2; this.geste(this.tw % 0.95 < 0.5 ? 'appelle' : 'plante', 16); this.tourner(this.k.D, 8, dt);
    if (this.n < v && this.tw > 0.5 + this.n * 0.95) { this.n++; const D = this.k.D.clone(), L = clamp(this.k.l + 9, 14, 34), h = this.up.clone(), P = this.P, tirs = this.p2 ? [-0.24, 0, 0.24] : this.n === 2 ? [-0.14, 0.14] : [0]; Son.jouer('gel', 1); tirs.forEach(a => { const dir = D.clone().applyAxisAngle(h, a); for (let s = 3, i = 0; s < L; s += 2.5, i++) { const d = glisser(h, dir, s, P.R); this.piege(d, 1.55, 0.4 + i * 0.065, 0.85, { boum: false, simple: true, f: 5, v: 12, fin: p => this.pointe(p.d) }); } }); }
    if (this.n >= v && this.tw > 0.5 + v * 0.95 + 0.3) this.souffler(0.6);
  }
  pointe(d) { const P = this.P, m = objetLance('pointe', a => { a.add(cone(0.5, 2.3, 6), '#dff6ff', { p: [0, 0.95, 0], bas: '#5fb8f0', haut: '#ffffff', lum: 0.5 }); [[0.5, 0.35], [-0.45, -0.4], [0.1, -0.55]].forEach(([x, z]) => a.add(cone(0.26, 1.4, 5), '#bfeaff', { p: [x, 0.5, z], r: [z * 0.7, 0, -x * 0.7], bas: '#5fb8f0', lum: 0.4 })); }); P.point(d, -0.1, m.position); m.quaternion.setFromUnitVectors(_Y, d); m.rotateY(rand(0, 6)); JEU.sc.add(m); Son.jouer('gel', JEU.volume(m.position) * 0.4); this.si.l.push({ m, M: null, t: 0, d: 0.75, f: k => { m.scale.set(1, Math.max(0.02, Math.min(1, k * 9) * clamp((1 - k) * 5)), 1); }, fin: true }); }
  rayon(dt) {
    this.flotter(dt, 2.4); this.geste('vise', 10); const o = this.pan.arme.localToWorld(v3(0, 0, 1.4)), but = v3().copy(JEU.joueur.pos).addScaledVector(JEU.joueur.up, 0.9).sub(o).normalize(), T = 0.95, F = this.p2 ? 4.3 : 3.3; if (this.n === 0) { this.n = 1; this.dirV = but.clone(); Son.jouer('visee', 1); } const feu = this.tw > T; this.tourner(this.k.D, 5, dt);
    /* Le rayon tourne moins vite que toi : cours dans le même sens. */
    const an = Math.acos(clamp(this.dirV.dot(but), -1, 1)); if (an > 0.001) { const pas = Math.min(an, (feu ? (this.p2 ? 0.52 : 0.42) : this.tw > T - 0.32 ? 0 : 4) * dt * this.w); this.dirV.applyAxisAngle(v3().crossVectors(this.dirV, but).normalize(), pas); }
    if (!feu) { this.viseur(o, this.dirV, 55, 0.03 + 0.03 * Math.sin(this.te * 40)); return; } let bout = 55; for (const m of JEU.murs) { const t = m.touche(o, this.dirV, bout); if (t >= 0) { bout = t; m.blesser(190 * dt); } } const P = this.P; for (let t = 4; t < bout; t += 2) if (P.altitude(_i1.copy(o).addScaledVector(this.dirV, t)) < 0) { bout = t; break; } const f = o.clone().addScaledVector(this.dirV, bout); JEU.rayons.trait(o, f, '#6fdcff', 0.42, 0.035); JEU.rayons.trait(o, f, '#ffffff', 0.18, 0.035); JEU.fx.part.gerbe(f, 2, ['#ffffff', '#8ff0ff'], 7, 0.4, 0.7, 0.05, { f: 2 }); if (Math.random() < dt * 14) Son.jouer('laser', JEU.volume(f) * 0.4);
    const q = v3().copy(JEU.joueur.c).sub(o), a = q.dot(this.dirV); if (a > 0 && a < bout + 1 && Math.sqrt(Math.max(0, q.lengthSq() - a * a)) < 0.95) this.frappe(0.6, 0, 0, this.dirV); if (this.tw > F) this.souffler(1);
  }
  /* Trois couronnes de pointes se referment, avec une ouverture d'un côté. */
  cage(dt) {
    this.flotter(dt, 3); this.geste('appelle', 10); const j = JEU.joueur, P = this.P; if (this.top(0, 0.4)) { const c = j.up.clone(), n = 15, porte = Math.floor(rand(0, n)), t = tangenteFixe(c); for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const e = (i - porte + n) % n; if (e < 3) continue; this.piege(glisser(c, t.clone().applyAxisAngle(c, i / n * TAU), 7 - r * 2.6, P.R), 1.5, 0.75 + r * 0.55, 0.85, { boum: false, simple: true, f: 4, v: 12, fin: p => this.pointe(p.d) }); } JEU.ui.annonce('Le cercle se referme : sors-en'); Son.jouer('gel', 1); } if (this.p2 && this.top(1, 1.6)) for (let i = 0; i < 4; i++) this.rav.roche(glisser(j.up, tangenteAuHasard(j.up), i ? rand(3, 8) : 0, P.R), this.e.deg * 0.8, 3.2); if (this.tw > 2.6) this.passer('marche');
  }
  pulsation(dt) { const n = this.p2 ? 4 : 3, T = this.p2 ? 0.7 : 0.85; this.flotter(dt, this.tw % T < T * 0.5 ? 3 : 0.4); this.geste(this.tw % T < T * 0.6 ? 'appelle' : 'plante', 18); this.tourner(this.k.D, 5, dt); if (this.n < n && this.tw > 0.55 + this.n * T) { this.n++; this.rav.onde(this.up, this.e.deg * 0.75, 30); Son.jouer('gel', 1); } if (this.n >= n && this.tw > 0.55 + n * T) this.souffler(1.1); }
  transformer() { this.pan.lune.visible = true; }
  finir() { super.finir(); if (this.pan) this.pan.vite = 1.1; }
  jeter() { this.nu.retirer(); super.jeter(); }
}

/* ---------- Sucrelin : Ouistiti Ier. Son bâton s'allonge, ses doubles t'encerclent, puis il devient géant. ---------- */
class Copie {
  constructor(R, d, i) { Object.assign(this, { R, P: R.P, d: d.clone(), up: d.clone(), alerte: true, vol: true, camp: -7, vu: 0, flash: 0, t: 0, gel: 0, type: 'copie', etourdi: 0, i }); this.e = { nom: 'Copie', r: 0.75 * R.ech, yc: R.e.yc, prime: 0, deg: 0 }; this.m = creerSinge(true); this.m.scale.setScalar(R.ech); this.pan = this.m.pantin; this.cap = v3(1, 0, 0); this.pos = this.P.point(d, 0); this.pv = this.max = 1; JEU.sc.add(this.m); }
  centre(s) { return s.copy(this.pos).addScaledVector(this.up, this.e.yc); } distance(p) { return this.centre(_i3).distanceTo(p) - this.e.r; } alerter() {} arracher() {}
  touche(a, dir, L, r) { const t = rayonSphere(a, dir, L, this.centre(_i1), this.e.r + r); return t < 0 ? null : { t, crit: false }; }
  blesser() { this.mourir(); }
  maj(dt) { this.t += dt; this.pan.maj(dt, 0, 0, this.sol !== false); this.m.position.copy(this.pos); repere(this.up, this.cap, this.m.quaternion); }
  mourir() { if (this.mort) return; this.mort = true; JEU.fx.part.gerbe(this.centre(v3()), 22, ['#fff3fb', '#ffb0dc', '#ffd23d'], 6, 0.7, 0.9, 0.2, { f: 1.2, frein: 2 }); Son.jouer('pouf', 0.8); this.oter(); }
  oter() { JEU.sc.remove(this.m); this.m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.m.mat.dispose(); }
  retirer() { if (!this.mort) { this.mort = true; this.oter(); } }
}
const creerBonbonBombe = () => objetLance('bonbon', a => { a.add(boule(0.42, 16), '#ff5fae', { haut: '#ffd0ec' }); [-1, 1].forEach(s => a.add(cone(0.28, 0.4, 8), '#5affe0', { p: [s * 0.55, 0, 0], r: [0, 0, s * Math.PI / 2] })); a.add(tore(0.42, 0.05, 18, 6), '#ffe23d', { lum: 1.2 }); });
class Singe extends Maitre {
  constructor(P, d, o = {}) { super(P, d, { ...o, ech: 1.6 }, { nom: 'Ouistiti Ier', r: 0.62, yc: 0.95, deg: 19, pv: 3500, c: '#ffc23d', couleurs: ['#ffd23d', '#d8342f', '#c4702c', '#ffb0dc'], modele: () => creerSinge(false), mue: ['Aussi grand qu’une montagne', 'Son bâton porte plus loin : garde tes sauts'], moral: 0.3, hTete: 1.42 }); this.lb = this.lc = 1; this.liste = []; }
  /* Longueur du bâton devant ses mains, en mètres. */
  baton(m, k = 30) { this.lb = Math.max(1, m / this.ech); this.kb = k; }
  animer(dt) { super.animer(dt); this.lc = amorti(this.lc, this.lb, this.kb || 20, dt); const l = this.pan.lame; l.scale.z = (this.lc + 1) / 2; l.position.z = (this.lc - 1) / 2; const g = this.p2 ? 1.35 : 1; l.scale.x = l.scale.y = g * (1 + clamp((this.lc - 1) / 9) * 0.6); if (this.ech !== this.echB && this.p2) { this.ech = amorti(this.ech, this.echB, 3, dt); this.m.scale.setScalar(this.ech); this.e.r = 0.62 * this.ech; this.e.yc = 0.95 * this.ech; } this.pan.nuage.visible = this.alt > 1.2 && this.surNuage; }
  marcher(dt) { this.geste('repos'); this.baton(1); this.descendre(dt); this.surNuage = false; this.roder(dt, this.p2 ? 11 : 8, this.p2 ? 6 : 6.5, 1); }
  choisir() { const l = this.k.l; if (l > 30) return 'nuee'; return this.pioche([['balaie', l < 15 ? 3 : 0.5], ['pilon', 2.6], ['pique', 2.4], ['copies', this.p2 ? 1.2 : 2], ['nuee', 1.8]]); }
  /* Le bâton balaie tout le tour à hauteur de genou : on le saute. */
  balaie(dt) {
    const L = this.p2 ? 16 : 11.5, T = 0.72, tours = this.p2 ? 3 : 2, tour = this.p2 ? 0.82 : 0.72, w = this.tw; if (this.top(0, 0)) { this.si.rond(this.up, L, T / this.w); Son.jouer('fouet', 0.8); this.ca = null; } if (w < T) { this.geste('balaiePrep', 10); this.tourner(this.k.D, 8, dt); this.baton(L * 0.5, 6); return; }
    this.geste('balaie', 26); this.baton(L, 26); const a = dt * this.w * TAU / tour; this.cap.applyAxisAngle(this.up, a); const D = this.vers(), x = v3().crossVectors(this.cap, D.D).dot(this.up), an = Math.atan2(x, this.cap.dot(D.D)); if (this.ca !== null && this.ca > 0 && an <= 0 && this.ca - an < 1.6 && D.l < L + 0.5 && JEU.joueur.haut < 1.05) this.frappe(0.95, 15, 9, v3().crossVectors(this.up, this.cap)); this.ca = an;
    const b = this.P.point(glisser(this.up, this.cap, L * 0.92, this.P.R), 0.8); JEU.fx.part.emettre(b, v3(), '#ffd23d', 0.3, 0.9, 0.1, { f: 2 }); this.ts = (this.ts || 0) - dt; if (this.ts < 0) { this.ts = 0.17; Son.jouer('lame', 0.5); this.si.taille(this.P.point(this.up, 0.85), this.up, this.cap, L, 0, 1, '#ffc23d', 0.2, 0.6); } if (w > T + tour * tours) { this.baton(1); this.souffler(1); }
  }
  /* Le bâton grandit vers le ciel, puis s'abat en ligne droite. */
  pilon(dt) {
    const n = this.p2 ? 3 : 2, T = this.p2 ? 0.72 : 0.8, L = clamp(this.k.l + 5, 10, this.p2 ? 30 : 22); this.c = this.n === 0 ? 0 : this.c;
    if (this.n % 2 === 0) { if (this.n && this.tw < 0.3) { this.geste('abat', 30); return; } if (this.c >= n) { this.baton(1, 8); this.souffler(1.25); return; } this.c++; this.n++; this.te = this.tw = 0; this.viserRuee(L, this.p2 ? 3 : 2.1, T / this.w); Son.jouer('ressort', 0.6); }
    else { if (this.tw < T) { this.geste('leve', 13); this.baton(this.r.L, 9); } else { this.geste('abat', 60); this.baton(this.r.L, 60); this.frapperBande(1.15); this.n++; this.te = 0; } }
  }
  frapperBande(deg) { const J = JEU, r = this.r, P = this.P; for (let s = 2; s < r.L; s += 1.7) { const p = P.point(glisser(r.d, r.dir, s, P.R), 0.3); J.fx.poussiere(p, P.def.sol, 3, 1); J.fx.part.gerbe(p, 3, ['#ffd23d', '#ff8a5a'], 7, 0.4, 0.35, 0.05, { f: 1.6, g: 12 }); } Son.jouer('boum', 1); J.fx.trembler(0.8); const x = this.dansBande(r.d, r.dir, r.large); J.murs.forEach(m => { const q = this.P.haut(m.pos, v3()), y = v3().copy(m.pos).sub(P.point(r.d, 0, _i1)); if (y.dot(r.dir) > 0 && y.dot(r.dir) < r.L && Math.abs(y.dot(v3().crossVectors(r.d, r.dir))) < r.large) m.blesser(260); }); if (x !== null && x > 0 && x < r.L + 0.6 && J.joueur.haut < 3) this.frappe(deg, 10, 11); if (this.p2) this.rav.onde(glisser(r.d, r.dir, r.L * 0.5, P.R), this.e.deg * 0.7, 22, true); }
  pique(dt) { const n = this.p2 ? 5 : 4, T = this.n < 2 ? 0.6 : 0.4, c = this.n >> 1; if (this.n % 2 === 0) { if (this.n && this.tw < 0.16) { this.geste('pique', 60); return; } if (c >= n) { this.baton(1); this.souffler(0.9); return; } this.n++; this.te = this.tw = 0; this.baton(1, 40); this.viserRuee(this.p2 ? 28 : 21, this.p2 ? 2 : 1.3, T / this.w); } else if (this.tw < T) this.geste('arme', 18); else { this.geste('pique', 60); this.baton(this.r.L, 70); Son.jouer('lame', 1); const x = this.dansBande(this.r.d, this.r.dir, this.r.large); if (x !== null && x > 0 && x < this.r.L + 0.5 && JEU.joueur.haut < 2.4) this.frappe(0.75, 17, 6, this.r.dir); JEU.fx.part.gerbe(this.P.point(glisser(this.r.d, this.r.dir, this.r.L, this.P.R), 1.2), 8, ['#ffd23d', '#ffffff'], 7, 0.35, 0.5, 0.05, { f: 2.4 }); this.n++; this.te = 0; } }
  /* Il s'arrache des poils et souffle dessus. Seul le vrai porte la couronne. */
  doubler(n) { const J = JEU, j = J.joueur, c = j.up.clone(), t = tangenteAuHasard(c), place = Math.floor(rand(0, n)); this.ordre = []; for (let i = 0; i < n; i++) { const d = glisser(c, t.clone().applyAxisAngle(c, i / n * TAU), 10, this.P.R); if (i === place) { this.up.copy(d); this.P.point(d, 0, this.pos); this.ordre.push(this); } else { const k = new Copie(this, d, i); this.liste.push(k); J.ennemis.push(k); this.ordre.push(k); } J.fx.part.gerbe(this.P.point(d, 1.5), 16, ['#fff3fb', '#ffb0dc'], 5, 0.7, 1, 0.2, { f: 1.1, frein: 2 }); } this.ordre.sort(() => Math.random() - 0.5); }
  /* Les doubles sautent à tour de rôle sur le joueur ; toucher le vrai arrête tout. */
  copies(dt) {
    const J = JEU, P = this.P, n = this.p2 ? 6 : 5; if (this.n === 0) { this.n = 1; this.liste = []; this.doubler(n); this.c = 0; this.saute = null; Son.jouer('pouf', 1); J.ui.annonce('Le vrai porte la couronne'); this.te = this.tw = 0; }
    const l = [this, ...this.liste.filter(c => !c.mort)]; l.forEach(c => { if (this.saute && this.saute.o === c) return; const D = v3().copy(J.cible()).sub(c.pos); D.addScaledVector(c.up, -D.dot(c.up)).normalize(); c.cap.lerp(D, 1 - Math.exp(-8 * dt)).normalize(); c.pan.geste('repos'); });
    const S = this.saute; if (S && S.o.mort) { this.saute = null; return; }
    if (S) { S.t += dt * this.w; const k = clamp((S.t - 0.35) / 0.55), o = S.o; o.pan.geste(S.t < 0.35 ? 'arme' : k < 0.85 ? 'plonge' : 'abat', 20); if (S.t > 0.35) { o.up.copy(glisser(S.a, S.T, S.L * k, P.R)); const alt = Math.sin(k * Math.PI) * 4.5; if (o === this) this.alt = alt; o.sol = alt < 0.2; P.point(o.up, alt, o.pos); } if (k >= 1) { if (o === this) this.alt = 0; this.zone(o.up, 3.2, 0.85, { v: 10 }); Son.jouer('boum', 0.6); this.saute = null; this.te = 0; if (o !== this) o.mourir(); } return; }
    if (this.tw > (this.c ? 0.2 : 0.7)) { let o = this.ordre[this.c++]; while (o && o.mort) o = this.ordre[this.c++]; if (!o) { this.finir(); this.souffler(1.1); return; } const a = o.up.clone(), b = J.joueur.up.clone(), T = v3().copy(b).addScaledVector(a, -b.dot(a)).normalize(), L = Math.max(0, Math.acos(clamp(a.dot(b), -1, 1)) * P.R - 0.6); this.saute = { o, t: 0, a, T, L }; o.cap.copy(T); this.si.rond(glisser(a, T, L, P.R), 3.2, 0.9 / this.w); }
  }
  blesser(d) { const c = this.etat === 'copies' && this.n > 0; super.blesser(d); if (!c || this.mort || this.etat !== 'copies') return; this.vrai = (this.vrai || 0) + d; if (this.vrai > this.max * 0.035) { this.vrai = 0; JEU.ui.annonce('C’était lui : il est sonné'); this.alt = 0; this.finir(); this.passer('brise'); this.duree = 2.2; Son.jouer('casse', 1); } }
  nuee(dt) {
    const J = JEU, h = this.p2 ? 9 : 7.5, n = this.p2 ? 9 : 7, w = this.tw; this.surNuage = true; this.geste(w < 3 ? 'nuee' : 'plonge', 10); if (w < 3.2) { this.alt = amorti(this.alt, h, 3, dt); this.roder(dt, 13, 12, 1, 5); if (this.n < n && w > 0.7 + this.n * 0.3) { this.n++; const j = J.joueur, a = tangenteAuHasard(j.up); this.piege(this.n % 3 === 1 ? j.up : glisser(j.up, a, rand(2.5, 8), this.P.R), 3.2, 1.35, 0.8, { de: this.centre(v3()), modele: creerBonbonBombe, y: 0.5, arc: 2 }); Son.jouer('ressort', 0.4); } if (w > 3) { this.s = this.si.rond(J.joueur.up, this.p2 ? 6.5 : 4.6, 0.85 / this.w); this.dc = J.joueur.up.clone(); this.da = this.up.clone(); this.ha = this.alt; this.te = 3.2 / this.w; this.tw = 3.2; } return; }
    const k = clamp((w - 3.2) / 0.85), an = Math.acos(clamp(this.da.dot(this.dc), -1, 1)); if (an > 0.001) { const T = v3().copy(this.dc).addScaledVector(this.da, -this.dc.dot(this.da)).normalize(); this.up.copy(glisser(this.da, T, an * this.P.R * Math.min(1, k * 1.05), this.P.R)); } this.alt = this.ha * (1 - k * k * k) + Math.sin(k * Math.PI) * 5; this.P.point(this.up, this.alt, this.pos); this.baton(3, 20); if (k >= 1) { this.alt = 0; this.surNuage = false; this.zone(this.dc, this.p2 ? 6.5 : 4.6, 1.15, { v: 12 }); if (this.p2) this.rav.onde(this.dc, this.e.deg * 0.7, 24); Son.jouer('boum', 1); J.fx.trembler(0.8); this.souffler(1.2); }
  }
  finir() { super.finir(); if (this.liste) { this.liste.forEach(c => { if (!c.mort) c.mourir(); }); this.liste = []; } this.saute = null; this.lb = 1; this.surNuage = false; }
  jeter() { (this.liste || []).forEach(c => c.retirer()); this.liste = []; super.jeter(); }
  transformer() { this.echB = this.ech * 1.8; this.e.deg *= 1.12; }
}

/* ---------- Fournaise : Enclume et Clou. Deux adversaires à la fois ; le dernier debout hérite de l'autre. ---------- */
class Forge extends Maitre {
  constructor(P, d, o, f, G) { super(P, d, o, f); this.groupe = G; G.l.push(this); }
  get autre() { return this.groupe.l.find(x => x !== this); }
  /* Pas de deuxième phase à mi-vie : elle vient quand l'autre tombe. Un seul coup lourd à la fois : l'autre tourne et attend son tour. */
  peut() { const a = this.autre; return !a || a.mort || ['marche', 'souffle', 'brise', 'arrive'].includes(a.etat); }
  mourir() {
    if (this.mort) return; const a = this.autre; if (!a || a.mort) { super.mourir(); return; } this.mort = true; this.pv = 0; this.jeter(); const J = JEU, c = this.centre(v3()); J.fx.explosion(c, 2.4, ['#ffffff', ...this.couleurs.slice(0, 2)], { debris: 18, couleurs: this.couleurs }); Son.jouer('casse', 1); J.butins.lacher('coeur', c, 1); J.butins.lacher('bouclier', c, 1); J.butins.lacher('cristal', c, 12); J.sc.remove(this.m); this.m.mat.dispose(); J.ennemis = J.ennemis.filter(e => !e.mort); a.heriter();
  }
  heriter() { this.finir(); this.alt = 0; this.pv = Math.min(this.max, this.pv + this.max * 0.35); this.groupe.max = Math.max(1, this.pv); this.passer('mue'); }
}
class Forgeronne extends Forge {
  constructor(P, d, o, G) { super(P, d, { ...o, ech: 2.3 }, { nom: 'Enclume', r: 0.78, yc: 0.95, deg: 23, pv: 2400, c: '#ff7a1f', couleurs: ['#ff7a1f', '#4a4f78', '#ffc23d', '#a9b4e0'], modele: creerEnclume, mue: ['Enclume est furieuse', 'Elle a ramassé les clous de son frère'], moral: 0.42, hTete: 1.6, repos: 1.1 }, G); }
  marcher(dt) { this.geste('repos', 6); this.roder(dt, 6, 4.2, 0.5, 4); }
  choisir() { const l = this.k.l, a = this.autre; return this.pioche([['marteau', l < 15 ? 3 : 1], ['tournoie', 2.2], ['enclumes', l > 9 ? 2 : 0.8], ['batte', a && !a.mort && a.etat === 'marche' && a.pos.distanceTo(this.pos) < 26 ? 3 : 0], ['clous', this.p2 ? 2.6 : 0]]); }
  marteau(dt) { const n = this.p2 ? 4 : 2, T = this.p2 ? 0.75 : 0.95, i = Math.floor(this.tw / T), k = this.tw - i * T; if (i >= n) { this.souffler(1.1); return; } if (k < T * 0.55) { this.tourner(this.k.D, 5, dt); if (this.k.l > 5) this.vit.copy(this.cap).multiplyScalar(clamp(this.k.l - 4, 0, 11)); } this.geste(k < T * 0.72 ? 'leve' : 'abat', k < T * 0.72 ? 9 : 50); if (this.n === i * 2 && k > T * 0.35) { this.n++; this.dm = glisser(this.up, this.cap, 4.4 + clamp(this.k.l - 4, 0, 11) * T * 0.2, this.P.R); this.sm = this.si.rond(this.dm, 3.8, T * 0.45 / this.w); } if (this.sm && k < T * 0.55) { this.dm = glisser(this.up, this.cap, 4.4, this.P.R); this.sm.vers(this.dm); } if (this.n === i * 2 + 1 && k > T * 0.8) { this.n++; this.sm = null; this.zone(this.dm, 3.8, 1.2, { f: 16, v: 12 }); this.rav.onde(this.dm, this.e.deg * 0.7, 26); Son.jouer('boum', 1); } }
  tournoie(dt) { const F = this.p2 ? 4 : 3.2, w = this.tw; if (w < 0.7) { this.geste('tourPrep', 8); this.tourner(this.k.D, 5, dt); if (this.top(0, 0)) this.si.rond(this.up, 5.6, 0.7 / this.w); return; } this.geste('tour', 20); this.cap.applyAxisAngle(this.up, dt * 13); this.vit.copy(this.k.D).multiplyScalar((this.p2 ? 8.2 : 6.8) * this.w); this.ts = (this.ts || 0) - dt; if (this.ts < 0) { this.ts = 0.15; this.si.taille(this.P.point(this.up, 1.6), this.up, this.cap, 5.6, 0, 1, '#ff9a4a', 0.2, 0.7); Son.jouer('lame', 0.5); } if (this.k.l < 5 && JEU.joueur.haut < 3.2) this.frappe(0.85, 19, 10); if (w > F) this.souffler(1.8, 'Elle a le tournis : c’est le moment'); }
  enclumes(dt) { this.geste(this.tw % 0.4 < 0.2 ? 'leve' : 'abat', 16); this.tourner(this.k.D, 5, dt); const n = this.p2 ? 9 : 6; if (this.n < n && this.tw > 0.4 + this.n * 0.22) { const j = JEU.joueur; this.n++; this.rav.roche(glisser(j.up, tangenteAuHasard(j.up), this.n % 3 === 1 ? 0 : rand(2.5, 9), this.P.R), this.e.deg * 0.8, 3.4); } if (this.tw > 0.6 + n * 0.22) this.souffler(0.8); }
  clous(dt) { semerClous(this, dt); }
  /* Elle frappe son frère comme une balle. */
  batte(dt) { const a = this.autre; if (!a || a.mort) { this.passer('marche'); return; } this.tourner(this.k.D, 6, dt); this.geste(this.tw < 1.3 ? 'batte' : 'batteFin', this.tw < 1.3 ? 9 : 40); if (this.top(0, 0)) { a.finir(); a.passer('balle'); a.lanceur = this; } if (this.top(1, 1.35)) { Son.jouer('boum', 1); JEU.fx.explosion(a.centre(v3()), 1, ['#ffffff', '#ffc23d']); } if (this.tw > 1.9) this.souffler(0.7); }
  transformer() { this.e.deg *= 1.1; this.vif *= 1.12; }
}
const creerPointe = () => objetLance('clou', a => { a.add(cyl(0.09, 0.09, 1.1, 10), '#c3cbe8', { p: [0, 0.3, 0], bas: '#5a628f' }); a.add(cyl(0.28, 0.28, 0.09, 14), '#ffffff', { p: [0, 0.88, 0], bas: '#9aa4cc' }); a.add(cone(0.09, 0.3, 8), '#ff8a2a', { p: [0, -0.4, 0], r: [Math.PI, 0, 0], lum: 1.4 }); a.add(boule(0.1, 8), '#ff5a1a', { p: [0, 0.98, 0], lum: 2.6 }); });
function semerClous(t, dt) { const n = t.p2 ? 8 : 5; t.roder(dt, 13, 5, 1); t.geste(t.tw % 0.24 < 0.12 ? 'lance' : 'pique', 24); if (t.n < n && t.tw > 0.3 + t.n * 0.17) { const j = JEU.joueur; t.n++; const d = glisser(j.up, tangenteAuHasard(j.up), t.n === 1 ? 0 : rand(2.5, 8), t.P.R); t.piege(d, 2.9, 1.6, 0.75, { de: t.centre(v3()), modele: creerPointe, y: 0.4, arc: 6, vol: 0.55, maj: p => { p.m.quaternion.setFromUnitVectors(_Y, p.d); } }); Son.jouer('dash', 0.4); } if (t.n >= n && t.tw > 0.5 + n * 0.17) t.passer('marche'); }
class Lancier extends Forge {
  constructor(P, d, o, G) { super(P, d, { ...o, ech: 1.55 }, { nom: 'Clou', r: 0.55, yc: 1.05, deg: 18, pv: 1800, c: '#ffb03a', couleurs: ['#ffb03a', '#c3cbe8', '#ff5a3a', '#ffffff'], modele: creerClou, mue: ['Clou s’embrase', 'Il a pris la force de sa sœur'], moral: 0.42, hTete: 1.8, repos: 0.7 }, G); }
  marcher(dt) { this.geste('repos'); this.descendre(dt); this.roder(dt, 11, 7.5, 1); }
  choisir() { const l = this.k.l; return this.pioche([['bond', 2.6], ['estoc', l < 22 ? 3 : 1], ['clous', 1.6], ['seisme', this.p2 ? 2.2 : 0]]); }
  clous(dt) { semerClous(this, dt); }
  estoc(dt) { const n = this.p2 ? 5 : 3, T = this.p2 ? 0.4 : 0.52; this.c = this.n === 0 ? 0 : this.c; if (this.n % 2 === 0) { this.geste('pique', 40); if (this.n && this.tw < 0.12) return; if (this.c >= n) { this.souffler(1); return; } this.c++; this.n++; this.te = this.tw = 0; this.viserRuee(clamp(this.k.l + 4, 8, 17), 1.9, T / this.w); } else if (this.tw < T) this.geste('arme', 18); else { if (this.r.s === 0) Son.jouer('lame', 0.9); this.geste('pique', 50); if (this.ruer(dt, 50, 0.75)) { this.n++; this.te = 0; } } }
  /* Il monte au ciel ; l'ombre te suit, puis se fige. */
  bond(dt) {
    const J = JEU, n = this.p2 ? 3 : 2, w = this.tw; if (this.n % 3 === 0) { this.c = this.n === 0 ? 0 : this.c; if (this.c >= n) { this.souffler(1.3, this.c === n && !this.dit ? 'Sa lance est coincée dans le sol' : null); this.dit = true; return; } this.geste('plonge', 14); this.alt += (26 + this.alt * 5) * dt; if (this.alt > 40) { this.c++; this.n++; this.te = this.tw = 0; this.r2 = this.p2 ? 4.8 : 3.6; this.dc = J.joueur.up.clone(); this.sm = this.si.rond(this.dc, this.r2, 1.15 / this.w); } }
    else if (this.n % 3 === 1) { this.cache = true; if (w < 0.8) { this.dc.lerp(J.joueur.up, 1 - Math.exp(-9 * dt)).normalize(); this.sm.vers(this.dc); } this.up.copy(this.dc); this.alt = 40 * (1 - clamp((w - 0.95) / 0.2)); this.P.point(this.up, this.alt, this.pos); if (w > 1.15) { this.cache = false; this.alt = 0; this.n++; this.te = 0; this.zone(this.dc, this.r2, 1.05, { v: 12 }); if (this.p2) this.rav.onde(this.dc, this.e.deg * 0.6, 20); Son.jouer('boum', 0.9); J.fx.trembler(0.6); } }
    else { this.geste('plonge', 30); if (w > (this.c >= n ? 0.1 : 0.35)) this.n++; }
  }
  seisme(dt) { const n = 3, T = 0.7; this.tourner(this.k.D, 6, dt); this.geste(this.tw % T < T * 0.6 ? 'lance' : 'plonge', 24); this.alt = Math.max(0, Math.sin((this.tw % T) / T * Math.PI) * 2.6); if (this.n < n && this.tw > (this.n + 1) * T) { this.n++; this.rav.onde(this.up, this.e.deg * 0.7, 30); } if (this.n >= n) { this.alt = 0; this.souffler(0.9); } }
  balle(dt) {
    const a = this.lanceur; if (!a || a.mort) { this.passer('marche'); return; } if (this.n === 0) { const b = glisser(a.up, a.cap.clone().applyAxisAngle(a.up, -0.5), 2.6, this.P.R), D = v3().copy(this.P.point(b, 0)).sub(this.pos), l = D.length(); this.geste(l > 1.2 ? 'repos' : 'boule', 14); D.addScaledVector(this.up, -D.dot(this.up)).normalize(); if (l > 1) { this.tourner(D, 12, dt); this.vit.copy(D).multiplyScalar(Math.min(24, l * 9)); } if (a.etat !== 'batte') { this.passer('marche'); return; } if (a.tw > 0.55 && !this.vise) { this.vise = true; this.viserRuee(clamp(this.k.l + 12, 18, 38), 3, 0.8 / this.w); } if (a.tw > 1.35) { this.n = 1; this.vise = false; this.viserRuee(clamp(this.k.l + 12, 18, 38), 3, 0.05, this.r && this.r.dir); } }
    else { this.geste('pique', 40); this.alt = 0.6; if (this.ruer(dt, 58, 1.2, { f: 20, v: 12 })) { this.alt = 0; this.souffler(1.3); } }
  }
  finir() { super.finir(); this.vise = false; }
  transformer() { this.ech *= 1.45; this.m.scale.setScalar(this.ech); this.e.r *= 1.45; this.e.yc *= 1.45; this.e.deg *= 1.2; }
  animer(dt) { super.animer(dt); if (this.p2 && Math.random() < dt * 40) JEU.fx.part.emettre(this.bouche(rand(-0.3, 0.3), rand(0.4, 1.9), rand(-0.3, 0.3)), v3().copy(this.up).multiplyScalar(4), pioche(['#ff5a1a', '#ffc23d']), 0.5, 0.7, 0.05, { f: 2.2 }); }
}
function forgerDuo(P, d, o = {}) {
  const G = { e: { nom: 'Enclume et Clou' + (o.mut ? ' ' + (o.mut.pl || o.mut.nom) : '') }, l: [], etat: 'marche', maitre: true, get garde() { return this.l.reduce((a, x) => x.mort ? a : Math.max(a, x.garde), 0); }, get pv() { return this.l.reduce((a, x) => a + (x.mort ? 0 : Math.max(0, x.pv)), 0); } }, a = new Forgeronne(P, d, o, G), b = new Lancier(P, glisser(d, tangenteAuHasard(d), 7, P.R), o, G); b.alt += 14; G.max = G.pv; a.autres = [b]; return a;
}

/* ---------- Nécroz : ton reflet. Ta tenue, tes armes, tes sauts, tes ruées. ---------- */
class Reflet extends Maitre {
  constructor(P, d, o = {}) {
    super(P, d, { ...o, ech: 1.35 }, { nom: 'Ton Reflet', r: 0.62, yc: 1, deg: 17, pv: 3400, c: '#b05aff', couleurs: ['#b05aff', '#ff3fae', '#2a1850', '#ffffff'], modele: () => { const p = new Perso(JEU.tenue()), g = new THREE.Group(); g.add(p.racine); g.perso = p; g.mat = p.mat; p.mat.u.uLisere.value.set('#d06bff').multiplyScalar(2.2); return g; }, mue: ['Deux contre un', 'Son ombre tire en même temps que lui'], moral: 0.3, hTete: 1.55, repos: 0.55 });
    this.perso = this.m.perso; this.arme = 0; this.vh = 0; this.dashT = 0; this.dashD = 2; this.tour = 0;
  }
  teinter(c) { if (this.brule) c.setRGB(0.6, 0.25, 0.4); else c.setRGB(0.2, 0.14, 0.42); }
  geste() {}
  /* Il esquive comme toi : une ruée, et les balles passent au travers. */
  touche(a, dir, L, r) { return this.dashT > 0 ? null : super.touche(a, dir, L, r); }
  base(dt) { super.base(dt); this.dashT -= dt; this.dashD -= dt; if (this.etat !== 'arrive' && this.etat !== 'brise') { if (this.alt > 0 || this.vh > 0) { this.vh -= 25 * dt; this.alt = Math.max(0, this.alt + this.vh * dt); if (this.alt === 0) this.vh = 0; } } }
  descendre() {}
  bouger(dt, dist, v = 8.5) { this.roder(dt, dist, v, 1, 14); if (this.dashD < 0 && (this.vu > 2.6 || Math.random() < dt * 0.4)) { this.dashD = this.p2 ? 1.5 : 2.2; this.dashT = 0.24; this.sens *= -1; this.dd = v3().crossVectors(this.up, this.k.D).multiplyScalar(this.sens).addScaledVector(this.k.D, clamp((this.k.l - dist) / 8, -0.7, 0.7)).normalize(); Son.jouer('dash', 0.8); } if (this.dashT > 0) { this.vit.copy(this.dd).multiplyScalar(30); JEU.fx.part.emettre(this.centre(v3()), v3(), '#b05aff', 0.3, 1.2, 0.1, { f: 1.5 }); } else if (this.alt === 0 && Math.random() < dt * 0.55) { this.vh = 11; Son.jouer('saut', 0.7); } }
  marcher(dt) { this.bouger(dt, 13); }
  choisir() { const l = this.k.l; return this.pioche([['sulfateuse', 2.6], ['pompe', l < 18 ? 3 : 0.8], ['nova', l > 7 ? 2 : 0.4], ['aiguille', l > 10 ? 2.2 : 0.5], ['trou', 1.8]]); }
  prendre(i) { if (this.arme !== i) { this.arme = i; Son.jouer('arme', 0.8); } }
  gueule() { return this.perso.armes[this.arme].localToWorld(v3().copy(this.perso.armes[this.arme].userData.bouche)); }
  /* L'ombre rejoue le tir depuis l'autre côté. */
  tir(f) { f(this.gueule()); if (this.p2 && this.ombre) f(this.ombre.localToWorld(v3(0, 1.3, 0.8))); }
  sulfateuse(dt) { this.prendre(0); this.bouger(dt, 12, 7); this.tourne = 1; const F = this.p2 ? 2.6 : 2.1; if (this.tw > 0.45 && this.tw < F) { this.ts = (this.ts || 0) - dt; if (this.ts < 0) { this.ts = 0.1; this.tir(b => { const d = v3().copy(JEU.cible()).addScaledVector(JEU.vitesse(), b.distanceTo(JEU.cible()) / 80).sub(b).normalize(); d.applyAxisAngle(this.up, rand(-0.06, 0.06)); JEU.proj.tirer('dard', b, d.multiplyScalar(50), { deg: this.e.deg * 0.18, vie: 1.3 }); }); Son.jouer('plasma', 0.5); this.perso.recul = 0.6; } } if (this.tw > F + 0.2) this.souffler(0.7); }
  pompe(dt) { this.prendre(1); const { D, l } = this.k; if (this.n === 0) { this.tourner(D, 14, dt); this.vit.copy(D).multiplyScalar(l > 5 ? 19 : 0); if (Math.random() < 0.4) JEU.fx.part.emettre(this.centre(v3()), v3(), '#b05aff', 0.3, 1, 0.1, { f: 1.5 }); if (l < 5.5 || this.te > 1) { this.n = 1; this.te = this.tw = 0; this.si.rond(this.up, 6, 0.42 / this.w); Son.jouer('arme', 1); } } else { this.tourner(D, 5, dt); const m = this.p2 ? 3 : 2; if (this.tw > 0.42 + (this.n - 1) * 0.55 && this.n <= m) { this.n++; Son.jouer('pompe', 0.9); this.perso.recul = 1.4; this.tir(b => { const d = v3().copy(JEU.cible()).sub(b).normalize(); for (let i = 0; i < 9; i++) JEU.proj.tirer('dard', b, d.clone().applyAxisAngle(this.up, rand(-0.2, 0.2)).multiplyScalar(48), { deg: this.e.deg * 0.2, vie: 0.28 }); }); this.arc(6, 0.5, 0.9, { son: 'boum', vol: 0.3, t: 0.12, f: 16 }); if (this.n <= m) this.si.rond(this.up, 6, 0.5 / this.w); } if (this.n > m && this.tw > 0.42 + m * 0.55) this.souffler(0.9); } }
  nova(dt) { this.prendre(2); this.bouger(dt, 15, 7); const n = this.p2 ? 4 : 3; if (this.n < n && this.tw > 0.4 + this.n * 0.42) { this.n++; Son.jouer('nova', 0.8); this.perso.recul = 1; this.tir(b => { const c = JEU.cible(), t = clamp(b.distanceTo(c) / 24, 0.6, 1.6), d = v3().copy(c).addScaledVector(JEU.vitesse(), t * 0.55).sub(b).multiplyScalar(1 / t).addScaledVector(this.up, 6.5 * t); JEU.proj.tirer('braise', b, d, { deg: this.e.deg * 0.8, zone: 3.6, vie: 4, poids: 13 }); }); } if (this.n >= n && this.tw > 0.8 + n * 0.42) this.passer('marche'); }
  aiguille(dt) { this.prendre(3); const n = this.p2 ? 3 : 2, T = this.c && this.n ? 0.75 : 1, o = this.gueule(), but = v3().copy(JEU.cible()).sub(o).normalize(); if (this.n === 0) { this.n = 1; this.c = 0; this.dirV = but.clone(); Son.jouer('visee', 0.8); } this.tourner(this.k.D, 10, dt); if (this.tw < T - 0.26) { this.dirV.lerp(but, 1 - Math.exp(-12 * dt)).normalize(); this.viseur(o, this.dirV, 70, 0.025); this.fige = false; } else { if (!this.fige) { this.fige = true; Son.jouer('vide', 1); } this.viseur(o, this.dirV, 70, 0.07); } if (this.tw > T) { this.feu(o, this.dirV, 70, 0.8, 1.15, '#ff4b9a', 0.16); Son.jouer('rayon', 0.9); this.perso.recul = 1.4; this.c++; this.te = this.tw = 0; if (this.c >= n) this.souffler(0.8); } }
  /* Son trou noir t'aspire, puis implose : grappin ou ruée pour en sortir. */
  trou(dt) { this.prendre(4); this.bouger(dt, 17, 7); if (this.top(0, 0.45)) { const j = JEU.joueur; Son.jouer('graviton', 0.9); this.perso.recul = 1; this.piege(j.up, 6, 2.3, 1.25, { de: this.gueule(), y: 1.4, arc: 3, vol: 0.5, f: 17, v: 12, modele: () => new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 3), new THREE.MeshBasicMaterial({ color: '#1a0830' })), maj: (p, dt) => { const J = JEU, j = J.joueur, D = v3().copy(p.m.position).sub(j.c), l = D.length(); p.m.scale.setScalar(1 + Math.sin(p.t * 20) * 0.12); for (let i = 0; i < 2; i++) { const o = v3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(5); J.fx.part.emettre(v3().copy(p.m.position).add(o), o.multiplyScalar(-1.9), pioche(['#b05aff', '#ff3fae']), 0.5, 0.5, 0.05, { f: 2.2 }); } if (p.t > 0.5 && l < 11 && l > 1 && this.enFace() && j.dash <= 0) { D.addScaledVector(j.up, -D.dot(j.up)).normalize(); j.v.addScaledVector(D, 62 * dt); } } }); Son.jouer('aspire', 0.8); } if (this.tw > 1.1) this.passer('marche'); }
  transformer() { const p = new Perso(JEU.tenue()); this.pOmbre = p; this.ombre = new THREE.Group(); this.ombre.add(p.racine); this.ombre.scale.setScalar(this.ech); p.mat.transparent = true; p.mat.opacity = 0.5; p.mat.color.setRGB(0.3, 0.1, 0.5); p.mat.u.uLisere.value.set('#ff3fae').multiplyScalar(2.4); JEU.sc.add(this.ombre); }
  animer(dt) {
    const g = v3().crossVectors(this.up, this.cap), v = this.vite ? v3().copy(this.cap).multiplyScalar(this.vite) : this.vit, j = JEU.cible(), h = v3().copy(j).sub(this.centre(_i1)), tan = Math.asin(clamp(h.dot(this.up) / (h.length() || 1), -1, 1)); this.tourne = amorti(this.tourne || 0, this.etat === 'sulfateuse' ? 1 : 0, 6, dt); const s = { vx: v.dot(g) / this.ech, vz: v.dot(this.cap) / this.ech, sol: this.alt < 0.25, vr: this.vh, tangage: this.etat === 'brise' ? -0.9 : tan, arme: this.arme, tourne: this.tourne, jet: this.vh > 2 ? 1 : 0, plane: false }; this.perso.actif = this.arme; if (this.etat === 'brise') this.perso.atterri = 0.5; this.perso.maj(dt, s);
    if (this.ombre) { this.an = (this.an || 0) + dt * 0.5; const c = JEU.joueur.up, D = v3().copy(this.up).addScaledVector(c, -this.up.dot(c)).normalize().applyAxisAngle(c, Math.PI + Math.sin(this.an) * 0.7), d = glisser(c, D, clamp(this.k.l, 9, 15), this.P.R), q = v3().copy(j).sub(this.P.point(d, 0, this.ombre.position)); q.addScaledVector(d, -q.dot(d)).normalize(); repere(d, q, this.ombre.quaternion); this.pOmbre.actif = this.arme; this.pOmbre.maj(dt, s); this.ombre.updateMatrixWorld(true); }
  }
  placer() { super.placer(); this.m.updateMatrixWorld(true); }
  jeter() { if (this.ombre) { JEU.sc.remove(this.ombre); this.pOmbre.jeter(); this.ombre = null; } super.jeter(); }
}

/* ---------- Qui attend où ---------- */
Object.assign(TITANS, {
  m_verdane: { nom: 'Sakura Tranchevent', fem: 1, sous: 'Sa lame renvoie les balles : tire quand elle attaque', fais: (P, d, o) => new Sabreuse(P, d, o) },
  m_ambrelune: { nom: 'Colt Cactus', sous: 'Abats sa monture, puis gagne le duel', fais: (P, d, o) => new Cowboy(P, d, o) },
  m_givrale: { nom: 'Dame Boréale', fem: 1, sous: 'Faufile-toi entre ses orbes, elle fuit le corps à corps', fais: (P, d, o) => new Sorciere(P, d, o) },
  m_sucrelin: { nom: 'Ouistiti Ier', sous: 'Saute au-dessus de son bâton, trouve le vrai', fais: (P, d, o) => new Singe(P, d, o) },
  m_fournaise: { nom: 'Enclume et Clou', pl: 1, sous: 'Le dernier debout hérite de la force de l’autre', fais: (P, d, o) => forgerDuo(P, d, o) },
  m_necroz: { nom: 'Ton Reflet', sous: 'Il a ta tenue, tes armes et tes esquives', fais: (P, d, o) => new Reflet(P, d, o) },
});
/* En survie, un monstre puis un maître, toutes les dix vagues. */
TITANS_SURVIE.splice(0, TITANS_SURVIE.length, 'ambrelune', 'm_verdane', 'verdane', 'm_sucrelin', 'sucrelin', 'm_ambrelune', 'givrale', 'm_givrale', 'fournaise', 'm_fournaise', 'm_necroz');
