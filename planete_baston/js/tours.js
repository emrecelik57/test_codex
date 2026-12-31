'use strict';
/* Les tours de défense : creuses, avec une porte, un ascenseur et des armes sur le toit. Neuf niveaux, et une nouvelle architecture tous les trois niveaux. */

/* Mesures communes aux trois architectures. La porte est du côté du constructeur (Z négatif). */
const TOUR = { e: 2.75, i: 2.2, h: 5.2, sol: 0.3, porte: 0.95, hPorte: 2.7, fen: 1.1, f0: 1.55, f1: 2.5, max: 9 };
const STYLES_TOUR = [
  { nom: 'Fortin', mur: '#f0c88a', bas: '#c98a48', haut: '#ffe2b0', bord: '#8a5a34', toit: '#e9eef5', accents: ['#ffd83d', '#ff9a2e', '#ff5a4a'], tir: 'clou' },
  { nom: 'Bastion d’acier', mur: '#5a6fb8', bas: '#2f3f7c', haut: '#8fa6ea', bord: '#c7d3ee', toit: '#24346e', accents: ['#59d8ff', '#b06bff', '#ff5ae0'], tir: 'plomb' },
  { nom: 'Citadelle de cristal', mur: '#f7f4ff', bas: '#b9a4e8', haut: '#ffffff', bord: '#ffd23d', toit: '#4b3a9c', accents: ['#5affe0', '#8fee5a', '#ffe23d'], tir: 'comete' },
];
const styleTour = n => STYLES_TOUR[Math.min(2, ((n - 1) / 3) | 0)], accentTour = n => styleTour(n).accents[(n - 1) % 3];
/* Prix de l'amélioration vers le niveau suivant. */
const coutTour = n => 40 + 20 * n;

const _toursGeo = {};
/* Le corps de la tour : quatre murs percés, un plancher, un toit avec sa trappe. Construit une fois par niveau. */
function geoTour(n) {
  if (_toursGeo[n]) return _toursGeo[n];
  const a = new Atelier(), S = styleTour(n), C = accentTour(n), T = TOUR, s = STYLES_TOUR.indexOf(S), ep = T.e - T.i, m = (T.e + T.i) / 2, L = T.e * 2, mur = { bas: S.bas, haut: S.haut };
  a.add(boite(L + 0.5, 2.4, L + 0.5, 0.1), S.bord, { p: [0, -1.05, 0] }); a.add(boite(T.i * 2 + 0.2, 0.3, T.i * 2 + 0.2, 0.02), s === 0 ? '#b98450' : s === 1 ? '#39487f' : '#7d68c9', { p: [0, 0.15, 0] });
  /* Seuil incliné devant la porte. */
  a.add(boite(T.porte * 2, 0.24, 1.9, 0.05), S.toit, { p: [0, -0.2, -T.e - 0.75], r: [-0.5, 0, 0] });
  for (let k = 0; k < 4; k++) {
    const M = new Mat4().makeRotationY(k * Math.PI / 2), porte = k === 2, w = porte ? T.porte : T.fen, pil = T.e - w;
    /* Piliers de part et d'autre de l'ouverture, puis allège et linteau. */
    for (const c of [-1, 1]) a.add(boite(pil, T.h - 0.3, ep, 0.06), S.mur, { p: [c * (w + pil / 2), T.h / 2, m], m: M, ...mur });
    const h1 = porte ? T.hPorte : T.f1; a.add(boite(w * 2 + 0.1, T.h - 0.3 - h1, ep, 0.05), S.mur, { p: [0, (T.h - 0.15 + h1) / 2, m], m: M, ...mur });
    if (!porte) a.add(boite(w * 2 + 0.1, T.f0, ep, 0.05), S.mur, { p: [0, T.f0 / 2 + 0.05, m], m: M, ...mur });
    /* Encadrement lumineux de l'ouverture. */
    const y0 = porte ? T.sol : T.f0; for (const c of [-1, 1]) a.add(boite(0.12, h1 - y0, 0.12, 0.03), C, { p: [c * w, (h1 + y0) / 2, T.e + 0.02], m: M, lum: 1.5 }); a.add(boite(w * 2 + 0.2, 0.14, 0.14, 0.03), C, { p: [0, h1, T.e + 0.02], m: M, lum: 1.5 });
    if (s === 0) { for (const y of [1.0, 3.3]) a.add(boite(L + 0.2, 0.26, 0.16, 0.05), S.bord, { p: [0, y === 1 ? 0.55 : y, T.e + 0.05], m: M }); for (const c of [-1, 1]) a.add(boite(0.36, T.h, 0.36, 0.08), S.bord, { p: [c * T.e, T.h / 2, T.e], m: M, haut: '#b27a48' }); }
    if (s === 1) { for (const c of [-1, 1]) { a.add(boite(1.1, 1.5, 0.22, 0.07), S.haut, { p: [c * 2, 3.6, T.e + 0.08], m: M, bas: S.mur }); a.add(boite(0.7, 0.12, 0.1, 0.02), C, { p: [c * 2, 3.6, T.e + 0.2], m: M, lum: 1.8 }); a.add(boite(0.5, T.h + 0.2, 0.5, 0.18), S.bord, { p: [c * T.e, T.h / 2, T.e], m: M, bas: '#7f8fbd' }); a.add(boite(1.1, 0.5, 0.2, 0.04), '#24346e', { p: [c * 2, 0.6, T.e + 0.06], m: M }); a.add(boite(1.0, 0.16, 0.08, 0.02), '#ffd23d', { p: [c * 2, 0.6, T.e + 0.17], m: M }); } }
    if (s === 2) { a.add(cyl(0.26, 0.38, T.h + 0.3, 14), S.mur, { p: [T.e, T.h / 2, T.e], m: M, ...mur }); a.add(tore(0.33, 0.07, 18, 8), S.bord, { p: [T.e, 4.1, T.e], r: [Math.PI / 2, 0, 0], m: M }); a.add(new THREE.OctahedronGeometry(0.34), C, { p: [T.e, T.h + 2.75, T.e], e: [0.7, 1.4, 0.7], m: M, lum: 1.6 }); a.add(boite(L, 0.18, 0.14, 0.05), S.bord, { p: [0, 3.35, T.e + 0.05], m: M }); a.add(new THREE.OctahedronGeometry(0.3), C, { p: [0, 3.85, T.e + 0.05], e: [1, 1.4, 0.5], m: M, lum: 1.7 }); }
    /* Toit autour de la trappe, puis le garde-corps. */
    a.add(boite(L - 1.0 + 0.3, 0.3, T.e - 0.95 + 0.15, 0.05), S.toit, { p: [0.5, T.h - 0.15, (T.e + 0.95) / 2 + 0.07], m: M });
    const y = T.h + 0.32; if (s === 0) for (const c of [-1, 0, 1]) a.add(boite(1.0, 0.8, 0.36, 0.08), S.mur, { p: [c * 1.95, y + 0.05, T.e], m: M, ...mur });
    if (s === 1) { a.add(boite(L - 0.4, 0.5, 0.24, 0.06), S.mur, { p: [0, y, T.e], m: M, ...mur }); a.add(boite(L - 0.6, 0.1, 0.28, 0.03), C, { p: [0, y + 0.27, T.e], m: M, lum: 1.6 }); }
    if (s === 2) { a.add(boite(L - 0.6, 0.12, 0.2, 0.05), S.bord, { p: [0, y + 0.35, T.e], m: M }); for (const c of [-1.5, -0.5, 0.5, 1.5]) a.add(cyl(0.07, 0.1, 0.7, 8), S.mur, { p: [c, y, T.e], m: M }); }
  }
  /* Silhouettes : drapeaux et étais de bois, contreforts et antennes, puis anneaux et flèches de cristal. */
  const r = (n - 1) % 3;
  for (let k = 0; k < 4; k++) {
    const M = new Mat4().makeRotationY(k * Math.PI / 2 + Math.PI / 4), D = T.e * Math.SQRT2;
    if (s === 0) { a.add(boite(0.34, 4.6, 0.34, 0.08), S.bord, { p: [0, 1.7, D + 0.75], r: [-0.32, 0, 0], m: M, haut: '#b27a48' }); for (const x of [-0.75, 0, 0.75]) a.add(boule(0.42, 10), '#d9b779', { p: [x, 0.1, D + 1.2], e: [1.05, 0.6, 0.75], m: M }); }
    if (s === 1) { a.add(boite(1.0, 3.4, 1.5, 0.2, 5), S.mur, { p: [0, 0.9, D + 0.25], r: [-0.3, 0, 0], m: M, ...mur }); a.add(boite(0.5, 0.14, 1.1, 0.04), '#ffd23d', { p: [0, 2.62, D - 0.1], r: [0.35, 0, 0], m: M }); a.add(cyl(0.16, 0.2, 2.3, 12), S.bord, { p: [0.55, 4.6, D - 0.05], m: M }); a.add(cyl(0.2, 0.16, 0.3, 12), C, { p: [0.55, 5.8, D - 0.05], m: M, lum: 1.2 }); }
    if (s === 2) { a.add(cone(0.42, 2.7, 12), S.mur, { p: [0, T.h + 1.1, D - 0.02], m: M, ...mur }); a.add(tore(0.36, 0.08, 18, 8), S.bord, { p: [0, T.h + 0.1, D - 0.02], r: [Math.PI / 2, 0, 0], m: M }); a.add(boite(0.34, 3.6, 1.2, 0.14, 5), S.mur, { p: [0, 1.4, D + 0.6], r: [-0.42, 0, 0], m: M, ...mur }); a.add(boule(0.3, 14), S.bord, { p: [0, 0.1, D + 1.35], m: M }); }
  }
  const mat = (x, z, h, dr) => { a.add(cyl(0.06, 0.09, h, 8), S.bord, { p: [x, T.h + h / 2, z] }); if (dr) for (let i = 0; i < 4; i++) a.add(boite(0.36, 0.7 - i * 0.12, 0.05, 0.02), C, { p: [x + 0.22 + i * 0.32, T.h + h - 0.42 + Math.sin(i * 1.3) * 0.08, z + Math.sin(i * 1.5) * 0.08] }); };
  if (s === 0) { mat(-2.4, -2.4, 2.9, 1); if (r > 0) mat(2.4, -2.4, 2.3, 1); a.add(boite(1.2, 1.9, 0.06, 0.02), C, { p: [0, 4.05, -T.e - 0.22], bas: S.bord }); a.add(new THREE.OctahedronGeometry(0.3), '#ffffff', { p: [0, 4.2, -T.e - 0.27], e: [1, 1.3, 0.3] }); }
  if (s === 1) { mat(-2.35, -2.35, 3.2); a.add(new THREE.SphereGeometry(0.75, 18, 10, 0, TAU, 0, 1.1), S.bord, { p: [-2.35, T.h + 2.5, -2.35], r: [2.2, 0, 0.5], haut: C }); a.add(boule(0.13, 10), C, { p: [-2.35, T.h + 3.3, -2.35], lum: 2.6 }); a.add(boite(2.3, 0.7, 0.3, 0.08), '#24346e', { p: [0, 3.55, -T.e - 0.12] }); for (let i = 0; i <= r; i++) a.add(boite(0.42, 0.34, 0.1, 0.04), C, { p: [(i - r / 2) * 0.62, 3.55, -T.e - 0.3], lum: 1.8 }); }
  if (s === 2) { for (let i = 0; i <= r; i++) a.add(tore(3.9 + i * 0.32, 0.09, 56, 8), i % 2 ? C : S.bord, { p: [0, 2.2 + i * 1.15, 0], r: [Math.PI / 2 + (i - 1) * 0.1, i * 0.12, 0], lum: i % 2 ? 1.6 : 0.35 }); a.add(tore(1.15, 0.12, 24, 8, Math.PI), S.bord, { p: [0, 2.75, -T.e - 0.1] }); a.add(new THREE.OctahedronGeometry(0.4), C, { p: [0, 4.15, -T.e - 0.2], e: [0.9, 1.4, 0.5], lum: 1.8 }); }
  /* L'intérieur : une lampe, une caisse d'outils et un tableau de tir. */
  for (const c of [-1, 1]) { a.add(boule(0.14, 10), C, { p: [c * (T.i - 0.15), 3.4, T.i - 0.15], lum: 2.4 }); a.add(boite(0.5, 0.42, 0.5, 0.07), S.bord, { p: [c * (T.i - 0.3), 0.52, T.i - 0.3], haut: C }); }
  a.add(boite(1.5, 0.5, 0.2, 0.06), '#14213f', { p: [0, 1.2, T.i - 0.1], r: [-0.3, 0, 0] }); for (const c of [-0.45, 0, 0.45]) a.add(boite(0.3, 0.2, 0.05, 0.03), C, { p: [c, 1.24, T.i - 0.24], r: [-0.3, 0, 0], lum: 1.8 });
  return _toursGeo[n] = a.fin();
}
/* Une arme de toit. Elle pivote toute seule vers sa cible ; son canon regarde Z. */
function creerArmeTour(n, M) {
  const g = new THREE.Group(), S = styleTour(n), C = accentTour(n), s = STYLES_TOUR.indexOf(S), a = new Atelier(), b = new Atelier(), Z = [Math.PI / 2, 0, 0];
  if (s === 0) {
    a.add(cyl(0.2, 0.32, 0.8, 12), S.bord, { p: [0, 0.4, 0] }); b.add(cyl(0.2, 0.26, 1.2, 14), '#5a6684', { p: [0, 0.1, 0.4], r: Z, haut: '#c0cce6' }); b.add(tore(0.22, 0.06, 16, 8), C, { p: [0, 0.1, 0.98], lum: 1.1 }); b.add(boule(0.3, 14), '#3c4668', { p: [0, 0.1, -0.2] }); for (const c of [-1, 1]) b.add(cyl(0.24, 0.24, 0.1, 14), S.bord, { p: [c * 0.32, 0, 0], r: [0, 0, Math.PI / 2] });
  } else if (s === 1) {
    a.add(cyl(0.3, 0.4, 0.6, 6), S.bord, { p: [0, 0.3, 0] }); b.add(boite(0.7, 0.5, 0.9, 0.14, 5), S.mur, { p: [0, 0.12, 0], haut: S.haut }); for (const c of [-1, 1]) { b.add(cyl(0.09, 0.11, 1.1, 12), '#c7d3ee', { p: [c * 0.2, 0.12, 0.8], r: Z }); b.add(tore(0.11, 0.035, 14, 6), C, { p: [c * 0.2, 0.12, 1.3], lum: 2 }); b.add(boite(0.3, 0.42, 0.62, 0.06), '#24346e', { p: [c * 0.52, 0.3, -0.08] }); for (const y of [0.2, 0.42]) b.add(cyl(0.08, 0.08, 0.06, 10), C, { p: [c * 0.52, y, 0.25], r: Z, lum: 1.8 }); }
  } else {
    a.add(cyl(0.16, 0.34, 0.35, 12), S.bord, { p: [0, 0.18, 0] }); b.add(new THREE.OctahedronGeometry(0.46), C, { p: [0, 0.55, 0], e: [0.75, 0.75, 1.5], lum: 1.7 }); b.add(tore(0.62, 0.05, 28, 8), S.bord, { p: [0, 0.55, 0] }); b.add(tore(0.42, 0.04, 24, 8), S.mur, { p: [0, 0.55, 0.5], lum: 0.8 });
  }
  g.add(a.maille(M)); g.tete = b.maille(M); g.tete.position.y = s === 0 ? 0.85 : s === 1 ? 0.7 : 0.4; g.tete.rotation.order = 'YXZ'; g.add(g.tete); g.bout = s === 0 ? [0, 0.1, 1.05] : s === 1 ? [0.2, 0.12, 1.35] : [0, 0.55, 0.8]; return g;
}

class Tour extends Piece {
  constructor(pos, up, cap) { super('tour', pos, up, cap); }
  batirModele() {
    /* Appelé par Piece pendant la construction : les champs se remplissent ici. */
    this.niveau = this.niveau || 1; const n = this.niveau, S = styleTour(n); this.mat = this.mat || matCartoon({ rugueux: 0.55 }); this.m = this.m || new THREE.Group(); this.m.clear(); this.couleurs = [S.mur, S.bord, accentTour(n), S.toit];
    const c = new THREE.Mesh(geoTour(n), this.mat); c.castShadow = c.receiveShadow = true; this.m.add(c);
    /* Une arme de plus à chaque niveau, puis on repart à une avec une architecture plus puissante. */
    this.armes = Array.from({ length: (n - 1) % 3 + 1 }, (_, i) => { const w = creerArmeTour(n, this.mat); w.position.set([1.75, -1.75, 1.75][i], TOUR.h, [1.75, 1.75, -1.75][i]); w.scale.setScalar(1.7); this.m.add(w); return w; });
    const a = new Atelier(); a.add(cyl(0.9, 0.9, 0.12, 24), S.bord, { p: [0, 0, 0] }); a.add(tore(0.72, 0.05, 28, 6), accentTour(n), { p: [0, 0.07, 0], r: [Math.PI / 2, 0, 0], lum: 2.2 }); a.add(cone(0.26, 0.05, 3), accentTour(n), { p: [0, 0.08, 0], lum: 2 }); this.plateau = new THREE.Mesh(a.fin(), this.mat); this.m.add(this.plateau); this.yp = this.yp ?? TOUR.sol + 0.03;
  }
  ameliorer() {
    if (this.niveau >= TOUR.max) return; const av = styleTour(this.niveau); this.m.children.forEach(o => { if (o === this.plateau) o.geometry.dispose(); else if (o.isGroup) o.traverse(x => x.geometry && x.geometry.dispose()); }); this.niveau++; this.batirModele();
    const k = this.pv / this.max; this.max = PIECES.tour.pv + 70 * (this.niveau - 1); this.pv = Math.min(this.max, this.max * k + this.max * 0.35); this.flash = 1; const c = this.milieu(v3()), S = styleTour(this.niveau);
    JEU.fx.part.gerbe(c, 40, [accentTour(this.niveau), '#ffffff', S.mur], 10, 0.8, 0.6, 0.05, { f: 2 }); JEU.fx.onde(this.pos.clone().addScaledVector(this.up, 0.5), this.up, 6, accentTour(this.niveau), 0.5); Son.jouer(S === av ? 'mur' : 'coffre'); JEU.ui[S === av ? 'annonce' : 'banniere'](S === av ? `Tour niveau ${this.niveau}` : S.nom, S === av ? undefined : `Ta tour passe au niveau ${this.niveau}`);
  }
  get pousse() { return clamp(this.t / 0.9); }
  dansCarre(l, r) { return Math.abs(l.x) < r && Math.abs(l.z) < r; }
  dedans(l) { return l.y > -0.8 && l.y < TOUR.h - 0.6 && this.dansCarre(l, TOUR.i); }
  dessus(l) {
    if (l.y > TOUR.h - 0.9) return this.dansCarre(l, TOUR.e + 0.1) ? TOUR.h : null;
    if (this.dansCarre(l, TOUR.i + 0.05) || (Math.abs(l.x) < TOUR.porte && l.z < 0 && l.z > -TOUR.e - 0.1)) return TOUR.sol;
    if (Math.abs(l.x) < TOUR.porte && l.z < 0 && l.z > -TOUR.e - 1.6) return lerp(-0.6, TOUR.sol, clamp((l.z + TOUR.e + 1.6) / 1.5)); return null;
  }
  /* Le joueur est soit dehors, soit dedans : on ne change de côté que par la porte. */
  bloque(l) {
    if (l.y < -1.2 || l.y > TOUR.h - 0.7 || this.pousse < 1) return null; const j = JEU.joueur; if (j.monte === this) return null;
    const T = TOUR, b = 0.4, ax = Math.abs(l.x), az = Math.abs(l.z), couloir = ax < T.porte && l.z < -T.i + b + 0.1 && l.z > -T.e - b;
    if (couloir && l.y < T.hPorte) { const m = T.porte - b + 0.05; return ax > m ? _p3.set((l.x > 0 ? m : -m) - l.x, 0, 0) : null; }
    if (j.dedans === this) { const m = T.i - b, x = clamp(l.x, -m, m), z = clamp(l.z, -m, m); return x === l.x && z === l.z ? null : _p3.set(x - l.x, 0, z - l.z); }
    const m = T.e + b; if (ax >= m || az >= m) return null; return m - ax < m - az ? _p3.set(l.x >= 0 ? m - ax : ax - m, 0, 0) : _p3.set(0, 0, l.z >= 0 ? m - az : az - m);
  }
  /* La porte et les meurtrières laissent passer les tirs. */
  touche(a, dir, L) {
    const p = this.local(a, _p1), d = _p2.copy(dir).applyQuaternion(this.inv), T = TOUR; let t0 = 0, t1 = 1e9, ax = -1;
    [[p.x, d.x, -T.e, T.e], [p.y, d.y, 0, T.h], [p.z, d.z, -T.e, T.e]].forEach(([q, v, m, M], i) => { if (Math.abs(v) < 1e-6) { if (q < m || q > M) t1 = -1; return; } const a0 = (m - q) / v, a1 = (M - q) / v; if (Math.min(a0, a1) > t0) { t0 = Math.min(a0, a1); ax = i; } t1 = Math.min(t1, Math.max(a0, a1)); });
    if (t0 > t1 || t0 > L) return -1; const y = p.y + d.y * t0;
    if (ax === 0 || ax === 2) { const u = Math.abs(ax ? p.x + d.x * t0 : p.z + d.z * t0), porte = ax === 2 && d.z > 0; if (porte ? u < T.porte && y < T.hPorte : u < T.fen && y > T.f0 && y < T.f1) return t1 - 0.4 <= L ? t1 - 0.4 : -1; }
    return t0;
  }
  milieu(s) { return s.copy(this.pos).addScaledVector(this.up, 2.6); }
  maj(dt) {
    this.t += dt; const k = this.pousse, J = JEU, j = J.joueur; this.m.scale.set(1, Math.max(0.02, k), 1);
    this.flash = Math.max(0, this.flash - dt * 6); this.mat.u.uFlash.value = this.flash * 0.4; const u = this.pv / this.max; this.mat.color.setRGB(1, 0.55 + 0.45 * u, 0.5 + 0.5 * u);
    if (k < 1 && Math.random() < dt * 30) J.fx.poussiere(v3().copy(this.pos).addScaledVector(tangenteAuHasard(this.up), 3), J.planete.def.sol, 2, 0.5);
    const y = j.monte === this ? clamp(this.local(j.pos, _p1).y - 0.06, TOUR.sol, TOUR.h - 0.05) : j.sur === this && this.local(j.pos, _p1).y > 3 ? TOUR.h - 0.05 : TOUR.sol + 0.03; this.yp = amorti(this.yp, y, j.monte === this ? 60 : 7, dt); this.plateau.position.y = this.yp;
    if (k >= 1) this.tirer(dt);
  }
  /* Les armes du toit tirent seules, sans remplacer le joueur. Elles vont plus vite quand il est aux commandes, à l'intérieur. */
  tirer(dt) {
    const J = JEU, n = this.niveau, N = this.armes.length, S = styleTour(n); this.guet = (this.guet || 0) - dt; if (this.guet < 0) { this.guet = 0.3; this.cible = J.allies.cible(v3().copy(this.pos).addScaledVector(this.up, TOUR.h + 1), 30); }
    if (this.cible && (this.cible.mort || this.cible.cache)) this.cible = null; this.tir -= dt * (J.joueur.dedans === this ? 1.7 : 1);
    this.armes.forEach((w, i) => { if (!this.cible) { w.tete.rotation.x *= 0.9; w.tete.rotation.y += dt * 0.5 * (i % 2 ? -1 : 1); return; } const l = this.local(this.cible.centre(_p3), v3()).sub(w.position); l.y -= w.tete.position.y * 1.7; l.normalize(); w.tete.rotation.y = Math.atan2(l.x, l.z); w.tete.rotation.x = -Math.asin(clamp(l.y, -0.9, 0.9)); });
    if (!this.cible || this.tir > 0) return; const pas = 0.95 / N; this.tir = pas; const w = this.armes[this.tour = ((this.tour || 0) + 1) % N]; this.m.updateMatrixWorld(true); const b = w.tete.localToWorld(v3(...w.bout)), c = this.cible.centre(v3()); if (this.cible.v) c.addScaledVector(this.cible.v, b.distanceTo(c) / 95);
    J.proj.tirer(S.tir, b, c.sub(b).normalize().multiplyScalar(S.tir === 'comete' ? 70 : 95), { ami: true, deg: (7 + 4 * n) * pas * J.durete(), vie: S.tir === 'comete' ? 0.6 : 0.45, src: 'tour' }); J.fx.part.emettre(b, v3(), accentTour(n), 0.09, 1.5, 0.2, { f: 2.2 }); Son.jouer('laser', J.volume(b) * 0.3);
  }
  retirer() { super.retirer(); this.m.children.forEach(o => { if (o === this.plateau) o.geometry.dispose(); else if (o.isGroup) o.traverse(x => x.geometry && x.geometry.dispose()); }); const j = JEU.joueur; if (j && j.dedans === this) j.dedans = null; if (j && j.monte === this) j.monte = null; }
}
