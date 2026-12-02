// mon-ecran-version: c1ac61fa
// DM27 : banc d'essai du moteur. Usage : node outils/dev/dm27-essai.mjs [matchs par division] [saisons] [options]
// options : --sans-divisions, --rapide (cale le moteur rapide sur le moteur détaillé et affiche les paramètres), --systemes (matrice des systèmes),
//           --consignes (effet des consignes), --graine=N
//           v188 : --pas (pas à pas avec film = jouer), --horsjeu (hors-jeu contre le piège), --roles (chaque rôle contre le rôle par défaut),
//           --cpa (routines de coups de pied arrêtés et marquage), --causerie (effet des quatre tons), --ombre (marquage individuel)
//           v191 : --synergies (duos, équilibre et consignes des équipes de l'ordinateur ; équipe sans automatismes contre la même neutre)
// Joue des matchs au moteur détaillé dans chaque division et compare les moyennes aux cibles (foot amateur du Tarn :
// D1 ≈ 3,5 buts par match, D4 nettement plus, R3 un peu moins ; voir LISEZ-MOI-dev, section v184), puis des saisons complètes.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ici = path.dirname(fileURLToPath(import.meta.url)), racine = path.resolve(ici, '..', '..');
const ctx = {console, Date, Math, JSON}; ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['dm27-donnees.js', 'dm27-match.js', 'dm27.js']) vm.runInContext(readFileSync(path.join(racine, f), 'utf8'), ctx, {filename:f});
const {DM, DMM, DMD} = ctx;
const args = process.argv.slice(2), opt = k => args.includes('--' + k), val = (k, d) => { const a = args.find(x => x.startsWith('--' + k + '=')); return a ? +a.split('=')[1] : d; };
const nums = args.filter(a => !a.startsWith('--')), nbM = +(nums[0] || 120), nbS = +(nums[1] || 1), graine = val('graine', 20261129);
/* v188 : cibles recalées sur des résultats réels (LISEZ-MOI-dev, section v188) : D1 2025-26 3,21 buts par match (85 matchs, 26 % de nuls),
   D1 2024-25 3,92 (132 matchs, 14 % de nuls), R3 poule D 2025-26 3,33 (58 % des buts à domicile), R3 poule D 2026-27 ≈ 3,9 sur 7 journées */
const CIBLES = {R3:[3.1, 3.8], D1:[3.2, 4.0], D2:[3.5, 4.3], D3:[3.7, 4.6], D4:[3.9, 5.0]};
const t0 = Date.now(), ok = (v, a, b) => v >= a && v <= b ? 'OK ' : '!! ';
const moy = L => L.reduce((a, b) => a + b, 0) / (L.length || 1), pc = (n, t) => (100 * n / (t || 1)).toFixed(0) + ' %';

const M = DM.nouveauMonde(graine);
const tous = M.calendrier.flatMap(W => W.matchs).filter(m => m.poule)   // v190 : sans les matchs de coupe;
const echantillon = [];
console.log(`DM27 — banc d'essai (graine ${graine})`);
for (const DV of opt('sans-divisions') ? [] : DMD.DIVISIONS){   // --sans-divisions : seulement les essais demandés
  const L = tous.filter(m => m.poule.startsWith(DV.id + '-')), R = [];
  for (let i = 0; i < nbM; i++){ const m = L[i % L.length], a = DM.equipeMatch(M, m.dom), b = DM.equipeMatch(M, m.ext);
    const X = DMM.jouer(DMM.creerMatch(M, a, b, DMM.melange(graine, m.id, i), {texte:false})); R.push(X);
    echantillon.push({n0:DMM.niveauEquipe(M, a), n1:DMM.niveauEquipe(M, b), s:X.score.slice()}); }
  const S = k => moy(R.map(X => X.stats[0][k] + X.stats[1][k]));
  const buts = S('buts'), nul = R.filter(X => X.score[0] === X.score[1]).length, dom = R.filter(X => X.score[0] > X.score[1]).length, gros = R.filter(X => Math.abs(X.score[0] - X.score[1]) >= 4).length;
  const pas = S('passes'), pok = S('passesOk'), poss = moy(R.map(X => 100 * X.stats[0].poss / (X.stats[0].poss + X.stats[1].poss)));
  const bDom = R.reduce((s, X) => s + X.score[0], 0) / (R.reduce((s, X) => s + X.score[0] + X.score[1], 0) || 1), hjL = R.flatMap(X => [X.stats[0].hj, X.stats[1].hj]);
  const C = CIBLES[DV.id];
  console.log(`\n${DV.nom} (${R.length} matchs) — niveau ${DV.niveau}`);
  console.log(`  ${ok(buts, C[0], C[1])}buts ${buts.toFixed(2)} (cible ${C[0]} à ${C[1]}) · tirs ${S('tirs').toFixed(1)} · cadrés ${S('cadres').toFixed(1)} · xG ${S('xg').toFixed(2)} (${(S('xg') / S('tirs')).toFixed(3)} par tir)`);
  console.log(`  ${ok(nul / R.length, 0.13, 0.27)}nuls ${pc(nul, R.length)} · victoires à domicile ${pc(dom, R.length)} · ${ok(bDom, 0.52, 0.6)}buts à domicile ${pc(bDom, 1)} · écarts de 4 buts ou plus ${pc(gros, R.length)}`);
  console.log(`  passes ${pas.toFixed(0)} (réussite ${pc(pok, pas)}) · possession domicile ${poss.toFixed(0)} % · corners ${S('corners').toFixed(1)} · ${ok(S('hj'), 1.5, 4.5)}hors-jeu ${S('hj').toFixed(1)} (max d'une équipe ${Math.max(...hjL)})`);
  console.log(`  ${ok(S('jaunes'), 2.6, 4.6)}fautes ${S('fautes').toFixed(1)} · jaunes ${S('jaunes').toFixed(2)} · ${ok(S('rouges'), 0.08, 0.3)}rouges ${S('rouges').toFixed(2)} · penaltys ${S('pen').toFixed(2)} · blessures ${moy(R.map(X => X.blessures.length)).toFixed(2)} · changements ${moy(R.map(X => X.changements[0] + X.changements[1])).toFixed(1)}`);
}
if (echantillon.length) console.log(`\nMoteur détaillé : ${(Date.now() - t0) / echantillon.length | 0} ms par match`);

/* écart de niveau → victoires du plus fort */
if (echantillon.length){ const B = [[0, 0.5], [0.5, 1], [1, 2], [2, 9]], L = B.map(() => [0, 0, 0]);
  for (const x of echantillon){ const d = x.n0 - x.n1, f = d >= 0 ? 0 : 1, ad = Math.abs(d), i = B.findIndex(([a, b]) => ad >= a && ad < b); if (i < 0) continue;
    const r = x.s[f] > x.s[1 - f] ? 0 : x.s[f] === x.s[1 - f] ? 1 : 2; L[i][r]++; }
  console.log('Écart de niveau (sur 20) → plus fort : victoires / nuls / défaites');
  B.forEach(([a, b], i) => { const t = L[i][0] + L[i][1] + L[i][2]; if (t) console.log(`  ${a} à ${b} : ${pc(L[i][0], t)} / ${pc(L[i][1], t)} / ${pc(L[i][2], t)} (${t} matchs)`); }); }

/* moteur rapide calé sur le détaillé : régression de Poisson buts ~ exp(a + b·écart + c·(niveau moyen − 10) ± dom/2) */
if (opt('rapide')){
  const obs = []; for (const x of echantillon){ const m = (x.n0 + x.n1) / 2; obs.push([x.n0 - x.n1, m - 10, 1, x.s[0]], [x.n1 - x.n0, m - 10, -1, x.s[1]]); }
  let w = [0.3, 0.1, -0.05, 0.05];
  for (let it = 0; it < 40; it++){
    const g = [0, 0, 0, 0], H = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
    for (const [d, m, h, y] of obs){ const xv = [1, d, m, h / 2], l = Math.exp(xv.reduce((s, v, i) => s + v * w[i], 0)); for (let i = 0; i < 4; i++){ g[i] += (y - l) * xv[i]; for (let j = 0; j < 4; j++) H[i][j] += l * xv[i] * xv[j]; } }
    /* Newton : w += H⁻¹ g (élimination de Gauss) */
    const A = H.map((r, i) => [...r, g[i]]); for (let i = 0; i < 4; i++){ let p = i; for (let k = i + 1; k < 4; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k; [A[i], A[p]] = [A[p], A[i]];
      for (let k = 0; k < 4; k++) if (k !== i){ const f = A[k][i] / A[i][i]; for (let j = i; j < 5; j++) A[k][j] -= f * A[i][j]; } }
    w = w.map((v, i) => v + A[i][4] / A[i][i]);
  }
  const lam = obs.map(([d, m, h]) => Math.exp(w[0] + w[1] * d + w[2] * m + w[3] * h / 2)), y = obs.map(o => o[3]);
  const varR = moy(y.map((v, i) => (v - lam[i]) ** 2 - lam[i]) ), disp = Math.max(0.02, varR / moy(lam.map(l => l * l)));
  console.log(`\nMoteur rapide (à recopier dans DMD.RAPIDE) : {a:${w[0].toFixed(3)}, b:${w[1].toFixed(3)}, dom:${w[3].toFixed(3)}, disp:${disp.toFixed(2)}, niveau:${w[2].toFixed(3)}}`);
  /* contrôle : mêmes matchs au moteur rapide */
  const R2 = []; let i = 0; for (const DV of DMD.DIVISIONS){ const L = tous.filter(m => m.poule.startsWith(DV.id + '-'));
    for (let k = 0; k < nbM; k++){ const m = L[k % L.length]; const r = DMM.rapide(M, DM.equipeMatch(M, m.dom), DM.equipeMatch(M, m.ext), DMM.melange(graine, 'r', m.id, k), {}); R2.push(r); } }
  const bD = moy(echantillon.map(x => x.s[0] + x.s[1])), bR = moy(R2.map(r => r.score[0] + r.score[1])), nD = echantillon.filter(x => x.s[0] === x.s[1]).length / echantillon.length, nR = R2.filter(r => r.score[0] === r.score[1]).length / R2.length;
  console.log(`  contrôle avec DMD.RAPIDE actuel : buts ${bD.toFixed(2)} (détaillé) / ${bR.toFixed(2)} (rapide) · nuls ${pc(nD, 1)} / ${pc(nR, 1)}`);
}

/* systèmes : chaque système contre le 4-4-2 de référence, mêmes joueurs (équipe moyenne de D1) */
if (opt('systemes')){
  const L = tous.filter(m => m.poule === 'D1-U'), N = Math.max(60, nbM);
  console.log('\nSystèmes contre 4-4-2 (D1, mêmes joueurs, terrain neutre) : victoires / nuls / défaites, buts pour-contre');
  for (const f of Object.keys(DMD.FORMATIONS)){ let v = 0, n = 0, p = 0, bp = 0, bc = 0;
    for (let i = 0; i < N; i++){ const m = L[i % L.length], eq = M.equipes[m.dom], sauv = eq.form;
      eq.form = f; DM.compoAuto(M, eq.id); const a = DM.equipeMatch(M, eq.id); eq.form = '4-4-2'; DM.compoAuto(M, eq.id); const b = DM.equipeMatch(M, eq.id); eq.form = sauv; DM.compoAuto(M, eq.id);
      b.id = 'ref'; const X = DMM.jouer(DMM.creerMatch(M, a, b, DMM.melange(graine, 's', f, i), {texte:false, neutre:true}));
      bp += X.score[0]; bc += X.score[1]; if (X.score[0] > X.score[1]) v++; else if (X.score[0] === X.score[1]) n++; else p++; }
    console.log(`  ${f.padEnd(8)} ${pc(v, N)} / ${pc(n, N)} / ${pc(p, N)} · ${(bp / N).toFixed(2)}-${(bc / N).toFixed(2)}`); }
}
/* v191 : synergies des équipes de l'ordinateur, puis une équipe sans automatismes (recrues) ni familiarité contre la même équipe neutre */
if (opt('synergies')){
  const L = Object.values(M.equipes).filter(e => !e.hors).map(e => DMM.synergies(DM.equipeMatch(M, e.id))), cnt = {};
  for (const S of L) for (const x of [...S.duos, ...S.eq, ...S.cons]) cnt[x.txt] = (cnt[x.txt] || 0) + 1;
  console.log(`\nSynergies de l'ordinateur (${L.length} équipes) : attaque ${moy(L.map(S => S.att)).toFixed(2)} · défense ${moy(L.map(S => S.def)).toFixed(2)} · passes ${moy(L.map(S => S.pas)).toFixed(3)} (logit) · défense ×${moy(L.map(S => S.defF)).toFixed(3)}`);
  console.log(Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([t, n]) => `  ${String(n).padStart(3)}  ${t}`).join('\n'));
  const Lm = tous.filter(m => m.poule === 'D1-U'), N = Math.max(60, nbM);
  for (const [lib, liens, fam] of [['sans automatismes', 0, 0.95], ['système tout neuf', 11, 0.45], ['groupe soudé (40 matchs)', 40, 1]]){ let g = 0, n = 0, bp = 0, bc = 0;
    for (let i = 0; i < N; i++){ const m = Lm[i % Lm.length], a = DM.equipeMatch(M, m.dom), b = DM.equipeMatch(M, m.dom); b.id = 'ref';
      a.liens = {}; for (const x of a.tit) for (const y of a.tit) if (x && y && x < y) a.liens[DMM.cleLien(x, y)] = liens; a.fams = [{p:DMM.planDe(a), f:fam}];
      const X = DMM.jouer(DMM.creerMatch(M, a, b, DMM.melange(graine, 'syn', lib, i), {texte:false, neutre:true})); bp += X.score[0]; bc += X.score[1]; if (X.score[0] > X.score[1]) g++; else if (X.score[0] === X.score[1]) n++; }
    console.log(`  ${lib.padEnd(26)} ${pc(g, N)} gagnés, ${pc(n, N)} nuls · ${(bp / N).toFixed(2)}-${(bc / N).toFixed(2)}`); }
}
if (opt('consignes')){
  const L = tous.filter(m => m.poule === 'D1-U'), N = Math.max(60, nbM), C = DMD.CONSIGNES;
  console.log('\nConsignes contre la même équipe aux consignes de départ (D1, terrain neutre)');
  for (const [k, c] of Object.entries(C)) for (const [v, lib] of c.v.slice(1)){ let g = 0, n = 0, bp = 0, bc = 0;
    for (let i = 0; i < N; i++){ const m = L[i % L.length], a = DM.equipeMatch(M, m.dom), b = DM.equipeMatch(M, m.dom); b.id = 'ref';
      for (const [kk, cc] of Object.entries(C)){ a.T[kk] = cc.v[0][0]; b.T[kk] = cc.v[0][0]; } a.T[k] = v;
      const X = DMM.jouer(DMM.creerMatch(M, a, b, DMM.melange(graine, 'c', k, v, i), {texte:false, neutre:true})); bp += X.score[0]; bc += X.score[1]; if (X.score[0] > X.score[1]) g++; else if (X.score[0] === X.score[1]) n++; }
    console.log(`  ${(c.nom + ' : ' + lib).padEnd(30)} ${pc(g, N)} gagnés, ${pc(n, N)} nuls · ${(bp / N).toFixed(2)}-${(bc / N).toFixed(2)}`); }
}

/* v188 : le match joué pas à pas (etape, avec le film du direct 2D) doit être identique à jouer, à graine égale */
if (opt('pas')){
  let d = 0, img = 0; const N = Math.max(30, nbM / 2);
  for (let i = 0; i < N; i++){ const m = tous[(i * 13) % tous.length], a = () => DM.equipeMatch(M, m.dom), b = () => DM.equipeMatch(M, m.ext), g = DMM.melange(graine, 'pas', i);
    const X1 = DMM.jouer(DMM.creerMatch(M, a(), b(), g, {})), X2 = DMM.creerMatch(M, a(), b(), g, {film:true}); while (!X2.fini) DMM.etape(X2); img += X2.film.length;
    if (JSON.stringify([X1.score, X1.stats, X1.ev.map(e => e.type + e.min)]) !== JSON.stringify([X2.score, X2.stats, X2.ev.map(e => e.type + e.min)])) d++; }
  console.log(`\nPas à pas : ${d ? '!! ' + d + ' matchs différents' : 'OK, ' + N + ' matchs identiques à jouer'} · ${(img / N) | 0} images de film par match`);
}
/* v188 : hors-jeu contre une équipe qui fait le piège (D1, terrain neutre) */
if (opt('horsjeu')){
  const L = tous.filter(m => m.poule === 'D1-U'), N = Math.max(60, nbM), H = [[], []];
  for (const piege of [false, true]) for (let i = 0; i < N; i++){ const m = L[i % L.length], a = DM.equipeMatch(M, m.dom), b = DM.equipeMatch(M, m.ext);
    a.T.horsjeu = 'non'; b.T.horsjeu = piege ? 'oui' : 'non';
    const X = DMM.jouer(DMM.creerMatch(M, a, b, DMM.melange(graine, 'hj', piege, i), {texte:false, neutre:true})); H[piege ? 1 : 0].push(X.stats[0].hj); }
  const q = (L, p) => L.slice().sort((u, v) => u - v)[Math.floor(p * (L.length - 1))];
  console.log('\nHors-jeu subis par une équipe (D1) : moyenne · 90e centile · maximum');
  console.log(`  sans piège en face : ${moy(H[0]).toFixed(1)} · ${q(H[0], 0.9)} · ${Math.max(...H[0])}`);
  console.log(`  contre le piège    : ${moy(H[1]).toFixed(1)} · ${q(H[1], 0.9)} · ${Math.max(...H[1])}`);
}
/* v188 : rôles (chaque rôle à toutes les places de ce poste, contre la même équipe aux rôles par défaut) */
if (opt('roles')){
  const L = tous.filter(m => m.poule === 'D1-U'), N = Math.max(60, nbM), vus = new Set();
  console.log('\nRôles contre les rôles par défaut (D1, terrain neutre) : gagnés, nuls, buts pour-contre');
  for (const [poste, RL] of Object.entries(DMD.ROLES)) for (const [rid, nom] of RL.slice(1)){ if (vus.has(nom + poste.length) && (poste === 'DD' || poste === 'MD' || poste === 'AD')) continue; vus.add(nom + poste.length);
    let g = 0, n = 0, bp = 0, bc = 0, ok_ = 0;
    for (let i = 0; i < N; i++){ const m = L[i % L.length], a = DM.equipeMatch(M, m.dom), b = DM.equipeMatch(M, m.dom); b.id = 'ref';
      const F = DMD.FORMATIONS[a.form]; const pl = poste === 'DG' ? ['DG', 'DD'] : poste === 'MG' ? ['MG', 'MD'] : poste === 'AG' ? ['AG', 'AD'] : [poste];
      a.roles = F.map(f => pl.includes(f[0]) ? rid : undefined); if (!a.roles.some(Boolean)) continue; ok_++;
      const X = DMM.jouer(DMM.creerMatch(M, a, b, DMM.melange(graine, 'role', poste, rid, i), {texte:false, neutre:true})); bp += X.score[0]; bc += X.score[1]; if (X.score[0] > X.score[1]) g++; else if (X.score[0] === X.score[1]) n++; }
    if (ok_) console.log(`  ${(poste + ' ' + nom).padEnd(34)} ${pc(g, ok_)} gagnés, ${pc(n, ok_)} nuls · ${(bp / ok_).toFixed(2)}-${(bc / ok_).toFixed(2)} (${ok_} matchs)`); }
}
/* v188 : marquage individuel du meilleur adversaire par le meilleur défenseur central */
if (opt('ombre')){
  const L = tous.filter(m => m.poule === 'D1-U'), N = Math.max(60, nbM); let g = 0, n = 0, bp = 0, bc = 0, bc0 = 0;
  for (let i = 0; i < N; i++){ const m = L[i % L.length], a = DM.equipeMatch(M, m.dom), b = DM.equipeMatch(M, m.dom); b.id = 'ref';
    const F = DMD.FORMATIONS[a.form], dc = a.tit.filter((id, s) => F[s][0] === 'DC' || F[s][0] === 'MDC').sort((u, v) => DMM.note20(M.joueurs[v], 'DC') - DMM.note20(M.joueurs[u], 'DC'))[0];
    a.ci = {[dc]:{ombre:true}};
    const X = DMM.jouer(DMM.creerMatch(M, a, b, DMM.melange(graine, 'ombre', i), {texte:false, neutre:true})); bp += X.score[0]; bc += X.score[1]; if (X.score[0] > X.score[1]) g++; else if (X.score[0] === X.score[1]) n++; }
  console.log(`\nMarquage individuel du meilleur adversaire (D1, terrain neutre) : ${pc(g, N)} gagnés, ${pc(n, N)} nuls · ${(bp / N).toFixed(2)}-${(bc / N).toFixed(2)}`);
}
/* v188 : causerie de la mi-temps (même première période, chaque ton appliqué à l'équipe 0) */
if (opt('causerie')){
  const L = tous.filter(m => m.poule === 'D1-U'), N = Math.max(60, nbM);
  console.log('\nCauserie de la mi-temps (D1, équipe à domicile) : points par match en seconde période · remontés / vexés en moyenne');
  for (const ton of [null, 'calme', 'encourager', 'exiger', 'secouer']){ let pts = 0, rem = 0, vex = 0;
    for (let i = 0; i < N; i++){ const m = L[i % L.length], X = DMM.creerMatch(M, DM.equipeMatch(M, m.dom), DM.equipeMatch(M, m.ext), DMM.melange(graine, 'caus', i), {texte:false});
      while (!X.fini && X.mi === 1) DMM.etape(X); const s0 = X.score.slice();
      if (ton){ const c = DMM.causerie(X, 0, ton); rem += c.remontes; vex += c.vexes; }
      DMM.jouer(X); const d = (X.score[0] - s0[0]) - (X.score[1] - s0[1]); pts += d > 0 ? 3 : d === 0 ? 1 : 0; }
    console.log(`  ${(ton || 'sans causerie').padEnd(14)} ${(pts / N).toFixed(2)} pt${ton ? ` · ${(rem / N).toFixed(1)} / ${(vex / N).toFixed(1)}` : ''}`); }
}

/* saisons complètes avec une équipe gérée (le moteur détaillé pour elle, le rapide pour les autres) */
if (nbS > 0){
  const W = DM.nouveauMonde(graine + 1); DM.choisirClub(W, DM.clubsDeDepart(W, 'D4').find(id => W.equipes[id].num === 1), 'Essai');
  const t1 = Date.now(); let semaines = 0;
  for (let s = 0; s < nbS; s++){
    const sais = W.saison;
    while (W.saison === sais){ DM.terminerSemaine(W); semaines++; if (semaines > 60 * nbS) break; }
    const champ = W.palmares.filter(p => p.saison === sais), h = W.histo.find(x => x.saison === sais);
    const tot = {}; for (const e of Object.values(W.equipes)) tot[e.div] = (tot[e.div] || 0) + 1;
    console.log(`\nSaison ${sais}-${sais + 1} : ${champ.filter(p => p.poule).map(p => p.poule + ' ' + p.nom).join(' · ')}`);
    console.log(`  coupes (v190) : ${champ.filter(p => p.coupe).map(p => p.coupe + ' ' + p.nom).join(' · ') || 'aucune'}`);
    console.log(`  équipes par division ensuite : ${JSON.stringify(tot)} · joueurs : ${Object.keys(W.joueurs).length}`);
    if (h) console.log(`  équipe gérée : ${h.rang}e sur ${h.n} (objectif ${h.objectif} ${h.ok ? 'atteint' : 'manqué'}) · confiance ${W.manager.confiance}${W.manager.limoge ? ' · limogé' : ''}`);
    if (W.manager.limoge){ DM.reprendre(W, DM.clubsLibres(W)[0]); }
  }
  console.log(`  ${((Date.now() - t1) / semaines).toFixed(0)} ms par semaine · sauvegarde ${(DM.serialiser(W).length / 1024).toFixed(0)} Ko`);
}
console.log(`\nTerminé en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
