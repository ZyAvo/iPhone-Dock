// mon-ecran-version: 4234379e
/* DM27 (v184) — écrans du prototype : parties (3 emplacements, IndexedDB, synchro chiffrée comme QM27), accueil, match (déroulé puis
   résumé), effectif et fiche joueur, tactique (système, consignes, composition, tireurs), compétition (classements, résultats,
   calendrier, palmarès), club (président, finances, jeunes, réglages, sauvegardes). Visuels de QM27 (thème Grimoire), sans scènes. */
(function(){
'use strict';
const D = window.DMD, DM = window.DM, DMM = window.DMM;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const LS = {lire:(k, d) => { try{ const v = JSON.parse(localStorage.getItem(k)); return v ?? d; }catch{ return d; } },
            ecrire:(k, v) => { try{ v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; }catch{ return false; } }};
const NB_EMP = 3, K_EMP = 'dm27:emplacements', K_REG = 'dm27:reglages', K_DERNIER = 'dm27:dernier';

/* ---------- stockage des parties (base IndexedDB « dm27 », sinon localStorage) ---------- */
const Base = (() => {
  let db = null;
  const ouvrir = () => new Promise((ok, ko) => { if (db) return ok(db); if (!('indexedDB' in window)) return ko(new Error('pas d\'IndexedDB'));
    const rq = indexedDB.open('dm27', 1); rq.onupgradeneeded = () => rq.result.createObjectStore('parties'); rq.onsuccess = () => { db = rq.result; ok(db); }; rq.onerror = () => ko(rq.error); });
  const op = (mode, f) => ouvrir().then(b => new Promise((ok, ko) => { const t = b.transaction('parties', mode), s = t.objectStore('parties'), rq = f(s); t.oncomplete = () => ok(rq && rq.result); t.onerror = () => ko(t.error); }));
  return {lire:k => op('readonly', s => s.get(k)).catch(() => localStorage.getItem('dm27:partie:' + k)),
    ecrire:(k, v) => op('readwrite', s => s.put(v, k)).catch(() => { localStorage.setItem('dm27:partie:' + k, v); }),
    effacer:k => op('readwrite', s => s.delete(k)).catch(() => {}).then(() => { try{ localStorage.removeItem('dm27:partie:' + k); }catch{} })};
})();

/* ---------- état ---------- */
let M = null, EMP = null, X = null;
const U = {vue:'accueil', poule:null, j:null, nom:'', empNeuf:null, monde:null, live:null, onglet:'classement'};
const REG = Object.assign({vitesse:1, autoSync:false}, LS.lire(K_REG, {}));
const regler = () => LS.ecrire(K_REG, REG);
const emplacements = () => LS.lire(K_EMP, {});
const lab = s => `${s}-${String(s + 1).slice(2)}`;
const fmtDate = t => t ? new Date(t).toLocaleDateString('fr-FR', {weekday:'short', day:'numeric', month:'short', timeZone:'UTC'}) : '';
const eur = v => Math.round(v).toLocaleString('fr-FR') + ' €';
const moiE = () => M && M.manager ? M.equipes[M.manager.equipe] : null;
const club = id => M.clubs[id];
const nomEq = id => M.equipes[id] ? DM.nomEquipe(M, M.equipes[id]) : '?';
const divNom = id => (D.DIVISIONS.find(d => d.id === id) || {nom:id}).nom;
const pouleLib = cle => { const [d, p] = cle.split('-'); return divNom(d) + (p === 'U' ? '' : ' · poule ' + p); };
const ligneDe = poste => D.POSTES[poste] ? D.POSTES[poste].ligne : 'M';
const nomJ = j => j ? `${j.p} ${j.n}` : '?';
const court = j => j ? `${j.p[0]}. ${j.n}` : '?';

function toast(t){ const el = document.createElement('div'); el.className = 'toast-qm'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 2400); }
function feuille(html){ fermerFeuille(); const f = document.createElement('div'); f.className = 'fond'; f.innerHTML = `<div class="feuille" role="dialog">${html}</div>`;
  f.addEventListener('click', e => { if (e.target === f) fermerFeuille(); }); document.body.appendChild(f); }
function fermerFeuille(){ document.querySelectorAll('.fond').forEach(f => f.remove()); }
/* blason : le logo du club (image de la FFF) s'il est connu et chargé, sinon le blason dessiné à ses couleurs avec son sigle */
const blasonDe = (W, cid, cls = '') => { const c = W.clubs[cid] || {couleurs:['#555', '#ccc'], sigle:'?'}, n = D.LOGOS[cid];
  const img = n ? `<img src="${D.LOGO_URL.replace('{n}', n)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.classList.remove('logo');this.remove()">` : '';
  return `<span class="blason ${cls}${n ? ' logo' : ''}" style="--c1:${c.couleurs[0]};--c2:${c.couleurs[1]}"><b>${esc(c.sigle)}</b>${img}</span>`; };
const blason = (cid, cls) => blasonDe(M, cid, cls);
const blasonEq = (id, cls) => blason(M.equipes[id] ? M.equipes[id].club : null, cls);
const classeNote = n => n >= 14 ? 'n4' : n >= 10 ? 'n3' : n >= 7 ? 'n2' : 'n1';
const classeAttr = v => v >= 15 ? 'a4' : v >= 10 ? 'a3' : v >= 6 ? 'a2' : 'a1';
const formeHTML = L => `<span class="forme">${(L || []).map(f => `<i class="${f}">${f}</i>`).join('')}</span>`;
const etoiles = n => { const e = Math.max(0.5, Math.min(5, n / 4)); return '★'.repeat(Math.floor(e)) + (e % 1 >= 0.5 ? '☆' : ''); };

/* ---------- sauvegarde ---------- */
let tNuage = null;
function sauver(){
  if (!M || !EMP) return Promise.resolve();
  const L = emplacements(), e = moiE(), S = DM.semaine(M);
  L[EMP] = {...(L[EMP] && L[EMP].sync ? {sync:L[EMP].sync} : {}), nomClub:e ? nomEq(e.id) : 'Sans club', manager:M.manager ? M.manager.nom : '', saison:lab(M.saison), date:S ? S.date : null, maj:Date.now()};
  LS.ecrire(K_EMP, L); LS.ecrire(K_DERNIER, EMP);
  const p = Base.ecrire('p' + EMP, DM.serialiser(M)).catch(() => toast('Sauvegarde impossible : mémoire pleine ?'));
  if (REG.autoSync && window.Synchro && Synchro.actif()){ clearTimeout(tNuage); const n = EMP; tNuage = setTimeout(() => envoyerNuage(n, true).catch(() => {}), 4000); }
  return p;
}
async function chargerEmp(n){ const txt = await Base.lire('p' + n); if (!txt) throw new Error('Emplacement vide'); M = DM.charger(txt); EMP = n; X = null; U.vue = 'accueil'; U.poule = null; LS.ecrire(K_DERNIER, n); }
addEventListener('visibilitychange', () => { if (document.hidden && M && !U.live) sauver(); });
addEventListener('pagehide', () => { if (M && !U.live) sauver(); });

/* ---------- synchro entre appareils (synchro.js : un fichier chiffré par emplacement, « dm27-p1 »…) ---------- */
const NUAGE = {infos:null, charge:false, err:''};
const msgSync = e => (window.Synchro && Synchro.MSG && Synchro.MSG[e && e.message]) || 'erreur (' + ((e && e.message) || '?') + ')';
async function envoyerNuage(n, auto){
  const txt = (M && n === EMP) ? DM.serialiser(M) : await Base.lire('p' + n); if (!txt) throw new Error('vide');
  const L = emplacements(), e = L[n] || {}, dist = await Synchro.fichierInfo('dm27-p' + n);
  if (dist && dist.par !== Synchro.appareil() && (!e.sync || dist.maj > e.sync.maj)){ if (auto) return {ok:false};
    if (!confirm(`La partie en ligne (${dist.info.club || '?'}, ${new Date(dist.maj).toLocaleString('fr-FR')}) est plus récente. L'écraser ?`)) return {ok:false}; }
  const r = await Synchro.fichierEcrire('dm27-p' + n, txt, {club:e.nomClub || '', manager:e.manager || '', saison:e.saison || '', date:e.date || null});
  const L2 = emplacements(); if (L2[n]){ L2[n].sync = {maj:r.maj}; LS.ecrire(K_EMP, L2); } if (!auto) toast('Partie envoyée'); return {ok:true};
}
async function recupererNuage(n){
  const d = await Synchro.fichierLire('dm27-p' + n); if (!d) throw new Error('vide');
  const W = DM.charger(d.texte); await Base.ecrire('p' + n, d.texte);
  const L = emplacements(), e = W.manager ? W.equipes[W.manager.equipe] : null;
  L[n] = {nomClub:e ? DM.nomEquipe(W, e) : 'Sans club', manager:W.manager ? W.manager.nom : '', saison:lab(W.saison), date:null, maj:Date.now(), sync:{maj:d.maj}};
  LS.ecrire(K_EMP, L); M = W; EMP = n; X = null; U.vue = 'accueil'; toast(`Partie récupérée dans l'emplacement ${n}`);
}
async function rendreNuage(){
  const z = $('#nuage'); if (!z) return;
  if (!window.Synchro){ z.innerHTML = '<p class="mut">Synchronisation indisponible.</p>'; return; }
  if (!Synchro.actif()){
    z.innerHTML = `<p class="mut" style="margin:0 0 8px">Pour envoyer et récupérer tes parties entre tes appareils, active une fois la synchronisation chiffrée (phrase secrète et clé GitHub de KiosK, puis ton code). Seules les parties s'échangent.</p>
      <div class="sync-act"><input class="champ" id="actPhrase" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Phrase secrète" aria-label="Phrase secrète">
      <input class="champ" id="actJeton" type="password" autocomplete="off" placeholder="Clé GitHub" aria-label="Clé GitHub">
      <div class="ligne"><input class="champ" id="actCode" type="password" inputmode="numeric" autocomplete="new-password" placeholder="Ton code" aria-label="Ton code" style="flex:1"><button class="btn" data-act="activerSync">Activer</button></div></div>
      ${NUAGE.err ? `<p class="petit" style="color:var(--mauvais)">${esc(NUAGE.err)}</p>` : ''}`; return; }
  if (!(await Synchro.pret())){ z.innerHTML = `<p class="mut" style="margin:0 0 8px">Entre ton code pour déverrouiller la synchronisation.</p><div class="ligne"><input class="champ" id="codeSync" type="password" inputmode="numeric" placeholder="Code" style="flex:1"><button class="btn" data-act="ouvrirSync">Ouvrir</button></div>`; return; }
  const L = emplacements(), I = NUAGE.infos;
  z.innerHTML = `<div class="liste">${[1, 2, 3].map(n => { const e = L[n], d = I && I[n];
      return `<div class="el"><div class="t"><b>Emplacement ${n}${n === EMP ? ' (en cours)' : ''}</b><span>Ici : ${e ? esc(e.nomClub) + ' · ' + esc(e.saison) : 'vide'} · en ligne : ${I ? (d ? esc(d.info.club || '?') + ' · ' + esc(d.info.saison || '') : 'rien') : '…'}</span></div></div>
        <div class="btns" style="margin-bottom:8px">${e ? `<button class="btn sec" data-act="envoyerNuage" data-n="${n}">Envoyer</button>` : ''}${d ? `<button class="btn sec" data-act="recupererNuage" data-n="${n}">Récupérer</button>` : ''}</div>`; }).join('')}</div>
    ${NUAGE.err ? `<p class="petit" style="color:var(--mauvais)">${esc(NUAGE.err)}</p>` : ''}
    <label class="el"><div class="t"><b>Envoyer automatiquement</b><span>Après chaque semaine jouée</span></div><input type="checkbox" data-chg="autoSync" ${REG.autoSync ? 'checked' : ''} style="width:22px;height:22px"></label>`;
  if (!I && !NUAGE.charge){ NUAGE.charge = true; (async () => { const R = {}; for (const n of [1, 2, 3]) R[n] = await Synchro.fichierInfo('dm27-p' + n); return R; })()
    .then(R => { NUAGE.infos = R; rendreNuage(); }).catch(e => { NUAGE.err = msgSync(e); NUAGE.infos = {}; rendreNuage(); }).finally(() => { NUAGE.charge = false; }); }
}

/* ---------- navigation ---------- */
const ICO = {
  accueil:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  effectif:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/>',
  tactique:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16M3 12h18"/><circle cx="12" cy="12" r="2.5"/>',
  competition:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
  club:'<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/>',
};
const VUES = [['accueil', 'Accueil'], ['effectif', 'Effectif'], ['tactique', 'Tactique'], ['competition', 'Compétition'], ['club', 'Club']];
function nav(){
  const n = $('#nav'); if (!M || !M.manager || U.live){ n.hidden = true; document.body.classList.add('sans-nav'); return; }
  n.hidden = false; document.body.classList.remove('sans-nav');
  n.querySelector('.in').innerHTML = VUES.map(([v, t]) => `<button data-act="vue" data-v="${v}" class="${U.vue === v ? 'on' : ''}"><svg viewBox="0 0 24 24">${ICO[v]}</svg>${t}</button>`).join('');
}
function entete(){
  const e = moiE(), t = $('#titre');
  t.innerHTML = M && e ? `<b><span class="marque-dm">DM27</span> · ${esc(nomEq(e.id))}</b><span>${divNom(e.div)} · saison ${lab(M.saison)}</span>` : `<b><span class="marque-dm">DM27</span></b><span>District Manager 27</span>`;
  $('#hdRetour').hidden = !(M && (U.vue === 'joueur'));
}
function rendre(){
  entete(); nav();
  const v = $('#vue');
  if (!M) v.innerHTML = vueDemarrage();
  else if (!M.manager) v.innerHTML = vueChoixClub();
  else if (U.live) v.innerHTML = vueMatch();
  else v.innerHTML = ({accueil:vueAccueil, effectif:vueEffectif, tactique:vueTactique, competition:vueCompetition, club:vueClub}[U.vue] || vueAccueil)();
  if (M && U.vue === 'club') rendreNuage();
  if (!M) rendreNuage();
}

/* ---------- démarrage ---------- */
function vueDemarrage(){
  const L = emplacements();
  return `<div class="logo-qm"><img src="icones/dm27-180.png" alt="" width="64" height="64" style="border-radius:16px"><h1>District Manager 27<small>FOOT AMATEUR · DISTRICT DU TARN</small></h1></div>
  <p class="sous">Prends n'importe quelle équipe du Tarn, de la D4 à la Régional 3 (le sommet du jeu), et emmène-la le plus haut possible. Clubs et poules réels de la saison 2026-2027 ; joueurs, dirigeants et arbitres inventés.</p>
  <div class="carte"><h2>Parties</h2><div class="liste">${[1, 2, 3].map(n => { const e = L[n];
    return `<div class="el emp"><span class="num">${n}</span><div class="t"><b>${e ? esc(e.nomClub) : 'Emplacement libre'}</b><span>${e ? `${esc(e.manager)} · saison ${esc(e.saison)}${e.date ? ' · ' + fmtDate(e.date) : ''}` : 'Nouvelle partie'}</span></div>
      ${e ? `<button class="btn" data-act="charger" data-n="${n}">Reprendre</button><button class="fermer" data-act="effacerEmp" data-n="${n}" aria-label="Effacer">✕</button>` : `<button class="btn sec" data-act="nouvelle" data-n="${n}">Créer</button>`}</div>`; }).join('')}</div>
    <div class="btns" style="margin-top:10px"><button class="btn sec" data-act="importer">Importer une partie</button></div></div>
  <div class="carte"><h2>Entre appareils</h2><div id="nuage"><p class="mut">…</p></div></div>
  <p class="petit mut">Prototype v184 : une saison se joue entièrement (moteur de match détaillé pour ton équipe). Viendront ensuite l'équipe B et le brûlage, les licences et les mutés, les coupes, l'économie complète, le direct en 2D et le recrutement.</p>`;
}
function vueChoixClub(){
  const W = U.monde || M, div = U.divChoix || 'D4', DV = D.DIVISIONS.find(d => d.id === div);
  const ids = DM.clubsDeDepart(W, div).sort((a, b) => W.equipes[a].poule.localeCompare(W.equipes[b].poule) || DM.nomEquipe(W, W.equipes[a]).localeCompare(DM.nomEquipe(W, W.equipes[b])));
  let poule = null;
  return `<div class="carte"><h2>Ton nom</h2><input class="champ" id="nomMgr" value="${esc(U.nom)}" placeholder="Nom de l'entraîneur" maxlength="30" autocomplete="off"></div>
  <div class="carte"><h2>Choisis ton équipe</h2><p class="mut petit" style="margin:0 0 8px">N'importe quelle équipe, de la D4 à la R3 (le sommet du jeu), équipes réserves comprises. Tu es entraîneur et dirigeant : le président peut te remercier si les résultats ne suivent pas.</p>
  <div class="seg" style="margin-bottom:10px">${D.DIVISIONS.map(d => `<button class="${d.id === div ? 'on' : ''}" data-act="divChoix" data-d="${d.id}">${d.court}</button>`).join('')}</div>
  <div class="liste">${ids.map(id => { const e = W.equipes[id], c = W.clubs[e.club], n = DMM.niveauEquipe(W, DM.equipeMatch(W, id));
    const tete = e.poule !== poule && DV.poules.length > 1 ? `<p class="petit mut" style="margin:10px 2px 2px;font-weight:650">Poule ${e.poule}</p>` : ''; poule = e.poule;
    return `${tete}<button class="el" data-act="prendreClub" data-e="${id}">${blasonDe(W, e.club)}<div class="t"><b>${esc(DM.nomEquipe(W, e))}</b><span>${DV.court}${e.poule === 'U' ? '' : ' · poule ' + e.poule}${e.num > 1 ? ` · équipe ${e.num}` : ''}${c.ext ? ' · ' + esc(c.ext) : ''}</span></div><div class="d"><span class="etoiles">${etoiles((n - DV.niveau + 2.5) * 4)}</span></div></button>`; }).join('')}</div></div>`;
}
/* ---------- accueil ---------- */
function vueAccueil(){
  const e = moiE(), mgr = M.manager, S = DM.semaine(M), m = DM.matchDuJoueur(M);
  if (mgr.limoge) return `<div class="carte"><h2>Limogé</h2><p class="msg">${esc(mgr.raison || '')}</p><p class="mut">Ces clubs cherchent un entraîneur :</p>
    <div class="liste">${DM.clubsLibres(M).map(id => `<button class="el" data-act="reprendre" data-e="${id}">${blasonEq(id)}<div class="t"><b>${esc(nomEq(id))}</b><span>${divNom(M.equipes[id].div)}${M.equipes[id].poule === 'U' ? '' : ' · poule ' + M.equipes[id].poule}</span></div></button>`).join('')}</div></div>`;
  const cle = DM.pouleDe(M, e.id), rg = DM.rangDe(M, e.id), L = M.tables[cle][e.id];
  let prochain = '';
  if (m){ const dom = m.dom === e.id, adv = dom ? m.ext : m.dom, ra = DM.rangDe(M, adv);
    const n0 = DMM.niveauEquipe(M, DM.equipeMatch(M, e.id)), n1 = DMM.niveauEquipe(M, DM.equipeMatch(M, adv));
    const absents = e.effectif.filter(id => !DM.dispo(M, id)).length;
    prochain = `<div class="carte"><h2>Prochain match <span class="mut">${fmtDate(S.date)} · ${m.journee}e journée</span></h2>
      <div class="score"><div class="eq">${blasonEq(m.dom, 'g')}<span>${esc(nomEq(m.dom))}</span><span class="mut petit">${M.tables[cle][m.dom].j ? DM.rangDe(M, m.dom) + 'e ' : ''}${formeHTML(M.equipes[m.dom].forme)}</span></div><div class="res">–</div>
      <div class="eq">${blasonEq(m.ext, 'g')}<span>${esc(nomEq(m.ext))}</span><span class="mut petit">${M.tables[cle][m.ext].j ? DM.rangDe(M, m.ext) + 'e ' : ''}${formeHTML(M.equipes[m.ext].forme)}</span></div></div>
      <p class="petit mut" style="text-align:center;margin:4px 0 10px">${dom ? 'À domicile' : 'À l\'extérieur'} · niveau ${n0.toFixed(1)} contre ${n1.toFixed(1)}${absents ? ` · ${absents} absent${absents > 1 ? 's' : ''}` : ''}</p>
      <div class="btns"><button class="btn sec" data-act="vue" data-v="tactique">Préparer</button><button class="btn" data-act="jouer">Jouer le match</button></div></div>`;
  } else if (S) prochain = `<div class="carte"><h2>Semaine du ${fmtDate(S.date)}</h2><p class="mut">Pas de match pour ton équipe cette semaine.</p><button class="btn plein" data-act="continuer">Semaine suivante</button></div>`;
  const conf = mgr.confiance, dern = dernierMatch();
  const msgs = M.boite.slice(0, 5);
  return `<div class="cols"><div>${prochain}
    ${dern ? `<div class="carte"><h2>Dernier résultat</h2>${ligneResultat(dern)}</div>` : ''}
    <div class="carte"><h2>Classement <button data-act="vue" data-v="competition">Voir</button></h2><div class="ligne"><b style="font-size:1.6rem">${L.j ? rg + (rg === 1 ? 'er' : 'e') : '–'}</b><span class="mut">sur ${M.poules[cle].length} · ${L.pts} pts · ${L.j} joués · ${L.bp}-${L.bc}</span></div></div></div>
    <div><div class="carte"><h2>Président</h2><p style="margin:0 0 6px">Objectif : <b>${esc(DM.libObjectif(mgr.objectif))}</b></p><div class="jauge"><i style="width:${conf}%;background:${conf < 25 ? 'var(--mauvais)' : conf < 50 ? 'var(--moyen)' : 'var(--bon)'}"></i></div><p class="petit mut" style="margin:6px 0 0">Confiance ${conf} %${conf < 25 ? ' : ta place est menacée' : ''}</p></div>
    <div class="carte"><h2>Messages</h2>${msgs.length ? `<div class="liste">${msgs.map(x => `<button class="el" data-act="lireMsg" data-id="${x.id}"><div class="t"><b style="${x.lu ? 'font-weight:500' : ''}">${esc(x.titre)}</b><span>${esc((x.corps || '').split('\n')[0])}</span></div></button>`).join('')}</div>` : '<p class="vide">Aucun message</p>'}</div></div></div>`;
}
function dernierMatch(){ const id = M.manager.equipe; for (let s = M.semaine - 1; s >= 0; s--){ const m = (M.calendrier[s] || {matchs:[]}).matchs.find(x => (x.dom === id || x.ext === id) && x.res); if (m) return m; } return null; }
function ligneResultat(m){ return `<div class="el" data-act="voirMatch" data-id="${m.id}" style="cursor:pointer">${blasonEq(m.dom, 'p')}<div class="t"><b>${esc(nomEq(m.dom))} ${m.res.score[0]} – ${m.res.score[1]} ${esc(nomEq(m.ext))}</b><span>${m.journee}e journée${m.res.forfait != null ? ' · forfait' : ''}</span></div>${blasonEq(m.ext, 'p')}</div>`; }

/* ---------- match : déroulé (le moteur a déjà joué le match, l'écran le raconte minute par minute) ---------- */
function jouerMatch(){
  const m = DM.matchDuJoueur(M); if (!m) return;
  X = DM.preparerMatch(M, m); DMM.jouer(X);
  U.live = {m, min:0, fini:false, t0:Date.now()}; window.scrollTo(0, 0); rendre(); boucle();
}
function boucle(){
  if (!U.live || U.live.fini) return;
  const L = U.live; L.min += 1; if (L.min >= 90 + (X.add2 || 0)){ L.min = 90 + (X.add2 || 0); L.fini = true; }
  majLive(); if (!L.fini) setTimeout(boucle, Math.max(60, 330 / REG.vitesse)); else rendre();
}
const minuteEv = e => e.min + (e.mi2 ? 0 : 0);
function evVisibles(){ const L = U.live; return X.ev.filter(e => (e.but || e.carton || e.type === 'changement' || e.type === 'blessure' || e.type === 'pen_rate' || e.type === 'mi') && (L.fini || e.min <= L.min)); }
function vueMatch(){
  const L = U.live, m = L.m, R = L.fini ? DMM.resume(X) : null, sc = scoreA(L.min);
  return `<div class="carte"><div class="horloge" id="horloge">${L.fini ? 'Terminé' : L.min + '\''}</div>
    <div class="score"><div class="eq">${blasonEq(m.dom, 'g')}<span>${esc(nomEq(m.dom))}</span></div><div class="res" id="scoreLive">${sc[0]} – ${sc[1]}</div><div class="eq">${blasonEq(m.ext, 'g')}<span>${esc(nomEq(m.ext))}</span></div></div>
    ${L.fini ? '' : `<div class="btns"><button class="btn sec" data-act="vitesse">Vitesse ×${REG.vitesse}</button><button class="btn sec" data-act="finMatch">Passer à la fin</button></div>`}</div>
    <div class="carte"><h2>Le match</h2><div id="evs">${evsHTML()}</div></div>
    ${L.fini ? statsHTML(R, m) + notesHTML(R, m) + `<button class="btn plein" data-act="apresMatch">Continuer</button>` : ''}`;
}
function scoreA(min){ const s = [0, 0]; for (const e of X.ev) if (e.but && (U.live.fini || e.min <= min)) s[e.k]++; return U.live.fini ? X.score.slice() : s; }
function evsHTML(){
  const E = evVisibles().slice().reverse(); if (!E.length) return '<p class="vide">Coup d\'envoi…</p>';
  const ic = e => e.but ? '⚽' : e.carton === 'j' ? '🟨' : e.carton ? '🟥' : e.type === 'changement' ? '⇄' : e.type === 'blessure' ? '✚' : e.type === 'pen_rate' ? '✕' : '·';
  return E.map(e => { if (e.type === 'mi') return `<div class="ev"><span class="m"></span><span class="mut">Mi-temps</span></div>`;
    const plus = e.but && e.pd ? ` <span class="mut">(passe de ${esc(court(M.joueurs[e.pd]))})</span>` : '';
    return `<div class="ev${e.but ? ' but' : ''}${e.k === 1 ? ' d' : ''}"><span class="m">${e.min}'</span><span class="ic">${ic(e)}</span><span>${esc(e.txt)}${plus}</span></div>`; }).join('');
}
function majLive(){ const h = $('#horloge'), s = $('#scoreLive'), e = $('#evs'); if (!h){ rendre(); return; } h.textContent = U.live.fini ? 'Terminé' : U.live.min + '\''; const sc = scoreA(U.live.min); s.textContent = `${sc[0]} – ${sc[1]}`; e.innerHTML = evsHTML(); }
function statsHTML(R, m){
  if (!R || !R.stats) return '';
  const S = R.stats, l = (t, a, b) => `<span class="g">${a}</span><span class="c">${t}</span><span class="dr">${b}</span>`;
  return `<div class="carte"><h2>Statistiques</h2><div class="st">${l('Possession', R.poss + ' %', (100 - R.poss) + ' %')}${l('Tirs', S[0].tirs, S[1].tirs)}${l('Cadrés', S[0].cadres, S[1].cadres)}${l('Buts attendus (xG)', S[0].xg.toFixed(1), S[1].xg.toFixed(1))}
    ${l('Passes réussies', Math.round(100 * S[0].passesOk / (S[0].passes || 1)) + ' %', Math.round(100 * S[1].passesOk / (S[1].passes || 1)) + ' %')}${l('Corners', S[0].corners, S[1].corners)}${l('Fautes', S[0].fautes, S[1].fautes)}${l('Hors-jeu', S[0].hj, S[1].hj)}${l('Cartons', S[0].jaunes + (S[0].rouges ? ' + ' + S[0].rouges + ' r.' : ''), S[1].jaunes + (S[1].rouges ? ' + ' + S[1].rouges + ' r.' : ''))}</div></div>`;
}
function notesHTML(R, m){
  const col = k => Object.entries(R.perf).filter(([, p]) => p.k === k).sort((a, b) => b[1].tit - a[1].tit || b[1].note - a[1].note).map(([id, p]) => { const j = M.joueurs[id];
    return `<div class="el" style="min-height:40px"><div class="t"><b>${esc(court(j))}${p.b ? ' ⚽'.repeat(p.b) : ''}${R.cartons[id] ? (R.cartons[id] === 'j' ? ' 🟨' : ' 🟥') : ''}</b><span>${p.tit ? '' : 'entré · '}${p.min}'</span></div><span class="note ${p.note >= 7.5 ? 'n4' : p.note >= 6.5 ? 'n3' : p.note >= 5.5 ? 'n2' : 'n1'}">${p.note.toFixed(1)}</span></div>`; }).join('');
  return `<div class="carte"><h2>Notes</h2><div class="cols"><div><b class="petit">${esc(nomEq(m.dom))}</b><div class="liste">${col(0)}</div></div><div><b class="petit">${esc(nomEq(m.ext))}</b><div class="liste">${col(1)}</div></div></div></div>`;
}
function voirMatch(id){
  let m = null; for (const W of M.calendrier) for (const x of W.matchs) if (x.id === id) m = x; if (!m || !m.res) return;
  const R = m.res, ev = (R.ev || []).filter(e => e.but || e.carton);
  feuille(`<div class="tete"><div class="t"><h3>${esc(nomEq(m.dom))} ${R.score[0]} – ${R.score[1]} ${esc(nomEq(m.ext))}</h3><span class="mut petit">${pouleLib(m.poule)} · ${m.journee}e journée</span></div><button class="fermer" data-act="fermer">✕</button></div>
    ${ev.length ? ev.map(e => `<div class="ev${e.k === 1 ? ' d' : ''}"><span class="m">${e.min}'</span><span class="ic">${e.but ? '⚽' : e.carton === 'j' ? '🟨' : '🟥'}</span><span>${esc(nomJ(M.joueurs[e.j]))}</span></div>`).join('') : '<p class="vide">Aucun but</p>'}
    ${R.stats ? statsHTML(R, m) : ''}`);
}

/* ---------- effectif et fiche joueur ---------- */
const ORDRE_P = Object.keys(D.POSTES);
function vueEffectif(){
  const e = moiE(), F = D.FORMATIONS[e.form], tit = new Set(e.tit), banc = new Set(e.banc);
  const L = e.effectif.map(id => M.joueurs[id]).filter(Boolean).sort((a, b) => ORDRE_P.indexOf(a.poste) - ORDRE_P.indexOf(b.poste) || DM.note(b) - DM.note(a));
  return `<div class="carte"><h2>Effectif <span class="mut">${L.length} joueurs</span></h2><div class="liste">${L.map(j => {
    const st = j.bless ? `<span class="etat bl" title="${esc(j.bless.nom)}">✚ ${Math.ceil(j.bless.jours / 7)} sem.</span>` : j.susp ? `<span class="etat su">S ${j.susp.n}</span>` : j.jeune ? '<span class="etat je">J</span>' : '';
    const n = DM.note(j), role = tit.has(j.id) ? 'Titulaire' : banc.has(j.id) ? 'Remplaçant' : '';
    return `<button class="el" data-act="joueur" data-j="${j.id}"><span class="num">${j.num}</span><span class="poste ${ligneDe(j.poste)}">${j.poste}</span><div class="t"><b>${esc(nomJ(j))}</b><span>${j.age} ans · ${esc(j.metier)}${role ? ' · ' + role : ''}</span></div>${st}<div class="barre fat" title="Énergie"><i style="width:${j.energie}%"></i></div><span class="note ${classeNote(n)}">${n.toFixed(1)}</span></button>`; }).join('')}</div></div>
    <p class="petit mut">Note sur 20 au poste habituel. Barre : énergie (elle remonte pendant la semaine).</p>`;
}
function ficheJoueur(id){
  const j = M.joueurs[id]; if (!j) return;
  const groupes = ['Technique', 'Mental', 'Physique', 'Gardien'].filter(g => g !== 'Gardien' || j.poste === 'G');
  const P = D.POIDS[j.poste] || {}, cles = new Set(Object.keys(P).filter(k => P[k] >= 3));
  const postes = ORDRE_P.map(p => [p, DMM.niveauA(j, p)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const s = j.s, moyN = s.j ? (s.notes / s.j).toFixed(2) : '–';
  const e = moiE(), estJeune = !!j.jeune, dansGroupe = e.effectif.includes(id);
  feuille(`<div class="tete"><span class="num" style="font-size:1rem">${j.num || ''}</span><div class="t"><h3>${esc(nomJ(j))}</h3><span class="mut petit">${D.POSTES[j.poste].nom} · ${j.age} ans · ${esc(j.metier)}</span></div><button class="fermer" data-act="fermer">✕</button></div>
    <div class="ligne" style="flex-wrap:wrap;gap:6px;margin-bottom:10px">${postes.map(([p, v]) => `<span class="chip">${p} ${v.toFixed(1)}</span>`).join('')}<span class="chip">Potentiel <span class="etoiles">${etoiles(j.cache.pot)}</span></span><span class="chip">Énergie ${Math.round(j.energie)} %</span></div>
    ${j.bless ? `<p style="color:var(--mauvais);margin:0 0 8px">✚ ${esc(j.bless.nom)} : encore ${j.bless.jours} jours</p>` : ''}${j.susp ? `<p style="color:var(--moyen);margin:0 0 8px">Suspendu ${j.susp.n} match${j.susp.n > 1 ? 's' : ''} (${esc(j.susp.r)})</p>` : ''}
    ${groupes.map(g => `<h4 style="margin:10px 0 4px">${g}</h4><div class="attrs">${D.ATTRS.filter(a => a[2] === g).map(([k, nom]) => { const v = j.a[D.ATTRS.findIndex(a => a[0] === k)]; return `<div class="attr ${cles.has(k) ? 'c' : ''}"><span>${nom}</span><b class="${classeAttr(v)}">${v}</b></div>`; }).join('')}</div>`).join('')}
    <h4 style="margin:12px 0 4px">Saison</h4><p class="mut" style="margin:0">${s.j} match${s.j > 1 ? 's' : ''} (${s.tit} titulaire) · ${s.b} but${s.b > 1 ? 's' : ''} · ${s.pd} passe${s.pd > 1 ? 's' : ''} déc. · ${s.min} min · note moyenne ${moyN} · ${s.cj} jaune${s.cj > 1 ? 's' : ''}${s.cr ? ` · ${s.cr} rouge` : ''}</p>
    ${estJeune ? `<div class="btns" style="margin-top:12px">${dansGroupe ? '' : `<button class="btn sec" data-act="convoquer" data-j="${id}">Convoquer pour le prochain match</button>`}<button class="btn" data-act="integrer" data-j="${id}">Intégrer aux seniors</button></div>` : ''}`);
}

/* ---------- tactique ---------- */
function vueTactique(){
  const e = moiE(), F = D.FORMATIONS[e.form], NA = DMM.niveauA;
  DM.verifierCompo(M, e.id);
  const dispo = e.effectif.filter(id => DM.dispo(M, id)).map(id => M.joueurs[id]);
  const opts = (poste, sel, vide) => (vide ? `<option value="">—</option>` : '') + dispo.slice().sort((a, b) => NA(b, poste) - NA(a, poste)).map(j => `<option value="${j.id}" ${j.id === sel ? 'selected' : ''}>${esc(court(j))} · ${j.poste} · ${NA(j, poste).toFixed(1)}</option>`).join('');
  const niv = DMM.niveauEquipe(M, DM.equipeMatch(M, e.id));
  return `<div class="carte"><h2>Système <span class="mut">niveau ${niv.toFixed(1)}</span></h2><div class="seg defile">${Object.keys(D.FORMATIONS).map(f => `<button class="${f === e.form ? 'on' : ''}" data-act="formation" data-f="${f}">${f}</button>`).join('')}</div></div>
  <div class="cols"><div><div class="carte"><h2>Composition <button data-act="compoAuto">Composition auto</button></h2>
    ${F.map((f, i) => `<div class="slot"><span class="poste ${ligneDe(f[0])}">${f[0]}</span><select data-chg="tit" data-i="${i}" aria-label="${D.POSTES[f[0]].nom}">${opts(f[0], e.tit[i], !e.tit[i])}</select></div>`).join('')}
    <h4 style="margin:12px 0 4px">Remplaçants (remplacements libres)</h4>
    ${[0, 1, 2].map(i => `<div class="slot"><span class="poste">R${i + 1}</span><select data-chg="banc" data-i="${i}" aria-label="Remplaçant ${i + 1}">${opts(M.joueurs[e.banc[i]] ? M.joueurs[e.banc[i]].poste : 'MC', e.banc[i], true)}</select></div>`).join('')}
    <p class="petit mut" style="margin:8px 0 0">Les changements sont faits par ton adjoint pendant le match (fatigue, blessures).</p></div></div>
  <div><div class="carte"><h2>Consignes</h2><div class="grille2">${Object.entries(D.CONSIGNES).map(([k, c]) => `<label>${c.nom}<select class="sel" data-chg="consigne" data-k="${k}">${c.v.map(([v, l]) => `<option value="${v}" ${e.T[k] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}</div></div>
  <div class="carte"><h2>Tireurs et capitaine</h2><div class="grille2">${[['pen', 'Penaltys'], ['cf', 'Coups francs'], ['corner', 'Corners'], ['cap', 'Capitaine']].map(([k, l]) => { const cur = k === 'cap' ? e.cap : (e.tireurs || {})[k];
    return `<label>${l}<select class="sel" data-chg="tireur" data-k="${k}">${e.tit.filter(Boolean).map(id => M.joueurs[id]).map(j => `<option value="${j.id}" ${j.id === cur ? 'selected' : ''}>${esc(court(j))}</option>`).join('')}</select></label>`; }).join('')}</div></div></div></div>`;
}

/* ---------- compétition ---------- */
function vueCompetition(){
  const e = moiE(), cle = U.poule || DM.pouleDe(M, e.id), cles = Object.keys(M.poules).sort((a, b) => DM.ordreDiv(a.split('-')[0]) - DM.ordreDiv(b.split('-')[0]) || a.localeCompare(b));
  const L = DM.classement(M, cle), div = cle.split('-')[0], R = D.MONTEES[div] || {};
  const nb = L.length, monte = div === 'R3' ? 0 : 1, desc = div === 'D4' ? 0 : (R.descend || 0);
  const onglets = `<div class="seg" style="margin-bottom:12px">${[['classement', 'Classement'], ['resultats', 'Résultats'], ['calendrier', 'Calendrier'], ['palmares', 'Palmarès']].map(([k, t]) => `<button class="${U.onglet === k ? 'on' : ''}" data-act="onglet" data-o="${k}">${t}</button>`).join('')}</div>`;
  const choix = `<div class="chips" style="margin-bottom:10px">${cles.map(c => `<button class="chip ${c === cle ? 'on' : ''}" data-act="poule" data-c="${c}">${c.replace('-U', '').replace('-', ' ')}</button>`).join('')}</div>`;
  if (U.onglet === 'calendrier'){
    const id = e.id, L2 = M.calendrier.map(W => W.matchs.find(m => m.dom === id || m.ext === id) ? [W, W.matchs.find(m => m.dom === id || m.ext === id)] : null).filter(Boolean);
    return onglets + `<div class="carte"><h2>${esc(nomEq(id))}</h2><div class="liste">${L2.map(([W, m]) => { const dom = m.dom === id, adv = dom ? m.ext : m.dom, r = m.res;
      const res = r ? (dom ? r.score : r.score.slice().reverse()) : null, c = res ? (res[0] > res[1] ? 'var(--bon)' : res[0] < res[1] ? 'var(--mauvais)' : 'var(--moyen)') : '';
      return `<div class="el" ${r ? `data-act="voirMatch" data-id="${m.id}" style="cursor:pointer"` : ''}>${blasonEq(adv, 'p')}<div class="t"><b>${dom ? '' : '@ '}${esc(nomEq(adv))}</b><span>${fmtDate(W.date)} · J${m.journee}</span></div><div class="d" style="font-weight:750;color:${c}">${res ? res.join(' – ') : ''}</div></div>`; }).join('')}</div></div>`;
  }
  if (U.onglet === 'resultats'){
    let s = M.semaine - 1; while (s >= 0 && !M.calendrier[s].matchs.some(m => m.poule === cle)) s--;
    const W = s >= 0 ? M.calendrier[s] : null, Ms = W ? W.matchs.filter(m => m.poule === cle) : [];
    return onglets + choix + `<div class="carte"><h2>${pouleLib(cle)}${W ? ' · ' + fmtDate(W.date) : ''}</h2>${Ms.length ? Ms.map(ligneResultat).join('') : '<p class="vide">Pas encore de résultat</p>'}</div>`;
  }
  if (U.onglet === 'palmares'){
    const P = M.palmares.slice().reverse();
    return onglets + `<div class="carte"><h2>Champions</h2>${P.length ? `<div class="liste">${P.map(p => `<div class="el"><div class="t"><b>${esc(p.nom)}</b><span>${pouleLib(p.poule)} · ${lab(p.saison)}</span></div></div>`).join('')}</div>` : '<p class="vide">Le palmarès se remplit à la fin de la première saison</p>'}</div>
      ${M.histo.length ? `<div class="carte"><h2>Ta carrière</h2><div class="liste">${M.histo.slice().reverse().map(h => `<div class="el"><div class="t"><b>${esc(nomEq(h.equipe))} · ${h.rang}e sur ${h.n}</b><span>${pouleLib(h.poule)} · ${lab(h.saison)} · objectif ${h.ok ? 'atteint' : 'manqué'}</span></div></div>`).join('')}</div></div>` : ''}`;
  }
  return onglets + choix + `<div class="carte"><h2>${pouleLib(cle)}</h2><table class="cl"><thead><tr><th>#</th><th>Équipe</th><th>J</th><th>G</th><th>N</th><th>P</th><th>Diff</th><th>Pts</th></tr></thead><tbody>
    ${L.map((l, i) => `<tr class="${l.id === e.id ? 'moi' : ''} ${i < monte ? 'monte' : ''} ${desc && i >= nb - desc ? 'descend' : ''}"><td>${i + 1}</td><td class="club"><div>${blasonEq(l.id, 'p')}<span>${esc(nomEq(l.id))}</span></div></td><td>${l.j}</td><td>${l.g}</td><td>${l.n}</td><td>${l.p}</td><td>${l.bp - l.bc > 0 ? '+' : ''}${l.bp - l.bc}</td><td class="pts">${l.pts}</td></tr>`).join('')}</tbody></table>
    <p class="petit mut" style="margin:8px 0 0">${div === 'R3' ? 'Régional 3 : sommet du jeu (pas de montée au-dessus) ; deux relégués.' : div === 'D4' ? 'D4 : le premier de chaque poule monte, avec les meilleurs deuxièmes.' : div === 'D1' ? 'Le premier monte en R3, les deux derniers descendent (une descente de plus par club tarnais relégué de R3).' : 'Le premier monte (avec le ou les meilleurs deuxièmes), les deux derniers descendent.'} Égalité : confrontations directes, puis différence de buts.</p></div>`;
}

/* ---------- club ---------- */
function vueClub(){
  const e = moiE(), c = club(e.club), F = c.fin || {solde:0, rec:{}, dep:{}}, J = DM.jeunes(M).sort((a, b) => b.cache.pot - a.cache.pot);
  const somme = o => Object.values(o).reduce((a, b) => a + b, 0);
  return `<div class="cols"><div>
    <div class="carte"><h2>${esc(c.nom)}</h2><div class="liste">${c.equipes.map(id => `<div class="el">${blasonEq(id, 'p')}<div class="t"><b>${esc(nomEq(id))}</b><span>${divNom(M.equipes[id].div)} · poule ${M.equipes[id].poule}${id === e.id ? ' · ton équipe' : ''}</span></div><span class="mut">${DM.rangDe(M, id)}e</span></div>`).join('')}</div></div>
    <div class="carte"><h2>Finances <span class="mut">solde ${eur(F.solde)}</span></h2><div class="st">${Object.entries(F.rec).map(([k, v]) => `<span class="g">${eur(v)}</span><span class="c">${esc(k)}</span><span></span>`).join('')}${Object.entries(F.dep).map(([k, v]) => `<span></span><span class="c">${esc(k)}</span><span class="dr">${eur(v)}</span>`).join('')}</div>
      <p class="petit mut" style="margin:8px 0 0">Recettes ${eur(somme(F.rec))} · dépenses ${eur(somme(F.dep))} cette saison. Prototype : buvette, arbitrage, déplacements, licences, mairie et sponsors ; le reste viendra avec l'économie complète.</p></div>
    <div class="carte"><h2>Jeunes du club <span class="mut">U16 à U19</span></h2>${J.length ? `<div class="liste">${J.map(j => `<button class="el" data-act="joueur" data-j="${j.id}"><span class="poste ${ligneDe(j.poste)}">${j.poste}</span><div class="t"><b>${esc(nomJ(j))}</b><span>${j.age} ans · ${DM.note(j).toFixed(1)} · potentiel <span class="etoiles">${etoiles(j.cache.pot)}</span></span></div>${e.effectif.includes(j.id) ? '<span class="etat je">convoqué</span>' : ''}</button>`).join('')}</div>` : '<p class="vide">Aucun jeune</p>'}
      <p class="petit mut" style="margin:8px 0 0">Touche un jeune pour le convoquer un match ou l'intégrer aux seniors (dès ${DM.AGE_SENIOR} ans dans ce prototype).</p></div></div>
    <div><div class="carte"><h2>Réglages</h2><div class="grille2"><label>Apparence<select class="sel" data-chg="mode">${[['auto', 'Automatique'], ['clair', 'Clair'], ['sombre', 'Sombre']].map(([v, l]) => `<option value="${v}" ${(window.Themes && Themes.modeJeu ? Themes.modeJeu() : 'auto') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>Vitesse du match<select class="sel" data-chg="vit">${[1, 2, 4].map(v => `<option value="${v}" ${REG.vitesse === v ? 'selected' : ''}>×${v}</option>`).join('')}</select></label></div></div>
    <div class="carte"><h2>Sauvegardes</h2><div class="btns"><button class="btn" data-act="sauverMain">Enregistrer</button><button class="btn sec" data-act="exporter">Exporter</button></div><div class="btns" style="margin-top:8px"><button class="btn sec" data-act="quitter">Écran des parties</button></div></div>
    <div class="carte"><h2>Entre appareils</h2><div id="nuage"><p class="mut">…</p></div></div></div></div>`;
}

/* ---------- actions ---------- */
async function continuerSemaine(){
  if (!M || U.calcul) return; U.calcul = true; document.body.classList.add('qm-calcul');
  await new Promise(r => setTimeout(r, 30));
  try{ const avant = M.saison; DM.terminerSemaine(M, X); X = null; if (M.saison !== avant) toast('Nouvelle saison !'); await sauver(); }
  finally { U.calcul = false; document.body.classList.remove('qm-calcul'); }
  rendre(); window.scrollTo(0, 0);
}
const ACT = {
  vue:d => { U.vue = d.v; if (d.v === 'competition') U.poule = null; rendre(); window.scrollTo(0, 0); },
  retour:() => { U.vue = 'effectif'; rendre(); },
  fermer:() => fermerFeuille(),
  charger:async d => { try{ await chargerEmp(+d.n); rendre(); }catch(e){ toast(e.message); } },
  nouvelle:d => { U.divChoix = 'D4'; U.empNeuf = +d.n; U.monde = DM.nouveauMonde((Date.now() ^ (Math.random() * 1e9)) >>> 0); M = U.monde; M.manager = null; EMP = null; rendre(); },
  divChoix:d => { U.divChoix = d.d; rendre(); },
  prendreClub:d => { const nom = ($('#nomMgr') || {}).value || 'Coach'; DM.choisirClub(M, d.e, nom.trim() || 'Coach'); EMP = U.empNeuf; U.monde = null; U.vue = 'accueil'; sauver(); rendre(); },
  effacerEmp:async d => { if (!confirm(`Effacer la partie de l'emplacement ${d.n} ?`)) return; await Base.effacer('p' + d.n); const L = emplacements(); delete L[d.n]; LS.ecrire(K_EMP, L); rendre(); },
  importer:() => $('#fichier').click(),
  exporter:() => { const b = new Blob([DM.serialiser(M)], {type:'application/json'}), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `dm27-${M.saison}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); },
  quitter:async () => { await sauver(); M = null; EMP = null; X = null; U.live = null; rendre(); },
  sauverMain:async () => { await sauver(); toast('Partie enregistrée'); },
  jouer:() => jouerMatch(),
  continuer:() => continuerSemaine(),
  vitesse:() => { REG.vitesse = REG.vitesse >= 4 ? 1 : REG.vitesse * 2; regler(); rendre(); },
  finMatch:() => { if (U.live){ U.live.fini = true; rendre(); } },
  apresMatch:async () => { U.live = null; await continuerSemaine(); },
  joueur:d => ficheJoueur(d.j),
  lireMsg:d => { const x = M.boite.find(b => b.id === d.id); if (!x) return; x.lu = true; feuille(`<div class="tete"><div class="t"><h3>${esc(x.titre)}</h3><span class="mut petit">${x.date ? fmtDate(x.date) : ''}</span></div><button class="fermer" data-act="fermer">✕</button></div><p class="msg">${esc(x.corps)}</p>`); },
  voirMatch:d => voirMatch(d.id),
  formation:d => { const e = moiE(); e.form = d.f; DM.compoAuto(M, e.id); sauver(); rendre(); toast(`Système ${d.f} : composition refaite`); },
  compoAuto:() => { DM.compoAuto(M, moiE().id); sauver(); rendre(); toast('Meilleure composition selon les niveaux'); },
  onglet:d => { U.onglet = d.o; rendre(); },
  poule:d => { U.poule = d.c; rendre(); },
  reprendre:d => { DM.reprendre(M, d.e); U.vue = 'accueil'; sauver(); rendre(); },
  convoquer:d => { const r = DM.convoquerJeune(M, d.j); toast(r.msg); if (r.ok){ fermerFeuille(); sauver(); rendre(); } },
  integrer:d => { const r = DM.integrerJeune(M, d.j); toast(r.msg); if (r.ok){ fermerFeuille(); sauver(); rendre(); } },
  envoyerNuage:async d => { try{ await envoyerNuage(+d.n); NUAGE.infos = null; rendreNuage(); }catch(e){ toast(msgSync(e)); } },
  recupererNuage:async d => { if (M && +d.n === EMP && !confirm('Remplacer la partie en cours par celle en ligne ?')) return; try{ await recupererNuage(+d.n); rendre(); }catch(e){ toast(msgSync(e)); } },
  activerSync:async () => { const v = id => (($('#' + id) || {}).value || '').trim(); NUAGE.err = ''; try{ await Synchro.activerParties({phrase:v('actPhrase'), jeton:v('actJeton'), pin:v('actCode')}); toast('Synchronisation activée'); }catch(e){ NUAGE.err = msgSync(e); } NUAGE.infos = null; rendreNuage(); },
  ouvrirSync:async () => { const v = ($('#codeSync') || {}).value || ''; try{ const r = await Synchro.ouvrirAvecCode(v); if (!r) toast('Code incorrect'); }catch(e){ toast(msgSync(e)); } NUAGE.infos = null; rendreNuage(); },
};
const CHG = {
  tit:(el) => { const e = moiE(), i = +el.dataset.i, id = el.value || null; const ancien = e.tit[i];
    const k = e.tit.indexOf(id); if (id && k >= 0 && k !== i) e.tit[k] = ancien; e.banc = e.banc.map(b => b === id ? ancien : b).filter(Boolean); e.tit[i] = id; DM.tireursAuto(M, e); sauver(); rendre(); },
  banc:(el) => { const e = moiE(), i = +el.dataset.i, id = el.value || null; const B = e.banc.slice(); const k = e.tit.indexOf(id);
    if (id && k >= 0){ e.tit[k] = B[i] || null; } B[i] = id; e.banc = [...new Set(B.filter(Boolean))]; DM.verifierCompo(M, e.id); sauver(); rendre(); },
  consigne:(el) => { moiE().T[el.dataset.k] = el.value; sauver(); toast('Consigne enregistrée'); },
  tireur:(el) => { const e = moiE(); if (el.dataset.k === 'cap') e.cap = el.value; else e.tireurs[el.dataset.k] = el.value; sauver(); },
  mode:(el) => { if (window.Themes && Themes.choisirModeJeu) Themes.choisirModeJeu(el.value === 'auto' ? null : el.value); },
  vit:(el) => { REG.vitesse = +el.value; regler(); },
  autoSync:(el) => { REG.autoSync = el.checked; regler(); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b) return; const f = ACT[b.dataset.act]; if (f){ e.preventDefault(); f(b.dataset); } });
document.addEventListener('change', e => { const el = e.target.closest('[data-chg]'); if (!el) return; const f = CHG[el.dataset.chg]; if (f) f(el); });
$('#fichier').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try{ const txt = await f.text(); const W = DM.charger(txt);
  let n = [1, 2, 3].find(k => !emplacements()[k]) || 3; M = W; EMP = n; await sauver(); rendre(); toast(`Partie importée dans l'emplacement ${n}`); }catch(err){ toast(err.message); } e.target.value = ''; });

/* démarrage : la dernière partie s'ouvre directement */
document.addEventListener('DOMContentLoaded', async () => {
  const n = LS.lire(K_DERNIER, null);
  if (n && emplacements()[n]){ try{ await chargerEmp(n); }catch{} }
  rendre();
});
window.DMU = {etat:() => ({M, EMP, U}), rendre};
})();
