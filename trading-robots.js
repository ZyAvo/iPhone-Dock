// mon-ecran-version: bf53cb7e
/* Page Trading : partie « robots » et cours Bitvavo (v223 ; jusqu'à la v222 : robots.html). Lecture et calculs ; l'affichage général est dans trading.js.
   Robots de trading (v216) : suivi en lecture seule. Le serveur des robots (programme « suivi ») dépose un résumé sur ntfy.sh, à une adresse
   secrète. Ce code n'est PAS dans le dépôt : il se colle une fois et reste sur l'appareil (clé « robots:code »).
   Adresses : <code> = résumé du moment (JSON) ; <code>-o opérations, <code>-d décisions, <code>-g duel et avis de l'IA, <code>-t témoin (v217) (« z1: » + gzip en base64).
   ntfy garde 12 h : la page garde elle-même l'historique déjà reçu (« robots:donnees »). */
const Robots = (() => {
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = {get(k, d){ try{ const v = JSON.parse(localStorage.getItem(k)); return v ?? d; }catch{ return d; } }, set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch{ return false; } }, del(k){ try{ localStorage.removeItem(k); }catch{} }};
const BON = /^kr-[a-z0-9]{20,40}$/, DEPART = 50, VERSE = 110, MINI = 30;   // VERSE : argent versé sur Bitvavo, seulement tant que le serveur n'envoie pas les vrais versements (« cpt.f », v230)
let CODE = LS.get('robots:code', ''), D = LS.get('robots:donnees', {}), PANNE = '', TOUT = {}, chargeA = 0, PER = LS.get('robots:periode', 'duel'), SOMME = 0;
const render = () => rendre(), surCours = () => ['cours', 'robots'].includes(vueActuelle());

/* ---------- textes ---------- */
const nb = (v, d = 2) => Number(v).toLocaleString('fr-FR', {minimumFractionDigits:d, maximumFractionDigits:d});
const net = (v, d = 2) => Math.abs(v) < .5 * 10 ** -d ? 0 : v;                       // pas de « -0,00 »
const eur = v => nb(v) + '\u00a0€';
const sg = (v, d = 2) => { v = net(v, d); return (v > 0 ? '+' : v < 0 ? '−' : '') + nb(Math.abs(v), d); };
const se = v => sg(v) + '\u00a0€', sp = v => sg(v, 1) + '\u00a0%', sr = v => v == null ? '' : sg(v) + '\u00a0R';
const cl = v => net(v) > 0 ? 'up' : net(v) < 0 ? 'down' : 'flat';
const cours = v => v == null ? '' : Number(v).toLocaleString('fr-FR', {maximumSignificantDigits:6}) + '\u00a0€';
const jour = j => { const [a, m, d] = String(j).split('-').map(Number); return new Date((a < 100 ? 2000 + a : a), m - 1, d); };
const jm = d => d.toLocaleDateString('fr-FR', {day:'numeric', month:'short'});
const cleJ = d => d.toLocaleDateString('fr-CA');
const quand = t => { const d = new Date(t * 1000), h = d.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'}), a = cleJ(new Date()), k = cleJ(d);
  return (k === a ? 'aujourd’hui' : k === cleJ(new Date(Date.now() - 864e5)) ? 'hier' : jm(d)) + ' à ' + h; };
const duree = s => { const m = Math.round(s / 60); if (m < 60) return Math.max(1, m) + ' min'; const h = Math.round(m / 60); return h < 48 ? h + ' h' : Math.round(h / 24) + ' jours'; };
const maj = s => s ? s[0].toUpperCase() + s.slice(1) : '';
const pl = (n, m) => `${n} ${m}${n > 1 ? 's' : ''}`;

/* ---------- lecture ---------- */
async function lireBrut(suffixe){
  const r = await fetch(`https://ntfy.sh/${CODE}${suffixe}/json?poll=1&since=latest`, {cache:'no-store'});
  if (!r.ok) throw new Error('HTTP ' + r.status);
  let t = null;
  for (const l of (await r.text()).split('\n')){ try{ const m = JSON.parse(l); if (m.event === 'message' && m.message) t = m.message; }catch{} }
  return t;
}
const degzip = async b64 => new Response(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
async function lire(suffixe){
  let t = await lireBrut(suffixe); if (!t) return null;
  if (t.startsWith('z1:')){
    if (!('DecompressionStream' in window)) throw new Error('iOS');
    t = await degzip(t.slice(3));
  }
  const j = JSON.parse(t); return j && j.v === 1 ? j : null;
}
/* v231 : ventes de crypto pour les impôts (sujets « -i », « -i2 »…) : « i1:<empreinte>:<n>/<total>:<morceau> », le tout en gzip. Gardé à part : l'historique complet vient du serveur, rien n'est perdu si l'appareil l'oublie */
let IMP = LS.get('robots:impots', null), impEn = false, impA = 0;
async function chargerImpots(force){
  if (!CODE || impEn || !('DecompressionStream' in window) || !force && Date.now() - impA < 10 * 60e3) return; impEn = true; impA = Date.now();
  try{
    const ouvre = t => /^i1:(\w+):(\d+)\/(\d+):(.+)$/s.exec(t || ''), a = ouvre(await lireBrut('-i'));
    if (a){ const n = +a[3], l = [a, ...(await Promise.all(Array.from({length:n - 1}, (_, i) => lireBrut('-i' + (i + 2))))).map(ouvre)];
      if (l.every((x, i) => x && x[1] === a[1] && +x[2] === i + 1)){ const j = JSON.parse(await degzip(l.map(x => x[4]).join(''))); if (j && j.v === 1){ IMP = j; LS.set('robots:impots', j); if (vueActuelle() === 'impots') render(); } } }
  }catch{} impEn = false;
}
/* ajoute ce qui est nouveau à ce que l'appareil a déjà, sans doublon */
function fondre(anciens, nouveaux, cle, max){
  const m = new Map(); for (const x of [...(anciens || []), ...(nouveaux || [])]) if (x) m.set(cle(x), x);
  return [...m.values()].slice(-max);
}
async function load(){
  if (!CODE) return render();
  tourne(1); chargeA = Date.now();
  const l = await Promise.allSettled(['', '-o', '-d', '-g', '-t', '-r'].map(lire)), [a, o, d, g, t, r3] = l.map(x => x.status === 'fulfilled' ? x.value : null);
  const rate = l.filter(x => x.status === 'rejected');
  PANNE = !rate.length ? '' : rate.some(x => /iOS/.test(x.reason)) ? 'Cet appareil est trop ancien pour lire l’historique (il faut iOS 16.4 ou plus récent).' : rate.length === l.length ? 'Le résumé n’a pas pu être lu. Voici les dernières données reçues sur cet appareil.' : 'Une partie des données n’a pas pu être lue.';
  const avant = D.direct; if (a) D.direct = a;
  if (t) D.tem = t;
  const su3 = caisse3(avant, D.eleve); if (r3 && r3.L && (!D.eleve || r3.t > D.eleve.t)) D.eleve = r3;
  if (o && Array.isArray(o.m)) D.opsM = o.m;
  if (o) D.ops = fondre(D.ops, o.ops, x => [x.b, x.t, x.s, x.p].join(), 1500).sort((x, y) => x.t - y.t);
  if (d){ D.avis = d.avis; D.refus = fondre(D.refus, d.refus, x => [x.t, x.p].join(), 300).sort((x, y) => x.t - y.t); D.notables = fondre(D.notables, d.notables, x => [x.b, x.t, x.k, x.p].join(), 400).sort((x, y) => x.t - y.t); }
  if (g){ D.jours = fondre(D.jours, g.jours, x => x[0], 1500).sort((x, y) => x[0] < y[0] ? -1 : 1); D.ia = fondre(D.ia, g.ia, x => x.t, 200).sort((x, y) => x.t - y.t); }
  if (!LS.set('robots:donnees', D)) LS.set('robots:donnees', {direct:D.direct, tem:D.tem, avis:D.avis, jours:D.jours, ia:D.ia, ops:(D.ops || []).slice(-200), opsM:D.opsM});
  tourne(-1); render(); if (a && avant && a.t > avant.t) comparer(avant, a, su3);
}

/* ---------- courbe du duel ---------- */
const SERIES = [{i:1, n:'Robot 1', c:'var(--c1)'}, {i:3, n:'Robot 2', c:'var(--c2)'}, {i:5, n:'Bitcoin gardé', c:'var(--c3)', d:true}];
let PTS = [], LARG = 340;
function courbe(J){
  const W = LARG = innerWidth > 700 ? 780 : 340, H = innerWidth > 700 ? 280 : 190, g = 4, dr = 40, h = 10, b = 24, vals = J.flatMap(x => SERIES.map(s => x[s.i])).filter(v => v != null);
  let mi = Math.min(DEPART, ...vals), ma = Math.max(DEPART, ...vals); const m = Math.max(.6, (ma - mi) * .08); mi -= m; ma += m;
  const pas = [.5, 1, 2, 5, 10, 20, 50].find(p => (ma - mi) / p <= 5) || 100, X = i => g + (W - g - dr) * (J.length < 2 ? .5 : i / (J.length - 1)), Y = v => h + (H - h - b) * (1 - (v - mi) / (ma - mi));
  let o = '';
  for (let v = Math.ceil(mi / pas) * pas; v <= ma; v += pas) o += `<line x1="${g}" x2="${W - dr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)" stroke-width="${v === DEPART ? 2 : 1}"/><text x="${W - dr + 6}" y="${Y(v) + 4}">${nb(v, pas < 1 ? 1 : 0)} €</text>`;
  const nl = Math.min(3, J.length); for (let k = 0; k < nl; k++){ const i = nl === 1 ? 0 : Math.round(k * (J.length - 1) / (nl - 1)); o += `<text x="${X(i)}" y="${H - 6}" text-anchor="${nl === 1 ? 'middle' : k === 0 ? 'start' : k === nl - 1 ? 'end' : 'middle'}">${esc(jm(jour(J[i][0])))}</text>`; }
  for (const s of [...SERIES].reverse()){
    const p = J.map((x, i) => x[s.i] == null ? null : [X(i), Y(x[s.i])]).filter(Boolean); if (!p.length) continue;
    if (p.length > 1) o += `<polyline points="${p.map(q => q.map(z => z.toFixed(1)).join()).join(' ')}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${s.d ? ' stroke-dasharray="5 4"' : ''}/>`;
    const q = p[p.length - 1]; o += `<circle cx="${q[0]}" cy="${q[1]}" r="4" fill="${s.c}" stroke="var(--base)" stroke-width="2"/>`;
  }
  PTS = J.map((x, i) => ({x:X(i) / W, j:x}));
  const der = J[J.length - 1];
  return `<div class="leg">${SERIES.filter(s => J.some(x => x[s.i] != null)).map(s => `<span><i class="${s.d ? 'd' : ''}" style="border-color:${s.c}"></i>${s.n}</span>`).join('')}</div>
    <div class="g" id="g"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Valeur de chaque robot, jour par jour, pour 50 € au départ. Au ${esc(jm(jour(der[0])))} : ${SERIES.filter(s => der[s.i] != null).map(s => `${s.n} ${eur(der[s.i])}`).join(', ')}.">${o}<line id="gl" y1="${h}" y2="${H - b}" stroke="var(--ink-soft)" stroke-width="1" visibility="hidden"/></svg><div class="bulle" id="gb" hidden></div></div>`;
}
function viser(e){
  const g = e.target.closest && e.target.closest('#g'), b = $('#gb'); if (!b) return;
  if (!g || !PTS.length){ b.hidden = true; $('#gl').setAttribute('visibility', 'hidden'); return; }
  const r = g.getBoundingClientRect(), f = (e.clientX - r.left) / r.width, p = PTS.reduce((a, q) => Math.abs(q.x - f) < Math.abs(a.x - f) ? q : a), l = $('#gl');
  l.setAttribute('x1', p.x * LARG); l.setAttribute('x2', p.x * LARG); l.setAttribute('visibility', 'visible');
  b.innerHTML = `<b>${esc(jm(jour(p.j[0])))}</b>` + SERIES.filter(s => p.j[s.i] != null).map(s => `<br><span class="pt" style="display:inline-block;width:8px;height:8px;background:${s.c}"></span> ${s.n} <b>${eur(p.j[s.i])}</b>`).join('');
  b.hidden = false; b.style.left = Math.min(Math.max(0, p.x * r.width - b.offsetWidth / 2), r.width - b.offsetWidth) + 'px';
}
document.addEventListener('pointermove', viser); document.addEventListener('pointerdown', viser);

/* ---------- onglets ---------- */
const vide = t => `<div class="card glass"><p class="pied" style="text-align:left;font-size:.9rem">${t}</p></div>`;
const vraies = () => (D.ops || []).filter(x => x.s === 'v' && !x.essai);
function duelHTML(){
  const a = D.direct || {}, r1 = a.r1, r2 = a.r2, d = a.duel, J = D.jours || [], ventes = vraies().filter(x => x.b === 1).length;
  const carte = (n, c, v, bas) => `<div><span class="n"><span class="pt" style="background:${c}"></span>${n}</span><div class="val">${v == null ? '–' : eur(v)}</div>${v == null ? '' : `<span class="${cl(v - DEPART)}">${se(v - DEPART)}</span>`}<small>${bas}</small></div>`;
  let mot = 'Le duel commencera après une journée terminée pour chaque robot.';
  if (d){ const e = d.g1 - d.g2; mot = (net(e) === 0 ? 'Égalité' : `<b>Robot ${e > 0 ? 1 : 2}</b> mène de <b>${eur(Math.abs(e))}</b>`) + ` depuis le ${esc(jm(jour(d.depuis)).replace(/\.$/, ''))}.<span>Gains comptés jusqu’au ${esc(jm(jour(d.au)))} : ${se(d.g1)} pour robot 1, ${se(d.g2)} pour robot 2.</span>`; }
  const pos = (r1 && r1.pos) || [];
  return `<section class="card glass"><div class="duo">${carte('Robot 1', 'var(--c1)', r1 && r1.val, r1 ? 'à l’instant du résumé' : 'pas de données')}${carte('Robot 2', 'var(--c2)', r2 && r2.val, r2 ? `fin de journée, ${esc(jm(jour(r2.j)))}` : 'aucune journée terminée')}</div>
      <p class="meneur">${mot}</p>
      <div><div class="jauge" role="img" aria-label="${ventes} ventes sur ${MINI}"><i style="width:${Math.min(100, ventes / MINI * 100)}%"></i></div>
      <p class="pied" style="text-align:left;margin-top:6px">${ventes < MINI ? `Trop tôt pour conclure : ${pl(ventes, 'vente')} de robot 1 sur ${MINI} au minimum.` : `${ventes} ventes de robot 1 : on peut commencer à comparer.`}</p></div></section>
    ${J.length ? `<section class="card glass"><h2>50 € au départ<small>valeur en fin de journée</small></h2>${courbe(J.slice(-120))}</section>` : ''}
    <section class="card glass"><h2>Positions de robot 1</h2>${pos.length ? `<div class="liste">${pos.map(p => `<div class="lig"><div class="x"><b>${esc(p.p)}</b><small>Achetée ${esc(quand(p.le))}, ${eur(p.cout)}<br>Vente sous ${cours(p.stop)}${p.sec ? `, secours chez Bitvavo à ${cours(p.sec)}` : ', <b>pas de stop de secours</b>'}</small></div><div class="d">${p.g == null ? '' : `<b class="${cl(p.g)}">${sp(p.g)}</b><small>${cours(p.x)}</small>`}</div></div>`).join('')}</div>` : `<p class="pied" style="text-align:left">Aucune. ${r1 ? `Les ${eur(r1.cash)} sont en caisse.` : ''}</p>`}</section>
    ${a.fictif || a.btc && a.btc.val ? `<section class="card glass"><h2>Pour comparer</h2><div class="liste">${a.btc && a.btc.val ? `<div class="lig"><div class="x"><b>Bitcoin gardé</b><small>50 € achetés le premier jour, frais compris</small></div><div class="d"><b>${eur(a.btc.val)}</b><small class="${cl(a.btc.val - DEPART)}">${se(a.btc.val - DEPART)}</small></div></div>` : ''}${a.fictif ? `<div class="lig"><div class="x"><b>Robot 1 fictif</b><small>mêmes règles, ${eur(a.fictif.dep)} fictifs</small></div><div class="d"><b>${eur(a.fictif.val)}</b><small class="${cl(a.fictif.val - a.fictif.dep)}">${se(a.fictif.val - a.fictif.dep)}</small></div></div>` : ''}</div></section>` : ''}`;
}
function opsHTML(){
  const l = [...(D.ops || [])].reverse(); if (!l.length) return vide('Aucune opération pour l’instant. Chaque achat et chaque vente apparaîtra ici, avec sa raison.');
  const v = vraies(), r = v.map(x => x.r).filter(x => x != null), som = v.reduce((a, x) => a + (x.g || 0), 0), deux = new Set(l.map(x => x.b)).size > 1, n = TOUT.ops ? l.length : 20;
  const lig = x => `<details class="lig"><summary><div class="x"><b>${esc(x.p)}</b><span class="et">${x.s === 'a' ? 'achat' : 'vente'}</span>${x.essai ? '<span class="et">essai</span>' : ''}${deux ? `<span class="et">robot ${x.b}</span>` : ''}<small>${esc(maj(quand(x.t)))}</small></div>
      <div class="d">${x.s === 'v' ? `<b class="${cl(x.g || 0)}">${se(x.g || 0)}</b><small>${sr(x.r)}</small>` : `<b>${eur(x.e || 0)}</b><small>${cours(x.x)}</small>`}</div></summary><p>${esc(maj(x.txt))}.</p></details>`;
  return `<section class="card glass"><div class="stats"><div><b>${v.length}</b><span>${v.length > 1 ? 'ventes' : 'vente'}, dont ${v.filter(x => x.g > 0).length} gagnante${v.filter(x => x.g > 0).length > 1 ? 's' : ''}</span></div><div><b class="${cl(som)}">${se(som)}</b><span>résultat total</span></div><div><b>${r.length ? sr(r.reduce((a, x) => a + x, 0) / r.length) : '–'}</b><span>en moyenne par vente</span></div></div>
      <p class="pied" style="text-align:left">1 R = la perte prévue au départ si le stop est touché. +2 R = gagné deux fois ce qui était risqué.</p></section>
    <section class="card glass"><h2>Opérations<small>touche une ligne pour la raison</small></h2><div class="liste">${l.slice(0, n).map(lig).join('')}</div>${l.length > n ? `<button class="plus" type="button" data-tout="ops">Voir les ${l.length} opérations</button>` : ''}</section>`;
}
const ETQ = {attente:['attend', ''], garde:['garde', 'up'], achat:['acheté', 'up'], vente:['vendu', ''], refus:['achat bloqué', 'warn'], sortie:['vend', ''], echec:['échec', 'warn'], secours:['stop de secours', '']};
function decHTML(){
  const A = D.avis || [], R = [...(D.refus || [])].reverse(), N = [...(D.notables || [])].filter(x => x.k !== 'secours').reverse(); if (!A.length && !N.length) return vide('Aucune décision pour l’instant. Le robot donne son avis sur chaque crypto toutes les 4 heures.');
  const deux = new Set(A.map(x => x.b)).size > 1, ordre = {garde:0, achat:0, refus:1, vente:2, sortie:2}, n = TOUT.dec ? N.length : 12;
  const L = [...A].sort((x, y) => (ordre[x.k] ?? 3) - (ordre[y.k] ?? 3) || (x.p < y.p ? -1 : 1));
  const lig = (x, t) => { const [m, c] = ETQ[x.k] || [x.k, '']; return `<div class="lig"><div class="x"><b>${esc(x.p)}</b><span class="et ${c}">${esc(m)}</span>${deux ? `<span class="et">robot ${x.b}</span>` : ''}<small>${t ? esc(maj(quand(x.t))) + '. ' : ''}${esc(maj(x.txt))}.</small></div></div>`; };
  const par = {}; for (const x of R) (par[x.raison] = par[x.raison] || []).push(x);
  const moy = (l, i) => { const v = l.map(x => x.apres[i]).filter(z => z != null); return v.length ? `<span class="${cl(v.reduce((a, z) => a + z, 0) / v.length)}">${sp(v.reduce((a, z) => a + z, 0) / v.length)}</span>` : '…'; };
  return `${A.length ? `<section class="card glass"><h2>Dernier avis<small>${esc(quand(Math.max(...A.map(x => x.t))))}</small></h2><div class="liste">${L.map(x => lig(x)).join('')}</div></section>` : ''}
    ${R.length ? `<section class="card glass"><h2>Achats bloqués<small>ce que le cours a fait ensuite</small></h2><table class="rf"><thead><tr><th>Raison</th><th>1 jour</th><th>3 jours</th><th>7 jours</th></tr></thead><tbody>${Object.entries(par).map(([k, l]) => `<tr><td>${esc(maj(k))} <span class="flat">(${l.length})</span></td><td>${moy(l, 0)}</td><td>${moy(l, 1)}</td><td>${moy(l, 2)}</td></tr>`).join('')}</tbody></table>
      <p class="pied" style="text-align:left">Une hausse veut dire que le blocage a fait rater un gain, une baisse qu’il a évité une perte.</p></section>` : ''}
    ${N.length ? `<section class="card glass"><h2>Journal</h2><div class="liste">${N.slice(0, n).map(x => lig(x, true)).join('')}</div>${N.length > n ? `<button class="plus" type="button" data-tout="dec">Voir les ${N.length} lignes</button>` : ''}</section>` : ''}`;
}
function iaHTML(){
  const l = [...(D.ia || [])].reverse(); if (!l.length) return vide('Les avis de Claude ne sont pas encore lancés. Ils arriveront ici chaque semaine, datés, avec ce qui leur donnerait tort. Ils ne passent aucun ordre : on les compare aux cours plus tard.');
  return `<section class="card glass"><h2>Avis de Claude<small>sans argent, aucun ordre</small></h2><div class="liste">${l.map(x => `<div class="lig"><div class="x"><b>${esc(maj(x.avis))}</b><small>${esc(maj(quand(x.t)))}</small><small style="color:var(--ink);font-size:.88rem;margin-top:4px">${esc(x.txt)}</small>${x.tort ? `<small>Aurait tort si : ${esc(x.tort)}</small>` : ''}</div></div>`).join('')}</div></section>`;
}
/* Témoin (v217) : ce qu'aurait fait un joueur qui connaît l'avenir, et la règle qui a retenu chaque robot. Calculé chaque nuit sur le serveur (programme « temoin »). */
const CAUSES = {'ni cassure, ni tendance':['Trop bas pour ses deux règles', 'sous sa moyenne et sous son plus haut récent'], 'pas encore de cassure':['Pas encore au plus haut', 'il attend que le cours dépasse son plus haut récent'],
  'tendance de fond en baisse':['Tendance de fond en baisse', 'le cours est sous sa moyenne'], 'déjà dedans':['Il était déjà dedans', 'ses règles avaient acheté avant'], 'acheté plus tard':['Acheté plus tard', 'une fois la hausse commencée'],
  'caisse prise':['Signal vu, caisse déjà prise', 'l’argent était dans une autre crypto'], 'aucun vote favorable':['Aucun vote favorable', 'le Bitcoin était plus bas qu’à ses 4 dates de comparaison'], 'pas assez de votes':['Pas assez de votes', 'un seul oui sur 4, sous son seuil'], 'autre':['Robot arrêté ou crypto pas suivie', '']};
const sansPoint = t => t.replace(/\.$/, '');
const jUTC = (t, h) => new Date(t * 1000).toLocaleString('fr-FR', h ? {day:'numeric', month:'short', hour:'2-digit'} : {day:'numeric', month:'short', timeZone:'UTC'});
function temHTML(){
  const T = D.tem; if (!T) return vide('Le témoin n’a encore rien envoyé. Il se calcule chaque nuit à 3 h 20 sur le serveur.');
  const p = T.duel && PER === 'duel' ? T.duel : T.mois, estDuel = p === T.duel, somB = v => v == null ? '<b>–</b>' : `<b class="${cl(v)}">${se(v)}</b>`;
  const carte = (n, r, c) => { if (!r) return ''; const mx = Math.max(...r.causes.map(x => Math.abs(x[2])), .01);
    return `<section class="card glass"><h2><span class="pt" style="background:${c};display:inline-block;margin-right:7px"></span>Robot ${n}<small>${n === 1 ? pl(r.nc, 'crypto') : 'Bitcoin seul'}</small></h2>
      <div><div class="val">${se(r.p)}</div><p class="tq">Le joueur parfait, en ${pl(r.n, 'coup')} de ${eur(r.m)}${n === 1 ? ', deux cryptos à la fois au plus' : ''}.${r.x == null ? '' : ` En réinvestissant tout${n === 1 ? ' sur une seule' : ''} : ${se(r.x)}.`}</p></div>
      <div class="stats"><div>${somB(r.g)}<span>ses règles, rejouées</span></div><div>${somB(r.vrai && r.vrai[0])}<span>en vrai${r.vrai && !estDuel ? ', depuis son activation' : ''}</span></div>${r.btc == null ? `<div><b>${r.ng}</b><span>${r.ng > 1 ? 'opérations rejouées' : 'opération rejouée'}</span></div>` : `<div>${somB(r.btc)}<span>Bitcoin gardé</span></div>`}</div>
      ${r.causes.length ? `<h2>Où étaient ses règles ?</h2><div>${r.causes.map(([k, x, e]) => { const [t, s] = CAUSES[k] || [maj(k), '']; return `<div class="cau"><span>${esc(t)}</span><b>${se(e)}</b><small>${esc(s)}</small><small style="text-align:right">${pl(x, 'coup')}</small><i style="--l:${Math.max(2, Math.abs(e) / mx * 100).toFixed(1)}%;--cr:${c}"></i></div>`; }).join('')}</div>` : ''}
      ${r.top.length ? `<details class="lig"><summary><div class="x"><b>Les ${r.top.length} meilleurs coups</b><small>et la règle en cause</small></div><span class="plus" style="align-self:center;padding:0;min-height:0">Voir</span></summary><div class="liste">${r.top.map(([s, a, b, g, t]) => `<div class="lig"><div class="x"><b>${esc(s)}</b><small>du ${esc(jUTC(a, n === 1))} au ${esc(jUTC(b, n === 1))}</small><small>${esc(maj(t))}.</small></div><div class="d"><b class="${cl(g)}">${sp(g)}</b></div></div>`).join('')}</div></details>` : ''}</section>`; };
  /* v218 : achats refusés et voulus, revendus après 1, 3 et 7 jours */
  const A = p.r1.avis, tous = L => L.filter(Boolean).map(x => x[2]), non = A ? tous(A.non) : [], lig = (t, L) => tous(L).length ? `<tr><td>${t}<br><span class="flat" style="font-size:.78rem">${nb(L.find(Boolean)[0], 0)}\u00a0cas</span></td>${L.map(x => x ? `<td><b class="${cl(x[2])}" style="font-weight:600">${sp(x[2])}</b><br><span class="flat" style="font-size:.78rem">${x[1]} % perdants</span></td>` : '<td class="flat">–</td>').join('')}</tr>` : '';
  const avis = A && `<section class="card glass"><h2>Robot 1 avait-il raison ?<small>revente après…</small></h2>
      <table class="rf"><thead><tr><th>Il disait</th>${A.j.map(n => `<th>${pl(n, 'jour')}</th>`).join('')}</tr></thead><tbody>${lig('Non', A.non)}${lig('Oui', A.oui)}</tbody></table>
      <p class="tq">Un achat d’essai à chaque moment, revendu après une durée fixe. ${non.every(x => x < 0) ? 'En moyenne, les achats qu’il a refusés auraient perdu : dire non l’a protégé.' : non.every(x => x > 0) ? 'En moyenne, les achats qu’il a refusés auraient gagné : dire non lui a coûté.' : 'Pour les refus, le résultat change avec la durée : rien de net.'} Il ne revend pas à date fixe : son vrai résultat est dans « ses règles, rejouées ».</p></section>`;
  return `${T.duel ? `<div class="seg" role="group" aria-label="Période">${[['duel', 'Depuis le départ'], ['mois', '30 jours']].map(([k, t]) => `<button type="button" data-perr="${k}" aria-pressed="${(k === 'duel') === estDuel}">${t}</button>`).join('')}</div>` : ''}
    <p class="tq">Du ${esc(jm(jour(p.a)))} au ${esc(sansPoint(jm(jour(p.z))))}. Le joueur parfait connaît l’avenir : personne ne peut l’atteindre. Il sert à voir ce que les règles ont laissé passer, pas à les changer.</p>
    ${carte(1, p.r1, 'var(--c1)')}${avis || ''}${carte(2, p.r2, 'var(--c2)')}${sommesHTML(T.mnt)}`;
}
function sommesHTML(m){
  if (!m || !m.l || !m.l.length) return ''; const i = Math.min(SOMME, m.l.length - 1), tab = (t, L) => { L = L.filter(x => m[x[1]]); if (!L.length) return ''; const x = m[L[0][1]];
    return `<table class="rf"><thead><tr><th>${t(x)}</th><th>Pire</th><th>Médiane</th><th>Meilleure</th></tr></thead><tbody>${L.map(([n, k]) => { const v = m[k].v[i], e = z => `<td class="${cl(z)}">${sg(z, 0)} €</td>`; return `<tr><td>${n}<br><span class="flat" style="font-size:.78rem">${v[4]} perdantes sur ${m[k].n}</span></td>${e(v[0])}${e(v[1])}${e(v[2])}</tr>`; }).join('')}</tbody></table>`; };
  const an = x => jour(x.depuis).toLocaleDateString('fr-FR', {month:'long', year:'numeric'});
  return `<section class="card glass"><h2>Et avec une autre somme ?<small>résultat après un an</small></h2><div class="seg" role="group" aria-label="Somme par robot">${m.l.map((s, k) => `<button type="button" data-somme="${k}" aria-pressed="${k === i}">${nb(s, 0)} €</button>`).join('')}</div>
    ${tab(x => `Départs depuis ${an(x)}`, [['Robot 1', 'r1'], ['Robot 2', 'r2c'], ['Bitcoin gardé', 'btcc']])}${tab(x => `Départs depuis ${an(x)}`, [['Robot 2', 'r2'], ['Bitcoin gardé', 'btc']])}
    <p class="tq">Règles rejouées sur le passé, avec un départ tous les 30 jours. Les années se chevauchent et le passé ne dit pas l’avenir. Les robots, eux, restent plafonnés à 50 € chacun. Calcul du ${esc(sansPoint(jm(new Date(m.t * 1000))))}.</p></section>`;
}
/* Cours (v219) : prix et volumes publics de Bitvavo, lus par l'appareil, sans clé. Si le navigateur n'a pas le droit de lire l'adresse habituelle, on passe par la connexion directe (WebSocket).
   La partie « ce qui manque » refait le calcul de robot 1 (signaux, robot.py) et les votes de robot 2 ; elle n'envoie rien aux robots. */
const LISTE10 = ['BTC', 'ETH', 'XRP', 'SOL', 'ADA', 'HYPE', 'DOGE', 'LINK', 'AVAX', 'XLM'];
const NOMS = {BTC:'Bitcoin', ETH:'Ethereum', XRP:'XRP', SOL:'Solana', ADA:'Cardano', HYPE:'Hyperliquid', DOGE:'Dogecoin', LINK:'Chainlink', AVAX:'Avalanche', XLM:'Stellar', USDC:'Dollars (USDC)'};
const H = 36e5, J1 = 24 * H, REGLE1 = {haut:40, moyenne:200, volume:300000, ecart:.003}, VOTES2 = [28, 56, 112, 224];   // réglages de robot 1 (config.ini) et de robot 2
const PERS = {j:['24 h', '15m', 96, H / 4], s:['7 j', '1h', 168, H], m:['30 j', '4h', 180, 4 * H], x:['6 mois', '1d', 182, J1], a:['1 an', '1d', 365, J1]};
let CR = {t:0, m:{}, d:{}}, CRE = '', crPause = 0, crEnCours = false, OUV = '', TRI = LS.get('robots:tri', 'vol'), PERC = LS.get('robots:perc', 'j'), CPTS = [], VIA = 'http', WSK = null, WID = 0;
if (!PERS[PERC]) PERC = 'j';
const ATT = new Map();
const cryptos = () => { const l = [...new Set((D.avis || []).filter(x => (x.b || 1) === 1).map(x => x.p).filter(p => /^[A-Z0-9]{2,10}$/.test(p)))]; return [...new Set([...LISTE10, ...l])]; };   // v232 : robot 1 n'en suit plus que 5 en USDC, les 10 restent affichées
function finWS(w, err){ if (WSK === w) WSK = null; for (const [k, a] of ATT) if (a.w === w){ ATT.delete(k); clearTimeout(a.z); a.non(err); } try{ w.close(); }catch{} }
function parWS(q){
  if (!WSK || WSK.readyState > 1){
    const w = WSK = new WebSocket('wss://ws.bitvavo.com/v2/'); w.file = [];
    w.onopen = () => { w.file.forEach(x => w.send(x)); w.file = []; };
    w.onmessage = e => { let m; try{ m = JSON.parse(e.data); }catch{ return; } const a = ATT.get(m.requestId);
      if (!a){ if (m.errorCode) finWS(w, new Error('Bitvavo ' + m.errorCode)); return; }
      ATT.delete(m.requestId); clearTimeout(a.z); m.errorCode ? a.non(new Error('Bitvavo ' + m.errorCode)) : a.oui(m.response);
      clearTimeout(w.z); w.z = setTimeout(() => { if (![...ATT.values()].some(x => x.w === w)) finWS(w, new Error('fin')); }, 15e3); };
    w.onerror = w.onclose = () => finWS(w, new Error('reseau'));
  }
  const w = WSK, id = ++WID, t = JSON.stringify({...q, requestId:id});
  return new Promise((oui, non) => { ATT.set(id, {oui, non, w, z:setTimeout(() => { ATT.delete(id); non(new Error('reseau')); }, 12e3)}); w.readyState === 1 ? w.send(t) : w.file.push(t); });
}
async function bitvavo(chemin, q){
  if (VIA === 'http') try{
    const c = new AbortController(), z = setTimeout(() => c.abort(), 12e3);
    try{ const r = await fetch('https://api.bitvavo.com/v2' + chemin, {cache:'no-store', signal:c.signal}); if (!r.ok) throw new Error('Bitvavo ' + r.status); return await r.json(); } finally{ clearTimeout(z); }
  }catch(e){ if (!(e instanceof TypeError)) throw e; VIA = 'ws'; }
  try{ return await parWS(q); }catch(e){ if (e.message === 'reseau') VIA = 'http'; throw e; }
}
const lireBougies = async (s, pas, n) => { const l = await bitvavo(`/${s}-EUR/candles?interval=${pas}&limit=${n}`, {action:'getCandles', market:s + '-EUR', interval:pas, limit:n});
  if (!Array.isArray(l)) throw new Error('forme'); return l.map(x => x.map(Number)).filter(x => x.length >= 6 && x.every(Number.isFinite)).sort((a, b) => a[0] - b[0]); };
const lire24 = async s => { let x = await bitvavo(`/ticker/24h?market=${s}-EUR`, {action:'getTicker24h', market:s + '-EUR'}); if (Array.isArray(x)) x = x.find(y => y.market === s + '-EUR');
  const o = {}; for (const k of ['open', 'high', 'low', 'last', 'volume', 'volumeQuote', 'bid', 'ask']) o[k] = x && x[k] != null && x[k] !== '' ? Number(x[k]) : null; if (!(o.last > 0)) throw new Error('forme'); return o; };
async function chargerCours(){
  if (crEnCours) return; crEnCours = true; const L = cryptos(), now = Date.now();
  const r = await Promise.allSettled(L.flatMap(s => { const m = CR.m[s] = CR.m[s] || {}, vieux = !m.b || now - m.tb > 5 * 60e3 || Math.floor(now / (4 * H)) !== Math.floor(m.tb / (4 * H));
    return [lire24(s).then(x => { m.k = x; m.t = now; }), vieux ? lireBougies(s, '4h', 215).then(b => { m.b = b; m.tb = now; }) : null]; }));
  const rate = r.filter(x => x.status === 'rejected'); const stop = rate.some(x => /429|105/.test(x.reason.message)); crPause = stop ? Date.now() + 5 * 60e3 : 0;
  CRE = !rate.length ? '' : stop ? 'Bitvavo demande de patienter quelques minutes avant de relire les cours.' : rate.length < L.length ? 'Une partie des cours n’a pas pu être lue.' : 'Les cours de Bitvavo n’ont pas pu être lus.';
  if (L.some(s => CR.m[s].t === now)) CR.t = now;
  crEnCours = false; if (OUV) chargerDetail(OUV); if (CODE && !OUV) chargerDetail('BTC'); if (AN()) chargerAn(); dessinerCours();
}
/* v220 : bougies d'un jour de toutes les cryptos, seulement quand la période « 1 an » est choisie (gardées 30 min) */
let anEnCours = false; const AN = () => PERC === 'a' || PERC === 'x';
async function chargerAn(){
  if (anEnCours) return; const L = cryptos().filter(s => { const d = CR.d[s + 'a']; return !d || !d.l || Date.now() - d.t > 30 * 60e3; }); if (!L.length) return;
  anEnCours = true;
  await Promise.allSettled(L.map(async s => { try{ CR.d[s + 'a'] = {t:Date.now(), l:await lireBougies(s, '1d', 366)}; }catch{ if (!(CR.d[s + 'a'] || {}).l) CR.d[s + 'a'] = {t:0, err:true}; } }));
  anEnCours = false; dessinerCours();
}
async function chargerDetail(s){
  const v = [PERC === 'm' ? null : PERC === 'x' ? 'a' : PERC, s === 'BTC' ? 'a' : null].filter((x, i, l) => x && l.indexOf(x) === i);
  await Promise.allSettled(v.map(async p => { const k = s + p, d = CR.d[k]; if (d && d.l && Date.now() - d.t < 55e3) return;
    try{ CR.d[k] = {t:Date.now(), l:await lireBougies(s, PERS[p][1], PERS[p][2] + 1)}; }catch{ if (!d) CR.d[k] = {t:0, err:true}; } }));
  if (OUV === s || !OUV) dessinerCours();
}
/* v227 : l'écran ne se redessine pas sous le doigt ni pendant un défilement ; il attend la fin du geste */
let DOIGT = false, DEFILE = 0, zDes = 0;
addEventListener('scroll', () => { DEFILE = Date.now(); }, {passive:true, capture:true});
document.addEventListener('pointerdown', () => { DOIGT = true; }, true); ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { DOIGT = false; DEFILE = Date.now(); }, true));
function dessinerCours(vues){
  clearTimeout(zDes); if (!(Array.isArray(vues) ? vues.includes(vueActuelle()) : surCours())) return;
  if (DOIGT || Date.now() - DEFILE < 500){ zDes = setTimeout(dessinerCours, 300, vues); return; }
  if (vues === EN_DIRECT) return rendre('vif');                                                                // v229 : seuls les chiffres changés sont réécrits
  const ouverts = [...document.querySelectorAll('#out details')].map(x => x.open); render();
  [...document.querySelectorAll('#out details')].forEach((x, i) => { if (ouverts[i]) x.open = true; });      // un détail ouvert le reste
}
/* v227 : valeur des robots calculée ici, en direct : euros en caisse + quantités (« vif » du résumé, suivi.py) × prix d'achat proposé chez Bitvavo, frais de vente retirés, comme robot 1.
   Sans quantités (ancien suivi) ou sans prix de moins de 2 minutes : le chiffre du serveur. */
const FRAIS = .0025, EN_DIRECT = ['ensemble', 'robots', 'eleve'];
const caisse = (a, b) => (a && a.vif && a.vif[b]) || null,
  caisse3 = (a, E) => E && E.e && (!a || E.t > a.t) ? {e:E.e.e, q:E.e.p ? {[E.e.p.s]:E.e.p.q} : {}, c:E.e.p ? E.e.p.c : 0} : null,      /* robot 3 : sa page part dès qu'il agit, avant le résumé */ detient = c => c ? Object.keys(c.q || {}) : [];
const serveur = (a, b) => { const r = a && a['r' + b]; return !r ? null : b === 2 ? r.now ?? r.val : r.val; };
/* v232 : la caisse de robot 1 peut être en USDC (« robot1 usdc ») : « vif » la donne alors comme une quantité d'USDC. Il ne suit plus que les 5 cryptos vendues en USDC, avec 0,05 % de frais ; l'USDC lui-même est compté sans frais, comme « robot1 etat ». Retour en euros : tout revient seul à l'état d'avant. */
const EN_USDC = ['BTC', 'ETH', 'SOL', 'XRP', 'ADA'], usdc = () => 'USDC' in ((caisse(D.direct, 1) || {}).q || {}), suivie = s => !usdc() || EN_USDC.includes(s);
const fraisDe = (s, c) => s === 'USDC' ? 0 : c && c.q && 'USDC' in c.q ? .0005 : FRAIS;
const vendre = (c, px) => c.e + detient(c).reduce((s, k) => s + c.q[k] * px(k) * (1 - fraisDe(k, c)), 0);
const prixVif = s => { const m = CR.m[s]; return m && m.k && Date.now() - m.t < 2 * 60e3 ? m.k.bid || m.k.last : null; };
function val(b){
  const f = b === 3 ? caisse3(D.direct, D.eleve) : null, c = f || caisse(D.direct, b), l = detient(c), v = f ? f.e + f.c : serveur(D.direct, b); if (v == null) return {v:null, vif:false};
  return l.length && l.every(prixVif) ? {v:vendre(c, prixVif), vif:true} : {v, vif:false};
}
/* v230 : le compte Bitvavo entier. « cpt » du résumé (suivi-solde) = {f: [[jour, euros versés ou retirés]…], t: heure de lecture, e: euros, q: {crypto: quantité}, x: {crypto: prix du serveur}}.
   Sans solde récent (clé de lecture pas installée, refus) : caisses des robots 1 et 2, plus ce qui a été versé au-delà de leurs 2 × 50 €. Robot 3, fictif, n'y est jamais. */
const cpt = () => (D.direct && D.direct.cpt) || {}, verseEnTout = () => cpt().f ? cpt().f.reduce((s, x) => s + x[1], 0) : VERSE;
function tenues(){
  const a = D.direct; if (!a) return null; const c = cpt(), lu = !!c.q; if (!lu && !(a.vif && (a.vif[1] || a.vif[2]))) return null;
  const Q = {}, de = {}; let euros = lu ? c.e : Math.max(0, verseEnTout() - 2 * DEPART);
  for (const b of [1, 2, 'm']){ const k = caisse(a, b); if (!k){ if (!lu && b !== 'm') euros += DEPART; continue; } if (!lu) euros += k.e; for (const s of detient(k)){ (de[s] = de[s] || []).push([b, k.q[s]]); if (!lu) Q[s] = (Q[s] || 0) + k.q[s]; } }
  if (lu) Object.assign(Q, c.q);
  const pos = (a.r1 && a.r1.pos) || [], L = Object.entries(Q).map(([s, q]) => { const r = de[s] || [], hors = q - r.reduce((n, x) => n + x[1], 0), seul = Math.abs(hors) <= q * .01, aM = r.length === 1 && r[0][0] === 'm', p = (aM ? (a.rm || {}).pos || [] : pos).find(y => y.p === s), vf = prixVif(s), px = vf || (c.x || {})[s] || p && p.x || null, v = px ? q * px * (1 - fraisDe(s, r.length === 1 && r[0][0] !== 2 ? caisse(a, r[0][0]) : null)) : null;
    return {s, q, px, v, vif:!!vf, qui:[...r.map(x => 'Robot ' + (x[0] === 'm' ? 'M' : x[0])), ...(hors > q * .01 ? ['Hors robots'] : [])].join(' et ').replace(/ et (Hors|Robot)/g, (_, m) => ' et ' + m.toLowerCase()), g:seul && r.length === 1 && r[0][0] !== 2 && p && p.cout > 0 && v != null ? v - p.cout : null}; }).filter(x => x.v == null || x.v >= .005);
  const total = L.reduce((n, x) => n + (x.v || 0), 0); return {L:L.sort((x, y) => (y.v || 0) - (x.v || 0)), euros, total, tout:euros + total, lu:lu ? c.t : 0, vif:L.some(x => x.vif) && L.every(x => x.vif || !x.px)};   // une crypto sans prix en euros ne bloque pas les autres
}
const heureS = t => new Date(t).toLocaleTimeString('fr-FR'), qteC = v => v.toLocaleString('fr-FR', {maximumSignificantDigits:5});
function cryptosHTML(){
  const T = tenues(); if (!T) return ''; const L = T.L, vus = L.filter(x => x.vif).map(x => CR.m[x.s].t);
  return `<section class="card" id="mesCryptos"><h2>Ton compte Bitvavo</h2><div class="stats"><div><b>${eur(T.tout)}</b><span>en tout</span></div><div><b>${eur(T.total)}</b><span>en crypto${T.L.some(x => x.s === 'USDC') ? ' et USDC' : ''}</span></div><div><b>${eur(T.euros)}</b><span>en euros</span></div></div>
    ${L.length ? `<div class="liste">${L.map(x => `<div class="lig"><div class="x"><b>${esc(NOMS[x.s] || x.s)}</b><small>${x.qui ? x.qui + ', ' : ''}${qteC(x.q)} ${esc(x.s)}${x.px ? `<br>Prix : ${prix(x.px)}` : ''}</small></div><div class="d"><b>${x.v == null ? '–' : eur(x.v)}</b>${x.g == null ? '' : `<small><span class="${cl(x.g)}">${se(x.g)}</span></small>`}</div></div>`).join('')}</div>
    <p class="tq">${T.vif ? `En direct, prix de ${heureS(Math.min(...vus))}.` : 'Prix de Bitvavo en attente : dernière valeur du serveur.'} Frais de vente retirés.</p>` : '<p class="tq">Aucune crypto pour l’instant. Dès que les robots en achètent, chaque montant s’affiche ici en direct.</p>'}
    <p class="tq">Versé : ${eur(verseEnTout())}. ${T.lu ? `Solde lu chez Bitvavo ${esc(quand(T.lu))}.` : cpt().f ? 'Bitvavo n’a pas donné le solde récemment : il est calculé avec les caisses des robots.' : 'Solde calculé avec les caisses des robots, en attendant la clé de lecture sur le serveur.'}</p></section>`;
}
/* v233 : robotm (« robotm achat btc » sur le serveur) : Yoann décide de l'achat, le robot de la sortie. « rm » du résumé : valeur, versé, positions ; « vif.m » : quantités, USDC compris. */
function mainHTML(){
  const m = (D.direct || {}).rm; if (!m || !(m.verse > 0 || m.nv || m.pos.length)) return ''; const v = val('m').v ?? m.val, q = (caisse(D.direct, 'm') || {}).q || {};
  return `<section class="card" id="robotM"><h2>Robot M, tes achats à la main</h2><div class="stats"><div><b>${eur(v)}</b><span>en tout</span></div><div><b class="${cl(v - m.verse)}">${se(v - m.verse)}</b><span>gagné ou perdu</span></div><div><b>${nb(q.USDC || 0, 2)}</b><span>USDC disponibles</span></div></div>
    ${m.pos.length ? `<div class="liste">${m.pos.map(p => { const px = prixVif(p.p), g = px && q[p.p] ? q[p.p] * px * (1 - .0005) - p.cout : null; return `<div class="lig"><div class="x"><b>${esc(NOMS[p.p] || p.p)}</b><small>Achetée ${esc(quand(p.le))}, ${eur(p.cout)}<br>Vente sous ${cours(p.stop)}${px ? `, cours à ${prix(px)}` : ''}${p.sec ? '' : '<br><b>pas de stop de secours</b>'}</small></div><div class="d">${g == null ? '' : `<b class="${cl(g)}">${se(g)}</b>`}</div></div>`; }).join('')}</div>` : '<p class="tq">Aucun achat en cours.</p>'}
    <p class="tq">${m.nv ? `${pl(m.nv, 'vente')}, dont ${m.ng} gagnante${m.ng > 1 ? 's' : ''}. ` : ''}Pour acheter, sur le serveur : <b>robotm achat btc</b></p></section>`;
}
let crH = 0, tnEnCours = false, dirA = Date.now();
async function chargerTenues(){
  if (tnEnCours) return; tnEnCours = true; try{ await lireTenues(); } finally{ tnEnCours = false; }
}
async function lireTenues(){
  const l = [...new Set([...[1, 2, 3, 'm'].flatMap(b => detient(b === 3 && caisse3(D.direct, D.eleve) || caisse(D.direct, b))), ...Object.keys(cpt().x || {})])]; if (!l.length) return; const now = Date.now();
  const r = await Promise.allSettled(l.map(async s => { const x = await lire24(s), m = CR.m[s] = CR.m[s] || {}; m.k = x; m.t = now; }));
  if (r.some(x => x.status === 'rejected' && /429|105/.test(x.reason.message))) crPause = Date.now() + 5 * 60e3;
  dessinerCours(EN_DIRECT);
}
/* v229 : le résumé seul est relu chaque minute ; un nouveau message (achat, vente) fait tout relire, sans attendre les 5 minutes */
async function guetter(){ try{ const a = await lire(''); if (a && (!D.direct || a.t > D.direct.t)) load(); }catch{} }
setInterval(() => { const t = Date.now(); if (document.hidden || !CODE || !EN_DIRECT.includes(vueActuelle())) return;
  if (t > crPause && t - crH >= 3e3){ crH = t; chargerTenues(); }                                            // v229 : 3 secondes (10 avant), seulement les cryptos détenues
  if (t - Math.max(dirA, chargeA) >= 60e3){ dirA = t; guetter(); } }, 1e3);
/* à chaque message du serveur : ce que la page aurait affiché au même instant, avec ce qu'elle savait avant, face à son chiffre. Le prix de cet instant vient des bougies d'une minute. */
async function prixA(s, t){
  const fin = t * 1000, l = await bitvavo(`/${s}-EUR/candles?interval=1m&limit=15&end=${fin + 60e3}`, {action:'getCandles', market:s + '-EUR', interval:'1m', limit:15, end:fin + 60e3});
  const b = (Array.isArray(l) ? l : []).map(x => x.map(Number)).filter(x => x[0] <= fin && fin - x[0] < 15 * 60e3 && x[4] > 0).sort((x, y) => y[0] - x[0])[0]; if (!b) throw new Error('forme'); return b[4];
}
async function comparer(avant, a, su3){
  const l = [];
  for (const b of [1, 2, 3]) try{
    const p = b === 3 && su3 || caisse(avant, b), n = caisse(a, b), reel = serveur(a, b), t = b === 1 && a.r1 && a.r1.vu ? Math.min(a.r1.vu, a.t) : a.t; if (!p || !n || reel == null || !detient(p).length && !detient(n).length || b === 2 && detient(n).length && a.r2.now == null || b === 3 && a.r3.est) continue;   // sans prix côté serveur, son chiffre n'est pas une vraie mesure
    const k = [...new Set([...detient(p), ...detient(n)])], o = k.some(s => Math.abs((p.q[s] || 0) - (n.q[s] || 0)) > 1e-6 * Math.max(p.q[s] || 0, n.q[s] || 0)), px = {};
    for (const s of detient(p)) px[s] = await prixA(s, t);
    l.push({t, b, c:Math.round(vendre(p, s => px[s]) * 100) / 100, s:reel, ...(o ? {o:1} : {})});
  }catch{}                                                                                                   // prix de cet instant introuvable : pas de comparaison, plutôt qu'une fausse
  if (!l.length) return; D.verif = fondre(D.verif, l, x => [x.b, x.t].join(), 60).sort((x, y) => x.t - y.t); LS.set('robots:donnees', D); dessinerCours(['robots']);
}
function verifHTML(){
  const a = D.direct; if (!a) return ''; if (!a.vif) return ''; const L = D.verif || [], calmes = L.filter(x => !x.o), moy = calmes.length ? calmes.reduce((s, x) => s + Math.abs(x.s - x.c), 0) / calmes.length : null, vifs = [1, 2, 3].filter(b => val(b).vif), ont = [1, 2, 3].some(b => detient(caisse(a, b)).length);
  return `<div class="card"><h2>Calcul de la page, face au serveur</h2>
    <p class="tq">${vifs.length ? `En direct avec les prix de Bitvavo : robot${vifs.length > 1 ? 's' : ''} ${vifs.join(', ').replace(/, (\d)$/, ' et $1')}.` : ont ? 'Prix de Bitvavo en attente : valeurs du serveur.' : 'Les robots n’ont que des euros en ce moment : rien à recalculer.'} Dernier message du serveur ${esc(quand(a.t))}.</p>
    ${L.length ? `${moy == null ? '' : `<p class="tq">Écart moyen : <b>${eur(moy)}</b> sur ${pl(calmes.length, 'comparaison')}${L.length > calmes.length ? ', sans celles où un ordre est passé' : ''}.</p>`}
    <div class="liste">${L.slice(-6).reverse().map(x => `<div class="lig"><div class="x"><b>Robot ${x.b}</b><small>${esc(quand(x.t))} : page ${eur(x.c)}, serveur ${eur(x.s)}${x.o ? '<br>Un ordre est passé entre deux messages' : ''}</small></div><div class="d"><b>${se(x.s - x.c)}</b></div></div>`).join('')}</div>` : '<p class="tq">Pas encore de comparaison. Elle se fait à chaque message du serveur, pour un robot qui détient une crypto.</p>'}</div>`;
}

const gros = v => v == null ? '–' : v >= 1e9 ? nb(v / 1e9, 1) + '\u00a0Md€' : v >= 1e6 ? nb(v / 1e6, v < 1e8 ? 1 : 0) + '\u00a0M€' : v >= 1e3 ? nb(v / 1e3, 0) + '\u00a0k€' : nb(v, 0) + '\u00a0€';
const prix = v => v == null ? '–' : v.toLocaleString('fr-FR', v >= 1000 ? {maximumFractionDigits:0} : v >= 1 ? {minimumFractionDigits:2, maximumFractionDigits:v < 10 ? 3 : 2} : {minimumSignificantDigits:4, maximumSignificantDigits:4}) + '\u00a0€';
const qte = v => v == null ? '–' : v >= 1e6 ? nb(v / 1e6, 1) + ' M' : v.toLocaleString('fr-FR', {maximumFractionDigits:v < 100 ? 2 : 0});
/* v220 : évolution sur la période choisie, la même dans la liste et dans le détail. 24 h : chiffre de Bitvavo ; 7 et 30 jours : bougies de 4 h ; 1 an : bougies d'un jour.
   → {v:% ou null, l:clôtures pour la petite courbe, depuis:date si la crypto est cotée depuis moins longtemps} */
function evolution(s, p){
  const m = CR.m[s] || {}, k = m.k, src = p === 'a' || p === 'x' ? (CR.d[s + 'a'] || {}).l : m.b, n = {j:7, s:42, m:180, x:182, a:365}[p], b = src ? src.slice(-n) : [];
  const d = p === 'j' ? k && k.open : b.length > 2 ? b[0][1] : null, f = k ? k.last : b.length ? b[b.length - 1][4] : null;
  return {v:d > 0 && f > 0 ? (f / d - 1) * 100 : null, l:[...b.slice(0, -1).map(x => x[4]), ...(f ? [f] : [])], depuis:p !== 'j' && b.length > 2 && b.length < n * .97 ? b[0][0] : 0};
}
/* mesures d'une crypto : hausse sur 24 h, volume face à l'habitude, et les deux niveaux que robot 1 compare à la dernière clôture de 4 h */
function mesures(s){
  const m = CR.m[s] || {}, k = m.k, o = {k, m, ev:evolution(s, PERC)}; o.var = o.ev.v; if (k){ o.vol = k.volumeQuote; o.ec = k.ask && k.bid ? (k.ask - k.bid) / k.ask : null; }
  if (m.b){
    const c = m.b.filter(x => x[0] + 4 * H <= Date.now()), z = c.map(x => x[4]), av = c.slice(-186, -6);
    if (av.length >= 60) o.hab = av.reduce((a, x) => a + x[4] * x[5], 0) / (av.length / 6);
    if (z.length >= REGLE1.moyenne){ o.clo = z[z.length - 1]; o.haut = Math.max(...z.slice(-1 - REGLE1.haut, -1)); o.moy = z.slice(-REGLE1.moyenne).reduce((a, x) => a + x, 0) / REGLE1.moyenne; o.signal = o.clo > o.haut && o.clo > o.moy; o.seuil = Math.max(o.haut, o.moy); if (k) o.manque = (o.seuil / k.last - 1) * 100; }
  }
  return o;
}
function petite(l){
  if (l.length < 5) return '<svg class="mini" viewBox="0 0 72 28"></svg>';
  const a = Math.min(...l), b = Math.max(...l), e = b - a || 1;
  return `<svg class="mini" viewBox="0 0 72 28" aria-hidden="true"><polyline points="${l.map((v, i) => (2 + i / (l.length - 1) * 68).toFixed(1) + ',' + (25 - (v - a) / e * 22).toFixed(1)).join(' ')}"/></svg>`;
}
const dateC = (t, p) => { const d = new Date(t); return p === 'a' || p === 'x' ? d.toLocaleDateString('fr-FR', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'}) : d.toLocaleDateString('fr-FR', {weekday:'short', day:'numeric', month:'short'}) + ', ' + d.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'}); };
/* v234 : bougies. Trop de points pour un téléphone : on en réunit plusieurs, alignés sur l'heure ou le jour (semaine : à partir du lundi). [nombre sur téléphone, sur grand écran, durée d'une bougie écrite] */
const REUNIR = {j:[2, 1, ['30 minutes', '15 minutes']], s:[4, 1, ['4 heures', '1 heure']], m:[6, 1, ['1 jour', '4 heures']], x:[7, 1, ['1 semaine', '1 jour']], a:[7, 7, ['1 semaine', '1 semaine']]};
let GRAPH = LS.get('robots:graph', 'courbe') === 'bougies' ? 'bougies' : 'courbe';
function reunir(l, p, k){
  if (k === 1) return l.map(x => [...x.slice(0, 5), x[5], x[4] * x[5]]); const o = [], pas = PERS[p][3], dec = pas === J1 && k === 7 ? 3 * J1 : 0; let c = null;
  for (const x of l){ const n = Math.floor((x[0] + dec) / (k * pas)); if (!c || c.n !== n){ c = [x[0], x[1], x[2], x[3], x[4], 0, 0]; c.n = n; o.push(c); } c[2] = Math.max(c[2], x[2]); c[3] = Math.min(c[3], x[3]); c[4] = x[4]; c[5] += x[5]; c[6] += x[4] * x[5]; }
  return o;
}
/* ordres réels des robots 1, 2 et M sur cette crypto, et leurs seuils de vente */
const NOMR = b => 'Robot ' + (b === 'm' ? 'M' : b);
const ordresDe = s => [...(D.ops || []).filter(x => !x.essai), ...(D.opsM || []).map(x => ({...x, b:'m'}))].filter(x => x.p === s && x.x > 0);
const seuilsDe = s => { const a = D.direct || {}; return [[1, a.r1], ['m', a.rm]].flatMap(([b, r]) => ((r && r.pos) || []).filter(x => x.p === s && x.stop > 0).map(x => ({b, v:x.stop}))); };
function coursGraph(s, l0, p){
  const bg = GRAPH === 'bougies', R = REUNIR[p], ix = innerWidth > 700 ? 1 : 0, l = bg ? reunir(l0, p, R[ix]) : l0, duree = PERS[p][3] * (bg ? R[ix] : 1), k = (CR.m[s] || {}).k;
  if (bg && k && k.last > 0){ const z = l[l.length - 1]; z[4] = k.last; z[2] = Math.max(z[2], k.last); z[3] = Math.min(z[3], k.last); }
  const large = innerWidth > 700, W = large ? 760 : 320, hp = large ? 220 : 150, hv = large ? 70 : 46, dr = large ? 64 : 56, h = 10, y0 = h + hp + 20, HT = y0 + hv + 22, n = l.length, pas = (W - dr) / n, X = i => (i + .5) * pas;
  let mi = Math.min(...l.map(x => x[bg ? 3 : 4])), ma = Math.max(...l.map(x => x[bg ? 2 : 4])); const e0 = ma - mi || ma * .01, SE = seuilsDe(s), vus = SE.filter(x => x.v < ma && mi - x.v < e0 * .5), OR = ordresDe(s).map(x => ({...x, i:l.findLastIndex(y => y[0] <= x.t * 1000)})).filter(x => x.i >= 0 && x.t * 1000 < l[n - 1][0] + duree + 60e3);   // seuil trop loin : écrit sous le graphique, il écraserait la courbe
  if (vus.length) mi = Math.min(mi, ...vus.map(x => x.v)); const g = e0 * (OR.length ? .13 : .06); mi -= g; ma += g;
  const Y = v => h + hp * (1 - (v - mi) / (ma - mi)), vol = l.map(x => bg ? x[6] : x[4] * x[5]), vm = Math.max(...vol, 1), br = (ma - mi) / 4, p10 = 10 ** Math.floor(Math.log10(br)), un = [1, 2, 2.5, 5, 10].map(x => x * p10).find(x => x >= br);
  let o = ''; const dec = Math.max(0, Math.min(8, -Math.floor(Math.log10(un)) + (Math.abs(un / 10 ** Math.floor(Math.log10(un)) - 2.5) < .01 ? 1 : 0)));
  for (let v = Math.ceil(mi / un) * un; v <= ma; v += un) o += `<line x1="0" x2="${W - dr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" stroke="var(--line)"/><text x="${W - dr + 6}" y="${(Y(v) + 4).toFixed(1)}">${nb(v, dec)}</text>`;
  if (bg){ const lc = Math.max(1.2, Math.min(14, pas * .72)); l.forEach((x, i) => { const c = x[4] >= x[1] ? 'var(--up)' : 'var(--down)', a = Y(Math.max(x[1], x[4])), z = Math.max(1, Y(Math.min(x[1], x[4])) - a); o += `<line x1="${X(i).toFixed(1)}" x2="${X(i).toFixed(1)}" y1="${Y(x[2]).toFixed(1)}" y2="${Y(x[3]).toFixed(1)}" stroke="${c}" stroke-width="1.2"/><rect x="${(X(i) - lc / 2).toFixed(1)}" y="${a.toFixed(1)}" width="${lc.toFixed(1)}" height="${z.toFixed(1)}" fill="${c}"/>`; });
    o += `<line x1="0" x2="${W - dr}" y1="${Y(l[n - 1][4]).toFixed(1)}" y2="${Y(l[n - 1][4]).toFixed(1)}" stroke="var(--ink-soft)" stroke-dasharray="1.5 3"/>`; }
  else o += `<polyline points="${l.map((x, i) => X(i).toFixed(1) + ',' + Y(x[4]).toFixed(1)).join(' ')}" fill="none" stroke="var(--c1)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(n - 1)}" cy="${Y(l[n - 1][4])}" r="4" fill="var(--c1)" stroke="var(--base)" stroke-width="2"/>`;
  for (const x of vus) o += `<line x1="0" x2="${W - dr}" y1="${Y(x.v).toFixed(1)}" y2="${Y(x.v).toFixed(1)}" stroke="var(--warn)" stroke-width="1.4" stroke-dasharray="6 4"/><text x="2" y="${(Y(x.v) + 13).toFixed(1)}" style="fill:var(--warn)">${NOMR(x.b)} vend ici</text>`;
  const poses = [], faits = new Set(); for (const x of OR){ const cle = [x.i, x.s, x.b].join(); if (faits.has(cle)) continue; faits.add(cle);   // un repère par robot, par sens et par bougie
    const a = x.s === 'a', cx = Math.min(W - dr - 6, Math.max(6, X(x.i))), d = a ? 1 : -1; let y = a ? Y(l[x.i][bg ? 3 : 4]) + 5 : Y(l[x.i][bg ? 2 : 4]) - 5;
    for (let r = 0; r < 6; r++){ const z = poses.find(q => Math.abs(q[0] - cx) < 12 && Math.min(q[1], q[1] + q[2] * 20) < Math.max(y, y + d * 20) && Math.max(q[1], q[1] + q[2] * 20) > Math.min(y, y + d * 20)); if (!z) break; y = d > 0 ? Math.max(z[1], z[1] + z[2] * 20) + 2 : Math.min(z[1], z[1] + z[2] * 20) - 2; } poses.push([cx, y, d]);   // repères voisins : l'un au-dessous de l'autre
    o += `<path d="M${cx.toFixed(1)} ${y.toFixed(1)}l5 ${8 * d}h-10z" fill="var(--ink)"/><text x="${cx.toFixed(1)}" y="${(a ? y + 19 : y - 10).toFixed(1)}" text-anchor="middle" style="fill:var(--ink);font-weight:700">${x.b === 'm' ? 'M' : esc(x.b)}</text>`; }
  o += `<line x1="0" x2="${W - dr}" y1="${y0 + hv}" y2="${y0 + hv}" stroke="var(--line)"/><text x="${W - dr + 6}" y="${y0 + 8}">${gros(vm)}</text>`;
  const lb = Math.max(.6, pas - (pas > 4 ? 1.5 : .4)); vol.forEach((v, i) => { const z = Math.max(.5, v / vm * hv); o += `<rect x="${(X(i) - lb / 2).toFixed(2)}" y="${(y0 + hv - z).toFixed(1)}" width="${lb.toFixed(2)}" height="${z.toFixed(1)}" fill="var(--c3)"${l[i][0] + duree > Date.now() ? ' opacity=".5"' : ''}/>`; });
  for (const [i, a] of [[0, 'start'], [Math.round((n - 1) / 2), 'middle'], [n - 1, 'end']]){ const d = new Date(l[i][0]); o += `<text x="${a === 'start' ? 0 : a === 'end' ? W - dr : X(i)}" y="${HT - 5}" text-anchor="${a}">${esc(p === 'j' ? d.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'}) : p === 'a' ? d.toLocaleDateString('fr-FR', {month:'short', year:'2-digit'}) : jm(d))}</text>`; }
  CPTS = l.map((x, i) => ({x:X(i) / W, y:X(i), l:x, v:vol[i], p, bg, o:OR.filter(z => z.i === i)}));
  const loin = SE.filter(x => !vus.includes(x)), F = (a, t) => `<span><b aria-hidden="true">${a}</b>${t}</span>`;
  return `<div class="tr-seg tr-gr" role="group" aria-label="Type de graphique" style="--n:2">${[['courbe', 'Courbe'], ['bougies', 'Bougies']].map(([a, t]) => `<button type="button" data-graph="${a}" aria-pressed="${a === GRAPH}">${t}</button>`).join('')}</div>
    <div class="g" id="cg"><svg viewBox="0 0 ${W} ${HT}" role="img" aria-label="${esc(NOMS[s] || s)} sur ${PERS[p][0]} : de ${prix(l[0][1])} à ${prix(l[n - 1][4])}. Dessous, les volumes échangés.">${o}<line id="cgl" y1="${h}" y2="${y0 + hv}" stroke="var(--ink-soft)" visibility="hidden"/></svg><div class="bulle" id="cgb" hidden></div></div>
    <div class="leg">${bg ? `<span><i style="border-top-width:10px;width:6px;border-color:var(--up)"></i>Hausse</span><span><i style="border-top-width:10px;width:6px;border-color:var(--down)"></i>Baisse</span><span>Une bougie : ${R[2][ix]}</span>` : '<span><i style="border-color:var(--c1)"></i>Cours en euros</span>'}<span><i style="border-top-width:8px;width:8px;border-color:var(--c3)"></i>Volume échangé</span>${OR.some(x => x.s === 'a') ? F('▲', 'achat d’un robot') : ''}${OR.some(x => x.s === 'v') ? F('▼', 'vente') : ''}</div>${loin.map(x => `<p class="tq">${NOMR(x.b)} vendra sous ${prix(x.v)}, plus bas que ce graphique.</p>`).join('')}`;
}
function viserCours(e){
  const b = $('#cgb'); if (!b) return; const g = e.target.closest && e.target.closest('#cg'), l = $('#cgl'); if (!g || !CPTS.length){ b.hidden = true; l.setAttribute('visibility', 'hidden'); return; }
  const r = g.getBoundingClientRect(), f = (e.clientX - r.left) / r.width, p = CPTS.reduce((a, q) => Math.abs(q.x - f) < Math.abs(a.x - f) ? q : a);
  l.setAttribute('x1', p.y); l.setAttribute('x2', p.y); l.setAttribute('visibility', 'visible');
  const va = (p.l[4] / p.l[1] - 1) * 100;
  b.innerHTML = `<b>${esc(dateC(p.l[0], p.p))}</b><br>` + (p.bg ? `Ouverture <b>${prix(p.l[1])}</b><br>Plus haut <b>${prix(p.l[2])}</b><br>Plus bas <b>${prix(p.l[3])}</b><br>Clôture <b>${prix(p.l[4])}</b> <span class="${cl(va)}">${sp(va)}</span>` : `Cours <b>${prix(p.l[4])}</b><br>De ${prix(p.l[3])} à ${prix(p.l[2])}`) + `<br>Volume <b>${gros(p.v)}</b>` + p.o.map(x => `<br>${NOMR(x.b)} ${x.s === 'a' ? 'achète' : 'vend'} à <b>${prix(x.x)}</b>${x.s === 'v' && x.g != null ? `, ${se(x.g)}` : ''}`).join('');
  b.hidden = false; const large = b.offsetWidth, px = p.x * r.width; b.style.left = Math.min(Math.max(0, p.bg ? (p.x < .45 ? px + 14 : px - large - 14) : px - large / 2), r.width - large) + 'px';   // bougies : à côté, pour ne pas cacher celle qu'on vise
}
document.addEventListener('pointermove', viserCours); document.addEventListener('pointerdown', viserCours);
const critere = (bon, t, s, v) => `<div class="cri"><svg viewBox="0 0 24 24" class="${bon ? 'up' : 'flat'}" role="img" aria-label="${bon ? 'Rempli' : 'Pas rempli'}">${bon ? '<path d="M5 12.5l4.5 4.5L19 7.5"/>' : '<path d="M7 7l10 10M17 7L7 17"/>'}</svg><div><b>${t}</b><small>${s}</small></div><span>${v}</span></div>`;
function detailCours(s, o){
  const k = o.k, p = PERC, br = p === 'm' ? {l:o.m.b} : CR.d[s + (p === 'x' ? 'a' : p)] || {}, l = br.l && br.l.slice(-PERS[p][2]);
  let corps;
  if (!l || l.length < 3) corps = `<p class="tq">${br.err || p === 'm' ? 'Cette courbe n’a pas pu être lue.' : 'Chargement…'}</p>`;
  else{
    const jj = p === 'j' && k, d = jj ? k.open : l[0][1], f = k ? k.last : l[l.length - 1][4], hi = jj ? k.high : Math.max(...l.map(x => x[2])), lo = jj ? k.low : Math.min(...l.map(x => x[3])), e = jj ? k.volumeQuote : l.reduce((a, x) => a + x[4] * x[5], 0), q = jj ? k.volume : l.reduce((a, x) => a + x[5], 0);
    const vp = o.ev.v ?? (f / d - 1) * 100;   // v220 : même chiffre que dans la liste
    corps = coursGraph(s, l, p) + `<div class="stats pt3"><div><b class="${cl(vp)}">${sp(vp)}</b><span>${o.ev.depuis ? 'depuis le ' + dateC(o.ev.depuis, 'a') : 'sur ' + PERS[p][0]}</span></div><div><b>${prix(hi)}</b><span>plus haut</span></div><div><b>${prix(lo)}</b><span>plus bas</span></div>
      <div><b>${gros(e)}</b><span>échangés</span></div><div><b>${qte(q)}</b><span>en ${esc(s)}</span></div><div><b>${p === 'j' ? (o.hab ? nb(o.vol / o.hab, 1) + '\u00a0×' : '–') : gros(e / (l.length * PERS[p][3] / J1))}</b><span>${p === 'j' ? 'l’habitude' : 'par jour'}</span></div></div>`;
  }
  const det = ((D.direct && D.direct.r1 && D.direct.r1.pos) || []).some(x => x.p === s); let rob = '';
  if (o.haut){
    const pr = new Date((Math.floor(Date.now() / (4 * H)) + 1) * 4 * H).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'}), v = x => sp((x / o.clo - 1) * 100);
    rob = !suivie(s) && !det ? '<h2>Robot 1 ne suit pas cette crypto</h2><p class="tq">Sa caisse est en USDC : il n’achète que Bitcoin, Ethereum, Solana, XRP et Cardano. Son fictif, resté en euros, la suit toujours.</p>' : `<h2>${det ? 'Robot 1 en détient déjà' : 'Ce que robot 1 attend pour acheter'}</h2><div>${critere(o.clo > o.haut, `Dépasser ${prix(o.haut)}`, 'son plus haut de 7 jours', o.clo > o.haut ? '' : v(o.haut))}${critere(o.clo > o.moy, `Être au-dessus de ${prix(o.moy)}`, 'sa moyenne de 33 jours', o.clo > o.moy ? '' : v(o.moy))}${o.vol == null ? '' : critere(o.vol >= REGLE1.volume, 'Au moins 300 000 € échangés', 'sur 24 heures', gros(o.vol))}${o.ec == null ? '' : critere(o.ec <= REGLE1.ecart, 'Écart achat/vente sous 0,3 %', 'entre le prix d’achat et de vente', nb(o.ec * 100, 2) + '\u00a0%')}</div>
      <p class="tq">Il compare la clôture de chaque période de 4 heures, la dernière à ${prix(o.clo)}. Prochaine à ${pr}. À droite, la hausse qui manque.${o.signal && !det ? ' Signal présent : il achète s’il lui reste assez de caisse et moins de 3 achats dans la journée.' : ''}</p>`;
  }
  if (s === 'BTC' && CR.d.BTCa && CR.d.BTCa.l){
    const c = CR.d.BTCa.l.filter(x => x[0] + J1 <= Date.now()).map(x => x[4]), n = c.length;
    if (n > 224){ const oui = VOTES2.filter(h => c[n - 1] > c[n - 1 - h]).length;
      rob += `<h2>Les 4 votes de robot 2</h2><div>${VOTES2.map(h => { const r = c[n - 1 - h]; return critere(c[n - 1] > r, `Plus haut qu’il y a ${h} jours`, `le cours était à ${prix(r)}`, c[n - 1] > r ? '' : sp((r / c[n - 1] - 1) * 100)); }).join('')}</div><p class="tq">${oui} oui sur 4, sur la dernière journée terminée. Il lui en faut en général 2 pour acheter. Il décide une fois par nuit.</p>`; }
  }
  return `<div class="det">${corps}${CODE ? rob : ''}</div>`;
}
function alertes(){
  const a = D.direct, l = [], now = Date.now() / 1000; if (PANNE) l.push(esc(PANNE)); if (!a) return l; const r = a.r1;
  if (now - a.t > 75 * 60) l.push(`<b>Plus de nouvelles du serveur depuis ${duree(now - a.t)}.</b> ${r && r.pos.some(p => p.sec) ? 'Les stops de secours posés chez Bitvavo restent actifs.' : 'Vérifie qu’il est allumé.'}`);
  else if (r && r.reel && a.t - r.vu > 900) l.push(`<b>Robot 1 ne tourne plus depuis ${duree(a.t - r.vu)}.</b> Le serveur, lui, répond.`);
  if (r && r.stop) l.push('<b>« robot stop » est posé :</b> robot 1 n’envoie plus aucun ordre.');
  if (r && r.st !== 'actif') l.push(`<b>Robot 1 est ${r.st === 'pause' ? 'en pause' : 'arrêté'}.</b> ${esc(r.mo)}`);
  const rm = a.rm; if (rm && (rm.verse > 0 || rm.pos.length)){ if (rm.stop) l.push('<b>« robotm stop » est posé :</b> robot M ne vend plus rien.'); else if (rm.st !== 'actif') l.push(`<b>Robot M est arrêté.</b> ${esc(rm.mo)}`); else if (a.t - rm.vu > 900) l.push(`<b>Robot M ne tourne plus depuis ${duree(a.t - rm.vu)}.</b>`); }
  if (r && !r.reel) l.push('Le mode réel de robot 1 est désactivé : ces chiffres ne bougent plus.');
  return l;
}
function lierHTML(){
  return `<section class="card glass lier"><h2>Relier cet appareil aux robots</h2><p>Sur le serveur, tape <b>suivi code</b>, puis colle ici le code affiché. Il reste sur cet appareil et donne seulement le droit de lire.</p>
    <form id="lier"><input id="codeRob" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="kr-…" aria-label="Code de suivi"><button class="btn main" type="submit">Relier</button><p id="codeMsg" aria-live="polite"></p></form></section>`;
}
document.addEventListener('click', e => {
  const gr = e.target.closest('[data-graph]'); if (gr){ GRAPH = gr.dataset.graph; LS.set('robots:graph', GRAPH); render(); return; }   // v234
  const cr = e.target.closest('[data-crypto]'), tr = e.target.closest('[data-tri]'), pc = e.target.closest('[data-perc]');   // v219
  if (cr || tr || pc){
    if (tr){ TRI = tr.dataset.tri; LS.set('robots:tri', TRI); } else if (pc){ PERC = pc.dataset.perc; LS.set('robots:perc', PERC); } else OUV = OUV === cr.dataset.crypto ? '' : cr.dataset.crypto;
    const s = cr && cr.dataset.crypto, y0 = cr && cr.getBoundingClientRect().top; render();
    const z = s && [...document.querySelectorAll('[data-crypto]')].find(b => b.dataset.crypto === s); if (z) scrollBy(0, z.getBoundingClientRect().top - y0);
    if (AN()) chargerAn(); if (OUV && !tr) chargerDetail(OUV); return;
  }
  const v = e.target.closest('[data-tout]'); if (v){ TOUT[v.dataset.tout] = true; render(); return; }
  const p = e.target.closest('[data-perr]'), s = e.target.closest('[data-somme]'); if (p || s){ if (p){ PER = p.dataset.perr; LS.set('robots:periode', PER); } else SOMME = +s.dataset.somme; render(); return; }
  if (e.target.closest('[data-oublier]')){ CODE = ''; D = {}; IMP = null; LS.del('robots:code'); LS.del('robots:donnees'); LS.del('robots:impots'); aller('ensemble'); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'lier') return; e.preventDefault();
  const c = $('#codeRob').value.trim().toLowerCase();
  if (!BON.test(c)){ $('#codeMsg').textContent = 'Ce n’est pas un code de suivi : il commence par « kr- » et fait 27 caractères.'; return; }
  CODE = c; LS.set('robots:code', c); render(); load(); chargerCours();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && CODE && Date.now() - chargeA > 60e3) load(); });
setInterval(() => { if (!document.hidden && CODE && Date.now() - chargeA > 5 * 60e3) load(); }, 30e3);
let crA = Date.now(); setInterval(() => { const t = Date.now(); if (!document.hidden && surCours() && t > crPause && t - Math.max(CR.t, crA) >= (vueActuelle() === 'cours' ? 10e3 : 60e3)){ crA = t; chargerCours(); } }, 2e3);   // v227 : cours relus toutes les 10 secondes sur l'onglet Cours (60 lectures par minute, Bitvavo en accepte 1 000), chaque minute sur Robots ; pause de 5 minutes si Bitvavo refuse
/* ---------- Robot 3 en direct (v228) ----------
   Le serveur envoie la leçon, la position et les ordres (sujet « -r », suivi.py, dans la minute après un ordre). La page refait le calcul de robot 3 (robot3.py : situation, note, choisir) avec les bougies d'une heure de Bitvavo.
   Elle ne lui envoie rien : si elle se trompe, robot 3 n'en sait rien. */
const SUIVEUR = .03, ACHATS_JOUR = 6, COUPURE = 5.5; let H3 = {t:0, b:{}, err:''}, h3EnCours = false, H3VUE = LS.get('robots:eleve', 'suite'), crE = 0, crP = 0, HAUT = {};
const situation = b => { const n = b.length, c = b[n - 1][4], j = b.slice(-24), m = j.reduce((s, x) => s + x[5] * x[4], 0) / 24; return [c / Math.max(...j.map(x => x[2])) - 1, c / b[n - 4][4] - 1, m ? b[n - 1][5] * c / m : 0]; };
const points = (L, x) => x.map((v, k) => L.p[k][L.b[k].filter(y => v > y).length]), noter = (L, x) => points(L, x).reduce((s, v) => s + v, 0);
const classer = (L, V) => Object.entries(V).map(([s, x]) => ({s, x, n:noter(L, x)})).sort((a, b) => b.n - a.n || a.x[0] - b.x[0] || (a.s < b.s ? 1 : -1));
/* bougies terminées, sans trou (une heure sans échange garde le dernier prix) ; suite = true : l'heure en cours compte comme si elle finissait maintenant, volume ramené à l'heure entière */
function heures(l, suite, now = Date.now()){
  const deb = Math.floor(now / H) * H, r = []; const vide1 = () => { const c = r[r.length - 1][4]; r.push([r[r.length - 1][0] + H, c, c, c, c, 0]); };
  for (const x of l.filter(x => x[0] < deb)){ while (r.length && r[r.length - 1][0] + H < x[0]) vide1(); r.push(x); }
  while (r.length && r[r.length - 1][0] < deb - H) vide1();
  if (suite && r.length){ const x = l.find(x => x[0] === deb); if (x) r.push([...x.slice(0, 5), x[5] / Math.max(1 / 12, (now - deb) / H)]); else vide1(); }
  return r;
}
async function chargerEleve(){
  if (h3EnCours || !D.eleve) return; h3EnCours = true; const now = Date.now();
  const r = await Promise.allSettled(D.eleve.L.c.map(async s => { H3.b[s] = await lireBougies(s, '1h', 32); })), rate = r.filter(x => x.status === 'rejected');
  if (rate.some(x => /429|105/.test(x.reason.message))) crPause = Date.now() + 5 * 60e3;
  H3.err = !rate.length ? '' : rate.length < r.length ? 'Une partie des cours n’a pas pu être lue : le classement est incomplet.' : 'Les cours de Bitvavo n’ont pas pu être lus.'; if (rate.length < r.length) H3.t = now;
  h3EnCours = false; await sommet(); dessinerCours(['eleve']);
}
/* plus haut depuis l'achat : celui du serveur, puis les prix vus depuis (robot 3 le relève chaque minute) */
async function sommet(){
  const p = D.eleve.e.p; if (!p) return; const d = D.direct || {}, sv = d.r3 && d.r3.p === p.s && d.r3.haut && d.t >= p.t ? [d.r3.haut, d.t] : [p.x, p.t], k = p.s + p.t, o = HAUT[k];
  if (o && o.t >= sv[1]) { o.h = Math.max(o.h, sv[0]); return; }
  let h = Math.max(sv[0], o ? o.h : 0); try{ const n = Math.min(720, Math.ceil((Date.now() / 1000 - sv[1]) / 60) + 1), l = await lireBougies(p.s, '1m', n); h = Math.max(h, ...l.filter(x => x[0] >= sv[1] * 1000).map(x => x[4])); }catch{}
  HAUT = {[k]:{h, t:Date.now() / 1000}};
}
const heureDe = t => new Date(t).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'});
const RAISON = t => { let m; return /ressemble/.test(t) ? 'Ressemblait aux achats du joueur parfait' : (m = /^gardee (\d+) h/.exec(t)) ? `Gardée ${m[1]} h, sa durée maximale` : (m = /^redescendu de (\S+) %/.exec(t)) ? `Retombée de ${m[1]} % sous son plus haut` : maj(t); };
const nomC = s => NOMS[s] || s, traits = x => `${nb(-x[0] * 100, 1)} % sous son plus haut de 24 h, ${sp(x[1] * 100)} en 3 h, volume × ${nb(x[2], 1)}`;
function eleveHTML(){
  const E = D.eleve; if (!E) return vide('Robot 3 n’a encore rien envoyé. Il faut installer « suivi-eleve » sur le serveur.');
  const L = E.L, e = E.e, p = e.p, now = Date.now(), v = val(3).v, dep = (D.direct && D.direct.r3 && D.direct.r3.dep) || 10, auj = new Date().toISOString().slice(0, 10), nA = e.j === auj ? e.n : 0, reste = Math.max(0, ACHATS_JOUR - nA);
  const stop = e.f ? 'Il s’est arrêté pour de bon : sa caisse est sous 5,50 €.' : e.a ? 'Il est en pause.' : '';
  let etat;
  if (p){
    const px = prixVif(p.s), k = (HAUT[p.s + p.t] || {}).h, haut = Math.max(p.x, k || 0, px || 0), seuil = haut * (1 - SUIVEUR), fin = (p.t + L.d * 3600) * 1000, g = px ? p.q * px * (1 - FRAIS) - p.c : null, mn = Math.max(0, Math.round((fin - now) / 60e3)), ici = px && (px <= seuil || mn === 0);
    etat = `<section class="card"><h2>Il détient ${esc(nomC(p.s))}</h2><p class="tq">Achetée ${esc(quand(p.t))} à ${prix(p.x)}, pour ${eur(p.c)}.</p>
      <div class="stats"><div><b>${prix(px)}</b><span>prix de vente</span></div><div><b class="${g == null ? 'flat' : cl(g)}">${g == null ? '–' : se(g)}</b><span>s’il vendait, frais compris</span></div><div><b>${prix(haut)}</b><span>plus haut depuis l’achat</span></div></div>
      <h2>Ce qui le fera vendre</h2><div>${critere(px && px <= seuil, `Redescendre à ${prix(seuil)}`, '3 % sous son plus haut', px ? px <= seuil ? '' : sp((seuil / px - 1) * 100) : '')}${critere(mn === 0, `Atteindre ${heureDe(fin)}`, `${L.d} h, sa durée maximale`, mn === 0 ? '' : `dans ${mn < 60 ? mn + ' min' : Math.floor(mn / 60) + ' h ' + String(mn % 60).padStart(2, '0')}`)}</div>
      <p class="tq">${ici ? '<b>Une condition est remplie : il devrait vendre dans la minute.</b> ' : ''}Il regarde le prix chaque minute. La première condition remplie suffit, qu’il gagne ou qu’il perde.</p></section>`;
  } else etat = `<section class="card"><h2>${stop ? 'Il ne joue plus' : 'Il n’a que des euros'}</h2><p class="tq">${stop || `Prochaine décision à ${heureDe((Math.floor(now / H) + 1) * H + 60e3)}. ${reste ? `Encore ${pl(reste, 'achat')} possible${reste > 1 ? 's' : ''} aujourd’hui, sur ${ACHATS_JOUR}.` : 'Il a déjà fait ses 6 achats du jour : il attend demain.'}`}</p></section>`;
  const suite = H3VUE === 'suite', V = {}; for (const s of L.c) if (H3.b[s]){ const b = heures(H3.b[s], suite); if (b.length >= 26) V[s] = situation(b); }
  const C = classer(L, V), hi = Math.max(L.s, ...C.map(x => x.n)), lo = Math.min(0, ...C.map(x => x.n)), P = x => ((x - lo) / (hi - lo || 1) * 100).toFixed(1), ok = C[0] && C[0].n >= L.s, h0 = Math.floor(now / H) * H, libre = !p && !stop && reste;
  const mot = !C.length ? '' : ok ? `<b>${esc(nomC(C[0].s))}</b> ${suite ? 'dépasse' : 'dépassait'} la barre.${libre ? suite ? ' S’il décidait maintenant, il l’achèterait.' : ' C’était son choix à cette heure.' : p ? ' Il a déjà une crypto : il n’en achète qu’une à la fois.' : ''}` : `Aucune ${suite ? 'n’atteint' : 'n’atteignait'} la barre : ${suite ? 'il n’achèterait rien.' : 'il n’avait rien à acheter.'}`;
  const regarde = `<section class="card"><h2>Ce qu’il regarde</h2><div class="seg" role="group" aria-label="Moment">${[['suite', `Pour ${new Date(h0 + H).getHours()} h`], ['der', `À ${new Date(h0).getHours()} h`]].map(([k, t]) => `<button type="button" data-eleve="${k}" aria-pressed="${k === H3VUE}">${t}</button>`).join('')}</div>
    ${H3.err ? `<p class="tq">${H3.err}</p>` : ''}${C.length ? `<p class="tq">${mot}${suite ? ' Provisoire : tout peut changer d’ici la fin de l’heure.' : ''}</p>
    <div>${C.map(x => { const q = points(L, x.x); return `<details class="lig el"><summary><div class="x"><b>${esc(nomC(x.s))}</b></div><b class="${x.n >= L.s ? 'up' : ''}">${sg(x.n)}</b><i class="el-b${x.n >= L.s ? ' ok' : ''}" style="--a:${P(Math.min(0, x.n))}%;--l:${(P(Math.max(0, x.n)) - P(Math.min(0, x.n))).toFixed(1)}%;--s:${P(L.s)}%"></i></summary><p>${[`${nb(-x.x[0] * 100, 1)} % sous son plus haut de 24 h`, `${sp(x.x[1] * 100)} sur 3 heures`, `Volume de l’heure × ${nb(x.x[2], 1)}`].map((t, k) => `${t} : <b>${sg(q[k])}</b>`).join('<br>')}</p></details>`; }).join('')}</div>
    <p class="tq">La note dit à quel point une crypto ressemble aux achats du joueur parfait. Le trait est la barre à dépasser : ${sg(L.s)}. Touche une ligne pour le détail.</p>` : H3.err ? '' : '<p class="tq">Lecture des cours…</p>'}</section>`;
  const O = [...E.o].reverse(), T = E.tot, ordres = `<section class="card"><h2>Ses ordres</h2>${T.n ? `<div class="stats"><div><b>${T.g} sur ${T.n}</b><span>coups gagnants</span></div><div><b class="${cl(T.s)}">${se(T.s)}</b><span>résultat des ventes</span></div><div><b>${eur(T.f)}</b><span>frais payés</span></div></div>` : ''}
    ${O.length ? `<div class="liste">${O.slice(0, 20).map(([t, s, a, eu, x, g, q]) => `<div class="lig"><div class="x"><b>${a === 'a' ? 'Achat' : 'Vente'} ${esc(nomC(s))}</b><small>${esc(maj(quand(t)))}, à ${prix(x)}<br>${esc(RAISON(q))}</small></div><div class="d"><b class="${g == null ? '' : cl(g)}">${g == null ? eur(eu) : se(g)}</b></div></div>`).join('')}</div>` : '<p class="tq">Aucun ordre pour l’instant.</p>'}</section>`;
  const ct = L.ct, lecon = `<section class="card"><h2>Ce qu’il a appris</h2><p class="tq">Il a étudié ${L.n} grands coups du joueur parfait. Juste avant, la crypto était à ${traits(L.m)}. D’habitude : ${traits(L.o)}.</p>
    ${ct ? `<p class="tq">Sur les 180 jours d’avant, ces règles ont fait fondre 10 € à ${eur(ct.fin)}${ct.fini ? ` en ${ct.j} jours` : ''}, avec ${ct.g} coups gagnants sur ${ct.n}. C’est pour cela qu’il reste en argent virtuel.</p>` : ''}</section>`;
  return `<div><p class="tr-res"><b>${eur(v)}</b> <span class="${cl(v - dep)}">${se(v - dep)}</span><br><small>${nb(dep, 0)} € fictifs, depuis le ${esc(jm(new Date(e.t0 * 1000)))}</small></p>${etat}${regarde}</div><div>${ordres}${lecon}<p class="pied">Dernière nouvelle de robot 3 ${esc(quand(E.t))}. Cette page refait ses calculs : elle peut différer un peu de ce qu’il a vraiment vu.</p></div>`;
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-eleve]'); if (!b) return; H3VUE = b.dataset.eleve; LS.set('robots:eleve', H3VUE); render(); });
async function lireEleve(){ try{ const x = await lire('-r'); if (x && x.L && (!D.eleve || x.t > D.eleve.t)){ D.eleve = x; LS.set('robots:donnees', D); await sommet(); dessinerCours(['eleve', 'robots']); } }catch{} }
setInterval(() => { const t = Date.now(); if (document.hidden || !CODE || vueActuelle() !== 'eleve') return;
  if (t - crP >= 60e3){ crP = t; lireEleve(); }
  if (t > crPause && (t - crE >= 60e3 || Math.floor(t / H) !== Math.floor(crE / H) && t % H > 5e3)){ crE = t; chargerEleve(); } }, 2e3);

/* ce que l'affichage (trading.js) utilise */
const depart = () => { const d = D.direct && D.direct.duel && D.direct.duel.depuis, j = (D.jours || [])[0]; return d || (j && j[0]) || null; };
/* la crypto la plus proche d'un achat par robot 1 ; null tant que les cours ne sont pas lus */
function attente1(){
  const pos = ((D.direct && D.direct.r1 && D.direct.r1.pos) || []).map(x => x.p), l = cryptos().filter(s => !pos.includes(s) && suivie(s)).map(s => ({s, o:mesures(s)})).filter(x => x.o.manque != null).sort((a, b) => (b.o.signal ? 1 : 0) - (a.o.signal ? 1 : 0) || a.o.manque - b.o.manque);
  return l.length ? {nom:NOMS[l[0].s] || l[0].s, manque:l[0].o.manque, signal:l[0].o.signal, pos} : pos.length ? {pos} : null;
}
/* votes de robot 2 sur la dernière journée terminée : [[jours, oui]…] */
function attente2(){
  const l = CR.d.BTCa && CR.d.BTCa.l; if (!l) return null; const c = l.filter(x => x[0] + J1 <= Date.now()).map(x => x[4]), n = c.length;
  return n > 224 ? VOTES2.map(h => [h, c[n - 1] > c[n - 1 - h]]) : null;
}
return {chargerImpots, get impots(){ return IMP; }, val, tenues, cryptosHTML, mainHTML, verifHTML, eleveHTML, essai:{situation, noter, classer, heures}, DEPART, VERSE, SERIES, load, chargerCours, chargerDetail, chargerAn, alertes, lierHTML, duelHTML, opsHTML, decHTML, iaHTML, temHTML, courbe, detailCours, mesures, cryptos, suivie, usdc, petite, prix, gros, sp, se, eur, cl, net, nb, NOMS, PERS, jour, jm, attente1, attente2, depart, dateC, AN,
  get relie(){ return !!CODE; }, get d(){ return D; }, get per(){ return PERC; }, set per(v){ PERC = v; LS.set('robots:perc', v); if (AN()) chargerAn(); if (OUV) chargerDetail(OUV); }, get ouv(){ return OUV; }, set ouv(v){ OUV = v; }, get tri(){ return TRI; }, get t(){ return CR.t; }, get chargeA(){ return chargeA; }, get erreur(){ return CRE; }, get an(){ return anEnCours; }};
})();
