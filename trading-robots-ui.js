// mon-ecran-version: 8a6acf76
/* Page Trading, section Robots (v236, maquette « Robots simplifiés » validée le 01/01/2027) : un tableau de bord, une fiche par robot, puis « Comparer » qui range le reste.
   Les nombres viennent de Robots.resume() (trading-calcul.js), le même calcul que le widget de KiosK. « Agir » envoie la demande par la télécommande si elle est reliée et si la demande est permise (v239, trading-commande.js), sinon donne la commande à coller sur le serveur.
   Commandes : /opt/robots/robots.py (robots-commandes, robotm 1.1). Si elles changent là-bas, changer ACTIONS. */
const RobotsUI = (() => {
const R = Robots, IU = {haut:'<path d="M5 19L19 5M9 5h10v10"/>', bas:'<path d="M5 5l14 14M9 19h10V9"/>', suite:'<path d="M9 5l7 7-7 7"/>'};
const fl = (d, k = '') => `<svg class="rb-ic ${k}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const pastille = st => `<span class="rb-st ${st}"><i></i>${TradingCalcul.STATUTS[st]}</span>`;
const tendance = s => { const v = R.sur24(s); return v == null ? '' : `<span class="rb-te ${v < 0 ? 'down' : 'up'}">${fl(v < 0 ? IU.bas : IU.haut)}${v < 0 ? 'En baisse' : 'En hausse'}, ${R.sp(v)} en 24 h</span>`; };
const mots = ['Aucun', 'Un', 'Deux', 'Trois', 'Quatre', 'Cinq', 'Six'];
const lien = (v, t, s) => `<button type="button" class="tr-f" data-aller="${v}"><span><b>${t}</b><small>${s}</small></span>${fl(IU.suite, 'go')}</button>`;
const paie = x => x.cout ?? x.v, de = n => (/^[AEIOUÉH]/.test(n) ? 'd’' : 'de ') + esc(n);
let ACT = -1, TOUS = false, PERC2 = 'vrai';

/* petite courbe des 24 dernières heures */
function mini(s){
  const l = R.trace(s, 0).map(x => x[1]); if (l.length < 4) return ''; const a = Math.min(...l), e = Math.max(...l) - a || 1, P = l.map((v, i) => [2 + i / (l.length - 1) * 78, 31 - (v - a) / e * 28]), z = P[P.length - 1], k = (R.sur24(s) ?? 0) < 0 ? 'down' : 'up';
  return `<svg class="rb-mi ${k}" viewBox="0 0 84 34" aria-hidden="true"><polyline points="${P.map(p => p.map(v => v.toFixed(1)).join()).join(' ')}"/><circle cx="${z[0]}" cy="${z[1].toFixed(1)}" r="3"/></svg>`;
}
/* Cassure2 : où en est son filtre, et ce que ça change. [la mesure, la phrase courte] */
function filtre5(){
  const r = (R.d.direct || {}).r5 || {}, d = r.t0 * 1000 - Date.now(), q = `${r.mk} % du marché en hausse`; if (r.mk == null) return ['', 'Son filtre n’a pas encore de mesure.'];
  return [q, d > 0 ? `Premier achat possible ${esc(R.quand(r.t0))}. Pour l’instant, ${q}.` : r.mk > 50 ? `${q} : il peut acheter, aux mêmes signaux que robot 1.` : `${q} : il n’achète pas. Il lui en faut plus de 50 %.`];
}
/* ce qu'il attend pour acheter, en une phrase */
function attend(x){
  if (x.st === 'arret') return ''; if (x.b === 'm') return x.usdc >= 6 ? `${R.nb(x.usdc, 2)} USDC prêts pour ton prochain achat.` : 'Sa caisse est vide : pour la remplir, voir « Agir ».';
  if (x.b === 1){ const w = R.attente1(); return !w || !w.nom ? 'Il attend qu’une crypto dépasse son plus haut récent.' : w.signal ? `Signal d’achat sur ${esc(w.nom)}.` : w.manque > 0 ? `Le plus proche d’un achat : ${esc(w.nom)}, s’il monte encore de ${R.nb(w.manque, 1)} %.` : `${esc(w.nom)} est au-dessus de son seuil, à confirmer.`; }
  if (x.b === 2){ const w = R.attente2(), n = w && w.filter(y => y[1]).length; return !w ? 'Il attend que le Bitcoin remonte.' : `${n ? `${n} oui sur 4` : 'Aucun oui sur 4'} pour le Bitcoin. ${n >= 2 ? 'Il devrait acheter à sa prochaine décision, cette nuit.' : 'Il lui en faut 2 pour acheter.'}`; }
  if (x.b === 5) return filtre5()[1];
  if (x.b === 4) return `Prochaine décision à ${new Date(Math.floor(Date.now() / 144e5 + 1) * 144e5).getHours()} h.`;
  const h = new Date(Math.floor(Date.now() / 36e5 + 1) * 36e5).getHours(); return `Prochaine décision à ${h} h.`;
}
function phrase(T){
  const pb = T.L.filter(x => x.st !== 'actif'), n = T.L.length, L = T.L.filter(x => x.mises.length), f = L.filter(x => !x.reel).length, vieux = Date.now() / 1000 - T.t;
  if (vieux > 75 * 60) return `Plus de nouvelles du serveur depuis ${R.duree(vieux)}. Ce qu’ils détiennent a pu changer.`;
  if (pb.length) return pb.map(x => `${x.nom} ${{muet:'ne répond plus', pause:'est en pause', arret:'est arrêté'}[x.st]}.`).join(' ');
  const ont = !L.length ? 'Aucun n’a d’argent misé en ce moment.' : L.length === 1 ? `Seul ${L[0].nom} a misé${f ? ', en argent fictif' : ''}.` : `${mots[L.length] || L.length} ont de l’argent misé${f === L.length ? ', mais fictif' : f ? `, dont ${mots[f].toLowerCase()} fictif${f > 1 ? 's' : ''}` : ''}.`;
  return `${n > 1 ? `Tes ${n} robots tournent.` : 'Ton robot tourne.'} ${ont}`;
}
function carte(x){
  const bas = x.mises.map(y => `<span class="rb-mise"><span><span class="l"><b>${R.eur(paie(y))}</b> sur <b>${esc(y.nom)}</b></span>${tendance(y.s)}</span>${mini(y.s)}</span>`).join('') || `<span class="rb-rien"><b>Rien de misé.</b> ${x.st === 'actif' ? attend(x) : ''}</span>`;
  return `<button type="button" class="rb-c" data-aller="robot" data-arg="${x.b}"><span class="h"><span><b class="n">${x.nom}</b>${pastille(x.st)}</span><b class="grand">${x.v == null ? '–' : R.eur(x.v)}</b></span>
    <span class="h2"><span>${x.genre}</span>${x.g == null ? '' : `<b class="${R.cl(x.g)}">${R.se(x.g)}</b>`}</span>${x.mot ? `<span class="rb-rien">${esc(x.mot)}</span>` : ''}${bas}${x.jumeau && x.jumeau.v != null ? `<span class="rb-ju"><span>Son jumeau, sans filtre</span><b>${R.eur(x.jumeau.v)}</b></span>` : ''}<span class="rb-go">Gérer ${x.nom}${fl(IU.suite)}</span></button>`;
}

/* ---------- tableau de bord ---------- */
function tableau(){
  if (!R.relie) return entete('Robots') + `<div class="wrap">${R.lierHTML()}</div>`;
  const T = R.resume(), b = `<button class="ib${TOURNE > 0 ? ' spin' : ''}" id="refreshBtn" type="button" aria-label="Actualiser">${ic('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>')}</button>`, tete = `<div class="tr-tete">${versKiosk}<h1 class="p">Robots</h1>${b}</div>`;
  if (!T) return `<div class="tr-hero"><div class="in">${tete}<p class="tr-ph">${R.chargeA && !TOURNE ? 'Le serveur n’a encore rien envoyé.' : 'Lecture du résumé…'}</p></div></div><div class="wrap">${panne()}${pied()}</div>`;
  const part = T.repos == null || T.mise + T.repos <= 0 ? null : T.mise / (T.mise + T.repos) * 100;
  return `<div class="tr-hero"><div class="in">${tete}<div><span class="rb-t">Argent misé en ce moment</span><div class="tr-mt"><span class="grand">${R.eur(T.mise)}</span>${T.gain == null ? '' : `<b class="rb-g ${T.gain < -.004 ? 'per' : T.gain > .004 ? 'gag' : ''}">${R.se(T.gain)}</b>`}</div></div>
    ${part == null ? '' : `<div><div class="rb-b" aria-hidden="true"><i style="width:${part.toFixed(1)}%"></i><i></i></div><div class="rb-l"><span>Misé</span><span>${R.eur(T.repos)} au repos</span></div></div>`}<p class="rb-ph">${phrase(T)}</p></div></div>
    <div class="wrap rb">${panne()}${Commande.relie ? gestes() : ''}<div class="rb-cs">${T.L.map(carte).join('')}</div>${Commande.relie ? '' : gestes()}<button type="button" class="lk rb-co" data-aller="comparer">Comparer les robots${fl(IU.suite)}</button></div>`;
}
/* v241 : les quatre gestes, en haut dès que la télécommande est reliée */
const GE = {acheter:['Acheter', '<path d="M12 5v14M5 12h14"/>'], vendre:['Vendre', '<path d="M12 19V5M6 11l6-6 6 6"/>'], arreter:['Arrêter', '<path d="M9 5v14M15 5v14"/>'], console:['Console', '<path d="M5 7l5 5-5 5M12 17h7"/>']};
const gestes = () => `<div class="rb-ge">${Object.entries(GE).map(([v, [t, d]]) => `<button type="button" class="btn${v === 'acheter' && Commande.relie ? ' main' : ''}" data-aller="${v}">${fl(d)}${t}</button>`).join('')}</div>`;
const panne = () => { const l = R.panne; return l ? `<div class="al" role="status">${ic('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.01"/>')}<span>${esc(l)}</span></div>` : ''; };
const pied = () => `<p class="pied">${Commande.relie ? 'Acheter, vendre et remettre en route demandent ton code personnel, vérifié par le serveur.' : 'Lecture seule : cette page ne peut rien acheter ni vendre.'} <button type="button" data-oublier>Retirer le code de suivi</button></p>`;

/* ---------- fiche d'un robot ---------- */
const DIT = {5:'Les règles de robot 1, mais il n’achète que si plus de la moitié du marché est en hausse. Argent fictif.', 4:'Calcule la chance de gagner de chaque signal de robot 1, et ne suit que les bons. Argent fictif.', 1:'Achète quand une crypto dépasse son plus haut récent. Argent réel.', 2:'Suit la tendance longue du Bitcoin. Argent réel.', 3:'Imite les meilleurs coups du passé. Argent fictif.', m:'Tu choisis l’achat, il s’occupe de la vente. Argent réel.'};
function actions(x){
  const c = 'robot' + x.b, a = x.st === 'actif' || x.st === 'muet', L = [], mis = x.mises.length, reprise = ['Le remettre en route', `${c} reprendre`, 'Il peut de nouveau acheter et vendre. Il te demandera d’écrire REPRENDRE.'];
  if (x.b === 3) return [a ? ['Mettre en pause', 'robot3 arreter', 'Arrête son jeu fictif. Aucun argent réel n’est concerné.'] : ['Le remettre en route', 'robot3 demarrer', 'Relance son jeu fictif.'], ['Voir son état', 'robot3 etat', 'Affiche sa caisse et ses derniers ordres.'], ['Voir ce qu’il a appris', 'robot3 lecon', 'Affiche sa leçon et son contrôle sur 180 jours.']];
  if (x.b === 5) return [a ? ['Mettre en pause', 'cassure2 arreter', 'Arrête son jeu fictif et celui de son jumeau. Aucun argent réel n’est concerné.'] : ['Le remettre en route', 'cassure2 reprendre', 'Relance son jeu fictif et celui de son jumeau.'], ['Voir son état', 'cassure2 etat', 'Affiche les deux caisses fictives et la mesure du marché.'], ['Voir les ordres', 'cassure2 ordres', 'Les 20 derniers, les siens et ceux de son jumeau.'], ['Voir son bilan', 'cassure2 bilan', 'Ce que le filtre a écarté, et ce que ces achats auraient donné.']];
  if (x.b === 4) return [a ? ['Mettre en pause', 'robot4 arreter', 'Arrête son jeu fictif. Aucun argent réel n’est concerné.'] : ['Le remettre en route', 'robot4 demarrer', 'Relance son jeu fictif.'], ['Voir son état', 'robot4 etat', 'Affiche ses quatre caisses fictives.'], ['Voir ses derniers signaux', 'robot4 signaux', 'Pour chacun : la chance annoncée, et s’il l’a suivi.'], ['Voir son bilan', 'robot4 bilan', 'Signaux suivis contre signaux laissés. Rien ne se conclut avant un an.']];
  if (Commande.relie){      // v241 : ces gestes ont leur écran
    if (!a) L.push(['Remettre en route', `${c} reprendre`, '', 'reprendre', x.b]);
    if (x.b === 'm' && a) L.push(['Acheter une crypto', 'robotm achat', x.usdc >= 6.03 ? `${R.nb(Math.min(x.usdc * .995, 22.5), 2)} USDC prêts` : 'Caisse presque vide', 'acheter']);
    if (mis) L.push([mis === 1 ? `Vendre : ${esc(x.mises[0].nom)}` : 'Vendre', `${c} vendre`, x.b === 'm' ? 'Il reste en route' : x.b === 2 ? 'Puis il reste à l’arrêt' : '', 'vendre', x.b]);
  }
  else if (!a) L.push(reprise);
  if (!Commande.relie && x.b === 'm' && a) L.push(['Acheter une crypto', 'robotm achat btc', 'Change btc en eth, sol, xrp ou ada. Il te demande de confirmer avant d’acheter.']);
  if (x.b === 1 && a) L.push(['Mettre en pause', 'robot1 pause', 'Il n’achète plus, mais il surveille toujours ses ventes.']);
  if (!Commande.relie && x.b === 1 && a && mis > 1) for (const y of x.mises) L.push([`Vendre seulement ${esc(y.nom)}`, `robot1 vendre ${esc(y.s)}`, `Il garde le reste et continue. Il te demandera d’écrire VENDRE ${esc(y.s)}.`]);
  if (mis && !Commande.relie) L.push(x.b === 'm' ? ['Vendre', 'robotm vendre', 'Il te demande quoi vendre, puis reste en route.'] : ['Tout vendre', `${c} vendre`, 'Vend au prix du moment, puis reste à l’arrêt. Il te demandera d’écrire VENDRE.']);
  if (x.b === 'm' && a) L.push(['Remplir sa caisse', 'robotm caisse', 'Lui donne les USDC du compte qui ne sont à aucun robot. Il te demandera d’écrire CAISSE.']);
  if (x.st !== 'arret') L.push(['L’arrêter d’urgence', `${c} stop`, `Plus aucun ordre, ni achat ni vente.${mis ? ' Il garde ce qu’il détient, sans surveiller la baisse.' : ''}`]);
  L.push(['Voir son état', `${c} etat`, 'Affiche sa caisse et ce qu’il détient.']); return L;
}
function agir(x){
  return `<div class="card rb-ag"><h2>Agir</h2>${Commande.derniere(x.b)}<div>${actions(x).map(([t, c, d, v, arg], i) => { if (v) return `<div class="a"><button type="button" data-aller="${v}"${arg == null ? '' : ` data-arg="${arg}"`}><b class="go2">${t}${d ? `<small>${d}</small>` : ''}</b>${fl(IU.suite, 'go')}</button></div>`; const tele = Commande.relie && Commande.permis(c), agit = tele && Commande.agit(c), o = ACT === i;
    return `<div class="a"><button type="button" data-agir="${i}" aria-expanded="${o}">${t}<span>${o ? 'Fermer' : tele ? agit ? 'Choisir' : 'Demander' : 'Commande'}</span></button>${!o ? '' : tele ? `<div class="d">${agit ? `<p class="tq">${d}${/ (stop|pause)$/.test(c) ? ' Pour le remettre en route, il faudra ton code personnel.' : ''}</p>` : ''}${agit ? '' : Commande.suite(c, true)}${Commande.enCours(c) ? '' : `<button type="button" class="btn ${/stop$/.test(c) ? 'stop' : 'main'}" data-tele="${c}">${agit || 'Demander au serveur'}</button>`}</div>` : `<div class="d"><div class="z"><code>${c}</code><button type="button" data-copier="${c}">Copier</button></div><p class="tq">À coller sur le serveur. ${d}</p></div>`}</div>`; }).join('')}</div></div>`;
}
function mise(x, y){
  const s3 = x.b === 3 ? R.sortie3() : null, z = s3 ? {...y, stop:s3.stop} : y, m = z.stop && y.px ? (1 - z.stop / y.px) * 100 : null, votes = x.b === 2 ? R.attente2() : null;
  const heure = s3 && new Date(s3.fin).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'}), passe = m != null && m <= 0;
  const vente = x.st === 'arret' ? 'À l’arrêt, il ne vendra pas tout seul.' : passe ? 'Le cours est passé sous son seuil : il devrait vendre.' : m != null ? `Il vendra si le cours redescend de <b>${R.nb(m, 1)} %</b>${s3 ? `, ou à ${heure} au plus tard` : ''}. Ce seuil monte avec le cours.` : x.b === 4 ? 'Il regarde toutes les 4 heures, et vend comme robot 1.' : x.b === 5 ? 'Il regarde tous les quarts d’heure, et vend comme robot 1. Son filtre ne joue que sur les achats.' : x.b === 2 ? `Il décide une fois par nuit.${votes ? ` En ce moment : ${votes.filter(v => v[1]).length} oui sur 4.` : ''}` : '';
  return `<div class="rb-c fi"><div class="h"><div><h2>Misé sur ${esc(y.nom)}</h2><small>${y.cout == null ? `Vaut ${R.eur(y.v)}` : `${R.eur(y.cout)} devenus ${y.v == null ? '–' : R.eur(y.v)}`}</small></div><div class="d">${y.g == null ? '' : `<b class="grand ${R.cl(y.g)}">${R.se(y.g)}</b>`}</div></div>
    ${tendance(y.s)}${R.grapheRobot(x.b, z)}${vente ? `<p>${vente}</p>` : ''}${y.le ? `<p class="tq">Achat ${esc(R.quand(y.le))}${typeof y.sec === 'number' ? `. Vente de secours posée chez Bitvavo à ${R.prix(y.sec)}` : x.reel && x.b !== 2 && !y.sec ? '. <b>Pas de vente de secours chez Bitvavo</b>' : ''}.</p>` : ''}</div>`;
}
function votesHTML(){
  const w = R.attente2(); if (!w) return ''; const n = w.filter(x => x[1]).length;
  return `<div class="rb-v" aria-hidden="true">${w.map((x, i) => `<i class="${i < n ? 'o' : ''}"></i>`).join('')}</div><div><b class="t">${n} oui sur 4 : le Bitcoin est-il…</b>${w.map(([j, oui, e]) => `<div class="tr-f"><span>Plus haut qu’il y a ${j} jours</span><b class="${oui ? 'up' : 'flat'}">${oui ? 'Oui' : 'Non'}, ${R.sp(e)}</b></div>`).join('')}</div>`;
}
function fiche(b){
  const T = R.relie && R.resume(), x = T && T.L.find(y => String(y.b) === String(b)), haut = `<div class="tr-tete rb-tt"><button class="rb-re" type="button" data-aller="robots">${ic('<path d="M15 5l-7 7 7 7"/>')}Robots</button>${x ? pastille(x.st) : ''}</div>`;
  if (!x) return haut + `<div class="wrap"><p class="tq">${R.relie ? 'Ce robot n’a encore rien envoyé.' : 'Relie d’abord cet appareil aux robots.'}</p></div>`;
  const O = R.ordres(x.b), n = TOUS ? 40 : 3, jO = t => { const d = new Date(t * 1000); return d.toLocaleDateString('fr-CA') === new Date().toLocaleDateString('fr-CA') ? 'Auj.' : R.jm(d); }, ch = (v, t, k = '') => `<div><b class="${k}">${v}</b><span>${t}</span></div>`;
  const repos = x.b === 2 ? 'Ses euros sont au repos.' : !x.reel ? '' : 'Son argent est au repos.';
  return haut + `<div class="wrap rbf"><div><h1>${x.nom}</h1><p class="de"><b>${x.b === 5 ? 'Double de robot 1' : `Robot\u00a0${String(x.b).toUpperCase()}`}.</b> ${DIT[x.b]}</p></div>${x.mot ? `<div class="al" role="status">${ic('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.01"/>')}<span>${esc(x.mot)}</span></div>` : ''}
    ${x.mises.map(y => mise(x, y)).join('')}${!x.mises.length ? `<div class="rb-c fi"><div><h2>Rien de misé</h2><p>${repos} ${attend(x)}</p></div>${x.b === 2 ? votesHTML() : ''}</div>` : x.b === 2 ? `<div class="rb-c fi">${votesHTML()}</div>` : ''}
    <div class="rb-s"><h2>Depuis le départ</h2><div class="stats">${ch(x.v == null ? '–' : R.eur(x.v), `pour ${R.nb(x.dep, x.dep % 1 ? 2 : 0)} € au départ`)}${ch(x.g == null ? '–' : R.se(x.g), 'gain ou perte', x.g == null ? '' : R.cl(x.g))}${x.nv == null ? '' : x.nv ? ch(`${x.ng} sur ${x.nv}`, x.ng > 1 ? 'ventes gagnantes' : 'vente gagnante') : ch('0', 'vente')}</div></div>
    ${x.b === 4 ? methodes() : x.b === 5 ? jumeau(x) : ''}
    ${O.length ? `<div class="rb-s"><div class="tr-h"><h2>Derniers ordres</h2>${O.length > 3 ? `<button class="lk" type="button" data-ordres>${TOUS ? 'Réduire' : 'Tout voir'}</button>` : ''}</div><div>${O.slice(0, n).map(o => `<details class="rb-o"><summary><span>${esc(jO(o.t))}</span><span>${o.a ? 'Achat' : 'Vente'} ${de(R.NOMS[o.p] || o.p)}${o.essai ? ' (essai)' : ''}</span><b class="${o.a || o.g == null ? '' : R.cl(o.g)}">${o.a || o.g == null ? (o.e == null ? '' : R.eur(o.e)) : R.se(o.g)}</b></summary><p class="tq">${esc(maj1(R.quand(o.t)))}${o.x ? `, à ${R.prix(o.x)}` : ''}.${o.txt ? ` ${esc(o.txt.replace(/\.*$/, ''))}.` : ''}</p></details>`).join('')}</div></div>` : ''}
    ${x.b === 3 && R.d.eleve ? `<div class="tr-l">${lien('eleve', 'Ce qu’il regarde en direct', 'Ses notes, sa leçon et tous ses ordres')}</div>` : ''}${agir(x)}</div>`;
}
/* robot 4 : sa règle et les trois autres, jouées en même temps avec 50 € fictifs chacune */
const METH = {proba:['Probabilités et risque', 'sa règle'], claude:['Règles de Claude', ''], tout:['Tout suivre', 'tous les signaux de robot 1'], rebond:['Rebond', 'achète après une forte chute']};
function methodes(){
  const m = ((R.d.direct || {}).r4 || {}).m; if (!m) return ''; const L = Object.entries(METH).filter(([k]) => m[k]).map(([k, [n, s]]) => ({n, p:(m[k][0] / R.DEPART - 1) * 100, e:m[k][0] - R.DEPART, s:[s, m[k][1] ? `${m[k][1]} vente${m[k][1] > 1 ? 's' : ''}, dont ${m[k][2]} gagnante${m[k][2] > 1 ? 's' : ''}` : 'aucune vente'].filter(Boolean).join(', ')}));
  return `<div class="rb-s"><h2>Ses ${mots[L.length].toLowerCase()} méthodes</h2><p class="tq">Les mêmes cryptos, 50 € fictifs chacune. Chiffres de son dernier calcul. Il faut un an pour conclure.</p>${barres(L)}</div>`;
}
/* Cassure2 : son filtre, son jumeau (les mêmes règles sans le filtre) et les achats que le filtre a écartés */
const ASSEZ5 = 30;
function jumeau(x){
  const r = (R.d.direct || {}).r5, j = x.jumeau; if (!r || !j) return ''; const [n, fini, tot, gag] = r.ec, pl = k => k > 1 ? 's' : '', vt = (nv, ng) => nv ? `${nv} vente${pl(nv)}, dont ${ng} gagnante${pl(ng)}` : 'aucune vente';
  const L = [['Cassure2', 'avec le filtre', x.v, x.nv, x.ng], ['Jumeau', j.fini ? 'sans filtre, arrêté à −15 €' : 'sans filtre', j.v, j.nv, j.ng]].filter(y => y[2] != null).map(([nom, s, v, nv, ng]) => ({n:nom, s:`${s}, ${vt(nv, ng)}`, p:(v / R.DEPART - 1) * 100, e:v - R.DEPART})), P = j.pos.map(p => esc(R.NOMS[p[0]] || p[0]));
  return `${r.mk == null ? '' : `<div class="rb-s"><h2>Son filtre</h2><p class="de"><b>${r.mk} % des 80 cryptos sont en hausse.</b> ${r.mk > 50 ? 'Plus de la moitié : il peut acheter.' : 'Il en faut plus de la moitié pour qu’il achète.'}</p><div class="rb-ma ${r.mk > 50 ? 'o' : ''}" aria-hidden="true"><i style="width:${Math.min(100, r.mk)}%"></i><u></u></div><p class="tq">En hausse : au-dessus de sa moyenne de 33 jours. Le trait marque la moitié.</p></div>`}
    <div class="rb-s"><h2>Face à son jumeau</h2><p class="tq">Partis ensemble, 50 € fictifs chacun, mêmes cours et mêmes frais. Seul le filtre change.</p>${barres(L)}<p class="tq">${P.length ? `Le jumeau détient ${P.length > 1 ? P.slice(0, -1).join(', ') + ' et ' + P[P.length - 1] : P[0]}.` : 'Le jumeau ne détient rien.'}</p></div>
    <div class="rb-s"><h2>Ce que le filtre a écarté</h2><p class="de">${!n ? 'Aucun achat écarté pour l’instant.' : `${n} achat${pl(n)} écarté${pl(n)}, dont ${fini} terminé${pl(fini)}.${fini ? ` Le jumeau les a faits : <b class="${R.cl(tot)}">${R.se(tot)}</b> en tout, ${gag} gagnant${pl(gag)}.` : ''}`}</p><p class="tq">${fini < ASSEZ5 ? `Trop tôt pour conclure : il faut ${ASSEZ5} achats écartés et terminés, sans doute plus d’un an.` : 'Assez d’achats pour un premier avis. Le filtre aide si leur total est négatif et si Cassure2 est devant.'}</p></div>`;
}
const maj1 = s => s ? s[0].toUpperCase() + s.slice(1) : '';

/* ---------- comparer, et tout ce qui est rangé dessous ---------- */
function barres(L){
  const hi = Math.max(0, ...L.map(x => x.p)), lo = Math.min(0, ...L.map(x => x.p)), e = hi - lo || 1, z = -lo / e * 100;
  return `<div class="rb-ba">${[...L].sort((a, b) => b.p - a.p).map(x => `<div class="tr-d"><span><b class="s">${x.n}</b>${x.s ? `<small>${x.s}</small>` : ''}</span><span class="v"><b class="${R.cl(x.p)}">${R.sp(x.p)}</b> ${R.se(x.e)}</span><span class="tr-z" style="--z:${z.toFixed(2)}%"><i class="${x.p >= 0 ? 'g' : 'p'}" style="left:${(x.p >= 0 ? z : z - Math.abs(x.p) / e * 100).toFixed(2)}%;width:${(Math.abs(x.p) / e * 100).toFixed(2)}%"></i></span></div>`).join('')}</div>`;
}
const GARDE = 'si tu avais juste acheté du Bitcoin';
function comparer(){
  const T = R.resume(), a = R.d.direct || {}, t = R.d.tem && R.d.tem.mois, n = R.DEPART, vrai = T ? T.L.filter(x => x.g != null).map(x => ({n:x.nom, p:x.g / x.dep * 100, e:x.g, s:x.reel ? '' : 'argent fictif'})) : [];
  const ju = T && (T.L.find(x => x.jumeau) || {}).jumeau; if (ju && ju.g != null) vrai.push({n:'Jumeau de Cassure2', p:ju.g / n * 100, e:ju.g, s:'sans filtre, argent fictif'});
  if (a.btc && a.btc.val) vrai.push({n:'Bitcoin gardé', p:(a.btc.val - n) / n * 100, e:a.btc.val - n, s:GARDE});
  const mois = t ? [['Robot 1', t.r1 && t.r1.g, ''], ['Robot 2', t.r2 && t.r2.g, ''], ['Bitcoin gardé', t.r2 && t.r2.btc, GARDE]].filter(x => x[1] != null).map(([k, v, s]) => ({n:k, p:v / n * 100, e:v, s})) : [], rejoue = PERC2 === 'mois' && mois.length, V = vrai.length && T ? (T.L.find(x => x.b === 1) || {}).nv : null;
  return retour('Comparer', 'robots') + `<div class="wrap rbf">${mois.length ? seg([['vrai', 'Depuis le départ'], ['mois', '30 jours rejoués']], 'rbper', rejoue ? 'mois' : 'vrai', 'Période') : ''}
    <p class="de">${rejoue ? 'Ce que leurs règles auraient donné sur les 30 derniers jours, pour 50 €.' : 'Ce que chaque robot a gagné ou perdu depuis son départ.'}</p>${(rejoue ? mois : vrai).length ? barres(rejoue ? mois : vrai) : '<p class="tq">Pas encore de résultat.</p>'}
    ${!rejoue && V != null && V < 30 ? `<p class="tq">Trop tôt pour conclure : ${V} vente${V > 1 ? 's' : ''} de robot 1, il en faut au moins 30.</p>` : ''}
    <div class="rb-s"><h2>Pour aller plus loin</h2><div>${lien('duel', 'Jour par jour', 'Les courbes de robot 1, de robot 2 et du Bitcoin')}${lien('journal', 'Journal complet', 'Chaque ordre et chaque décision, avec sa raison')}${lien('temoin', 'Le joueur parfait', 'Ce que les règles ont laissé passer')}${lien('avis', 'Avis de Claude', 'Un avis par semaine, sans aucun ordre')}${lien('compte', 'Ton compte Bitvavo', 'Ce qu’il contient, et le contrôle des calculs')}</div></div></div>`;
}
const journal = () => { const j = ['ordres', 'dec'].includes(JRN) ? JRN : 'tout'; return retour('Journal', 'comparer') + `<div class="wrap">${seg([['tout', 'Tout'], ['ordres', 'Ordres'], ['dec', 'Décisions']], 'jrn', j, 'Filtrer le journal')}${j === 'ordres' ? R.opsHTML() : j === 'dec' ? R.decHTML() : journalHTML(40)}</div>`; };
const duel = () => retour('Jour par jour', 'comparer') + `<div class="wrap">${R.duelHTML()}</div>`, avis = () => retour('Avis de Claude', 'comparer') + `<div class="wrap">${R.iaHTML()}</div>`;
const compte = () => retour('Ton compte Bitvavo', 'comparer') + `<div class="wrap">${R.cryptosHTML() || '<p class="tq">Pas encore de solde reçu.</p>'}${R.verifHTML()}${pied()}</div>`;

document.addEventListener('click', e => {
  const t = e.target.closest('[data-agir],[data-copier],[data-ordres],[data-rbper],[data-tele]'); if (!t) return; const d = t.dataset;
  if (d.tele){ if (Commande.agit(d.tele) && ACT >= 0){ ACT = -1; rendre(); } return; }
  if (d.copier){ (navigator.clipboard ? navigator.clipboard.writeText(d.copier) : Promise.reject()).then(() => { t.textContent = 'Copié'; }).catch(() => { const c = t.previousElementSibling, s = getSelection(), r = document.createRange(); r.selectNodeContents(c); s.removeAllRanges(); s.addRange(r); t.textContent = 'À copier'; }); return; }
  if (d.agir) ACT = ACT === +d.agir ? -1 : +d.agir; else if ('ordres' in d) TOUS = !TOUS; else PERC2 = d.rbper; rendre();
});
/* une ligne pour Ensemble */
const ligne = () => { const T = R.resume(); return !T ? '' : `${R.eur(T.mise)} misés, ${T.actifs} sur ${T.L.length} actifs`; };
/* alertes pour Ensemble : argent réel seulement */
function alertes(){
  const T = R.resume(), l = R.panne ? [esc(R.panne)] : []; if (!T) return l; const v = Date.now() / 1000 - T.t;
  if (v > 75 * 60) return [...l, `<b>Plus de nouvelles des robots depuis ${R.duree(v)}.</b> ${T.L.some(x => x.reel && x.mises.length) ? 'Les ventes de secours posées chez Bitvavo restent actives.' : 'Vérifie que le serveur est allumé.'}`];
  return [...l, ...T.L.filter(x => x.reel && x.st !== 'actif').map(x => `<b>${x.nom} : ${TradingCalcul.STATUTS[x.st].toLowerCase()}.</b> ${esc(x.mot)}`)];
}
return {alertes, tableau, fiche, comparer, journal, duel, avis, compte, ligne, neuf(){ ACT = -1; TOUS = false; Commande.neuf(); }};
})();
