// mon-ecran-version: 6831d10c
// QM27 (v194) : contrôle du monde entier. Usage : node outils/dev/qm27-monde-essai.mjs [sauvegarde.json]   (environ 1 min, 2 min avec une sauvegarde)
// 1. données (82 nations, 256 clubs, noms, origines) ; 2. mode léger déterministe ; 3. Coupe du monde 2028 ; 4. départ vers chaque continent,
// rechargement, retour ; 5. avec une sauvegarde : même parcours depuis cette partie.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = {console, Date, Math, JSON}; ctx.globalThis = ctx; vm.createContext(ctx);
const FICHIERS = readFileSync('outils/dev/qm27-essai.mjs', 'utf8').match(/for \(const f of (\[.*?\])/)[1].match(/[\w-]+\.js/g);
for (const f of FICHIERS) vm.runInContext(readFileSync(f, 'utf8'), ctx, {filename:f});
const {QM, QMD:D, QMW:W, QME, QMN} = ctx; let ko = 0;
const ok = (c, t) => { if (!c) ko++; console.log(`${c ? 'OK ' : '!! '}${t}`); };
const finir = M => { while (QM.semaine(M).type !== 'bilan') QM.terminerSemaine(M, null); };

const ids = D.CLUBS.map(c => c[0]), N = Object.keys(D.NATIONS);
ok(new Set(ids).size === ids.length, `${ids.length} clubs, identifiants uniques`);
ok(N.length === 82 && N.every(n => D.NOMS[n] && D.NOMS[n].h.length >= 40 && D.NOMS[n].f.length >= 40 && D.NOMS[n].n.length >= 55 && D.ORIGINES[n]), '82 nations avec prénoms, noms et origines');
ok(N.every(n => !D.NOMS[n].f.some(x => W.NATIONS[n] && D.NOMS[n].h.includes(x))), 'aucun prénom à la fois masculin et féminin dans une nation du monde');
ok(W.CONTINENTS.every(c => c.ligues.every(l => W.CLUBS_LIGUE[l].length === 16)), '16 championnats de 16 clubs');

const moy = c => W.continent(c).ligues.flatMap(l => W.CLUBS_LIGUE[l]).reduce((t, id, i, L) => t + D.CLUBS.find(x => x[0] === id)[5] / L.length, 0);
ok(Math.abs(moy('eu') - 67) < 0.5 && Math.abs(moy('am') - 60) < 0.5 && Math.abs(moy('ao') - 57) < 0.6 && Math.abs(moy('af') - 55) < 0.5, 'réputations de départ : Europe 67, Amériques 60, Asie-Océanie 57, Afrique 55');
{ const X = QM.nouveauMonde(5, {continent:'af'}), u = Object.keys(X.clubs)[4]; QM.choisirClub(X, u, 'x'); let n = 0;
  while (W.ecartDe(X, 'af') > 0 && n < 60){ n++; X.monde.hist.push({s:X.saison, c:{[X.clubs[u].ligue]:u}, k:{af:n % 2 ? [u] : [null]}, n:{}, ...(n % 3 ? {} : {m:[u, 'paris']})}); W.progresser(X); X.saison++; }
  ok(n >= 15 && n <= 21, `l'Afrique rejoint l'Europe en ${n} saisons très réussies, et pas au-delà`); }
function parcours(M, nom){
  const x = JSON.stringify(W.table(M, W.autres(M)[0].ligues[0], 30)), y = JSON.stringify(W.table(QM.charger(QM.serialiser(M)), W.autres(M)[0].ligues[0], 30));
  ok(x === y, `${nom} : championnat léger identique après rechargement`);
  finir(M); const H = M.boite.some(m => m.titre === 'La saison dans le monde'); ok(H, `${nom} : courrier du monde`);
  const depart = W.contDe(M), tour = [...W.autres(M).map(c => c.id), depart];
  for (const c of tour){
    const club = W.CLUBS_LIGUE[W.continent(c).ligues[1]][5], rep = M.manager.rep, an = M.saison, lettres = M.boite.length;
    M.manager.offresMonde = [club]; W.accepterMonde(M, club); QM.saisonSuivante(M);
    const S = QM.charger(QM.serialiser(M));
    ok(W.contDe(S) === c && S.manager.club === club && S.saison === an + 1 && S.manager.rep === rep && Object.keys(S.clubs).length === 64 && S.europe && S.europe.qual.length === 16 && QME.NOM === W.continent(c).coupe && S.boite.length >= Math.min(lettres, 100) && S.histo.length === an - M.histo[0].saison.slice(0, 4) + 1,
      `${nom} : arrivée en ${W.continent(c).nom} (${S.clubs[club].nom}, ${lab(S.saison)}, ${Math.round(QM.serialiser(S).length / 1024)} Ko)`);
    if (W.aCdm(S.saison)) ok(S.cdm && Object.keys(S.cdm.sortie).length === 16, `${nom} : Coupe du monde prévue l'été ${S.saison + 1}`);
    const ess = W.essor(M, c), loin = Object.keys(M.clubs).length;
    finir(M);
    const K = M.mondial; ok(K && K.saison === M.saison && K.vainqueur && Object.keys(K.qual).length === 4 && new Set(Object.values(K.qual)).size === 4 && Object.keys(K.niv).length === 3, `${nom} : Mondial des clubs ${M.saison + 1}, ${K ? (M.clubs[K.vainqueur] || {}).nom : '?'}`);
    ok(Object.keys(M.clubs).length === loin && !/"etr":1/.test(QM.serialiser(M)) && W.essor(M, c) === ess, `${nom} : clubs lointains hors de la sauvegarde`);
    if (W.aCdm(M.saison)) ok(M.cdm.vainqueur && M.cdmHist.length, `${nom} : ${D.NATIONS[M.cdm.vainqueur].nom} championne du monde ${M.saison + 1}`);
    ok(Object.values(M.clubs).every(k => k.effectif.length >= 12 && k.budget > 0), `${nom} : effectifs et caisses des 64 clubs`);
  }
  ok(M.monde.hist.every(h => Object.keys(h.c).length === 16 && Object.keys(h.k).length === 4), `${nom} : palmarès complet (${M.monde.hist.length} saisons, ${Math.round(JSON.stringify(M.monde).length / 1024)} Ko)`);
}
const lab = an => `${an}-${String(an + 1).slice(2)}`;
const M = QM.nouveauMonde(2026, {continent:'eu'}); QM.choisirClub(M, 'bath', 'Essai'); parcours(M, 'nouvelle partie');
if (process.argv[2]) parcours(QM.charger(readFileSync(process.argv[2], 'utf8')), 'sauvegarde');
console.log(ko ? `${ko} problème(s)` : 'Tout est bon.'); process.exit(ko ? 1 : 0);
