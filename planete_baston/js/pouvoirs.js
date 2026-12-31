'use strict';
/* Pouvoirs : à chaque niveau (ou à chaque vague de survie), on en choisit un parmi trois. Certains couples donnent une fusion. */

const POUVOIRS = [
  { id: 'ricochet', nom: 'Balles farceuses', max: 3, c: '#38d8ff', t: n => `Tes balles rebondissent vers ${n > 1 ? n + ' ennemis voisins' : 'un ennemi voisin'}` },
  { id: 'foudre', nom: 'Paratonnerre', max: 3, c: '#8fd8ff', t: n => `Tes tirs lancent parfois un éclair sur ${n + 2} ennemis` },
  { id: 'feu', nom: 'Sauce piquante', max: 3, c: '#ff7a2f', t: n => `Tes tirs enflamment : ${feuDeg(n)} dégâts par seconde` },
  { id: 'givre', nom: 'Coup de froid', max: 3, c: '#7fe8ff', t: () => 'Tes tirs ralentissent, puis gèlent sur place' },
  { id: 'boum', nom: 'Pop-corn', max: 3, c: '#ffd23d', t: n => `Les ennemis vaincus explosent sur ${boumRayon(n)} m` },
  { id: 'soif', nom: 'Paille magique', max: 3, c: '#ff4a6a', t: n => `Chaque K.-O. te rend ${n * 4} points de vie` },
  { id: 'copain', nom: 'Copain drone', max: 3, c: '#f7f4ee', aide: 1, t: n => (n > 1 ? `${n} drones tirent avec toi` : 'Un petit drone tire avec toi') },
  { id: 'robot', nom: 'Boulon le robot', max: 3, c: '#ffb52e', aide: 1, t: n => ['Un petit robot t’aide à tes côtés', 'Boulon tape plus fort et lance parfois une grenade', 'Boulon te soigne un peu pendant le combat'][n - 1] },
  { id: 'canon', nom: 'Tourelle de poche', max: 3, c: '#5affe0', aide: 1, t: n => (n > 1 ? `${n} tourelles te suivent et tirent toutes seules` : 'Une tourelle se pose près de toi et tire toute seule') },
  { id: 'fort', nom: 'Murs réflexes', max: 3, c: '#6fc4ff', aide: 1, t: n => `+60 matériaux, et ${n > 1 ? n + ' murs surgissent' : 'un mur surgit'} quand tu es en danger` },
  { id: 'lynx', nom: 'Œil de lynx', max: 3, c: '#ffe23d', t: n => `Tirs critiques : +${n * 40} % de dégâts` },
  { id: 'dash', nom: 'Dash bulldozer', max: 3, c: '#7dffd8', t: n => `Ton dash fait ${45 * n} dégâts et revient plus vite` },
  { id: 'grappin', nom: 'Grappin musclé', max: 3, c: '#5affe0', t: () => 'Grappin plus rapide, et il cogne plus fort' },
  { id: 'rage', nom: 'Dos au mur', max: 3, c: '#ff3b55', t: n => `+${n * 35} % de dégâts quand ta vie passe sous 40 %` },
  { id: 'frais', nom: 'Ventilo de poche', max: 3, c: '#a8e4ff', t: () => 'La sulfateuse chauffe moins, tout recharge plus vite' },
  { id: 'coeur', nom: 'Gros cœur', max: 4, c: '#ff6fae', t: n => `${100 + n * 25} points de vie au maximum` },
  { id: 'aimant', nom: 'Aimant à cristaux', max: 2, c: '#38a6ff', t: () => 'Le butin vient à toi de loin, +20 % d’expérience' },
  { id: 'tourelle', nom: 'Murs méchants', max: 3, c: '#ff8a4a', aide: 1, t: n => `Tes murs et tours tirent ${n > 1 ? 'plus vite ' : ''}sur les ennemis` },
  { id: 'comete', nom: 'Pluie de comètes', max: 3, c: '#c99aff', t: n => `Tous les 10 K.-O., ${3 + n * 2} comètes tombent` },
  { id: 'double', nom: 'Double dose', max: 3, c: '#4fd13a', t: n => `${n * 16} % de chances de tirer deux fois` },
  { id: 'semelles', nom: 'Semelles sismiques', max: 3, c: '#e8a75a', t: () => 'Tes gros atterrissages font une onde de choc' },
];
const FUSIONS = [
  { id: 'barbecue', nom: 'Barbecue géant', faut: ['feu', 'boum'], c: '#ff5a1a', t: () => 'Les explosions de Pop-corn sont plus larges et mettent le feu' },
  { id: 'blizzard', nom: 'Blizzard électrique', faut: ['givre', 'foudre'], c: '#59d8ff', t: () => 'Tes éclairs gèlent tout ce qu’ils touchent' },
  { id: 'flipper', nom: 'Flipper', faut: ['ricochet', 'lynx'], c: '#ff5ae0', t: () => 'Chaque rebond est un tir critique' },
  { id: 'bastion', nom: 'Château fort', faut: ['tourelle', 'copain'], c: '#ffd83d', t: () => 'Construire coûte moitié moins, une pièce de plus tient debout, et tes murs lancent des bombes' },
  { id: 'escouade', nom: 'Escouade', faut: ['robot', 'canon'], c: '#ffb52e', t: () => 'Boulon et tes tourelles tirent aussi des roquettes' },
  { id: 'catapulte', nom: 'Catapulte humaine', faut: ['grappin', 'semelles'], c: '#7dffd8', t: () => 'Chaque arrivée au grappin déclenche une onde de choc' },
];
const feuDeg = n => 8 + n * 9, boumRayon = n => 4 + n;
const TITRES_COMBO = { 5: 'Ça chauffe', 10: 'Carnage', 20: 'Inarrêtable', 35: 'Légendaire' };
const pouvVierge = () => Object.fromEntries([...POUVOIRS, ...FUSIONS].map(p => [p.id, 0]));
const xpPour = n => 60 + n * 42;

class Pouvoirs {
  constructor(sc) {
    this.dus = 0; this.combo = { n: 0, t: 0 }; this.compte = 0; this.retards = []; this.guet = 0; this.tEclair = 0; this.cartes = []; this.offerts = 0;
    this.copains = [0, 1, 2].map(i => { const m = creerCopain(); m.visible = false; sc.add(m); return { m, pos: v3(), tir: rand(0.5), i }; });
  }
  vider() { this.retards = []; this.combo.n = 0; this.combo.t = 0; this.copains.forEach(c => { c.m.visible = false; c.pose = false; }); }

  /* ---------- Expérience et choix ---------- */
  gagner(xp) {
    const J = JEU; if (J.survie) return; J.xp += xp * (1 + 0.2 * J.pouv.aimant);
    while (J.xp >= xpPour(J.niveau)) { J.xp -= xpPour(J.niveau); J.niveau++; this.dus++; Son.jouer('niveau'); J.ui.annonce(`Niveau ${J.niveau + 1} : un pouvoir t’attend`); if (J.mode === 'pied') J.fx.onde(J.joueur.pos.clone().addScaledVector(J.joueur.up, 0.4), J.joueur.up, 7, '#ffe23d', 0.7); }
  }
  tirage() {
    const P = JEU.pouv, f = FUSIONS.filter(x => !P[x.id] && x.faut.every(k => P[k])), l = POUVOIRS.filter(x => P[x.id] < x.max), r = [];
    /* En survie, le tout premier choix ne propose que du renfort, et les deux suivants en gardent toujours un. */
    const S = JEU.survie, renfort = () => { const a = l.filter(x => x.aide); if (a.length) r.push(l.splice(l.indexOf(pioche(a)), 1)[0]); };
    if (S && !S.choisis) { const a = ['robot', 'canon', 'fort', 'copain', 'tourelle'].map(id => l.find(x => x.id === id)).filter(Boolean).slice(0, 3); if (a.length) return a; }
    if (f.length && Math.random() < 0.75) r.push({ ...pioche(f), fusion: true }); if (S && S.choisis < 3) renfort();
    /* Un pouvoir déjà pris a un peu plus de chances de revenir : cela aide à construire un style. */
    while (r.length < 3 && l.length) { const poids = l.map(x => (P[x.id] ? 1.7 : 1)), tot = poids.reduce((a, b) => a + b); let k = Math.random() * tot, i = 0; while ((k -= poids[i]) > 0 && i < l.length - 1) i++; r.push(l.splice(i, 1)[0]); }
    return r;
  }
  /* Ouvre le choix : tout de suite si le joueur le demande, sinon quand le calme revient. */
  proposer(force) {
    const J = JEU; if (!this.dus || J.etat !== 'jeu' || !J.vivant || J.navette.etat === 'monte' || (J.mode === 'navette' && J.navette.etat === 'pose')) return false;
    if (!force && this.guet < 1.2) return false;
    this.cartes = this.tirage(); if (!this.cartes.length) { this.dus = 0; J.gemmes += 60; return false; }
    J.etat = 'choix'; document.body.classList.add('choix'); Commandes.liberer(); Son.couper(true); J.ui.choix(this.cartes, this.dus); this.ouvert = performance.now(); return true;
  }
  touche(e) { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(e.code), k = i < 0 ? ['Numpad1', 'Numpad2', 'Numpad3'].indexOf(e.code) : i; if (k >= 0 && !e.repeat) this.prendre(k); }
  prendre(i) {
    const J = JEU, c = this.cartes[i]; if (!c || J.etat !== 'choix' || performance.now() - this.ouvert < 350) return;
    J.pouv[c.id]++; this.dus--; this.cartes = []; if (J.survie) J.survie.choisis++; if (c.id === 'coeur') J.pv = Math.min(J.pvMax(), J.pv + 25); if (c.id === 'fort') J.mats = Math.min(999, J.mats + 60);
    document.body.classList.remove('choix'); J.ui.fermerChoix(); J.etat = 'jeu'; Commandes.liberer(); Commandes.capturer(); Son.couper(false); Son.jouer('achat'); this.guet = 0;
    if (c.fusion) { J.ui.banniere(c.nom, c.t()); Son.jouer('coffre'); } J.sauver();
    if (this.dus) this.proposer(true);
  }

  /* ---------- Effets ---------- */
  mult() { const J = JEU; return 1 + (J.pv < J.pvMax() * 0.4 ? 0.35 * J.pouv.rage : 0); }
  /* Appelé à chaque tir du joueur qui touche. */
  toucher(m, d, point) {
    const J = JEU, P = J.pouv, o = m.o; if (o.mort) return;
    if (P.feu && !m.pare) this.enflammer(o);
    if (P.givre && o.froid !== undefined && !m.pare) this.refroidir(o, (0.035 + d / 260) * (0.7 + 0.4 * P.givre));
    if (P.foudre && J.temps > this.tEclair && Math.random() < (0.05 + d / 420) * (0.7 + 0.5 * P.foudre)) { this.tEclair = J.temps + 0.12; this.foudre(o, point); }
  }
  enflammer(o) { o.brule = { t: 3, tic: o.brule ? o.brule.tic : 0.4, d: feuDeg(Math.max(1, JEU.pouv.feu)) }; }
  refroidir(o, k) { if (o.gel > 0) return; o.froid += o.champion ? k * 0.22 : o.type === 'costaud' ? k * 0.45 : k; if (o.froid >= 1) { o.gel = o.champion ? 1 : 2.1; o.froid = 1; Son.jouer('gel', JEU.volume(o.pos)); JEU.fx.part.gerbe(o.centre(v3()), 12, ['#ffffff', '#7fe8ff'], 6, 0.5, 0.5, 0.05, { f: 1.8 }); } }
  foudre(o, point) {
    const J = JEU, n = J.pouv.foudre, vus = new Set([o]); let p = point.clone(); Son.jouer('eclair', J.volume(p));
    for (let k = 0; k < n + 2; k++) { const e = this.voisin(p, 15, vus); if (!e) break; vus.add(e); const c = e.centre(v3()); J.rayons.eclair(p, c); if (J.pouv.blizzard && e.froid !== undefined) this.refroidir(e, 1); J.frapper({ type: 'ennemi', o: e }, 20 + 12 * n, c, true, 'foudre'); p = c; }
  }
  voisin(p, r, vus) { let b = null, s = r; for (const e of JEU.ennemis) { if (e.mort || (vus && vus.has(e))) continue; const d = e.centre(_i1).distanceTo(p); if (d < s) { s = d; b = e; } } return b; }
  rebond(o, t) {
    const J = JEU, vus = o.vus || new Set(); vus.add(t.o); const e = this.voisin(t.point, 17, vus); if (!e) return false;
    const d = e.centre(v3()).sub(t.point).normalize(), v = Math.min(120, o.v.length());
    J.proj.tirer(o.type, v3().copy(t.point).addScaledVector(d, 0.6), d.multiplyScalar(v), { ami: true, joueur: true, deg: o.deg * 0.7, vie: 0.35, reb: o.reb - 1, vus, crit: J.pouv.flipper ? 1 : 0 }); return true;
  }
  charge(j) { const J = JEU, n = J.pouv.dash; for (const e of [...J.ennemis]) if (!e.mort && !j.dashVus.has(e) && e.centre(_i1).distanceTo(j.c) < e.e.r + 1.9) { j.dashVus.add(e); J.frapper({ type: 'ennemi', o: e }, 45 * n, e.centre(v3()), true, 'dash'); if (!e.mort && e.aspirer && !e.vol && e.type !== 'costaud') { e.vr = 9; e.alt = Math.max(e.alt, 0.05); } J.fx.trembler(0.3); Son.jouer('sol'); } }
  seisme(j, choc) { const J = JEU, n = Math.max(1, J.pouv.semelles), r = 4 + n * 1.3; J.fx.onde(j.pos.clone().addScaledVector(j.up, 0.4), j.up, r, '#ffd49a', 0.45); J.fx.trembler(0.5); Son.jouer('boum', 0.5); J.degatsZone(j.pos.clone().addScaledVector(j.up, 0.8), r, clamp(choc, 9, 34) * (1.6 + n), false, 'seisme'); }
  /* Un ennemi vient d'être vaincu. */
  ko(e) {
    const J = JEU, P = J.pouv, c = e.centre(v3()), C = this.combo;
    C.n++; C.t = 4.5; this.meilleur = Math.max(this.meilleur || 0, C.n); J.stats.combo = Math.max(J.stats.combo || 0, C.n); if (C.n > 2) Son.jouer('combo', Math.min(2.2, 0.8 + C.n * 0.05)); if (TITRES_COMBO[C.n]) { J.ui.titre(TITRES_COMBO[C.n]); }
    this.gagner((e.e.prime + 6) * this.multCombo());
    if (P.soif) { const s = 4 * P.soif, m = J.pvMax(); if (J.pv < m) J.pv = Math.min(m, J.pv + s); else J.bouclier = Math.min(J.bouclierMax(), J.bouclier + s); }
    if (P.boum) this.retards.push({ t: 0.09, f: () => { const r = boumRayon(P.boum) * (P.barbecue ? 1.45 : 1); J.fx.explosion(c, r / 6, ['#ffe9a0', '#ffb52e', '#ff5a3a']); J.degatsZone(c, r, 34 + 22 * P.boum, false, 'boum'); if (P.barbecue) for (const o of J.ennemis) if (!o.mort && o.centre(_i1).distanceTo(c) < r + 1) this.enflammer(o); } });
    if (P.comete && ++this.compte >= 10) { this.compte = 0; J.ui.annonce('Pluie de comètes'); for (let i = 0; i < 3 + P.comete * 2; i++) this.retards.push({ t: 0.25 + i * 0.16, f: () => this.comete(c) }); }
  }
  multCombo() { return 1 + Math.min(4, Math.floor(this.combo.n / 4) * 0.5); }
  comete(c) {
    const J = JEU, Q = J.planete; if (!Q) return; const l = J.ennemis.filter(e => !e.mort && e.pos.distanceTo(J.cible()) < 60), e = l.length ? pioche(l) : null, p = e ? e.centre(v3()) : c.clone(), h = Q.haut(p, v3()), t = tangenteAuHasard(h), o = v3().copy(p).addScaledVector(h, 38).addScaledVector(t, 14);
    J.proj.tirer('comete', o, p.sub(o).normalize().multiplyScalar(62), { ami: true, deg: 80 + 25 * J.pouv.comete, zone: 5, vie: 1.2, src: 'comete' });
  }

  maj(dt) {
    const J = JEU, P = J.pouv, C = this.combo;
    if (C.t > 0) { C.t -= dt; if (C.t <= 0) C.n = 0; }
    for (let i = this.retards.length - 1; i >= 0; i--) { const r = this.retards[i]; r.t -= dt; if (r.t <= 0) { this.retards.splice(i, 1); r.f(); } }
    for (const o of [...J.ennemis, ...J.foreuses, ...(J.boss ? [J.boss] : [])]) { const b = o.brule; if (!b) continue; if (o.mort) { o.brule = null; continue; } b.t -= dt; b.tic -= dt; const c = o.centre(v3()), r = Math.min(3.5, o.e.r || 2.5); if (Math.random() < dt * 22) J.fx.part.emettre(c.clone().add(_i1.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(r * 0.7)), U.haut.value.clone().multiplyScalar(3), pioche(['#ffd23d', '#ff7a2f', '#ff4a3a']), 0.45, 0.8, 0.1, { f: 2 }); if (b.tic <= 0) { b.tic += 0.5; J.frapper({ type: o === J.boss ? 'boss' : J.foreuses.includes(o) ? 'foreuse' : 'ennemi', o, crit: o === J.boss && J.boss.ouvert > 0.5 }, b.d * 0.5, c, true, 'feu'); } if (b.t <= 0) o.brule = null; }
    this.guet = J.ennemis.some(e => e.alerte && !e.mort) || J.boss && !J.boss.mort && J.boss.etat !== 'dort' ? 0 : this.guet + dt;
    if (this.dus && !J.survie && this.proposer(false)) return;
    this.majCopains(dt); this.majTourelles(dt);
  }
  majCopains(dt) {
    const J = JEU, n = J.mode === 'pied' && J.vivant ? J.pouv.copain : 0, j = J.joueur, P = J.planete;
    this.copains.forEach(c => {
      c.m.visible = c.i < n; if (c.i >= n) { c.pose = false; return; }
      const g = j.droite(v3()), s = [1, -1, 0][c.i], but = v3().copy(j.pos).addScaledVector(j.up, 2.7 + Math.sin(J.temps * 2.3 + c.i) * 0.18 + (s ? 0 : 0.7)).addScaledVector(g, s * -1.6).addScaledVector(j.cap, -0.5);
      if (!c.pose) { c.pos.copy(but); c.pose = true; } c.pos.lerp(but, 1 - Math.exp(-7 * dt)); c.tir -= dt;
      const e = this.voisin(c.pos, 34), d = e ? e.centre(v3()).sub(c.pos).normalize() : j.regard().clone(); c.m.position.copy(c.pos); c.m.quaternion.slerp(repere(j.up, d, new Quat()), 1 - Math.exp(-10 * dt));
      if (e && e.alerte && c.tir <= 0 && J.degage(c.pos, e.centre(v3()))) { c.tir = 0.5; J.proj.tirer('clou', v3().copy(c.pos).addScaledVector(d, 0.5), d.multiplyScalar(95), { ami: true, deg: 8 + J.niveau * 0.35 + (J.survie ? J.survie.vague * 0.7 : 0), vie: 0.5, src: 'copain' }); Son.jouer('ennemi', 0.25); }
    });
  }
  majTourelles(dt) {
    const J = JEU, n = J.pouv.tourelle; if (!n) return;
    for (const m of J.murs) { if (m.type === 'rampe') continue; m.tir -= dt; if (m.tir > 0) continue; m.tir = 1.5 / (0.6 + n * 0.4); const p = m.milieu(v3()).addScaledVector(m.up, m.type === 'tour' ? 3.4 : 1.7), e = this.voisin(p, 27); if (!e || !J.degage(p, e.centre(v3()))) continue;
      const d = e.centre(v3()).sub(p).normalize(), b = J.pouv.bastion; J.proj.tirer(b ? 'braise' : 'clou', p, d.multiplyScalar(b ? 60 : 90), { ami: true, deg: ((b ? 22 : 11) + n * 3) * Math.sqrt(J.durete()), vie: 0.6, zone: b ? 3.6 : 0, src: 'tourelle' }); J.fx.part.emettre(p, v3(), '#5affe0', 0.1, 1, 0.1, { f: 2 }); }
  }
}
