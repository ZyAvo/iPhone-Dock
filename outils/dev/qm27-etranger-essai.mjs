// mon-ecran-version: 36c0828c
// QM27 (v203) : contrôle du recrutement à l'étranger. Usage : node outils/dev/qm27-etranger-essai.mjs [saisons] [sauvegarde.json]   (environ 1 min par saison)
// 1. effectifs lointains déterministes et stables d'une saison à l'autre ; 2. cellule (embauche, continent, connaissance, missions, rapports, frais) ;
// 3. vivier (80 au plus, hors de la sauvegarde, recréé à l'identique) ; 4. offres par hibou, prix et envie selon les continents, signature, acclimatation ;
// 5. clubs de l'ordinateur qui recrutent à l'étranger, économie sur la durée ; 6. départ sur un autre continent ; 7. avec une sauvegarde : reprise.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = {console, Date, Math, JSON}; ctx.globalThis = ctx; vm.createContext(ctx);
const FICHIERS = readFileSync('outils/dev/qm27-essai.mjs', 'utf8').match(/for \(const f of (\[.*?\])/)[1].match(/[\w-]+\.js/g);
for (const f of FICHIERS) vm.runInContext(readFileSync(f, 'utf8'), ctx, {filename:f});
const {QM, QMD:D, QMW:W, QMRE:X, QMC, QMH} = ctx; let ko = 0;
const ok = (c, t) => { if (!c) ko++; console.log(`${c ? 'OK ' : '!! '}${t}`); };
const sem = M => { const c = M.clubs[M.manager.club]; if (c) c.compo = QM.compoAuto(M, c.id);   // v213 : la composition du manager est respectée, l'essai la refait donc chaque semaine
  if (QM.deuxTemps(M)) { QM.miSemaine(M); } QM.terminerSemaine(M, null); };
const jusqua = (M, f, max = 80) => { let n = 0; while (!f(M) && n++ < max) sem(M); return n <= max; };
const SAISONS = +(process.argv[2] || 2);

ok(!!X, 'module chargé (window.QMRE)');
const M = QM.nouveauMonde(2026, {continent:'eu'}); QM.choisirClub(M, 'bath', 'Essai'); W.assurer(M);
const U = M.clubs.bath;
/* 1. effectifs lointains */
{ const a = X.effectif(M, 'newyork').map(j => j.id + j.p + j.n + QM.note(j)).join(), b = X.effectif(QM.charger(QM.serialiser(M)), 'newyork').map(j => j.id + j.p + j.n + QM.note(j)).join();
  ok(a === b && X.effectif(M, 'newyork').length === 16, 'effectif lointain : 16 joueurs, identique après rechargement');
  const L = ['newyork', 'kingston', 'sanfernando'].map(id => [W.rep(M, id), X.effectif(M, id).slice(0, 7).reduce((t, j) => t + QM.note(j), 0) / 7]);
  ok(L[0][1] > L[1][1] && L[1][1] > L[2][1], `niveau selon la réputation : ${L.map(x => `${Math.round(x[0])} → ${x[1].toFixed(1)}`).join(', ')}`);
  const eu = Object.values(M.clubs).map(c => [c.rep, QM.titulaires(c.compo).reduce((t, id) => t + QM.note(M.joueurs[id]), 0) / 7]), ny = L[0];
  const proches = eu.filter(x => Math.abs(x[0] - ny[0]) <= 4), moyEu = proches.reduce((t, x) => t + x[1], 0) / proches.length;
  ok(Math.abs(moyEu - ny[1]) < 4, `même réputation, même niveau qu'en Europe (${ny[1].toFixed(1)} contre ${moyEu.toFixed(1)})`);
  const M2 = JSON.parse(QM.serialiser(M)); M2.saison++; const Y = QM.charger(JSON.stringify(M2)), av = X.effectif(M, 'newyork'), ap = X.effectif(Y, 'newyork');
  const restes = av.filter(j => ap.some(k => k.id === j.id)).length;
  ok(restes >= 9 && restes <= 15 && av.filter(j => ap.some(k => k.id === j.id)).every(j => ap.find(k => k.id === j.id).age === j.age + 1), `une saison plus tard : ${restes} sur 16 encore là, un an de plus`); }
/* 2. cellule */
ok(X.places(M) === Math.min(3, QMC.niv(U, 'voliere')), `places selon la Volière (niveau ${QMC.niv(U, 'voliere')} : ${X.places(M)})`);
const cand = X.candidats(M); ok(cand.length === 4 && cand.every(s => s.natif && s.natif !== 'eu'), '4 candidats, natifs d\'un autre continent');
const masse0 = QMC.masse(M, U);
let r = X.embaucher(M, cand[0].id, 'am'); ok(r.ok && U.staff.etr1 && U.staff.etr1.cont === 'am', `embauche : ${r.msg}`);
ok(QMC.masse(M, U) === masse0 + U.staff.etr1.sal, 'son salaire compte dans la masse salariale');
r = X.embaucher(M, X.candidats(M)[0].id, 'af'); ok(r.ok, 'deuxième recruteur (Afrique)');
const s1 = U.staff.etr1, s2 = U.staff.etr2, c0 = s1.conn;
r = X.lancer(M, 'etr1', 'club', 'newyork'); ok(r.ok, `mission club : ${r.msg}`);
ok(!X.lancer(M, 'etr2', 'club', 'newyork').ok, 'refus : club hors de son continent');
r = X.lancer(M, 'etr2', 'ligue', W.continent('af').ligues[0]); ok(r.ok, `mission championnat : ${r.msg}`);
const dep0 = U.fin.saison.dep.deplacements || 0;
for (let k = 0; k < 6; k++) sem(M);
ok(s1.conn > c0 && !s1.mi, `connaissance du continent ${c0} → ${s1.conn}, mission club terminée en 6 semaines`);
ok((U.fin.saison.dep.deplacements || 0) > dep0, `frais de déplacement comptés (${QMC.euros((U.fin.saison.dep.deplacements || 0) - dep0)})`);
ok(M.boite.some(m => /^Rapport de .*\(Amériques\)/.test(m.titre)), 'rapport du recruteur des Amériques dans le courrier');
const v6 = X.vivier(M).length; ok(v6 === 5, `vivier : ${v6} joueurs repérés`);
for (let k = 0; k < 4; k++) sem(M);
ok(X.vivier(M).length === 13, `après la mission en Afrique : ${X.vivier(M).length} joueurs`);
X.affecter(M, 'etr1', 'ao'); ok(s1.cont === 'ao' && s1.conn === (s1.natif === 'ao' ? 40 : 0), 'changement de continent : connaissance remise à zéro (40 si natif)');
X.affecter(M, 'etr1', 'am');
r = X.lancer(M, 'etr1', 'profil', 'jeunes'); ok(r.ok, 'recherche par profil');
/* 3. vivier */
{ const V = X.vivier(M), j = V[0].j, k = QMH.connaissance(M, j);
  ok(k > 20 && k < 100, `connaissance d'un joueur repéré : ${Math.round(k)}`);
  const txt = QM.serialiser(M); ok(!/"viv":1/.test(txt) && !txt.includes('"' + j.id + '":{'), 'joueurs du vivier hors de la sauvegarde');
  const Y = QM.charger(txt); W.assurer(Y); const j2 = Y.joueurs[j.id];
  ok(j2 && j2.viv && QM.note(j2) === QM.note(j) && j2.n === j.n && QMH.connaissance(Y, j2) === k, 'vivier recréé à l\'identique au chargement (note, nom, connaissance)');
  QMC.suivre(M, j.id); ok(U.suivi.includes(j.id), 'un joueur du vivier se supervise'); }
/* 4. offres : attendre le mercato de janvier */
ok(jusqua(M, M => QMC.mercatoOuvert(QM.semaine(M))), `mercato ouvert (${new Date(QM.semaine(M).date).toISOString().slice(0, 10)})`);
{ const V = X.vivier(M).map(x => x.j).sort((a, b) => X.prix(M, a) - X.prix(M, b)), j = V[0], p = X.prix(M, j), v = QMC.valeur(M, j);
  ok(p < v * 1.2 * 1.08, `prix d'un joueur des Amériques ou d'Afrique : ${QMC.euros(p)} pour une valeur de ${QMC.euros(v)} (moins cher vers l'Europe)`);
  U.budget += 5e6; if (U.enveloppe != null) U.enveloppe += 5e6;
  const ex = X.exigence(M, j, U);
  let rr = ctx.QMH.envoyerHibou(M, {j:j.id, type:'achat', montant:Math.round(p * 0.5 / 5000) * 5000, sal:ex.sal || 1000, ans:3});
  ok(rr.ok || /trop basse|accepterait/.test(rr.msg), `offre trop basse envoyée : ${rr.msg}`);
  sem(M);
  const rep = X.reponse(M, j.id); ok(!M.joueurs[j.id] || !M.joueurs[j.id].viv || (rep && rep.montant === X.prix(M, j)), 'réponse du club : son prix');
  if (M.joueurs[j.id] && M.joueurs[j.id].viv && QMC.mercatoOuvert(QM.semaine(M)) && !ex.non){
    const avant = U.effectif.length, b0 = U.budget, p2 = X.prix(M, j), id0 = j.id;
    rr = ctx.QMH.envoyerHibou(M, {j:j.id, type:'achat', montant:p2, sal:X.exigence(M, j, U).sal, ans:3}); ok(rr.ok, `offre au prix : ${rr.msg}`);
    sem(M);
    const nj = U.effectif.map(id => M.joueurs[id]).find(x => x.orig);
    ok(U.effectif.length === avant + 1 && nj && !M.joueurs[id0] && nj.id.startsWith('j') && U.budget < b0, `signature : ${nj ? ctx.QM.nomJ(nj) + ', ' + nj.id + ', acclimatation ' + nj.acc + ' sem.' : 'ratée'}`);
    ok(nj && nj.carr.t.at(-1)[3] === nj.orig.club && M.transferts.find(t => t.j === nj.id).de === nj.orig.club, 'historique : transfert depuis son club d\'origine');
    ok(!X.effectif(M, nj.orig.club).some(x => x.n === nj.n && x.p === nj.p && x.age === nj.age), 'sa place dans son ancien club est prise par un autre');
    const a0 = nj.acc; for (let k = 0; k < a0 + 1; k++) sem(M); ok(!nj.acc && M.boite.some(m => m.titre.includes('acclimaté')), `acclimaté après ${a0} semaines`);
  } else ok(true, 'joueur parti ou refus : pas de signature à tester ici');
}
/* envie : de l'Europe vers l'Afrique, c'est plus dur */
{ const L = X.effectif(M, 'bath') || []; void L;
  const Y = QM.nouveauMonde(77, {continent:'af'}), u = Object.keys(Y.clubs)[3]; QM.choisirClub(Y, u, 'x'); W.assurer(Y);
  const Lpl = W.continent('eu').ligues.flatMap(l => X.CLUBS_LIGUE[l]).slice(0, 20).flatMap(id => X.effectif(Y, id)), UY = Y.clubs[u];
  const non = Lpl.filter(j => X.exigence(Y, j, UY).non).length / Lpl.length, M3 = QM.nouveauMonde(77, {continent:'eu'}); QM.choisirClub(M3, 'bath', 'x');
  const Laf = W.continent('af').ligues.flatMap(l => X.CLUBS_LIGUE[l]).slice(0, 20).flatMap(id => X.effectif(M3, id)), non2 = Laf.filter(j => X.exigence(M3, j, M3.clubs.bath).non).length / Laf.length;
  const pr = Lpl.slice(0, 50).reduce((t, j) => t + X.prix(Y, j) / QMC.valeur(Y, j), 0) / 50, pr2 = Laf.slice(0, 50).reduce((t, j) => t + X.prix(M3, j) / QMC.valeur(M3, j), 0) / 50;
  ok(non > non2 && pr > pr2, `Europe → Afrique : ${Math.round(non * 100)} % de refus, prix × ${pr.toFixed(2)} ; Afrique → Europe : ${Math.round(non2 * 100)} %, × ${pr2.toFixed(2)}`); }
/* 5. saisons complètes : vivier plein, clubs de l'ordinateur, économie */
{ const t0 = Date.now();
  for (let s = 0; s < SAISONS; s++){
    for (const k of X.recruteurs(M).map(x => x.cle)) if (!X.recruteur(M, k).mi) X.lancer(M, k, 'ligue', W.continent(X.recruteur(M, k).cont).ligues[s % 4]);
    while (QM.semaine(M).type !== 'bilan'){ for (const k of X.recruteurs(M).map(x => x.cle)) if (!X.recruteur(M, k).mi) X.lancer(M, k, 'ligue', W.continent(X.recruteur(M, k).cont).ligues[(M.semaine + s) % 4]); sem(M); }
    QM.saisonSuivante(M); W.assurer(M);
  }
  const ia = (M.etranger.ia || []).length, V = X.vivier(M).length, txt = QM.serialiser(M);
  ok(V <= 80 && V >= 15, `vivier après ${SAISONS} saison(s) : ${V} joueurs (80 au plus)`);
  ok(ia >= (SAISONS >= 2 ? 1 : 0) && ia <= 6 * SAISONS, `clubs de l'ordinateur : ${ia} recrue(s) à l'étranger en ${SAISONS} saison(s)`);
  ok(Object.values(M.clubs).every(c => c.budget > -2e6 && c.effectif.length >= 12), `économie : ${Object.values(M.clubs).filter(c => c.budget < 0).length} club(s) dans le rouge, aucun effondré`);
  ok(JSON.stringify(M.etranger).length < 12000, `poids du recrutement à l'étranger dans la sauvegarde : ${(JSON.stringify(M.etranger).length / 1024).toFixed(1)} Ko (sauvegarde ${Math.round(txt.length / 1024)} Ko)`);
  ok(!/"viv":1|"etr":1/.test(txt), 'aucun joueur lointain dans la sauvegarde');
  console.log(`   (${Math.round((Date.now() - t0) / 1000)} s)`); }
/* 6. départ sur un autre continent */
{ const club = X.CLUBS_LIGUE[W.continent('am').ligues[1]][5]; M.manager.offresMonde = [club]; W.accepterMonde(M, club);
  while (QM.semaine(M).type !== 'bilan') sem(M); QM.saisonSuivante(M); W.assurer(M);
  ok(W.contDe(M) === 'am' && X.vivier(M).every(x => X.continentDe(x.j) !== 'am'), 'arrivée en Amériques : plus aucun joueur américain dans le vivier');
  ok(X.recruteurs(M).length === 0 && Object.values(M.clubs).every(c => !c.staff.etr1), 'recruteurs restés à l\'ancien club, qui s\'en sépare');
  ok(X.effectif(M, 'bath').length === 16 && X.estLointain(M, 'bath'), 'l\'Europe devient un continent où recruter'); }
/* 7. sauvegarde */
if (process.argv[3]){ const Y = QM.charger(readFileSync(process.argv[3], 'utf8')); W.assurer(Y); for (let k = 0; k < 10; k++) sem(Y); ok(true, 'sauvegarde reprise, 10 semaines jouées'); }
console.log(ko ? `${ko} problème(s)` : 'Tout est bon.'); process.exit(ko ? 1 : 0);
