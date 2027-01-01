// mon-ecran-version: 290248a9
/* Page Trading : télécommande des robots (v239, étape 1 : consulter, mettre en pause, arrêter ; maquette « Télécommande et graphiques », validée le 01/01/2027).
   Le serveur (/opt/telecommande/telecommande.py 3.0) n'accepte qu'une liste fermée de phrases ; PERMIS en est la copie : si l'une change, changer l'autre.
   v241, étape 2 : acheter, vendre et remettre en route (écrans du bas de ce fichier). Ces ordres portent le code personnel à 6 chiffres, vérifié par le serveur et bloqué après 3 erreurs. Il n'est jamais gardé ici : effacé dès l'envoi, ou dès que l'écran est quitté.
   Un ordre a un numéro. Si la connexion tombe, l'appli ne le renvoie jamais : elle demande au serveur ce qu'il est devenu (« telecommande resultat »).
   v240 : demandes envoyées en HTTPS au serveur lui-même (ntfy.sh refuse les messages des pages web depuis le 16/12/2026).
   Le code « kt2-<secret>.<adresse du serveur> » (commande « telecommande code ») se colle une fois et reste sur l'appareil (« robots:tele ») : jamais dans le dépôt, la synchronisation ou la sauvegarde.
   Du secret sortent le chemin de la porte et deux clés AES-256-GCM (demandes, réponses). Une demande n'est valable que 60 secondes et ne sert qu'une fois. */
const Commande = (() => {
const LS = {get(k, d){ try{ return JSON.parse(localStorage.getItem(k)) ?? d; }catch{ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch{ return false; } }, del(k){ try{ localStorage.removeItem(k); }catch{} }};
const BON = /^kt2-([A-Za-z0-9_-]{43})\.([a-z0-9-]+(?:\.[a-z0-9-]+)+)$/, enc = new TextEncoder();
const LIRE = {tous:[['robots etat', 'État'], ['duel', 'Duel'], ['duel semaine', 'Semaine passée'], ['releve', 'Relevé'], ['telecommande journal', 'Mes actions']],
  1:[['robot1 etat', 'État'], ['robot1 ordres', 'Ordres'], ['robot1 decisions', 'Décisions'], ['robot1 resultats', 'Résultats'], ['robot1 regles', 'Règles']], 2:[['robot2 etat', 'État'], ['robot2 ordres', 'Ordres'], ['robot2 regles', 'Règles']],
  m:[['robotm etat', 'État'], ['robotm ordres', 'Ordres'], ['robotm bilan', 'Bilan'], ['robotm regles', 'Règles']], 3:[['robot3 etat', 'État'], ['robot3 ordres fictif', 'Ordres'], ['robot3 lecon', 'Leçon'], ['robot3 regles', 'Règles']],
  4:[['robot4 etat', 'État'], ['robot4 ordres fictif', 'Ordres'], ['robot4 signaux', 'Signaux'], ['robot4 rebond', 'Rebond'], ['robot4 bilan', 'Bilan'], ['robot4 regles', 'Règles']]};
const AGIR = {'robots stop':'Tout arrêter', 'robot1 stop':'Arrêter', 'robot2 stop':'Arrêter', 'robotm stop':'Arrêter', 'robot1 pause':'Mettre en pause', 'robot3 arreter':'Mettre en pause', 'robot4 arreter':'Mettre en pause', 'robot3 demarrer':'Remettre en route', 'robot4 demarrer':'Remettre en route'};
const PERMIS = new Set([...Object.keys(AGIR), ...Object.values(LIRE).flat().map(x => x[0]), 'telecommande pret']), DELAI = c => (/stop$/.test(c) ? 40 : c === 'robot1 pause' ? 75 : 60) * 1e3;
let CODE = LS.get('robots:tele', ''), K = null, ESSAI = false, QUI = 'tous', VU = '', CONF = '';
if (!BON.test(CODE)) CODE = '';
const EN = new Map(), RES = new Map();      // demandes en cours ; dernière réponse de chaque demande
const possible = () => !!(window.crypto && crypto.subtle && 'DecompressionStream' in window);

/* ---------- liaison ---------- */
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))), de64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function cles(code){
  const [, secret, nom] = BON.exec(code), base = await crypto.subtle.importKey('raw', de64(secret.replace(/-/g, '+').replace(/_/g, '/') + '='), {name:'HMAC', hash:'SHA-256'}, false, ['sign']), d = t => crypto.subtle.sign('HMAC', base, enc.encode(t));
  const aes = async (t, u) => crypto.subtle.importKey('raw', await d(t), 'AES-GCM', false, [u]);
  return {porte:`https://${nom}/t/${hex(await d('chemin de la porte')).slice(0, 40)}`, o:await aes('cle des ordres', 'encrypt'), r:await aes('cle des reponses', 'decrypt')};
}
async function fermer(k, x){ const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:enc.encode('ordre')}, k.o, enc.encode(JSON.stringify(x)))), t = new Uint8Array(12 + c.length); t.set(iv); t.set(c, 12); return 't1:' + b64(t); }
async function ouvrir(k, m){
  if (!m || !m.startsWith('t1:')) return null; const b = de64(m.slice(3)), c = await crypto.subtle.decrypt({name:'AES-GCM', iv:b.slice(0, 12), additionalData:enc.encode('reponse')}, k.r, b.slice(12));
  return JSON.parse(await new Response(new Blob([c]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}
const numero = () => hex(crypto.getRandomValues(new Uint8Array(16)));
/* ce que le serveur sait faire (v : 2 ou 3) et où en est le code personnel (cp : ok, sans, bloque), dit par chaque réponse */
let SRV = LS.get('robots:tele-srv', {});
/* envoie une demande ; la réponse revient par la même connexion. plus : ce qui accompagne un ordre (code personnel, prix vu…) */
async function demander(c, k, plus = {}, id = numero()){
  const fin = new AbortController(), m = setTimeout(() => fin.abort(), DELAI(c)); let r, t;
  try{ r = await fetch(k.porte, {method:'POST', body:await fermer(k, {...plus, id, t:Date.now() / 1000, c}), signal:fin.signal, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'}); t = await r.text(); }
  catch{ throw new Error(fin.signal.aborted ? 'muet' : 'envoi'); } finally{ clearTimeout(m); }
  if (!r.ok) throw new Error([403, 404].includes(r.status) ? 'code' : r.status === 429 ? 'trop' : r.status === 504 ? 'muet' : 'serveur');
  const x = await ouvrir(k, t).catch(() => null); if (!x || x.id !== id) throw new Error('code'); SRV = {v:x.v || 2, cp:x.cp || 'sans'}; LS.set('robots:tele-srv', SRV); return x;
}
const SANS = c => /stop$/.test(c) ? ` L’arrêt n’est pas confirmé : recommence, ou tape ${c} dans Termius.` : '';
const SOUCIS = {
  envoi:c => `Le serveur n’a pas pu être joint depuis cet appareil.${SANS(c) || ' Vérifie ta connexion, ou tape telecommande etat dans Termius.'}`,
  code:c => `Le serveur ne reconnaît pas le code de cet appareil : il a sans doute été changé. Retire la télécommande, puis colle le nouveau code.${SANS(c)}`,
  trop:c => `Trop de demandes en une minute. Attends un peu.${SANS(c)}`, serveur:c => `La télécommande ne tourne pas sur le serveur.${SANS(c) || ' Dans Termius : telecommande etat.'}`,
  muet:c => SANS(c) ? `Pas de réponse.${SANS(c)}` : AGIR[c] ? 'Pas de réponse du serveur. C’est peut-être fait quand même : demande son état avant de recommencer.' : 'Pas de réponse du serveur. Réessaie, ou tape telecommande etat dans Termius.'};
async function lancer(c){
  if (!CODE || !PERMIS.has(c) || EN.has(c)) return; CONF = ''; if (AGIR[c]) for (const x of Object.keys(AGIR)) if (c === 'robots stop' || x.split(' ')[0] === c.split(' ')[0]) RES.delete(x); EN.set(c, Date.now()); RES.delete(c); rendre(); let r;
  try{ r = await demander(c, K = K || await cles(CODE)); if (r.et) Robots.etats(r.et, r.t); }
  catch(e){ r = {ok:false, muet:true, txt:(SOUCIS[e.message] || (() => `La demande n’a pas pu être préparée sur cet appareil (${e.name}).${SANS(c)}`))(c)}; }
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
const lierHTML = () => !possible() ? '<p class="tq">Cet appareil est trop ancien pour la télécommande : il faut iOS 16.4 ou plus récent.</p>' : `<section class="card glass lier"><h2>Relier la télécommande</h2><p>Sur le serveur, tape <b>telecommande code</b>, puis colle ici le code affiché. Il permet d’arrêter, de mettre en pause et de consulter tes robots. Pour acheter et vendre, il faudra en plus ton code personnel.</p>
    <form id="lierTele"><input id="codeTele" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="kt2-…" aria-label="Code de la télécommande"><button class="btn main" type="submit">Relier</button><p id="teleMsg" aria-live="polite"></p></form></section>`;

/* ---------- arrêter ---------- */
const GARDE = 'Il garde ses cryptos, sans surveiller la baisse. Les ventes de secours déjà posées restent chez Bitvavo.';
const TEXTE = {'robot1 pause':'Il n’achète plus, mais il surveille toujours ses ventes.', 'robots stop':'Plus aucun ordre, ni achat ni vente, pour tous les robots en argent réel. Rien n’est vendu : ils gardent leurs cryptos, sans surveiller la baisse. Les ventes de secours déjà posées restent chez Bitvavo.'};
function bouton(c, x){      // un premier appui demande confirmation, le second envoie
  const stop = /stop$/.test(c), att = EN.has(c);
  return CONF === c ? `<div class="rb-conf"><p class="tq">${TEXTE[c] || `Plus aucun ordre, ni achat ni vente. ${x && !x.mises.length ? 'Il ne détient rien.' : GARDE}`} ${c === 'robots stop' ? 'Pour les' : 'Pour le'} remettre en route, il faudra ton code personnel.</p><div class="rb-2"><button type="button" class="btn" data-conf="">Annuler</button><button type="button" class="btn ${stop ? 'stop' : 'main'}" data-tele="${c}">${AGIR[c]}</button></div></div>` : suite(c) + (att ? '' : `<button type="button" class="btn${c === 'robots stop' ? ' stop gros' : ''}" data-conf="${c}">${c === 'robots stop' ? 'Tout arrêter d’urgence' : AGIR[c]}</button>`);
}
function arreter(){
  const h = haut('Arrêter'); if (!Robots.relie) return h + `${Robots.lierHTML()}</div>`; if (!CODE) return h + `${lierHTML()}</div>`; const T = Robots.resume(), L = T ? T.L.filter(x => x.reel) : [];
  return h + `<p class="de">Arrêter bloque tout ordre, achat comme vente. Remettre en route demande ton code personnel.</p><div class="rb-c fi">${bouton('robots stop')}</div>
    ${L.map(x => { const c = 'robot' + x.b, fini = x.st === 'arret'; return `<div class="rb-c fi"><div class="h"><div><h2>${x.nom}</h2><small>${x.mises.length ? `Détient ${x.mises.map(y => esc(y.nom)).join(' et ')}.` : 'Ne détient rien.'}</small></div><span class="rb-st ${x.st}"><i></i>${TradingCalcul.STATUTS[x.st]}</span></div>
      ${x.mot ? `<p class="tq">${esc(x.mot)}</p>` : ''}${x.b === 1 && x.st !== 'arret' && x.st !== 'pause' ? bouton(c + ' pause', x) : x.b === 1 ? suite(c + ' pause') : ''}${fini ? suite(c + ' stop') : bouton(c + ' stop', x)}${fini || x.st === 'pause' ? `<button type="button" class="btn" data-aller="reprendre" data-arg="${x.b}">Remettre en route</button>` : ''}</div>`; }).join('') || '<p class="tq">Le résumé des robots n’est pas encore arrivé. « Tout arrêter » marche quand même.</p>'}
    <button type="button" class="lk rb-co" data-aller="console">Poser une question au serveur<svg class="rb-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>`;
}

/* ---------- console ---------- */
function consoleHTML(){
  const h = haut('Console'); if (!CODE) return h + `${lierHTML()}</div>`; const L = LIRE[QUI], c = L.some(x => x[0] === VU) ? VU : '', r = RES.get(c);
  return h + `<p class="de">Choisis une question, le serveur répond ici.</p><div class="tr-o clair" role="group" aria-label="Robot">${['tous', 1, 2, 'm', 3, 4].map(b => `<button type="button" data-tqui="${b}" aria-pressed="${String(b) === String(QUI)}">${b === 'tous' ? 'Tous' : TradingCalcul.nomRobot(b)}</button>`).join('')}</div>
    <div class="rb-qs">${L.map(([x, n]) => `<button type="button" class="btn" data-tele="${x}" aria-pressed="${x === c}"${EN.has(x) ? ' disabled' : ''}>${n}</button>`).join('')}</div>
    ${c ? `<div class="rb-s"><div class="tr-h"><h2><code>${c}</code></h2>${r ? `<span class="tq">${new Date(r.le).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'})}</span>` : ''}</div>${suite(c, true)}</div>` : ''}
    <p class="tq">Les clés, les essais, les calculs et les fichiers restent sur Termius.</p><p class="pied"><button type="button" data-tele-oublier>Retirer la télécommande de cet appareil</button></p></div>`;
}

/* ---------- v241 : acheter, vendre, remettre en route ----------
   Étapes : choix, code (récapitulatif et pavé), envoi, fin. O : l'ordre à l'écran ; il survit à un changement d'écran tant qu'il est en cours, et à une fermeture de l'appli (« robots:tele-ordre », sans le code). */
const CINQ = ['BTC', 'ETH', 'SOL', 'XRP', 'ADA'], MAX = 22.5, MIN = 6, GARDER = 120e3, COCHE = {ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>', non:'<path d="M7 7l10 10M17 7L7 17"/>', flou:'<path d="M12 6v8M12 18v.01"/>'};
const vierge = (v = '', arg = null) => ({v, arg, et:v === 'reprendre' ? 'code' : 'choix', s:'', m:'max', code:'', mot:'', R:null});
let O = vierge();
const nomS = s => TradingCalcul.nomRobot && Robots.NOMS[s] || s, de = n => (/^[AEIOUÉH]/.test(n) ? 'd’' : 'de ') + n, robotDe = b => { const T = Robots.relie && Robots.resume(); return T && T.L.find(x => String(x.b) === String(b)); }, qt = (v, s) => `${v.toLocaleString('fr-FR', {maximumSignificantDigits:4, maximumFractionDigits:8})}\u00a0${s}`;
const surOrdre = () => ['acheter', 'vendre', 'reprendre'].includes(vueActuelle()), dessine = haut => { if (surOrdre()) rendre(haut ? true : 'vif'); };
const lignes = l => `<dl class="rb-dl">${l.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`, aTaper = c => `<div class="rb-ag"><div class="z"><code>${c}</code><button type="button" data-copier="${c}">Copier</button></div></div>`;
/* appelé à chaque changement d'écran */
function entrer(v, arg){
  if (!['acheter', 'vendre', 'reprendre'].includes(v)){ if (O.et !== 'envoi') O = vierge(); return; }
  if (O.et !== 'envoi') O = vierge(v, arg); if (CODE) pret();
}
/* où en sont les caisses et le code personnel : demandé à l'ouverture, sans attendre le résumé des robots */
async function pret(){ try{ const r = await demander('telecommande pret', K = K || await cles(CODE)); if (r.et) Robots.etats(r.et, r.t); if (O.et === 'choix' || O.v === 'reprendre') dessine(); }catch{} }

/* ce qui empêche d'aller plus loin, ou rien */
function porte(){
  if (!Robots.relie) return Robots.lierHTML(); if (!CODE) return lierHTML();
  if (SRV.v === 2) return '<div class="rb-c fi"><h2>Le serveur n’est pas à jour</h2><p>Il a encore la première télécommande, qui ne sait ni acheter ni vendre. Installe telecommande.zip 3.0 sur le serveur, puis reviens ici.</p></div>';
  if (SRV.cp === 'sans') return `<div class="rb-c fi"><h2>Choisis ton code personnel</h2><p>6 chiffres, demandés avant chaque achat, vente ou remise en route. Le serveur les vérifie, et bloque après 3 erreurs. Dans Termius :</p>${aTaper('telecommande pin')}<button type="button" class="btn" data-o="pret">C’est fait</button></div>`;
  if (SRV.cp === 'bloque') return `<div class="rb-c fi"><h2>Bloqué après 3 codes faux</h2><p>Acheter, vendre et remettre en route sont fermés. Arrêter marche toujours. Pour débloquer, dans Termius :</p>${aTaper('telecommande debloquer')}<div class="rb-2"><button type="button" class="btn" data-aller="arreter">Arrêter</button><button type="button" class="btn" data-o="pret">C’est débloqué</button></div></div>`;
  return Robots.resume() ? '' : '<p class="tq">Le résumé des robots n’est pas encore arrivé. Réessaie dans une minute.</p>';
}
const pave = () => `<div class="rb-pv"><b id="pvT">Ton code pour confirmer</b>${O.mot ? `<p class="e" role="alert">${esc(O.mot)}</p>` : ''}<div class="rb-pt" role="img" aria-label="${O.code.length} chiffre${O.code.length > 1 ? 's' : ''} sur 6">${[0, 1, 2, 3, 4, 5].map(i => `<i class="${i < O.code.length ? 'o' : ''}"></i>`).join('')}</div>
  <div class="rb-pk" role="group" aria-labelledby="pvT">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-pv="${n}">${n}</button>`).join('')}<span></span><button type="button" data-pv="0">0</button><button type="button" class="x" data-pv="x" aria-label="Effacer le dernier chiffre">⌫</button></div></div>`;
const hautO = (t, retourA) => `<div class="tr-tete rb-tt"><button class="rb-re" type="button" ${retourA}>${ic(fleche)}${/data-o/.test(retourA) ? 'Modifier' : 'Robots'}</button></div><div class="wrap rbf"><h1>${t}</h1>`;
/* étapes communes aux trois écrans ; null : l'écran montre son choix */
function etape(){
  if (O.et === 'envoi') return hautO(esc(O.R.titre), 'data-aller="robots"') + `<div class="rb-at" role="status"><i></i><b>${O.long ? O.suivi ? 'Toujours en cours' : 'J’attends le serveur' : 'Envoyé au serveur'}</b><span>${O.long ? O.suivi ? 'Le serveur attend la réponse du robot ou de Bitvavo. Tu peux quitter cet écran, l’ordre continue.' : 'Je lui demande ce que l’ordre est devenu. L’appli ne l’envoie jamais deux fois.' : O.R.genre === 'reprendre' ? 'Le robot refait ses contrôles avant de repartir. Cela prend jusqu’à une minute.' : 'Il vérifie l’ordre, puis le robot le passe chez Bitvavo.'}</span></div></div>`;
  if (O.et === 'fin'){
    const r = O.r, k = r.ok ? 'ok' : r.flou ? 'flou' : 'non', b = O.R.b, n = TradingCalcul.nomRobot(b), G = O.R.genre;
    return hautO('', 'data-aller="robots"').replace('<h1></h1>', '') + `<svg class="rb-fi ${k}" viewBox="0 0 24 24" aria-hidden="true">${COCHE[k]}</svg><div role="status"><h1>${esc(r.ok ? O.R.fait : r.flou ? 'Pas confirmé' : O.R.rate)}</h1><p class="de">${esc(r.txt).replace(/\n/g, '<br>')}${r.flou ? ' Vérifie avant de recommencer, pour ne pas passer deux fois le même ordre.' : ''}</p></div>${r.l && r.l.length ? lignes(r.l) : ''}
      <button type="button" class="btn main gros" ${r.flou ? 'data-o="verifier"' : `data-aller="robot" data-arg="${b}"`}>${r.flou ? 'Vérifier' : `Voir ${esc(n)}`}</button>${r.flou ? `<button type="button" class="btn" data-aller="robot" data-arg="${b}">Voir ${esc(n)}</button>` : G === 'reprendre' && r.ok ? '' : `<button type="button" class="btn" data-o="encore">${r.ok ? G === 'acheter' ? 'Acheter autre chose' : 'Vendre autre chose' : 'Recommencer'}</button>`}</div>`;
  }
  const p = porte(); if (p) return hautO({acheter:'Acheter', vendre:'Vendre', reprendre:'Remettre en route'}[O.v], 'data-aller="robots"') + p + '</div>';
  if (O.et === 'code' && O.R) return hautO(esc(O.R.titre), O.v === 'reprendre' ? 'data-aller="robots"' : 'data-o="choix"') + `${O.R.note ? `<p class="de">${O.R.note}</p>` : ''}${O.R.l.length ? lignes(O.R.l) : ''}${pave()}</div>`;
  return null;
}
const mot = () => O.mot ? `<div class="al" role="status"><span>${esc(O.mot)}</span></div>` : '';

/* acheter, avec la caisse de robot M */
function acheterHTML(){
  const fixe = etape(); if (fixe) return fixe; const x = robotDe('m'), h = hautO('Acheter', 'data-aller="robots"');
  if (!x) return h + `<div class="rb-c fi"><h2>La caisse de robot M est vide</h2><p>Achète des USDC dans Bitvavo, puis donne-les à robot M, dans Termius :</p>${aTaper('robotm caisse')}</div></div>`;
  if (x.st === 'arret') return h + `<div class="rb-c fi"><h2>Robot M est à l’arrêt</h2><p>${esc(x.mot)} Il faut d’abord le remettre en route.</p><button type="button" class="btn main" data-aller="reprendre" data-arg="m">Remettre en route</button></div></div>`;
  const libre = Math.floor(Math.min(MAX, x.usdc * .995) * 100) / 100, a = x.mises.map(y => y.s);
  if (libre < MIN) return h + `<div class="rb-c fi"><h2>Caisse trop petite</h2><p>Il reste ${Robots.nb(x.usdc, 2)} USDC dans la caisse de robot M. Il en faut au moins 6,03 pour un achat.</p>${a.length ? '<button type="button" class="btn main" data-aller="vendre" data-arg="m">Vendre pour libérer de l’argent</button>' : ''}<p>Pour en ajouter, dans Termius :</p>${aTaper('robotm caisse')}</div></div>`;
  if (!O.s || a.includes(O.s)) O.s = CINQ.find(s => !a.includes(s)) || ''; if (!O.s) return h + '<div class="rb-c fi"><h2>Il détient déjà les cinq cryptos</h2><p>Robot M ne garde qu’un achat à la fois par crypto.</p></div></div>';
  const M = [10, 15].filter(v => v < libre - .5), {px, stop} = Robots.achatDe(O.s); if (O.m !== 'max' && !M.includes(O.m)) O.m = 'max'; const n = O.m === 'max' ? libre : O.m;
  return h + `<p class="de">Avec la caisse de robot M : ${Robots.nb(x.usdc, 2)} USDC prêts.</p>${mot()}
    <div class="rb-ch" role="group" aria-label="Crypto">${CINQ.map(s => `<button type="button" data-os="${s}" aria-pressed="${s === O.s}" aria-label="${nomS(s)}${a.includes(s) ? ', déjà détenue' : ''}"${a.includes(s) ? ' disabled' : ''}>${s}</button>`).join('')}</div>
    <div class="rb-s"><div class="rb-px"><h2>${nomS(O.s)}</h2><b class="grand">${px ? Robots.prix(px) : '…'}</b></div>${Robots.grapheAchat(O.s, stop)}</div>
    <div class="rb-s"><h2>Montant, en USDC</h2><div class="rb-ch" role="group" aria-label="Montant">${[...M, 'max'].map(v => `<button type="button" data-om="${v}" aria-pressed="${v === O.m}">${v === 'max' ? `${Robots.nb(libre, 2)} max` : v}</button>`).join('')}</div></div>
    <p class="de">${stop ? `Ensuite, robot M vendra tout seul si le cours redescend de ${Robots.nb((1 - stop / px) * 100, 1)} %. Ce seuil montera avec le cours. En cas de chute brutale, la perte peut être plus grande.` : 'Lecture des cours chez Bitvavo…'}</p>
    <button type="button" class="btn main gros" data-o="acheter"${stop ? '' : ' disabled'}>Acheter pour ${Robots.nb(n, 2)} USDC</button></div>`;
}
function versAchat(){
  const x = robotDe('m'), {px, stop} = Robots.achatDe(O.s), libre = Math.floor(Math.min(MAX, x.usdc * .995) * 100) / 100, n = O.m === 'max' ? libre : O.m, t = Robots.tauxUsdc(); if (!px || !stop || !t) return; const e = n * t;
  O.R = {genre:'acheter', b:'m', c:`robotm achat ${O.s} ${O.m}`, plus:{x:px, m:n}, le:Date.now(), titre:`Acheter ${Robots.nb(n, 2)} USDC ${de(nomS(O.s))}`, fait:`${nomS(O.s)} acheté`, rate:'Pas acheté',
    l:[['Prix du moment', Robots.prix(px)], ['Tu reçois environ', qt(e / px, O.s)], ['Frais', `${Robots.nb(Math.max(.01, n * .0005), 2)} USDC`], ['Il vendra sous', Robots.prix(stop)], ['Perte à ce seuil, environ', Robots.eur(e * (1 - stop / px + .001))]]}; O.et = 'code'; O.mot = ''; O.code = ''; dessine(true);
}

/* vendre : une ligne par crypto et par robot, puis « tout » pour un robot qui en a plusieurs */
function ventes(){
  const T = Robots.resume(), L = []; if (!T) return L;
  for (const x of T.L.filter(y => y.reel && y.mises.length)){
    const b = x.b, n = x.nom, arr = x.st === 'arret', plusieurs = x.mises.length > 1, somme = k => x.mises.every(y => y[k] != null) ? x.mises.reduce((s, y) => s + y[k], 0) : null, br = y => y.q && y.px && y.v != null ? Math.max(0, y.q * y.px - y.v) : null;
    if (b === 1 && arr && x.mot && /réel est coupé/.test(x.mot)) continue;
    if (b !== 1 || !arr) for (const y of x.mises){ const autres = x.mises.filter(z => z !== y).map(z => z.nom).join(' et ');
      L.push({id:`${b}:${y.s}`, b, nom:y.nom, sous:n, c:b === 2 ? 'robot2 vendre' : `robot${b} vendre ${y.s}`, v:y.v, g:y.g, f:br(y), y, bloque:b === 'm' && arr, apres:b === 2 ? `${n} reste ensuite à l’arrêt, jusqu’à « Remettre en route ».` : b === 1 ? `${n} ${autres ? `garde ${autres} et ` : ''}continue. Il pourra racheter ${y.nom} à un prochain signal.` : `${n} reste en route et attend ton prochain achat.`, titre:`Vendre ${y.nom}`, fait:`${y.nom} vendu`}); }
    if (b !== 2 && (plusieurs || b === 1 && arr)) L.push({id:b + ':tout', b, nom:`Tout ${n}`, sous:x.mises.map(y => y.nom).join(', '), c:b === 1 ? 'robot1 vendre' : 'robotm vendre tout', v:somme('v'), g:somme('g'), f:x.mises.every(y => br(y) != null) ? x.mises.reduce((s, y) => s + br(y), 0) : null, bloque:b === 'm' && arr, apres:b === 1 ? `${n} vend tout au prix du moment, puis reste à l’arrêt jusqu’à « Remettre en route ».` : `${n} vend tout, reste en route et attend ton prochain achat.`, titre:`Tout vendre chez ${n}`, fait:'Tout est vendu'});
  }
  return L;
}
function vendreHTML(){
  const fixe = etape(); if (fixe) return fixe; const h = hautO('Vendre', 'data-aller="robots"'), L = ventes(); if (!L.length) return h + '<div class="rb-c fi"><h2>Rien à vendre</h2><p>Aucun robot en argent réel ne détient de crypto en ce moment.</p></div></div>';
  const z = L.find(x => x.id === O.s) || L.find(x => String(x.b) === String(O.arg)) || L[0]; O.s = z.id;
  return h + `<p class="de">Choisis ce que tu veux vendre, au prix du moment.</p>${mot()}<div class="rb-li" role="group" aria-label="Ce que tu vends">${L.map(x => `<button type="button" data-os="${x.id}" aria-pressed="${x === z}"><i></i><span><b>${esc(x.nom)}</b><small>${esc(x.sous)}</small></span><span class="v"><b>${x.v == null ? '–' : Robots.eur(x.v)}</b>${x.g == null ? '' : `<small class="${Robots.cl(x.g)}">${Robots.se(x.g)}</small>`}</span></button>`).join('')}</div>
    ${z.y ? Robots.grapheRobot(z.b, z.y) : ''}<p class="de">${z.bloque ? `${TradingCalcul.nomRobot(z.b)} est à l’arrêt, et l’arrêt bloque aussi les ventes. Il faut d’abord le remettre en route.` : esc(z.apres)}</p>
    ${z.bloque ? `<button type="button" class="btn main gros" data-aller="reprendre" data-arg="${z.b}">Remettre en route</button>` : `<button type="button" class="btn main gros" data-o="vendre">${esc(z.titre)}</button>`}</div>`;
}
function versVente(){
  const z = ventes().find(x => x.id === O.s); if (!z || z.bloque) return dessine(); O.R = {genre:'vendre', b:z.b, c:z.c, plus:{}, le:Date.now(), titre:z.titre, fait:z.fait, rate:'Pas vendu', note:esc(z.apres),
    l:[['Robot', TradingCalcul.nomRobot(z.b)], ['Tu récupères environ', z.v == null ? 'inconnu' : Robots.eur(z.v)], ...(z.f == null ? [] : [['Frais', Robots.eur(Math.max(.01, z.f))]]), ...(z.g == null ? [] : [['Gain ou perte', Robots.se(z.g)]])]}; O.et = 'code'; O.mot = ''; O.code = ''; dessine(true);
}

/* remettre en route un robot arrêté ou en pause */
function reprendreHTML(){
  if (!['envoi', 'fin'].includes(O.et)){
    const b = [1, 2, 'm'].find(y => String(y) === String(O.arg)), x = b && robotDe(b), n = b ? TradingCalcul.nomRobot(b) : '';
    if (!porte() && (!x || !['arret', 'pause', 'muet'].includes(x.st))) return hautO('Remettre en route', 'data-aller="robots"') + `<div class="rb-c fi"><h2>${x ? `${n} tourne déjà` : 'Robot inconnu'}</h2><p>Il n’y a rien à remettre en route.</p></div></div>`;
    if (x) O.R = {genre:'reprendre', b, c:`robot${b} reprendre`, plus:{}, le:Date.now(), titre:`Remettre ${n} en route`, fait:`${n} est reparti`, rate:`${n} n’est pas reparti`, l:[], note:`${esc(x.mot)} ${b === 'm' ? 'Il pourra de nouveau acheter quand tu le demandes, et vendre tout seul.' : 'Il pourra de nouveau acheter et vendre tout seul, en argent réel.'}`};
  }
  return etape() || '';
}

/* ---------- envoi, puis résultat ---------- */
function envoyer(){
  const p = O.code, R = O.R; O.code = ''; O.mot = '';
  if (R.genre === 'acheter' && Date.now() - R.le > GARDER){ O.et = 'choix'; O.mot = 'Ton récapitulatif avait plus de 2 minutes : vérifie le prix, puis recommence.'; return dessine(true); }
  const id = numero(); O.et = 'envoi'; O.id = id; O.long = O.suivi = false; LS.set('robots:tele-ordre', {id, le:Date.now(), v:O.v, arg:O.arg, R:{...R, plus:{}, l:[]}}); dessine(true); passer(id, {...R.plus, p});
}
const pause = ms => new Promise(f => setTimeout(f, ms));
async function passer(id, plus){
  let r = null; const debut = Date.now();
  try{ K = K || await cles(CODE); if (plus) r = await demander(O.R.c, K, plus, id); O.suivi = true; }catch(e){ if (!K) r = {ok:false, txt:'La demande n’a pas pu être préparée sur cet appareil : rien n’a été fait.'}; }
  /* pas de réponse, ou ordre encore en cours : on demande ce qu'il est devenu. Jamais de second envoi */
  let refus = 0; while (O.id === id && (!r || r.encours)){
    if (Date.now() - debut > (r ? 420e3 : 60e3)){ r = {ok:false, flou:true, txt:r ? 'L’ordre est encore en cours sur le serveur.' : 'Le serveur ne répond pas. L’ordre est peut-être passé quand même.'}; break; }
    if (Date.now() - debut > 20e3 && !O.long){ O.long = true; dessine(); } await pause(r ? 2500 : 1500);
    try{ r = await demander('telecommande resultat', K, {q:id}); refus = 0; O.suivi = true; }catch(e){ if (e.message === 'code' && ++refus > 3) r = {ok:false, flou:true, txt:'Le serveur ne reconnaît plus le code de cet appareil.'}; }
  }
  if (O.id !== id) return; finir(r);
}
function finir(r){
  if (r.cp) SRV = {v:r.v || 2, cp:r.cp}; if (r.et) Robots.etats(r.et, r.t); if (!r.flou) LS.del('robots:tele-ordre');
  if (r.pin === 'faux'){ O.et = 'code'; O.mot = r.txt; O.id = ''; if (!O.R.l.length && O.R.genre !== 'reprendre') O.et = 'choix'; }
  else if (r.pin){ O.et = O.v === 'reprendre' ? 'code' : 'choix'; O.id = ''; }
  else{ O.et = 'fin'; O.r = r; }
  if (surOrdre()) dessine(true); else{ toastMsg(TradingCalcul.nommer(O.et === 'fin' ? r.ok ? O.R.fait : r.flou ? `${O.R.titre} : pas confirmé` : `${O.R.rate} : ${r.txt}` : r.txt)); render(); }
}
/* l'appli a été fermée pendant un ordre : on demande ce qu'il est devenu */
function rattraper(){
  const P = LS.get('robots:tele-ordre', null); if (!P || !CODE || O.et === 'envoi') return; if (Date.now() - P.le > 7000e3) return LS.del('robots:tele-ordre');
  O = {...vierge(P.v, P.arg), et:'envoi', id:P.id, long:true, R:P.R}; passer(P.id, null);
}
setTimeout(rattraper, 0);
function toucher(n){
  if (O.et !== 'code' || !O.R || !surOrdre()) return; if (n === 'x') O.code = O.code.slice(0, -1); else if (O.code.length < 6) O.code += n; if (n !== 'x') O.mot = ''; dessine();
  if (O.code.length === 6){ const c = O.code; setTimeout(() => { if (O.et === 'code' && O.code === c) envoyer(); }, 180); }
}
document.addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || O.et !== 'code' || !surOrdre() || porte()) return; if (/^[0-9]$/.test(e.key)) toucher(e.key); else if (e.key === 'Backspace') toucher('x'); else return; e.preventDefault(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && O.code){ O.code = ''; dessine(); } });
document.addEventListener('click', e => {
  const t = e.target.closest('[data-pv],[data-os],[data-om],[data-o]'); if (!t || t.disabled) return; const d = t.dataset;
  if (d.pv) return toucher(d.pv); if (d.os){ O.s = d.os; O.mot = ''; return dessine(); } if (d.om){ O.m = d.om === 'max' ? 'max' : +d.om; return dessine(); }
  if (d.o === 'acheter') versAchat(); else if (d.o === 'vendre') versVente(); else if (d.o === 'choix'){ O.et = 'choix'; O.code = ''; O.mot = ''; dessine(true); } else if (d.o === 'pret') pret();
  else if (d.o === 'encore'){ LS.del('robots:tele-ordre'); O = vierge(O.v, O.arg); dessine(true); pret(); } else if (d.o === 'verifier'){ O.et = 'envoi'; O.long = O.suivi = false; dessine(true); passer(O.id, null); }
});

document.addEventListener('click', e => {
  const t = e.target.closest('[data-tele],[data-conf],[data-tqui],[data-tele-oublier]'); if (!t) return; const d = t.dataset;
  if ('teleOublier' in d){ O = vierge(); SRV = {}; LS.del('robots:tele-srv'); LS.del('robots:tele-ordre'); CODE = ''; K = null; VU = ''; RES.clear(); LS.del('robots:tele'); toastMsg('Télécommande retirée'); return aller('robots'); }
  if (d.tqui){ QUI = d.tqui; VU = ''; return rendre(); } if ('conf' in d){ CONF = d.conf; return rendre(); }
  if (!AGIR[d.tele]) VU = d.tele; lancer(d.tele);
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'lierTele') return; e.preventDefault(); const c = $('#codeTele').value.trim(), m = $('#teleMsg');
  if (!BON.test(c)){ m.textContent = /^kr-/.test(c) ? 'Ce code est celui du suivi. Il faut celui de « telecommande code », qui commence par kt2-.' : /^kt1-/.test(c) ? 'Ce code vient de la première version, il ne marche plus. Retape telecommande code sur le serveur.' : 'Ce code n’a pas la bonne forme : il commence par kt2- et finit par l’adresse du serveur. Copie toute la ligne.'; return; }
  if (ESSAI) return; ESSAI = true; m.textContent = 'J’essaie la liaison…';
  try{ const k = await cles(c), r = await demander('robots etat', k); if (!LS.set('robots:tele', c)) throw new Error('memoire'); CODE = c; K = k; if (r.et) Robots.etats(r.et, r.t); RES.set('robots etat', {...r, le:Date.now()}); VU = 'robots etat'; QUI = 'tous'; toastMsg('Télécommande reliée'); rendre(true); }
  catch(x){ const z = $('#teleMsg'); if (z) z.textContent = x.message === 'memoire' ? 'Cet appareil refuse de garder le code.' : x.message === 'code' ? 'Le serveur ne reconnaît pas ce code. Retape telecommande code sur le serveur, et copie toute la ligne.' : (SOUCIS[x.message] || (() => `La liaison n’a pas pu se faire (${x.name}).`))(''); } ESSAI = false;
});
return {entrer, acheter:acheterHTML, vendre:vendreHTML, reprendre:reprendreHTML, get saisie(){ const i = $('#codeTele'); return ESSAI || !!(i && i.value); }, arreter, console:consoleHTML, suite, get relie(){ return !!CODE; }, permis:c => PERMIS.has(c), derniere, agit:c => AGIR[c] || '', enCours:c => EN.has(c), neuf(){ CONF = ''; for (const c of Object.keys(AGIR)) RES.delete(c); }};
})();
