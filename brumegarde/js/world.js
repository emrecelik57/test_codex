/* La ville de Brumegarde : rues en anneaux, canal circulaire, remparts à moulins.
   Chaque obstacle est une « colonne » (emprise au sol + hauteur du toit en tout point),
   ce qui suffit pour marcher sur les toits, se cogner aux murs et lancer le grappin. */
const World = (() => {
  const R = { plaza: 27, canalIn: 94, canalOut: 104, wallIn: 165, wallOut: 173, wallH: 26, edge: 222 };
  const GATES = 5, AV = 9;
  const gateAngle = k => k * TAU / GATES + .31;
  const axes = [...Array(GATES)].map((_, k) => [Math.cos(gateAngle(k)), Math.sin(gateAngle(k))]);
  const WATER = -1.3, BED = -2.3;

  const WALLS = ['#f3dfc0', '#edc9a4', '#f0b9a0', '#e9d9a6', '#cfd9d2', '#f4ead8', '#d9b9c0', '#b9d0d6'];
  const ROOFS = ['#2f8f86', '#2f8f86', '#3c7f9c', '#56639c', '#7d4a72', '#8c4e63', '#3a9a7a'];
  const WOODS = ['#5a3a3c', '#4b3445', '#6a4636', '#38454f'];
  const SHUTS = ['#e0684f', '#2c7f8c', '#e4a93c', '#6c5a97', '#4d8f5c', '#c4517a'];
  const STONES = ['#a59c98', '#9a9aa4', '#b0a595'];

  const solids = [], CELL = 12, GRID = 44, grid = [...Array(GRID * GRID)].map(() => []);
  const cellOf = v => clamp(Math.floor(v / CELL + GRID / 2), 0, GRID - 1);
  const group = new THREE.Group();
  const spinners = [], lamps = [], chimneys = [], collapsing = [];
  let houses = 0, lost = 0, flags, bell, mats, glowMat, waterMat, lampMat, smokeMat;

  function addSolid(s) {
    const r = s.rad = s.t ? s.r : Math.hypot(s.hw, s.hd);
    for (let i = cellOf(s.x - r - 1); i <= cellOf(s.x + r + 1); i++)
      for (let j = cellOf(s.z - r - 1); j <= cellOf(s.z + r + 1); j++) grid[i * GRID + j].push(s);
    solids.push(s); return s;
  }
  const near = (x, z) => grid[cellOf(x) * GRID + cellOf(z)];

  function avenue(x, z) {              // distance latérale à l'avenue la plus proche
    let best = 1e9;
    for (const [ux, uz] of axes) if (x * ux + z * uz > 0) best = Math.min(best, Math.abs(x * uz - z * ux));
    return best;
  }
  function groundAt(x, z) {
    const r = Math.hypot(x, z);
    if (r < 12.5) return r < 10.5 ? 1.2 : .6;
    if (r > R.canalIn && r < R.canalOut && avenue(x, z) > AV + .6) return BED;
    if (r > R.edge) return -Math.pow((r - R.edge) / 9, 2) * 4;
    return 0;
  }
  const roofShape = t => t < .6 ? lerp(1, .3, t / .6) : lerp(.3, 0, clamp((t - .6) / .4, 0, 1));
  function topOf(s, x, z, pad = 0) {   // hauteur du solide en ce point, ou -Infinity hors emprise
    const dx = x - s.x, dz = z - s.z;
    if (s.t) {
      const d = Math.hypot(dx, dz);
      return d > s.r + pad ? -Infinity : (s.top ? s.top(Math.min(d, s.r)) : s.h);
    }
    const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
    if (Math.abs(lx) > s.hw + pad || Math.abs(lz) > s.hd + pad) return -Infinity;
    if (s.flat !== undefined) return s.flat;
    const cross = Math.min(1, Math.abs(s.axis ? lx : lz) / s.span);
    return s.eave + s.rh * roofShape(cross);
  }
  const inGate = (x, z) => avenue(x, z) < AV;
  function wallTop(x, z, pad = 0) {
    const r = Math.hypot(x, z);
    return r > R.wallIn - pad && r < R.wallOut + pad && !inGate(x, z) ? R.wallH : -Infinity;
  }
  function topAt(x, z) {
    let h = groundAt(x, z);
    const w = wallTop(x, z); if (w > h) h = w;
    for (const s of near(x, z)) { const t = topOf(s, x, z); if (t > h) h = t; }
    return h;
  }
  /* Lancer de rayon par pas, affiné par dichotomie. Renvoie la distance ou -1. */
  function ray(ox, oy, oz, dx, dy, dz, max) {
    let prev = 0;
    for (let d = .6; d <= max; d += d < 12 ? .6 : 1.1) {
      const y = oy + dy * d;
      if (y > 62 && dy > 0) return -1;
      if (y < topAt(ox + dx * d, oz + dz * d)) {
        let a = prev, b = d;
        for (let i = 0; i < 5; i++) { const m = (a + b) / 2; if (oy + dy * m < topAt(ox + dx * m, oz + dz * m)) b = m; else a = m; }
        return a;
      }
      prev = d;
    }
    return -1;
  }

  /* ---------- Morceaux de ville ---------- */
  const KEYS = ['plain', 'stone', 'tile', 'glow'];
  const chunks = [];
  const makeChunk = () => { const c = {}; KEYS.forEach(k => c[k] = new Batch()); c.glow.ground = false; c.tile.ground = false; chunks.push(c); return c; };
  const frame = (c, x, z, phi) => KEYS.forEach(k => c[k].frame(x, 0, z, phi));

  function faces(hw, hd) {
    return [
      { w: hw, p: (u, v, d) => [u, v, hd + d] }, { w: hw, p: (u, v, d) => [-u, v, -hd - d] },
      { w: hd, p: (u, v, d) => [hw + d, v, -u] }, { w: hd, p: (u, v, d) => [-hw - d, v, u] }];
  }
  const plate = (b, f, u0, v0, u1, v1, d, c) => b.quad(f.p(u0, v0, d), f.p(u1, v0, d), f.p(u1, v1, d), f.p(u0, v1, d), c, u1 - u0, v1 - v0);
  function slab(b, f, u0, v0, u1, v1, d0, d1, c) {           // pièce en relief sur une façade
    plate(b, f, u0, v0, u1, v1, d1, c);
    b.quad(f.p(u0, v1, d1), f.p(u1, v1, d1), f.p(u1, v1, d0), f.p(u0, v1, d0), c);
    b.quad(f.p(u0, v0, d0), f.p(u1, v0, d0), f.p(u1, v0, d1), f.p(u0, v0, d1), tint(c, .7));
  }
  function windowOn(c, f, u, v, w, h, wood, shut, rnd, rich) {
    slab(c.plain, f, u - w / 2 - .12, v - .12, u + w / 2 + .12, v + h + .12, 0, .07, wood);
    const lit = rnd();
    plate(c.glow, f, u - w / 2, v, u + w / 2, v + h, .09, { r: lit, g: rnd(), b: 0 });
    if (!rich) return;
    plate(c.plain, f, u - .035, v, u + .035, v + h, .11, wood);
    plate(c.plain, f, u - w / 2, v + h * .58, u + w / 2, v + h * .58 + .07, .11, wood);
    if (shut) for (const s of [-1, 1]) {
      const a = u + s * (w / 2 + .12), b = a + s * .46;
      slab(c.plain, f, Math.min(a, b), v - .06, Math.max(a, b), v + h + .06, 0, .1, shut);
    }
    if (shut && rnd() < .4) {
      slab(c.plain, f, u - w / 2 - .1, v - .42, u + w / 2 + .1, v - .14, 0, .36, wood);
      for (let i = 0; i < 3; i++) slab(c.plain, f, u - w / 2 + i * w / 3, v - .16, u - w / 2 + (i + .8) * w / 3, v + .1, .08, .4, col(pick(rnd, ['#ef7f8f', '#f6c95f', '#f3f0ea', '#5f9c55'])));
    }
  }
  function roof(c, hw, hd, H, rh, axis, color, wall, rnd) {
    const cross = axis ? hw : hd, along = axis ? hd : hw, S = cross + .6, L = along + .45, y0 = H - .12;
    const m = axis ? (x, y, a) => [x, y, -a] : (x, y, a) => [a, y, x];
    const T = [0, .6, 1], yy = T.map(t => y0 + rh * roofShape(t));
    for (const s of [1, -1]) for (let i = 0; i < 2; i++) {
      const lo = i + 1, hi = i, sl = Math.hypot(S * (T[lo] - T[hi]), yy[hi] - yy[lo]);
      const A = m(s * S * T[lo], yy[lo], -L * s), B = m(s * S * T[lo], yy[lo], L * s);
      const C = m(s * S * T[hi], yy[hi], L * s), D = m(s * S * T[hi], yy[hi], -L * s);
      c.tile.quad(A, B, C, D, tint(color, i ? .92 : 1), L * 2, sl);
      for (const e of [1, -1]) {                               // planche de rive
        const p = [m(s * S * T[lo], yy[lo], L * e), m(s * S * T[hi], yy[hi], L * e)], q = [m(s * S * T[lo], yy[lo] - .32, L * e), m(s * S * T[hi], yy[hi] - .32, L * e)];
        if (s * e > 0) c.plain.quad(q[0], q[1], p[1], p[0], tint(color, .55)); else c.plain.quad(q[1], q[0], p[0], p[1], tint(color, .55));
      }
    }
    for (const e of [1, -1]) {                                 // pignons
      const pts = [[-cross, H], [-S * .6, yy[1]], [0, yy[0]], [S * .6, yy[1]], [cross, H]].map(([x, y]) => m(x, y - .05, along * e));
      const o = m(0, H - .05, along * e);
      for (let i = 0; i < 4; i++) e > 0 ? c.plain.tri(o, pts[i], pts[i + 1], wall) : c.plain.tri(o, pts[i + 1], pts[i], wall);
    }
    return { S, y0 };
  }
  function house(c, x, z, phi, w, d, rnd) {
    frame(c, x, z, phi);
    const from = KEYS.map(k => c[k].count);
    const floors = rnd() < .22 ? 4 : rnd() < .62 ? 3 : 2, gh = 3.3, fh = 2.9, H = gh + fh * (floors - 1);
    const axis = rnd() < .45 ? 1 : 0, hw = w / 2, hd = d / 2, rh = (axis ? hw : hd) * (1.25 + rnd() * .45);
    const wall = col(pick(rnd, WALLS)), wood = col(pick(rnd, WOODS)), rc = tint(col(pick(rnd, ROOFS)), .9 + rnd() * .25);
    const shut = col(pick(rnd, SHUTS)), stone = col(pick(rnd, STONES)), j = .3;
    c.stone.box(-hw + j, 0, -hd + j, hw - j, gh, hd - j, stone, 0);
    c.plain.box(-hw, gh, -hd, hw, H, hd, wall, 2);
    const low = faces(hw - j, hd - j), up = faces(hw, hd);
    for (let i = 0; i < 4; i++) {
      const f = up[i], W = f.w, rich = i === 0;
      const n = Math.max(1, Math.floor((W * 2 - .8) / (rich ? 2.3 : 3.2))), step = W * 2 / n;
      for (let k = 0; k < floors - 1; k++) {
        const y = gh + k * fh;
        slab(c.plain, f, -W - .06, y - .02, W + .06, y + .26, 0, .12, wood);
        for (let q = 0; q <= n; q++) {
          const u = clamp(-W + q * step, -W + .12, W - .12);
          plate(c.plain, f, u - .12, y + .2, u + .12, y + fh, .05, wood);
        }
        for (let q = 0; q < n; q++) {
          const u = -W + (q + .5) * step;
          windowOn(c, f, u, y + .95, .92, 1.3, wood, rich && step > 2 ? shut : null, rnd, rich);
          if (rich && rnd() < .5) {                            // écharpes de colombage
            const s = rnd() < .5 ? 1 : -1, a = u - s * step * .42, b = u + s * step * .42;
            const [l, r, vl, vr] = s > 0 ? [a, b, y + .28, y + .78] : [b, a, y + .78, y + .28];
            c.plain.quad(f.p(l, vl, .04), f.p(r, vr, .04), f.p(r, vr + .18, .04), f.p(l, vl + .18, .04), wood);
          }
        }
      }
      slab(c.plain, f, -W - .06, H - .24, W + .06, H, 0, .12, wood);
    }
    const f0 = low[0], du = (rnd() - .5) * (w - 4);
    slab(c.plain, f0, du - .78, 0, du + .78, 2.5, 0, .1, wood);
    plate(c.plain, f0, du - .6, .1, du + .6, 2.35, .13, shut);
    c.stone.box(du - .9, 0, hd - j, du + .9, .2, hd + .5, stone, 1);
    for (const s of [-1, 1]) { const u = du + s * 2.3; if (Math.abs(u) < hw - 1.2) windowOn(c, f0, u, 1.1, 1.3, 1.25, wood, null, rnd, true); }
    if (rnd() < .3) {                                          // auvent de boutique
      const cw = 1.7, cc = [shut, col('#f6efdf')];
      for (let i = 0; i < 6; i++) {
        const a = du - cw + i * cw / 3, b = a + cw / 3, A = f0.p(a, 2.5, 1.5), B = f0.p(b, 2.5, 1.5), C = f0.p(b, 3.1, 0), D = f0.p(a, 3.1, 0);
        c.plain.quad(A, B, C, D, cc[i % 2]); c.plain.quad(D, C, B, A, tint(cc[i % 2], .6));
      }
    }
    const { S, y0 } = roof(c, hw, hd, H, rh, axis, rc, wall, rnd);
    for (const e of axis ? [1] : []) windowOn(c, up[0], 0, H + rh * .14, .85, 1.1, wood, null, rnd, true);
    if (!axis && w > 8) for (const u of w > 10.5 ? [-w * .24, w * .24] : [0]) {   // lucarnes
      const t = .62, zf = S * t, yb = y0 + rh * roofShape(t) - .1, yt = yb + 1.7, zb = S * .22, yr = yt + .9;
      const f = { p: (a, v, dd) => [u + a, v, zf + dd] };
      plate(c.plain, f, -.85, yb, .85, yt, 0, wall);
      c.plain.tri([u - .85, yt, zf], [u + .85, yt, zf], [u, yr, zf], wall);
      c.plain.quad([u + .85, yb, zf], [u + .85, yb, zb], [u + .85, yt, zb], [u + .85, yt, zf], wall);
      c.plain.quad([u - .85, yb, zb], [u - .85, yb, zf], [u - .85, yt, zf], [u - .85, yt, zb], wall);
      c.tile.quad([u + 1.1, yt - .2, zf + .3], [u + 1.1, yt - .2, zb - .6], [u, yr, zb - .6], [u, yr, zf + .3], rc, 1.4, 1.4);
      c.tile.quad([u - 1.1, yt - .2, zb - .6], [u - 1.1, yt - .2, zf + .3], [u, yr, zf + .3], [u, yr, zb - .6], rc, 1.4, 1.4);
      windowOn(c, f, 0, yb + .35, .8, 1, wood, null, rnd, true);
    }
    const cx = (rnd() - .5) * w * .5, cz = (rnd() - .5) * d * .4, ct = H + rh + .8;
    c.stone.box(cx - .45, H, cz - .45, cx + .45, ct, cz + .45, tint(stone, .9), 1);
    c.plain.box(cx - .55, ct, cz - .55, cx + .55, ct + .2, cz + .55, wood, 3);
    const ca = Math.cos(phi), sa = Math.sin(phi);
    if (rnd() < .22) chimneys.push([x + cx * ca + cz * sa, ct + .4, z - cx * sa + cz * ca]);
    houses++;
    return addSolid({ t: 0, kind: 'house', x, z, c: ca, s: sa, hw: hw + .15, hd: hd + .15, axis, span: S, eave: y0, rh, alive: true, chunk: c, from, to: KEYS.map(k => c[k].count) });
  }

  function roundTower(c, x, z, r, h, rc, stone, wood, rnd, roofK = 1.5) {
    frame(c, x, z, rnd() * 3);
    c.stone.lathe(0, 0, [[r * 1.12, 0], [r, h * .18], [r * .96, h]], 14, stone);
    c.plain.lathe(0, 0, [[r * .96, h], [r * 1.18, h + .7], [r * 1.18, h + 3.2]], 14, [wood, col('#f0e2c6')]);
    c.tile.lathe(0, 0, [[r * 1.38, h + 2.9], [r * .86, h + 3 + r * roofK * .5], [0, h + 3 + r * roofK * 1.75]], 14, rc);
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * TAU, f = { p: (u, v, d) => { const R2 = r * 1.17 + d, cA = Math.cos(a), sA = Math.sin(a); return [cA * R2 + sA * u, v, sA * R2 - cA * u]; } };
      windowOn(c, f, 0, h + 1.15, .9, 1.3, wood, null, rnd, false);
    }
    const H = h + 3, rr = r * 1.3;
    return addSolid({ t: 1, x, z, r: r * 1.15, h: H, top: d => H + r * roofK * 1.75 * roofShape(d / rr) });
  }
  function tree(c, x, z, s, rnd, leaf) {
    frame(c, x, z, rnd() * 6);
    c.plain.lathe(0, 0, [[.42 * s, 0], [.26 * s, 1.6 * s], [.18 * s, 3.4 * s]], 6, col('#6b4a46'));
    const L = col(leaf || pick(rnd, ['#f0a3b4', '#f4bcc2', '#ee8fa6', '#8fae55', '#e9b55a']));
    c.plain.ground = false;
    for (let i = 0; i < 4; i++) addRock(c.plain, (rnd() - .5) * 2.2 * s, (3.4 + rnd() * 1.5) * s, (rnd() - .5) * 2.2 * s, 1.55 * s, 1.25 * s, 1.55 * s, rnd() * 99, tint(L, .9 + i * .05), tint(L, 1.18), .14);
    c.plain.ground = true;
  }
  function grandTree(c, x, z, rnd) {       // le Vieil Aulne : tronc noueux, branches, houppier en bouquets
    frame(c, x, z, 0); const bark = col('#6b4a46'), P = c.plain; P.ground = false;
    P.lathe(0, 0, [[3.4, 0], [2.1, 1.6], [1.6, 6], [1.3, 11], [.7, 17]], 9, bark);
    const leaf = ['#e98f6e', '#f0a67c', '#f3bd8a', '#dd7f6a'].map(col);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, r = 5 + (i % 3) * 1.7, y = 12 + (i % 4) * 2.1, cA = Math.cos(a), sA = Math.sin(a), y0 = 7 + (i % 4);
      for (const q of [0, 1.57]) { const dx = q ? 0 : -sA * .3, dz = q ? 0 : cA * .3, dy = q ? .35 : 0, A = [cA - dx, y0 - dy, sA - dz], B = [cA + dx, y0 + dy, sA + dz], C = [cA * r, y, sA * r]; P.tri(A, B, C, bark); P.tri(B, A, C, bark); }
      for (let k = 0; k < 4; k++) { const s = 1.5 + rnd() * 1.1, l = leaf[(i + k) % 4]; addRock(P, cA * r + (rnd() - .5) * 4.4, y + 1 + (rnd() - .4) * 3, sA * r + (rnd() - .5) * 4.4, s * 1.15, s * .8, s * 1.15, rnd() * 99, l, tint(l, 1.2), .16); }
    }
    for (let k = 0; k < 9; k++) { const s = 1.8 + rnd() * 1.1, l = leaf[k % 4]; addRock(P, (rnd() - .5) * 6, 18 + rnd() * 3.5, (rnd() - .5) * 6, s * 1.2, s * .85, s * 1.2, rnd() * 99, l, tint(l, 1.2), .16); }
    P.ground = true;
  }
  function lamp(c, x, z) {
    frame(c, x, z, 0);
    c.plain.box(-.09, 0, -.09, .09, 3.4, .09, col('#38454f'), 0);
    c.plain.box(-.24, 3.35, -.24, .24, 3.45, .24, col('#38454f'));
    c.glow.box(-.19, 3.45, -.19, .19, 3.95, .19, { r: .02, g: .5, b: 0 });
    c.plain.lathe(0, 0, [[.36, 3.95], [0, 4.35]], 6, col('#38454f'));
    lamps.push([x, 3.7, z]);
  }

  /* ---------- Génération ---------- */
  function generate() {
    const rnd = rng(20417);
    const sectors = [...Array(20)].map(makeChunk);
    flags = new Batch(); flags.ground = false;
    const chunkAt = (x, z) => sectors[Math.floor(((Math.atan2(z, x) + TAU) % TAU) / TAU * 10) % 10 + (Math.hypot(x, z) > 99 ? 10 : 0)];
    const mid = k => gateAngle(k) + TAU / GATES / 2;
    const clear = [];
    for (let k = 0; k < GATES; k++) {
      clear.push([Math.cos(mid(k)) * 63, Math.sin(mid(k)) * 63, 15.5]);
      clear.push([Math.cos(mid(k)) * 139, Math.sin(mid(k)) * 139, 14]);
    }

    const rows = [[37, -1], [57, -1], [69, 1], [86, 1], [113, -1], [133, -1], [145, 1]];
    for (const [r, face] of rows) {
      let a = rnd();
      const end = a + TAU;
      while (a < end) {
        const w = 7.4 + rnd() * 5, d = 9 + rnd() * 1.6, da = w / (r - 4.7);
        if (a + da > end) break;
        const m = a + da / 2, x = Math.cos(m) * r, z = Math.sin(m) * r;
        const e = [a, a + da].map(q => avenue(Math.cos(q) * r, Math.sin(q) * r));
        if (Math.min(...e, avenue(x, z)) < AV + 1.2) { a += .6 / r; continue; }
        if (clear.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + w * .4)) { a += 1 / r; continue; }
        house(chunkAt(x, z), x, z, Math.PI / 2 - m + (face < 0 ? Math.PI : 0) + (rnd() - .5) * .05, w, d, rnd);
        a += da + (rnd() < .16 ? 3 + rnd() * 2 : .12) / r;
      }
    }

    /* Cinq repères, un par quartier */
    const S0 = col(STONES[0]), S2 = col(STONES[2]), W0 = col(WOODS[1]);
    const at = (k, r) => { const a = mid(k); return [Math.cos(a) * r, Math.sin(a) * r]; };
    {                                                          // Halle à l'horloge
      const [x, z] = at(0, 63), c = chunkAt(x, z);
      roundTower(c, x, z, 4.4, 27, col('#7d4a72'), S2, W0, rnd, 1.9);
      for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; tree(c, x + Math.cos(a) * 10, z + Math.sin(a) * 10, 1.1, rnd); }
    }
    {                                                          // Observatoire
      const [x, z] = at(1, 63), c = chunkAt(x, z); frame(c, x, z, 0);
      c.stone.lathe(0, 0, [[9, 0], [8.4, 12]], 20, S0);
      c.plain.lathe(0, 0, [[8.4, 12], [9.2, 12.4], [9.2, 13.4], [8, 13.4]], 20, W0);
      c.tile.lathe(0, 0, [[8, 13.4], [7.5, 16.2], [5.7, 19.2], [3, 21.2], [0, 22]], 20, col('#3c7f9c'));
      c.plain.box(-.8, 17, 3, .8, 18.8, 11, col('#d6a24a'));
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, f = { p: (u, v, d) => { const q = 8.75 - v * .05 + d, cA = Math.cos(a), sA = Math.sin(a); return [cA * q + sA * u, v, sA * q - cA * u]; } }; windowOn(c, f, 0, 5, 1.2, 3, W0, null, rnd, false); }
      addSolid({ t: 1, x, z, r: 9, h: 13.4, top: d => 13.4 + Math.sqrt(Math.max(0, 1 - (d / 8.6) ** 2)) * 8.4 });
    }
    {                                                          // Marché couvert
      const [x, z] = at(2, 63), c = chunkAt(x, z);
      for (let i = 0; i < 11; i++) {
        const a = i / 11 * TAU, rr = i % 2 ? 11 : 6, sx = x + Math.cos(a) * rr, sz = z + Math.sin(a) * rr, cc = col(SHUTS[i % 6]);
        frame(c, sx, sz, a);
        c.plain.box(-1.4, 0, -.8, 1.4, 1, .8, col('#8a6144'));
        for (const u of [-1.5, 1.5]) for (const v of [-1, 1]) c.plain.box(u - .06, 0, v - .06, u + .06, 2.5, v + .06, W0, 0);
        for (let q = 0; q < 6; q++) { const u = -1.8 + q * .6, k = q % 2 ? col('#f6efdf') : cc; c.plain.quad([u, 2.4, 1.4], [u + .6, 2.4, 1.4], [u + .6, 3.1, -1.2], [u, 3.1, -1.2], k); c.plain.quad([u, 3.1, -1.2], [u + .6, 3.1, -1.2], [u + .6, 2.4, 1.4], [u, 2.4, 1.4], tint(k, .6)); }
        for (let q = 0; q < 5; q++) c.plain.box(-1.2 + q * .5, 1, -.5, -.85 + q * .5, 1.3, .5, col(pick(rnd, ['#e0684f', '#e4a93c', '#7ea24c', '#c4517a'])));
        addSolid({ t: 1, x: sx, z: sz, r: 1.7, h: 2.9 });
      }
      roundTower(c, x, z, 2.2, 19, col('#8c4e63'), S2, W0, rnd, 2);
    }
    {                                                          // Silos du grenier
      const [x, z] = at(3, 63), c = chunkAt(x, z);
      [[-5, -4, 24], [5.5, -2, 19], [-.5, 6.5, 28]].forEach(([a, b, h], i) => roundTower(c, x + a, z + b, 3.8, h, col(['#3a9a7a', '#56639c', '#2f8f86'][i]), S2, W0, rnd, 1.3));
    }
    {                                                          // Le Vieil Aulne
      const [x, z] = at(4, 63), c = chunkAt(x, z); grandTree(c, x, z, rnd);
      addSolid({ t: 1, x, z, r: 2, h: 16 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; frame(c, x + Math.cos(a) * 8, z + Math.sin(a) * 8, -a); c.plain.box(-.3, 0, -1.2, .3, .55, 1.2, col('#8a6144')); }
    }
    for (let k = 0; k < GATES; k++) {                          // placettes du bas
      const [x, z] = at(k, 139), c = chunkAt(x, z); frame(c, x, z, 0);
      c.stone.lathe(0, 0, [[2.3, 0], [2.3, .9], [1.9, .9], [1.9, .3], [0, .3]], 12, S0);
      for (const u of [-1.9, 1.9]) c.plain.box(u - .12, .9, -.12, u + .12, 3.2, .12, W0);
      c.tile.lathe(0, 0, [[2.6, 3.1], [0, 4.8]], 6, col(ROOFS[k + 1]));
      addSolid({ t: 1, x, z, r: 2.3, h: 4 });
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + k; tree(c, x + Math.cos(a) * 9, z + Math.sin(a) * 9, 1 + rnd() * .5, rnd); }
    }

    /* Quais, avenues : arbres, réverbères, fanions, barques */
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * TAU, r = i % 2 ? 92.4 : 105.8, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (avenue(x, z) > AV + 3) i % 4 < 2 ? lamp(chunkAt(x, z), x, z) : tree(chunkAt(x, z), x, z, .8 + rnd() * .3, rnd);
      if (i % 3 === 0) {
        const q = a + .05, bx = Math.cos(q) * 101.6, bz = Math.sin(q) * 101.6;
        if (avenue(bx, bz) > AV + 5) {
          const c = chunkAt(bx, bz); frame(c, bx, bz, -q);
          const cc = col(pick(rnd, SHUTS)); c.plain.ground = false;
          c.plain.quad([-.9, WATER + .5, 2], [-.9, WATER + .5, -2], [-.5, WATER - .2, -1.6], [-.5, WATER - .2, 1.6], cc);
          c.plain.quad([.9, WATER + .5, -2], [.9, WATER + .5, 2], [.5, WATER - .2, 1.6], [.5, WATER - .2, -1.6], cc);
          for (const s of [1, -1]) { c.plain.tri([-.9, WATER + .5, 2 * s], [.9, WATER + .5, 2 * s], [0, WATER + .7, 3.1 * s], cc); c.plain.tri([.9, WATER + .5, 2 * s], [-.9, WATER + .5, 2 * s], [0, WATER + .7, 3.1 * s], cc); }
          c.plain.box(-.8, WATER + .1, -1.9, .8, WATER + .2, 1.9, col('#8a6144')); c.plain.box(-.8, WATER + .3, -.2, .8, WATER + .45, .2, W0); c.plain.ground = true;
        }
      }
    }
    for (let k = 0; k < GATES; k++) {
      const [ux, uz] = axes[k];
      for (const r of [33, 50, 78, 122, 154]) for (const s of [-1, 1]) lamp(chunkAt(ux * r, uz * r), ux * r - uz * s * 7.6, uz * r + ux * s * 7.6);
      for (const r of [60, 72, 112, 136]) {                     // fanions tendus entre les façades
        const F = flags; F.frame(ux * r, 0, uz * r, -gateAngle(k));
        const y = u => 9.2 - 1.9 * (1 - (u / 10) ** 2);
        for (let i = 0; i < 14; i++) {
          const u = -10 + i * 20 / 14, v = u + 20 / 14, q = col(SHUTS[(i + r) % 6]), m = (u + v) / 2;
          F.quad([0, y(u) - .05, u], [0, y(v) - .05, v], [0, y(v), v], [0, y(u), u], W0);
          F.tri([0, y(u), u + .2], [0, y(v), v - .2], [0, y(m) - .95, m], q);
        }
      }
    }

    /* Remparts */
    const ring = [...Array(10)].map(makeChunk), SEG = 120, WS = col('#9d9490'), WD = col('#7f7a80');
    for (let i = 0; i < SEG; i++) {
      const a0 = i / SEG * TAU, a1 = (i + 1) / SEG * TAU, m = (a0 + a1) / 2, c = ring[Math.floor(i / SEG * 10)].stone, H = R.wallH;
      frame(ring[Math.floor(i / SEG * 10)], 0, 0, 0);
      const P = (r, a, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
      if (inGate(Math.cos(m) * 169, Math.sin(m) * 169)) continue;
      const wI = TAU * R.wallIn / SEG;
      c.quad(P(R.wallIn, a0, 0), P(R.wallIn, a1, 0), P(R.wallIn, a1, H), P(R.wallIn, a0, H), WS, wI, H);
      c.quad(P(R.wallOut + 2.5, a1, -2), P(R.wallOut + 2.5, a0, -2), P(R.wallOut, a0, H), P(R.wallOut, a1, H), WD, wI, H);
      c.quad(P(R.wallIn, a0, H), P(R.wallIn, a1, H), P(R.wallOut, a1, H), P(R.wallOut, a0, H), WS, wI, 8);
      for (const [r, n] of [[R.wallOut - .4, 2]]) for (let q = 0; q < n; q++) {   // merlons arrondis
        const b0 = lerp(a0, a1, (q + .15) / n), b1 = lerp(a0, a1, (q + .7) / n), rr = r - .9;
        c.quad(P(rr, b0, H), P(rr, b1, H), P(rr, b1, H + 1.7), P(rr, b0, H + 1.7), WS);
        c.quad(P(r, b1, H), P(r, b0, H), P(r, b0, H + 1.7), P(r, b1, H + 1.7), WD);
        c.quad(P(rr, b0, H + 1.7), P(rr, b1, H + 1.7), P(r, b1, H + 1.7), P(r, b0, H + 1.7), WS);
        c.quad(P(r, b0, H), P(rr, b0, H), P(rr, b0, H + 1.7), P(r, b0, H + 1.7), WD); c.quad(P(rr, b1, H), P(r, b1, H), P(r, b1, H + 1.7), P(rr, b1, H + 1.7), WD);
      }
      const pl = ring[Math.floor(i / SEG * 10)].plain;           // galerie de bois et lierre
      pl.ground = false;
      const wood = col('#6a4636'), y = H - 7;
      pl.quad(P(R.wallIn - 2.2, a0, y), P(R.wallIn - 2.2, a1, y), P(R.wallIn, a1, y), P(R.wallIn, a0, y), wood);
      pl.quad(P(R.wallIn, a0, y - .3), P(R.wallIn, a1, y - .3), P(R.wallIn - 2.2, a1, y - .3), P(R.wallIn - 2.2, a0, y - .3), tint(wood, .6));
      pl.quad(P(R.wallIn - 2.2, a0, y - .3), P(R.wallIn - 2.2, a1, y - .3), P(R.wallIn - 2.2, a1, y), P(R.wallIn - 2.2, a0, y), wood);
      pl.quad(P(R.wallIn - 2.2, a0, y + 1), P(R.wallIn - 2.2, a1, y + 1), P(R.wallIn - 2.2, a1, y + 1.15), P(R.wallIn - 2.2, a0, y + 1.15), wood);
      const pa = a0 + .002; pl.quad(P(R.wallIn - 2.2, pa, y - .3), P(R.wallIn - 2.2, pa + .0016, y - .3), P(R.wallIn - 2.2, pa + .0016, y + 3.2), P(R.wallIn - 2.2, pa, y + 3.2), wood);
      pl.quad(P(R.wallIn - 2.6, a0, y + 2.9), P(R.wallIn - 2.6, a1, y + 2.9), P(R.wallIn, a1, y + 4), P(R.wallIn, a0, y + 4), col(i % 10 < 5 ? '#2f8f86' : '#3c7f9c'));
      if (i % 3 === 0) { const h = 5 + rnd() * 10; for (let q = 0; q < 4; q++) addRock(pl, ...P(R.wallIn - .1, lerp(a0, a1, rnd()), h * (q + .5) / 4), 1.5, h / 5, 1.5, rnd() * 50, col('#5d8a5a'), col('#86a851'), .3); }
      pl.ground = true;
    }
    for (let k = 0; k < GATES; k++) {
      const g = gateAngle(k), da = (AV + 3.6) / 169;
      for (const s of [-1, 1]) { const x = Math.cos(g + s * da) * 169, z = Math.sin(g + s * da) * 169; roundTower(ring[Math.floor(((Math.atan2(z, x) + TAU) % TAU) / TAU * 10) % 10], x, z, 5.4, 34, col(ROOFS[(k * 2) % 7]), WS, W0, rnd, 1.4); }
      const m = mid(k), x = Math.cos(m) * 169, z = Math.sin(m) * 169, c = ring[Math.floor(((m + TAU) % TAU) / TAU * 10) % 10];
      roundTower(c, x, z, 5.8, 32, col(ROOFS[(k + 2) % 7]), col('#f0e2c6'), W0, rnd, 1.1);   // moulin
      const b = new Batch(); b.ground = false;
      for (let i = 0; i < 4; i++) {
        const q = i / 4 * TAU, cA = Math.cos(q), sA = Math.sin(q), P = (u, v, w) => [cA * u - sA * v, sA * u + cA * v, w];
        const plank = (u0, v0, u1, v1, w, cc) => { b.quad(P(u0, v0, w), P(u1, v0, w), P(u1, v1, w), P(u0, v1, w), cc); b.quad(P(u1, v0, w), P(u0, v0, w), P(u0, v1, w), P(u1, v1, w), cc); };
        plank(-.25, 0, .25, 16, .06, W0);
        for (let p = 0; p < 6; p++) plank(.25, 3 + p * 2.15, 3.2, 4.95 + p * 2.15, 0, p % 2 ? col('#f6efdf') : col(SHUTS[k]));
      }
      const sails = new THREE.Mesh(b.geometry(), null); sails.userData.double = true;
      sails.position.set(Math.cos(m) * 161.6, 34, Math.sin(m) * 161.6); sails.rotation.order = 'YXZ'; sails.rotation.y = Math.atan2(-Math.cos(m), -Math.sin(m));
      spinners.push(sails); group.add(sails);
    }

    /* Le Grand Carillon, au centre */
    const hub = makeChunk(); frame(hub, 0, 0, 0);
    const CW = col('#efe0c8'), G = col('#2f8f86'), BR = col('#d6a24a');
    hub.stone.lathe(0, 0, [[12.5, 0], [12.5, .6], [10.5, .6], [10.5, 1.2], [0, 1.2]], 32, S2);
    hub.stone.lathe(0, 0, [[8, 1.2], [6.6, 7], [6.2, 31]], 8, CW);
    for (let i = 0; i < 8; i++) {
      const a = (i + .5) / 8 * TAU, f = { p: (u, v, d) => { const q = lerp(6.15, 5.72, (v - 7) / 24) + d, cA = Math.cos(a), sA = Math.sin(a); return [cA * q + sA * u, v, sA * q - cA * u]; } };
      for (const y of [9, 16, 23]) windowOn(hub, f, 0, y, 1.1, 3.4, W0, null, rnd, false);
      const e = i / 8 * TAU; frame(hub, Math.cos(e) * 6.5, Math.sin(e) * 6.5, -e);
      hub.plain.box(-.5, 31, -.5, .5, 40, .5, CW, 0); hub.plain.box(-.42, 6, -.42, .42, 31, .42, tint(CW, .82), 1); frame(hub, 0, 0, 0);
    }
    hub.plain.lathe(0, 0, [[6.2, 30], [8.2, 31], [8.2, 32], [7.7, 32], [7.7, 31.2], [0, 31.2]], 16, [BR, CW]);
    hub.plain.lathe(0, 0, [[0, 39.6], [7.8, 39.6], [7.8, 41]], 16, [tint(CW, .7), CW]);
    hub.tile.lathe(0, 0, [[9, 40.6], [5.4, 45], [3.1, 50], [1.4, 56], [0, 64]], 16, G);
    hub.plain.lathe(0, 0, [[.25, 62], [.25, 68], [0, 68.6]], 6, BR);
    addSolid({ t: 1, x: 0, z: 0, r: 8, h: 41, kind: 'tower', top: d => d < 1.4 ? 56 : d < 3.1 ? 50 : d < 5.4 ? 45 : 41 });
    const bb = new Batch(); bb.ground = false;
    bb.lathe(0, 0, [[3.3, -5], [3.5, -4.6], [2.7, -3.4], [2.1, -1.6], [1.5, -.5], [0, 0]], 18, [BR, tint(BR, 1.15), BR, tint(BR, 1.2), BR]);
    bb.lathe(0, 0, [[0, -5.6], [.55, -5.3], [.5, -4.7], [.1, -4.4], [.1, -1]], 8, tint(BR, .6));
    bell = new THREE.Mesh(bb.geometry(), null); bell.userData.double = true; bell.position.y = 38.6; bell.userData.swing = 0; group.add(bell);

    ground(makeChunk(), rnd);
  }

  function ground(c, rnd) {
    frame(c, 0, 0, 0);
    const b = new Batch(), g = new Batch(); b.ground = g.ground = false; c.ground = b; c.earth = g;
    const cob = col('#b3a59f'), cob2 = col('#c6b6a6'), earth = col('#a39a78'), grass = col('#86a05c'), quay = col('#cdbda8');
    const bands = [[12, 30, cob2], [30, 42, cob], [42, 52, cob2], [52, 74, cob], [74, 81, cob2], [81, 91, cob], [91, 94, quay], [104, 107.5, quay], [107.5, 118, cob], [118, 128, cob2], [128, 150, cob], [150, 158, cob2], [158, 166, grass], [166, 178, earth], [178, 200, grass], [200, 222, grass]];
    const N = 120, P = (r, a, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r];
    const flat = (B, r0, r1, a0, a1, y0, y1, cc) => {
      const A = P(r0, a0, y0), Bb = P(r0, a1, y0), C = P(r1, a1, y1), D = P(r1, a0, y1), uv = p => [p[0], p[2]];
      B.tri(A, Bb, C, cc, uv(A), uv(Bb), uv(C)); B.tri(A, C, D, cc, uv(A), uv(C), uv(D));
    };
    for (let i = 0; i < N; i++) {
      const a0 = i / N * TAU, a1 = (i + 1) / N * TAU;
      for (const [r0, r1, cc] of bands) flat(r1 > 158 ? g : b, r0, r1, a0, a1, 0, 0, tint(cc, .93 + rnd() * .12));
      for (const [r0, y0, r1, y1] of [[222, 0, 231, -4], [231, -4, 240, -16], [240, -16, 256, -46]]) flat(g, r0, r1, a0, a1, y0, y1, tint(col('#7d8a66'), .8 + rnd() * .2));
      flat(b, 94, 104, a0, a1, BED, BED, col('#5c7c7c'));
      c.stone.ground = false;
      c.stone.quad(P(94, a1, BED), P(94, a0, BED), P(94, a0, .5), P(94, a1, .5), col('#b0a595'), 5, 3); c.stone.quad(P(104, a0, BED), P(104, a1, BED), P(104, a1, .5), P(104, a0, .5), col('#b0a595'), 5, 3);
      c.stone.quad(P(93.4, a0, .5), P(93.4, a1, .5), P(94, a1, .5), P(94, a0, .5), quay, 5, .6); c.stone.quad(P(104, a0, .5), P(104, a1, .5), P(104.6, a1, .5), P(104.6, a0, .5), quay, 5, .6);
    }
    for (let k = 0; k < GATES; k++) {                          // avenues pavées et ponts
      const phi = -gateAngle(k); b.frame(0, 0, 0, phi); frame(c, 0, 0, phi);
      const strip = (x0, x1, h, y, cc) => { const q = [[x0, y, h], [x1, y, h], [x1, y, -h], [x0, y, -h]]; b.tri(q[0], q[1], q[2], cc, [x0, h], [x1, h], [x1, -h]); b.tri(q[0], q[2], q[3], cc, [x0, h], [x1, -h], [x0, -h]); };
      for (let x = 27; x < 200; x += 8) strip(x, x + 8, 6, .05, tint(col('#dccab4'), .95 + rnd() * .08));
      strip(93, 105, 10, .03, col('#cdbda8'));
      for (const s of [-1, 1]) {
        const z = s * 10, N2 = 10, B2 = c.stone, Q = (x, y) => [x, y, z];
        for (let i = 0; i < N2; i++) {
          const x0 = 94 + i, x1 = x0 + 1, y = x => BED + Math.sqrt(Math.max(0, 25 - (x - 99) ** 2)) * .4;
          for (const e of [1, -1]) e > 0 ? B2.quad(Q(x0, y(x0)), Q(x1, y(x1)), Q(x1, .1), Q(x0, .1), S_(0)) : B2.quad(Q(x1, y(x1)), Q(x0, y(x0)), Q(x0, .1), Q(x1, .1), S_(0));
        }
        B2.box(92, 0, z - .35, 106, 1.15, z + .35, S_(2));
        for (const x of [92, 106]) { B2.box(x - .6, 0, z - .6, x + .6, 1.9, z + .6, S_(0)); c.glow.box(x - .3, 1.9, z - .3, x + .3, 2.6, z + .3, { r: .02, g: .5, b: 0 }); c.plain.lathe(x, z, [[.55, 2.6], [0, 3.1]], 6, col('#38454f')); const cA = Math.cos(phi), sA = Math.sin(phi); lamps.push([x * cA + z * sA, 2.3, -x * sA + z * cA]); }
      }
    }
  }
  const S_ = i => col(STONES[i]);

  /* ---------- Matières et maillages ---------- */
  function build(scene) {
    generate();
    const tiles = paintTexture(128, (g, s) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, s, s);
      for (let y = 0; y < 4; y++) for (let x = -1; x < 5; x++) {
        const px = (x + (y % 2) * .5) * 32, py = y * 32, v = 205 + ((x * 37 + y * 91 + 400) % 50);
        g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 32, py); g.lineTo(px + 32, py + 16); g.arc(px + 16, py + 16, 16, 0, Math.PI); g.fill();
        g.strokeStyle = 'rgba(40,30,70,.42)'; g.lineWidth = 2.5; g.beginPath(); g.arc(px + 16, py + 15, 15.5, 0, Math.PI); g.stroke();
      }
    }); tiles.repeat.set(.42, .42);
    const block = (rowsN, gap) => (g, s) => {
      g.fillStyle = `rgba(${gap})`; g.fillRect(0, 0, s, s); const h = s / rowsN, rn = rng(5);
      for (let y = 0; y < rowsN; y++) for (let x = -1; x < 4; x++) {
        const w = s / 3, px = (x + (y % 2) * .5) * w, v = 212 + rn() * 43 | 0; g.fillStyle = `rgb(${v},${v - 3},${v - 6})`;
        g.beginPath(); g.roundRect(px + 2, y * h + 2, w - 4, h - 4, 5); g.fill();
      }
    };
    const stones = paintTexture(128, block(4, '150,142,150,1')); stones.repeat.set(.3, .3);
    const cobbles = paintTexture(128, block(5, '150,138,138,1')); cobbles.repeat.set(.36, .36);
    const L = o => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
    const PO = { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 };
    mats = { plain: L({}), stone: L({ map: stones }), tile: L({ map: tiles, side: THREE.DoubleSide }), double: L({ side: THREE.DoubleSide }), ground: L({ map: cobbles, ...PO }), earth: L(PO) };
    glowMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { night: { value: 0 } }]), fog: true, vertexColors: true,
      vertexShader: '#include <fog_pars_vertex>\nvarying vec3 vC;void main(){vC=color;vec4 mvPosition=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: `#include <fog_pars_fragment>
        uniform float night;varying vec3 vC;
        void main(){float on=smoothstep(vC.r-.06,vC.r+.06,night*1.02-.05);
        vec3 day=mix(vec3(.10,.19,.26),vec3(.28,.40,.45),vC.g);vec3 lit=mix(vec3(1.,.52,.16),vec3(1.,.74,.34),vC.g);
        gl_FragColor=vec4(mix(day,lit,on),1.);
        #include <fog_fragment>
        #include <colorspace_fragment>
        }`
    });
    mats.glow = glowMat;
    for (const c of chunks) {
      c.mesh = {};
      for (const k of [...KEYS, 'ground', 'earth']) {
        if (!c[k] || !c[k].count) { c[k] = null; continue; }
        const m = new THREE.Mesh(c[k].geometry(), mats[k]); c[k] = null; c.mesh[k] = m;
        m.castShadow = k !== 'glow' && k !== 'ground' && k !== 'earth'; m.receiveShadow = k !== 'glow'; m.matrixAutoUpdate = false; group.add(m);
      }
    }
    /* Les fanions s'effacent quand la caméra passe tout près. */
    const fm = L({ side: THREE.DoubleSide });
    fm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('void main() {', 'void main() {\n if (gl_FragCoord.w > .1) discard;'); };
    group.add(new THREE.Mesh(flags.geometry(), fm));
    for (const m of [...spinners, bell]) { m.material = mats.double; m.castShadow = true; }

    const ripple = paintTexture(128, (g, s) => {
      g.fillStyle = '#9fb9bd'; g.fillRect(0, 0, s, s); const rn = rng(9);
      for (let i = 0; i < 46; i++) { const x = rn() * s, y = rn() * s, w = 10 + rn() * 26; g.strokeStyle = `rgba(255,255,255,${.15 + rn() * .5})`; g.lineWidth = 1 + rn() * 1.6; for (const o of [0, -s]) { g.beginPath(); g.moveTo(x + o, y); g.quadraticCurveTo(x + o + w / 2, y - 4, x + o + w, y); g.stroke(); } }
    }); ripple.repeat.set(.16, .16);
    waterMat = new THREE.MeshLambertMaterial({ color: '#4fb0b4', map: ripple, transparent: true, opacity: .9 });
    const wg = new THREE.RingGeometry(94, 104, 90, 1); const wp = wg.attributes.position, wu = wg.attributes.uv;
    for (let i = 0; i < wp.count; i++) wu.setXY(i, wp.getX(i), wp.getY(i));
    const water = new THREE.Mesh(wg, waterMat); water.rotation.x = -Math.PI / 2; water.position.y = WATER; water.receiveShadow = true; group.add(water);

    /* Halos des réverbères et fumées, calculés sur la carte graphique */
    const pts = (list, extra) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3)); if (extra) g.setAttribute('ph', new THREE.Float32BufferAttribute(extra, 1)); return g; };
    lampMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { night: { value: 0 }, px: { value: 800 } },
      vertexShader: 'uniform float px;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(180.,px*3.6/-p.z);}',
      fragmentShader: 'uniform float night;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.4);gl_FragColor=vec4(vec3(1.,.55,.2)*a*night*.9,1.);}'
    });
    group.add(new THREE.Points(pts(lamps), lampMat));
    const sp = [], ph = []; for (const c of chimneys) for (let i = 0; i < 5; i++) { sp.push(c); ph.push(i / 5 + c[0] * .013); }
    smokeMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, px: { value: 800 }, tint: { value: new THREE.Color('#ffffff') } },
      vertexShader: 'attribute float ph;uniform float t,px;varying float a;void main(){float k=fract(ph+t*.11);vec3 q=position+vec3(k*k*5.+sin(k*7.+ph*40.)*.5,k*9.,k*2.);vec4 p=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(160.,px*(1.+k*3.4)/-p.z);a=smoothstep(0.,.12,k)*(1.-k);}',
      fragmentShader: 'uniform vec3 tint;varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(tint,a*.42*smoothstep(1.,.35,d));\n#include <colorspace_fragment>\n}'
    });
    const smoke = new THREE.Points(pts(sp, ph), smokeMat); smoke.frustumCulled = false; group.add(smoke);
    scene.add(group);
    api.houses = houses;
  }

  /* ---------- Effondrement d'une maison ---------- */
  function smash(s) {
    if (!s.alive) return false;
    s.alive = false; s.flat = 1.1; lost++; api.lost = lost;
    const parts = KEYS.map((k, i) => s.chunk.mesh[k] && s.to[i] > s.from[i] ? { a: s.chunk.mesh[k].geometry.attributes, i0: s.from[i] * 3, i1: s.to[i] * 3 } : null).filter(Boolean);
    parts.forEach(p => p.src = p.a.position.array.slice(p.i0, p.i1));
    s.parts = parts; collapsing.push({ s, t: 0 });
    return true;
  }
  function settle(s, k) {
    const sink = lerp(1, .07, k), out = 1 + k * .16;
    for (const p of s.parts) {
      const arr = p.a.position.array;
      for (let i = 0; i < p.src.length; i += 3) {
        const x = p.src[i], y = p.src[i + 1], z = p.src[i + 2], n = Math.sin(x * 3.1 + y * 5.7 + z * 2.3);
        arr[p.i0 + i] = s.x + (x - s.x) * out + n * k * .5; arr[p.i0 + i + 1] = y * sink + Math.abs(n) * k * .7; arr[p.i0 + i + 2] = s.z + (z - s.z) * out - n * k * .5;
      }
      p.a.position.clearUpdateRanges(); p.a.position.addUpdateRange(p.i0, p.src.length); p.a.position.needsUpdate = true;
    }
  }
  function char(s, k) {
    for (const p of s.parts) {
      const c = p.a.color; if (!p.cs) p.cs = c.array.slice(p.i0, p.i1);
      for (let i = 0; i < p.cs.length; i++) c.array[p.i0 + i] = p.cs[i] * k;
      c.clearUpdateRanges(); c.addUpdateRange(p.i0, p.cs.length); c.needsUpdate = true;
    }
  }
  function rebuild() {                                         // nouvelle partie : la ville est réparée
    collapsing.length = 0;
    for (const s of solids) if (s.alive === false) { settle(s, 0); char(s, 1); s.alive = true; delete s.flat; s.parts = null; }
    lost = api.lost = 0;
  }

  function update(dt, time, night) {
    for (const m of spinners) m.rotation.z += dt * .5;
    bell.userData.swing = damp(bell.userData.swing, 0, .5, dt); bell.rotation.x = Math.sin(time * 3.2) * bell.userData.swing;
    glowMat.uniforms.night.value = lampMat.uniforms.night.value = night;
    smokeMat.uniforms.t.value = time; waterMat.map.offset.set(time * .012, time * .007);
    for (let i = collapsing.length - 1; i >= 0; i--) {
      const c = collapsing[i]; if (c.t === 0) char(c.s, .62);
      c.t += dt; const k = clamp(c.t / .95, 0, 1); settle(c.s, k * k); if (k >= 1) collapsing.splice(i, 1);
    }
  }
  const setPixels = h => { lampMat.uniforms.px.value = smokeMat.uniforms.px.value = h; };

  const api = { R, AV, GATES, WATER, axes, gateAngle, solids, near, avenue, groundAt, topOf, topAt, wallTop, inGate, ray, build, smash, rebuild, update, setPixels, houses: 0, lost: 0, ringBell: v => { bell.userData.swing = Math.max(bell.userData.swing, v); }, get smoke() { return smokeMat; } };
  return api;
})();
