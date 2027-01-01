'use strict';
/* Tout le son est synthétisé : effets, moteurs continus et musique générative. */

const Son = {
  ctx: null, volume: 0.7, musique: 0.5, ambiance: 'menu',
  demarrer() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      this.ctx = new C();
    } catch (e) { return; }
    const c = this.ctx;
    this.maitre = c.createGain();
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 5;
    this.maitre.connect(comp).connect(c.destination);
    this.busM = c.createGain(); this.busM.connect(this.maitre);
    this.busE = c.createGain(); this.busE.connect(this.maitre);
    const n = c.sampleRate, b = this.bruitB = c.createBuffer(1, n, n), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.regler();
    this.boucles();
    this.pas = 0; this.prochain = c.currentTime + 0.1;
  },
  regler() {
    if (!this.ctx) return;
    this.maitre.gain.value = this.volume;
    this.busM.gain.value = this.musique * 0.42;
  },
  couper(oui) { if (this.ctx) this.busE.gain.setTargetAtTime(oui ? 0 : 1, this.ctx.currentTime, 0.05); },

  note(type, f0, f1, dur, vol, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t || c.currentTime, s = c.createOscillator(), g = c.createGain();
    s.type = type;
    s.frequency.setValueAtTime(f0, t);
    s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (o.att || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(g).connect(o.bus || this.busE);
    s.start(t); s.stop(t + dur + 0.02);
  },
  bruit(dur, vol, f0, f1, o = {}) {
    if (!this.ctx) return;
    const c = this.ctx, t = o.t || c.currentTime, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = this.bruitB; s.loop = true;
    f.type = o.type || 'lowpass'; f.Q.value = o.q || 0.8;
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(o.bus || this.busE);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  },
  /* Sons continus dont le volume suit le jeu : canons, réacteurs, sac-fusée. */
  boucles() {
    const c = this.ctx, fais = (type, f, freq, q) => {
      const g = c.createGain(), fl = c.createBiquadFilter();
      g.gain.value = 0; fl.type = f; fl.frequency.value = freq; fl.Q.value = q;
      const s = type === 'bruit' ? c.createBufferSource() : c.createOscillator();
      if (type === 'bruit') { s.buffer = this.bruitB; s.loop = true; } else { s.type = type; s.frequency.value = 60; }
      s.connect(fl).connect(g).connect(this.busE);
      s.start();
      return { g, fl, s };
    };
    this.bMoulin = fais('sawtooth', 'bandpass', 700, 2.5);
    this.bMoteur = fais('sawtooth', 'lowpass', 260, 1);
    this.bSouffle = fais('bruit', 'bandpass', 500, 0.7);
    this.bJet = fais('bruit', 'lowpass', 900, 0.6);
  },
  continu(moulin, moteur, vitesse, jet) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, k = 0.06;
    this.bMoulin.g.gain.setTargetAtTime(moulin * 0.09, t, k);
    this.bMoulin.s.frequency.setTargetAtTime(70 + moulin * 240, t, k);
    this.bMoteur.g.gain.setTargetAtTime(moteur * 0.13, t, k);
    this.bMoteur.s.frequency.setTargetAtTime(42 + vitesse * 75, t, k);
    this.bSouffle.g.gain.setTargetAtTime(moteur * (0.05 + vitesse * 0.17), t, k);
    this.bSouffle.fl.frequency.setTargetAtTime(350 + vitesse * 1500, t, k);
    this.bJet.g.gain.setTargetAtTime(jet * 0.22, t, 0.04);
  },

  jouer(nom, v = 1) {
    if (!this.ctx || v < 0.02) return;
    const N = (...a) => this.note(...a), B = (...a) => this.bruit(...a), r = rand(0.94, 1.06);
    switch (nom) {
      case 'plasma': N('square', 920 * r, 190, 0.075, 0.1 * v); N('sine', 300 * r, 60, 0.07, 0.24 * v); B(0.035, 0.12 * v, 6000, 1500, { type: 'highpass' }); break;
      case 'pompe': B(0.32, 0.6 * v, 3200, 160); N('sine', 190, 42, 0.26, 0.6 * v); N('square', 360 * r, 70, 0.1, 0.16 * v); break;
      case 'nova': N('sine', 160, 620, 0.17, 0.32 * v); N('triangle', 540, 120, 0.28, 0.24 * v); B(0.16, 0.2 * v, 1400, 300); break;
      case 'laser': N('sawtooth', 1350 * r, 240, 0.12, 0.09 * v); N('sine', 700 * r, 130, 0.11, 0.17 * v); break;
      case 'missile': B(0.5, 0.3 * v, 700, 2600, { type: 'bandpass' }); N('sawtooth', 130, 420, 0.4, 0.1 * v); break;
      case 'ennemi': N('triangle', 520 * r, 170, 0.16, 0.16 * v); break;
      case 'boum': B(0.75, 0.75 * v, 1500, 60); N('sine', 135 * r, 28, 0.6, 0.7 * v); break;
      case 'pouf': B(0.22, 0.32 * v, 1900, 260); N('sine', 240 * r, 70, 0.16, 0.2 * v); break;
      case 'touche': N('square', 1500 * r, 1150, 0.035, 0.05 * v); break;
      case 'critique': N('square', 2100, 1700, 0.05, 0.07 * v); N('sine', 1050, 1400, 0.07, 0.1 * v); break;
      case 'mort': N('square', 640, 1280, 0.09, 0.09 * v); N('triangle', 960, 1920, 0.14, 0.13 * v); break;
      case 'aie': N('sawtooth', 210 * r, 90, 0.16, 0.2 * v); B(0.1, 0.22 * v, 900, 300); break;
      case 'casse': N('sine', 1500, 240, 0.4, 0.24 * v); B(0.35, 0.3 * v, 7000, 1200, { type: 'highpass' }); break;
      case 'saut': N('sine', 260, 520, 0.13, 0.15 * v); break;
      case 'ressort': N('sine', 170, 940, 0.34, 0.34 * v); N('triangle', 340, 1500, 0.28, 0.12 * v); break;
      case 'lame': B(0.17, 0.34 * v, 6200, 900, { type: 'bandpass' }); N('triangle', 2300 * r, 1500, 0.12, 0.07 * v); break;
      case 'fil': N('sine', 2500, 3300, 0.3, 0.08 * v); N('triangle', 3700, 4200, 0.2, 0.04 * v); break;
      case 'colt': B(0.2, 0.55 * v, 4200, 240); N('square', 420 * r, 70, 0.1, 0.2 * v); N('sine', 150, 48, 0.2, 0.4 * v); break;
      case 'cloche': [392, 784, 1180].forEach((f, i) => N('sine', f, f * 0.995, 1.3 - i * 0.3, (0.2 - i * 0.05) * v)); break;
      case 'fouet': B(0.2, 0.3 * v, 700, 5600, { type: 'bandpass' }); N('square', 900 * r, 260, 0.06, 0.06 * v); break;
      case 'dash': B(0.24, 0.3 * v, 500, 3400, { type: 'bandpass' }); break;
      case 'sol': B(0.13, 0.28 * v, 480, 110); break;
      case 'pas': B(0.05, 0.075 * v, 950 * r, 260); break;
      case 'plouf': B(0.3, 0.26 * v, 1900, 420, { type: 'bandpass' }); break;
      case 'gemme': N('sine', 1180 * r, 1770 * r, 0.12, 0.12 * v); break;
      case 'soin': [523, 659, 784].forEach((f, i) => N('sine', f, f, 0.22, 0.14 * v, { t: this.ctx.currentTime + i * 0.06 })); break;
      case 'coffre': [392, 523, 659, 784, 1046].forEach((f, i) => { N('triangle', f, f, 0.36, 0.17 * v, { t: this.ctx.currentTime + i * 0.075 }); N('sine', f * 2, f * 2, 0.3, 0.07 * v, { t: this.ctx.currentTime + i * 0.075 }); }); break;
      case 'creuse': B(0.13, 0.2 * v, 620 * r, 180); N('sawtooth', 95 * r, 70, 0.1, 0.06 * v); break;
      case 'bip': N('sine', 1250 + 500 * v, 1250 + 500 * v, 0.06, 0.1); break;
      case 'mur': N('square', 210, 420, 0.1, 0.1 * v); B(0.12, 0.25 * v, 1400, 500); N('sine', 640, 960, 0.2, 0.1 * v); break;
      case 'arme': B(0.05, 0.18 * v, 2600, 1200, { type: 'bandpass' }); N('square', 300, 380, 0.05, 0.06 * v); break;
      case 'vide': N('square', 170, 130, 0.07, 0.09 * v); break;
      case 'surchauffe': B(0.8, 0.26 * v, 4600, 700, { type: 'highpass' }); N('sawtooth', 440, 110, 0.5, 0.1 * v); break;
      case 'rayon': N('sawtooth', 2400 * r, 160, 0.26, 0.2 * v); N('sine', 900, 60, 0.3, 0.42 * v); B(0.4, 0.3 * v, 7000, 500, { type: 'highpass' }); break;
      case 'graviton': N('sine', 90, 480, 0.3, 0.4 * v); N('triangle', 700, 90, 0.35, 0.2 * v); break;
      case 'aspire': N('sawtooth', 60, 220, 2.5, 0.16 * v, { att: 0.3 }); N('sine', 40, 130, 2.6, 0.4 * v, { att: 0.2 }); B(2.5, 0.22 * v, 300, 2600, { type: 'bandpass' }); break;
      case 'grappin': B(0.16, 0.3 * v, 1200, 5200, { type: 'bandpass' }); N('square', 500, 1500, 0.12, 0.08 * v); break;
      case 'accroche': N('square', 1250, 620, 0.07, 0.13 * v); N('triangle', 300, 900, 0.22, 0.16 * v); break;
      case 'eclair': B(0.14, 0.34 * v, 9000, 2200, { type: 'highpass' }); N('sawtooth', 1700 * r, 300, 0.1, 0.09 * v); break;
      case 'gel': [1568, 2093, 2637].forEach((f, i) => N('sine', f, f * 0.98, 0.25, 0.08 * v, { t: this.ctx.currentTime + i * 0.03 })); break;
      case 'visee': N('sine', 1500, 1900, 0.9, 0.07 * v); break;
      case 'pare': N('square', 900 * r, 700, 0.06, 0.1 * v); N('triangle', 1800, 1500, 0.09, 0.08 * v); break;
      case 'niveau': [523, 659, 784, 1046, 1318].forEach((f, i) => { N('triangle', f, f, 0.32, 0.2 * v, { t: this.ctx.currentTime + i * 0.06 }); }); break;
      case 'combo': N('triangle', 660 * v, 990 * v, 0.12, 0.14); break;
      case 'phare': N('sine', 523 * v, 523 * v, 0.5, 0.24); N('triangle', 1046 * v, 1046 * v, 0.6, 0.12); break;
      case 'clic': N('sine', 660, 880, 0.06, 0.11 * v); break;
      case 'non': N('square', 190, 140, 0.16, 0.08 * v); break;
      case 'achat': [659, 880, 1318].forEach((f, i) => N('triangle', f, f, 0.2, 0.15 * v, { t: this.ctx.currentTime + i * 0.055 })); break;
      case 'anneau': N('sine', 420, 1680, 0.32, 0.22 * v); B(0.42, 0.26 * v, 600, 4600, { type: 'bandpass' }); break;
      case 'alarme': [0, 0.22, 0.44].forEach(d => N('square', 520, 390, 0.17, 0.08 * v, { t: this.ctx.currentTime + d })); break;
      case 'rugir': N('sawtooth', 105, 42, 1.5, 0.5 * v, { att: 0.12 }); N('square', 71, 33, 1.4, 0.26 * v, { att: 0.1 }); B(1.3, 0.4 * v, 900, 140); break;
      case 'decolle': B(1.4, 0.45 * v, 240, 2200); N('sawtooth', 52, 190, 1.3, 0.2 * v); break;
      case 'victoire': [523, 523, 523, 698, 880, 1046].forEach((f, i) => { const t = this.ctx.currentTime + [0, 0.13, 0.26, 0.39, 0.58, 0.78][i]; N('triangle', f, f, i > 4 ? 1 : 0.25, 0.24 * v, { t }); N('square', f / 2, f / 2, i > 4 ? 0.8 : 0.2, 0.07 * v, { t }); }); break;
    }
  },

  /* Musique : séquenceur à 16 pas dont le motif dépend de la situation. */
  AMB: {
    menu: { bpm: 98, acc: [[0, 4, 7], [-4, 0, 3], [-7, -3, 0], [-2, 2, 5]], base: 60, batt: 0.5, arp: 'triangle' },
    planete: { bpm: 112, acc: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [-5, -1, 2]], base: 57, batt: 0.8, arp: 'triangle' },
    espace: { bpm: 84, acc: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]], base: 57, batt: 0.25, arp: 'sine' },
    combat: { bpm: 128, acc: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]], base: 52, batt: 1, arp: 'square' },
    boss: { bpm: 146, acc: [[0, 3, 7], [1, 5, 8], [0, 3, 6], [-2, 1, 5]], base: 50, batt: 1, arp: 'sawtooth' },
  },
  maj() {
    if (!this.ctx || this.ctx.state !== 'running' || this.musique <= 0) return;
    const c = this.ctx, a = this.AMB[this.ambiance] || this.AMB.planete, d = 60 / a.bpm / 4, hz = n => 440 * Math.pow(2, (n - 69) / 12);
    if (this.prochain < c.currentTime - 0.3) this.prochain = c.currentTime + 0.05;
    while (this.prochain < c.currentTime + 0.16) {
      const t = this.prochain, p = this.pas % 16, m = (this.pas / 16 | 0) % 4, ac = a.acc[m], o = { t, bus: this.busM }, tendu = this.ambiance === 'boss' || this.ambiance === 'combat';
      if (p === 0) ac.forEach(n => this.note('sine', hz(a.base + n), hz(a.base + n), d * 15, 0.07, { ...o, att: 0.25 }));
      if (tendu ? p % 2 === 0 : [0, 6, 10].includes(p)) this.note('sawtooth', hz(a.base + ac[0] - 24), hz(a.base + ac[0] - 24), d * 1.6, 0.13, o);
      if (tendu || p % 2 === 0) { const n = a.base + 12 + ac[[0, 1, 2, 1, 0, 2, 1, 2][(this.pas / (tendu ? 1 : 2) | 0) % 8]]; if (tendu || (this.pas * 7) % 11 < 8) this.note(a.arp, hz(n), hz(n), d * 1.7, a.arp === 'triangle' || a.arp === 'sine' ? 0.085 : 0.028, o); }
      if (a.batt > 0.3) {
        if (p % 8 === 0 || (tendu && p % 4 === 0)) this.note('sine', 135, 40, 0.16, 0.34 * a.batt, o);
        if (p % 8 === 4) this.bruit(0.13, 0.13 * a.batt, 2600, 1100, { ...o, type: 'bandpass' });
        if (p % 2 === 0) this.bruit(0.03, 0.045 * a.batt, 9000, 8000, { ...o, type: 'highpass' });
      }
      this.pas++;
      this.prochain += d;
    }
  },
};
