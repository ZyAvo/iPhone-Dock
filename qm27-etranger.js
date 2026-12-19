// mon-ecran-version: 895db474
/* QM27 (v203) — le recrutement à l'étranger, sans affichage. Expose window.QMRE. Chargé après qm27-mondial.js (QMW).
   Cellule : jusqu'à 3 recruteurs à l'étranger (U.staff.etr1 à etr3, rôle « etr »), autant que le niveau de la Volière (1, 2, 3 et plus).
   Chacun a un continent attitré et une connaissance de ce continent (0 à 100) qui monte avec les semaines et repart de zéro quand il change
   d'affectation (de 40 s'il en est natif). Missions : un club (6 semaines), un championnat (10 semaines) ou un profil (rapport tous les mois),
   avec des frais de déplacement chaque semaine en plus du salaire.
   Joueurs lointains : jamais enregistrés. L'effectif d'un club d'un autre continent est recalculé à la demande (graine, club, place, génération) :
   chaque place garde le même joueur 3 à 6 saisons, qui vieillit et suit la réputation du club, puis un autre arrive.
   Vivier (M.etranger.viv, 80 au plus) : les joueurs repérés par les recruteurs. Ils sont recréés au chargement en propriétés non énumérables
   de M.joueurs (j.etr = j.viv = 1), absentes des boucles et de la sauvegarde ; seule leur liste est enregistrée (≈ 4 Ko plein).
   Transferts : hibou comme d'habitude, réponse au temps suivant du mercato (été et janvier) ; prix, salaire et envie selon la réputation des
   deux continents ; acclimatation de quelques semaines ; les plus riches clubs de l'ordinateur recrutent aussi, rarement, à l'étranger. */
(function(root){
'use strict';
const D = root.QMD, EQ = D.EQ, QMC = root.QMC, W = root.QMW;
if (!D || !QMC || !W || !W.rep || !W.continentDeClub) return;
const Q = () => root.QM, H = () => root.QMH;
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const arrondi = (x, p) => Math.round(x / p) * p;
const rng = (M, ...cle) => Q().hasard(Q().melange(M.graine, ...cle));
const tic = M => M.tic || 0;
const nomJ = j => Q().nomJ(j);
const club = (M, id) => M.clubs[id] || (M.reserve && M.reserve[id]);
const monClub = M => M.manager && M.manager.club ? club(M, M.manager.club) : null;
const euros = x => QMC.euros(x);
const n20 = j => Q().note20(j, j.poste);

/* ---------- réglages ---------- */
const X = {
  places:3, max:80, cles:['etr1', 'etr2', 'etr3'],
  missions:{
    club:{nom:'un club', sem:6, gain:9, frais:0.45, rapport:5},
    ligue:{nom:'un championnat', sem:10, gain:3.5, frais:0.6, rapport:8},
    profil:{nom:'un profil', sem:4, gain:5, frais:0.3, rapport:6},
  },
  conn:{semaine:2.5, mission:1.5, natif:40},   // connaissance du continent : +2,5 par semaine, +1,5 en mission
  suivi:4,                                      // joueur du vivier supervisé : +4 de connaissance par semaine, ×(qualité du recruteur du continent)
  prix:0.18, sal:0.12, envie:{base:27, pente:6.5},
  acc:{base:6, ada14:2, ada11:1, langue:3, pays:4, min:1, moral:1.2, forme:0.3},
  ia:{proba:0.1, top:4, ecart:12},
  indemnite:8,
};
const EFF = ['P', 'P', 'P', 'B', 'B', 'A', 'G', 'P', 'P', 'P', 'B', 'B', 'A', 'G', 'P', 'B'];
const AGES = [[17, 2], [18, 4], [19, 5], [20, 6], [21, 7], [22, 7], [23, 7], [24, 7], [25, 7], [26, 7], [27, 7], [28, 7], [29, 6], [30, 6], [31, 5], [32, 4], [33, 3], [34, 2], [35, 1]];
const AGES_NOUVEAU = [[17, 3], [18, 5], [19, 6], [20, 6], [21, 6], [22, 5], [23, 4], [24, 3], [25, 2], [26, 2], [27, 1]];
const DEF = {}; for (const d of D.CLUBS) DEF[d[0]] = d;
const CLUBS_LIGUE = {}; for (const d of D.CLUBS) (CLUBS_LIGUE[d[4]] = CLUBS_LIGUE[d[4]] || []).push(d[0]);
/* zones de langue : l'acclimatation est plus courte dans un pays de même langue */
const LANGUES = {
  en:'ENG SCO WAL IRL USA CAN JAM TRI AUS NZL FIJ PNG NGA GHA KEN ZIM ZAM RSA TAN SGP IND PHI',
  fr:'FRA BEL LUX CAN SEN CIV MLI CMR COD GAB CGO MAR ALG TUN NCL TAH',
  es:'ESP CUB DOM MEX GUA CRC HON SLV PAN COL VEN ECU PER BOL ARG CHI URU PAR',
  pt:'BRA ANG', ar:'MAR ALG TUN EGY UAE KSA QAT', de:'GER AUT LUX', nl:'NED BEL', no:'DEN SWE NOR ISL', it:'ITA',
};
const ZONES = {}; for (const [l, s] of Object.entries(LANGUES)) for (const n of s.split(' ')) (ZONES[n] = ZONES[n] || []).push(l);
const chez = c => ({am:'les Amériques', eu:'l\'Europe', af:'l\'Afrique', ao:'l\'Asie-Océanie'})[c] || c;
const memeLangue = (a, b) => (ZONES[a] || []).some(l => (ZONES[b] || []).includes(l));

/* ---------- état ---------- */
const E = M => M.etranger || (M.etranger = {viv:[], hib:[], pris:{}, rep:{}, acc:[], cand:[], candS:0, cont:W.contDe(M)});
const contDe = M => W.contDe(M);
const contClub = id => DEF[id] ? W.contDeLigue(DEF[id][4]) : null;
const estLointain = (M, id) => !!DEF[id] && contClub(id) !== contDe(M) && !(M.clubs[id] && M.clubs[id].ligue && !M.clubs[id].etr);
/* réputation d'un continent : l'Europe est l'étalon (≈ 67), les autres partent plus bas et rattrapent avec l'essor */
const repCont = (M, c) => c === 'eu' ? W.DEPART.eu : Math.min(W.DEPART.eu, W.DEPART[c] + (W.essor ? W.essor(M, c) : 0));
const ecart = (M, src) => (repCont(M, contDe(M)) - repCont(M, src)) / 10;   // > 0 : le joueur vient d'un continent moins coté (Afrique → Europe : 1,2)

/* ---------- joueurs lointains, recalculés à la demande ---------- */
const niveauRep = rep => EQ.niveauMin + (rep - 40) / 45 * (EQ.niveauMax - EQ.niveauMin);
const courbeAge = a => a < 22 ? -(22 - a) * 0.25 : a > 31 ? -(a - 31) * 0.25 : 0;
function place(M, cid, i){
  const r = rng(M, 'etrPlace', cid, i), T = r.ent(3, 6), off = r.ent(0, T - 1);
  const g = Math.floor((M.saison - 2026 + off) / T), debut = 2026 + g * T - off;
  return {T, g, debut, fin:debut + T - 1};
}
function joueurEtr(M, cid, i){
  const d = DEF[cid]; if (!d) return null;
  const pl = place(M, cid, i), pk = cid + '.' + i, p = E(M).pris[pk], n = p && p.g === pl.g ? p.n : 0, tag = 'b'.repeat(n);
  const id = `e${cid}.${i}.${pl.g}${tag}`, r = rng(M, 'etrJ', cid, i, pl.g, tag);
  const age0 = n || pl.g > 0 ? r.pondere(AGES_NOUVEAU) : r.pondere(AGES), arrivee = n ? (p.s || pl.debut) : pl.debut;
  const age = age0 + Math.max(0, M.saison - arrivee), nat = r.pondere(D.ORIGINES[d[3]] || [[d[3], 1]]), rep = W.rep(M, cid);
  const lvl = niveauRep(rep) + (i < 7 ? 0.6 : -0.9) + r.gauss() * 0.9 + courbeAge(age);
  const j = Q().creerJoueur(rng(M, 'etrA', cid, i, pl.g, tag), nat, EFF[i], lvl, age, id);
  const sal = QMC.salaireDemande(j, null) * (0.85 + rep / 250) / (0.85 + 60 / 250);
  Object.assign(j, {etr:1, viv:1, club:cid, num:i + 1, sx:M.saison, contrat:{fin:pl.fin, sal:arrondi(sal, 50)}});
  return j;
}
const CACHE = new Map();
function effectif(M, cid){
  if (!DEF[cid]) return [];
  const k = `${M.graine}|${M.saison}|${cid}|${Math.round(W.rep(M, cid) * 10)}|${Object.keys(E(M).pris).filter(x => x.startsWith(cid + '.')).map(x => x + E(M).pris[x].n).join()}`;
  if (!CACHE.has(k)){ if (CACHE.size > 120) CACHE.clear(); CACHE.set(k, EFF.map((_, i) => joueurEtr(M, cid, i))); }
  return CACHE.get(k);
}
const decoder = id => { const m = /^e(.+)\.(\d+)\.(\d+)(b*)$/.exec(id || ''); return m ? {cid:m[1], i:+m[2], g:+m[3], n:m[4].length} : null; };
/* le joueur du vivier tel qu'il est cette saison, posé dans M.joueurs sans être énumérable ; null s'il est parti (retraite, autre club, continent actif) */
function poser(M, id){
  const x = decoder(id); if (!x || !estLointain(M, x.cid)) return null;
  const j = joueurEtr(M, x.cid, x.i); if (!j || j.id !== id) return null;
  const ancien = M.joueurs[id]; if (ancien && ancien.viv){ for (const k of ['moral', 'forme']) j[k] = ancien[k]; }
  Object.defineProperty(M.joueurs, id, {value:j, enumerable:false, configurable:true, writable:true});
  return j;
}
const continentDe = j => j && j.club ? contClub(j.club) : null;

/* ---------- vivier ---------- */
function retirer(M, id, pourquoi){
  const e = E(M), x = e.viv.find(v => v.id === id); e.viv = e.viv.filter(v => v.id !== id); e.hib = e.hib.filter(o => o.j !== id); delete e.rep[id];
  const j = M.joueurs[id], U = monClub(M);
  if (j && j.viv) delete M.joueurs[id];
  if (M.vest && M.vest.conn) delete M.vest.conn[id];
  if (U && U.suivi && U.suivi.includes(id)){ U.suivi = U.suivi.filter(s => s !== id); if (pourquoi && j) Q().message(M, `Vivier : ${nomJ(j)} n'est plus disponible`, pourquoi, 'mercato'); }
  return x;
}
function ajouter(M, j, s, k0){
  const e = E(M), U = monClub(M), deja = e.viv.find(v => v.id === j.id);
  if (deja){ deja.t = tic(M); deja.r = s ? `${s.p} ${s.n}` : deja.r; }
  else e.viv.push({id:j.id, t:tic(M), r:s ? `${s.p} ${s.n}` : ''});
  const x = poser(M, j.id); if (!x) return;
  const h = H(); if (h && k0){ const k = h.connaissance(M, x); if (k < k0) h.connaitre(M, x.id, k0 - k); }
  /* 80 au plus : les plus anciens sortent, sauf ceux que tu supervises et ceux qu'un hibou va chercher */
  const garde = new Set([...(U ? U.suivi : []), ...e.hib.map(o => o.j)]);
  while (e.viv.length > X.max){ const v = e.viv.filter(y => !garde.has(y.id)).sort((a, b) => a.t - b.t)[0]; if (!v) break; retirer(M, v.id); }
}
function vivier(M){
  return E(M).viv.map(v => ({v, j:M.joueurs[v.id] && M.joueurs[v.id].viv ? M.joueurs[v.id] : poser(M, v.id)})).filter(x => x.j);
}
/* au chargement, à chaque semaine et avant l'affichage : joueurs du vivier posés pour la saison en cours, partis retirés, changement de continent */
function assurer(M){
  if (!M || !M.clubs || !M.joueurs) return;
  const e = E(M);
  if (e.cont !== contDe(M)){
    e.cont = contDe(M);
    for (const v of e.viv.slice()) if (!decoder(v.id) || !estLointain(M, decoder(v.id).cid)) retirer(M, v.id);
    const U = monClub(M); if (U) for (const s of recruteurs(M)) if (s.cont === contDe(M)){ s.cont = null; s.mi = null; s.conn = 0; }
  }
  for (const v of e.viv.slice()){
    const j = M.joueurs[v.id];
    if (j && j.viv && j.sx === M.saison) continue;
    if (!poser(M, v.id)) retirer(M, v.id, j ? `${nomJ(j)} a quitté son club ou pris sa retraite : il sort du vivier.` : '');
  }
  /* les recruteurs à l'étranger appartiennent au club du manager : un club qu'il quitte s'en sépare */
  for (const c of Object.values(M.clubs)) if (c.staff && c.id !== (M.manager && M.manager.club)) for (const k of X.cles) if (c.staff[k]) delete c.staff[k];
  for (const [k, p] of Object.entries(e.pris)){ const x = k.split('.'), i = +x.pop(), cid = x.join('.'); if (!DEF[cid] || place(M, cid, i).g !== p.g) delete e.pris[k]; }
  if (M.manager && M.manager.club && !M.avisV203){ M.avisV203 = 1;
    Q().message(M, 'QM27 : recruter sur les autres continents', 'Nouveau : la **cellule de recrutement à l\'étranger** (Bureau du recrutement › Cellule à l\'étranger, ou Staff). Embauche jusqu\'à trois recruteurs selon le niveau de la Volière, donne à chacun un continent, puis envoie-le observer un club (6 semaines), sillonner un championnat (10 semaines) ou chercher un profil (rapport chaque mois). Les joueurs repérés entrent dans le **vivier** (Mercato › À l\'étranger) ; on les achète par hibou pendant les mercatos d\'été et de janvier.\n\nUn joueur d\'un continent moins coté coûte moins cher et se laisse plus facilement convaincre ; dans l\'autre sens, c\'est l\'inverse. Il lui faut quelques semaines pour s\'acclimater.', 'mercato'); }
}

/* ---------- la cellule ---------- */
const places = M => { const U = monClub(M); return U ? Math.min(X.places, Math.max(1, QMC.niv(U, 'voliere'))) : 0; };
const recruteurs = M => { const U = monClub(M); return U ? X.cles.map(k => U.staff[k] ? Object.assign(U.staff[k], {cle:k}) : null).filter(Boolean) : []; };
const recruteur = (M, cle) => { const U = monClub(M); return U && U.staff[cle] ? U.staff[cle] : null; };
function candidats(M){
  const e = E(M);
  if (e.candS !== M.saison || !e.cand || e.cand.length < 2){
    const r = rng(M, 'etrCand', M.saison, e.cand ? e.cand.length : 0), L = [];
    for (let k = 0; k < 4; k++) L.push(nouveauCandidat(M, r));
    e.cand = L; e.candS = M.saison;
  }
  return e.cand;
}
function nouveauCandidat(M, r){
  const conts = W.CONTINENTS.map(c => c.id).filter(c => c !== contDe(M)), c = r.choix(conts), nats = Object.keys(D.NATIONS).filter(n => W.continentDeNation(n) === c);
  const s = QMC.creerStaff(M, r, 'etr', 6 + r() * 12, r.choix(nats)); s.natif = c; return s;
}
function embaucher(M, sid, cont){
  const U = monClub(M), e = E(M); if (!U) return {ok:false, msg:'Il te faut un club.'};
  const s = (e.cand || []).find(x => x.id === sid); if (!s) return {ok:false, msg:'Ce recruteur n\'est plus libre.'};
  const libre = X.cles.slice(0, places(M)).find(k => !U.staff[k]);
  if (!libre) return {ok:false, msg:`La Volière (niveau ${QMC.niv(U, 'voliere')}) n'accueille que ${places(M)} recruteur${places(M) > 1 ? 's' : ''} à l'étranger : sépare-toi d'un recruteur ou agrandis-la.`};
  if (QMC.masse(M, U) + s.sal > U.masseMax) return {ok:false, msg:`Le président refuse : la masse salariale passerait au-dessus de ${euros(U.masseMax)} par semaine.`};
  cont = cont && cont !== contDe(M) ? cont : s.natif !== contDe(M) ? s.natif : W.CONTINENTS.find(c => c.id !== contDe(M)).id;
  e.cand = e.cand.filter(x => x.id !== sid); e.cand.push(nouveauCandidat(M, rng(M, 'etrCand', tic(M), sid)));
  Object.assign(s, {role:'etr', cont, conn:s.natif === cont ? X.conn.natif : 0, depuis:tic(M), mi:null}); delete s.cle;
  U.staff[libre] = s;
  Q().message(M, `${s.p} ${s.n} rejoint la cellule de recrutement`, `Recruteur à l'étranger (note ${s.note}), ${euros(s.sal)} par semaine. Continent : ${W.continent(cont).nom}${s.natif === cont ? ', qu\'il connaît déjà bien' : ''}.`, 'staff');
  return {ok:true, msg:`${s.p} ${s.n} embauché`};
}
function renvoyer(M, cle){
  const U = monClub(M), s = recruteur(M, cle); if (!s) return {ok:false, msg:'Poste vide.'};
  const indem = s.sal * X.indemnite; if (indem > U.budget) return {ok:false, msg:`Indemnité trop chère : ${euros(indem)}.`};
  QMC.compter(U, 'dep', 'indemnites', indem); delete U.staff[cle];
  Q().message(M, `${s.p} ${s.n} quitte la cellule`, `Indemnité de départ : ${euros(indem)}.`, 'staff');
  return {ok:true, msg:`${s.p} ${s.n} part (${euros(indem)})`};
}
function affecter(M, cle, cont){
  const s = recruteur(M, cle); if (!s) return {ok:false, msg:'Poste vide.'};
  if (cont === contDe(M)) return {ok:false, msg:'Ton chef recruteur couvre déjà ce continent.'};
  if (!W.CONTINENTS.some(c => c.id === cont)) return {ok:false, msg:'Continent inconnu.'};
  if (s.cont === cont) return {ok:true, msg:'Rien ne change.'};
  Object.assign(s, {cont, conn:s.natif === cont ? X.conn.natif : 0, depuis:tic(M), mi:null});
  return {ok:true, msg:`${s.p} ${s.n} part pour ${chez(cont)}`};
}
const qualite = (M, s) => (0.5 + s.note / 20) * (0.35 + 0.65 * (s.conn || 0) / 100) * (1 + (root.QMG && root.QMG.eff ? root.QMG.eff(M, 'jug') : 0) * 0.04);
const fraisSemaine = s => s.mi ? arrondi(s.sal * X.missions[s.mi.type].frais, 50) : 0;
function lancer(M, cle, type, cible, budget){
  const s = recruteur(M, cle), T = X.missions[type]; if (!s) return {ok:false, msg:'Poste vide.'};
  if (!T) return {ok:false, msg:'Mission inconnue.'};
  if (!s.cont) return {ok:false, msg:'Choisis d\'abord son continent.'};
  if (type === 'club' && (contClub(cible) !== s.cont || !estLointain(M, cible))) return {ok:false, msg:'Ce club n\'est pas sur son continent.'};
  if (type === 'ligue' && !W.continent(s.cont).ligues.includes(cible)) return {ok:false, msg:'Ce championnat n\'est pas sur son continent.'};
  const P = root.QMG && root.QMG.PROFILS; if (type === 'profil' && (!P || !P[cible])) return {ok:false, msg:'Profil inconnu.'};
  s.mi = {type, cible, debut:tic(M), dernier:tic(M), b:+budget || 0};
  const ou = type === 'club' ? DEF[cible][1] : type === 'ligue' ? W.ligue(cible).nom : P[cible][0].toLowerCase();
  return {ok:true, msg:type === 'profil' ? `${s.p} ${s.n} cherche : ${ou}. Premier rapport dans 4 semaines.` : `${s.p} ${s.n} part pour ${ou} (${T.sem} semaines).`};
}
function arreter(M, cle){ const s = recruteur(M, cle); if (s) s.mi = null; return {ok:true}; }
const nomMission = (M, mi) => !mi ? '' : mi.type === 'club' ? (W.clubLeger(M, mi.cible) || {nom:mi.cible}).nom : mi.type === 'ligue' ? W.ligue(mi.cible).nom : ((root.QMG.PROFILS[mi.cible] || [])[0] || mi.cible);
const reste = (M, mi) => mi.type === 'profil' ? Math.max(1, 4 - (tic(M) - mi.dernier)) : Math.max(0, X.missions[mi.type].sem - (tic(M) - mi.debut));
/* joueurs que couvre une mission */
function couverts(M, mi){
  if (mi.type === 'club') return effectif(M, mi.cible);
  if (mi.type === 'ligue') return (CLUBS_LIGUE[mi.cible] || []).flatMap(id => effectif(M, id));
  return [];
}
function profilCandidats(M, s, mi){
  const P = root.QMG.PROFILS[mi.cible]; if (!P) return [];
  const L = W.continent(s.cont).ligues.flatMap(l => CLUBS_LIGUE[l] || []).flatMap(id => effectif(M, id));
  return L.filter(j => (P[1] ? P[1](j) : j.contrat && j.contrat.fin <= M.saison) && (!mi.b || prix(M, j) <= mi.b));
}
/* estimation du recruteur, juste à ± (1 − connaissance) */
function estime(M, j, k, cle){ const r = rng(M, 'etrEst', j.id, cle || '', tic(M)), f = 1 - k / 100; return {n:n20(j) * 5 + r.gauss() * f * 9, p:j.cache.pot * 5 + r.gauss() * f * 13}; }
function rapport(M, s, mi){
  const T = X.missions[mi.type], q = qualite(M, s), k0 = Math.min(85, 10 + T.sem * T.gain * q), P = root.QMG.PROFILS;
  const cand = mi.type === 'profil' ? profilCandidats(M, s, mi) : couverts(M, mi);
  const score = j => { const e = estime(M, j, k0, mi.type); return mi.type === 'profil' ? P[mi.cible][2](M, j) * 0.5 + e.n * 0.5 + (e.p - e.n) * 0.25 : e.n * 0.6 + e.p * 0.4 - Math.max(0, j.age - 29) * 2; };
  const L = cand.map(j => [j, score(j)]).sort((a, b) => b[1] - a[1]).slice(0, T.rapport).map(x => x[0]);
  for (const j of L) ajouter(M, j, s, k0);
  const ou = nomMission(M, mi), C = W.continent(s.cont), h = H();
  const ligne = j => { const x = M.joueurs[j.id] || j, f = h ? h.fourchette(M, x, Q().note(x), 'note', 5) : [Q().note(x), Q().note(x)];
    return `- [[c:${j.club}]] **${nomJ(j)}** — ${D.POSTES[j.poste].nom.toLowerCase()}, ${j.age} ans, ${(W.clubLeger(M, j.club) || {nom:j.club}).nom} · note ${f[0] === f[1] ? f[0] : f[0] + ' à ' + f[1]} · ${'★'.repeat(QMC.potentielEstime(M, x))} · prix demandé ≈ ${euros(prix(M, x))}`; };
  Q().message(M, `Rapport de ${s.p} ${s.n} (${C.nom}) : ${mi.type === 'profil' ? ou.toLowerCase() : ou}`, L.length ? `${mi.type === 'profil' ? 'Rapport du mois' : 'Mission terminée'}. Repérés et ajoutés au vivier :\n${L.map(ligne).join('\n')}\n\nFiches et offres : Mercato › À l'étranger (achats pendant les mercatos d'été et de janvier).` : 'Personne ne correspond pour l\'instant.', 'mercato');
}

/* ---------- prix, salaire, envie ---------- */
const titulaire = j => { const x = decoder(j.id); return x ? x.i < 7 : false; };
function prix(M, j){
  const d = ecart(M, continentDe(j)), resteC = j.contrat ? j.contrat.fin - M.saison : 1;
  return arrondi(QMC.valeur(M, j) * (titulaire(j) ? 1.2 : 0.95) * (resteC >= 2 ? 1.08 : 1) * borne(1 - X.prix * d, 0.7, 1.4), 5000);
}
function exigence(M, j, U){
  const d = ecart(M, continentDe(j)), srcRep = W.rep(M, j.club), P = root.QMP;
  if (j.cache.amb >= 15 && U.rep < srcRep - 15) return {non:`${nomJ(j)} ne veut pas rejoindre un club moins réputé que ${(W.clubLeger(M, j.club) || {}).nom}.`};
  const envie = j.cache.amb + (20 - j.cache.ada) / 2, seuil = X.envie.base + X.envie.pente * d + (U.rep - srcRep) / 5;
  if (d < 0 && envie > seuil) return {non:`${nomJ(j)} ne veut pas quitter ${chez(continentDe(j))} pour un championnat moins coté.`};
  const non = P && P.refusAvis ? P.refusAvis(M, j) : null; if (non) return {non};
  return {sal:arrondi(QMC.salaireDemande(j, U) * (1 + (j.cache.amb - 10) * 0.02) * borne(1 - X.sal * d, 0.8, 1.3) * (P && P.facteurAvis ? P.facteurAvis(M, j) : 1), 50)};
}
function verifierPlace(M, U, sal, montant){
  if (U.effectif.length >= EQ.eco.effectifMax) return `Effectif complet (${EQ.eco.effectifMax} joueurs) : libère ou vends quelqu'un d'abord.`;
  if (montant > U.budget) return `Pas assez d'argent : le solde est de ${euros(U.budget)}.`;
  if (U.enveloppe != null && montant > U.enveloppe) return `Le président refuse : il reste ${euros(U.enveloppe)} dans l'enveloppe des transferts.`;
  if (QMC.masse(M, U) + sal > U.masseMax) return `Le président refuse : la masse salariale passerait à ${euros(QMC.masse(M, U) + sal)} par semaine (limite ${euros(U.masseMax)}).`;
  return null;
}
/* acclimatation : semaines de moral et de forme un peu plus bas */
function semainesAcc(j, c){
  let n = X.acc.base - (j.cache.ada >= 14 ? X.acc.ada14 : j.cache.ada >= 11 ? X.acc.ada11 : 0);
  if (j.nat === c.nat) n -= X.acc.pays; else if (memeLangue(j.nat, c.nat)) n -= X.acc.langue;
  return Math.max(X.acc.min, n);
}

/* ---------- offres par hibou ---------- */
function offre(M, o){
  const j = M.joueurs[o.j], U = monClub(M), e = E(M);
  if (!j || !j.viv || !U) return {ok:false, msg:'Joueur introuvable.'};
  if (o.type === 'pret') return {ok:false, msg:'Pas de prêt avec un club d\'un autre continent : seulement des achats.'};
  if (!QMC.mercatoOuvert(Q().semaine(M))) return {ok:false, msg:'Les transferts avec un autre continent se font pendant les mercatos d\'été et de janvier.'};
  if (e.hib.some(x => x.j === o.j)) return {ok:false, msg:'Un hibou est déjà en route pour ce joueur.'};
  const err = verifierPlace(M, U, o.sal, o.montant); if (err) return {ok:false, msg:err};
  const suiv = M.calendrier[M.semaine + 1];
  if (!suiv || !QMC.mercatoOuvert(suiv)) return resoudre(M, o, true);
  e.hib.push({j:o.j, montant:o.montant, sal:o.sal, ans:o.ans, clause:o.clause || 0, primeVif:!!o.primeVif, etape:Q().etape(M), envoi:tic(M)});
  const c = W.clubLeger(M, j.club);
  return {ok:true, msg:`Hibou envoyé à ${c.nom} (${W.continent(contClub(j.club)).nom}) : réponse ${Q().deuxTemps(M) ? (Q().enMilieu(M) ? 'samedi' : 'mercredi') : 'la semaine prochaine'}`};
}
function resoudre(M, o, direct){
  const j = M.joueurs[o.j] && M.joueurs[o.j].viv ? M.joueurs[o.j] : poser(M, o.j), U = monClub(M), e = E(M);
  const fin = (ok, titre, corps, contre) => { if (!direct || !ok) Q().message(M, titre, corps, 'mercato'); return {ok, msg:direct ? corps : titre, contre}; };
  if (!j || !U) return fin(false, 'Hibou perdu', 'Le joueur n\'est plus disponible.');
  const c = W.clubLeger(M, j.club);
  if (!QMC.mercatoOuvert(Q().semaine(M))) return fin(false, `Trop tard pour ${nomJ(j)}`, 'Le mercato a fermé avant le retour du hibou.');
  const err = verifierPlace(M, U, o.sal, o.montant); if (err) return fin(false, `Offre pour ${nomJ(j)} annulée`, err);
  const min = prix(M, j);
  if (o.montant < min){ const proche = o.montant >= min * 0.85; e.rep[j.id] = {montant:min, t:tic(M)};
    return fin(false, `Réponse de ${c.nom} pour ${nomJ(j)}`, proche ? `${c.nom} accepterait ${euros(min)}. Renvoie un hibou à ce prix (fiche du joueur).` : `Offre trop basse : ${c.nom} veut au moins ${euros(min)}.`, {montant:min}); }
  const ex = exigence(M, j, U); if (ex.non) return fin(false, `${nomJ(j)} dit non`, ex.non);
  const dem = arrondi(ex.sal * (o.clause ? 0.95 : 1) * (o.primeVif ? 0.92 : 1), 50);
  if (o.sal < dem){ e.rep[j.id] = {montant:o.montant, sal:dem, t:tic(M)}; return fin(false, `${nomJ(j)} négocie`, `${c.nom} accepte ${euros(o.montant)}, mais ${nomJ(j)} demande ${euros(dem)} par semaine.${direct ? '' : ' Renvoie un hibou avec ce salaire (fiche du joueur).'}`, {sal:dem}); }
  return signer(M, o, j, U, direct);
}
/* le joueur entre dans la partie : un vrai joueur, avec un nouvel identifiant */
function faireVenir(M, j, versId, montant, sal, ans){
  const de = j.club, x = decoder(j.id), e = E(M), c = club(M, versId);
  const nj = JSON.parse(JSON.stringify(j)); for (const k of ['etr', 'viv', 'sx']) delete nj[k];
  Object.assign(nj, {id:'j' + (M.prochainId++), club:null, contrat:null, num:0, saison:{m:0, b:0, v:0, cog:0, arr:0, notes:0}, orig:{club:de, cont:contClub(de)}});
  M.joueurs[nj.id] = nj;
  QMC.transfert(M, nj.id, versId, montant, sal, ans);
  const t = nj.carr && nj.carr.t[nj.carr.t.length - 1]; if (t){ t[2] = montant ? 'transfert' : 'libre'; t[3] = de; }
  if (M.transferts[0] && M.transferts[0].j === nj.id) M.transferts[0].de = de;
  nj.acc = semainesAcc(nj, c); e.acc.push(nj.id);
  if (x){ const pk = x.cid + '.' + x.i, p = e.pris[pk], g = place(M, x.cid, x.i).g; e.pris[pk] = {g, n:(p && p.g === g ? p.n : 0) + 1, s:M.saison}; }
  CACHE.clear();
  return nj;
}
function signer(M, o, j, U, direct){
  const ans = j.age >= 32 ? Math.min(2, o.ans) : o.ans, c = W.clubLeger(M, j.club), vieuxId = j.id, suivi = U.suivi.includes(vieuxId);
  const nj = faireVenir(M, j, U.id, o.montant, o.sal, ans);
  if (o.clause) nj.contrat.clause = arrondi(QMC.valeur(M, nj) * o.clause, 50000);
  if (o.primeVif && nj.poste === 'A') nj.contrat.primeVif = arrondi(o.sal * 2, 500);
  retirer(M, vieuxId); if (suivi) U.suivi = U.suivi.filter(s => s !== nj.id);
  if (H()) H().connaitre(M, nj.id, 100);
  Q().message(M, `${nomJ(nj)} signe à ${U.nom}`, `Transfert de ${c.nom} (${W.continent(nj.orig.cont).nom}) pour ${euros(o.montant)}, contrat jusqu'en ${M.saison + ans + 1}, ${euros(o.sal)} par semaine. Il lui faudra environ ${nj.acc} semaine${nj.acc > 1 ? 's' : ''} pour s'acclimater : moral et forme un peu plus bas d'ici là.`, 'mercato');
  return {ok:true, msg:`${nomJ(nj)} a signé !`};
}
function resoudreHiboux(M){
  const e = E(M), now = Q().etape(M), dus = e.hib.filter(o => o.etape < now);
  e.hib = e.hib.filter(o => o.etape >= now);
  for (const o of dus) resoudre(M, o, false);
}
const hiboux = M => E(M).hib.map(o => ({o, j:M.joueurs[o.j]})).filter(x => x.j);
const reponse = (M, id) => { const r = E(M).rep[id]; return r && tic(M) - r.t <= 3 ? r : null; };

/* ---------- les clubs de l'ordinateur ---------- */
function iaEtranger(M, S){
  const r = rng(M, 'etrIA', tic(M)), u = M.manager && M.manager.club;
  const riches = Object.values(M.clubs).filter(c => c.ligue && !c.etr && c.id !== u).sort((a, b) => b.budget - a.budget).slice(0, X.ia.top);
  for (const c of riches){
    if (r() >= X.ia.proba) continue;
    const b = QMC.besoin(M, c); if (!b || c.effectif.length >= EQ.eco.effectifMax) continue;
    const cont = r.pondere(W.CONTINENTS.filter(x => x.id !== contDe(M)).map(x => [x.id, repCont(M, x.id) - 45]));
    const ids = W.continent(cont).ligues.flatMap(l => CLUBS_LIGUE[l]).filter(id => W.rep(M, id) >= c.rep - X.ia.ecart);
    if (!ids.length) continue;
    const de = r.choix(ids), L = effectif(M, de).filter(j => j.poste === b.poste && Q().note20(j, b.poste) >= b.seuil + 0.8 && !E(M).viv.some(v => v.id === j.id));
    const j = L.sort((x, y) => n20(y) - n20(x))[0]; if (!j) continue;
    const p = prix(M, j), sal = arrondi(QMC.salaireDemande(j, c) * borne(1 - X.sal * ecart(M, cont), 0.8, 1.3), 50);
    if (p > c.budget * 0.6 || QMC.masse(M, c) + sal > c.masseMax * 1.05) continue;
    const nj = faireVenir(M, j, c.id, p, sal, r.ent(2, 3));
    if (M.manager) (E(M).ia = E(M).ia || []).unshift([M.saison, nj.id, de, c.id, p]);
    if (E(M).ia && E(M).ia.length > 20) E(M).ia.length = 20;
  }
}

/* ---------- la semaine ---------- */
function semaine(M, S){
  assurer(M);
  const U = monClub(M), e = E(M);
  if (U){
    for (const s of recruteurs(M)){
      if (!s.cont) continue;
      s.conn = Math.min(100, Math.round(((s.conn || 0) + X.conn.semaine + (s.mi ? X.conn.mission : 0)) * 10) / 10);
      if (!s.mi) continue;
      const T = X.missions[s.mi.type]; QMC.compter(U, 'dep', 'deplacements', fraisSemaine(s));
      /* les joueurs du vivier que couvre la mission se dévoilent un peu plus chaque semaine */
      const q = qualite(M, s), h = H();
      if (h) for (const v of e.viv){ const x = decoder(v.id); if (!x || contClub(x.cid) !== s.cont) continue;
        if ((s.mi.type === 'club' && x.cid === s.mi.cible) || (s.mi.type === 'ligue' && DEF[x.cid][4] === s.mi.cible) || s.mi.type === 'profil') h.connaitre(M, v.id, T.gain * q * (s.mi.type === 'profil' ? 0.4 : 1)); }
      if (s.mi.type === 'profil'){ if (tic(M) - s.mi.dernier >= 4){ s.mi.dernier = tic(M); rapport(M, s, s.mi); } }
      else if (tic(M) - s.mi.debut >= T.sem){ const mi = s.mi; s.mi = null; rapport(M, s, mi); }
    }
    /* joueurs du vivier supervisés : le recruteur du continent les suit (le chef recruteur ne les voit pas jouer) */
    const h = H(); if (h) for (const id of U.suivi){ const j = M.joueurs[id]; if (!j || !j.viv) continue; const s = recruteurs(M).find(x => x.cont === continentDe(j)); if (s) h.connaitre(M, id, X.suivi * qualite(M, s)); }
  }
  /* acclimatation */
  e.acc = e.acc.filter(id => { const j = M.joueurs[id]; if (!j || !j.acc || !j.club) { if (j) delete j.acc; return false; }
    j.moral = Math.max(30, Math.round((j.moral - X.acc.moral) * 10) / 10); j.forme = Math.max(3, Math.round((j.forme - X.acc.forme) * 10) / 10);
    if (--j.acc <= 0){ delete j.acc; if (U && j.club === U.id) Q().message(M, `${nomJ(j)} s'est acclimaté`, `${nomJ(j)} a trouvé ses marques : son moral et sa forme ne sont plus freinés.`, 'club'); return false; }
    return true; });
  if (QMC.mercatoOuvert(S)) iaEtranger(M, S);
  resoudreHiboux(M);
}

/* ---------- branchements ---------- */
const bN = root.QMN && root.QMN.apresSemaine;
if (root.QMN) root.QMN.apresSemaine = function(M, S){ if (bN) bN(M, S); try { semaine(M, S); } catch (err) { if (root.console) console.error('QMRE', err); } };
const bMi = QMC.miSemaine;
QMC.miSemaine = function(M, S){ if (bMi) bMi(M, S); resoudreHiboux(M); };
const bA = W.assurer;
W.assurer = function(M){ const r = bA(M); if (r) assurer(M); return r; };
if (root.QMH && root.QMH.envoyerHibou){ const bH = root.QMH.envoyerHibou; root.QMH.envoyerHibou = (M, o) => { const j = M.joueurs[o.j]; return j && j.viv ? offre(M, o) : bH(M, o); }; }
/* un joueur du vivier n'a pas de « vrai » club : prix et exigences selon les règles de l'étranger */
const bP = QMC.prixClub, bEx = QMC.exigenceJoueur;
QMC.prixClub = (M, j) => j && j.viv ? prix(M, j) : bP(M, j);
QMC.exigenceJoueur = (M, j, U) => j && j.viv ? exigence(M, j, U) : bEx(M, j, U);

root.QMRE = {X, E, LANGUES, chez, repCont, ecart, effectif, joueurEtr, poser, decoder, vivier, retirer:(M, id) => { retirer(M, id); return {ok:true, msg:'Retiré du vivier'}; }, assurer,
  places, recruteurs, recruteur, candidats, embaucher, renvoyer, affecter, lancer, arreter, qualite, fraisSemaine, nomMission, reste, prix, exigence, semainesAcc,
  offre, resoudreHiboux, hiboux, reponse, continentDe, contClub, estLointain, semaine, CLUBS_LIGUE};
})(typeof window !== 'undefined' ? window : globalThis);
