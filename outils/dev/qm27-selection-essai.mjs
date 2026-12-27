// mon-ecran-version: 3467ec2d
/* QM27 (v212) — banc d'essai du palmarès en sélection (mg.selHist) : comparé aux vainqueurs gardés, repris d'une ancienne partie, gardé en changeant de
   continent. Usage : node outils/dev/qm27-selection-essai.mjs (environ 1 min 30) */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = {console, Date, Math, JSON}; ctx.globalThis = ctx; vm.createContext(ctx);
const FICHIERS = readFileSync('outils/dev/qm27-essai.mjs', 'utf8').match(/for \(const f of (\[.*?\])/)[1].match(/[\w-]+\.js/g);
for (const f of FICHIERS) vm.runInContext(readFileSync(f, 'utf8'), ctx, {filename:f});
const {QM, QMD:D, QMW:W, QME, QMN} = ctx; let ko = 0;
const ok = (c, t) => { if (!c) ko++; console.log(`${c ? 'OK ' : '!! '}${t}`); };
const finir = M => { if (M.manager.selection) M.manager.selection.vise = 19;   // pas de limogeage pendant l'essai (réel depuis la v213)
  while (QM.semaine(M).type !== 'bilan') QM.terminerSemaine(M, null); };

const C = ctx.QMC, W2 = {eu:'ln', am:'nam', af:'naf', ao:'nao'};
const M = QM.nouveauMonde(7, {continent:'eu'}); QM.choisirClub(M, 'bath', 'Essai');
const prendre = n => { M.manager.offreSel = {nat:n, expire:1e9}; C.accepterSelection(M); };
const fort = () => C.forceNations(M)[0];
const attendu = (e, c, H) => H.filter(h => h.saison >= e.debut && (e.fin == null || h.saison <= e.fin)).every(h => { const x = e.c.find(t => t.c === c && t.s === h.saison); return x ? (h.v === e.nat) === (x.so === 'v') && (h.f === e.nat) === (x.so === 'f') : c === 'cm' && h.v !== e.nat && h.f !== e.nat; });
prendre(fort()); const n1 = M.manager.selection.nat;
let joues = 0; for (let i = 0; i < 4; i++){ if (i) QM.saisonSuivante(M); finir(M); joues += M.calendrier.filter(s => s.type === 'sixn').flatMap(s => s.matchs).filter(m => m.res && (m.dom === n1 || m.ext === n1)).length; }
const e = M.manager.selHist[0], j = x => x.v + x.n + x.d;
console.log(JSON.stringify(e), 'LDN', JSON.stringify(M.ldnHist.map(h => [h.saison, h.v, h.f])), 'CDM', JSON.stringify(M.cdmHist));
ok(M.manager.selHist.length === 1 && e.debut === M.saison - 3 && e.fin == null, 'un seul mandat ouvert');
ok(j(e) === joues, `tous les matchs comptés (${j(e)} / ${joues})`);
ok(attendu(e, 'ln', M.ldnHist) && attendu(e, 'cm', M.cdmHist || []) && e.c.filter(x => x.c === 'ln').length === M.ldnHist.length, 'résultats conformes aux vainqueurs gardés');
/* partie d'avant la v212 : même sauvegarde sans selHist */
const V = QM.charger(QM.serialiser(M)); delete V.manager.selHist; const r = C.mandat(V);
ok(attendu(r, 'ln', V.ldnHist) && attendu(r, 'cm', V.cdmHist || []) && r.c.length === e.c.length && r.dep === V.saison, `ancienne partie : ${r.c.length} tournois retrouvés sur ${e.c.length} · ${JSON.stringify(r.c)}`);
ok(C.mandat(V) === r && V.manager.selHist.length === 1, 'reprise faite une seule fois');
/* ancienne partie qui continue : le premier match après la mise à jour n'est compté qu'une fois */
QM.saisonSuivante(V); delete V.manager.selHist; const nMatchs = () => V.calendrier.filter(s => s.type === 'sixn').flatMap(s => s.matchs).filter(m => m.res && (m.dom === n1 || m.ext === n1)).length;
while (nMatchs() < 1) QM.terminerSemaine(V, null); ok(j(V.manager.selHist[0]) === 1, 'premier match compté une fois'); finir(V); ok(j(V.manager.selHist[0]) === nMatchs(), `saison reprise : ${nMatchs()} matchs`);
/* départ sur un autre continent */
const av = JSON.stringify(e.c); M.manager.offresMonde = [W.CLUBS_LIGUE[W.continent('am').ligues[1]][5]]; W.accepterMonde(M, M.manager.offresMonde[0]); QM.saisonSuivante(M);
ok(M.manager.selHist[0].fin === M.saison - 1 && JSON.stringify(M.manager.selHist[0].c) === av && !M.manager.selection, 'mandat clos et gardé en changeant de continent');
prendre(fort()); finir(M); if (!QMN.aLdn(M.saison)){ QM.saisonSuivante(M); finir(M); }
const a2 = M.manager.selHist[1]; ok(a2.c.some(x => x.c === 'nam') && attendu(a2, 'nam', M.ldnHist), `nouveau mandat en Amérique : ${JSON.stringify(a2)}`);
C.quitterSelection(M); ok(a2.fin === M.saison && JSON.stringify(QM.charger(QM.serialiser(M)).manager.selHist) === JSON.stringify(M.manager.selHist), 'départ volontaire, palmarès sauvegardé');
console.log(ko ? `${ko} problème(s)` : 'Tout est bon.'); process.exit(ko ? 1 : 0);
