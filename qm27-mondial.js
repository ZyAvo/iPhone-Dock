// mon-ecran-version: 44f9a50f
/* QM27 (v194) — le monde entier, lots 3 à 5 : les trois continents où l'on n'entraîne pas, la Coupe du monde des sélections, le départ à l'étranger ; v195 : le Mondial des clubs.
   Seul le continent du manager (M.continent, « eu » si absent) a de vrais effectifs : même vitesse et même poids de sauvegarde qu'avant. Les autres
   vivent en mode léger : chaque résultat est une fonction de (graine, saison, championnat, réputations), calculée à la demande et jamais enregistrée.
   Le modèle est calé sur 24 championnats du vrai moteur (champion à 69 points, dernier à 18, 286 points marqués par match, corrélation réputation-classement 0,6).
   On n'enregistre que M.monde : réputations (rep, soc), rangs de la saison passée (rangs), coupes des nations (nat), palmarès (hist).
   Coupe du monde : 16 sélections, l'été 2028 puis tous les quatre ans (M.cdm, M.cdmHist). Les sélections des autres continents sont formées des
   joueurs du pays déjà dans le jeu et de renforts jamais enregistrés (propriétés non énumérables de M.joueurs, recréées à l'identique).
   Sans affichage : complète window.QMW. Chargé après tous les modules de jeu. */
(function(root){
'use strict';
const D = root.QMD, W = root.QMW, QMC = root.QMC, QME = root.QME, QMN = root.QMN;
const Q = () => root.QM, R = () => root.QMR;
const rng = (M, ...k) => Q().hasard(Q().melange(M.graine, 'monde', ...k));
const lab = an => `${an}-${String(an + 1).slice(2)}`;
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const contDe = M => M.continent || 'eu';
const nomN = n => (D.NATIONS[n] || {}).nom || n;
const P = D.EQ.points;
const DEF = Object.fromEntries(D.CLUBS.map(d => [d[0], d])), CLUBS_LIGUE = {};
for (const d of D.CLUBS) (CLUBS_LIGUE[d[4]] = CLUBS_LIGUE[d[4]] || []).push(d[0]);
const autres = M => W.CONTINENTS.filter(c => c.id !== contDe(M));
/* matchs simulés : les réglages du modèle */
const MOD = {pente:0.37, dom:0.3, bruit:16, total:49, ecartTotal:16, vif:0.005, forme:9, natPente:6.35, natBruit:6.6, natTotal:39, natEcart:12};

/* ---------- état ---------- */
function assurer(M){
  if (!M || !M.clubs) return null;
  W.activer(contDe(M));
  if (!M.monde) M.monde = {v:1, depuis:M.saison, rep:{}, soc:{}, rangs:null, nat:{}, hist:[]};
  if (M.calendrier && M.calendrier.length){ poserCdm(M, M.calendrier, M.semaine); poserSemainesMc(M, M.calendrier, M.semaine); }
  clubsLointains(M);
  if (M.cdm && M.cdm.saison === M.saison) for (const n of Object.keys(M.cdm.sortie)){
    renforts(M, n); if (M.tables && M.tables.sixn && !M.tables.sixn[n]) M.tables.sixn[n] = ligneVide(n);   // une adversaire lointaine a sa ligne avant son premier match (accueil, avant-match)
  }
  return M.monde;
}
const rep = (M, id) => M.clubs && M.clubs[id] && M.clubs[id].ligue ? M.clubs[id].rep : M.monde && M.monde.rep[id] != null ? M.monde.rep[id] : DEF[id] ? DEF[id][5] : 50;
/* ---------- niveau des continents (v195) : l'Europe est l'étalon ---------- */
/* Les autres continents partent plus bas (Amériques 60 de réputation moyenne, Asie-Océanie 57, Afrique 55, Europe 67). Chaque été, un continent gagne
   une part de son écart de départ : 1 / ESSOR.saisons pour une saison très réussie (qualité 1), presque rien là où l'on n'entraîne pas. La réputation
   entraîne le reste : niveau des recrues et des jeunes, droits télé, sponsors, boutique. M.monde.essor[c] = points gagnés depuis le début (gardés si
   l'on part) ; la moyenne d'un continent ne dépasse jamais celle de l'Europe au départ, un club oui. */
const ESSOR = {saisons:14, sommet:85, base:0.25, ailleurs:0.1, titre:0.25, coupe:0.25, finaleCoupe:0.1, mondial:0.25, finaleMondial:0.1, cdm:0.25, finaleCdm:0.1};
const moyDef = c => { const L = W.continent(c).ligues.flatMap(l => CLUBS_LIGUE[l]); return L.reduce((t, id) => t + DEF[id][5], 0) / L.length; };
const DEPART = Object.fromEntries(W.CONTINENTS.map(c => [c.id, moyDef(c.id)]));
const essor = (M, c) => (M.monde && M.monde.essor && M.monde.essor[c]) || 0;
const ecartDe = (M, c) => Math.max(0, DEPART.eu - DEPART[c] - essor(M, c));
const socle = (M, id) => M.monde.soc[id] != null ? M.monde.soc[id] : DEF[id][5] + essor(M, W.contDeLigue(DEF[id][4]));
/* le club que l'on entraîne hors d'Europe n'est presque plus ramené vers son niveau de départ (lu par qm27-carriere.js, reputations) */
const enEssor = (M, c) => !!(M.manager && M.manager.club === c.id && contDe(M) !== 'eu' && c.rep < ESSOR.sommet);   // au niveau des plus grands d'Europe, la règle ordinaire reprend
function qualite(M, c, h){
  const u = M.manager && M.manager.club, la = contDe(M) === c && !!u, E = ESSOR, de = id => W.continentDeClub(id) === c; let q = la ? E.base : E.ailleurs;
  if (la){ if (Object.values(h.c).includes(u)) q += E.titre; if (h.k[c]) q += h.k[c][0] === u ? E.coupe : h.k[c][1] === u ? E.finaleCoupe : 0; }
  if (h.m) q += de(h.m[0]) ? E.mondial : de(h.m[1]) ? E.finaleMondial : 0;
  if (h.w) q += W.continentDeNation(h.w[0]) === c ? E.cdm : W.continentDeNation(h.w[1]) === c ? E.finaleCdm : 0;
  return q;
}
function progresser(M){
  const h = M.monde.hist[M.monde.hist.length - 1]; if (!h || h.s !== M.saison || M.monde.essorS === h.s) return;
  M.monde.essorS = h.s; const X = M.monde.essor = M.monde.essor || {};
  for (const C of W.CONTINENTS){ const c = C.id; if (c === 'eu') continue;
    const d = Math.min(ecartDe(M, c), (DEPART.eu - DEPART[c]) / ESSOR.saisons * qualite(M, c, h)); if (d <= 0) continue;
    const av = X[c] || 0, ids = C.ligues.flatMap(l => CLUBS_LIGUE[l]); X[c] = Math.round((av + d) * 1000) / 1000;
    const plus = Math.floor(X[c]) - Math.floor(av), act = contDe(M) === c;   // les réputations sont entières : un point pour tout le continent quand l'essor passe un palier
    for (const id of ids){ const k = act && M.clubs[id];
      if (k){ if (k.socle != null) k.socle = Math.round((k.socle + d) * 1000) / 1000; k.rep = Math.min(95, k.rep + plus); }
      else { if (M.monde.soc[id] != null) M.monde.soc[id] = Math.round((M.monde.soc[id] + d) * 1000) / 1000; if (M.monde.rep[id] != null) M.monde.rep[id] = Math.min(95, M.monde.rep[id] + plus); } }
    if (act && M.manager) Q().message(M, `${C.nom} : ${d >= 0.35 ? 'une grande saison pour le continent' : 'le continent progresse'}`, `Réputation moyenne des clubs : ${W.fr1(DEPART[c] + X[c])} (${W.fr1(DEPART[c])} au départ). L'Europe est à ${W.fr1(DEPART.eu)}.\n\n${plus ? 'Tous les clubs du continent gagnent un point de réputation : droits télé, sponsors et recrues suivent. ' : ''}Tes titres, le Mondial des clubs et la Coupe du monde accélèrent le mouvement.`, 'europe');
  }
}

/* un club d'un autre continent, lisible par les écrans (nom, blason, ville) : jamais enregistré */
const LEGERS = {};
function preparerLegers(){   // tous d'un coup, puis dans la langue choisie (QM.nommer les suit ensuite, comme les autres clubs)
  for (const d of D.CLUBS) LEGERS[d[0]] = {id:d[0], nom:d[1], ville:d[2], nat:d[3], ligue:d[4], rep:d[5], couleurs:[d[6], d[7]], stade:d[8], sigle:d[2].normalize('NFD').replace(/[^\w]/g, '').slice(0, 3).toUpperCase(), effectif:[], leger:true};
  Q().nommer({});
}
function clubLeger(M, id){
  if (!DEF[id]) return null;
  if (!LEGERS[id]) preparerLegers();
  const c = LEGERS[id]; c.rep = rep(M, id); return c;
}
const tousLegers = () => Object.values(LEGERS);

/* ---------- championnats légers ---------- */
const CACHE = new Map();
const memo = (cle, f) => { if (!CACHE.has(cle)){ if (CACHE.size > 400) CACHE.clear(); CACHE.set(cle, f()); } return CACHE.get(cle); };
const empreinte = (M, ids) => ids.reduce((h, id) => (h * 31 + Math.round(rep(M, id) * 10)) >>> 0, 7);
function score(r, d, total, ecart){
  const t = Math.max(8, total + r.gauss() * ecart), a = Math.max(0, Math.round((t + d) / 2)), b = Math.max(0, Math.round((t - d) / 2));
  return [a, b];
}
function matchClubs(r, fa, fb, dom){
  const [a, b] = score(r, MOD.pente * (fa - fb) + (dom ? MOD.dom : 0) + r.gauss() * MOD.bruit, MOD.total, MOD.ecartTotal), vif = r() < 0.49 + MOD.vif * (fa - fb) ? 0 : 1;
  return {score:[a * 10 + (vif ? 0 : P.vif), b * 10 + (vif ? P.vif : 0)], vif};
}
function matchNations(r, fa, fb){
  const [a, b] = score(r, MOD.natPente * (fa - fb) + r.gauss() * MOD.natBruit, MOD.natTotal, MOD.natEcart), vif = r() < 0.5 + 0.05 * (fa - fb) ? 0 : 1;
  return {score:[a * 10 + (vif ? 0 : P.vif), b * 10 + (vif ? P.vif : 0)], vif};
}
/* toutes les journées d'un championnat léger */
function saisonLigue(M, an, lg){
  const ids = CLUBS_LIGUE[lg] || [];
  return memo(`l:${M.graine}:${an}:${lg}:${empreinte(M, ids)}`, () => {
    const r = rng(M, an, lg), f = Object.fromEntries(ids.map(id => [id, rep(M, id) + r.gauss() * MOD.forme]));
    return Q().roundRobin(ids, r).map(t => t.map(([a, b]) => ({dom:a, ext:b, ...matchClubs(r, f[a], f[b], true)})));
  });
}
const ligneVide = id => ({id, j:0, g:0, n:0, p:0, pm:0, pe:0, vifs:0, pts:0, forme:[]});
function ajouter(T, m){
  const [sa, sb] = m.score;
  for (const [x, s1, s2, k] of [[T[m.dom], sa, sb, 0], [T[m.ext], sb, sa, 1]]){ if (!x) continue;
    x.j++; x.pm += s1; x.pe += s2; if (m.vif === k) x.vifs++;
    const r = s1 > s2 ? 'g' : s1 < s2 ? 'p' : 'n'; x[r]++; x.pts += r === 'g' ? P.victoire : r === 'n' ? P.nul : 0;
    x.forme.push(r === 'g' ? 'V' : r === 'p' ? 'D' : 'N'); if (x.forme.length > 5) x.forme.shift(); }
}
const trier = T => Object.values(T).sort((a, b) => b.pts - a.pts || (b.pm - b.pe) - (a.pm - a.pe) || b.pm - a.pm || b.vifs - a.vifs || String(a.id).localeCompare(b.id));
const journees = M => M.calendrier.filter((s, i) => s.type === 'ligue' && i < M.semaine).length;
const fini = (M, test) => { const L = M.calendrier.map((s, i) => [s, i]).filter(([s]) => test(s)); return L.length > 0 && L.every(([, i]) => i < M.semaine); };
function table(M, lg, j){
  const n = j == null ? journees(M) : j, T = Object.fromEntries((CLUBS_LIGUE[lg] || []).map(id => [id, ligneVide(id)]));
  saisonLigue(M, M.saison, lg).slice(0, n).forEach(t => t.forEach(m => ajouter(T, m)));
  return n ? trier(T) : Object.values(T).sort((a, b) => rep(M, b.id) - rep(M, a.id));
}
const journee = (M, lg, j) => saisonLigue(M, M.saison, lg)[j - 1] || [];

/* ---------- coupes continentales de clubs (lot 4) : même formule que la Ligue des Anneaux ---------- */
const PAIRES = [[[0, 1], [2, 3]], [[2, 0], [1, 3]], [[0, 3], [1, 2]]];
function coupe(M, cont){
  const an = M.saison, C = W.continent(cont), tous = C.ligues.flatMap(l => CLUBS_LIGUE[l]), rg = M.monde.rangs && M.monde.rangs.s === an - 1 ? M.monde.rangs.l : null;
  const h = M.monde.hist[M.monde.hist.length - 1], tenant = h && h.s === an - 1 && h.k[cont] ? h.k[cont][0] : null;
  return memo(`c:${M.graine}:${an}:${cont}:${empreinte(M, tous)}:${rg ? 1 : 0}:${tenant}`, () => {
    const r = rng(M, an, 'coupe', cont), qual = [];
    for (const l of C.ligues){ const o = (rg && rg[l]) || CLUBS_LIGUE[l].slice().sort((a, b) => rep(M, b) - rep(M, a)), q = o.slice(0, 4); if (tenant && DEF[tenant][4] === l && !q.includes(tenant)) q[3] = tenant; qual.push(...q); }
    const f = Object.fromEntries(qual.map(id => [id, rep(M, id) + r.gauss() * MOD.forme])), groupes = QME.tirage({graine:Q().melange(M.graine, cont), saison:an, clubs:Object.fromEntries(qual.map(id => [id, {rep:rep(M, id), ligue:DEF[id][4]}]))}, qual);
    const matchs = [], jouer = (tour, j, a, b, x) => { const m = {tour, j, dom:a, ext:b, ...matchClubs(r, f[a], f[b], !(x && x.neutre)), ...(x || {})}; matchs.push(m); return m; };
    for (const [k, L] of Object.entries(groupes)) [...PAIRES, ...PAIRES.map(t => t.map(([a, b]) => [b, a]))].forEach((t, i) => t.forEach(([a, b]) => jouer('g' + (i + 1), QME.J_GROUPES[i], L[a], L[b], {groupe:k})));
    const cl = Object.fromEntries(Object.entries(groupes).map(([k, L]) => { const T = Object.fromEntries(L.map(id => [id, ligneVide(id)])); matchs.filter(m => m.groupe === k).forEach(m => ajouter(T, m)); return [k, trier(T).map(x => x.id)]; }));
    const G = Object.keys(cl), qf = []; for (let i = 0; i < G.length; i += 2){ const A = cl[G[i]], B = cl[G[i + 1]]; qf.push([A[0], B[1]], [B[0], A[1]]); }
    const double = (tour, J, [a, b]) => { const L = [jouer(tour + '1', J[0], b, a), jouer(tour + '2', J[1], a, b)], tot = id => L.reduce((s, m) => s + m.score[m.dom === id ? 0 : 1], 0), v = id => L.filter(m => (m.dom === id) === (m.vif === 0)).length;
      return (tot(a) - tot(b) || v(a) - v(b) || f[a] - f[b]) >= 0 ? a : b; };
    const w = qf.map(p => double('qf', QME.J_QUARTS, p)), sf = [[w[0], w[1]], [w[2], w[3]]], fin = sf.map(p => double('sf', QME.J_DEMIS, p)), mf = jouer('f', 99, fin[0], fin[1], {neutre:true});
    const v = mf.score[0] > mf.score[1] || (mf.score[0] === mf.score[1] && mf.vif === 0) ? fin[0] : fin[1];
    return {cont, saison:an, qual, groupes, matchs, tours:{qf, sf, f:fin}, v, f:v === fin[0] ? fin[1] : fin[0], score:mf.score};
  });
}
/* ce que l'on sait de la coupe à la date d'aujourd'hui */
function coupeVue(M, cont){
  const K = coupe(M, cont), j = journees(M), finale = fini(M, s => s.type === 'europe' && !s.comp), joue = m => m.tour === 'f' ? finale : m.j <= j;
  const T = Object.fromEntries(Object.entries(K.groupes).map(([k, L]) => { const X = Object.fromEntries(L.map(id => [id, ligneVide(id)])); K.matchs.filter(m => m.groupe === k && joue(m)).forEach(m => ajouter(X, m)); return [k, trier(X)]; }));
  const tours = []; if (j >= QME.J_GROUPES[5]) tours.push(['qf', K.tours.qf]); if (j >= QME.J_QUARTS[1]) tours.push(['sf', K.tours.sf]); if (j >= QME.J_DEMIS[1]) tours.push(['f', [K.tours.f]]);
  return {nom:W.continent(cont).coupe, qual:K.qual, groupes:T, tours:tours.map(([e, L]) => [e, L.map(([a, b]) => ({a, b, matchs:K.matchs.filter(m => m.tour.startsWith(e) && joue(m) && [m.dom, m.ext].includes(a) && [m.dom, m.ext].includes(b))}))]),
    vainqueur:finale ? K.v : null, finaliste:finale ? K.f : null, score:finale ? K.score : null};
}

/* ---------- sélections : force et coupes des nations des autres continents (lot 5) ---------- */
function forceLegere(M, n){
  const demi = ecartDe(M, W.continentDeNation(n)) / 2;   // v195 : entre sélections, l'écart des continents ne compte que pour moitié
  const L = D.CLUBS.filter(d => d[3] === n && d[4] !== 'reserve').map(d => rep(M, d[0]) + demi).sort((a, b) => b - a).slice(0, 3); while (L.length < 3) L.push(38);
  return 10.23 + 0.042 * (L[0] + L[1] + L[2]) / 3 + rng(M, M.saison, 'force', n).gauss() * 0.3;
}
/* le niveau réel des sélections monte avec les saisons : écart moyen entre force réelle et force légère sur le continent actif, reporté sur les autres */
const decalage = M => D.SELECTIONS.reduce((t, n) => t + QMN.force(M, n) - forceLegere(M, n), 0) / D.SELECTIONS.length;
const force = (M, n) => D.SELECTIONS.includes(n) ? QMN.force(M, n) : forceLegere(M, n) + ((M.cdm && M.cdm.saison === M.saison && M.cdm.dec) || 0);
const melanger = (L, r) => { L = L.slice(); for (let i = L.length - 1; i > 0; i--){ const k = Math.floor(r() * (i + 1)); [L[i], L[k]] = [L[k], L[i]]; } return L; };
const gagnant = m => { const s = m.score || (m.res && m.res.score), v = m.score ? m.vif : m.res && m.res.vif; return !s ? null : s[0] > s[1] || (s[0] === s[1] && v !== 1) ? m.dom : m.ext; };
const ETAPES_LDN = ['g1', 'g2', 'g3', 'g4', 'g5', 'qf', 'sf', 'f'];
function nations(M, cont){
  const L = W.NATIONS_DE[cont], F = Object.fromEntries(L.map(n => [n, forceLegere(M, n)]));
  return memo(`n:${M.graine}:${M.saison}:${cont}:${Math.round(Object.values(F).reduce((a, b) => a + b, 0) * 1e4)}`, () => {
    const r = rng(M, M.saison, 'nations', cont), ordre = L.slice().sort((a, b) => F[b] - F[a]), G = {A:[], B:[], C:[], D:[]};
    for (let p = 0; p * 4 < ordre.length; p++){ const places = melanger(Object.keys(G).filter(g => G[g].length === p), r); melanger(ordre.slice(p * 4, p * 4 + 4), r).forEach((n, i) => G[places[i]].push(n)); }
    const matchs = [], jouer = (etape, a, b, x) => { const m = {etape, dom:a, ext:b, ...matchNations(r, F[a], F[b]), ...(x || {})}; matchs.push(m); return m; };
    for (const [g, X] of Object.entries(G)){ const I = X.length % 2 ? [...X, null] : X; Q().roundRobin(I, r).slice(0, I.length - 1).forEach((t, k) => t.forEach(([a, b]) => { if (a && b) jouer('g' + (k + 1), a, b, {groupe:g}); })); }
    const cl = Object.fromEntries(Object.entries(G).map(([g, X]) => { const T = Object.fromEntries(X.map(n => [n, ligneVide(n)])); matchs.filter(m => m.groupe === g).forEach(m => ajouter(T, m)); return [g, trier(T).map(x => x.id)]; }));
    const w = [[cl.A[0], cl.B[1]], [cl.B[0], cl.A[1]], [cl.C[0], cl.D[1]], [cl.D[0], cl.C[1]]].map(([a, b]) => gagnant(jouer('qf', a, b)));
    const s = [[w[0], w[1]], [w[2], w[3]]].map(([a, b]) => gagnant(jouer('sf', a, b))), mf = jouer('f', s[0], s[1], {neutre:true}), v = gagnant(mf);
    return {cont, groupes:G, matchs, v, f:v === s[0] ? s[1] : s[0], sf:w.filter(x => !s.includes(x)), score:mf.score};
  });
}
function nationsVue(M, cont){
  if (!QMN.aLdn(M.saison)) return null;
  const faites = new Set(M.calendrier.filter((s, i) => s.comp === 'ldn' && i < M.semaine).map(s => s.etape)), K = nations(M, cont), vues = K.matchs.filter(m => faites.has(m.etape));
  return {nom:W.continent(cont).nations, commence:faites.size > 0, vainqueur:faites.has('f') ? K.v : null, finaliste:faites.has('f') ? K.f : null,
    groupes:Object.entries(K.groupes).map(([g, X]) => { const T = Object.fromEntries(X.map(n => [n, ligneVide(n)])); vues.filter(m => m.groupe === g).forEach(m => ajouter(T, m)); return [g, trier(T)]; }),
    tours:['qf', 'sf', 'f'].filter(e => faites.has(ETAPES_LDN[ETAPES_LDN.indexOf(e) - 1])).map(e => [e, K.matchs.filter(m => m.etape === e).map(m => faites.has(e) ? m : {...m, score:null, vif:null})])};
}

/* ---------- Coupe du monde ---------- */
const CDM = {nom:'Coupe du monde', premiere:2028, tous:4, places:{eu:6, am:4, af:3, ao:3}, etapes:{g1:'Groupes · journée 1', g2:'Groupes · journée 2', g3:'Groupes · journée 3', qf:'Quarts de finale', sf:'Demi-finales', f:'Finale'}};
const aCdm = an => an + 1 >= CDM.premiere && (an + 1 - CDM.premiere) % CDM.tous === 0;
/* les 16 : par continent, le dernier carré de la dernière coupe des nations, puis les sélections les plus fortes */
function qualifiesCdm(M){
  const out = {};
  for (const [c, n] of Object.entries(CDM.places)){
    const K = M.monde.nat[c], carre = K ? [K.v, K.f, ...(K.sf || [])] : [], f = Object.fromEntries(W.NATIONS_DE[c].map(x => [x, force(M, x)])), tri = L => L.slice().sort((a, b) => f[b] - f[a]);
    out[c] = [...carre.slice(0, 2), ...tri(carre.slice(2)), ...tri(W.NATIONS_DE[c].filter(x => !carre.includes(x)))].filter(Boolean).slice(0, n);
  }
  return out;
}
function tirageCdm(M, qual){
  const r = rng(M, M.saison, 'cdm'), L = Object.values(qual).flat(), f = Object.fromEntries(L.map(n => [n, force(M, n)])), ordre = L.slice().sort((a, b) => f[b] - f[a]), c = n => W.continentDeNation(n);
  let G; for (let essai = 0; essai < 400; essai++){
    G = {A:[], B:[], C:[], D:[]};
    for (let p = 0; p < 4; p++) melanger(ordre.slice(p * 4, p * 4 + 4), r).forEach((n, i) => G['ABCD'[i]].push(n));
    if (Object.values(G).every(X => X.every(n => X.filter(k => c(k) === c(n)).length <= (c(n) === 'eu' ? 2 : 1)))) break;
  }
  return G;
}
/* remplace la trêve de juin par les six semaines de la Coupe du monde (nouvelle saison, ou saison en cours si juin n'est pas passé) */
function poserCdm(M, S, depuis){
  if (!aCdm(M.saison) || S.some(s => s.comp === 'cdm') || !M.monde) return false;
  const i = S.findIndex(s => s.comp === 'ami' && s.fen === 4), k = S.findIndex(s => s.type === 'bilan'); if (i < 0 || k !== i + 1 || i < depuis) return false;
  const qual = qualifiesCdm(M), G = tirageCdm(M, qual), sem = 7 * 864e5, d0 = S[i].date - sem;
  const L = Object.keys(CDM.etapes).map((etape, x) => ({date:d0 + x * sem, type:'sixn', comp:'cdm', etape, matchs:[]}));
  for (const [g, X] of Object.entries(G)) [[[0, 1], [2, 3]], [[2, 0], [3, 1]], [[0, 3], [1, 2]]].forEach((t, x) => t.forEach(([a, b]) => L[x].matchs.push({id:`${M.saison}-cdm-g${x + 1}-${X[a]}`, ligue:'sixn', comp:'cdm', etape:'g' + (x + 1), groupe:g, dom:X[a], ext:X[b], neutre:true, res:null})));
  M.cdm = {saison:M.saison, dec:Math.round(decalage(M) * 100) / 100, qual, groupes:G, sortie:Object.fromEntries(Object.values(G).flat().map(n => [n, 'g'])), vainqueur:null, finaliste:null};
  S.splice(i, 1, ...L); S[S.length - 1].date = d0 + 6 * sem;
  return true;
}
/* juste avant la Coupe du monde : le niveau des sélections lointaines est recalé sur celui du moment */
function recalerCdm(M){
  if (!M.cdm || M.cdm.saison !== M.saison || M.cdm.cale) return;
  M.cdm.cale = 1; M.cdm.dec = Math.round(decalage(M) * 100) / 100;
  for (const n of Object.keys(M.cdm.sortie)) for (let i = 0; i < POSTES_X.length; i++) delete M.joueurs[`x${M.saison % 100}${n}${i}`];
}
const semCdm = (M, e) => M.calendrier.find(s => s.comp === 'cdm' && s.etape === e);
function tableCdm(M, g){
  const T = Object.fromEntries(M.cdm.groupes[g].map(n => [n, ligneVide(n)]));
  for (const s of M.calendrier) if (s.comp === 'cdm') for (const m of s.matchs) if (m.groupe === g && m.res) ajouter(T, {dom:m.dom, ext:m.ext, score:m.res.score, vif:m.res.vif});
  return trier(T);
}
const msg = (M, t, c, q) => { if (M.manager) Q().message(M, t, c, q || 'sixn'); };
const moiN = M => M.manager && M.manager.selection ? M.manager.selection.nat : null;
function semaineCdm(M, S){
  const C = M.cdm; if (!C || !S || S.comp !== 'cdm') return;
  const ligne = m => `| [[${m.dom}]] ${nomN(m.dom)} | ${m.res.score[0]}–${m.res.score[1]} | ${nomN(m.ext)} [[${m.ext}]]`, affiche = m => `| [[${m.dom}]] ${nomN(m.dom)} | contre | ${nomN(m.ext)} [[${m.ext}]]`, n = moiN(M);
  const remplir = (e, L) => { const s = semCdm(M, e); if (s && !s.matchs.length) for (const [a, b] of L) s.matchs.push({id:`${M.saison}-cdm-${e}-${a}`, ligue:'sixn', comp:'cdm', etape:e, dom:a, ext:b, neutre:true, res:null}); return s.matchs.map(affiche).join('\n'); };
  if (S.etape === 'g3'){
    const T = Object.fromEntries(Object.keys(C.groupes).map(g => [g, tableCdm(M, g).map(x => x.id)]));
    for (const L of Object.values(T)) for (const x of L.slice(0, 2)) C.sortie[x] = 'qf';
    const q = remplir('qf', [[T.A[0], T.B[1]], [T.B[0], T.A[1]], [T.C[0], T.D[1]], [T.D[0], T.C[1]]]);
    msg(M, `${CDM.nom} : les quarts de finale`, `${n && C.sortie[n] ? `${nomN(n)} ${C.sortie[n] === 'qf' ? 'est en quarts' : 'est éliminée'}.\n\n` : ''}${q}`);
  } else if (S.etape === 'qf' || S.etape === 'sf'){
    const w = S.matchs.map(gagnant), suiv = S.etape === 'qf' ? 'sf' : 'f'; w.forEach(x => { C.sortie[x] = suiv; });
    const q = remplir(suiv, suiv === 'sf' ? [[w[0], w[1]], [w[2], w[3]]] : [[w[0], w[1]]]);
    msg(M, `${CDM.nom} : ${CDM.etapes[S.etape].toLowerCase()}`, `## Résultats\n${S.matchs.filter(m => m.res).map(ligne).join('\n')}\n\n## ${CDM.etapes[suiv]}\n${q}`);
  } else if (S.etape === 'f'){
    const m = S.matchs[0], v = gagnant(m), f = v === m.dom ? m.ext : m.dom;
    C.vainqueur = v; C.finaliste = f; C.sortie[v] = 'v'; C.sortie[f] = 'f';
    (M.cdmHist = M.cdmHist || []).push({saison:M.saison, v, f, score:m.res.score.slice()});
    msg(M, `${nomN(v)} championne du monde`, `## Finale\n${ligne(m)}\n\n[[${v}]] ${nomN(v)} remporte la ${CDM.nom}${m.res.score[0] === m.res.score[1] ? ' grâce au vif d\'or' : ''}.`);
    if (R() && R().donner) for (const j of Object.values(M.joueurs)) if (j.nat === v && j.nS && j.nS.s === M.saison && j.nS.cdm) R().donner(M, j, 'cm', 'cdm');
  }
  bilanCdm(M, S);
}
/* le sélectionneur est jugé sur la Coupe du monde, comme sur la coupe des nations */
function bilanCdm(M, S){
  const mg = M.manager, sel = mg && mg.selection, C = M.cdm; if (!sel || !C.sortie[sel.nat] || sel.bilanCdm === M.saison) return;
  const so = C.sortie[sel.nat], e = S.etape; if (!(e === 'f' || (e === 'g3' && so === 'g') || (e === 'qf' && so === 'qf') || (e === 'sf' && so === 'sf'))) return;
  if (root.QMC && root.QMC.mandat) root.QMC.noterTournoi(root.QMC.mandat(M), 'cm', M.saison, so);   // v212 : palmarès du sélectionneur
  sel.bilanCdm = M.saison;
  const rang = {v:1, f:2, sf:4, qf:8, g:16}[so], F = Object.keys(C.sortie).map(n => [n, force(M, n)]).sort((a, b) => b[1] - a[1]).findIndex(x => x[0] === sel.nat) + 1, vise = F <= 2 ? 2 : F <= 5 ? 4 : F <= 10 ? 8 : 16, bien = rang <= vise;
  mg.rep = Math.round(borne(mg.rep + (bien ? 3 : 0) + (rang === 1 ? 6 : 0), 1, 100) * 10) / 10;
  msg(M, `${CDM.nom} : ${bien ? 'contrat rempli' : 'la fédération espérait mieux'}`, `${nomN(sel.nat)} ${{v:'est championne du monde', f:'perd en finale', sf:'s\'arrête en demi-finale', qf:'s\'arrête en quarts', g:'sort dès les groupes'}[so]}. ${bien ? 'La fédération te félicite.' : 'La fédération te garde malgré tout.'}`, 'carriere');
}
/* joueurs d'une sélection sans effectif dans cette partie : toujours les mêmes pour une saison donnée, jamais enregistrés, hors des listes du jeu */
const POSTES_X = ['A', 'G', 'B', 'B', 'P', 'P', 'P', 'A', 'G', 'B', 'P', 'P'];
function renforts(M, n){
  if (!D.NATIONS[n]) return [];
  const actif = D.SELECTIONS.includes(n); if (actif && Object.values(M.joueurs).filter(j => j.nat === n && j.club && !j.acad && !j.bless).length >= 12) return [];
  const pre = `x${M.saison % 100}${n}`;
  if (!M.joueurs[pre + 0]){
    const r = rng(M, M.saison, 'renforts', n), F = actif ? 10.6 : force(M, n);
    POSTES_X.forEach((p, i) => { const j = Q().creerJoueur(r, n, p, F + 0.02 - (i > 6 ? 0.9 : 0) + r.gauss() * 0.5, r.ent(20, 32), pre + i); j.etr = 1; j.num = i + 1;
      Object.defineProperty(M.joueurs, j.id, {value:j, enumerable:false, configurable:true, writable:true}); });
  }
  return POSTES_X.map((_, i) => M.joueurs[pre + i]);
}

/* ---------- Mondial des clubs (v195) : les vainqueurs des quatre coupes continentales ---------- */
/* Deux demi-finales le mercredi et la finale le samedi, sur terrain neutre, dans la semaine libre après la finale continentale. Ce sont des matchs
   « eu » (comp 'mc') : fatigue, suspensions et statistiques de coupe comme d'habitude. Les trois champions lointains sont de vrais clubs de 16 joueurs,
   recréés à l'identique d'après M.mondial.niv et jamais enregistrés (propriétés non énumérables de M.clubs et M.joueurs). */
const MC = {nom:'Mondial des clubs', court:'Mondial', primes:{participation:150000, finale:150000, titre:300000}, boost:7, ecart:1};
const estMc = m => !!m && m.comp === 'mc';
function poserSemainesMc(M, S, depuis){
  if (!M.monde || S.some(s => s.comp === 'mc')) return false;
  const i = S.findIndex(s => s.type === 'europe'); if (i < 0 || i < depuis) return false;
  S.splice(i + 1, 0, ...[['mc1', 4], ['mc2', 7]].map(([etape, j]) => ({date:S[i].date + j * 864e5, type:'europe', comp:'mc', etape, matchs:[]})));
  return true;
}
const semMc = (M, e) => M.calendrier.find(s => s.comp === 'mc' && s.etape === e);
const matchMc = (M, e, a, b) => { const S = semMc(M, e); S.matchs.push({id:`${M.saison}-${e}-${a}`, ligue:'eu', comp:'mc', tour:e, dom:a, ext:b, neutre:true, res:null, date:S.date}); };
/* niveau d'un club = moyenne de ses sept titulaires ; droite niveau / réputation sur les clubs du jeu et sur un club neuf (creerClub) */
const forceClub = (M, id) => { const c = Q().compoAuto(M, id), L = ['P', 'B', 'A', 'G'].flatMap(p => c[p].map(x => Q().note20(M.joueurs[x], p))); return L.reduce((a, b) => a + b, 0) / L.length; };
const droite = L => { const n = L.length, mx = L.reduce((t, x) => t + x[0], 0) / n, my = L.reduce((t, x) => t + x[1], 0) / n, b = L.reduce((t, x) => t + (x[0] - mx) * (x[1] - my), 0) / L.reduce((t, x) => t + (x[0] - mx) ** 2, 0); return [my - b * mx, b]; };
const coquille = (M, id, rp) => { const d = DEF[id], X = {clubs:{}, joueurs:{}, ligues:{[d[4]]:{clubs:[]}}, prochainId:1}; Q().creerClub(X, rng(M, M.saison, 'mondial', id), [...d.slice(0, 5), rp, ...d.slice(6)]); return X; };
let NEUF = null;   // droite d'un club neuf : mêmes graines pour tous, calculée une fois
const droiteNeuve = () => NEUF || (NEUF = droite([45, 55, 65, 75, 85].flatMap(rp => [1, 2, 3, 4].map(g => { const id = CLUBS_LIGUE.ja[g], X = coquille({graine:g * 101 + rp, saison:2026}, id, rp); return [rp, forceClub(X, id)]; }))));
function creerMondial(M){
  const E = M.europe; if (!E || E.saison !== M.saison || !E.vainqueur || !semMc(M, 'mc1') || (M.mondial && M.mondial.saison === M.saison)) return;
  oublierLointains(M);
  const qual = {[contDe(M)]:E.vainqueur}; for (const c of autres(M)) qual[c.id] = coupe(M, c.id).v;
  const L = Object.values(qual), [a, b] = droite(Object.values(M.clubs).map(c => [c.rep, forceClub(M, c.id)])), [a0, b0] = droiteNeuve(), niv = {};
  for (const id of L) if (!M.clubs[id]) niv[id] = Math.round((a + b * (rep(M, id) + MC.boost - MC.ecart * (ecartDe(M, W.continentDeClub(id)) - ecartDe(M, contDe(M)))) - a0) / b0 * 10) / 10;   // boost : un champion vaut mieux que sa réputation ; ecart : l'avance d'un continent sur l'autre pèse double, et s'efface avec l'essor
  const o = melanger(L, rng(M, M.saison, 'mondial')), demis = [[o[0], o[1]], [o[2], o[3]]], u = M.manager && M.manager.club;
  M.mondial = {saison:M.saison, qual, niv, rep:Object.fromEntries(Object.keys(niv).map(id => [id, rep(M, id)])), etat:etatMoyen(M), demis, vainqueur:null, finaliste:null};
  clubsLointains(M); demis.forEach(([x, y]) => matchMc(M, 'mc1', x, y));
  QMC.compter(M.clubs[E.vainqueur], 'rec', 'europe', MC.primes.participation);
  msg(M, `${MC.nom} : ${u && u === E.vainqueur ? 'tu y es !' : 'les demi-finales'}`, `${u && u === E.vainqueur ? `Ton titre t'ouvre le ${MC.nom}. Prime : ${QMC.euros(MC.primes.participation)}.\n\n` : ''}## Les quatre champions\n${W.CONTINENTS.map(c => `- [[c:${qual[c.id]}]] ${nomCl(M, qual[c.id])} (${c.coupe})`).join('\n')}\n\n## Demi-finales, mercredi, sur terrain neutre\n${demis.map(([x, y]) => `- [[c:${x}]] ${nomCl(M, x)} contre ${nomCl(M, y)} [[c:${y}]]`).join('\n')}\n\nFinale samedi.`, 'europe');
}
const nomCl = (M, id) => (M.clubs[id] || clubLeger(M, id) || {nom:id}).nom;
/* fin de saison : les champions lointains arrivent aussi fatigués, en forme et rodés que la moyenne des clubs du jeu */
function etatMoyen(M){
  const C = Object.values(M.clubs), J = C.flatMap(c => ['P', 'B', 'A', 'G'].flatMap(p => ((c.compo || {})[p] || []).map(id => M.joueurs[id]))).filter(Boolean), m = (L, f) => Math.round(L.reduce((t, x) => t + f(x), 0) / L.length * 10) / 10;
  return {fat:Math.round(m(J, j => j.fat || 0)), charge:m(J, j => j.charge || 0), forme:m(J, j => j.forme), moral:Math.round(m(J, j => j.moral)), usure:m(C, c => c.usure ?? 100), cohesion:m(C, c => c.cohesion ?? 70)};
}
function oublierLointains(M){
  for (const id of Object.getOwnPropertyNames(M.clubs)) if (M.clubs[id].etr){ for (const x of M.clubs[id].effectif) delete M.joueurs[x]; delete M.clubs[id]; }
}
function clubsLointains(M){
  const K = M.mondial; if (!K || K.saison !== M.saison) return;
  for (const id of Object.keys(K.niv)){
    if (M.clubs[id]) continue;
    const X = coquille(M, id, K.niv[id]), c = X.clubs[id], l = clubLeger(M, id), pre = `c${M.saison % 100}${id}`;
    c.effectif = c.effectif.map((x, i) => { const j = X.joueurs[x]; j.id = pre + i; j.etr = 1; for (const k of ['fat', 'charge', 'forme', 'moral']) j[k] = K.etat[k]; Object.defineProperty(M.joueurs, j.id, {value:j, enumerable:false, configurable:true, writable:true}); return j.id; });
    Object.assign(c, {etr:1, rep:K.rep[id], nom:l.nom, ville:l.ville, sigle:l.sigle, compo:null, usure:K.etat.usure, cohesion:K.etat.cohesion});
    /* tactique rodée, staff, installations et balais d'un club du jeu de même réputation */
    const mod = Object.values(M.clubs).sort((x, y) => Math.abs(x.rep - K.rep[id]) - Math.abs(y.rep - K.rep[id]) || x.id.localeCompare(y.id))[0];
    for (const k of ['tactique', 'plansIA', 'maitrise', 'histS', 'histT', 'staff', 'inst', 'amel', 'entrainement', 'balai']) if (mod[k] != null) c[k] = JSON.parse(JSON.stringify(mod[k]));
    Object.defineProperty(M.clubs, id, {value:c, enumerable:false, configurable:true, writable:true});
  }
}
function semaineMc(M, S){
  const K = M.mondial, u = M.manager && M.manager.club; if (!K || K.saison !== M.saison) return;
  const moi = u && Object.values(K.qual).includes(u), ligne = m => `| [[c:${m.dom}]] ${nomCl(M, m.dom)} | ${m.res.score[0]}–${m.res.score[1]} | ${nomCl(M, m.ext)} [[c:${m.ext}]]`;
  if (S.etape === 'mc1' && !semMc(M, 'mc2').matchs.length){
    const w = S.matchs.map(gagnant); matchMc(M, 'mc2', w[0], w[1]); K.finale = w;
    for (const id of w) if (!K.niv[id]) QMC.compter(M.clubs[id], 'rec', 'europe', MC.primes.finale);
    msg(M, `${MC.nom} : ${moi ? (w.includes(u) ? 'en finale !' : 'éliminé en demi-finale') : 'la finale'}`, `## Demi-finales\n${S.matchs.map(ligne).join('\n')}\n\n## Finale samedi\n[[c:${w[0]}]] ${nomCl(M, w[0])} contre ${nomCl(M, w[1])} [[c:${w[1]}]]${w.includes(u) ? `\n\nPrime : ${QMC.euros(MC.primes.finale)}.` : ''}`, 'europe');
  } else if (S.etape === 'mc2' && !K.vainqueur && S.matchs[0]){
    const m = S.matchs[0], v = gagnant(m), f = v === m.dom ? m.ext : m.dom; K.vainqueur = v; K.finaliste = f;
    (M.mondialHist = M.mondialHist || []).push({saison:M.saison, v, f, score:m.res.score.slice()}); if (M.mondialHist.length > 40) M.mondialHist.shift();
    if (!K.niv[v]){
      QMC.compter(M.clubs[v], 'rec', 'europe', MC.primes.titre);
      if (R() && R().donner) for (const id of M.clubs[v].effectif){ const j = M.joueurs[id]; if (j && j.saison && j.saison.em) R().donner(M, j, 'mc', 'eu'); }
      if (v === u){ M.manager.rep = Math.round(borne(M.manager.rep + 4, 1, 100) * 10) / 10; (M.manager.prix || (M.manager.prix = [])).push([M.saison, 'mc', 'eu', null, v]); }
    }
    msg(M, `${nomCl(M, v)} champion du monde des clubs`, `## Finale\n${ligne(m)}\n\n${v === u ? `Tu remportes le ${MC.nom} ! Prime : ${QMC.euros(MC.primes.titre)}.` : `[[c:${v}]] ${nomCl(M, v)} remporte le ${MC.nom}${m.res.score[0] === m.res.score[1] ? ' grâce au vif d\'or' : ''}.`}`, 'europe');
  }
}

/* ---------- fin de saison : palmarès du monde, réputations, rangs ---------- */
function repSuivante(M, ids, ordre){   // même règle que les clubs du continent actif (qm27-carriere.js, reputations)
  const att = ids.slice().sort((a, b) => rep(M, b) - rep(M, a)), out = {};
  ordre.forEach((id, k) => { const av = rep(M, id), soc = socle(M, id), x = av + borne((att.indexOf(id) - k) * 0.5, -4, 6) + (k === 0 ? 2 : 0), n = Math.round(borne(x + (soc - x) * 0.15, 30, 95)), e = n - soc;
    out[id] = n; if (Math.abs(e) > 8) M.monde.soc[id] = Math.round((soc + (e - Math.sign(e) * 8) * 0.1) * 10) / 10; });
  return out;
}
function cloreSaison(M){
  if (!assurer(M) || (M.monde.hist.length && M.monde.hist[M.monde.hist.length - 1].s === M.saison)) return;
  const an = M.saison, e = {s:an, c:{}, k:{}, n:{}}, rangs = {}, reps = {}, act = contDe(M);
  for (const l of Object.values(M.ligues)){ const o = Q().classement(M, l.id).map(x => x.id); e.c[l.id] = o[0]; rangs[l.id] = o; }
  const hk = (M.europeHist || []).find(x => x.saison === an), hn = (M.ldnHist || []).find(x => x.saison === an), hw = (M.cdmHist || []).find(x => x.saison === an);
  if (hk) e.k[act] = [hk.v, hk.f, ...hk.score]; if (hw) e.w = [hw.v, hw.f, ...hw.score];
  const hm = (M.mondialHist || []).find(x => x.saison === an); if (hm) e.m = [hm.v, hm.f, ...hm.score];
  if (hn){ e.n[act] = [hn.v, hn.f, ...hn.score]; M.monde.nat[act] = {s:an, v:hn.v, f:hn.f, sf:Object.entries((M.ldn && M.ldn.saison === an && M.ldn.sortie) || {}).filter(x => x[1] === 'sf').map(x => x[0])}; }
  for (const c of autres(M)){
    const K = coupe(M, c.id); e.k[c.id] = [K.v, K.f, ...K.score];
    if (QMN.aLdn(an)){ const N = nations(M, c.id); e.n[c.id] = [N.v, N.f, ...N.score]; M.monde.nat[c.id] = {s:an, v:N.v, f:N.f, sf:N.sf}; }
    for (const l of c.ligues){ const o = table(M, l, 30).map(x => x.id); e.c[l] = o[0]; rangs[l] = o; Object.assign(reps, repSuivante(M, CLUBS_LIGUE[l], o)); }
  }
  Object.assign(M.monde.rep, reps); M.monde.rangs = {s:an, l:rangs};
  M.monde.hist.push(e); if (M.monde.hist.length > 40) M.monde.hist.shift();
}
/* le courrier du bilan : les champions des autres continents */
function bilanMonde(M){
  if (!M.manager || !assurer(M)) return;
  const bloc = c => { const K = coupe(M, c.id), N = QMN.aLdn(M.saison) ? nations(M, c.id) : null, nc = id => clubLeger(M, id).nom;
    return `## ${c.nom}\n- [[c:${K.v}]] ${nc(K.v)} (${c.coupe})\n${c.ligues.map(l => { const id = table(M, l, 30)[0].id; return `- [[c:${id}]] ${nc(id)} (${W.ligue(l).court})`; }).join('\n')}${N ? `\n- [[${N.v}]] ${nomN(N.v)} (${c.nations})` : ''}`; };
  msg(M, 'La saison dans le monde', autres(M).map(bloc).join('\n\n'), 'europe');
}

/* ---------- entraîner sur un autre continent ---------- */
const offresMonde = M => (M.manager.offresMonde || (M.manager.offresMonde = []));
function proposerMonde(M, r){
  const mg = M.manager, U = mg.club && M.clubs[mg.club], L = [];
  for (const c of autres(M)){
    const bas = Math.max(0, ecartDe(M, c.id) - ecartDe(M, contDe(M)));   // v195 : un continent moins réputé propose des clubs de même rang chez lui
    const C = c.ligues.flatMap(l => CLUBS_LIGUE[l]).filter(id => { const x = rep(M, id); return U ? x >= U.rep - 5 - bas && x <= mg.rep + 40 : x >= mg.rep - 30 && x <= mg.rep + 12; });
    if (C.length && (r() < 0.6 || !U)) L.push(r.choix(C));
  }
  if (!L.length) return;
  mg.offresMonde = L;
  msg(M, 'Le monde s\'intéresse à toi', `Pour la saison prochaine, ${L.length > 1 ? 'des clubs d\'autres continents cherchent' : 'un club d\'un autre continent cherche'} un entraîneur :\n\n${L.map(id => `- [[c:${id}]] ${clubLeger(M, id).nom}, ${clubLeger(M, id).ville} (${W.ligue(DEF[id][4]).nom}, réputation ${rep(M, id)})`).join('\n')}\n\nRéponse dans Plus › Carrière avant la fin de la saison. Tu finirais la saison ici, puis tu partirais.`, 'carriere');
}
function accepterMonde(M, id){
  const mg = M.manager; if (!offresMonde(M).includes(id)) return {ok:false, msg:'Offre expirée.'};
  mg.signe = {club:id, cont:W.continentDeClub(id)}; mg.offresMonde = []; const c = clubLeger(M, id);
  msg(M, `Accord avec ${c.nom}`, `Tu rejoindras ${c.ville} au début de la saison ${lab(M.saison + 1)}. D'ici là, tu termines ta saison${mg.club ? ' avec ton club' : ''}.`, 'carriere');
  return {ok:true, msg:`Accord avec ${c.nom} pour la saison prochaine`};
}
const refuserMonde = (M, id) => { M.manager.offresMonde = offresMonde(M).filter(x => x !== id); return {ok:true}; };
const annulerDepart = M => { M.manager.signe = null; return {ok:true, msg:'Tu restes sur ce continent'}; };
/* le départ : le continent quitté passe en mode léger, le nouveau reçoit ses effectifs ; le manager garde sa réputation, son palmarès, son profil et ses messages */
function partir(M){
  const mg = M.manager, s = mg.signe, an = M.saison, ancien = mg.club && M.clubs[mg.club] ? M.clubs[mg.club].nom : null;
  cloreSaison(M); if (root.QMC && root.QMC.cloreMandat) root.QMC.cloreMandat(M);   // v212 : le mandat de sélectionneur s'arrête là, son palmarès suit le manager
  for (const l of Object.values(M.ligues)) Object.assign(M.monde.rep, repSuivante(M, l.clubs.filter(id => DEF[id]), M.monde.rangs.l[l.id].filter(id => DEF[id])));
  const neuf = id => Object.keys(D.REMPLACE).find(k => D.REMPLACE[k] === id) || id;   // une partie d'avant v193 : Canterbury laisse sa place à Liverpool en mode léger
  for (const l of Object.keys(M.ligues)) M.monde.rangs.l[l] = M.monde.rangs.l[l].map(neuf);
  for (const c of Object.values(M.clubs)) if (c.socle != null) M.monde.soc[c.id] = c.socle;
  progresser(M);
  const H = M.monde.hist, de = k => H.filter(h => h[k][s.cont]).map(h => ({saison:h.s, v:h[k][s.cont][0], f:h[k][s.cont][1], score:h[k][s.cont].slice(2)}));
  const garde = {monde:M.monde, histo:M.histo, boite:M.boite, cdmHist:M.cdmHist, mondialHist:M.mondialHist, emplacement:M.emplacement, caves:M.caves, casier:(M.vest || {}).casier, hof:(M.prix || {}).hof};
  const avis = Object.fromEntries(Object.entries(M).filter(([k]) => /^avis/.test(k)));
  const N = Q().nouveauMonde(M.graine, {continent:s.cont, saison:an + 1, monde:M.monde, prochainId:M.prochainId, europeHist:de('k'), ldnHist:de('n'), europeRangs:{saison:an, ligues:Object.fromEntries(W.continent(s.cont).ligues.map(l => [l, M.monde.rangs.l[l]]))}});
  for (const c of Object.values(N.clubs)) c.socle = socle(N, c.id);
  Q().choisirClub(N, s.club, mg.nom);
  for (const p of mg.postes || []) if (p.fin == null) p.fin = an;
  N.manager = {...mg, club:s.club, objectif:N.manager.objectif, bilan:N.manager.bilan, confiance:60, postes:[...(mg.postes || []), ...N.manager.postes], offres:[], offresMonde:[], signe:null, selection:null, offreSel:null, selPassees:[]};
  Q().message(N, `Un nouveau continent : ${W.continent(s.cont).nom}`, `${ancien ? `Tu as quitté ${ancien}. ` : ''}Championnats, coupe continentale (${W.continent(s.cont).coupe}), sélections (${W.continent(s.cont).nations}) et mercato sont maintenant ceux de ton nouveau continent. Ta réputation, ton palmarès et ton profil te suivent. Tu peux toujours suivre les autres continents dans Classements.`, 'carriere');
  N.boite = [...N.boite, ...garde.boite].slice(0, 120); N.histo = garde.histo; if (garde.cdmHist) N.cdmHist = garde.cdmHist; if (garde.mondialHist) N.mondialHist = garde.mondialHist; N.emplacement = garde.emplacement;
  if (garde.caves) N.caves = {...garde.caves, ops:[], tickets:[], effets:[], paye:-1}; if (garde.casier && N.vest) N.vest.casier = garde.casier; else if (garde.casier && root.QMH) root.QMH.etat(N).casier = garde.casier;
  if (garde.hof && N.prix) N.prix.hof = garde.hof;
  for (const k of Object.keys(M)) delete M[k];
  Object.assign(M, N, avis); Q().nommer(M); assurer(M);
  return M;
}

/* ---------- branchements ---------- */
const base = {initMonde:QMC.initMonde, semaine:QMC.semaine, avantSaison:QMC.avantSaison, apresSaison:QMC.apresSaison, accepterPoste:QMC.accepterPoste};
Object.assign(QMC, {
  initMonde(M, r){ assurer(M); base.initMonde(M, r); },
  semaine(M, S){
    base.semaine(M, S); if (S && S.type === 'europe' && !S.comp){ recalerCdm(M); creerMondial(M); }
    if (!M.manager) return;
    if (S && S.type === 'ligue' && S.journee === 26 && !M.manager.signe) proposerMonde(M, rng(M, 'offres', M.saison));
  },
  apresSaison(M, r){ base.apresSaison(M, r); assurer(M); },
  avantSaison(M, r){ cloreSaison(M); oublierLointains(M); base.avantSaison(M, r); progresser(M); if (M.manager){ M.manager.offresMonde = []; M.manager.signe = null; } },
  accepterPoste(M, id){ const x = base.accepterPoste(M, id); if (x.ok) M.manager.signe = null; return x; },
});
const bQ = {terminerSemaine:Q().terminerSemaine, saisonSuivante:Q().saisonSuivante};
Q().terminerSemaine = function(M, ...a){ W.activer(contDe(M)); return bQ.terminerSemaine(M, ...a); };
Q().saisonSuivante = function(M){ W.activer(contDe(M)); if (M.manager && M.manager.signe && DEF[M.manager.signe.club]) return partir(M); return bQ.saisonSuivante(M); };
const bN = {apresSemaine:QMN.apresSemaine, titreSemaine:QMN.titreSemaine, titreMatch:QMN.titreMatch};
Object.assign(QMN, {
  apresSemaine(M, S){ if (S && S.comp === 'cdm') return semaineCdm(M, S); return bN.apresSemaine(M, S); },
  titreSemaine(S){ return S && S.comp === 'cdm' ? `${CDM.nom} · ${CDM.etapes[S.etape] || ''}` : bN.titreSemaine(S); },
  titreMatch(m){ return m && m.comp === 'cdm' ? `${CDM.nom} · ${m.groupe ? 'groupe ' + m.groupe + ', ' + CDM.etapes[m.etape].replace('Groupes · ', '') : CDM.etapes[m.etape]} · terrain neutre` : bN.titreMatch(m); },
});
if (R() && R().PRIX) { R().PRIX.cm = ['Champion du monde', 6]; R().PRIX.mc = ['Vainqueur du ' + MC.nom, 5]; }
/* libellés qui citent la coupe du continent : suivent l'activation */
W.surActivation(c => { const X = R() && R().PRIX; if (X){ if (X.ld) X.ld[0] = 'Vainqueur de la ' + c.coupe; if (X.ln) X.ln[0] = 'Vainqueur de la ' + c.nations; if (X.ee) X.ee[0] = `Équipe ${c.adj[1]} de l'année`; if (X.me) X.me[0] = `Manager ${c.adj[0]} de l'année`; } if (QMC.NOMS_REC) QMC.NOMS_REC.europe = c.coupe; });

Object.assign(W, {ESSOR, DEPART, essor, ecartDe, enEssor, progresser, qualite, fr1:x => (Math.round(x * 10) / 10).toLocaleString('fr-FR'), CDM, MC, estMc, creerMondial, semaineMc, poserSemainesMc, forceClub, MOD, assurer, contDe, autres, rep, clubLeger, tousLegers, table, journee, journees, saisonLigue, coupe, coupeVue, nations, nationsVue, force, forceLegere, aCdm, poserCdm, tableCdm, qualifiesCdm, renforts, cloreSaison, bilanMonde,
  offresMonde, proposerMonde, accepterMonde, refuserMonde, annulerDepart, partir, gagnant, CLUBS_LIGUE});
})(typeof window !== 'undefined' ? window : globalThis);
