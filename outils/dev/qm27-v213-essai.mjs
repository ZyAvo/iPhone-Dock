// mon-ecran-version: e65c42d8
/* QM27 (v213) — banc d'essai : composition gardée en « Jouer direct », focus et changement de poste au centre de formation, ventes hors mercato,
   limogeage du sélectionneur. Usage : node outils/dev/qm27-v213-essai.mjs (environ 1 min) */
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = {console, Date, Math, JSON}; ctx.globalThis = ctx; vm.createContext(ctx);
const FICHIERS = readFileSync('outils/dev/qm27-essai.mjs', 'utf8').match(/for \(const f of (\[.*?\])/)[1].match(/[\w-]+\.js/g);
for (const f of FICHIERS) vm.runInContext(readFileSync(f, 'utf8'), ctx, {filename:f});
const {QM, QMD:D, QMC:C, QMG:G} = ctx; let ko = 0;
const ok = (c, t) => { if (!c) ko++; console.log(`${c ? 'OK ' : '!! '}${t}`); };
const M = QM.nouveauMonde(11, {continent:'eu'}); QM.choisirClub(M, 'bath', 'Essai'); const U = () => M.clubs[M.manager.club];

/* 1. composition : les titulaires les plus faibles, un rôle et un capitaine choisis */
{ const c = U(), k = c.compo, p = c.effectif.map(id => M.joueurs[id]).filter(j => j.poste === 'P').sort((a, b) => QM.note20(a, 'P') - QM.note20(b, 'P')).slice(0, 3).map(j => j.id);
  k.P = p.slice(); k.banc = c.effectif.filter(id => !QM.titulaires(k).includes(id)).slice(0, 5); k.roles[p[0]] = D.ROLES.P[1][0]; k.cap = p[0]; let n = 0, tenus = 0;
  while (n < 8){ const m = QM.matchDuJoueur(M); if (m && m.ligue !== 'sixn'){ const abs = p.filter(id => { const j = M.joueurs[id]; return j.bless || j.susp || j.inter; }), X = QM.simulerMatch(M, m), e = X.e[m.dom === c.id ? 0 : 1];
      n++; if (p.every(id => abs.includes(id) || c.compo.P.includes(id))) tenus++; if (n === 1) ok(e.roles[p[0]] === k.roles[p[0]] && c.compo.cap === p[0], `rôle et capitaine choisis gardés (${e.roles[p[0]]})`); }
    QM.terminerSemaine(M, null); if (p.some(id => !c.compo.P.includes(id))) p.forEach((id, i) => { if (!c.compo.P.includes(id) && !M.joueurs[id].bless && !M.joueurs[id].susp && !M.joueurs[id].inter) c.compo.P[i] = id; }); }
  ok(tenus === n, `composition gardée dans ${tenus} matchs sur ${n}`); }

/* 2. centre de formation : nouveau poste en 36 semaines, focus qui accélère */
{ const c = U(); if (!c.academie.length) QM.saisonSuivante(M); const a = c.academie.map(id => M.joueurs[id]).filter(j => j.age <= 16 && j.poste !== 'B').slice(0, 2);
  for (const j of a) G.definirFocus(M, j.id, 0, {t:'poste', k:'B'}); const j = a[0], de = j.poste, banc = JSON.stringify(c.compo.banc); let s = 0;
  while (j.poste === de && s < 90){ if (QM.semaine(M).type === 'bilan') QM.saisonSuivante(M); else { QM.terminerSemaine(M, null); s++; } if (s === 3) ok(j.reconv.sem >= 1, `apprentissage lancé : ${j.reconv.sem} / 36 après 3 semaines`); }
  ok(j.poste === 'B' && !j.reconv, `jeune passé de ${de} à ${j.poste} en ${s} semaines de jeu`); ok(!j.acad || !c.compo.banc.includes(j.id), 'il reste hors de la composition tant qu\'il est au centre'); }

/* 3. ventes hors mercato */
{ const c = U(); while (QM.semaine(M).type === 'bilan' || C.mercatoOuvert(QM.semaine(M))) QM.semaine(M).type === 'bilan' ? QM.saisonSuivante(M) : QM.terminerSemaine(M, null);
  const refus = {}; let sem = 0, offres = 0, faits = 0, annules = 0, conclus = 0, revente = 0; const vus = new Set();
  for (let an = 0; an < 5;){ const S = QM.semaine(M); if (S.type === 'bilan'){ const av = (M.accords || []).map(a => ({...a})), b = c.budget; QM.saisonSuivante(M); an++; suivi(av); continue; }
    if (!C.mercatoOuvert(S)){ sem++; c.aVendre = c.effectif.filter(id => !M.joueurs[id].pret).slice(-4); while (c.effectif.length < 21){ const l = M.libres.find(x => M.joueurs[x].age < 31); if (!l) break; C.transfert(M, l, c.id, 0, 500, 4); } }
    const av = (M.accords || []).map(a => ({...a})); QM.terminerSemaine(M, null); suivi(av);
    for (const o of M.offres) if (!vus.has(o.id)){ vus.add(o.id); offres++; }
    if (!C.mercatoOuvert(QM.semaine(M)) && QM.semaine(M).type !== 'bilan') for (const o of M.offres.slice()){ const eff = c.effectif.length, bud = c.budget, j = M.joueurs[o.j]; if (!revente){ j.revente = {club:Object.keys(M.clubs).find(x => x !== c.id), pct:10}; }
        const r = C.accepterOffre(M, o.id); if (!r.ok) refus[r.msg] = (refus[r.msg] || 0) + 1; if (r.ok){ conclus++; if (!revente){ revente = 1; ok(j.revente && c.budget === bud, 'pourcentage à la revente payé au départ, pas à l\'accord'); } if (!(r.accord && c.effectif.length === eff && c.budget === bud && C.accordDe(M, o.j))) ok(false, 'accord sans départ immédiat'); } } }
  function suivi(av){ for (const a of av) if (!C.accordDe(M, a.j)){ const j = M.joueurs[a.j], ouvert = C.mercatoOuvert(QM.semaine(M)); if (j && j.club === a.club){ faits++; if (!ouvert) ok(false, 'transfert hors fenêtre'); } else annules++; } }
  ok(offres > 0 && conclus > 0 && faits > 0, `${sem} semaines hors mercato, 4 joueurs en vente : ${offres} offres, ${conclus} accords, ${faits} départs à l'ouverture, ${annules} annulés · refus ${JSON.stringify(refus)}`);
  ok(QM.charger(QM.serialiser(M)).accords !== undefined, 'accords sauvegardés'); }

/* 4. limogeage du sélectionneur */
{ const mg = M.manager; let vire = 0, garde = 0;
  for (let k = 0; k < 6 && !vire; k++){ mg.selPassees = []; mg.offreSel = {nat:C.forceNations(M)[0], expire:1e9}; if (!mg.selection) C.accepterSelection(M); mg.selection.vise = 2; const nat = mg.selection.nat, rep = mg.rep;
    M.ldn = {saison:M.saison, groupes:{}, sortie:{[nat]:'g'}}; delete mg.selection.bilanLdn; C.bilanSelection(M, {etape:'g5', comp:'ldn'}); if (!mg.selection){ vire++; ok(M.boite[0].titre.includes('vous remercie') && M.sel === null && mg.selPassees.includes(nat) && mg.selHist[mg.selHist.length - 1].fin === M.saison && mg.rep < rep, 'limogé : poste perdu, mandat clos, réputation −2'); } }
  ok(vire === 1, 'limogeage réel'); }
console.log(ko ? `${ko} problème(s)` : 'Tout est bon.'); process.exit(ko ? 1 : 0);
