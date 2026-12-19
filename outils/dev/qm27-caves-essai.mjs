// mon-ecran-version: 4554d97f
// QM27 (v187) : recale et vérifie le bookmaker des Caves. Usage : node outils/dev/qm27-caves-essai.mjs [nb de saisons] [graine]
// 1. Joue des saisons complètes sans affichage en notant, avant chaque semaine, la force des deux équipes de chaque match (celle que voit le bookmaker).
// 2. Recale le modèle de cotes (P(nul) et logistique domicile + écart de note) et le compare aux réglages de qm27-caves.js (QMK.K).
// 3. Mesure le rendement de stratégies simples (favori, outsider, domicile, nul, réputation, combinés) avec les cotes réglées : aucune ne doit rapporter.
// 4. Le manager achète les gadgets et parie chaque semaine : rien ne doit casser, le budget des clubs n'en dépend pas.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const ctx = {console, Date, Math, JSON};
ctx.globalThis = ctx;
vm.createContext(ctx);
for (const f of ['qm27-donnees.js', 'qm27-monde.js', 'qm27-noms-monde.js', 'qm27.js', 'qm27-club.js', 'qm27-carriere.js', 'qm27-domaine.js', 'qm27-vestiaire.js', 'qm27-presse.js', 'qm27-tactique.js', 'qm27-bureau.js', 'qm27-prix.js', 'qm27-europe.js', 'qm27-nations.js', 'qm27-caves.js', 'qm27-mondial.js', 'qm27-etranger.js']) vm.runInContext(readFileSync(new URL('../../' + f, import.meta.url), 'utf8'), ctx, {filename:f});
const {QM, QMK, QMH, QMC} = ctx, K = QMK.K;
const nbSaisons = +(process.argv[2] || 2), graine = +(process.argv[3] || 777);
const t0 = Date.now();
const W = QM.nouveauMonde(graine);
QM.choisirClub(W, 'toledo', 'Essai'); QMH.etat(W).triche = true;
const R = [], champ = [], achats = {}, budgets = [];
let tickets = 0, sanctions = 0;
for (let s = 0; s < nbSaisons; s++){
  const marche0 = {};
  while (QM.semaine(W) && QM.semaine(W).type !== 'bilan'){
    const S = QM.semaine(W), cache = {}, f = id => cache[id] ?? (cache[id] = QMK.force(W, id));
    if (S.journee === 2 || S.journee === 12) for (const X of QMK.marches(W)) if (X.id.startsWith('ch:')) marche0[X.id + '@' + S.journee] = X.L.map(x => [x.id, x.p]);
    const avant = S.matchs.filter(m => m.ligue !== 'sixn' && !m.res && W.clubs[m.dom] && W.clubs[m.ext]).map(m => ({m, d:f(m.dom) - f(m.ext), neutre:!!m.neutre, rd:(W.clubs[m.dom].rep || 60) - (W.clubs[m.ext].rep || 60), sem:W.semaine}));
    /* le manager : un pari simple et un combiné chaque semaine, les gadgets quand c'est possible */
    const k = QMK.etat(W), C = QMK.carnet(W);
    if (C.length >= 3 && k.bourse > 3000){ const r1 = QMK.parier(W, [{m:C[0].m.id, ch:'1'}], 1000); const r2 = QMK.parier(W, [{m:C[1].m.id, ch:'2'}, {m:C[2].m.id, ch:'1'}], 1000, true); tickets += r1.ok + r2.ok; }
    for (const o of ['humeur', 'teinture', 'chants', 'feu', 'parole', 'espion', 'meteo', 'fortune', 'soin', 'malefice']){ const eff = W.clubs[W.manager.club]; if (!eff) break;
      const bl = eff.effectif.find(id => W.joueurs[id].bless); const r = QMK.acheter(W, o, {j:o === 'soin' ? bl : eff.effectif[0], v:'pluie'}); if (r.ok) achats[o] = (achats[o] || 0) + 1; }
    const cas0 = QMH.etat(W).casier || 0;
    QM.terminerSemaine(W, null);
    if ((QMH.etat(W).casier || 0) > cas0) sanctions++;
    for (const x of avant){ const [a, b] = x.m.res.score; R.push({...x, r:a > b ? 1 : a < b ? 2 : 0}); }
  }
  const h = W.histo[W.histo.length - 1];
  for (const [cle, L] of Object.entries(marche0)){ const [id, j] = cle.split('@'), lg = id.slice(3), w = h.champions[lg]; champ.push({ligue:lg, j:+j, L, w, p:(L.find(x => x[0] === w) || [0, 0])[1], fav:L[0][1]}); }
  budgets.push(Object.values(W.clubs).filter(c => c.id !== W.manager.club).reduce((s, c) => s + c.budget, 0) / (Object.keys(W.clubs).length - 1));
  console.log(`Saison ${s + 1} jouée (${((Date.now() - t0) / 1000).toFixed(0)} s) · bourse ${QMC.euros(QMK.etat(W).bourse)} · soupçon ${QMK.etat(W).soupcon} · casier ${QMH.etat(W).casier || 0} · club ${W.manager.club || 'aucun'}`);
  QM.saisonSuivante(W);
  if (!W.manager.club){ const libre = Object.values(W.clubs).sort((a, b) => a.rep - b.rep)[0]; QM.choisirClub(W, libre.id, 'Essai'); }
}
console.log(`\n${R.length} matchs de club notés · nuls ${(100 * R.filter(x => x.r === 0).length / R.length).toFixed(1)} %`);

/* recalage : P(dom | pas nul) = sig(a × domicile + b × écart) par Newton */
const D = R.filter(x => x.r);
let a = 0, b = 0;
for (let it = 0; it < 30; it++){
  let ga = 0, gb = 0, haa = 0, hab = 0, hbb = 0;
  for (const x of D){ const h = x.neutre ? 0 : 1, p = 1 / (1 + Math.exp(-(a * h + b * x.d))), y = x.r === 1 ? 1 : 0, w = p * (1 - p);
    ga += (y - p) * h; gb += (y - p) * x.d; haa += w * h * h; hab += w * h * x.d; hbb += w * x.d * x.d; }
  const det = haa * hbb - hab * hab; a += (hbb * ga - hab * gb) / det; b += (haa * gb - hab * ga) / det;
}
const pn = R.filter(x => x.r === 0).length / R.length;
console.log(`modèle recalé : pNul ${pn.toFixed(3)} · domicile ${a.toFixed(3)} · b ${b.toFixed(3)}   (réglé : pNul ${K.pNul}, domicile ${K.dom}, b ${K.b})`);
const bins = [[0, .2], [.2, .35], [.35, .5], [.5, .65], [.65, .8], [.8, 1.01]];
const prob = x => QMK.probas(W, {dom:'a', ext:'b', neutre:x.neutre}, id => id === 'a' ? x.d : 0);
console.log('calage (réglages actuels) : P(victoire du club qui reçoit) prévue → observée');
for (const [lo, hi] of bins){ const L = R.filter(x => { const p = prob(x)[0]; return p >= lo && p < hi; }); if (!L.length) continue;
  console.log(`  ${lo.toFixed(2)}–${Math.min(1, hi).toFixed(2)} : ${L.length} matchs, prévu ${(L.reduce((s, x) => s + prob(x)[0], 0) / L.length).toFixed(3)}, observé ${(L.filter(x => x.r === 1).length / L.length).toFixed(3)}`); }
const nulB = [[0, 1], [1, 2], [2, 99]].map(([lo, hi]) => { const L = R.filter(x => Math.abs(x.d) >= lo && Math.abs(x.d) < hi); return `|écart| ${lo}-${hi} : ${(100 * L.filter(x => x.r === 0).length / (L.length || 1)).toFixed(1)} % (${L.length})`; });
console.log('  nuls selon l\'écart : ' + nulB.join(' · '));

/* rendement des stratégies avec les cotes réglées */
const cote = (x, i) => { const P = prob(x); return Math.max(K.coteMin, Math.min(K.coteMax, Math.floor(K.marge / Math.max(P[i], 1e-4) * 100) / 100)); };
const strat = {
  'favori':x => { const P = prob(x); return P[0] >= P[2] ? 0 : 2; },
  'outsider':x => { const P = prob(x); return P[0] >= P[2] ? 2 : 0; },
  'domicile':() => 0, 'extérieur':() => 2, 'nul':() => 1,
  'réputation':x => x.rd >= 0 ? 0 : 2,
  'grosse cote (> 3)':x => cote(x, 0) > 3 ? 0 : cote(x, 2) > 3 ? 2 : -1,
  'petite cote (< 1,4)':x => cote(x, 0) < 1.4 ? 0 : cote(x, 2) < 1.4 ? 2 : -1,
};
console.log('rendement par stratégie (1 misé → rendu moyen) :');
for (const [n, fn] of Object.entries(strat)){ let mise = 0, rendu = 0; for (const x of R){ const i = fn(x); if (i < 0) continue; mise++; if ((i === 0 && x.r === 1) || (i === 1 && x.r === 0) || (i === 2 && x.r === 2)) rendu += cote(x, i); }
  console.log(`  ${n.padEnd(20)} ${(rendu / mise).toFixed(3)} sur ${mise} paris${rendu / mise >= 0.98 ? '  !! trop généreux' : ''}`); }
{ const parSem = {}; for (const x of R) (parSem[x.sem] = parSem[x.sem] || []).push(x); let mise = 0, rendu = 0;
  for (const L of Object.values(parSem)){ const F = L.map(x => { const P = prob(x); return P[0] >= P[2] ? [x, 0, P[0]] : [x, 2, P[2]]; }).sort((p, q) => q[2] - p[2]).slice(0, 3); if (F.length < 3) continue;
    mise++; if (F.every(([x, i]) => (i === 0 && x.r === 1) || (i === 2 && x.r === 2))) rendu += F.reduce((p, [x, i]) => p * cote(x, i), 1); }
  console.log(`  ${'combiné 3 favoris'.padEnd(20)} ${(rendu / mise).toFixed(3)} sur ${mise} combinés`); }
for (const j of [2, 12]){ const L = champ.filter(c => c.j === j); if (!L.length) continue;
  const pw = L.reduce((s, c) => s + c.p, 0) / L.length, s2 = L.reduce((s, c) => s + c.L.reduce((t, x) => t + x[1] * x[1], 0), 0) / L.length;
  const roi = (filtre) => { let mise = 0, rendu = 0; for (const c of L) for (const [id, p] of c.L){ if (!filtre(p)) continue; const co = Math.max(K.coteMin, Math.min(K.coteMax, Math.floor(K.margeSaison / Math.max(p, 0.004) * 100) / 100)); mise++; if (id === c.w) rendu += co; } return mise ? (rendu / mise).toFixed(2) + ' (' + mise + ')' : '—'; };
  console.log(`champions, journée ${j} : probabilité moyenne donnée au champion ${(pw * 100).toFixed(0)} % (attendu si bien calé ≈ ${(s2 * 100).toFixed(0)} %) · rendement favori ${roi(p => p >= 0.3)}, milieu ${roi(p => p >= 0.08 && p < 0.3)}, outsiders ${roi(p => p < 0.08)}`); }
console.log(`manager : ${tickets} tickets, achats ${Object.entries(achats).map(([k, n]) => k + ' ' + n).join(', ')}, enquêtes ${sanctions} · budget moyen des autres clubs en fin de saison : ${budgets.map(x => QMC.euros(x)).join(' → ')}`);
console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
