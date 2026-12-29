'use strict';
/* Outils communs : maths, hasard reproductible, bruit, fabrique de géométries, matériau « cartoon ». */

const { Vector2: V2, Vector3: V3, Quaternion: Quat, Matrix4: Mat4, Color } = THREE;
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const doux = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const amorti = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const pioche = a => a[(Math.random() * a.length) | 0];
const v3 = (x = 0, y = 0, z = 0) => new V3(x, y, z);

/* Hasard à graine : une planète a toujours la même forme. */
function alea(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* Bruit simplex 3D, renvoie une valeur entre -1 et 1. */
function creerBruit(graine) {
  const r = alea(graine), base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [base[i], base[j]] = [base[j], base[i]]; }
  const p = new Uint8Array(512);
  for (let i = 0; i < 512; i++) p[i] = base[i & 255];
  const G = [1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1];
  const coin = (x, y, z, h) => {
    let t = 0.6 - x * x - y * y - z * z;
    if (t < 0) return 0;
    const g = (h % 12) * 3;
    t *= t;
    return t * t * (G[g] * x + G[g + 1] * y + G[g + 2] * z);
  };
  return (x, y, z) => {
    const s = (x + y + z) / 3;
    const i = Math.floor(x + s), j = Math.floor(y + s), k = Math.floor(z + s), t = (i + j + k) / 6;
    const x0 = x - i + t, y0 = y - j + t, z0 = z - k + t;
    let i1, j1, k1, i2, j2, k2;
    if (x0 >= y0) {
      if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
      else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
      else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
    } else if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
    else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
    else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
    const a = i & 255, b = j & 255, c = k & 255;
    return 32 * (
      coin(x0, y0, z0, p[a + p[b + p[c]]]) +
      coin(x0 - i1 + 1 / 6, y0 - j1 + 1 / 6, z0 - k1 + 1 / 6, p[a + i1 + p[b + j1 + p[c + k1]]]) +
      coin(x0 - i2 + 1 / 3, y0 - j2 + 1 / 3, z0 - k2 + 1 / 3, p[a + i2 + p[b + j2 + p[c + k2]]]) +
      coin(x0 - 0.5, y0 - 0.5, z0 - 0.5, p[a + 1 + p[b + 1 + p[c + 1]]]));
  };
}

/* Texture de bruit 3D répétable, lue par les shaders du sol, de l'eau et du ciel. */
const TEX_BRUIT = (() => {
  const n = 32, r = alea(7), d = new Uint8Array(n * n * n * 4);
  for (let i = 0; i < d.length; i++) d[i] = r() * 256;
  const t = new THREE.Data3DTexture(d, n, n, n);
  t.format = THREE.RGBAFormat;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
})();
const GLSL_BRUIT = `
precision highp sampler3D;
uniform sampler3D uBruit;
vec4 bruit(vec3 p){ vec3 q=p-.5, f=fract(q); q=floor(q)+f*f*(3.-2.*f)+.5; return texture(uBruit,q/32.); }
`;

/* Uniformes partagés par tous les matériaux. */
const U = {
  temps: { value: 0 },
  soleil: { value: v3(0.6, 0.5, -0.6).normalize() },
  haut: { value: v3(0, 1, 0) },
  joueur: { value: v3() },
};

/* Repère : Z = devant, Y = haut, donc X = gauche. */
const _bx = v3(), _bz = v3(), _bm = new Mat4();
function repere(haut, avant, sortie) {
  _bx.crossVectors(haut, avant);
  if (_bx.lengthSq() < 1e-8) _bx.set(1, 0, 0).addScaledVector(haut, -haut.x);
  _bx.normalize();
  _bz.crossVectors(_bx, haut);
  return sortie.setFromRotationMatrix(_bm.makeBasis(_bx, haut, _bz));
}
/* Une tangente quelconque mais toujours la même : on part de l'axe le moins aligné avec la verticale. */
function tangenteFixe(haut) {
  const x = Math.abs(haut.x), y = Math.abs(haut.y), z = Math.abs(haut.z), t = x <= y && x <= z ? v3(1, 0, 0) : y <= z ? v3(0, 1, 0) : v3(0, 0, 1);
  return t.addScaledVector(haut, -t.dot(haut)).normalize();
}
function tangenteAuHasard(haut, r = Math.random) {
  const t = v3(r() - 0.5, r() - 0.5, r() - 0.5);
  t.addScaledVector(haut, -t.dot(haut));
  return t.lengthSq() < 1e-6 ? tangenteAuHasard(haut, r) : t.normalize();
}
/* Avance d'une distance sur une sphère de rayon R en partant de la direction d. */
function glisser(d, tang, dist, R) {
  const a = dist / R;
  return d.clone().multiplyScalar(Math.cos(a)).addScaledVector(tang, Math.sin(a)).normalize();
}

/* ---------- Fabrique de géométries colorées ---------- */

/* Boîte aux arêtes arrondies. n = 3 (biseau) ou 5 (rond). */
function boite(l, h, p, r = 0.08, n = 3) {
  const g = new THREE.BoxGeometry(1, 1, 1, n, n, n), a = g.attributes.position, m = g.attributes.normal;
  const demi = 0.5 / n, D = [l / 2, h / 2, p / 2];
  r = Math.min(r, D[0], D[1], D[2]);
  const q = v3();
  for (let i = 0; i < a.count; i++) {
    const c = [a.getX(i), a.getY(i), a.getZ(i)], b = [];
    const s = c.map((t, k) => {
      const signe = t < 0 ? -1 : 1;
      b[k] = signe * (D[k] - r);
      return (signe * (Math.abs(t) - demi)) / (0.5 - demi);
    });
    q.set(s[0], s[1], s[2]).normalize();
    a.setXYZ(i, b[0] + q.x * r, b[1] + q.y * r, b[2] + q.z * r);
    m.setXYZ(i, q.x, q.y, q.z);
  }
  return g;
}
const cyl = (rh, rb, h, n = 12) => new THREE.CylinderGeometry(rh, rb, h, n, 1);
const boule = (r, n = 14) => new THREE.SphereGeometry(r, n, Math.max(6, (n * 0.7) | 0));
const cone = (r, h, n = 10) => new THREE.ConeGeometry(r, h, n, 1);
const tore = (R, r, n = 20, m = 8, arc = TAU) => new THREE.TorusGeometry(R, r, m, n, arc);
const capsule = (r, l, n = 10) => new THREE.CapsuleGeometry(r, l, 4, n);
const tourne = (pts, n = 18) => new THREE.LatheGeometry(pts.map(p => new V2(p[0], p[1])), n);

/* Boule bosselée (feuillage, nuage, rocher). */
function bosse(r, detail, force, graine, facettes = false) {
  let g = new THREE.IcosahedronGeometry(r, detail);
  const b = creerBruit(graine), a = g.attributes.position, m = g.attributes.normal, p = v3();
  for (let i = 0; i < a.count; i++) {
    p.fromBufferAttribute(a, i);
    const d = p.clone().normalize();
    p.multiplyScalar(1 + force * b(d.x * 1.6 + 3, d.y * 1.6, d.z * 1.6));
    a.setXYZ(i, p.x, p.y, p.z);
    m.setXYZ(i, d.x, d.y, d.z);
  }
  if (facettes) g.computeVertexNormals();
  return g;
}

/* Assemble des formes en une seule géométrie, avec dégradé vertical par pièce. */
class Atelier {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.lum = []; this.idx = []; }
  add(g, couleur, o = {}) {
    const m = new Mat4(), e = o.e ?? 1, ech = Array.isArray(e) ? v3(...e) : v3(e, e, e);
    m.compose(v3(...(o.p || [0, 0, 0])), new Quat().setFromEuler(new THREE.Euler(...(o.r || [0, 0, 0]))), ech);
    if (o.m) m.premultiply(o.m);
    g.applyMatrix4(m);
    g.computeBoundingBox();
    const y0 = g.boundingBox.min.y, y1 = Math.max(g.boundingBox.max.y, y0 + 1e-4);
    const c = new Color(couleur);
    const bas = o.bas ? new Color(o.bas) : c.clone().multiplyScalar(o.lum ? 1 : 0.72);
    const haut = o.haut ? new Color(o.haut) : c.clone().multiplyScalar(o.lum ? 1 : 1.12);
    const P = g.attributes.position, N = g.attributes.normal, base = this.pos.length / 3, k = new Color();
    for (let i = 0; i < P.count; i++) {
      this.pos.push(P.getX(i), P.getY(i), P.getZ(i));
      this.nor.push(N.getX(i), N.getY(i), N.getZ(i));
      k.copy(bas).lerp(haut, (P.getY(i) - y0) / (y1 - y0));
      this.col.push(k.r, k.g, k.b);
      this.lum.push(o.lum || 0);
    }
    /* Une symétrie inverse le sens des triangles : on les retourne. */
    const n = g.index ? g.index.count : P.count, lit = i => base + (g.index ? g.index.getX(i) : i), miroir = m.determinant() < 0;
    for (let i = 0; i < n; i += 3) this.idx.push(lit(i), lit(i + (miroir ? 2 : 1)), lit(i + (miroir ? 1 : 2)));
    g.dispose();
    return this;
  }
  fin() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('glow', new THREE.Float32BufferAttribute(this.lum, 1));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
  maille(mat = MAT.objet, ombre = true) {
    const m = new THREE.Mesh(this.fin(), mat);
    m.castShadow = ombre;
    m.receiveShadow = true;
    return m;
  }
}

/* ---------- Matériau commun : couleurs de sommets, pièces lumineuses, liseré de lumière ---------- */
function matCartoon(o = {}) {
  const u = { uFlash: { value: 0 }, uLisere: { value: new Color(o.lisere ?? '#bfe4ff').multiplyScalar(o.force ?? 0.55) }, uTemps: U.temps };
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: o.rugueux ?? 0.7, metalness: 0,
    transparent: !!o.transparent, opacity: o.opacite ?? 1, side: o.double ? THREE.DoubleSide : THREE.FrontSide,
  });
  m.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute float glow; varying float vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;');
    s.fragmentShader = 'varying float vGlow; uniform float uFlash; uniform vec3 uLisere;\n' + s.fragmentShader
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vGlow;')
      .replace('#include <opaque_fragment>', `
        float lis=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
        outgoingLight+=lis*uLisere*(.25+diffuseColor.rgb);
        outgoingLight=mix(outgoingLight,vec3(1.15),uFlash*.6);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'cartoon';
  return m;
}
const MAT = {
  objet: matCartoon(),
  perso: matCartoon({ rugueux: 0.55, force: 0.8 }),
  brillant: matCartoon({ rugueux: 0.28, force: 0.9 }),
  nuage: matCartoon({ rugueux: 1, lisere: '#ffffff', force: 0.35 }),
};
const matLueur = (couleur, force = 1, o = {}) => new THREE.MeshBasicMaterial({
  color: new Color(couleur).multiplyScalar(force), transparent: true, depthWrite: false,
  blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o,
});
