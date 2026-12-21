// mon-ecran-version: ac231cc4
/* QM27 (v88, lot 5) — le domaine du club : bâtiments sorciers (niveaux 1 à 5 et améliorations au choix aux niveaux 3 et 5),
   stade en quatre tribunes, Bazar (produits et prix), sponsor maillot et panneaux à négocier, supporters, emprunt à la Banque des Gobelins,
   salle des trophées et palmarès, petits événements. Sans affichage : expose window.QMB (bonus lus par le moteur) et complète window.QMC.
   Chargé après qm27-carriere.js. Sauvegarde v4. */
(function(root){
'use strict';
const D = root.QMD, EQ = D.EQ, QMC = root.QMC;
const Q = () => root.QM;
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const arrondi = (x, pas) => Math.round(x / pas) * pas;
const euros = x => QMC.euros(x);
const club = (M, id) => M.clubs[id] || (M.reserve && M.reserve[id]);   // v106 : club sorti du jeu (palmarès)
const rng = (M, ...cle) => Q().hasard(Q().melange(M.graine, ...cle));
const tic = M => M.tic || 0;
const estJoueur = (M, c) => !!(M.manager && c && M.manager.club === c.id);
const BAT = Object.fromEntries(D.BATIMENTS.map(b => [b[0], b]));
const AMEL = {}; for (const b of D.BATIMENTS) for (const n of [3, 5]) for (const a of b[n === 3 ? 5 : 6]) AMEL[a[0]] = {bat:b[0], niv:n, nom:a[1], effet:a[2]};
const cfg = k => EQ.inst[k] || EQ.bat[k];
const niv = (c, k) => QMC.niv(c, k);
const a = (c, x) => !!(c && c.amel && c.amel.includes(x) && (!AMEL[x] || niv(c, AMEL[x].bat) >= AMEL[x].niv));   // v113 : un bâtiment usé sous le niveau d'une amélioration la met en sommeil jusqu'à sa rénovation
const SEM = () => EQ.eco.semaines;

/* ---------- Bonus des bâtiments (lus par le moteur) ---------- */
function bonus(c, k){
  if (!c || !c.inst) return 0;
  const n = b => niv(c, b);
  switch (k){
    case 'blessure': return (n('infirmerie') - 1) * 0.06 + (a(c, 'spa') ? 0.1 : 0);
    case 'recup': return (n('residence') - 1) * 0.04 + (a(c, 'bains') ? 0.25 : 0) + (a(c, 'chambres') ? 0.15 : 0) + (a(c, 'spa') ? 0.1 : 0);
    case 'progression': return (n('aire') - 2) * 0.04;
    case 'progP': return a(c, 'anneaux') ? 0.1 : 0;
    case 'progG': return a(c, 'anneaux') ? 0.1 : 0;
    case 'progB': return a(c, 'cognards') ? 0.15 : 0;
    case 'progA': return a(c, 'vifs') ? 0.2 : 0;
    case 'progJeunes': return a(c, 'jeunes') ? 0.1 : 0;
    case 'progAcad': return a(c, 'terrain') ? 0.25 : 0;
    case 'meteo': return a(c, 'brumes') ? 0.5 : 0;
    case 'balai': return (n('hangar') - 2) * 0.5 + (a(c, 'prototype') ? 1 : 0);   // v165 : 0,5 par niveau (0,3)
    case 'balaiPrix': return a(c, 'etabli') ? 0.25 : 0;
    case 'usure': return a(c, 'vernis') ? 0.5 : 0;
    case 'cohesion': return (n('salle') - 2) * 0.5 + (a(c, 'tableau') ? 0.5 : 0);   // v165 : 0,5 par niveau (0,25)
    case 'estimation': return (n('voliere') - 2) * 2.5 + (a(c, 'correspondants') ? 3 : 0);   // v165 : 2,5 par niveau (1,5)
    case 'prixVendeur': return a(c, 'grandsducs') ? 0.08 : 0;
    case 'salaire': return (a(c, 'agent') ? 0.06 : 0) + (a(c, 'manoir') ? 0.03 : 0);   // v165 : 6 % et 3 % (10 % et 5 %)
    case 'domicile': return a(c, 'dragon') ? 0.02 : 0;
    case 'affluence': return a(c, 'ecran') ? 0.04 : 0;
    case 'billetterie': return a(c, 'lanternes') ? 0.1 : 0;
    case 'resto': return (a(c, 'chaudron') ? 0.15 : 0) + (a(c, 'hydromel') ? 0.15 : 0);
    case 'academiePlaces': return a(c, 'dortoirs') ? 2 : 0;
    case 'academieJeunes': return a(c, 'bourses') ? 1 : 0;
    default: return 0;
  }
}
/* durée d'une blessure : infirmerie, serre (blessures légères), guérisseur (graves), thermes */
function ajusterBlessure(c, jours){
  if (!c || !c.inst) return jours;
  let j = jours * (1 - bonus(c, 'blessure'));
  if (a(c, 'serre') && jours <= 10) j -= 3;
  if (a(c, 'guerisseur') && jours > 21) j *= 0.7;
  return Math.max(1, Math.round(j));
}
/* multiplicateur de progression d'un joueur à l'entraînement */
const multProgression = (c, j) => Math.max(0.5, 1 + bonus(c, 'progression') + bonus(c, 'prog' + j.poste) + (j.age <= 21 ? bonus(c, 'progJeunes') : 0));
/* balais du club en match : hangar et prototype */
function balaiDe(c){
  const b = D.BALAIS.find(x => x.id === c.balai) || D.BALAIS[0], p = bonus(c, 'balai');
  return p ? {...b, vit:b.vit + p, man:b.man + p, sta:b.sta + (a(c, 'prototype') ? 1 : 0)} : b;
}
/* rang d'un club dans sa ligue (1 = premier) */
const rang = (M, c) => { const C = Q().classement(M, c.ligue); return C.findIndex(x => x.id === c.id) + 1 || 99; };
/* bonus de match d'une équipe de club : avantage du terrain, carte du ciel, prophétie, météo, portraits */
function bonusMatch(M, c, adv){
  if (!c || !c.inst) return {};
  const o = {domBonus:bonus(c, 'domicile'), meteoRes:bonus(c, 'meteo')};
  if (a(c, 'astres') && adv && M.semaine > 2 && rang(M, adv) <= 4) o.forceBonus = 0.015;
  if (a(c, 'prophetie')) o.vifBonus = 0.03;
  if (a(c, 'portraits')) o.moralDom = 0.5;
  return o;
}
const bonusAffluence = (M, c) => bonus(c, 'affluence') + (c.dom ? (c.dom.supp - 60) / 500 : 0);

/* ---------- Mise en place (nouvelle partie, migration v4, nouveau club du joueur) ---------- */
function completerClub(M, c){
  const n = borne(1 + Math.floor((c.rep - 40) / 15), 1, 4);
  c.inst = c.inst || {};
  for (const k of Object.keys(EQ.bat)) if (c.inst[k] == null) c.inst[k] = k === 'trophees' || k === 'divination' ? Math.max(1, n - 1) : n;
  if (!c.amel) c.amel = [];
}
function assurer(M){
  if (!M.manager || !M.manager.club) return null;
  const c = club(M, M.manager.club); completerClub(M, c); const neuf = !c.dom;
  if (!c.dom){
    const r = rng(M, 'dom', c.id), q = Math.round(c.stade / 2000) * 2000;
    const lg = arrondi(q * 0.32, 500), ct = arrondi(q * 0.18, 500);
    c.dom = {supp:EQ.supporters.depart, sponsor:null, offresSponsor:[], panneaux:[], offresPanneaux:[], produits:{}, pret:null, potion:-99, cote:'N',
             trib:{N:lg, S:lg, E:ct, O:c.stade - 2 * lg - ct}, evenements:[]};
    for (const p of D.PRODUITS.slice(0, 4)) c.dom.produits[p[0]] = {actif:true, prix:'normal'};
    offresSponsor(M, c, r); offresPanneaux(M, c, r);
    /* le club a déjà un sponsor en cours : on prend l'offre la plus sûre jusqu'à la fin de saison */
    signerSponsor(M, 0, true);
    for (let i = 0; i < Math.min(placesPanneaux(c), c.dom.offresPanneaux.length) - 1; i++) signerPanneau(M, 0, true);
  }
  if (c.dom.equip === undefined){ c.dom.equip = null; offresEquip(M, c, rng(M, 'equip', c.id + M.saison));   // v207
    if (!neuf && (M.semaine || 0) > 0) Q().message(M, 'Nouveau : un équipementier pour le maillot', 'Les maillots de QM27 changent : 26 modèles avec une place pour le sponsor, manches longues ou courtes, et le sponsor, l\'équipementier et le blason brodés (fiche du club › Couleurs et stade). Signe aussi avec un **équipementier** : Griffon, Sylphe, Fil d\'Or, Runa ou Toison. Chacun paie à sa façon : prime d\'objectif, ventes du Bazar, prime à la signature ou contrat long (Domaine › Bureau du président › Partenaires).', 'pres'); }
  if (!c.dom.carte){ c.dom.carte = {}; for (const p of D.CARTE.slice(0, 4)) c.dom.carte[p[0]] = {actif:true, prix:'normal'}; }   // v133 : la carte de la buvette
  /* v163 : recettes des spécialités : celles du manager (il les emporte d'un club à l'autre) et celle de son club */
  if (!M.manager.plats){ M.manager.plats = {}; for (const S of M.calendrier || []) for (const m of S.matchs) if (m.res && m.ligue !== 'sixn' && (m.dom === c.id || m.ext === c.id)){ const o = m.dom === c.id ? m.ext : m.dom; if (D.PLATS_LOCAUX[o]) M.manager.plats[o] = M.saison; } }   // partie en cours : les adversaires déjà affrontés cette saison
  const mp = M.manager.plats; if (D.PLATS_LOCAUX[c.id]) mp[c.id] = mp[c.id] || 1; c.dom.plats = Object.assign(c.dom.plats || {}, mp);
  const t = c.dom.trib, tot = t.N + t.S + t.E + t.O;
  if (tot !== c.stade){ t[c.dom.cote] = Math.max(0, t[c.dom.cote] + c.stade - tot); }
  return c;
}

/* ---------- Partenaires : sponsor maillot et panneaux ---------- */
const totalSponsors = c => EQ.eco.sponsors + Math.pow(c.rep / 85, 2) * EQ.eco.sponsorsRep;
function offresSponsor(M, c, r){
  const base = totalSponsors(c) * EQ.partenaires.maillot, noms = D.SPONSORS.slice().sort(() => r() - 0.5);
  const v = (x, p) => arrondi(x, p);
  c.dom.offresSponsor = [
    {nom:noms[0], style:'Sécurité', fixe:v(base * (0.98 + r() * 0.06), 5000), victoire:0, objectif:0, ans:1 + Math.floor(r() * 3)},
    {nom:noms[1], style:'Équilibre', fixe:v(base * 0.75, 5000), victoire:v(base * 0.3 / 15, 500), objectif:v(base * 0.12, 5000), ans:1 + Math.floor(r() * 3)},
    {nom:noms[2], style:'Ambition', fixe:v(base * 0.5, 5000), victoire:v(base * 0.5 / 15, 500), objectif:v(base * 0.35, 5000), ans:1 + Math.floor(r() * 2)},
  ];
}
function signerSponsor(M, i, silence){
  const c = assurer(M), o = c.dom.offresSponsor[i]; if (!o) return {ok:false, msg:'Offre introuvable.'};
  if (c.dom.sponsor && c.dom.sponsor.fin >= M.saison && !silence) return {ok:false, msg:'Le contrat actuel court encore.'};
  c.dom.sponsor = {...o, debut:M.saison, fin:M.saison + o.ans - 1}; c.dom.offresSponsor = [];
  return {ok:true, msg:`${o.nom} sur le maillot jusqu'en ${M.saison + o.ans}`};
}
/* v207 : équipementier du maillot (un contrat, 1 à 4 saisons) : profils de D.EQUIPEMENTIERS */
function offresEquip(M, c, r){
  const base = totalSponsors(c) * EQ.partenaires.equip, v = x => arrondi(x, 1000), n = 1 + Math.floor(r() * 2);
  const P = {griffon:() => ({fixe:v(base * 1.1), prime:v(base * 0.6), ans:3}), sylphe:() => ({fixe:v(base * 0.85), merch:0.06, ans:2 + Math.floor(r() * 2)}),
    fildor:() => ({fixe:v(base * 0.55), merch:0.15, ans:3 + Math.floor(r() * 2)}), runa:() => ({fixe:v(base * 0.55), signature:v(base * 0.9), ans:n}),
    toison:() => ({fixe:v(base * 0.95), ans:4})};
  const ok = D.EQUIPEMENTIERS.filter(([id]) => (id !== 'griffon' || c.rep >= 70) && (id !== 'toison' || c.rep < 80)).sort(() => r() - 0.5).slice(0, 3);
  c.dom.offresEquip = ok.map(([id, nom, style]) => ({id, nom, style, fixe:0, prime:0, merch:0, signature:0, ...P[id]()}));
}
function signerEquip(M, i){
  const c = assurer(M), o = (c.dom.offresEquip || [])[i]; if (!o) return {ok:false, msg:'Offre introuvable.'};
  if (c.dom.equip && c.dom.equip.fin >= M.saison) return {ok:false, msg:'Le contrat actuel court encore.'};
  c.dom.equip = {...o, debut:M.saison, fin:M.saison + o.ans - 1}; c.dom.offresEquip = [];
  if (o.signature) QMC.compter(c, 'rec', 'equipementier', o.signature);
  return {ok:true, msg:`${o.nom} habille le club jusqu'en ${M.saison + o.ans}${o.signature ? ' · prime de ' + euros(o.signature) : ''}`};
}
const placesPanneaux = c => EQ.partenaires.panneauxBase + 2 * niv(c, 'tribunes');
function offresPanneaux(M, c, r){
  const n = placesPanneaux(c) + 3, prix = totalSponsors(c) * EQ.partenaires.panneaux / placesPanneaux(c), pris = new Set([...(c.dom.panneaux || []).map(p => p.nom), c.dom.sponsor && c.dom.sponsor.nom]);
  const noms = D.SPONSORS.filter(x => !pris.has(x)).sort(() => r() - 0.5);
  c.dom.offresPanneaux = noms.slice(0, n).map(nom => ({nom, montant:arrondi(prix * (0.7 + r() * 0.6), 1000), ans:1 + Math.floor(r() * 2)})).sort((x, y) => y.montant - x.montant);
}
function signerPanneau(M, i){
  const c = assurer(M), o = c.dom.offresPanneaux[i]; if (!o) return {ok:false, msg:'Offre introuvable.'};
  if (c.dom.panneaux.length >= placesPanneaux(c)) return {ok:false, msg:'Plus de place autour du terrain : améliore le stade.'};
  c.dom.panneaux.push({...o, fin:M.saison + o.ans - 1}); c.dom.offresPanneaux.splice(i, 1);
  return {ok:true, msg:`Panneau vendu à ${o.nom}`};
}
function retirerPanneau(M, i){ const c = assurer(M), p = c.dom.panneaux[i]; if (!p) return {ok:false}; c.dom.panneaux.splice(i, 1); return {ok:true, msg:`Panneau de ${p.nom} retiré`}; }

/* ---------- Bazar : produits et prix ---------- */
const PRIX = {bas:{p:0.8, v:1.15, supp:0.06}, normal:{p:1, v:1, supp:0}, haut:{p:1.3, v:0.85, supp:-0.1}};
const produitsDispo = c => D.PRODUITS.filter(p => !p[4] || a(c, p[4]));
const placesRayon = c => Math.max(4, 2 + niv(c, 'boutique'));   // v165 : 4 au moins (les 4 produits de départ)
const ATTRAIT_REF = 3.9;   // les 4 produits de départ
function recetteProduit(c, p, st){ const base = Math.pow(c.rep / 85, 2.5) * EQ.eco.merch / SEM() * QMC.multInst(c, 'boutique') * (a(c, 'hibou') ? 1.2 : 1);
  const x = PRIX[st.prix] || PRIX.normal; return base * p[2] / ATTRAIT_REF * x.p * x.v; }
function recettesBazar(c){
  const act = produitsDispo(c).filter(p => c.dom.produits[p[0]] && c.dom.produits[p[0]].actif).slice(0, placesRayon(c));
  const brut = act.reduce((s, p) => s + recetteProduit(c, p, c.dom.produits[p[0]]), 0), att = act.reduce((s, p) => s + p[2], 0);
  const eq = c.dom.equip && c.dom.equip.merch ? 1 + c.dom.equip.merch : 1;   // v207 : Sylphe et Fil d'Or font vendre plus
  return att ? eq * brut * Math.pow(att / ATTRAIT_REF, 0.75) / (att / ATTRAIT_REF) : 0;   // rendements décroissants
}
function reglerProduit(M, id, champ, v){
  const c = assurer(M), p = D.PRODUITS.find(x => x[0] === id); if (!p || (p[4] && !a(c, p[4]))) return {ok:false, msg:'Produit indisponible.'};
  const st = c.dom.produits[id] = c.dom.produits[id] || {actif:false, prix:'normal'};
  if (champ === 'actif'){
    if (v && !st.actif && Object.entries(c.dom.produits).filter(([k, s]) => s.actif && produitsDispo(c).some(q => q[0] === k)).length >= placesRayon(c)) return {ok:false, msg:`Rayons pleins : ${placesRayon(c)} produits au niveau ${niv(c, 'boutique')} du Bazar.`};
    st.actif = !!v;
  } else if (champ === 'prix' && PRIX[v]) st.prix = v;
  return {ok:true};
}

/* ---------- Banque des Gobelins ---------- */
const plafondPret = c => arrondi(QMC.revenusSaison(c) * EQ.banque.maxRevenus, 50000);
const tauxPret = c => Math.round(borne(EQ.banque.tauxMin + (70 - c.rep) / 600 + (c.budget < 0 ? 0.02 : 0), EQ.banque.tauxMin, EQ.banque.tauxMax) * 1000) / 1000;
function emprunter(M, montant, saisons){
  const c = assurer(M); if (c.dom.pret) return {ok:false, msg:'Un emprunt est déjà en cours.'};
  montant = arrondi(montant, 50000); saisons = borne(Math.round(saisons), 1, 3);
  if (montant <= 0 || montant > plafondPret(c)) return {ok:false, msg:`La banque prête au plus ${euros(plafondPret(c))}.`};
  const t = tauxPret(c), du = Math.round(montant * (1 + t * saisons)), sem = saisons * SEM();
  c.dom.pret = {capital:montant, taux:t, du, reste:du, hebdo:Math.ceil(du / sem), fin:tic(M) + sem};
  QMC.compter(c, 'rec', 'emprunt', montant);
  return {ok:true, msg:`${euros(montant)} empruntés à ${(t * 100).toFixed(1).replace('.', ',')} % par an`};
}
function rembourser(M){
  const c = assurer(M), p = c.dom.pret; if (!p) return {ok:false, msg:'Aucun emprunt.'};
  const solde = Math.round(p.reste * (1 + EQ.banque.frais) - (p.du - p.capital) * (p.reste / p.du));   // les intérêts restants ne sont pas dus, petits frais
  if (solde > c.budget) return {ok:false, msg:`Pas assez d'argent : ${euros(solde)} nécessaires.`};
  QMC.compter(c, 'dep', 'pret', solde); c.dom.pret = null;
  return {ok:true, msg:'Emprunt remboursé'};
}

/* ---------- Palmarès et salle des trophées ---------- */
const anciensCache = {};
function palmaresAncien(M){
  const k = M.graine + ':' + (M.continent || 'eu') + ':' + (M.histo[0] ? M.histo[0].saison : M.saison); if (anciensCache[k]) return anciensCache[k];
  const debut = M.histo[0] ? +M.histo[0].saison.slice(0, 4) : M.saison, L = [];
  for (const lg of Object.values(M.ligues)){
    const cl = Object.values(M.clubs).filter(c => c.ligue === lg.id);
    for (let an = debut - 20; an < debut; an++){ const r = rng(M, 'palmares', lg.id, an); L.push({saison:`${an}-${String(an + 1).slice(2)}`, ligue:lg.id, club:r.pondere(cl.map(c => [c.id, Math.pow(c.rep, 3)]))}); }
  }
  return anciensCache[k] = L;
}
function titres(M, c){
  const L = palmaresAncien(M).filter(x => x.club === c.id).map(x => ({saison:x.saison, titre:`Champion · ${Q().ligueDe(M, x.ligue).court}`, ancien:true, cle:x.ligue}));
  for (const h of M.histo) for (const [lg, id] of Object.entries(h.champions || {})) if (id === c.id) L.push({saison:h.saison, titre:`Champion · ${Q().ligueDe(M, lg).court}`, ancien:false, cle:lg});
  for (const h of M.europeHist || []) if (h.v === c.id) L.push({saison:`${h.saison}-${String(h.saison + 1).slice(2)}`, titre:root.QME ? root.QME.NOM : 'Coupe', ancien:false, cle:root.QMW && root.QMW.continentDeClub ? root.QMW.continentDeClub(c.id) : 'eu'});   // v111 ; v198 : 'am', 'af' ou 'ao' hors d'Europe
  for (const h of M.mondialHist || []) if (h.v === c.id) L.push({saison:`${h.saison}-${String(h.saison + 1).slice(2)}`, titre:'Mondial des clubs', ancien:false, cle:'mc'});   // v195
  if (M.monde) for (const h of M.monde.hist){ const s = `${h.s}-${String(h.s + 1).slice(2)}`; for (const [lg, id] of Object.entries(h.c)) if (id === c.id && !L.some(x => x.saison === s && x.cle === lg)) L.push({saison:s, titre:`Champion · ${Q().ligueDe(M, lg).court}`, ancien:false, cle:lg}); }   // v194 : titres gagnés quand on entraînait ailleurs
  return L.sort((x, y) => x.saison < y.saison ? 1 : -1);
}
/* v173 : un trophée par ligne (même compétition), ses saisons à côté : la plus prestigieuse d'abord, puis le titre le plus récent */
const rangCoupe = k => k === 'mc' ? 2 : ['eu', 'am', 'af', 'ao'].includes(k) ? 1 : 0;   // v198 : Mondial des clubs, puis coupe continentale, puis championnats
function titresGroupes(M, c){
  const g = new Map();
  for (const x of titres(M, c)){ const k = x.cle + '|' + x.titre; if (!g.has(k)) g.set(k, {cle:x.cle, titre:x.titre, saisons:[], anciens:0}); const y = g.get(k); y.saisons.push(x.saison); if (x.ancien) y.anciens++; }
  return [...g.values()].map(y => ({...y, ancien:y.anciens === y.saisons.length})).sort((a, b) => rangCoupe(b.cle) - rangCoupe(a.cle) || b.saisons.length - a.saisons.length || (a.saisons[0] < b.saisons[0] ? 1 : -1));
}
const visites = (M, c) => { const V = EQ.visites; return niv(c, 'trophees') * (V.base + V.titre * titres(M, c).length) * (a(c, 'fantome') ? V.fantome : 1) * (a(c, 'musee') ? V.musee : 1); };   // v165

/* ---------- Travaux et améliorations ---------- */
function coutBat(c, type){ return type === 'stade' ? EQ.stade.tranche * EQ.stade.coutPlace : QMC.coutNiveau(c, type); }
function lancer(M, type, cote){
  const c = assurer(M);
  if (type === 'stade' && cote && c.dom.trib[cote] != null) c.dom.cote = cote;
  return QMC.lancerTravaux(M, type);
}
function amelEnAttente(c, bat){
  const b = BAT[bat]; if (!b) return null;
  for (const n of [3, 5]) if (niv(c, bat) >= n && !(b[n === 3 ? 5 : 6]).some(x => a(c, x[0])) && !chantierAmel(c, bat, n)) return n;
  return null;
}
/* v166 : changer d'amélioration : 25 % du prix du niveau, 2 semaines de travaux pendant lesquelles l'ancienne est déjà retirée */
const chantierAmel = (c, bat, n) => ((c.dom && c.dom.chantiers) || []).find(x => AMEL[x.cle] && AMEL[x.cle].bat === bat && AMEL[x.cle].niv === n) || null;
const coutChangement = (c, cle) => { const x = AMEL[cle], v = cfg(x.bat); return arrondi(v.base * (x.niv - 1) * QMC.facteurTaille(c, x.bat) * EQ.changerAmel.part, 5000); };
function changerAmel(M, cle){
  const c = assurer(M), x = AMEL[cle]; if (!x) return {ok:false, msg:'Amélioration inconnue.'};
  const L = BAT[x.bat][x.niv === 3 ? 5 : 6], ancien = L.find(y => y[0] !== cle && c.amel.includes(y[0]));
  if (!ancien || niv(c, x.bat) < x.niv) return {ok:false, msg:'Rien à changer ici.'};
  if (chantierAmel(c, x.bat, x.niv)) return {ok:false, msg:'Des travaux sont déjà en cours pour ce choix.'};
  const cout = coutChangement(c, cle); if (cout > c.budget) return {ok:false, msg:`Pas assez d'argent : ${euros(cout)} nécessaires.`};
  QMC.compter(c, 'dep', 'travaux', cout);
  c.amel = c.amel.filter(y => y !== ancien[0]);
  (c.dom.chantiers = c.dom.chantiers || []).push({cle, fin:tic(M) + EQ.changerAmel.semaines});
  return {ok:true, msg:`${ancien[1]} démonté : ${x.nom} prêt dans ${EQ.changerAmel.semaines} semaines`};
}
function chantiersSemaine(M, c){
  const L = (c.dom && c.dom.chantiers) || []; if (!L.length) return;
  for (const t of L.filter(t => t.fin <= tic(M))){ if (!c.amel.includes(t.cle)) c.amel.push(t.cle); Q().message(M, 'Travaux terminés', `${AMEL[t.cle].nom} : c'est installé.`, 'staff'); }
  c.dom.chantiers = L.filter(t => t.fin > tic(M));
}
function choisirAmel(M, cle){
  const c = assurer(M), x = AMEL[cle]; if (!x) return {ok:false, msg:'Amélioration inconnue.'};
  if (amelEnAttente(c, x.bat) !== x.niv) return {ok:false, msg:'Ce choix n\'est pas disponible.'};
  c.amel.push(cle);
  if (cle === 'dortoirs' || cle === 'bourses') {}   // effets lus par le centre de formation
  return {ok:true, msg:`${x.nom} : c'est fait`};
}
function potion(M, jid){
  const c = assurer(M), j = M.joueurs[jid];
  if (!a(c, 'apothicaire')) return {ok:false, msg:'Il faut l\'apothicaire attitré (infirmerie niveau 5).'};
  if (tic(M) - c.dom.potion < 4) return {ok:false, msg:`Prochaine potion dans ${4 - (tic(M) - c.dom.potion)} semaine(s).`};
  if (!j || j.club !== c.id) return {ok:false, msg:'Joueur introuvable.'};
  j.forme = Math.min(10, Math.round((j.forme + 2) * 10) / 10); c.dom.potion = tic(M);
  return {ok:true, msg:`Potion de forme pour ${j.p} ${j.n} : forme ${j.forme}`};
}

/* ---------- La semaine du domaine ---------- */
function finances(M, c, S, m, aff){
  const n = SEM();
  /* tous les clubs : visites de la salle des trophées */
  QMC.compter(c, 'rec', 'visites', visites(M, c) * (estJoueur(M, c) ? 1 : 0.8));
  if (!estJoueur(M, c) || !c.dom) return;
  const d = c.dom, dom = m && m.ligue !== 'sixn' && m.dom === c.id, gagne = m && m.res && (m.dom === c.id ? m.res.score[0] > m.res.score[1] : m.res.score[1] > m.res.score[0]);
  /* sponsor maillot et panneaux */
  if (d.sponsor){ QMC.compter(c, 'rec', 'sponsors', d.sponsor.fixe / n); if (gagne && m.ligue !== 'sixn' && d.sponsor.victoire) QMC.compter(c, 'rec', 'sponsors', d.sponsor.victoire); }
  for (const p of d.panneaux) QMC.compter(c, 'rec', 'panneaux', p.montant / n);
  if (a(c, 'fabricant')) QMC.compter(c, 'rec', 'sponsors', 80000 / n);
  if (d.equip && d.equip.fin >= M.saison) QMC.compter(c, 'rec', 'equipementier', d.equip.fixe / n);   // v207
  /* Bazar */
  QMC.compter(c, 'rec', 'merch', recettesBazar(c));
  /* loges, banquets, taverne ouverte */
  if (dom && a(c, 'loges')) QMC.compter(c, 'rec', 'vip', c.rep * 450);
  if (dom && gagne && a(c, 'banquets')) QMC.compter(c, 'rec', 'vip', c.rep * 300);
  if (!dom && a(c, 'ouverte')) QMC.compter(c, 'rec', 'restauration', c.stade * 0.12 * (EQ.eco.repasBase + c.rep / 60) * QMC.multInst(c, 'buvettes') * multCarte(c));
  /* emprunt */
  if (d.pret){ const x = Math.min(d.pret.hebdo, d.pret.reste); QMC.compter(c, 'dep', 'pret', x); d.pret.reste -= x;
    if (d.pret.reste <= 0){ d.pret = null; Q().message(M, 'Emprunt remboursé', 'La Banque des Gobelins a reçu la dernière échéance. Le club ne lui doit plus rien.', 'pres'); } }
}
function supportersSemaine(M, c, S){
  const d = c.dom, m = S.matchs.find(x => x.res && (x.dom === c.id || x.ext === c.id) && x.ligue !== 'sixn');
  let v = (EQ.supporters.equilibre - d.supp) * 0.04;
  if (m){ const k = m.dom === c.id ? 0 : 1, g = Math.sign(m.res.score[k] - m.res.score[1 - k]), adv = club(M, k ? m.dom : m.ext);
    const kr = root.QMP && root.QMP.rivalite ? 1 + root.QMP.rivalite(M, c.id, adv.id).i / 100 : 1;   // v202 : gagner ou perdre contre un rival pèse jusqu'à deux fois plus
    v += kr * (g > 0 ? 2.5 + (adv.rep - c.rep) / 25 : g < 0 ? -2.5 + (adv.rep - c.rep) / 30 : 0);
    if (m.res.vif === k) v += 0.5; }
  const ref = Math.round(6 + c.rep / 10); v -= Math.max(0, c.prix / ref - 1) * 3; v += Math.max(0, 1 - c.prix / ref) * 1.5;
  for (const [id, st] of Object.entries(d.produits)) if (st.actif && D.PRODUITS.some(p => p[0] === id)) v += PRIX[st.prix].supp;
  if (d.carte){ const act = carteActive(c); for (const p of act) v += PRIX[d.carte[p[0]].prix].supp; if (!act.length) v -= 0.3; }   // v133 : la buvette
  if (a(c, 'hydromel')) v += 0.2;
  v += EQ.stade.supporters * (niv(c, 'tribunes') - 2);   // v165 : des tribunes couvertes, des supporters mieux installés
  if (a(c, 'legendes') && M.semaine % 4 === 0) v += 1;
  const avant = d.supp; d.supp = Math.round(borne(d.supp + v, 0, 100) * 10) / 10;
  M.manager.confiance = Math.round(borne(M.manager.confiance + (d.supp - 50) / 250, 0, 100) * 10) / 10;
  if (avant >= 30 && d.supp < 30) Q().message(M, 'Les supporters grondent', 'Les tribunes sifflent et le forum du club s\'enflamme : résultats, prix des places, boutique… Il faut leur redonner envie.', 'pres');
  if (avant < 80 && d.supp >= 80) Q().message(M, 'Ferveur dans les tribunes', 'Les supporters sont aux anges : chants, écharpes, guichets fermés. Le président apprécie.', 'pres');
}
function evenement(M, c, r){
  if (r() >= EQ.evenements) return;
  const e = D.EVENEMENTS[Math.floor(r() * D.EVENEMENTS.length)];
  QMC.compter(c, e[2] >= 0 ? 'rec' : 'dep', e[2] >= 0 ? 'divers' : 'travaux', Math.abs(e[2]));
  Q().message(M, e[0], `${e[1]} ${e[2] >= 0 ? '+' : '−'}${euros(Math.abs(e[2]))}.`, 'club');
}
function semaine(M, S){
  const c = assurer(M); if (!c) return;
  const r = rng(M, 'domaine', tic(M));
  const m = S.matchs.find(x => x.res && x.ligue !== 'sixn' && (x.dom === c.id || x.ext === c.id));
  if (m){ const k = m.dom === c.id ? 0 : 1, g = Math.sign(m.res.score[k] - m.res.score[1 - k]);
    if (a(c, 'pensine')) c.cohesion = Math.min(100, (c.cohesion || 70) + 1);
    if (g < 0 && a(c, 'cheminee')) for (const id of c.effectif){ const j = M.joueurs[id]; if (j) j.moral = Math.min(100, j.moral + 4); } }
  if (a(c, 'jardin')) for (const id of c.effectif){ const j = M.joueurs[id]; if (j) j.moral = Math.round(j.moral + (65 - j.moral) * 0.1); }
  supportersSemaine(M, c, S);
  chantiersSemaine(M, c);   // v166
  evenement(M, c, r);
  /* améliorations à choisir */
  for (const b of D.BATIMENTS){ const n = amelEnAttente(c, b[0]); const cle = b[0] + n;
    if (n && !(c.dom.prevenu || []).includes(cle)){ (c.dom.prevenu = c.dom.prevenu || []).push(cle); Q().message(M, `${b[1]} : une amélioration à choisir`, `Le niveau ${n} est atteint. Ouvre le bâtiment dans le Domaine pour choisir entre ${(b[n === 3 ? 5 : 6]).map(x => x[1]).join(' et ')}.`, 'club'); } }
}
function avantSaison(M){
  const c = assurer(M); if (!c) return;
  const r = rng(M, 'partenaires', M.saison), d = c.dom, h = M.histo[M.histo.length - 1];
  /* prime d'objectif du sponsor, contrats qui se terminent */
  if (d.sponsor && h && h.manager && h.manager.club === c.id && h.manager.pos <= h.manager.objectif && d.sponsor.objectif){
    QMC.compter(c, 'rec', 'sponsors', d.sponsor.objectif); Q().message(M, 'Prime du sponsor', `${d.sponsor.nom} verse ${euros(d.sponsor.objectif)} : l'objectif de la saison est atteint.`, 'pres'); }
  if (a(c, 'archives') && h && Object.values(h.champions || {}).includes(c.id)){ c.rep = Math.min(99, c.rep + 1); d.supp = Math.min(100, d.supp + 5); }
  if (d.sponsor && d.sponsor.fin < M.saison + 1){ Q().message(M, 'Fin du contrat de sponsor', `Le contrat avec ${d.sponsor.nom} se termine. Trois marques proposent de prendre sa place (Domaine › Bureau du président › Partenaires).`, 'pres'); d.sponsor = null; }
  if (d.equip && d.equip.prime && h && h.manager && h.manager.club === c.id && h.manager.pos <= h.manager.objectif){
    QMC.compter(c, 'rec', 'equipementier', d.equip.prime); Q().message(M, 'Prime de l\'équipementier', `${d.equip.nom} verse ${euros(d.equip.prime)} : l'objectif de la saison est atteint.`, 'pres'); }
  if (d.equip && d.equip.fin < M.saison + 1){ Q().message(M, 'Fin du contrat d\'équipementier', `Le contrat avec ${d.equip.nom} se termine. D'autres marques proposent d'habiller le club (Domaine › Bureau du président › Partenaires).`, 'pres'); d.equip = null; }
  if (!d.equip) offresEquip(M, c, r);
  d.panneaux = d.panneaux.filter(p => p.fin >= M.saison + 1);
  if (!d.sponsor) offresSponsor(M, c, r);
  offresPanneaux(M, c, r);
}
function apresSaison(M){
  const c = assurer(M); if (!c) return;
  if (!c.dom.equip && (c.dom.offresEquip || []).length) Q().message(M, 'Un équipementier à choisir', 'Personne ne fabrique encore les maillots de la saison qui commence. Des marques attendent ta signature (Domaine › Bureau du président › Partenaires).', 'pres');   // v207
  if (!c.dom.sponsor && c.dom.offresSponsor.length) Q().message(M, 'Un sponsor à choisir', 'Le maillot n\'a pas de sponsor pour la saison qui commence. Trois offres attendent (Domaine › Bureau du président › Partenaires).', 'pres');
}

/* ---------- v133 : la buvette du stade, sa carte et ses prix (même règle de prix que le Bazar) ---------- */
/* v163 : tous les articles possibles : les classiques, puis une spécialité par club ([clé, nom, attrait, prix, condition, emoji, club]) */
const PRODUITS_BUV = [...D.CARTE, ...Object.entries(D.PLATS_LOCAUX).map(([id, nom]) => ['l_' + id, nom, 1.15, 2.6, 'club:' + id, '🍽️', id])];
const dispoProduit = (c, p) => !p[4] || (p[4].startsWith('niv') ? niv(c, 'buvettes') >= +p[4].slice(3) : p[4].startsWith('club:') ? !!(c && c.dom && c.dom.plats && c.dom.plats[p[6]]) : a(c, p[4]));
const carteDispo = c => PRODUITS_BUV.filter(p => dispoProduit(c, p));
/* v208 : spécialité lointaine = plat d'un club d'un autre continent que le tien (Mondial des clubs, carrière à l'étranger) : plus rare,
   cinq étoiles d'attrait (1,6 contre 1,15) et vendue plus cher */
const contClub = id => root.QMW && root.QMW.continentDeClub ? root.QMW.continentDeClub(id) : 'eu';
const lointain = (c, p) => !!(p && p[6] && c && contClub(p[6]) !== contClub(c.id));
const attraitProduit = (c, p) => lointain(c, p) ? 1.6 : p[2];
const prixProduit = (c, p) => lointain(c, p) ? 3.4 : p[3];
/* le jour où un club vient jouer chez nous, sa spécialité à la carte fait +10 % de restauration (ses supporters en achètent) */
const bonusVisiteur = (c, visiteur) => carteActive(c).some(p => p[0] === 'l_' + visiteur) ? 1.1 : 1;
/* v193 : les spécialités des clubs de cette partie (cinq villes ont changé dans les nouvelles parties) */
const platsDuJeu = M => Object.keys(D.PLATS_LOCAUX).filter(id => M.clubs[id]);
/* le manager goûte la spécialité de chaque club qu'il affronte (ou qu'il entraîne) */
function goutePlat(M, m){
  const mg = M.manager; if (!mg || !mg.club || !m || m.ligue === 'sixn') return;
  const autre = m.dom === mg.club ? m.ext : m.ext === mg.club ? m.dom : null, nom = autre && D.PLATS_LOCAUX[autre]; if (!nom) return;
  const mp = mg.plats = mg.plats || {}; if (mp[autre]) return;
  mp[autre] = M.saison; const c = M.clubs[mg.club]; if (c && c.dom) (c.dom.plats = c.dom.plats || {})[autre] = M.saison;
  const n = platsDuJeu(M).filter(id => mp[id]).length;
  const loin = c && contClub(autre) !== contClub(c.id);   // v208
  Q().message(M, `${loin ? 'Spécialité lointaine' : 'Nouvelle recette'} : ${nom}`, `Ton intendant a rapporté la recette de ${M.clubs[autre] ? M.clubs[autre].nom : (D.CLUBS.find(x => x[0] === autre) || [])[1] || autre}.${loin ? ' Venue d\'un autre continent, elle est rare : cinq étoiles à la buvette, et elle se vend plus cher.' : ''} Tu peux la mettre à la carte de la buvette (Stade › La buvette) ; servie le jour où ce club vient jouer chez toi, elle rapporte 10 % de plus. Carnet de recettes : ${n} sur ${platsDuJeu(M).length}.`, 'club');
}
const placesCarte = c => 3 + niv(c, 'buvettes');   // 4 au niveau 1 : la carte de départ y tient toujours
const ATTRAIT_CARTE = D.CARTE.slice(0, 4).reduce((s, p) => s + p[2], 0);
const carteActive = c => c && c.dom && c.dom.carte ? carteDispo(c).filter(p => c.dom.carte[p[0]] && c.dom.carte[p[0]].actif).slice(0, placesCarte(c)) : [];
/* multiplicateur des recettes de restauration : 1 avec la carte de départ au prix normal, 0 sans rien à la carte ;
   prix bas ou haut comme au Bazar, rendements décroissants quand la carte s'allonge ; 1 pour les clubs de l'ordinateur */
function multCarte(c){
  if (!c || !c.dom || !c.dom.carte) return 1;
  const act = carteActive(c), att = act.reduce((s, p) => s + attraitProduit(c, p), 0); if (!att) return 0;
  const brut = act.reduce((s, p) => { const x = PRIX[c.dom.carte[p[0]].prix] || PRIX.normal; return s + attraitProduit(c, p) * x.p * x.v; }, 0);
  return brut / att * Math.pow(att / ATTRAIT_CARTE, 0.6);
}
/* part d'un article dans les recettes (pour l'écran) */
function partCarte(c, id){
  const act = carteActive(c), p = act.find(x => x[0] === id); if (!p) return 0;
  const w = q => { const x = PRIX[c.dom.carte[q[0]].prix] || PRIX.normal; return attraitProduit(c, q) * x.p * x.v; };
  const tot = act.reduce((s, q) => s + w(q), 0); return tot ? w(p) / tot : 0;
}
/* recettes de la buvette pour un match à domicile devant aff spectateurs */
const recettesBuvette = (c, aff) => aff * (EQ.eco.repasBase + c.rep / 60) * QMC.multInst(c, 'buvettes') * (1 + bonus(c, 'resto')) * multCarte(c);
function reglerCarte(M, id, champ, v){
  const c = assurer(M), p = PRODUITS_BUV.find(x => x[0] === id); if (!p || !dispoProduit(c, p)) return {ok:false, msg:'Pas encore à la carte.'};
  const st = c.dom.carte[id] = c.dom.carte[id] || {actif:false, prix:'normal'};
  if (champ === 'actif'){
    if (v && !st.actif && Object.entries(c.dom.carte).filter(([k, s]) => s.actif && carteDispo(c).some(q => q[0] === k)).length >= placesCarte(c)) return {ok:false, msg:`Carte pleine : ${placesCarte(c)} articles au niveau ${niv(c, 'buvettes')} de la Taverne.`};
    st.actif = !!v;
  } else if (champ === 'prix' && PRIX[v]) st.prix = v;
  return {ok:true};
}

/* ---------- Branchements ---------- */
const base = {nouveauClub:QMC.nouveauClub, initMonde:QMC.initMonde, semaine:QMC.semaine, avantSaison:QMC.avantSaison, apresSaison:QMC.apresSaison, migrer:QMC.migrer, apresChoixClub:QMC.apresChoixClub};
function completer4(M, v){
  for (const c of Object.values(M.clubs)) completerClub(M, c);
  assurer(M);
  if (M.manager && v < 4) Q().message(M, 'Nouveautés de QM27 : le domaine du club', 'Club › Domaine : un plan du domaine avec douze bâtiments à améliorer (infirmerie, aire d\'envol, volière, salle des trophées…), chacun avec deux améliorations à choisir aux niveaux 3 et 5. Le stade se construit tribune par tribune ; le Bazar vend les produits de ton choix au prix que tu fixes ; sponsor maillot et panneaux se négocient ; les supporters ont leur humeur ; la Banque des Gobelins prête de l\'argent.', 'club');
}
Object.assign(QMC, {
  initMonde(M, r){ base.initMonde(M, r); for (const c of Object.values(M.clubs)) completerClub(M, c); },
  nouveauClub(M, r, c){ base.nouveauClub(M, r, c); completerClub(M, c); },
  semaine(M, S){ base.semaine(M, S); semaine(M, S); },
  avantSaison(M, r){ base.avantSaison(M, r); avantSaison(M); },
  apresSaison(M, r){ base.apresSaison(M, r); apresSaison(M); },
  migrer(M){ const v = M.v || 1; base.migrer(M); completer4(M, v); M.v = Q().VERSION; },
  apresChoixClub(M, clubId){ if (base.apresChoixClub) base.apresChoixClub(M, clubId); assurer(M); },
});
root.QMB = {bonus, ajusterBlessure, multProgression, balaiDe, bonusMatch, bonusAffluence, finances, assurer, coutBat, lancer, amelEnAttente, choisirAmel, changerAmel, chantierAmel, coutChangement, potion,
  signerSponsor, signerEquip, offresEquip, signerPanneau, retirerPanneau, placesPanneaux, reglerProduit, produitsDispo, placesRayon, recettesBazar, recetteProduit, PRIX,
  platsDuJeu, carteDispo, lointain, attraitProduit, prixProduit, placesCarte, carteActive, multCarte, PRODUITS_BUV, dispoProduit, bonusVisiteur, goutePlat, partCarte, recettesBuvette, reglerCarte,
  emprunter, rembourser, plafondPret, tauxPret, titres, titresGroupes, visites, rang, BAT, AMEL, a};
})(typeof window !== 'undefined' ? window : globalThis);
