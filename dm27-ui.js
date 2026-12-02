// mon-ecran-version: 0f518892
/* DM27 (v184, v188) — écrans du prototype : parties (3 emplacements, IndexedDB, synchro chiffrée comme QM27), accueil, match (v188 : direct
   en 2D joué pas à pas, contrôle en match, causerie ; puis résumé), effectif et fiche joueur, tactique (système, consignes, composition, tireurs), compétition (classements, résultats,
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
const REG = Object.assign({vitesse:1, autoSync:false, tempsForts:false, adjoint:true}, LS.lire(K_REG, {}));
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
/* blason : le logo du club (image de la FFF) s'il est connu et chargé, sinon le blason dessiné à ses couleurs avec son sigle.
   v189 : sans cadre blanc. Le fond blanc du JPG est détouré une fois (remplissage depuis les bords : le blanc à l'intérieur du logo
   reste), le logo recadré au plus près et gardé sur l'appareil (localStorage « dm27:logos ») ; tant que ce n'est pas fait, ou si le
   serveur refuse la lecture de l'image (CORS), le JPG est fondu dans la carte (multiply en clair, coins arrondis en sombre). */
const K_LOGOS = 'dm27:logos', LOGOS_P = LS.lire(K_LOGOS, {}), LOGOS_EC = {};
const urlLogo = n => D.LOGO_URL.replace('{n}', n);
const blasonDe = (W, cid, cls = '') => { const c = W.clubs[cid] || {couleurs:['#555', '#ccc'], sigle:'?'}, n = D.LOGOS[cid], p = n && LOGOS_P[n];
  const img = n ? `<img src="${p || urlLogo(n)}" ${p ? 'class="detoure"' : `data-logo="${n}" onload="DMU.detourer(this)"`} alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.parentNode.classList.remove('logo');this.remove()">` : '';
  return `<span class="blason ${cls}${n ? ' logo' : ''}" style="--c1:${c.couleurs[0]};--c2:${c.couleurs[1]}"><b>${esc(c.sigle)}</b>${img}</span>`; };
function detourer(el){
  const n = el && el.dataset.logo; if (!n) return;
  if (LOGOS_P[n]){ el.src = LOGOS_P[n]; el.classList.add('detoure'); el.removeAttribute('data-logo'); return; }
  if (LOGOS_EC[n]) return;
  LOGOS_EC[n] = fetch(urlLogo(n), {mode:'cors', credentials:'omit', referrerPolicy:'no-referrer'}).then(r => { if (!r.ok) throw new Error('http'); return r.blob(); })
    .then(b => createImageBitmap(b)).then(bm => {
      const T = 128, k = Math.min(1, T / Math.max(bm.width, bm.height)), w = Math.max(1, Math.round(bm.width * k)), h = Math.max(1, Math.round(bm.height * k));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(bm, 0, 0, w, h);
      const im = g.getImageData(0, 0, w, h), d = im.data, vu = new Uint8Array(w * h), pile = [];
      const blanc = i => { const r = d[i * 4], v = d[i * 4 + 1], b2 = d[i * 4 + 2], mn = Math.min(r, v, b2); return mn > 205 && Math.max(r, v, b2) - mn < 40; };
      for (let x = 0; x < w; x++){ pile.push(x, (h - 1) * w + x); } for (let y = 0; y < h; y++){ pile.push(y * w, y * w + w - 1); }
      while (pile.length){ const i = pile.pop(); if (vu[i] || !blanc(i)) continue; vu[i] = 1;
        const mn = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); d[i * 4 + 3] = mn >= 245 ? 0 : Math.round(255 * (245 - mn) / 40);   // bord adouci
        const x = i % w, y = (i / w) | 0; if (x > 0) pile.push(i - 1); if (x < w - 1) pile.push(i + 1); if (y > 0) pile.push(i - w); if (y < h - 1) pile.push(i + w); }
      let x0 = w, y0 = h, x1 = -1, y1 = -1;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24){ if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < 0) throw new Error('vide');
      g.putImageData(im, 0, 0);
      const cw = x1 - x0 + 1, ch = y1 - y0 + 1, S = Math.max(cw, ch), m = Math.round(S * 0.03), out = document.createElement('canvas'); out.width = out.height = S + 2 * m;
      out.getContext('2d').drawImage(cv, x0, y0, cw, ch, m + (S - cw) / 2, m + (S - ch) / 2, cw, ch);
      LOGOS_P[n] = out.toDataURL('image/png'); LS.ecrire(K_LOGOS, LOGOS_P);
      document.querySelectorAll(`img[data-logo="${n}"]`).forEach(detourer);
    }).catch(() => {});   // CORS refusé ou hors ligne : le JPG reste, fondu dans la carte ; nouvel essai au prochain lancement
}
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
  <p class="petit mut">Prototype v188 : une saison se joue entièrement, avec ton match en direct en 2D (pauses, changements, consignes, causerie), les rôles, les consignes individuelles et les coups de pied arrêtés. Viendront ensuite l'équipe B et le brûlage, les licences et les mutés, les coupes, l'économie complète et le recrutement.</p>`;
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
    prochain = `<div class="carte"><h2>${m.coupe ? esc((M.coupes[m.coupe] || {}).nom || 'Coupe') : 'Prochain match'} <span class="mut">${fmtDate(S.date)} · ${m.coupe ? esc(m.lib) : m.journee + 'e journée'}</span></h2>
      <div class="score"><div class="eq">${blasonEq(m.dom, 'g')}<span>${esc(nomEq(m.dom))}</span><span class="mut petit">${rangTxt(m.dom)}${formeHTML(M.equipes[m.dom].forme)}</span></div><div class="res">–</div>
      <div class="eq">${blasonEq(m.ext, 'g')}<span>${esc(nomEq(m.ext))}</span><span class="mut petit">${rangTxt(m.ext)}${formeHTML(M.equipes[m.ext].forme)}</span></div></div>
      <p class="petit mut" style="text-align:center;margin:4px 0 10px">${dom ? 'À domicile' : 'À l\'extérieur'} · niveau ${n0.toFixed(1)} contre ${n1.toFixed(1)}${absents ? ` · ${absents} absent${absents > 1 ? 's' : ''}` : ''}</p>
      <div class="btns"><button class="btn sec" data-act="rapport">Rapport de l'adjoint</button><button class="btn sec" data-act="vue" data-v="tactique">Préparer</button><button class="btn" data-act="jouer">Jouer le match</button></div></div>`;
  } else if (S) prochain = `<div class="carte"><h2>Semaine du ${fmtDate(S.date)}</h2><p class="mut">Pas de match pour ton équipe cette semaine.</p><button class="btn plein" data-act="continuer">Semaine suivante</button></div>`;
  const conf = mgr.confiance, dern = dernierMatch();
  const msgs = M.boite.slice(0, 5);
  /* v191 : bandeau du club */
  const ban = `<div class="bandeau"><div class="club">${blasonEq(e.id, 'g')}<div><h1>${esc(nomEq(e.id))}</h1><span>${divNom(e.div)}${e.poule === 'U' ? '' : ' · poule ' + e.poule} · ${esc(mgr.nom)}</span></div></div>
    <div class="tuiles"><div class="tuile"><span>Classement</span><b>${L.j ? rg + (rg === 1 ? 'er' : 'e') : '–'}</b></div><div class="tuile"><span>Points</span><b>${L.pts}</b></div><div class="tuile"><span>Forme</span><b>${formeHTML(e.forme) || '–'}</b></div><div class="tuile"><span>Confiance</span><b>${conf} %</b></div></div></div>`;
  return `${ban}<div class="cols"><div>${prochain}
    ${dern ? `<div class="carte"><h2>Dernier résultat</h2>${ligneResultat(dern)}</div>` : ''}
    <div class="carte"><h2>Classement <button data-act="vue" data-v="competition">Voir</button></h2><div class="ligne"><b style="font-size:1.6rem">${L.j ? rg + (rg === 1 ? 'er' : 'e') : '–'}</b><span class="mut">sur ${M.poules[cle].length} · ${L.pts} pts · ${L.j} joués · ${L.bp}-${L.bc}</span></div></div></div>
    <div><div class="carte"><h2>Président</h2><p style="margin:0 0 6px">Objectif : <b>${esc(DM.libObjectif(mgr.objectif))}</b></p><div class="jauge"><i style="width:${conf}%;background:${conf < 25 ? 'var(--mauvais)' : conf < 50 ? 'var(--moyen)' : 'var(--bon)'}"></i></div><p class="petit mut" style="margin:6px 0 0">Confiance ${conf} %${conf < 25 ? ' : ta place est menacée' : ''}</p></div>
    <div class="carte"><h2>Messages</h2>${msgs.length ? `<div class="liste">${msgs.map(x => `<button class="el" data-act="lireMsg" data-id="${x.id}"><div class="t"><b style="${x.lu ? 'font-weight:500' : ''}">${esc(x.titre)}</b><span>${esc((x.corps || '').split('\n')[0])}</span></div></button>`).join('')}</div>` : '<p class="vide">Aucun message</p>'}</div></div></div>`;
}
/* rang dans son championnat (v190 : en coupe, l'adversaire peut jouer dans une autre division) */
const rangTxt = id => { const T = M.tables[DM.pouleDe(M, id)], l = T && T[id]; return l && l.j ? `${DM.rangDe(M, id)}e ${M.equipes[id].div} ` : ''; };
function dernierMatch(){ const id = M.manager.equipe; for (let s = M.semaine - 1; s >= 0; s--){ const m = (M.calendrier[s] || {matchs:[]}).matchs.find(x => (x.dom === id || x.ext === id) && x.res); if (m) return m; } return null; }
const libMatch = m => m.coupe ? `${(M.coupes && M.coupes[m.coupe] || {}).nom || 'Coupe'} · ${m.lib}` : `${m.journee}e journée`;
const tabTxt = r => r && r.tab ? ` (t.a.b. ${r.tab.score[0]}-${r.tab.score[1]})` : '';
function ligneResultat(m){ return `<div class="el" data-act="voirMatch" data-id="${m.id}" style="cursor:pointer">${blasonEq(m.dom, 'p')}<div class="t"><b>${esc(nomEq(m.dom))} ${m.res.score[0]} – ${m.res.score[1]} ${esc(nomEq(m.ext))}${tabTxt(m.res)}</b><span>${esc(libMatch(m))}${m.res.forfait != null ? ' · forfait' : ''}</span></div>${blasonEq(m.ext, 'p')}</div>`; }

/* ---------- match en direct (v188) : le moteur joue pas à pas pendant l'affichage (DMM.etape, avec le film du terrain).
   Vue de dessus des 22 joueurs et du ballon, pauses automatiques (but, carton rouge, blessure d'un de tes joueurs, mi-temps),
   remplacements, consignes et système en cours de match, causerie de la mi-temps, ralenti des buts, mode « temps forts ». ---------- */
const BASE = 30, AVANCE = 22, VITESSES = [0.5, 1, 2, 4];   // ×1 : 30 s de jeu par seconde, un match en ≈ 3 min
const vitesse = () => VITESSES.includes(REG.vitesse) ? REG.vitesse : 1;
const declencheur = (e, k) => e.but || e.carton === 'r' || e.carton === 'jr' || e.type === 'mi' || (e.type === 'blessure' && e.k === k);
function jouerMatch(){
  const m = DM.matchDuJoueur(M); if (!m) return;
  X = DM.preparerMatch(M, m, {film:true});
  const k = m.dom === M.manager.equipe ? 0 : 1; X.e[k].manuel = REG.adjoint === false;
  U.live = {m, k, td:0, pause:{type:'avant'}, attente:null, fini:false, tf:!!REG.tempsForts, replay:null, i:0, hi:0, nev:-1, dernier:0, saut:0, sortant:null, tabVu:0};   // v190 : causerie d'avant-match
  window.scrollTo(0, 0); rendre(); requestAnimationFrame(t => { if (U.live) { U.live.dernier = t; requestAnimationFrame(anim); } });
}
const dernierT = () => X.film.length ? X.film[X.film.length - 1].t : 0;
/* le moteur garde au plus AVANCE secondes de jeu d'avance ; il s'arrête net sur un événement qui donne la main à l'entraîneur */
function pomper(L){
  let n = 0; const av = L.tf ? 70 : AVANCE;
  while (!X.fini && !L.attente && dernierT() < L.td + av && n++ < 600){
    DMM.etape(X); const ev = X.evNouv.find(e => declencheur(e, L.k));
    if (ev) L.attente = {ev, t:(ev.tc ?? dernierT()) + (ev.but ? 7 : ev.type === 'mi' ? 0 : 2)};
  }
}
/* temps forts : on saute les phases sans danger (fenêtre de 10 s avant chaque tir, penalty, rouge ou coup de pied arrêté) */
function sauter(L, td){
  const H = X.hl, fin = dernierT();
  for (let i = L.hi; i < H.length; i++){ const h = H[i]; if (h + 3 < td){ L.hi = i + 1; continue; } if (h - 10 <= td) return td; if (h - 10 > td + 0.5) L.saut = performance.now(); return Math.min(h - 10, fin); }
  const cible = L.attente ? L.attente.t - 8 : fin - 1; if (cible > td + 0.5) L.saut = performance.now(); return Math.max(td, Math.min(cible, fin));
}
function anim(now){
  const L = U.live; if (!L || L.fini || !document.getElementById('terrain')) return;
  const dt = Math.min(0.1, Math.max(0, (now - L.dernier) / 1000)); L.dernier = now;
  if (L.replay){ L.replay.td += dt * BASE * 0.3; if (L.replay.td >= L.replay.t1){ L.replay = null; majPanneau(); } }
  else if (!L.pause){
    pomper(L);
    let td = L.td + dt * BASE * vitesse(); if (L.tf) td = sauter(L, td);
    const lim = L.attente ? L.attente.t : dernierT();
    if (td >= lim){ td = lim; if (L.attente) declencherPause(L); else if (X.fini){ L.td = td; finirLive(); return; } }
    L.td = td; majTexte();
  }
  dessiner(L.replay ? L.replay.td : L.td);
  requestAnimationFrame(anim);
}
function declencherPause(L){
  const ev = L.attente.ev; L.attente = null;
  L.pause = {type:ev.but ? 'but' : ev.type === 'mi' ? 'mi' : ev.type === 'blessure' ? 'blessure' : 'rouge', ev};
  if (ev.but) L.replay = {t0:ev.tc - 9, t1:ev.tc + 2.5, td:ev.tc - 9};
  majTexte(); majPanneau(); majControles();
}
function reprendre(){ const L = U.live; if (!L) return; L.pause = null; L.replay = null; L.sortant = null; fermerFeuille(); majPanneau(); majControles(); }
function finirLive(){ const L = U.live; if (!L) return; L.fini = true; L.pause = null;
  garderClips(); if (L.m.coupe && X.score[0] === X.score[1]) DMM.tirsAuBut(X);   // v190 : coupe : tirs au but directement après 90 minutes
  X.film = null; rendre(); window.scrollTo(0, 0); if (X.tab) setTimeout(revelerTAB, 700); }
/* la séance de tirs au but se dévoile tir par tir */
function revelerTAB(){ const L = U.live, z = $('#tab'); if (!L || !X || !X.tab || !z) return; L.tabVu++; z.innerHTML = tabHTML(X.tab, L.tabVu); if (L.tabVu < X.tab.seq.length) setTimeout(revelerTAB, 850); }
function tabHTML(T, n, m){
  const mm = m || U.live.m, seq = T.seq.slice(0, n ?? T.seq.length), sc = [0, 0]; for (const t of seq) if (t.ok) sc[t.k]++; const fini = seq.length === T.seq.length;
  const lig = k => `<div class="tab-l"><span class="n">${esc(nomEq(k ? mm.ext : mm.dom))}</span>${seq.filter(t => t.k === k).map(t => `<i class="${t.ok ? 'ok' : 'ko'}" title="${esc(court(M.joueurs[t.id]))}">${t.ok ? '●' : '✕'}</i>`).join('')}<b>${sc[k]}</b></div>`;
  return `${lig(0)}${lig(1)}${fini ? `<p style="margin:8px 0 0;font-weight:700;text-align:center">${esc(nomEq(T.gagnant ? mm.ext : mm.dom))} se qualifie aux tirs au but (${T.score[0]}-${T.score[1]})</p>` : `<p class="petit mut" style="margin:8px 0 0;text-align:center">${esc(court(M.joueurs[T.seq[seq.length] && T.seq[seq.length].id]))} s'avance…</p>`}`;
}
function passerFin(){ const L = U.live; if (!L) return; X.e[L.k].manuel = false; while (!X.fini) DMM.etape(X); fermerFeuille(); finirLive(); }

/* ---------- dessin du terrain (repère absolu : domicile vers la droite en première période) ---------- */
function couleurs(){ return couleursDe(U.live.m); }
function cadre(td){
  const F = X.film, L = U.live; if (!F || !F.length) return null;
  let i = Math.min(L.i, F.length - 1); while (i > 0 && F[i].t > td) i--; while (F[i + 1] && F[i + 1].t <= td) i++; L.i = i;
  const a = F[i], b = F[i + 1] || a, mv = Math.min(b.t - a.t, 3.2), u = mv > 0 ? Math.max(0, Math.min(1, (td - a.t) / mv)) : 1;
  return {a, b, u, e:u * u * (3 - 2 * u)};
}
function dessiner(td){
  const cv = document.getElementById('terrain'); if (!cv) return; const c = cadre(td); if (!c) return; const L = U.live;
  const gk = new Set([0, 1].flatMap(k => X.sur[k].map((o, s) => o.poste === 'G' ? k * 11 + s : -1)));
  peindre(cv, c, {C:couleurs(), k:L.k, pr:(X.sur[0].concat(X.sur[1])).findIndex(o => o.id === c.b.h), gk, badge:L.replay ? 'RALENTI' : (L.tf && performance.now() - L.saut < 900) ? 'TEMPS FORTS' : ''});
}
/* v190 : le dessin du terrain sert au direct et au ralenti des buts après le match */
function peindre(cv, c, o){
  const dpr = window.devicePixelRatio || 1, W = cv.clientWidth || 340, H = Math.round(W * 68 / 105);
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)){ cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.height = H + 'px'; }
  const g = cv.getContext('2d'), sx = W / 105, sy = H / 68, X_ = x => x * sx, Y_ = y => y * sy;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const vest = document.documentElement.classList.contains('vest');   // v191 : pelouse plus sombre avec l'habillage vestiaire
  for (let i = 0; i < 12; i++){ g.fillStyle = i % 2 ? (vest ? '#27693f' : '#3d8b47') : (vest ? '#2c7346' : '#45964f'); g.fillRect(i * W / 12, 0, W / 12 + 1, H); }
  g.strokeStyle = 'rgba(255,255,255,.78)'; g.lineWidth = Math.max(1, W / 360);
  g.strokeRect(X_(0.5), Y_(0.5), X_(104), Y_(67)); g.beginPath(); g.moveTo(X_(52.5), Y_(0.5)); g.lineTo(X_(52.5), Y_(67.5)); g.stroke();
  g.beginPath(); g.ellipse(X_(52.5), Y_(34), X_(9.15), Y_(9.15), 0, 0, 7); g.stroke();
  for (const s of [0, 1]){ const x0 = s ? 105 - 16.5 : 0.5, x1 = s ? 105 - 5.5 : 0.5;
    g.strokeRect(X_(x0), Y_(13.85), X_(16), Y_(40.3)); g.strokeRect(X_(x1), Y_(24.85), X_(5), Y_(18.3));
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(X_(s ? 94 : 11), Y_(34), Math.max(1.2, W / 300), 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeRect(X_(s ? 105 : -1.4), Y_(30.3), X_(1.4), Y_(7.3)); g.strokeStyle = 'rgba(255,255,255,.78)'; }
  const {a, b, u, e} = c, C = o.C, r = Math.max(4.2, W / 72), val = (P, i) => P[i] == null ? NaN : P[i];
  for (let n = 0; n < 22; n++){
    const ix = 2 + n * 2; let x0 = val(a.P, ix), y0 = val(a.P, ix + 1), x1 = val(b.P, ix), y1 = val(b.P, ix + 1);
    if (isNaN(x1)){ if (isNaN(x0)) continue; x1 = x0; y1 = y0; } if (isNaN(x0)){ x0 = x1; y0 = y1; }
    const x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e, k = n < 11 ? 0 : 1, gk = o.gk.has(n), col = C[k];
    g.beginPath(); g.arc(X_(x), Y_(y), r, 0, 7); g.fillStyle = gk ? col.g : col.f; g.fill();
    g.lineWidth = n === o.pr ? 2.4 : 1.4; g.strokeStyle = n === o.pr ? '#ffd84a' : col.b; g.stroke();
    if (k === o.k && !gk && r >= 6){ g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.arc(X_(x), Y_(y), r * 0.28, 0, 7); g.fill(); }
  }
  const bx = val(a.P, 0) + (val(b.P, 0) - val(a.P, 0)) * u, by = val(a.P, 1) + (val(b.P, 1) - val(a.P, 1)) * u, rb = Math.max(3.4, r * 0.72);
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(X_(bx) + 1.5, Y_(by) + 1.5, rb, rb * 0.8, 0, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 1; g.beginPath(); g.arc(X_(bx), Y_(by), rb, 0, 7); g.fill(); g.stroke();
  if (o.badge){ g.font = `700 ${Math.max(10, W / 40)}px system-ui, sans-serif`; const w = g.measureText(o.badge).width + 14; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(8, 8, w, Math.max(18, W / 26)); g.fillStyle = '#fff'; g.fillText(o.badge, 15, 8 + Math.max(13, W / 36)); }
}
const couleursDe = m => { const c0 = (club(M.equipes[m.dom] ? M.equipes[m.dom].club : null) || {couleurs:['#1f4e8c', '#dde6f2']}).couleurs, c1 = (club(M.equipes[m.ext] ? M.equipes[m.ext].club : null) || {couleurs:['#8c1f1f', '#f2dddd']}).couleurs;
  return [{f:c0[0], b:'#fff', g:'#f2c230'}, {f:c1[1], b:c1[0], g:'#57d6b8'}]; };
/* ralenti d'un but gardé après le match (res.clips : images autour du but, coordonnées arrondies) */
let CLIP = null;
function revoirClip(m, i){
  const cl = m.res && m.res.clips && m.res.clips[i]; if (!cl) return; const j = M.joueurs[cl.j];
  feuille(`<div class="tete"><div class="t"><h3>⚽ ${esc(cl.m || '')} ${esc(j ? nomJ(j) : '')}</h3><span class="mut petit">${esc(nomEq(m.dom))} – ${esc(nomEq(m.ext))} · ralenti</span></div><button class="fermer" data-act="fermer">✕</button></div>
    <canvas id="clip" style="display:block;width:100%;border-radius:12px"></canvas><div class="btns" style="margin-top:10px"><button class="btn sec" data-act="clipEncore">Revoir</button></div>`);
  const F = cl.F, t0 = F[0].t, t1 = F[F.length - 1].t, gk = new Set(cl.gk || []), C = couleursDe(m), k = m.dom === M.manager.equipe ? 0 : 1;
  CLIP = {td:t0, dernier:performance.now()}; const me = CLIP;
  const tick = now => { if (CLIP !== me || !document.getElementById('clip')) return; const dt = Math.min(0.1, (now - me.dernier) / 1000); me.dernier = now; me.td = Math.min(t1, me.td + dt * BASE * 0.35);
    let i2 = 0; while (F[i2 + 1] && F[i2 + 1].t <= me.td) i2++; const a = F[i2], b = F[i2 + 1] || a, mv = Math.min(b.t - a.t, 3.2), u = mv > 0 ? Math.max(0, Math.min(1, (me.td - a.t) / mv)) : 1;
    peindre(document.getElementById('clip'), {a, b, u, e:u * u * (3 - 2 * u)}, {C, k, pr:-1, gk, badge:'RALENTI'}); if (me.td < t1) requestAnimationFrame(tick); };
  CLIP.rejouer = () => { me.td = t0; me.dernier = performance.now(); requestAnimationFrame(tick); }; requestAnimationFrame(tick); CLIP.m = m; CLIP.i = i;
}
/* à la fin du direct : on garde ~12 s autour de chaque but (et la séance de tirs au but en coupe) */
function garderClips(){
  if (!X || !X.film) return; const F = X.film, gk = [0, 1].flatMap(k => X.sur[k].map((o, s) => o.poste === 'G' ? k * 11 + s : -1)).filter(n => n >= 0);
  X.clips = X.ev.filter(e => e.but && e.tc != null).map(e => ({k:e.k, j:e.j, m:e.m, gk, F:F.filter(f => f.t >= e.tc - 9 && f.t <= e.tc + 2.5).map(f => ({t:Math.round(f.t * 10) / 10, P:Array.from(f.P, v => isNaN(v) ? null : Math.round(v * 10) / 10)}))})).filter(c => c.F.length > 1);
}
/* ---------- textes du direct ---------- */
const visible = e => (e.but || e.carton || e.type === 'changement' || e.type === 'blessure' || e.type === 'pen_rate' || e.type === 'mi' || e.type === 'plan');
function evVisibles(){ const L = U.live; return X.ev.filter(e => visible(e) && (L.fini || (e.tc ?? 0) <= L.td + 0.01)); }
function scoreLive(){ const L = U.live; if (L.fini) return X.score.slice(); const s = [0, 0]; for (const e of X.ev) if (e.but && (e.tc ?? 0) <= L.td + 0.01) s[e.k]++; return s; }
function horlogeLive(){ const L = U.live; if (L.fini) return 'Terminé'; if (L.pause && L.pause.type === 'mi') return 'Mi-temps'; const c = cadre(L.td); return c ? c.a.m : '1\''; }
function porteurLive(){ const L = U.live, c = cadre(L.replay ? L.replay.td : L.td); if (!c || !c.b.h) return '&nbsp;'; const j = M.joueurs[c.b.h]; return j ? `⚽ ${esc(court(j))}` : '&nbsp;'; }
function majTexte(){
  const L = U.live, h = $('#horloge'), s = $('#scoreLive'), p = $('#porteur'); if (!h) return;
  h.textContent = horlogeLive(); const sc = scoreLive(); s.textContent = `${sc[0]} – ${sc[1]}`; p.innerHTML = porteurLive();
  const n = evVisibles().length; if (n !== L.nev){ L.nev = n; $('#evs').innerHTML = evsHTML(); }
}
function evsHTML(){
  const E = evVisibles().slice().reverse(); if (!E.length) return '<p class="vide">Coup d\'envoi…</p>';
  const ic = e => e.but ? '⚽' : e.carton === 'j' ? '🟨' : e.carton ? '🟥' : e.type === 'changement' ? '⇄' : e.type === 'blessure' ? '✚' : e.type === 'pen_rate' ? '✕' : e.type === 'plan' ? '↻' : '·';
  return E.map(e => { if (e.type === 'mi') return `<div class="ev"><span class="m"></span><span class="mut">Mi-temps</span></div>`;
    const plus = e.but && e.pd ? ` <span class="mut">(passe de ${esc(court(M.joueurs[e.pd]))})</span>` : '';
    return `<div class="ev${e.but ? ' but' : ''}${e.k === 1 ? ' d' : ''}"><span class="m">${e.m || e.min + '\''}</span><span class="ic">${ic(e)}</span><span>${esc(e.txt)}${plus}</span></div>`; }).join('');
}
function majPanneau(){ const p = $('#panneau'); if (p) p.innerHTML = panneauHTML(); }
function majControles(){ const p = $('#controles'); if (p) p.innerHTML = controlesHTML(); }
function controlesHTML(){
  const L = U.live, arret = !!L.pause;
  return `<button class="btn ${arret ? '' : 'sec'}" data-act="${arret ? 'reprendreLive' : 'pauseLive'}">${arret ? '▶ Reprendre' : '⏸ Pause'}</button>
    <button class="btn sec" data-act="vitesse">Vitesse ×${String(vitesse()).replace('.', ',')}</button>
    <button class="btn sec ${L.tf ? 'actif' : ''}" data-act="tempsForts" aria-pressed="${L.tf}">Temps forts${L.tf ? ' ✓' : ''}</button>
    <button class="btn sec" data-act="changements">Changements</button><button class="btn sec" data-act="consignesLive">Consignes</button>
    <button class="btn sec" data-act="finMatch">Passer à la fin</button>`;
}
const TONS = [['calme', 'Calme', 'Rassurer, garder la tête froide'], ['encourager', 'Encourager', 'Mettre en confiance, surtout les jeunes'], ['exiger', 'Exiger', 'Demander plus de rigueur'], ['secouer', 'Secouer', 'Hausser le ton : réveille ou vexe']];
function panneauHTML(){
  const L = U.live, P = L.pause; if (!P) return '';
  const ev = P.ev, j = ev && ev.j ? M.joueurs[ev.j] : null, sc = scoreLive(), moi = L.k;
  let titre = '', corps = '';
  if (P.type === 'but') titre = `⚽ But ${ev.k === moi ? 'pour nous' : 'encaissé'} : ${esc(nomJ(j))} · ${sc[0]} – ${sc[1]}`;
  else if (P.type === 'rouge') titre = `🟥 ${esc(nomJ(j))} exclu${ev.k === moi ? ' : on joue à dix' : ''}`;
  else if (P.type === 'blessure'){ titre = `✚ ${esc(nomJ(j))} blessé`; const rp = X.ev.find(e => e.type === 'changement' && e.j2 === ev.j && Math.abs((e.tc ?? 0) - (ev.tc ?? 0)) < 60);   // changement : j = entrant, j2 = sortant
    corps = `<p class="petit mut" style="margin:4px 0 0">${rp ? `L'adjoint a fait entrer ${esc(nomJ(M.joueurs[rp.j]))}.` : X.sur[moi].some(o => o.id === ev.j) ? 'Il reste sur le terrain, diminué : fais un changement.' : ''}</p>`; }
  else if (P.type === 'avant'){ titre = 'Avant le coup d\'envoi'; const C = (X.causerieAv || [])[moi], sit = {favori:'On est favoris', egal:'Match équilibré', outsider:'On part outsiders'};
    corps = C ? `<p class="petit" style="margin:6px 0 0">${sit[C.sit]} · causerie « ${esc(TONS.find(t => t[0] === C.ton)[1])} » : <b>${C.remontes}</b> joueur${C.remontes > 1 ? 's' : ''} remonté${C.remontes > 1 ? 's' : ''}, <b>${C.vexes}</b> vexé${C.vexes > 1 ? 's' : ''}.</p>`
      : `<p class="petit mut" style="margin:6px 0 8px">Un mot au groupe avant d'entrer sur le terrain (ou laisse l'adjoint parler et lance le match).</p><div class="tons">${TONS.map(([t, n, d]) => `<button class="el" data-act="causerie" data-t="${t}"><div class="t"><b>${n}</b><span>${d}</span></div></button>`).join('')}</div>`; }
  else if (P.type === 'mi'){ titre = `Mi-temps · ${sc[0]} – ${sc[1]}`; const C = X.causerie[moi];
    corps = C ? `<p class="petit" style="margin:6px 0 0">Causerie « ${esc(TONS.find(t => t[0] === C.ton)[1])} » : <b>${C.remontes}</b> joueur${C.remontes > 1 ? 's' : ''} remonté${C.remontes > 1 ? 's' : ''}, <b>${C.vexes}</b> vexé${C.vexes > 1 ? 's' : ''}${C.vexes ? ` (${C.L.filter(x => x.e <= -1).slice(0, 4).map(x => esc(court(M.joueurs[x.id]))).join(', ')})` : ''}.</p>`
      : `<p class="petit mut" style="margin:6px 0 8px">Causerie : un ton pour tout le groupe. L'effet dépend du score et du caractère de chacun.</p><div class="tons">${TONS.map(([t, n, d]) => `<button class="el" data-act="causerie" data-t="${t}"><div class="t"><b>${n}</b><span>${d}</span></div></button>`).join('')}</div>`; }
  else titre = 'Pause';
  const revoir = P.type === 'but' && !L.replay ? `<button class="btn sec" data-act="revoir">Revoir le but</button>` : '';
  return `<div class="carte panneau"><h2 style="margin:0">${titre}</h2>${L.replay ? '<p class="petit mut" style="margin:4px 0 0">Ralenti…</p>' : ''}${corps}
    <div class="btns" style="margin-top:10px">${revoir}<button class="btn sec" data-act="changements">Changements</button><button class="btn sec" data-act="consignesLive">Consignes</button><button class="btn" data-act="reprendreLive">${P.type === 'mi' ? 'Seconde période' : P.type === 'avant' ? 'Coup d\'envoi' : 'Reprendre'}</button></div></div>`;
}
/* ---------- changements et consignes pendant le match ---------- */
function feuilleChangements(){
  const L = U.live, k = L.k; if (!L.pause) L.pause = {type:'manuel'}; majPanneau(); majControles();
  DMM.notes(X);
  const ligne = (id, poste, act) => { const j = M.joueurs[id], p = X.perf[id] || {}, en = Math.round(X.E[id] ?? 100), c = X.cartons[id];
    return `<button class="el${L.sortant === id ? ' on' : ''}" data-act="${act}" data-j="${id}"><span class="poste ${ligneDe(poste)}">${poste}</span><div class="t"><b>${esc(court(j))}${c ? (c === 'j' ? ' 🟨' : ' 🟥') : ''}${X.blessures.some(b => b.id === id) ? ' ✚' : ''}</b><span>${p.note != null && p.min ? 'note ' + p.note.toFixed(1) + ' · ' : ''}énergie ${en} %</span></div><div class="barre fat"><i style="width:${en}%"></i></div></button>`; };
  const sur = X.sur[k].filter(o => o.id), banc = X.banc[k].filter(id => !X.exclus[k].includes(id) && !X.blessures.some(b => b.id === id));
  const so = L.sortant && X.sur[k].find(o => o.id === L.sortant);
  feuille(`<div class="tete"><div class="t"><h3>Changements</h3><span class="mut petit">Remplacements libres · ${banc.length} sur le banc</span></div><button class="fermer" data-act="fermer">✕</button></div>
    <label class="el"><div class="t"><b>L'adjoint fait les changements</b><span>Fatigue et blessures, quand tu ne t'en occupes pas</span></div><input type="checkbox" data-chg="adjoint" ${X.e[k].manuel ? '' : 'checked'} style="width:22px;height:22px"></label>
    ${so ? `<h4 style="margin:12px 0 4px">Qui remplace ${esc(court(M.joueurs[so.id]))} (${so.poste}) ?</h4><div class="liste">${banc.length ? banc.map(id => { const j = M.joueurs[id];
        return `<button class="el" data-act="faireEntrer" data-j="${id}"><span class="poste ${ligneDe(j.poste)}">${j.poste}</span><div class="t"><b>${esc(court(j))}</b><span>${DMM.niveauA(j, so.poste).toFixed(1)} au poste ${so.poste} · énergie ${Math.round(X.E[id] ?? 100)} %</span></div></button>`; }).join('') : '<p class="vide">Personne sur le banc</p>'}</div>
      <div class="btns" style="margin-top:8px"><button class="btn sec" data-act="choisirSortant" data-j="">Annuler</button></div>`
    : `<h4 style="margin:12px 0 4px">Touche le joueur qui sort</h4><div class="liste">${sur.map(o => ligne(o.id, o.poste, 'choisirSortant')).join('')}</div>`}`);
}
function feuilleConsignes(){
  const L = U.live, k = L.k, e = X.e[k]; if (!L.pause) L.pause = {type:'manuel'}; majPanneau(); majControles();
  const sel = (cle, c) => `<label>${c.nom}<select class="sel" data-chg="consLive" data-k="${cle}">${c.v.map(([v, l]) => `<option value="${v}" ${(e.T[cle] || c.v[0][0]) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
  feuille(`<div class="tete"><div class="t"><h3>Consignes en match</h3><span class="mut petit">Elles s'appliquent dès la reprise</span></div><button class="fermer" data-act="fermer">✕</button></div>
    <h4 style="margin:4px 0 6px">Système</h4><div class="seg defile">${Object.keys(D.FORMATIONS).concat(e.grille ? ['Perso'] : []).map(f => `<button class="${f === e.form ? 'on' : ''}" data-act="systemeLive" data-f="${f}">${f}</button>`).join('')}</div>
    <h4 style="margin:12px 0 6px">Équipe</h4><div class="grille2">${Object.entries(D.CONSIGNES).filter(([, c]) => !c.cpa).map(([cl, c]) => sel(cl, c)).join('')}</div>
    <h4 style="margin:12px 0 6px">Coups de pied arrêtés</h4><div class="grille2">${Object.entries(D.CONSIGNES).filter(([, c]) => c.cpa).map(([cl, c]) => sel(cl, c)).join('')}</div>
    <h4 style="margin:12px 0 6px">Rôles</h4>${X.sur[k].map((o, s) => { const R = D.ROLES[o.poste] || []; if (!o.id || R.length < 2) return ''; return `<div class="slot"><span class="poste ${ligneDe(o.poste)}">${o.poste}</span><span style="flex:1;min-width:0;font-size:.86rem">${esc(court(M.joueurs[o.id]))}</span><select class="sel" style="flex:1.3" data-chg="roleLive" data-s="${s}">${R.map(r => `<option value="${r[0]}" ${o.rid === r[0] ? 'selected' : ''}>${r[1]}</option>`).join('')}</select></div>`; }).join('')}
    ${e.consManu ? '' : `<p class="petit mut" style="margin:10px 0 0">Tant que tu ne changes pas la mentalité, l'adjoint l'ajuste au score en fin de match.</p>`}`);
}
function vueMatch(){
  const L = U.live, m = L.m;
  if (L.fini){ const R = DMM.resume(X);
    return `<div class="carte"><div class="horloge">Terminé</div><div class="score"><div class="eq">${blasonEq(m.dom, 'g')}<span>${esc(nomEq(m.dom))}</span></div><div class="res">${X.score[0]} – ${X.score[1]}</div><div class="eq">${blasonEq(m.ext, 'g')}<span>${esc(nomEq(m.ext))}</span></div></div></div>
      ${X.tab ? `<div class="carte"><h2>Séance de tirs au but</h2><div id="tab">${tabHTML(X.tab, U.live.tabVu)}</div></div>` : ''}
      ${(X.clips || []).length ? `<div class="carte"><h2>Revoir les buts</h2><div class="chips">${X.clips.map((c, i) => `<button class="chip" data-act="clipLive" data-i="${i}">▶ ${esc(c.m || '')} ${esc(court(M.joueurs[c.j]))}</button>`).join('')}</div></div>` : ''}
      <div class="cols"><div><div class="carte"><h2>Le match</h2><div id="evs">${evsHTML()}</div></div>${statsHTML(R, m)}</div><div>${notesHTML(R, m)}</div></div>
      <button class="btn plein" data-act="apresMatch">Continuer</button>`; }
  const sc = scoreLive();
  return `<div class="cols direct"><div><div class="carte"><div class="tab-score">${blasonEq(m.dom, 'p')}<b class="n">${esc(nomEq(m.dom))}</b><b class="res" id="scoreLive">${sc[0]} – ${sc[1]}</b><b class="n d">${esc(nomEq(m.ext))}</b>${blasonEq(m.ext, 'p')}</div>
      ${m.coupe ? `<div class="petit mut" style="text-align:center">${esc((M.coupes[m.coupe] || {}).nom || 'Coupe')} · ${esc(m.lib || '')} · tirs au but si égalité</div>` : ''}<div class="horloge" id="horloge">${horlogeLive()}</div>
      <canvas id="terrain" role="img" aria-label="Terrain vu de dessus : les 22 joueurs et le ballon en direct"></canvas>
      <div class="legende"><span id="porteur">&nbsp;</span><span class="mut">${L.k === 0 ? 'Ton équipe : maillots foncés' : 'Ton équipe : maillots clairs'}</span></div></div>
    <div id="panneau">${panneauHTML()}</div>
    <div class="carte"><div class="btns ctl" id="controles">${controlesHTML()}</div></div></div>
    <div><div class="carte"><h2>Le match</h2><div id="evs">${evsHTML()}</div></div></div></div>`;
}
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
  feuille(`<div class="tete"><div class="t"><h3>${esc(nomEq(m.dom))} ${R.score[0]} – ${R.score[1]} ${esc(nomEq(m.ext))}${tabTxt(R)}</h3><span class="mut petit">${m.coupe ? esc(libMatch(m)) : `${pouleLib(m.poule)} · ${m.journee}e journée`}</span></div><button class="fermer" data-act="fermer">✕</button></div>
    ${R.clips && R.clips.length ? `<div class="chips" style="margin-bottom:8px">${R.clips.map((c, i) => `<button class="chip" data-act="clip" data-id="${m.id}" data-i="${i}">▶ ${esc(c.m || '')} ${esc(court(M.joueurs[c.j]))}</button>`).join('')}</div>` : ''}
    ${R.tab ? `<div style="margin-bottom:8px">${tabHTML(R.tab, null, m)}</div>` : ''}
    ${ev.length ? ev.map(e => `<div class="ev${e.k === 1 ? ' d' : ''}"><span class="m">${e.min}'</span><span class="ic">${e.but ? '⚽' : e.carton === 'j' ? '🟨' : '🟥'}</span><span>${esc(nomJ(M.joueurs[e.j]))}</span></div>`).join('') : '<p class="vide">Aucun but</p>'}
    ${R.stats ? statsHTML(R, m) : ''}`);
}

/* ---------- effectif et fiche joueur ---------- */
const ORDRE_P = Object.keys(D.POSTES);
function vueEffectif(){
  const e = moiE(), F = D.formation(e), tit = new Set(e.tit), banc = new Set(e.banc);
  const L = e.effectif.map(id => M.joueurs[id]).filter(Boolean).sort((a, b) => ORDRE_P.indexOf(a.poste) - ORDRE_P.indexOf(b.poste) || DM.note(b) - DM.note(a));
  return `<div class="carte"><h2>Effectif <span class="mut">${L.length} joueurs</span></h2><div class="liste">${L.map(j => {
    const st = j.bless ? `<span class="etat bl" title="${esc(j.bless.nom)}">✚ ${Math.ceil(j.bless.jours / 7)} sem.</span>` : j.susp ? `<span class="etat su">S ${j.susp.n}</span>` : DM.absent(M, j) ? `<span class="etat su" title="${esc(j.abs.r)}">Abs.</span>` : j.jeune ? '<span class="etat je">J</span>' : j.reclame ? '<span class="etat bl" title="Il réclame du temps de jeu">Râle</span>' : '';
    const n = DM.note(j), role = tit.has(j.id) ? 'Titulaire' : banc.has(j.id) ? 'Remplaçant' : '';
    return `<button class="el" data-act="joueur" data-j="${j.id}"><span class="num">${j.num}</span><span class="poste ${ligneDe(j.poste)}">${j.poste}</span><div class="t"><b>${esc(nomJ(j))}${j.mute === M.saison ? ' <span class="mut petit">muté</span>' : ''}</b><span>${j.age} ans · ${esc(j.metier)}${role ? ' · ' + role : ''}${j.entrS != null ? ` · entr. ${j.entrS}/2` : ''}</span></div>${st}<div class="barre fat" title="Énergie"><i style="width:${j.energie}%"></i></div><span class="note ${classeNote(n)}">${n.toFixed(1)}</span></button>`; }).join('')}</div></div>
    <p class="petit mut">Note sur 20 au poste habituel. Barre : énergie (elle remonte pendant la semaine). « entr. » : séances suivies cette semaine sur 2 (forme du jour et progression). Abs. : absent ce dimanche (travail, examens, famille).</p>`;
}
function ficheJoueur(id){
  const j = M.joueurs[id]; if (!j) return;
  const groupes = ['Technique', 'Mental', 'Physique', 'Gardien'].filter(g => g !== 'Gardien' || j.poste === 'G');
  const P = D.POIDS[j.poste] || {}, cles = new Set(Object.keys(P).filter(k => P[k] >= 3));
  const postes = ORDRE_P.map(p => [p, DMM.niveauA(j, p)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const s = j.s, moyN = s.j ? (s.notes / s.j).toFixed(2) : '–';
  const e = moiE(), estJeune = !!j.jeune, dansGroupe = e.effectif.includes(id);
  feuille(`<div class="tete"><span class="num" style="font-size:1rem">${j.num || ''}</span><div class="t"><h3>${esc(nomJ(j))}</h3><span class="mut petit">${D.POSTES[j.poste].nom} · ${j.age} ans · ${esc(j.metier)}</span></div><button class="fermer" data-act="fermer">✕</button></div>
    <div class="ligne" style="flex-wrap:wrap;gap:6px;margin-bottom:10px">${postes.map(([p, v]) => `<span class="chip">${p} ${v.toFixed(1)}</span>`).join('')}<span class="chip">Potentiel <span class="etoiles">${etoiles(j.cache.pot)}</span></span><span class="chip">Énergie ${Math.round(j.energie)} %</span>${j.moral != null ? `<span class="chip">Moral ${j.moral >= 70 ? 'excellent' : j.moral >= 55 ? 'bon' : j.moral >= 40 ? 'moyen' : 'bas'}</span>` : ''}${j.entr != null ? `<span class="chip">Entraînement ${Math.round(j.entr * 100)} %</span>` : ''}</div>
    ${DM.absent(M, j) ? `<p style="color:var(--moyen);margin:0 0 8px">Absent dimanche : ${esc(j.abs.r)}</p>` : ''}${j.reclame ? `<p style="color:var(--mauvais);margin:0 0 8px">Il n'a presque pas joué depuis ${j.attente} matchs et réclame du temps de jeu.</p>` : ''}
    ${j.bless ? `<p style="color:var(--mauvais);margin:0 0 8px">✚ ${esc(j.bless.nom)} : encore ${j.bless.jours} jours</p>` : ''}${j.susp ? `<p style="color:var(--moyen);margin:0 0 8px">Suspendu ${j.susp.n} match${j.susp.n > 1 ? 's' : ''} (${esc(j.susp.r)})</p>` : ''}
    ${groupes.map(g => `<h4 style="margin:10px 0 4px">${g}</h4><div class="attrs">${D.ATTRS.filter(a => a[2] === g).map(([k, nom]) => { const v = j.a[D.ATTRS.findIndex(a => a[0] === k)]; return `<div class="attr ${cles.has(k) ? 'c' : ''}"><span>${nom}</span><b class="${classeAttr(v)}">${v}</b></div>`; }).join('')}</div>`).join('')}
    <h4 style="margin:12px 0 4px">Saison</h4><p class="mut" style="margin:0">${s.j} match${s.j > 1 ? 's' : ''} (${s.tit} titulaire) · ${s.b} but${s.b > 1 ? 's' : ''} · ${s.pd} passe${s.pd > 1 ? 's' : ''} déc. · ${s.min} min · note moyenne ${moyN} · ${s.cj} jaune${s.cj > 1 ? 's' : ''}${s.cr ? ` · ${s.cr} rouge` : ''}</p>
    ${dansGroupe && !estJeune ? `<div class="btns" style="margin-top:12px"><button class="btn sec" data-act="liberer" data-j="${id}">Libérer (il part dans un autre club)</button></div>` : ''}
    ${estJeune ? `<div class="btns" style="margin-top:12px">${dansGroupe ? '' : `<button class="btn sec" data-act="convoquer" data-j="${id}">Convoquer pour le prochain match</button>`}<button class="btn" data-act="integrer" data-j="${id}">Intégrer aux seniors</button></div>` : ''}`);
}

/* ---------- tactique ---------- */
/* v191 : carte tactique. Le terrain est vu de haut, on attaque vers le haut ; chaque place est une case de la grille (DMD.CASES).
   Mode « joueurs » : touche une place puis une autre (ou un joueur du banc) pour échanger ; touche deux fois pour le rôle.
   Mode « placer » : touche une place puis une case libre pour la déplacer (le système devient « Perso »). */
const TAC = {sel:null, mode:'joueurs'};
const RANG_G = {G:90.5, D:74.5, DM:60, M:45.5, AM:31, ST:16.5}, COL_G = {L:11, CL:30, C:50, CR:70, R:89}, COL_ST = {CL:34, C:50, CR:66};
const posCase = c => { if (c === 'G') return [50, RANG_G.G]; const [l, col] = c.split('-'); return [(l === 'ST' ? COL_ST : COL_G)[col], RANG_G[l]]; };
const TERRAIN_SVG = `<svg class="lignes" viewBox="0 0 68 105" preserveAspectRatio="none" aria-hidden="true"><rect x="1" y="1" width="66" height="103"/><path d="M1 52.5H67"/><ellipse cx="34" cy="52.5" rx="9.15" ry="9.15"/>
  <rect x="13.85" y="1" width="40.3" height="16.5"/><rect x="24.85" y="1" width="18.3" height="5.5"/><rect x="13.85" y="87.5" width="40.3" height="16.5"/><rect x="24.85" y="98.5" width="18.3" height="5.5"/><circle cx="34" cy="52.5" r=".6" class="pt"/><circle cx="34" cy="11" r=".5" class="pt"/><circle cx="34" cy="94" r=".5" class="pt"/></svg>`;
const noteCl = v => v >= 13 ? 'n4' : v >= 10.5 ? 'n3' : v >= 8.5 ? 'n2' : 'n1';
const nomsPlaces = (e, L) => L.map(i => e.tit[i] ? court(M.joueurs[e.tit[i]]) : '?').join(' et ');
function texteSyn(e, x){ return x.txt.replace('{a}', nomsPlaces(e, x.a || [x.i])).replace('{b}', nomsPlaces(e, x.b || [x.j])); }
function vueTactique(){
  const e = moiE(), NA = DMM.niveauA;
  DM.verifierCompo(M, e.id); DM.initTactique(M, e);
  const F = D.formation(e), C = D.cellules(e), em = DM.equipeMatch(M, e.id), S = DMM.synergies(em), niv = DMM.niveauEquipe(M, em), sel = TAC.sel, placer = TAC.mode === 'placer';
  const pris = new Set(C), selPoste = sel != null && F[sel] ? F[sel][0] : null;
  /* liens d'automatismes entre voisins */
  const liens = placer ? '' : S.liens.map(([i, j, v]) => { const [x1, y1] = posCase(C[i]), [x2, y2] = posCase(C[j]); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${v >= 0.72 ? "fort" : v >= 0.5 ? "moyen" : "faible"}"/>`; }).join('');
  const jetons = C.map((c, i) => { const [x, y] = posCase(c), id = e.tit[i], j = id && M.joueurs[id], p = F[i][0], R = DMM.roleDe(p, (e.roles || [])[i]), v = j ? NA(j, p) : 0;
    return `<button class="tok${sel === i ? ' sel' : ''}" style="left:${x}%;top:${y}%" data-act="tacSlot" data-i="${i}" aria-label="${esc(D.POSTES[p].nom)} : ${j ? esc(nomJ(j)) : 'place vide'}">
      <span class="rond ${ligneDe(p)}">${j ? v.toFixed(1) : '?'}</span><span class="nm">${j ? esc(j.n) : 'Vide'}</span><span class="rl">${R ? esc(roleCourt(R)) : p}</span></button>`; }).join('');
  const cases = placer && sel != null && sel > 0 ? D.CASES.filter(c => c !== 'G' && !pris.has(c)).map(c => { const [x, y] = posCase(c); return `<button class="case" style="left:${x}%;top:${y}%" data-act="tacCase" data-c="${c}" aria-label="Déplacer ici (${D.posteCase(c)})">${D.posteCase(c)}</button>`; }).join('') : '';
  /* bandeau de la place choisie */
  let info = `<p class="petit mut tac-aide">${placer ? 'Touche une place, puis une case libre pour la déplacer. Le gardien reste dans les buts.' : 'Touche un joueur puis un autre (ou un remplaçant) pour les échanger. Touche-le deux fois pour son rôle et ses consignes.'}</p>`;
  if (sel != null && F[sel]){ const id = e.tit[sel], j = id && M.joueurs[id], R = DMM.roleDe(F[sel][0], (e.roles || [])[sel]);
    info = `<div class="tac-info"><span class="poste ${ligneDe(F[sel][0])}">${F[sel][0]}</span><div class="t"><b>${j ? esc(nomJ(j)) : 'Place vide'}</b><span>${R ? esc(R[1]) : ''}${j ? ` · ${NA(j, F[sel][0]).toFixed(1)} à ce poste` : ''}</span></div>
      <button class="btn sec" data-act="role" data-i="${sel}">Rôle</button><button class="fermer" data-act="tacSlot" data-i="-1" aria-label="Annuler">✕</button></div>`; }
  /* banc et réserve */
  const autres = e.effectif.filter(id => !e.tit.includes(id)).map(id => M.joueurs[id]).filter(Boolean)
    .sort((a, b) => ((e.banc.indexOf(a.id) + 1 || 99) - (e.banc.indexOf(b.id) + 1 || 99)) || (DM.dispo(M, b.id) - DM.dispo(M, a.id)) || (selPoste ? NA(b, selPoste) - NA(a, selPoste) : DM.note(b) - DM.note(a)));
  const ligneJ = j => { const ok = DM.dispo(M, j.id), b = e.banc.indexOf(j.id), v = selPoste ? NA(j, selPoste) : DM.note(j);
    const st = j.bless ? `<span class="etat bl">✚</span>` : j.susp && j.susp.n > 0 ? `<span class="etat su">S</span>` : DM.absent(M, j) ? `<span class="etat su">Abs.</span>` : '';
    return `<button class="el tac-j${ok ? '' : ' off'}" data-act="tacJoueur" data-j="${j.id}"${ok ? '' : ' aria-disabled="true"'}><span class="num">${b >= 0 ? 'R' + (b + 1) : ''}</span><span class="poste ${ligneDe(j.poste)}">${j.poste}</span><div class="t"><b>${esc(nomJ(j))}</b><span>${j.age} ans · énergie ${Math.round(j.energie ?? 100)} %</span></div>${st}<span class="note ${noteCl(v)}">${v.toFixed(1)}</span></button>`; };
  const presets = Object.keys(D.FORMATIONS).concat(e.grille ? ['Perso'] : []);
  return `<div class="cols tac"><div>
    <div class="carte"><h2>Système <span class="mut">niveau ${niv.toFixed(1)}</span></h2><div class="chips defile-chips">${presets.map(f => `<button class="chip${f === e.form ? ' on' : ''}" data-act="formation" data-f="${f}">${f}</button>`).join('')}</div>
      <div class="seg" style="margin-top:10px"><button class="${placer ? '' : 'on'}" data-act="tacMode" data-m="joueurs">Joueurs</button><button class="${placer ? 'on' : ''}" data-act="tacMode" data-m="placer">Déplacer les places</button></div>
      <div class="tac-terrain${placer ? ' placer' : ''}">${TERRAIN_SVG}<svg class="liens" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${liens}</svg>${cases}${jetons}</div>
      ${info}
      ${placer ? '' : `<div class="tac-leg petit mut"><span><i class="fort"></i>automatismes solides</span><span><i class="moyen"></i>moyens</span><span><i class="faible"></i>à construire</span></div>`}
      <div class="btns" style="margin-top:8px"><button class="btn sec" data-act="compoAuto">Composition auto</button></div></div>
    <div class="carte"><h2>Banc et réserve <span class="mut">${selPoste ? 'niveau au poste ' + selPoste : 'note au poste habituel'}</span></h2><div class="liste">${autres.map(ligneJ).join('') || '<p class="vide">Personne</p>'}</div>
      <p class="petit mut" style="margin:8px 0 0">R1 à R3 : remplaçants (remplacements libres). ${sel != null ? 'Touche un joueur pour le mettre à la place choisie.' : 'Choisis d\'abord une place sur le terrain pour y faire entrer quelqu\'un.'}</p></div>
  </div><div>${carteCoherence(e, S)}
  ${[['Consignes d\'équipe', false], ['Coups de pied arrêtés', true]].map(([t, cpa]) => `<div class="carte"><h2>${t}</h2><div class="grille2">${Object.entries(D.CONSIGNES).filter(([, c]) => !!c.cpa === cpa).map(([k, c]) => `<label>${c.nom}<select class="sel" data-chg="consigne" data-k="${k}">${c.v.map(([v, l]) => `<option value="${v}" ${(e.T[k] || c.v[0][0]) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}</div></div>`).join('')}
  <div class="carte"><h2>Tireurs et capitaine</h2><div class="grille2">${[['pen', 'Penaltys'], ['cf', 'Coups francs'], ['corner', 'Corners'], ['cap', 'Capitaine']].map(([k, l]) => { const cur = k === 'cap' ? e.cap : (e.tireurs || {})[k];
    return `<label>${l}<select class="sel" data-chg="tireur" data-k="${k}">${e.tit.filter(Boolean).map(id => M.joueurs[id]).map(j => `<option value="${j.id}" ${j.id === cur ? 'selected' : ''}>${esc(court(j))}</option>`).join('')}</select></label>`; }).join('')}</div></div>
  ${listeCompo(e)}</div></div>`;
}
/* la composition en liste (accessibilité, choix précis) */
function listeCompo(e){
  const F = D.formation(e), NA = DMM.niveauA, dispo = e.effectif.filter(id => DM.dispo(M, id)).map(id => M.joueurs[id]);
  const opts = (poste, sel, vide) => (vide ? `<option value="">—</option>` : '') + dispo.slice().sort((a, b) => NA(b, poste) - NA(a, poste)).map(j => `<option value="${j.id}" ${j.id === sel ? 'selected' : ''}>${esc(court(j))} · ${j.poste} · ${NA(j, poste).toFixed(1)}</option>`).join('');
  return `<details class="carte"><summary><h2 style="display:inline">Composition en liste</h2></summary>
    ${F.map((f, i) => { const R = DMM.roleDe(f[0], (e.roles || [])[i]), ci = (e.ci || {})[e.tit[i]] || {}, mq = (ci.tir || ci.dri || ci.ombre) ? ' •' : '';
      return `<div class="slot"><span class="poste ${ligneDe(f[0])}">${f[0]}</span><select data-chg="tit" data-i="${i}" aria-label="${D.POSTES[f[0]].nom}">${opts(f[0], e.tit[i], !e.tit[i])}</select><button class="chip role" data-act="role" data-i="${i}" title="Rôle et consignes individuelles">${R ? esc(roleCourt(R)) : '—'}${mq}</button></div>`; }).join('')}
    <h4 style="margin:12px 0 4px">Remplaçants</h4>
    ${[0, 1, 2].map(i => `<div class="slot"><span class="poste">R${i + 1}</span><select data-chg="banc" data-i="${i}" aria-label="Remplaçant ${i + 1}">${opts(M.joueurs[e.banc[i]] ? M.joueurs[e.banc[i]].poste : 'MC', e.banc[i], true)}</select></div>`).join('')}</details>`;
}
/* v191 : cohérence tactique (automatismes, familiarité, duos, consignes) */
function carteCoherence(e, S){
  const pc = v => Math.round(v * 100) + ' %', jg = (t, v, txt, cl) => `<div class="coh"><span>${t}</span><div class="jauge"><i class="${cl}" style="width:${Math.round(borne01(v) * 100)}%"></i></div><b>${txt}</b></div>`;
  const tot = (L, c) => L.reduce((s, x) => s + x[c], 0), pts = L => { const v = tot(L, 'att') + tot(L, 'def'); return (v > 0 ? '+' : '') + String(Math.round(v * 10) / 10).replace('.', ','); };
  const cl = v => v >= 0.72 ? "bon" : v >= 0.5 ? "moyen" : "mauvais";
  /* une ligne par paire (duos) ou par joueur (consignes) : le texte reste au singulier ; le duo ne compte qu'une fois dans le total */
  const lignes = [...S.duos.flatMap(x => (x.paires || [[x.i, x.j]]).map(([i, j]) => ({...x, a:[i], b:[j]}))), ...S.eq, ...S.cons.flatMap(x => (x.a || [x.i]).map(i => ({...x, a:[i]})))]
    .map(x => ({v:x.att + x.def, t:texteSyn(e, x), k:x.att && x.def ? 'jeu' : x.att ? 'attaque' : 'défense'})).sort((a, b) => b.v - a.v);
  const nouv = e.tit.filter(Boolean).filter(id => e.tit.filter(Boolean).some(o => o !== id && (e.liens || {})[DMM.cleLien(id, o)] > 0) === false);
  return `<div class="carte"><h2>Cohérence tactique</h2>
    ${jg('Automatismes', S.auto, pc(S.auto), cl(S.auto))}${jg('Familiarité', S.fam, pc(S.fam), cl(S.fam))}
    ${jg('Duos et équilibre', 0.5 + (tot(S.duos, 'att') + tot(S.duos, 'def') + tot(S.eq, 'att') + tot(S.eq, 'def')) / 8, pts([...S.duos, ...S.eq]), (tot(S.duos, 'att') + tot(S.duos, 'def') + tot(S.eq, 'att') + tot(S.eq, 'def')) >= 0 ? 'bon' : 'mauvais')}
    ${jg('Rôles et consignes', 0.5 + (tot(S.cons, 'att') + tot(S.cons, 'def')) / 6, pts(S.cons), (tot(S.cons, 'att') + tot(S.cons, 'def')) >= 0 ? 'bon' : 'mauvais')}
    ${lignes.length ? `<div class="syn">${lignes.map(x => `<div class="${x.v >= 0 ? 'plus' : 'moins'}"><i>${x.v >= 0 ? '✓' : '✗'}</i><span>${esc(x.t)} <em>${x.k}</em></span></div>`).join('')}</div>` : '<p class="vide">Aucun duo marquant : essaie des rôles complémentaires.</p>'}
    ${nouv.length ? `<p class="petit" style="margin:8px 0 0;color:var(--moyen)">Sans automatismes : ${esc(nouv.map(id => court(M.joueurs[id])).join(', '))}. Ils en gagnent à chaque match joué ensemble.</p>` : ''}
    <p class="petit mut" style="margin:8px 0 0">Les automatismes viennent des matchs joués ensemble. La familiarité baisse quand tu changes de système ou de rôles, puis remonte match après match. Duos, équilibre et consignes changent un peu la réussite des passes et la solidité défensive.</p></div>`;
}
const borne01 = v => Math.max(0, Math.min(1, v));

const ROLE_COURT = {classique:'Classique', relanceur:'Relanceur', axial:'Axial', stoppeur:'Stoppeur', polyvalent:'Polyvalent', defensif:'Défensif', offensif:'Offensif', sentinelle:'Sentinelle',
  recuperateur:'Récupérateur', meneur_recule:'Meneur rec.', relayeur:'Relayeur', projection:'Projection', couloir:'Couloir', interieur:'Intérieur', meneur:'Meneur', soutien:'Soutien',
  debordeur:'Débordeur', renard:'Renard', pivot:'Pivot', profondeur:'Profondeur',
  libero:'Libéro', couverture:'Couverture', inverse:'Lat. intérieur', piston:'Piston', demi:'Demi-déf.', box:'Box-to-box', mezzala:'Mezzala', meneur_excentre:'Meneur exc.', ombre:'Att. de l\'ombre', presseur:'Presseur', excentre:'Excentré', faux9:'Faux 9'};   // v191
const roleCourt = R => ROLE_COURT[R[0]] || R[1];
/* v188 : rôle d'une place du système et consignes individuelles du joueur qui l'occupe */
function rendreGarde(){ const y = window.scrollY; rendre(); window.scrollTo(0, y); }
function feuilleRole(i){
  const e = moiE(), F = D.formation(e), poste = F[i][0], R = D.ROLES[poste] || [], cur = DMM.roleDe(poste, (e.roles || [])[i]), id = e.tit[i], j = id && M.joueurs[id], ci = (e.ci || {})[id] || {};
  const conv = r => j ? r[4].reduce((s, k) => s + DMM.at(j, k), 0) / r[4].length : 0;
  const peutOmbre = ['D', 'M'].includes(ligneDe(poste)) && poste !== 'MOC' && poste !== 'MG' && poste !== 'MD';
  feuille(`<div class="tete"><span class="poste ${ligneDe(poste)}">${poste}</span><div class="t"><h3>${j ? esc(nomJ(j)) : 'Place vide'}</h3><span class="mut petit">${D.POSTES[poste].nom} · place ${i + 1}</span></div><button class="fermer" data-act="fermer">✕</button></div>
    <h4 style="margin:0 0 6px">Rôle</h4><div class="liste">${R.map(r => `<button class="el${cur && cur[0] === r[0] ? ' on' : ''}" data-act="choisirRole" data-i="${i}" data-r="${r[0]}"><div class="t"><b>${esc(r[1])}${cur && cur[0] === r[0] ? ' ✓' : ''}</b><span>${esc(r[2])}</span></div>${j ? `<span class="etoiles" title="Ce que le rôle demande : ${r[4].map(k => (D.ATTRS.find(a => a[0] === k) || [k, k])[1]).join(', ')}">${etoiles(conv(r))}</span>` : ''}</button>`).join('')}</div>
    ${j ? `<h4 style="margin:14px 0 6px">Consignes individuelles</h4><div class="grille2">${Object.entries(D.CONSIGNES_IND).map(([k, c]) => `<label>${c.nom}<select class="sel" data-chg="ci" data-i="${i}" data-k="${k}">${c.v.map(([v, l]) => `<option value="${v}" ${(ci[k] || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}</div>
      ${peutOmbre ? `<label class="el" style="margin-top:8px"><div class="t"><b>Marquer leur meilleur joueur</b><span>Il suit partout dans notre moitié le milieu offensif ou l'attaquant le plus dangereux d'en face (un seul joueur à la fois)</span></div><input type="checkbox" data-act="ombre" data-i="${i}" ${ci.ombre ? 'checked' : ''} style="width:22px;height:22px"></label>` : ''}` : ''}
    <p class="petit mut" style="margin:10px 0 0">Les étoiles disent si le joueur a les qualités du rôle. Le rôle reste attaché à la place, les consignes individuelles suivent le joueur.</p>`);
}

/* ---------- v190 : coupes ---------- */
function vueCoupes(){
  const C = Object.values(M.coupes || {}), id = M.manager.equipe;
  if (!C.length) return `<div class="carte"><p class="vide">Les coupes commencent avec la prochaine saison (partie créée avant la v190).</p></div>`;
  const etat = co => { if (!co.restants.includes(id)){ for (const T of co.tours) for (const mid of T.matchs){ const m = trouverMatch(mid); if (m && (m.dom === id || m.ext === id) && m.res && DM.qualifie(m) !== id) return `éliminé (${T.lib.toLowerCase()})`; } return co.tours.some(T => T.matchs.some(mid => { const m = trouverMatch(mid); return m && (m.dom === id || m.ext === id); }) || T.exempts.includes(id)) ? 'éliminé' : 'pas engagé'; }
    return co.fini ? (co.id === 'cdf' ? 'qualifié pour le 7e tour !' : 'vainqueur !') : 'en course'; };
  const moi = C.filter(co => co.tours.some(T => T.exempts.includes(id) || T.matchs.some(mid => { const m = trouverMatch(mid); return m && (m.dom === id || m.ext === id); })));
  return C.sort((a, b) => moi.includes(b) - moi.includes(a)).map(co => {
    const T = co.tours.slice().reverse(), dern = T.filter(t => t.matchs.some(mid => (trouverMatch(mid) || {}).res))[0], proch = T.find(t => t.matchs.every(mid => !(trouverMatch(mid) || {}).res));
    const lignes = t => t.matchs.map(trouverMatch).filter(Boolean).sort((a, b) => ((b.dom === id || b.ext === id) - (a.dom === id || a.ext === id))).map(m => m.res ? ligneResultat(m)
      : `<div class="el">${blasonEq(m.dom, 'p')}<div class="t"><b>${esc(nomEq(m.dom))} – ${esc(nomEq(m.ext))}</b><span>${fmtDate(M.calendrier[t.sem].date)}</span></div>${blasonEq(m.ext, 'p')}</div>`).join('');
    return `<div class="carte"><h2>${esc(co.nom)} <span class="mut">${moi.includes(co) ? esc(etat(co)) : co.restants.length + ' en course'}</span></h2>
      ${co.fini ? `<p style="margin:0 0 8px">🏆 ${esc(co.vainqueurs.map(x => nomEq(x)).join(', '))}${co.id === 'cdf' ? ' (7e tour)' : ''}</p>` : ''}
      ${proch ? `<h4 style="margin:4px 0">${esc(proch.lib)} · ${fmtDate(M.calendrier[proch.sem].date)}${proch.exempts.length ? ` <span class="mut petit">(${proch.exempts.length} exemptés)</span>` : ''}</h4><div class="liste">${lignes(proch)}</div>` : ''}
      ${dern ? `<h4 style="margin:10px 0 4px">${esc(dern.lib)} : résultats</h4><div class="liste">${lignes(dern)}</div>` : ''}</div>`; }).join('')
    + `<p class="petit mut">Élimination directe sur un match : l'équipe de la plus petite division reçoit ; pas de prolongation, tirs au but en cas d'égalité. Coupe de France : tours régionaux, les derniers qualifiés passent au 7e tour (hors du jeu).</p>`;
}
const trouverMatch = id => { for (const W of M.calendrier) for (const m of W.matchs) if (m.id === id) return m; return null; };

/* ---------- v190 : rapport de l'adjoint sur l'adversaire ---------- */
function feuilleRapport(){
  const m = DM.matchDuJoueur(M); if (!m) return; const R = DM.rapport(M, m), J = id => M.joueurs[id];
  feuille(`<div class="tete">${blasonEq(R.adv)}<div class="t"><h3>${esc(nomEq(R.adv))}</h3><span class="mut petit">Rapport de l'adjoint${R.rang ? ` · ${R.rang}e du classement` : ''} · ${formeHTML(R.forme)}</span></div><button class="fermer" data-act="fermer">✕</button></div>
    <p style="margin:0 0 8px">Système <b>${R.form}</b> · niveau ${R.niveau[1].toFixed(1)} contre ${R.niveau[0].toFixed(1)} pour nous${R.absents ? ` · ${R.absents} absent${R.absents > 1 ? 's' : ''} chez eux` : ''}.</p>
    <div class="grille2" style="margin-bottom:8px">${R.consignes.concat(R.cpa).map(([n, v]) => `<div class="petit"><span class="mut">${esc(n)}</span><br><b>${esc(v)}</b></div>`).join('')}</div>
    ${R.danger.length ? `<h4 style="margin:10px 0 4px">À surveiller</h4><div class="liste">${R.danger.map(id => `<div class="el"><span class="poste ${ligneDe(J(id).poste)}">${J(id).poste}</span><div class="t"><b>${esc(nomJ(J(id)))}</b><span>${DM.note(J(id)).toFixed(1)} · ${J(id).s.b} but${J(id).s.b > 1 ? 's' : ''} cette saison</span></div></div>`).join('')}</div>` : ''}
    <h4 style="margin:10px 0 4px">Conseils</h4><ul style="margin:0;padding-left:18px">${R.conseils.map(c => `<li style="margin:3px 0">${esc(c)}</li>`).join('')}</ul>
    <div class="btns" style="margin-top:12px"><button class="btn sec" data-act="vue" data-v="tactique">Adapter la tactique</button></div>`);
}

/* ---------- v190 : mutations ---------- */
function carteMutations(){
  const per = DM.periodeMutations(M), mu = DM.compteurMutes(M), e = moiE();
  return `<div class="carte"><h2>Mutations <span class="mut">${mu.n}/${DM.MUT.max} cette saison</span></h2>
    <p class="petit mut" style="margin:0 0 8px">${per === 'normale' ? 'Période normale (avant la 1re journée).' : per === 'hors' ? `Hors période : encore ${DM.MUT.hors - mu.hors} muté${DM.MUT.hors - mu.hors > 1 ? 's' : ''} possible${DM.MUT.hors - mu.hors > 1 ? 's' : ''} (jusqu'à fin janvier).` : 'Fermées jusqu\'à l\'été.'} Effectif ${e.effectif.length}/${DM.MUT.effectifMax}. Un joueur peut dire non : un club d'une division au-dessus de la sienne et une place de titulaire le décident.</p>
    <div class="btns"><button class="btn${per === 'fermee' ? ' sec' : ''}" data-act="mercato" data-p="">Chercher des joueurs</button></div></div>`;
}
function feuilleMercato(poste){
  U.posteM = poste ?? U.posteM ?? ''; const L = DM.candidats(M, U.posteM || null), per = DM.periodeMutations(M);
  feuille(`<div class="tete"><div class="t"><h3>Recrutement</h3><span class="mut petit">Joueurs d'autres clubs (même division, en dessous ou une au-dessus)</span></div><button class="fermer" data-act="fermer">✕</button></div>
    <div class="chips" style="margin-bottom:8px">${['', 'G', 'DC', 'DG', 'DD', 'MDC', 'MC', 'MG', 'MD', 'MOC', 'AG', 'AD', 'BU'].map(p => `<button class="chip ${U.posteM === p ? 'on' : ''}" data-act="mercato" data-p="${p}">${p || 'Tous'}</button>`).join('')}</div>
    ${per === 'fermee' ? '<p class="petit" style="color:var(--moyen)">Les mutations sont fermées : reviens cet été.</p>' : ''}
    <div class="liste">${L.length ? L.map(x => `<div class="el"><span class="poste ${ligneDe(x.j.poste)}">${x.j.poste}</span><div class="t"><b>${esc(nomJ(x.j))} · ${x.n.toFixed(1)}</b><span>${x.j.age} ans · ${x.e.div} · ${esc(nomEq(x.e.id))}</span></div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px;flex:none"><span class="petit" style="font-weight:700;color:${x.p >= 0.5 ? 'var(--bon)' : x.p >= 0.25 ? 'var(--moyen)' : 'var(--mauvais)'}">${Math.round(x.p * 100)} % · ${x.frais} €</span>
      ${x.refuse ? '<span class="mut petit">a dit non</span>' : `<button class="btn sec" style="min-height:32px;padding:0 12px" data-act="recruter" data-j="${x.j.id}" ${per === 'fermee' ? 'disabled' : ''}>Proposer</button>`}</div></div>`).join('') : '<p class="vide">Personne d\'intéressant à ce poste</p>'}</div>
    <p class="petit mut" style="margin:8px 0 0">Le pourcentage : chance qu'il accepte (division, place de titulaire, réputation du club, âge). Frais de mutation payés par le club.</p>`);
}

/* ---------- compétition ---------- */
function vueCompetition(){
  const e = moiE(), cle = U.poule || DM.pouleDe(M, e.id), cles = Object.keys(M.poules).sort((a, b) => DM.ordreDiv(a.split('-')[0]) - DM.ordreDiv(b.split('-')[0]) || a.localeCompare(b));
  const L = DM.classement(M, cle), div = cle.split('-')[0], R = D.MONTEES[div] || {};
  const nb = L.length, monte = div === 'R3' ? 0 : 1, desc = div === 'D4' ? 0 : (R.descend || 0);
  const onglets = `<div class="seg" style="margin-bottom:12px">${[['classement', 'Classement'], ['resultats', 'Résultats'], ['coupes', 'Coupes'], ['calendrier', 'Calendrier'], ['palmares', 'Palmarès']].map(([k, t]) => `<button class="${U.onglet === k ? 'on' : ''}" data-act="onglet" data-o="${k}">${t}</button>`).join('')}</div>`;
  const choix = `<div class="chips" style="margin-bottom:10px">${cles.map(c => `<button class="chip ${c === cle ? 'on' : ''}" data-act="poule" data-c="${c}">${c.replace('-U', '').replace('-', ' ')}</button>`).join('')}</div>`;
  if (U.onglet === 'calendrier'){
    const id = e.id, L2 = M.calendrier.map(W => W.matchs.find(m => m.dom === id || m.ext === id) ? [W, W.matchs.find(m => m.dom === id || m.ext === id)] : null).filter(Boolean);
    return onglets + `<div class="carte"><h2>${esc(nomEq(id))}</h2><div class="liste">${L2.map(([W, m]) => { const dom = m.dom === id, adv = dom ? m.ext : m.dom, r = m.res;
      const res = r ? (dom ? r.score : r.score.slice().reverse()) : null, c = res ? (res[0] > res[1] ? 'var(--bon)' : res[0] < res[1] ? 'var(--mauvais)' : 'var(--moyen)') : '';
      return `<div class="el" ${r ? `data-act="voirMatch" data-id="${m.id}" style="cursor:pointer"` : ''}>${blasonEq(adv, 'p')}<div class="t"><b>${dom ? '' : '@ '}${esc(nomEq(adv))}</b><span>${fmtDate(W.date)} · ${m.coupe ? esc(libMatch(m)) : 'J' + m.journee}</span></div><div class="d" style="font-weight:750;color:${c}">${res ? res.join(' – ') + (r.tab ? ' tab' : '') : ''}</div></div>`; }).join('')}</div></div>`;
  }
  if (U.onglet === 'resultats'){
    let s = M.semaine - 1; while (s >= 0 && !M.calendrier[s].matchs.some(m => m.poule === cle)) s--;
    const W = s >= 0 ? M.calendrier[s] : null, Ms = W ? W.matchs.filter(m => m.poule === cle) : [];
    return onglets + choix + `<div class="carte"><h2>${pouleLib(cle)}${W ? ' · ' + fmtDate(W.date) : ''}</h2>${Ms.length ? Ms.map(ligneResultat).join('') : '<p class="vide">Pas encore de résultat</p>'}</div>`;
  }
  if (U.onglet === 'coupes') return onglets + vueCoupes();
  if (U.onglet === 'palmares'){
    const P = M.palmares.slice().reverse();
    return onglets + `<div class="carte"><h2>Champions et coupes</h2>${P.length ? `<div class="liste">${P.map(p => `<div class="el"><div class="t"><b>${p.coupe ? '🏆 ' : ''}${esc(p.nom)}</b><span>${p.coupe ? esc(((DM.COUPES.find(c => c.id === p.coupe) || {}).nom || 'Coupe') + (p.coupe === 'cdf' ? ' (qualifiés pour le 7e tour)' : '')) : pouleLib(p.poule)} · ${lab(p.saison)}</span></div></div>`).join('')}</div>` : '<p class="vide">Le palmarès se remplit à la fin de la première saison</p>'}</div>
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
    <div>${carteMutations()}<div class="carte"><h2>Réglages</h2><div class="grille2"><label>Apparence<select class="sel" data-chg="mode">${[['vest', 'Vestiaire (sombre)'], ['auto', 'Classique automatique'], ['clair', 'Classique clair'], ['sombre', 'Classique sombre']].map(([v, l]) => `<option value="${v}" ${(document.documentElement.classList.contains('vest') ? 'vest' : window.Themes && Themes.modeJeu ? Themes.modeJeu() : 'auto') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>Vitesse du direct<select class="sel" data-chg="vit">${VITESSES.map(v => `<option value="${v}" ${vitesse() === v ? 'selected' : ''}>×${String(v).replace('.', ',')} (≈ ${(3 / v).toLocaleString('fr-FR')} min)</option>`).join('')}</select></label></div>
      <label class="el"><div class="t"><b>Temps forts seulement</b><span>Le direct saute les phases sans danger</span></div><input type="checkbox" data-chg="tf" ${REG.tempsForts ? 'checked' : ''} style="width:22px;height:22px"></label>
      <label class="el"><div class="t"><b>L'adjoint fait les changements</b><span>Fatigue et blessures ; tu peux toujours changer toi-même</span></div><input type="checkbox" data-chg="adjoint" ${REG.adjoint !== false ? 'checked' : ''} style="width:22px;height:22px"></label></div>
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
  vitesse:() => { REG.vitesse = VITESSES[(VITESSES.indexOf(vitesse()) + 1) % VITESSES.length]; regler(); majControles(); },
  finMatch:() => { if (U.live && !U.live.fini) passerFin(); },
  /* v188 : contrôle en match */
  pauseLive:() => { const L = U.live; if (!L || L.pause) return; L.pause = {type:'manuel'}; majPanneau(); majControles(); },
  reprendreLive:() => reprendre(),
  tempsForts:() => { const L = U.live; if (!L) return; L.tf = !L.tf; REG.tempsForts = L.tf; regler(); majControles(); toast(L.tf ? 'Temps forts : les phases sans danger sont sautées' : 'Match complet'); },
  changements:() => { if (U.live){ U.live.sortant = null; feuilleChangements(); } },
  consignesLive:() => { if (U.live) feuilleConsignes(); },
  choisirSortant:d => { U.live.sortant = d.j || null; feuilleChangements(); },
  faireEntrer:d => { const L = U.live, r = DMM.remplacerManuel(X, L.k, L.sortant, d.j); toast(r.msg); L.sortant = null; L.nev = -1; feuilleChangements(); majTexte(); },
  systemeLive:d => { DMM.systemeMatch(X, U.live.k, d.f); toast(`Système ${d.f} : chacun à sa meilleure place`); feuilleConsignes(); },
  causerie:d => { const L = U.live, C = DMM.causerie(X, L.k, d.t, L.pause && L.pause.type === 'avant' ? 'avant' : 'mi'); if (C) majPanneau(); },
  clipLive:d => revoirClip({...U.live.m, res:{clips:X.clips}}, +d.i),
  clip:d => { let m = null; for (const W of M.calendrier) for (const x of W.matchs) if (x.id === d.id) m = x; if (m) revoirClip(m, +d.i); },
  clipEncore:() => { if (CLIP && CLIP.rejouer) CLIP.rejouer(); },
  rapport:d => feuilleRapport(),
  mercato:d => feuilleMercato(d.p),
  recruter:d => { const r = DM.recruter(M, d.j); toast(r.msg); sauver(); feuilleMercato(); if (U.vue === 'club') rendreGarde(); },
  liberer:d => { const j = M.joueurs[d.j]; if (!j || !confirm(`Libérer ${nomJ(j)} ? Il partira dans un autre club.`)) return; const r = DM.liberer(M, d.j); toast(r.msg); if (r.ok){ fermerFeuille(); sauver(); rendre(); } },
  revoir:() => { const L = U.live; if (!L || !L.pause || !L.pause.ev) return; const ev = L.pause.ev; L.replay = {t0:ev.tc - 9, t1:ev.tc + 2.5, td:ev.tc - 9}; majPanneau(); },
  apresMatch:async () => { U.live = null; await continuerSemaine(); },
  joueur:d => ficheJoueur(d.j),
  lireMsg:d => { const x = M.boite.find(b => b.id === d.id); if (!x) return; x.lu = true; feuille(`<div class="tete"><div class="t"><h3>${esc(x.titre)}</h3><span class="mut petit">${x.date ? fmtDate(x.date) : ''}</span></div><button class="fermer" data-act="fermer">✕</button></div><p class="msg">${esc(x.corps)}</p>`); },
  voirMatch:d => voirMatch(d.id),
  formation:d => { const e = moiE(); if (e.form === d.f) return; if (d.f === 'Perso' && !e.grille) return; e.form = d.f; e.roles = []; TAC.sel = null; DM.compoAuto(M, e.id); sauver(); rendreGarde();
    toast(`Système ${d.f} : composition refaite, rôles par défaut${DMM.famTactique(e) < 0.7 ? ' ; l\'équipe doit l\'apprendre' : ''}`); },
  /* v191 : carte tactique */
  tacMode:d => { TAC.mode = d.m; TAC.sel = null; rendreGarde(); },
  tacSlot:d => { const e = moiE(), i = +d.i;
    if (i < 0){ TAC.sel = null; return rendreGarde(); }
    if (TAC.mode === 'placer'){ if (i === 0){ toast('Le gardien reste dans les buts'); TAC.sel = null; } else TAC.sel = TAC.sel === i ? null : i; return rendreGarde(); }
    if (TAC.sel == null){ TAC.sel = i; return rendreGarde(); }
    if (TAC.sel === i){ TAC.sel = null; rendreGarde(); return feuilleRole(i); }
    const a = TAC.sel; [e.tit[a], e.tit[i]] = [e.tit[i], e.tit[a]]; TAC.sel = null; DM.tireursAuto(M, e); sauver(); rendreGarde(); },
  tacCase:d => { const e = moiE(), i = TAC.sel; if (i == null || i === 0) return; const C = D.cellules(e).slice(); if (C.includes(d.c)) return;
    const avant = D.posteCase(C[i]); C[i] = d.c; e.grille = C; e.form = 'Perso'; e.roles = e.roles || []; if (D.posteCase(d.c) !== avant) e.roles[i] = undefined;
    sauver(); rendreGarde(); toast(`Place déplacée : ${D.POSTES[D.posteCase(d.c)].nom.toLowerCase()} (système perso)`); },
  tacJoueur:d => { const e = moiE(), i = TAC.sel, id = d.j; if (i == null) return ficheJoueur(id);
    if (!DM.dispo(M, id)) return toast('Ce joueur n\'est pas disponible');
    const ancien = e.tit[i], b = e.banc.indexOf(id); e.tit[i] = id; if (b >= 0){ if (ancien) e.banc[b] = ancien; else e.banc.splice(b, 1); }
    TAC.sel = null; DM.verifierCompo(M, e.id); DM.tireursAuto(M, e); sauver(); rendreGarde(); toast(`${court(M.joueurs[id])} entre${ancien ? ` à la place de ${court(M.joueurs[ancien])}` : ''}`); },
  role:d => feuilleRole(+d.i),
  choisirRole:d => { const e = moiE(); e.roles = e.roles || []; e.roles[+d.i] = d.r; sauver(); feuilleRole(+d.i); rendreGarde(); },
  ombre:d => { const e = moiE(), id = e.tit[+d.i]; if (!id) return; e.ci = e.ci || {}; const on = !(e.ci[id] && e.ci[id].ombre);
    for (const k of Object.keys(e.ci)) if (e.ci[k]) delete e.ci[k].ombre; if (on) e.ci[id] = {...(e.ci[id] || {}), ombre:true}; sauver(); feuilleRole(+d.i); rendreGarde(); },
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
  ci:(el) => { const e = moiE(), id = e.tit[+el.dataset.i]; if (!id) return; e.ci = e.ci || {}; const c = {...(e.ci[id] || {})}; if (el.value) c[el.dataset.k] = el.value; else delete c[el.dataset.k]; e.ci[id] = c; sauver(); rendreGarde(); },
  tireur:(el) => { const e = moiE(); if (el.dataset.k === 'cap') e.cap = el.value; else e.tireurs[el.dataset.k] = el.value; sauver(); },
  mode:(el) => { const v = el.value === 'vest', H = document.documentElement;   // v191 : habillage vestiaire (sombre imposé) ou classique (clair, sombre ou automatique)
    try{ localStorage.setItem('dm27:habillage', v ? 'vestiaire' : 'classique'); }catch{}
    H.classList.toggle('vest', v); const mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', v ? '#0b1424' : '#1f150f');
    if (!v && window.Themes && Themes.choisirModeJeu) Themes.choisirModeJeu(el.value === 'auto' ? null : el.value); },
  vit:(el) => { REG.vitesse = +el.value; regler(); },
  tf:(el) => { REG.tempsForts = el.checked; regler(); },
  adjoint:(el) => { REG.adjoint = el.checked; regler(); if (U.live && X) X.e[U.live.k].manuel = !el.checked; },
  consLive:(el) => { DMM.consigneMatch(X, U.live.k, el.dataset.k, el.value); toast('Consigne appliquée'); },
  roleLive:(el) => { DMM.roleMatch(X, U.live.k, +el.dataset.s, el.value); toast('Rôle appliqué'); },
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
window.DMU = {etat:() => ({M, EMP, U, X}), rendre, detourer};
})();
