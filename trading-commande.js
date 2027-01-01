// mon-ecran-version: 660ca5e5
/* Page Trading : télécommande des robots (v239, étape 1 : consulter, mettre en pause, arrêter ; maquette « Télécommande et graphiques », validée le 01/01/2027).
   Le serveur (/opt/telecommande/telecommande.py 1.0) n'accepte qu'une liste fermée de phrases ; PERMIS en est la copie : si l'une change, changer l'autre. Ni achat, ni vente, ni remise en route d'un robot réel ici.
   Le code « kt1-… » (commande « telecommande code ») se colle une fois et reste sur l'appareil (« robots:tele ») : jamais dans le dépôt, la synchronisation ou la sauvegarde.
   Du code sortent deux adresses ntfy et deux clés AES-256-GCM (demandes, réponses). Une demande n'est valable que 60 secondes et ne sert qu'une fois. */
const Commande = (() => {
const LS = {get(k, d){ try{ return JSON.parse(localStorage.getItem(k)) ?? d; }catch{ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch{ return false; } }, del(k){ try{ localStorage.removeItem(k); }catch{} }};
const BON = /^kt1-[A-Za-z0-9_-]{43}$/, NTFY = 'https://ntfy.sh', enc = new TextEncoder();
const LIRE = {tous:[['robots etat', 'État'], ['duel', 'Duel'], ['duel semaine', 'Semaine passée'], ['releve', 'Relevé'], ['telecommande journal', 'Mes actions']],
  1:[['robot1 etat', 'État'], ['robot1 ordres', 'Ordres'], ['robot1 decisions', 'Décisions'], ['robot1 resultats', 'Résultats'], ['robot1 regles', 'Règles']], 2:[['robot2 etat', 'État'], ['robot2 ordres', 'Ordres'], ['robot2 regles', 'Règles']],
  m:[['robotm etat', 'État'], ['robotm ordres', 'Ordres'], ['robotm bilan', 'Bilan'], ['robotm regles', 'Règles']], 3:[['robot3 etat', 'État'], ['robot3 ordres fictif', 'Ordres'], ['robot3 lecon', 'Leçon'], ['robot3 regles', 'Règles']],
  4:[['robot4 etat', 'État'], ['robot4 ordres fictif', 'Ordres'], ['robot4 signaux', 'Signaux'], ['robot4 rebond', 'Rebond'], ['robot4 bilan', 'Bilan'], ['robot4 regles', 'Règles']]};
const AGIR = {'robots stop':'Tout arrêter', 'robot1 stop':'Arrêter', 'robot2 stop':'Arrêter', 'robotm stop':'Arrêter', 'robot1 pause':'Mettre en pause', 'robot3 arreter':'Mettre en pause', 'robot4 arreter':'Mettre en pause', 'robot3 demarrer':'Remettre en route', 'robot4 demarrer':'Remettre en route'};
const PERMIS = new Set([...Object.keys(AGIR), ...Object.values(LIRE).flat().map(x => x[0])]), DELAI = c => (/stop$/.test(c) ? 40 : c === 'robot1 pause' ? 75 : 60) * 1e3;
let CODE = LS.get('robots:tele', ''), K = null, ESSAI = false, QUI = 'tous', VU = '', CONF = '';
if (!BON.test(CODE)) CODE = '';
const EN = new Map(), RES = new Map();      // demandes en cours ; dernière réponse de chaque demande
const possible = () => !!(window.crypto && crypto.subtle && 'DecompressionStream' in window && 'EventSource' in window);

/* ---------- liaison ---------- */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), de64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function cles(code){
  const base = await crypto.subtle.importKey('raw', de64(code.slice(4).replace(/-/g, '+').replace(/_/g, '/') + '='), {name:'HMAC', hash:'SHA-256'}, false, ['sign']), d = t => crypto.subtle.sign('HMAC', base, enc.encode(t));
  const aes = async (t, u) => crypto.subtle.importKey('raw', await d(t), 'AES-GCM', false, [u]);
  return {ordres:'kt-' + hex(await d('adresse des ordres')).slice(0, 40), reponses:'kt-' + hex(await d('adresse des reponses')).slice(0, 40), o:await aes('cle des ordres', 'encrypt'), r:await aes('cle des reponses', 'decrypt')};
}
async function fermer(k, x){ const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:enc.encode('ordre')}, k.o, enc.encode(JSON.stringify(x)))), t = new Uint8Array(12 + c.length); t.set(iv); t.set(c, 12); return 't1:' + b64(t); }
async function ouvrir(k, m){
  if (!m || !m.startsWith('t1:')) return null; const b = de64(m.slice(3)), c = await crypto.subtle.decrypt({name:'AES-GCM', iv:b.slice(0, 12), additionalData:enc.encode('reponse')}, k.r, b.slice(12));
  return JSON.parse(await new Response(new Blob([c]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}
/* envoie une demande et attend SA réponse. Écoute d'abord, envoie ensuite ; relit aussi les derniers messages, au cas où l'écoute en direct ne passe pas */
async function demander(c, k){
  const id = hex(crypto.getRandomValues(new Uint8Array(16))), fin = Date.now() + DELAI(c); let es, minuteur, trouve;
  const rep = new Promise(r => { trouve = r; }), lire = async m => { try{ const x = await ouvrir(k, m); if (x && x.id === id) trouve(x); }catch{} };
  try{
    es = new EventSource(`${NTFY}/${k.reponses}/sse?since=30s`); es.onmessage = e => { try{ lire(JSON.parse(e.data).message); }catch{} };
    await new Promise(r => { es.onopen = r; setTimeout(r, 1500); });
    let ok = false; try{ ok = (await fetch(`${NTFY}/${k.ordres}`, {method:'POST', body:await fermer(k, {id, t:Date.now() / 1000, c})})).ok; }catch{ throw new Error('envoi'); }
    if (!ok) throw new Error('refus');
    minuteur = setInterval(async () => { try{ for (const l of (await (await fetch(`${NTFY}/${k.reponses}/json?poll=1&since=2m`, {cache:'no-store'})).text()).split('\n')) if (l) lire(JSON.parse(l).message); }catch{} }, 9000);
    return await Promise.race([rep, new Promise((_, x) => setTimeout(() => x(new Error('muet')), fin - Date.now()))]);
  } finally{ if (es) es.close(); clearInterval(minuteur); }
}
const SOUCIS = {
  envoi:c => AGIR[c] ? 'La demande n’a sans doute pas pu partir : vérifie ta connexion. Considère que rien n’a été fait.' : 'La demande n’a pas pu partir : vérifie ta connexion.',
  refus:() => 'ntfy a refusé la demande, rien n’a été fait. Réessaie dans une minute.',
  muet:c => /stop$/.test(c) ? `Pas de réponse : l’arrêt n’est pas confirmé. Recommence, ou tape ${c} dans Termius.` : AGIR[c] ? 'Pas de réponse du serveur. C’est peut-être fait quand même : demande son état avant de recommencer.' : 'Pas de réponse du serveur. Réessaie, ou regarde avec Termius : telecommande etat.'};
async function lancer(c){
  if (!CODE || !PERMIS.has(c) || EN.has(c)) return; CONF = ''; if (AGIR[c]) for (const x of Object.keys(AGIR)) if (c === 'robots stop' || x.split(' ')[0] === c.split(' ')[0]) RES.delete(x); EN.set(c, Date.now()); RES.delete(c); rendre(); let r;
  const q = LS.get('robots:tele-n', null), jour = new Date().toLocaleDateString('fr-CA');
  if (!AGIR[c] && q && q.j === jour && q.n <= 0) r = {ok:false, txt:'Les 80 réponses du jour sont utilisées. Arrêter et mettre en pause marchent toujours.'};
  else try{ r = await demander(c, K = K || await cles(CODE)); if (r.et) Robots.etats(r.et, r.t); if (r.reste != null) LS.set('robots:tele-n', {j:jour, n:r.reste}); }
  catch(e){ r = {ok:false, muet:true, txt:(SOUCIS[e.message] || (() => 'La liaison n’a pas pu se faire. Vérifie le code de la télécommande.'))(c)}; }
  EN.delete(c); RES.set(c, {...r, le:Date.now()}); rendre();
}

/* ---------- morceaux communs ---------- */
const fleche = '<path d="M15 5l-7 7 7 7"/>', haut = t => `<div class="tr-tete rb-tt"><button class="rb-re" type="button" data-aller="robots">${ic(fleche)}Robots</button></div><div class="wrap rbf"><h1>${t}</h1>`;
/* réponse du serveur, ou attente ; c : la demande */
function suite(c, brut){
  if (EN.has(c)) return `<p class="rb-env" role="status"><i></i>${c === 'robot1 pause' ? 'Envoyé. Il confirme en 15 à 60 secondes…' : 'Envoyé, j’attends le serveur…'}</p>`;
  const r = RES.get(c); if (!r) return '';
  return brut && r.ok ? `<pre class="rb-pre" role="status" tabindex="0">${esc(r.txt.replace(/([=-])\1{11,}/g, '$1'.repeat(12)))}</pre>` : `<p class="rb-rep ${r.ok ? 'ok' : 'non'}" role="status"><b>${r.ok ? 'Fait.' : r.muet ? 'Pas confirmé.' : 'Pas fait.'}</b> ${esc(r.txt).replace(/\n/g, '<br>')}</p>`;
}
/* dans la fiche d'un robot : la dernière action, demandée ou faite, même quand sa ligne a disparu de « Agir » */
const derniere = b => Object.keys(AGIR).filter(c => c.split(' ')[0] === 'robot' + b).map(c => suite(c)).join('');
const lierHTML = () => !possible() ? '<p class="tq">Cet appareil est trop ancien pour la télécommande : il faut iOS 16.4 ou plus récent.</p>' : `<section class="card glass lier"><h2>Relier la télécommande</h2><p>Sur le serveur, tape <b>telecommande code</b>, puis colle ici le code affiché. Il permet d’arrêter, de mettre en pause et de consulter tes robots. Il ne permet ni d’acheter, ni de vendre.</p>
    <form id="lierTele"><input id="codeTele" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="kt1-…" aria-label="Code de la télécommande"><button class="btn main" type="submit">Relier</button><p id="teleMsg" aria-live="polite"></p></form></section>`;

/* ---------- arrêter ---------- */
const GARDE = 'Il garde ses cryptos, sans surveiller la baisse. Les ventes de secours déjà posées restent chez Bitvavo.';
const TEXTE = {'robot1 pause':'Il n’achète plus, mais il surveille toujours ses ventes.', 'robots stop':'Plus aucun ordre, ni achat ni vente, pour tous les robots en argent réel. Rien n’est vendu : ils gardent leurs cryptos, sans surveiller la baisse. Les ventes de secours déjà posées restent chez Bitvavo.'};
function bouton(c, x){      // un premier appui demande confirmation, le second envoie
  const stop = /stop$/.test(c), att = EN.has(c);
  return CONF === c ? `<div class="rb-conf"><p class="tq">${TEXTE[c] || `Plus aucun ordre, ni achat ni vente. ${x && !x.mises.length ? 'Il ne détient rien.' : GARDE}`} ${c === 'robots stop' ? 'Pour les' : 'Pour le'} remettre en route, il faudra Termius.</p><div class="rb-2"><button type="button" class="btn" data-conf="">Annuler</button><button type="button" class="btn ${stop ? 'stop' : 'main'}" data-tele="${c}">${AGIR[c]}</button></div></div>` : suite(c) + (att ? '' : `<button type="button" class="btn${c === 'robots stop' ? ' stop gros' : ''}" data-conf="${c}">${c === 'robots stop' ? 'Tout arrêter d’urgence' : AGIR[c]}</button>`);
}
function arreter(){
  const h = haut('Arrêter'); if (!Robots.relie) return h + `${Robots.lierHTML()}</div>`; if (!CODE) return h + `${lierHTML()}</div>`; const T = Robots.resume(), L = T ? T.L.filter(x => x.reel) : [];
  return h + `<p class="de">Arrêter bloque tout ordre, achat comme vente. Pour remettre en route un robot arrêté ou en pause, il faut encore Termius.</p><div class="rb-c fi">${bouton('robots stop')}</div>
    ${L.map(x => { const c = 'robot' + x.b, fini = x.st === 'arret'; return `<div class="rb-c fi"><div class="h"><div><h2>${x.nom}</h2><small>${x.mises.length ? `Détient ${x.mises.map(y => esc(y.nom)).join(' et ')}.` : 'Ne détient rien.'}</small></div><span class="rb-st ${x.st}"><i></i>${TradingCalcul.STATUTS[x.st]}</span></div>
      ${x.mot ? `<p class="tq">${esc(x.mot)}</p>` : ''}${x.b === 1 && x.st !== 'arret' && x.st !== 'pause' ? bouton(c + ' pause', x) : x.b === 1 ? suite(c + ' pause') : ''}${fini ? suite(c + ' stop') : bouton(c + ' stop', x)}${fini || x.st === 'pause' ? `<p class="tq">Pour le remettre en route, dans Termius : <code>${c} reprendre</code></p>` : ''}</div>`; }).join('') || '<p class="tq">Le résumé des robots n’est pas encore arrivé. « Tout arrêter » marche quand même.</p>'}
    <button type="button" class="lk rb-co" data-aller="console">Poser une question au serveur<svg class="rb-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>`;
}

/* ---------- console ---------- */
function consoleHTML(){
  const h = haut('Console'); if (!CODE) return h + `${lierHTML()}</div>`; const L = LIRE[QUI], q = LS.get('robots:tele-n', null), reste = q && q.j === new Date().toLocaleDateString('fr-CA') ? q.n : 80, c = L.some(x => x[0] === VU) ? VU : '', r = RES.get(c);
  return h + `<p class="de">Choisis une question, le serveur répond ici.</p><div class="tr-o clair" role="group" aria-label="Robot">${['tous', 1, 2, 'm', 3, 4].map(b => `<button type="button" data-tqui="${b}" aria-pressed="${String(b) === String(QUI)}">${b === 'tous' ? 'Tous' : TradingCalcul.nomRobot(b)}</button>`).join('')}</div>
    <div class="rb-qs">${L.map(([x, n]) => `<button type="button" class="btn" data-tele="${x}" aria-pressed="${x === c}"${EN.has(x) ? ' disabled' : ''}>${n}</button>`).join('')}</div>
    ${c ? `<div class="rb-s"><div class="tr-h"><h2><code>${c}</code></h2>${r ? `<span class="tq">${new Date(r.le).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'})}</span>` : ''}</div>${suite(c, true)}</div>` : ''}
    <p class="tq">Il reste ${reste} réponse${reste > 1 ? 's' : ''} sur 80 aujourd’hui. Acheter, vendre, remettre en route, les clés et les calculs restent sur Termius.</p><p class="pied"><button type="button" data-tele-oublier>Retirer la télécommande de cet appareil</button></p></div>`;
}

document.addEventListener('click', e => {
  const t = e.target.closest('[data-tele],[data-conf],[data-tqui],[data-tele-oublier]'); if (!t) return; const d = t.dataset;
  if ('teleOublier' in d){ CODE = ''; K = null; VU = ''; RES.clear(); LS.del('robots:tele'); LS.del('robots:tele-n'); toastMsg('Télécommande retirée'); return aller('robots'); }
  if (d.tqui){ QUI = d.tqui; VU = ''; return rendre(); } if ('conf' in d){ CONF = d.conf; return rendre(); }
  if (!AGIR[d.tele]) VU = d.tele; lancer(d.tele);
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'lierTele') return; e.preventDefault(); const c = $('#codeTele').value.trim(), m = $('#teleMsg');
  if (!BON.test(c)){ m.textContent = /^kr-/.test(c) ? 'Ce code est celui du suivi. Il faut celui de « telecommande code », qui commence par kt1-.' : 'Ce code n’a pas la bonne forme : il commence par kt1- et compte 47 caractères.'; return; }
  if (ESSAI) return; ESSAI = true; m.textContent = 'J’essaie la liaison…';
  try{ const k = await cles(c), r = await demander('robots etat', k); if (!LS.set('robots:tele', c)) throw new Error('memoire'); CODE = c; K = k; if (r.et) Robots.etats(r.et, r.t); RES.set('robots etat', {...r, le:Date.now()}); VU = 'robots etat'; QUI = 'tous'; if (r.reste != null) LS.set('robots:tele-n', {j:new Date().toLocaleDateString('fr-CA'), n:r.reste}); toastMsg('Télécommande reliée'); rendre(true); }
  catch(x){ const z = $('#teleMsg'); if (z) z.textContent = x.message === 'memoire' ? 'Cet appareil refuse de garder le code.' : x.message === 'muet' ? 'Le serveur ne répond pas à ce code. Vérifie-le, et que la télécommande tourne : telecommande etat.' : SOUCIS.envoi(''); } ESSAI = false;
});
return {get saisie(){ const i = $('#codeTele'); return ESSAI || !!(i && i.value); }, arreter, console:consoleHTML, suite, get relie(){ return !!CODE; }, permis:c => PERMIS.has(c), derniere, agit:c => AGIR[c] || '', enCours:c => EN.has(c), neuf(){ CONF = ''; for (const c of Object.keys(AGIR)) RES.delete(c); }};
})();
