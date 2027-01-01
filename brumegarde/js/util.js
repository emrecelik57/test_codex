/* Outils partagés : maths, hasard reproductible, constructeur de géométrie. */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const wrapAngle = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];

const colorCache = {};
const col = hex => colorCache[hex] || (colorCache[hex] = new THREE.Color(hex));
const tint = (c, k) => ({ r: c.r * k, g: c.g * k, b: c.b * k });

/* Accumule des triangles colorés dans un repère local (position + rotation Y),
   puis les fond en une seule géométrie : toute la ville tient en peu d'appels de rendu. */
class Batch {
  constructor() {
    this.pos = []; this.nor = []; this.col = []; this.uv = [];
    this.ground = true;            // assombrit le pied des murs
    this.frame(0, 0, 0, 0);
  }
  get count() { return this.pos.length / 3; }
  frame(x, y, z, phi) { this.fx = x; this.fy = y; this.fz = z; this.c = Math.cos(phi); this.s = Math.sin(phi); return this; }
  tri(a, b, c, color, ua, ub, uc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const wx = nx * this.c + nz * this.s, wz = -nx * this.s + nz * this.c;
    const list = [a, b, c], uvs = [ua, ub, uc];
    for (let i = 0; i < 3; i++) {
      const p = list[i], t = uvs[i];
      this.pos.push(p[0] * this.c + p[2] * this.s + this.fx, p[1] + this.fy, -p[0] * this.s + p[2] * this.c + this.fz);
      this.nor.push(wx, ny, wz);
      const ao = this.ground ? lerp(.66, 1, clamp(p[1] / 4, 0, 1)) : 1;
      this.col.push(color.r * ao, color.g * ao, color.b * ao);
      this.uv.push(t ? t[0] : 0, t ? t[1] : 0);
    }
  }
  quad(a, b, c, d, color, uw = 0, uh = 0) {
    this.tri(a, b, c, color, [0, 0], [uw, 0], [uw, uh]);
    this.tri(a, c, d, color, [0, 0], [uw, uh], [0, uh]);
  }
  box(x0, y0, z0, x1, y1, z1, color, caps = 3) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color, w, h);
    this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color, w, h);
    this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color, d, h);
    this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color, d, h);
    if (caps & 1) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], color, w, d);
    if (caps & 2) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color, w, d);
  }
  /* Surface de révolution : profile = [[rayon, hauteur], …] de bas en haut. */
  lathe(cx, cz, profile, seg, color, turn = 0) {
    for (let i = 0; i < seg; i++) {
      const a0 = turn + i / seg * TAU, a1 = turn + (i + 1) / seg * TAU;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      for (let j = 0; j < profile.length - 1; j++) {
        const [r0, y0] = profile[j], [r1, y1] = profile[j + 1];
        const cl = Array.isArray(color) ? color[j % color.length] : color;
        const uw = TAU * Math.max(r0, r1) / seg, uh = Math.hypot(y1 - y0, r1 - r0), k = j;
        const a = [cx + c1 * r0, y0, cz + s1 * r0], b = [cx + c0 * r0, y0, cz + s0 * r0];
        const c = [cx + c0 * r1, y1, cz + s0 * r1], d = [cx + c1 * r1, y1, cz + s1 * r1];
        if (r0 < .001) this.tri(a, c, d, cl, [0, k], [uw, k + uh], [0, k + uh]);
        else if (r1 < .001) this.tri(a, b, c, cl, [0, k], [uw, k], [uw / 2, k + uh]);
        else this.quad(a, b, c, d, cl, uw, uh);
      }
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.computeBoundingSphere();
    this.pos = this.nor = this.col = this.uv = null;
    return g;
  }
}

/* Bloc de roche irrégulier, moussu sur le dessus. */
const rockBase = (() => {
  let cache = null;
  return () => {
    if (!cache) { const g = new THREE.IcosahedronGeometry(1, 1); cache = Array.from(g.attributes.position.array); g.dispose(); }
    return cache;
  };
})();
function addRock(batch, x, y, z, rx, ry, rz, seed, stone, moss, rough = .2) {
  const src = rockBase(), pts = [];
  for (let i = 0; i < src.length; i += 3) {
    const k = Math.sin(Math.round(src[i] * 50) * 12.99 + Math.round(src[i + 1] * 50) * 78.23 + Math.round(src[i + 2] * 50) * 37.72 + seed * 9.17) * 43758.5;
    const s = 1 + ((k - Math.floor(k)) - .5) * 2 * rough;
    pts.push([x + src[i] * rx * s, y + src[i + 1] * ry * s, z + src[i + 2] * rz * s]);
  }
  for (let i = 0; i < pts.length; i += 3) {
    const a = pts[i], b = pts[i + 1], c = pts[i + 2];
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, up = ny / (Math.hypot(nx, ny, nz) || 1);
    const v = .86 + ((i * 7 + seed * 13) % 9) / 32;
    batch.tri(a, b, c, moss && up > .52 ? tint(moss, v) : tint(stone, v));
  }
}

/* Petites textures dessinées au canvas : tuiles, moellons, pavés. */
function paintTexture(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
