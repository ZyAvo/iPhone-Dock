// mon-ecran-version: ab6990d2
/* QM27 (v194) — écrans du monde entier (lot 6) : choix du continent dans Classements et Clubs, championnats, coupe et sélections des autres continents,
   fiche d'un club lointain, Coupe du monde, palmarès mondial, offres d'autres continents (Mon profil › Carrière).
   Lit window.QMW (qm27-mondial.js). Chargé en dernier, après qm27-stats.js : enrobe VUES.classements, VUES.clubs, VUES.clubFiche et VUES.trophees. */
(function(){
'use strict';
const Z = window.QMU, W = window.QMW; if (!Z || !W || !W.coupeVue) return;
const {D, U, ACT, VUES, VUE, V, esc, club, nat, blason, flag, flagSeul, etoiles, lab} = Z;
const M = () => Z.M;
const actif = () => W.contDe(M()), vu = () => U.cont && U.cont !== actif() ? U.cont : null;
const nomN = n => (D.NATIONS[n] || {}).nom || n;
const signe = x => (x > 0 ? '+' : '') + x;
const choixCont = () => `<div class="seg mini m-cont" role="tablist" aria-label="Continent">${W.CONTINENTS.map(c => { const on = (vu() || actif()) === c.id; return `<button role="tab" class="${on ? 'on' : ''}" aria-selected="${on}" data-act="cont" data-c="${c.id}">${esc(c.nom)}${c.id === actif() ? ' •' : ''}</button>`; }).join('')}</div>`;
ACT.cont = d => { U.cont = d.c; U.mLigue = null; Z.rendre(); };
ACT.mLigue = d => { U.mLigue = d.l; Z.rendre(); };
ACT.voirCont = d => { U.cont = d.c; U.mLigue = d.l || null; Z.retirerFeuille(); if (U.vue === 'classements') Z.rendre(); else Z.aller('classements'); };

/* ---------- tableaux ---------- */
const tableClubs = (L, q) => `<table class="cl"><thead><tr><th>#</th><th>Club</th><th>J</th><th class="tab-cache">V</th><th class="tab-cache">N</th><th class="tab-cache">D</th><th>Diff</th><th>Pts</th></tr></thead><tbody>
  ${L.map((r, i) => `<tr class="lien${q && i < q && r.j ? ' q' : ''}" data-act="ficheClub" data-c="${r.id}" tabindex="0"><td>${i + 1}</td><td class="club"><div>${blason(r.id, 'p')}<span>${esc(club(r.id).nom)}</span></div></td><td>${r.j}</td><td class="tab-cache">${r.g}</td><td class="tab-cache">${r.n}</td><td class="tab-cache">${r.p}</td><td>${signe(r.pm - r.pe)}</td><td class="pts">${r.pts}</td></tr>`).join('')}</tbody></table>`;
const tableNat = (L, q) => `<table class="cl"><thead><tr><th>#</th><th>Nation</th><th>J</th><th>Diff</th><th>Pts</th></tr></thead><tbody>
  ${L.map((r, i) => `<tr class="${q && i < q && r.j ? 'q' : ''}${M().manager.selection && M().manager.selection.nat === r.id ? ' moi' : ''}"><td>${i + 1}</td><td class="club"><div>${blason(r.id, 'p', 1)}<span>${esc(nomN(r.id))}</span></div></td><td>${r.j}</td><td>${signe(r.pm - r.pe)}</td><td class="pts">${r.pts}</td></tr>`).join('')}</tbody></table>`;
const affiche = (m, sx) => { const n = id => sx ? nomN(id) : club(id).nom, s = m.score || (m.res && m.res.score), v = m.score ? m.vif : m.res && m.res.vif;
  return `<div class="el">${blason(m.dom, 'p', sx)}<div class="t"><b>${esc(n(m.dom))} – ${esc(n(m.ext))}</b><span>${s ? `${s[0]}–${s[1]} · vif d'or : ${esc(n(v ? m.ext : m.dom))}` : 'à jouer'}</span></div>${blason(m.ext, 'p', sx)}</div>`; };
const palmares = (cle, cont, sx) => { const H = M().monde.hist.filter(h => h[cle][cont]).slice().reverse(); if (!H.length) return '';
  return `<div class="carte"><h2>Palmarès</h2><div class="liste">${H.map(h => { const [v, f, a, b] = h[cle][cont], n = id => sx ? nomN(id) : club(id).nom; return `<div class="el">${blason(v, 'p', sx)}<div class="t"><b>${esc(n(v))}</b><span>${lab(h.s)} · finale ${a}–${b} contre ${esc(n(f))}</span></div></div>`; }).join('')}</div></div>`; };

/* ---------- Mondial des clubs : dans l'onglet de la coupe continentale ---------- */
Z.carteMondial = function(){
  const M_ = M(), K = M_.mondial && M_.mondial.saison === M_.saison ? M_.mondial : null, H = (M_.mondialHist || []).slice().reverse();
  const S = M_.calendrier.filter(s => s.comp === 'mc'), L = S.flatMap(s => s.matchs), f = L.filter(m => m.tour === 'mc2'), d = L.filter(m => m.tour === 'mc1');
  if (!S.length && !H.length) return '';
  return `<div class="carte"><h2>${W.MC.nom}${K ? ' ' + lab(K.saison) : ''}</h2><p class="sous" style="margin:0 0 6px">${!K ? `Les vainqueurs des quatre coupes continentales${S.length ? `, les ${Z.fmtDate(S[0].date)} et ${Z.fmtDate(S[1].date)}` : ''}, sur terrain neutre.` : K.vainqueur ? `Champion du monde : ${esc(club(K.vainqueur).nom)}` : f.length ? 'Finale à venir' : 'Demi-finales à venir'}</p>
    ${f.length ? `<h4 class="sous-t">Finale</h4><div class="liste">${f.map(m => affiche(m)).join('')}</div>` : ''}${d.length ? `<h4 class="sous-t">Demi-finales</h4><div class="liste">${d.map(m => affiche(m)).join('')}</div>` : ''}
    ${H.length ? `<h4 class="sous-t">Palmarès</h4><div class="liste">${H.map(h => `<div class="el">${blason(h.v, 'p')}<div class="t"><b>${esc(club(h.v).nom)}</b><span>${lab(h.saison)} · finale ${h.score.join('–')} contre ${esc(club(h.f).nom)}</span></div></div>`).join('')}</div>` : ''}</div>`;
};

/* ---------- niveau d'un continent par rapport à l'Europe ---------- */
const niveauCont = id => { if (id === 'eu') return ''; const M_ = M(), d = W.DEPART[id], x = d + W.essor(M_, id), e = W.DEPART.eu, p = Math.round((x - d) / (e - d) * 100);
  return `<div class="carte m-niv"><div class="ligne" style="justify-content:space-between"><span>Réputation moyenne des clubs</span><b>${W.fr1(x)} <span class="mut petit">· Europe ${W.fr1(e)}</span></b></div>
    <div class="m-jauge" role="img" aria-label="${p} % de l'écart de départ rattrapé"><i style="width:${Math.max(2, p)}%"></i></div><p class="petit mut" style="margin:6px 0 0">${p >= 100 ? 'Le continent a rejoint l\'Europe.' : `${p} % de l'écart de départ rattrapé. Il se réduit quand tu entraînes ici, plus vite avec des titres, le Mondial des clubs et la Coupe du monde.`}</p></div>`; };

/* ---------- Classements d'un autre continent ---------- */
function corpsLigue(l){
  const M_ = M(), j = W.journees(M_), L = W.table(M_, l);
  return `<div class="carte">${tableClubs(L, 4)}</div>
    ${j ? `<div class="carte"><h2>Journée ${j}</h2><div class="liste">${W.journee(M_, l, j).map(m => affiche(m)).join('')}</div></div>` : '<p class="petit mut">Le championnat commence en septembre : les clubs sont rangés par réputation.</p>'}`;
}
function corpsCoupe(c){
  const K = W.coupeVue(M(), c.id);
  const duel = x => `<div class="eu-duel">${[x.a, x.b].map(id => { const s = x.matchs.map(m => m.score[m.dom === id ? 0 : 1]); return `<div class="eu-c">${blason(id, 'p')}<b>${esc(club(id).nom)}</b>${s.map(v => `<span class="eu-s">${v}</span>`).join('')}${s.length > 1 ? `<span class="eu-t">${s[0] + s[1]}</span>` : ''}</div>`; }).join('')}</div>`;
  const noms = {qf:'Quarts de finale', sf:'Demi-finales', f:'Finale'};
  return `<div class="carte"><h2>${esc(K.nom)} ${lab(M().saison)}</h2><p class="sous" style="margin:0">${K.vainqueur ? `Vainqueur : ${esc(club(K.vainqueur).nom)}` : K.tours.length ? noms[K.tours[K.tours.length - 1][0]] : 'Phase de groupes'} · 16 clubs</p></div>${K.vainqueur ? Z.carteMondial() : ''}
    ${K.tours.slice().reverse().map(([e, L]) => `<div class="carte"><h2>${noms[e]}</h2>${L.map(duel).join('')}</div>`).join('')}
    <div class="eu-grille">${Object.entries(K.groupes).map(([k, T]) => `<div class="carte eu-g"><h2>Groupe ${k}</h2>${tableClubs(T, 2)}</div>`).join('')}</div>${palmares('k', c.id)}`;
}
function corpsNations(c){
  const M_ = M(), N = W.nationsVue(M_, c.id), noms = {qf:'Quarts de finale', sf:'Demi-finales', f:'Finale'};
  if (!N) return `<div class="carte"><h2>${esc(c.nations)}</h2><p class="mut" style="margin:0">Elle se joue un été sur deux, en même temps que sur ton continent : la prochaine, l'été ${M_.saison + 2}.</p></div>${palmares('n', c.id, 1)}`;
  return `<div class="carte"><h2>${esc(N.nom)} · été ${M_.saison + 1}</h2><p class="sous" style="margin:0">${N.vainqueur ? `Vainqueur : ${esc(nomN(N.vainqueur))}` : N.commence ? 'En cours' : 'En juin et juillet'} · ${W.NATIONS_DE[c.id].length} sélections</p></div>
    ${N.tours.slice().reverse().map(([e, L]) => `<div class="carte"><h2>${noms[e]}</h2><div class="liste">${L.map(m => affiche(m, 1)).join('')}</div></div>`).join('')}
    <div class="eu-grille">${N.groupes.map(([g, T]) => `<div class="carte eu-g"><h2>Groupe ${g}</h2>${tableNat(T, 2)}</div>`).join('')}</div>${palmares('n', c.id, 1)}`;
}
const onglets = (c, plus) => { const k = U.mLigue && (c.ligues.includes(U.mLigue) || (plus && ['coupe', 'nations'].includes(U.mLigue))) ? U.mLigue : c.ligues[0];
  return [k, `<div class="seg defile" role="tablist">${[...c.ligues.map(l => [l, W.ligue(l).court]), ...(plus ? [['coupe', c.court], ['nations', 'Sélections']] : [])].map(([x, n]) => `<button role="tab" class="${x === k ? 'on' : ''}" aria-selected="${x === k}" data-act="mLigue" data-l="${x}">${esc(n)}</button>`).join('')}</div>`]; };
const centrer = () => { const s = VUE.querySelector('.seg.defile'), on = s && s.querySelector('.on'); if (on) requestAnimationFrame(() => { s.scrollLeft = Math.max(0, on.offsetLeft - (s.clientWidth - on.offsetWidth) / 2); }); };
const bases = {classements:VUES.classements, clubs:VUES.clubs, clubFiche:VUES.clubFiche, trophees:VUES.trophees};
VUES.classements = function(){
  const id = vu(); if (!id){ bases.classements(); const s = VUE.querySelector('.seg'); if (s) s.insertAdjacentHTML('beforebegin', choixCont()); if (actif() !== 'eu') VUE.insertAdjacentHTML('beforeend', niveauCont(actif())); return; }
  const c = W.continent(id), [k, tabs] = onglets(c, true);
  VUE.innerHTML = `<div><h1 class="grand">Classements</h1><p class="sous">${esc(c.nom)} · saison ${lab(M().saison)}</p></div>${choixCont()}${tabs}${k === 'coupe' ? corpsCoupe(c) : k === 'nations' ? corpsNations(c) : corpsLigue(k)}${niveauCont(id)}`;
  centrer();
};

/* ---------- Clubs d'un autre continent ---------- */
VUES.clubs = function(){
  const id = vu(); if (!id){ bases.clubs(); const s = [...VUE.querySelectorAll('.seg')].pop(); if (s) s.insertAdjacentHTML('beforebegin', choixCont()); return; }
  const c = W.continent(id), [k, tabs] = onglets(c), L = W.table(M(), k);
  VUE.innerHTML = `<div><h1 class="grand">Clubs</h1><p class="sous">${esc(c.nom)} · ${esc(W.ligue(k).nom)}</p></div>${choixCont()}${tabs}
    <div class="carte"><div class="liste">${L.map((r, i) => { const x = club(r.id); return `<button class="el" data-act="ficheClub" data-c="${r.id}">${blason(r.id)}<div class="t"><b>${i + 1}. ${esc(x.nom)}</b><span>${flag(x.nat)} ${esc(x.ville)} · ${r.pts} pts</span></div><div class="d">${etoiles(x.rep)}</div></button>`; }).join('')}</div></div>
    <p class="petit mut">Les effectifs détaillés n'existent que sur le continent où tu entraînes. Pour travailler ici, attends une offre (fin mars) : Mon profil › Carrière.</p>`;
  centrer();
};
VUES.clubFiche = function(){
  const id = U.clubVu, c = club(id); if ((M().clubs[id] && !M().clubs[id].etr) || (!c.leger && !c.etr)) return bases.clubFiche();
  const l = W.ligue(c.ligue), T = l ? W.table(M(), c.ligue) : [], pos = T.findIndex(r => r.id === id) + 1, r = T[pos - 1], H = M().monde.hist, t = [];
  for (const h of H){ for (const [lg, x] of Object.entries(h.c)) if (x === id) t.push(`${lab(h.s)} · ${W.ligue(lg) ? W.ligue(lg).nom : lg}`); for (const [k, x] of Object.entries(h.k)) if (x[0] === id) t.push(`${lab(h.s)} · ${W.continent(k).coupe}`); if (h.m && h.m[0] === id) t.push(`${lab(h.s)} · ${W.MC.nom}`); }
  const plat = D.PLATS_LOCAUX && D.PLATS_LOCAUX[id];
  VUE.innerHTML = `<div class="tete-club">${blason(id, 'g')}<div style="min-width:0"><h1 class="grand">${esc(c.nom)}</h1><p class="sous">${flag(c.nat)} ${esc(c.ville)}${l ? ' · ' + esc(l.court) : ''} · ${etoiles(c.rep)}</p></div></div>
    <div class="carte"><div class="ligne" style="justify-content:space-between"><span>Pays</span><b>${flagSeul(c.nat)} ${esc(nomN(c.nat))}</b></div><div class="sep"></div>
      ${pos ? `<div class="ligne" style="justify-content:space-between"><span>Classement</span><b>${r.j ? `${pos}${pos === 1 ? 'er' : 'e'} · ${r.pts} pts` : 'saison à venir'}</b></div><div class="sep"></div>` : ''}
      <div class="ligne" style="justify-content:space-between"><span>Réputation</span><b>${Math.round(c.rep)}</b></div><div class="sep"></div>
      <div class="ligne" style="justify-content:space-between"><span>Stade</span><b>${c.stade.toLocaleString('fr-FR')} places</b></div>
      ${plat ? `<div class="sep"></div><div class="ligne" style="justify-content:space-between;gap:12px"><span>À la buvette</span><b style="text-align:right">${esc(Array.isArray(plat) ? plat[0] : plat)}</b></div>` : ''}</div>
    <div class="carte"><h2>Titres</h2>${t.length ? `<div class="liste">${t.reverse().map(x => `<div class="el"><div class="t"><b>${esc(x)}</b></div></div>`).join('')}</div>` : `<p class="mut" style="margin:0">Aucun depuis ${lab(M().monde.depuis)}.</p>`}</div>
    ${l ? `<button class="btn sec plein" data-act="voirCont" data-c="${l.continent}" data-l="${c.ligue}">Voir le championnat</button>` : ''}`;
};

/* ---------- Coupe du monde (Classements › Sélections › Mondial) ---------- */
Z.vueCdm = function(){
  const M_ = M(), C = M_.cdm && M_.cdm.saison === M_.saison ? M_.cdm : null, K = W.CDM, H = (M_.cdmHist || []).slice().reverse();
  const palm = H.length ? `<div class="carte"><h2>Palmarès</h2><div class="liste">${H.map(h => `<div class="el">${blason(h.v, 'p', 1)}<div class="t"><b>${esc(nomN(h.v))}</b><span>été ${h.saison + 1} · finale ${h.score.join('–')} contre ${esc(nomN(h.f))}</span></div></div>`).join('')}</div></div>` : '';
  let an = M_.saison + (C ? 1 : 0); while (!W.aCdm(an)) an++;
  const regle = `<p class="petit mut">16 sélections tous les quatre ans : ${W.CONTINENTS.map(c => `${K.places[c.id]} pour ${c.id === 'am' ? 'les ' : c.id === 'eu' || c.id === 'af' || c.id === 'ao' ? 'l\'' : ''}${c.nom}`).join(', ')}. Dans chaque continent, les finalistes puis les demi-finalistes de la dernière coupe des nations, puis les sélections les plus fortes. Quatre groupes, les deux premiers en quarts, tous les matchs sur terrain neutre.</p>`;
  if (!C) return `<div class="carte"><h2>${K.nom}</h2><p class="mut" style="margin:0">La prochaine se joue l'été ${an + 1}.</p></div>${palm}${regle}`;
  const S = M_.calendrier.filter(s => s.comp === 'cdm'), tours = ['f', 'sf', 'qf'].map(e => [e, S.find(s => s.etape === e).matchs]).filter(x => x[1].length);
  return `<div class="carte"><h2>${K.nom} · été ${C.saison + 1}</h2><p class="sous" style="margin:0">${C.vainqueur ? `Championne du monde : ${flagSeul(C.vainqueur)} ${esc(nomN(C.vainqueur))}` : tours.length ? K.etapes[tours[0][0]] : 'Phase de groupes'} · 16 sélections</p></div>
    ${tours.map(([e, L]) => `<div class="carte"><h2>${K.etapes[e]}</h2><div class="liste">${L.map(m => affiche(m, 1)).join('')}</div></div>`).join('')}
    <div class="eu-grille">${Object.keys(C.groupes).map(g => `<div class="carte eu-g"><h2>Groupe ${g}</h2>${tableNat(W.tableCdm(M_, g), 2)}</div>`).join('')}</div>${palm}${regle}`;
};

/* ---------- palmarès mondial (Salle des trophées › Palmarès) ---------- */
VUES.trophees = function(){
  bases.trophees(); if (U.troph !== 'palmares' || !M().monde || !M().monde.hist.length) return;
  const ligne = (id, t, sx) => `<div class="el">${blason(id, 'p', sx)}<div class="t"><b>${esc(sx ? nomN(id) : club(id).nom)}</b><span>${esc(t)}</span></div></div>`;
  VUE.insertAdjacentHTML('beforeend', `<div class="carte"><h2>Le monde, saison par saison</h2>${M().monde.hist.slice().reverse().map((h, i) => `<details class="m-sais"${i ? '' : ' open'}><summary><b>${lab(h.s)}</b>${h.w ? ` <span class="badge tit">${flagSeul(h.w[0])} ${esc(nomN(h.w[0]))} championne du monde</span>` : ''}</summary>
    ${h.m ? `<div class="liste">${ligne(h.m[0], 'Mondial des clubs')}</div>` : ''}
    ${W.CONTINENTS.map(c => `<h4 class="sous-t">${esc(c.nom)}</h4><div class="liste">${h.k[c.id] ? ligne(h.k[c.id][0], c.coupe) : ''}${h.n[c.id] ? ligne(h.n[c.id][0], c.nations, 1) : ''}${c.ligues.filter(l => h.c[l]).map(l => ligne(h.c[l], W.ligue(l).nom)).join('')}</div>`).join('')}</details>`).join('')}</div>`);
};

/* ---------- Carrière : offres d'autres continents ---------- */
Z.mondeCarriere = function(){
  const mg = M().manager, s = mg.signe, L = mg.offresMonde || [];
  if (s){ const c = club(s.club), l = W.ligue(c.ligue); return `<div class="carte" style="border-color:var(--or)"><h2>Départ signé</h2><div class="el">${blason(c.id)}<div class="t"><b>${esc(c.nom)}</b><span>${esc(W.continent(s.cont).nom)} · ${esc(l.nom)} · réputation ${Math.round(c.rep)}</span></div></div>
    <p class="petit mut" style="margin:0 0 8px">Tu prends l'équipe au début de la saison ${lab(M().saison + 1)}. Ta réputation, ton palmarès et ton profil te suivent.</p><button class="btn sec plein" data-act="annulerDepart">Annuler le départ</button></div>`; }
  if (!L.length) return '';
  return `<div class="carte" style="border-color:var(--or)"><h2>Offres d'autres continents</h2>${L.map(id => { const c = club(id), l = W.ligue(c.ligue); return `<div class="el">${blason(id)}<div class="t"><b>${esc(c.nom)}</b><span>${flag(c.nat)} ${esc(W.continent(l.continent).nom)} · ${esc(l.nom)} · réputation ${Math.round(c.rep)}</span></div></div>
    <div class="btns" style="margin-bottom:10px"><button class="btn sec" data-act="refuserMonde" data-c="${id}">Refuser</button><button class="btn sec" data-act="ficheClub" data-c="${id}">Voir</button><button class="btn" data-act="accepterMonde" data-c="${id}">Accepter</button></div>`; }).join('')}
    <p class="petit mut" style="margin:0">Valable jusqu'à la fin de la saison. Tu termines la saison ici, puis tu pars.</p></div>`;
};
for (const a of ['accepterMonde', 'refuserMonde']) ACT[a] = d => { const r = W[a](M(), d.c); if (r.msg) Z.toast(r.msg); Z.sauver(); Z.rendre(); };
ACT.annulerDepart = () => { Z.toast(W.annulerDepart(M()).msg); Z.sauver(); Z.rendre(); };

/* ---------- avant chaque affichage : le continent de la partie (ou de la nouvelle carrière) est actif, les choix d'un autre continent sont oubliés ---------- */
Z.avantRendu = function(neuf){
  const M_ = neuf || M(); if (!M_) return;
  W.activer(W.contDe(M_)); if (neuf) return;
  W.assurer(M_);
  for (const k of ['ligue', 'clubsL', 'recLigue']) if (U[k] && !M_.ligues[U[k]] && !['eu', 'sixn'].includes(U[k])) U[k] = null;
};
})();
