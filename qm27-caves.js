// mon-ecran-version: 4140e2a4
/* QM27 (v187) — les Caves : la bourse du manager, le bookmaker, l'œil du ministère (jauge de soupçon), les potions et les sortilèges.
   Sans affichage : window.QMK. Chargé après qm27-nations.js (enrobe QMC.semaine, QMC.avantSaison, QMB.bonusMatch et QM.meteoPrevue).
   Principe : tout se paie avec la bourse personnelle du manager (une part de son salaire tombe chaque mois), jamais avec le budget du club :
   l'économie des clubs n'en dépend pas. Ce qui est interdit (bookmaker, pots-de-vin, potions dopantes, maléfice, espionnage) reste
   derrière le réglage « Paris et pots-de-vin » de la partie ; les gadgets légaux sont toujours là.
   Données : M.caves = {bourse, ops, soupcon, tickets, effets, achats, stats}. Le casier reste dans M.vest.casier (qm27-vestiaire.js). */
(function(root){
'use strict';
const D = root.QMD, EQ = D.EQ, QMC = root.QMC;
const Q = () => root.QM, H = () => root.QMH;
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const arrondi = (x, pas) => Math.round(x / pas) * pas;
const euros = x => QMC.euros(x);
const tic = M => M.tic || 0;
const rng = (M, ...cle) => Q().hasard(Q().melange(M.graine, 'caves', ...cle));
const monId = M => M.manager && M.manager.club || null;
const club = (M, id) => M.clubs[id] || (M.reserve && M.reserve[id]);
const vest = M => (H() ? H().etat(M) : (M.vest || {casier:0, triche:false}));
const triche = M => !!vest(M).triche;

/* ---------- Réglages ---------- */
const K = {
  /* modèle de cotes (recalé par outils/dev/qm27-caves-essai.mjs) : P(nul) constante, P(domicile | pas nul) = logistique(dom + b × écart de note) */
  pNul:0.045, dom:0.20, b:0.80, beta:0.0,
  sigmaSaison:0.6,   // incertitude sur la force d'une équipe d'ici la fin de saison (paris de saison)
  marge:0.90, margeSaison:0.72, coteMin:1.03, coteMax:60,
  miseMin:500, miseMax:50000, miseMaxMoi:20000, legsMax:5,
  /* jauge de soupçon (0 à 100) */
  soupcon:{autre:2, moi:10, contre:60, pot:50, baisse:5, seuil:35, kEnq:0.004, apres:20},
  salaire:{base:5000, parRep:250, pas:500},
  champJournee:15,   // on peut parier sur le champion jusqu'à cette journée
};

const OBJETS = {
  humeur:{t:'potion', nom:'Philtre de bonne humeur', prix:2500, d:'Un joueur au choix : moral +12.', joueur:'tous', freq:1},
  teinture:{t:'potion', nom:'Teinture aux couleurs du club', prix:4000, d:'Ton match à domicile de la semaine : tribunes aux couleurs du club, supporters +1.', dom:1},
  parole:{t:'potion', nom:'Élixir de belle parole', prix:6000, d:'Ta prochaine conférence de presse : aucune réponse ne te coûte quoi que ce soit.', parole:1},
  fortune:{t:'potion', nom:'Élixir de fortune', prix:120000, d:'Tes matchs de la semaine : ton attrapeur un peu plus chanceux (vif d\'or +5 %). Produit dopant : contrôle possible.', match:1, illegal:1, dopant:0.25, parSaison:1},
  soin:{t:'potion', nom:'Soin express', prix:90000, d:'Un blessé guérit une semaine plus tôt. Produit dopant : contrôle possible.', joueur:'blesses', illegal:1, dopant:0.2, parSaison:1},
  chants:{t:'sort', nom:'Chants enchantés', prix:8000, d:'Ton match à domicile de la semaine : un peu plus de moral au coup d\'envoi.', dom:1, freq:4},
  feu:{t:'sort', nom:'Feu d\'artifice', prix:5000, d:'Si ton attrapeur prend le vif d\'or à domicile cette semaine : gerbe dorée et supporters +1.', dom:1},
  meteo:{t:'sort', nom:'Ciel enchanté', prix:60000, d:'Tu choisis la météo de ton match à domicile de la semaine. Deux fois par saison.', dom:1, choix:['soleil', 'pluie', 'brouillard'], parSaison:2},
  malefice:{t:'sort', nom:'Maléfice sur un balai', prix:150000, d:'Tes adversaires de la semaine jouent un peu moins bien (−2,5 %). Le ministère n\'aime pas ça du tout.', match:1, illegal:1, soupcon:45, parSaison:1},
  espion:{t:'sort', nom:'Espionnage du vestiaire', prix:40000, d:'La tactique exacte de ton prochain adversaire, avant le match.', match:1, illegal:1, soupcon:20},
};
const ORDRE = {potion:['humeur', 'teinture', 'parole', 'fortune', 'soin'], sort:['chants', 'feu', 'meteo', 'malefice', 'espion']};

/* ---------- État ---------- */
function etat(M){
  if (!M.caves) M.caves = {bourse:0, ops:[], soupcon:0, tickets:[], effets:[], achats:{}, stats:{saison:M.saison, mise:0, gain:0, total:{mise:0, gain:0}}, paye:-1};
  const k = M.caves;
  if (k.paye < 0 && monId(M)){ k.paye = tic(M); crediter(M, salaire(M), 'Premier salaire du mois'); }
  if (k.stats.saison !== M.saison) k.stats = {saison:M.saison, mise:0, gain:0, total:k.stats.total || {mise:0, gain:0}};
  return k;
}
const salaire = M => M.manager ? arrondi(K.salaire.base + (M.manager.rep || 20) * K.salaire.parRep, K.salaire.pas) : 0;
function crediter(M, mt, txt){ const k = M.caves; k.bourse = Math.round(k.bourse + mt); k.ops.unshift({t:tic(M), s:M.saison, txt, mt:Math.round(mt)}); if (k.ops.length > 40) k.ops.length = 40; }
const payer = (M, mt, txt) => crediter(M, -mt, txt);
const niveauSoupcon = s => s >= 65 ? 'rouge' : s >= 35 ? 'orange' : 'calme';
const LIB_SOUPCON = {calme:'L\'œil dort', orange:'L\'œil s\'entrouvre', rouge:'L\'œil te fixe'};
function soupconner(M, v){ const k = etat(M); k.soupcon = borne(Math.round(k.soupcon + v), 0, 100); }

/* ---------- Matchs de la semaine ---------- */
const semaineM = M => Q().semaine(M);
const mesMatchs = M => { const S = semaineM(M), id = monId(M); return S && id ? S.matchs.filter(m => m.ligue !== 'sixn' && !m.res && (m.dom === id || m.ext === id)) : []; };
const aDomicile = M => mesMatchs(M).filter(m => m.dom === monId(M) && !m.neutre);

/* ---------- Force des équipes et cotes ---------- */
function force(M, id){
  const c = M.clubs[id]; if (!c) return 10;
  const T = c.compo || {}, L = ['P', 'B', 'A', 'G'].flatMap(p => T[p] || []).map(x => M.joueurs[x]).filter(Boolean);
  if (!L.length) return 8 + (c.rep || 60) / 15;
  return L.reduce((s, j) => s + Q().note20(j, j.poste), 0) / L.length;
}
const sig = x => 1 / (1 + Math.exp(-x));
/* probabilités [domicile, nul, extérieur] */
function probas(M, m, F){
  const f = F || (id => force(M, id)), d = f(m.dom) - f(m.ext);
  const pd = sig((m.neutre ? 0 : K.dom) + K.b * d + K.beta * d * d * Math.sign(d)), pn = K.pNul;
  return [(1 - pn) * pd, pn, (1 - pn) * (1 - pd)];
}
const coteDe = (p, marge) => borne(Math.floor(marge / Math.max(p, 1e-4) * 100) / 100, K.coteMin, K.coteMax);
function cotes(M, m){ const P = probas(M, m); return P.map(p => coteDe(p, K.marge)); }
/* tous les matchs de club de la semaine encore à jouer, avec leurs cotes */
function carnet(M){
  const S = semaineM(M); if (!S) return [];
  const cache = {}, f = id => cache[id] ?? (cache[id] = force(M, id));
  return S.matchs.filter(m => m.ligue !== 'sixn' && !m.res && M.clubs[m.dom] && M.clubs[m.ext]).map(m => ({m, c:probas(M, m, f).map(p => coteDe(p, K.marge))}));
}

/* ---------- Paris ---------- */
const CHOIX = ['1', 'N', '2'];
const minus = s => s.charAt(0).toLowerCase() + s.slice(1);
const libChoix = (M, m, ch) => ch === 'N' ? 'Match nul' : `Victoire ${club(M, ch === '1' ? m.dom : m.ext).nom}`;
/* sel = [{m:id du match, ch:'1'|'N'|'2'}] ; combine = vrai pour un seul ticket combiné */
function parier(M, sel, mise, combine){
  const k = etat(M), S = semaineM(M), id = monId(M);
  if (!triche(M)) return {ok:false, msg:'Le bookmaker n\'ouvre qu\'avec l\'option « Paris et pots-de-vin » (Règles et réglages).'};
  if (!S || !sel || !sel.length) return {ok:false, msg:'Choisis au moins un pari.'};
  mise = Math.round(+mise || 0);
  if (mise < K.miseMin) return {ok:false, msg:`Mise minimale : ${euros(K.miseMin)}.`};
  const legs = [];
  for (const s of sel){
    const m = S.matchs.find(x => String(x.id) === String(s.m));
    if (!m || m.res || m.ligue === 'sixn' || !CHOIX.includes(s.ch)) return {ok:false, msg:'Ce match n\'est plus ouvert aux paris.'};
    if (legs.some(l => String(l.m) === String(m.id))) return {ok:false, msg:'Un combiné prend un seul pari par match.'};
    const c = cotes(M, m)[CHOIX.indexOf(s.ch)], moi = id && (m.dom === id || m.ext === id);
    const pour = moi && (s.ch === '1' ? m.dom === id : s.ch === '2' ? m.ext === id : false);
    legs.push({m:m.id, ch:s.ch, c, lib:`${club(M, m.dom).nom} – ${club(M, m.ext).nom} : ${minus(libChoix(M, m, s.ch))}`, moi:!!moi, contre:!!(moi && !pour)});
  }
  if (combine && legs.length > K.legsMax) return {ok:false, msg:`Un combiné prend ${K.legsMax} matchs au plus.`};
  const tickets = combine && legs.length > 1 ? [legs] : legs.map(l => [l]);
  for (const L of tickets){ const max = L.some(l => l.moi) ? K.miseMaxMoi : K.miseMax; if (mise > max) return {ok:false, msg:`Le bookmaker plafonne la mise à ${euros(max)}${max === K.miseMaxMoi ? ' sur un match de ton équipe' : ''}.`}; }
  if (mise * tickets.length > k.bourse) return {ok:false, msg:`Pas assez dans ta bourse (${euros(k.bourse)}).`};
  for (const L of tickets){
    const cote = Math.min(500, Math.round(L.reduce((p, l) => p * l.c, 1) * 100) / 100);
    k.tickets.push({id:`t${tic(M)}-${k.ops.length}-${k.tickets.length}`, sem:M.semaine, s:M.saison, tic:tic(M), mise, cote, legs:L, st:'ouvert'});
    payer(M, mise, L.length > 1 ? `Combiné de ${L.length} matchs à ${fmtC(cote)}` : `Pari : ${L[0].lib} à ${fmtC(cote)}`);
    k.stats.mise += mise; k.stats.total.mise += mise;
    soupconner(M, L.some(l => l.contre) ? K.soupcon.contre : L.some(l => l.moi) ? K.soupcon.moi : K.soupcon.autre);
  }
  return {ok:true, msg:tickets.length > 1 ? `${tickets.length} paris de ${euros(mise)} placés.` : `${euros(mise)} misés à ${fmtC(tickets[0].reduce((p, l) => p * l.c, 1))} contre 1.`};
}
const fmtC = c => (Math.round(c * 100) / 100).toFixed(2).replace('.', ',');

/* ---------- Paris de saison : champion de chaque championnat, vainqueur des Anneaux ---------- */
const cacheSaison = {};
function journeeCourante(M){ const S = semaineM(M); if (!S) return 99; for (let i = M.semaine; i < M.calendrier.length; i++) if (M.calendrier[i].journee) return M.calendrier[i].journee; return 99; }
function marcheChampion(M, ligue){
  const L = M.ligues[ligue]; if (!L) return null;
  const ouvert = journeeCourante(M) <= K.champJournee;
  const cle = `ch:${M.graine}:${ligue}:${M.saison}:${tic(M)}`;
  if (!cacheSaison[cle]){
    const cache = {}, f = id => cache[id] ?? (cache[id] = force(M, id)), T = M.tables[ligue] || {};
    const reste = []; for (let i = M.semaine; i < M.calendrier.length; i++) for (const m of M.calendrier[i].matchs || []) if (m.ligue === ligue && !m.res) reste.push(m);
    const r = rng(M, 'mc', ligue, tic(M)), N = 400, gagne = {}, sg = K.sigmaSaison * Math.sqrt(reste.length / Math.max(1, L.clubs.length * (L.clubs.length - 1)));
    for (let n = 0; n < N; n++){
      const pts = {}, dl = {}; for (const id of L.clubs){ pts[id] = (T[id] ? T[id].pts : 0) + r() * 0.5; dl[id] = f(id) + r.gauss() * sg; }
      for (const m of reste){ const pd = (1 - K.pNul) * sig(K.dom + K.b * (dl[m.dom] - dl[m.ext])), x = r(); if (x < pd) pts[m.dom] += EQ.points.victoire; else if (x < pd + K.pNul){ pts[m.dom] += EQ.points.nul; pts[m.ext] += EQ.points.nul; } else pts[m.ext] += EQ.points.victoire; }
      let best = null; for (const id of L.clubs) if (best === null || pts[id] > pts[best]) best = id; gagne[best] = (gagne[best] || 0) + 1;
    }
    cacheSaison[cle] = L.clubs.map(id => ({id, p:(gagne[id] || 0) / N})).sort((a, b) => b.p - a.p);
  }
  return {id:'ch:' + ligue, nom:`Champion : ${L.nom}`, ouvert, ferme:`Fermé après la journée ${K.champJournee}.`, L:cacheSaison[cle].map(x => ({...x, c:coteDe(Math.max(x.p, 0.004), K.margeSaison)}))};
}
function marcheAnneaux(M){
  const E = M.europe, QE = root.QME; if (!E || !QE || !E.qual || !E.groupes) return null;
  const joue = Object.values(E.tables || {}).some(T => Object.values(T).some(x => x.j > 0));
  const cle = `an:${M.graine}:${M.continent || 'eu'}:${M.saison}:${tic(M)}`;
  if (!cacheSaison[cle]){
    const cache = {}, f0 = id => cache[id] ?? (cache[id] = force(M, id)), r = rng(M, 'mcA', tic(M)), N = 400, gagne = {};
    let dl = {}; const f = id => dl[id];
    const P1 = (a, b, neutre) => probas(M, {dom:a, ext:b, neutre}, f);
    const duel = (a, b, k) => { const p = sig(k * K.b * (f(a) - f(b))); return r() < p ? a : b; };
    for (let n = 0; n < N; n++){
      dl = {}; for (const id of E.qual) dl[id] = f0(id) + r.gauss() * K.sigmaSaison;
      const q = [];
      for (const g of Object.keys(E.groupes)){
        const G = E.groupes[g], pts = {}; for (const id of G) pts[id] = r() * 0.5;
        for (const a of G) for (const b of G) if (a !== b){ const P = P1(a, b, false), x = r(); if (x < P[0]) pts[a] += 3; else if (x < P[0] + P[1]){ pts[a]++; pts[b]++; } else pts[b] += 3; }
        q.push(G.slice().sort((x, y) => pts[y] - pts[x]).slice(0, 2));
      }
      let tour = []; for (let i = 0; i < q.length; i++) tour.push(q[i][0], q[(i + 1) % q.length][1]);
      while (tour.length > 1){ const s = []; for (let i = 0; i < tour.length; i += 2) s.push(duel(tour[i], tour[i + 1], tour.length > 2 ? 1.4 : 1)); tour = s; }
      gagne[tour[0]] = (gagne[tour[0]] || 0) + 1;
    }
    cacheSaison[cle] = E.qual.map(id => ({id, p:(gagne[id] || 0) / N})).sort((a, b) => b.p - a.p);
  }
  return {id:'an', nom:`Vainqueur : ${QE.NOM}`, ouvert:!joue, ferme:'Fermé dès le premier match de poule.', L:cacheSaison[cle].map(x => ({...x, c:coteDe(Math.max(x.p, 0.004), K.margeSaison)}))};
}
function marches(M){ const out = []; const id = monId(M), l = id && M.clubs[id] ? M.clubs[id].ligue : null;
  const ligues = Object.keys(M.ligues).sort((a, b) => (b === l) - (a === l));
  for (const lg of ligues){ const x = marcheChampion(M, lg); if (x) out.push(x); }
  const a = marcheAnneaux(M); if (a) out.push(a); return out; }
function parierSaison(M, marche, cid, mise){
  const k = etat(M); if (!triche(M)) return {ok:false, msg:'Le bookmaker est fermé (option).'};
  const X = marches(M).find(x => x.id === marche); if (!X || !X.ouvert) return {ok:false, msg:'Ce marché est fermé.'};
  const ligne = X.L.find(x => x.id === cid); if (!ligne) return {ok:false, msg:'Club inconnu.'};
  mise = Math.round(+mise || 0); if (mise < K.miseMin || mise > K.miseMax) return {ok:false, msg:`Mise entre ${euros(K.miseMin)} et ${euros(K.miseMax)}.`};
  if (mise > k.bourse) return {ok:false, msg:`Pas assez dans ta bourse (${euros(k.bourse)}).`};
  if (k.tickets.some(t => t.marche === marche && t.s === M.saison)) return {ok:false, msg:'Un seul pari par marché et par saison.'};
  const moi = cid === monId(M);
  k.tickets.push({id:'s' + tic(M) + marche, s:M.saison, tic:tic(M), mise, cote:ligne.c, marche, club:cid, lib:`${X.nom} — ${club(M, cid).nom}`, st:'ouvert'});
  payer(M, mise, `Pari de saison : ${X.nom.toLowerCase()}, ${club(M, cid).nom} à ${fmtC(ligne.c)}`);
  k.stats.mise += mise; k.stats.total.mise += mise; soupconner(M, moi ? K.soupcon.moi : K.soupcon.autre);
  return {ok:true, msg:`${euros(mise)} sur ${club(M, cid).nom} à ${fmtC(ligne.c)} contre 1.`};
}

/* ---------- Règlement des paris (fin de semaine) ---------- */
function reglerSemaine(M, S){
  const k = etat(M), gains = [];
  for (const t of k.tickets){
    if (t.st !== 'ouvert' || t.marche || t.sem !== M.semaine) continue;
    const res = t.legs.map(l => { const m = S.matchs.find(x => String(x.id) === String(l.m)); if (!m || !m.res) return null; const [a, b] = m.res.score; return (a > b ? '1' : a < b ? '2' : 'N') === l.ch; });
    if (res.some(x => x === null)){ t.st = 'rembourse'; crediter(M, t.mise, 'Pari remboursé (match non joué)'); continue; }
    const ok = res.every(Boolean); t.st = ok ? 'gagne' : 'perdu';
    if (ok){ t.gain = Math.round(t.mise * t.cote); crediter(M, t.gain, `Pari gagnant à ${fmtC(t.cote)}`); k.stats.gain += t.gain; k.stats.total.gain += t.gain; gains.push(t);
      if (t.legs.some(l => l.contre)){ const p = 0.5 + k.soupcon / 200; if (rng(M, 'contre', t.id)() < p) sanction(M, 'Un manager qui parie contre sa propre équipe… et qui perd. Le ministère a ouvert une enquête.', t.gain - t.mise); }
    }
  }
  nettoyer(k);
  return gains;
}
function reglerSaisons(M){
  const k = etat(M), h = (M.histo || [])[M.histo.length - 1], eu = (M.europeHist || []).find(x => x.saison === M.saison);
  for (const t of k.tickets){
    if (t.st !== 'ouvert' || !t.marche || t.s !== M.saison) continue;
    let gagnant = null;
    if (t.marche.startsWith('ch:')) gagnant = h && h.champions ? h.champions[t.marche.slice(3)] : null;
    else if (t.marche === 'an') gagnant = eu ? eu.v : null;
    if (!gagnant){ t.st = 'rembourse'; crediter(M, t.mise, 'Pari de saison remboursé'); continue; }
    if (gagnant === t.club){ t.st = 'gagne'; t.gain = Math.round(t.mise * t.cote); crediter(M, t.gain, `Pari de saison gagnant : ${club(M, t.club).nom}`); k.stats.total.gain += t.gain;
      if (M.manager) Q().message(M, 'Le bookmaker paie', `Ton pari de saison passe : ${t.lib}.\n\n- Mise : ${euros(t.mise)}\n- Cote : ${fmtC(t.cote)}\n- Gain : ${euros(t.gain)} (dans ta bourse)`, 'caves'); }
    else t.st = 'perdu';
  }
  nettoyer(k);
}
function nettoyer(k){ const fini = k.tickets.filter(t => t.st !== 'ouvert'); if (fini.length > 30){ const garder = new Set(fini.slice(-30)); k.tickets = k.tickets.filter(t => t.st === 'ouvert' || garder.has(t)); } }

/* ---------- Le ministère : enquêtes et sanctions ---------- */
function sanction(M, motif, gainSuspect){
  const k = etat(M), h = vest(M), mg = M.manager; h.casier = (h.casier || 0) + 1;
  if (h.casier >= 3){
    Q().message(M, 'Envoyé à Azkaban', `${motif}\n\nTroisième affaire : le ministère ne plaisante plus. Ton club te licencie et ta réputation s'effondre.`, 'ministere');
    if (mg && mg.club && QMC.demissionner) QMC.demissionner(M); if (mg) mg.rep = Math.max(1, mg.rep - 20); k.soupcon = K.soupcon.apres; return;
  }
  const net = Math.max(0, k.stats.gain - k.stats.mise);
  const amende = arrondi(Math.max(20000 * h.casier, 0.5 * net, 2 * Math.max(0, gainSuspect || 0)), 1000);
  payer(M, amende, 'Amende du ministère');
  if (mg){ mg.rep = Math.max(1, Math.round((mg.rep - (h.casier === 1 ? 5 : 10)) * 10) / 10); mg.confiance = borne(mg.confiance - (h.casier === 1 ? 15 : 30), 0, 100); }
  k.soupcon = K.soupcon.apres;
  Q().message(M, 'Enquête du ministère', `${motif}\n\n- Amende : ${euros(amende)} (prise sur ta bourse${k.bourse < 0 ? ', qui passe dans le rouge' : ''})\n- Réputation en baisse, président furieux\n- Casier : ${h.casier} affaire${h.casier > 1 ? 's' : ''} sur 3\n\n${h.casier === 1 ? 'Au prochain écart, ce sera pire.' : 'Encore une affaire et c\'est Azkaban.'}`, 'ministere');
}
function enquete(M){
  const k = etat(M), p = Math.max(0, k.soupcon - K.soupcon.seuil) * K.soupcon.kEnq;
  if (p > 0 && rng(M, 'enq', tic(M))() < p) sanction(M, 'L\'œil du ministère t\'a vu passer un peu trop souvent chez le bookmaker.', 0);
}
/* contrôle antidopage après une potion dopante */
function controle(M, e){
  const o = OBJETS[e.k]; if (!o || !o.dopant || e.ctrl) return; e.ctrl = true;
  if (rng(M, 'dopage', e.tic, e.k)() >= o.dopant) return;
  const id = monId(M), c = id && M.clubs[id], T = c && M.tables[c.ligue] && M.tables[c.ligue][id];
  if (T) T.pts -= 3;
  sanction(M, `Contrôle antidopage positif : on a retrouvé des traces de ${o.nom.toLowerCase()} dans le vestiaire de ${c ? c.nom : 'ton équipe'}.${T ? ' Trois points retirés au classement.' : ''}`, 0);
}

/* ---------- Potions et sortilèges ---------- */
function achatsDe(k, cle){ return k.achats[cle] || (k.achats[cle] = []); }
function dispo(M, cle){
  const o = OBJETS[cle], k = etat(M); if (!o) return {ok:false, msg:'Inconnu.'};
  if (o.illegal && !triche(M)) return {ok:false, msg:'Interdit : il faut l\'option « Paris et pots-de-vin ».'};
  if (!monId(M)) return {ok:false, msg:'Il te faut un club.'};
  const A = achatsDe(k, cle);
  if (o.parSaison && A.filter(a => a.s === M.saison).length >= o.parSaison) return {ok:false, msg:o.parSaison > 1 ? `${o.parSaison} fois par saison au plus.` : 'Une fois par saison.'};
  if (o.freq && A.some(a => tic(M) - a.t < o.freq)) return {ok:false, msg:o.freq === 1 ? 'Une fois par semaine.' : 'Une fois par mois.'};
  if (k.effets.some(e => e.k === cle && (e.sem === M.semaine || o.parole))) return {ok:false, msg:'Déjà actif.'};
  if (o.dom && !aDomicile(M).length) return {ok:false, msg:'Il faut un match à domicile cette semaine.'};
  if (o.match && !mesMatchs(M).length) return {ok:false, msg:'Pas de match de ton club cette semaine.'};
  if (o.prix > k.bourse) return {ok:false, msg:`Il faut ${euros(o.prix)} dans ta bourse.`};
  return {ok:true};
}
function acheter(M, cle, opt = {}){
  const o = OBJETS[cle], d = dispo(M, cle); if (!d.ok) return d;
  const k = etat(M), id = monId(M), U = M.clubs[id];
  let j = null, msg = '';
  if (o.joueur){
    j = M.joueurs[opt.j]; if (!j || !U.effectif.includes(j.id)) return {ok:false, msg:'Choisis un joueur de ton effectif.'};
    if (o.joueur === 'blesses' && !(j.bless && j.bless.jours > 0)) return {ok:false, msg:'Ce joueur n\'est pas blessé.'};
  }
  if (o.choix && !o.choix.includes(opt.v)) return {ok:false, msg:'Choisis la météo.'};
  payer(M, o.prix, o.nom);
  achatsDe(k, cle).push({t:tic(M), s:M.saison});
  const e = {k:cle, sem:M.semaine, tic:tic(M)};
  if (cle === 'humeur'){ j.moral = borne(Math.round(j.moral + 12), 5, 100); msg = `${Q().nomJ(j)} retrouve le sourire (moral ${j.moral}).`; }
  else if (cle === 'soin'){ const avant = j.bless.jours; j.bless.jours = Math.max(0, avant - 7); if (!j.bless.jours) j.bless = null; msg = `${Q().nomJ(j)} : ${j.bless ? 'encore ' + j.bless.jours + ' jours' : 'guéri'} (au lieu de ${avant}).`; }
  else if (cle === 'meteo'){ e.v = opt.v; msg = `Ciel commandé : ${(D.METEOS[opt.v] || {nom:opt.v}).nom.toLowerCase()} pour ton match à domicile.`; }
  else if (cle === 'espion'){ e.T = espionner(M); msg = e.T ? `Tactique de ${e.T.nom} relevée.` : 'Rien d\'utile.'; }
  else msg = `${o.nom} : c'est prêt.`;
  if (o.soupcon) soupconner(M, o.soupcon);
  k.effets.push(e);
  return {ok:true, msg, e};
}
/* tactique du prochain adversaire, telle que son entraîneur la choisira (si sa composition ne bouge pas d'ici là) */
function espionner(M){
  const m = mesMatchs(M)[0]; if (!m) return null;
  const id = monId(M), adv = m.dom === id ? m.ext : m.dom;
  try {
    M.clubs[adv].compo = Q().compoAuto(M, adv);
    const E = Q().equipesPour(M, m), e = E[m.dom === adv ? 0 : 1];
    return {nom:M.clubs[adv].nom, adv, m:m.id, T:{...e.tactique}, notes:e.notesIA || []};
  } catch (err){ return null; }
}
const actifs = M => M.caves ? M.caves.effets.filter(e => e.sem === M.semaine) : [];

/* ---------- Effets sur les matchs (lu par le moteur) ---------- */
function bonusMatch(M, c, adv){
  const o = {}, id = monId(M); if (!c || !id || !M.caves) return o;
  const A = actifs(M); if (!A.length) return o;
  const has = k => A.find(e => e.k === k), S = semaineM(M);
  const chezMoi = c.id === id && adv && S && S.matchs.some(m => m.dom === id && m.ext === adv.id && !m.neutre);
  const an = [];
  if (c.id === id){
    if (has('fortune')) o.vifBonus = 0.05;
    if (chezMoi){
      if (has('chants')){ o.moralDom = 0.3; an.push(`Des chants enchantés descendent des tribunes : les joueurs de ${c.nom} ont des ailes.`); }
      const me = has('meteo'); if (me && me.v){ o.meteoForce = me.v; an.push(`Ciel enchanté au-dessus du stade : ${(D.METEOS[me.v] || {nom:me.v}).nom.toLowerCase()} sur commande de ${c.nom}.`); }
      if (has('teinture')) an.push(`Les tribunes se sont teintes aux couleurs de ${c.nom}, jusqu'aux moustaches des supporters !`);
      if (has('feu')) o.feu = 1;
    }
  } else if (adv && adv.id === id && has('malefice')){ o.forceBonus = -0.025; an.push(`Un balai de ${c.nom} tousse au décollage… étrange.`); }
  if (an.length) o.annonces = an;
  return o;
}
function apresSemaine(M, S){
  const k = etat(M), id = monId(M), U = id && M.clubs[id];
  const gains = reglerSemaine(M, S);
  const reg = k.tickets.filter(t => !t.marche && t.sem === M.semaine && t.st !== 'ouvert');
  if (reg.length && M.manager){ const g = reg.filter(t => t.st === 'gagne'), mis = reg.reduce((s, t) => s + t.mise, 0), gg = g.reduce((s, t) => s + t.gain, 0);
    Q().message(M, g.length ? `Le bookmaker : ${g.length} ticket${g.length > 1 ? 's' : ''} gagnant${g.length > 1 ? 's' : ''}` : 'Le bookmaker : rien cette semaine',
      `${reg.map(t => `- ${t.legs.length > 1 ? `Combiné (${t.legs.length})` : t.legs[0].lib} · ${fmtC(t.cote)} · ${t.st === 'gagne' ? '**gagné** ' + euros(t.gain) : t.st === 'perdu' ? 'perdu' : 'remboursé'}`).join('\n')}\n\nMisé ${euros(mis)}, rendu ${euros(gg)}. Bourse : ${euros(k.bourse)}.`, 'caves'); }
  /* effets de la semaine : contrôles antidopage, tribunes */
  for (const e of actifs(M)){
    if (OBJETS[e.k] && OBJETS[e.k].dopant) controle(M, e);
    if (U && (e.k === 'teinture' || e.k === 'feu')){
      const m = S.matchs.find(x => x.res && x.dom === id && !x.neutre);
      if (m && U.dom && (e.k === 'teinture' || m.res.vif === 0)){ U.dom.supp = borne(U.dom.supp + 1, 0, 100); if (e.k === 'feu') Q().message(M, 'Feu d\'artifice !', `Vif d'or pris à domicile : la gerbe dorée a illuminé le stade. Supporters +1.`, 'club'); }
    }
  }
  /* jauge : elle redescend, puis l'œil regarde */
  k.soupcon = Math.max(0, k.soupcon - K.soupcon.baisse);
  if (triche(M)) enquete(M);
  k.effets = k.effets.filter(e => OBJETS[e.k] && OBJETS[e.k].parole ? tic(M) - e.tic < 8 : e.sem > M.semaine);
  /* paie du mois */
  if (id) while (tic(M) - k.paye >= 4){ k.paye += 4; crediter(M, salaire(M), 'Salaire du mois'); }
  return gains;
}
/* conférence de presse : l'élixir de belle parole est-il actif ? (consommé à la fin de la conférence) */
const parole = M => !!(M.caves && M.caves.effets.some(e => e.k === 'parole'));
function consommerParole(M){ if (M.caves) M.caves.effets = M.caves.effets.filter(e => e.k !== 'parole'); }

/* ---------- Le match du manager, en direct : pari sur sa victoire et pot-de-vin ---------- */
function parierDirect(M, X, mise){
  const m = (semaineM(M).matchs || []).find(x => x.id === X.idMatch); if (!m) return {ok:false, msg:'Match introuvable.'};
  const r = parier(M, [{m:m.id, ch:X.joueur === 0 ? '1' : '2'}], mise, false);
  if (r.ok) X.pari = {mise, cote:cotes(M, m)[X.joueur === 0 ? 0 : 2]};
  return r;
}
const prixPot = (M, X) => arrondi(40000 + ((X.e[1 - X.joueur] || {}).rep || 60) * 1500, 5000);
function soudoyer(M, X){
  if (!triche(M)) return {ok:false, msg:'Désactivé (Règles et réglages).'};
  if (X.pot) return {ok:false, msg:'C\'est déjà fait.'};
  const k = etat(M), prix = prixPot(M, X); if (prix > k.bourse) return {ok:false, msg:`Il faut ${euros(prix)} dans ta bourse.`};
  payer(M, prix, 'Une enveloppe pour le gardien adverse'); X.e[1 - X.joueur].gMalus = 0.12; X.pot = prix; soupconner(M, K.soupcon.pot);
  if (rng(M, 'pot', tic(M))() < 0.2) sanction(M, 'Un gardien a parlé : tu as tenté d\'acheter un match.', prix);
  return {ok:true, msg:`Le gardien adverse a empoché ${euros(prix)}. Espérons qu'il tienne parole… et sa langue.`};
}

/* ---------- Branchements ---------- */
const base = {semaine:QMC.semaine, avantSaison:QMC.avantSaison};
Object.assign(QMC, {
  semaine(M, S){ base.semaine(M, S); if (M.manager) apresSemaine(M, S); },
  avantSaison(M, r){ if (M.manager && M.caves) reglerSaisons(M); base.avantSaison(M, r); },
});
if (root.QMB){ const bm = root.QMB.bonusMatch; root.QMB.bonusMatch = (M, c, adv) => {
  const o = bm(M, c, adv), x = bonusMatch(M, c, adv);
  if (x.vifBonus) x.vifBonus += o.vifBonus || 0; if (x.moralDom) x.moralDom += o.moralDom || 0; if (x.forceBonus) x.forceBonus += o.forceBonus || 0;
  return Object.assign(o, x); }; }
if (root.QM && root.QM.meteoPrevue){ const mp = root.QM.meteoPrevue; root.QM.meteoPrevue = (M, m, S) => {
  const e = m && M.caves && S === semaineM(M) && m.dom === monId(M) && !m.neutre && actifs(M).find(x => x.k === 'meteo'); return e && e.v ? e.v : mp(M, m, S); }; }

root.QMK = {K, OBJETS, ORDRE, etat, salaire, niveauSoupcon, LIB_SOUPCON, carnet, cotes, probas, force, parier, marches, parierSaison, dispo, acheter, actifs,
  parole, consommerParole, parierDirect, soudoyer, prixPot, mesMatchs, aDomicile, fmtC, triche, CHOIX, libChoix, reglerSemaine, apresSemaine};
})(typeof window !== 'undefined' ? window : globalThis);
