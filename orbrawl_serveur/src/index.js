/* Serveur d'Orbrawl. Il ne connaît pas les règles du jeu : il réunit jusqu'à six joueurs dans un salon et fait passer leurs messages.
   Rien n'est enregistré : un salon disparaît quand le dernier joueur s'en va. */
import { DurableObject } from 'cloudflare:workers';

const PLACES = 6, LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ', MODES = ['bidou', 'boule', 'phares'];
const TAILLE_MAX = 9000, DEBIT_MAX = 45, SILENCE = 25000;
const code = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), x => LETTRES[x % LETTRES.length]).join('');
const texte = (s, n) => String(s ?? '').replace(/[^\p{L}\p{N} '’-]/gu, '').trim().slice(0, n);
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url), p = u.pathname.split('/').filter(Boolean);
    if (p[0] !== 'api') return env.JEU.fetch(req);
    if (p[1] === 'etat') return json({ orbrawl: 1 });
    /* Partie rapide : un salon public où il reste de la place, sinon un nouveau. */
    if (p[1] === 'rapide') { const m = u.searchParams.get('mode'); return MODES.includes(m) ? json({ code: await env.ACCUEIL.getByName('accueil').trouver(m) }) : json({ erreur: 'mode' }, 400); }
    if (p[1] === 'prive') return json({ code: code() });
    if (p[1] === 'salon' && /^[A-Z]{4}$/.test(p[2] || '') && req.headers.get('upgrade') === 'websocket') return env.SALONS.getByName(p[2]).fetch(req);
    return json({ erreur: 'inconnu' }, 404);
  },
};

/* Tient la liste des salons publics ouverts, un par mode autant que possible. */
export class Accueil extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.l = new Map(); }
  trouver(mode) {
    const t = Date.now(); let b = null;
    for (const [c, s] of this.l) { if (t - s.t > 90000) { this.l.delete(c); continue; } if (s.mode === mode && s.n + s.attendus.filter(x => t - x < 8000).length < PLACES && (!b || s.n > b.n)) b = { c, n: s.n }; }
    if (b) { this.l.get(b.c).attendus.push(t); return b.c; }
    const c = code(); this.l.set(c, { mode, n: 0, t, attendus: [t] }); return c;
  }
  noter(c, mode, n) { if (n) this.l.set(c, { mode, n, t: Date.now(), attendus: [] }); else this.l.delete(c); }
}

export class Salon extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.vus = new Map(); this.debit = new Map(); this.tNote = 0; }
  membres() { return this.ctx.getWebSockets().map(w => ({ w, ...(w.deserializeAttachment() || {}) })).filter(m => m.id && !m.parti).sort((a, b) => a.no - b.no); }
  /* L'hôte fait tourner les robots et l'objectif : c'est le plus ancien encore actif. */
  hote(l = this.membres()) { return (l.find(m => m.hote) || l[0] || {}).id; }

  async fetch(req) {
    const u = new URL(req.url), l = this.membres(), c = u.pathname.split('/').pop(), refus = l.length >= PLACES ? 'plein' : u.searchParams.has('rejoindre') && !l.length ? 'vide' : null, [a, b] = Object.values(new WebSocketPair());
    if (refus) { b.accept(); b.send('0|' + JSON.stringify({ k: 'refus', r: refus })); b.close(1000, refus); return new Response(null, { status: 101, webSocket: a }); }
    this.ctx.acceptWebSocket(b); const no = Math.max(0, ...l.map(m => m.no)) + 1, mode = u.searchParams.get('mode');
    b.serializeAttachment({ id: 'j' + no, no, code: c, public: u.searchParams.has('rapide'), mode: MODES.includes(mode) ? mode : 'bidou', nom: texte(u.searchParams.get('nom'), 16) || 'Joueur', tenue: texte(u.searchParams.get('tenue'), 16), hote: !l.length, t: Date.now() });
    this.annoncer(); return new Response(null, { status: 101, webSocket: a });
  }
  annoncer() {
    const l = this.membres(); if (!l.length) return; const h = this.hote(l);
    for (const m of l) { if (m.hote !== (m.id === h)) this.changer(m, { hote: m.id === h }); this.envoyer(m.w, '0|' + JSON.stringify({ k: 'salon', toi: m.id, hote: h, code: m.code, public: l[0].public, mode: l[0].mode, l: l.map(({ id, nom, tenue }) => ({ id, nom, tenue })) })); }
    if (l[0].public) this.env.ACCUEIL.getByName('accueil').noter(l[0].code, l[0].mode, l.length).catch(() => {}); this.tNote = Date.now();
  }
  changer(m, o) { const { w, ...r } = m; Object.assign(r, o); Object.assign(m, o); w.serializeAttachment(r); }
  envoyer(w, s) { try { w.send(s); } catch { /* déjà parti */ } }

  /* Un message s'écrit « destinataire|contenu » : * pour tous les autres, un identifiant pour un seul, 0 pour le serveur. */
  webSocketMessage(ws, msg) {
    const moi = ws.deserializeAttachment(); if (!moi || typeof msg !== 'string' || msg.length > TAILLE_MAX) return; const t = Date.now(); this.vus.set(moi.id, t);
    const d = this.debit.get(moi.id) || { t, n: 0 }; if (t - d.t > 1000) { d.t = t; d.n = 0; } this.debit.set(moi.id, d); if (++d.n > DEBIT_MAX) { if (d.n > DEBIT_MAX * 4) ws.close(1008, 'debit'); return; }
    const i = msg.indexOf('|'), a = msg.slice(0, i), corps = msg.slice(i + 1); if (i < 1) return;
    if (a === '0') { this.demande(moi, corps, t); return; }
    const s = moi.id + '|' + corps; for (const m of this.membres()) if (m.id !== moi.id && (a === '*' || a === m.id)) this.envoyer(m.w, s);
    if (t - this.tNote > 30000) this.veiller(t);
  }
  demande(moi, corps, t) {
    let o; try { o = JSON.parse(corps); } catch { return; } const l = this.membres();
    /* L'hôte ne répond plus : un autre joueur prend le relais. */
    if (o.k === 'relais') { const h = l.find(m => m.hote); if (!h || h.id === moi.id || t - (this.vus.get(h.id) || h.t) > 2000) { for (const m of l) if (!!m.hote !== (m.id === moi.id)) this.changer(m, { hote: m.id === moi.id }); this.annoncer(); } }
    else if (o.k === 'mode' && moi.id === this.hote(l) && MODES.includes(o.mode) && !l[0].public) { for (const m of l) this.changer(m, { mode: o.mode }); this.annoncer(); }
  }
  /* Ferme les connexions muettes et redonne signe de vie à l'accueil. */
  veiller(t) { this.tNote = t; let n = 0; for (const m of this.membres()) if (t - (this.vus.get(m.id) || m.t) > SILENCE) { this.changer(m, { parti: true }); try { m.w.close(1000, 'silence'); } catch { /* déjà fermé */ } n++; } this.annoncer(); }
  partir(ws) { const m = ws.deserializeAttachment(); if (!m || m.parti) return; ws.serializeAttachment({ ...m, parti: true, hote: false }); this.vus.delete(m.id); this.debit.delete(m.id); if (this.membres().length) this.annoncer(); else if (m.public) this.env.ACCUEIL.getByName('accueil').noter(m.code, m.mode, 0).catch(() => {}); }
  webSocketClose(ws) { this.partir(ws); try { ws.close(1000); } catch { /* déjà fermé */ } }
  webSocketError(ws) { this.partir(ws); }
}
