'use strict';
/* Affichage tête haute, menus, atelier d'améliorations. */

const AMELIOS = [
  { id: 'arme0', nom: 'Sulfateuse Moulinette', icone: 'i-arme0', texte: 'Dégâts du plasma', max: 14, min: 'verdane', plus: 'ambrelune' },
  { id: 'arme1', nom: 'Pompe Bourrasque', icone: 'i-arme1', texte: 'Dégâts de près', max: 14, min: 'ambrelune', plus: 'sucrelin' },
  { id: 'arme2', nom: 'Lance-Nova', icone: 'i-arme2', texte: 'Dégâts des explosions', max: 14, min: 'fournaise', plus: 'givrale' },
  { id: 'arme3', nom: 'Sniper Aiguille', icone: 'i-arme3', texte: 'Dégâts du rayon', max: 14, min: 'givrale', plus: 'verdane' },
  { id: 'arme4', nom: 'Trou noir de poche', icone: 'i-arme4', texte: 'Dégâts de l’implosion', max: 14, min: 'sucrelin', plus: 'fournaise' },
  { id: 'robot', nom: 'Boulon le robot', icone: 'p-robot', texte: 'Il t’aide à tirer, à miner et à te soigner', max: 10, min: 'verdane', plus: 'givrale' },
  { id: 'recolte', nom: 'Pioche laser', icone: 'i-minerai', texte: '+25 % de minerai par niveau', max: 10, min: 'ambrelune', plus: 'fournaise' },
  { id: 'armure', nom: 'Armure', icone: 'i-coeur', texte: '+10 points de vie par niveau', max: 10, min: 'fournaise', plus: 'sucrelin' },
  { id: 'bouclier', nom: 'Bouclier', icone: 'i-bouclier', texte: '+25 points par niveau', max: 14, min: 'givrale', plus: 'ambrelune' },
  { id: 'jet', nom: 'Sac-fusée', icone: 'i-jet', texte: 'Vol plus long', max: 6, min: 'sucrelin', plus: 'verdane' },
  { id: 'navette', nom: 'Navette', icone: 'i-navette', texte: 'Moteurs et canons', max: 6, min: 'ambrelune', plus: 'givrale' },
];
/* Prix du niveau suivant : des cristaux, le minerai de la pièce, puis un deuxième, puis du nécrium. */
function cout(id, n) {
  const a = AMELIOS.find(x => x.id === id), m = {}; if (n < 0) return { g: 0, m }; m[a.min] = 8 + n * 9; if (n > 1) m[a.plus] = 6 * (n - 1); if (n > 4) m.necroz = 4 * (n - 4); return { g: [50, 120, 220, 340][n] || 340 + (n - 3) * 110, m };
}
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const icone = n => `<svg><use href="#${n}"/></svg>`;

class Interface {
  constructor() {
    this.v = v3(); this.nb = []; this.rep = new Map(); this.ann = 0; this.tAide = 14; this.cache = {};
    for (let i = 0; i < 28; i++) { const e = document.createElement('span'); e.style.display = 'none'; $('#nombres').append(e); this.nb.push({ e, t: 0, p: v3() }); }
    this.in = 0;
    this.barres = Array.from({ length: 10 }, () => { const d = document.createElement('div'); d.innerHTML = '<i></i><em></em>'; d.style.display = 'none'; $('#barres').append(d); return d; });
    this.dirs = Array.from({ length: 4 }, () => { const e = document.createElement('i'); $('#dirs').append(e); return { e, t: 0, p: v3() }; }); this.id = 0;
    this.rx = $('#radar').getContext('2d');
    $('#armes').innerHTML = ARMES.map((a, i) => `<div><em>${i + 1}</em>${icone('i-arme' + i)}<b></b></div>`).join('');
    this.slots = $$('#armes div');
    $('#missiles').innerHTML = icone('i-missile').repeat(4);
    this.touches(); this.tenues(); this.lier();
  }
  /* N'écrit dans la page que si la valeur a changé. */
  ecrire(cle, val, f) { if (this.cache[cle] !== val) { this.cache[cle] = val; f(val); } }

  lier() {
    const J = JEU, clic = f => () => { Son.demarrer(); Son.jouer('clic'); f(); };
    $('#jouer').onclick = clic(() => J.lancer());
    $('#neuf').onclick = clic(() => this.confirmer($('#neuf'), 'Tout effacer ?', () => { this.fermerPause(); J.recommencer(); }));
    $('#reprendre').onclick = clic(() => J.reprendre());
    $('#quitter').onclick = clic(() => J.versMenu());
    $('#continuer').onclick = clic(() => { $('#fin').hidden = true; J.etat = 'pause'; J.reprendre(); });
    $('#recommencer').onclick = clic(() => { $('#fin').hidden = true; J.recommencer(); });
    $('#bpause').onclick = () => J.pause();
    $('#bsurvie').onclick = clic(() => this.ouvrirSurvie()); $('#fermersurvie').onclick = clic(() => { $('#survie').hidden = true; });
    $('#arenes').onclick = e => { const b = e.target.closest('button'); if (!b) return; Son.demarrer(); Son.jouer('clic'); $('#survie').hidden = true; J.lancerSurvie(b.dataset.p); };
    $('#rejouer').onclick = clic(() => { $('#finsurvie').hidden = true; J.lancerSurvie(J.idSurvie); }); $('#finmenu').onclick = clic(() => { $('#finsurvie').hidden = true; J.versMenu(); });
    $('#barene').onclick = clic(() => this.ouvrirEquipe()); $('#fermerequipe').onclick = clic(() => { $('#equipe').hidden = true; });
    $('#modes').onclick = e => { const b = e.target.closest('button'); if (!b) return; Son.demarrer(); Son.jouer('clic'); if (!$('#ligne').hidden) { this.tenter(() => EnLigne.rapide(b.dataset.m)); return; } $('#equipe').hidden = true; J.lancerArene(equipeSolo(b.dataset.m)); };
    $('#typejeu').onclick = e => { const b = e.target.closest('button'); if (b) { Son.demarrer(); Son.jouer('clic'); this.typeJeu(b.dataset.j); } };
    $('#autrepseudo').onclick = clic(() => { $('#pseudo').textContent = EnLigne.pseudo(true); }); $('#creersalon').onclick = clic(() => this.tenter(() => EnLigne.creer('bidou')));
    $('#codesalon').oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); }; $('#rejoindre').onsubmit = e => { e.preventDefault(); const c = $('#codesalon').value; Son.jouer('clic'); if (c.length < 4) $('#avisligne').textContent = 'Un code fait quatre lettres'; else EnLigne.rejoindre(c); };
    $('#modesalon').onclick = e => { const b = e.target.closest('button'); if (b && EnLigne.salon) { Son.jouer('clic'); EnLigne.salon.choisirMode(b.dataset.m); } }; $('#lancersalon').onclick = clic(() => EnLigne.salon && EnLigne.salon.lancer()); $('#quittersalon').onclick = clic(() => { EnLigne.quitter(); $('#salon').hidden = true; if (J.arene) J.versMenu(); this.ouvrirEquipe(); });
    $('#fmrejouer').onclick = clic(() => { $('#finmatch').hidden = true; const S = EnLigne.salon; if (S) { this.salon(S); return; } J.lancerArene(equipeSolo(J.arene.fiche.id)); }); $('#fmmodes').onclick = clic(() => { $('#finmatch').hidden = true; J.versMenu(); this.ouvrirEquipe(); }); $('#fmmenu').onclick = clic(() => { $('#finmatch').hidden = true; J.versMenu(); });
    $('#cartes').onclick = e => { const b = e.target.closest('button'); if (b) J.pouvoirs.prendre(+b.dataset.i); };
    $$('[data-onglet]').forEach(b => { b.onclick = clic(() => this.onglet(b.dataset.onglet)); });
    $$('[data-ouvre]').forEach(b => { b.onclick = clic(() => { this.ouvrirPause(b.dataset.ouvre, true); }); });
    $('#ameliorations').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) J.ameliorer(b.dataset.id); };
    $('#extracteurs').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.x) { Extracteurs.ramasser(b.dataset.x); Son.jouer('coffre'); J.sauver(); } else Son.jouer(Extracteurs.construire(b.dataset.c) ? 'mur' : 'non'); this.pagePlanete(); };
    $('#dmoins').onclick = clic(() => { J.ferme.changerDanger(-1); this.pagePlanete(); }); $('#dplus').onclick = clic(() => { J.ferme.changerDanger(1); this.pagePlanete(); });
    $('#rival').onclick = clic(() => { J.ferme.changerRival(); this.pagePlanete(); }); $('#passer').onclick = clic(() => { J.ferme.passer(); J.reprendre(); });
    const R = J.reglages, lie = (id, k, f = parseFloat) => { const e = $(id); if (e.type === 'checkbox') e.checked = R[k]; else e.value = R[k]; e.oninput = () => { R[k] = e.type === 'checkbox' ? e.checked : f(e.value); J.appliquer(); }; };
    lie('#r-son', 'son'); lie('#r-mus', 'musique'); lie('#r-sens', 'sens'); lie('#r-touche', 'touche'); lie('#r-inv', 'inverse'); lie('#r-aide', 'aide'); lie('#r-qual', 'qualite', String);
  }
  confirmer(b, texte, f) {
    if (b.dataset.sur) { clearTimeout(this.tc); b.textContent = b.dataset.sur; delete b.dataset.sur; f(); return; }
    b.dataset.sur = b.textContent; b.textContent = texte;
    this.tc = setTimeout(() => { b.textContent = b.dataset.sur; delete b.dataset.sur; }, 2600);
  }
  /* ---------- Skins ---------- */
  boutonSkins() { const t = JEU.tenue(), u = Boutique.vues[t.id] || (Boutique.vues[t.id] = JEU.portrait(t)); $('#bskins i').style.backgroundImage = `url(${u})`; $('#bskins b').textContent = t.nom; }
  vignette(id) { const i = $(`#rayon [data-t=${id}] i`); if (i) i.style.backgroundImage = `url(${Boutique.vues[id]})`; }
  annonceBoutique(t) { const e = $('#avis'); e.textContent = t; clearTimeout(this.tAvis); this.tAvis = setTimeout(() => { e.textContent = ''; }, 5000); }
  tenues() {
    const tuile = t => `<button data-t="${t.id}" style="--t:${t.c1};--u:${t.neon || t.c4}"><i></i><b>${t.nom}</b><span></span></button>`;
    $('#rayon').innerHTML = `<h3>Skins premium</h3><div>${TENUES.filter(t => t.prix).map(tuile).join('')}</div><h3>Skins gratuits</h3><div>${TENUES.filter(t => !t.prix).map(tuile).join('')}</div><p class="note" id="modeachat"></p><footer><button id="restaurer" class="plat">Restaurer mes achats</button></footer>`;
    $('#rayon').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; Son.demarrer(); Son.jouer('arme'); Boutique.voir(b.dataset.t); };
    $('#bskins').onclick = () => { Son.demarrer(); Son.jouer('clic'); $('#boutique').hidden = false; Boutique.ouvrir(); $('#boutique .carte').focus({ preventScroll: true }); };
    $('#fermerboutique').onclick = () => { Son.jouer('clic'); $('#boutique').hidden = true; Boutique.fermer(); };
    $('#prendre').onclick = () => { const id = Boutique.apercu; Son.jouer('clic'); if (Boutique.a(id)) Boutique.equiper(id); else Boutique.acheter(id); };
    $('#restaurer').onclick = () => { Son.jouer('clic'); this.annonceBoutique('Recherche de tes achats'); Boutique.pont.restaurer(); };
    const v = $('#vitrine'); let x = null; v.onpointerdown = e => { x = e.clientX; v.setPointerCapture(e.pointerId); }; v.onpointermove = e => { if (x === null) return; Boutique.tourne += (e.clientX - x) * 0.011; x = e.clientX; }; v.onpointerup = v.onpointercancel = () => { x = null; };
  }
  boutique() {
    const B = Boutique, id = B.apercu, t = B.tenue(id), a = B.a(id), mis = JEU.idTenue === id, p = $('#prendre'); if (!t) return; $('#nomskin').textContent = t.nom; $('#textskin').textContent = t.texte;
    p.disabled = mis || B.attente.has(id); p.textContent = mis ? 'Équipé' : a ? 'Équiper' : B.attente.has(id) ? 'Paiement en attente' : B.pont ? `Acheter ${B.montant(id)}` : B.montant(id);
    $('#modeachat').textContent = B.essai ? 'Version de test : les achats sont simulés, rien n’est débité.' : B.pont ? 'Paiement par Google Play. Un skin acheté est à toi pour toujours.' : 'Essaie-les ici. Les achats se font dans l’application Android.'; $('#restaurer').hidden = !B.pont;
    $$('#rayon [data-t]').forEach(b => { const k = b.dataset.t; b.setAttribute('aria-pressed', k === id); b.classList.toggle('mis', k === JEU.idTenue); if (B.vues[k] && !b.firstChild.style.backgroundImage) this.vignette(k); b.lastChild.textContent = k === JEU.idTenue ? 'Équipé' : B.a(k) ? (B.tenue(k).prix ? 'À toi' : 'Gratuit') : B.montant(k); });
  }
  touches() {
    const k = c => Commandes.touche(c), dep = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(k).join(' ');
    const L = Commandes.tactile
      ? [['À pied', [['Pouce gauche', 'Marcher, loin = courir'], ['Glisser à droite', 'Regarder'], [icone('p-double'), 'Tirer, glisser pour tourner'], [icone('i-viser'), 'Viser : un appui tient, un autre relâche'], [icone('i-saut'), 'Sauter, maintenir pour le sac-fusée'], [icone('p-dash'), 'Dash'], [icone('p-grappin'), 'Grappin'], [icone('i-batir'), 'Mur, rampe, tour à améliorer, foreuse'], [icone('i-creuser'), 'Foreuse : le tir creuse le sol'], ['Toucher l’arme', 'Changer d’arme'], [icone('i-navette'), 'Appeler la navette']]], ['En navette', [['Pouce gauche', 'Avancer, freiner'], ['Glisser à droite', 'Diriger'], [icone('p-double'), 'Canons'], [icone('i-missile'), 'Missile guidé'], [icone('p-feu'), 'Turbo'], [icone('i-saut'), 'Sauter en planeur']]]]
      : [['À pied', [[dep, 'Se déplacer'], ['Maj', 'Courir'], ['Espace', 'Sauter, puis maintenir pour le sac-fusée'], ['Clic gauche', 'Tirer'], ['Clic droit', 'Viser'], ['1 à 5', 'Changer d’arme'], [k('KeyR'), 'Recharger'], [k('KeyQ'), 'Dash'], [k('KeyC') + ' ou molette', 'Grappin'], [k('KeyF'), 'Mur'], [k('KeyG'), 'Rampe, maintenir pour enchaîner'], [k('KeyX'), 'Tour, puis l’améliorer'], [k('KeyB'), 'Foreuse : creuser le sol'], [k('KeyT'), 'Choisir un pouvoir'], [k('KeyE'), 'Ouvrir, monter à bord'], [k('KeyV'), 'Appeler la navette'], ['P', 'Pause et atelier']]],
        ['En navette', [['Souris', 'Diriger'], [k('KeyW') + ' ' + k('KeyS'), 'Avancer, freiner'], ['Maj', 'Turbo'], ['Clic gauche', 'Canons'], ['Clic droit', 'Missile guidé'], [k('KeyE'), 'Atterrir'], ['Espace', 'Sauter en planeur']]]];
    $('#listetouches').innerHTML = L.map(([t, l]) => `<h3>${t}</h3>` + l.map(([a, b]) => `<div><span>${b}</span><kbd>${a}</kbd></div>`).join('')).join('');
    this.aides = { pied: [[dep, 'Bouger'], ['Espace', 'Sauter, maintenir pour voler'], [k('KeyC'), 'Grappin'], [`${k('KeyF')} ${k('KeyG')} ${k('KeyX')}`, 'Mur, rampe, tour'], [k('KeyB'), 'Creuser']], navette: [['Maj', 'Turbo'], [k('KeyE'), 'Atterrir'], ['Espace', 'Sauter en planeur'], ['Clic droit', 'Missile']] };
    this.cache.aide = null;
  }
  onglet(n) {
    $$('[data-onglet]').forEach(b => b.setAttribute('aria-selected', b.dataset.onglet === n));
    $$('[data-page]').forEach(p => { p.hidden = p.dataset.page !== n; });
    if (n === 'atelier') this.atelier(); if (n === 'planete') this.pagePlanete(); if (n === 'pouvoirs') this.pagePouvoirs();
  }
  ouvrirPause(onglet, depuisMenu) {
    this.depuisMenu = depuisMenu; $('#pause').hidden = false; $('#reprendre').textContent = depuisMenu ? 'Fermer' : 'Reprendre'; $('#quitter').hidden = !!depuisMenu;
    $('[data-onglet=atelier]').hidden = $('[data-onglet=planete]').hidden = !!depuisMenu || !!JEU.survie || !!JEU.arene; $('[data-onglet=pouvoirs]').hidden = !!depuisMenu || !!JEU.arene; $('#neuf').hidden = !JEU.entame || !!JEU.survie || !!JEU.arene; this.onglet(onglet); $('#pause .carte').focus({ preventScroll: true });
  }
  fermerPause() { $('#pause').hidden = true; }
  /* Les prix en minerai : la couleur dit la planète, le rouge dit ce qui manque. */
  minerais(m) { return Object.entries(m).map(([k, q]) => `<span class="${JEU.min[k] < q ? 'manque' : ''}" style="--m:${MINERAIS[k].c}">${icone('i-minerai')}${q} ${MINERAIS[k].nom}</span>`).join(''); }
  atelier() {
    const J = JEU; $('#solde').textContent = J.gemmes; $('#stock').innerHTML = PLANETES.map(p => `<span style="--m:${MINERAIS[p.id].c}" title="${MINERAIS[p.id].nom}">${icone('i-minerai')}<b>${J.min[p.id]}</b></span>`).join('');
    $('#ameliorations').innerHTML = AMELIOS.map(a => {
      const n = J.niv[a.id], arme = a.max === 14 && a.id !== 'bouclier', c = cout(a.id, n), r = RARETES[clamp(n, 0, 4)], fin = n >= a.max, base = arme ? 5 : a.max;
      const bouton = n < 0 ? '<button disabled>Coffre</button>' : fin ? '<button disabled>Max</button>' : `<button data-id="${a.id}" ${J.payable(a.id) ? '' : 'disabled'} aria-label="Améliorer ${a.nom} pour ${c.g} cristaux">${c.g}${icone('i-gemme')}</button>`;
      const niveau = n < 0 ? 'À trouver dans un coffre' : arme ? (n > 4 ? `Maîtrise ${n - 4}. ${a.texte}` : `${r.nom}. ${a.texte}`) : `Niveau ${n}. ${a.texte}`;
      return `<div><span style="color:${n < 0 ? '#8fa6de' : arme ? r.c : '#ffe27a'}">${icone(a.icone)}</span><div><h3>${a.nom}</h3><p>${niveau}</p>${n < 0 || fin ? '' : `<p class="prix">${this.minerais(c.m)}</p>`}<div class="n">${Array.from({ length: Math.min(base, 10) }, (_, i) => `<i style="${i < (arme ? n + 1 : n) ? `background:${arme ? RARETES[i].c : '#ffe27a'}` : ''}"></i>`).join('')}</div></div>${bouton}</div>`;
    }).join('');
  }
  /* Onglet Planète : le danger, puis un extracteur par planète. */
  pagePlanete() {
    const J = JEU, F = J.ferme, E = F && F.E; $('#dangerbloc').hidden = $('#contratbloc').hidden = $('#rivalbloc').hidden = !F;
    if (F) { const f = x => String(Math.round(x * 100) / 100).replace('.', ','); $('#dangernom').textContent = `${F.P.nom}, danger ${E.danger}`; $('#dangertexte').textContent = `Butin ×${f(F.mult)}. ${F.titan ? 'Termine le combat pour changer de danger.' : E.danger < E.max ? 'Tu peux monter jusqu’à ' + E.max + '.' : `Bats ${leTitan(F.id)} pour débloquer le danger ${E.max + 1}.`}`; $('#passer').hidden = !F.contrat || !!F.titan; $('#contratnom').textContent = F.contrat && !F.titan ? (F.contrat.obj ? F.contrat.texte().s : F.contrat.s) : F.texte().s; $('#rivalnom').textContent = `Prochain ${auMaitre(F.id) ? 'duel' : 'monstre'} : ${leTitan(F.id)}`; $('#rival').textContent = `Affronter ${leTitan(F.id, !auMaitre(F.id))}`; $('#rival').hidden = !!F.titan || (F.id === 'necroz' && !E.titans); $('#dmoins').disabled = !!F.titan || E.danger < 2; $('#dplus').disabled = !!F.titan || E.danger >= E.max; }
    $('#extracteurs').innerHTML = PLANETES.map(p => {
      const e = J.champs[p.id], m = MINERAIS[p.id], c = Extracteurs.cout(e.ext), n = Extracteurs.stock(p.id), ok = Extracteurs.payable(p.id), vu = e.ext || (F && F.id === p.id);
      const bouton = n > 0 ? `<button data-x="${p.id}">Récupérer ${n}</button>` : e.ext >= Extracteurs.max ? '<button disabled>Max</button>' : `<button data-c="${p.id}" ${ok && vu ? '' : 'disabled'}>${e.ext ? 'Améliorer' : 'Construire'}</button>`;
      return `<div><span style="color:${m.haut}">${icone('i-extracteur')}</span><div><h3>${p.nom}</h3><p>${e.ext ? `Niveau ${e.ext}, ${e.ext * 3} ${deMin(p.id)} par minute, réserve ${Extracteurs.plafond(e.ext)}` : vu ? 'Pas encore d’extracteur' : 'Va sur place pour en construire un'}</p>${e.ext < Extracteurs.max && vu && !n ? `<p class="prix"><span class="${J.gemmes < c.g ? 'manque' : ''}" style="--m:#59d8ff">${icone('i-gemme')}${c.g}</span><span class="${J.mats < c.mats ? 'manque' : ''}" style="--m:#ffb866">${icone('i-mat')}${c.mats}</span>${this.minerais({ [p.id]: c.min })}</p>` : ''}</div>${bouton}</div>`;
    }).join('');
  }
  carte(p, n) { return `<svg><use href="#p-${p.id}"/></svg><h3>${p.nom}</h3><p>${p.t(n)}</p>`; }
  choix(l, reste) {
    $('#cartes').innerHTML = l.map((p, i) => { const n = p.fusion ? 1 : JEU.pouv[p.id] + 1; return `<button data-i="${i}" class="${p.fusion ? 'fusion' : ''}" style="--c:${p.c}"><kbd>${i + 1}</kbd>${this.carte(p, n)}<div class="n">${p.fusion ? '<em>Fusion</em>' : Array.from({ length: p.max }, (_, k) => `<i class="${k < n ? 'ok' : ''}"></i>`).join('')}</div></button>`; }).join('');
    $('#choixpouvoir h2').textContent = reste > 1 ? `Choisis un pouvoir (${reste} en attente)` : 'Choisis un pouvoir'; $('#choixpouvoir').hidden = false;
  }
  fermerChoix() { $('#choixpouvoir').hidden = true; }
  pagePouvoirs() {
    const P = JEU.pouv, l = [...FUSIONS, ...POUVOIRS].filter(p => P[p.id]), nom = id => POUVOIRS.find(p => p.id === id).nom;
    $('#mespouvoirs').innerHTML = l.length ? l.map(p => `<div style="--c:${p.c}" class="${p.faut ? 'fusion' : ''}">${this.carte(p, P[p.id])}${p.max ? `<div class="n">${Array.from({ length: p.max }, (_, k) => `<i class="${k < P[p.id] ? 'ok' : ''}"></i>`).join('')}</div>` : ''}</div>`).join('') : '<p>Aucun pouvoir pour l’instant. Bats des Grignoteurs pour monter de niveau.</p>';
    $('#fusions').innerHTML = FUSIONS.filter(f => !P[f.id]).map(f => `<li><b>${f.nom}</b><span>${f.faut.map(k => `<i class="${P[k] ? 'ok' : ''}">${nom(k)}</i>`).join(' + ')}</span></li>`).join('');
  }
  ouvrirSurvie() {
    $('#arenes').innerHTML = PLANETES.map(p => { const a = JEU.records[p.id]; return `<button data-p="${p.id}" style="--a:${p.sol};--b:${p.merCol[1]}"><i></i><b>${p.nom}</b><span>${a ? `${a.score} pts, vague ${a.vague}${a.planetes > 1 ? `, ${a.planetes} planètes` : ''}` : 'Pas encore de record'}</span></button>`; }).join('');
    $('#survie').hidden = false; $('#survie .carte').focus({ preventScroll: true });
  }
  bilanSurvie(S, s, n) {
    $('#finsurvie h1').textContent = n.mieux ? 'Nouveau record' : 'Partie terminée'; $('#finsurvie .grand').textContent = S.score; $('#finsurvie .sous').textContent = (d => n.mieux ? (n.avant ? `Ancien record au départ de ${d} : ${n.avant}` : `Premier score au départ de ${d}`) : `Record au départ de ${d} : ${n.avant}`)(PLANETES.find(p => p.id === S.parcours[0]).nom);
    $('#bilansurvie').innerHTML = [['Vague atteinte', S.vague], ['Planètes visitées', `${new Set(S.parcours).size} sur 6`], ['Ennemis vaincus', s.kills], ['Meilleur combo', '×' + (s.combo || 0)], ['Temps', `${Math.floor(s.temps / 60)} min ${Math.floor(s.temps % 60)} s`]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    const l = [...FUSIONS, ...POUVOIRS].filter(p => JEU.pouv[p.id]); $('#finpouvs').innerHTML = l.map(p => `<span style="color:${p.c}" title="${p.nom}"><svg><use href="#p-${p.id}"/></svg></span>`).join(''); $('#finsurvie').hidden = false; $('#finsurvie .carte').focus({ preventScroll: true });
  }
  /* ---------- Combats en équipe ---------- */
  ouvrirEquipe() {
    const c = JEU.carriere, r = rangDe(c.etoiles), s = RANGS[RANGS.indexOf(r) + 1]; $('#rang').innerHTML = `${icone('i-etoile')}<b>${c.etoiles}</b><span>${r[1]}${s ? `, encore ${s[0] - c.etoiles} étoiles pour devenir ${s[1]}` : ''}</span>`;
    $('#modes').innerHTML = MODES.map(m => `<button data-m="${m.id}" style="--c:${m.c}">${icone(m.icone)}<b>${m.nom}</b><span>${m.texte}</span></button>`).join('');
    this.typeJeu(this.ligneVoulue && EnLigne.url ? 'ligne' : 'solo'); $('#equipe').hidden = false; $('#equipe .carte').focus({ preventScroll: true }); JEU.preparerArene();
  }
  /* ---------- En ligne ---------- */
  enLigne(ok) { $('#typejeu').hidden = !ok; this.ligneVoulue = ok; }
  typeJeu(t) { this.ligneVoulue = t === 'ligne'; $$('#typejeu button').forEach(b => b.setAttribute('aria-pressed', b.dataset.j === t)); $('#ligne').hidden = t !== 'ligne'; $('#avisligne').textContent = ''; if (t === 'ligne') $('#pseudo').textContent = EnLigne.pseudo(); }
  async tenter(f) { const a = $('#avisligne'); a.textContent = 'Connexion au serveur'; try { await f(); a.textContent = ''; } catch (e) { a.textContent = 'Le serveur ne répond pas. Vérifie ta connexion.'; } }
  /* Le salon d'attente ; sans salon, on revient au choix du mode avec une explication. */
  salon(S, motif) {
    if (!S) { const ouvert = !$('#salon').hidden; $('#salon').hidden = true; if (ouvert) { this.ouvrirEquipe(); $('#avisligne').textContent = motif || ''; } else if (JEU.etat === 'fin') $('#fmrejouer').textContent = 'Rejouer avec des robots'; return; }
    if (S.lien || (JEU.etat === 'fin' && !$('#finmatch').hidden)) return; $('#equipe').hidden = true; const e = $('#salon'), neuf = e.hidden; e.hidden = false; if (neuf) $('#salon .carte').focus({ preventScroll: true });
    const m = MODES.find(x => x.id === S.mode), n = S.l.length; $('#salon h1').textContent = S.public ? m.nom : `Salon ${S.code}`;
    $('#salontexte').textContent = !S.moi ? 'Connexion au salon' : S.public ? (S.depart > 0 ? `Départ dans ${S.depart} s. Des robots prennent les places libres.` : 'On cherche un match') : S.chef ? 'Donne ce code à tes amis, choisis le mode, puis lance. Des robots prennent les places libres.' : 'Le chef du salon va lancer le match.';
    const l = $('#membres'); l.textContent = ''; for (const x of S.l) { const d = document.createElement('li'), b = document.createElement('b'), t = TENUES.find(k => k.id === x.tenue); b.textContent = x.nom; d.style.setProperty('--t', t ? t.c1 : '#3fb0ff'); d.append(b, x.id === S.moi ? 'toi' : x.id === S.hote ? 'chef' : ''); l.append(d); } for (let i = n; i < 6; i++) { const d = document.createElement('li'); d.className = 'libre'; d.textContent = 'Place libre'; l.append(d); }
    $('#modesalon').hidden = S.public; $('#modesalon').innerHTML = MODES.map(x => `<button data-m="${x.id}" aria-pressed="${x.id === S.mode}" ${S.chef ? '' : 'disabled'} style="--c:${x.c}">${icone(x.icone)}${x.nom}</button>`).join(''); $('#lancersalon').hidden = S.public || !S.chef;
  }
  fermerSalon() { $('#salon').hidden = $('#equipe').hidden = $('#finmatch').hidden = true; }
  /* Avancement de la construction de Mastoc ; -1 pour refermer. */
  chantier(k) { $('#chantier').hidden = k < 0; $('#chantier i').style.width = clamp(k) * 100 + '%'; }
  /* Score et temps, en haut de l'écran. */
  match(ec) {
    const A = JEU.arene, t = Math.ceil(A.t); ec('mn1', A.score[A.camp], v => { $('#match .n').textContent = v; }); ec('mn2', A.score[1 - A.camp], v => { $('#match .e').textContent = v; });
    ec('mt', t + (A.prolonge ? 'p' : ''), () => { $('#match span').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; $('#match').classList.toggle('presse', t < 31 || !!A.prolonge); });
  }
  /* Nom et vie au-dessus des têtes : toujours pour l'équipe, seulement en vue pour les adversaires. */
  noms(nb) {
    const J = JEU, A = J.arene; if (J.temps > (this.tVue || 0) || this.tVue > J.temps + 1) { this.tVue = J.temps + 0.15; for (const f of A.l) if (f.camp !== A.camp && !f.mort) { const d = f.pos.distanceTo(J.joueur.pos); f.enVue = d < 55 && A.libre(J.cam.position, f.centre(v3())); } }
    for (const f of A.l) { if (f.moi || f.mort || nb >= 10) continue; const ami = f.camp === A.camp; if (!ami && !f.enVue && f.vu <= 0) continue; const p = this.projeter(f.centre(_i1).addScaledVector(f.up, 1.55)); if (p.der) continue; const b = this.barres[nb++], c = ami ? 'ami' : 'rival'; if (b.className !== c) b.className = c; if (b.lastChild.textContent !== f.nom) b.lastChild.textContent = f.nom; b.style.display = ''; b.style.transform = `translate(${p.x}px,${p.y}px)`; b.firstChild.style.transform = `scaleX(${f.part})`; }
    return nb;
  }
  bilanArene(A, l, o) {
    const c = JEU.carriere, r = rangDe(c.etoiles), d = c.etoiles - o.avant; $('#finmatch').className = { Victoire: 'gagne', Défaite: 'perdu' }[A.issue] || ''; $('#finmatch h1').textContent = A.issue; $('#finmatch .grand').innerHTML = `<b>${A.score[A.camp]}</b><i>à</i><b>${A.score[1 - A.camp]}</b>`;
    $('#finmatch .sous').innerHTML = `${icone('i-etoile')}${c.etoiles} étoiles (${d >= 0 ? '+' : '−'}${Math.abs(d)}), ${r[1]}${rangDe(o.avant) !== r && d > 0 ? ', nouveau rang' : ''}<br>${icone('i-gemme')}+${o.cristaux} cristaux pour le farming${o.heros ? '<br>Tu es la star du match' : ''}`;
    $('#feuille').innerHTML = [A.camp, 1 - A.camp].map(k => `<table class="${k === A.camp ? 'ami' : 'rival'}"><thead><tr><th>${k === A.camp ? 'Ton équipe' : 'Adversaires'}</th><th>K.-O.</th><th>Tombé</th><th>Objectif</th></tr></thead><tbody>${l.filter(f => f.camp === k).map(f => `<tr class="${f.moi ? 'moi' : ''}"><td></td><td>${f.stats.ko}</td><td>${f.stats.morts}</td><td>${f.stats.pts}</td></tr>`).join('')}</tbody></table>`).join('');
    const noms = [...l.filter(f => f.camp === A.camp), ...l.filter(f => f.camp !== A.camp)]; $$('#feuille tbody td:first-child').forEach((e, i) => { e.textContent = noms[i].nom; }); $('#fmrejouer').textContent = o.salon ? 'Match suivant' : 'Rejouer'; $('#finmatch').hidden = false; $('#finmatch .carte').focus({ preventScroll: true });
  }
  /* Un éclair de couleur pendant un voyage. */
  voile(c) { const e = $('#voile'); e.style.background = `radial-gradient(circle, #fff, ${c})`; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  titre(t) { const e = $('#titre'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  bilan(s) {
    const m = Math.floor(s.temps / 60), l = [['Temps de jeu', `${m} min`], ['Ennemis vaincus', s.kills], ['Tirs critiques', s.crits], ['Anneaux turbo', s.anneaux], ['Titans vaincus', Object.values(JEU.champs).reduce((a, c) => a + c.titans, 0)], ['Contrats remplis', s.contrats || 0], ['Coffres ouverts', s.coffres], ['Murs posés', s.murs], ['Chutes au combat', s.morts]];
    $('#bilan').innerHTML = l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
    $('#fin').hidden = false;
  }

  banniere(t, s = '') { const b = $('#banniere'); b.querySelector('h1').textContent = t; b.querySelector('p').textContent = s; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); }
  annonce(t) { const a = $('#annonce'); a.textContent = t; a.classList.add('on'); this.ann = 2.6; }
  fil(t) { const f = $('#feed'), d = document.createElement('div'); d.textContent = t; f.append(d); while (f.children.length > 5) f.firstChild.remove(); setTimeout(() => d.remove(), 4500); }
  touche(crit, mort) { const t = $('#touche'); t.classList.toggle('crit', !!crit); t.classList.toggle('mort', !!mort); this.tt = mort ? 0.3 : 0.14; }
  minerai(id, n) { const m = $('#gain'); m.style.color = MINERAIS[id].haut; m.innerHTML = `${icone('i-minerai')}+${n}`; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); }
  nombre(p, n, crit) {
    /* Les petits dégâts rapprochés s'additionnent dans un même nombre. */
    let o = this.nb.find(x => x.t > 0.45 && x.p.distanceTo(p) < 1.6 && !!x.crit === !!crit);
    if (o) { o.n += n; o.t = Math.min(0.9, o.t + 0.12); o.s = 1.25; }
    else { o = this.nb[this.in = (this.in + 1) % this.nb.length]; o.p.copy(p); o.n = n; o.t = 0.85; o.s = 1.35; o.crit = crit; o.dx = rand(-22, 22); o.e.className = crit ? 'crit' : ''; o.e.style.display = ''; }
    o.e.textContent = Math.round(o.n);
  }
  degat(p) { const d = this.dirs[this.id = (this.id + 1) % 4]; d.p.copy(p); d.t = 1; }

  /* Position à l'écran d'un point du monde ; derrier = vrai s'il est dans le dos. */
  projeter(p) {
    const v = this.v.copy(p).applyMatrix4(JEU.cam.matrixWorldInverse), der = v.z > -0.1;
    v.applyMatrix4(JEU.cam.projectionMatrix);
    let x = v.x, y = v.y; if (der) { x = -x; y = -y; }
    return { x: (x * 0.5 + 0.5) * innerWidth, y: (0.5 - y * 0.5) * innerHeight, der };
  }

  maj(dt) {
    const J = JEU, W = innerWidth, H = innerHeight, vol = J.mode === 'navette', j = J.joueur, e = j.etats[j.arme];
    /* Vie, munitions. */
    const bm = J.bouclierMax(), ec = (c, v, f) => this.ecrire(c, v, f), S = (s, k) => { $(s).style.transform = `scaleX(${k})`; };
    ec('s', Math.ceil(J.bouclier), v => { S('.s i', v / bm); $('.s b').textContent = v; }); ec('bm', bm, () => { this.cache.s = null; });
    const pm = J.pvMax(); ec('pm', pm, () => { this.cache.v = null; }); ec('v', Math.ceil(J.pv), v => { S('.v i', v / pm); $('.v b').textContent = v; $('.v').classList.toggle('bas', v < 31); });
    ec('xp', J.survie || J.arene ? -1 : Math.round(J.xp / xpPour(J.niveau) * 60), v => S('.x i', v < 0 ? 0 : v / 60)); ec('ni', J.niveau, v => { $('.x b').textContent = v + 1; });
    ec('c', Math.round(j.carb * 40), v => S('.j i', clamp(v / 40)));
    ec('g', J.gemmes, v => { $('.g b').textContent = v; }); ec('m', J.mats, v => { $('.m b').textContent = v; }); const lm = J.ferme ? J.ferme.id : ''; ec('mn', lm ? lm + J.min[lm] : '', () => { const e = $('.mi'); e.hidden = !lm; if (lm) { e.firstElementChild.style.color = MINERAIS[lm].c; e.querySelector('b').textContent = J.min[lm]; } });
    this.slots.forEach((s, i) => {
      const n = J.niv['arme' + i];
      ec('sl' + i, n + (i === j.arme ? 'x' : ''), () => { s.className = (i === j.arme ? 'on ' : '') + (n < 0 ? 'non' : ''); s.style.setProperty('--r', n < 0 ? 'transparent' : RARETES[clamp(n, 0, 4)].c); });
      ec('sb' + i, n < 0 ? '' : ARMES[i].chargeur ? (j.etats[i].recharge > 0 && i === j.arme ? '…' : j.etats[i].balles) : `${Math.round((1 - j.etats[i].chauffe) * 20) * 5}`, v => { s.querySelector('b').textContent = v; });
    });
    if (vol) { ec('vt', Math.round(J.navette.v.length() / 2) * 2, v => { $('#vitesse').textContent = v; }); ec('ms', J.navette.missiles, v => $$('#missiles svg').forEach((s, i) => s.classList.toggle('non', i >= v))); }

    ec('dus', J.pouvoirs.dus > 0 && !J.survie && !J.arene, v => $('#pret').classList.toggle('on', v)); ec('sc', J.survie ? J.survie.score : -1, v => { $('#score').textContent = v < 0 ? '' : v; });
    ec('gt', Object.keys(GOUTS).map(k => Math.max(0, Math.ceil(J.gouts[k] || 0))).join(), () => { $('#gouts').innerHTML = Object.keys(GOUTS).filter(k => J.gouts[k] > 0).map(k => `<span style="color:${GOUTS[k].c}" title="${GOUTS[k].nom}"><svg><use href="#g-${k}"/></svg>${Math.ceil(J.gouts[k])}</span>`).join(''); });
    ec('pv', JSON.stringify(J.pouv), () => { $('#pouvs').innerHTML = [...FUSIONS, ...POUVOIRS].filter(p => J.pouv[p.id]).map(p => `<span style="color:${p.c}"><svg><use href="#p-${p.id}"/></svg>${J.pouv[p.id] > 1 ? J.pouv[p.id] : ''}</span>`).join(''); });
    const co = J.pouvoirs.combo; ec('co', co.n > 1 ? co.n : 0, v => { const c = $('#combo'); c.classList.toggle('on', v > 0); if (v) { c.querySelector('b').textContent = '×' + v; const m = J.pouvoirs.multCombo(); c.querySelector('span').textContent = m > 1 ? `Bonus ×${String(m).replace('.', ',')}` : 'K.-O. à la suite'; c.classList.remove('saute'); void c.offsetWidth; c.classList.add('saute'); } }); if (co.n > 1) $('#combo i').style.transform = `scaleX(${clamp(co.t / 4.5)})`;
    ec('lu', !vol ? Math.round((j.lunette || 0) * 20) : 0, v => { $('#lunette').style.opacity = v / 20; }); if (J.temps > (this.tCroc || 0)) { this.tCroc = J.temps + 0.12; this.cibleCroc = !vol && !j.grap && j.grapDelai <= 0 && J.vivant && !!j.cibleGrappin(); } ec('gp', vol ? 0 : j.grap ? 2 : this.cibleCroc ? 3 : 1, v => { $('#croc').className = ['off', 'attend', 'tendu', ''][v]; });

    ec('sc2', !vol && !j.grap && !this.cibleCroc, v => document.body.classList.toggle('sanscible', v));
    if (J.arene) this.match(ec); ec('loin', !vol && !J.survie && !J.arene && J.vivant && (J.navette.etat === 'loin' || (J.navette.etat === 'sol' && J.navette.pos.distanceTo(j.pos) > (J.planete && J.planete.libre && !(J.ferme && J.ferme.titan) ? 22 : 45))), v => document.body.classList.toggle('loin', v)); ec('mis', vol, v => $('[data-b=vise] use').setAttribute('href', v ? '#i-missile' : '#i-viser'));

    /* Foreuse : cinq barres pour chercher les trésors, et la profondeur du trou. */
    const fo = !vol && !!j.outil && !!J.tresors; ec('fo', fo, v => { $('#foret').hidden = !v; document.body.classList.toggle('fore', v); $('[data-b=tir] use').setAttribute('href', v ? '#i-creuser' : '#p-double'); $('[data-b=creuser]').classList.toggle('tenu', v); if (v) this.cache.fe = null; });
    if (fo) { const E = J.tresors.ecran(); ec('fe', `${E.n}|${E.t}|${E.p.toFixed(1)}`, () => { $$('#foret i').forEach((x, i) => x.classList.toggle('on', i < E.n)); $('#foret b').textContent = E.t; $('#foret span').textContent = E.p > 0.2 ? `${E.p.toFixed(1).replace('.', ',')} m` : ''; }); }
    /* Viseur. */
    const V = $('#viseur'), a = ARMES[j.arme];
    const k = vol ? 0 : a.chauffe ? e.chauffe : e.recharge > 0 ? 1 - e.recharge / a.recharge : 0;
    ec('an', Math.round(k * 60), v => { $('#anneau').style.strokeDasharray = `${(v / 60) * 100} 100`; V.classList.toggle('froid', v < 1); }); ec('gr', !vol && e.grille, v => V.classList.toggle('grille', v));
    ec('ec', vol ? 15 : Math.round((j.arme === 1 ? 21 : 10) + (j.v.length() > 9 ? 5 : 0) + j.perso.recul * 5 - j.zoom * 4), v => V.style.setProperty('--e', v + 'px')); ec('ci', !!J.enJoue, v => V.classList.toggle('cible', v));
    this.tt = Math.max(0, (this.tt || 0) - dt); $('#touche').style.opacity = clamp(this.tt * 9);

    /* Nombres de dégâts, barres de vie, provenance des coups. */
    for (const o of this.nb) if (o.t > 0) { o.t -= dt; o.s = amorti(o.s, 1, 14, dt); if (o.t <= 0) { o.e.style.display = 'none'; continue; } const p = this.projeter(o.p), y = (0.85 - o.t) * 46; o.e.style.transform = `translate(${p.x + o.dx}px,${p.y - y - 26}px) translate(-50%,-50%) scale(${o.s})`; o.e.style.opacity = p.der ? 0 : clamp(o.t * 4); }
    let nb = 0;
    if (!J.arene) for (const x of [...J.ennemis, ...J.foreuses]) { if (x.mort || x.vu <= 0 || nb >= 10 || (x.titan && !x.titanPetit)) continue; const f = x instanceof Foreuse, p = this.projeter(x.centre(_i1).addScaledVector(x.up, f ? 6.5 : x.e.r * 1.25 + 0.75)); if (p.der) continue; const b = this.barres[nb++]; b.style.display = ''; b.style.transform = `translate(${p.x}px,${p.y}px)${f ? ' scale(1.9,1.3)' : ''}`; b.firstChild.style.transform = `scaleX(${clamp(x.pv / x.max)})`; }
    if (J.arene) nb = this.noms(nb);
    for (; nb < 10; nb++) this.barres[nb].style.display = 'none';
    for (const d of this.dirs) if (d.t > 0) { d.t -= dt * 1.1; const l = _i1.copy(d.p).sub(J.cible()).applyQuaternion(_iq.copy(J.cam.quaternion).invert()), an = Math.atan2(l.x, -l.z + l.y * 0.3); d.e.style.transform = `rotate(${an}rad) translateY(-96px)`; d.e.style.opacity = clamp(d.t * 1.6); }

    /* Repères : foreuses, navette, coffres, planètes. */
    const vus = new Set(), mx = Math.min(W * 0.42, 620), my = H * (H < 500 ? 0.33 : 0.35);
    for (const r of J.reperes()) {
      vus.add(r.id);
      let o = this.rep.get(r.id);
      if (!o) { const d = document.createElement('div'); d.innerHTML = `<svg></svg><u></u><span></span>`; d.querySelector('svg').innerHTML = `<use href="#${r.i}"/>`; $('#reperes').append(d); o = { d, s: d.querySelector('span'), u: d.querySelector('u') }; this.rep.set(r.id, o); }
      const p = this.projeter(r.p), x = p.x - W / 2, y = p.y - H / 2, hors = p.der || Math.abs(x) > W * 0.48 || y < -H * 0.46 || y > H * 0.3;
      let X = x, Y = y;
      if (hors) { const m = 1 / Math.max(1e-3, Math.hypot(x / mx, y / my)); X = x * m; Y = y * m; const n = Math.atan2(X, -Y); o.u.style.transform = `translate(${Math.sin(n) * 23}px,${-Math.cos(n) * 23}px) rotate(${n}rad)`; }
      if (r.proche && hors) { o.d.style.display = 'none'; continue; }
      o.d.style.display = ''; o.d.classList.toggle('bord', hors); o.d.style.setProperty('--c', r.c); o.d.style.transform = `translate(${W / 2 + X}px,${H / 2 + Y}px)`;
      const t = (r.t ? r.t + ' · ' : '') + Math.round(r.d) + ' m'; if (o.t !== t) { o.t = t; o.s.textContent = t; }
    }
    for (const [id, o] of this.rep) if (!vus.has(id)) { o.d.remove(); this.rep.delete(id); }

    /* Mission, invite, boss, aide. */
    const m = J.mission();
    ec('mi', m.t + '|' + m.s + '|' + m.n + '/' + m.max, () => { $('#mission h2').textContent = m.t; $('#mission p').textContent = m.s; $('#pips').innerHTML = Array.from({ length: m.max }, (_, i) => `<i class="${i < m.n ? 'ok' : ''}"></i>`).join(''); });
    const inv = J.invite;
    ec('in', inv ? inv.k + inv.t : '', () => { $('#invite').classList.toggle('on', !!inv); document.body.classList.toggle('action', !!inv && inv.k === 'KeyE'); if (inv) { $('#invite kbd').textContent = inv.k === 'Space' ? 'Espace' : Commandes.touche(inv.k); $('#invite span').textContent = $('[data-b=action]').textContent = inv.t; } });
    const B = J.vedette(), bb = !!B; ec('bb', B ? B.e.nom : '', v => { $('#barreboss').classList.toggle('on', !!v); $('#barreboss').classList.toggle('ami', !!v && !!B.ami); $('#barreboss h3').textContent = v; }); if (bb) { ec('bp', Math.ceil((B.pv / B.max) * 300), v => S('#barreboss div i', v / 300)); ec('bg', B.maitre ? Math.ceil(clamp(B.garde) * 100) : -1, v => { $('#barreboss p').hidden = v < 0; S('#barreboss p i', Math.max(0, v) / 100); }); }
    this.ann -= dt; if (this.ann < 0 && this.ann > -1) { $('#annonce').classList.remove('on'); this.ann = -2; }
    ec('aide', J.mode, v => { $('#aide').innerHTML = this.aides[v].map(([a, b]) => `<div><kbd>${a}</kbd>${b}</div>`).join(''); this.tAide = 16; $('#aide').classList.remove('off'); });
    this.tAide -= dt; ec('ao', this.tAide < 0, v => $('#aide').classList.toggle('off', v));
    this.tr = (this.tr || 0) - dt; if (this.tr < 0) { this.tr = 0.05; this.radar(); }
  }

  radar() {
    const c = this.rx, J = JEU, R = 126, P = J.planete, vol = J.mode === 'navette';
    c.setTransform(1, 0, 0, 1, 132, 132); c.clearRect(-132, -132, 264, 264);
    c.fillStyle = 'rgba(11,26,82,.62)'; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; [0.33, 0.66].forEach(k => { c.beginPath(); c.arc(0, 0, R * k, 0, TAU); c.stroke(); });
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke();
    const n = J.navette, u = P ? P.haut(J.cible(), v3()) : _Y.clone().applyQuaternion(n.regard), f = vol ? n.avant(v3()) : J.joueur.cap.clone();
    f.addScaledVector(u, -f.dot(u)).normalize();
    const d = v3().crossVectors(f, u), portee = P ? 95 : 520, t = v3();
    const pos = p => {
      let L;
      if (P) { P.haut(p, t); const k = clamp(t.dot(u), -1, 1); L = Math.acos(k) * P.R; t.addScaledVector(u, -k).normalize(); }
      else { t.copy(p).sub(J.cible()); L = t.length(); t.multiplyScalar(1 / (L || 1)); }
      const l = Math.min(L / portee, 0.93) * R; return [t.dot(d) * l, -t.dot(f) * l, L > portee];
    };
    const zo = (J.survie || J.arene || {}).zone; if (zo) { const [x, y] = pos(zo.pos), z = zo.r / portee * R; c.save(); c.beginPath(); c.arc(0, 0, R - 3, 0, TAU); c.clip(); c.strokeStyle = '#b79aff'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, z, 0, TAU); c.stroke(); c.restore(); }
    const pt = (p, coul, r, cache) => { const [x, y, loin] = pos(p); if (loin && cache) return; c.fillStyle = coul; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.lineWidth = 2; c.strokeStyle = 'rgba(8,18,60,.8)'; c.stroke(); };
    J.coffres.forEach(k => { if (!k.ouvert) pt(k.pos, '#ffd23d', 7, true); });
    if (J.ferme) { if (J.niv.recolte >= 0) J.planete.mines.forEach(o => { if (o.vif && o.i % 2 === 0) pt(o.p, MINERAIS[J.ferme.id].c, 4, true); }); pt(J.ferme.balise.pos, '#ff7ac8', 8, true); }
    J.ennemis.forEach(e => pt(e.pos, e.titan || e.champion ? '#ff9a3a' : '#ff4b5c', (e.titan && !e.titanPetit) || e.champion ? 13 : e.type === 'costaud' ? 9 : 6, true));
    J.foreuses.forEach(o => { if (!o.mort) { const [x, y] = pos(o.pos); c.fillStyle = '#ff3fae'; c.beginPath(); c.moveTo(x, y - 13); c.lineTo(x + 11, y + 8); c.lineTo(x - 11, y + 8); c.fill(); c.stroke(); } });
    if (J.boss && !J.boss.mort) pt(J.boss.pos, '#ff3fae', 15);
    if (!P) J.planetes.forEach(o => pt(o.pos, o.def.sol, 11));
    if (J.arene) for (const r of J.arene.mode.reperes()) pt(r.pos, r.c, 10); if (J.arene) J.arene.l.forEach(f => { if (f.camp === J.arene.camp && !f.moi && !f.mort) pt(f.pos, COUL_CAMP.ami, 7, true); });
    if (!vol && !J.arene && n.etat !== 'loin') pt(n.pos, '#3fd0ff', 9);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -14); c.lineTo(10, 10); c.lineTo(0, 4); c.lineTo(-10, 10); c.fill();
  }
}
const _iq = new Quat();
