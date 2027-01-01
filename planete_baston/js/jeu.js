'use strict';
/* Chef d'orchestre : chargement, boucle, collisions des tirs, lumière, sauvegarde. */

const CLE = 'planete-baston-1', LIBRES_POUR_BOSS = 3;
const QUALITES = {
  haute: { maillage: 128, densite: 1, herbe: 5200, ombre: 2048, particules: 1500, msaa: 4, lueur: true, pixels: 2 },
  moyenne: { maillage: 96, densite: 0.75, herbe: 2600, ombre: 1536, particules: 900, msaa: 2, lueur: true, pixels: 1.6 },
  basse: { maillage: 64, densite: 0.5, herbe: 900, ombre: 1024, particules: 500, msaa: 0, lueur: false, pixels: 1.1 },
};
/* Téléphone en automatique : une image nette avant tout. L'ombre n'est recalculée qu'une image sur deux pour le payer. */
QUALITES.mobile = { ...QUALITES.moyenne, herbe: 3200, ombre: 2048, pixels: 2, alterne: true };
const preset = R => QUALITES[R.qualite === 'auto' ? (matchMedia('(pointer:coarse)').matches ? 'mobile' : 'haute') : R.qualite] || QUALITES.haute;
/* Paliers de la résolution automatique, en part du maximum. */
const PALIERS = [1, 0.85, 0.7, 0.58];

const JEU = {
  etat: 'chargement', mode: 'pied', vivant: true, calme: matchMedia('(prefers-reduced-motion:reduce)').matches, dt: 0.016, temps: 0,
  planete: null, planetes: [], arene: null, ennemis: [], foreuses: [], murs: [], batis: [], fige: 0, merveilles: null, nature: null, gouts: {}, coffres: [], proches: [], trous: [], rebonds: new Set(), boss: null, obj: null, ferme: null, survie: null, campagne: null, champs: {}, min: {}, ou: 'verdane', pouv: pouvVierge(), xp: 0, niveau: 0, records: {}, carriere: { etoiles: 0, jouees: 0, gagnees: 0, pseudo: '' }, colosse: null, invite: null, nord: v3(0, 0, 1),
  reglages: { son: 0.7, musique: 0.5, sens: 1, touche: 1, inverse: false, aide: false, qualite: 'auto' },

  /* ---------- Sauvegarde ---------- */
  vierge() { return { gemmes: 0, mats: 60, niv: { arme0: 0, arme1: -1, arme2: -1, arme3: -1, arme4: -1, bouclier: 0, jet: 0, navette: 0, robot: 0, recolte: 0, armure: 0 }, libres: [], champs: {}, min: {}, ou: 'verdane', coffres: {}, gagne: false, stats: { kills: 0, crits: 0, anneaux: 0, coffres: 0, murs: 0, morts: 0, temps: 0, grappins: 0, combo: 0 }, pouv: pouvVierge(), xp: 0, niveau: 0, dus: 0 }; },
  exporter() {
    /* Pendant une survie, la campagne attend de côté : c'est elle qu'on enregistre. */
    if (this.campagne) return { ...this.campagne, records: this.records, carriere: this.carriere, idTenue: this.idTenue, skins: [...Boutique.acquis], reglages: this.reglages };
    return { pouv: this.pouv, xp: this.xp, niveau: this.niveau, dus: this.pouvoirs ? this.pouvoirs.dus : 0, records: this.records, carriere: this.carriere, gemmes: this.gemmes, mats: this.mats, niv: this.niv, gagne: this.gagne, stats: this.stats, idTenue: this.idTenue, skins: [...Boutique.acquis], entame: this.entame, reglages: this.reglages,
      libres: this.planetes.filter(p => p.libre).map(p => p.id), champs: this.champs, min: this.min, ou: this.ou, coffres: Object.fromEntries(this.planetes.map(p => [p.id, p.ouverts])) };
  },
  importer(s) {
    const o = { ...this.vierge(), ...s };
    this.gemmes = o.gemmes; this.mats = o.mats; this.niv = { ...this.vierge().niv, ...o.niv }; this.gagne = o.gagne; this.stats = { ...this.vierge().stats, ...o.stats }; this.entame = !!o.entame;
    this.pouv = { ...pouvVierge(), ...o.pouv }; this.xp = o.xp; this.niveau = o.niveau; if (s.records) this.records = { ...s.records }; if (s.carriere) this.carriere = { ...this.carriere, ...s.carriere }; if (this.pouvoirs) { this.pouvoirs.dus = o.dus; this.pouvoirs.compte = 0; }
    this.min = Object.fromEntries(PLANETES.map(p => [p.id, o.min[p.id] || 0])); this.ou = PLANETES.some(p => p.id === o.ou) ? o.ou : 'verdane';
    /* Une planète libérée dans une ancienne sauvegarde compte comme un titan déjà battu. */
    this.champs = Object.fromEntries(PLANETES.map(p => { const vieux = !s.champs && (o.libres.includes(p.id) || (p.boss && o.gagne)); return [p.id, { ...champVierge(p.id), ...(vieux ? { titans: 1, danger: 2, max: 2, serie: 0 } : {}), ...(o.champs[p.id] || {}) }]; }));
    this.planetes.forEach(p => { p.libre = this.champs[p.id].titans > 0; p.ouverts = o.coffres[p.id] || []; if (p.uSol) p.uSol.uMal.value.forEach((m, i) => { m.w = p.sites.includes(i) ? 25 : 0; }); });
  },
  sauver() { try { localStorage.setItem(CLE, JSON.stringify(this.exporter())); } catch (e) { /* stockage indisponible : la partie continue sans */ } },
  charger(chaud) { if (chaud && chaud.stats) return chaud; try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; } },

  /* ---------- Démarrage ---------- */
  async demarrer(chaud) {
    const s = this.charger(chaud);
    Object.assign(this.reglages, s.reglages); this.idTenue = TENUES.some(t => t.id === s.idTenue) ? s.idTenue : 'nova'; Boutique.demarrer(s.skins); if (!Boutique.a(this.idTenue)) this.idTenue = 'nova';
    const canvas = document.getElementById('jeu'), mobile = matchMedia('(pointer:coarse)').matches, barre = document.querySelector('#charge i');
    try { this.rendu = new Rendu(canvas); } catch (e) { document.getElementById('barene').textContent = 'WebGL indisponible'; console.error(e); return; }
    this.q = { ...preset(this.reglages) };
    this.sc = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, 0.15, 6000);
    this.vue = { pos: v3(), q: new Quat(), fov: 60, avance: 4 }; this.trans = null;
    this.soleil = new THREE.DirectionalLight('#fff0d2', 2.55); this.soleil.castShadow = true;
    const o = this.soleil.shadow; o.mapSize.set(this.q.ombre, this.q.ombre); o.bias = -0.0006; o.normalBias = 0.05; Object.assign(o.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 190 });
    this.ambiance = new THREE.HemisphereLight('#bfe2ff', '#7a8a5a', 1.55);
    this.sc.add(this.soleil, this.soleil.target, this.ambiance);
    this.vraiSoleil = U.soleil.value.clone();
    this.ui = new Interface(); Commandes.installer(canvas); this.appliquer();
    addEventListener('resize', () => this.redimensionner());
    this.redimensionner();

    /* Les planètes sont sculptées une par une pour laisser la page respirer. */
    const etapes = PLANETES.length * 24; let n = 0;
    for (const def of PLANETES) {
      const P = new Planete(def); this.planetes.push(P);
      for (const _ of P.construire(this.q)) { n++; barre.style.width = Math.min(97, (n / etapes) * 145) + '%'; await new Promise(r => setTimeout(r)); }
      this.sc.add(P.groupe);
    }
    this.pouvoirs = new Pouvoirs(this.sc); this.importer(s);
    this.ciel = new Ciel(this.rendu.r, mobile ? 768 : 1024); this.sc.add(this.ciel.maille);
    this.herbe = new Herbe(this.q.herbe); this.sc.add(this.herbe.im, this.herbe.fl);
    this.fx = new Effets(this.sc, this.q); this.proj = new Projectiles(this.sc); this.butins = new Butins(this.sc); this.rayons = new Rayons(this.sc); this.allies = new Allies(this.sc);
    this.espace = new Espace(this.sc, this.planetes, this.q);
    this.navette = new Navette(this.sc); this.joueur = new Joueur(this.sc, this.tenue());
    this.creerChamp(); this.pv = this.pvMax(); this.bouclier = this.bouclierMax();
    this.installerMenu();
    this.dernier = performance.now();
    this.boucle(this.dernier);
    await new Promise(r => setTimeout(r, 60));
    Boutique.vues[this.idTenue] = this.portrait(this.tenue()); this.ui.boutonSkins();
    barre.style.width = '100%'; document.body.classList.remove('chargement');
    const b = document.getElementById('jouer'); b.disabled = false; for (const id of ['barene', 'bsurvie']) document.getElementById(id).disabled = false; document.getElementById('barene').textContent = 'En équipe'; this.majBoutons(); EnLigne.chercher().then(ok => this.ui.enLigne(ok));
  },
  majBoutons() { document.getElementById('jouer').textContent = 'Farming'; document.getElementById('neuf').hidden = !this.entame; },
  tenue() { return TENUES.find(t => t.id === this.idTenue); },
  appliquer() {
    const R = this.reglages; Son.volume = R.son; Son.musique = R.musique; Son.regler(); Commandes.sens = R.sens; document.documentElement.style.setProperty('--ech', R.touche); Commandes.inverse = R.inverse;
    const q = preset(R);
    this.rendu.msaa = q.msaa; this.rendu.lueur = q.lueur; this.rendu.alterne = !!q.alterne;
    if (this.maxPix !== q.pixels) { this.maxPix = q.pixels; this.dyn = 1; this.auto = null; }
    this.redimensionner();
    if (this.etat !== 'chargement') this.sauver();
  },
  redimensionner() {
    const l = innerWidth, h = innerHeight; if (!l || !h) return;
    this.rendu.echelle = Math.min(devicePixelRatio || 1, this.maxPix || 1.5) * (this.dyn || 1); this.rendu.u.uNet.value = this.rendu.echelle < devicePixelRatio - 0.1 ? 0.55 : 0; this.rendu.taille(l, h);
    this.cam.aspect = l / h; this.cam.updateProjectionMatrix();
  },
  /* Vignette d'une tenue, rendue par le jeu lui-même. */
  portrait(T) {
    const t = 160, r = this.rendu.r; if (!this.studio) { const sc = new THREE.Scene(), L = new THREE.DirectionalLight('#fff', 3), D = new THREE.DirectionalLight('#9fc4ff', 1.6); L.position.set(-2, 3, 4); D.position.set(3, 2, -4); sc.add(L, D, new THREE.HemisphereLight('#dff0ff', '#8899cc', 2.2)); const cv = document.createElement('canvas'); cv.width = cv.height = t; this.studio = { sc, cv, cam: new THREE.PerspectiveCamera(30, 1, 0.1, 20), c: new THREE.WebGLRenderTarget(t, t, { samples: 4 }), px: new Uint8Array(t * t * 4) }; }
    const { sc, cv, cam, c, px } = this.studio, cx = cv.getContext('2d'), anc = r.getClearAlpha(), p = new Perso(T); for (let i = 0; i < 12; i++) p.maj(0.04, { vx: 0, vz: 0, sol: true, vr: 0, tangage: 0, arme: 0, jet: 0, plane: false }); p.porte.visible = false; sc.add(p.racine);
    cam.position.set(-0.85, 2.1, 2.9); cam.lookAt(0, 1.94, 0); r.setClearAlpha(0); r.setRenderTarget(c); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(c, 0, 0, t, t, px); r.setRenderTarget(null); r.setClearAlpha(anc); sc.remove(p.racine); p.jeter();
    const im = cx.createImageData(t, t);
    for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) { const a = (y * t + x) * 4, b = ((t - 1 - y) * t + x) * 4; for (let k = 0; k < 3; k++) { const v = px[a + k] / 255; im.data[b + k] = 255 * (v < 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); } im.data[b + 3] = px[a + 3]; }
    cx.putImageData(im, 0, 0); return cv.toDataURL();
  },

  /* ---------- Menu ---------- */
  installerMenu() {
    const P = this.planetes[0];
    this.vider(); this.planete = P; this.herbe.poser(P); this.mode = 'pied'; this.vivant = true; if (P.batisses) P.batisses.forEach(b => b.refaire()); this.merveilles = new Merveilles(P);
    const d = P.depart, vers = this.planetes[2].pos.clone().normalize(), cap = vers.addScaledVector(d, -vers.dot(d)).normalize();
    this.capMenu = cap; this.merveilles.bete.installer(glisser(d, cap.clone().applyAxisAngle(d, 0.42), 30, P.R), cap);
    this.joueur.poser(P, d, cap.clone().negate()); this.joueur.perso.racine.visible = true;
    this.navette.garer(P, glisser(d, cap.clone().applyAxisAngle(d, -0.3), 12.5, P.R), cap.clone().negate().applyAxisAngle(d, 0.75));
    this.etat = 'menu'; this.salut = 0; this.invite = null; this.trans = null;
    document.body.classList.remove('jeu', 'pause', 'navette', 'action', 'survie', 'arene', 'choix'); Son.ambiance = 'menu'; Son.couper(true);
  },
  cameraMenu() {
    const J = this.joueur, d = J.up, f = this.capMenu, dr = v3().crossVectors(f, d), t = this.temps, portrait = innerWidth < innerHeight;
    const S = Boutique.ouverte, dist = portrait ? (S ? 10.5 : 9.5) : S ? 8.2 : 8.6, cote = this.coteMenu = amorti(this.coteMenu ?? 0, portrait ? 0 : S ? 1.2 * innerWidth / innerHeight : -1.3, 7, this.dt || 0.016), base = J.pos, hb = portrait && S ? 0.25 : portrait ? 1.5 : S ? 1.24 : 1.55;
    this.vue.pos.copy(base).addScaledVector(f, -dist).addScaledVector(d, S && !portrait ? 1.35 : 1.05).addScaledVector(dr, cote + (this.calme ? 0 : Math.sin(t * 0.25) * 0.18));
    const but = v3().copy(base).addScaledVector(d, hb).addScaledVector(dr, cote + 0.05).addScaledVector(f, 4);
    this.vue.q.setFromRotationMatrix(_bm.lookAt(this.vue.pos, but, d)); this.vue.fov = portrait ? 36 : 28;
  },
  versMenu() { this.finT = 0; if (this.survie) this.quitterSurvie(); if (this.arene) this.quitterArene(); this.sauver(); this.ui.fermerPause(); Commandes.liberer(); this.installerMenu(); this.majBoutons(); },
  recommencer() { this.finT = 0; if (this.survie) this.quitterSurvie(); if (this.arene) this.quitterArene(); const r = this.reglages; this.importer(this.vierge()); this.reglages = r; this.planetes.forEach(P => P.decors.forEach(o => { if (!o.vif) { o.vif = true; P.majDecor(o); } o.pv = o.pv0 ?? o.pv; })); this.sauver(); this.lancer(); },
  lancer() {
    if (Boutique.ouverte) Boutique.fermer();
    if (this.survie) this.quitterSurvie(); if (this.arene) this.quitterArene(); const neuf = !this.entame, P = (!this.champActif() || this.ou !== 'necroz') && this.planetes.find(p => p.id === this.ou) || this.planetes[0]; this.vider(); this.entame = true; this.pv = this.pvMax(); this.bouclier = this.bouclierMax(); this.vivant = true; this.mode = 'pied';
    this.joueur.etats.forEach((e, i) => { e.chauffe = 0; e.grille = false; e.balles = ARMES[i].chargeur || 0; e.recharge = 0; }); if (this.niv['arme' + this.joueur.arme] < 0) this.joueur.arme = 0;
    const vers = P.camps[P.sites[0]], cap = vers.clone().addScaledVector(P.depart, -vers.dot(P.depart)).normalize();
    this.joueur.poser(P, P.depart, cap); this.joueur.tangage = -0.06;
    this.navette.garer(P, glisser(P.depart, cap.clone().applyAxisAngle(P.depart, 1.9), 8.5, P.R), cap);
    this.navette.elan = 0; this.activer(P); this.retour = { P, d: P.depart.clone() };
    this.trans = { t: 0, d: 1.1, p: this.cam.position.clone(), q: this.cam.quaternion.clone(), f: this.cam.fov };
    this.etat = 'jeu'; document.body.classList.add('jeu'); document.body.classList.remove('navette', 'pause'); Son.couper(false); this.ui.cache = {}; Commandes.liberer(); Commandes.capturer();
    if (neuf) setTimeout(() => this.ui.banniere('Verdane', 'Récolte, remplis des contrats, puis appelle le titan'), 700); else this.ui.banniere(P.nom, P.def.devise);
    this.sauver();
  },
  /* Bouton Retour du téléphone : ferme ce qui est ouvert. Renvoie vrai s'il n'y a plus rien à fermer. */
  retourArriere() {
    const o = id => !document.getElementById(id).hidden, clic = id => { document.getElementById(id).click(); return false; };
    if (o('boutique')) return clic('fermerboutique'); if (o('survie')) return clic('fermersurvie'); if (o('finsurvie')) return clic('finmenu'); if (o('finmatch')) return clic('fmmenu'); if (o('salon')) return clic('quittersalon'); if (o('equipe')) return clic('fermerequipe'); if (o('fin')) return clic('continuer');
    if (o('pause')) return clic('reprendre'); if (this.etat === 'jeu') { this.pause(); return false; } return this.etat === 'menu' || this.etat === 'chargement';
  },
  pause() { if (this.etat !== 'jeu') return; this.etat = 'pause'; document.body.classList.add('pause'); document.body.classList.remove('jeu'); Commandes.liberer(); Son.couper(true); this.ui.ouvrirPause(this.arene ? 'commandes' : this.survie ? 'pouvoirs' : 'atelier'); this.sauver(); },
  reprendre() {
    this.ui.fermerPause(); if (this.etat !== 'pause') return;
    this.etat = 'jeu'; document.body.classList.add('jeu'); document.body.classList.remove('pause'); Commandes.liberer(); Commandes.capturer(); Son.couper(false);
  },

  /* ---------- Planète active ---------- */
  vider() {
    this.ennemis.forEach(e => e.retirer()); this.foreuses.forEach(f => f.mort || f.retirer()); this.coffres.forEach(c => this.sc.remove(c.m)); this.murs.forEach(m => m.retirer()); this.trous.forEach(t => t.retirer()); this.trous = []; if (this.nature) { this.nature.retirer(); this.nature = null; } this.gouts = {}; if (this.merveilles) { this.merveilles.retirer(); this.merveilles = null; } if (this.ferme) { this.ferme.retirer(); this.ferme = null; } if (this.obj) { this.obj.retirer(); this.obj = null; } if (this.allies) this.allies.vider(); if (this.pouvoirs) this.pouvoirs.vider(); if (this.joueur) this.joueur.finGrappin(); if (this.tresors) { this.tresors.retirer(); this.tresors = null; } if (this.planete && this.planete.fouille) this.planete.fouille.effacer(); if (this.joueur) this.joueur.outil = false; if (this.boss && !this.boss.mort) this.boss.retirer();
    this.ennemis = []; this.foreuses = []; this.coffres = []; this.murs = []; this.batis = []; this.fige = 0; this.pesanteur = 1; this.nuit = 0; this.proches = []; this.boss = null; this.butins.vider(); this.proj.l = [];
  },
  /* `nu` : juste le terrain, sans coffres ni farming. */
  activer(P, nu) {
    this.vider(); this.planete = P; this.herbe.poser(P); if (P.batisses) P.batisses.forEach(b => b.refaire());
    P.ouverts = P.ouverts || []; P.maree = 0; P.mines.forEach(o => { if (!o.vif) { o.vif = true; o.pv = o.pv0 ?? o.pv; P.majDecor(o); } });
    if (nu) return; P.fouille ??= new Fouille(P); this.merveilles = new Merveilles(P); if (!this.survie) { this.ou = P.id; this.poserCoffres(P); this.ferme = new Ferme(P); }
    this.tresors = new Tresors(P); this.nature = new Nature(P);
  },
  /* Les petites bêtes apprivoisées : une équipe pour la partie, une autre pour chaque survie. */
  meute() { return this.survie ? (this.survie.amis ??= []) : (this.amis ??= []); },
  poserCoffres(P) {
    this.coffres = this.coffres.filter(c => { if (c.largage) return true; this.sc.remove(c.m); return false; });
    P.coffresDir.forEach((d, i) => { if (P.ouverts[i]) return; const m = creerCoffre(); m.position.copy(P.point(d, 0)); repere(d, tangenteAuHasard(d, alea(i + 5)), m.quaternion); this.sc.add(m); this.coffres.push({ m, i, d, pos: m.position.clone(), up: d, t: 0, ouvert: false }); });
  },
  nbLibres() { return this.planetes.filter(p => p.libre).length; },
  danger() { return this.planete && this.champs[this.planete.id] ? this.champs[this.planete.id].danger : 1; },
  /* Vie des ennemis : suit le danger de la planète, ou la vague en survie. */
  /* Après la vague 9, la pente s'adoucit : n compte les vagues au-delà. */
  durete() { const v = this.survie ? this.survie.vague : 0, n = Math.max(0, v - 9); return this.arene ? 1 : this.survie ? 0.9 + Math.min(v, 9) * (0.1 + Math.min(v, 9) * 0.0035) + n * (0.1 + n * 0.004) - clamp(0.18 - v * 0.03, 0, 0.15) : (1 + (this.danger() - 1) * 0.34) * (1 + this.niveau * 0.025); },
  /* Force de leurs coups. */
  hargne() { if (this.arene) return 1; const v = this.survie ? this.survie.vague : 0; return this.survie ? 0.95 + Math.min(v, 9) * 0.05 + Math.max(0, v - 9) * 0.02 - clamp(0.23 - v * 0.03, 0, 0.2) : 0.95 + (this.danger() - 1) * 0.09; },
  pvMax() { return 100 + this.pouv.coeur * 25 + this.niv.armure * 10; },
  gagnerMin(id, n) { this.min[id] += n; if (this.temps - (this.tMin ?? -9) > 0.6) { this.tMin = this.temps; this.nMin = 0; } this.nMin += n; this.ui.minerai(id, this.nMin); },
  ancres() { return this.obj ? this.obj.ancres() : []; },
  /* Ennemi important en cours, affiché dans la grande barre. */
  /* Ce que les gourmands viennent croquer : le Grand Gâteau, ou un village en survie. */
  repas() { const o = this.obj, e = this.survie && this.survie.epreuve; return o && o.appat ? o : e && e.appat ? e : null; },
  vedette() { if (this.boss && !this.boss.mort && this.boss.etat !== 'dort') return this.boss; const v = (this.ferme && this.ferme.vedette()) || (this.obj && this.obj.vedette()) || (this.survie && this.survie.epreuve && this.survie.epreuve.vedette()); if (v) return v; const e = this.ennemis.find(e => !e.mort && (e.titan || (e.champion && e.alerte))); return e ? e.groupe || e : null; },
  bouclierMax() { return 100 + this.niv.bouclier * 25; },
  jetMax() { return (1.15 + this.niv.jet * 0.4) * (this.gouts.ballon > 0 ? 2.2 : 1); },
  renforts(f) {
    this.ui.annonce('Des renforts tombent du ciel'); Son.jouer('alarme');
    const l = this.danger() > 1 ? ['grunt', 'costaud', 'kamikaze', 'drone'] : ['grunt', 'grunt', 'kamikaze'];
    l.forEach((t, i) => { const d = glisser(f.d, tangenteAuHasard(f.d), rand(9, 15), f.P.R); if (!f.P.mouille(d)) this.ennemis.push(new Ennemi(t, f.P, d, { camp: f.i, alt: 38 + i * 7, alerte: true })); });
  },
  renfortsBoss(ph) { const P = this.boss.P; (ph === 2 ? ['drone', 'drone', 'costaud', 'kamikaze', 'kamikaze'] : ['drone', 'drone', 'grunt', 'grunt']).forEach((t, i) => this.ennemis.push(new Ennemi(t, P, glisser(this.boss.d, tangenteAuHasard(this.boss.d), rand(12, 24), P.R), { alt: 34 + i * 6, alerte: true }))); this.butins.lacher('coeur', this.boss.pos, 2); this.butins.lacher('bouclier', this.boss.pos, 2); },
  foreuseDetruite(f) { if (this.ferme) this.ferme.foreuse(f); },
  bossVaincu() { this.boss = null; },
  finCampagne() { this.etat = 'pause'; document.body.classList.add('pause'); document.body.classList.remove('jeu'); Commandes.liberer(); this.ui.bilan(this.stats); },

  /* Champ de force autour de la planète du boss. */
  creerChamp() {
    const P = this.planetes[5];
    this.champ = new THREE.Mesh(new THREE.IcosahedronGeometry(P.R + 60, 5), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: U.temps, uBruit: { value: TEX_BRUIT }, uF: { value: 1 } },
      vertexShader: 'varying vec3 vP,vV; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: GLSL_BRUIT + 'varying vec3 vP,vV; uniform float uT,uF; void main(){ vec3 n=normalize(vP); float f=pow(1.-abs(dot(n,vV)),2.); float a=bruit(vP*.06+uT*.25).r*.6+bruit(vP*.16-uT*.4).g*.4; float l=smoothstep(.06,.0,abs(a-.5)); gl_FragColor=vec4(vec3(1.3,.2,1.1)*(f*.8+l*.55)*uF,1.); }',
    }));
    this.champ.position.copy(P.pos); this.champ.renderOrder = 3; this.sc.add(this.champ);
  },
  champActif() { return this.nbLibres() < LIBRES_POUR_BOSS && !this.gagne; },

  /* ---------- Transitions à pied / navette ---------- */
  glisserCamera(d = 0.8) { this.trans = { t: 0, d, p: this.cam.position.clone(), q: this.cam.quaternion.clone(), f: this.cam.fov }; },
  monter() { this.mode = 'navette'; this.joueur.perso.racine.visible = false; this.navette.arrive = false; const f = v3(0, 0, 1).applyQuaternion(this.navette.q); this.navette.regard.copy(this.navette.q); this.glisserCamera(1.1); this.navette.decoller(); document.body.classList.add('navette'); this.invite = null; this.nord.copy(f); },
  descendre() {
    const N = this.navette, P = N.P, f = v3(0, 0, 1).applyQuaternion(N.q), g = v3().crossVectors(N.d, f);
    this.mode = 'pied'; this.joueur.poser(P, glisser(N.d, g, 4.3, P.R), f); this.joueur.tangage = 0; this.joueur.perso.racine.visible = true; this.joueur.carb = 1; this.glisserCamera(0.9); document.body.classList.remove('navette');
    this.retour = { P, d: this.joueur.up.clone() };
    if (!P.vu) { P.vu = true; if (!P.libre && P.id !== 'verdane') this.ui.banniere(P.nom, P.def.devise); }
  },
  sauter() {
    const N = this.navette, P = this.planete, d = P.haut(N.pos, v3()), f = N.avant(v3());
    this.mode = 'pied'; this.joueur.poser(P, d, f.lengthSq() ? f : tangenteAuHasard(d), Math.max(3, P.altitude(N.pos) - 3)); this.joueur.auSol = false; this.joueur.v.copy(N.v).multiplyScalar(0.45).addScaledVector(d, -this.joueur.v.dot(d)).clampLength(0, 18); this.joueur.vr = -3; this.joueur.tangage = -0.35;
    this.joueur.perso.racine.visible = true; N.etat = 'loin'; N.m.visible = false; this.glisserCamera(0.7); document.body.classList.remove('navette'); Son.jouer('dash'); this.retour = { P, d: P.depart.clone() };
    if (!P.vu) { P.vu = true; if (!P.libre) this.ui.banniere(P.nom, P.def.devise); }
  },

  /* ---------- Requêtes utilisées par les autres modules ---------- */
  cible() { return this.mode === 'navette' ? this.navette.pos : this.joueur.c; },
  vitesse() { return this.mode === 'navette' ? this.navette.v : _vit.copy(this.joueur.v).addScaledVector(this.joueur.up, this.joueur.vr * 0.4); },
  volume(p) { return clamp(1.05 - p.distanceTo(this.cam.position) / 85); },
  degage(a, b) { const P = this.planete; if (!P) return true; for (let i = 1; i < 6; i++) if (P.altitude(_vd.lerpVectors(a, b, i / 6)) < 0.1) return false; if (this.batis.length) { const D = _vd.copy(b).sub(a), L = D.length(); D.multiplyScalar(1 / (L || 1)); for (const m of this.batis) if (m.touche(a, D, L) >= 0) return false; } return true; },
  premier(a, dir, L, r, avecSol = true) {
    let m = null; const garde = (t, type, o, crit, pare) => { if (t >= 0 && (!m || t < m.t)) m = { t, type, o, crit, pare }; };
    for (const e of this.ennemis) { if (e.mort) continue; const x = e.touche(a, dir, L, r); if (x) garde(x.t, 'ennemi', e, x.crit, x.pare); }
    for (const f of this.foreuses) { if (f.mort) continue; const x = f.touche(a, dir, L, r); if (x) garde(x.t, 'foreuse', f, x.crit); }
    if (this.arene && this.arene.mode.touche) garde(this.arene.mode.touche(a, dir, L, r), 'boule', null);
    if (this.boss && !this.boss.mort) { const x = this.boss.touche(a, dir, L, r); if (x) garde(x.t, 'boss', this.boss, x.crit); }
    if (this.planete) {
      for (const b of this.batis) garde(b.touche(a, dir, L), 'bati', b); if (this.merveilles) this.merveilles.touche(a, dir, L, r, garde);
      for (const o of this.proches) if (o.vif && o.rc) garde(rayonSphere(a, dir, L, _vd.copy(o.p).addScaledVector(o.d, o.yc), o.rc + r), 'decor', o);
      if (avecSol) { const P = this.planete, pas = Math.max(1, Math.min(2.2, L / 3)), fin = m ? m.t : L; if (P.altitude(a) > 0) for (let t = pas; ; t += pas) { const k = Math.min(t, fin); if (P.altitude(_vd.copy(a).addScaledVector(dir, k)) < 0) { let b = k - pas, c = k; for (let i = 0; i < 5; i++) { const x = (b + c) / 2; if (P.altitude(_vd.copy(a).addScaledVector(dir, x)) < 0) c = x; else b = x; } garde(Math.max(0, b), 'sol', null); break; } if (k >= fin) break; } }
    } else { const x = this.espace.touche(a, dir, L, r); if (x) garde(x.t, 'roche', x.o); }
    return m;
  },
  /* Point visé par le réticule, avec une légère aide (plus forte au tactile). */
  visee(dir, L) {
    const a = _va.copy(this.cam.position).addScaledVector(dir, this.vue.avance + 0.6), m = this.premier(a, dir, L, 0), but = v3().copy(a).addScaledVector(dir, m ? m.t : L);
    if (!m || !['ennemi', 'boss', 'foreuse'].includes(m.type)) { const c = this.verrou(dir, L, this.reglages.aide ? (this.mode === 'navette' ? 0.992 : 0.987) : Commandes.tactile ? 0.9945 : this.mode === 'navette' ? 0.9975 : 0.9996); if (c && c.centre(_vb).distanceTo(a) < (m ? m.t + 3 : L)) { but.copy(_vb); if (this.mode === 'navette' && c.v) but.addScaledVector(_vd.copy(c.v).sub(this.navette.v), _vb.distanceTo(this.navette.pos) / 430); } }
    return but;
  },
  /* Aide à la visée, au choix du joueur : le viseur ralentit près d'un ennemi, et le suit tout seul quand on tire ou qu'on vise.
     Un geste franc du pouce ou de la souris garde toujours le dernier mot. */
  assister(dt, C, s) {
    const A = this.suivi ??= { o: null, t: 0, r: { dx: 0, dy: 0 } }, J = this.joueur, h = J.up, L = J.regard(), o = this.cam.position, r = A.r; r.dx = C.dx * s; r.dy = C.dy * s; A.t -= dt;
    const note = e => { if (e.mort || e.cache) return -1; const d = e.centre(_vc).sub(o), l = d.length(); return l > 80 ? -1 : d.dot(L) / l; };
    if (A.o && note(A.o) < 0.95) A.o = null;
    if (A.t < 0) { A.t = 0.12; let b = null, m = 0.97; for (const e of [...this.ennemis, ...this.foreuses, ...(this.boss && this.boss.etat !== 'dort' ? [this.boss] : [])]) { const c = note(e); if (c < 0.96) continue; const k = c + (e === A.o ? 0.012 : 0) + 0.004 * (1 - e.pos.distanceTo(o) / 80); if (k > m && this.degage(o, e.centre(v3()))) { m = k; b = e; } } A.o = b; }
    if (!A.o || this.surObjet) return r;
    const d = A.o.centre(_vc).sub(o), y = d.dot(h), p = d.addScaledVector(h, -y), el = Math.atan2(y, p.length()) - J.tangage, an = Math.atan2(_vb.crossVectors(J.cap, p).dot(h), J.cap.dot(p)), er = Math.hypot(an, el), geste = Math.hypot(C.dx, C.dy) / Math.max(dt, 0.004);
    if (er < 0.16) { const f = lerp(0.5, 1, er / 0.16); r.dx *= f; r.dy *= f; }
    if ((C.tir || C.vise) && er > 0.002) { const v = Math.min(er * 7, 2.4) * clamp(1 - geste / 2.4) * dt; r.dx -= an / er * v; r.dy -= el / er * v; }
    return r;
  },
  verrou(dir, L, seuil) {
    let b = null, s = seuil; const p = this.cam.position;
    for (const e of [...this.ennemis, ...this.foreuses, ...(this.boss && this.boss.etat !== 'dort' ? [this.boss] : [])]) { if (e.mort || e.cache) continue; const d = e.centre(_vc).sub(p), l = d.length(); if (l > L) continue; const c = d.dot(dir) / l; if (c > s) { s = c; b = e; } }
    return b;
  },
  toucheAmie(a, dir, L, r, o) {
    if (this.arene) return this.arene.collision(a, dir, L, r, o);
    const m = this.premier(a, dir, L, r); if (!m) return null;
    const point = v3().copy(a).addScaledVector(dir, m.t); if (o.crit) m.crit = true; if (!o.zone) this.frapper(m, o.deg, point, o.joueur, o.src); return { point, o: m.type === 'ennemi' ? m.o : null };
  },
  frapper(m, deg, point, joueur, src) {
    if (this.arene) { if (m.type === 'ennemi') this.arene.degats(m.o, deg * K_ARENE, this.arene.moi.id, false, point); return; }
    if (m.type === 'decor') { this.casser(m.o, deg); return; } if (m.type === 'roche') { this.espace.casser(m.o, deg); return; } if (m.type === 'objet') { this.merveilles.frapper(m.o); return; } if (m.type === 'sol' || m.type === 'bati') return;
    if (m.o.mort) return;
    /* Les titans et les champions se battent à pied : les tirs de navette glissent dessus. */
    if (src === 'navette' && (m.type === 'boss' || m.o.champion || m.o.titan)) {
      if (this.temps - (this.tPare || 0) > 0.09) { this.tPare = this.temps; Son.jouer('pare', this.volume(point)); this.fx.impact(point, _vb.copy(this.cible()).sub(point).normalize(), '#8fdcff'); }
      if (this.temps - (this.tBlinde ?? -9) > 5) { this.tBlinde = this.temps; this.ui.annonce(`${m.type === 'boss' ? 'Goinfrax' : m.o.e.nom} ne craint pas la navette : pose-toi et finis-le à pied`); }
      return;
    }
    const lynx = 1 + 0.4 * this.pouv.lynx;
    if (m.pare) { m.o.blesser(deg * 0.06, point); m.o.pavois = (m.o.pavois ?? 230 * this.durete()) - deg; if (m.o.pavois <= 0) m.o.arracher(); this.ui.touche(false, false); if (this.temps - (this.tPare || 0) > 0.09) { this.tPare = this.temps; Son.jouer('pare', this.volume(point)); this.fx.impact(point, _vb.copy(m.o.cap), '#8fdcff'); } if (joueur && !src && deg > 40) m.o.etourdi = Math.max(m.o.etourdi, 0.7); return; }
    let d = joueur ? deg * this.pouvoirs.mult() * (1 + 0.5 * this.joueur.taille) * (this.gouts.piment > 0 ? 1.3 : 1) : deg; if (m.crit) d *= m.type === 'boss' ? (1 + lynx) / 2 : 1.6 * lynx; if (m.o.gel > 0) d *= 1.5; if (m.type === 'foreuse' && !joueur) d *= 0.45;
    if (m.type === 'boss' || (m.o.titan && !m.o.titanPetit)) d = this.encaisser(m.o, d, joueur);
    const vu = m.type === 'boss' ? (m.crit ? d * 1.35 : d * 0.5) : d; m.o.blesser(d, point, m.crit); if (m.crit) this.stats.crits++; if (joueur && !src) this.pouvoirs.toucher(m, d, point);
    this.ui.nombre(point, vu, m.crit); this.ui.touche(m.crit, m.o.mort); this.tTouche = (this.tTouche || 0); if (this.temps - this.tTouche > 0.05) { Son.jouer(m.crit ? 'critique' : 'touche'); this.tTouche = this.temps; }
  },
  /* Un boss ne fond pas : au-delà d'un certain rythme, les dégâts en trop comptent moins. Les alliés, eux, ne font que l'agacer. */
  encaisser(o, d, joueur) {
    if (!joueur) d *= 0.5; const M = o.max || 1, seau = M * 0.045; o.chaud = Math.max(0, (o.chaud || 0) - (this.temps - (o.tChaud ?? this.temps)) * M * 0.013); o.tChaud = this.temps;
    const libre = Math.min(d, Math.max(0, seau - o.chaud)), r = libre + (d - libre) * 0.35; o.chaud += r; return r;
  },
  /* Les boss cassent les constructions qu'ils touchent. */
  pietiner(dt) {
    /* Les géants tassent aussi la terre : pas de cachette au fond d'un trou. */
    if (this.planete && this.planete.trouee()) { const F = this.planete.fouille; for (const e of [...this.ennemis, this.boss]) if (e && !e.mort && !e.cache && !e.vol && (e.titan || e === this.boss)) F.tasser(this.planete.haut(e.pos, _vc), Math.min(7, (e.e ? e.e.r : 5) + 2.5), dt * 7); }
    this.tPietine = (this.tPietine || 0) - dt; if (this.tPietine > 0 || !this.murs.length && !this.batis.length) return; this.tPietine = 0.25;
    for (const e of [...this.ennemis, ...(this.boss && this.boss.etat !== 'dort' ? [this.boss] : [])]) { if (e.mort || e.cache || !(e.titan || e.champion || e === this.boss)) continue; const r = Math.min(6, e.e.r || 5.5), c = e.centre(v3()); for (const m of this.murs) if (!m.mort && m.milieu(_vb).distanceTo(c) < r + (m.type === 'tour' ? 4.2 : 2.6)) { m.blesser(e.champion ? 45 : 70 + 12 * r); this.fx.poussiere(_vb.clone(), this.planete.def.sol, 3, 0.7); } for (const b of this.batis) if (b.milieu(_vb).distanceTo(c) < r + b.ray * 0.8) b.blesser(e.champion ? 60 : 90 + 20 * r); }
  },
  /* Tir du sniper : traverse tout jusqu'au sol, puis rebondit si le pouvoir est là. */
  percer(b, but, deg) {
    if (this.arene) { this.arene.rayon(this.arene.moi, b, v3().copy(but).sub(b).normalize(), deg, 170); return; }
    const L = this.joueur.regard(), a = v3().copy(this.cam.position).addScaledVector(L, this.vue.avance + 0.3), dir = v3().copy(but).sub(a).normalize(), P = this.planete; let fin = 220; if (dir.dot(L) < 0.8) dir.copy(L);
    if (P) for (let t = 1.5; t < fin; t += 1.5) if (P.altitude(_vd.copy(a).addScaledVector(dir, t)) < 0) { fin = t; break; }
    const l = []; for (const e of [...this.ennemis, ...this.foreuses, ...(this.boss ? [this.boss] : [])]) { if (e.mort) continue; const x = e.touche(a, dir, fin, 0.16); if (x) l.push({ ...x, o: e, type: e === this.boss ? 'boss' : this.foreuses.includes(e) ? 'foreuse' : 'ennemi' }); }
    for (const o of [...this.proches]) if (o.vif && o.rc && Number.isFinite(o.pv)) { const t = rayonSphere(a, dir, fin, _vd.copy(o.p).addScaledVector(o.d, o.yc), o.rc); if (t >= 0) this.casser(o, deg * 0.8); }
    if (this.merveilles) { const v = new Set(); this.merveilles.touche(a, dir, fin, 0, (t, _, o) => { if (t >= 0) v.add(o); }); v.forEach(o => this.merveilles.frapper(o)); }
    l.sort((x, y) => x.t - y.t); const bout = v3().copy(a).addScaledVector(dir, fin); this.rayons.trait(b, bout, '#ff4b9a', 0.09, 0.32); this.rayons.trait(b, bout, '#ffffff', 0.03, 0.2); this.fx.impact(bout, _vb.copy(dir).negate(), '#ff4b9a');
    for (const x of l) { const p = v3().copy(a).addScaledVector(dir, x.t); this.frapper(x, deg * (x.crit ? 1.35 : 1), p, true); this.fx.part.gerbe(p, 8, ['#ff4b9a', '#ffffff'], 9, 0.3, 0.4, 0.04, { f: 2.4 }); if (x.pare) break; }
    let n = this.pouv.ricochet, der = l.length ? l[l.length - 1] : null; if (der) { const vus = new Set(l.map(x => x.o)); let p = v3().copy(a).addScaledVector(dir, der.t); while (n-- > 0) { const e = this.pouvoirs.voisin(p, 22, vus); if (!e) break; vus.add(e); const c = e.centre(v3()); this.rayons.trait(p, c, '#ff4b9a', 0.07, 0.3); this.frapper({ type: 'ennemi', o: e, crit: !!this.pouv.flipper }, deg * 0.6, c, true, 'rebond'); p = c; } }
  },
  degatsZone(p, zone, deg, joueur, src) {
    const f = d => 1 - (d / zone) * 0.6;
    for (const e of [...this.ennemis]) { if (e.mort) continue; if (e.cache) continue; const d = Math.max(0, e.distance ? e.distance(p) : e.centre(_vb).distanceTo(p) - e.e.r); if (d < zone) { this.frapper({ type: 'ennemi', o: e }, deg * f(d), e.centre(v3()), joueur, src); if (!e.mort && e.vr !== undefined && !e.vol) { e.vr = 7; e.alt = Math.max(e.alt, 0.05); } } }
    for (const o of this.foreuses) if (!o.mort) { const d = Math.max(0, o.centre(_vb).distanceTo(p) - 3); if (d < zone) this.frapper({ type: 'foreuse', o, crit: false }, deg * f(d) * 1.3, _vb.clone(), joueur, src); }
    if (this.boss && !this.boss.mort) { const d = Math.max(0, this.boss.pos.distanceTo(p) - 5); if (d < zone) this.frapper({ type: 'boss', o: this.boss, crit: this.boss.ouvert > 0.5 }, deg * f(d), p.clone(), joueur, src); }
    if (this.planete) for (const o of [...this.proches]) { if (o.vif && _vb.copy(o.p).addScaledVector(o.d, o.yc).distanceTo(p) < zone + o.rc * 0.5) this.casser(o, deg * 1.4); }
    else for (const o of this.espace.l) if (o.vif && o.p.distanceTo(p) < zone + o.r) this.espace.casser(o, deg);
    if (this.merveilles) this.merveilles.souffle(p, zone); for (const b of this.batis) if (b.milieu(_vb).distanceTo(p) < zone + b.ray * 0.6) b.blesser(deg * 0.5);
    this.cratere(p, zone);
    if (joueur && this.mode === 'pied' && !this.joueur.monture) { const d = this.joueur.c.distanceTo(p); if (d < 4.5) { this.joueur.vr = Math.max(this.joueur.vr, 15 * (1 - d / 7)); this.joueur.auSol = false; this.blesser(9 * (1 - d / 4.5), p); } }
  },
  toucheEnnemie(a, dir, L, r, o) {
    if (this.arene) return this.arene.collision(a, dir, L, r, o);
    let t = -1, mur = null;
    for (const l of [this.murs, this.batis]) for (const m of l) { const x = m.touche(a, dir, L); if (x >= 0 && (t < 0 || x < t)) { t = x; mur = m; } }
    const R = this.repas(), g = R ? R.touche(a, dir, L, r) : -1; if (g >= 0 && (t < 0 || g < t)) { if (!o.zone) R.blesser(o.deg); return { point: v3().copy(a).addScaledVector(dir, g) }; }
    const vol = this.mode === 'navette', x = this.vivant && !(this.joueur.dash > 0 && !vol) ? rayonSphere(a, dir, L, this.cible(), (vol ? 2.3 : 0.62 * this.joueur.ech) + r) : -1;
    if (x >= 0 && (t < 0 || x < t)) { const p = v3().copy(a).addScaledVector(dir, x); if (!o.zone) this.blesser(o.deg, a); return { point: p }; }
    if (t >= 0) { mur.blesser(o.deg * 1.3); Son.jouer('pouf', 0.35); return { point: v3().copy(a).addScaledVector(dir, t) }; }
    if (this.planete && this.planete.altitude(_vd.copy(a).addScaledVector(dir, L)) < 0) return { point: _vd.clone() };
    if (this.merveilles) { let m = null; this.merveilles.touche(a, dir, L, r, (t, _, o) => { if (t >= 0 && o.f.cache && (!m || t < m.t)) m = { t, o }; }); if (m) { this.merveilles.frapper(m.o); return { point: v3().copy(a).addScaledVector(dir, m.t) }; } }
    for (const d of this.proches) if (d.vif && d.r > 0.4) { const k = rayonSphere(a, dir, L, _vb.copy(d.p).addScaledVector(d.d, d.yc), Math.min(d.rc, d.r + 0.5)); if (k >= 0) { this.casser(d, o.deg * 0.7); return { point: v3().copy(a).addScaledVector(dir, k) }; } }
    return null;
  },
  casser(o, deg) {
    if (!o.vif || this.arene) return; o.pv0 = o.pv0 ?? o.pv;
    if (!Number.isFinite(o.pv)) return;
    o.pv -= deg; o.rebond = 1; this.rebonds.add(o);
    if (o.pv > 0) return;
    o.vif = false; this.rebonds.delete(o); const P = this.planete; P.majDecor(o, 0, 0);
    const c = _vb.copy(o.p).addScaledVector(o.d, o.yc).clone(), g = o.im.geometry.attributes.color, coul = [0.1, 0.4, 0.7, 0.95].map(k => { const i = (g.count * k) | 0; return '#' + new Color(g.getX(i), g.getY(i), g.getZ(i)).getHexString(); });
    this.fx.deb.jeter(c, clamp(Math.round(o.rc * 5), 5, 18), coul, 6, clamp(o.rc * 0.26, 0.2, 0.6)); this.fx.part.gerbe(c, 8, coul, 5, 0.7, o.rc * 0.7, o.rc * 1.4, { fumee: 1, frein: 3 }); Son.jouer('pouf', this.volume(c));
    if (o.minerai && this.ferme) this.ferme.mine(o, c);
    if (o.mat) { this.mats = Math.min(999, this.mats + o.mat); if (this.temps - (this.tMat || 0) > 0.7) { this.ui.fil(`+${o.mat} matériaux`); this.tMat = this.temps; } }
    if (o.gemme && Math.random() < o.gemme) this.butins.lacher('cristal', c, 2); if (o.rc > 2.5) this.butins.lacher(pioche(['coeur', 'bouclier']), c);
  },
  victime(e) {
    this.stats.kills++; this.ui.touche(false, true); this.ennemis = this.ennemis.filter(o => !o.mort); this.pouvoirs.ko(e); const pts = this.survie ? this.survie.vaincu(e) : 0;
    this.ui.fil(`${e.type === 'oeuf' ? 'Œuf cassé' : 'K.-O. ' + e.e.nom}${pts ? ` +${pts}` : ''}`); if (this.obj) this.obj.vaincu(e); if (this.ferme) { this.ferme.evenement('vaincu', e); if (Math.random() < 0.22) this.butins.lacher('min_' + this.ferme.id, e.pos.clone().addScaledVector(e.up, 1), 1, this.ferme.valeur(1)); }
  },
  ramasser(o) {
    if (o.type.startsWith('min_')) { this.gagnerMin(o.type.slice(4), o.val); if (this.temps - (this.tG || 0) > 0.04) { Son.jouer('gemme', 0.8); this.tG = this.temps; } }
    else if (o.type === 'cristal') { this.gemmes += o.val; if (this.survie) this.survie.score += o.val * 5; if (this.temps - (this.tG || 0) > 0.04) { Son.jouer('gemme'); this.tG = this.temps; } }
    else { if (o.type === 'coeur') this.pv = Math.min(this.pvMax(), this.pv + 25); else this.bouclier = Math.min(this.bouclierMax(), this.bouclier + 35); Son.jouer('soin'); this.soin = 1; this.ui.fil(o.type === 'coeur' ? '+25 vie' : '+35 bouclier'); }
  },
  blesser(d, de, direct) {
    if (!this.vivant || this.etat !== 'jeu' || this.navette.etat === 'monte' || (this.mode === 'navette' && this.navette.etat === 'pose')) return;
    if (this.arene && (this.arene.etat !== 'jeu' || this.arene.moi.protege > 0)) return;
    if (this.mode === 'navette') d *= 0.8; else { d *= this.joueur.monture ? 0.55 : 1 - 0.5 * this.joueur.taille; if (this.survie && this.survie.epreuve && this.survie.epreuve.abri) d *= 0.25; if (this.gouts.noix > 0) d *= 0.6; }
    /* À l'intérieur d'une tour, ce sont surtout ses murs qui encaissent. */
    if (!direct && this.mode === 'pied' && this.joueur.dedans) { this.joueur.dedans.blesser(d * 2.2); d *= 0.35; }
    this.repos = 0; const b = direct ? 0 : Math.min(this.bouclier, d); this.bouclier -= b; this.pv -= d - b; this.mal = Math.max(this.mal || 0, clamp(d / 26, 0.3, 1)); this.fx.trembler(clamp(d / 34, 0.15, 0.8));
    if (b && this.bouclier <= 0) Son.jouer('casse'); else Son.jouer('aie'); if (de) this.ui.degat(de); if (this.mode === 'navette') this.navette.flash = 1; else { this.joueur.perso.mat.u.uFlash.value = 0.6; }
    if (this.pv <= 0) this.mourir(); else this.allies.coup();
  },
  mourir() {
    this.pv = 0; this.vivant = false; this.tMort = 3.2; this.stats.morts++; const p = this.cible().clone(), t = this.tenue();
    this.fx.explosion(p, this.mode === 'navette' ? 4 : 1.3, ['#59d8ff', '#ffffff', t.c1], { debris: 22, couleurs: [t.c1, t.c2, t.c3, t.c4] });
    this.joueur.perso.racine.visible = false; if (this.mode === 'navette') this.navette.m.visible = false; this.joueur.finGrappin(); this.joueur.descendre(); if (this.arene) { this.tMort = REVIENT; this.arene.tomberMoi(); return; } if (this.survie) { this.tMort = 2.6; this.ui.banniere('Pulvérisé', `Tombé à la vague ${this.survie.vague}`); return; } const k = Math.floor(this.gemmes * 0.15); this.gemmes -= k; this.ui.banniere('Pulvérisé', k ? `Tu perds ${k} cristaux. Retour en piste` : 'Retour en piste');
  },
  renaitre() {
    if (this.arene) { this.placerArene(true); return; }
    const { P, d } = this.retour; this.pv = this.pvMax(); this.bouclier = this.bouclierMax(); this.vivant = true; this.mode = 'pied'; document.body.classList.remove('navette');
    if (this.planete !== P) this.activer(P); const cap = tangenteAuHasard(d); this.joueur.poser(P, d, cap, 16); this.joueur.auSol = false; this.joueur.perso.racine.visible = true; this.proj.l = this.proj.l.filter(o => o.ami);
    const s = this.navette.terrain(P, glisser(d, v3().crossVectors(d, cap), 8, P.R)) || d; this.navette.m.visible = true; this.navette.garer(P, s, cap); this.cam.position.copy(this.joueur.pos).addScaledVector(d, 9);
  },
  payable(id) { const n = this.niv[id], c = cout(id, n); return n >= 0 && n < AMELIOS.find(a => a.id === id).max && this.gemmes >= c.g && Object.entries(c.m).every(([k, q]) => this.min[k] >= q); },
  ameliorer(id) { if (!this.payable(id)) { Son.jouer('non'); return; } const c = cout(id, this.niv[id]); this.gemmes -= c.g; for (const k in c.m) this.min[k] -= c.m[k]; this.niv[id]++; if (id === 'bouclier') this.bouclier = this.bouclierMax(); Son.jouer('achat'); this.ui.atelier(); this.sauver(); },
  ouvrir(c) {
    c.ouvert = true; c.t = 0; if (!c.largage) this.planete.ouverts[c.i] = true; this.stats.coffres++; Son.jouer('coffre'); this.fx.part.gerbe(_vb.copy(c.pos).addScaledVector(c.up, 1).clone(), 30, ['#ffd23d', '#ffffff', '#5affe0'], 8, 0.9, 0.5, 0.05, { f: 2.2, dir: c.up, pousse: 0.9, g: 9 });
    const n = this.niv, p = _vb.copy(c.pos).addScaledVector(c.up, 1.2).clone();
    if (n.arme1 < 0) { n.arme1 = 0; this.joueur.choisir(1); this.ui.banniere('Pompe Bourrasque', 'Dévastatrice de près. Tire vers le bas en l’air pour rebondir'); }
    else if (n.arme2 < 0) { n.arme2 = 0; this.joueur.choisir(2); this.ui.banniere('Lance-Nova', 'De grosses explosions. Reste à distance'); }
    else if (n.arme3 < 0) { n.arme3 = 0; this.joueur.choisir(3); this.ui.banniere('Sniper Aiguille', `${Commandes.tactile ? 'Touche Viser' : 'Clic droit'} pour la lunette. Le rayon traverse tout le monde`); }
    else if (n.arme4 < 0) { n.arme4 = 0; this.joueur.choisir(4); this.ui.banniere('Trou noir de poche', 'Aspire les ennemis, puis implose. À combiner'); }
    else { const l = ['arme0', 'arme1', 'arme2', 'arme3', 'arme4'].filter(k => n[k] < 4); if (l.length && (this.survie || Math.random() < 0.3)) { const k = pioche(l); n[k]++; const a = AMELIOS.find(x => x.id === k); this.ui.banniere(a.nom, `Passe en ${RARETES[n[k]].nom.toLowerCase()}`); } else this.ui.banniere('Jackpot', this.ferme ? 'Une pluie de cristaux et de minerai' : 'Une pluie de cristaux'); this.butins.lacher('cristal', p, 18); if (this.ferme) this.butins.lacher('min_' + this.ferme.id, p, 8, this.ferme.valeur(2)); }
    this.mats = Math.min(999, this.mats + 30); this.butins.lacher('cristal', p, 10); this.butins.lacher('bouclier', p); this.sauver();
  },

  /* ---------- Textes de mission et repères ---------- */
  mission() {
    const P = this.planete, n = this.nbLibres(); if (this.arene) return this.arene.texte(); if (this.survie) return this.survie.texte(); if (P && this.ferme) return this.ferme.texte();
    if (this.champActif()) return { t: 'Espace', s: `Bats ${LIBRES_POUR_BOSS} titans pour ouvrir Nécroz`, n, max: LIBRES_POUR_BOSS };
    return { t: 'Espace', s: this.gagne ? 'Choisis une planète à farmer' : 'Goinfrax t’attend sur Nécroz', n: 0, max: 0 };
  },
  /* Un repère reste visible au-dessus de l'horizon même quand sa cible est de l'autre côté de la planète. */
  balise(pos, up, h) {
    const p = v3().copy(pos).addScaledVector(up, h), P = this.planete; if (!P || this.mode !== 'pied') return p;
    const o = this.cam.position, u = P.haut(o, v3()), d = v3().copy(p).sub(o), l = d.length(); if (d.dot(u) / l > 0.1) return p;
    const t = v3().copy(pos).sub(P.pos).normalize(); t.addScaledVector(u, -t.dot(u)).normalize(); return t.multiplyScalar(60).addScaledVector(u, 6).add(o);
  },
  reperes() {
    const l = [], c = this.cible(), P = this.planete, D = p => p.distanceTo(c), vol = this.mode === 'navette';
    for (const r of [...(this.ferme ? this.ferme.reperes() : []), ...(this.survie ? this.survie.reperes() : []), ...(this.arene ? this.arene.reperes() : []), ...(this.merveilles ? this.merveilles.reperes() : []), ...(this.tresors ? this.tresors.reperes() : []), ...(this.nature ? this.nature.reperes() : [])]) { r.d = D(r.pos); l.push(r); }
    const cf = this.ferme && this.ferme.contrat && this.ferme.contrat.type === 'foreuses'; this.foreuses.forEach(f => { if (!f.mort && (cf || D(f.pos) < 75) && !(this.ferme && this.ferme.titan)) l.push({ id: 'f' + f.i, i: 'i-foreuse', c: '#ff7ac8', p: this.balise(f.pos, f.up, 10), d: D(f.pos) }); });
    this.coffres.forEach(k => { const d = D(k.pos); if (!k.ouvert && (d < 45 || k.largage)) l.push({ id: 'c' + (k.largage ? 'l' + (k.no ??= Math.random()) : k.i), i: 'i-coffre', c: '#ffd83d', p: v3().copy(k.pos).addScaledVector(k.up, 2.4), d, proche: !k.largage }); });
    if (this.boss && !this.boss.mort && D(this.boss.pos) > 40) l.push({ id: 'b', i: 'i-boss', c: '#ff7ac8', p: this.balise(this.boss.pos, this.boss.up, 9), d: D(this.boss.pos) });
    if (!vol && this.navette.etat === 'sol' && D(this.navette.pos) > 7) l.push({ id: 'n', i: 'i-navette', c: '#6fdcff', p: this.balise(this.navette.pos, this.navette.d, 3), d: D(this.navette.pos) });
    if (vol) this.planetes.forEach(o => { if (o === P) return; const bloque = o.def.boss && this.champActif(), E = this.champs[o.id], pret = E.serie >= CONTRATS_PAR_TITAN; l.push({ id: o.id, i: o.def.boss ? 'i-boss' : 'i-planete', c: bloque ? '#b9a4d8' : pret ? '#ff7ac8' : MINERAIS[o.id].haut, p: o.pos, d: D(o.pos) - o.R, t: o.nom + (bloque ? ' (verrouillée)' : pret ? ' (titan prêt)' : ` (danger ${E.danger})`) }); });
    if (vol) this.ennemis.forEach((e, i) => { if (e.type === 'soucoupe') l.push({ id: 's' + i, i: 'i-coeur', c: '#ff4b5c', p: e.pos, d: D(e.pos) }); });
    return l;
  },

  /* ---------- Boucle ---------- */
  boucle(t) {
    requestAnimationFrame(x => this.boucle(x));
    const brut = (t - this.dernier) / 1000; this.dernier = t; let dt = clamp(brut, 0.001, 0.05);
    /* Une esquive parfaite ralentit le temps un court instant. */
    if (this.lent > 0 && this.etat === 'jeu') { this.lent -= dt; dt *= 0.3; } this.dt = dt;
    this.mesurer(brut);
    /* En ligne, tout le monde vit à la même vitesse : un téléphone lent rattrape son retard par petits pas. */
    const lie = this.arene && this.arene.reseau, n = lie && brut > 0.05 ? Math.min(5, Math.ceil(brut / 0.05)) : 1; if (n > 1) { dt = Math.min(brut, 0.25) / n; const c = this.etat === 'jeu' ? Commandes.lire(dt) : Commandes.neutre(); for (let i = 0; i < n && ['jeu', 'pause'].includes(this.etat); i++) this.avancer(dt, i ? { ...Commandes.neutre(), x: c.x, z: c.z, tir: c.tir, court: c.court, saut: c.saut } : c); }
    else if (this.etat === 'jeu') this.avancer(dt, Commandes.lire(dt));
    else if (this.etat === 'menu') { this.temps += dt; this.majMenu(dt); }
    /* En ligne, la partie continue pendant une pause : le personnage reste simplement sur place. */
    else if (this.etat === 'pause' && this.arene && this.arene.reseau) this.avancer(dt, Commandes.neutre());
    Son.maj(); this.dessiner(['pause', 'choix', 'fin'].includes(this.etat) ? 0 : dt);
  },
  /* Résolution automatique. On ne la garde plus basse que si ça accélère vraiment : un téléphone bridé
     à 30 images/s par l'économie d'énergie conserve une image nette. */
  mesurer(b) {
    if (this.reglages.qualite !== 'auto' || this.etat !== 'jeu' || b > 0.4) return;
    const A = this.auto ??= { l: [], t: -2, n: 0, mini: 0, ref: 0, repos: 0, calme: 0, attente: 30, patience: 30 };
    A.t += b; if (A.t < 0) return; A.l.push(b); if (A.t < 2) return;
    const m = A.l.sort((x, y) => x - y)[A.l.length >> 1], bas = PALIERS.length - 1, avant = A.n; A.l = []; A.t = -0.3; A.repos -= 2;
    if (A.ref) {
      if (m < A.ref * 0.85) A.n = A.mini = Math.min(bas, A.avant + 1); else { A.n = A.avant; A.repos = A.patience = Math.min(600, A.patience * 2); }
      A.ref = 0;
    } else if (m > 0.024) { if (A.mini < A.n || A.calme < 6) A.attente = Math.min(600, A.attente * 2); A.calme = 0; if (A.n < bas && A.repos <= 0) { A.ref = m; A.avant = A.n; A.n = bas; } }
    else if ((A.calme += 2) > A.attente && A.mini > 0) { A.calme = 0; A.n = --A.mini; }
    if (A.n !== avant) { this.dyn = PALIERS[A.n]; this.redimensionner(); }
  },
  majMenu(dt) {
    const J = this.joueur, R = J.perso.racine; J.up.copy(this.planete.depart); this.salut = Math.max(0, this.salut - dt * 0.8);
    this.planete.point(J.up, 0, J.pos); J.c.copy(J.pos).addScaledVector(J.up, 1.15); R.position.copy(J.pos);
    const f = this.capMenu.clone().negate().applyAxisAngle(J.up, (Boutique.ouverte ? 0.12 + Math.atan((this.coteMenu || 0) / 8.2) + Boutique.tourne : 0.28) + this.salut * this.salut * TAU); repere(J.up, f, R.quaternion);
    J.perso.maj(dt, { vx: 0, vz: 0, sol: true, vr: 0, tangage: 0, arme: 0, tourne: 0.1, jet: 0, plane: false, menu: true });
    J.aura(dt); this.merveilles.maj(dt); this.fx.maj(dt, this.planete); this.navette.gaz = 0; this.navette.afficher(dt); this.navette.m.visible = !Boutique.ouverte; this.cameraMenu(); this.proj.maj(dt);
  },
  avancer(dt, C) {
    if (this.arene) this.arene.brider(C);
    if (this.finT > 0 && (this.finT -= dt) <= 0) { this.finCampagne(); return; }
    this.temps += dt; this.stats.temps += dt; const J = this.joueur, N = this.navette;
    if (this.vivant) {
      if (C.arme >= 0) { if (this.niv['arme' + C.arme] < 0) this.ui.annonce('Cette arme se trouve dans un coffre'); J.choisir(C.arme); }
      if (C.tourneArme) { const l = [0, 1, 2, 3, 4].filter(i => this.niv['arme' + i] >= 0), i = l.indexOf(J.arme); J.choisir(l[(i + Math.sign(C.tourneArme) + l.length) % l.length]); }
      this.repos = (this.repos || 0) + dt; if (this.repos > 5) this.bouclier = Math.min(this.bouclierMax(), this.bouclier + 14 * dt);
      if (this.mode === 'pied') { J.maj(dt, C); J.aura(dt); J.perso.mat.u.uFlash.value = Math.max(0, J.perso.mat.u.uFlash.value - dt * 5); } this.interagir(C);
      N.maj(dt, this.mode === 'navette' ? C : null);
    } else { N.maj(dt, null); this.tMort -= dt; if (this.tMort <= 0) { if (this.survie) { this.finSurvie(); return; } this.renaitre(); } }
    this.approcher();

    const P = this.planete;
    this.tp = (this.tp || 0) - dt; if (this.tp < 0) { this.tp = 0.2; this.proches = P ? P.decors.filter(o => o.vif && o.p.distanceToSquared(this.cible()) < 5200) : []; this.batis = P && P.batisses ? P.batisses.filter(b => b.vif && b.pos.distanceToSquared(this.cible()) < 6400) : []; const f = this.mode === 'pied' && this.vivant ? J.regard() : N.avant(_vb).clone(), m = this.premier(_va.copy(this.cam.position).addScaledVector(f, this.vue.avance + 0.5), f, this.mode === 'pied' ? 110 : 320, 0.1); this.enJoue = !!m && ['ennemi', 'boss', 'foreuse'].includes(m.type); this.surObjet = !!m && m.type === 'objet'; }
    this.rebonds.forEach(o => { o.rebond -= dt * (o.ressort ? 2.2 : 5); if (o.rebond <= 0 || !P) { this.rebonds.delete(o); if (P && o.vif) P.majDecor(o); return; } const s = Math.sin(o.rebond * (o.ressort ? 14 : 9)) * o.rebond * (o.ressort ? 0.3 : 0.055); P.majDecor(o, 1 + s, 1 - s); });
    /* L'Horloge de Nécroz : les Grignoteurs se figent, les gros ralentissent. */
    this.fige = Math.max(0, this.fige - dt); if (P && P.batisses) for (const b of P.batisses) if (b.vif && (b.mob || b.secoue > 0) && b.g.visible) b.maj(dt);
    if (!this.arene) this.ennemis.forEach(e => { if (e.mort) return; if (!(this.fige > 0)) e.maj(dt); else if (e.titan || e.champion) e.maj(dt * 0.35); }); this.ennemis = this.ennemis.filter(e => !e.mort);
    this.foreuses.forEach(f => f.maj(dt)); if (this.boss && !this.boss.mort) this.boss.maj(this.fige > 0 ? dt * 0.35 : dt);
    this.murs.forEach(m => { if (!m.mort) m.maj(dt); }); this.pietiner(dt); this.murs = this.murs.filter(m => !m.mort);
    this.trous = this.trous.filter(t => t.maj(dt)); this.rayons.maj(dt); this.pouvoirs.maj(dt); this.allies.maj(dt); if (this.merveilles) this.merveilles.maj(dt); if (this.tresors) this.tresors.maj(dt); if (this.nature) this.nature.maj(dt); if (this.obj) this.obj.maj(dt); if (this.ferme) this.ferme.maj(dt); if (this.survie) this.survie.maj(dt); if (this.arene) { this.arene.maj(dt); if (this.etat === 'fin') return; }
    this.coffres = this.coffres.filter(c => { c.t += dt; if (!c.ouvert) { c.m.halo.scale.x = c.m.halo.scale.z = 1 + Math.sin(this.temps * 3) * 0.1; return true; } c.m.couvercle.rotation.x = -doux(0, 0.35, c.t) * 1.9; c.m.halo.visible = c.t < 1.4; if (c.t > 2.6) c.m.scale.setScalar(clamp((3.2 - c.t) / 0.6, 0.001, 1)); if (c.t > 3.2) { this.sc.remove(c.m); return false; } return true; });
    this.proj.maj(dt); this.butins.maj(dt); this.espace.maj(dt); this.fx.maj(dt, P);
    if (this.feteT > 0) { this.feteT -= dt; if (Math.random() < dt * 5) { const p = v3().copy(this.cible()).addScaledVector(U.haut.value, rand(16, 30)).add(_vb.set(rand(-22, 22), rand(-22, 22), rand(-22, 22))), c = pioche(['#ffd23d', '#ff5ae0', '#5affe0', '#8fee5a', '#ff7a2f']); this.fx.part.gerbe(p, 34, [c, '#ffffff'], 15, 1.3, 0.85, 0.05, { f: 2.4, frein: 1.4, g: 5 }); this.fx.flash(p, 1.6, c); Son.jouer('pouf', 0.6); } }
    const ved = this.vedette(); Son.ambiance = ved && ved.etat !== 'meurt' ? 'boss' : this.ennemis.some(e => e.alerte) ? 'combat' : P ? 'planete' : 'espace';
    const vol = this.mode === 'navette'; Son.continu(vol ? 0 : J.tourne, vol || N.etat === 'pose' ? clamp(N.gaz) : 0, clamp(N.v.length() / 230), J.jet && !vol ? 1 : 0);

    if (this.mode === 'pied') J.camera(this.vue); else N.camera(this.vue, dt);
  },
  /* Met le farming de côté et repart d'un personnage neuf, pour une survie ou un combat en équipe. */
  aPart(mats) {
    const v = this.vierge(); if (!this.campagne) this.campagne = this.exporter(); if (this.survie) this.survie.retirer(); if (this.arene) this.arene.retirer(); this.survie = this.arene = null; this.vider();
    this.finT = 0; this.gemmes = 0; this.mats = mats; this.niv = v.niv; this.pouv = v.pouv; this.stats = v.stats; this.xp = this.niveau = this.pouvoirs.dus = this.pouvoirs.compte = this.pouvoirs.meilleur = 0;
    this.pv = this.pvMax(); this.bouclier = this.bouclierMax(); this.vivant = true; this.mode = 'pied'; this.invite = null; this.boss = null; this.feteT = 0;
    this.joueur.etats.forEach((e, i) => { e.chauffe = 0; e.grille = false; e.balles = ARMES[i].chargeur || 0; e.recharge = 0; }); this.joueur.arme = 0; this.trans = null; this.navette.etat = 'absente'; this.navette.m.visible = false; if (Boutique.ouverte) Boutique.fermer();
  },
  /* À la fin, le farming reprend exactement où il en était. */
  revenir() { const c = this.campagne; this.campagne = null; this.importer({ ...c, records: this.records, carriere: this.carriere }); this.navette.etat = 'sol'; this.joueur.camp = 0; document.body.classList.remove('survie', 'arene'); },
  entrer(classe) { this.etat = 'jeu'; document.body.classList.remove('navette', 'pause', 'choix', 'survie', 'arene'); document.body.classList.add('jeu', classe); Son.couper(false); this.ui.cache = {}; Commandes.liberer(); Commandes.capturer(); },
  /* ---------- Combats en équipe ---------- */
  /* Mastoc est construite une seule fois, à la première ouverture ; `av` suit l'avancement de 0 à 1. */
  preparerArene(av) {
    this.suiviArene = av || this.suiviArene; if (this.colosse) return Promise.resolve();
    return this.chantier ??= (async () => { const P = new Planete(PLANETE_ARENE); let n = 0; for (const _ of P.construire(this.q)) { n++; if (this.suiviArene) this.suiviArene(Math.min(0.98, n / 30)); await new Promise(r => setTimeout(r)); } P.libre = true; P.ouverts = []; P.groupe.visible = false; this.sc.add(P.groupe); this.colosse = P; })();
  },
  async lancerArene(o) {
    await this.preparerArene(k => this.ui.chantier(k)); this.ui.chantier(-1); this.dernierMatch = o; this.aPart(24); for (const i of [1, 2, 3]) this.niv['arme' + i] = 0; const P = this.colosse; this.activer(P, true); this.arene = new Arene(P, o); this.joueur.camp = this.arene.camp; this.placerArene(false); this.pouvoirs.combo.n = 0;
    this.entrer('arene'); this.ui.banniere(this.arene.fiche.nom, this.arene.mode.texte()); this.joueur.camera(this.vue); this.fovL = undefined;
  },
  placerArene(chute) {
    const A = this.arene, J = this.joueur, d = A.depart(A.camp, A.rang(A.moi)); this.pv = this.pvMax(); this.bouclier = this.bouclierMax(); this.vivant = true; this.mode = 'pied'; J.poser(A.P, d, A.versCentre(d), chute ? 12 : 0); J.auSol = !chute; J.tangage = -0.06; J.carb = 1; J.perso.racine.visible = true; this.retour = { P: A.P, d }; this.navette.pos.copy(J.pos);
    J.etats.forEach((e, i) => { e.chauffe = 0; e.grille = false; e.balles = ARMES[i].chargeur || 0; e.recharge = 0; }); A.moi.protege = chute ? PROTEGE : 0; A.moi.porte = false; this.tp = 0; if (chute) A.dire({ k: 'vit', id: A.moi.id });
  },
  finArene() {
    const A = this.arene, c = this.carriere, avant = c.etoiles, s = A.moi.stats, l = [...A.l].sort((x, y) => A.note(y) - A.note(x)), heros = l[0] === A.moi, g = A.issue === 'Victoire' ? 12 : A.issue === 'Égalité' ? 3 : -6;
    c.jouees++; if (A.issue === 'Victoire') c.gagnees++; c.etoiles = Math.max(0, c.etoiles + g + (heros ? 3 : 0)); const cristaux = (A.issue === 'Victoire' ? 60 : A.issue === 'Égalité' ? 35 : 25) + s.ko * 4 + s.pts * 8; this.campagne.gemmes += cristaux; this.sauver();
    this.etat = 'fin'; document.body.classList.add('pause'); document.body.classList.remove('jeu', 'action'); Commandes.liberer(); Son.couper(true); this.ui.bilanArene(A, l, { avant, cristaux, heros, salon: !!A.reseau }); if (A.reseau) { A.reseau.S.fini(); A.reseau = null; }
  },
  quitterArene() { EnLigne.quitter(); this.arene.retirer(); this.vider(); this.arene = null; this.colosse.groupe.visible = false; this.revenir(); },
  /* ---------- Survie ---------- */
  lancerSurvie(id) {
    const P = this.planetes.find(p => p.id === id) || this.planetes[0]; this.aPart(90); this.idSurvie = P.id;
    this.survie = new Survie(P); this.activer(P); this.joueur.poser(P, P.depart, tangenteFixe(P.depart), 26); this.joueur.auSol = false; this.joueur.tangage = -0.2; this.joueur.perso.racine.visible = true; this.navette.pos.copy(this.joueur.pos); this.retour = { P, d: P.depart.clone() };
    this.entrer('survie'); this.ui.banniere('Survie', 'Choisis ton premier renfort');
  },
  /* Survie : on tombe du ciel sur une autre planète, sans rien perdre. */
  voyager(P, mats) {
    const J = this.joueur; this.ui.voile(P.def.ciel[1]); Son.jouer('dash', 0.7); this.vider(); this.mats = Math.min(999, this.mats + mats); this.activer(P); const d = P.depart; J.poser(P, d, tangenteFixe(d), 26); J.auSol = false; J.tangage = -0.2; J.perso.racine.visible = true; this.navette.pos.copy(J.pos); this.retour = { P, d: d.clone() }; this.trans = null;
    this.pv = Math.min(this.pvMax(), this.pv + 40); this.bouclier = this.bouclierMax(); this.fovL = undefined; this.tp = 0; this.proches = []; J.camera(this.vue);
  },
  noterSurvie() { const S = this.survie, id = this.idSurvie, a = this.records[id] || { score: 0, vague: 0 }, mieux = S.score > a.score; if (mieux) this.records[id] = { score: S.score, vague: S.vague, planetes: new Set(S.parcours).size }; return { mieux, avant: a.score }; },
  finSurvie() { const S = this.survie, n = this.noterSurvie(); this.sauver(); this.etat = 'fin'; document.body.classList.add('pause'); document.body.classList.remove('jeu'); Commandes.liberer(); Son.couper(true); if (n.mieux) Son.jouer('victoire'); this.ui.bilanSurvie(S, this.stats, n); },
  quitterSurvie() { if (this.etat !== 'fin') this.noterSurvie(); this.survie.retirer(); this.vider(); this.survie = null; this.revenir(); },
  interagir(C) {
    const J = this.joueur, N = this.navette, P = this.planete; this.invite = null;
    if (J.monture) { if (this.mode === 'pied' && !(J.monture instanceof Enfourne)) { this.invite = { k: 'KeyE', t: 'Descendre' }; if (C.action) J.monture.fin = true; } return; }
    if (this.mode === 'pied') {
      const c = this.coffres.find(k => !k.ouvert && k.pos.distanceTo(J.pos) < 3.4), o = this.obj && this.obj.interagir(); let f;
      if (o) { this.invite = { k: 'KeyE', t: o.t }; if (C.action) o.f(); }
      else if (c) { this.invite = { k: 'KeyE', t: 'Ouvrir le coffre' }; if (C.action) this.ouvrir(c); }
      else if (this.ferme && (f = this.ferme.interagir())) { this.invite = { k: 'KeyE', t: f.t }; if (C.action) f.f(); }
      else if (this.nature && (f = this.nature.interagir())) { this.invite = { k: 'KeyE', t: f.t }; if (C.action) f.f(); }
      else if (this.merveilles && (f = this.merveilles.interagir())) { this.invite = { k: 'KeyE', t: f.t }; if (C.action) f.f(); }
      else if (this.tresors && (f = this.tresors.interagir())) { this.invite = { k: 'KeyE', t: f.t }; if (C.action) f.f(); }
      else if (this.murs.length && J.auSol && (f = J.tourProche(4.6)) && f.niveau < TOUR.max && f.pousse >= 1 && !(N.etat === 'sol' && N.pos.distanceTo(J.pos) < 5)) { this.invite = { k: 'KeyE', t: `Tour niveau ${f.niveau + 1} : ${coutTour(f.niveau)} matériaux` }; if (C.action) J.ameliorerTour(f); }
      else if (N.etat === 'sol' && N.pos.distanceTo(J.pos) < 8) { this.invite = { k: 'KeyE', t: 'Monter à bord' }; if (C.action) { this.monter(); return; } }
      if (C.appel && ['sol', 'loin'].includes(N.etat) && (N.etat === 'loin' || N.pos.distanceTo(J.pos) > 14)) { N.m.visible = true; N.appeler(P, J); }
    } else if (N.etat === 'vol' && P) {
      const a = P.altitude(N.pos);
      if (a < 48) { this.invite = { k: 'KeyE', t: 'Atterrir' }; if (C.action) N.atterrir(P); } else if (a < 150) this.invite = { k: 'Space', t: 'Sauter en planeur' };
      if (C.sautAppuye && a > 12 && a < 170) this.sauter();
    }
  },
  /* Change de planète active quand la navette s'approche ou s'éloigne. */
  approcher() {
    if (this.mode !== 'navette') return; const N = this.navette, p = N.pos, boss = this.planetes[5];
    if (this.champActif()) { const d = _vb.copy(p).sub(boss.pos), l = d.length(), m = boss.R + 66; if (l < m) { d.multiplyScalar(1 / l); p.addScaledVector(d, m - l); const vn = N.v.dot(d); if (vn < 0) N.v.addScaledVector(d, -1.7 * vn); if (this.temps - (this.tCh || -9) > 2) { this.tCh = this.temps; this.ui.annonce(`Champ de force : libère encore ${LIBRES_POUR_BOSS - this.nbLibres()} planète${LIBRES_POUR_BOSS - this.nbLibres() > 1 ? 's' : ''}`); Son.jouer('casse'); this.fx.trembler(0.6); } } }
    if (p.length() > 4200) N.v.addScaledVector(p, -0.08);
    let b = null, bd = 1e9; for (const P of this.planetes) { const d = p.distanceTo(P.pos) - P.R; if (d < bd) { bd = d; b = P; } }
    if (this.planete && (this.planete !== b || bd > this.planete.R * 1.9)) { this.vider(); this.herbe.poser(null); this.planete = null; this.retourEspace = true; this.espace.vague = Math.max(this.espace.vague, 2.5); }
    if (!this.planete && bd < b.R * 1.55) { this.ennemis.forEach(e => e.retirer()); this.ennemis = []; this.activer(b); this.ui.banniere(b.nom, b.libre ? 'Planète libre' : b.def.devise); b.vu = true; this.retour = { P: b, d: b.depart.clone() }; }
  },

  dessiner(dt) {
    const cam = this.cam, V = this.vue; U.temps.value += dt;
    cam.position.copy(V.pos); cam.quaternion.copy(V.q); let fov = V.fov;
    if (this.trans) { const T = this.trans; T.t += dt; const k = doux(0, 1, T.t / T.d); cam.position.lerpVectors(T.p, V.pos, k); cam.quaternion.slerpQuaternions(T.q, V.q, k); fov = lerp(T.f, V.fov, k); if (T.t >= T.d) this.trans = null; }
    if (innerWidth < innerHeight && this.etat !== 'menu') fov = Math.min(95, fov * 1.22);
    const s = this.fx.secousse; if (s > 0 && dt) { const k = s * s * 0.055; cam.quaternion.multiply(_iq.setFromEuler(new THREE.Euler(rand(-k, k), rand(-k, k), rand(-k, k)))); }
    this.fovL = amorti(this.fovL ?? fov, fov, 8, dt || 0.016); cam.fov = this.trans || this.etat === 'menu' ? fov : this.fovL; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();

    /* Lumière : le vrai soleil, relevé au-dessus de l'horizon du joueur pour garder la surface lumineuse. */
    let prox = null, pd = 1e9; if (this.colosse) this.colosse.groupe.visible = !!this.arene; for (const P of this.arene ? [...this.planetes, this.colosse] : this.planetes) { const d = cam.position.distanceTo(P.pos) - P.R; if (d < pd) { pd = d; prox = P; } P.majDetail(cam.position, dt); }
    const h = prox.haut(cam.position, U.haut.value), c = this.etat === 'menu' ? this.joueur.c : this.cible(), S = U.soleil.value.copy(this.vraiSoleil), k = 1 - doux(40, 170, pd), e = S.dot(h);
    if (e < 0.62) S.addScaledVector(h, (0.62 - e) * k * 1.15).normalize();
    this.soleil.position.copy(c).addScaledVector(S, 95); this.soleil.target.position.copy(c);
    const o = this.soleil.shadow.camera, t = lerp(74, 34, k); if (Math.abs(o.right - t) > 1.5) { o.left = o.bottom = -t; o.right = o.top = t; o.updateProjectionMatrix(); }
    this.ambiance.position.copy(h); this.ambiance.color.set('#bcd8ff').lerp(_cc.set(prox.def.ciel[1]), k * 0.55); this.ambiance.groundColor.set('#4a5a8a').lerp(_cc.set(prox.def.sol), k * 0.6); const N = this.nuitK = amorti(this.nuitK || 0, this.nuit || 0, 1.6, dt || 0.016); this.ambiance.intensity = lerp(0.8, 1.2, k) * (1 - 0.6 * N); this.soleil.intensity = 2.55 * (1 - 0.9 * N); if (N > 0.01) this.ambiance.color.lerp(_cc.set('#7a8cff'), N * 0.8);
    U.joueur.value.copy(this.mode === 'navette' ? cam.position : this.joueur.pos);
    this.ciel.teinter(prox, (1 - doux(prox.R * 0.45, prox.R * 1.5, pd)) * (1 - 0.94 * N), prox.libre || (prox.def.boss && this.gagne) || this.survie ? 0 : prox.def.boss ? 0.6 : 0.16, dt); this.ciel.maille.position.set(0, 0, 0);
    this.espace.im.visible = pd > prox.R * 0.5; this.espace.anneaux.forEach(a => { a.m.visible = this.espace.im.visible; });
    this.herbe.im.visible = this.herbe.fl.visible = !(this.mode === 'pied' && this.joueur.lunette > 0.4);
    this.herbe.maj(this.mode === 'pied' ? this.joueur.pos : prox.altitude(cam.position) < 45 ? cam.position : _vb.set(1e8, 0, 0));
    const F = this.champ.material.uniforms.uF; F.value = amorti(F.value, this.champActif() ? 1 : 0, 1.2, dt); this.champ.visible = F.value > 0.02;
    this.mal = Math.max(0, (this.mal || 0) - dt * 2.2); this.soin = Math.max(0, (this.soin || 0) - dt * 2);
    const R = this.rendu.u; R.uMal.value = Math.max(this.mal, this.etat === 'jeu' && (this.pv < 30 || (this.vivant && (this.survie || this.arene) && (this.survie || this.arene).zone.dehors(this.joueur.c))) ? 0.35 + Math.sin(this.temps * 6) * 0.12 : 0); R.uSoin.value = this.soin; R.uGris.value = amorti(R.uGris.value, this.vivant ? 0 : 0.85, 3, dt || 0.016);
    R.uVite.value = this.calme || this.mode !== 'navette' || this.planete ? amorti(R.uVite.value, 0, 6, dt) : amorti(R.uVite.value, clamp((this.navette.v.length() - 110) / 190), 5, dt);
    this.fx.part.u.uE.value = this.rendu.k / (2 * Math.tan((cam.fov * Math.PI) / 360));
    if (this.etat === 'jeu') this.ui.maj(dt);
    /* Un allié collé à la caméra boucherait la vue : on ne le dessine pas à cet instant. */
    const gene = this.mode !== 'pied' || !this.planete ? [] : [this.allies.robot, ...(this.arene ? this.arene.l.filter(f => !f.moi) : [])].filter(f => f.m && f.m.visible && f.pos.distanceTo(cam.position) < 5 && _va.copy(f.pos).addScaledVector(this.planete.haut(f.pos, _vb), 1.4).distanceTo(cam.position) < 2.7); gene.forEach(f => { f.m.visible = false; });
    this.rendu.dessiner(this.sc, cam); gene.forEach(f => { f.m.visible = true; });
  },
};
Object.assign(JEU, CREUSER);
const _va = v3(), _vb = v3(), _vc = v3(), _vd = v3(), _vit = v3(), _cc = new Color();

/* Démarre, en reprenant l'état transmis si la page vient d'être mise à jour pendant une partie. */
{
  const h = window.claude && window.claude.hot;
  if (h && h.snapshot) h.snapshot(() => (JEU.planetes.length === 6 && JEU.stats ? JEU.exporter() : {}));
  if (h && h.ready) h.ready(d => JEU.demarrer(d)); else JEU.demarrer(h && h.data);
}
