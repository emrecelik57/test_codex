'use strict';
/* La boutique de skins. Dans l'application Android, l'achat passe par Google Play ; dans le navigateur, on peut seulement essayer. */

const Boutique = {
  /* Le pont n'existe que dans l'application. */
  pont: typeof window !== 'undefined' && window.PontBoutique || null, pret: false, essai: false, prix: {}, acquis: new Set(), attente: new Set(), apercu: null, tourne: 0, vues: {},
  demarrer(l) { this.acquis = new Set((l || []).filter(id => TENUES.some(t => t.id === id))); window.boutiqueMaj = e => this.recevoir(e); if (this.pont) { try { this.recevoir(JSON.parse(this.pont.etat())); } catch (e) { console.error(e); } } },
  /* Google Play fait foi : un achat remboursé disparaît, un achat retrouvé revient. */
  recevoir(e) {
    const J = JEU; this.pret = !!e.pret; this.essai = !!e.essai; Object.assign(this.prix, e.prix); if (e.possedes) { const av = this.acquis; this.acquis = new Set(e.possedes); this.attente = new Set(e.attente || []); const neuf = [...this.acquis].find(id => !av.has(id)); if (neuf && e.achat && this.ouverte) { this.equiper(neuf); J.ui.annonceBoutique(`${this.nom(neuf)} est à toi`); Son.jouer('victoire'); } if (!this.a(J.idTenue)) { J.idTenue = 'nova'; if (J.joueur && !this.apercu) J.joueur.habiller(J.tenue()); } if (J.etat !== 'chargement') J.sauver(); }
    if (e.message && this.ouverte) J.ui.annonceBoutique(e.message); if (this.ouverte) J.ui.boutique();
  },
  tenue(id) { return TENUES.find(t => t.id === id); }, nom(id) { return this.tenue(id).nom; },
  a(id) { const t = this.tenue(id); return !!t && (!t.prix || this.acquis.has(id)); },
  montant(id) { return this.prix[id] || '5,00 €'; },
  ouvrir() { this.ouverte = true; this.tourne = 0; this.voir(JEU.idTenue); document.body.classList.add('boutique'); this.vignettes(); },
  /* Une tenue essayée sans l'acheter ne sort pas de la boutique. */
  fermer() { this.ouverte = false; this.apercu = null; document.body.classList.remove('boutique'); const J = JEU; if (J.joueur.perso.tenue.id !== J.idTenue) { J.joueur.habiller(J.tenue()); J.joueur.pose(0.016, false); } J.ui.boutonSkins(); },
  voir(id) { this.apercu = id; const J = JEU; if (J.joueur.perso.tenue.id !== id) { J.joueur.habiller(this.tenue(id)); J.joueur.pose(0.016, false); J.salut = 1; } J.ui.boutique(); },
  equiper(id) { if (!this.a(id)) return; JEU.idTenue = id; JEU.sauver(); this.voir(id); },
  acheter(id) { if (this.a(id) || this.attente.has(id)) return; if (!this.pont || !this.pret) { JEU.ui.annonceBoutique(this.pont ? 'Google Play ne répond pas. Vérifie ta connexion' : 'Les achats se font dans l’application Android'); Son.jouer('non'); if (this.pont) this.pont.restaurer(); return; } this.pont.acheter(id); },
  /* Les vignettes sont dessinées une par une pour ne pas figer l'écran. */
  vignettes() { const l = TENUES.filter(t => !this.vues[t.id]); const f = () => { const t = l.shift(); if (!t || !this.ouverte) return; this.vues[t.id] = JEU.portrait(t); JEU.ui.vignette(t.id); setTimeout(f, 30); }; setTimeout(f, 60); },
};
