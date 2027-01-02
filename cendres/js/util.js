/* Outils partagés : maths, hasard reproductible, chargement des fichiers. */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const wrapAngle = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const turnTo = (a, b, max) => a + clamp(wrapAngle(b - a), -max, max);
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = (rnd, list) => list[Math.floor(rnd() * list.length)];

/* Fichiers du jeu : en-tête JSON suivi de tampons bruts. */
const Files = (() => {
  const SIZES = {}; let got = 0, total = 1; const store = {};
  /* Les modèles « x.bin » voyagent en « x.json » : gzip puis base64, lisible par tout hébergeur. */
  async function unpack(buf) {
    const s = atob(JSON.parse(new TextDecoder().decode(buf)).gz), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i);
    return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  async function get(name, onProgress) {
    const r = await fetch('data/' + name.replace('.bin', '.json')); if (!r.ok) throw new Error(name + ' : ' + r.status);
    if (!r.body || !r.body.getReader) { const b = await r.arrayBuffer(); got += b.byteLength; onProgress(got / total); return b; }
    const rd = r.body.getReader(), parts = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got += value.length; onProgress(Math.min(1, got / total)); }
    const o = new Uint8Array(n); let p = 0; for (const q of parts) { o.set(q, p); p += q.length; } return o.buffer;
  }
  async function load(list, bytes, onProgress) {
    total = bytes; const q = list.slice(), run = async () => { while (q.length) { const n = q.shift(); const b = await get(n, onProgress); store[n] = n.endsWith('.bin') ? await unpack(b) : b; } };
    await Promise.all([...Array(6)].map(run));
  }
  function open(name) {
    const b = store[name], hl = new Uint32Array(b, 0, 1)[0], head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))); return { head, at: 4 + hl, buf: b };
  }
  async function image(name, w, h) {
    const bl = new Blob([store[name]], { type: 'image/jpeg' });
    let im; try { im = await createImageBitmap(bl); } catch { im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(bl); }); }
    w = w || im.width; h = h || im.height; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data; im.close && im.close(); delete store[name]; return d;
  }
  return { load, open, image, drop: n => delete store[n] };
})();
