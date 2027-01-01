'use strict';
/* Les planètes : relief, couleurs, mers, herbe, décors destructibles, nuages et ciel. */

const PLANETES = [
  {
    id: 'verdane', nom: 'Verdane', devise: 'Prairies, lacs et moulins', pos: [0, 0, 0], R: 112, graine: 11,
    relief: { amp: 8.5, f: 1.15, marche: 3.4, terrasse: 0.75, crete: 0 }, mer: -1.7, eau: 'eau',
    merCol: ['#4fe3e0', '#1583d6'], ciel: ['#1f7bf0', '#a6e8ff', '#fff3c4'], sol: '#7fd34a',
    terre: '#8a5a34', sol4: { bas: '#58bf2c', bas2: '#8fdd3a', haut: '#3fa53a', rive: '#f6dd92', roche: '#a3968c', roche2: '#7c7282', chemin: '#dba765', fond: '#2f9a94' },
    cime: 9, herbe: ['#4fb526', '#c3f05a', 1], fleurs: ['#ffffff', '#ffd23d', '#ff6fae'],
    decor: [['arbre', 230], ['sapin', 90], ['buisson', 150], ['rocher', 80], ['champi', 12]], foret: 0.5,
    ennemis: ['grunt', 'grunt', 'grunt', 'kamikaze'],
  },
  {
    id: 'ambrelune', mission: 'ver', nom: 'Ambrelune', devise: 'Canyons et cactus géants', pos: [1050, 180, 580], R: 102, graine: 23,
    relief: { amp: 11, f: 1.25, marche: 5.2, terrasse: 0.95, crete: 0 }, mer: -6.2, eau: 'eau',
    merCol: ['#5ff0cf', '#1597a8'], ciel: ['#2f8fe8', '#ffdca0', '#fff0c0'], sol: '#f0a94e',
    terre: '#a9632e', sol4: { bas: '#f2b45a', bas2: '#ffcf78', haut: '#ea8d45', rive: '#8fce4a', roche: '#d9693a', roche2: '#a8432f', chemin: '#ffe3a3', fond: '#3aa893' },
    cime: 8, herbe: ['#c9962f', '#f7dc79', 0.22], fleurs: ['#ff5f7f', '#ffffff', '#ffe14d'],
    decor: [['cactus', 170], ['rocherRouge', 110], ['arche', 9], ['palmier', 60], ['champi', 10], ['pyramide', 3]], foret: 0.2,
    ennemis: ['grunt', 'kamikaze', 'tireur', 'drone', 'grunt'],
  },
  {
    id: 'givrale', mission: 'phares', nom: 'Givrale', devise: 'Neige, cristaux et igloos', pos: [-890, 340, 860], R: 106, graine: 37,
    relief: { amp: 9, f: 1.2, marche: 4, terrasse: 0.6, crete: 9 }, mer: -2.6, eau: 'eau',
    merCol: ['#a8f4ff', '#3a9be0'], ciel: ['#3b7fe0', '#d6f3ff', '#ffffff'], sol: '#e6f4ff',
    terre: '#6f86ad', sol4: { bas: '#dff0fb', bas2: '#ffffff', haut: '#cfe6fb', rive: '#9fdcf5', roche: '#7d93b8', roche2: '#5a6f9c', chemin: '#b9d0e6', fond: '#4aa6d8' },
    cime: 9, herbe: ['#9fd0e8', '#ffffff', 0.16], fleurs: ['#7ae7ff', '#c9b4ff', '#ffffff'],
    decor: [['sapinNeige', 240], ['cristal', 80], ['rocherNeige', 80], ['champi', 10]], foret: 0.45,
    ennemis: ['grunt', 'drone', 'tireur', 'costaud', 'drone'],
  },
  {
    id: 'sucrelin', mission: 'gateau', nom: 'Sucrelin', devise: 'Sucettes et lac de grenadine', pos: [-760, -260, -970], R: 96, graine: 53,
    relief: { amp: 8, f: 1.35, marche: 3, terrasse: 0.4, crete: 0 }, mer: -1.6, eau: 'eau',
    merCol: ['#ff9ac0', '#e2447f'], ciel: ['#4fa6f5', '#ffd3e6', '#fff4d6'], sol: '#ffa9cf',
    terre: '#7a3f22', sol4: { bas: '#ff9cc8', bas2: '#ffc6df', haut: '#fff1dc', rive: '#fff3d0', roche: '#b06a45', roche2: '#7c4630', chemin: '#ffe9b8', fond: '#d5487c' },
    cime: 5.5, herbe: ['#4fd6b0', '#c9ffe4', 0.75], fleurs: ['#ffffff', '#ffe14d', '#7ad7ff'],
    decor: [['sucette', 130], ['canne', 80], ['guimauve', 110], ['donut', 26], ['champi', 14], ['glace', 24]], foret: 0.3,
    ennemis: ['kamikaze', 'bouclier', 'grunt', 'kamikaze', 'costaud'],
  },
  {
    id: 'fournaise', mission: 'champions', nom: 'Fournaise', devise: 'Volcans et rivières de lave', pos: [1000, -120, -1080], R: 116, graine: 71,
    relief: { amp: 9.5, f: 1.3, marche: 4.4, terrasse: 0.7, crete: 6 }, mer: -1.9, eau: 'lave', volcans: 3,
    merCol: ['#ffd23d', '#ff4a12'], ciel: ['#7a2f4e', '#ff9a5c', '#ffe0a0'], sol: '#5b4048', veine: ['#ff5a1a', 0.5],
    terre: '#4a2c30', sol4: { bas: '#5d434d', bas2: '#7a5553', haut: '#3f3440', rive: '#2e2229', roche: '#4a3a48', roche2: '#2f2735', chemin: '#a0705a', fond: '#ff5a14' },
    cime: 7, herbe: ['#a33a26', '#ff9b45', 0.1], fleurs: ['#ff9b45', '#ffd23d', '#ff5a3a'],
    decor: [['arbreBrule', 130], ['rocheLave', 150], ['champi', 10], ['cristalFeu', 60]], foret: 0.25,
    ennemis: ['bouclier', 'grunt', 'tireur', 'drone', 'kamikaze', 'kamikaze'],
  },
  {
    id: 'necroz', nom: 'Nécroz', devise: 'Le repaire de Goinfrax', pos: [80, 630, 2110], R: 92, graine: 97, boss: true,
    relief: { amp: 8, f: 1.5, marche: 4, terrasse: 0.8, crete: 8 }, mer: -2.2, eau: 'acide',
    merCol: ['#d6ff4a', '#3fae2f'], ciel: ['#33205f', '#c06adb', '#ffd0f0'], sol: '#6b4a8e', veine: ['#e04bff', 0.6],
    terre: '#4a3a66', sol4: { bas: '#6a4b93', bas2: '#8a5fb0', haut: '#4b3a78', rive: '#a8c94a', roche: '#4d3f73', roche2: '#322a55', chemin: '#a78ac4', fond: '#6fc936' },
    cime: 7, herbe: ['#5b2f8f', '#e07bff', 0.5], fleurs: ['#b8ff4a', '#ff7be0', '#ffffff'],
    decor: [['tentacule', 120], ['cristalVio', 90], ['champi', 8], ['os', 20]], foret: 0.3,
    ennemis: ['grunt', 'drone'],
  },
];

/* Un minerai par planète : on le récolte en farming et il paie les améliorations. */
const MINERAIS = {
  verdane: { nom: 'jadrine', c: '#2fd46a', haut: '#d2ffcf', bas: '#128a5a' }, ambrelune: { nom: 'ambre', c: '#ff9d1f', haut: '#fff0a0', bas: '#c2501a' }, givrale: { nom: 'givrite', c: '#4fc8ff', haut: '#f0fdff', bas: '#2a6fd8' },
  sucrelin: { nom: 'sucrine', c: '#ff5fc0', haut: '#ffe0f4', bas: '#b02a8a' }, fournaise: { nom: 'magmatite', c: '#ff4a1f', haut: '#ffd84a', bas: '#8a1a2a' }, necroz: { nom: 'nécrium', c: '#a64bff', haut: '#eec2ff', bas: '#4a1f9c' },
};
/* « de jadrine » mais « d’ambre ». */
const deMin = id => (/^[aeiou]/.test(MINERAIS[id].nom) ? 'd’' : 'de ') + MINERAIS[id].nom;
const eclat = (a, m, r, h, o) => a.add(new THREE.CylinderGeometry(0, r, h * 0.35, 6, 1).toNonIndexed().translate(0, h * 0.675, 0), m.c, { ...o, bas: m.c, haut: m.haut }) && a.add(new THREE.CylinderGeometry(r, r * 0.72, h * 0.5, 6, 1).toNonIndexed().translate(0, h * 0.25, 0), m.c, { ...o, bas: m.bas, haut: m.c });
/* Petit morceau à ramasser. */
function pepite(m) { const a = new Atelier(); eclat(a, m, 0.17, 0.75, { p: [0, -0.3, 0], lum: 0.7 }); eclat(a, m, 0.12, 0.5, { p: [0.18, -0.28, 0.05], r: [0, 0, -0.5], lum: 0.7 }); eclat(a, m, 0.12, 0.45, { p: [-0.17, -0.28, -0.05], r: [0.2, 0, 0.5], lum: 0.7 }); const g = a.fin(); g.computeVertexNormals(); return g; }

/* ---------- Décors ---------- */
/* Chaque recette renvoie la géométrie et : r rayon solide, h hauteur, pv points de vie, mat matériaux gagnés. */
const DECORS = {
  minerai(def) {
    const a = new Atelier(), m = MINERAIS[def.id], k = def.sol4; a.add(bosse(0.95, 2, 0.4, 60, true), k.roche, { p: [0, 0.1, 0], e: [1.15, 0.6, 1.1], bas: k.roche2, haut: k.roche });
    [[0, 0.25, 0, 0.36, 2.1, 0, 0], [0.5, 0.2, 0.1, 0.26, 1.5, 0.1, -0.5], [-0.48, 0.2, 0.15, 0.27, 1.4, 0.15, 0.55], [0.1, 0.2, -0.45, 0.22, 1.2, -0.55, 0], [-0.05, 0.2, 0.52, 0.2, 1, 0.6, 0.05]].forEach(([x, y, z, r, h, rx, rz]) => eclat(a, m, r, h, { p: [x, y, z], r: [rx, 0.4, rz], lum: 0.55 }));
    return { geo: a.fin(), r: 0.75, h: 1.7, pv: 48, mat: 0, yc: 0.95, rc: 1.15, minerai: def.id };
  },
  arbre() {
    const a = new Atelier();
    a.add(cyl(0.26, 0.5, 3.2, 9), '#8a5a35', { p: [0, 1.5, 0], bas: '#5f3b26' });
    a.add(cyl(0.1, 0.18, 1.5, 6), '#8a5a35', { p: [0.6, 2.7, 0], r: [0, 0, -0.8] });
    [[0, 4.6, 0, 1.8], [1.15, 3.9, 0.4, 1.2], [-1.1, 4.0, -0.3, 1.25], [0.1, 3.8, -1.1, 1.1], [-0.1, 5.8, 0.2, 1.15]].forEach(([x, y, z, r], i) =>
      a.add(bosse(r, i ? 2 : 3, 0.16, 5 + i), '#4fae2b', { p: [x, y, z], bas: '#24803a', haut: '#a6e03c' }));
    return { geo: a.fin(), r: 0.55, h: 6, pv: 90, mat: 14, yc: 2.6, rc: 1.5 };
  },
  sapin() { return sapinDe('#2f9a4a', '#8fdc4a', '#17694a'); },
  sapinNeige() { return sapinDe('#7fc6d8', '#ffffff', '#2e7f96'); },
  buisson() {
    const a = new Atelier();
    [[0, 0.5, 0, 0.8], [0.7, 0.4, 0.2, 0.55], [-0.6, 0.38, -0.2, 0.6]].forEach(([x, y, z, r], i) =>
      a.add(bosse(r, 2, 0.25, 15 + i), '#4fae2b', { p: [x, y, z], bas: '#1f7a3a', haut: '#b4e84a' }));
    return { geo: a.fin(), r: 0, h: 1, pv: 25, mat: 4, yc: 0.5, rc: 0.8 };
  },
  rocher() { return rocherDe('#a9a0a6', '#6f6a80', '#d9d2cc'); },
  /* Abris de l'arène : une colonne brisée et un pan de mur, impossibles à détruire. */
  pilier() { const a = new Atelier(), P = '#efe6ff', B = '#8a78c8'; a.add(cyl(1.15, 1.3, 0.6, 16), B, { p: [0, 0.2, 0] }); a.add(cyl(0.82, 0.95, 4.2, 14), P, { p: [0, 2.4, 0], bas: '#b7a6e6' }); for (const y of [1.2, 3.6]) a.add(tore(0.93, 0.09, 20, 6), '#5affe0', { p: [0, y, 0], r: [Math.PI / 2, 0, 0], lum: 0.9 }); a.add(cyl(1.2, 0.9, 0.5, 16), B, { p: [0, 4.7, 0], r: [0.08, 0, 0.05] }); return { geo: a.fin(), r: 1.15, h: 4.9, pv: Infinity, mat: 0, yc: 1.7, rc: 1.45 }; },
  ruine() { const a = new Atelier(), P = '#efe6ff', B = '#8a78c8'; a.add(boite(3.8, 0.6, 1.8, 0.14), B, { p: [0, 0.15, 0] }); a.add(boite(1.7, 2.7, 1.1, 0.16), P, { p: [-0.9, 1.6, 0], bas: '#b7a6e6' }); a.add(boite(1.5, 1.9, 1.1, 0.16), P, { p: [0.85, 1.2, 0], bas: '#b7a6e6' }); a.add(boite(3.5, 0.18, 1.2, 0.05), '#5affe0', { p: [0, 0.75, 0], lum: 0.9 }); a.add(bosse(0.5, 1, 0.3, 77), P, { p: [1.9, 0.3, 0.9] }); return { geo: a.fin(), r: 1.75, h: 2.9, pv: Infinity, mat: 0, yc: 1.3, rc: 1.8 }; },
  rocherRouge() { return rocherDe('#d8743f', '#96402f', '#ffb469', 1.35); },
  rocherNeige() { return rocherDe('#8fa3c8', '#566a98', '#ffffff'); },
  rocheLave() {
    const d = rocherDe('#4a3b48', '#2a2230', '#7d6062', 1.1, true);
    return d;
  },
  champi() {
    const a = new Atelier();
    a.add(cyl(0.45, 0.62, 1, 12), '#fff0dc', { p: [0, 0.45, 0], bas: '#d9b99a' });
    a.add(tourne([[0, 0.75], [0.9, 0.55], [1.75, 0.3], [1.85, 0.05], [1.6, -0.1], [0, 0]].reverse(), 22), '#ff4d6d', { p: [0, 0.95, 0], bas: '#c22a5b', haut: '#ff8a6a' });
    [[0, 0.76, 0, 0.42], [0.95, 0.52, 0.3, 0.3], [-0.6, 0.6, 0.75, 0.3], [-0.75, 0.57, -0.65, 0.32], [0.4, 0.58, -0.95, 0.27]].forEach(([x, y, z, r]) =>
      a.add(boule(r, 10), '#ffffff', { p: [x, y + 0.9, z], e: [1, 0.35, 1], lum: 0.25 }));
    return { geo: a.fin(), r: 0, h: 1.7, pv: Infinity, mat: 0, yc: 0.9, rc: 1.6, ressort: true };
  },
  maison() { return maisonDe('#ffe9c4', '#e85b3f', '#8a5a35', '#7ad7ff'); },
  painEpice() { return maisonDe('#c9803f', '#ffffff', '#ff6fae', '#ffe14d', true); },
  moulin() {
    const a = new Atelier();
    a.add(cyl(1.9, 2.9, 8, 12), '#fff2d8', { p: [0, 4, 0], bas: '#d8b48c' });
    a.add(cyl(3.05, 3.2, 0.8, 12), '#9a8f96', { p: [0, 0.3, 0] });
    a.add(cone(2.6, 2.6, 12), '#e0533c', { p: [0, 9.2, 0], bas: '#a8302f' });
    a.add(boite(1.4, 2.3, 0.4, 0.15), '#8a5a35', { p: [0, 1.6, 2.65] });
    a.add(boite(0.9, 0.9, 0.4, 0.12), '#7ad7ff', { p: [0, 5, 2.1], lum: 0.35 });
    a.add(cyl(0.25, 0.25, 1.4, 8), '#8a5a35', { p: [0, 7.6, 2.6], r: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 4; i++) {
      const m = new Mat4().makeRotationZ(i * Math.PI / 2 + 0.4).setPosition(0, 7.6, 3.2);
      a.add(boite(0.2, 5.4, 0.16, 0.05), '#8a5a35', { p: [0, 2.7, 0], m });
      a.add(boite(1.1, 4.2, 0.08, 0.03), '#fffaf0', { p: [0.6, 3.1, 0], m });
    }
    return { geo: a.fin(), r: 3, h: 10, pv: 700, mat: 40, yc: 4, rc: 2.8 };
  },
  cactus() {
    const a = new Atelier(), c = { bas: '#1f7a4a', haut: '#8fe04e' };
    a.add(capsule(0.48, 3.2, 10), '#3fae4f', { p: [0, 1.9, 0], ...c });
    a.add(capsule(0.28, 0.8, 8), '#3fae4f', { p: [0.8, 2, 0], r: [0, 0, 1.4], ...c });
    a.add(capsule(0.28, 1.1, 8), '#3fae4f', { p: [1.3, 2.7, 0], ...c });
    a.add(capsule(0.25, 0.6, 8), '#3fae4f', { p: [-0.7, 2.6, 0], r: [0, 0, -1.4], ...c });
    a.add(capsule(0.25, 0.8, 8), '#3fae4f', { p: [-1.1, 3.1, 0], ...c });
    a.add(boule(0.26, 8), '#ff5f9a', { p: [0, 4.05, 0], lum: 0.2 });
    a.add(boule(0.18, 8), '#ff5f9a', { p: [1.3, 3.6, 0], lum: 0.2 });
    return { geo: a.fin(), r: 0.6, h: 4.2, pv: 60, mat: 9, yc: 2, rc: 1 };
  },
  arche() {
    const a = new Atelier();
    a.add(tore(6, 1.9, 16, 8, Math.PI), '#d9693a', { p: [0, 0, 0], e: [1, 1.25, 1], bas: '#963a2c', haut: '#ffb469' });
    a.add(bosse(3, 2, 0.3, 91), '#d9693a', { p: [6, 0.4, 0], bas: '#963a2c', haut: '#ef8f50' });
    a.add(bosse(2.7, 2, 0.3, 92), '#d9693a', { p: [-6, 0.4, 0], bas: '#963a2c', haut: '#ef8f50' });
    return { geo: a.fin(), r: 0, h: 9, pv: Infinity, mat: 0, yc: 6, rc: 0 };
  },
  palmier() {
    const a = new Atelier();
    for (let i = 0; i < 6; i++) a.add(cyl(0.2, 0.28, 0.95, 8), '#b57f48', { p: [i * i * 0.045, 0.45 + i * 0.85, 0], r: [0, 0, -i * 0.05], bas: '#7a4f30' });
    for (let i = 0; i < 7; i++) {
      const m = new Mat4().makeRotationY((i / 7) * TAU).setPosition(1.2, 5.2, 0);
      a.add(boite(0.75, 0.1, 1.7, 0.04), '#4fc04a', { p: [0, 0.1, 0.8], r: [0.05, 0, 0], m, haut: '#9be84a' });
      a.add(boite(0.55, 0.1, 1.6, 0.04), '#3aa84a', { p: [0, -0.35, 2.1], r: [0.7, 0, 0], m, haut: '#7ddc4a' });
    }
    [[0.25, 0.2], [-0.2, 0.3], [0, -0.3]].forEach(([x, z]) => a.add(boule(0.24, 8), '#8a5a35', { p: [1.2 + x, 4.9, z] }));
    return { geo: a.fin(), r: 0.4, h: 5, pv: 70, mat: 12, yc: 2.6, rc: 1 };
  },
  pyramide() {
    const a = new Atelier();
    for (let i = 0; i < 6; i++) a.add(boite(15 - i * 2.4, 1.7, 15 - i * 2.4, 0.18), i % 2 ? '#ffd27a' : '#f2b252', { p: [0, 0.4 + i * 1.6, 0], bas: '#c9803a' });
    a.add(new THREE.OctahedronGeometry(1.2), '#59f0ff', { p: [0, 11.4, 0], lum: 1.6 });
    a.add(boite(3, 3, 1, 0.1), '#7a3f2f', { p: [0, 1.6, 7.2] });
    return { geo: a.fin(), r: 7.6, h: 9, pv: Infinity, mat: 0, yc: 4, rc: 6 };
  },
  cristal() { return cristalDe('#6fe3ff', '#d9fbff', '#2f8fe0'); },
  cristalVio() { return cristalDe('#c45bff', '#ffc9ff', '#5a2fb0'); },
  cristalFeu() { return cristalDe('#ff8a2a', '#ffe58a', '#c2301a'); },
  igloo() {
    const a = new Atelier();
    a.add(new THREE.SphereGeometry(2.9, 20, 10, 0, TAU, 0, Math.PI / 2), '#eef8ff', { bas: '#a9cdea' });
    for (let i = 1; i < 4; i++) a.add(tore(Math.sqrt(8.6 - i * i * 0.72), 0.05, 28, 5), '#8fbbe0', { p: [0, i * 0.8, 0], r: [Math.PI / 2, 0, 0] });
    a.add(tore(1.05, 0.38, 14, 8, Math.PI), '#ffffff', { p: [0, 0.1, 3.2], bas: '#a9cdea' });
    a.add(new THREE.CircleGeometry(1, 16), '#2f4f86', { p: [0, 0.1, 3.05] });
    return { geo: a.fin(), r: 3, h: 3, pv: 400, mat: 24, yc: 1.2, rc: 2.7 };
  },
  sucette() {
    const a = new Atelier();
    a.add(cyl(0.14, 0.14, 4, 8), '#ffffff', { p: [0, 2, 0], bas: '#ffd3e6' });
    a.add(cyl(1.35, 1.35, 0.5, 26), '#ff5f9a', { p: [0, 4.6, 0], r: [Math.PI / 2, 0, 0] });
    a.add(tore(1.32, 0.27, 26, 8), '#ffe14d', { p: [0, 4.6, 0] });
    a.add(tore(0.85, 0.16, 22, 6), '#ffffff', { p: [0, 4.6, 0.22] });
    a.add(tore(0.85, 0.16, 22, 6), '#ffffff', { p: [0, 4.6, -0.22] });
    a.add(boule(0.4, 10), '#ffe14d', { p: [0, 4.6, 0], e: [1, 1, 0.9] });
    return { geo: a.fin(), r: 0.4, h: 6, pv: 60, mat: 9, yc: 3.6, rc: 1.3 };
  },
  canne() {
    const a = new Atelier();
    for (let i = 0; i < 6; i++) a.add(cyl(0.3, 0.3, 0.62, 10), i % 2 ? '#ffffff' : '#ff3f5f', { p: [0, 0.3 + i * 0.6, 0] });
    for (let i = 0; i < 6; i++) a.add(tore(0.8, 0.3, 5, 9, Math.PI / 6 + 0.02), i % 2 ? '#ffffff' : '#ff3f5f', { p: [0.8, 3.6, 0], r: [0, 0, Math.PI - ((i + 1) * Math.PI) / 6] });
    return { geo: a.fin(), r: 0.45, h: 4.4, pv: 60, mat: 9, yc: 2, rc: 0.9 };
  },
  guimauve() {
    const a = new Atelier();
    [[0, 0.5, 0, '#ffffff', 0.8], [0.95, 0.36, 0.5, '#ffb3d6', 0.6], [-0.6, 0.38, 0.75, '#b8f0ff', 0.62], [0.1, 1.35, 0.1, '#ffe9a8', 0.58]].forEach(([x, y, z, c, r]) =>
      a.add(boite(r * 1.8, r * 1.35, r * 1.8, r * 0.55, 5), c, { p: [x, y, z], r: [0, x * 2, 0] }));
    return { geo: a.fin(), r: 1, h: 1.7, pv: 50, mat: 6, yc: 0.8, rc: 1.1 };
  },
  donut() {
    const a = new Atelier(), r = alea(9);
    a.add(tore(2.3, 1.05, 28, 12), '#e8a75a', { p: [0, 2.6, 0], bas: '#b06a35' });
    a.add(tore(2.3, 0.98, 28, 12), '#ff6fae', { p: [0, 2.6, 0.24], haut: '#ff9ac8' });
    for (let i = 0; i < 26; i++) {
      const t = r() * TAU, k = 2.3 + (r() - 0.5) * 1.1;
      a.add(capsule(0.07, 0.24, 5), pioche(['#ffffff', '#ffe14d', '#59d8ff', '#8fee5a']), { p: [Math.cos(t) * k, 2.6 + Math.sin(t) * k, 1.14], r: [0, 0, r() * 3] });
    }
    return { geo: a.fin(), r: 1.6, h: 5.5, pv: 260, mat: 22, yc: 2.6, rc: 2.9 };
  },
  glace() {
    const a = new Atelier();
    a.add(cone(1.5, 4.4, 14), '#f0b25a', { p: [0, 2, 0], r: [Math.PI, 0, 0], bas: '#c27a35' });
    [['#fff0d0', 0, 4.5, 1.6], ['#ff8fbf', 0.1, 6.1, 1.35], ['#8ff0cf', -0.05, 7.4, 1.05]].forEach(([c, x, y, r], i) => a.add(bosse(r, 2, 0.16, 60 + i), c, { p: [x, y, 0] }));
    a.add(boule(0.4, 10), '#ff2f4f', { p: [0, 8.6, 0], lum: 0.15 });
    return { geo: a.fin(), r: 0.9, h: 8, pv: 160, mat: 18, yc: 4.4, rc: 1.8 };
  },
  arbreBrule() {
    const a = new Atelier(), c = { bas: '#1f181f', haut: '#5a4348' };
    a.add(cyl(0.16, 0.5, 3.8, 7), '#3a2c33', { p: [0, 1.8, 0], ...c });
    [[0.7, 3.3, -0.8, 0], [-0.7, 2.7, 0.9, 1.2], [0.4, 4, -0.5, 2.4], [-0.3, 3.7, 0.6, 3.6]].forEach(([x, y, z, ry]) =>
      a.add(cyl(0.05, 0.15, 1.9, 6), '#3a2c33', { p: [Math.cos(ry) * 0.6, y, Math.sin(ry) * 0.6], r: [Math.sin(ry) * 0.8, 0, -Math.cos(ry) * 0.8], ...c }));
    [[0.24, 1.1, 0.33], [-0.2, 2, 0.24], [0.1, 2.6, -0.2]].forEach(p => a.add(boule(0.13, 6), '#ff7a1f', { p, lum: 2.4 }));
    return { geo: a.fin(), r: 0.5, h: 4, pv: 60, mat: 9, yc: 2, rc: 1 };
  },
  forge() {
    const a = new Atelier();
    a.add(cyl(2.1, 2.9, 5, 8), '#5a4652', { p: [0, 2.4, 0], bas: '#2c222c', haut: '#7d6066' });
    a.add(cyl(2.5, 2.3, 0.8, 8), '#8c6a62', { p: [0, 5.1, 0] });
    a.add(cyl(1.7, 1.7, 0.3, 8), '#ff8a1f', { p: [0, 5.5, 0], lum: 3 });
    a.add(boite(1.7, 2.1, 0.8, 0.2), '#ff6a12', { p: [0, 1.4, 2.4], lum: 1.8 });
    a.add(tore(1.05, 0.25, 12, 6, Math.PI), '#8c6a62', { p: [0, 2.1, 2.75] });
    [0.8, 2.4, 4, 5.6].forEach(t => a.add(boite(0.5, 5.4, 0.5, 0.1), '#8c6a62', { p: [Math.cos(t) * 2.5, 2.5, Math.sin(t) * 2.5] }));
    return { geo: a.fin(), r: 2.9, h: 5.6, pv: 600, mat: 34, yc: 2.6, rc: 2.8 };
  },
  tentacule() {
    const a = new Atelier();
    let x = 0, y = 0, t = 0;
    for (let i = 0; i < 11; i++) {
      const r = 0.62 * (1 - i / 13);
      a.add(boule(r, 9), '#8a3fc0', { p: [x, y + 0.2, 0], bas: '#4a2080', haut: '#e07bff' });
      if (i % 2) a.add(boule(r * 0.42, 6), '#d6ff5a', { p: [x + Math.cos(t) * r * 0.9, y + 0.2 - Math.sin(t) * r * 0.9, 0], lum: 1.2 });
      x += Math.sin(t) * 0.55; y += Math.cos(t) * 0.55; t += 0.3;
    }
    return { geo: a.fin(), r: 0.6, h: 3.4, pv: 60, mat: 9, yc: 1.6, rc: 1 };
  },
  os() {
    const a = new Atelier();
    for (let i = 0; i < 4; i++) [-1, 1].forEach(s => a.add(tore(2.6 - i * 0.25, 0.26, 12, 7, Math.PI * 0.55), '#fff3dc', { p: [0, 0, i * 1.7 - 2.5], r: [0, s < 0 ? Math.PI : 0, 0.12], bas: '#b9a0c0' }));
    a.add(cyl(0.26, 0.26, 7, 8), '#fff3dc', { p: [0, 0.2, 0], r: [Math.PI / 2, 0, 0], bas: '#b9a0c0' });
    return { geo: a.fin(), r: 0, h: 3, pv: 200, mat: 14, yc: 1.4, rc: 2.2 };
  },
};
function sapinDe(c, haut, bas) {
  const a = new Atelier();
  a.add(cyl(0.2, 0.34, 1.6, 8), '#7a4c33', { p: [0, 0.7, 0] });
  [[1.7, 2.3, 1.9], [1.35, 2, 3.2], [1, 1.7, 4.4], [0.6, 1.3, 5.5]].forEach(([r, h, y]) => a.add(cone(r, h, 11), c, { p: [0, y, 0], bas, haut }));
  return { geo: a.fin(), r: 0.5, h: 6, pv: 80, mat: 12, yc: 2.4, rc: 1.2 };
}
function rocherDe(c, bas, haut, e = 1, lave) {
  const a = new Atelier();
  a.add(bosse(1.3 * e, 1, 0.42, 21, true), c, { p: [0, 0.55 * e, 0], bas, haut });
  a.add(bosse(0.75 * e, 1, 0.42, 22, true), c, { p: [1.25 * e, 0.3 * e, 0.4], bas, haut });
  if (lave) a.add(bosse(1.1, 1, 0.42, 21, true), '#ff6a12', { p: [0.06, 0.62, 0.12], e: [1.08, 0.9, 1.08], lum: 1.6 });
  return { geo: a.fin(), r: 1.35 * e, h: 1.5 * e, pv: 130, mat: 12, yc: 0.7 * e, rc: 1.35 * e };
}
function cristalDe(c, haut, bas) {
  const a = new Atelier();
  [[0, 0, 0, 0, 0.55, 3.6], [0.7, 0.2, -0.45, 0.1, 0.38, 2.4], [-0.6, 0.3, 0.42, 0.25, 0.4, 2.6], [0.1, -0.6, 0.1, -0.5, 0.33, 1.9]].forEach(([x, z, rz, rx, r, h]) => {
    const m = new Mat4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz)).setPosition(x, -0.2, z);
    a.add(new THREE.CylinderGeometry(r, r * 0.8, h, 6).toNonIndexed(), c, { p: [0, h / 2, 0], m, bas, haut, lum: 0.35 });
    a.add(new THREE.ConeGeometry(r, r * 1.7, 6).toNonIndexed(), haut, { p: [0, h + r * 0.85, 0], m, bas: c, haut, lum: 0.5 });
  });
  const g = a.fin();
  g.computeVertexNormals();
  return { geo: g, r: 0.9, h: 3.6, pv: 70, mat: 8, yc: 1.5, rc: 1.1, gemme: 0.35 };
}
function maisonDe(mur, toit, bois, vitre, sucre) {
  const a = new Atelier();
  a.add(boite(5, 3.2, 4.2, 0.16), mur, { p: [0, 1.6, 0] });
  a.add(boite(5.3, 0.6, 4.5, 0.12), bois, { p: [0, 0.2, 0] });
  const s = new THREE.Shape([new V2(-3, 0), new V2(3, 0), new V2(0, 2.7)]);
  a.add(new THREE.ExtrudeGeometry(s, { depth: 4.9, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.12, bevelSegments: 2 }), toit, { p: [0, 3.1, -2.45] });
  a.add(boite(1.2, 2, 0.3, 0.12), bois, { p: [0, 1.1, 2.12] });
  a.add(boule(0.09, 6), '#ffe14d', { p: [0.4, 1.1, 2.32], lum: 0.4 });
  [[-1.65, 2.12], [1.65, 2.12], [-1.4, -2.12], [1.4, -2.12]].forEach(([x, z]) => {
    a.add(boite(1.15, 1.15, 0.22, 0.08), sucre ? '#ff6fae' : bois, { p: [x, 1.85, z] });
    a.add(boite(0.85, 0.85, 0.32, 0.06), vitre, { p: [x, 1.85, z], lum: 0.4 });
  });
  a.add(boite(0.8, 1.9, 0.8, 0.1), sucre ? '#ff3f5f' : '#a08c8c', { p: [1.5, 5, -0.8] });
  if (sucre) for (let i = 0; i < 9; i++) a.add(boule(0.24, 8), ['#ff3f5f', '#59d8ff', '#ffe14d'][i % 3], { p: [-2.9 + i * 0.725, 3.15, 2.6] });
  return { geo: a.fin(), r: 3.2, h: 5, pv: 450, mat: 32, yc: 2, rc: 2.8 };
}

/* Mastoc : la grande planète des combats en équipe. Le terrain est le reflet exact de lui-même de part et d'autre du centre, pour que personne ne soit avantagé.
   Elle n'est construite qu'au premier combat. */
const PLANETE_ARENE = {
  id: 'colosse', nom: 'Mastoc', devise: 'La grande arène', pos: [-2500, 1300, -300], R: 168, graine: 131, arene: true,
  relief: { amp: 7.5, f: 2.1, marche: 3.2, terrasse: 0.75, crete: 0 }, mer: -2.3, eau: 'eau',
  merCol: ['#7ff0ff', '#3a6be8'], ciel: ['#2f63e8', '#ffd9c0', '#fff0d0'], sol: '#6fdc9a',
  sol4: { bas: '#45c988', bas2: '#8fe89a', haut: '#35ab93', rive: '#f6e2a4', roche: '#9a86d6', roche2: '#6a53ae', chemin: '#f3dcae', fond: '#3b8fc0' },
  cime: 8, herbe: ['#2fae78', '#c8ff9a', 0.8], fleurs: ['#ffffff', '#ff8fd0', '#ffe14d'],
  decor: [['pilier', 12], ['palmier', 34], ['arbre', 40], ['rocher', 34], ['cristal', 18], ['buisson', 40], ['champi', 8]], foret: 0.7, ennemis: [],
};
/* Point de l'arène, en mètres depuis le centre : x vers la base rouge, z sur le côté. */
const lieuArene = (x, z, R) => { const l = Math.hypot(x, z); return l < 0.01 ? v3(0, 1, 0) : glisser(v3(0, 1, 0), v3(x / l, 0, z / l), l, R); };
const ARENE = { base: 62, but: 43, phare: 46, rayon: 92 };

/* ---------- Grille sphérique : six faces de cube gonflées en boule ---------- */
const FACES = [
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
  [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
];
function dirCube(f, a, b, s) {
  const [n, u, v] = FACES[f], ta = Math.tan((a * Math.PI) / 4), tb = Math.tan((b * Math.PI) / 4);
  return s.set(n[0] + u[0] * ta + v[0] * tb, n[1] + u[1] * ta + v[1] * tb, n[2] + u[2] * ta + v[2] * tb).normalize();
}
function faceDe(d) {
  const x = Math.abs(d.x), y = Math.abs(d.y), z = Math.abs(d.z);
  const f = x >= y && x >= z ? (d.x > 0 ? 0 : 1) : y >= z ? (d.y > 0 ? 2 : 3) : d.z > 0 ? 4 : 5;
  const [n, u, v] = FACES[f], c = d.x * n[0] + d.y * n[1] + d.z * n[2];
  const inv = t => (Math.atan(t / c) * 4) / Math.PI;
  return [f, inv(d.x * u[0] + d.y * u[1] + d.z * u[2]), inv(d.x * v[0] + d.y * v[1] + d.z * v[2])];
}

function matSol(def, u) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { uBruit: { value: TEX_BRUIT }, uTemps: U.temps });
    s.vertexShader = 'attribute float aChemin,aCreux; varying vec3 vP; varying vec3 vN; varying float vChemin,vCreux;\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vN=normal; vChemin=aChemin; vCreux=aCreux;');
    s.fragmentShader = GLSL_BRUIT + `varying vec3 vP; varying vec3 vN; varying float vChemin,vCreux;
      uniform vec3 uBas,uBas2,uHaut,uRive,uRoche,uRoche2,uCheminC,uFond,uVeine,uAir,uTerre; uniform float uR,uMer,uCime,uVeineF,uTemps; uniform vec4 uMal[3];\n` + s.fragmentShader
      .replace('#include <color_fragment>', `
        vec3 rd=normalize(vP); float h=length(vP)-uR;
        float n1=bruit(vP*.07).r, n2=bruit(vP*.33).g, n3=bruit(vP*1.25).b, n4=bruit(vP*3.4).a;
        float pente=dot(normalize(vN),rd); float loin=smoothstep(90.,330.,length(vViewPosition));
        vec3 c=mix(uBas,uBas2,smoothstep(.38,.62,n1*.65+n2*.35));
        c*=mix(.93,1.05,smoothstep(.42,.58,n3));
        c=mix(c,uHaut,smoothstep(uCime-1.,uCime+.6,h+(n2-.5)*4.));
        c=mix(uRive,c,smoothstep(.0,.3,h-uMer-1.2+(n2-.5)*1.4));
        c=mix(c,uCheminC*mix(.9,1.06,n4),smoothstep(.42,.56,vChemin+(n3-.5)*.4));
        float strate=smoothstep(.35,.65,fract(h*.55+n2*.7));
        vec3 rk=mix(uRoche2,uRoche,strate)*mix(.86,1.12,n3);
        c=mix(c,rk,smoothstep(-.02,.05,.83-pente+(n3-.5)*.07));
        c=mix(c,uFond*.75,smoothstep(.1,-2.6,h-uMer));
        vec3 brille=vec3(0.);
        if(uVeineF>0.){ float v=smoothstep(.05,.0,abs(n1*.6+n2*.4-.5)); brille+=uVeine*v*uVeineF*(1.2+.5*sin(uTemps*1.5+n1*20.))*(1.-loin*.9); }
        for(int i=0;i<3;i++){ if(uMal[i].w>.5){
          float d=acos(clamp(dot(rd,uMal[i].xyz),-1.,1.))*uR+(n2-.5)*9.+(n3-.5)*3.;
          float k=smoothstep(uMal[i].w,uMal[i].w-3.,d);
          c=mix(c,vec3(.10,.035,.16)*(.7+n3),k*.92);
          brille+=vec3(1.4,.12,.75)*smoothstep(.045,.0,abs(n2-.5))*(1.-loin*.6)*k*(.9+.6*sin(uTemps*3.-d*.35)); } }
        /* Sous la surface : de la terre, puis de la roche en couches, puis le fond, trop dur pour être creusé. */
        if(vCreux>.02){ float q=vCreux+(n2-.5)*.9;
          brille*=.55; vec3 terre=uTerre*mix(.72,1.08,n3); float bande=smoothstep(.35,.65,fract(vCreux*.6+n2*.9));
          vec3 roc=mix(uRoche2*.72,uRoche*.9,bande)*mix(.78,1.12,n4);
          float so=smoothstep(5.3,5.9,q); vec3 s=mix(mix(terre,roc,smoothstep(1.,1.5,q)),vec3(.15,.12,.22)*(.6+n3),so);
          brille+=uAir*so*smoothstep(.05,.0,abs(n3-.5))*1.5;
          c=mix(c,s*mix(1.05,.62,smoothstep(0.,6.,vCreux)),smoothstep(.04,.3,vCreux+(n4-.5)*.2)); }
        diffuseColor.rgb=c*mix(.95,1.05,n4);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=brille;')
      .replace('#include <opaque_fragment>', `
        float bord=pow(1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.),3.);
        outgoingLight+=uAir*bord*smoothstep(60.,420.,length(vViewPosition))*.4;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'sol';
  return m;
}

const MAT_EAU_VS = `attribute float aProf; varying vec3 vP; varying vec3 vW; varying float vProf; uniform float uTemps; uniform float uLent;
  void main(){ vP=position; vProf=aProf; vec3 n=normalize(position);
    vec3 p=position+n*(sin(position.x*.35+uTemps*1.3*uLent)+sin(position.z*.41+uTemps*1.1*uLent))*.09;
    vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const MAT_EAU_FS = GLSL_BRUIT + `varying vec3 vP; varying vec3 vW; varying float vProf; uniform float uTemps,uFeu,uLent; uniform vec3 uClair,uFonce,uSoleil,uCiel;
  void main(){ vec3 n=normalize(vP); vec3 t=vec3(uTemps*.55,uTemps*.3,-uTemps*.4)*uLent;
    vec4 a=bruit(vP*.55+t), b=bruit(vP*1.1-t*1.3);
    float v=a.r*.6+b.g*.4; vec3 vue=normalize(cameraPosition-vW);
    vec3 nn=normalize(n+(vec3(a.g,a.b,b.r)-.5)*.28);
    float prof=vProf+(v-.5)*.5;
    vec3 c=mix(uClair,uFonce,smoothstep(.2,3.4,prof));
    float al=mix(.72,.96,smoothstep(.0,2.,prof));
    if(uFeu>.5){
      float cr=smoothstep(.34,.50,v); c=mix(uClair*1.5,uFonce*1.05,cr); c=mix(c,vec3(.20,.03,.03),smoothstep(.54,.66,v)*.85);
      c+=uClair*.9*smoothstep(.55,.1,prof); al=1.;
    } else {
      float jour=.55+.6*max(dot(n,uSoleil),0.);
      c*=jour; float f=pow(1.-max(dot(nn,vue),0.),3.); c=mix(c,uCiel,f*.55);
      c+=vec3(1.5)*smoothstep(.985,.995,dot(nn,normalize(uSoleil+vue)));
      c+=vec3(.16)*smoothstep(.60,.66,v);
      float q=vProf+(b.b-.5)*.22+sin(uTemps*1.4+a.r*9.)*.04; float ec=max(smoothstep(.15,.08,q),smoothstep(.05,.0,abs(q-.42-.1*sin(uTemps*.9)))*.6); c=mix(c,vec3(1.02),ec*.85); al=max(al,ec*.9);
    }
    gl_FragColor=vec4(c,al);
    #include <colorspace_fragment>
  }`;

const _miroir = v3();
class Planete {
  constructor(def) {
    Object.assign(this, { def, id: def.id, nom: def.nom, R: def.R, pos: v3(...def.pos), mer: def.mer });
    this.b = creerBruit(def.graine);
    this.groupe = new THREE.Group();
    this.groupe.position.copy(this.pos);
    this.decors = []; this.especes = []; this.foreuses = []; this.coffres = [];
    this.libre = false; this.temp = v3(); this.maree = 0;
    const r = alea(def.graine * 7 + 1);
    this.alea = r;

    /* Lieux clés : zone d'arrivée, camps ennemis, coffres. */
    const depart = def.id === 'verdane' ? v3(0.05, 0.99, -0.1).normalize() : v3(-def.pos[0], -def.pos[1] + 200, -def.pos[2]).normalize();
    this.depart = depart;
    this.lieux = [];
    this.volcans = [];
    if (def.arene) { this.tracerArene(); return; }
    this.plat(depart, 11, 22, 0.62);
    const t0 = tangenteAuHasard(depart, r), camps = [];
    if (def.boss) camps.push([glisser(depart, t0, 130, def.R), 30, 46]);
    else [[52, 0], [100, 2.2], [150, 4.5]].forEach(([deg, az]) => {
      const t = t0.clone().applyAxisAngle(depart, az);
      camps.push([glisser(depart, t, (deg * Math.PI / 180) * def.R, def.R), 13, 24]);
    });
    /* Chez Goinfrax, deux camps de plus : le premier lieu est son arène. */
    if (def.boss) [[42, 1.1], [66, -1.3]].forEach(([deg, az]) => camps.push([glisser(depart, t0.clone().applyAxisAngle(depart, az), (deg * Math.PI / 180) * def.R, def.R), 13, 24]));
    this.sites = def.boss ? [1, 2] : [0, 1, 2];
    this.camps = camps.map(([d, a, b]) => { this.plat(d, a, b); return d; });
    this.coffresDir = [];
    for (let i = 0; i < 5; i++) {
      let d, n = 0;
      do { d = glisser(i ? this.camps[i % this.camps.length] : depart, tangenteAuHasard(depart, r), (22 + r() * 50) * (i ? 1 : 0.6), def.R); n++; }
      while (n < 40 && (this.relief(d) < def.mer + 1 || this.coffresDir.some(o => o.dot(d) > 0.97) || this.camps.some(o => o.dot(d) > 0.985)));
      this.plat(d, 2.5, 6);
      this.coffresDir.push(d);
    }
    for (let i = 0; i < (def.volcans || 0); i++) {
      let d, n = 0;
      do { d = v3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); n++; }
      while (n < 200 && (this.lieux.some(l => Math.acos(clamp(l.d.dot(d), -1, 1)) * def.R < l.b + 26) || this.volcans.some(o => o.dot(d) > 0.5)));
      this.volcans.push(d);
    }
    this.tracerVillages();
    this.chemins = this.villages.filter(V => !V.seule).slice(0, 3).map((V, i, l) => this.arc(i === 2 ? l[0].d : depart, V.d));
    let prec = depart;
    this.camps.forEach(c => { this.chemins.push(this.arc(prec, c)); prec = c; });
  }

  tracerArene() {
    const R = this.R, L = (x, z) => lieuArene(x, z, R), A = ARENE; this.depart = v3(0, 1, 0); this.sites = []; this.camps = []; this.coffresDir = []; this.chemins = [];
    this.bases = [L(-A.base, 0), L(A.base, 0)]; this.buts = [L(-A.but, 0), L(A.but, 0)]; this.phares = [L(0, 0), L(0, -A.phare), L(0, A.phare)];
    this.plat(L(0, 0), 10, 24, 0.7); this.bases.forEach(d => this.plat(d, 14, 28, 0.8)); this.buts.forEach(d => this.plat(d, 9, 20, 0.6)); [-1, 1].forEach(s => this.plat(L(0, s * A.phare), 9, 20, 0.7)); [-1, 1].forEach(x => [-1, 1].forEach(z => this.plat(L(x * 34, z * 26), 5, 14, 0.4)));
    for (const b of this.bases) for (const p of this.phares) this.chemins.push(this.arc(b, p)); this.chemins.push(this.arc(this.phares[1], this.phares[0]), this.arc(this.phares[0], this.phares[2]));
  }
  plat(d, a, b, terre = 0.95) {
    const brut = this.relief(d);
    this.lieux.push({ d: d.clone(), a, b, h: Math.max(brut, this.mer + 2.2), terre, c: Math.cos(b / this.R) });
  }
  arc(a, b) { return { a, b, n: a.clone().cross(b).normalize(), ab: a.dot(b) }; }

  /* Hauteur du terrain par rapport au rayon moyen, pour une direction donnée. */
  relief(d) {
    const { amp, f, marche, terrasse, crete } = this.def.relief, b = this.b; if (this.def.arene) d = _miroir.set(Math.sqrt(d.x * d.x + 4e-5), d.y, d.z);
    let h = b(d.x * f + 5, d.y * f, d.z * f) * 0.62 + b(d.x * f * 2.3, d.y * f * 2.3 + 9, d.z * f * 2.3) * 0.28 + b(d.x * f * 5, d.y * f * 5, d.z * f * 5 + 4) * 0.1;
    h = h * amp + 1.2;
    if (crete) { const c = 1 - Math.abs(b(d.x * 2.6 + 40, d.y * 2.6, d.z * 2.6)); h += c * c * c * c * crete * doux(0, 3, h); }
    if (terrasse && h > 0) {
      const q = h / marche, e = Math.floor(q);
      h = lerp(h, (e + doux(0.32, 0.68, q - e)) * marche, terrasse);
    }
    h += b(d.x * 14, d.y * 14, d.z * 14) * 0.28;
    for (const v of this.volcans) {
      const c = d.dot(v);
      if (c > 0.93) {
        const x = Math.acos(Math.min(1, c)) * this.R + b(d.x * 9, d.y * 9, d.z * 9) * 2;
        const pic = x < 6.5 ? 15.5 : 19 * Math.pow(clamp(1 - (x - 6.5) / 23), 1.7);
        if (x < 29.5) h = Math.max(h, lerp(h, this.mer + 1, doux(29.5, 24, x)) + pic * (x < 6.5 ? 1 : 1));
        if (x < 6.5) h = lerp(h, 13, 0.6);
      }
    }
    for (const l of this.lieux) {
      const c = d.dot(l.d);
      if (c > l.c) h = lerp(h, l.h, doux(l.b, l.a, Math.acos(Math.min(1, c)) * this.R));
    }
    return h;
  }
  chemin(d) {
    let k = 0;
    for (const c of this.chemins) {
      const x = Math.abs(d.dot(c.n));
      if (x < 0.05 && d.dot(c.a) > c.ab && d.dot(c.b) > c.ab) k = Math.max(k, doux(3.6, 1.2, x * this.R + this.b(d.x * 12, d.y * 12, d.z * 12) * 1.1));
    }
    for (const l of this.lieux) { const c = d.dot(l.d); if (c > l.c) k = Math.max(k, doux(l.a * l.terre, l.a * l.terre * 0.6, Math.acos(Math.min(1, c)) * this.R)); }
    return k;
  }
  /* Rayon du sol sur lequel on marche (on patauge dans l'eau peu profonde). */
  sol(d) { const c = this.creux(d), h = this.relief(d); return this.R + (c > 0.01 ? Math.max(h - c, this.mer + this.maree - 0.75 - 9 * clamp(1 - this.maree * 2)) : Math.max(h, this.mer + this.maree - 0.75)); }
  altitude(p) { this.temp.copy(p).sub(this.pos); const r = this.temp.length(); return r - this.sol(this.temp.multiplyScalar(1 / r)); }
  haut(p, s) { return s.copy(p).sub(this.pos).normalize(); }
  point(d, h = 0, s = v3()) { return s.copy(d).multiplyScalar(this.sol(d) + h).add(this.pos); }
  mouille(d) { const h = this.relief(d), c = this.maree > 0.3 ? this.creux(d) : 0; return h - c < this.mer + this.maree - 0.15; }
  pente(d) {
    const t = tangenteFixe(d), u = v3().crossVectors(d, t), h = this.relief(d);
    return Math.max(Math.abs(this.relief(glisser(d, t, 1.4, this.R)) - h), Math.abs(this.relief(glisser(d, u, 1.4, this.R)) - h)) / 1.4;
  }

  /* Construction par étapes, pour faire avancer la barre de chargement. */
  *construire(q) {
    const def = this.def, s = def.sol4, C = c => ({ value: new Color(c) });
    this.uSol = {
      uBas: C(s.bas), uBas2: C(s.bas2), uHaut: C(s.haut), uRive: C(s.rive), uRoche: C(s.roche), uRoche2: C(s.roche2), uCheminC: C(s.chemin), uFond: C(s.fond), uTerre: C(def.terre || s.roche2),
      uVeine: C(def.veine ? def.veine[0] : '#000'), uVeineF: { value: def.veine ? def.veine[1] : 0 }, uAir: C(def.ciel[1]),
      uR: { value: this.R }, uMer: { value: this.mer }, uCime: { value: def.cime },
      uMal: { value: [0, 1, 2].map(i => (!this.sites.includes(i) ? new THREE.Vector4(0, 1, 0, 0) : new THREE.Vector4(...this.camps[i].toArray(), 25))) },
    };
    this.matSol = matSol(def, this.uSol); this.maillage = q.maillage;
    this.pres = new THREE.Group();
    /* Dans l'arène, tout se joue sur la face du dessus : c'est la seule qui soit détaillée. */
    for (let f = 0; f < 6; f++) { this.pres.add(this.faceSol(f, def.arene ? (f === 2 ? Math.round(q.maillage * 1.5) : 40) : q.maillage)); yield; }
    this.loin = new THREE.Group();
    for (let f = 0; f < 6; f++) this.loin.add(this.faceSol(f, 26));
    this.pres.visible = false;
    this.groupe.add(this.pres, this.loin);
    yield;
    this.creerMer(); this.creerMer(24); yield;
    if (def.arene) { const l = [[22, 9], [22, -9], [46, 15], [46, -15], [12, 30], [12, -30], [38, 44], [38, -44]]; let i = 0; this.semer('ruine', 16, () => { const [x, z] = l[i++ % l.length]; return lieuArene(x + (i > l.length ? (this.alea() - 0.5) * 4 : 0), z, this.R); }); i = 0; const s = [[52, 20], [52, -20], [18, 0]]; this.semer('champi', 6, () => { const [x, z] = s[i++ % s.length]; return lieuArene(x + (i > s.length ? (this.alea() - 0.5) * 6 : 0), z, this.R); }); yield; }
    for (const [type, n] of def.decor) { this.semer(type, Math.round(n * (['maison', 'moulin', 'pyramide', 'champi', 'arche', 'igloo', 'painEpice', 'forge'].includes(type) || def.arene ? 1 : q.densite))); yield; }
    if (!def.arene) this.semer('minerai', 88, this.filons()); this.mines = this.decors.filter(o => o.minerai); yield;
    if (!def.arene) yield* this.batirVillages();
    this.creerNuages(q); this.creerAir();
    yield;
  }
  faceSol(f, n) {
    const m = n + 3, P = new Float32Array(m * m * 3), d = v3();
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      dirCube(f, ((i - 1) / n) * 2 - 1, ((j - 1) / n) * 2 - 1, d);
      const r = this.R + this.relief(d), k = (j * m + i) * 3;
      P[k] = d.x * r; P[k + 1] = d.y * r; P[k + 2] = d.z * r;
    }
    const w = n + 1, pos = new Float32Array(w * w * 3), nor = new Float32Array(w * w * 3), ch = new Float32Array(w * w), a = v3(), b = v3();
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const k = ((j + 1) * m + i + 1) * 3, o = (j * w + i) * 3;
      a.set(P[k + 3] - P[k - 3], P[k + 4] - P[k - 2], P[k + 5] - P[k - 1]);
      b.set(P[k + m * 3] - P[k - m * 3], P[k + m * 3 + 1] - P[k - m * 3 + 1], P[k + m * 3 + 2] - P[k - m * 3 + 2]);
      a.cross(b).normalize();
      pos[o] = P[k]; pos[o + 1] = P[k + 1]; pos[o + 2] = P[k + 2];
      nor[o] = a.x; nor[o + 1] = a.y; nor[o + 2] = a.z;
      ch[j * w + i] = this.chemin(d.set(P[k], P[k + 1], P[k + 2]).normalize());
    }
    const idx = new Uint32Array(n * n * 6);
    let c = 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const o = j * w + i;
      idx[c++] = o; idx[c++] = o + 1; idx[c++] = o + w; idx[c++] = o + 1; idx[c++] = o + w + 1; idx[c++] = o + w;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('aChemin', new THREE.BufferAttribute(ch, 1)); g.setAttribute('aCreux', new THREE.BufferAttribute(new Uint8Array(w * w), 1));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, this.matSol);
    mesh.receiveShadow = true;
    return mesh;
  }
  creerMer(n = 58) {
    const w = n + 1, pos = [], prof = [], idx = [], d = v3(), N = this.nappes ? null : (this.nappes = { n, b: new Uint8Array(6 * n * n) }).b;
    for (let f = 0; f < 6; f++) {
      const base = pos.length / 3;
      for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
        dirCube(f, (i / n) * 2 - 1, (j / n) * 2 - 1, d);
        const r = this.R + this.mer;
        pos.push(d.x * r, d.y * r, d.z * r);
        prof.push(this.mer - this.relief(d));
      }
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const o = base + j * w + i;
        let m = Math.max(prof[o], prof[o + 1], prof[o + w], prof[o + w + 1]);
        /* Près des côtes, on regarde de plus près s'il y a vraiment de l'eau : ailleurs, on peut creuser profond. */
        if (N && m > -1.6 && m < -0.25) for (let k = 0; k < 9 && m < -0.25; k++) m = Math.max(m, this.mer - this.relief(dirCube(f, ((i + (k % 3 + 1) / 4) / n) * 2 - 1, ((j + ((k / 3 | 0) + 1) / 4) / n) * 2 - 1, d)));
        if (m > (N ? -0.25 : -1.6)) { idx.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); if (N) N[(f * n + j) * n + i] = 1; }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aProf', new THREE.Float32BufferAttribute(prof, 1));
    g.setIndex(idx);
    if (this.eau) { this.eauLoin = new THREE.Mesh(g, this.eau.material); this.eauLoin.renderOrder = 1; this.groupe.add(this.eauLoin); return; }
    const feu = this.def.eau === 'lave';
    const mat = new THREE.ShaderMaterial({
      vertexShader: MAT_EAU_VS, fragmentShader: MAT_EAU_FS, transparent: !feu,
      uniforms: {
        uTemps: U.temps, uBruit: { value: TEX_BRUIT }, uSoleil: U.soleil, uFeu: { value: feu ? 1 : 0 }, uLent: { value: feu ? 0.35 : 1 },
        uClair: { value: new Color(this.def.merCol[0]) }, uFonce: { value: new Color(this.def.merCol[1]) }, uCiel: { value: new Color(this.def.ciel[1]) },
      },
    });
    this.eau = new THREE.Mesh(g, mat);
    this.eau.renderOrder = 1;
    this.groupe.add(this.eau);
    /* Lac de lave au sommet des volcans. */
    for (const v of this.volcans) {
      const c = new THREE.Mesh(new THREE.CircleGeometry(7.4, 24), matLueur('#ff6a14', 2.4, { blending: THREE.NormalBlending, transparent: false, depthWrite: true }));
      c.position.copy(v).multiplyScalar(this.R + this.relief(v) + 0.9);
      c.quaternion.setFromUnitVectors(v3(0, 0, 1), v);
      this.groupe.add(c);
    }
  }
  /* Vingt-deux filons de quatre gisements ; le premier est à deux pas de la zone d'arrivée. */
  filons() {
    const r = this.alea, l = []; let k = 0, c = null;
    return () => { if (k++ % 4 === 0) { for (let i = 0; i < 60; i++) { const d = l.length ? v3(r() - 0.5, r() - 0.5, r() - 0.5).normalize() : glisser(this.depart, tangenteAuHasard(this.depart, r), 17 + r() * 5, this.R); if (this.relief(d) > this.mer + 1.2 && this.pente(d) < 0.7 && !this.villages.some(V => V.d.distanceTo(d) * this.R < V.r + 7) && !l.some(o => o.dot(d) > 0.975)) { c = d; break; } } l.push(c); } return glisser(c, tangenteAuHasard(c, r), 1.5 + r() * 5, this.R); };
  }
  semer(type, n, lieu) {
    const rec = DECORS[type](this.def), im = new THREE.InstancedMesh(rec.geo, MAT.objet, n), r = this.alea, d = v3(), q = new Quat(), m = new Mat4(), p = v3();
    im.castShadow = im.receiveShadow = true;
    const grand = rec.r > 2 || type === 'arche';
    let k = 0;
    for (let essai = 0; essai < n * 40 && k < n; essai++) {
      const u = r() * 2 - 1, t = r() * TAU, s = Math.sqrt(1 - u * u);
      if (lieu) d.copy(lieu()); else if (this.def.arene) { const l = Math.sqrt(r()) * 104, x = Math.abs(Math.cos(t)) * l; if (x < 3) continue; d.copy(lieuArene(x, Math.sin(t) * l, this.R)); } else d.set(s * Math.cos(t), u, s * Math.sin(t));
      if (!lieu && !grand && rec.r && type !== 'champi' && this.b(d.x * 4 + 20, d.y * 4, d.z * 4) < this.def.foret - 0.55 - r() * 0.5) continue;
      const h = this.relief(d);
      if (h < this.mer + (grand ? 1.6 : 1) || h > 14) continue;
      if ((!lieu && this.chemin(d) > 0.05) || this.pente(d) > (grand ? 0.22 : 0.7)) continue;
      if (this.lieux.some(l => Math.acos(clamp(l.d.dot(d), -1, 1)) * this.R < l.a + rec.r + (type === 'arche' ? 8 : 1))) continue;
      if (grand && this.decors.some(o => o.r > 2 && o.d.dot(d) > 0.985)) continue;
      if (!grand && this.decors.some(o => o.r > 2 && o.d.dot(d) > 0.9975)) continue;
      const e = grand ? 0.95 + r() * 0.15 : 0.75 + r() * 0.7, av = tangenteAuHasard(d, r);
      repere(d, av, q);
      p.copy(d).multiplyScalar(this.R + h - 0.12);
      /* Dans l'arène, tout le monde doit avoir exactement les mêmes abris, bien séparés les uns des autres. */
      if (this.def.arene && this.decors.some(o => o.d.distanceTo(d) * this.R < o.r + rec.r * e + (rec.r ? 1.5 : 0.6))) continue;
      m.compose(p, q, v3(e, e, e));
      const noter = () => { im.setMatrixAt(k, m); this.decors.push({ d: d.clone(), p: p.clone().add(this.pos), r: rec.r * e, h: rec.h * e, pv: rec.pv * e, mat: rec.mat, yc: rec.yc * e, rc: rec.rc * e, e, im, i: k, type, q: q.clone(), ressort: rec.ressort, gemme: rec.gemme, minerai: rec.minerai, vif: true }); k++; };
      noter();
      /* Le reflet du décor, de l'autre côté de l'arène. */
      if (this.def.arene && k < n) { d.x *= -1; av.x *= -1; repere(d, av, q); p.x *= -1; m.compose(p, q, v3(e, e, e)); noter(); }
    }
    im.count = k;
    im.tout = im.instanceMatrix.array.slice();
    im.liste = this.decors.slice(this.decors.length - k);
    im.liste.forEach((o, i) => { o.place = i; });
    im.instanceMatrix.needsUpdate = true;
    im.frustumCulled = false;
    this.groupe.add(im);
    this.especes.push(im);
  }
  /* Ne garde dans les tampons que les décors au-dessus de l'horizon : le reste est caché par la planète. */
  trier(cam) {
    const d = this.haut(cam, v3()), alt = Math.max(0, cam.distanceTo(this.pos) - this.R), lim = Math.cos(Math.min(Math.PI, Math.acos(this.R / (this.R + alt)) + 0.56));
    if (this.tri && this.tri.dot(d) > 0.9995 && Math.abs(this.triAlt - alt) < 6) return;
    (this.tri || (this.tri = v3())).copy(d); this.triAlt = alt;
    for (const im of this.especes) {
      let n = 0; const a = im.instanceMatrix.array;
      for (const o of im.liste) { if (o.d.dot(d) < lim) { o.place = -1; continue; } const s = o.i * 16; for (let k = 0; k < 16; k++) a[n * 16 + k] = im.tout[s + k]; o.place = n++; }
      im.count = n; im.instanceMatrix.needsUpdate = true;
    }
  }
  /* Petit rebond visuel quand un décor est touché ; e = 0 le fait disparaître. */
  majDecor(o, ex = 1, ey = 1) {
    _bm.compose(_bx.copy(o.p).sub(this.pos), o.q, _bz.set(o.e * ex, o.e * ey, o.e * ex));
    _bm.toArray(o.im.tout, o.i * 16);
    if (o.place >= 0) { o.im.setMatrixAt(o.place, _bm); o.im.instanceMatrix.needsUpdate = true; }
  }
  creerNuages(q) {
    const a = new Atelier();
    [[0, 0, 0, 3], [2.8, -0.3, 0.5, 2.2], [-2.7, -0.4, -0.3, 2.3], [5, -0.7, 0, 1.4], [-4.8, -0.7, 0.3, 1.5], [0.8, 0.8, -1.2, 2]].forEach(([x, y, z, r], i) =>
      a.add(bosse(r, 2, 0.15, 70 + i), '#ffffff', { p: [x, y, z], e: [1, 0.72, 1], bas: new Color(this.def.ciel[1]).lerp(new Color('#ffffff'), 0.45), haut: '#ffffff', lum: 0.28 }));
    const n = Math.round(26 * q.densite), im = new THREE.InstancedMesh(a.fin(), MAT.nuage, n), r = this.alea, m = new Mat4(), d = v3(), k = new Quat();
    for (let i = 0; i < n; i++) {
      d.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
      const e = 0.7 + r() * 1.1;
      m.compose(d.clone().multiplyScalar(this.R + 27 + r() * 16), repere(d, tangenteAuHasard(d, r), k), v3(e, e, e));
      im.setMatrixAt(i, m);
    }
    im.frustumCulled = false;
    this.nuages = im;
    this.groupe.add(im);
  }
  creerAir() {
    const c = new Color(this.def.ciel[1]);
    this.uAir = { uC: { value: c }, uF: { value: 1 }, uSoleil: U.soleil };
    const m = new THREE.ShaderMaterial({
      uniforms: this.uAir, transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 w=modelMatrix*vec4(position,1.); vN=normalize(position); vV=normalize(w.xyz-cameraPosition); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'varying vec3 vN; varying vec3 vV; uniform vec3 uC,uSoleil; uniform float uF; void main(){ float d=clamp(dot(normalize(vN),normalize(vV)),0.,1.); float a=pow(smoothstep(0.,.62,d),2.2); gl_FragColor=vec4(uC*a*uF*(.28+.34*max(dot(vN,uSoleil),-.3)),1.);\n#include <colorspace_fragment>\n}',
    });
    this.air = new THREE.Mesh(new THREE.SphereGeometry(this.R * 1.26, 48, 32), m);
    this.air.renderOrder = 2;
    this.groupe.add(this.air);
  }
  /* Niveau de détail selon la distance de la caméra. */
  majDetail(cam, dt) {
    const alt = cam.distanceTo(this.pos) - this.R, pres = alt < this.R * 2.6;
    this.pres.visible = pres; this.loin.visible = !pres;
    for (const e of this.especes) e.visible = alt < 330;
    if (alt < 330) this.trier(cam);
    if (this.batisses) { const u = this.haut(cam, v3()), lim = Math.acos(this.R / (this.R + Math.max(0, alt))) + 0.42; for (const b of this.batisses) b.g.visible = b.vif && alt < 330 && Math.acos(clamp(b.d.dot(u), -1, 1)) < lim; }
    this.eau.visible = pres; this.eauLoin.visible = !pres;
    this.uAir.uF.value = doux(20, 130, alt);
    this.air.visible = alt > 20;
    this.nuages.rotation.y += dt * 0.006;
  }
}

/* ---------- Herbe et fleurs autour du joueur ---------- */
class Herbe {
  constructor(max) {
    this.max = max; this.rayon = 30; this.cache = new Map(); this.dernier = v3(1e9, 0, 0); this.planete = null;
    const pos = [], nor = [], col = [], lum = [], idx = [], r = alea(3);
    for (let i = 0; i < 6; i++) {
      const t = r() * TAU, ox = (r() - 0.5) * 0.55, oz = (r() - 0.5) * 0.55, l = 0.045 + r() * 0.03, h = 0.45 + r() * 0.42, px = Math.cos(t), pz = Math.sin(t), b = pos.length / 3, k = 0.12 + r() * 0.2;
      [[-l, 0, 0], [l, 0, 0], [-l * 0.75, h * 0.55, k * 0.35], [l * 0.75, h * 0.55, k * 0.35], [0, h, k]].forEach(([a, y, z]) => {
        pos.push(ox + a * px - z * pz, y, oz + a * pz + z * px); nor.push(0, 1, 0);
        const c = y / h; col.push(c, c, c); lum.push(0);
      });
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    this.uB = { value: new Color() }; this.uH = { value: new Color() };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
    mat.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uTemps: U.temps, uJoueur: U.joueur, uB: this.uB, uH: this.uH, uRay: { value: this.rayon } });
      s.vertexShader = 'uniform float uTemps,uRay; uniform vec3 uJoueur; varying float vT;\n' + s.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 o=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.); float dj=distance(o.xyz,uJoueur); vT=color.r;
          transformed*=smoothstep(uRay,uRay*.62,dj)*smoothstep(1.4,3.4,distance(o.xyz,cameraPosition));
          float q=color.r*color.r; float ven=sin(uTemps*2.1+o.x*.35+o.z*.28+o.y*.3)+.5*sin(uTemps*4.3+o.x*.9);
          transformed.xz+=vec2(ven*.11,ven*.07)*q;
          transformed.y*=mix(.35,1.,smoothstep(.3,1.3,dj));`);
      s.fragmentShader = 'uniform vec3 uB,uH; varying float vT;\n' + s.fragmentShader
        .replace('#include <color_fragment>', 'diffuseColor.rgb=mix(uB,uH,vT*vT)*(vColor.r*0.+1.);')
        .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'));
    };
    mat.customProgramCacheKey = () => 'herbe';
    this.im = new THREE.InstancedMesh(g, mat, max);
    this.im.frustumCulled = false; this.im.receiveShadow = true; this.im.count = 0;

    const f = new Atelier();
    f.add(cyl(0.025, 0.03, 0.55, 5), '#4fae3a', { p: [0, 0.27, 0] });
    for (let i = 0; i < 5; i++) f.add(boule(0.11, 6), '#ffffff', { p: [Math.cos(i * TAU / 5) * 0.13, 0.58, Math.sin(i * TAU / 5) * 0.13], e: [1, 0.5, 1], lum: 0.15 });
    f.add(boule(0.075, 6), '#ffb52e', { p: [0, 0.62, 0], lum: 0.3 });
    this.fl = new THREE.InstancedMesh(f.fin(), matCartoon(), 260);
    this.fl.setColorAt(0, new Color());
    this.fl.frustumCulled = false; this.fl.count = 0;
  }
  poser(P) {
    this.planete = P; this.cache.clear(); this.dernier.set(1e9, 0, 0);
    if (!P) { this.im.count = this.fl.count = 0; return; }
    this.uB.value.set(P.def.herbe[0]); this.uH.value.set(P.def.herbe[1]);
    this.coul = P.def.fleurs.map(c => new Color(c));
  }
  maj(p) {
    const P = this.planete;
    if (!P || p.distanceToSquared(this.dernier) < 9) return;
    this.dernier.copy(p);
    const d = P.haut(p, v3()), [f, a0, b0] = faceDe(d), pas = 0.78 / (P.R * Math.PI / 4), n = Math.ceil((this.rayon * 1.12) / 0.78), ia = Math.round(a0 / pas), ib = Math.round(b0 / pas);
    const dens = P.def.herbe[2], q = v3(), k = new Quat(), m = new Mat4(), e = v3(), pt = v3(), mini = Math.cos((this.rayon + 1) / P.R);
    const maisons = P.batisses ? P.batisses.filter(b => b.d.distanceTo(d) * P.R < this.rayon + b.ray + 6) : [];
    const troue = P.fouille && P.fouille.t.size > 0; let c = 0, cf = 0;
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      if (i * i + j * j > n * n || c >= this.max) continue;
      const cle = f * 1e8 + (ia + i + 2000) * 10000 + (ib + j + 2000);
      let t = this.cache.get(cle);
      if (t === undefined) {
        const h1 = Math.sin(cle * 12.9898) * 43758.5453, h2 = Math.sin(cle * 78.233) * 12543.123, r1 = h1 - Math.floor(h1), r2 = h2 - Math.floor(h2);
        t = null;
        if (r1 * r1 * 1.02 < dens) {
          dirCube(f, (ia + i + r1 - 0.5) * pas, (ib + j + r2 - 0.5) * pas, q);
          const h = P.relief(q);
          if (h > P.mer + 1.45 && P.chemin(q) < 0.35 && P.pente(q) < 0.55 && !this.malade(P, q) && !maisons.some(b => b.d.distanceTo(q) * P.R < b.ray + 1 && b.couvre(P.point(q, 0, pt)))) t = { d: q.clone(), h, r: r1, s: r2 };
        }
        this.cache.set(cle, t);
      }
      if (!t || t.d.dot(d) < mini || (troue && P.creux(t.d) > 0.12)) continue;
      pt.copy(t.d).multiplyScalar(P.R + t.h - 0.05).add(P.pos);
      e.set(Math.sin(t.r * 40), Math.cos(t.s * 40), Math.sin(t.s * 70));
      repere(t.d, e.addScaledVector(t.d, -e.dot(t.d)).normalize(), k);
      const s = 0.5 + t.s * 0.55;
      m.compose(pt, k, e.set(s * 1.35, s, s * 1.35));
      if (t.s > 0.955 && cf < 260) { m.compose(pt, k, e.set(0.8, 0.75, 0.8)); this.fl.setMatrixAt(cf, m); this.fl.setColorAt(cf++, this.coul[(t.r * 97 | 0) % 3]); }
      else this.im.setMatrixAt(c++, m);
    }
    if (this.cache.size > 30000) this.cache.clear();
    this.im.count = c; this.fl.count = cf;
    this.im.instanceMatrix.needsUpdate = this.fl.instanceMatrix.needsUpdate = this.fl.instanceColor.needsUpdate = true;
  }
  malade(P, d) { return P.uSol.uMal.value.some(m => m.w > 1 && d.x * m.x + d.y * m.y + d.z * m.z > Math.cos(m.w / P.R)); }
}

/* ---------- Ciel : espace peint une fois, puis mélangé à l'atmosphère de la planète la plus proche ---------- */
class Ciel {
  constructor(rendu, taille) {
    const cible = new THREE.WebGLCubeRenderTarget(taille, { type: THREE.HalfFloatType, generateMipmaps: false });
    const peint = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: { uBruit: { value: TEX_BRUIT } },
      vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: GLSL_BRUIT + `varying vec3 vD;
        float f(vec3 p){ return bruit(p).r*.5+bruit(p*2.1+3.).g*.25+bruit(p*4.3).b*.13+bruit(p*8.7).a*.08+bruit(p*17.).r*.04; }
        void main(){ vec3 d=normalize(vD); float w=f(d*3.+5.); float n=f(d*3.6+w*2.4); float m=f(d*2.6-w*1.8+11.);
          vec3 c=vec3(.004,.007,.035);
          float bande=exp(-pow(dot(d,normalize(vec3(.35,.8,-.45)))*2.4+(w-.5)*1.4,2.));
          c+=vec3(.02,.12,.42)*smoothstep(.40,.72,n)*(.35+bande);
          c+=vec3(.62,.09,.42)*smoothstep(.47,.74,m)*(.12+bande*.9);
          c+=vec3(.95,.42,.16)*smoothstep(.58,.80,n*m*2.1)*bande*.8;
          c+=vec3(.05,.45,.5)*pow(smoothstep(.45,.8,m),2.)*(1.-bande)*.35;
          for(int k=0;k<3;k++){ float e=float(k); vec3 q=d*(70.+e*75.); vec3 g=floor(q); vec4 r=texture(uBruit,(g+.5+e*7.)/32.);
            vec3 o=q-g-.5-(r.rgb-.5)*.6; float t=smoothstep(.13+.13*r.a*r.a,.0,length(o))*step(.88-bande*.1,r.a);
            c+=mix(vec3(.65,.8,1.),vec3(1.,.8,.55),r.g)*t*(2.6-e*.7); }
          gl_FragColor=vec4(c,1.); }`,
    }));
    const sc = new THREE.Scene(); sc.add(peint);
    new THREE.CubeCamera(0.1, 50, cible).update(rendu, sc);
    this.u = {
      uCube: { value: cible.texture }, uHaut: U.haut, uSoleil: { value: U.soleil.value.clone() }, uAir: { value: 0 }, uTemps: U.temps,
      uC0: { value: new Color() }, uC1: { value: new Color() }, uC2: { value: new Color() }, uMal: { value: 0 },
    };
    this.maille = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: this.u,
      vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p; }',
      fragmentShader: `varying vec3 vD; uniform samplerCube uCube; uniform vec3 uHaut,uSoleil,uC0,uC1,uC2; uniform float uAir,uMal;
        void main(){ vec3 d=normalize(vD); vec3 e=textureCube(uCube,vec3(-d.x,d.y,d.z)).rgb;
          float h=dot(d,uHaut); float s=max(dot(d,uSoleil),0.);
          vec3 a=mix(uC1,uC0,smoothstep(-.02,.45,h)); a=mix(a,uC1*1.12,smoothstep(.12,-.05,h)*.7);
          a+=uC2*(pow(s,10.)*.22+pow(s,60.)*.35);
          a=mix(a,a*vec3(.72,.5,.8),uMal*smoothstep(.75,-.1,h)*.55);
          float k=uAir*mix(1.,.86,smoothstep(.3,1.,h));
          vec3 c=mix(e,a,k);
          c+=uC2*(smoothstep(.9985,.9991,s)*6.+pow(s,900.)*1.6+pow(s,120.)*.25*(1.-k));
          gl_FragColor=vec4(c,1.); }`,
    }));
    this.maille.frustumCulled = false;
    this.maille.renderOrder = -10;
    this.u.uC2.value.set('#fff3c4');
  }
  teinter(P, k, mal, dt) {
    if (P) {
      const f = 1 - Math.exp(-3 * dt);
      this.u.uC0.value.lerp(new Color(P.def.ciel[0]), f); this.u.uC1.value.lerp(new Color(P.def.ciel[1]), f); this.u.uC2.value.lerp(new Color(P.def.ciel[2]), f);
    }
    this.u.uAir.value = k;
    this.u.uMal.value = amorti(this.u.uMal.value, mal, 2, dt);
  }
}
