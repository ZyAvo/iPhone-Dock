// mon-ecran-version: 147273f2
/* QM27 (v187) — écran des Caves (sous le hall) : bourse du manager, œil du ministère, apothicaire, cabinet des sorts, bookmaker.
   Chargé après qm27-ecrans.js ; la logique est dans qm27-caves.js (window.QMK). La scène illustrée (v197, SCENES.caves de
   qm27-ecrans.js) est posée au-dessus des cartes ; toucher un objet descend à sa carte (cavVoir). */
(() => {
'use strict';
const Z = window.QMU, K_ = window.QMK; if (!Z || !K_) return;
const {D, B, esc, eur, club, blason, nomJ, toast, feuille, fermerFeuille, retirerFeuille, teteF, sauver, rendre, aller, VUES, ACT, VUE, U, nomOpt} = Z;
const M = () => Z.M;
const moi = () => club(M().manager.club);
const plur = (n, s, p) => `${n} ${n > 1 ? (p || s + 's') : s}`;
const mt = v => `<b class="cv-mt ${v >= 0 ? 'plus' : 'moins'}">${v >= 0 ? '+' : '−'}${eur(Math.abs(v))}</b>`;
const MISES = [1000, 5000, 20000, 50000];
const NOM_T = {potion:'L\'apothicaire', sort:'Le cabinet des sorts'};

function bourseHTML(k){
  const M_ = M(), s = K_.salaire(M_), att = Math.max(1, 4 - ((M_.tic || 0) - k.paye)), st = k.stats;
  return `<div class="carte cv-bourse"><h2>Ta bourse</h2>
    <p class="cv-solde${k.bourse < 0 ? ' moins' : ''}">${eur(k.bourse)}</p>
    <p class="petit mut" style="margin:0 0 8px">Ton argent à toi, à côté du budget du club. Salaire : ${eur(s)} par mois · prochaine paie dans ${plur(att, 'semaine')}.${st.mise ? ` Paris de la saison : misé ${eur(st.mise)}, rendu ${eur(st.gain)}.` : ''}</p>
    ${k.ops.length ? `<div class="liste compacte">${k.ops.slice(0, 6).map(o => `<div class="el"><div class="t"><b>${esc(o.txt)}</b></div>${mt(o.mt)}</div>`).join('')}</div>` : ''}</div>`;
}
function oeilHTML(k){
  const M_ = M(), h = Z.HH() ? Z.HH().etat(M_) : {casier:0}, n = K_.niveauSoupcon(k.soupcon), K = K_.K.soupcon;
  return `<div class="carte cv-oeil ${n}"><h2>L'œil du ministère <span class="mut petit">${esc(K_.LIB_SOUPCON[n])}</span></h2>
    <div class="cv-jauge" role="meter" aria-valuenow="${k.soupcon}" aria-valuemin="0" aria-valuemax="100" aria-label="Soupçon"><i style="width:${k.soupcon}%"></i><span style="left:${K.seuil}%"></span></div>
    <p class="petit" style="margin:6px 0 0">Soupçon <b>${k.soupcon}</b> / 100 · casier ${h.casier || 0} / 3${h.casier >= 2 ? ' · <b>la prochaine affaire, c\'est Azkaban</b>' : ''}</p>
    <p class="petit mut" style="margin:4px 0 0">Un pari sur un autre match : +${K.autre}. Sur ton match : +${K.moi}. Contre ton équipe : +${K.contre}. Un pot-de-vin : +${K.pot}. La jauge baisse de ${K.baisse} par semaine ; au-delà de ${K.seuil}, le ministère peut enquêter.</p></div>`;
}
function objetLigne(cle){
  const M_ = M(), o = K_.OBJETS[cle], d = K_.dispo(M_, cle), actif = K_.actifs(M_).some(e => e.k === cle) || (o.parole && K_.parole(M_));
  return `<div class="el cv-obj${o.illegal ? ' interdit' : ''}"><img class="cv-ico" src="images/qm27/caves/${cle}.webp" width="48" height="48" alt="" loading="lazy" decoding="async"><div class="t"><b>${esc(o.nom)}${o.illegal ? ' <span class="cv-tag">interdit</span>' : ''}</b><span>${esc(o.d)}</span>
    <span class="cv-etat">${actif ? '✔ Actif' : d.ok ? '' : esc(d.msg)}</span></div>
    <button class="btn ${o.illegal ? 'sec' : ''} mini" data-act="cavAch" data-k="${cle}" ${d.ok ? '' : 'disabled'}>${eur(o.prix)}</button></div>`;
}
function rayonHTML(t, tr){
  const M_ = M(), L = K_.ORDRE[t].filter(c => tr || !K_.OBJETS[c].illegal), c = moi();
  let plus = '';
  if (t === 'potion'){ const apo = B.a(c, 'apothicaire'), dispo = (M_.tic || 0) - (c.dom ? c.dom.potion ?? -99 : -99) >= 4;
    plus = `<div class="el"><div class="t"><b>Potion de forme</b><span>${apo ? `Offerte par l'apothicaire attitré, une par mois : ${dispo ? 'disponible (fiche du joueur)' : 'en préparation'}.` : 'Il faut l\'apothicaire attitré (infirmerie niveau 5).'}</span></div>${apo && dispo ? '<button class="btn sec mini" data-act="vue" data-v="effectif">Effectif</button>' : ''}</div>`; }
  const esp = t === 'sort' && K_.actifs(M_).find(e => e.k === 'espion' && e.T);
  return `<div class="carte cv-rayon cv-${t}"><h2>${NOM_T[t]}</h2><div class="liste">${plus}${L.map(objetLigne).join('')}</div>
    ${esp ? espionHTML(esp.T) : ''}
    ${tr ? '' : `<p class="petit mut" style="margin:8px 0 0">${t === 'potion' ? 'Les potions dopantes' : 'Les sorts interdits'} ne se vendent qu'avec l'option « Paris et pots-de-vin ».</p>`}</div>`;
}
function espionHTML(E){
  const ks = ['avec', 'batAvec', 'zone', 'sans', 'batSans', 'passes', 'rythme', 'risque', 'agressivite', 'cible', 'attrapeur', 'gardien'];
  return `<div class="cv-espion"><h4 class="sous-t">Le vestiaire de ${esc(E.nom)}</h4><div class="cv-esp-g">${ks.filter(x => E.T[x] != null).map(x => `<span><i>${esc(Z_court(x))}</i>${esc(String(nomOpt(x, E.T[x])))}</span>`).join('')}</div>
    ${E.notes && E.notes.length ? `<p class="petit mut" style="margin:6px 0 0">Ce qu'on a entendu : ${esc(E.notes.join(', '))}.</p>` : ''}</div>`;
}
const LIB_CONS = {rythme:'Rythme', risque:'Risque', agressivite:'Engagement', passes:'Passes', avec:'Poursuiveurs (avec)', batAvec:'Batteurs (avec)', zone:'Zone de tir', sans:'Poursuiveurs (sans)', batSans:'Batteurs (sans)', cible:'Cognards', attrapeur:'Attrapeur', gardien:'Gardien'};
const Z_court = k => LIB_CONS[k] || k;

/* ---------- Le bookmaker ---------- */
const sel = () => U.cavSel || (U.cavSel = []);
const mise = () => U.cavMise || 5000;
function bookmakerHTML(k){
  const M_ = M(), C = K_.carnet(M_), id = M_.manager.club, l = moi().ligue, S = sel();
  const parComp = {}; for (const x of C){ const g = x.m.comp === 'mc' ? 'mc' : x.m.ligue; (parComp[g] = parComp[g] || []).push(x); }
  const ordre = Object.keys(parComp).sort((a, b) => (b === l) - (a === l) || (b === 'eu') - (a === 'eu'));
  const nomComp = g => g === 'mc' ? 'Mondial des clubs' : g === 'eu' ? (window.QME ? window.QME.NOM : 'Europe') : M_.ligues[g] ? M_.ligues[g].nom : g;
  const ligne = x => { const m = x.m, mien = m.dom === id || m.ext === id;
    return `<div class="cv-m${mien ? ' moi' : ''}"><div class="cv-eq">${blason(m.dom, 'p')}<span>${esc(club(m.dom).nom)}</span><i>–</i><span>${esc(club(m.ext).nom)}</span>${blason(m.ext, 'p')}</div>
      <div class="cv-c">${K_.CHOIX.map((ch, i) => `<button class="${S.some(s => String(s.m) === String(m.id) && s.ch === ch) ? 'on' : ''}" data-act="cavSel" data-m="${m.id}" data-c="${ch}" aria-label="${esc(K_.libChoix(M_, m, ch))} : cote ${K_.fmtC(x.c[i])}"><small>${ch}</small>${K_.fmtC(x.c[i])}</button>`).join('')}</div></div>`; };
  const slip = S.length ? (() => { const L = S.map(s => { const x = C.find(y => String(y.m.id) === String(s.m)); return x ? {s, x, c:x.c[K_.CHOIX.indexOf(s.ch)]} : null; }).filter(Boolean);
    const cc = L.reduce((p, y) => p * y.c, 1);
    return `<div class="cv-slip"><h4 class="sous-t">Ton ticket</h4>${L.map(y => `<div class="cv-sl"><span>${esc(K_.libChoix(M_, y.x.m, y.s.ch))} <span class="mut">(${esc(club(y.x.m.dom).nom)} – ${esc(club(y.x.m.ext).nom)})</span></span><b>${K_.fmtC(y.c)}</b><button class="fermer" data-act="cavSel" data-m="${y.s.m}" data-c="${y.s.ch}" aria-label="Retirer">✕</button></div>`).join('')}
      <div class="btns" style="margin-top:8px"><button class="btn" data-act="cavParier" data-mode="simple">${L.length > 1 ? `${L.length} paris simples · ${eur(mise() * L.length)}` : `Parier ${eur(mise())} · gain ${eur(Math.round(mise() * L[0].c))}`}</button>
      ${L.length > 1 ? `<button class="btn sec" data-act="cavParier" data-mode="combine">Combiné à ${K_.fmtC(cc)} · gain ${eur(Math.round(mise() * Math.min(500, cc)))}</button>` : ''}</div></div>`; })() : '';
  const T = k.tickets.filter(t => t.st === 'ouvert'), F = k.tickets.filter(t => t.st !== 'ouvert').slice(-8).reverse();
  const tk = t => `<div class="el"><div class="t"><b>${esc(t.marche ? t.lib : t.legs.length > 1 ? `Combiné de ${t.legs.length} matchs` : t.legs[0].lib)}</b><span>${eur(t.mise)} à ${K_.fmtC(t.cote)}${t.legs && t.legs.length > 1 ? ' · ' + esc(t.legs.map(l => l.lib).join(' ; ')) : ''}</span></div>${t.st === 'gagne' ? mt(t.gain) : t.st === 'perdu' ? '<span class="mut petit">perdu</span>' : t.st === 'rembourse' ? '<span class="mut petit">remboursé</span>' : '<span class="petit">en cours</span>'}</div>`;
  const marches = K_.marches(M_);
  return `<div class="carte cv-book"><h2>Le bookmaker</h2>
    <p class="petit mut" style="margin:0 0 8px">Choisis ta mise, puis touche une cote : 1 = victoire de l'équipe qui reçoit, N = match nul, 2 = victoire des visiteurs. Mise maximale ${eur(K_.K.miseMax)}, ${eur(K_.K.miseMaxMoi)} sur un match de ton équipe.</p>
    <div class="chips">${MISES.map(v => `<button class="chip ${mise() === v ? 'on' : ''}" data-act="cavMise" data-m="${v}">${eur(v)}</button>`).join('')}</div>
    ${slip}
    ${C.length ? ordre.map((g, i) => `<details class="cv-comp"${i === 0 ? ' open' : ''}><summary>${esc(nomComp(g))} <span class="mut petit">${plur(parComp[g].length, 'match', 'matchs')}</span></summary>${parComp[g].map(ligne).join('')}</details>`).join('') : '<p class="mut" style="margin:8px 0">Aucun match de club à parier cette semaine.</p>'}
    <h4 class="sous-t">Paris de saison</h4>
    ${marches.map(X => `<details class="cv-comp"><summary>${esc(X.nom)} ${X.ouvert ? '' : '<span class="mut petit">fermé</span>'}</summary>${X.ouvert ? `<div class="liste compacte">${X.L.slice(0, 8).map(y => `<div class="el">${blason(y.id, 'p')}<div class="t"><b>${esc(club(y.id).nom)}</b></div><button class="btn sec mini" data-act="cavSaison" data-mk="${X.id}" data-c="${y.id}">${K_.fmtC(y.c)}</button></div>`).join('')}</div><p class="petit mut" style="margin:6px 0 0">Un seul pari par marché et par saison, avec la mise choisie plus haut.</p>` : `<p class="petit mut">${esc(X.ferme)}</p>`}</details>`).join('')}
    ${T.length || F.length ? `<h4 class="sous-t">Tes tickets</h4><div class="liste compacte">${[...T, ...F].map(tk).join('')}</div>` : ''}</div>`;
}

function vueCaves(){
  const M_ = M(), k = K_.etat(M_), tr = K_.triche(M_), n = K_.niveauSoupcon(k.soupcon);
  const scene = Z.sceneDispo && Z.sceneDispo('caves');
  VUE.innerHTML = `<div><h1 class="grand">Les Caves</h1><p class="sous">Bourse ${eur(k.bourse)}${tr ? ` · ${esc(K_.LIB_SOUPCON[n].toLowerCase())}` : ''}</p></div>
  ${scene ? Z.sceneHTML('caves') : ''}
  <div class="cv-g">
    ${bourseHTML(k)}
    ${tr ? oeilHTML(k) : ''}
    ${tr ? bookmakerHTML(k) : `<div class="carte cv-book"><h2>Le bookmaker</h2><p style="margin:0 0 8px">Le guichet est fermé. Les paris, les pots-de-vin et les produits interdits s'activent dans Règles et réglages (option « Paris et pots-de-vin »), au risque d'une enquête du ministère.</p><button class="btn sec" data-act="vue" data-v="aide">Règles et réglages</button></div>`}
    ${rayonHTML('potion', tr)}
    ${rayonHTML('sort', tr)}
  </div>
  <div class="carte"><div class="liste"><button class="el" data-act="vue" data-v="hall"><div class="t"><b>Remonter</b><span>Le hall du château</span></div><span class="d mut">›</span></button></div></div>`;
}
VUES.soussol = vueCaves;

/* ---------- Actions ---------- */
const fini = r => { toast(r.msg); if (r.ok) sauver(); rendre(); };
Object.assign(ACT, {
  cavVoir:d => { const el = VUE.querySelector('.' + d.c); if (!el) return toast('L\'œil dort : le ministère n\'a rien à te reprocher.');   // v197 : de l'objet de la scène à sa carte
    el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block:'start'}); },
  cavMise:d => { U.cavMise = +d.m; rendre(); },
  cavSel:d => { const S = sel(), i = S.findIndex(s => String(s.m) === String(d.m));
    if (i >= 0 && S[i].ch === d.c) S.splice(i, 1); else if (i >= 0) S[i].ch = d.c; else S.push({m:d.m, ch:d.c}); rendre(); },
  cavParier:d => { const S = sel(); if (!S.length) return;
    const contre = S.some(s => { const m = K_.carnet(M()).find(x => String(x.m.id) === String(s.m)), id = M().manager.club; return m && (m.m.dom === id || m.m.ext === id) && !((s.ch === '1' && m.m.dom === id) || (s.ch === '2' && m.m.ext === id)); });
    if (contre && !confirm('Parier contre ta propre équipe ? Le ministère surveille ce genre de pari de très près.')) return;
    const r = K_.parier(M(), S, mise(), d.mode === 'combine'); if (r.ok) U.cavSel = []; fini(r); },
  cavSaison:d => { const r = K_.parierSaison(M(), d.mk, d.c, mise()); fini(r); },
  cavAch:d => { const o = K_.OBJETS[d.k]; if (!o) return;
    if (o.joueur) return choisirJoueur(d.k);
    if (o.choix) return feuille(`${teteF(o.nom, eur(o.prix))}<div class="liste">${o.choix.map(v => `<button class="el" data-act="cavMeteo" data-v="${v}"><div class="t"><b>${esc((D.METEOS[v] || {}).ico || '')} ${esc((D.METEOS[v] || {nom:v}).nom)}</b></div><span class="d mut">›</span></button>`).join('')}</div>`);
    if ((o.illegal || o.prix >= 50000) && !confirm(`${o.nom} pour ${eur(o.prix)} ?${o.dopant ? ' Produit dopant : un contrôle peut coûter trois points au classement et une affaire au casier.' : o.soupcon ? ' Le soupçon du ministère va grimper.' : ''}`)) return;
    const r = K_.acheter(M(), d.k); fini(r); },
  cavAchJ:d => { const r = K_.acheter(M(), d.k, {j:d.j}); if (r.ok) retirerFeuille(); fini(r); },
  cavMeteo:d => { const r = K_.acheter(M(), 'meteo', {v:d.v}); if (r.ok) retirerFeuille(); fini(r); },
});
function choisirJoueur(cle){
  const o = K_.OBJETS[cle], c = moi(), L = c.effectif.map(id => M().joueurs[id]).filter(j => j && (o.joueur !== 'blesses' || (j.bless && j.bless.jours > 0)));
  if (!L.length) return toast(o.joueur === 'blesses' ? 'Aucun blessé.' : 'Personne.');
  L.sort((a, b) => o.joueur === 'blesses' ? b.bless.jours - a.bless.jours : a.moral - b.moral);
  if (o.dopant && !confirm(`${o.nom} pour ${eur(o.prix)} ? Produit dopant : un contrôle peut coûter trois points au classement et une affaire au casier.`)) return;
  feuille(`${teteF(o.nom, `${eur(o.prix)} · ${esc(o.d)}`)}<div class="liste">${L.map(j => `<button class="el" data-act="cavAchJ" data-k="${cle}" data-j="${j.id}"><div class="t"><b>${esc(nomJ(j))}</b><span>${o.joueur === 'blesses' ? `${esc(j.bless.nom)} · ${plur(j.bless.jours, 'jour')}` : `Moral ${Math.round(j.moral)}`}</span></div><span class="d mut">›</span></button>`).join('')}</div>`);
}
})();
