'use strict';
/* Clavier, souris et tactile, ramenés à un seul état de commandes. */

const Commandes = {
  t: new Set(), appuis: new Set(), sx: 0, sy: 0, g: false, d: false, gA: false, dA: false, molette: 0,
  sens: 1, inverse: false, tactile: false, verrou: false, sansVerrou: false, refus: 0, deja: false, joy: { x: 0, y: 0, id: null }, btn: {}, btnA: {}, doigts: new Map(), viseTenue: false, armeVoulue: -1, survol: null,
  lettres: null,

  installer(canvas) {
    this.canvas = canvas;
    const actif = () => JEU.etat === 'jeu';
    addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input,select')) return;
      if (e.code === 'Escape' || e.key === 'p' || e.key === 'P') { if (JEU.etat === 'jeu' && !this.verrou) JEU.pause(); else if (JEU.etat === 'pause' && !e.repeat && e.code !== 'Escape') JEU.reprendre(); else if (e.code !== 'Escape' && actif()) JEU.pause(); return; }
      if (JEU.etat === 'choix') { JEU.pouvoirs.touche(e); return; }
      if (!actif()) return;
      if (e.code === 'KeyT' && !e.repeat) { JEU.pouvoirs.proposer(true); return; }
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) || (e.code.startsWith('Key') && !e.ctrlKey && !e.metaKey)) e.preventDefault();
      if (!e.repeat) this.appuis.add(e.code);
      this.t.add(e.code);
    });
    addEventListener('keyup', e => this.t.delete(e.code));
    addEventListener('blur', () => { this.t.clear(); this.g = this.d = false; this.relacher(); if (actif()) JEU.pause(); });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('mousedown', e => {
      if (!actif() || this.tactile) return;
      e.preventDefault();
      if (!this.verrou) { if (!this.sansVerrou) { this.capturer(); return; } if (this.refus < 3) this.capturer(); }
      if (e.button === 0) this.g = this.gA = true; if (e.button === 1) this.mA = true; if (e.button === 2) this.d = this.dA = true;
    });
    addEventListener('mouseup', e => { if (e.button === 0) this.g = false; if (e.button === 2) this.d = false; });
    addEventListener('mousemove', e => {
      if (!actif() || this.tactile) return;
      this.survol = { x: (e.clientX / innerWidth) * 2 - 1, y: (e.clientY / innerHeight) * 2 - 1 };
      if (this.verrou || this.sansVerrou) { this.sx += clamp(e.movementX, -160, 160); this.sy += clamp(e.movementY, -160, 160); }
    });
    addEventListener('wheel', e => { if (actif()) this.molette += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => {
      const avant = this.verrou;
      this.verrou = document.pointerLockElement === canvas;
      if (this.verrou) { this.deja = true; this.sansVerrou = false; }
      if (avant && !this.verrou && JEU.etat === 'jeu') JEU.pause();
    });
    document.addEventListener('pointerlockerror', () => this.echec());
    if (navigator.keyboard && navigator.keyboard.getLayoutMap) navigator.keyboard.getLayoutMap().then(m => { this.lettres = m; JEU.ui && JEU.ui.touches(); }).catch(() => {});
    this.installerTactile();
  },
  /* La capture de la souris peut être refusée (cadre intégré) : on joue alors sans, en tournant près des bords. */
  capturer() {
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    if (this.tactile || this.verrou) return;
    try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => this.echec()); } catch (e) { this.echec(); }
  },
  echec() {
    /* L'erreur arrive à la fois par événement et par promesse : on ne la compte qu'une fois. */
    const t = performance.now(); if (t - (this.tEchec || -1e4) < 250) return; this.tEchec = t;
    this.refus = (this.refus || 0) + 1;
    if (JEU.etat !== 'jeu') return;
    if (this.deja) JEU.ui.annonce('Clique pour reprendre la visée');
    else if (!this.sansVerrou) { this.sansVerrou = true; JEU.ui.annonce('Souris libre : approche-la d’un bord pour tourner'); }
  },
  liberer() { this.t.clear(); this.appuis.clear(); this.g = this.d = false; if (document.pointerLockElement) document.exitPointerLock(); },

  touche(code) {
    if (this.lettres && this.lettres.get(code)) return this.lettres.get(code).toUpperCase();
    const fr = (navigator.language || 'fr').startsWith('fr'), a = { KeyQ: 'A', KeyW: 'Z', KeyA: 'Q', KeyZ: 'W' };
    return code.startsWith('Key') ? (fr && a[code]) || code[3] : code;
  },

  lire(dt) {
    const T = c => this.t.has(c), A = c => this.appuis.has(c), j = this.joy, b = this.btn, ba = this.btnA, k = 0.0021 * this.sens, iv = this.inverse ? -1 : 1;
    let x = (T('KeyD') || T('ArrowRight') ? 1 : 0) - (T('KeyA') || T('ArrowLeft') ? 1 : 0) + j.x, z = (T('KeyW') || T('ArrowUp') ? 1 : 0) - (T('KeyS') || T('ArrowDown') ? 1 : 0) - j.y;
    let dx = this.sx * k, dy = this.sy * k * iv;
    if (this.sansVerrou && this.survol && !this.tactile) { const s = this.survol, bord = v => Math.sign(v) * Math.max(0, Math.abs(v) - 0.72) / 0.28; dx += bord(s.x) * 2.6 * dt; dy += bord(s.y) * 1.5 * dt * iv; }
    let arme = this.armeVoulue; this.armeVoulue = -1;
    /* La visée tactile tient toute seule ; elle se relâche en navette, au K.-O. ou en changeant d'arme. */
    if (this.viseTenue && (JEU.mode !== 'pied' || !JEU.vivant || JEU.joueur.arme !== this.armeVisee)) this.viser(false);
    ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].forEach((c, i) => { if (A(c) || A('Numpad' + (i + 1))) arme = i; });
    const C = {
      x: clamp(x, -1, 1), z: clamp(z, -1, 1), dx, dy,
      tir: this.g || this.gA || !!b.tir || !!ba.tir, tirAppuye: this.gA || !!ba.tir, vise: this.d || this.viseTenue || !!b.vise, viseAppuye: this.dA || !!ba.vise,
      saut: T('Space') || !!b.saut, sautAppuye: A('Space') || !!ba.saut, court: T('ShiftLeft') || T('ShiftRight') || !!b.turbo || (this.tactile && j.fond),
      dash: A('KeyQ') || !!ba.dash, mur: T('KeyF') || A('KeyF') || !!b.mur || !!ba.mur, rampe: T('KeyG') || A('KeyG') || !!b.rampe || !!ba.rampe, tour: A('KeyX') || !!ba.tour, creuser: A('KeyB') || !!ba.creuser, grappin: A('KeyC') || this.mA || !!ba.grappin, action: A('KeyE') || !!ba.action, recharge: A('KeyR'), appel: A('KeyV') || !!ba.appel, arme, tourneArme: this.molette,
    };
    this.sx = this.sy = this.molette = 0; this.gA = this.dA = this.mA = false; this.appuis.clear(); this.btnA = {};
    return C;
  },

  /* Personne aux commandes. */
  neutre() { return { x: 0, z: 0, dx: 0, dy: 0, tir: false, tirAppuye: false, vise: false, viseAppuye: false, saut: false, sautAppuye: false, court: false, dash: false, mur: false, rampe: false, tour: false, creuser: false, grappin: false, action: false, recharge: false, appel: false, arme: -1, tourneArme: 0 }; },
  viser(oui) {
    this.viseTenue = oui; this.armeVisee = JEU.joueur.arme; const b = document.querySelector('[data-b=vise]'); b.classList.toggle('tenu', oui); b.setAttribute('aria-pressed', oui);
    if (oui && !this.ditVisee) { this.ditVisee = true; JEU.ui.annonce('Visée maintenue : retouche pour relâcher'); }
  },
  /* Oublie tous les doigts posés. */
  relacher() { [...this.doigts.keys()].forEach(id => this.lever(id)); },
  lever(id) {
    const o = this.doigts.get(id); if (!o) return; this.doigts.delete(id);
    if (o.joy) { const j = this.joy; j.id = null; j.x = j.y = 0; j.fond = false; document.getElementById('pouce').style.transform = ''; const s = document.getElementById('joy'); s.style.transform = ''; s.classList.remove('on'); }
    if (o.b && ![...this.doigts.values()].some(x => x.b === o.b)) { this.btn[o.b.dataset.b] = false; o.b.classList.remove('on'); }
  },

  installerTactile() {
    const zone = document.getElementById('tactile'), socle = document.getElementById('joy'), pouce = document.getElementById('pouce'), armes = document.getElementById('armes');
    const tactile = () => { this.tactile = true; document.body.classList.add('tactile'); if (JEU.ui) JEU.ui.touches(); };
    addEventListener('touchstart', () => { if (!this.tactile) tactile(); }, { passive: true, capture: true });
    if (matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches) tactile();
    /* L'arme affichée sert de bouton : une seconde arme s'échange d'un coup, au-delà la liste s'ouvre. */
    const slot = e => [...armes.children].findIndex(d => { const r = d.getBoundingClientRect(); return r.width && e.clientX > r.left - 5 && e.clientX < r.right + 5 && e.clientY > r.top - 5 && e.clientY < r.bottom + 5; });
    zone.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return;
      e.preventDefault(); const b = e.target.closest('[data-b]'), n = b && b.dataset.b, d = { x: e.clientX, y: e.clientY };
      const i = b || JEU.mode !== 'pied' ? -1 : slot(e);
      if (i >= 0) {
        const l = ARMES.map((_, k) => k).filter(k => JEU.niv['arme' + k] >= 0), ouvert = armes.classList.contains('ouvert'); Son.jouer('clic');
        if (JEU.joueur.outil) { armes.classList.remove('ouvert'); this.armeVoulue = JEU.joueur.arme; }
        else if (ouvert || l.length < 2) { armes.classList.remove('ouvert'); if (i !== JEU.joueur.arme) this.armeVoulue = i; }
        else if (l.length === 2) this.armeVoulue = l.find(k => k !== JEU.joueur.arme); else armes.classList.add('ouvert');
        return;
      }
      if (n === 'batir') { const o = zone.classList.toggle('batir'); b.classList.toggle('tenu', o); b.setAttribute('aria-expanded', o); Son.jouer('clic'); return; }
      if (e.clientX >= innerWidth * 0.42 || b) armes.classList.remove('ouvert');
      zone.setPointerCapture(e.pointerId); this.doigts.set(e.pointerId, d);
      if (b) {
        /* Tirer, sauter ou viser en glissant tourne aussi la vue : un seul pouce suffit. */
        d.vue = ['tir', 'saut', 'vise'].includes(n);
        if (n === 'vise' && JEU.mode === 'pied') { this.viser(!this.viseTenue); return; }
        d.b = b; this.btn[n] = this.btnA[n] = true; b.classList.add('on');
      } else if (e.clientX < innerWidth * 0.42 && this.joy.id === null) { d.joy = true; this.joy.id = e.pointerId; this.joy.ox = e.clientX; this.joy.oy = e.clientY; socle.classList.add('on'); socle.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; }
      else d.vue = true;
    });
    /* On suit chaque doigt par son numéro sur toute la fenêtre : un panneau qui s'ouvre ne bloque plus une touche. */
    addEventListener('pointermove', e => {
      const d = this.doigts.get(e.pointerId); if (!d) return;
      if (d.joy) {
        let x = (e.clientX - this.joy.ox) / 52, y = (e.clientY - this.joy.oy) / 52; const l = Math.hypot(x, y);
        this.joy.fond = l > 1.25; if (l > 1) { x /= l; y /= l; }
        this.joy.x = x; this.joy.y = y; pouce.style.transform = `translate(${x * 44}px,${y * 44}px)`;
      } else if (d.vue) { this.sx += (e.clientX - d.x) * 2.7; this.sy += (e.clientY - d.y) * 2.3; d.x = e.clientX; d.y = e.clientY; }
    });
    for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => this.lever(e.pointerId), true);
  },
};
