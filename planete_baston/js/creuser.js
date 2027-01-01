'use strict';
/* Creuser : des trous et des tranchées dans le sol, jusqu'à un fond trop dur pour être entamé. Le terrain de départ
   ne change jamais : on garde seulement la profondeur creusée, sur une grille fine, autour des endroits touchés. */
const FOUILLE = { max: 6.6, tuiles: 84, cote: 16 };
const _f1 = v3(), _f2 = v3(), _f3 = v3(), _f4 = v3(), _f5 = v3(), _fd = v3();

class Fouille {
  constructor(P) {
    const n = P.maillage, k = n / FOUILLE.cote, sub = k > 7 ? 2 : k > 5 ? 3 : 4, m = k * sub, w = m + 1, V = w * w, T = FOUILLE.tuiles;
    Object.assign(this, { P, n, k, sub, m, w, V, N: n * sub, t: new Map(), libres: Array.from({ length: T }, (_, i) => T - 1 - i), haut: 0 }); this.aire = (P.R * Math.PI / 2 / this.N) ** 2;
    const g = this.g = new THREE.BufferGeometry(), A = (nom, l) => { const a = new THREE.BufferAttribute(new Float32Array(V * T * l), l); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(nom, a); return a; };
    this.pos = A('position', 3); this.nor = A('normal', 3); this.ch = A('aChemin', 1); this.cr = A('aCreux', 1);
    const idx = new Uint32Array(m * m * 6 * T); let c = 0; for (let s = 0; s < T; s++) for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const o = s * V + j * w + i; idx[c++] = o; idx[c++] = o + 1; idx[c++] = o + w; idx[c++] = o + 1; idx[c++] = o + w + 1; idx[c++] = o + w; }
    g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, 0); this.maille = new THREE.Mesh(g, P.matSol); this.maille.frustumCulled = false; this.maille.receiveShadow = true; this.maille.visible = false; P.pres.add(this.maille);
  }
  /* Case de la grille fine où tombe une direction. */
  lieu(d, s) { const [f, a, b] = faceDe(d), e = this.N - 1e-3; s.f = f; s.x = clamp((a + 1) / 2 * this.N, 0, e); s.y = clamp((b + 1) / 2 * this.N, 0, e); return s; }
  cle(f, i, j) { return f * 256 + j * 16 + i; }
  lire(f, i, j) { const N = this.N, m = this.m; i = clamp(i, 0, N); j = clamp(j, 0, N); const a = Math.min(15, i / m | 0), b = Math.min(15, j / m | 0), t = this.t.get(this.cle(f, a, b)); return t ? t.c[(j - b * m) * this.w + i - a * m] : 0; }
  /* Profondeur creusée à cet endroit, en mètres. */
  creux(d) {
    if (!this.t.size) return 0; const s = this.lieu(d, _ici), m = this.m, a = s.x / m | 0, b = s.y / m | 0, t = this.t.get(this.cle(s.f, a, b)); if (!t) return 0;
    const x = s.x - a * m, y = s.y - b * m, i = Math.min(m - 1, x | 0), j = Math.min(m - 1, y | 0), u = x - i, v = y - j, o = j * this.w + i, c = t.c; return (c[o] * (1 - u) + c[o + 1] * u) * (1 - v) + (c[o + this.w] * (1 - u) + c[o + this.w + 1] * u) * v;
  }
  /* Première touche dans ce carré de terrain : on remplace les grands triangles du sol par une trame fine. */
  ouvrir(f, a, b) {
    if (!this.libres.length && !this.recycler()) return null;
    const { P, n, k, sub, m, w, V } = this, g = P.pres.children[f].geometry, bp = g.attributes.position.array, bn = g.attributes.normal.array, bc = g.attributes.aChemin.array, W = n + 1;
    const t = { f, a, b, s: this.libres.pop(), c: new Float32Array(V), p: new Float32Array(V * 3), n: new Float32Array(V * 3), d: new Float32Array(V * 3), h: new Float32Array(V).fill(NaN), l: new Float32Array(V).fill(NaN), ch: new Float32Array(V) };
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const qi = Math.min(k - 1, i / sub | 0), qj = Math.min(k - 1, j / sub | 0), u = i / sub - qi, v = j / sub - qj, o = (b * k + qj) * W + a * k + qi, e = j * w + i, haut = u + v <= 1, A = haut ? o : o + W + 1, B = haut ? o + 1 : o + W, C = haut ? o + W : o + 1, x = haut ? u : 1 - u, y = haut ? v : 1 - v;
      const mix = (T, z, l) => T[A * l + z] * (1 - x - y) + T[B * l + z] * x + T[C * l + z] * y;
      for (let z = 0; z < 3; z++) { t.p[e * 3 + z] = mix(bp, z, 3); t.n[e * 3 + z] = mix(bn, z, 3); } t.ch[e] = mix(bc, 0, 1);
      dirCube(f, (a * m + i) / this.N * 2 - 1, (b * m + j) / this.N * 2 - 1, _f1); t.d[e * 3] = _f1.x; t.d[e * 3 + 1] = _f1.y; t.d[e * 3 + 2] = _f1.z;
    }
    this.t.set(this.cle(f, a, b), t); this.masquer(t, true); this.haut = Math.max(this.haut, t.s + 1); this.g.setDrawRange(0, this.haut * m * m * 6); this.maille.visible = true; return t;
  }
  masquer(t, oui) {
    const { n, k } = this, ix = this.P.pres.children[t.f].geometry.index, W = n + 1; for (let j = 0; j < k; j++) { const r = ((t.b * k + j) * n + t.a * k) * 6; if (oui) ix.array.fill(0, r, r + k * 6); else for (let i = 0; i < k; i++) { const o = (t.b * k + j) * W + t.a * k + i, c = r + i * 6; ix.array.set([o, o + 1, o + W, o + 1, o + W + 1, o + W], c); } ix.addUpdateRange(r, k * 6); } ix.needsUpdate = true;
  }
  fermer(t) { const o = t.s * this.V; this.pos.array.fill(0, o * 3, (o + this.V) * 3); this.pos.addUpdateRange(o * 3, this.V * 3); this.pos.needsUpdate = true; this.masquer(t, false); this.t.delete(this.cle(t.f, t.a, t.b)); this.libres.push(t.s); }
  /* Plus de place : le trou le plus lointain se rebouche, jamais ceux qu'on a sous les yeux. */
  recycler() { const c = JEU.joueur.up; let b = null, s = 0.42; for (const t of this.t.values()) { if (!t.utile) { b = t; break; } const e = (this.V >> 1) * 3, d = Math.hypot(t.d[e] - c.x, t.d[e + 1] - c.y, t.d[e + 2] - c.z); if (d > s) { s = d; b = t; } } if (!b) return false; this.fermer(b); return true; }
  effacer() { if (!this.t.size) return; for (const t of [...this.t.values()]) this.fermer(t); this.haut = 0; this.g.setDrawRange(0, 0); this.maille.visible = false; }
  dessiner(t) {
    const { P, w, V } = this, o = t.s * V, p = this.pos.array, q = this.nor.array, R = P.R, D = t.d;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const e = j * w + i, x = e * 3, z = (o + e) * 3, c = t.c[e]; let px = t.p[x], py = t.p[x + 1], pz = t.p[x + 2], nx = t.n[x], ny = t.n[x + 1], nz = t.n[x + 2]; const dx = D[x], dy = D[x + 1], dz = D[x + 2];
      if (c > 0) { const k = Math.min(1, c * 2.5), r = (R + this.relief(t, e)) * k; px = px * (1 - k) + dx * r - dx * c; py = py * (1 - k) + dy * r - dy * c; pz = pz * (1 - k) + dz * r - dz * c; }
      const gi = t.a * this.m + i, gj = t.b * this.m + j, ca = this.lire(t.f, gi + 1, gj) - this.lire(t.f, gi - 1, gj), cb = this.lire(t.f, gi, gj + 1) - this.lire(t.f, gi, gj - 1);
      if (ca || cb) {
        const i0 = i ? x - 3 : x, i1 = i < w - 1 ? x + 3 : x, j0 = j ? x - w * 3 : x, j1 = j < w - 1 ? x + w * 3 : x, l = 1 / Math.max(0.2, nx * dx + ny * dy + nz * dz); _f1.set(D[i1] - D[i0], D[i1 + 1] - D[i0 + 1], D[i1 + 2] - D[i0 + 2]); _f2.set(D[j1] - D[j0], D[j1 + 1] - D[j0 + 1], D[j1 + 2] - D[j0 + 2]);
        const la = _f1.length(), lb = _f2.length(), ua = ca / (la * R * (i && i < w - 1 ? 1 : 2)) / la, ub = cb / (lb * R * (j && j < w - 1 ? 1 : 2)) / lb; nx = nx * l + _f1.x * ua + _f2.x * ub; ny = ny * l + _f1.y * ua + _f2.y * ub; nz = nz * l + _f1.z * ua + _f2.z * ub; const s = 1 / Math.hypot(nx, ny, nz); nx *= s; ny *= s; nz *= s;
      }
      p[z] = px; p[z + 1] = py; p[z + 2] = pz; q[z] = nx; q[z + 1] = ny; q[z + 2] = nz; this.ch.array[o + e] = t.ch[e]; this.cr.array[o + e] = c;
    }
    this.pos.addUpdateRange(o * 3, V * 3); this.nor.addUpdateRange(o * 3, V * 3); this.ch.addUpdateRange(o, V); this.cr.addUpdateRange(o, V); this.pos.needsUpdate = this.nor.needsUpdate = this.ch.needsUpdate = this.cr.needsUpdate = true;
  }
  relief(t, e) { const h = t.h[e]; if (h === h) return h; return t.h[e] = this.P.relief(_fd.set(t.d[e * 3], t.d[e * 3 + 1], t.d[e * 3 + 2])); }
  /* Jusqu'où on peut descendre : le fond de la planète, jamais sous l'eau, et rien sous les maisons ni dans les volcans. */
  limite(d, h) {
    const P = this.P; let m = FOUILLE.max + P.b(d.x * 22, d.y * 22, d.z * 22) * 0.7;
    if (h < P.mer + 9 && (P.nappe(d) || [0, 1.57, 3.14, 4.71].some(a => P.nappe(glisser(d, tangenteFixe(d).applyAxisAngle(d, a), 1, P.R))))) m = Math.min(m, h - P.mer - 0.35);
    for (const v of P.volcans) m = Math.min(m, (v.distanceTo(d) * P.R - 12) * 1.2); if (P.batisses) for (const b of P.batisses) { const l = b.d.distanceTo(d) * P.R - b.ray * 0.9 - 1.2; if (l < 6) m = Math.min(m, l * 1.3); }
    return Math.max(0, m);
  }
  butoir(t, e) { const l = t.l[e]; if (l === l) return l; const h = this.relief(t, e); return t.l[e] = this.limite(v3(t.d[e * 3], t.d[e * 3 + 1], t.d[e * 3 + 2]), h); }
  /* Tous les carrés touchés par un disque de rayon r. */
  carres(d, r, creer) {
    const l = new Set(), T = tangenteFixe(d), vu = new Set(); let plein = false; for (let i = -1; i < 21; i++) { const s = this.lieu(i < 0 ? d : glisser(d, _f3.copy(T).applyAxisAngle(d, i * TAU / 20), i % 4 ? r + 0.9 : r * 0.5, this.P.R), _ici), a = s.x / this.m | 0, b = s.y / this.m | 0, k = this.cle(s.f, a, b); if (vu.has(k)) continue; vu.add(k); let t = this.t.get(k); if (!t && creer) { t = this.ouvrir(s.f, a, b); if (!t) { plein = true; continue; } } if (t) l.add(t); } l.plein = plein; return l;
  }
  /* Enlève une boule de terre : chaque point descend d'au plus `pas` mètres. `gardes` : ce qu'il ne faut pas déchausser. */
  boule(c, r, pas, o = {}) {
    const P = this.P, rel = _f4.copy(c).sub(P.pos), L2 = rel.lengthSq(), d = _f5.copy(rel).normalize().clone(), fond = o.fond ?? 99, l = this.carres(d, r, true); let vol = 0, bloc = false; if (l.plein) return { vol: 0, plein: true };
    for (const t of l) { let oui = false; for (let e = 0; e < this.V; e++) {
      const x = e * 3, k = t.d[x] * rel.x + t.d[x + 1] * rel.y + t.d[x + 2] * rel.z, q = r * r - L2 + k * k; if (q <= 0 || k < 0) continue; const av = t.c[e]; let but = P.R + this.relief(t, e) - k + Math.sqrt(q); if (but <= av + 0.005) continue;
      let m = Math.min(fond, this.butoir(t, e)); if (o.gardes) for (const g of o.gardes) m = Math.min(m, Math.max(0, (Math.hypot(t.d[x] - g.d.x, t.d[x + 1] - g.d.y, t.d[x + 2] - g.d.z) * P.R - g.r) * 1.5)); but = Math.min(but, av + pas); if (but > m) { if (q > r * r * 0.5) bloc = true; but = m; } if (but <= av) continue; vol += (but - av) * this.aire; t.c[e] = but; oui = true; } if (oui) t.utile = true; }
    for (const t of l) if (vol || !t.vu) { this.dessiner(t); t.vu = true; } return { vol, bloc };
  }
  /* Les géants tassent la terre : le trou se referme sous leurs pas. */
  tasser(d, r, pas) {
    if (!this.t.size) return; const l = this.carres(d, r, false), R = this.P.R; for (const t of l) { let oui = false, reste = false; for (let e = 0; e < this.V; e++) { if (!t.c[e]) continue; const x = e * 3, k = Math.hypot(t.d[x] - d.x, t.d[x + 1] - d.y, t.d[x + 2] - d.z) * R; if (k < r) { t.c[e] = Math.max(0, t.c[e] - pas); oui = true; } if (t.c[e] > 0) reste = true; } t.neuf = oui; t.vide = !reste; }
    for (const t of l) if (t.neuf) { t.neuf = false; if (t.vide) this.fermer(t); else this.dessiner(t); }
  }
}
const _ici = { f: 0, x: 0, y: 0 };

/* ---------- Ce que le terrain répond, une fois creusé ---------- */
Object.assign(Planete.prototype, {
  trouee() { return !!this.fouille && this.fouille.t.size > 0; },
  creux(d) { return this.fouille && this.fouille.t.size ? this.fouille.creux(d) : 0; },
  /* Vrai là où la nappe d'eau est dessinée : on n'y descend pas plus bas que l'eau. */
  nappe(d) { if (!this.nappes) return false; const [f, a, b] = faceDe(d), n = this.nappes.n; return !!this.nappes.b[(f * n + clamp((b + 1) / 2 * n | 0, 0, n - 1)) * n + clamp((a + 1) / 2 * n | 0, 0, n - 1)]; },
});

/* ---------- La foreuse, tenue à la place de l'arme ---------- */
function creerForet(M) {
  const g = new THREE.Group(), a = new Atelier(), Z = [Math.PI / 2, 0, 0];
  a.add(boite(0.24, 0.27, 0.46, 0.08, 5), '#ffb52e', { p: [0, 0.06, -0.02], bas: '#e07a1f', haut: '#ffd86a' }); a.add(boite(0.26, 0.08, 0.3, 0.03), '#24346e', { p: [0, 0.16, -0.04] }); a.add(cyl(0.16, 0.13, 0.16, 18), '#e9eef5', { p: [0, 0.06, 0.28], r: Z, bas: '#8fa0c0' }); a.add(tore(0.15, 0.025, 22, 6), '#38e8ff', { p: [0, 0.06, 0.34], lum: 1.6 });
  [-1, 1].forEach(s => a.add(cyl(0.035, 0.035, 0.3, 10), '#ff4b5c', { p: [s * 0.15, 0.1, -0.02], r: Z, lum: 0.3 })); a.add(cyl(0.07, 0.07, 0.2, 14), '#24346e', { p: [0, 0.26, -0.1] }); a.add(boite(0.07, 0.17, 0.09, 0.03), '#1d2850', { p: [0, -0.12, -0.14], r: [0.3, 0, 0] }); a.add(boite(0.07, 0.15, 0.09, 0.03), '#1d2850', { p: [0, -0.12, 0.18] }); g.add(a.maille(M));
  const c = new Atelier(); c.add(cone(0.15, 0.5, 18), '#c9d6e8', { p: [0, 0, 0.28], r: Z, bas: '#7f8fb0', haut: '#ffffff' }); for (let i = 0; i < 26; i++) { const k = i / 26, t = k * TAU * 2.6, r = 0.155 * (1 - k * 0.92); c.add(boite(0.05, 0.03, 0.06, 0.01), '#ffb52e', { p: [Math.cos(t) * r, Math.sin(t) * r, 0.05 + k * 0.46], r: [0, 0, t] }); } g.canons = c.maille(M); g.canons.position.set(0, 0.06, 0.34); g.add(g.canons);
  g.userData = { bouche: v3(0, 0.06, 0.9), droite: v3(0, -0.13, -0.14), gauche: v3(0, -0.13, 0.18) }; return g;
}
const OUTIL_JOUEUR = {
  /* Sortir ou ranger la foreuse. */
  prendreForet(oui, seul) {
    const J = JEU; if (oui === undefined) oui = !this.outil; if (oui && (!J.planete || J.planete.def.arene || this.monture)) return this.refuser(J.arene ? 'Le sol de l’arène ne se creuse pas' : 'Pas ici'); if (oui === !!this.outil) return; this.outil = oui; this.outilSeul = oui && !!seul; this.tourne = 0; this.tir = 0.15; this.tForet = 0; Son.jouer('arme');
    if (oui && this.perso.armes.length < 6) { const w = creerForet(this.perso.mat); w.visible = false; this.perso.porte.add(w); this.perso.armes.push(w); } if (oui && !this.ditForet) { this.ditForet = true; J.ui.annonce(Commandes.tactile ? 'Maintiens le tir pour creuser. La foreuse bipe près des trésors' : 'Clic gauche pour creuser. La foreuse bipe près des trésors'); }
  },
  /* On creuse du torse vers le point visé : vers le bas pour un puits, droit devant pour une tranchée où l'on peut marcher. */
  forer(dt, C, tire) {
    const J = JEU, P = J.planete, L = this.regard().clone(), o = this.c; this.tir = 0.15; this.tourne = clamp(this.tourne + (tire ? dt * 4 : -dt * 2)); if (!tire || this.tourne < 0.2) { this.bloque = null; return; } this.perso.recul = Math.max(this.perso.recul, 0.35 + Math.random() * 0.3); this.vientDeTirer = 0.5; this.tForet -= dt; if (this.tForet > 0) return; this.tForet = 0.1;
    const a = v3().copy(J.cam.position).addScaledVector(L, J.vue.avance + 0.6), m = J.premier(a, L, 16, 0), but = m ? v3().copy(a).addScaledVector(L, m.t) : null, pres = but && but.distanceTo(o) < 5.2, dir = pres ? v3().copy(but).sub(o).normalize() : L, pointe = this.perso.armes[5].localToWorld(v3().copy(this.perso.armes[5].userData.bouche)); Son.jouer('creuse', 0.8);
    if (pres && m.type !== 'sol') { if (['ennemi', 'boss', 'foreuse'].includes(m.type)) J.frapper(m, 11, but, true, 'foret'); else if (m.type === 'decor') J.casser(m.o, 34); else if (m.type === 'objet') J.merveilles.frapper(m.o); J.fx.impact(pointe, L.clone().negate(), '#ffe9a8'); if (m.type !== 'decor') return; }
    const loin = pres && m.type === 'sol' ? clamp(but.distanceTo(o) + 0.35, 1.5, 4.6) : 3.3, r = 1.35 + 0.06 * (J.niv.recolte || 0); let vol = 0, bloc = false, p = null; if (!pres && dir.dot(this.up) > 0.45) return;
    for (const s of [1.05, (1.05 + loin) / 2, loin]) { const c = v3().copy(o).addScaledVector(dir, s), x = J.creuserA(c, r, 0.085 + 0.012 * (J.niv.recolte || 0)); if (x.refus) { this.butoir(x.refus); return; } vol += x.vol; if (x.vol > 0.02) p = c; bloc = bloc || x.bloc; }
    if (p) { const d = P.haut(p, v3()), q = P.point(d, 0.15), prof = P.creux(d), S = P.def.sol4, c = prof < 1.2 ? P.def.terre : pioche([S.roche, S.roche2]); J.fx.deb.jeter(q, 3, [c, S.roche2], 5, 0.2); J.fx.poussiere(q, c, 3, 0.55); J.fx.trembler(0.07); this.butee = null; this.terre = (this.terre || 0) + vol; if (this.terre > 2.4) { const n = this.terre / 2.4 | 0; this.terre -= n * 2.4; J.mats = Math.min(999, J.mats + n); } J.stats.creuse = (J.stats.creuse || 0) + vol; }
    else if (bloc) { const d = P.haut(v3().copy(o).addScaledVector(dir, Math.min(2.2, loin)), v3()); this.butoir(J.raison(d)); J.fx.part.gerbe(pointe, 5, ['#ffe9a8', '#ffffff', '#ffb52e'], 7, 0.25, 0.22, 0.03, { f: 2.4, g: 14 }); }
  },
  /* On explique une seule fois de suite pourquoi ça ne creuse plus. */
  butoir(t) { const J = JEU; if (J.temps - (this.tButoir ?? -9) < 0.28) return; Son.jouer('pare', 0.5); this.tButoir = J.temps; if (this.butee !== t) { this.butee = t; J.ui.annonce(t); } },
  /* Dans un trou, une paroi raide arrête le joueur : il faut sauter, ou creuser une pente. */
  paroi(P, d0, d, sol, av, r0, dt) {
    if (P.creux(d0) < 0.05 && P.creux(d) < 0.05) return sol; const raide = s => this.auSol ? s - av > 0.05 && (s - av) / Math.max(0.02, this.v.length() * dt) > 1.5 : s - (r0 + this.vr * dt) > 0.7; if (!raide(sol)) return sol;
    const t = tangenteFixe(d0), u = v3().crossVectors(d0, t), g = v3().addScaledVector(t, P.sol(glisser(d0, t, 0.5, P.R)) - P.sol(glisser(d0, t, -0.5, P.R))).addScaledVector(u, P.sol(glisser(d0, u, 0.5, P.R)) - P.sol(glisser(d0, u, -0.5, P.R))); if (g.lengthSq() > 1e-6) { g.normalize(); const vn = this.v.dot(g); if (vn > 0) this.v.addScaledVector(g, -vn); }
    d.copy(this.pos).addScaledVector(this.v, dt).sub(P.pos).normalize(); sol = P.sol(d); if (!raide(sol)) return sol; d.copy(d0); this.v.multiplyScalar(0.3); return P.sol(d);
  },
};

/* ---------- Le jeu autour des trous ---------- */
const CREUSER = {
  /* Ce qu'on ne déchausse pas : tours, navette, gros rochers, machines. */
  gardes(p, r) {
    const J = JEU, P = J.planete, l = [], ajoute = (d, x, nom) => { if (d.distanceTo(_gd) * P.R < x + r + 3) l.push({ d, r: x, nom }); }; P.haut(p, _gd); for (const m of J.murs) if (m.type === 'tour' && !m.mort) ajoute(m.d, 4.2, 'Ta tour tient bon : creuse plus loin'); if (J.navette.etat === 'sol') ajoute(J.navette.d, 4.6, 'Pas sous la navette'); for (const f of J.foreuses) if (!f.mort) ajoute(P.haut(f.pos, v3()), 4, 'Pas sous la foreuse ennemie');
    for (const s of [...(J.ferme ? J.ferme.solides : []), ...(J.obj && J.obj.solide ? [J.obj.solide] : []), ...(J.survie && J.survie.portails ? J.survie.portails.l.map(o => ({ pos: o.pos, r: 3 })) : [])]) if (s.pos) ajoute(P.haut(s.pos, v3()), s.r + 0.8, 'Cette machine est trop bien ancrée');
    for (const o of J.proches) if (o.vif && (!Number.isFinite(o.pv) || o.r > 1.7)) ajoute(o.d, Math.max(o.r, 0.9) + 0.5, 'C’est trop lourd pour être déraciné'); if (J.merveilles) for (const o of J.merveilles.pres || []) if (!LEGERS.includes(o.type) && o.type !== 'ressort' && !(o.parent)) ajoute(o.d, (o.f.r || 0.8) + 0.7, 'C’est trop bien ancré'); return l;
  },
  /* Creuse une boule ici, si c'est permis. */
  creuserA(c, r, pas, o = {}) {
    const P = this.planete; if (!P || !P.fouille) return { vol: 0 }; const g = this.gardes(c, r), proche = g.find(x => x.d.distanceTo(_gd) * P.R < x.r + 0.5); if (proche && !o.doux) return { vol: 0, refus: proche.nom };
    const x = P.fouille.boule(c, r, pas, { ...o, gardes: g }); if (x.plein) return { vol: 0, refus: 'Assez de trous par ici : va creuser un peu plus loin' }; if (x.vol > 0.01) this.terrain(c, r); return x;
  },
  /* Le sol a bougé : ce qui était posé dessus tombe avec lui, les arbres déracinés cassent. */
  terrain(c, r) {
    const P = this.planete, d = P.haut(c, v3()), m = (r + 1.2) / P.R; for (const o of [...this.proches]) if (o.vif && o.d.distanceTo(d) < m && Number.isFinite(o.pv) && o.r <= 1.7 && P.creux(o.d) > 0.5) this.casser(o, 1e9);
    for (const k of this.coffres) { if (k.ouvert || !k.d || k.d.distanceTo(d) > m || this.survie && this.survie.largages.some(l => l.c === k && l.h > 0)) continue; P.point(k.d, 0, k.pos); k.m.position.copy(k.pos); } if (this.merveilles) for (const o of this.merveilles.pres || []) if (LEGERS.includes(o.type) && o.d.distanceTo(d) < m) { P.point(o.d, 0, o.pos); o.m.position.copy(o.pos).addScaledVector(o.up, o.f.leve || 0); }
    if (this.temps - (this.tHerbe ?? -1) > 0.2) { this.tHerbe = this.temps; this.herbe.dernier.set(1e9, 0, 0); } else this.herbeVite = true;
  },
  raison(d) { const P = this.planete; if (P.bati(d, 7)) return 'Les fondations tiennent bon : pas sous les maisons'; if (P.volcans.some(v => v.distanceTo(d) * P.R < 24)) return 'Le volcan est trop dur'; if (P.creux(d) < FOUILLE.max - 1.2) return P.def.eau === 'lave' ? 'La lave est juste en dessous : on s’arrête là' : P.def.eau === 'eau' ? 'L’eau est juste en dessous : on s’arrête là' : 'L’acide est juste en dessous : on s’arrête là'; return 'Le cœur de la planète est trop dur'; },
  /* Les grosses explosions laissent un petit cratère. */
  cratere(p, zone) { const P = this.planete; if (!P || !P.fouille || this.arene || zone < 4.5 || this.etat !== 'jeu') return; const a = P.altitude(p); if (a > 1.8 || a < -1.5) return; const d = P.haut(p, v3()); this.creuserA(P.point(d, 0.5), Math.min(2.9, zone * 0.4), 0.9, { fond: 1.5, doux: true }); },
};
const LEGERS = ['tonneau', 'caisse', 'boule'], _gd = v3();

/* ---------- Ce qu'on trouve sous terre ---------- */
const ENFOUIS = {
  jarre: { nom: 'Jarre ancienne', p: [1.5, 2.4], poids: 4 }, filon: { nom: 'Filon', p: [2, 3.6], poids: 4 }, fossile: { nom: 'Fossile', p: [2.6, 4.2], poids: 3 }, coffre: { nom: 'Coffre enfoui', p: [3.4, 4.8], poids: 1 },
  geyser: { nom: 'Geyser', p: [1.8, 2.8], poids: 2 }, nid: { nom: 'Nid', p: [1.6, 2.6], poids: 1.6 }, robot: { nom: 'Vieux robot', p: [3.2, 4.4], poids: 1 }, magie: { nom: 'Relique', p: [2.6, 4], poids: 2 },
};
const _enf = {}, modeleEnfoui = (type, P) => _enf[type + (['filon', 'magie'].includes(type) ? P.id : '')] ??= (() => {
  const a = new Atelier(), m = MINERAIS[P.id], r = alea(7);
  if (type === 'jarre') { a.add(tourne([[0, 0], [0.34, 0], [0.56, 0.34], [0.6, 0.66], [0.44, 1], [0.27, 1.14], [0.36, 1.26], [0.28, 1.28], [0, 1.1]], 20), '#d98a4a', { bas: '#9a5426', haut: '#ffc98a' }); [0.5, 0.72].forEach(y => a.add(tore(0.59, 0.04, 22, 5), '#3ad0d8', { p: [0, y, 0], r: [Math.PI / 2, 0, 0] })); [-1, 1].forEach(s => a.add(tore(0.19, 0.055, 12, 6), '#b5672e', { p: [s * 0.52, 0.92, 0] })); }
  else if (type === 'filon' || type === 'magie') { const c = type === 'filon' ? m : { c: '#ffffff', haut: ARCHIS[P.id].vif2 }; for (let i = 0; i < 7; i++) { const t = i / 6 * TAU, k = i ? 0.55 : 0; a.add(new THREE.CylinderGeometry(0.06, 0.24 - k * 0.1, i ? 0.8 + r() * 0.5 : 1.5, 6), c.c, { p: [Math.cos(t) * k, 0.5, Math.sin(t) * k], r: [Math.sin(t) * k * 1.1, 0, -Math.cos(t) * k * 1.1], haut: c.haut, lum: 0.9 }); } if (type === 'magie') a.add(tore(0.95, 0.07, 28, 5), ARCHIS[P.id].vif2, { p: [0, 0.4, 0], r: [Math.PI / 2, 0, 0], lum: 2 }); }
  else if (type === 'fossile') { const o = '#fff3dc', b = '#c8a98a'; for (let i = 0; i < 20; i++) { const t = i * 0.42, k = 0.95 * Math.exp(-i * 0.09); a.add(tore(0.16 + k * 0.16, 0.09 + k * 0.05, 10, 6), o, { p: [Math.cos(t) * k, 0.55, Math.sin(t) * k], r: [0, -t, 0], bas: b }); } for (let i = 0; i < 4; i++) a.add(tore(0.7 - i * 0.08, 0.08, 12, 6, Math.PI * 0.8), o, { p: [1.3 + i * 0.36, 0.1, 0], r: [0, Math.PI / 2, 0], bas: b }); }
  else if (type === 'robot') { a.add(boite(0.9, 0.76, 0.7, 0.2, 5), '#b98a5a', { p: [0, 0.4, 0], r: [0.2, 0.3, 0.25], bas: '#7a5234' }); a.add(boite(0.7, 0.46, 0.56, 0.18, 5), '#c9a070', { p: [0.1, 0.98, 0.1], r: [0.35, 0.3, 0.1] }); [-1, 1].forEach(s => a.add(boule(0.08, 10), '#5affe0', { p: [0.16 + s * 0.14, 1, 0.38], lum: 2 })); a.add(cyl(0.02, 0.03, 0.36, 6), '#5a4030', { p: [0.3, 1.34, 0], r: [0, 0, -0.5] }); }
  else if (type === 'nid') { for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; a.add(boule(0.36, 14), i % 2 ? '#c8ff5a' : '#ff8ad0', { p: [Math.cos(t) * 0.6, 0.35, Math.sin(t) * 0.6], e: [1, 1.3, 1], lum: 0.35 }); } a.add(boule(0.44, 14), '#ffe23d', { p: [0, 0.5, 0], e: [1, 1.3, 1], lum: 0.35 }); }
  else { a.add(tourne([[0.5, 0], [0.9, 0], [0.7, 0.4], [0.42, 0.55], [0.38, 0.4], [0.36, 0]], 16), '#8a93ad', { bas: '#4a5270' }); a.add(cyl(0.36, 0.36, 0.1, 14), '#bff4ff', { p: [0, 0.3, 0], lum: 1.6 }); }
  return a.fin();
})();

/* Un geyser jaillit et lance en l'air tout ce qui passe dessus. */
class Geyser {
  constructor(P, d) { this.P = P; this.d = d.clone(); this.t = 0; this.pos = P.point(d, 0); this.c = { eau: '#9fe8ff', lave: '#ff8a2a', acide: '#b8ff5a' }[P.def.eau] || '#9fe8ff'; this.m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.55, 1, 18, 1, true).translate(0, 0.5, 0), matLueur(this.c, 0.9)); this.m.quaternion.setFromUnitVectors(_Y, d); JEU.sc.add(this.m); Son.jouer('decolle', 0.6); this.vus = new Map(); }
  maj(dt) {
    const J = JEU, j = J.joueur; this.t += dt; this.P.point(this.d, 0, this.pos); this.m.position.copy(this.pos); const k = clamp(this.t * 3) * clamp((24 - this.t) * 2), v = 0.8 + Math.sin(this.t * 7) * 0.14; this.m.scale.set(k * v, 9 * k, k * v); if (Math.random() < dt * 30) J.fx.part.gerbe(_f1.copy(this.pos).addScaledVector(this.d, 1).clone(), 2, [this.c, '#ffffff'], 3, 0.9, 0.7, 0.2, { f: 1.4, dir: this.d, pousse: 7, g: 13 });
    if (J.mode === 'pied' && J.vivant && !j.monture && j.pos.distanceTo(this.pos) < 2.3 && j.vr < 12) { j.vr = 29; j.auSol = false; j.carb = 1; Son.jouer('ressort'); } for (const e of J.ennemis) { if (e.mort || e.vol || e.titan || e.cache || e.vr === undefined || e.pos.distanceTo(this.pos) > 2.4 + e.e.r || (this.vus.get(e) || 0) > J.temps) continue; this.vus.set(e, J.temps + 1.5); e.vr = e.champion ? 9 : 20; e.alt = Math.max(e.alt, 0.1); e.etourdi = Math.max(e.etourdi, 1.4); J.frapper({ type: 'ennemi', o: e }, 30 * J.durete(), e.centre(v3()), false, 'geyser'); } return this.t < 24;
  }
  retirer() { JEU.sc.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
}

/* Les trésors enfouis autour du joueur : une butte fissurée les trahit, la foreuse les repère au bruit. */
class Tresors {
  constructor(P) {
    this.P = P; this.l = []; this.t = 0; this.bip = 0; const a = new Atelier(), r = alea(12), S = P.def.sol4; a.add(bosse(1.1, 1, 0.2, 9), P.def.terre, { p: [0, -0.62, 0], e: [1, 0.85, 1], haut: P.def.sol }); for (let i = 0; i < 5; i++) { const t = i / 5 * TAU + r(); a.add(bosse(0.17 + r() * 0.12, 0, 0.3, i), S.roche, { p: [Math.cos(t) * 1.1, 0.02, Math.sin(t) * 1.1] }); } for (let i = 0; i < 3; i++) { const m = new Mat4().makeRotationY(i * 2.1); a.add(boite(0.09, 0.06, 0.62, 0.02), '#ffe23d', { p: [0.04, 0.3, 0.3], r: [0.28, 0.3, 0], m, lum: 2.2 }); a.add(boite(0.07, 0.06, 0.36, 0.02), '#ffe23d', { p: [0.13, 0.2, 0.66], r: [0.5, -0.5, 0], m, lum: 2.2 }); }
    this.im = new THREE.InstancedMesh(a.fin(), MAT.brillant, 30); this.im.frustumCulled = false; this.im.count = 0; this.im.receiveShadow = true; JEU.sc.add(this.im); this.garnir(P.depart, 11, 46, 5); this.tracer();
  }
  /* Choisit un endroit creusable, à l'écart du reste. */
  garnir(o, a, b, n, type) {
    const P = this.P, F = P.fouille, J = JEU; for (let k = 0; k < n * 14 && n > 0 && this.l.length < 30; k++) {
      const d = glisser(o, tangenteAuHasard(o), Math.sqrt(rand(a * a, b * b)), P.R), h = P.relief(d); if (h < P.mer + 1.4 || P.pente(d) > 0.45) continue; const T = type || this.tirer(), E = ENFOUIS[T], m = F.limite(d, h) - 0.5; if (m < E.p[0]) continue; if (this.l.some(x => x.d.distanceTo(d) * P.R < 9) || P.decors.some(x => x.vif && x.r > 0 && x.d.distanceTo(d) * P.R < x.r + 2.4) || J.coffres.some(c => c.d && c.d.distanceTo(d) * P.R < 5) || P.camps.some(c => c.distanceTo(d) * P.R < 12) || (J.merveilles && J.merveilles.l.some(x => x.d.distanceTo(d) * P.R < 4))) continue;
      this.l.push({ type: T, d, prof: Math.min(m, rand(...E.p)), cap: tangenteAuHasard(d) }); n--;
    }
  }
  tirer() { let t = 0; for (const k in ENFOUIS) t += ENFOUIS[k].poids; t *= Math.random(); for (const k in ENFOUIS) if ((t -= ENFOUIS[k].poids) <= 0) return k; return 'jarre'; }
  tracer() { let n = 0; for (const o of this.l) { if (this.P.creux(o.d) > 0.3) continue; _bm.compose(this.P.point(o.d, 0, _f1), repere(o.d, o.cap, _iq), _f2.set(1, 1, 1)); this.im.setMatrixAt(n++, _bm); } this.im.count = n; this.im.instanceMatrix.needsUpdate = true; }
  maj(dt) {
    const J = JEU, P = this.P, j = J.joueur, u = J.mode === 'pied' ? j.up : P.haut(J.navette.pos, _gd); this.t -= dt; let b = null, s = 1e9;
    for (const o of this.l) { const d = o.d.distanceTo(u) * P.R; if (d < s) { s = d; b = o; } const c = d < 30 ? P.creux(o.d) : 0; if (c > 0.2 && !o.m) { o.m = new THREE.Mesh(modeleEnfoui(o.type, P), MAT.brillant); if (o.type === 'coffre') o.m.visible = false; o.m.position.copy(o.d).multiplyScalar(P.R + P.relief(o.d) - o.prof).add(P.pos); repere(o.d, o.cap, o.m.quaternion); J.sc.add(o.m); this.tracer(); } if (c > o.prof - 0.75) { this.deterrer(o); break; } }
    this.proche = b; this.dist = s; if (this.t < 0) { this.t = 4; const S = J.survie, Z = S && S.zone, vus = this.l.filter(o => o.d.distanceTo(u) * P.R < 56).length; for (let i = this.l.length - 1; i >= 0; i--) { const o = this.l[i]; if (o.d.distanceTo(u) * P.R > 120 && !o.m) this.l.splice(i, 1); } if (vus < 4 && J.mode === 'pied' && !(J.ferme && J.ferme.titan)) this.garnir(Z ? Z.d : u, Z ? 6 : 27, Z ? Math.max(12, Z.r * 0.85) : 54, 1); this.tracer(); if (J.herbeVite) { J.herbeVite = false; J.herbe.dernier.set(1e9, 0, 0); } }
    /* Le bip de la foreuse : plus c'est rapide, plus c'est chaud. */
    if (j.outil && J.vivant) { this.bip -= dt; this.force = clamp(1 - (s - 2) / 42); if (this.bip < 0 && b && this.force > 0.02) { this.bip = lerp(1.5, 0.16, this.force * this.force); Son.jouer('bip', 0.5 + this.force); this.clin = 1; } this.clin = Math.max(0, (this.clin || 0) - dt * 5); }
    if (b && s < 24 && Math.random() < dt * 3 && !b.m) J.fx.part.emettre(P.point(b.d, 0.4).addScaledVector(tangenteAuHasard(b.d), rand(0.9)), b.d.clone().multiplyScalar(rand(0.8, 1.6)), '#ffe23d', 1.1, 0.16, 0.02, { f: 2 });
  }
  interagir() { const J = JEU, j = J.joueur, o = this.proche; if (!o || this.dist > 2.9 || j.outil || !j.auSol || o.m && P_PROF(o) > 0.6) return null; return { t: 'Creuser ici', f: () => j.prendreForet(true, true) }; }
  deterrer(o) {
    const J = JEU, P = this.P, S = !!J.survie, E = ENFOUIS[o.type], p = P.point(o.d, 0.5), M = J.merveilles; this.l.splice(this.l.indexOf(o), 1); if (o.m) J.sc.remove(o.m); this.tracer(); J.stats.deterres = (J.stats.deterres || 0) + 1; J.fx.part.gerbe(p, 26, ['#ffe23d', '#ffffff', P.def.sol], 8, 0.8, 0.5, 0.05, { f: 2.2, dir: o.d, pousse: 0.8, g: 9 }); J.fx.onde(P.point(o.d, 0.3), o.d, 5, '#ffe23d', 0.5); Son.jouer('coffre', 0.7); if (S) J.survie.score += 40;
    const mats = n => { J.mats = Math.min(999, J.mats + n); }, fin = () => { if (J.joueur.outilSeul) J.pouvoirs.retards.push({ t: 0.7, f: () => { if (J.joueur.outilSeul) J.joueur.prendreForet(false); } }); };
    if (o.type === 'jarre') { J.fx.deb.jeter(p, 10, ['#d98a4a', '#9a5426', '#3ad0d8'], 6, 0.26); J.butins.lacher('coeur', p); J.butins.lacher('bouclier', p); J.butins.lacher('cristal', p, S ? 3 : 8); mats(15); J.ui.fil('Jarre ancienne : soin et +15 matériaux'); fin(); }
    else if (o.type === 'filon') { mats(30); if (J.ferme) J.butins.lacher('min_' + J.ferme.id, p, 9, J.ferme.valeur(2)); else J.butins.lacher('cristal', p, 10); J.ui.fil(J.ferme ? `Filon ${deMin(P.id)} et +30 matériaux` : 'Filon : +30 matériaux'); fin(); }
    else if (o.type === 'fossile') { J.fossiles = (J.fossiles || 0) + 1; J.ui.banniere('Fossile !', S ? 'Une belle pièce : +150 points' : 'Une belle pièce pour ta collection'); if (S) J.survie.score += 110; else { J.pouvoirs.gagner(90 + 30 * J.niveau); J.butins.lacher('cristal', p, 12); } mats(20); fin(); }
    else if (o.type === 'coffre') { const m = creerCoffre(), pos = P.point(o.d, 0); m.position.copy(pos); repere(o.d, o.cap, m.quaternion); J.sc.add(m); J.coffres.push({ m, i: -1, d: o.d, pos, up: o.d, t: 0, ouvert: false, largage: true }); J.ui.banniere('Coffre enfoui', 'Ouvre-le'); fin(); }
    else if (o.type === 'geyser') { J.ui.banniere('Geyser !', 'Saute dedans pour t’envoler'); M.effets.push(new Geyser(P, o.d)); fin(); }
    else if (o.type === 'nid') { J.ui.banniere('Aïe, un nid !', 'Ils dormaient, c’est raté'); for (let i = 0; i < 4; i++) { const e = new Ennemi(i < 2 ? 'kamikaze' : 'grunt', P, glisser(o.d, tangenteFixe(o.d).applyAxisAngle(o.d, i * 1.57), 2.2, P.R), { alerte: true, alt: 0.3 }); e.vr = 11; J.ennemis.push(e); } J.butins.lacher('cristal', p, 10); mats(25); if (J.joueur.outil) J.joueur.prendreForet(false); }
    else if (o.type === 'robot') { J.allies.reveil = 60; J.ui.banniere('Vieux robot réparé', 'Il se bat avec toi pendant une minute'); fin(); }
    else { const t = MAGIE[P.id]; M.activer({ type: t, d: o.d, up: o.d, pos: P.point(o.d, 0), cap: o.cap, f: USAGES[t], user() {}, centre(s) { return s.copy(this.pos).addScaledVector(this.up, 1); } }); mats(20); J.ui.fil('Relique : elle se réveille, +20 matériaux'); fin(); }
  }
  reperes() { const J = JEU, o = this.proche; if (!J.joueur.outil || !o || this.dist > 13 || J.mode !== 'pied') return []; const p = this.P.point(o.d, 2.2 + this.P.creux(o.d)); return [{ id: 'tresor', i: 'i-creuser', c: '#ffe23d', p, pos: this.P.point(o.d, 0), proche: true }]; }
  /* Ce que dit l'écran de la foreuse. */
  ecran() { const o = this.proche, f = this.force || 0, prof = JEU.planete.creux(JEU.joueur.up); return { n: o ? Math.ceil(f * 5) : 0, t: !o || f < 0.05 ? 'Rien par ici' : this.dist < 2.6 ? 'C’est dessous !' : f > 0.72 ? 'Tu brûles' : f > 0.45 ? 'Chaud' : f > 0.2 ? 'Tiède' : 'Froid', p: prof }; }
  retirer() { JEU.sc.remove(this.im); this.im.geometry.dispose(); this.im.dispose(); this.l.forEach(o => o.m && JEU.sc.remove(o.m)); this.l = []; }
}
const P_PROF = o => JEU.planete.creux(o.d);
