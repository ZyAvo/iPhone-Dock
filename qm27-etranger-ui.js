// mon-ecran-version: eea4fdff
/* QM27 (v203) — écrans du recrutement à l'étranger : la cellule (VUES.cellule), l'onglet « À l'étranger » du mercato et les hiboux en vol
   (appelés par qm27-ui.js), le bloc « vivier » de la fiche joueur, la carte Recrutement de la fiche d'un club lointain, la ligne du Staff.
   Lit window.QMRE (qm27-etranger.js). Chargé en dernier, après qm27-monde-ui.js. Helpers publiés dans window.QMREU. */
(function(){
'use strict';
const Z = window.QMU, X = window.QMRE, W = window.QMW; if (!Z || !X || !W) return;
const {D, C, U, ACT, VUES, esc, eur, blason, flag, flagSeul, posteB, nomJ, feuille, teteF, toast, retirerFeuille} = Z;
const M = () => Z.M;
const moi = () => Z.club(M().manager.club);
const plur = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;
const classe = n => n >= 15 ? 'n4' : n >= 10 ? 'n3' : n >= 6 ? 'n2' : 'n1';
const nomC = c => W.continent(c).nom;
const jauge = (v, label) => `<div class="jauge" role="meter" aria-valuenow="${Math.round(v)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(label)}"><i style="width:${Math.max(0, Math.min(100, v))}%"></i></div>`;
const badgeCont = c => `<span class="badge x-cont x-${c}" title="${esc(nomC(c))}">${{eu:'EUR', am:'AMÉ', af:'AFR', ao:'ASI'}[c] || esc(c)}</span>`;
const act = (r, garder) => { if (r && r.msg) toast(r.msg); if (r && r.ok !== false){ Z.sauver(); if (!garder) retirerFeuille(); Z.rendre(); } else if (garder) Z.rendre(); };

/* ---------- la cellule ---------- */
function vueCellule(){
  const M_ = M(), c = moi(), P = X.places(M_), L = X.recruteurs(M_), chef = c.staff.recruteur, n = C.niv(c, 'voliere'), V = X.vivier(M_).length, actif = W.contDe(M_);
  const autres = W.CONTINENTS.filter(x => x.id !== actif);
  const carte = s => { const mi = s.mi, T = mi && X.X.missions[mi.type];
    return `<div class="carte x-rec"><div class="el" style="padding:0"><span class="avp">${Z.avatarDe(s, '', c.id)}</span><span class="note ${classe(s.note)}">${s.note}</span><div class="t"><b>${flag(s.nat)} ${esc(s.p + ' ' + s.n)}</b><span>${eur(s.sal)}/sem. · natif ${s.natif === 'am' ? 'des Amériques' : s.natif === 'eu' ? 'd\'Europe' : s.natif === 'af' ? 'd\'Afrique' : 'd\'Asie-Océanie'}</span></div></div>
      <p class="petit" style="margin:12px 0 6px"><b>Continent attitré</b></p>
      <div class="seg mini" role="group" aria-label="Continent de ${esc(s.p + ' ' + s.n)}">${autres.map(x => `<button data-act="xAffecter" data-k="${s.cle}" data-c="${x.id}" class="${s.cont === x.id ? 'on' : ''}" aria-pressed="${s.cont === x.id}">${esc(x.nom)}</button>`).join('')}</div>
      ${s.cont ? `<p class="petit" style="margin:10px 0 0">Connaissance ${s.cont === 'am' ? 'des Amériques' : s.cont === 'eu' ? 'de l\'Europe' : s.cont === 'af' ? 'de l\'Afrique' : 'de l\'Asie-Océanie'} : <b>${Math.round(s.conn || 0)} %</b> <span class="mut">· qualité de ses rapports ${Math.round(X.qualite(M_, s) * 100)} %</span></p>${jauge(s.conn || 0, 'Connaissance du continent')}` : ''}
      ${mi ? `<div class="sep" style="margin:12px 0"></div><p style="margin:0 0 4px"><b>En mission : ${esc(X.nomMission(M_, mi))}</b></p><p class="petit mut" style="margin:0 0 10px">${mi.type === 'profil' ? `rapport chaque mois, prochain dans ${plur(X.reste(M_, mi), 'semaine')}${mi.b ? ' · prix ≤ ' + eur(mi.b) : ''}` : `encore ${plur(X.reste(M_, mi), 'semaine')} sur ${T.sem} · rapport à la fin`} · frais ${eur(X.fraisSemaine(s))}/sem.</p><button class="btn sec plein" data-act="xArreter" data-k="${s.cle}">Rappeler le recruteur</button>`
        : s.cont ? `<div class="btns" style="margin-top:12px"><button class="btn" data-act="xMission" data-k="${s.cle}" data-t="club">Observer un club · 6 sem.</button><button class="btn sec" data-act="xMission" data-k="${s.cle}" data-t="ligue">Un championnat · 10 sem.</button><button class="btn sec" data-act="xMission" data-k="${s.cle}" data-t="profil">Un profil</button></div>` : ''}
      <button class="btn sec plein x-renvoi" data-act="xRenvoyer" data-k="${s.cle}">Se séparer de lui · indemnité ${eur(s.sal * X.X.indemnite)}</button></div>`; };
  const libres = P - L.length, cand = libres > 0 ? X.candidats(M_).slice().sort((a, b) => b.note - a.note) : [];
  Z.VUE.innerHTML = `<div><h1 class="grand">Cellule à l'étranger</h1><p class="sous">${plur(L.length, 'recruteur')} sur ${P} · Volière niveau ${n}${chef ? ` · chef recruteur : ${esc(chef.p + ' ' + chef.n)} (${chef.note}), ${esc(nomC(actif))}` : ''}</p></div>
    <div class="cols"><div>
    ${L.map(carte).join('')}
    ${libres > 0 ? `<div class="carte"><h2>Candidats <span class="mut petit">${plur(libres, 'poste libre')}</span></h2><div class="liste">${cand.map(s => `<div class="el"><span class="note ${classe(s.note)}">${s.note}</span><div class="t"><b>${flag(s.nat)} ${esc(s.p + ' ' + s.n)}</b><span>${eur(s.sal)}/sem. · connaît déjà ${s.natif === 'am' ? 'les Amériques' : s.natif === 'eu' ? 'l\'Europe' : s.natif === 'af' ? 'l\'Afrique' : 'l\'Asie-Océanie'}</span></div><button class="btn sec" data-act="xEmbaucher" data-s="${s.id}">Embaucher</button></div>`).join('')}</div>
      <p class="petit mut" style="margin:8px 0 0">Il part d'abord sur son continent natal, qu'il connaît à 40 % ; tu pourras l'envoyer ailleurs.</p></div>` : ''}
    ${P < X.X.places ? `<p class="petit mut">La Volière accueille un recruteur à l'étranger par niveau, trois au plus : agrandis-la (Bâtiments) pour en embaucher un de plus.</p>` : ''}
    </div><div>
    <div class="carte"><h2>Le vivier <span class="mut petit">${V} / ${X.X.max}</span></h2><p class="petit" style="margin:0 0 10px">Les joueurs repérés par tes recruteurs. On les achète par hibou pendant les mercatos d'été et de janvier.</p><button class="btn plein" data-act="xVivier">Voir le vivier</button></div>
    <div class="carte"><h2>Comment ça marche</h2><p class="petit" style="margin:0 0 6px">Un recruteur apprend son continent semaine après semaine : environ 30 semaines pour le connaître à fond. Plus il le connaît, et plus il est bon, plus ses rapports sont justes. Changer de continent le fait repartir de zéro.</p>
      <p class="petit" style="margin:0 0 6px"><b>Missions</b> : un club (6 semaines, 5 joueurs repérés), un championnat (10 semaines, 8 joueurs) ou un profil (6 joueurs chaque mois, sans fin). Chaque semaine de mission coûte des frais de déplacement.</p>
      <p class="petit mut" style="margin:0">Un joueur d'un continent moins coté que le tien coûte moins cher et accepte plus volontiers ; dans l'autre sens, c'est plus cher et plus difficile. Une fois arrivé, il lui faut quelques semaines pour s'acclimater (moins s'il parle la langue ou s'adapte vite).</p></div>
    </div></div>`;
}
VUES.cellule = vueCellule;

/* choix de la cible d'une mission */
function ficheMission(cle, type, ligue){
  const M_ = M(), s = X.recruteur(M_, cle); if (!s) return;
  const C_ = W.continent(s.cont), Gm = window.QMG;
  if (type === 'profil'){ const Pk = U.xProfil || 'jeunes', bud = U.xBudget || 0;
    return feuille(`${teteF('Chercher un profil', `${esc(s.p + ' ' + s.n)} · ${esc(C_.nom)}`)}
      <div class="chips petites" style="flex-wrap:wrap;overflow:visible">${Object.entries(Gm.PROFILS).map(([k, P]) => `<button class="chip ${Pk === k ? 'on' : ''}" data-act="xProfil" data-k="${cle}" data-p="${k}" aria-pressed="${Pk === k}">${esc(P[0])}</button>`).join('')}</div>
      <label class="ligne" style="gap:8px;margin:10px 0"><span class="petit" style="flex:1">Prix maximal</span><select data-chg="xBudget" aria-label="Prix maximal">${[0, 50000, 150000, 400000, 1000000, 2500000].map(v => `<option value="${v}" ${bud === v ? 'selected' : ''}>${v ? Z.eurT(v) : 'Sans limite'}</option>`).join('')}</select></label>
      <button class="btn plein" data-act="xLancer" data-k="${cle}" data-t="profil" data-c="${Pk}" data-b="${bud}">Lancer la recherche</button>
      <p class="petit mut" style="margin:8px 0 0">Il fouille tout le continent et t'envoie les six meilleurs candidats chaque mois. Frais : ${eur(Math.round(s.sal * X.X.missions.profil.frais / 50) * 50)} par semaine.</p>`, true); }
  const lg = ligue || U.xLigue && C_.ligues.includes(U.xLigue) && U.xLigue || C_.ligues[0];
  const seg = `<div class="seg mini">${C_.ligues.map(l => `<button data-act="xMissionL" data-k="${cle}" data-t="${type}" data-l="${l}" class="${l === lg ? 'on' : ''}">${esc(W.ligue(l).court)}</button>`).join('')}</div>`;
  if (type === 'ligue') return feuille(`${teteF('Sillonner un championnat', `${esc(s.p + ' ' + s.n)} · ${esc(C_.nom)} · 10 semaines`)}
    <div class="liste">${C_.ligues.map(l => `<button class="el" data-act="xLancer" data-k="${cle}" data-t="ligue" data-c="${l}"><div class="t"><b>${esc(W.ligue(l).nom)}</b><span>16 clubs · 8 joueurs repérés à la fin</span></div><span class="d mut">›</span></button>`).join('')}</div>
    <p class="petit mut" style="margin:8px 0 0">Frais : ${eur(Math.round(s.sal * X.X.missions.ligue.frais / 50) * 50)} par semaine.</p>`, true);
  const T = W.table(M_, lg, 30), ids = T.length ? T.map(r => r.id) : X.CLUBS_LIGUE[lg];
  feuille(`${teteF('Observer un club', `${esc(s.p + ' ' + s.n)} · ${esc(C_.nom)} · 6 semaines`)}${seg}
    <div class="liste" style="margin-top:8px">${ids.map(id => { const c = Z.club(id); return `<button class="el" data-act="xLancer" data-k="${cle}" data-t="club" data-c="${id}">${blason(id, 'p')}<div class="t"><b>${esc(c.nom)}</b><span>${flag(c.nat)} ${esc(c.ville)} · réputation ${Math.round(c.rep)}</span></div><span class="d mut">›</span></button>`; }).join('')}</div>
    <p class="petit mut" style="margin:8px 0 0">5 joueurs repérés à la fin. Frais : ${eur(Math.round(s.sal * X.X.missions.club.frais / 50) * 50)} par semaine.</p>`, true);
}
Object.assign(ACT, {
  xAffecter:d => { const s = X.recruteur(M(), d.k); if (!s || s.cont === d.c) return;
    if (s.cont && (s.conn > 5 || s.mi) && !confirm(`${s.p} ${s.n} repartira de zéro (de 40 % s'il en est natif) et abandonnera sa mission. Changer de continent ?`)) return; act(X.affecter(M(), d.k, d.c), true); },
  xMission:d => ficheMission(d.k, d.t),
  xMissionL:d => { U.xLigue = d.l; ficheMission(d.k, d.t, d.l); },
  xProfil:d => { U.xProfil = d.p; ficheMission(d.k, 'profil'); },
  xLancer:d => act(X.lancer(M(), d.k, d.t, d.c, +d.b || 0)),
  xArreter:d => { X.arreter(M(), d.k); Z.sauver(); Z.rendre(); },
  xRenvoyer:d => { const s = X.recruteur(M(), d.k); if (s && confirm(`Te séparer de ${s.p} ${s.n} ? Indemnité : ${C.euros(s.sal * X.X.indemnite)}.`)) act(X.renvoyer(M(), d.k), true); },
  xEmbaucher:d => act(X.embaucher(M(), d.s), true),
  xVivier:() => { Z.MERC.onglet = 'etranger'; Z.aller('mercato'); },
  xCellule:() => { retirerFeuille(); Z.aller('cellule'); },
  xRetirer:d => { act(X.retirer(M(), d.j)); },
  xClubMission:d => { const r = X.lancer(M(), d.k, 'club', d.c); act(r, true); },
});
document.addEventListener('change', e => { const t = e.target; if (t && t.dataset && t.dataset.chg === 'xBudget'){ U.xBudget = +t.value; const b = document.querySelector('[data-act="xLancer"][data-t="profil"]'); if (b) b.dataset.b = t.value; } });

/* ---------- mercato : onglet « À l'étranger » et hiboux en vol ---------- */
const detail = (M_, j, v) => { const c = Z.club(j.club), r = X.reponse(M_, j.id);
  return `${badgeCont(X.continentDe(j))} ${r ? `<b>${eur(r.montant)}</b>` : eur(X.prix(M_, j))} · ${esc(c.sigle)}${v && v.r ? ' · ' + esc(v.r) : ''}`; };
function liste(Uc){
  const M_ = M(), V = X.vivier(M_), par = new Map(V.map(x => [x.j.id, x.v])), L = Z_filtrer ? Z_filtrer(V.map(x => x.j), Uc) : V.map(x => x.j);
  return `<p class="petit mut" style="margin:0 0 6px">${plur(L.length, 'joueur')} sur ${V.length} dans le vivier</p><div class="carte"><div class="liste">${L.slice(0, 80).map(j => Z.ligneMercato(j, detail(M_, j, par.get(j.id)))).join('') || `<p class="mut">${V.length ? 'Personne avec ces critères.' : 'Vivier vide : envoie un recruteur à l\'étranger (Cellule à l\'étranger).'}</p>`}</div></div>`;
}
let Z_filtrer = null;
function onglet(filtres, Uc, filtrer){
  Z_filtrer = filtrer;
  const M_ = M(), L = X.recruteurs(M_), ouvert = C.mercatoOuvert(window.QM.semaine(M_));
  const ligne = s => `<span>${flag(s.nat)} <b>${esc(s.p + ' ' + s.n)}</b> · ${s.cont ? esc(nomC(s.cont)) + ' ' + Math.round(s.conn || 0) + ' %' : 'sans continent'} · ${s.mi ? esc(X.nomMission(M_, s.mi)) : '<span class="mut">disponible</span>'}</span>`;
  return `<div class="carte"><h2>Cellule à l'étranger <span class="mut petit">${L.length} / ${X.places(M_)}</span></h2>${L.length ? `<div class="petit x-lignes">${L.map(ligne).join('')}</div>` : '<p class="petit mut" style="margin:0">Aucun recruteur à l\'étranger pour l\'instant.</p>'}
    <button class="btn sec plein" style="margin-top:10px" data-act="xCellule">Gérer la cellule</button>${ouvert ? '' : '<p class="petit mut" style="margin:8px 0 0">Mercato fermé : les achats à l\'étranger reprennent en été et en janvier.</p>'}</div>
    ${filtres()}<div id="mercListe">${liste(Uc)}</div><p class="petit mut">Notes : estimation de tes recruteurs (fourchette tant qu'ils ne connaissent pas bien le joueur). Le vivier garde ${X.X.max} joueurs au plus : les plus anciens sortent, sauf ceux que tu supervises.</p>`;
}
function hiboux(){
  const M_ = M(), H = X.hiboux(M_); if (!H.length) return '';
  return `<div class="carte"><h2>Hiboux vers l'étranger</h2><div class="liste">${H.map(({o, j}) => `<button class="el" data-act="joueur" data-j="${j.id}">${blason(j.club, 'p')}<div class="t"><b>🦉 ${esc(nomJ(j))}</b><span>${badgeCont(X.continentDe(j))} ${eur(o.montant)} · ${eur(o.sal)} / sem. · réponse au prochain temps du mercato</span></div></button>`).join('')}</div></div>`;
}
/* fiche joueur : d'où il vient, ce que son club demande */
function blocFiche(j){
  const M_ = M(), v = M_.etranger && M_.etranger.viv.find(x => x.id === j.id), r = X.reponse(M_, j.id), cont = X.continentDe(j), Uc = moi(), ex = X.exigence(M_, j, Uc), acc = X.semainesAcc(j, Uc);
  return `<div class="carte x-viv" style="margin-top:10px"><h2>${badgeCont(cont)} Vivier à l'étranger</h2>
    <p class="petit" style="margin:0 0 6px">Joue à <b>${esc(Z.club(j.club).nom)}</b> (${esc(nomC(cont))})${v && v.r ? ` · rapport de ${esc(v.r)}` : ''}.</p>
    <div class="stat" style="grid-template-columns:1fr auto"><span style="text-align:left;font-weight:400">Prix demandé</span><b>${eur(r ? r.montant : X.prix(M_, j))}</b>
      <span style="text-align:left;font-weight:400">Salaire demandé chez toi</span><b>${ex.non ? '—' : eur(r && r.sal ? r.sal : ex.sal) + ' / sem.'}</b>
      <span style="text-align:left;font-weight:400">Acclimatation</span><b>environ ${plur(acc, 'semaine')}</b></div>
    ${ex.non ? `<p class="petit" style="margin:8px 0 0;color:var(--mauvais)">${esc(ex.non)}</p>` : ''}
    <button class="btn sec plein" style="margin-top:10px" data-act="xRetirer" data-j="${j.id}">Retirer du vivier</button></div>`;
}

/* ---------- fiche d'un club lointain : la carte Recrutement ---------- */
const bFiche = VUES.clubFiche;
VUES.clubFiche = function(){
  bFiche();
  const M_ = M(), id = U.clubVu; if (!M_.manager.club || !X.estLointain(M_, id)) return;
  const cont = X.contClub(id), R = X.recruteurs(M_).filter(s => s.cont === cont), libres = R.filter(s => !s.mi), sur = R.find(s => s.mi && s.mi.type === 'club' && s.mi.cible === id);
  const V = X.vivier(M_).filter(x => x.j.club === id).map(x => x.j);
  Z.VUE.insertAdjacentHTML('beforeend', `<div class="carte"><h2>Recrutement</h2>
    ${V.length ? `<div class="liste">${V.map(j => Z.ligneMercato(j, detail(M_, j))).join('')}</div>` : `<p class="petit mut" style="margin:0 0 8px">Aucun joueur de ce club dans ton vivier.</p>`}
    ${sur ? `<p class="petit" style="margin:8px 0 0">${esc(sur.p + ' ' + sur.n)} l'observe : encore ${plur(X.reste(M_, sur.mi), 'semaine')}.</p>`
      : libres.length ? `<div class="btns" style="margin-top:8px">${libres.map(s => `<button class="btn sec" data-act="xClubMission" data-k="${s.cle}" data-c="${id}">Envoyer ${esc(s.p + ' ' + s.n)} (6 sem.)</button>`).join('')}</div>`
      : `<p class="petit mut" style="margin:8px 0 0">${R.length ? 'Tes recruteurs de ce continent sont déjà en mission.' : `Aucun recruteur ${cont === 'am' ? 'dans les Amériques' : cont === 'eu' ? 'en Europe' : cont === 'af' ? 'en Afrique' : 'en Asie-Océanie'}.`}</p><button class="btn sec plein" style="margin-top:8px" data-act="xCellule">Cellule à l'étranger</button>`}</div>`);
};
/* ---------- Staff : la cellule en bas de l'écran ---------- */
const bStaff = VUES.staff;
VUES.staff = function(){
  bStaff();
  const M_ = M(), L = X.recruteurs(M_);
  Z.VUE.insertAdjacentHTML('beforeend', `<div class="carte"><h2>Recruteurs à l'étranger <span class="mut petit">${L.length} / ${X.places(M_)}</span></h2><div class="liste">${L.map(s => `<button class="el" data-act="xCellule"><span class="avp">${Z.avatarDe(s, '', moi().id)}</span><span class="note ${classe(s.note)}">${s.note}</span><div class="t"><b>${esc(s.p + ' ' + s.n)}</b><span>${s.cont ? esc(nomC(s.cont)) + ' · ' + Math.round(s.conn || 0) + ' %' : 'sans continent'} · ${eur(s.sal)}/sem.</span></div><span class="mut">›</span></button>`).join('') || `<button class="el" data-act="xCellule"><div class="t"><b>Embaucher un recruteur à l'étranger</b><span>Repérer des joueurs sur les autres continents</span></div><span class="mut">›</span></button>`}</div></div>`);
};

window.QMREU = {onglet, liste, hiboux, blocFiche, badgeCont, vueCellule};
})();
