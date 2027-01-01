'use strict';
/* Les lieux : villages, maisons où l'on entre, belvédères et grands monuments. Chaque planète a son architecture. */

const ARCHIS = {
  verdane: { mur: '#fff1d2', mur2: '#ffe0ae', bois: '#8f5c36', toit: '#e9a83c', toit2: '#b87322', pierre: '#a99f9b', plancher: '#c98f52', lampe: '#ffd58a', vif: '#e85b3f', vif2: '#4fae2b', forme: 'pignon', village: ['Chaumine', 'Trois-Navets', 'Pré-Biscornu', 'Fond-du-Pré'], boisson: 'Boire au puits' },
  ambrelune: { mur: '#f3bd7c', mur2: '#ffd9a0', bois: '#a5562f', toit: '#e08a48', toit2: '#b9592f', pierre: '#c97844', plancher: '#e7a866', lampe: '#ffe08a', vif: '#ff5f7f', vif2: '#24b3c4', forme: 'terrasse', village: ['Souk-aux-Grains', 'Bab-Sablon', 'Trois-Jarres', 'Puits-Perdu'], boisson: 'Boire à l’oasis' },
  givrale: { mur: '#a5724c', mur2: '#c08a5e', bois: '#6d452e', toit: '#ffffff', toit2: '#a9cbea', pierre: '#8b9dc0', plancher: '#b07f58', lampe: '#ffc46a', vif: '#e2415a', vif2: '#2f8fd8', forme: 'chalet', village: ['Brr-les-Bains', 'Moufle-sur-Neige', 'Col-Givré', 'Stalactiville'], boisson: 'Tremper dans la source chaude' },
  sucrelin: { mur: '#d8924e', mur2: '#f0b878', bois: '#8a4a2c', toit: '#ff9ccb', toit2: '#e35f9c', pierre: '#fff2dc', plancher: '#f3d7a4', lampe: '#fff0a0', vif: '#ff4f86', vif2: '#59c8ff', forme: 'glacage', village: ['Miel-en-Croûte', 'Choubidou', 'Praline-les-Bains', 'Petit-Four'], boisson: 'Goûter la grenadine' },
  fournaise: { mur: '#66545c', mur2: '#7d666a', bois: '#3a2f38', toit: '#d07a3e', toit2: '#8c4526', pierre: '#4a3d47', plancher: '#8a6a5e', lampe: '#ff9a3a', vif: '#ff6a1f', vif2: '#ffcf4a', forme: 'forge', village: ['Tison', 'Bourg-Brasier', 'Cent-Enclumes', 'Suie-Basse'], boisson: 'Boire la potion de braise' },
  necroz: { mur: '#77619c', mur2: '#8f78b6', bois: '#3a2a58', toit: '#3f2f72', toit2: '#261a4a', pierre: '#584a7e', plancher: '#6d558c', lampe: '#b8ff5a', vif: '#d6ff5a', vif2: '#ff7be0', forme: 'sorciere', village: ['Frissonville', 'Os-la-Forêt', 'Minuit-Moins-Une', 'Crypte-les-Oies'], boisson: 'Goûter la marmite' },
};

/* ---------- Plan : chaque bloc donne à la fois ce qu'on voit et ce qui arrête les pas, les tirs et la caméra ---------- */
class Plan {
  constructor(def) { this.S = ARCHIS[def.id]; this.id = def.id; this.a = new Atelier(); this.b = []; this.tirs = []; this.pose = []; this.pv = 1500; }
  /* x et z au milieu, y en bas. */
  choc(x, y, z, l, h, p, s) {
    const o = [x - l / 2, x + l / 2, y, y + h, z - p / 2, z + p / 2, s || 0]; this.b.push(o); if (!s) { this.tirs.push(o); return this; }
    for (let i = 0; i < 6; i++) { const k = (i + 0.5) / 6, t = Math.abs(s) === 1 ? [o[0] + (o[1] - o[0]) * i / 6, o[0] + (o[1] - o[0]) * (i + 1) / 6, y, 0, o[4], o[5]] : [o[0], o[1], y, 0, o[4] + (o[5] - o[4]) * i / 6, o[4] + (o[5] - o[4]) * (i + 1) / 6]; t[3] = y + h * (s < 0 ? 1 - k : k); this.tirs.push(t); } return this;
  }
  bloc(x, y, z, l, h, p, c, o = {}) { this.a.add(boite(l, h, p, o.a ?? 0.1), c, { p: [x, y + h / 2, z], ...o }); if (!o.vide) this.choc(x, y, z, l, h, p); return this; }
  deco(g, c, o) { this.a.add(g, c, o); return this; }
  /* Mur droit percé de portes et de fenêtres : [milieu, largeur, bas, haut]. Le dégradé reste continu d'un pan à l'autre. */
  mur(x0, z0, x1, z1, y, h, c, trous = [], e = 0.32) {
    const X = Math.abs(x1 - x0) > Math.abs(z1 - z0), a = X ? Math.min(x0, x1) : Math.min(z0, z1), b = X ? Math.max(x0, x1) : Math.max(z0, z1), f = X ? z0 : x0, ton = v => '#' + new Color(c).multiplyScalar(lerp(0.76, 1.06, clamp((v - y) / h))).getHexString();
    const pan = (u, v, p, q) => { if (v - u < 0.03 || q - p < 0.03) return; const o = { a: 0.01, bas: ton(p), haut: ton(q), vide: 1 }, l = v - u + 0.03, g = q - p + 0.03; if (X) this.bloc((u + v) / 2, p, f, l, g, e, c, o).choc((u + v) / 2, p, f, v - u, q - p, e); else this.bloc(f, p, (u + v) / 2, e, g, l, c, o).choc(f, p, (u + v) / 2, e, q - p, v - u); };
    let u = a; for (const [m, l, p, q] of [...trous].sort((i, j) => i[0] - j[0])) { pan(u, m - l / 2, y, y + h); pan(m - l / 2, m + l / 2, y, y + p); pan(m - l / 2, m + l / 2, y + q, y + h); u = m + l / 2; this.cadre(X, m, f, l, y + p, y + q, e, p < 0.1); } pan(u, b, y, y + h); return this;
  }
  /* Encadrement en bois, et une jardinière sous les fenêtres. */
  cadre(X, m, f, l, y0, y1, e, porte) {
    const S = this.S, B = (u, y, w, h, d = e + 0.16, c = S.bois) => this.a.add(X ? boite(w, h, d, 0.04) : boite(d, h, w, 0.04), c, { p: X ? [m + u, y + h / 2, f] : [f, y + h / 2, m + u] });
    [-1, 1].forEach(s => B(s * (l / 2 + 0.05), y0, 0.16, y1 - y0)); B(0, y1 - 0.02, l + 0.42, 0.2); if (!porte) B(0, y0 - 0.14, l + 0.34, 0.16, e + 0.4);
  }
  /* Escalier : des marches pour l'œil, une pente douce pour les pieds. sens : ±1 monte le long de x, ±2 le long de z. */
  marches(x, y, z, l, h, p, sens, c, n = 9) {
    const X = Math.abs(sens) === 1, L = X ? l : p; for (let i = 0; i < n; i++) { const k = ((i + 0.5) / n - 0.5) * L * Math.sign(sens), hm = h * (i + 1) / n; this.a.add(X ? boite(L / n + 0.02, hm, p, 0.03) : boite(l, hm, L / n + 0.02, 0.03), c, { p: X ? [x + k, y + hm / 2, z] : [x, y + hm / 2, z + k] }); } return this.choc(x, y, z, l, h, p, sens);
  }
  /* Mur rond : une couronne de petits blocs invisibles. `libre(angle)` laisse la porte ouverte. */
  rond(x, y, z, R, h, libre, e = 0.9) { const n = Math.ceil(TAU * R / (e * 0.8)); for (let i = 0; i < n; i++) { const t = i / n * TAU; if (libre && libre(t > Math.PI ? t - TAU : t)) continue; this.choc(x + Math.sin(t) * R, y, z + Math.cos(t) * R, e, h, e); } return this; }
  fini() { let r = 0, h = 0; for (const o of this.b) { r = Math.max(r, Math.hypot(Math.max(-o[0], o[1]), Math.max(-o[4], o[5]))); h = Math.max(h, o[3]); } return { geo: this.a.fin(), b: this.b, tirs: this.tirs, pose: this.pose, r, h, pv: this.pv, S: this.S, mobile: this.mobile, machine: this.machine }; }
}

/* ---------- Toits : une forme par planète ---------- */
function poserToit(P, y, l, p) {
  const S = P.S, f = S.forme;
  if (f === 'pignon' || f === 'chalet') {
    const h = f === 'chalet' ? 2.9 : 2.3, w = l / 2 + 0.7, L = Math.hypot(w, h), an = Math.atan2(h, w), e = f === 'chalet' ? 0.5 : 0.36;
    [-1, 1].forEach(s => { P.deco(boite(L + 0.1, e, p + 1.3, 0.14, 5), S.toit, { p: [s * w / 2, y + h / 2 + 0.05, 0], r: [0, 0, -s * an], bas: S.toit2 }); P.choc(s * w / 2, y - 0.1, 0, w, h + 0.3, p + 1.2, -s);
      if (f === 'pignon') for (let i = 0; i < 4; i++) { const k = (i + 0.5) / 4; P.deco(boite(0.16, 0.12, p + 1.36, 0.05), S.toit2, { p: [s * w * k, y + h * (1 - k) + 0.26, 0], r: [0, 0, -s * an] }); }
      else for (let i = 0; i < 6; i++) P.deco(cone(0.09, 0.4 + (i * 7 % 5) * 0.12, 6), '#d8f4ff', { p: [s * (w + 0.02), y - 0.42 - (i * 7 % 5) * 0.05, -p / 2 + i * p / 5], r: [Math.PI, 0, 0], lum: 0.25 }); });
    const t = new THREE.Shape([new V2(-l / 2, 0), new V2(l / 2, 0), new V2(0, h * l / 2 / w)]); [-1, 1].forEach(s => P.deco(new THREE.ExtrudeGeometry(t, { depth: 0.24, bevelEnabled: false }), S.mur2, { p: [0, y - 0.05, s * p / 2 - 0.12] }));
    P.deco(boite(0.42, 0.42, p + 1.5, 0.14, 5), f === 'chalet' ? '#ffffff' : S.toit2, { p: [0, y + h + 0.14, 0] }); P.deco(tore(0.34, 0.1, 18, 7), S.bois, { p: [0, y + h * 0.42, p / 2 + 0.14] }); P.deco(cyl(0.32, 0.32, 0.06, 16), S.lampe, { p: [0, y + h * 0.42, p / 2 + 0.13], r: [Math.PI / 2, 0, 0], lum: 1.1 });
    P.bloc(l * 0.27, y + 0.4, -p * 0.24, 0.85, h + 0.5, 0.85, S.pierre); P.deco(boite(1.05, 0.24, 1.05, 0.08), f === 'chalet' ? '#ffffff' : S.pierre, { p: [l * 0.27, y + h + 0.95, -p * 0.24] });
  } else if (f === 'terrasse') {
    P.bloc(0, y, 0, l + 0.5, 0.34, p + 0.5, S.toit, { a: 0.08 }); const n = 4; for (const [X, L, d] of [[1, l, p / 2 + 0.05], [1, l, -p / 2 - 0.05], [0, p, l / 2 + 0.05], [0, p, -l / 2 - 0.05]]) for (let i = 0; i < n; i++) { const u = ((i + 0.5) / n - 0.5) * (L + 0.3); if (X) P.bloc(u, y + 0.3, d, L / n * 0.62, 0.62, 0.34, S.mur2); else P.bloc(d, y + 0.3, u, 0.34, 0.62, L / n * 0.62, S.mur2); }
    const c = [S.vif, '#fff4dc'], q = l * 0.2; [-1, 1].forEach(s => [-1, 1].forEach(k => P.deco(cyl(0.06, 0.07, 2.4, 7), S.bois, { p: [-q + s * l * 0.22, y + 1.5, k * p * 0.32] }))); for (let i = 0; i < 6; i++) P.deco(boite(l * 0.5 / 6 + 0.02, 0.07, p * 0.72, 0.03), c[i % 2], { p: [-q + ((i + 0.5) / 6 - 0.5) * l * 0.5, y + 2.72 - Math.abs(i - 2.5) * 0.06, 0], lum: 0.1 });
    P.deco(new THREE.SphereGeometry(1.05, 20, 10, 0, TAU, 0, Math.PI / 2), S.vif2, { p: [l * 0.27, y + 0.32, 0], haut: '#a8fff0' }); P.choc(l * 0.27, y + 0.3, 0, 1.6, 0.8, 1.6); P.deco(cone(0.12, 0.6, 8), '#ffd83d', { p: [l * 0.27, y + 1.6, 0], lum: 0.6 });
  } else if (f === 'glacage') {
    P.deco(new THREE.SphereGeometry(1, 30, 12, 0, TAU, 0, Math.PI / 2), S.toit, { p: [0, y, 0], e: [l * 0.66, 2.5, p * 0.68], bas: S.toit2, haut: '#ffd9ec' }); for (let i = 0; i < 5; i++) { const k = 1 - i * 0.19; P.choc(0, y - 0.05, 0, l * 1.08 * k, 0.75 + i * 0.44, p * 1.1 * k); }
    for (let i = 0; i < 16; i++) { const t = i / 16 * TAU, g = 0.3 + (i * 5 % 4) * 0.13; P.deco(capsule(0.3, g, 7), S.toit, { p: [Math.cos(t) * l * 0.64, y - 0.06 - g * 0.4, Math.sin(t) * p * 0.66], bas: S.toit, haut: S.toit }); }
    for (let i = 0; i < 26; i++) { const t = i * 2.4, k = 0.25 + (i % 7) / 10, c = ['#ffffff', '#ffe14d', '#59d8ff', '#8fee5a', '#ff4f86'][i % 5], hh = Math.sqrt(1 - k * k); P.deco(capsule(0.08, 0.26, 5), c, { p: [Math.cos(t) * l * 0.66 * k, y + 2.5 * hh + 0.03, Math.sin(t) * p * 0.68 * k], r: [t, 0, t * 1.7], lum: 0.2 }); }
    P.deco(boule(0.62, 18), '#ff2f4f', { p: [0, y + 2.9, 0], lum: 0.15, haut: '#ff8a9a' }); P.deco(cyl(0.04, 0.05, 0.7, 6), '#3f9a3a', { p: [0.1, y + 3.7, 0], r: [0, 0, -0.3] });
  } else if (f === 'forge') {
    P.choc(0, y, 0, l + 0.9, 1.5, p + 0.9, 2); const an = Math.atan2(1.5, p + 0.9); P.deco(boite(l + 1, 0.3, Math.hypot(1.5, p + 0.9) + 0.1, 0.08), S.toit, { p: [0, y + 0.75, 0], r: [-an, 0, 0], bas: S.toit2, haut: '#ffb070' }); P.bloc(0, y - 0.02, p / 2 - 0.1, l, 1.2, 0.24, S.mur, { vide: 1 });
    for (let i = 0; i < 5; i++) P.deco(cyl(0.1, 0.1, Math.hypot(1.5, p + 0.9), 7), S.toit2, { p: [(i / 4 - 0.5) * (l + 0.5), y + 0.95, 0], r: [Math.PI / 2 - an, 0, 0] });
    [[-l * 0.3, 3.2, 0.5], [-l * 0.12, 2.3, 0.36]].forEach(([x, h, r]) => { P.deco(cyl(r, r * 1.25, h, 14), S.pierre, { p: [x, y + 0.6 + h / 2, p * 0.2], haut: '#a88a88' }); P.deco(tore(r, 0.12, 18, 6), S.vif, { p: [x, y + 0.6 + h, p * 0.2], r: [Math.PI / 2, 0, 0], lum: 2.4 }); P.deco(cyl(r * 0.86, r * 0.86, 0.1, 14), '#ffb02a', { p: [x, y + 0.58 + h, p * 0.2], lum: 3 }); P.choc(x, y, p * 0.2, r * 2, h + 0.6, r * 2); });
  } else {
    P.bloc(0, y, 0, l + 1.3, 0.3, p + 1.3, S.toit, { a: 0.12, haut: '#5f4a9a' }); let x = 0, h = y + 0.3; [[1, 1.5], [0.72, 1.4], [0.48, 1.3], [0.26, 1.7]].forEach(([k, g], i) => { P.deco(new THREE.CylinderGeometry(l * 0.5 * k * 0.7, l * 0.5 * k, g + 0.06, 8), S.toit, { p: [x, h + g / 2, 0], r: [0, Math.PI / 8, -0.1 * i], bas: S.toit2, haut: '#6a52aa' }); if (i < 3) P.choc(x, h, 0, l * 0.72 * k, g, l * 0.72 * k); h += g * 0.96; x += 0.13 * i + 0.05; });
    P.deco(cone(0.34, 1.3, 8), S.toit, { p: [x + 0.35, h + 0.2, 0], r: [0, 0, -0.9] }); P.deco(boule(0.2, 10), S.vif, { p: [x + 0.95, h + 0.42, 0], lum: 2.4 }); P.deco(tore(l * 0.47, 0.13, 26, 6), S.vif2, { p: [0, y + 0.48, 0], r: [Math.PI / 2, 0, 0], lum: 0.7 });
  }
}
/* Ce qui habille une façade, selon la planète. */
function habiller(P, y, l, p, h) {
  const S = P.S, f = S.forme, z = p / 2 + 0.2; [-1, 1].forEach(s => [-1, 1].forEach(k => P.deco(f === 'chalet' || f === 'glacage' ? cyl(0.24, 0.24, h, 10) : boite(0.42, h, 0.42, 0.07), f === 'glacage' ? '#ffffff' : f === 'terrasse' ? S.mur2 : f === 'forge' ? S.toit2 : S.bois, { p: [s * l / 2, y + h / 2, k * p / 2] })));
  [-1, 1].forEach(s => { P.deco(boite(0.1, 0.1, 0.5, 0.03), S.bois, { p: [s * 1.3, y + 2.5, z + 0.14] }); P.deco(boite(0.3, 0.42, 0.3, 0.09), S.lampe, { p: [s * 1.3, y + 2.16, z + 0.34], lum: 1.7 }); P.deco(cone(0.26, 0.2, 6), S.bois, { p: [s * 1.3, y + 2.46, z + 0.34] }); });
  if (f === 'chalet') for (const i of [0, 5]) [-1, 1].forEach(s => P.deco(cyl(0.13, 0.13, l + 0.5, 8), S.mur2, { p: [0, y + 0.3 + i * 0.52, s * (p / 2 + 0.06)], r: [0, 0, Math.PI / 2], e: [1, 1, s > 0 && !i ? 0.5 : 1] }));
  if (f === 'glacage') for (let i = 0; i < 9; i++) P.deco(boule(0.2, 9), ['#ff4f86', '#59c8ff', '#ffe14d'][i % 3], { p: [(i / 8 - 0.5) * (l - 0.6), y + h - 0.2, z + 0.02], lum: 0.25 });
  if (f === 'pignon') [-1, 1].forEach(s => { P.deco(boite(1.3, 0.3, 0.42, 0.08), S.bois, { p: [s * 2.15, y + 0.72, z + 0.16] }); for (let i = 0; i < 5; i++) P.deco(boule(0.15, 8), ['#ff6fae', '#ffd23d', '#ffffff'][i % 3], { p: [s * 2.15 + (i - 2) * 0.24, y + 0.98, z + 0.2] }); });
  if (f === 'terrasse') for (let i = 0; i < 5; i++) P.deco(cyl(0.1, 0.1, 0.7, 7), S.bois, { p: [(i / 4 - 0.5) * (l - 1.4), y + h - 0.28, z], r: [Math.PI / 2, 0, 0] });
  if (f === 'forge') [-1, 1].forEach(s => { P.deco(boite(0.12, h, 0.12, 0.03), S.vif, { p: [s * (l / 2 - 0.55), y + h / 2, z - 0.02], lum: 1.6 }); });
  if (f === 'sorciere') { [-1, 1].forEach(s => P.deco(cyl(0.05, 0.12, 1.2, 6), S.bois, { p: [s * (l / 2 + 0.15), y + h + 0.1, z], r: [0.4, 0, -s * 0.6] })); P.deco(boule(0.42, 12), '#ff9a2e', { p: [-l / 2 + 0.5, y + 0.36, z + 0.6], e: [1.15, 0.9, 1.15], lum: 0.5 }); }
}
function meubler(P, y, l, p) {
  const S = P.S, x = l / 2, z = p / 2; P.bloc(-x + 1.25, y, -z + 0.75, 1.9, 0.5, 1.1, S.vif2, { a: 0.16 }); P.deco(boite(0.5, 0.24, 0.8, 0.1, 5), '#ffffff', { p: [-x + 0.7, y + 0.58, -z + 0.75] }); P.deco(boite(2, 0.8, 0.14, 0.05), S.bois, { p: [-x + 1.25, y + 0.45, -z + 0.22] });
  P.deco(cyl(1.35, 1.35, 0.04, 26), S.vif, { p: [0, y + 0.02, 0.4], haut: S.vif, bas: S.vif }); P.deco(tore(1.1, 0.05, 28, 4), S.lampe, { p: [0, y + 0.05, 0.4], r: [Math.PI / 2, 0, 0] });
  P.deco(cyl(0.02, 0.02, 0.7, 5), S.bois, { p: [0, y + 2.75, 0] }); P.deco(boule(0.26, 14), S.lampe, { p: [0, y + 2.3, 0], lum: 2.2 }); P.deco(cone(0.44, 0.3, 14), S.vif, { p: [0, y + 2.52, 0] });
  P.pose.push(['armoire', x - 0.85, y, -z + 0.55, 0]);
}

/* ---------- Bâtiments ---------- */
const BATIMENTS = {
  petite(P) {
    const S = P.S, l = 6.6, p = 5.8, h = 3.1; P.bloc(0, -1.3, 0, l + 0.5, 1.5, p + 0.5, S.pierre); P.bloc(0, 0.08, 0, l - 0.1, 0.13, p - 0.1, S.plancher, { a: 0.02, vide: 1 }); P.bloc(0, -0.6, p / 2 + 0.75, 2.2, 0.72, 1, S.pierre);
    P.mur(-l / 2, p / 2, l / 2, p / 2, 0.2, h, S.mur, [[0, 1.9, 0, 2.35], [-2.15, 1.05, 0.95, 2.05], [2.15, 1.05, 0.95, 2.05]]); P.mur(-l / 2, -p / 2, l / 2, -p / 2, 0.2, h, S.mur, [[0.2, 1.4, 1.05, 2.1]]);
    [-1, 1].forEach(s => P.mur(s * l / 2, -p / 2, s * l / 2, p / 2, 0.2, h, S.mur, [[0.5, 1.5, 0.95, 2.1]])); P.bloc(0, 0.2 + h, 0, l + 0.2, 0.2, p + 0.2, S.bois, { a: 0.04 }); habiller(P, 0.2, l, p, h); meubler(P, 0.2, l, p); poserToit(P, h + 0.4, l, p); P.porte = [0, 4.2];
  },
  /* Deux niveaux, un escalier à l'intérieur et un balcon sur la place. */
  etage(P) {
    const S = P.S, l = 7.6, p = 6.8, h = 3.15, x = l / 2, z = p / 2, y2 = 3.55; P.bloc(0, -1.3, 0, l + 0.5, 1.5, p + 0.5, S.pierre); P.bloc(0, 0.08, 0, l - 0.1, 0.13, p - 0.1, S.plancher, { a: 0.02, vide: 1 }); P.bloc(0, -0.6, z + 0.75, 2.4, 0.72, 1, S.pierre);
    P.mur(-x, z, x, z, 0.2, h, S.mur, [[0, 2, 0, 2.4], [-2.5, 1.2, 0.95, 2.1], [2.5, 1.2, 0.95, 2.1]]); P.mur(-x, -z, x, -z, 0.2, h, S.mur); [-1, 1].forEach(s => P.mur(s * x, -z, s * x, z, 0.2, h, S.mur, [[1.2, 1.6, 0.95, 2.1]]));
    P.marches(-0.2, 0.2, -z + 0.95, 5, y2 - 0.2, 1.35, 1, S.bois);
    /* Le plancher de l'étage laisse un trou au-dessus des marches. */
    P.bloc(0, y2 - 0.22, (z - (-z + 1.7)) / 2 - z + 1.7, l, 0.22, p - 1.7, S.plancher, { a: 0.03 }); P.bloc(x - 0.62, y2 - 0.22, -z + 0.85, 1.25, 0.22, 1.7, S.plancher, { a: 0.03 }); P.bloc(-x + 0.3, y2 - 0.22, -z + 0.85, 0.6, 0.22, 1.7, S.plancher, { a: 0.03 });
    for (let i = 0; i < 5; i++) P.deco(boite(0.1, 0.9, 0.1, 0.03), S.bois, { p: [-2.6 + i * 1.15, y2 + 0.45, -z + 1.78] }); P.deco(boite(5, 0.12, 0.14, 0.04), S.bois, { p: [-0.35, y2 + 0.95, -z + 1.78] });
    P.mur(-x, z, x, z, y2, 2.85, S.mur2, [[0, 2.2, 0, 2.3], [-2.6, 1.1, 0.8, 2], [2.6, 1.1, 0.8, 2]]); P.mur(-x, -z, x, -z, y2, 2.85, S.mur2, [[-1, 2.4, 0.9, 2.1]]); [-1, 1].forEach(s => P.mur(s * x, -z, s * x, z, y2, 2.85, S.mur2, [[0.8, 1.8, 0.8, 2.1]]));
    P.bloc(0, y2 - 0.25, z + 1.15, 5.4, 0.25, 2.2, S.bois, { a: 0.05 }); [-1, 1].forEach(s => { P.deco(boite(0.2, 1.7, 0.2, 0.05), S.bois, { p: [s * 2.3, y2 - 0.85, z + 0.8], r: [0.75, 0, 0] }); P.bloc(s * 2.62, y2, z + 1.15, 0.14, 0.72, 2.1, S.vif, { a: 0.04 }); }); [-1.7, 1.7].forEach(k => P.bloc(k, y2, z + 2.18, 1.9, 0.72, 0.14, S.vif, { a: 0.04 }));
    P.bloc(0, y2 + 2.85, 0, l + 0.2, 0.2, p + 0.2, S.bois, { a: 0.04 }); habiller(P, 0.2, l, p, 6.1); meubler(P, 0.2, l, p + 0.01);
    P.deco(boule(0.24, 12), S.lampe, { p: [0, y2 + 2.2, 0], lum: 2.2 }); P.bloc(-x + 0.9, y2, 0.6, 1, 0.75, 1.5, S.bois); P.deco(boite(0.6, 0.05, 0.8, 0.02), '#ffffff', { p: [-x + 0.9, y2 + 0.78, 0.6] }); poserToit(P, y2 + 3.05, l, p); P.pv = 2100; P.porte = [0, 4.8];
  },
  /* Halle du marché : quatre côtés ouverts, des étals et un toit où se percher. */
  halle(P) {
    const S = P.S, l = 9.6, p = 6.4; P.bloc(0, -1.3, 0, l + 0.6, 1.5, p + 0.6, S.pierre); [-1, 0, 1].forEach(i => [-1, 1].forEach(s => { P.bloc(i * (l / 2 - 0.4), 0.2, s * (p / 2 - 0.4), 0.5, 3.4, 0.5, S.forme === 'glacage' ? '#ffffff' : S.bois); P.deco(boite(0.8, 0.3, 0.8, 0.08), S.pierre, { p: [i * (l / 2 - 0.4), 0.35, s * (p / 2 - 0.4)] }); }));
    P.bloc(0, 3.6, 0, l + 0.1, 0.24, p + 0.1, S.bois, { a: 0.05 }); [-1, 1].forEach(s => { P.bloc(s * 2.6, 0.2, -0.4, 3.2, 0.95, 1.3, S.mur2); const c = [S.vif, '#ffffff', S.vif2, S.lampe]; for (let i = 0; i < 9; i++) P.deco(boule(0.2 + (i % 3) * 0.05, 9), c[(i + (s > 0 ? 1 : 0)) % 4], { p: [s * 2.6 - 1.2 + (i % 5) * 0.6, 1.32, -0.75 + (i / 5 | 0) * 0.55] }); for (let i = 0; i < 6; i++) P.deco(boite(0.56, 0.08, 1.9, 0.03), i % 2 ? '#ffffff' : s > 0 ? S.vif : S.vif2, { p: [s * 2.6 - 1.4 + i * 0.56, 2.75, 0.1], r: [0.2, 0, 0] }); });
    P.deco(boule(0.3, 14), S.lampe, { p: [0, 3.1, 0], lum: 2.2 }); poserToit(P, 3.84, l, p); P.pose.push(['caisse', -0.2, 0.2, -2, 0.4], ['caisse', 0.9, 0.2, -2.2, 1.1]); P.pv = 1300; P.porte = [0, 4.4];
  },
  /* Belvédère : on monte par l'escalier, un canon à bonhomme attend en haut. */
  belvedere(P) {
    const S = P.S, h = 5.2; [-1, 1].forEach(s => [-1, 1].forEach(k => P.bloc(s * 2.2, -1, k * 2.2, 0.5, h + 1, 0.5, S.bois))); [1.6, 3.4].forEach(y => [-1, 1].forEach(s => { P.deco(boite(4.6, 0.2, 0.2, 0.05), S.bois, { p: [0, y, s * 2.2] }); P.deco(boite(0.2, 0.2, 4.6, 0.05), S.bois, { p: [s * 2.2, y, 0] }); }));
    P.bloc(0, h, 0, 5.6, 0.3, 5.6, S.plancher, { a: 0.05 }); P.marches(0, -0.3, 6.1, 1.9, h + 0.6, 6.8, -2, S.pierre, 12); [-1, 1].forEach(s => { P.bloc(s * 2.7, h + 0.3, 0, 0.16, 0.75, 5.5, S.vif, { a: 0.04 }); P.bloc(s * 1.95, h + 0.3, 2.7, 1.5, 0.75, 0.16, S.vif, { a: 0.04 }); }); P.bloc(0, h + 0.3, -2.7, 5.5, 0.75, 0.16, S.vif, { a: 0.04 });
    [-1, 1].forEach(s => { P.deco(cyl(0.05, 0.07, 3, 6), S.bois, { p: [s * 2.6, h + 1.8, -2.6] }); P.deco(boite(1.1, 0.7, 0.05, 0.02), s > 0 ? S.vif : S.vif2, { p: [s * 2.6 + 0.6, h + 2.9, -2.6], r: [0, 0.3, 0] }); }); P.pose.push(['canon', 0, h + 0.3, -0.6, Math.PI]); P.pv = 1300; P.porte = [0, 10];
  },
  igloo(P) {
    const R = 3.7, S = P.S; P.bloc(0, -1.2, 0, 7, 1.35, 7, '#cfe4f7'); P.deco(new THREE.SphereGeometry(R + 0.25, 28, 14, Math.PI / 2 + 0.42, TAU - 0.84, 0, Math.PI / 2), '#f4fbff', { p: [0, 0.1, 0], bas: '#a9cdea' }); const v = new THREE.SphereGeometry(R - 0.05, 28, 14, Math.PI / 2 + 0.42, TAU - 0.84, 0, Math.PI / 2), vi = v.index.array; for (let i = 0; i < vi.length; i += 3) { const t = vi[i + 1]; vi[i + 1] = vi[i + 2]; vi[i + 2] = t; } const vn = v.attributes.normal.array; for (let i = 0; i < vn.length; i++) vn[i] *= -1; P.deco(v, '#cfe9ff', { p: [0, 0.1, 0], bas: '#7fb0dc' });
    for (let i = 1; i < 4; i++) P.deco(tore(Math.sqrt((R + 0.27) ** 2 - i * i), 0.05, 34, 5, TAU - 0.9), '#8fbbe0', { p: [0, 0.1 + i, 0], r: [Math.PI / 2, 0, Math.PI / 2 + 0.45] }); [0, 1, 2].forEach(i => P.deco(tore(1.35, 0.3, 16, 8, Math.PI), i % 2 ? '#d5ebff' : '#ffffff', { p: [0, 0.15, R + 0.1 + i * 0.5] })); [-1, 1].forEach(s => P.choc(s * 1.5, 0, R + 0.6, 0.5, 1.6, 1.6));
    P.rond(0, 0, 0, R, 2, t => Math.abs(t) < 0.36); P.rond(0, 1.9, 0, 2.7, 1.1); P.rond(0, 2.8, 0, 1.5, 1); P.choc(0, 3.3, 0, 2, 0.7, 2); P.deco(cyl(0.9, 1, 0.35, 14), S.pierre, { p: [0, 0.25, -0.4] }); P.deco(cone(0.45, 0.9, 8), '#ff9a3a', { p: [0, 0.8, -0.4], lum: 2.6 }); P.bloc(-1.9, 0.1, -1.4, 1.1, 0.4, 1.6, S.vif2, { a: 0.14 });
    P.pose.push(['armoire', 1.9, 0.1, -1.7, -0.7]); P.pv = 1300; P.porte = [0, 5.6];
  },
  /* La place : fontaine, lampadaires et guirlandes de fanions. */
  place(P) {
    const S = P.S; P.deco(cyl(4.7, 5, 0.6, 26), S.pierre, { p: [0, -0.16, 0] }); P.deco(tore(3.4, 0.16, 34, 5), S.mur2, { p: [0, 0.12, 0], r: [Math.PI / 2, 0, 0] }); P.pose.push(['fontaine', 0, 0.1, 0, 0]); const n = 6, R = 7.6, q = []; P.choc(0, -0.5, 0, 6, 0.62, 6);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * TAU, x = Math.sin(t) * R, z = Math.cos(t) * R; q.push([x, z]); P.bloc(x, -0.8, z, 0.24, 4.6, 0.24, S.bois, { a: 0.06 }); P.deco(boule(0.3, 12), S.lampe, { p: [x, 4, z], lum: 2 }); P.deco(cone(0.42, 0.3, 8), S.vif, { p: [x, 4.32, z] }); }
    q.forEach(([x, z], i) => { const [u, w] = q[(i + 1) % n], ry = Math.atan2(u - x, w - z); for (let k = 0; k < 9; k++) { const f = (k + 0.5) / 9, y = 3.7 - Math.sin(f * Math.PI) * 0.8; P.deco(cone(0.17, 0.42, 3), [S.vif, S.lampe, S.vif2, '#ffffff'][k % 4], { p: [lerp(x, u, f), y - 0.2, lerp(z, w, f)], r: [Math.PI, ry, 0], e: [0.35, 1, 1], lum: 0.25 }); P.deco(boite(0.03, 0.03, 0.9, 0.01), S.bois, { p: [lerp(x, u, f), y, lerp(z, w, f)], r: [-Math.cos(f * Math.PI) * -0.3, ry, 0] }); } }); P.pv = Infinity;
  },

  /* ---------- Les grands monuments : une machine par planète ---------- */
  m_verdane(P) {
    const S = P.S; P.bloc(0, -1.4, 0, 11, 1.7, 11, S.pierre, { a: 0.2 }); [-1, 1].forEach(s => { P.mur(s * 3, -3, s * 3, 3, 0.3, 4.2, S.mur, [[0, 1.6, 1, 2.3]]); }); P.mur(-3, 3, 3, 3, 0.3, 4.2, S.mur, [[0, 2.2, 0, 2.7]]); P.mur(-3, -3, 3, -3, 0.3, 4.2, S.mur, [[0, 1.6, 1, 2.3]]); meubler(P, 0.3, 5.8, 5.8);
    P.bloc(0, 4.5, 0, 9.4, 0.36, 9.4, S.plancher); for (const [x, z, a, b] of [[0, 4.6, 9.2, 0.16], [0, -4.6, 9.2, 0.16], [4.6, 0, 0.16, 9.2], [-4.6, -1, 0.16, 7.2]]) P.bloc(x, 4.86, z, a, 0.75, b, S.vif, { a: 0.04 }); P.marches(-5.6, 0.2, -0.3, 1.9, 4.6, 8, 2, S.pierre, 11); P.bloc(-5.6, 4.5, 4.3, 1.9, 0.36, 1.4, S.plancher); [-1, 1].forEach(s => [-1, 1].forEach(k => P.bloc(s * 4.3, 0.2, k * 4.3, 0.4, 4.3, 0.4, S.bois)));
    P.deco(cyl(2.1, 2.9, 7.4, 12), S.mur, { p: [0, 8.5, 0], bas: '#d8b48c' }); P.choc(0, 4.5, 0, 4.3, 7.8, 4.3); [0, 1, 2].forEach(i => P.deco(tore(2.86 - i * 0.26, 0.14, 12, 6), S.bois, { p: [0, 5.4 + i * 2.4, 0], r: [Math.PI / 2, 0, 0] })); P.deco(boite(1, 1.3, 0.4, 0.12), S.lampe, { p: [0, 8, 2.45], lum: 1.1 }); P.deco(cone(2.9, 3, 12), S.vif, { p: [0, 13.6, 0], bas: '#a8302f' }); P.deco(boule(0.35, 12), '#ffd83d', { p: [0, 15.2, 0], lum: 0.5 }); P.deco(cyl(0.34, 0.34, 1.9, 10), S.bois, { p: [0, 10.9, 2.6], r: [Math.PI / 2, 0, 0] });
    P.mobile = () => { const a = new Atelier(); a.add(cyl(0.6, 0.6, 0.6, 12), S.vif, { r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) { const m = new Mat4().makeRotationZ(i * Math.PI / 2); a.add(boite(0.26, 7, 0.2, 0.06), S.bois, { p: [0, 3.5, 0], m }); a.add(boite(1.5, 5.2, 0.08, 0.03), '#fffaf0', { p: [0.86, 4.2, 0], m }); for (let k = 0; k < 4; k++) a.add(boite(1.6, 0.1, 0.12, 0.03), S.bois, { p: [0.86, 2 + k * 1.45, 0.02], m }); } const g = a.maille(MAT.objet); g.position.set(0, 10.9, 3.7); g.anime = (dt, k) => { g.rotation.z -= dt * (0.45 + k * 11); }; return g; };
    P.pose.push(['machine', 3.4, 4.86, 3.4, -2.4]); P.machine = { nom: 'Le Grand Moulin', verbe: 'Lancer la tornade', effet: 'tornade' };
  },
  m_ambrelune(P) {
    const S = P.S; for (let i = 0; i < 4; i++) { P.bloc(0, i ? i * 1.35 - 0.1 : -1.4, 0, 14 - i * 2.8, i ? 1.45 : 2.7, 14 - i * 2.8, i % 2 ? '#ffd083' : S.toit, { a: 0.14, bas: S.pierre }); P.deco(boite(14.2 - i * 2.8, 0.22, 14.2 - i * 2.8, 0.08), S.vif2, { p: [0, i * 1.35 + 1.1, 0] }); }
    P.marches(0, 0, 5.4, 2.6, 5.4, 6.4, -2, '#fff0c8', 14); [-1, 1].forEach(s => { P.bloc(s * 2.3, 5.35, -1, 0.7, 2.3, 0.7, S.mur2); P.deco(boule(0.4, 14), S.lampe, { p: [s * 2.3, 7.9, -1], lum: 2 }); }); P.bloc(0, 5.35, -1, 1.5, 6.2, 1.5, '#ffe2a6', { bas: S.toit }); P.deco(cone(1.12, 1.5, 4), '#ffd83d', { p: [0, 12.2, -1], r: [0, Math.PI / 4, 0], lum: 0.7 }); for (let i = 0; i < 5; i++) P.deco(boite(0.5, 0.26, 0.1, 0.04), i % 2 ? S.vif : S.vif2, { p: [0, 6.4 + i * 0.95, -0.22], lum: 0.5 });
    P.mobile = () => { const g = new THREE.Group(), a = new Atelier(); a.add(cyl(2.5, 2.5, 0.24, 34), '#ffd83d', { r: [Math.PI / 2, 0, 0], lum: 0.25, haut: '#fff3a8' }); a.add(cyl(2, 2, 0.3, 34), '#bffcff', { r: [Math.PI / 2, 0, 0], lum: 0.9 }); for (let i = 0; i < 12; i++) a.add(cone(0.3, 1.1, 5), '#ffb52e', { p: [0, 3, 0], m: new Mat4().makeRotationZ(i / 12 * TAU), lum: 0.5 }); g.add(a.maille(MAT.brillant)); g.position.set(0, 14.6, -1); g.rotation.x = 0.35; g.anime = (dt, k) => { g.rotation.y += dt * (0.35 + k * 3); }; return g; };
    P.pose.push(['machine', 0, 5.4, 0.9, 0]); P.machine = { nom: 'L’Obélisque du Soleil', verbe: 'Diriger le rayon solaire', effet: 'soleil' };
  },
  m_givrale(P) {
    const S = P.S, h = 4.4; P.bloc(0, -1.4, 0, 11.5, 1.7, 10, S.pierre, { a: 0.2 }); P.mur(-4.5, 3.8, 4.5, 3.8, 0.3, h, S.mur, [[0, 2.6, 0, 2.8], [-3, 1.2, 1, 2.2], [3, 1.2, 1, 2.2]]); P.mur(-4.5, -3.8, 4.5, -3.8, 0.3, h, S.mur, [[0, 2.6, 1, 2.4]]); [-1, 1].forEach(s => P.mur(s * 4.5, -3.8, s * 4.5, 3.8, 0.3, h, S.mur, [[0, 2, 1, 2.3]])); for (const i of [0, 5, 6, 7]) [-1, 1].forEach(s => P.deco(cyl(0.16, 0.16, 8, 8), S.mur2, { p: [s * 4.66, 0.6 + i * 0.54, 0], r: [Math.PI / 2, 0, 0] })); meubler(P, 0.3, 8.8, 7.4);
    P.bloc(0, 0.3 + h, 0, 10.6, 0.5, 9.2, '#ffffff', { a: 0.2, bas: '#b8d8f2' }); P.marches(6.3, 0.2, 0.6, 1.9, h + 0.6, 7, -2, '#dbeafa', 11); P.bloc(6.3, h + 0.4, -3.7, 1.9, 0.4, 1.8, '#ffffff'); for (let i = 0; i < 12; i++) P.deco(cone(0.12, 0.5 + (i * 5 % 4) * 0.2, 6), '#d8f4ff', { p: [-4.9 + i * 0.89, 4.35, 4.62], r: [Math.PI, 0, 0], lum: 0.25 }); [[-1, 4.4, 10.2, 0.2], [-1, -4.4, 8, 0.2]].forEach(([x, z, a, b]) => P.bloc(x + 1, h + 0.8, z, a, 0.7, b, S.vif, { a: 0.05 })); P.deco(cyl(1.7, 2.1, 0.7, 20), S.pierre, { p: [0, h + 1.1, 0] }); P.choc(0, h + 0.8, 0, 3, 0.7, 3);
    P.mobile = () => { const g = new THREE.Group(), a = new Atelier(); a.add(cyl(1.15, 0.95, 4.6, 20), S.vif2, { p: [0, 0.9, 1], r: [1.05, 0, 0], haut: '#8fd0ff' }); a.add(tore(1.2, 0.24, 24, 8), '#ffffff', { p: [0, 2.05, 3], r: [-0.52, 0, 0] }); a.add(cyl(0.95, 0.95, 0.2, 20), '#1b3a6a', { p: [0, 2.02, 2.96], r: [1.05, 0, 0] }); [-1, 1].forEach(s => { a.add(cyl(0.85, 0.85, 0.4, 18), S.vif, { p: [s * 1.35, 0.5, 0], r: [0, 0, Math.PI / 2] }); a.add(boule(0.3, 12), '#ffd83d', { p: [s * 1.6, 0.5, 0] }); }); for (let i = 0; i < 6; i++) a.add(boule(0.55, 12), '#ffffff', { p: [Math.sin(i) * 0.9, 1.5 + Math.cos(i * 2) * 0.3, -1.6 + Math.cos(i) * 0.5] }); g.add(a.maille(MAT.brillant)); g.position.set(0, h + 1.5, 0); g.anime = (dt, k) => { g.rotation.y += dt * (0.12 + k * 2.4); g.position.y = h + 1.5 + Math.sin(k * 40) * 0.05; }; return g; };
    P.pose.push(['machine', 3, h + 0.8, 2.6, -2.4]); P.machine = { nom: 'Le Canon à avalanche', verbe: 'Tirer l’avalanche', effet: 'avalanche' };
  },
  m_sucrelin(P) {
    const S = P.S; P.deco(tourne([[0, 0.2], [6.2, 0.2], [7.4, 0.75], [7.7, 0.95], [7.4, 0.55], [5.8, -1.4], [0, -1.4]].reverse(), 40), '#fff6ea', { p: [0, 0, 0], bas: '#ffd3e6' }); P.deco(tore(7.45, 0.16, 48, 7), S.vif, { p: [0, 0.9, 0], r: [Math.PI / 2, 0, 0] }); P.choc(0, -1.2, 0, 10.4, 1.45, 10.4); P.choc(0, -1.2, 0, 13.6, 1.75, 6); P.choc(0, -1.2, 0, 6, 1.75, 13.6);
    P.deco(boule(3.7, 34), '#ffffff', { p: [-1.6, 3.4, -1], e: [1, 0.88, 1], bas: '#ffc6df', haut: '#ffffff' }); P.rond(-1.6, 0.2, -1, 3, 5.4, null, 1.4); P.choc(-1.6, 0.2, -1, 4.6, 6.3, 4.6); P.deco(tore(3.66, 0.2, 44, 8), S.vif, { p: [-1.6, 3.4, -1], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; P.deco(boule(0.36, 12), i % 2 ? S.vif2 : '#ffe14d', { p: [-1.6 + Math.cos(t) * 3.5, 4.4, -1 + Math.sin(t) * 3.5], e: [1, 1, 1] }); }
    P.deco(tore(1.6, 0.36, 22, 10, Math.PI * 1.1), S.vif, { p: [-5, 3.5, -1], r: [0, 0, Math.PI / 2 - 0.15] }); P.deco(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(1.2, 2.4, -1), v3(2.7, 2.8, -1), v3(3.7, 4, -1), v3(4.2, 5.4, -1), v3(4.9, 6, -1)]), 18, 0.52, 14), '#ffffff', { bas: '#ffc6df' }); P.deco(tore(0.52, 0.15, 18, 7), S.vif, { p: [4.9, 6, -1], r: [0, Math.PI / 2, 0.5] });
    /* La tasse : un bain de guimauves qui fait rebondir. */
    P.deco(tourne([[0, 0.3], [1.3, 0.35], [1.75, 1], [1.9, 2], [1.72, 2], [1.55, 1.1], [0, 0.6]].reverse(), 26), S.vif2, { p: [3.6, 0.1, 3.1], haut: '#c9f0ff' }); P.deco(cyl(1.66, 1.6, 0.16, 26), '#7a3f22', { p: [3.6, 1.86, 3.1], lum: 0.15 }); [[0, 0], [0.8, 0.4], [-0.7, 0.5], [0.2, -0.9]].forEach(([x, z], i) => P.deco(boite(0.6, 0.45, 0.6, 0.18, 5), i % 2 ? '#ffd3e6' : '#ffffff', { p: [3.6 + x, 2, 3.1 + z], r: [0, i, 0] })); P.choc(3.6, 0.2, 3.1, 3.3, 1.8, 3.3); P.pose.push(['ressort', 3.6, 2, 3.1, 0]);
    P.mobile = () => { const g = new THREE.Group(), a = new Atelier(); a.add(new THREE.SphereGeometry(1.9, 26, 10, 0, TAU, 0, Math.PI / 2), S.vif, { e: [1, 0.5, 1], haut: '#ff9ccb' }); a.add(boule(0.46, 16), '#ffe14d', { p: [0, 1.25, 0], lum: 0.4 }); g.add(a.maille(MAT.brillant)); g.position.set(-1.6, 6.35, -1); g.anime = (dt, k) => { g.position.y = 6.35 + Math.abs(Math.sin(JEU.temps * 16)) * k * 1.4; g.rotation.z = Math.sin(JEU.temps * 13) * k * 0.25; }; return g; };
    P.pose.push(['machine', 0.6, 0.25, 5, 0]); P.machine = { nom: 'La Théière géante', verbe: 'Verser le chocolat', effet: 'chocolat' };
  },
  m_fournaise(P) {
    const S = P.S; P.bloc(0, -1.4, 0, 12, 1.8, 12, S.pierre, { a: 0.24 }); P.deco(tore(4.4, 0.16, 40, 6), S.vif, { p: [0, 0.42, 0], r: [Math.PI / 2, 0, 0], lum: 2.4 }); [-1, 1].forEach(s => [-1, 1].forEach(k => { P.bloc(s * 4.6, 0.3, k * 4.6, 1.2, 12, 1.2, S.mur, { haut: '#94787a' }); [2.6, 6, 9.4].forEach(y => P.deco(boite(1.4, 0.4, 1.4, 0.08), S.toit, { p: [s * 4.6, y, k * 4.6] })); }));
    P.bloc(0, 12.2, 0, 11, 1.2, 11, S.mur2, { a: 0.2 }); P.deco(boite(11.4, 0.4, 11.4, 0.1), S.toit, { p: [0, 13.6, 0] }); [-1, 1].forEach(s => { P.deco(cyl(0.8, 1, 2.6, 16), S.pierre, { p: [s * 3.4, 15, -3] }); P.deco(cyl(0.72, 0.72, 0.2, 16), '#ffb02a', { p: [s * 3.4, 16.28, -3], lum: 3 }); }); P.bloc(0, 0.35, 0, 3.4, 1.1, 2.2, '#8b93ad', { a: 0.14, bas: '#3f4560' }); P.deco(cone(0.8, 1.8, 12), '#8b93ad', { p: [2.4, 0.95, 0], r: [0, 0, -Math.PI / 2] });
    P.mobile = () => { const g = new THREE.Group(), a = new Atelier(); a.add(boite(4, 2.6, 4, 0.3, 5), '#b3bbd2', { p: [0, 1.3, 0], bas: '#5a617c', haut: '#e6ebf8' }); a.add(boite(4.2, 0.36, 4.2, 0.1), S.vif, { p: [0, 0.5, 0], lum: 1.6 }); a.add(cyl(0.62, 0.62, 7, 14), '#7f88a6', { p: [0, 6, 0] }); g.add(a.maille(MAT.brillant)); g.haut = 7.4; g.position.y = 7.4; g.anime = (dt, f, k) => { g.position.y = k > 0 ? (k > 0.86 ? lerp(1.5, 7.4, (k - 0.86) / 0.14) : k > 0.4 ? 1.5 : k > 0.3 ? lerp(9.4, 1.5, (k - 0.3) / 0.1) : lerp(7.4, 9.4, k / 0.3)) : amorti(g.position.y, 7.4 + Math.sin(JEU.temps) * 0.3, 2, dt); }; return g; };
    P.pose.push(['machine', 5, 0.4, 0, -Math.PI / 2]); P.machine = { nom: 'Le Marteau-pilon', verbe: 'Lâcher le marteau', effet: 'marteau' };
  },
  m_necroz(P) {
    const S = P.S; P.bloc(0, -1.4, 0, 10.5, 1.7, 10.5, S.pierre, { a: 0.2 }); [-1, 1].forEach(s => P.mur(s * 2.7, -2.7, s * 2.7, 2.7, 0.3, 4.4, S.mur, [[0, 1.4, 1, 2.6]])); P.mur(-2.7, 2.7, 2.7, 2.7, 0.3, 4.4, S.mur, [[0, 2.2, 0, 2.8]]); P.mur(-2.7, -2.7, 2.7, -2.7, 0.3, 4.4, S.mur); meubler(P, 0.3, 5, 5);
    P.bloc(0, 4.7, 0, 8.4, 0.34, 8.4, S.plancher); P.marches(-5.1, 0.2, -0.3, 1.8, 4.8, 7.4, 2, S.pierre, 11); P.bloc(-5.1, 4.7, 4, 1.8, 0.34, 1.2, S.plancher); for (const [x, z, a, b] of [[0, 4.1, 8.2, 0.16], [0, -4.1, 8.2, 0.16], [4.1, 0, 0.16, 8.2], [-4.1, -1, 0.16, 6.2]]) P.bloc(x, 5.04, z, a, 0.75, b, S.vif2, { a: 0.04 });
    P.bloc(0, 5, 0, 4.6, 8.4, 4.6, S.mur, { a: 0.16, bas: '#5d4a86', haut: '#9a84c4' }); [[0, 2.42, 0], [2.42, 0, Math.PI / 2], [0, -2.42, Math.PI], [-2.42, 0, -Math.PI / 2]].forEach(([x, z, r]) => { const m = new Mat4().makeRotationY(r).setPosition(x, 10.6, z); P.deco(cyl(1.75, 1.75, 0.16, 30), '#fff6d8', { r: [Math.PI / 2, 0, 0], m, lum: 0.75 }); P.deco(tore(1.78, 0.18, 34, 7), S.toit, { m }); for (let i = 0; i < 12; i++) { const t = i / 12 * TAU; P.deco(boite(0.1, i % 3 ? 0.2 : 0.4, 0.08, 0.02), S.toit, { p: [Math.sin(t) * 1.4, Math.cos(t) * 1.4, 0.1], r: [0, 0, -t], m }); } });
    [-1, 1].forEach(s => [-1, 1].forEach(k => P.deco(cone(0.4, 1.7, 6), S.toit, { p: [s * 2.2, 14, k * 2.2] }))); P.deco(new THREE.CylinderGeometry(0.4, 3.1, 4.6, 8), S.toit, { p: [0.2, 15.6, 0], r: [0, 0, -0.07], bas: S.toit2, haut: '#6a52aa' }); P.deco(boule(0.4, 14), S.vif, { p: [0.55, 18.2, 0], lum: 2.4 });
    P.mobile = () => { const g = new THREE.Group(), a = new Atelier(); a.add(boite(0.14, 1.3, 0.1, 0.04), '#2a1a4a', { p: [0, 0.5, 0] }); g.aig = a.maille(MAT.objet); const b = new Atelier(); b.add(boite(0.18, 0.95, 0.1, 0.04), '#e2415a', { p: [0, 0.35, 0.04] }); g.pet = b.maille(MAT.objet); g.add(g.aig, g.pet); g.position.set(0, 10.6, 2.56); g.anime = (dt, k) => { g.aig.rotation.z -= dt * (k > 0.1 ? 0 : 0.7); g.pet.rotation.z -= dt * (k > 0.1 ? 0 : 0.06); }; return g; };
    P.pose.push(['machine', 3.1, 5.04, 3.1, -2.4]); P.machine = { nom: 'L’Horloge arrêtée', verbe: 'Arrêter le temps', effet: 'horloge' };
  },
};
const _plans = {}, _q1 = v3(), _q2 = v3(), _q3 = v3(), _q4 = v3(), _q5 = v3();
function planDe(def, type) { const c = def.id + ':' + type; return _plans[c] ??= (() => { const p = new Plan(def); BATIMENTS[type](p); const f = p.fini(); f.porte = p.porte; return f; })(); }

/* ---------- Un bâtiment posé sur une planète ---------- */
/* Silhouette en boîtes nues : elle seule projette l'ombre des maisons et des habitants, bien plus légère que le vrai modèle. */
const MAT_OMBRE = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
function silhouette(l) {
  const p = [], n = []; for (const [x0, x1, y0, y1, z0, z1] of l) { const k = p.length / 3; for (const [x, y, z] of [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]) p.push(x ? x1 - 0.03 : x0 + 0.03, y ? y1 - 0.03 : y0 + 0.03, z ? z1 - 0.03 : z0 + 0.03); for (const i of [0, 3, 2, 0, 2, 1, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2, 0, 4, 7, 0, 7, 3, 1, 2, 6, 1, 6, 5]) n.push(k + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(n); return g;
}
class Batisse {
  constructor(P, type, d, cap) {
    const f = this.f = planDe(P.def, type); Object.assign(this, { P, type, d: d.clone(), up: d.clone(), ray: f.r, h: f.h, pv: f.pv, max: f.pv, secoue: 0, k: 0, vif: true });
    this.m = new THREE.Mesh(f.geo, MAT.objet); this.m.receiveShadow = true; const g = this.g = new THREE.Group(), o = new THREE.Mesh(f.geoOmbre ??= silhouette(f.tirs), MAT_OMBRE); o.castShadow = true; g.add(this.m, o); this.rel = d.clone().multiplyScalar(P.R + P.relief(d)); g.position.copy(this.rel); repere(d, cap, g.quaternion); this.cap = v3(0, 0, 1).applyQuaternion(g.quaternion);
    this.pos = this.rel.clone().add(P.pos); this.q = g.quaternion; this.inv = this.q.clone().invert(); if (f.mobile) { this.mob = f.mobile(); this.mob.traverse(o => { o.castShadow = true; }); g.add(this.mob); } P.groupe.add(g);
  }
  local(p, s) { return s.copy(p).sub(this.pos).applyQuaternion(this.inv); }
  /* Vrai si ce point du sol est sous le plancher : l'herbe n'y pousse pas. */
  couvre(p) { const l = this.local(p, _q5); return this.f.b.some(o => o[2] < 0.7 && l.x > o[0] - 0.12 && l.x < o[1] + 0.12 && l.z > o[4] - 0.12 && l.z < o[5] + 0.12); }
  monde(x, y, z, s = v3()) { return s.set(x, y, z).applyQuaternion(this.q).add(this.pos); }
  toit(o, x, z) { const s = o[6]; if (!s) return o[3]; const k = Math.abs(s) === 1 ? (clamp(x, o[0], o[1]) - o[0]) / (o[1] - o[0]) : (clamp(z, o[4], o[5]) - o[4]) / (o[5] - o[4]); return o[2] + (o[3] - o[2]) * (s < 0 ? 1 - k : k); }
  /* Plus haute surface à portée de pas sous le point local l. */
  marche(l) { let b = null; for (const o of this.f.b) { if (l.x < o[0] - 0.22 || l.x > o[1] + 0.22 || l.z < o[4] - 0.22 || l.z > o[5] + 0.22 || o[2] > l.y + 0.8) continue; const y = this.toit(o, l.x, l.z); if (y <= l.y + 0.8 && (b === null || y > b)) b = y; } return b; }
  /* Sort un corps des murs. Renvoie vrai s'il a fallu le pousser ; `plafond` dit s'il s'est cogné la tête. */
  sortir(l, r, haut, pas = 0.8) {
    let oui = false; this.plafond = false; for (const o of this.f.b) {
      if (l.x < o[0] - r || l.x > o[1] + r || l.z < o[4] - r || l.z > o[5] + r) continue; const y = this.toit(o, l.x, l.z); if (y - l.y <= pas || o[2] >= l.y + haut) continue;
      if (o[2] > l.y + haut * 0.62) { l.y = o[2] - haut; this.plafond = true; continue; }
      const a = l.x - o[0] + r, b = o[1] + r - l.x, c = l.z - o[4] + r, e = o[5] + r - l.z, m = Math.min(a, b, c, e); oui = true; if (m === a) l.x -= a; else if (m === b) l.x += b; else if (m === c) l.z -= c; else l.z += e;
    } return oui;
  }
  touche(a, dir, L) {
    const c = _q1.copy(this.pos).addScaledVector(this.up, this.h * 0.5).sub(a), t = clamp(c.dot(dir), 0, L), R = this.ray + this.h * 0.5; if (c.addScaledVector(dir, -t).lengthSq() > R * R) return -1;
    const p = this.local(a, _q2), d = _q3.copy(dir).applyQuaternion(this.inv); let b = L + 1; const ix = 1 / (d.x || 1e-9), iy = 1 / (d.y || 1e-9), iz = 1 / (d.z || 1e-9);
    for (const o of this.f.tirs) { let u = (o[0] - p.x) * ix, v = (o[1] - p.x) * ix, x = Math.min(u, v), y = Math.max(u, v); u = (o[2] - p.y) * iy; v = (o[3] - p.y) * iy; x = Math.max(x, Math.min(u, v)); y = Math.min(y, Math.max(u, v)); u = (o[4] - p.z) * iz; v = (o[5] - p.z) * iz; x = Math.max(x, Math.min(u, v)); y = Math.min(y, Math.max(u, v)); if (y >= Math.max(x, 0) && x < b) b = Math.max(0, x); }
    return b <= L ? b : -1;
  }
  milieu(s) { return s.copy(this.pos).addScaledVector(this.up, Math.min(3, this.h * 0.4)); }
  get mort() { return !this.vif; }
  blesser(d) {
    if (!this.vif || !Number.isFinite(this.pv) || !JEU.batis.includes(this)) return; this.pv -= d; if (d > 30) { this.secoue = 1; JEU.fx.poussiere(this.milieu(_q4).addScaledVector(tangenteAuHasard(this.up), this.ray * 0.6), this.f.S.mur, 2, 0.8); } if (this.pv > 0) return;
    this.vif = false; this.g.visible = false; const J = JEU, c = this.milieu(v3()), S = this.f.S; J.fx.explosion(c, 1.9, [S.mur, S.lampe, S.vif]); J.fx.deb.jeter(c, 30, [S.mur, S.bois, S.toit, S.pierre], 11, 0.6); J.fx.poussiere(c, S.pierre, 22, 2.4); Son.jouer('casse', 1); J.fx.trembler(0.7); J.mats = Math.min(999, J.mats + 35); J.ui.fil('Maison écroulée : +35 matériaux'); if (J.merveilles) J.merveilles.ecroule(this);
  }
  refaire() { this.vif = true; this.pv = this.max; this.secoue = 0; this.g.scale.set(1, 1, 1); }
  /* k va de 0 à 1 pendant que la machine du monument travaille ; elan en est la version adoucie. */
  maj(dt) { if (this.secoue > 0) { this.secoue = Math.max(0, this.secoue - dt * 3); const s = Math.sin(this.secoue * 26) * this.secoue * 0.018; this.g.scale.set(1 + s, 1 - s, 1 + s); } if (this.mob) { this.elan = amorti(this.elan || 0, this.k > 0 ? 1 : 0, 3, dt); this.mob.anime(dt, this.elan, this.k); } }
  /* Un Grignoteur contourne les murs, ou les grignote s'il ne passe pas. */
  gener(e, dt) {
    if (this.up.dot(e.up) < 0.97) return; const l = this.local(e.pos, _q4); if (Math.abs(l.x) > this.ray + 2 || Math.abs(l.z) > this.ray + 2 || l.y > this.h) return; const x = l.x, z = l.z; if (!this.sortir(l, Math.min(0.85, e.e.r * 0.72), 1.5, 0.9)) return;
    const nx = l.x - x, nz = l.z - z, k = Math.hypot(nx, nz) || 1, v = Math.min(e.e.vit, 7) * 0.75 * dt * (e.cote || 1); l.x -= nz / k * v; l.z += nx / k * v; const y = P_ALT.copy(e.pos); e.pos.copy(l).applyQuaternion(this.q).add(this.pos); if (y.distanceToSquared(e.pos) > 9) e.pos.copy(y); else if (e.alerte) { this.blesser(4 * dt); if (e.type === 'kamikaze' && e.pos.distanceTo(JEU.cible()) < 9) e.meche += dt * 1.6; }
  }
}
const P_ALT = v3();

/* ---------- Plan des villages, tracé avant de semer les arbres ---------- */
Object.assign(Planete.prototype, {
  tracerVillages() {
    const r = alea(this.def.graine * 13 + 5), R = this.R, S = ARCHIS[this.def.id]; this.villages = []; this.batisses = []; if (!S) return;
    const loin = (a, b) => Math.acos(clamp(a.dot(b), -1, 1)) * R;
    const trouver = (o, a, b, ray, az, jeu = 0.5) => { for (let i = 0; i < 500; i++) { const l = i / 500, t = az === undefined ? tangenteAuHasard(o, r) : tangenteFixe(o).applyAxisAngle(o, az + (r() - 0.5) * (jeu + l * 6)), d = glisser(o, t, a + r() * (b - a) * (1 + l), R); if (this.lieux.some(x => loin(x.d, d) < (x.a > 3 ? x.a * 0.9 : 2) + ray + 3) || this.volcans.some(v => loin(v, d) < 31 + ray) || this.relief(d) < this.mer - 1.5) continue; return d; } return null; };
    const n = this.camps[this.def.boss ? 1 : 0], t0 = tangenteFixe(this.depart), v = n.clone().addScaledVector(this.depart, -n.dot(this.depart)).normalize(), az = Math.atan2(v3().crossVectors(t0, v).dot(this.depart), t0.dot(v));
    /* Le grand village et le monument tiennent dans la première zone de survie, de part et d'autre de l'arrivée. */
    const poser = (d, ray, liste, nom, mono) => { if (!d) return; this.plat(d, ray, ray + 10, mono ? 0.75 : 0.62); this.villages.push({ d, r: ray, liste, nom, mono }); };
    poser(trouver(this.depart, 33, 38, 17, az + 0.75), 17, ['petite', 'etage', 'halle', 'etage', 'petite'], S.village[0]); poser(trouver(this.depart, 28, 36, 10, az + 0.75 + Math.PI * 0.95, 0.9), 10, ['m_' + this.def.id], planDe(this.def, 'm_' + this.def.id).machine.nom, true);
    for (let i = 1; i < 4; i++) { const o = i === 1 ? this.depart : this.camps[(i + (this.def.boss ? 0 : 0)) % this.camps.length]; poser(trouver(o, i === 1 ? 66 : 34, i === 1 ? 84 : 60, 16), 16, [['petite', 'etage', null, 'belvedere', 'petite'], ['etage', 'petite', 'belvedere', 'petite', null], ['halle', 'petite', 'etage', null, 'belvedere']][i - 1], S.village[i]); }
    /* Quelques maisons isolées au bord des routes. */
    for (let i = 0; i < 6; i++) { const d = trouver(this.camps[i % this.camps.length], 28, 95, 6); if (d) { this.plat(d, 6, 13, 0.5); this.villages.push({ d, r: 6, liste: ['petite'], seule: true }); } }
    this.tracerNature(trouver);
  },
  *batirVillages() {
    const r = alea(this.def.graine * 31 + 3); for (const V of this.villages) {
      const vers = this.depart.clone().addScaledVector(V.d, -this.depart.dot(V.d)).normalize(); V.b = [];
      const met = (type, d, cap) => { if (this.def.id === 'givrale' && type === 'petite' && r() < 0.5) type = 'igloo'; const b = new Batisse(this, type, d, cap); b.village = V; this.batisses.push(b); V.b.push(b); };
      if (V.mono || V.seule) met(V.liste[0], V.d, vers); else { met('place', V.d, vers); V.liste.forEach((t, i) => { if (!t) return; const a = (i + 1) / 6 * TAU, d = glisser(V.d, vers.clone().applyAxisAngle(V.d, a), t === 'belvedere' ? 14.5 : 12.2, this.R); met(t, d, V.d.clone().addScaledVector(d, -V.d.dot(d)).normalize()); }); }
      yield;
    }
    yield* this.batirNature();
  },
  /* Vrai si la direction tombe sur un bâtiment, avec une marge en mètres. */
  bati(d, m = 1) { return !!this.batisses && this.batisses.some(b => b.vif && b.d.distanceTo(d) * this.R < b.ray * 0.85 + m); },
});
