// mon-ecran-version: b3508db6
// QM27 : vérifie l'équilibrage du moteur. Usage : node outils/dev/qm27-essai.mjs [nb de matchs] [nb de saisons]
// Référence d'un lot (v199) : 400 1 (environ 10 s). Avec 40 matchs, la moyenne de buts sort parfois de la cible par hasard.
// Joue des matchs et des saisons complètes sans affichage, puis compare les moyennes aux cibles du GDD
// (buts par équipe, durée, part des matchs décidés par le vif d'or, blessures, avantage du terrain).
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = {console, Date, Math, JSON};
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['qm27-donnees.js', 'qm27-monde.js', 'qm27-noms-monde.js', 'qm27.js', 'qm27-club.js', 'qm27-carriere.js', 'qm27-domaine.js', 'qm27-vestiaire.js', 'qm27-presse.js', 'qm27-tactique.js', 'qm27-bureau.js', 'qm27-prix.js', 'qm27-europe.js', 'qm27-nations.js', 'qm27-caves.js', 'qm27-mondial.js', 'qm27-etranger.js']) vm.runInContext(readFileSync(new URL('../../' + f, import.meta.url), 'utf8'), ctx, {filename:f});
const QM = ctx.QM, D = ctx.QMD, QMC = ctx.QMC;

const nbMatchs = +(process.argv[2] || 1000), nbSaisons = +(process.argv[3] || 2);
const t0 = Date.now();
const M = QM.nouveauMonde(20261110);
const R = [];
let s = 0;
while (R.length < nbMatchs){
  const S = M.calendrier[s % M.calendrier.length]; s++;
  for (const m of S.matchs){ if (R.length >= nbMatchs) break; R.push(QM.simulerMatch(M, m)); }
}
const moy = L => L.reduce((a, b) => a + b, 0) / (L.length || 1);
const med = L => { const t = L.slice().sort((a, b) => a - b); return t[Math.floor(t.length / 2)]; };
const buts = R.flatMap(X => X.stats.map(x => x.buts));
const duree = R.map(X => X.t / 60);
let decisif = 0, perdant = 0, nul = 0, dom = 0, ext = 0, bless = 0, ecart = [];
for (const X of R){
  const k = X.vif, avant = X.score[k] - D.EQ.points.vif, autre = X.score[1 - k];
  if (avant <= autre && X.score[k] > autre) decisif++;
  if (X.score[k] < autre) perdant++;
  if (X.score[0] === X.score[1]) nul++;
  if (X.score[0] > X.score[1]) dom++; else if (X.score[1] > X.score[0]) ext++;
  bless += X.bless.length;
  ecart.push(Math.abs(X.stats[0].buts - X.stats[1].buts));
}
const pc = n => (100 * n / R.length).toFixed(1) + ' %';
const ok = (v, a, b) => (v >= a && v <= b ? 'OK ' : '!! ') ;
const b = moy(buts), d = moy(duree), dc = decisif / R.length;
console.log(`QM27 — ${R.length} matchs (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
console.log(`${ok(b, 18, 26)}buts par équipe      : ${b.toFixed(1)} (cible 18 à 26)  min ${Math.min(...buts)}  max ${Math.max(...buts)}`);
console.log(`${ok(d, 60, 90)}durée moyenne        : ${d.toFixed(0)} min (cible 60 à 90)  médiane ${med(duree).toFixed(0)}  max ${Math.max(...duree).toFixed(0)}  > 150 min : ${pc(duree.filter(x => x > 150).length)}`);
console.log(`${ok(dc, 0.25, 0.45)}vif d'or décisif     : ${pc(decisif)} (cible 25 à 45 % : vif d'or à 80 points depuis v155)`);
console.log(`   attrapeur perdant  : ${pc(perdant)} (le 220-180)`);
console.log(`   écart moyen de buts: ${moy(ecart).toFixed(1)}  nuls : ${pc(nul)}`);
console.log(`   victoires domicile : ${pc(dom)}  extérieur : ${pc(ext)}`);
console.log(`   blessures par match: ${(bless / R.length).toFixed(2)}`);
{ const st = R.flatMap(X => X.stats), m = k => (st.reduce((t, x) => t + (x[k] || 0), 0) / st.length).toFixed(2);   // v158 : fautes et cartons par équipe et par match
  console.log(`   par équipe et match: fautes ${m('fautes')} · penalties ${m('pen')} · jaunes ${m('cj')} · rouges ${m('cr')}`); }

/* saisons complètes (v84 : entraînement, finances, mercato) */
const W = QM.nouveauMonde(1000);
QM.choisirClub(W, 'toledo', 'Essai');   // v106 : Carcassonne est en réserve
const note = id => QM.note20(W.joueurs[id], W.joueurs[id].poste);
const photo = () => Object.fromEntries(Object.values(W.joueurs).filter(j => j.club).map(j => [j.id, {club:j.club, n:QM.note20(j, j.poste), age:j.age}]));
const budget0 = Object.fromEntries(Object.values(W.clubs).map(c => [c.id, c.budget]));
for (let i = 0; i < nbSaisons; i++){
  const avant = photo(), t1 = Date.now();
  while (QM.semaine(W) && QM.semaine(W).type !== 'bilan'){
    const S = QM.semaine(W);
    QM.terminerSemaine(W, null);
  }
  const lab = `${W.saison}-${String(W.saison + 1).slice(2)}`;
  console.log(`\nSaison ${lab} simulée en ${((Date.now() - t1) / 1000).toFixed(1)} s`);
  for (const L of Object.values(W.ligues)){
    const C = QM.classement(W, L.id);
    const f = r => `${W.clubs[r.id].nom} (rép. ${W.clubs[r.id].rep}) ${r.pts} pts`;
    console.log(`  ${L.court.padEnd(10)} 1. ${f(C[0])} · 2. ${f(C[1])} · 16. ${f(C[C.length - 1])}`);
  }
  const SN = QM.classement(W, 'sixn'), E = ctx.QMN.etat(W);   // v106 : bilan des 19 sélections, Ligue des nations un été sur deux
  console.log(`  Sélections (${SN[0].j} à ${Math.max(...SN.map(r => r.j))} matchs) : ${SN.slice(0, 6).map(r => `${D.NATIONS[r.id].nom} ${r.pts}`).join(', ')}…`);
  if (E.ldn) console.log(`  Ligue des nations : ${E.groupes.map(([g, T]) => g + ' ' + T.map(x => D.NATIONS[x.id].court + ' ' + x.pts).join('/')).join(' · ')} → vainqueur ${D.NATIONS[E.ldn.vainqueur] ? D.NATIONS[E.ldn.vainqueur].nom : '?'} (finale contre ${E.ldn.finaliste})`);
  /* progression par tranche d'âge (joueurs restés en club toute la saison) */
  const ap = photo(), T = {};
  for (const [id, a] of Object.entries(avant)){ const b = ap[id]; if (!b) continue; const k = a.age <= 21 ? '≤ 21 ans' : a.age <= 25 ? '22-25' : a.age <= 29 ? '26-29' : a.age <= 32 ? '30-32' : '33 +'; (T[k] = T[k] || []).push((b.n - a.n) * 5); }
  console.log('  progression de la note sur 100 : ' + ['≤ 21 ans', '22-25', '26-29', '30-32', '33 +'].map(k => `${k} ${T[k] ? (T[k].reduce((s, x) => s + x, 0) / T[k].length).toFixed(1) : '—'}`).join(' · '));
  const changes = Object.entries(avant).filter(([id, a]) => ap[id] && ap[id].club !== a.club).length;
  const trs = W.transferts.filter(t => new Date(t.d).getUTCFullYear() >= W.saison).length;
  console.log(`  joueurs ayant changé de club : ${changes} · transferts enregistrés : ${W.transferts.length} (max 60 gardés) · agents libres : ${W.libres.length}`);
  const tailles = Object.values(W.clubs).map(c => c.effectif.length);
  console.log(`  effectifs : ${Math.min(...tailles)} à ${Math.max(...tailles)} joueurs`);
  const fins = Object.values(W.clubs).map(c => ({c, net:c.budget - budget0[c.id], rec:Object.values(c.fin.saison.rec).reduce((s, x) => s + x, 0), dep:Object.values(c.fin.saison.dep).reduce((s, x) => s + x, 0)}));
  const voir = x => `${x.c.nom} (rép. ${x.c.rep}) recettes ${QMC.euros(x.rec)}, dépenses ${QMC.euros(x.dep)}, solde ${QMC.euros(x.c.budget)}`;
  const triés = fins.slice().sort((a, b) => b.c.rep - a.c.rep);
  console.log('  finances : ' + [triés[0], triés[Math.floor(triés.length / 2)], triés[triés.length - 1]].map(voir).join('\n             '));
  console.log(`  soldes négatifs : ${fins.filter(x => x.c.budget < 0).length} clubs ${fins.filter(x => x.c.budget < 0).map(x => x.c.id + " " + QMC.euros(x.c.budget) + (x.c.id === W.manager.club ? " (club du joueur, non géré)" : "")).join(", ")}`);
  { const L = Object.values(W.joueurs).filter(j => j.club && W.clubs[j.club] && j.saison), sj = L.reduce((t, j) => t + (j.saison.ja || 0), 0), sr = L.reduce((t, j) => t + (j.saison.ro || 0), 0);   // v158
    const parStyle = {}; for (const c of Object.values(W.clubs)){ if (!c.ligue || !W.ligues[c.ligue]) continue; const k = ctx.QMG.styleCoach(W, c), E = c.effectif.map(id => W.joueurs[id]).filter(j => j && j.saison); const x = parStyle[k] = parStyle[k] || [0, 0, 0]; x[0]++; x[1] += E.reduce((t, j) => t + (j.saison.ja || 0), 0); x[2] += E.reduce((t, j) => t + (j.saison.ro || 0), 0); }
    console.log(`  cartons en championnat : ${sj} jaunes, ${sr} rouges · suspendus en fin de saison : ${L.filter(j => j.susp).length} · par club et style : ` + Object.entries(parStyle).map(([k, x]) => `${k} ${(x[1] / x[0]).toFixed(1)} J ${(x[2] / x[0]).toFixed(1)} R`).join(', ')); }
  { const E = W.entr || {L:{}, J:[]}, J = E.J.filter(x => x.s === W.saison), n = k => J.filter(x => x.k === k).length;   // v159 : bancs
    const st = {}; for (const c of Object.values(W.clubs)){ const e = E.L[c.coachId]; if (e) st[e.style] = (st[e.style] || 0) + 1; }
    console.log(`  entraîneurs : ${Object.values(E.L).filter(e => e.club).length} en poste, ${Object.values(E.L).filter(e => !e.club && !e.retraite).length} libres · limogés ${n('limoge')}, partis ailleurs ${n('depart')}, retraites ${n('retraite')}, arrivées ${n('arrivee')} · styles : ${Object.entries(st).map(([k, v]) => k + ' ' + v).join(', ')}`); }
  QM.saisonSuivante(W);
  for (const c of Object.values(W.clubs)) budget0[c.id] = c.budget;
  const json = QM.serialiser(W);
  console.log(`  saison suivante : ${W.saison}-${String(W.saison + 1).slice(2)}, ${Object.keys(W.joueurs).length} joueurs, sauvegarde ${(json.length / 1024).toFixed(0)} Ko`);
}
