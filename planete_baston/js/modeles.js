'use strict';
/* Modèles 3D construits par le code : héros, armes, navette, ennemis, boss, objets. Z = devant, X = gauche. */

const TENUES = [
  { id: 'nova', nom: 'Capitaine Nova', texte: 'Pilote d’essai, zéro permis', c1: '#ff7a2f', c2: '#f7f4ee', c3: '#24346e', c4: '#ffd83d', visiere: '#38d6ff', tete: 'casque' },
  { id: 'minou', nom: 'Minou Cosmique', texte: 'Neuf vies, huit déjà jouées', c1: '#ff5fa8', c2: '#fff1f8', c3: '#5b2d86', c4: '#7dffd8', visiere: '#7dffd8', tete: 'chat' },
  { id: 'croissant', nom: 'Sergent Croissant', texte: 'Pur beurre, zéro pitié', c1: '#2f6fe0', c2: '#ffffff', c3: '#1c2f63', c4: '#ff4d4d', visiere: '#1a1d2e', tete: 'croissant' },
  { id: 'gus', nom: 'Robo-Gus', texte: 'Ancien grille-pain', c1: '#8fd63f', c2: '#e6edf2', c3: '#3c4657', c4: '#ff9b2f', visiere: '#ffcf3d', tete: 'robot' },
];
const RARETES = [
  { nom: 'Commun', c: '#a9b4c2' }, { nom: 'Peu commun', c: '#4fd13a' }, { nom: 'Rare', c: '#38a6ff' }, { nom: 'Épique', c: '#c65bff' }, { nom: 'Légendaire', c: '#ffa62b' },
];

const _i1 = v3(), _i2 = v3(), _i3 = v3(), _Y = v3(0, 1, 0);
/* Membre à deux os : place le coude ou le genou pour que la main ou le pied atteigne sa cible. */
class Membre {
  constructor(parent, a, b, la, lb) {
    this.a = a; this.b = b; this.la = la; this.lb = lb;
    parent.add(a, b);
  }
  poser(A, T, pole) {
    const D = _i1.copy(T).sub(A);
    let L = D.length();
    D.multiplyScalar(1 / (L || 1));
    L = Math.min(L, this.la + this.lb - 0.002);
    const x = (this.la * this.la - this.lb * this.lb + L * L) / (2 * L), h = Math.sqrt(Math.max(0, this.la * this.la - x * x));
    const P = _i2.copy(pole).addScaledVector(D, -pole.dot(D)).normalize();
    const E = _i3.copy(A).addScaledVector(D, x).addScaledVector(P, h);
    this.a.position.copy(A);
    this.a.quaternion.setFromUnitVectors(_Y, P.copy(E).sub(A).normalize());
    this.b.position.copy(E);
    this.b.quaternion.setFromUnitVectors(_Y, P.copy(A).addScaledVector(D, L).sub(E).normalize());
  }
}

class Perso {
  constructor(tenue) {
    const t = this.tenue = tenue, M = matCartoon({ rugueux: 0.5, force: 0.8 });
    this.mat = M;
    this.racine = new THREE.Group();
    this.bassin = new THREE.Group();
    this.buste = new THREE.Group();
    this.tete = new THREE.Group();
    this.racine.add(this.bassin);
    this.bassin.add(this.buste);
    this.buste.add(this.tete);
    this.tete.position.set(0, 0.66, 0.02);

    /* Bassin et ceinture. */
    let a = new Atelier();
    a.add(boite(0.44, 0.26, 0.32, 0.1, 5), t.c3, { p: [0, -0.02, 0] });
    a.add(boite(0.5, 0.1, 0.37, 0.04), t.c4, { p: [0, 0.1, 0] });
    a.add(boite(0.13, 0.12, 0.05, 0.02), t.c2, { p: [0, 0.1, 0.19] });
    [[0.25, 0.04, 0.04], [-0.25, 0.04, 0.04], [0.15, 0.03, -0.19]].forEach(p => a.add(boite(0.12, 0.17, 0.13, 0.04), t.c3, { p, haut: t.c1 }));
    this.bassin.add(a.maille(M));

    /* Torse, plastron, sac-fusée. */
    a = new Atelier();
    a.add(boite(0.56, 0.5, 0.36, 0.14, 5), t.c1, { p: [0, 0.33, 0] });
    a.add(boite(0.42, 0.26, 0.12, 0.06, 5), t.c2, { p: [0, 0.38, 0.17] });
    a.add(boite(0.1, 0.1, 0.05, 0.03), t.c4, { p: [0.1, 0.4, 0.235], lum: 1.4 });
    a.add(boite(0.13, 0.035, 0.04, 0.015), t.c3, { p: [-0.1, 0.43, 0.235] });
    a.add(boite(0.13, 0.035, 0.04, 0.015), t.c3, { p: [-0.1, 0.37, 0.235] });
    a.add(tore(0.17, 0.055, 18, 8), t.c2, { p: [0, 0.6, 0.01], r: [Math.PI / 2, 0, 0] });
    a.add(boite(0.36, 0.44, 0.17, 0.07, 5), t.c2, { p: [0, 0.34, -0.26] });
    [-1, 1].forEach(s => {
      a.add(boule(0.15, 14), t.c2, { p: [s * 0.33, 0.5, 0], e: [1, 0.85, 1.05] });
      a.add(tore(0.12, 0.028, 14, 6), t.c4, { p: [s * 0.37, 0.49, 0], r: [0, Math.PI / 2, 0] });
      a.add(cyl(0.085, 0.1, 0.46, 12), t.c3, { p: [s * 0.15, 0.3, -0.4] });
      a.add(boule(0.086, 10), t.c4, { p: [s * 0.15, 0.53, -0.4] });
      a.add(cyl(0.07, 0.115, 0.13, 12), t.c4, { p: [s * 0.15, 0.03, -0.4], bas: '#ff8a2a' });
    });
    const H = typeof HABITS === 'undefined' ? null : HABITS[t.id]; if (H && H.torse) H.torse(a, t);
    if (t.neon) [-1, 1].forEach(s => a.add(boite(0.02, 0.34, 0.03, 0.008), t.neon, { p: [s * 0.255, 0.32, 0.16], lum: 1.8 }));
    this.buste.add(a.maille(M));

    if (H) { const b = new Atelier(); H.tete(b, t); this.tete.add(b.maille(M)); } else this.tete.add(this.faireTete(t).maille(M));

    /* Membres : +Y va de l'articulation vers l'extrémité. */
    const seg = f => { const q = new Atelier(); f(q); return q.maille(M); };
    this.bras = [1, -1].map(s => {
      const m = new Membre(this.buste,
        seg(q => { q.add(capsule(0.085, 0.2), t.c1, { p: [0, 0.14, 0], bas: t.c1, haut: t.c1 }); }),
        seg(q => {
          q.add(capsule(0.078, 0.14), t.c1, { p: [0, 0.08, 0], bas: t.c1, haut: t.c1 });
          q.add(cyl(0.115, 0.1, 0.17, 12), t.c2, { p: [0, 0.16, 0] });
          q.add(cyl(0.12, 0.12, 0.035, 12), t.c4, { p: [0, 0.24, 0] });
          q.add(boule(0.105, 12), t.c3, { p: [0, 0.31, 0], e: [0.95, 1.1, 1.05] }); if (t.neon) q.add(tore(0.112, 0.013, 16, 5), t.neon, { p: [0, 0.16, 0], r: [Math.PI / 2, 0, 0], lum: 1.9 }); if (H && H.bras) H.bras(q);
        }), 0.29, 0.3);
      m.epaule = v3(s * 0.31, 0.47, 0); m.main = v3(); m.s = s;
      return m;
    });
    this.jambes = [1, -1].map(s => {
      const m = new Membre(this.racine,
        seg(q => { q.add(capsule(0.125, 0.3), t.c3, { p: [0, 0.2, 0], bas: t.c3, haut: t.c3 }); }),
        seg(q => {
          q.add(capsule(0.105, 0.26), t.c3, { p: [0, 0.17, 0], bas: t.c3, haut: t.c3 });
          q.add(boule(0.125, 12), t.c2, { p: [0, 0.01, 0] });
          q.add(cyl(0.135, 0.125, 0.2, 12), t.c1, { p: [0, 0.3, 0] }); if (t.neon) { q.add(tore(0.131, 0.014, 18, 5), t.neon, { p: [0, 0.29, 0], r: [Math.PI / 2, 0, 0], lum: 1.9 }); }
        }), 0.44, 0.43);
      m.pied = seg(q => {
        q.add(boite(0.21, 0.17, 0.36, 0.075, 5), t.c1, { p: [0, 0.01, 0.05] });
        q.add(boite(0.23, 0.07, 0.39, 0.03), t.c2, { p: [0, -0.075, 0.05] });
      });
      this.racine.add(m.pied);
      m.s = s; m.hanche = v3(); m.cible = v3();
      return m;
    });

    /* Porte-arme, flammes du sac-fusée, planeur. */
    this.porte = new THREE.Group();
    this.buste.add(this.porte);
    this.armes = [0, 1, 2, 3, 4].map(i => { const w = creerArme(i, M); w.visible = false; this.porte.add(w); return w; });
    this.flammes = [-1, 1].map(s => { const f = creerFlamme(0.1, 0.8, '#59d8ff'); f.position.set(s * 0.15, -0.04, -0.4); f.rotation.x = Math.PI; this.buste.add(f); return f; });
    this.planeur = creerPlaneur(t, M);
    this.racine.add(this.planeur);
    this.extra = H && H.vif ? H.vif(this, M, t) : null;
    this.phase = 0; this.t = 0; this.atterri = 0; this.poids = 0; this.plane = 0; this.recul = 0; this.danse = 0;
  }

  faireTete(t) {
    const a = new Atelier();
    if (t.tete === 'croissant') {
      /* Croissant vu de face, pointes vers le bas, lunettes de soleil. */
      for (let i = 0; i < 9; i++) {
        const k = (i - 4) / 4, an = k * 1.75, r = 0.235 * (1 - Math.abs(k) ** 1.7 * 0.68);
        a.add(boule(r, 14), i % 2 ? '#e79a3c' : '#f3b557', { p: [Math.sin(an) * 0.3, 0.13 + Math.cos(an) * 0.24, 0], r: [0, 0, -an], e: [0.72, 1.12, 1.05], bas: '#b8651f', haut: '#ffd27a' });
      }
      a.add(boule(0.2, 16), '#f0ad4c', { p: [0, 0.2, -0.02], e: [1.05, 1.25, 0.95], bas: '#b8651f' });
      a.add(cyl(0.1, 0.12, 0.16, 12), '#c97a2c', { p: [0, -0.02, 0] });
      a.add(boite(0.17, 0.13, 0.05, 0.03), '#14172a', { p: [0.12, 0.33, 0.22], r: [0, 0.18, 0], haut: '#4a5fae' });
      a.add(boite(0.17, 0.13, 0.05, 0.03), '#14172a', { p: [-0.12, 0.33, 0.22], r: [0, -0.18, 0], haut: '#4a5fae' });
      a.add(boite(0.1, 0.03, 0.04, 0.01), '#14172a', { p: [0, 0.36, 0.245] });
      a.add(tore(0.07, 0.018, 10, 6, Math.PI), '#7a3a14', { p: [0, 0.2, 0.245], r: [0, 0, Math.PI] });
      a.add(cyl(0.12, 0.15, 0.09, 14), t.c1, { p: [0.05, 0.6, 0], r: [0, 0, -0.2] });
      a.add(cyl(0.21, 0.13, 0.06, 16), t.c1, { p: [0.09, 0.66, 0], r: [0, 0, -0.28] });
      a.add(boule(0.035, 8), t.c4, { p: [0.12, 0.71, 0] });
      return a;
    }
    if (t.tete === 'robot') {
      a.add(boite(0.56, 0.44, 0.44, 0.12, 5), t.c2, { p: [0, 0.27, 0] });
      a.add(boite(0.46, 0.24, 0.08, 0.06, 5), '#1a2136', { p: [0, 0.28, 0.21] });
      [-1, 1].forEach(s => {
        a.add(boule(0.062, 12), t.visiere, { p: [s * 0.11, 0.3, 0.245], e: [1, 1.25, 0.4], lum: 2.4 });
        a.add(cyl(0.09, 0.09, 0.08, 14), t.c4, { p: [s * 0.3, 0.27, 0], r: [0, 0, Math.PI / 2] });
      });
      a.add(boite(0.14, 0.022, 0.03, 0.01), t.visiere, { p: [0, 0.2, 0.25], lum: 1.6 });
      [-0.1, 0.1].forEach(x => a.add(boite(0.13, 0.02, 0.3, 0.01), '#2a3042', { p: [x, 0.492, 0] }));
      a.add(boite(0.11, 0.18, 0.24, 0.04), '#e8a75a', { p: [0.1, 0.52, 0], haut: '#ffd9a0' });
      return a;
    }
    a.add(boule(0.3, 26), t.c2, { p: [0, 0.27, 0], e: [1, 0.98, 1.02] });
    a.add(new THREE.SphereGeometry(0.29, 24, 14, Math.PI / 2 - 1.02, 2.04, 1.02, 1.02), t.visiere, { p: [0, 0.27, 0.03], e: [1, 1, 1.04], bas: '#0f2f6b', haut: t.visiere, lum: 0.35 });
    a.add(boite(0.1, 0.035, 0.02, 0.01), '#ffffff', { p: [0.12, 0.39, 0.285], r: [-0.45, 0.4, -0.35], lum: 1.2 });
    a.add(tore(0.262, 0.03, 26, 6), t.c1, { p: [0, 0.27, 0.1], r: [0.02, 0, 0], e: [1.02, 0.78, 1] });
    [-1, 1].forEach(s => a.add(cyl(0.085, 0.085, 0.07, 14), t.c1, { p: [s * 0.29, 0.27, 0], r: [0, 0, Math.PI / 2] }));
    if (t.tete === 'chat') [-1, 1].forEach(s => {
      a.add(cone(0.115, 0.23, 4), t.c1, { p: [s * 0.17, 0.59, 0], r: [0, Math.PI / 4, -s * 0.28], e: [1, 1, 0.7] });
      a.add(cone(0.06, 0.14, 4), t.c4, { p: [s * 0.165, 0.575, 0.045], r: [0, Math.PI / 4, -s * 0.28], e: [1, 1, 0.7], lum: 0.5 });
    });
    else {
      a.add(boite(0.09, 0.06, 0.44, 0.03), t.c1, { p: [0, 0.56, -0.02], r: [0.1, 0, 0] });
      a.add(cyl(0.014, 0.018, 0.24, 6), t.c3, { p: [0.29, 0.44, -0.04] });
      a.add(boule(0.042, 8), t.c4, { p: [0.29, 0.57, -0.04], lum: 1.8 });
    }
    return a;
  }

  /* s : vx (droite), vz (devant), sol, vr, tangage, arme, tourne, jet, plane, menu */
  maj(dt, s) {
    this.t += dt;
    const v = Math.hypot(s.vx, s.vz), marche = clamp(v / 8);
    this.poids = amorti(this.poids, s.sol ? marche : 0, 10, dt);
    this.plane = amorti(this.plane, s.plane ? 1 : 0, 9, dt);
    this.atterri = Math.max(0, this.atterri - dt * 4);
    this.recul = Math.max(0, this.recul - dt * 7);
    this.phase += dt * lerp(7, 12.5, clamp(v / 13)) * (v > 0.4 ? 1 : 0);
    const f = this.phase, p = this.poids, air = s.sol ? 0 : 1, souffle = Math.sin(this.t * 2.2) * 0.012;
    const accroupi = Math.sin(this.atterri * Math.PI) * 0.2;
    this.bassin.position.set(0, 0.97 + souffle - accroupi + Math.abs(Math.sin(f)) * 0.075 * p - 0.05 * p, 0);
    this.bassin.rotation.set(clamp(s.vz / 13, -1, 1) * 0.2 * (1 - this.plane) + this.plane * 0.55, Math.sin(f) * 0.12 * p, clamp(s.vx / 13, -1, 1) * 0.14);
    this.buste.position.y = 0.08;
    this.buste.rotation.set(-s.tangage * 0.35 - this.bassin.rotation.x * 0.6, -Math.sin(f) * 0.2 * p, 0);
    this.tete.rotation.set(-s.tangage * 0.4, s.menu ? Math.sin(this.t * 0.7) * 0.22 : 0, s.menu ? Math.sin(this.t * 0.9) * 0.05 : 0);

    /* Jambes : cycle de course suivant la direction du mouvement. */
    const dx = v > 0.1 ? s.vx / v : 0, dz = v > 0.1 ? s.vz / v : 1, pas = 0.44 * p * clamp(v / 9, 0.4, 1.15);
    this.jambes.forEach((j, i) => {
      const ph = f + i * Math.PI, av = Math.cos(ph) * pas, haut = Math.max(0, -Math.sin(ph)) * 0.36 * p;
      j.hanche.set(j.s * 0.135, this.bassin.position.y - 0.05, 0);
      j.cible.set(j.s * (0.15 + (1 - p) * 0.05) - dx * av, 0.12 + haut, dz * av + (1 - p) * (i ? 0.1 : -0.08));
      if (air) {
        const k = 1 - this.plane;
        j.cible.y = lerp(0.12, i ? 0.42 : 0.2, k); j.cible.z = lerp(-0.45 + Math.sin(this.t * 3 + i * 2) * 0.08, i ? 0.24 : -0.28, k);
      }
      j.poser(j.hanche, j.cible, _pole.set(j.s * 0.12, 0, 1));
      j.pied.position.copy(j.cible);
      j.pied.rotation.x = air ? 0.55 : clamp(-Math.sin(ph) * 0.9, -0.15, 0.9) * p;
    });

    /* Arme et mains. */
    const w = this.armes[s.arme], plane = this.plane > 0.5;
    this.armes.forEach((o, i) => { o.visible = i === s.arme && !plane; });
    this.porte.position.set(-0.2, 0.19 + Math.sin(f * 2) * 0.015 * p, 0.27 - this.recul * 0.07);
    this.porte.rotation.set(-s.tangage * 0.65 - this.recul * 0.06, s.menu ? 0.5 : 0, 0);
    if (s.menu) this.porte.position.set(-0.13, 0.13, 0.33);
    if (w.canons) w.canons.rotation.z += dt * (s.tourne || 0) * 34;
    const g = w.userData;
    this.porte.updateMatrix();
    this.bras.forEach(b => {
      if (plane) b.main.set(b.s * 0.42, 1.0, 0.18);
      else b.main.copy(b.s < 0 ? g.droite : g.gauche).applyMatrix4(this.porte.matrix);
      b.poser(b.epaule, b.main, _pole.set(b.s * 0.9, -1, -0.35));
    });
    this.flammes.forEach(o => { o.visible = s.jet > 0.05; o.scale.set(1, s.jet * rand(0.8, 1.25), 1); });
    this.planeur.visible = this.plane > 0.04;
    this.planeur.scale.setScalar(clamp(this.plane * 1.1));
    this.planeur.rotation.z = clamp(-s.vx / 16, -1, 1) * -0.35;
    if (this.extra) this.extra(this.t, s, v);
  }
  /* Rend la mémoire graphique quand on change de tenue. */
  jeter() { this.racine.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.mat.dispose(); }
  bouche(s) { const w = this.armes[this.actif || 0]; return w.localToWorld(s.copy(w.userData.bouche)); }
}
const _pole = v3();

/* Armes : la géométrie pointe vers +Z. userData donne la bouche du canon et les deux prises. */
function creerArme(i, M) {
  const g = new THREE.Group(), a = new Atelier();
  if (i === 0) {
    a.add(boite(0.21, 0.25, 0.5, 0.06, 5), '#2c3c78', { p: [0, 0.05, 0], haut: '#4a64b8' });
    a.add(boite(0.23, 0.1, 0.3, 0.04), '#ffd83d', { p: [0, 0.13, -0.02] });
    a.add(cyl(0.135, 0.135, 0.12, 16), '#e9eef5', { p: [0, 0.05, 0.29], r: [Math.PI / 2, 0, 0] });
    a.add(tore(0.13, 0.025, 18, 6), '#38e8ff', { p: [0, 0.05, 0.36], lum: 1.3 });
    a.add(cyl(0.15, 0.15, 0.2, 16), '#ff7a2f', { p: [0.19, -0.03, -0.02], r: [0, 0, Math.PI / 2] });
    a.add(cyl(0.08, 0.08, 0.215, 12), '#38e8ff', { p: [0.19, -0.03, -0.02], r: [0, 0, Math.PI / 2], lum: 1.6 });
    a.add(boite(0.07, 0.17, 0.09, 0.03), '#1d2850', { p: [0, -0.14, -0.13], r: [0.3, 0, 0] });
    a.add(boite(0.07, 0.15, 0.09, 0.03), '#1d2850', { p: [0, -0.13, 0.2] });
    a.add(boite(0.05, 0.06, 0.26, 0.02), '#e9eef5', { p: [0, 0.24, 0] });
    a.add(cyl(0.1, 0.07, 0.12, 14), '#e9eef5', { p: [0, 0.05, -0.29], r: [-Math.PI / 2, 0, 0] });
    g.add(a.maille(M));
    const c = new Atelier();
    for (let k = 0; k < 6; k++) {
      const t = (k / 6) * TAU, x = Math.cos(t) * 0.078, y = Math.sin(t) * 0.078;
      c.add(cyl(0.028, 0.028, 0.62, 8), '#c9d6e8', { p: [x, y, 0.3], r: [Math.PI / 2, 0, 0], bas: '#6f7fa8' });
      c.add(cyl(0.033, 0.033, 0.06, 8), '#38e8ff', { p: [x, y, 0.6], r: [Math.PI / 2, 0, 0], lum: 1.4 });
    }
    [0.12, 0.45].forEach(z => c.add(cyl(0.122, 0.122, 0.045, 16), '#3c50a0', { p: [0, 0, z], r: [Math.PI / 2, 0, 0] }));
    g.canons = c.maille(M);
    g.canons.position.set(0, 0.05, 0.34);
    g.add(g.canons);
    g.userData = { bouche: v3(0, 0.05, 1.02), droite: v3(0, -0.13, -0.13), gauche: v3(0.02, -0.15, 0.2) };
  } else if (i === 1) {
    a.add(boite(0.17, 0.2, 0.42, 0.05, 5), '#d8482f', { p: [0, 0.05, 0], haut: '#ff8a4a' });
    [-1, 1].forEach(s => {
      a.add(cyl(0.062, 0.062, 0.6, 12), '#5a6684', { p: [s * 0.062, 0.09, 0.46], r: [Math.PI / 2, 0, 0], haut: '#aab8d4' });
      a.add(tore(0.06, 0.024, 14, 6), '#ffe14d', { p: [s * 0.062, 0.09, 0.77], lum: 1.5 });
    });
    a.add(boite(0.19, 0.12, 0.24, 0.05, 5), '#fff1d8', { p: [0, 0, 0.45] });
    a.add(boite(0.1, 0.17, 0.32, 0.05, 5), '#8a4f30', { p: [0, -0.03, -0.32], r: [-0.18, 0, 0] });
    a.add(boite(0.07, 0.16, 0.09, 0.03), '#5a3324', { p: [0, -0.12, -0.12], r: [0.3, 0, 0] });
    a.add(boite(0.03, 0.07, 0.22, 0.01), '#ffe14d', { p: [0, 0.17, 0.02], lum: 0.8 });
    g.add(a.maille(M));
    g.userData = { bouche: v3(0, 0.09, 0.82), droite: v3(0, -0.12, -0.12), gauche: v3(0, -0.06, 0.45) };
  } else if (i === 3) {
    /* Sniper Aiguille : long canon fin, lunette et bobines lumineuses. */
    a.add(boite(0.14, 0.18, 0.5, 0.05, 5), '#1f9e8f', { p: [0, 0.05, 0], haut: '#4fe3c4', bas: '#0f5f5c' });
    a.add(boite(0.1, 0.17, 0.34, 0.05, 5), '#f2f6ff', { p: [0, 0, -0.4], r: [-0.12, 0, 0] });
    a.add(cyl(0.04, 0.05, 1.05, 12), '#e9eef5', { p: [0, 0.08, 0.74], r: [Math.PI / 2, 0, 0], bas: '#7f8fb8' });
    [0.42, 0.62, 0.82].forEach(z => a.add(tore(0.075, 0.02, 14, 6), '#ff4b7a', { p: [0, 0.08, z], lum: 1.9 }));
    a.add(cyl(0.065, 0.065, 0.12, 12), '#1f9e8f', { p: [0, 0.08, 1.24], r: [Math.PI / 2, 0, 0] });
    a.add(cyl(0.06, 0.06, 0.36, 14), '#24346e', { p: [0, 0.25, 0.02], r: [Math.PI / 2, 0, 0] });
    a.add(cyl(0.052, 0.052, 0.02, 14), '#ff4b7a', { p: [0, 0.25, 0.21], r: [Math.PI / 2, 0, 0], lum: 2 });
    a.add(boite(0.07, 0.16, 0.09, 0.03), '#14314a', { p: [0, -0.12, -0.12], r: [0.3, 0, 0] });
    a.add(boite(0.08, 0.09, 0.26, 0.03), '#14314a', { p: [0, -0.05, 0.36] });
    g.add(a.maille(M));
    g.userData = { bouche: v3(0, 0.08, 1.32), droite: v3(0, -0.12, -0.12), gauche: v3(0, -0.08, 0.36) };
  } else if (i === 4) {
    /* Trou noir de poche : une bille sombre tenue par trois griffes. */
    a.add(boite(0.24, 0.24, 0.46, 0.08, 5), '#33255f', { p: [0, 0.06, -0.05], haut: '#6a4fc0' });
    a.add(cyl(0.17, 0.13, 0.16, 16), '#ffd83d', { p: [0, 0.06, 0.24], r: [Math.PI / 2, 0, 0] });
    a.add(boule(0.13, 18), '#0a0618', { p: [0, 0.06, 0.52], bas: '#0a0618', haut: '#2a1650' });
    a.add(tore(0.19, 0.018, 24, 6), '#b06bff', { p: [0, 0.06, 0.52], r: [1.2, 0.3, 0], lum: 2.6 });
    for (let k = 0; k < 3; k++) { const t = k / 3 * TAU + Math.PI / 2; a.add(boite(0.05, 0.05, 0.42, 0.02), '#e9eef5', { p: [Math.cos(t) * 0.2, 0.06 + Math.sin(t) * 0.2, 0.46], r: [Math.sin(t) * 0.35, -Math.cos(t) * 0.35, 0] }); }
    [-0.2, -0.08].forEach(z => a.add(tore(0.16, 0.02, 18, 6), '#b06bff', { p: [0, 0.06, z], lum: 1.4 }));
    a.add(boite(0.08, 0.17, 0.09, 0.03), '#1d1440', { p: [0, -0.12, -0.14], r: [0.3, 0, 0] });
    a.add(boite(0.08, 0.14, 0.09, 0.03), '#1d1440', { p: [0, -0.12, 0.2] });
    g.add(a.maille(M));
    g.userData = { bouche: v3(0, 0.06, 0.72), droite: v3(0, -0.13, -0.14), gauche: v3(0, -0.14, 0.2) };
  } else {
    a.add(tourne([[0.13, -0.45], [0.17, -0.4], [0.14, -0.2], [0.14, 0.3], [0.2, 0.42], [0.22, 0.62], [0.17, 0.62], [0.15, 0.3], [0, 0.2]], 18), '#8a4fe0', { p: [0, 0.1, 0.1], r: [Math.PI / 2, 0, 0], haut: '#c08aff', bas: '#56309c' });
    a.add(boule(0.15, 14), '#ff6ae8', { p: [0, 0.1, 0.5], lum: 2.2 });
    [-0.1, 0.1, 0.3].forEach(z => a.add(tore(0.155, 0.022, 18, 6), '#ffd83d', { p: [0, 0.1, z] }));
    a.add(boite(0.08, 0.17, 0.09, 0.03), '#3c2470', { p: [0, -0.11, -0.12], r: [0.3, 0, 0] });
    a.add(boite(0.08, 0.15, 0.09, 0.03), '#3c2470', { p: [0, -0.1, 0.26] });
    a.add(boite(0.05, 0.12, 0.13, 0.02), '#ffffff', { p: [-0.12, 0.27, 0.05] });
    g.add(a.maille(M));
    g.userData = { bouche: v3(0, 0.1, 0.78), droite: v3(0, -0.12, -0.12), gauche: v3(0, -0.12, 0.26) };
  }
  return g;
}

/* Flamme : cône additif, base à l'origine, pointe vers +Y. */
function creerFlamme(r, l, c) {
  const g = new THREE.Group();
  [[1, 1, c, 1.1], [0.5, 0.55, '#e8f8ff', 1.1]].forEach(([k, kl, col, f]) => {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r * k, l * kl, 14, 1, true).translate(0, (l * kl) / 2, 0), matLueur(col, f));
    m.renderOrder = 4;
    g.add(m);
  });
  return g;
}
function creerPlaneur(t, M) {
  const a = new Atelier();
  const s = new THREE.Shape();
  s.moveTo(0, 1.25); s.quadraticCurveTo(1.3, 0.75, 2.5, -0.75); s.quadraticCurveTo(1.7, -0.35, 1.15, -0.75); s.quadraticCurveTo(0.6, -0.35, 0, -0.85);
  s.quadraticCurveTo(-0.6, -0.35, -1.15, -0.75); s.quadraticCurveTo(-1.7, -0.35, -2.5, -0.75); s.quadraticCurveTo(-1.3, 0.75, 0, 1.25);
  a.add(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.05, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 10 }), t.c1, { r: [Math.PI / 2, 0, 0], bas: t.c1, haut: t.c1 });
  a.add(boite(0.24, 0.12, 2, 0.05), t.c4, { p: [0, 0.02, 0.2] });
  [-1, 1].forEach(k => {
    a.add(boite(1.6, 0.1, 0.16, 0.04), t.c2, { p: [k * 1.1, 0.03, 0.12], r: [0, k * 0.52, 0] });
    a.add(cyl(0.022, 0.022, 0.8, 6), t.c3, { p: [k * 0.42, -0.4, 0.05] });
  });
  a.add(cyl(0.03, 0.03, 1, 8), t.c2, { p: [0, -0.8, 0.05], r: [0, 0, Math.PI / 2] });
  const m = a.maille(M);
  m.position.set(0, 2.95, 0.55);
  m.rotation.x = 0.12;
  m.visible = false;
  return m;
}

/* ---------- Navette ---------- */
function creerNavette() {
  const g = new THREE.Group(), M = matCartoon({ rugueux: 0.32, force: 0.9 }), a = new Atelier(), X = [Math.PI / 2, 0, 0];
  g.mat = M;
  a.add(tourne([[0, -3.3], [0.75, -3.25], [1.05, -2.9], [1.3, -1.4], [1.32, 0.2], [1.12, 1.7], [0.72, 3], [0.3, 3.85], [0, 4.05]], 26), '#ffffff', { r: X, e: [1.12, 1, 0.86], bas: '#b7c8e6', haut: '#ffffff' });
  a.add(tourne([[0.74, 2.95], [0.32, 3.83], [0, 4.1]], 26), '#ff5a36', { r: X, e: [1.16, 1.005, 0.9] });
  a.add(tore(1.3, 0.09, 30, 6), '#ff5a36', { p: [0, 0, -1.3], e: [1.12, 0.87, 1] });
  a.add(tore(1.28, 0.07, 30, 6), '#ffd83d', { p: [0, 0, -1.62], e: [1.12, 0.87, 1] });
  a.add(boite(1.5, 0.5, 4.6, 0.2, 5), '#2c4a9c', { p: [0, -0.85, -0.5] });
  /* Ailes. */
  const s = new THREE.Shape([new V2(0, 1.6), new V2(3.1, -1.2), new V2(3.5, -2.5), new V2(2.7, -2.35), new V2(0, -2)]);
  const ex = { depth: 0.16, bevelSize: 0.09, bevelThickness: 0.08, bevelSegments: 3 };
  [-1, 1].forEach(k => {
    a.add(new THREE.ExtrudeGeometry(s, ex), '#2f6fe0', { r: [Math.PI / 2, 0, 0], p: [0.9, -0.15, -0.3], m: new Mat4().makeScale(k, 1, 1).multiply(new Mat4().makeRotationZ(-0.1)), haut: '#5fa0ff', bas: '#2450b0' });
    a.add(boite(0.5, 0.12, 2.1, 0.05), '#ffd83d', { p: [k * 2.7, -0.42, -1.7], r: [0, k * 0.62, -k * 0.1] });
    a.add(tourne([[0.3, -1.6], [0.5, -1.5], [0.58, -0.4], [0.5, 0.9], [0.24, 1.35], [0, 1.4]], 18), '#f2f6ff', { r: X, p: [k * 1.75, -0.18, -1.9], bas: '#9fb2d8' });
    a.add(tore(0.47, 0.1, 18, 8), '#ff5a36', { p: [k * 1.75, -0.18, -3.35] });
    a.add(new THREE.CircleGeometry(0.42, 18), '#59d8ff', { p: [k * 1.75, -0.18, -3.42], r: [0, Math.PI, 0], lum: 3 });
    a.add(cyl(0.1, 0.13, 1.7, 10), '#2a3560', { p: [k * 3.15, -0.5, -1.35], r: X });
    a.add(cyl(0.12, 0.12, 0.16, 10), '#ff8a2a', { p: [k * 3.15, -0.5, -0.5], r: X, lum: 1.8 });
    a.add(new THREE.ExtrudeGeometry(new THREE.Shape([new V2(0, 0), new V2(1.5, 0), new V2(0.35, 1.7), new V2(-0.35, 1.75)]), { ...ex, depth: 0.1 }), '#ff5a36', { r: [0, -Math.PI / 2, 0], p: [k * 0.75, 0.75, -2.1], haut: '#ff9058' });
  });
  a.add(cyl(0.55, 0.62, 0.35, 18), '#39445f', { p: [0, 0, -3.35], r: X });
  a.add(new THREE.CircleGeometry(0.5, 18), '#59d8ff', { p: [0, 0, -3.54], r: [0, Math.PI, 0], lum: 3 });
  a.add(tore(0.92, 0.1, 26, 8), '#39445f', { p: [0, 0.72, 1.05], r: [Math.PI / 2 + 0.05, 0, 0], e: [0.92, 1.45, 1] });
  const coque = a.maille(M);
  g.add(coque);
  const bulle = new THREE.Mesh(boule(0.92, 24), new THREE.MeshStandardMaterial({ color: '#4fc8ff', roughness: 0.08, transparent: true, opacity: 0.62, emissive: '#1a63b8', emissiveIntensity: 0.4 }));
  bulle.scale.set(0.9, 0.78, 1.42); bulle.position.set(0, 0.72, 1.05); bulle.castShadow = true;
  g.add(bulle);
  /* Patins d'atterrissage. */
  const p = new Atelier();
  [[0, 2], [1.35, -1.6], [-1.35, -1.6]].forEach(([x, z]) => {
    p.add(cyl(0.09, 0.09, 1, 8), '#39445f', { p: [x, -1.35, z] });
    p.add(boite(0.55, 0.13, 0.9, 0.06), '#ffd83d', { p: [x, -1.85, z] });
  });
  g.patins = p.maille(M);
  g.add(g.patins);
  g.flammes = [[1.75, -0.18, -3.4, 0.4], [-1.75, -0.18, -3.4, 0.4], [0, 0, -3.5, 0.45]].map(([x, y, z, r]) => {
    const f = creerFlamme(r, 3.4, '#59b8ff');
    f.position.set(x, y, z); f.rotation.x = -Math.PI / 2;
    g.add(f);
    return f;
  });
  g.bouches = [v3(3.15, -0.5, -0.3), v3(-3.15, -0.5, -0.3)];
  g.hauteur = 1.92;
  return g;
}

/* ---------- Ennemis : la bande des Grignoteurs ---------- */
const ESPECES = {
  grunt: { nom: 'Grignoteur', pv: 60, r: 0.85, yc: 1.15, vit: 5, deg: 9, prime: 3 },
  kamikaze: { nom: 'Boule de nerfs', pv: 38, r: 0.75, yc: 0.75, vit: 10.5, deg: 32, prime: 3 },
  drone: { nom: 'Moustik', pv: 45, r: 0.85, yc: 0, vit: 8, deg: 7, prime: 4 },
  costaud: { nom: 'Gros Mandibule', pv: 340, r: 1.6, yc: 1.9, vit: 3, deg: 15, prime: 14 },
  tireur: { nom: 'Œil Rouge', pv: 70, r: 0.8, yc: 1.5, vit: 4, deg: 27, prime: 6 },
  bouclier: { nom: 'Casse-tête', pv: 130, r: 0.95, yc: 1.2, vit: 4.6, deg: 9, prime: 7 },
  soucoupe: { nom: 'Soucoupe', pv: 130, r: 2.7, yc: 0, vit: 58, deg: 9, prime: 10 },
};
function creerEnnemi(type, elite) {
  const g = new THREE.Group(), M = matCartoon({ rugueux: 0.45, force: 0.8, lisere: '#d99bff' });
  const c = elite ? '#ff7a1f' : '#7a2cf0', cb = elite ? '#b8431a' : '#3f1590', ch = elite ? '#ffb43a' : '#a35aff', m = '#2c2458', l = elite ? '#3affd8' : '#9dff2a';
  g.mat = M; g.couleur = c;
  const a = new Atelier(), ajoute = (f, x = 0, y = 0, z = 0) => { const q = new Atelier(); f(q); const o = q.maille(M); o.position.set(x, y, z); g.add(o); return o; };
  if (type === 'grunt') {
    a.add(boule(0.72, 22), c, { p: [0, 1.2, 0], e: [1, 1.12, 0.95], bas: cb, haut: ch });
    a.add(new THREE.SphereGeometry(0.76, 22, 8, 0, TAU, 0, 1.05), m, { p: [0, 1.28, 0], e: [1, 1.1, 0.98], haut: '#6a5fa8' });
    a.add(boule(0.36, 18), '#ffffff', { p: [0, 1.38, 0.5], e: [1, 1, 0.62], lum: 0.25 });
    a.add(boule(0.2, 14), l, { p: [0, 1.38, 0.68], e: [1, 1, 0.5], lum: 2.2 });
    a.add(boule(0.09, 10), '#1a1030', { p: [0, 1.38, 0.78], e: [1, 1.4, 0.4] });
    a.add(boite(0.7, 0.2, 0.2, 0.08), '#2a1240', { p: [0, 0.88, 0.58] });
    for (let i = 0; i < 5; i++) a.add(cone(0.06, 0.15, 5), '#ffffff', { p: [-0.26 + i * 0.13, 0.93, 0.68], r: [Math.PI, 0, 0] });
    a.add(cyl(0.025, 0.03, 0.45, 6), m, { p: [0.25, 2.2, 0], r: [0, 0, -0.25] });
    a.add(boule(0.1, 10), l, { p: [0.31, 2.44, 0], lum: 2 });
    a.add(boule(0.2, 12), m, { p: [0.72, 1.12, 0.05] });
    a.add(capsule(0.12, 0.25), c, { p: [0.86, 0.92, 0.2], r: [0.9, 0, 0] });
    g.add(a.maille(M));
    g.bras = ajoute(q => {
      q.add(boule(0.22, 12), m);
      q.add(cyl(0.17, 0.2, 0.7, 12), m, { p: [0, 0, 0.42], r: [Math.PI / 2, 0, 0], haut: '#7a6fc0' });
      q.add(tore(0.17, 0.05, 14, 6), l, { p: [0, 0, 0.78], lum: 2 });
      q.add(boite(0.12, 0.14, 0.4, 0.04), c, { p: [0, 0.2, 0.35] });
    }, -0.75, 1.15, 0.05);
    g.jambes = [0.32, -0.32].map(x => ajoute(q => { q.add(capsule(0.13, 0.25), m, { p: [0, -0.2, 0] }); q.add(boite(0.34, 0.2, 0.5, 0.09, 5), c, { p: [0, -0.47, 0.08], bas: cb }); }, x, 0.58, 0));
    g.bouche = v3(-0.75, 1.15, 0.95);
  } else if (type === 'kamikaze') {
    const q = new Atelier();
    q.add(boule(0.6, 18), elite ? c : '#ff4a5f', { bas: '#a01a4a', haut: '#ff8a6a' });
    const pts = new THREE.IcosahedronGeometry(1, 0).attributes.position, vus = [];
    for (let i = 0; i < pts.count; i++) {
      const p = v3().fromBufferAttribute(pts, i);
      if (vus.some(o => o.distanceTo(p) < 0.1)) continue;
      vus.push(p);
      q.add(cone(0.15, 0.42, 7), m, { p: [0, 0, 0], m: new Mat4().compose(p.clone().multiplyScalar(0.72), new Quat().setFromUnitVectors(_Y, p), v3(1, 1, 1)), haut: '#a99fe8' });
    }
    [-1, 1].forEach(s => { q.add(boule(0.17, 12), '#ffffff', { p: [s * 0.2, 0.14, 0.5], lum: 0.3 }); q.add(boule(0.08, 8), '#1a1030', { p: [s * 0.18, 0.12, 0.64] }); });
    q.add(boite(0.3, 0.09, 0.1, 0.03), l, { p: [0, -0.16, 0.57], lum: 2 });
    g.roule = q.maille(M);
    g.roule.position.y = 0.75;
    g.add(g.roule);
  } else if (type === 'drone') {
    a.add(boule(0.55, 18), c, { e: [1, 0.8, 1.25], bas: cb, haut: ch });
    a.add(boule(0.3, 14), l, { p: [0, 0.03, 0.55], lum: 1.8 });
    a.add(boule(0.12, 10), '#1a1030', { p: [0, 0.03, 0.82] });
    a.add(cone(0.12, 0.7, 8), '#ffffff', { p: [0, -0.2, 0.85], r: [1.9, 0, 0] });
    a.add(cone(0.3, 0.7, 10), m, { p: [0, 0, -0.75], r: [-Math.PI / 2, 0, 0] });
    a.add(boite(0.1, 0.4, 0.3, 0.03), m, { p: [0, 0.4, -0.4] });
    [-1, 1].forEach(s => { a.add(tore(0.42, 0.07, 18, 6), m, { p: [s * 0.95, 0.12, 0], r: [Math.PI / 2, 0, 0], haut: '#8a7fd0' }); a.add(boite(0.4, 0.1, 0.16, 0.03), m, { p: [s * 0.55, 0.05, 0] }); });
    g.add(a.maille(M));
    g.rotors = [-1, 1].map(s => ajoute(q => { q.add(boite(0.78, 0.03, 0.1, 0.01), l, { lum: 0.8 }); q.add(boite(0.1, 0.03, 0.78, 0.01), l, { lum: 0.8 }); }, s * 0.95, 0.12, 0));
    g.bouche = v3(0, -0.3, 1.2);
  } else if (type === 'costaud') {
    a.add(boite(2.1, 1.7, 1.3, 0.45, 5), c, { p: [0, 2.2, 0], bas: cb, haut: ch });
    a.add(boite(1.5, 0.7, 0.4, 0.14, 5), m, { p: [0, 2.3, 0.6], haut: '#6a5fa8' });
    a.add(boule(0.34, 16), l, { p: [0, 2.32, 0.78], e: [1.5, 0.8, 0.5], lum: 2.4 });
    a.add(boite(1.3, 0.34, 0.3, 0.1), '#2a1240', { p: [0, 1.65, 0.62] });
    for (let i = 0; i < 6; i++) a.add(cone(0.09, 0.26, 5), '#ffffff', { p: [-0.5 + i * 0.2, 1.72, 0.76], r: [i % 2 ? Math.PI : 0, 0, 0] });
    [-1, 1].forEach(s => { a.add(boule(0.55, 16), m, { p: [s * 1.25, 2.6, 0], haut: '#7a6fc0' }); a.add(cone(0.16, 0.6, 8), '#ffffff', { p: [s * 1.3, 3.2, 0], r: [0, 0, -s * 0.3] }); });
    a.add(cyl(0.2, 0.2, 0.7, 10), m, { p: [0.4, 3.2, -0.3] }); a.add(boule(0.2, 10), l, { p: [0.4, 3.6, -0.3], lum: 1.6 });
    g.add(a.maille(M));
    g.brasDeux = [1, -1].map(s => ajoute(q => {
      q.add(capsule(0.28, 0.5), c, { p: [0, -0.45, 0.05], bas: cb });
      q.add(cyl(0.44, 0.36, 1.1, 14), m, { p: [0, -1, 0.35], r: [Math.PI / 2 - 0.2, 0, 0], haut: '#7a6fc0' });
      q.add(tore(0.36, 0.1, 18, 8), l, { p: [0, -0.9, 0.92], lum: 1.8 });
    }, s * 1.35, 2.5, 0));
    g.jambes = [0.55, -0.55].map(x => ajoute(q => { q.add(capsule(0.3, 0.3), m, { p: [0, -0.35, 0] }); q.add(boite(0.75, 0.4, 0.95, 0.16, 5), c, { p: [0, -0.95, 0.1], bas: cb }); }, x, 1.2, 0));
    g.bouche = v3(1.35, 1.7, 1.2);
  } else if (type === 'tireur') {
    const o = '#ff3b55';
    a.add(tourne([[0.2, 0.75], [0.52, 0.8], [0.44, 1.5], [0.36, 2.1], [0.2, 2.5], [0, 2.62]], 18), c, { bas: cb, haut: ch });
    a.add(tourne([[0.6, 1.2], [0.5, 1.62], [0.42, 2.12], [0.28, 2.6], [0, 3]], 16), m, { p: [0, 0, -0.05], haut: '#6a5fa8' });
    a.add(boule(0.3, 18), '#160c2a', { p: [0, 2.02, 0.22] });
    a.add(boule(0.15, 14), o, { p: [0, 2.02, 0.46], e: [1, 1, 0.6], lum: 3 });
    a.add(boite(0.2, 0.5, 0.24, 0.06), m, { p: [0.05, 1.5, -0.45] });
    g.add(a.maille(M));
    g.bras = ajoute(q => {
      q.add(boite(0.16, 0.24, 0.8, 0.05), m, { p: [0, 0, 0.2], haut: '#8a7fd0' });
      q.add(cyl(0.05, 0.06, 1.5, 10), '#c9d0e8', { p: [0, 0.03, 1.2], r: [Math.PI / 2, 0, 0] });
      [0.8, 1.2, 1.6].forEach(z => q.add(tore(0.09, 0.025, 12, 6), o, { p: [0, 0.03, z], lum: 2 }));
      q.add(cyl(0.07, 0.07, 0.4, 10), '#160c2a', { p: [0, 0.22, 0.2], r: [Math.PI / 2, 0, 0] });
    }, -0.48, 1.62, 0.1);
    g.jambes = [0.24, -0.24].map(x => ajoute(q => { q.add(capsule(0.11, 0.35), m, { p: [0, -0.15, 0] }); q.add(boite(0.28, 0.16, 0.46, 0.07, 5), c, { p: [0, -0.48, 0.08], bas: cb }); }, x, 0.58, 0));
    g.bouche = v3(-0.48, 1.65, 2);
  } else if (type === 'bouclier') {
    a.add(boite(1.35, 1.25, 1.05, 0.42, 5), c, { p: [0, 1.25, 0], bas: cb, haut: ch });
    a.add(new THREE.SphereGeometry(0.62, 20, 10, 0, TAU, 0, 1.5), '#ffd83d', { p: [0, 1.7, 0], e: [1.1, 0.75, 1], haut: '#fff0a0', bas: '#d89a1a' });
    a.add(cone(0.12, 0.5, 8), '#ffffff', { p: [0, 2.3, 0] });
    [-1, 1].forEach(s => { a.add(boule(0.17, 12), '#ffffff', { p: [s * 0.24, 1.42, 0.5], e: [1, 1, 0.6], lum: 0.25 }); a.add(boule(0.085, 10), '#1a1030', { p: [s * 0.22, 1.4, 0.6] }); });
    a.add(capsule(0.15, 0.3), c, { p: [0.72, 1.1, 0.35], r: [1.1, 0, 0] });
    g.add(a.maille(M));
    g.bras = ajoute(q => { q.add(boule(0.2, 12), m); q.add(cyl(0.13, 0.16, 0.7, 12), m, { p: [0, 0, 0.42], r: [Math.PI / 2, 0, 0], haut: '#7a6fc0' }); q.add(tore(0.13, 0.045, 14, 6), l, { p: [0, 0, 0.78], lum: 2 }); }, -0.82, 1.25, 0.05);
    g.pavois = ajoute(q => {
      q.add(new THREE.CylinderGeometry(1.5, 1.5, 2.1, 14, 1, true, -0.62, 1.24), '#38a6ff', { p: [0, 0, -1.5], bas: '#1f5fd0', haut: '#8fdcff' });
      q.add(new THREE.CylinderGeometry(1.42, 1.42, 2.1, 14, 1, true, -0.62, 1.24).scale(-1, 1, 1), '#24346e', { p: [0, 0, -1.5] });
      [-1.02, 1.02].forEach(y => q.add(new THREE.TorusGeometry(1.48, 0.09, 8, 14, 1.24).rotateX(Math.PI / 2).rotateY(-Math.PI / 2 + 0.62), '#ffd83d', { p: [0, y, -1.5] }));
      q.add(boule(0.3, 14), '#ffd83d', { p: [0, 0, 0], e: [1, 1, 0.5] }); q.add(boule(0.14, 10), '#ff4b5c', { p: [0, 0, 0.16], lum: 2.2 });
    }, 0.12, 1.18, 1.15);
    g.jambes = [0.34, -0.34].map(x => ajoute(q => { q.add(capsule(0.16, 0.2), m, { p: [0, -0.2, 0] }); q.add(boite(0.4, 0.22, 0.56, 0.1, 5), c, { p: [0, -0.47, 0.08], bas: cb }); }, x, 0.58, 0));
    g.bouche = v3(-0.82, 1.25, 0.95);
  } else {
    a.add(tourne([[0, -0.75], [1.2, -0.6], [2.7, -0.05], [2.75, 0.1], [1.4, 0.5], [0, 0.6]], 30), c, { bas: cb, haut: ch });
    a.add(tore(2.6, 0.16, 34, 8), m, { r: [Math.PI / 2, 0, 0], haut: '#8a7fd0' });
    for (let i = 0; i < 10; i++) a.add(boule(0.16, 8), l, { p: [Math.cos(i / 10 * TAU) * 2.1, 0.32, Math.sin(i / 10 * TAU) * 2.1], lum: 2.4 });
    a.add(new THREE.SphereGeometry(1.05, 20, 10, 0, TAU, 0, Math.PI / 2), '#a8f0ff', { p: [0, 0.45, 0], lum: 0.4, bas: '#4a8fd0' });
    a.add(boule(0.42, 12), '#8fee5a', { p: [0, 0.9, 0.55], lum: 0.3 });
    a.add(boule(0.5, 14), l, { p: [0, -0.7, 0], e: [1, 0.5, 1], lum: 2.6 });
    g.add(a.maille(M));
    g.bouche = v3(0, -0.4, 2.6);
  }
  return g;
}

function creerForeuse() {
  const g = new THREE.Group(), M = matCartoon({ rugueux: 0.45, lisere: '#d99bff' }), a = new Atelier(), m = '#3c3268', c = '#8a45e6';
  g.mat = M;
  for (let i = 0; i < 3; i++) {
    const t = (i / 3) * TAU, m4 = new Mat4().makeRotationY(t);
    a.add(boite(0.55, 6.6, 0.7, 0.14), m, { p: [0, 3, 2.35], r: [-0.42, 0, 0], m: m4, haut: '#7a6fc0' });
    a.add(boite(1.5, 0.6, 1.7, 0.22, 5), c, { p: [0, 0.25, 3.7], m: m4, bas: '#4f2596' });
    a.add(boite(0.24, 2.2, 0.2, 0.06), '#ff3fae', { p: [0, 3.2, 2.72], r: [-0.42, 0, 0], m: m4, lum: 1.6 });
  }
  a.add(cyl(1.6, 1.9, 1.5, 18), c, { p: [0, 6, 0], bas: '#4f2596', haut: '#c08aff' });
  a.add(tore(1.85, 0.24, 26, 8), m, { p: [0, 5.4, 0], r: [Math.PI / 2, 0, 0], haut: '#8a7fd0' });
  a.add(cyl(1.1, 1.6, 0.8, 18), m, { p: [0, 7.1, 0] });
  a.add(cyl(0.16, 0.22, 1.6, 8), m, { p: [0, 8.1, 0] });
  a.add(boule(0.34, 12), '#ff3fae', { p: [0, 9, 0], lum: 2.6 });
  a.add(tore(2.6, 0.34, 26, 8), '#1c1330', { p: [0, 0.12, 0], r: [Math.PI / 2, 0, 0] });
  a.add(new THREE.CircleGeometry(2.5, 26), '#ff3fae', { p: [0, 0.14, 0], r: [-Math.PI / 2, 0, 0], lum: 0.5 });
  g.add(a.maille(M));
  const n = new Atelier();
  n.add(boule(1.05, 20), '#ff2fa0', { p: [0, 4.1, 0], lum: 1, haut: '#ff7ad0' });
  g.noyau = n.maille(M, false);
  g.add(g.noyau);
  const f = new Atelier();
  f.add(cone(1.05, 3.4, 14), '#cfd6ea', { p: [0, 1.4, 0], r: [Math.PI, 0, 0], bas: '#6a6f9c' });
  for (let i = 0; i < 16; i++) { const k = i / 16, t = k * TAU * 2.4; f.add(boite(0.34, 0.17, 0.42, 0.05), '#ffd83d', { p: [Math.cos(t) * (0.12 + k * 0.92), 0.1 + k * 2.8, Math.sin(t) * (0.12 + k * 0.92)], r: [0, -t, 0] }); }
  g.foret = f.maille(M);
  g.add(g.foret);
  const h = 95, r = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, h, 14, 1, true).translate(0, h / 2 + 8, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: U.temps },
    vertexShader: 'varying float vY; void main(){ vY=(position.y-8.)/95.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float vY; uniform float uT; void main(){ float a=(1.-vY)*(.5+.5*smoothstep(.3,.7,fract(vY*9.-uT*.8))); gl_FragColor=vec4(vec3(1.1,.14,.62)*a,1.); }',
  }));
  r.renderOrder = 3; r.frustumCulled = false;
  g.rayon = r;
  g.add(r);
  return g;
}

function creerBoss() {
  const g = new THREE.Group(), M = matCartoon({ rugueux: 0.42, force: 0.9, lisere: '#d99bff' }), P = '#ff7a2f', PB = '#a8301f', PH = '#ffc04a', R = 5;
  g.mat = M;
  const demi = haut => {
    const a = new Atelier(), s = haut ? 1 : -1;
    a.add(new THREE.SphereGeometry(R, 40, 16, 0, TAU, haut ? 0 : Math.PI / 2, Math.PI / 2), P, haut ? { bas: '#ff6a2a', haut: PH } : { bas: PB, haut: '#e85426' });
    a.add(tore(R - 0.15, 0.42, 46, 10), '#7a1f3f', { r: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 17; i++) {
      const t = (i / 16) * Math.PI * 1.15 - Math.PI * 0.075;
      a.add(cone(0.44, i % 2 ? 1.25 : 0.85, 8), '#fff8e8', { p: [Math.cos(t) * (R - 0.25), -s * 0.55, Math.sin(t) * (R - 0.25)], r: [haut ? Math.PI : 0, 0, 0] });
    }
    if (haut) {
      [[0, 2.6, 3.75, 1.25], [2.15, 2.75, 3.1, 0.72], [-2.15, 2.75, 3.1, 0.72]].forEach(([x, y, z, r]) => {
        a.add(boule(r, 22), '#ffffff', { p: [x, y, z], lum: 0.3 });
        const d = v3(x, y * 0.7, z + 2).normalize();
        a.add(boule(r * 0.56, 16), '#5affe0', { p: [x + d.x * r * 0.62, y + d.y * r * 0.4, z + d.z * r * 0.66], lum: 1.8 });
        a.add(boule(r * 0.27, 12), '#1a1030', { p: [x + d.x * r * 1.02, y + d.y * r * 0.62, z + d.z * r * 1.05] });
      });
      a.add(boite(2.8, 0.5, 0.7, 0.2), PB, { p: [1.5, 4.0, 3.6], r: [0.3, 0, 0.36] });
      a.add(boite(2.8, 0.5, 0.7, 0.2), PB, { p: [-1.5, 4.0, 3.6], r: [0.3, 0, -0.36] });
      a.add(cyl(2.1, 1.8, 1, 18), '#ffd23d', { p: [0, 5.1, 0], bas: '#c9851f' });
      for (let i = 0; i < 7; i++) { const t = i / 7 * TAU; a.add(cone(0.55, 1.7, 6), '#ffd23d', { p: [Math.cos(t) * 1.75, 6.1, Math.sin(t) * 1.75], bas: '#d9942a' }); a.add(boule(0.24, 8), i % 2 ? '#ff3fae' : '#5affe0', { p: [Math.cos(t) * 1.75, 7, Math.sin(t) * 1.75], lum: 1.2 }); }
      [[3.6, 2.4, -1.6], [-3.6, 2.4, -1.6], [2.6, 3.2, -2.9], [-2.6, 3.2, -2.9]].forEach(p => a.add(cone(0.6, 1.9, 8), '#7a1f3f', { m: new Mat4().compose(v3(...p), new Quat().setFromUnitVectors(_Y, v3(...p).normalize()), v3(1, 1, 1)) }));
    }
    const o = a.maille(M);
    o.position.y = s * 0.25;
    g.add(o);
    return o;
  };
  g.haut = demi(true); g.bas = demi(false);
  const n = new Atelier();
  n.add(bosse(3.9, 3, 0.1, 4), '#ff2fa0', { lum: 0.75, haut: '#ff7ad0' });
  g.noyau = n.maille(M, false);
  g.add(g.noyau);
  g.mains = [1, -1].map(s => {
    const a = new Atelier();
    a.add(boite(2.4, 2, 1.1, 0.45, 5), '#ffd23d', { bas: '#c9851f' });
    [-0.8, 0, 0.8].forEach(x => a.add(boite(0.7, 1.5, 0.75, 0.3, 5), P, { p: [x, 1.4, 0.15], r: [0.25, 0, 0], bas: PB }));
    a.add(boite(0.7, 1.3, 0.75, 0.3, 5), P, { p: [-s * 1.45, 0.3, 0.3], r: [0, 0, s * 0.8], bas: PB });
    a.add(cyl(0.7, 0.9, 0.7, 14), '#7a1f3f', { p: [0, -1.2, 0] });
    a.add(boule(0.4, 12), '#5affe0', { p: [0, 0.1, 0.55], e: [1, 1, 0.4], lum: 2 });
    const o = a.maille(M);
    o.position.set(s * 8, -1, 2);
    g.add(o);
    return o;
  });
  g.R = R;
  return g;
}

function creerCoffre() {
  const g = new THREE.Group(), a = new Atelier(), M = MAT.brillant;
  a.add(boite(1.6, 0.75, 1, 0.1), '#2f6fe0', { p: [0, 0.4, 0], haut: '#5fa0ff' });
  [-0.62, 0.62].forEach(x => a.add(boite(0.2, 0.82, 1.08, 0.05), '#ffd23d', { p: [x, 0.4, 0] }));
  a.add(boite(1.5, 0.05, 0.9, 0.02), '#fff3a8', { p: [0, 0.76, 0], lum: 2.4 });
  g.add(a.maille(M));
  const c = new Atelier();
  c.add(cyl(0.5, 0.5, 1.6, 18), '#2f6fe0', { p: [0, 0, 0.5], r: [0, 0, Math.PI / 2], e: [1, 1, 1], haut: '#5fa0ff' });
  [-0.62, 0.62].forEach(x => c.add(cyl(0.54, 0.54, 0.2, 18), '#ffd23d', { p: [x, 0, 0.5], r: [0, 0, Math.PI / 2] }));
  c.add(boite(0.34, 0.42, 0.16, 0.05), '#ffd23d', { p: [0, -0.02, 1.04] });
  c.add(boule(0.09, 8), '#5affe0', { p: [0, 0, 1.13], lum: 2 });
  g.couvercle = c.maille(M);
  g.couvercle.position.set(0, 0.78, -0.5);
  g.add(g.couvercle);
  const h = new THREE.Mesh(new THREE.ConeGeometry(1.5, 5, 20, 1, true).rotateX(Math.PI).translate(0, 3, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying float vY; void main(){ vY=clamp((position.y-.5)/5.,0.,1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying float vY; void main(){ gl_FragColor=vec4(vec3(1.,.75,.2)*pow(1.-vY,2.)*.55,1.); }',
  }));
  h.renderOrder = 3;
  g.halo = h;
  g.add(h);
  return g;
}
const BUTINS = {
  cristal: () => { const a = new Atelier(); a.add(new THREE.OctahedronGeometry(0.3), '#38c8ff', { e: [0.8, 1.35, 0.8], lum: 0.9, haut: '#b8f4ff', bas: '#1f7fe0' }); const g = a.fin(); g.computeVertexNormals(); return g; },
  coeur: () => { const a = new Atelier(); a.add(boite(0.5, 0.17, 0.17, 0.05), '#ffffff'); a.add(boite(0.17, 0.5, 0.17, 0.05), '#ffffff'); a.add(boite(0.66, 0.66, 0.14, 0.12, 5), '#ff4a6a', { lum: 0.5 }); return a.fin(); },
  bouclier: () => { const a = new Atelier(); a.add(boule(0.3, 14), '#38a6ff', { lum: 0.8, haut: '#a8e4ff' }); a.add(cyl(0.12, 0.14, 0.2, 10), '#ffffff', { p: [0, 0.34, 0] }); a.add(cyl(0.16, 0.16, 0.08, 10), '#ffd23d', { p: [0, 0.46, 0] }); return a.fin(); },
};
function creerMur() {
  const g = new THREE.Group(), a = new Atelier();
  [-2.1, 2.1].forEach(x => { a.add(boite(0.3, 3.2, 0.3, 0.08), '#e9eef5', { p: [x, 1.6, 0] }); a.add(boite(0.14, 2.6, 0.34, 0.04), '#38e8ff', { p: [x, 1.6, 0], lum: 2 }); });
  a.add(boite(4.4, 0.24, 0.34, 0.08), '#ffd83d', { p: [0, 3.2, 0] });
  a.add(boite(4.4, 0.24, 0.34, 0.08), '#ffd83d', { p: [0, 0.1, 0] });
  g.add(a.maille(MAT.objet));
  g.u = { uT: U.temps, uD: { value: 0 } };
  const v = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: g.u,
    vertexShader: 'varying vec2 vU; void main(){ vU=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vU; uniform float uT,uD;
      float hex(vec2 p){ p.x*=1.1547; p.y+=mod(floor(p.x),2.)*.5; p=abs(fract(p)-.5); return abs(max(p.x*1.5+p.y,p.y*2.)-1.); }
      void main(){ float h=smoothstep(.16,.02,hex(vU*2.2)); float o=.5+.5*sin(vU.y*3.-uT*4.);
        vec3 c=mix(vec3(.12,.7,1.),vec3(1.,.25,.3),uD); gl_FragColor=vec4(c*(1.+h*1.4+o*.25),.28+h*.4); }`,
  }));
  v.position.y = 1.65; v.renderOrder = 3;
  g.add(v);
  return g;
}

/* Rampe : 4,8 de long, monte de 3,4 vers l'avant. */
function creerRampe() {
  const a = new Atelier(), an = -Math.atan2(3.4, 4.8), L = Math.hypot(3.4, 4.8);
  a.add(boite(4.1, 0.16, L, 0.05), '#e8b06a', { p: [0, 1.62, 0], r: [an, 0, 0], bas: '#c98a48', haut: '#ffd49a' });
  for (let i = -3; i <= 3; i++) a.add(boite(3.7, 0.07, 0.16, 0.02), '#fff1d8', { p: [0, 1.74 + i * 0.44, i * 0.62], r: [an, 0, 0] });
  [-2.05, 2.05].forEach(x => { a.add(boite(0.2, 0.3, L + 0.1, 0.06), '#e9eef5', { p: [x, 1.66, 0], r: [an, 0, 0] }); a.add(boite(0.22, 0.09, L - 0.4, 0.03), '#38e8ff', { p: [x, 1.86, 0], r: [an, 0, 0], lum: 1.7 }); a.add(boite(0.22, 3.2, 0.22, 0.05), '#ffd83d', { p: [x, 1.6, 2.2] }); });
  a.add(boite(4.1, 0.2, 0.2, 0.05), '#ffd83d', { p: [0, 1.1, 2.2] });
  return a.fin();
}
/* Portail de voyage : une arche aux couleurs de la planète d'arrivée, et sa miniature qui tourne au sommet. */
function creerPortail(Q) {
  const g = new THREE.Group(), a = new Atelier(), D = Q.def, c = D.sol, l = D.ciel[1];
  for (let i = 0; i < 15; i++) { const t = -0.55 + i / 14 * (Math.PI + 1.1), x = Math.cos(t) * 2.1, y = 2.0 + Math.sin(t) * 2.1; a.add(boite(0.62, 0.72, 0.66, 0.14, 5), i % 2 ? '#e9eef5' : c, { p: [x, y, 0], r: [0, 0, t - Math.PI / 2] }); }
  a.add(boite(3.6, 0.36, 1.9, 0.12, 5), '#5a6fb8', { p: [0, 0.1, 0], haut: '#8fa6ea' }); a.add(tore(1.78, 0.09, 40, 8), l, { p: [0, 2.0, 0.05], lum: 1.8 }); g.add(a.maille(MAT.objet));
  g.voile = new THREE.Mesh(new THREE.CircleGeometry(1.8, 40), new THREE.MeshBasicMaterial({ color: new Color(l), transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false, map: TEX_TOURBILLON() })); g.voile.position.set(0, 2.0, 0.02); g.voile.renderOrder = 3; g.add(g.voile);
  const b = new Atelier(); b.add(bosse(0.72, 2, 0.1, D.graine), c, { bas: D.merCol[1], haut: D.sol4.haut }); b.add(tore(1.05, 0.06, 36, 6), l, { r: [1.2, 0.3, 0], lum: 1.4 }); g.boule = b.maille(MAT.objet); g.boule.position.y = 5.2; g.add(g.boule); return g;
}
let _tourbillon = null;
/* Spirale dessinée une seule fois. */
function TEX_TOURBILLON() {
  if (_tourbillon) return _tourbillon; const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), g = x.createRadialGradient(n / 2, n / 2, 4, n / 2, n / 2, n / 2); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, '#cfd8ff'); g.addColorStop(1, '#8a9cf0'); x.fillStyle = g; x.fillRect(0, 0, n, n); x.translate(n / 2, n / 2); x.lineCap = 'round';
  for (let k = 0; k < 6; k++) { x.beginPath(); for (let i = 0; i < 50; i++) { const t = k / 6 * TAU + i * 0.075, r = 6 + i * 2.5; x[i ? 'lineTo' : 'moveTo'](Math.cos(t) * r, Math.sin(t) * r); } x.strokeStyle = k % 2 ? 'rgba(255,255,255,.9)' : 'rgba(70,60,190,.55)'; x.lineWidth = k % 2 ? 7 : 12; x.stroke(); }
  _tourbillon = new THREE.CanvasTexture(c); _tourbillon.colorSpace = THREE.SRGBColorSpace; return _tourbillon;
}
/* Petit drone allié. */
function creerCopain() {
  const a = new Atelier();
  a.add(boule(0.3, 16), '#f7f4ee', { e: [1, 0.85, 1.1] }); a.add(boule(0.19, 14), '#14213f', { p: [0, 0.02, 0.2], e: [1.1, 0.8, 0.8] });
  [-1, 1].forEach(s => { a.add(boule(0.045, 8), '#38e8ff', { p: [s * 0.08, 0.04, 0.35], lum: 3 }); a.add(tore(0.17, 0.035, 14, 6), '#ff7a2f', { p: [s * 0.4, 0.08, 0], r: [Math.PI / 2, 0, 0] }); a.add(boite(0.28, 0.02, 0.05, 0.01), '#ffffff', { p: [s * 0.4, 0.08, 0] }); });
  a.add(cyl(0.035, 0.045, 0.3, 8), '#ffd83d', { p: [0, -0.16, 0.24], r: [Math.PI / 2, 0, 0] });
  const m = new THREE.Mesh(a.fin(), MAT.brillant); m.castShadow = true; return m;
}
/* Le Grand Gâteau de Sucrelin. */
function creerGateau() {
  const g = new THREE.Group(), a = new Atelier(), M = g.mat = matCartoon({ rugueux: 0.5 });
  a.add(cyl(3.9, 4.1, 0.5, 30), '#ffffff', { p: [0, 0.25, 0], bas: '#b9c8f0' });
  [[3.2, 2, 1.5, '#ff8fc0'], [2.3, 1.7, 3.35, '#fff1dc'], [1.4, 1.4, 4.9, '#8fe6d0']].forEach(([r, h, y, c], n) => {
    a.add(cyl(r, r, h, 30), c, { p: [0, y, 0] }); a.add(cyl(r + 0.1, r + 0.1, 0.3, 30), '#fff8ec', { p: [0, y + h / 2, 0] });
    for (let i = 0; i < 12 - n * 2; i++) { const t = i / (12 - n * 2) * TAU; a.add(capsule(0.17, 0.3 + (i * 7 % 3) * 0.2), '#fff8ec', { p: [Math.cos(t) * (r + 0.03), y + h / 2 - 0.35, Math.sin(t) * (r + 0.03)] }); a.add(boule(0.17, 8), ['#ff4b5c', '#ffd23d', '#6fc4ff'][i % 3], { p: [Math.cos(t + 0.26) * (r - 0.1), y + h / 2 + 0.25, Math.sin(t + 0.26) * (r - 0.1)], lum: 0.3 }); }
  });
  a.add(boule(0.55, 16), '#ff2f4f', { p: [0, 6.1, 0], haut: '#ff8a9a' });
  g.add(a.maille(M));
  const f = new Atelier();
  for (let i = 0; i < 6; i++) { const t = i / 6 * TAU, x = Math.cos(t) * 1.85, z = Math.sin(t) * 1.85; f.add(boule(0.17, 10), '#ffb52e', { p: [x, 5.35, z], e: [1, 1.7, 1], lum: 3 }); }
  g.flammes = new THREE.Mesh(f.fin(), M); g.flammes.visible = false; g.add(g.flammes);
  const b = new Atelier(); for (let i = 0; i < 6; i++) { const t = i / 6 * TAU; b.add(cyl(0.11, 0.11, 0.9, 8), i % 2 ? '#6fc4ff' : '#ffd23d', { p: [Math.cos(t) * 1.85, 4.65, Math.sin(t) * 1.85] }); }
  g.add(b.maille(M));
  return g;
}
/* Phare de glace suspendu ; allume(oui) change son éclat. */
function creerPhare() {
  const g = new THREE.Group(), fais = (c, h, lum) => {
    const a = new Atelier();
    a.add(new THREE.OctahedronGeometry(0.95), c, { e: [0.8, 1.35, 0.8], haut: h, lum }); a.add(tore(1.7, 0.12, 30, 8), h, { r: [Math.PI / 2, 0, 0], lum: lum * 0.8 }); a.add(tore(1.35, 0.07, 26, 6), '#ffffff', { r: [1.1, 0.4, 0], lum: lum * 0.6 });
    [0, 1, 2, 3].forEach(k => a.add(cone(0.16, 0.5, 5), h, { p: [Math.cos(k * TAU / 4) * 1.7, -0.3, Math.sin(k * TAU / 4) * 1.7], r: [Math.PI, 0, 0], lum }));
    const m = new THREE.Mesh(a.fin(), MAT.brillant); g.add(m); return m;
  };
  g.eteint = fais('#4f8fd8', '#a8e4ff', 0.35); g.vif = fais('#ffb52e', '#fff3a8', 2.2); g.vif.visible = false;
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.9, 60, 12, 1, true).translate(0, -28, 0), matLueur('#ffd06a', 0.55)); h.renderOrder = 3; h.visible = false; g.rayon = h; g.add(h);
  g.allume = o => { g.eteint.visible = !o; g.vif.visible = o; h.visible = o; };
  return g;
}
/* Ver des dunes : une tête à mâchoires et des anneaux. */
function creerVer(n) {
  const M = matCartoon({ rugueux: 0.5, lisere: '#ffd9a0', force: 0.7 }), g = new THREE.Group(), c = '#ffc04a', cb = '#e07a3a', ch = '#ffe9a8';
  g.mat = M; let a = new Atelier();
  a.add(boule(2.1, 26), c, { e: [1, 0.95, 1.1], bas: cb, haut: ch }); a.add(boule(1.6, 20), '#5b1440', { p: [0, -0.15, 0.95], e: [1, 0.85, 0.8] }); a.add(boule(0.9, 14), '#ff3fae', { p: [0, -0.15, 1.5], e: [1, 0.8, 0.8], lum: 1.6 });
  a.add(tore(1.62, 0.34, 26, 10), '#a35aff', { p: [0, -0.1, 1.35], bas: '#5a1fc0' });
  for (let i = 0; i < 10; i++) { const t = i / 10 * TAU; a.add(cone(0.24, 0.95, 7), '#ffffff', { p: [Math.cos(t) * 1.4, -0.1 + Math.sin(t) * 1.35, 1.85], r: [Math.PI / 2 + Math.sin(t) * 0.55, 0, 0], m: new Mat4() }); }
  [-1, 1].forEach(s => { a.add(boule(0.52, 16), '#ffffff', { p: [s * 1.05, 1.5, 0.75], lum: 0.3 }); a.add(boule(0.26, 12), '#1a1030', { p: [s * 1, 1.6, 1.16] }); a.add(boite(1, 0.24, 0.36, 0.1), '#7a2cf0', { p: [s * 1.02, 2.02, 0.85], r: [0, 0, -s * 0.42] }); a.add(cone(0.3, 1.5, 8), '#7a2cf0', { p: [s * 1.5, 1.5, -0.6], r: [-0.8, 0, -s * 0.7], haut: '#c99aff' }); });
  g.tete = a.maille(M); g.add(g.tete);
  a = new Atelier();
  a.add(boule(1.75, 20), c, { e: [1, 0.95, 0.9], bas: cb, haut: ch }); a.add(tore(1.62, 0.24, 24, 8), '#ff8f3a', { bas: '#c9502a' }); a.add(boule(1, 12), '#fff3d0', { p: [0, -0.95, 0], e: [1.1, 0.8, 1] });
  a.add(cone(0.42, 1.3, 8), '#7a2cf0', { p: [0, 1.95, -0.1], r: [-0.4, 0, 0], haut: '#c99aff' }); [-1, 1].forEach(s => a.add(boule(0.2, 8), '#9dff2a', { p: [s * 1.5, 0.45, 0.4], lum: 1.8 }));
  const geo = a.fin(); g.anneaux = Array.from({ length: n }, () => { const m = new THREE.Mesh(geo, M); m.castShadow = true; g.add(m); return m; });
  return g;
}
/* Ballon qui porte les largages. */
function creerBallon() {
  const a = new Atelier();
  a.add(boule(1.7, 24), '#38a6ff', { p: [0, 5.2, 0], e: [1, 1.12, 1], bas: '#1f5fd0', haut: '#a8e4ff' });
  for (let i = 0; i < 4; i++) { const t = i / 4 * TAU + 0.78; a.add(boite(0.5, 3.4, 0.08, 0.03), '#ffffff', { p: [Math.cos(t) * 1.62, 5.2, Math.sin(t) * 1.62], r: [0, -t + Math.PI / 2, 0], e: [1, 0.55, 1] }); a.add(cyl(0.025, 0.025, 2.9, 5), '#fff1d8', { p: [Math.cos(t) * 0.75, 2.55, Math.sin(t) * 0.75], r: [Math.sin(t) * 0.24, 0, -Math.cos(t) * 0.24] }); }
  a.add(cone(0.4, 0.5, 10), '#ffd83d', { p: [0, 3.3, 0] });
  return a.maille(MAT.brillant);
}
