'use strict';
/* Jeu en ligne. Chaque appareil décide de son propre personnage et de ses propres tirs ; l'hôte (le plus ancien du salon) fait vivre les robots,
   l'objectif et le score. Si l'hôte disparaît, un autre joueur prend le relais ; si tout le monde part, le match finit avec des robots. */

/* Adresse du serveur, sans barre finale (exemple : https://orbrawl.monnom.workers.dev). Vide : le jeu en ligne reste caché.
   Quand le jeu est ouvert depuis le serveur lui-même, il se trouve tout seul. */
const SERVEUR = '';
const TIC = 1 / 12, TYPES_RESEAU = ['plasma', 'plomb', 'nova'];
const nombre = (x, a = -1e4, b = 1e4) => (Number.isFinite(+x) ? clamp(+x, a, b) : 0);

const EnLigne = {
  url: '', salon: null,
  async chercher() {
    const u = SERVEUR || (/\.workers\.dev$|^localhost$|^127\.0\.0\.1$/.test(location.hostname) && !window.SANS_SERVEUR ? location.origin : ''); if (!u) return false;
    try { const o = await (await fetch(u + '/api/etat')).json(); if (o.orbrawl) this.url = u; } catch (e) { /* pas de réseau : on joue avec des robots */ } return !!this.url;
  },
  pseudo(neuf) { const c = JEU.carriere; if (!c.pseudo || neuf) { c.pseudo = `${pioche(PRENOMS)} ${10 + (Math.random() * 90 | 0)}`; JEU.sauver(); } return c.pseudo; },
  async code(chemin) { const r = await fetch(this.url + '/api/' + chemin), o = await r.json(); if (!/^[A-Z]{4}$/.test(o.code || '')) throw new Error('code'); return o.code; },
  async rapide(mode) { this.ouvrir(await this.code('rapide?mode=' + mode), { mode, rapide: 1 }); },
  async creer(mode) { this.ouvrir(await this.code('prive'), { mode }); },
  rejoindre(code) { this.ouvrir(code, { rejoindre: 1 }); },
  ouvrir(code, o) { this.quitter(); this.salon = new Salon(this.url, code, o); },
  quitter() { if (this.salon) this.salon.quitter(); this.salon = null; },
};

class Salon {
  constructor(url, code, o) {
    Object.assign(this, { code, l: [], moi: null, hote: null, mode: o.mode || 'bidou', public: !!o.rapide, lien: null, depart: -1, ferme: false }); JEU.preparerArene();
    const q = new URLSearchParams({ nom: EnLigne.pseudo(), tenue: JEU.idTenue, ...o }); this.ws = new WebSocket(url.replace(/^http/, 'ws') + `/api/salon/${code}?${q}`);
    this.ws.onmessage = e => { const i = e.data.indexOf('|'); let m; try { m = JSON.parse(e.data.slice(i + 1)); } catch (x) { return; } if (this.lien) this.lien.silence = 0; this.recevoir(e.data.slice(0, i), m); };
    this.ws.onclose = this.ws.onerror = () => this.coupe();
    this.horloge = setInterval(() => this.seconde(), 1000); JEU.ui.salon(this);
  }
  envoyer(o, a = '*') { if (this.ws.readyState > 1) { this.coupe(); return; } if (this.ws.readyState === 1) this.ws.send(a + '|' + JSON.stringify(o)); }
  get chef() { return this.hote === this.moi; }
  recevoir(de, o) {
    if (de === '0') {
      if (o.k === 'refus') { this.motif = o.r === 'plein' ? 'Ce salon est complet' : 'Aucun salon ouvert avec ce code'; return; }
      if (o.k === 'salon') { this.moi = o.toi; this.hote = o.hote; this.l = o.l; this.mode = o.mode; this.public = o.public; if (this.lien) this.lien.membres(); else if (this.chef && this.public && this.depart < 0) this.depart = 12; JEU.ui.salon(this); }
      return;
    }
    const hote = de === this.hote;
    if (o.k === 'partir' && hote) { this.commencer(o); return; }
    if (o.k === 'depart' && hote) { this.depart = nombre(o.t, 0, 60); JEU.ui.salon(this); return; }
    if (this.lien) this.lien.recevoir(de, o, hote);
  }
  /* Toutes les secondes : compte à rebours des parties rapides, et signe de vie. */
  seconde() {
    if (this.lien || !this.moi) return; this.vie = (this.vie || 0) + 1; if (this.vie % 8 === 0) this.envoyer({ k: 'v' }, '0');
    if (this.chef && this.public) { if (this.l.length > 5) this.depart = Math.min(this.depart, 3); this.depart--; if (this.depart <= 0) { this.lancer(); return; } this.envoyer({ k: 'depart', t: this.depart }); JEU.ui.salon(this); }
  }
  choisirMode(m) { if (this.chef && !this.public) this.envoyer({ k: 'mode', mode: m }, '0'); }
  lancer() {
    if (!this.chef || this.lien) return; const l = this.l.map((m, i) => ({ id: m.id, nom: m.nom, tenue: m.tenue, camp: i % 2 })), equipe = complete(l, JEU.carriere.etoiles); const o = { k: 'partir', mode: this.mode, equipe }; this.envoyer(o); this.commencer(o);
  }
  commencer(o) {
    const mode = MODES.find(m => m.id === o.mode), equipe = (Array.isArray(o.equipe) ? o.equipe : []).slice(0, 6).map(propre); if (!mode || equipe.length !== 6 || !equipe.some(f => f.id === this.moi)) return;
    this.lien = new Lien(this); this.depart = -1; JEU.ui.fermerSalon(); JEU.lancerArene({ mode: mode.id, moi: this.moi, hote: this.chef, equipe, reseau: this.lien, cours: o.cours });
  }
  /* Le match est fini : on revient au salon, prêt pour le suivant. */
  fini() { this.lien = null; this.depart = this.chef && this.public ? 20 : -1; }
  coupe() {
    if (this.ferme) return; this.ferme = true; clearInterval(this.horloge); if (EnLigne.salon === this) EnLigne.salon = null; const t = this.motif || (this.moi ? 'Connexion perdue' : 'Le serveur ne répond pas'); if (this.lien) this.lien.seul(); JEU.ui.salon(null, t);
  }
  quitter() { this.ferme = true; clearInterval(this.horloge); try { this.ws.close(); } catch (e) { /* déjà fermée */ } if (this.lien) this.lien.A && (this.lien.A.reseau = null); this.lien = null; }
}
const propre = f => ({ id: String(f.id).slice(0, 8), nom: String(f.nom).slice(0, 18), camp: f.camp ? 1 : 0, tenue: String(f.tenue).slice(0, 16), robot: !!f.robot, style: nombre(f.style, 0, 3) | 0, niv: nombre(f.niv, 0, 1) });

/* Le fil entre un match et le salon. */
class Lien {
  constructor(S) { this.S = S; this.A = null; this.t = 0; this.tirs = []; this.deja = new Set(); this.impulsion = v3(); this.muet = this.silence = 0; this.coups = new Map(); this.attente = []; }
  brancher(A) { this.A = A; this.attente.splice(0).forEach(m => this.recevoir(...m)); this.membres(); }
  proprio(f) { return f.robot ? this.S.hote : f.id; }
  /* Les dégâts partent groupés avec le prochain état : douze messages par seconde et par joueur, jamais plus ou presque. */
  envoyer(o) { if (o.k === 'mal') { const c = o.a + '/' + o.par, v = this.coups.get(c); this.coups.set(c, [o.a, Math.round(((v ? v[1] : 0) + o.d) * 10) / 10, o.par]); } else { if (o.k === 'ko' || o.k === 'fin') this.vider(); this.S.envoyer(o); } }
  vider() { if (this.coups.size) { this.S.envoyer({ k: 'mal', l: [...this.coups.values()] }); this.coups.clear(); } }
  /* Un tir à montrer aux autres : un plasma sur quelques-uns suffit, le reste ne change rien à l'image. */
  tir(type, p, v, o) {
    const i = TYPES_RESEAU.indexOf(type), qui = o.auteur ?? this.A.moi.id, n = this.tirs.filter(t => t[1] === qui).length; if (i < 0 || n >= [1, 4, 2][i] || this.tirs.length > 24) return;
    this.tirs.push([i, qui, ...nb3(p, this.A.P).map(x => Math.round(x * 10) / 10), Math.round(v.x), Math.round(v.y), Math.round(v.z), o.zone || 0, Math.round(o.vie * 100) / 100, o.poids || 0, Math.round(o.deg)]);
  }
  etat(f, p, sol, jet, tir, dash) { return [...nb3(p, this.A.P), ...nb3v(f.cap), Math.round((f.moi ? JEU.joueur.tangage : f.tangage || 0) * 100) / 100, f.moi ? JEU.joueur.arme : f.arme, Math.ceil(Math.max(0, f.pv)), Math.ceil(f.bouclier), (sol ? 1 : 0) | (jet ? 2 : 0) | (tir ? 4 : 0) | (f.protege > 0 ? 8 : 0) | (f.mort ? 16 : 0) | (dash ? 32 : 0)]; }
  maj(dt) {
    this.t += dt; this.muet += dt; this.silence += dt; const A = this.A, S = this.S, J = JEU.joueur; if (!A) return; if (this.silence > 9 && S.l.length > 1) { S.coupe(); return; }
    if (this.t >= TIC || this.presse) {
      this.t = 0; this.presse = false; const o = { k: 'e', e: this.etat(A.moi, J.pos, J.auSol, J.jet, J.tir > 0 || J.tourne > 0.4, J.dash > 0) };
      if (this.impulsion.lengthSq() > 0.01) { o.i = nb3v(this.impulsion); this.impulsion.set(0, 0, 0); }
      if (A.hote) { o.H = { t: Math.round(A.t * 10) / 10, et: ['compte', 'jeu', 'fin'].indexOf(A.etat), cp: Math.round(A.compte * 10) / 10, sc: A.score, m: A.mode.ecrire(), pr: A.prolonge ? 1 : 0, r: A.l.filter(f => f.robot).map(f => [f.id, ...this.etat(f, f.pos, f.auSol, f.jet, f.tirant > 0, f.dash > 0)]), st: A.l.map(f => [f.stats.ko, f.stats.morts, f.stats.pts]) }; }
      if (this.tirs.length) { o.s = this.tirs; this.tirs = []; } if (this.coups.size) { o.d = [...this.coups.values()]; this.coups.clear(); } S.envoyer(o);
    }
    /* L'hôte ne dit plus rien : les autres se proposent, chacun son tour. */
    if (!A.hote && A.etat !== 'fin') { const rang = S.l.filter(m => m.id !== S.hote).findIndex(m => m.id === S.moi); if (this.muet > 2.5 + Math.max(0, rang)) { this.muet = 0.5; S.envoyer({ k: 'relais' }, '0'); } }
  }
  lire(e) { return { p: lire3(e.slice(0, 3).map(x => nombre(x)), this.A.P), c: v3(...e.slice(3, 6).map(x => nombre(x, -1, 1))), ta: nombre(e[6], -1.5, 1.5), arme: nombre(e[7], 0, 3) | 0, pv: nombre(e[8], 0, 100), bo: nombre(e[9], 0, 100), sol: e[10] & 1, jet: e[10] & 2, tir: e[10] & 4, prot: e[10] & 8, mort: e[10] & 16, dash: e[10] & 32 }; }
  recevoir(de, o, hote) {
    const A = this.A; if (!A) { if (o.k !== 'e' && this.attente.length < 60) this.attente.push([de, o, hote]); return; } const f = A.qui(de), sien = x => x && !x.moi && this.proprio(x) === de;
    if (o.k === 'mal') { this.encaisser(o.l); return; }
    if (o.k === 'e') {
      this.encaisser(o.d);
      if (f && !f.moi && Array.isArray(o.e)) f.recevoir(this.lire(o.e), A.horloge); if (o.i && A.hote && A.mode.recevoirElan) A.mode.recevoirElan(v3(...o.i.map(x => nombre(x, -40, 40))), de);
      if (o.H && hote && !A.hote) this.suivreHote(o.H); (o.s || []).slice(0, 26).forEach(t => this.fantome(t, de)); return;
    }
    if (o.k === 'ko') { if (sien(A.qui(o.id))) A.ko(o.id, o.par); }
    else if (o.k === 'vit') { const c = A.qui(o.id); if (sien(c)) { c.renaitre(); A.trier(); } }
    else if (o.k === 'ray') A.traitRayon(lire3(o.b.map(x => nombre(x)), A.P), lire3(o.f.map(x => nombre(x)), A.P), COUL_CAMP[A.relation(o.c ? 1 : 0)]);
    else if (o.k === 'mur') { const p = lire3(o.p.map(x => nombre(x)), A.P), d = A.P.haut(p, v3()), c = v3(...o.c.map(x => nombre(x, -1, 1))); c.addScaledVector(d, -c.dot(d)).normalize(); if (o.ty === 'mur' || o.ty === 'rampe') Piece.poser(o.ty, p, d, c, nombre(o.R, 0, 400), o.ca ? 1 : 0); }
    else if (hote) this.ordre(o);
  }
  encaisser(l) { const A = this.A; if (Array.isArray(l) && A.etat === 'jeu') for (const [a, d, par] of l.slice(0, 20)) { const c = A.qui(a); if (c && c.local) c.encaisser(nombre(d, 0, 200), par); } }
  /* Ce que seul l'hôte peut annoncer. */
  ordre(o) {
    const A = this.A; if (A.hote) return;
    if (o.k === 'pt') A.marquer(o.ca ? 1 : 0, nombre(o.n, 0, 3), A.qui(o.f), true); else if (o.k === 'but') A.mode.avaler(o.c ? 1 : 0); else if (o.k === 'engage') A.engager(); else if (o.k === 'prol') { A.prolonge = true; A.t = 45; JEU.ui.banniere('Prolongation', 'Le premier qui marque gagne'); Son.jouer('alarme'); }
    else if (o.k === 'fin') { A.score = [nombre(o.sc[0], 0, 100), nombre(o.sc[1], 0, 100)]; A.finir(); } else if (o.k === 'prends') A.remplacer(String(o.id), propre(o.f));
  }
  suivreHote(H) {
    const A = this.A; this.muet = 0; if (A.etat !== 'fin') { A.t = nombre(H.t, 0, 600); A.score = [nombre(H.sc[0], 0, 100), nombre(H.sc[1], 0, 100)]; A.prolonge = !!H.pr; if (H.et === 1 && A.etat === 'compte' && A.compte < 0.5) A.compte = Math.min(A.compte, 0.2); A.mode.lire(H.m); }
    for (const r of H.r || []) { const f = A.qui(r[0]); if (f && f.robot && !f.local) f.recevoir(this.lire(r.slice(1)), A.horloge); }
    (H.st || []).forEach((s, i) => { const f = A.l[i]; if (f) f.stats = { ko: nombre(s[0]), morts: nombre(s[1]), pts: nombre(s[2]) }; });
  }
  fantome(t, de) {
    const A = this.A, f = A.qui(t[1]); if (!f || f.moi || this.proprio(f) !== de) return; const type = TYPES_RESEAU[t[0]], p = lire3(t.slice(2, 5).map(x => nombre(x)), A.P), v = v3(nombre(t[5], -200, 200), nombre(t[6], -200, 200), nombre(t[7], -200, 200)); if (!type || v.lengthSq() < 1) return;
    JEU.proj.tirer(type, p, v, { camp: f.camp, auteur: f.id, deg: nombre(t[11], 0, 120), vie: nombre(t[9], 0, 3), zone: nombre(t[8], 0, 8), poids: nombre(t[10], 0, 20), fantome: true }); f.tirant = 0.3; if (f.perso) f.perso.recul = Math.max(f.perso.recul, t[0] ? 1.5 : 0.5); if (t[1] !== this.derSon || JEU.temps - (this.tSon || 0) > 0.06) { this.derSon = t[1]; this.tSon = JEU.temps; Son.jouer(ARMES[t[0]].son, JEU.volume(p) * 0.55); }
  }
  /* Le salon a changé : nouvel hôte, départ ou arrivée en plein match. */
  membres() {
    const A = this.A, S = this.S; if (!A) return; if (A.hote !== S.chef) A.changerHote(S.chef); this.muet = 0; if (!A.hote || A.etat === 'fin') return;
    for (const f of [...A.l]) if (!f.robot && !f.moi && !S.l.some(m => m.id === f.id)) { JEU.ui.annonce(`${f.nom} est parti, un robot le remplace`); const r = A.robotNeuf(f.camp); A.remplacer(f.id, r); S.envoyer({ k: 'prends', id: f.id, f: r }); }
    for (const m of S.l) if (!A.qui(m.id)) {
      const n = c => A.l.filter(f => f.camp === c && !f.robot).length, camp = n(0) <= n(1) ? 0 : 1, r = A.l.find(f => f.robot && f.camp === camp) || A.l.find(f => f.robot); if (!r) continue; const f = { id: m.id, nom: m.nom, tenue: m.tenue, camp: r.camp };
      A.remplacer(r.id, f); JEU.ui.annonce(`${m.nom} rejoint le match`); for (const x of S.l) if (x.id !== m.id && x.id !== S.moi) S.envoyer({ k: 'prends', id: r.id, f }, x.id);
      S.envoyer({ k: 'partir', mode: A.fiche.id, equipe: A.l.map(x => ({ id: x.id, nom: x.nom, camp: x.camp, tenue: x.idTenue, robot: x.robot, style: x.robot ? STYLES.indexOf(x.style) : 0, niv: x.niv || 0 })), cours: { t: A.t, sc: A.score } }, m.id);
    }
  }
  /* Plus de serveur : le match se termine avec des robots. */
  seul() { const A = this.A; if (!A) return; A.reseau = null; A.changerHote(true); for (const f of [...A.l]) if (!f.robot && !f.moi) A.remplacer(f.id, A.robotNeuf(f.camp)); JEU.ui.annonce('Connexion perdue : le match continue avec des robots'); }
}
