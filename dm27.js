// mon-ecran-version: f6b71725
/* DM27 (v184, v190 : coupes, absences, entraînement, temps de jeu, mutations, rapport sur l'adversaire) — le monde et la saison, sans affichage : window.DM.
   Clubs et équipes du District du Tarn et de la R3 (DMD), joueurs inventés, calendrier aller-retour du dimanche, classements,
   semaine (le match de ton équipe au moteur détaillé, les autres au moteur rapide), blessures, cartons et suspensions purgées
   avec les matchs de l'équipe, président (objectif, confiance, limogeage), jeunes du club, finances simples, fin de saison
   (montées et descentes selon les règlements du District, R3 plafond du jeu), sauvegarde. */
(function(root){
'use strict';
const D = () => root.DMD, MM = () => root.DMM;
const VERSION = 1;
const {hasard, melange, borne} = root.DMM;

/* ---------- joueurs ---------- */
let IDX = null;
const idx = () => IDX || (IDX = Object.fromEntries(D().ATTRS.map((a, i) => [a[0], i])));
const nomJ = j => j ? `${j.p} ${j.n}` : '?';
function tirerNom(r){ const o = r.pondere(D().ORIGINES), N = D().NOMS[o]; return [r.choix(N.h), r.choix(N.n)]; }
function creerJoueur(M, r, poste, niveau, age, eqId){
  const A = D().ATTRS, P = D().POIDS[poste] || {}, a = A.map(([k, , g]) => {
    const w = P[k] || 0, gard = g === 'Gardien';
    let base = poste === 'G' ? (gard ? niveau - 1.6 : g === 'Technique' ? niveau - 3.5 : niveau - 1) : (gard ? 2.5 : niveau - 1.6);
    base += w * 0.55; return Math.round(borne(base + r.gauss() * 1.8, 1, 20));
  });
  let [p, n] = tirerNom(r); const pris = eqId && M.equipes[eqId] ? new Set(M.equipes[eqId].effectif.map(x => M.joueurs[x] && M.joueurs[x].n)) : null;
  for (let k = 0; pris && pris.has(n) && k < 6; k++) [p, n] = tirerNom(r);
  const id = 'j' + (M.prochainId++);
  const j = {id, p, n, age, poste, a, cache:{reg:r.ent(4, 18), frag:r.ent(4, 16), pot:0}, eq:eqId, num:0, metier:age < 19 ? r.choix(['Lycéen', 'Étudiant', 'Apprenti']) : r.choix(D().METIERS),
    energie:100, bless:null, susp:null, cj:0, s:statsSaison(), hist:[]};
  const ca = MM().note20(j, poste);
  j.cache.pot = Math.round(Math.max(ca, Math.min(20, ca + (age <= 18 ? 2 + r() * 6 : age <= 21 ? 1 + r() * 4 : age <= 24 ? r() * 2 : 0))) * 10) / 10;
  M.joueurs[id] = j; return j;
}
const statsSaison = () => ({j:0, tit:0, b:0, pd:0, min:0, notes:0, cj:0, cr:0});
const ageDepart = r => r.pondere([[18, 4], [19, 6], [20, 8], [21, 9], [22, 9], [23, 9], [24, 9], [25, 9], [26, 8], [27, 8], [28, 7], [29, 6], [30, 6], [31, 5], [32, 4], [33, 3], [34, 2], [35, 1.5], [36, 1]]);
const note = (j, poste) => Math.round(MM().note20(j, poste || j.poste) * 10) / 10;
/* v190 : un joueur absent cette semaine (travail, examens, famille) n'est pas disponible */
const absent = (M, j) => !!(j && j.abs && j.abs.sem === M.semaine && j.abs.saison === M.saison);
const dispo = (M, id) => { const j = M.joueurs[id]; return !!j && !j.bless && !(j.susp && j.susp.n > 0) && !absent(M, j); };

/* ---------- monde ---------- */
function nouveauMonde(graine){
  graine = (graine >>> 0) || (Date.now() >>> 0);
  const r = hasard(graine);
  const M = {v:VERSION, graine, saison:2026, semaine:0, joueurs:{}, clubs:{}, equipes:{}, poules:{}, calendrier:[], manager:null, boite:[], histo:[], prochainId:1, palmares:[]};
  for (const [cid, [nom, sigle, ext]] of Object.entries(D().CLUBS)) M.clubs[cid] = creerClub(cid, nom, sigle, ext, r);
  for (const [cid, num, div, poule] of D().EQUIPES) creerEquipe(M, r, cid, num, div, poule);
  for (const c of Object.values(M.clubs)) c.rep = repClub(M, c);
  M.calendrier = calendrierSaison(M, r);
  remettreClassements(M); lancerCoupes(M);
  return M;
}
function creerClub(id, nom, sigle, ext, r){
  const h = melange(id), c1 = `hsl(${h % 360} ${45 + h % 30}% ${30 + (h >> 8) % 20}%)`, c2 = `hsl(${(h >> 4) % 360} ${20 + (h >> 12) % 40}% ${78 + (h >> 16) % 15}%)`;
  return {id, nom, sigle, ext:ext || null, equipes:[], couleurs:[c1, c2], rep:50, jeunes:[], fin:null, coach:null};
}
const nomEquipe = (M, e) => M.clubs[e.club].nom + (e.num > 1 ? ' ' + e.num : '');
function creerEquipe(M, r, cid, num, div, poule){
  const id = `${cid}-${num}`, DV = D().DIVISIONS.find(d => d.id === div);
  const niv = DV.niveau + r.gauss() * DV.ecart - (num > 1 ? 0.3 : 0);
  const e = {id, club:cid, num, div, poule, effectif:[], niv:Math.round(niv * 10) / 10, form:r.pondere([['4-4-2', 5], ['4-3-3', 3], ['4-2-3-1', 3], ['3-5-2', 1], ['5-3-2', 1], ['4-1-4-1', 1], ['4-4-1-1', 2], ['4-3-1-2', 1], ['3-4-3', 0.5], ['5-4-1', 0.5]]),   // v191 : dix systèmes
    T:consignesIA(r), tit:[], banc:[], tireurs:{}, forme:[]};
  M.equipes[id] = e; M.clubs[cid].equipes.push(id); (M.poules[div + '-' + poule] = M.poules[div + '-' + poule] || []).push(id);
  completerEffectif(M, r, e, true);
  compoAuto(M, id);
  return e;
}
function consignesIA(r){ const C = D().CONSIGNES, T = {};
  for (const [k, c] of Object.entries(C)) T[k] = r() < 0.55 ? c.v[0][0] : r.choix(c.v)[0];
  return T; }
function completerEffectif(M, r, e, neuf){
  const E = D().EFFECTIF, have = e.effectif.map(id => M.joueurs[id]).filter(Boolean), compte = {};
  for (const j of have) compte[j.poste] = (compte[j.poste] || 0) + 1;
  const vus = {};
  for (const poste of E){
    vus[poste] = (vus[poste] || 0) + 1; const besoin = neuf ? vus[poste] : vus[poste] - 1;   // en cours de partie : un de moins par poste suffit
    if ((compte[poste] || 0) >= besoin || !besoin) continue;
    const tit = vus[poste] === 1;
    const j = creerJoueur(M, r, poste, e.niv + (tit ? 0.5 : -0.8) + r.gauss() * 0.7, ageDepart(r), e.id);
    e.effectif.push(j.id); compte[poste] = (compte[poste] || 0) + 1;
  }
  numeroter(M, e);
}
function numeroter(M, e){ const pris = new Set(); for (const id of e.effectif){ const j = M.joueurs[id]; if (j.num && !pris.has(j.num)){ pris.add(j.num); continue; } let n = 1; while (pris.has(n)) n++; j.num = n; pris.add(n); } }
function repClub(M, c){ const best = c.equipes.map(id => M.equipes[id]).sort((a, b) => ordreDiv(a.div) - ordreDiv(b.div))[0]; return best ? Math.round(30 + (5 - ordreDiv(best.div)) * 12 + (best.niv - 5) * 0.8) : 30; }
const ordreDiv = div => D().DIVISIONS.findIndex(d => d.id === div);

/* ---------- composition ---------- */
function compoAuto(M, eqId, garder){
  const e = M.equipes[eqId], F = D().formation(e), NA = MM().niveauA;
  const L = e.effectif.filter(id => dispo(M, id) && !M.joueurs[id].indispo), pris = new Set(), tit = new Array(F.length).fill(null);
  /* meilleures paires (joueur, poste) d'abord ; un joueur à son poste naturel est préféré à niveau proche */
  const paires = [];
  for (const id of L){ const j = M.joueurs[id], en = 0.8 + 0.2 * (j.energie ?? 100) / 100; F.forEach((f, i) => { paires.push([NA(j, f[0]) * en + (j.poste === f[0] ? 0.6 : 0), id, i]); }); }
  paires.sort((a, b) => b[0] - a[0]);
  for (const [, id, i] of paires){ if (tit[i] || pris.has(id)) continue; tit[i] = id; pris.add(id); }
  /* deux passes d'échanges : un titulaire mieux ailleurs */
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < F.length; i++) for (let k = i + 1; k < F.length; k++){
    const a = tit[i], b = tit[k]; if (!a || !b || F[i][0] === 'G' || F[k][0] === 'G') continue;
    const av = NA(M.joueurs[a], F[i][0]) + NA(M.joueurs[b], F[k][0]), ap = NA(M.joueurs[a], F[k][0]) + NA(M.joueurs[b], F[i][0]);
    if (ap > av + 0.05){ tit[i] = b; tit[k] = a; } }
  const reste = L.filter(id => !pris.has(id)).sort((a, b) => note(M.joueurs[b]) - note(M.joueurs[a]));
  const banc = []; const champ = reste.filter(id => M.joueurs[id].poste !== 'G');
  for (const id of champ){ if (banc.length >= D().EQ.feuille.remplacants) break; banc.push(id); }
  e.tit = tit; e.banc = banc; tireursAuto(M, e);
  return e;
}
function tireursAuto(M, e){
  const T = e.tit.filter(Boolean).map(id => M.joueurs[id]).filter(j => j.poste !== 'G'), cpa = j => MM().at(j, 'cpa'), best = f => T.slice().sort((a, b) => f(b) - f(a))[0];
  if (!T.length) return; const t = e.tireurs || (e.tireurs = {});
  for (const k of ['pen', 'cf', 'corner']) if (!t[k] || !e.tit.includes(t[k])) t[k] = (k === 'pen' ? best(j => cpa(j) * 0.5 + MM().at(j, 'fin') * 0.3 + MM().at(j, 'san') * 0.2) : best(cpa)).id;
  if (!e.cap || !e.tit.includes(e.cap)) e.cap = best(j => MM().at(j, 'lea') + j.age / 5).id;
}
function verifierCompo(M, eqId){
  const e = M.equipes[eqId]; let change = false;
  e.tit = e.tit.map(id => (id && dispo(M, id) && e.effectif.includes(id)) ? id : (change = true, null));
  e.banc = e.banc.filter(id => dispo(M, id) && e.effectif.includes(id) && !e.tit.includes(id));
  if (change || e.tit.some(x => !x)){
    const F = D().formation(e), libres = e.effectif.filter(id => dispo(M, id) && !e.tit.includes(id) && !e.banc.includes(id));
    e.tit.forEach((id, i) => { if (id) return; const p = F[i][0], pool = [...e.banc, ...libres].filter(x => !e.tit.includes(x));
      const b = pool.sort((a, c) => MM().niveauA(M.joueurs[c], p) - MM().niveauA(M.joueurs[a], p))[0]; if (b){ e.tit[i] = b; e.banc = e.banc.filter(x => x !== b); } });
    while (e.banc.length < D().EQ.feuille.remplacants){ const b = e.effectif.find(id => dispo(M, id) && !e.tit.includes(id) && !e.banc.includes(id)); if (!b) break; e.banc.push(b); }
  }
  tireursAuto(M, e); return change;
}
function equipeMatch(M, eqId, avecJeunes){
  const e = M.equipes[eqId]; verifierCompo(M, eqId); const humain = !!(M.manager && eqId === M.manager.equipe);
  return {id:e.id, nom:nomEquipe(M, e), form:e.form, grille:e.grille ? e.grille.slice() : null, T:{...e.T}, tit:e.tit.slice(), banc:e.banc.slice(), tireurs:{...e.tireurs}, cap:e.cap, manuel:false, humain,
    liens:humain ? (e.liens || null) : null, fams:humain ? (e.fams || null) : null,   // v191 : automatismes et familiarité tactique (équipe de l'entraîneur ; l'ordinateur est neutre)
    roles:humain || (e.roles && e.roles.length) ? (e.roles || []).slice() : rolesIA(M, e), ci:JSON.parse(JSON.stringify(e.ci || {}))};   // v188 : rôles par place, consignes individuelles
}
/* v190 : l'ordinateur donne à chacun le rôle qui lui va le mieux (seulement s'il est nettement meilleur que le rôle par défaut) */
function rolesIA(M, e){
  const F = D().formation(e), R = D().ROLES || {}, fit = (j, r) => r[4].reduce((s, k) => s + MM().at(j, k), 0) / r[4].length;
  return F.map((f, s) => { const j = M.joueurs[e.tit[s]], L = R[f[0]] || []; if (!j || L.length < 2) return undefined;
    const d = fit(j, L[0]); let best = L[0], bv = d; for (const r of L.slice(1)){ const v = fit(j, r); if (v > bv){ bv = v; best = r; } }
    return bv > d + 1 ? best[0] : undefined; });
}

/* ---------- v191 : automatismes et familiarité tactique de l'équipe de l'entraîneur ----------
   liens : nombre de matchs joués ensemble par paire de joueurs (au départ, ceux qui sont déjà au club en ont « debut ») ; fams : plans de jeu appris [{p, f}] */
function initTactique(M, e){
  const S = D().EQ.syn;
  if (!e.liens){ e.liens = {}; const L = e.effectif.slice(); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) e.liens[MM().cleLien(L[i], L[j])] = S.debut; }
  if (!e.fams) e.fams = [{p:MM().planDe(e), f:S.famIA}];
}
function apprendreTactique(M, e, res, k){
  const S = D().EQ.syn; initTactique(M, e);
  const ids = Object.entries(res.perf || {}).filter(([id, p]) => p.k === k && p.min >= 30 && e.effectif.includes(id)).map(([id]) => id);
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++){ const c = MM().cleLien(ids[i], ids[j]); e.liens[c] = Math.min(40, (e.liens[c] || 0) + 1); }
  const P = MM().planDe(e), f0 = MM().famTactique(e), x = e.fams.find(y => y.p.join() === P.join());
  for (const y of e.fams) if (y !== x) y.f = Math.round(y.f * S.oubli * 1000) / 1000;
  const f = Math.round(Math.min(1, f0 + S.apprend * (1 - f0)) * 1000) / 1000;
  if (x) x.f = Math.max(x.f, f); else e.fams.push({p:P, f});
  e.fams = e.fams.sort((u, v) => v.f - u.f).slice(0, 6);
}
function oublierLiens(e, jid){ if (!e || !e.liens) return; for (const c of Object.keys(e.liens)) if (c.split('|').includes(jid)) delete e.liens[c]; }

/* ---------- calendrier : dimanches de septembre à mai, trêve des fêtes ---------- */
function bergerTours(ids){
  const L = ids.slice(); if (L.length % 2) L.push(null); const n = L.length, T = [];
  for (let t = 0; t < n - 1; t++){ const m = []; for (let i = 0; i < n / 2; i++){ const a = L[i], b = L[n - 1 - i]; if (a && b) m.push(t % 2 ? [b, a] : [a, b]); } T.push(m); L.splice(1, 0, L.pop()); }
  return [...T, ...T.map(m => m.map(([a, b]) => [b, a]))];
}
function dimanches(an){
  const S = []; let d = new Date(Date.UTC(an, 8, 1)); while (d.getUTCDay() !== 0) d = new Date(d.getTime() + 864e5);
  const fin = Date.UTC(an + 1, 4, 31);
  while (d.getTime() <= fin){ const m = d.getUTCMonth(), j = d.getUTCDate(); const treve = (m === 11 && j >= 20) || (m === 0 && j <= 3);
    if (!treve) S.push(d.getTime()); d = new Date(d.getTime() + 7 * 864e5); }
  return S;
}
/* v190 : semaines réservées aux coupes (Coupe de France en automne, les autres coupes ensuite), les journées se répartissent sur les autres */
const SEM_CDF = [1, 3, 5, 7, 9, 11], SEM_COUPES = [14, 17, 20, 23, 26, 29];
function calendrierSaison(M, r){
  const W = dimanches(M.saison).map(date => ({date, matchs:[]})), maxJ = Math.max(...Object.values(M.poules).map(ids => (ids.length + ids.length % 2 - 1) * 2));
  let coupe = [...SEM_CDF, ...SEM_COUPES].filter(i => i < W.length - 1);
  while (W.length - coupe.length < maxJ && coupe.length) coupe.pop();
  const C = new Set(coupe), lib = W.map((_, i) => i).filter(i => !C.has(i));
  for (const i of coupe) W[i].coupe = SEM_CDF.includes(i) ? 'cdf' : 'coupes';
  for (const [cle, ids] of Object.entries(M.poules)){
    const ordre = ids.slice().sort(() => r() - 0.5), tours = bergerTours(ordre), n = tours.length;
    tours.forEach((m, t) => { const w = lib[Math.min(lib.length - 1, Math.round(t * (lib.length - 1) / Math.max(1, n - 1) * (n > 20 ? 1 : 0.92)))];
      for (const [a, b] of m) W[w].matchs.push({id:`${M.saison}-${cle}-${t + 1}-${a}`, poule:cle, journee:t + 1, dom:a, ext:b, res:null}); });
  }
  return W;
}

/* ---------- v190 : coupes (élimination directe, l'équipe de la plus petite division reçoit, tirs au but sans prolongation) ---------- */
const COUPES = [
  {id:'cdf', nom:'Coupe de France', sem:SEM_CDF, qui:(M, e) => e.num === 1},
  {id:'occ', nom:'Coupe d\'Occitanie', sem:SEM_COUPES, qui:(M, e) => e.num === 1 && (e.div === 'R3' || e.div === 'D1')},
  {id:'tarn', nom:'Coupe du Tarn', sem:SEM_COUPES, qui:(M, e) => e.num === 1 && ['D2', 'D3', 'D4'].includes(e.div) && !M.clubs[e.club].ext},
  {id:'res', nom:'Challenge des réserves', sem:SEM_COUPES, qui:(M, e) => e.num > 1 && !M.clubs[e.club].ext},
];
function lancerCoupes(M){
  M.coupes = {};
  for (const C of COUPES){
    const ids = Object.values(M.equipes).filter(e => !e.hors && C.qui(M, e)).map(e => e.id), sems = C.sem.filter(i => M.calendrier[i] && M.calendrier[i].coupe);
    if (ids.length < 2 || !sems.length) continue;
    const cible = C.id === 'cdf' ? Math.max(1, Math.round(ids.length / 20)) : 1;   // Coupe de France : les qualifiés passent au 7e tour (fédéral, hors du jeu)
    const R = Math.min(sems.length, Math.max(1, Math.ceil(Math.log2(ids.length / cible))));
    M.coupes[C.id] = {id:C.id, nom:C.nom, sem:sems.slice(sems.length - R), tour:0, restants:ids, cible, tours:[], fini:false, vainqueurs:null};
    tirage(M, C.id);
  }
}
const nieme = n => n === 1 ? '1er' : n + 'e';
const libTour = (co, t) => { const reste = co.sem.length - t; return co.id === 'cdf' ? `${nieme(t + (co.sem.length < 6 ? 6 - co.sem.length : 0))} tour` : reste === 0 ? 'Finale' : reste === 1 ? 'Demi-finales' : reste === 2 ? 'Quarts de finale' : reste === 3 ? 'Huitièmes de finale' : `${nieme(t)} tour`; };
function tirage(M, cid){
  const co = M.coupes[cid], t = co.tour, w = co.sem[t], W = M.calendrier[w]; if (!W) return;
  const r = hasard(melange(M.graine, 'tirage', cid, M.saison, t)), n = co.restants.length, P = co.cible * 2 ** (co.sem.length - t - 1), nbM = Math.max(1, Math.min(Math.floor(n / 2), n - P));
  /* exemptés : les équipes des plus hautes divisions (puis au hasard) */
  const L = co.restants.slice().sort(() => r() - 0.5).sort((a, b) => ordreDiv(M.equipes[a].div) - ordreDiv(M.equipes[b].div));
  const exempts = L.slice(0, n - 2 * nbM), jouent = L.slice(n - 2 * nbM).sort(() => r() - 0.5), ms = [];
  for (let i = 0; i + 1 < jouent.length; i += 2){ let a = jouent[i], b = jouent[i + 1]; const da = ordreDiv(M.equipes[a].div), db = ordreDiv(M.equipes[b].div); if (db > da) [a, b] = [b, a];
    const m = {id:`${M.saison}-${cid}-${t + 1}-${a}`, coupe:cid, tour:t + 1, lib:libTour(co, t + 1), poule:null, dom:a, ext:b, res:null}; W.matchs.push(m); ms.push(m.id); }
  co.tours.push({sem:w, lib:libTour(co, t + 1), matchs:ms, exempts});
  const id = equipeJoueur(M); if (!id || !co.restants.includes(id)) return;
  const m = W.matchs.find(x => x.coupe === cid && (x.dom === id || x.ext === id));
  message(M, `${co.nom} : tirage du ${libTour(co, t + 1).toLowerCase()}`, m ? `${nomEquipe(M, M.equipes[m.dom])} reçoit ${nomEquipe(M, M.equipes[m.ext])} le ${new Date(W.date).toLocaleDateString('fr-FR', {day:'numeric', month:'long', timeZone:'UTC'})}. Pas de prolongation : tirs au but en cas d'égalité.` : `${nomEquipe(M, M.equipes[id])} est exempté de ce tour.`, 'coupe');
}
const qualifie = m => !m.res ? null : m.res.score[0] > m.res.score[1] ? m.dom : m.res.score[0] < m.res.score[1] ? m.ext : m.res.tab ? (m.res.tab.gagnant === 0 ? m.dom : m.ext) : m.dom;
/* après les matchs de la semaine : qualifiés, tour suivant ou palmarès */
function avancerCoupes(M, S){
  if (!M.coupes) return;
  for (const co of Object.values(M.coupes)){
    if (co.fini) continue; const T = co.tours[co.tour]; if (!T || M.calendrier[T.sem] !== S) continue;
    const ms = S.matchs.filter(m => m.coupe === co.id && m.tour === co.tour + 1);
    co.restants = [...T.exempts, ...ms.map(qualifie).filter(Boolean)]; co.tour++;
    if (co.tour >= co.sem.length || co.restants.length <= co.cible){
      co.fini = true; co.vainqueurs = co.restants.slice(); const noms = co.vainqueurs.map(id => nomEquipe(M, M.equipes[id])).join(', ');
      M.palmares.push({saison:M.saison, coupe:co.id, nom:noms, champion:co.vainqueurs[0]});
      const id = equipeJoueur(M);
      if (id && co.vainqueurs.includes(id)){ M.manager.confiance = Math.min(100, M.manager.confiance + (co.id === 'cdf' ? 10 : 12));
        message(M, co.id === 'cdf' ? 'Qualifiés pour le 7e tour de la Coupe de France !' : `${co.nom} : on la gagne !`, co.id === 'cdf' ? `${nomEquipe(M, M.equipes[id])} sort des tours régionaux et rejoindra les clubs nationaux. Toute la commune en parle.` : `Le trophée rejoint la vitrine du club. Le président est aux anges.`, 'coupe'); }
      else if (id && co.id !== 'cdf') message(M, `${co.nom} : ${noms}`, `${noms} remporte la ${co.nom}.`, 'coupe');
    } else tirage(M, co.id);
  }
}

/* ---------- v190 : vie du groupe : absences de la semaine, entraînement, temps de jeu ---------- */
const TRAVAIL_WE = {Infirmier:0.12, Boulanger:0.14, Cuisinier:0.14, Pompier:0.12, Agriculteur:0.08, 'Agent de production':0.08, 'Intérimaire':0.08, Livreur:0.07, Commercial:0.05, 'Kiné':0.04, Chauffeur:0.06, Cariste:0.05};
const ETUDES = new Set(['Étudiant', 'Lycéen', 'Apprenti']);
function absences(M){
  const S = semaine(M); if (!S) return; const r = hasard(melange(M.graine, 'abs', M.saison, M.semaine)), mois = new Date(S.date).getUTCMonth(), exams = mois === 11 || mois === 0 || mois === 4;
  const id = equipeJoueur(M), L = [];
  for (const e of Object.values(M.equipes)) for (const jid of e.effectif){ const j = M.joueurs[jid]; if (!j || j.bless) continue; const x = r();
    let raison = null; const pt = TRAVAIL_WE[j.metier] || 0, pe = ETUDES.has(j.metier) && exams ? 0.1 : 0;
    if (x < pt) raison = 'travaille ce week-end'; else if (x < pt + pe) raison = 'examens'; else if (x < pt + pe + 0.02) raison = r() < 0.5 ? 'raisons familiales' : 'déplacement personnel';
    if (raison){ j.abs = {sem:M.semaine, saison:M.saison, r:raison}; if (e.id === id) L.push(`${nomJ(j)} (${raison})`); } }
  if (id && L.length && S.matchs.some(m => m.dom === id || m.ext === id)) message(M, `Absences : ${L.length} joueur${L.length > 1 ? 's' : ''}`, `Pour dimanche, il manquera : ${L.join(', ')}.`, 'groupe');
  if (id) verifierCompo(M, id);
}
/* entraînement de la semaine (ton équipe) : deux séances, la présence dépend de la motivation et du travail ; elle pèse sur la forme et la progression */
function entrainement(M){
  const id = equipeJoueur(M); if (!id) return; const r = hasard(melange(M.graine, 'entr', M.saison, M.semaine));
  for (const jid of M.equipes[id].effectif){ const j = M.joueurs[jid]; if (!j || j.bless){ continue; }
    const p = borne(0.66 + 0.025 * (MM().at(j, 'det') - 10) - (TRAVAIL_WE[j.metier] ? 0.1 : 0) - (absent(M, j) ? 0.3 : 0), 0.2, 0.96);
    const n = (r() < p ? 1 : 0) + (r() < p ? 1 : 0); j.entrS = n; j.entr = Math.round(((j.entr ?? 0.75) * 0.6 + n / 2 * 0.4) * 100) / 100; }
}
/* temps de jeu : un bon joueur qui ne joue pas réclame, puis s'en va */
function tempsDeJeu(M, res){
  const id = equipeJoueur(M), e = M.equipes[id]; if (!e) return; const notes = e.effectif.map(x => note(M.joueurs[x])).sort((a, b) => b - a), med = notes[Math.floor(notes.length / 2)] || 0;
  for (const jid of e.effectif.slice()){ const j = M.joueurs[jid]; if (!j || j.jeune) continue; const p = res.perf[jid];
    if (p && p.min >= 25){ j.attente = 0; delete j.reclame; continue; } if (!dispo(M, jid) || j.poste === 'G') continue; j.attente = (j.attente || 0) + 1;   // un gardien remplaçant ne réclame pas
    if (note(j) < med) continue;
    if (j.attente === 4){ j.reclame = true; message(M, `${nomJ(j)} veut jouer`, `${nomJ(j)} n'a presque pas joué depuis quatre matchs. Il attend du temps de jeu, sinon il regardera ailleurs.`, 'groupe'); }
    if (j.attente >= 7 && j.reclame && e.effectif.length > 16){ const dest = partir(M, j, e); message(M, `Départ : ${nomJ(j)}`, `Sans temps de jeu, ${nomJ(j)} a demandé sa licence pour ${dest}.`, 'groupe'); }
  }
}
/* un joueur quitte une équipe pour une autre (même division ou en dessous, autre club) */
function partir(M, j, e){
  const r = hasard(melange(M.graine, 'part', j.id, M.saison, M.semaine)), i = ordreDiv(e.div);
  const L = Object.values(M.equipes).filter(o => o.club !== e.club && !o.hors && ordreDiv(o.div) >= i && ordreDiv(o.div) <= i + 1 && o.effectif.length < 22);
  retirer(M, j.id, e); const o = L.length ? r.choix(L) : null; if (!o){ delete M.joueurs[j.id]; return 'un autre district'; }
  o.effectif.push(j.id); j.eq = o.id; j.attente = 0; j.num = 0; numeroter(M, o); return nomEquipe(M, o);
}
function retirer(M, jid, e){ oublierLiens(e, jid); e.effectif = e.effectif.filter(x => x !== jid); e.tit = e.tit.map(x => x === jid ? null : x); e.banc = e.banc.filter(x => x !== jid); verifierCompo(M, e.id); }

/* ---------- v190 : mutations (recrutement) : période normale avant la 1re journée, hors période jusqu'à fin janvier ; 6 mutés par saison dont 2 hors période ---------- */
const MUT = {max:6, hors:2, effectifMax:25, effectifMin:14};
function periodeMutations(M){ const S = semaine(M); if (!S) return 'fermee'; if (M.semaine === 0) return 'normale'; const d = new Date(S.date); return d.getUTCMonth() >= 7 || d.getUTCMonth() === 0 ? 'hors' : 'fermee'; }
function compteurMutes(M){ const c = M.manager; if (!c.mutes || c.mutes.saison !== M.saison) c.mutes = {saison:M.saison, n:0, hors:0}; return c.mutes; }
function interet(M, j, e){
  const moi = M.equipes[equipeJoueur(M)], d = ordreDiv(e.div) - ordreDiv(moi.div), F = D().formation(moi);
  let p = d > 0 ? 0.55 + 0.1 * Math.min(2, d - 1) : d === 0 ? 0.32 : 0.08;
  const places = moi.tit.map((id, s) => [F[s][0], id]).filter(([poste]) => poste === j.poste || MM().niveauA(j, poste) >= note(j) - 0.5);
  if (places.some(([poste, id]) => !id || MM().niveauA(j, poste) > MM().niveauA(M.joueurs[id], poste) + 0.3)) p += 0.15;   // il sera titulaire
  p += (M.clubs[moi.club].rep - M.clubs[e.club].rep) / 120 - (j.age >= 31 ? 0.1 : 0) + (j.age <= 22 ? 0.05 : 0) - ((j.moral ?? 50) > 65 ? 0.05 : 0);
  return borne(p, 0.03, 0.9);
}
const fraisMutation = (M, j) => Math.round((D().ECO.licence[M.equipes[equipeJoueur(M)].div] || 100) * 1.6 / 10) * 10;
function candidats(M, poste){
  const id = equipeJoueur(M), moi = M.equipes[id], i = ordreDiv(moi.div), notes = moi.effectif.map(x => note(M.joueurs[x])).sort((a, b) => b - a), seuil = (notes[13] ?? notes[notes.length - 1] ?? 0) - 0.4, L = [];
  for (const e of Object.values(M.equipes)){ if (e.club === moi.club || e.hors || ordreDiv(e.div) < i - 1) continue;
    for (const jid of e.effectif){ const j = M.joueurs[jid]; if (!j || j.jeune || j.bless || (poste && j.poste !== poste)) continue; const n = note(j); if (n < seuil) continue; L.push({j, e, n}); } }
  return L.map(x => ({...x, p:interet(M, x.j, x.e)})).sort((a, b) => (b.n + 5 * b.p) - (a.n + 5 * a.p)).slice(0, 30).map(x => ({...x, frais:fraisMutation(M, x.j), refuse:x.j.refus && x.j.refus.saison === M.saison && x.j.refus.sem === M.semaine}));
}
function recruter(M, jid){
  const per = periodeMutations(M), mu = compteurMutes(M), moi = M.equipes[equipeJoueur(M)], j = M.joueurs[jid], e = j && M.equipes[j.eq];
  if (!j || !e) return {ok:false, msg:'Joueur introuvable'};
  if (per === 'fermee') return {ok:false, msg:'Les mutations sont fermées jusqu\'à l\'été'};
  if (mu.n >= MUT.max) return {ok:false, msg:`Déjà ${MUT.max} mutés cette saison`};
  if (per === 'hors' && mu.hors >= MUT.hors) return {ok:false, msg:`Déjà ${MUT.hors} mutés hors période`};
  if (moi.effectif.length >= MUT.effectifMax) return {ok:false, msg:`Effectif complet (${MUT.effectifMax}) : libère d'abord un joueur`};
  if (j.refus && j.refus.saison === M.saison && j.refus.sem === M.semaine) return {ok:false, msg:'Il a déjà dit non cette semaine'};
  const r = hasard(melange(M.graine, 'mut', jid, M.saison, M.semaine)), F = M.clubs[moi.club].fin, frais = fraisMutation(M, j);
  if (!(r() < interet(M, j, e))){ j.refus = {saison:M.saison, sem:M.semaine}; return {ok:false, msg:`${nomJ(j)} préfère rester à ${nomEquipe(M, e)}`}; }
  retirer(M, jid, e); if (e.effectif.length < 15) completerEffectif(M, r, e, false);
  moi.effectif.push(jid); j.eq = moi.id; j.num = 0; j.mute = M.saison; j.attente = 0; j.moral = 60; numeroter(M, moi);
  mu.n++; if (per === 'hors') mu.hors++;
  if (F){ F.dep['Mutations'] = (F.dep['Mutations'] || 0) + frais; F.solde -= frais; }
  message(M, `Arrivée : ${nomJ(j)}`, `${nomJ(j)} (${j.poste}, ${j.age} ans) quitte ${nomEquipe(M, e)} et signe chez nous. Frais de mutation : ${frais} €.`, 'groupe');
  return {ok:true, msg:`${nomJ(j)} signe chez nous !`};
}
function liberer(M, jid){
  const moi = M.equipes[equipeJoueur(M)], j = M.joueurs[jid]; if (!j || !moi.effectif.includes(jid)) return {ok:false, msg:'Joueur introuvable'};
  if (j.jeune) return {ok:false, msg:'C\'est un jeune du club'}; if (moi.effectif.length <= MUT.effectifMin) return {ok:false, msg:`Il faut garder au moins ${MUT.effectifMin} joueurs`};
  const dest = partir(M, j, moi); return {ok:true, msg:`${nomJ(j)} part à ${dest}`};
}

/* ---------- v190 : rapport de l'adjoint sur l'adversaire ---------- */
function rapport(M, m){
  const id = equipeJoueur(M), adv = m.dom === id ? m.ext : m.dom, e = M.equipes[adv], em = equipeMatch(M, adv), moi = equipeMatch(M, id), C = D().CONSIGNES;
  const lib = (k) => { const c = C[k]; const v = e.T[k] || c.v[0][0]; return (c.v.find(x => x[0] === v) || c.v[0])[1]; };
  const F = D().formation(e), dang = em.tit.map((jid, s) => [jid, F[s][0]]).filter(([jid, p]) => jid && D().POSTES[p].ligne !== 'D' && p !== 'G')
    .map(([jid, p]) => [jid, MM().note20(M.joueurs[jid], p)]).sort((a, b) => b[1] - a[1]).slice(0, 2).map(x => x[0]);
  const nA = MM().niveauEquipe(M, em), nM = MM().niveauEquipe(M, moi), absents = e.effectif.filter(x => !dispo(M, x)).length, conseils = [];
  if (e.T.bloc === 'haut') conseils.push('Ils défendent haut : des ballons dans leur dos peuvent faire mal (attaquant de profondeur, passes directes).');
  if (e.T.bloc === 'bas') conseils.push('Ils attendent bas : il faudra de la patience et des frappes de loin, ou des centres.');
  if (e.T.horsjeu === 'oui') conseils.push('Ils jouent le piège du hors-jeu : attention aux appels trop tôt.');
  if (e.T.pressing === 'fort') conseils.push('Ils pressent fort : ils fatigueront en fin de match, garde des changements.');
  if (e.T.mentalite === 'offensive') conseils.push('Ils attaquent beaucoup : il y aura de l\'espace en contre.');
  if (nA > nM + 0.8) conseils.push('Ils sont plus forts sur le papier : un bloc bas et une mentalité prudente limiteraient la casse.');
  else if (nM > nA + 0.8) conseils.push('On est favoris : on peut prendre le jeu à notre compte.');
  if (dang[0]) conseils.push(`Leur joueur clé : ${nomJ(M.joueurs[dang[0]])}. Tu peux le faire marquer individuellement (Tactique › rôle d'un défenseur).`);
  return {adv, form:e.form, consignes:['mentalite', 'bloc', 'pressing', 'passes', 'largeur', 'horsjeu'].map(k => [C[k].nom, lib(k)]), cpa:['corners', 'coupsFrancs', 'marquageCPA'].map(k => [C[k].nom, lib(k)]),
    danger:dang, niveau:[nM, nA], forme:e.forme.slice(), absents, conseils, rang:m.poule ? rangDe(M, adv) : null};
}

/* ---------- classements ---------- */
const ligneVide = id => ({id, j:0, g:0, n:0, p:0, bp:0, bc:0, pts:0, forme:[], forfaits:0});
function remettreClassements(M){ M.tables = {}; for (const [cle, ids] of Object.entries(M.poules)) M.tables[cle] = Object.fromEntries(ids.map(id => [id, ligneVide(id)])); }
function compter(M, m){
  const T = M.tables[m.poule]; if (!T) return; const a = T[m.dom], b = T[m.ext], [x, y] = m.res.score, P = D().POINTS;
  for (const [l, f, c] of [[a, x, y], [b, y, x]]){ l.j++; l.bp += f; l.bc += c; if (f > c){ l.g++; l.pts += P.victoire; l.forme.push('V'); } else if (f === c){ l.n++; l.pts += P.nul; l.forme.push('N'); } else { l.p++; l.pts += P.defaite; l.forme.push('D'); } if (l.forme.length > 5) l.forme.shift(); }
  if (m.res.forfait != null){ const l = m.res.forfait === 0 ? a : b; l.pts += P.forfait - P.defaite; l.forfaits++; }
}
/* départage : points, puis confrontations directes (points, différence), différence générale, buts marqués */
function classement(M, cle){
  const T = M.tables[cle]; if (!T) return []; const L = Object.values(T);
  const direct = (a, b) => { let pa = 0, pb = 0, da = 0; for (const W of M.calendrier) for (const m of W.matchs){ if (m.poule !== cle || !m.res) continue;
    if ((m.dom === a.id && m.ext === b.id) || (m.dom === b.id && m.ext === a.id)){ const [x, y] = m.res.score, sa = m.dom === a.id ? x : y, sb = m.dom === a.id ? y : x; da += sa - sb; if (sa > sb) pa += 3; else if (sa < sb) pb += 3; else { pa++; pb++; } } }
    return [pb - pa, -da]; };
  return L.sort((a, b) => { if (b.pts !== a.pts) return b.pts - a.pts; const [p, d] = direct(a, b); if (p) return p; if (d) return d; return (b.bp - b.bc) - (a.bp - a.bc) || b.bp - a.bp || a.id.localeCompare(b.id); });
}
const pouleDe = (M, eqId) => { const e = M.equipes[eqId]; return e ? e.div + '-' + e.poule : null; };
const rangDe = (M, eqId) => classement(M, pouleDe(M, eqId)).findIndex(l => l.id === eqId) + 1;

/* ---------- manager ---------- */
const equipeJoueur = M => M.manager ? M.manager.equipe : null;
function clubsDeDepart(M, div){ return Object.values(M.equipes).filter(e => (!div || e.div === div) && !e.hors).map(e => e.id); }   // v185 : n'importe quelle équipe de n'importe quelle division
function choisirClub(M, eqId, nom){
  const e = M.equipes[eqId], c = M.clubs[e.club];
  M.manager = {nom:nom || 'Coach', equipe:eqId, club:c.id, confiance:60, depuis:M.saison, limoge:false, carriere:[], objectif:null};
  initClubJoueur(M, hasard(melange(M.graine, 'club')));
  objectifSaison(M); absences(M);
  message(M, `Bienvenue à ${c.nom}`, `Le bureau t'a confié ${e.num > 1 ? `l'équipe ${e.num} du club` : 'l\'équipe première'}, en ${D().DIVISIONS.find(d => d.id === e.div).nom}${e.poule === 'U' ? '' : ` (poule ${e.poule})`}. Objectif du président : ${libObjectif(M.manager.objectif)}.`, 'club');
  return M;
}
function initClubJoueur(M, r){
  const c = M.clubs[M.manager.club], e = M.equipes[M.manager.equipe];
  if (!c.jeunes.length) for (let i = 0; i < 7; i++) c.jeunes.push(creerJeune(M, r, c, e).id);
  initTactique(M, e);   // v191
  if (!c.fin){ const B = D().ECO.budget[e.div] || 6000; c.fin = {solde:Math.round(B * (0.25 + r() * 0.2) / 100) * 100, budget:B, rec:{}, dep:{}, journal:[]}; }
}
function creerJeune(M, r, c, e){
  const poste = r.choix(['G', 'DC', 'DC', 'DG', 'DD', 'MDC', 'MC', 'MC', 'MG', 'MD', 'MOC', 'AG', 'AD', 'BU', 'BU']), age = r.ent(15, 18);
  const j = creerJoueur(M, r, poste, e.niv - 3 + (age - 15) * 0.6 + r.gauss() * 1.2, age, null);
  j.jeune = c.id; j.cache.pot = Math.round(Math.min(20, MM().note20(j, poste) + 1.5 + r() * 7) * 10) / 10; j.metier = age < 18 ? 'Lycéen' : r.choix(['Étudiant', 'Apprenti', 'Lycéen']);
  return j;
}
const libObjectif = o => (D().OBJECTIFS.find(x => x[0] === o) || ['', '—'])[1];
function objectifSaison(M){
  const id = equipeJoueur(M); if (!id) return; const cle = pouleDe(M, id), L = M.poules[cle].slice().sort((a, b) => MM().niveauEquipe(M, equipeMatch(M, b)) - MM().niveauEquipe(M, equipeMatch(M, a)));
  const rg = L.indexOf(id) + 1, n = L.length;
  const sommet = M.equipes[id].div === 'R3';   // R3 : plafond du jeu, on y joue le titre
  M.manager.objectif = rg <= 2 ? (sommet ? 'titre' : 'montee') : rg <= n / 2 ? 'haut' : rg <= n - 3 ? 'milieu' : 'maintien';
  M.manager.rangPrevu = rg;
}
function objectifAtteint(M, rang, n){ const o = M.manager.objectif; return o === 'titre' ? rang <= 2 : o === 'montee' ? rang <= 2 : o === 'haut' ? rang <= n / 2 : o === 'milieu' ? rang <= n - 2 : rang <= n - 2; }
function message(M, titre, corps, type){ M.boite.unshift({id:'m' + (M.prochainId++), sem:M.semaine, saison:M.saison, date:(M.calendrier[M.semaine] || {}).date || null, titre, corps, type:type || 'info', lu:false}); if (M.boite.length > 120) M.boite.length = 120; }

/* ---------- semaine ---------- */
const semaine = M => M.calendrier[M.semaine] || null;
function matchDuJoueur(M){ const S = semaine(M), id = equipeJoueur(M); return S && id ? S.matchs.find(m => m.dom === id || m.ext === id) || null : null; }
function equipesPour(M, m){ return [equipeMatch(M, m.dom), equipeMatch(M, m.ext)]; }
function grainePour(M, m){ return melange(M.graine, m.id); }
function preparerMatch(M, m, opts){ const [a, b] = equipesPour(M, m); return MM().creerMatch(M, a, b, grainePour(M, m), {domicile:true, ...(opts || {})}); }
function simulerMatch(M, m){
  const [a, b] = equipesPour(M, m), mj = matchDuJoueur(M);
  if (mj && m.id === mj.id) return MM().resume(MM().jouer(MM().creerMatch(M, a, b, grainePour(M, m), {domicile:true})));
  return MM().rapide(M, a, b, grainePour(M, m), {domicile:true});
}
function appliquerMatch(M, m, res){
  m.res = res; m.resume = res.detaille ? {stats:res.stats, poss:res.poss} : null; compter(M, m);
  const ids = [m.dom, m.ext];
  for (const [id, p] of Object.entries(res.perf)){
    const j = M.joueurs[id]; if (!j) continue; j.s.j++; if (p.tit) j.s.tit++; j.s.b += p.b; j.s.pd += p.pd; j.s.min += p.min; j.s.notes += p.note;
    j.energie = Math.max(35, (j.energie ?? 100) - p.min * 0.42 * (1.3 - MM().at(j, 'end') / 20));
  }
  /* suspensions : purgées avec les matchs officiels de l'équipe ; puis cartons du match */
  for (const eid of ids){ const e = M.equipes[eid]; for (const jid of e.effectif){ const j = M.joueurs[jid]; if (j.susp && j.susp.n > 0 && !res.perf[jid]){ j.susp.n--; if (!j.susp.n) j.susp = null; } } }
  for (const [id, c] of Object.entries(res.cartons || {})){
    const j = M.joueurs[id]; if (!j) continue;
    if (c === 'j'){ j.cj++; j.s.cj++; if (j.cj >= 3){ j.cj = 0; suspendre(M, j, 1, 'trois avertissements'); } }
    else if (c === 'jr'){ j.s.cj++; j.s.cr++; suspendre(M, j, 1, 'deux avertissements dans le match'); }
    else { j.s.cr++; suspendre(M, j, 2, 'carton rouge direct'); }
  }
  for (const b of res.blessures || []){ const j = M.joueurs[b.id]; if (j && !j.bless){ j.bless = {nom:b.nom, jours:b.jours}; } }
  /* forme récente des équipes */
  ids.forEach((eid, k) => { const e = M.equipes[eid], f = res.score[k], c = res.score[1 - k]; e.forme.push(f > c ? 'V' : f === c ? 'N' : 'D'); if (e.forme.length > 5) e.forme.shift(); });
  if (ids.includes(equipeJoueur(M))){ apresMatchJoueur(M, m, res); tempsDeJeu(M, res); }
}
function suspendre(M, j, n, raison){ j.susp = {n:(j.susp ? j.susp.n : 0) + n, r:raison};
  if (M.manager && M.equipes[M.manager.equipe].effectif.includes(j.id)) message(M, `Suspension : ${nomJ(j)}`, `${nomJ(j)} est suspendu ${n} match${n > 1 ? 's' : ''} (${raison}).`, 'disc'); }
function apresMatchJoueur(M, m, res){
  const id = equipeJoueur(M), k = m.dom === id ? 0 : 1, adv = M.equipes[k ? m.dom : m.ext], f = res.score[k], c = res.score[1 - k];
  /* confiance du président : écart entre le résultat et ce qu'on attendait, d'après les niveaux */
  const nE = MM().niveauEquipe(M, equipeMatch(M, id)), nA = MM().niveauEquipe(M, equipeMatch(M, adv.id)), att = borne(0.5 + (nE - nA) * 0.09 + (k === 0 ? 0.05 : -0.05), 0.1, 0.9);
  const qual = m.coupe ? qualifie(m) === id : null, pts = m.coupe ? (qual ? 1 : 0) : f > c ? 1 : f === c ? 0.4 : 0, delta = (pts - att) * (m.coupe ? 5 : 9);
  M.manager.confiance = Math.round(borne(M.manager.confiance + delta, 0, 100));
  /* v190 : coupe : exploit contre plus fort, élimination contre plus petit ; on ne garde le ralenti des buts que pour les 5 derniers matchs */
  if (m.coupe){ const dv = ordreDiv(adv.div) - ordreDiv(M.equipes[id].div), co = M.coupes && M.coupes[m.coupe];
    if (qual && dv < 0) message(M, `Exploit en ${co ? co.nom : 'coupe'} !`, `${nomEquipe(M, M.equipes[id])} élimine ${nomEquipe(M, adv)}, qui joue ${-dv} division${dv < -1 ? 's' : ''} au-dessus. Le village est en fête.`, 'coupe');
    else if (!qual && dv > 0) message(M, `Élimination en ${co ? co.nom : 'coupe'}`, `Sortis par ${nomEquipe(M, adv)}, une division en dessous : le président fait la grimace.`, 'coupe');
    else if (!qual) message(M, `Fin de parcours en ${co ? co.nom : 'coupe'}`, `${nomEquipe(M, adv)} nous élimine (${m.lib}).`, 'coupe'); }
  { let n = 0; for (let w = M.semaine; w >= 0; w--) for (const x of (M.calendrier[w] || {matchs:[]}).matchs) if (x.res && x.res.clips && (x.dom === id || x.ext === id) && x !== m && ++n >= 5) delete x.res.clips; }
  /* v188 : moral du groupe (résultat, note du match, causerie ; ceux qui n'ont pas joué perdent un peu) */
  const MO = D().EQ.moral, eq = M.equipes[id];
  for (const jid of eq.effectif){ const j = M.joueurs[jid]; if (!j) continue; const p = res.perf[jid];
    let v = (j.moral ?? 50) + (p ? (f > c ? MO.victoire : f === c ? MO.nul : MO.defaite) + (p.note - 6.3) * MO.note : MO.banc) + ((res.moral || {})[jid] || 0);
    j.moral = Math.round(borne(v, 10, 95)); }
  apprendreTactique(M, eq, res, k);   // v191 : automatismes entre ceux qui ont joué ensemble, familiarité du plan de jeu
  for (const b of res.blessures || []) if (M.joueurs[b.id] && M.equipes[id].effectif.includes(b.id)) message(M, `Blessure : ${nomJ(M.joueurs[b.id])}`, `${b.nom}, environ ${b.jours} jours d'absence.`, 'bless');
  finances(M, m, k);
}
function finances(M, m, k){
  const c = M.clubs[M.manager.club], e = M.equipes[M.manager.equipe], E = D().ECO, F = c.fin; if (!F) return;
  const add = (t, cle, v) => { F[t][cle] = (F[t][cle] || 0) + v; F.solde += t === 'rec' ? v : -v; };
  if (k === 0){ add('rec', 'Buvette', Math.round((E.buvette[e.div] || 100) * (0.8 + Math.random() * 0.4))); add('dep', 'Arbitrage', E.arbitrage[e.div] || 70); }
  else add('dep', 'Déplacements', E.deplacement[e.div] || 40);
}
/* le mercredi n'existe pas encore : une semaine = le match du dimanche + la récupération */
function terminerSemaine(M, X){
  const S = semaine(M); if (!S) return null;
  const mj = matchDuJoueur(M);
  if (!M.coupes && M.semaine === 0) lancerCoupes(M);   // v190 : coupes (une partie d'avant la v190 les aura à la saison suivante)
  if (M.manager && M.entrSem !== M.saison * 100 + M.semaine){ M.entrSem = M.saison * 100 + M.semaine; entrainement(M); }
  for (const m of S.matchs){ if (m.res) continue; const moi = mj && m.id === mj.id && X;
    if (moi && m.coupe && X.score[0] === X.score[1]) MM().tirsAuBut(X);
    const res = moi ? MM().resume(X) : simulerMatch(M, m);
    if (m.coupe && res.score[0] === res.score[1] && !res.tab) res.tab = MM().tirsAuButRapide(M, equipeMatch(M, m.dom), equipeMatch(M, m.ext), grainePour(M, m));
    appliquerMatch(M, m, res); }
  avancerCoupes(M, S);
  retourJeunes(M);
  semaineVie(M);
  M.semaine++;
  if (M.manager && !M.manager.limoge) verifierLimogeage(M);
  if (!semaine(M)) finDeSaison(M);
  absences(M);
  return S;
}
function semaineVie(M){
  const r = hasard(melange(M.graine, 'vie', M.saison, M.semaine));
  for (const j of Object.values(M.joueurs)){
    if (j.bless){ j.bless.jours -= 7; if (j.bless.jours <= 0){ j.bless = null; j.energie = 80; if (M.manager && j.eq === M.manager.equipe) message(M, `Retour : ${nomJ(j)}`, `${nomJ(j)} est rétabli.`, 'bless'); } }
    j.energie = Math.min(100, (j.energie ?? 100) + 30 + MM().at(j, 'end') * 0.8);
    if (j.moral != null){ const MO = D().EQ.moral; j.moral = Math.round(j.moral + (MO.centre - j.moral) * MO.retour); }   // v188 : le moral revient doucement vers la normale
    progresser(j, r, 1 / 40 * (j.entr != null ? 0.6 + 0.8 * j.entr : 1));   // v190 : l'entraînement fait progresser
  }
  /* fin de semaine du club : licences et subvention au bon moment */
  if (M.manager){ const c = M.clubs[M.manager.club], F = c.fin, e = M.equipes[M.manager.equipe], E = D().ECO;
    if (F && M.semaine === 1){ F.rec['Licences'] = (F.rec['Licences'] || 0) + c.equipes.length * 18 * (E.licence[e.div] || 100) * 0.55; F.solde += c.equipes.length * 18 * (E.licence[e.div] || 100) * 0.55; }
    if (F && M.semaine === 7){ const v = E.subvention[e.div] || 1200; F.rec['Subvention de la mairie'] = (F.rec['Subvention de la mairie'] || 0) + v; F.solde += v; message(M, 'Subvention de la mairie', `La mairie a versé ${v.toLocaleString('fr-FR')} € au club.`, 'club'); }
    if (F && M.semaine === 3){ const v = Math.round((F.budget || 6000) * 0.22 / 100) * 100; F.rec['Sponsors locaux'] = (F.rec['Sponsors locaux'] || 0) + v; F.solde += v; } }
}
/* progression : vers le potentiel avant 24 ans, déclin après 30 */
function progresser(j, r, part){
  const ca = MM().note20(j, j.poste), pot = j.cache.pot || ca, P = D().POIDS[j.poste] || {}, keys = Object.keys(P), I = idx();
  let p = 0;
  if (j.age <= 23 && pot > ca) p = (pot - ca) * 1.2 * part * (j.age <= 20 ? 1.4 : 1);
  else if (j.age >= 31) p = -(j.age - 30) * 0.5 * part;
  if (!p) return;
  const n = Math.abs(p) * 3; for (let i = 0; i < 3; i++){ if (r() > n) continue; const k = r() < 0.75 && keys.length ? r.choix(keys) : r.choix(D().ATTRS)[0], ii = I[k];
    j.a[ii] = borne(j.a[ii] + (p > 0 ? 1 : -1), 1, 20); }
}
function verifierLimogeage(M){
  const id = equipeJoueur(M); if (!id) return; const cle = pouleDe(M, id), L = M.tables[cle][id];
  if (L.j >= 8 && M.manager.confiance <= 10){ limoger(M, 'Le président a perdu confiance : les résultats sont trop loin de l\'objectif.'); }
}
function limoger(M, raison){
  const c = M.clubs[M.manager.club];
  M.manager.carriere.push({club:c.id, equipe:M.manager.equipe, depuis:M.manager.depuis, jusqua:M.saison, fin:'limogé'});
  M.manager.limoge = true; M.manager.raison = raison;
  message(M, `Limogé par ${c.nom}`, raison + ' Tu peux reprendre une autre équipe de D4 qui cherche un entraîneur.', 'club');
}
function clubsLibres(M){ const div = M.equipes[M.manager.equipe] ? M.equipes[M.manager.equipe].div : 'D4', i = ordreDiv(div), sous = D().DIVISIONS[Math.min(4, i + 1)].id;
  const L = Object.values(M.equipes).filter(e => e.id !== M.manager.equipe && e.club !== M.manager.club && (e.div === div || e.div === sous));
  const r = hasard(melange(M.graine, 'libres', M.saison, M.semaine)); return L.sort(() => r() - 0.5).slice(0, 8).map(e => e.id); }
function reprendre(M, eqId){
  const e = M.equipes[eqId], c = M.clubs[e.club], av = M.equipes[M.manager.equipe];
  if (av && av !== e){ delete av.liens; delete av.fams; }   // v191 : automatismes et plans de jeu restent à l'ancien club
  Object.assign(M.manager, {equipe:eqId, club:c.id, confiance:55, depuis:M.saison, limoge:false, raison:null});
  initClubJoueur(M, hasard(melange(M.graine, 'club', eqId))); objectifSaison(M);
  message(M, `Nouveau départ à ${c.nom}`, `Objectif du président : ${libObjectif(M.manager.objectif)}.`, 'club');
}

/* ---------- jeunes du club ---------- */
const AGE_SENIOR = 17;   // à vérifier dans les règlements (surclassement des U18) : prototype
function jeunes(M){ const c = M.clubs[M.manager.club]; return c.jeunes.map(id => M.joueurs[id]).filter(Boolean); }
function convoquerJeune(M, id){
  const j = M.joueurs[id], e = M.equipes[M.manager.equipe]; if (!j || j.age < AGE_SENIOR) return {ok:false, msg:`Il faut avoir ${AGE_SENIOR} ans pour jouer en seniors`};
  if (e.effectif.includes(id)) return {ok:false, msg:'Déjà dans le groupe'};
  e.effectif.push(id); j.eq = e.id; j.ponctuel = true; numeroter(M, e); return {ok:true, msg:`${nomJ(j)} est convoqué pour le prochain match`};
}
function integrerJeune(M, id){
  const j = M.joueurs[id], c = M.clubs[M.manager.club], e = M.equipes[M.manager.equipe]; if (!j || j.age < AGE_SENIOR) return {ok:false, msg:`Il faut avoir ${AGE_SENIOR} ans pour jouer en seniors`};
  c.jeunes = c.jeunes.filter(x => x !== id); delete j.jeune; delete j.ponctuel; if (!e.effectif.includes(id)) e.effectif.push(id); j.eq = e.id; numeroter(M, e);
  return {ok:true, msg:`${nomJ(j)} intègre le groupe seniors`};
}
function renvoyerJeune(M, id){ const j = M.joueurs[id], e = M.equipes[M.manager.equipe]; if (!j || !j.jeune) return; e.effectif = e.effectif.filter(x => x !== id); e.tit = e.tit.map(x => x === id ? null : x); e.banc = e.banc.filter(x => x !== id); delete j.ponctuel; j.eq = null; verifierCompo(M, e.id); }
/* après le match, un jeune convoqué ponctuellement retourne chez les jeunes */
function retourJeunes(M){ if (!M.manager) return; const e = M.equipes[M.manager.equipe]; for (const id of e.effectif.slice()){ const j = M.joueurs[id]; if (j && j.jeune) renvoyerJeune(M, id); } }

/* ---------- fin de saison : montées, descentes, nouvelle saison ---------- */
function finDeSaison(M){
  const r = hasard(melange(M.graine, 'ete', M.saison)), bilan = [], idJ = equipeJoueur(M);
  const C = {}; for (const cle of Object.keys(M.poules)) C[cle] = classement(M, cle);
  const champion = cle => C[cle][0] && C[cle][0].id;
  /* palmarès */
  for (const [cle, L] of Object.entries(C)) if (L[0]) M.palmares.push({saison:M.saison, poule:cle, champion:L[0].id, nom:nomEquipe(M, M.equipes[L[0].id])});
  /* bilan du manager */
  if (M.manager && !M.manager.limoge){ const cle = pouleDe(M, idJ), rang = C[cle].findIndex(l => l.id === idJ) + 1, n = C[cle].length, ok = objectifAtteint(M, rang, n);
    M.manager.confiance = Math.round(borne(M.manager.confiance + (ok ? 18 : -22), 0, 100));
    M.histo.push({saison:M.saison, equipe:idJ, poule:cle, rang, n, objectif:M.manager.objectif, ok});
    bilan.push(`${nomEquipe(M, M.equipes[idJ])} termine ${rang}${rang === 1 ? 'er' : 'e'} sur ${n}. Objectif ${ok ? 'atteint' : 'manqué'}.`);
    if (M.manager.confiance < 25) limoger(M, `Objectif manqué (${libObjectif(M.manager.objectif).toLowerCase()}) : le bureau change d'entraîneur.`);
  }
  /* mouvements */
  const mv = mouvements(M, C, r);
  if (M.manager && mv[idJ]){ const av = M.equipes[idJ].div, ap = mv[idJ]; bilan.push(ordreDiv(ap) < ordreDiv(av) ? `Montée en ${D().DIVISIONS[ordreDiv(ap)].nom} !` : `Descente en ${D().DIVISIONS[ordreDiv(ap)].nom}.`); }
  for (const [id, div] of Object.entries(mv)) M.equipes[id].div = div;
  repartirPoules(M, r);
  /* équipes et joueurs : âge, retraites, effectifs complétés */
  ete(M, r);
  M.saison++; M.semaine = 0;
  M.calendrier = calendrierSaison(M, r); remettreClassements(M); lancerCoupes(M);
  for (const c of Object.values(M.clubs)) c.rep = repClub(M, c);
  if (M.manager && !M.manager.limoge){ objectifSaison(M); const e = M.equipes[idJ];
    bilan.push(`Saison ${M.saison}-${M.saison + 1} : ${D().DIVISIONS.find(d => d.id === e.div).nom}, poule ${e.poule}. Objectif : ${libObjectif(M.manager.objectif)}.`); }
  message(M, `Bilan de la saison ${M.saison - 1}-${M.saison}`, bilan.filter(Boolean).join('\n'), 'saison');
}
/* renvoie {équipe: nouvelle division} selon les règles du District (article 2, 2026-2027) */
function mouvements(M, C, r){
  const div = id => M.equipes[id].div, out = {}, MT = D().MONTEES, P = id => M.equipes[id];
  const parDiv = d => Object.keys(M.poules).filter(k => k.startsWith(d + '-')).map(k => C[k]);
  const ratio = l => l.j ? l.pts / l.j : 0;
  /* R3 : deux derniers relégués (les tarnais vont en D1 ; les autres quittent le jeu et sont remplacés par un promu d'un autre district) */
  const r3 = parDiv('R3')[0] || [], descR3 = r3.slice(-MT.R3.descend).map(l => l.id), descTarn = descR3.filter(id => !M.clubs[P(id).club].ext || (M.manager && M.manager.equipe === id)).length;
  for (const id of descR3){ if (M.clubs[P(id).club].ext && !(M.manager && M.manager.equipe === id)) out[id] = 'HORS'; else out[id] = 'D1'; }   // l'équipe du joueur reste dans le jeu
  /* montées (avec la règle : une réserve ne monte pas dans la division de son équipe supérieure) */
  const peutMonter = (id, vers) => { const e = P(id); return !M.clubs[e.club].equipes.some(o => o !== id && P(o).num < e.num && (out[o] || P(o).div) === vers); };
  const choisirMontees = (d, vers) => {
    const Ls = parDiv(d), rules = MT[d], montes = [];
    const premiers = Ls.map(L => L.find(l => peutMonter(l.id, vers))).filter(Boolean);
    montes.push(...premiers.map(l => l.id));
    let nbSec = rules.seconds || 0; if (rules.secondsParPoules) nbSec = rules.secondsParPoules[Ls.length] || Math.max(0, Ls.length - 1);
    const seconds = Ls.map(L => L.filter(l => !montes.includes(l.id) && peutMonter(l.id, vers))[0]).filter(Boolean).sort((a, b) => ratio(b) - ratio(a) || (b.bp - b.bc) / (b.j || 1) - (a.bp - a.bc) / (a.j || 1));
    montes.push(...seconds.slice(0, nbSec).map(l => l.id));
    return montes;
  };
  const up = {D1:choisirMontees('D1', 'R3').slice(0, 1), D2:choisirMontees('D2', 'D1'), D3:choisirMontees('D3', 'D2'), D4:choisirMontees('D4', 'D3')};
  up.D1.forEach(id => { out[id] = 'R3'; }); up.D2.forEach(id => { out[id] = 'D1'; }); up.D3.forEach(id => { out[id] = 'D2'; }); up.D4.forEach(id => { out[id] = 'D3'; });
  /* descentes : nombre de base + une par descente tarnaise de R3 ; D3 → D4 selon le nombre de poules de D4 */
  const nbD4 = parDiv('D4').length, descD3 = {3:4, 4:6, 5:8}[nbD4] || 6;
  const descendre = (d, vers, n) => {
    const Ls = parDiv(d), parPoule = Math.floor(n / Ls.length), reste = n - parPoule * Ls.length, ids = [];
    for (const L of Ls) ids.push(...L.filter(l => !out[l.id]).slice(-parPoule).map(l => l.id));
    if (reste){ const cands = Ls.map(L => L.filter(l => !out[l.id] && !ids.includes(l.id)).slice(-1)[0]).filter(Boolean).sort((a, b) => ratio(a) - ratio(b)); ids.push(...cands.slice(0, reste).map(l => l.id)); }
    ids.forEach(id => { out[id] = vers; });
  };
  descendre('D1', 'D2', MT.D1.descend + descTarn); descendre('D2', 'D3', MT.D2.descend * 2 + descTarn); descendre('D3', 'D4', descD3 + descTarn);
  /* réserve qui se retrouve dans la division de son équipe supérieure : rétrogradée */
  for (const c of Object.values(M.clubs)){ const L = c.equipes.map(P).sort((a, b) => a.num - b.num);
    for (let i = 1; i < L.length; i++){ const nd = out[L[i].id] || L[i].div, nh = out[L[i - 1].id] || L[i - 1].div;
      if (nd !== 'HORS' && ordreDiv(nd) <= ordreDiv(nh) && ordreDiv(nh) < 4) out[L[i].id] = D().DIVISIONS[ordreDiv(nh) + 1].id; } }
  /* repêchages : une division incomplète (réserve rétrogradée…) reprend le mieux classé de la division du dessous */
  const fin = id => out[id] || P(id).div, rangRel = {};
  for (const L of Object.values(C)) L.forEach((l, i) => { rangRel[l.id] = (i + 1) / L.length - ratio(l) / 10; });
  for (const DV of D().DIVISIONS.slice(1, 4)){
    const cible = DV.taille * DV.poules.length, dessous = D().DIVISIONS[ordreDiv(DV.id) + 1].id;
    let n = Object.keys(M.equipes).filter(id => fin(id) === DV.id).length;
    const cands = Object.keys(M.equipes).filter(id => fin(id) === dessous && P(id).div === dessous).sort((a, b) => (rangRel[a] ?? 9) - (rangRel[b] ?? 9));
    for (const id of cands){ if (n >= cible) break; if (!peutMonter(id, DV.id)) continue; out[id] = DV.id; n++; }
  }
  return out;
}
function repartirPoules(M, r){
  /* clubs hors district relégués de R3 : remplacés par un promu d'un autre district */
  for (const e of Object.values(M.equipes).filter(e => e.div === 'HORS')){
    const c = M.clubs[e.club]; c.equipes = c.equipes.filter(x => x !== e.id); for (const id of e.effectif) delete M.joueurs[id]; delete M.equipes[e.id];
    if (!c.equipes.length) delete M.clubs[c.id];
  }
  /* R3 complétée à 12 si besoin */
  const r3 = Object.values(M.equipes).filter(e => e.div === 'R3');
  while (r3.length < 12){ const libres = D().PROMUS_EXT.filter(([id]) => !M.clubs[id]); if (!libres.length) break; const [id, nom, sigle, dep] = r.choix(libres);
    M.clubs[id] = creerClub(id, nom, sigle, dep, r); const ne = creerEquipe(M, r, id, 1, 'R3', 'D'); ne.niv = Math.round((D().DIVISIONS[1].niveau + 0.8 + r.gauss() * 0.6) * 10) / 10;
    for (const jid of ne.effectif.slice()){ delete M.joueurs[jid]; } ne.effectif = []; completerEffectif(M, r, ne, true); compoAuto(M, ne.id); r3.push(ne); }
  M.poules = {};
  for (const DV of D().DIVISIONS){
    const L = Object.values(M.equipes).filter(e => e.div === DV.id), np = DV.id === 'D4' ? Math.max(3, Math.min(5, Math.round(L.length / 10))) : DV.poules.length;
    const noms = DV.id === 'D4' ? 'ABCDE'.slice(0, np).split('') : DV.poules;
    /* on garde sa poule si elle existe encore ; sinon la plus petite */
    const P = Object.fromEntries(noms.map(n => [n, []]));
    for (const e of L.sort((a, b) => a.id.localeCompare(b.id))){ const garde = P[e.poule] && P[e.poule].length < Math.ceil(L.length / np);
      const pl = garde ? e.poule : noms.slice().sort((a, b) => P[a].length - P[b].length)[0]; P[pl].push(e.id); e.poule = pl; }
    for (const [n, ids] of Object.entries(P)) if (ids.length) M.poules[DV.id + '-' + n] = ids;
  }
}
function ete(M, r){
  for (const e of Object.values(M.equipes)){
    /* âge, arrêts (le foot amateur s'arrête aussi pour le travail, la famille…) */
    for (const id of e.effectif.slice()){ const j = M.joueurs[id]; j.age++; j.cj = 0; j.susp = null; j.hist.push({saison:M.saison, eq:e.id, ...j.s}); if (j.hist.length > 12) j.hist.shift(); j.s = statsSaison();
      const pArret = j.age >= 36 ? 0.55 : j.age >= 33 ? 0.25 : j.age >= 28 ? 0.06 : 0.04;
      if (r() < pArret && !(M.manager && e.id === M.manager.equipe && e.effectif.length <= 15)){ e.effectif = e.effectif.filter(x => x !== id); delete M.joueurs[id];
        if (M.manager && e.id === M.manager.equipe) message(M, `Départ : ${nomJ(j)}`, `${nomJ(j)} (${j.age} ans) arrête ou quitte le club.`, 'club'); } }
    /* le niveau de l'équipe suit sa division (et un peu ses résultats) */
    const DV = D().DIVISIONS.find(d => d.id === e.div); e.niv = Math.round((e.niv * 0.6 + (DV.niveau + r.gauss() * DV.ecart * 0.6) * 0.4) * 10) / 10;
    const avant = e.effectif.length; completerEffectif(M, r, e, false);
    while (e.effectif.length < 16){ const j = creerJoueur(M, r, r.choix(D().EFFECTIF), e.niv - 0.4 + r.gauss() * 0.8, ageDepart(r), e.id); e.effectif.push(j.id); }
    if (M.manager && e.id === M.manager.equipe && e.effectif.length > avant) message(M, 'Arrivées', `${e.effectif.length - avant} joueur${e.effectif.length - avant > 1 ? 's' : ''} du coin rejoignent le groupe pour compléter l'effectif.`, 'club');
    numeroter(M, e); compoAuto(M, e.id);
    for (const id of e.effectif) M.joueurs[id].energie = 100;
  }
  /* jeunes du club du joueur : un an de plus ; à 19 ans, intégrés ou partis ; une nouvelle génération */
  if (M.manager){ const c = M.clubs[M.manager.club], e = M.equipes[M.manager.equipe];
    for (const id of c.jeunes.slice()){ const j = M.joueurs[id]; if (!j) continue; j.age++; progresser(j, r, 0.5);
      if (j.age >= 19){ c.jeunes = c.jeunes.filter(x => x !== id); if (MM().note20(j, j.poste) >= e.niv - 1.5){ integrerJeune(M, id); message(M, `Jeune promu : ${nomJ(j)}`, `${nomJ(j)} a 19 ans et rejoint les seniors.`, 'jeunes'); } else delete M.joueurs[id]; } }
    const n = r.ent(2, 4); for (let i = 0; i < n; i++) c.jeunes.push(creerJeune(M, r, c, e).id);
    if (c.fin){ c.fin.journal.push({saison:M.saison, rec:c.fin.rec, dep:c.fin.dep, solde:c.fin.solde}); c.fin.rec = {}; c.fin.dep = {}; c.fin.budget = D().ECO.budget[e.div] || 6000; }
  }
}

/* ---------- sauvegarde (attributs compactés en lettres) ---------- */
const enLettres = a => a.map(v => String.fromCharCode(64 + v)).join('');
const deLettres = s => [...s].map(c => c.charCodeAt(0) - 64);
function serialiser(M){ return JSON.stringify(M, (k, v) => k === 'a' && Array.isArray(v) && typeof v[0] === 'number' ? enLettres(v) : v); }
function charger(txt){
  const M = typeof txt === 'string' ? JSON.parse(txt) : txt;
  if (!M || !M.joueurs || !M.equipes || !(M.v >= 1 && M.v <= VERSION)) throw new Error('Fichier DM27 illisible ou d\'une version plus récente');
  for (const j of Object.values(M.joueurs)) if (typeof j.a === 'string') j.a = deLettres(j.a);
  if (M.manager && M.equipes[M.manager.equipe]) initTactique(M, M.equipes[M.manager.equipe]);   // v191 : parties d'avant (automatismes de départ)
  return M;
}

root.DM = {initTactique, apprendreTactique, COUPES, lancerCoupes, absent, rapport, candidats, recruter, liberer, periodeMutations, compteurMutes, MUT, qualifie, libTour, TRAVAIL_WE, nouveauMonde, choisirClub, clubsDeDepart, clubsLibres, reprendre, compoAuto, verifierCompo, equipeMatch, nomEquipe, note, dispo, nomJ, classement, pouleDe, rangDe,
  semaine, matchDuJoueur, preparerMatch, simulerMatch, terminerSemaine, appliquerMatch, equipeJoueur, libObjectif, jeunes, convoquerJeune, integrerJeune, renvoyerJeune, retourJeunes,
  serialiser, charger, ordreDiv, message, finDeSaison, AGE_SENIOR, tireursAuto, numeroter};
})(typeof window !== 'undefined' ? window : globalThis);
