// mon-ecran-version: 21874018
/* Page Trading : partie « placements » (v223 ; jusqu'à la v222 : invest.html). Calculs, fenêtres, verrou et synchro ; l'affichage est dans trading.js.
   ========== Réglages lus aussi par la tâche GitHub « Marchés » (outils/marches-data.mjs) ==========
   INDICES : le tableau « Marchés » (accueil:true → affiché aussi dans le widget de l'accueil).
   SUIVI   : tes placements à suivre, par code ISIN (ou symbole Yahoo dans « code » si l'ISIN n'est pas trouvé).
             Uniquement les codes : tes quantités et montants restent sur ton iPhone.
   SUIVI_PLUS : fonds ajoutés ici sans passer par le classeur ; la tâche les suit en plus de la liste du classeur (v223). */
const INDICES = CFG('marches.indices', [
  {id:'cac40',       code:'^FCHI',     nom:'CAC 40', accueil:true},
  {id:'eurostoxx50', code:'^STOXX50E', nom:'Euro Stoxx 50'},
  {id:'sp500',       code:'^GSPC',     nom:'S&P 500', accueil:true},
  {id:'nasdaq100',   code:'^NDX',      nom:'Nasdaq 100'},
  {id:'monde',       code:'EUNL.DE',   nom:'MSCI World', note:'via un ETF en euros', accueil:true},
  {id:'emergents',   code:'IS3N.DE',   nom:'Émergents', note:'via un ETF en euros'},
  {id:'or',          code:'GC=F',      nom:'Or', note:'en dollars'},
  {id:'brent',       code:'BZ=F',      nom:'Pétrole Brent', note:'en dollars'},
  {id:'eurusd',      code:'EURUSD=X',  nom:'EUR / USD', accueil:true, change:true}
]);
const SUIVI_CLASSEUR = CFG('marches.suivi', [
  {isin:'IE00B4L5Y983', code:'EUNL.DE', nom:'iShares Core MSCI World (Acc)'},        // cours Xetra en euros
  {isin:'LU1681045370', code:'AEEM.PA', nom:'Amundi MSCI Emerging Markets (Acc)'},   // Euronext Paris
  {isin:'LU1681048804', code:'500.PA',  nom:'Amundi S&P 500 (Acc)'},                 // Euronext Paris
  // pour en ajouter : {isin:'…'}  (ajoute code:'SYMBOLE' si l'ISIN n'est pas reconnu)
]);
const SUIVI_PLUS = [
  {isin:'IE00B4K48X80', code:'EUNK.DE', nom:'iShares Core MSCI Europe (Acc)'},       // cours Xetra en euros
  {isin:'LU0380865021', code:'XESC.DE', nom:'Xtrackers EURO STOXX 50 (Acc)', c:'Euro Stoxx 50'},  // cours Xetra en euros
  {isin:'IE00B4ND3602', code:'PPFB.DE', nom:'iShares Physical Gold', c:'Or physique'}            // cours Xetra en euros
];
const SUIVI = [...SUIVI_CLASSEUR, ...SUIVI_PLUS.filter(x => !SUIVI_CLASSEUR.some(y => (y.isin || y.code) === x.isin || y.code === x.code))];
/* Part des régions dans un fonds, par catégorie de ligne (à revoir de temps en temps) : le MSCI World est à 71 % américain en décembre 2026 */
const REGIONS = {monde:{us:.71, dev:.29}, usa:{us:1}, europe:{dev:1}, france:{dev:1}, emergents:{em:1}, or:{or:1}}, NOMS_REG = {us:'États-Unis', dev:'Autres pays', em:'Émergents', or:'Or', st:'Sans actions'};
/* Repères mis à jour à la main */
const LIVRET_A = {taux:1.7, depuis:'2026-08-01'};
const AGENDA = [
  {d:'2026-10-28', t:'Décision de taux de la Fed'},
  {d:'2026-10-29', t:'Décision de taux de la BCE'},
  {d:'2026-12-09', t:'Décision de taux de la Fed'},
  {d:'2026-12-17', t:'Décision de taux de la BCE'},
  {d:'2027-01-27', t:'Décision de taux de la Fed'},
  {d:'2027-02-04', t:'Décision de taux de la BCE'},
  {d:'2027-03-17', t:'Décision de taux de la Fed'},
  {d:'2027-03-18', t:'Décision de taux de la BCE'},
  {d:'2027-04-28', t:'Décision de taux de la Fed'},
  {d:'2027-04-29', t:'Décision de taux de la BCE'},
  {d:'2027-06-09', t:'Décision de taux de la Fed'},
  {d:'2027-06-10', t:'Décision de taux de la BCE'},
  {d:'2027-07-22', t:'Décision de taux de la BCE'},
  {d:'2027-07-28', t:'Décision de taux de la Fed'},
  {d:'2027-09-09', t:'Décision de taux de la BCE'},
  {d:'2027-09-15', t:'Décision de taux de la Fed'},
  {d:'2027-10-27', t:'Décision de taux de la Fed'},
  {d:'2027-10-28', t:'Décision de taux de la BCE'},
  {d:'2027-12-08', t:'Décision de taux de la Fed'}
];
/* Fiscalité 2026 (à revoir si la loi change) */
const FISC = {ctIR:12.8, ctPS:18.6, avPS:17.2, avIRavant8:12.8, avIRapres8:7.5, avIRapres8haut:12.8, avSeuil:150000, abattSeul:4600, abattCouple:9200, peePS:18.6};

/* ========== Outils ========== */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = {get(k, d){ try{ const v = JSON.parse(localStorage.getItem(k)); return v ?? d; }catch{ return d; } },
            set(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch{} }};
const autoOn = k => { try{ const r = JSON.parse(localStorage.getItem('rafraichissement')) || {}; return r[k] !== false; }catch{ return true; } };
const DAY = 86400e3, TODAY = Math.floor(Date.now() / DAY), YEAR = new Date().getFullYear();
const CATS = {
  monde:{n:'Actions monde', c:'#274c77'}, europe:{n:'Actions Europe', c:'#6096ba'}, france:{n:'Actions France', c:'#3d6b97'},
  usa:{n:'Actions États-Unis', c:'#1b3656'}, emergents:{n:'Actions émergentes', c:'#4c86b0'}, obligations:{n:'Obligations', c:'#a3cef1'},
  or:{n:'Or', c:'#c9a227'}, fondseuros:{n:'Fonds euros', c:'#8b8c89'}, monetaire:{n:'Monétaire', c:'#c5ced6'}, autre:{n:'Autre', c:'#5a6773'}
};
const COMPTES = {ct:'Compte-titres', av:'Assurance-vie', pee:'PEE'};

let LIGNES = LS.get('invest:lignes', []);
let VERS = LS.get('invest:versements', []);          // versements et retraits par compte : {compte, date:'AAAA-MM-JJ', montant (retrait < 0)}
const saveV = () => { LS.set('invest:versements', VERS); syncPlusTard(); };
let REG = Object.assign({situation:'seul', avOuverture:'', avVerse:null, gainsAnnee:{an:YEAR, v:0}, mvReport:0, cible:{}, tolerance:5, maxLigne:25, verrou:false}, LS.get('invest:reglages', {}));
if (!REG.gainsAnnee || REG.gainsAnnee.an !== YEAR) REG.gainsAnnee = {an:YEAR, v:0};
let M = LS.get('invest:marches', null), A = null, loadedAt = 0;
let montant = null, ctLine = null;
let PERIM = LS.get('invest:perimetre', 'tout') === 'ct' ? 'ct' : 'tout';   // « Tout » ou « Compte-titres » seul (le widget d'accueil suit ce choix)
const dansPerim = l => PERIM === 'tout' || l.compte === PERIM;
/* Cadenas : ouvert jusqu'à la fermeture de l'appli, ou jusqu'à ce qu'on le referme (partagé avec le widget de l'accueil) */
const ouvert = () => { try{ return sessionStorage.getItem('invest:ouvert') === '1'; }catch{ return false; } };
const setOuvert = v => { try{ v ? sessionStorage.setItem('invest:ouvert', '1') : sessionStorage.removeItem('invest:ouvert'); }catch{} };
const LOCK_IC = {ferme:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><path d="M12 14.5v2.5"/>', ouvert:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 7.6-1.7"/><path d="M12 14.5v2.5"/>'};
/* Synchronisation chiffrée entre appareils (synchro.js, réglée dans la page État) */
const SYNC = {local:() => Synchro.investLocal(), choisir:(...a) => Synchro.conflit('Ton portefeuille')(...a),
  appliquer:v => { Synchro.investAppliquer(v); LIGNES = LS.get('invest:lignes', []); REG = LS.get('invest:reglages', {}); VERS = LS.get('invest:versements', []); render(); toastMsg('Mis à jour depuis un autre appareil'); }};
const syncPlusTard = () => { if (window.Synchro && Synchro.actif()) Synchro.plusTard('invest', SYNC); };
const syncMaintenant = async () => { if (window.Synchro && Synchro.actif() && await Synchro.pret()){ await Synchro.partie('invest', SYNC); stamp(); } syncFaite = true; await planifier(); };
let syncFaite = false;                                    // v221 : les versements programmés attendent la première synchro, puis chaque relecture des cours
const saveL = () => { LS.set('invest:lignes', LIGNES); syncPlusTard(); }, saveR = () => { LS.set('invest:reglages', REG); syncPlusTard(); };

const {num, jourDe, opsDe, serie, at} = TradingCalcul, {quoteOf, FX, fxOf, valeur} = TradingCalcul.placements(() => M);   // v236 : calculs communs avec le widget de KiosK (trading-calcul.js)
const fmt = (v, d = 0) => v == null || !isFinite(v) ? '—' : v.toLocaleString('fr-FR', {minimumFractionDigits:d, maximumFractionDigits:d});
const masked = () => verrouActif() && !ouvert();          // fermé : montants masqués et rien n'est modifiable
const bloque = () => masked();
const eur = (v, d = 0) => masked() ? '•••• €' : `${fmt(v, d)} €`;
const eurAlways = (v, d = 0) => `${fmt(v, d)} €`;
const eurSigne = v => v == null || !isFinite(v) ? '' : masked() ? '•• €' : `${v > 0.5 ? '+' : v < -0.5 ? '−' : ''}${fmt(Math.abs(v))} €`;
const pct = (x, d = 1) => x == null || !isFinite(x) ? '—' : (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x * 100).toLocaleString('fr-FR', {minimumFractionDigits:d, maximumFractionDigits:d}) + ' %';
const cls = x => x == null || !isFinite(x) || Math.abs(x) < 5e-5 ? 'flat' : x > 0 ? 'up' : 'down';
const perLabel = p => { const m = /^(\d{4})-(\d{2})$/.exec(p || ''); return m ? new Date(+m[1], +m[2] - 1, 1).toLocaleDateString('fr-FR', {month:'short', year:'numeric'}) : p ? new Date(p).toLocaleDateString('fr-FR', {day:'numeric', month:'short'}) : ''; };

/* ========== Cours ========== */
/* v220 : opérations notées sur une ligne (ops) : {id, d:'AAAA-MM-JJ', q:parts (vente < 0), m:euros (retrait < 0), a:1 si elle a changé la ligne, c:effet sur le prix de revient}.
   La quantité et la valeur de la ligne restent celles d'aujourd'hui ; les opérations servent à retrouver celles d'une date passée. */
const partsLe = (l, d) => Math.max(0, (num(l.qte) || 0) - opsDe(l).reduce((s, o) => s + (jourDe(o.d) > d ? o.q || 0 : 0), 0));
const manuelLe = (l, d) => Math.max(0, (num(l.valeur) || 0) - opsDe(l).reduce((s, o) => s + (jourDe(o.d) > d ? o.m : 0), 0));
const fluxDe = (L, d0) => L.flatMap(l => opsDe(l).map(o => ({d:jourDe(o.d), m:o.m}))).filter(x => x.d > d0);
/* gain sur une période, sans l'argent ajouté ; le pourcentage tient compte du temps passé par chaque versement (méthode de Dietz) */
function gainPeriode(v0, v1, flux, d0, d1){
  const f = flux.reduce((s, x) => s + x.m, 0), e = v1 - v0 - f, base = v0 + flux.reduce((s, x) => s + x.m * Math.max(0, d1 - x.d) / Math.max(1, d1 - d0), 0);
  return {e, f, v:base > 1 ? e / base : null};
}
const vide = l => l.type === 'cote' && num(l.qte) === 0;                     // v224 : fonds programmé, premier achat pas encore passé
const cout = l => vide(l) ? 0 : l.compte === 'ct' ? (num(l.qte) != null && num(l.pru) != null ? num(l.qte) * num(l.pru) : null) : num(l.investi);

function analyse(){
  const rows = LIGNES.map(l => ({l, ...valeur(l), cost:cout(l)}));
  const ok = rows.filter(r => r.v != null);
  const total = ok.reduce((s, r) => s + r.v, 0), prevTot = ok.reduce((s, r) => s + (r.prev ?? r.v), 0);
  const withCost = ok.filter(r => r.cost != null && r.cost > 0);
  const pv = withCost.length ? withCost.reduce((s, r) => s + r.v - r.cost, 0) / withCost.reduce((s, r) => s + r.cost, 0) : null;
  const cats = {}; ok.forEach(r => { const k = r.l.cat || 'autre'; cats[k] = (cats[k] || 0) + r.v; });
  const env = {}; ok.forEach(r => { env[r.l.compte] = (env[r.l.compte] || 0) + r.v; });
  /* règles */
  const rules = [];
  const cible = Object.entries(REG.cible || {}).filter(([, v]) => num(v) > 0);
  if (total > 0 && cible.length){
    const keys = new Set([...cible.map(([k]) => k), ...Object.keys(cats)]);
    keys.forEach(k => { const w = (cats[k] || 0) / total * 100, c = num((REG.cible || {})[k]) || 0, d = w - c;
      if (Math.abs(d) > (num(REG.tolerance) ?? 5)) rules.push({lvl:'warn', court:`${(CATS[k] || CATS.autre).n} ${d > 0 ? '+' : '−'}${fmt(Math.abs(d))} pts vs cible`,
        t:`<b>${esc((CATS[k] || CATS.autre).n)} ${d > 0 ? '+' : '−'}${fmt(Math.abs(d))} pts</b> ${d > 0 ? 'au-dessus' : 'en dessous'} de ta cible (écart toléré : ${fmt(num(REG.tolerance) ?? 5)} pts)`}); });
    if (!rules.length) rules.push({lvl:'ok', t:'Répartition dans ta cible'});
  } else if (total > 0) rules.push({lvl:'info', t:'Pas encore de répartition cible : fixe-la dans Réglages › Mes placements'});
  const maxL = num(REG.maxLigne) ?? 25;
  const lourdes = total > 0 ? ok.filter(r => !['fondseuros', 'monetaire'].includes(r.l.cat) && r.v / total * 100 > maxL) : [];
  lourdes.forEach(r => rules.push({lvl:'warn', court:`${r.l.nom} pèse ${fmt(r.v / total * 100)} % du total`, t:`<b>${esc(r.l.nom)}</b> pèse ${fmt(r.v / total * 100)} % du total (limite : ${fmt(maxL)} %)`}));
  if (total > 0 && !lourdes.length) rules.push({lvl:'ok', t:`Aucune ligne au-dessus de ${fmt(maxL)} % du total (hors fonds euros et monétaire)`});
  rows.filter(r => r.manuel && r.l.date && TODAY - Date.parse(r.l.date) / DAY > (r.l.compte === 'pee' ? 120 : 400)).forEach(r => rules.push({lvl:'warn', court:`${r.l.nom} : valeur à mettre à jour`, t:`<b>${esc(r.l.nom)}</b> : valeur saisie le ${new Date(r.l.date).toLocaleDateString('fr-FR')}, à mettre à jour avec ton relevé`}));
  const suivi = code => [...SUIVI, ...INDICES].some(x => [x.isin, x.code].filter(Boolean).map(v => v.toUpperCase()).includes(String(code || '').toUpperCase()));
  rows.filter(r => r.absent).forEach(r => rules.push(suivi(r.l.code)
    ? {lvl:'info', ic:'…', court:'', t:`<b>${esc(r.l.nom)}</b> : cours pas encore reçu. Il arrive au prochain passage réussi de la tâche « Marchés » ; en attendant la ligne n'est pas comptée.`}
    : {lvl:'warn', court:`${r.l.nom} : cours non suivi`, t:`<b>${esc(r.l.nom)}</b> : « ${esc(r.l.code)} » n'est pas encore suivi par KiosK. Demande son ajout à la liste SUIVI_PLUS (trading-placements.js) ; le cours arrivera au passage suivant de la tâche « Marchés ».`}));
  rows.filter(r => r.c && !r.absent && r.c.at && Date.now() - r.c.at > 8 * DAY).forEach(r => rules.push({lvl:'warn', court:`${r.l.nom} : cours arrêté`, t:`<b>${esc(r.l.nom)}</b> : dernier cours reçu le ${new Date(r.c.at).toLocaleDateString('fr-FR')}. Sa valeur ne suit plus le fonds.`}));   // v220
  rows.filter(r => r.devise).forEach(r => rules.push({lvl:'warn', court:`${r.l.nom} : devise non gérée`, t:`<b>${esc(r.l.nom)}</b> est coté en ${esc(r.devise)} : conversion non gérée, ligne non comptée.`}));
  const fees = ok.filter(r => num(r.l.frais) != null);
  if (fees.length){ const e = fees.reduce((s, r) => s + r.v * num(r.l.frais) / 100, 0), base = fees.reduce((s, r) => s + r.v, 0);
    rules.push({lvl:'info', ic:'€', t:`Frais annuels estimés : <b>${eur(e)}</b> (${fmt(e / base * 100, 2)} % en moyenne sur ${fees.length} ligne${fees.length > 1 ? 's' : ''})`}); }
  // périmètre affiché en haut (tout, ou compte-titres seul)
  const sel = ok.filter(r => dansPerim(r.l)), sT = sel.reduce((s, r) => s + r.v, 0), sP = sel.reduce((s, r) => s + (r.prev ?? r.v), 0);
  const sC = sel.filter(r => r.cost != null && r.cost > 0);
  const envDay = {}; ok.forEach(r => { envDay[r.l.compte] = (envDay[r.l.compte] || 0) + r.v - (r.prev ?? r.v); });
  return {rows, total, prevTot, day:prevTot > 0 ? total / prevTot - 1 : null, pv, cats, env, envDay, rules,
    sel:{total:sT, day:sP > 0 ? sT / sP - 1 : null, dayEur:sT - sP, pv:sC.length ? sC.reduce((s, r) => s + r.v - r.cost, 0) / sC.reduce((s, r) => s + r.cost, 0) : null, n:sel.length}};
}

/* ---------- Performance réelle : rendement annualisé tenant compte des dates de versement (TRI / XIRR) ---------- */
function tri(flux, valeur){             // flux : [{t (ms), m (versement +, retrait −)}] ; valeur actuelle
  if (!flux.length || !(valeur > 0)) return null;
  const t0 = Math.min(...flux.map(x => x.t)), ans = t => (t - t0) / (365.25 * DAY);
  const npv = r => flux.reduce((s, x) => s - x.m / Math.pow(1 + r, ans(x.t)), 0) + valeur / Math.pow(1 + r, ans(Date.now()));
  if (ans(Date.now()) < 30 / 365) return null;                 // moins d'un mois : pas significatif
  let lo = -0.99, hi = 10, flo = npv(lo), fhi = npv(hi);
  if (!isFinite(flo) || !isFinite(fhi) || flo * fhi > 0) return null;
  for (let i = 0; i < 200; i++){ const mid = (lo + hi) / 2, f = npv(mid); if (Math.abs(f) < 1e-6) return mid; if (f * flo > 0){ lo = mid; flo = f; } else hi = mid; }
  return (lo + hi) / 2;
}
/* v224 : versements d'avant, faits sans historique : une seule ligne par compte au 01/01/2025 (dep:1), égale à ce que les parts d'aujourd'hui ont coûté moins les versements notés, arrondie à l'euro (x : montant exact).
   REG.depart = {compte:1} : compte déjà traité. Ensuite, une correction de parts déplace cette ligne ; un ajout d'argent, lui, est noté à sa date. */
const DEPART = '2025-01-01';
const manque = c => LIGNES.reduce((s, l) => s + (l.compte === c ? cout(l) || 0 : 0), 0) - VERS.reduce((s, v) => s + (v.compte === c ? v.dep ? v.x ?? +v.montant : +v.montant || 0 : 0), 0);
function bougeDepart(c, delta, force){
  if (!(force || (REG.depart || {})[c]) || Math.abs(delta) < .005) return; const i = VERS.findIndex(v => v.dep && v.compte === c), x = Math.round(((i < 0 ? 0 : VERS[i].x ?? +VERS[i].montant) + delta) * 100) / 100;
  if (i >= 0) VERS.splice(i, 1); if (Math.round(x) >= 1) VERS.push({compte:c, date:DEPART, montant:Math.round(x), x, dep:1}); saveV();
}
/* fait une modification en gardant l'écart d'avant : ce qui change le prix d'achat sans versement daté va sur la ligne de départ */
function avecDepart(fn){ const av = Object.fromEntries(Object.keys(COMPTES).map(c => [c, manque(c)])); const r = fn(); Object.keys(COMPTES).forEach(c => bougeDepart(c, manque(c) - av[c])); return r; }
function regrouper(c){ bougeDepart(c, manque(c), true); REG.depart = {...(REG.depart || {}), [c]:1}; saveR(); }
function reprendreDepart(){                                     // une fois par compte ; un compte où un retrait est noté attend ta décision (bouton)
  const f = Object.keys(COMPTES).filter(c => !(REG.depart || {})[c] && LIGNES.some(l => l.compte === c && cout(l) > 0) && !VERS.some(v => v.compte === c && v.montant < 0)); if (!f.length) return false;
  const n = VERS.length; f.forEach(regrouper); return VERS.length > n;
}
function perfHTML(){
  const comptes = Object.keys(COMPTES).filter(c => dansPerim({compte:c}) && (A.env[c] || VERS.some(v => v.compte === c)));
  if (!comptes.length) return '';
  /* v220 : prix de revient nettement au-dessus des versements notés = il en manque, gain et rendement seraient trop beaux */
  const trou = c => { const L = VERS.filter(v => v.compte === c); if (!L.length) return 0; const pr = A.rows.filter(x => x.l.compte === c && x.cost != null).reduce((s, x) => s + x.cost, 0), ve = L.reduce((s, v) => s + (+v.montant || 0), 0); return pr - ve > 50 && ve < pr * .95 ? pr - ve : 0; };
  const ligne = (nom, cs) => {
    const fl = VERS.filter(v => cs.includes(v.compte)).map(v => ({t:Date.parse(v.date), m:+v.montant})).filter(x => isFinite(x.t) && isFinite(x.m));
    const val = cs.reduce((s, c) => s + (A.env[c] || 0), 0), verse = fl.reduce((s, x) => s + x.m, 0), r = tri(fl, val);
    if (!fl.length) return `<div class="pf-row"><span>${nom}</span><span class="pf-v muted">pas de versement noté</span></div>`;
    const tr = cs.length === 1 ? trou(cs[0]) : 0;
    if (tr) return `<div class="pf-row"><span>${nom}<small>${eur(verse)} de versements notés</small></span><span class="pf-v muted">incomplet</span></div>
      <div class="rule warn"><span class="ic">⚠</span><span>${masked() ? 'Il semble manquer des versements' : `Il semble manquer environ <b>${eur(tr)}</b> de versements`} : ces placements t'ont coûté plus que ce que tu as noté. Le gain s'affichera une fois la liste complète. <button type="button" class="lien" data-act="vers-trou" data-c="${cs[0]}" data-m="${masked() ? '' : Math.round(tr)}">Compléter</button>${masked() ? '' : ` <button type="button" class="lien" data-act="vers-depart" data-c="${cs[0]}">Tout mettre au 01/01/2025</button>`}</span></div>`;
    return `<div class="pf-row"><span>${nom}<small>versé ${eur(verse)}, gain <b class="${cls(val - verse)}">${masked() ? '•• €' : (val - verse >= 0 ? '+' : '−') + fmt(Math.abs(val - verse)) + ' €'}</b></small></span>
      <span class="pf-v"><b class="${cls(r)}">${r == null ? '—' : pct(r, 1)}</b><small>par an</small></span></div>`;
  };
  return `<div class="card glass"><span class="k">Performance réelle</span>
    ${comptes.map(c => ligne(COMPTES[c], [c])).join('')}
    ${(() => { const avec = comptes.filter(c => VERS.some(v => v.compte === c) && !trou(c)); return avec.length > 1 ? ligne(avec.length < comptes.length ? 'Ensemble <small>(comptes avec versements)</small>' : 'Ensemble', avec) : ''; })()}
    <p class="msg">Rendement annualisé qui tient compte de la date de chaque versement (« TRI »), contrairement à la plus-value calculée sur le prix de revient.${VERS.some(v => v.dep && comptes.includes(v.compte)) ? ' Il est approché : tes versements d\'avant sont regroupés au 1er janvier 2025.' : ''}</p>
    <div class="row-btns" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" data-act="versements">${VERS.length ? 'Gérer mes versements' : 'Noter mes versements'}</button>${dansPerim({compte:'ct'}) ? '<button class="btn" type="button" data-act="releve">Importer mon relevé</button>' : ''}</div></div>`;
}
function versSheet(add){
  const tri2 = VERS.map((v, i) => ({...v, i})).sort((a, b) => b.date.localeCompare(a.date));
  openSheet(`<h2 id="sheetTitle">Mes versements</h2>
    <p class="msg">Note chaque versement (et retrait) avec sa date. Ils restent sur tes appareils.</p>
    <button class="btn wide" type="button" data-act="releve">Importer mon relevé Trade Republic</button>
    <form id="versForm" style="display:flex;flex-direction:column;gap:10px">
      ${radio('compte', (add && add.compte) || 'ct', Object.entries(COMPTES))}
      ${radio('sens', 'plus', [['plus', 'Versement'], ['moins', 'Retrait']])}
      <div class="grid2"><label class="f">Date<input name="date" type="date" value="${add && add.m ? '' : new Date().toISOString().slice(0, 10)}"></label>
        <label class="f">Montant (€)<input name="montant" inputmode="decimal" autocomplete="off" value="${esc((add && add.m) || '')}"></label></div>
      <p class="msg" id="versMsg">${add && add.m ? 'Mets la date de ce versement. S\'il y en a eu plusieurs, note-les un par un.' : ''}</p>
      <button class="btn main" type="submit">Ajouter</button></form>
    ${tri2.length ? `<div class="lines glass vers-l">${tri2.map(v => `<div class="line"><span class="t"><b>${esc(COMPTES[v.compte] || v.compte)}</b><small>${new Date(v.date).toLocaleDateString('fr-FR', {day:'numeric', month:'short', year:'numeric'})}${v.dep ? ' · versements d\'avant, regroupés' : ''}${v.op && ligneOp(v.op) ? ' · noté sur ' + esc(ligneOp(v.op).nom) : ''}</small></span>
      <span class="v"><b class="${v.montant < 0 ? 'down' : ''}">${v.montant < 0 ? '−' : '+'}${fmt(Math.abs(v.montant), 2)} €</b></span>${v.op && ligneOp(v.op) ? '<span class="vdel"></span>' : `<button type="button" class="vdel" data-vdel="${v.i}" aria-label="Supprimer">✕</button>`}</div>`).join('')}</div>` : ''}
    <div class="row-btns"><button class="btn" type="button" data-act="close">Fermer</button></div>`);
}

const marketOpen = () => Noyau.bourseOuverte();                      // v235 : noyau.js, jours de fermeture compris

function marchesHTML(){
  const rows = INDICES.map(ix => { const c = M && M.cours && (M.cours[ix.id] || quoteOf(ix.code)); if (!c) return `<div class="idx-row"><b>${esc(ix.nom)}</b><span class="r flat">—</span><span class="r flat">—</span><span></span></div>`;
    const dj = c.prev ? c.px / c.prev - 1 : null, ytd = c.y0 ? c.px / c.y0 - 1 : null, pos = c.hi > c.lo ? (c.px - c.lo) / (c.hi - c.lo) * 100 : 50;
    return `<div class="idx-row"><b>${esc(ix.nom)}<small>${fmt(c.px, ix.change ? 4 : c.px < 100 ? 2 : 0)}${ix.note ? ' · ' + esc(ix.note) : ''}${c.ancien ? ' · ancien' : ''}</small></b>
      <span class="r ${cls(dj)}"><b>${pct(dj, 2)}</b></span><span class="r ${cls(ytd)}">${pct(ytd)}</span>
      <span class="rng" role="img" aria-label="Sur 1 an : ${fmt(pos)} % entre le plus bas et le plus haut"><i style="left:${Math.max(0, Math.min(100, pos)).toFixed(1)}%"></i></span></div>`; }).join('');
  const T = (M && M.taux) || {}, tx = (k, n) => { const t = T[k]; return `<div class="tile2 glass"><span>${n}</span><b>${t ? fmt(t.v, 2) + ' %' : '—'}</b><small>${t ? (t.freq === 'mois' ? 'moyenne ' : 'au ') + perLabel(t.per) + (t.avant ? ` · ${fmt(t.avant.v, 2)} % un an avant` : '') : 'pas encore lu'}</small></div>`; };
  const eu = quoteOf('EURUSD=X');
  const items = [...AGENDA.map(a => ({d:a.d, t:a.t})), ...emploiUS()].filter(a => Date.parse(a.d) / DAY >= TODAY - 0.5).sort((a, b) => a.d < b.d ? -1 : 1).slice(0, 6);
  const arts = ((((LS.get('invest:lire', null) || {}).items) || [])).slice(0, 12);
  return `<div class="idx glass"><div class="idx-row h"><span>Indice</span><span class="r">Jour</span><span class="r">Depuis janv.</span><span class="r">Sur 1 an</span></div>${rows}
      <p class="msg" style="padding:6px 14px 12px">« Sur 1 an » : position entre le plus bas (gauche) et le plus haut (droite) des 12 derniers mois.</p>
      <a class="reg-lien" href="reglages.html?retour=invest#marches">Choisir les marchés et fonds suivis ›</a></div>
    <span class="k" style="padding:4px 4px 0">Taux et repères</span>
    <div class="tiles">${tx('oat', 'OAT 10 ans (France)')}${tx('bund', 'Bund 10 ans (Allemagne)')}${tx('depot', 'Taux de dépôt BCE')}${tx('inflation', 'Inflation France (1 an)')}
      <div class="tile2 glass"><span>Livret A</span><b>${fmt(LIVRET_A.taux, 2)} %</b><small>depuis le ${new Date(LIVRET_A.depuis).toLocaleDateString('fr-FR', {day:'numeric', month:'long', year:'numeric'})}</small></div>
      <div class="tile2 glass"><span>EUR / USD</span><b>${eu ? fmt(eu.px, 4) : '—'}</b><small>${eu && eu.prev ? pct(eu.px / eu.prev - 1, 2) + ' aujourd\'hui' : ''}</small></div></div>
    <span class="k" style="padding:4px 4px 0">À venir</span>
    <div class="agenda glass">${items.map(a => `<div><time datetime="${a.d}">${Date.parse(a.d) / DAY < TODAY + 1 && Date.parse(a.d) / DAY >= TODAY ? 'aujourd\'hui' : new Date(a.d).toLocaleDateString('fr-FR', {weekday:'short', day:'numeric', month:'short'})}</time><span>${esc(a.t)}</span></div>`).join('')}</div>
    <span class="k" style="padding:4px 4px 0">À lire</span>
    ${arts.length ? arts.map(i => `<a class="art glass" href="${esc(i.link)}" target="_blank" rel="noopener"><span class="src"><i style="background:${esc((i.color || '').startsWith('#') ? i.color : '#6096ba')}"></i>${esc(i.source)}${(Noyau.payant ? Noyau.payant.badge(i.source, i.p) : '')} · ${agoTxt(i.date)}</span><b>${esc(i.title)}</b></a>`).join('') : '<p class="msg">Les articles arrivent avec le prochain passage de la tâche « Actus ».</p>'}
    <span class="k" style="padding:4px 4px 0">Fiches pratiques</span>
    ${FICHES.map(f => `<details class="fiche glass"><summary>${esc(f[0])}</summary>${f.slice(1).map(p => `<p>${p}</p>`).join('')}</details>`).join('')}`;
}
function emploiUS(){                                    // chiffres de l'emploi américain : en général le 1er vendredi du mois
  const out = [];
  for (let k = 0; k < 4; k++){ const d = new Date(YEAR, new Date().getMonth() + k, 1); while (d.getDay() !== 5) d.setDate(d.getDate() + 1);
    out.push({d:`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, t:'Emploi américain (date habituelle)'}); }
  return out;
}
const agoTxt = t => { const m = Math.round((Date.now() - t) / 60000); return m < 60 ? `il y a ${Math.max(1, m)} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : new Date(t).toLocaleDateString('fr-FR', {day:'numeric', month:'short'}); };
const FICHES = [
  ['Fonds euros ou unités de compte',
   'Le <b>fonds euros</b> garantit le capital (selon les contrats, parfois après déduction des frais de gestion) et sert un rendement fixé chaque année par l\'assureur ; les intérêts acquis restent acquis.',
   'Les <b>unités de compte</b> (ETF, fonds actions, obligations, immobilier…) n\'ont pas de garantie en capital : leur valeur suit les marchés, à la hausse comme à la baisse, en échange d\'un potentiel de rendement plus élevé sur longue durée.'],
  ['Comprendre un ETF',
   'Un <b>ETF</b> (ou « tracker ») est un fonds coté en bourse qui reproduit un indice : par exemple le MSCI World, qui regroupe environ 1 400 grandes entreprises de 23 pays développés.',
   'Ses frais annuels sont généralement faibles (souvent quelques dixièmes de pour cent). Il s\'achète et se vend comme une action pendant les heures de bourse. « Capitalisant » : les dividendes sont réinvestis ; « distribuant » : ils sont versés.'],
  ['Assurance-vie après 8 ans',
   'Lors d\'un retrait, seule la <b>part de gains</b> contenue dans le montant retiré est imposée. Après 8 ans, un abattement annuel de 4 600 € (9 200 € pour un couple soumis à imposition commune) s\'applique sur ces gains, puis 7,5 % d\'impôt (12,8 % sur la part liée aux versements au-delà de 150 000 €).',
   'Les prélèvements sociaux (17,2 % pour l\'assurance-vie, non concernée par la hausse de 2026) restent dus. Ceux du fonds euros sont prélevés chaque année au fil de l\'eau.',
   'Au décès, un régime propre s\'applique : notamment 152 500 € d\'abattement par bénéficiaire sur les sommes versées avant 70 ans.'],
  ['Flat tax ou barème',
   'Par défaut, les gains du compte-titres (plus-values, dividendes) sont taxés au <b>prélèvement forfaitaire unique</b> : 31,4 % depuis 2026 (12,8 % d\'impôt + 18,6 % de prélèvements sociaux).',
   'On peut choisir à la place le <b>barème progressif</b> de l\'impôt sur le revenu, surtout intéressant si ta tranche marginale est faible (0 % ou 11 %). Ce choix se fait dans la déclaration et vaut pour <b>tous</b> les revenus de placements de l\'année.'],
  ['PEE (épargne salariale)',
   'Chaque versement est <b>bloqué 5 ans</b>, sauf cas de déblocage anticipé prévus par la loi (mariage ou PACS, naissance ou adoption d\'un 3e enfant, achat de la résidence principale, fin du contrat de travail…).',
   'Au retrait, les gains sont <b>exonérés d\'impôt sur le revenu</b> ; seuls les prélèvements sociaux sont dus sur ces gains (18,6 % depuis 2026 pour l\'épargne salariale). L\'abondement de l\'entreprise, l\'intéressement et la participation placés sur le PEE ne sont pas soumis à l\'impôt sur le revenu au moment du versement.',
   'Un fonds <b>monétaire</b> suit les taux courts de la BCE : il progresse lentement mais régulièrement, avec très peu de risque de baisse.'],
  ['Rééquilibrer',
   'Avec le temps, ce qui a monté pèse plus lourd que prévu. Rééquilibrer, c\'est revenir à sa répartition cible.',
   'Deux façons : orienter les nouveaux versements vers ce qui est en retard (rien n\'est vendu, donc pas d\'impôt), ou arbitrer. Dans une assurance-vie, un arbitrage entre supports n\'est pas imposé ; sur un compte-titres, vendre déclenche l\'impôt sur la plus-value.']
];

/* ---------- Si je vends ---------- */
function venteHTML(){
  if (masked()) return `<div class="card glass empty"><b>Montants verrouillés</b><p>Entre ton code pour estimer une vente ou un retrait.</p><button class="btn main" type="button" data-act="unlock">Déverrouiller</button></div>`;
  const ct = A.rows.filter(r => r.l.compte === 'ct' && r.v != null), av = A.rows.filter(r => r.l.compte === 'av' && r.v != null);
  if (montant == null) montant = Math.min(5000, Math.round(Math.max(0, ...ct.map(r => r.v), av.reduce((s, r) => s + r.v, 0))) || 5000);
  if (ctLine == null || !ct.some(r => LIGNES.indexOf(r.l) === ctLine)) ctLine = ct.length ? LIGNES.indexOf(ct[0].l) : null;
  return `<div class="card glass">
      <span class="k">Ta situation</span>
      <div class="radio" role="radiogroup" aria-label="Situation">${[['seul', 'Seul'], ['couple', 'En couple']].map(([v, t]) => `<label><input type="radio" name="sit" value="${v}"${REG.situation === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>
      <label class="f">Montant à retirer (€)<input id="montant" inputmode="decimal" value="${fmt(montant)}" autocomplete="off"></label></div>
    <div id="venteRes" style="display:flex;flex-direction:column;gap:12px">${venteRes()}</div>`;
}
function venteRes(){
  const ct = A.rows.filter(r => r.l.compte === 'ct' && r.v != null), av = A.rows.filter(r => r.l.compte === 'av' && r.v != null);
  const x = montant;
  /* compte-titres */
  let ctHTML = '<p class="msg">Ajoute une ligne de compte-titres avec son prix de revient pour estimer.</p>', ctTax = null;
  const r = ct.find(r => LIGNES.indexOf(r.l) === ctLine);
  if (r && r.cost != null){
    const y = Math.min(x, r.v), part = y / r.v, achat = r.cost * part, pv = y - achat, base = Math.max(0, pv - (num(REG.mvReport) || 0));
    const ir = base * FISC.ctIR / 100, ps = base * FISC.ctPS / 100; ctTax = ir + ps;
    ctHTML = `<div class="calc">
      <div><span>Valeur de la ligne</span><span>${eurAlways(r.v)}</span></div>
      <div><span>Prix de revient de ce qui est vendu</span><span>${eurAlways(achat)}</span></div>
      <div><span>${pv >= 0 ? 'Plus-value' : 'Moins-value'}</span><b class="${cls(pv)}">${eurAlways(pv)}</b></div>
      ${num(REG.mvReport) > 0 && pv > 0 ? `<div><span>Moins-values reportées</span><span>− ${eurAlways(Math.min(pv, num(REG.mvReport)))}</span></div>` : ''}
      <div><span>Impôt sur le revenu · ${fmt(FISC.ctIR, 1)} %</span><span>${eurAlways(ir)}</span></div>
      <div><span>Prélèvements sociaux · ${fmt(FISC.ctPS, 1)} %</span><span>${eurAlways(ps)}</span></div>
      <div class="tot"><b>Impôts estimés</b><b class="down">${eurAlways(ctTax)}</b></div>
      <div class="net"><b>Tu reçois net</b><b>${eurAlways(y - ctTax)}</b></div></div>
      ${x > r.v + 0.5 ? '<p class="msg">⚠ Le montant dépasse la valeur de la ligne : calcul fait sur la ligne entière.</p>' : ''}
      ${pv < 0 ? '<p class="msg">Moins-value : pas d\'impôt, et elle pourra réduire tes plus-values de l\'année ou des 10 années suivantes.</p>' : ''}`;
  } else if (r) ctHTML = '<p class="msg">Renseigne le prix de revient (PRU) de cette ligne pour estimer l\'impôt.</p>';
  /* assurance-vie */
  let avHTML = '<p class="msg">Ajoute les lignes de ton assurance-vie pour estimer un retrait.</p>', avTax = null, age = null;
  const V = av.reduce((s, r) => s + r.v, 0), UC = av.filter(r => r.l.cat !== 'fondseuros').reduce((s, r) => s + r.v, 0), S = num(REG.avVerse);
  if (REG.avOuverture){ const o = new Date(REG.avOuverture), n = new Date(); age = n.getFullYear() - o.getFullYear() - ((n.getMonth() < o.getMonth() || (n.getMonth() === o.getMonth() && n.getDate() < o.getDate())) ? 1 : 0); }
  if (V > 0 && (S == null || !REG.avOuverture)) avHTML = `<p class="msg">Pour estimer, renseigne dans les réglages la date d'ouverture du contrat et le total que tu y as versé.</p><button class="btn" type="button" data-act="settings">Ouvrir les réglages</button>`;
  else if (V > 0){
    const y = Math.min(x, V), gains = Math.max(0, V - S), g = y * gains / V, apres8 = age >= 8;
    const abatt = Math.max(0, (REG.situation === 'couple' ? FISC.abattCouple : FISC.abattSeul) - (num(REG.gainsAnnee.v) || 0));
    let ir, taux;
    if (!apres8){ ir = g * FISC.avIRavant8 / 100; taux = fmt(FISC.avIRavant8, 1) + ' %'; }
    else { const base = Math.max(0, g - abatt), bas = S <= FISC.avSeuil ? 1 : FISC.avSeuil / S;
      ir = base * (bas * FISC.avIRapres8 + (1 - bas) * FISC.avIRapres8haut) / 100; taux = bas === 1 ? fmt(FISC.avIRapres8, 1) + ' %' : `${fmt(FISC.avIRapres8, 1)} / ${fmt(FISC.avIRapres8haut, 1)} %`; }
    const ps = g * (V ? UC / V : 1) * FISC.avPS / 100; avTax = ir + ps;
    avHTML = `<span class="pill ${apres8 ? 'ok' : 'warn'}">${apres8 ? `Plus de 8 ans ✓ (${age} ans)` : `Moins de 8 ans (${age} an${age > 1 ? 's' : ''})`}</span>
      <div class="calc">
      <div><span>Contrat : ${eurAlways(V)} dont versements</span><span>${eurAlways(S)}</span></div>
      <div><span>Part de gains dans le retrait (${fmt(gains / V * 100)} %)</span><b>${eurAlways(g)}</b></div>
      ${apres8 ? `<div><span>Abattement appliqué (${REG.situation === 'couple' ? 'couple' : 'seul'})</span><span>− ${eurAlways(Math.min(g, abatt))}</span></div>` : ''}
      <div><span>Impôt sur le revenu · ${taux}</span><span>${eurAlways(ir)}</span></div>
      <div><span>Prélèvements sociaux · ${fmt(FISC.avPS, 1)} %${UC < V ? ' (part unités de compte)' : ''}</span><span>${eurAlways(ps)}</span></div>
      <div class="tot"><b>Impôts estimés</b><b class="down">${eurAlways(avTax)}</b></div>
      <div class="net"><b>Tu reçois net</b><b>${eurAlways(y - avTax)}</b></div></div>
      ${apres8 ? `<p class="msg">Abattement restant après ce retrait : ${eurAlways(Math.max(0, abatt - g))} de gains cette année.</p>` : ''}
      ${x > V + 0.5 ? '<p class="msg">⚠ Le montant dépasse la valeur du contrat : calcul fait sur le contrat entier.</p>' : ''}
      <p class="msg">Prélèvements sociaux comptés sur la part des gains venant des unités de compte (ceux du fonds euros sont déjà prélevés chaque année) : c'est une approximation. Versements faits après le 27/09/2017.</p>`;
  }
  /* PEE */
  let peeHTML = '<p class="msg">Ajoute les fonds de ton PEE pour estimer un retrait.</p>', peeTax = null;
  const pee = A.rows.filter(r => r.l.compte === 'pee' && r.v != null);
  if (pee.length){
    const dispo = pee.filter(r => !r.l.dispo || Date.parse(r.l.dispo) <= Date.now()), bloq = pee.filter(r => !dispo.includes(r));
    const Vd = dispo.reduce((s, r) => s + r.v, 0), Vb = bloq.reduce((s, r) => s + r.v, 0);
    const prochain = bloq.map(r => r.l.dispo).sort()[0];
    const sansVerse = dispo.filter(r => r.cost == null);
    if (!Vd) peeHTML = `<p class="msg">Rien n'est encore disponible${prochain ? ` : premier déblocage le ${new Date(prochain).toLocaleDateString('fr-FR')}` : ''} (hors cas de déblocage anticipé).</p>`;
    else if (sansVerse.length) peeHTML = `<p class="msg">Renseigne le « montant versé » de ${sansVerse.map(r => esc(r.l.nom)).join(', ')} (modifie la ligne) pour calculer la part de gains.</p>`;
    else {
      const y = Math.min(x, Vd), gains = Math.max(0, dispo.reduce((s, r) => s + r.v - r.cost, 0)), g = y * gains / Vd;
      peeTax = g * FISC.peePS / 100;
      peeHTML = `<div class="calc">
        <div><span>Disponible</span><span>${eurAlways(Vd)}</span></div>
        ${Vb ? `<div><span>Encore bloqué${prochain ? ` (1er déblocage le ${new Date(prochain).toLocaleDateString('fr-FR')})` : ''}</span><span>${eurAlways(Vb)}</span></div>` : ''}
        <div><span>Part de gains dans le retrait (${fmt(gains / Vd * 100, 1)} %)</span><b>${eurAlways(g)}</b></div>
        <div><span>Impôt sur le revenu</span><span>exonéré</span></div>
        <div><span>Prélèvements sociaux · ${fmt(FISC.peePS, 1)} %</span><span>${eurAlways(peeTax)}</span></div>
        <div class="tot"><b>Impôts estimés</b><b class="down">${eurAlways(peeTax)}</b></div>
        <div class="net"><b>Tu reçois net</b><b>${eurAlways(y - peeTax)}</b></div></div>
        ${x > Vd + 0.5 ? '<p class="msg">⚠ Le montant dépasse la part disponible : calcul fait sur ce qui est disponible.</p>' : ''}`;
    }
  }
  const mx = Math.max(ctTax || 0, avTax || 0, peeTax || 0) || 1;
  return `<div class="card glass"><span class="k">Vendre du compte-titres</span>
      ${ct.length ? `<label class="f">Ligne<select id="ctLine">${ct.map(r => `<option value="${LIGNES.indexOf(r.l)}"${LIGNES.indexOf(r.l) === ctLine ? ' selected' : ''}>${esc(r.l.nom || r.l.code)}</option>`).join('')}</select></label>` : ''}
      ${ctHTML}
      <p class="msg">Flat tax ${fmt(FISC.ctIR + FISC.ctPS, 1)} % (règles 2026). Option possible pour le barème progressif, valable pour tous tes revenus de placements de l'année.</p></div>
    <div class="card glass"><span class="k">Retirer de l'assurance-vie</span>${avHTML}</div>
    ${pee.length ? `<div class="card glass"><span class="k">Retirer du PEE</span>${peeHTML}</div>` : ''}
    ${[ctTax, avTax, peeTax].filter(v => v != null).length > 1 ? `<div class="card glass"><span class="k">Pour ${eurAlways(x)} retirés</span><div class="bars">
      ${ctTax != null ? `<div><span>Compte-titres</span><i style="width:${(ctTax / mx * 150).toFixed(0)}px"></i><b>${eurAlways(ctTax)}</b></div>` : ''}
      ${avTax != null ? `<div><span>Assurance-vie</span><i class="av" style="width:${(avTax / mx * 150).toFixed(0)}px"></i><b>${eurAlways(avTax)}</b></div>` : ''}
      ${peeTax != null ? `<div><span>PEE</span><i class="av" style="width:${Math.max(2, peeTax / mx * 150).toFixed(0)}px"></i><b>${eurAlways(peeTax)}</b></div>` : ''}</div></div>` : ''}
    <p class="msg" style="text-align:center">Estimation indicative selon les règles 2026, sans tenir compte de toute ta situation fiscale. Elle ne remplace ni ta déclaration ni l'avis d'un conseiller.</p>`;
}

/* ========== Fenêtres (ajout, réglages, transfert) ========== */
let lastFocus = null;
function openSheet(html){ lastFocus = document.activeElement; $('#sheet').innerHTML = html; $('#sheetBg').hidden = false; const f = $('#sheet').querySelector('input,select,button'); if (f) f.focus(); }
function closeSheet(){ $('#sheetBg').hidden = true; $('#sheet').innerHTML = ''; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
const radio = (name, cur, opts) => `<div class="radio" role="radiogroup">${opts.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}"${cur === v ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
function lineSheet(i){
  const l = i == null ? {compte:'ct', type:'cote', cat:'monde'} : LIGNES[i];
  openSheet(`<h2 id="sheetTitle">${i == null ? 'Ajouter une ligne' : 'Modifier la ligne'}</h2>
    ${i == null ? '' : infoLigne(l) + `<button class="btn main" type="button" data-act="op" data-l="${i}">J'ai ajouté de l'argent sur cette ligne</button>`}
    <form id="lineForm" data-i="${i ?? ''}" style="display:flex;flex-direction:column;gap:12px">
      ${radio('compte', l.compte, Object.entries(COMPTES))}
      ${radio('type', l.type, [['cote', 'Coté (ETF, action, fonds)'], ['manuel', 'Saisie manuelle']])}
      <label class="f">Nom<input name="nom" value="${esc(l.nom)}" placeholder="ex. ETF MSCI World" autocomplete="off"></label>
      <div class="cote-only" style="display:flex;flex-direction:column;gap:12px">
        <label class="f">Code ISIN ou symbole<input name="code" value="${esc(l.code)}" placeholder="ex. IE00B4L5Y983" autocapitalize="characters" autocomplete="off" spellcheck="false"><span class="hint">Le code ISIN est sur ton relevé ou dans ton appli bancaire. Si le premier achat n'est pas passé, laisse la quantité et le prix vides : l'appli les notera.</span></label>
        <div class="grid2"><label class="f">Quantité (parts)<input name="qte" inputmode="decimal" value="${esc(l.qte ?? '')}"${i == null ? ' placeholder="vide si rien encore"' : ''}></label>
          <label class="f ct-only">Prix de revient unitaire<input name="pru" inputmode="decimal" value="${esc(l.pru ?? '')}"></label>
          <label class="f av-only">Montant investi (€)<input name="investi" inputmode="decimal" value="${esc(l.investi ?? '')}"></label></div>
      </div>
      <div class="manuel-only grid2"><label class="f">Valeur (€)<input name="valeur" inputmode="decimal" value="${esc(l.valeur ?? '')}"></label>
        <label class="f">Au<input name="date" type="date" value="${esc(l.date || new Date().toISOString().slice(0, 10))}"></label>
        <label class="f">Montant versé (€)<input name="verse" inputmode="decimal" value="${esc(l.type === 'manuel' ? (l.investi ?? '') : '')}" placeholder="pour les gains"></label></div>
      <label class="f pee-only">Disponible le (fin du blocage de 5 ans)<input name="dispo" type="date" value="${esc(l.dispo || '')}"><span class="hint">Laisse vide si c'est déjà disponible. Pour des versements d'années différentes, fais une ligne par année.</span></label>
      <div class="grid2"><label class="f">Catégorie<select name="cat">${Object.entries(CATS).map(([k, c]) => `<option value="${k}"${l.cat === k ? ' selected' : ''}>${c.n}</option>`).join('')}</select></label>
        <label class="f">Frais annuels (%)<input name="frais" inputmode="decimal" value="${esc(l.frais ?? '')}" placeholder="optionnel"></label></div>
      <p class="msg" id="lineMsg"></p>
      <div class="row-btns"><button class="btn main" type="submit">Enregistrer</button><button class="btn" type="button" data-act="close">Annuler</button></div>
      ${i == null ? '' : '<button class="btn danger" type="button" data-act="del">Supprimer cette ligne</button>'}
    </form>`);
  syncLineForm();
}
function syncLineForm(){
  const f = $('#lineForm'); if (!f) return;
  const t = f.type.value, c = f.compte.value;
  f.querySelector('.cote-only').hidden = t !== 'cote'; f.querySelector('.manuel-only').hidden = t !== 'manuel';
  f.querySelector('.ct-only').hidden = c !== 'ct'; f.querySelector('.av-only').hidden = c === 'ct'; f.querySelector('.pee-only').hidden = c !== 'pee';
  const neuf = f.dataset.i === '';
  if (neuf && c === 'pee' && f.dataset.c !== 'pee'){ f.type.value = 'manuel'; if (f.cat.value === 'monde') f.cat.value = 'monetaire'; f.querySelector('.cote-only').hidden = true; f.querySelector('.manuel-only').hidden = false; }
  f.dataset.c = c;
  if (t === 'manuel' && c === 'av' && !f.nom.value) f.nom.value = 'Fonds euros';
  if (t === 'manuel' && c === 'av' && f.cat.value === 'monde') f.cat.value = 'fondseuros';
}
function saveLine(f){
  if (bloque()){ closeSheet(); askUnlock(); return; }
  const g = n => f[n] ? f[n].value.trim() : '';
  const l = {compte:f.compte.value, type:f.type.value, nom:g('nom'), cat:g('cat'), frais:num(g('frais'))};
  if (l.type === 'cote'){ Object.assign(l, {code:g('code').toUpperCase(), qte:num(g('qte'))}); if (l.compte === 'ct') l.pru = num(g('pru')); else l.investi = num(g('investi'));
    if (!l.code){ $('#lineMsg').textContent = 'Indique au moins le code ISIN.'; return; } if (l.qte == null) l.qte = 0; }
  else { Object.assign(l, {valeur:num(g('valeur')), date:g('date'), investi:num(g('verse'))}); if (l.valeur == null){ $('#lineMsg').textContent = 'Indique la valeur.'; return; } }
  if (l.compte === 'pee' && g('dispo')) l.dispo = g('dispo');
  if (!l.nom) l.nom = l.code || 'Ligne';
  const i = f.dataset.i === '' ? null : +f.dataset.i, av = i == null ? null : LIGNES[i];
  if (av && av.plan) l.plan = av.plan;                                 // v221
  if (av && av.ops) l.ops = av.ops;                                    // v220 : les opérations notées restent sur la ligne
  avecDepart(() => { if (i == null) LIGNES.push(l); else LIGNES[i] = l; });
  saveL(); closeSheet(); if (i == null && VUE === 'ajout'){ ARG = LIGNES.length - 1; delete PRE.neuf; rendre(true); } else render();
  if (av && av.type === l.type){ const dq = l.type === 'cote' ? (l.qte || 0) - (num(av.qte) || 0) : 0, dm = l.type === 'manuel' ? (l.investi || 0) - (num(av.investi) || 0) : 0;
    if (Math.abs(dq) > 1e-6 || Math.abs(dm) > .5) ecartSheet(i, dq, dm); }
}
/* ---------- v220 : ajouts et retraits d'argent notés sur une ligne ---------- */
const ligneOp = id => LIGNES.find(l => opsDe(l).some(o => o.id === id));
const nbP = q => fmt(q, 4).replace(/,?0+$/, '');
const jj = d => new Date(d * DAY).toLocaleDateString('fr-FR', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'});
/* prix d'une part en euros à une date : {p, d:jour du cours} ; rien avant le début de l'historique (un an) */
function prixLe(l, date){
  const c = quoteOf(l.code), j = jourDe(date); if (!c || !isFinite(j)) return null; const s = serie(c); if (!s.length || j < s[0][0]) return null;
  let d = s[0][0]; for (const [x] of s) if (x <= j) d = x; const f = fxOf(c.cur, d); return f == null ? null : {p:at(s, j) * f, d};
}
function infoLigne(l){
  const c = l.type === 'manuel' ? null : quoteOf(l.code); if (!c) return '';
  const s = serie(c), ev = n => { const v = s.length && s[0][0] <= TODAY - n + 5 ? at(s, TODAY - n) ?? s[0][1] : null; return v ? c.px / v - 1 : null; };
  return `<p class="msg">Dernier cours : <b>${fmt(c.px, c.px < 10 ? 3 : 2)} ${c.cur === 'USD' ? '$' : '€'}</b>, le ${new Date(c.at).toLocaleDateString('fr-FR', {day:'numeric', month:'short'})} à ${new Date(c.at).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'})}. Évolution du fonds : ${[[30, '1 mois'], [182, '6 mois'], [365, '1 an']].map(([n, t]) => `${t} <b class="${cls(ev(n))}">${pct(ev(n))}</b>`).join(', ')}.</p>`;
}
/* effet d'une opération sur la ligne ; sens = -1 pour l'annuler */
const arr4 = x => Math.round(x * 1e4) / 1e4, arr6 = x => Math.round(x * 1e6) / 1e6;
function appliquer(l, o, sens = 1){
  const c0 = cout(l), man = l.type === 'manuel', q0 = man ? num(l.valeur) || 0 : num(l.qte) || 0, dq = man ? o.m : o.q;
  if (sens > 0) o.c = o.m > 0 ? o.m : c0 != null && q0 > 0 ? c0 * dq / q0 : 0;
  const q1 = Math.max(0, q0 + sens * dq), c1 = c0 != null ? Math.max(0, c0 + sens * (o.c || 0)) : sens > 0 && !q0 && o.m > 0 ? o.m : null;
  if (man){ l.valeur = Math.round(q1 * 100) / 100; if (c1 != null) l.investi = Math.round(c1 * 100) / 100; return; }
  l.qte = arr6(q1); if (c1 == null) return;
  if (l.compte === 'ct'){ if (q1 > 0) l.pru = arr4(c1 / q1); } else l.investi = Math.round(c1 * 100) / 100;
}
/* v224 : fonds suivi mais pas encore dans les placements : la ligne n'est créée qu'à l'enregistrement */
const NEUVES = {};
const catDe = n => /gold|\bor\b/i.test(n) ? 'or' : /europe|stoxx/i.test(n) ? 'europe' : /s&p|nasdaq|usa/i.test(n) ? 'usa' : /emerg|émerg/i.test(n) ? 'emergents' : 'monde';
const aSuivre = () => SUIVI.filter(x => { const c = quoteOf(x.isin || x.code); return !LIGNES.some(l => [x.isin, x.code].filter(Boolean).includes(String(l.code || '').toUpperCase()) || c && l.code && quoteOf(l.code) === c); });
const ligneNeuve = k => NEUVES[k] || (x => x && (NEUVES[k] = {compte:'ct', type:'cote', nom:x.nom, cat:catDe(x.nom), frais:null, code:x.isin || x.code, qte:0, pru:null}))(SUIVI.find(y => (y.isin || y.code) === k));
const adopter = l => { if (!LIGNES.includes(l)){ LIGNES.push(l); delete NEUVES[l.code]; } };
const ligneForm = f => { const v = f.ligne.value; return v.startsWith('n:') ? ligneNeuve(v.slice(2)) : LIGNES[+v]; };
function lireOp(f){
  const l = ligneForm(f), s = f.sens.value === 'moins' ? -1 : 1, m = num(f.montant.value), q = num(f.qte.value);
  return {l, s, d:f.date.value, m, q:l && l.type === 'manuel' ? 0 : q};
}
function majOp(){
  const f = $('#opForm'); if (!f || f.dataset.reg) return; const x = lireOp(f), man = x.l.type === 'manuel', p = man ? null : prixLe(x.l, x.d);
  f.querySelector('.op-cote').hidden = man;
  if (!man && !f.dataset.main){ f.qte.value = p && x.m > 0 ? String(arr4(x.m / p.p)).replace('.', ',') : ''; x.q = num(f.qte.value); }
  const s = x.s > 0 ? '+' : '−', gros = !(x.m > 0) ? 'Quel montant ?' : man ? `${s}${fmt(x.m || 0, (x.m || 0) % 1 ? 2 : 0)} €` : x.q > 0 ? `${s}${nbP(x.q)} part${x.q >= 2 ? 's' : ''}` : 'Combien de parts ?';
  let t = man ? '' : p ? `Au cours du ${jj(p.d)}, ${fmt(p.p, p.p < 10 ? 3 : 2)} €. Ton avis d'opération a le dernier mot : corrige les parts si besoin.` : 'Pas de cours pour cette date : recopie le nombre de parts de ton avis d\'opération.';
  if (x.m > 0 && !f.deja.checked && (man || x.q > 0)){ const c = JSON.parse(JSON.stringify(x.l)); appliquer(c, {m:x.s * x.m, q:x.s * (x.q || 0)});
    t += `${t ? '<br>' : ''}Tu passes à <b>${man ? eur(num(c.valeur)) : nbP(num(c.qte)) + ' parts'}</b>${cout(c) != null ? `, prix d'achat ${c.compte === 'ct' && !man ? fmt(num(c.pru), num(c.pru) < 10 ? 3 : 2) + ' € la part' : eur(cout(c))}` : ''}.`; }
  $('#opGros').textContent = gros; $('#opInfo').innerHTML = t; const b = $('#opGo'); if (b) b.textContent = x.m > 0 ? `${x.s > 0 ? 'Ajouter' : 'Retirer'} ${fmt(x.m, x.m % 1 ? 2 : 0)} €` : 'Enregistrer';
}
function saveOp(f){
  if (bloque()){ closeSheet(); askUnlock(); return; }
  const x = lireOp(f), man = x.l.type === 'manuel', dit = m => { $('#opMsg').textContent = m; };
  if (!(x.m > 0) || !x.d) return dit('Indique une date et un montant.');
  if (jourDe(x.d) > Math.floor(Date.parse(new Date().toLocaleDateString('fr-CA')) / DAY)) return dit('Cette date est dans le futur.');
  if (!man && !(x.q > 0)) return dit('Indique le nombre de parts.');
  const applique = !f.deja.checked; if (applique && x.s < 0 && (man ? x.m > (num(x.l.valeur) || 0) + .01 : x.q > (num(x.l.qte) || 0) + 1e-6)) return dit('C\'est plus que ce que contient cette ligne.');
  const o = {id:Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d:x.d, q:man ? 0 : x.s * x.q, m:x.s * x.m};
  adopter(x.l);
  const faire = () => { if (applique){ appliquer(x.l, o); o.a = 1; } x.l.ops = [...(x.l.ops || []), o]; if (f.neuf.checked) VERS.push({compte:x.l.compte, date:x.d, montant:o.m, op:o.id}); };
  if (!applique && x.s > 0) avecDepart(faire); else faire();                                                // déjà dans les parts : ce versement sort de la ligne de départ
  saveL(); if (f.neuf.checked) saveV();
  toastMsg(x.s > 0 ? 'Ajout noté' : 'Retrait noté'); allerFonds(LIGNES.indexOf(x.l));
}
function retirerOp(i, id){
  const l = LIGNES[i], o = l && opsDe(l).find(x => x.id === id); if (!o) return;
  const n = VERS.length, faire = () => { if (o.a) appliquer(l, o, -1); l.ops = l.ops.filter(x => x.id !== id); if (!l.ops.length) delete l.ops; VERS = VERS.filter(v => v.op !== id); };
  if (!o.a && o.m > 0) avecDepart(faire); else faire(); saveL(); if (VERS.length !== n) saveV();
  render(); toastMsg('Opération annulée');
}
/* ---------- v243 : relevé Trade Republic (export des opérations, collé ou en fichier) ----------
   Tout se lit sur l'appareil. On ne garde que date, parts et montant des achats et ventes de fonds du compte-titres : ni nom, ni IBAN, ni virement.
   Sur la période du relevé, il remplace les opérations déjà notées sur les mêmes fonds (souvent estimées au cours de clôture). Opération importée : id « tr-<numéro de l'opération> »,
   donc un second import, ou un autre appareil, ne crée pas de doublon ; noterPlan la reconnaît par sa date et son montant. */
let RELEVE = null;
function lireReleve(txt){
  const L = String(txt || '').replace(/^\ufeff/, '').split(/\r?\n/).filter(x => x.trim()), h = L.findIndex(x => /transaction_id/.test(x) && /shares/.test(x)); if (h < 0) return {err:'Je ne reconnais pas ce relevé. Colle-le en entier, avec sa première ligne (datetime, date, account_type…).'};
  const sep = ['\t', ';', ','].find(c => L[h].split(c).length > 8) || ',';
  const coupe = x => { const r = []; let c = '', g = false; for (let i = 0; i < x.length; i++){ const k = x[i]; if (k === '"'){ if (g && x[i + 1] === '"'){ c += k; i++; } else g = !g; } else if (k === sep && !g){ r.push(c); c = ''; } else c += k; } r.push(c); return r; };
  const T = coupe(L[h]).map(x => x.trim()), ops = new Map(), R = {ops:[], pea:0, crypto:0, autres:0};
  L.slice(h + 1).forEach(x => { const v = coupe(x), o = k => (v[T.indexOf(k)] || '').trim(), q = Math.abs(num(o('shares')) || 0); if (!q) return;
    const isin = o('symbol').toUpperCase(), type = o('type').toUpperCase(), D = o('datetime').slice(0, 10), F = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(o('date')), d = /^\d{4}-\d{2}-\d{2}$/.test(D) ? D : F ? `${F[3]}-${F[2]}-${F[1]}` : '';
    if (o('account_type').toUpperCase() === 'PEA'){ R.pea++; return; } if (/CRYPTO/i.test(o('asset_class'))){ R.crypto++; return; }
    const s = type === 'BUY' ? 1 : type === 'SELL' ? -1 : 0, frais = Math.abs(num(o('fee')) || 0), m = Math.round((Math.abs(num(o('amount')) || 0) + s * frais) * 100) / 100;
    if (!s || !/^[A-Z]{2}[A-Z0-9]{9}\d$/.test(isin) || !isFinite(jourDe(d)) || !(m > 0)){ R.autres++; return; }
    const cle = o('transaction_id') || `${d}-${isin}-${q}`; ops.set(cle, {id:'tr-' + cle, d, q:s * q, m:s * m, isin, nom:o('name')}); });
  R.ops = [...ops.values()].sort((a, b) => a.d.localeCompare(b.d)); if (!R.ops.length) return {err:'Aucun achat de fonds trouvé dans ce relevé.'};
  return R;
}
/* ce que l'import changera, fonds par fonds ; rien n'est modifié ici */
function preparerReleve(R){
  const F = {}; R.ops.forEach(o => (F[o.isin] = F[o.isin] || []).push(o));
  R.fonds = Object.entries(F).map(([isin, ops]) => {
    const c = quoteOf(isin), l = LIGNES.find(x => x.compte === 'ct' && x.type === 'cote' && (String(x.code || '').trim().toUpperCase() === isin || c && quoteOf(x.code) === c));
    const a = jourDe(ops[0].d) - 4, b = jourDe(ops[ops.length - 1].d) + 4, dans = o => jourDe(o.d) >= a && jourDe(o.d) <= b, av = l ? opsDe(l) : [], remplace = av.filter(dans), reste = av.filter(o => !dans(o));
    let q = 0, k = 0; [...ops, ...reste].sort((x, y) => x.d.localeCompare(y.d)).forEach(o => { const e = o.q < 0 ? (q > 0 ? k * o.q / q : 0) : o.c ?? o.m; if (ops.includes(o)) o.c = e; q = Math.max(0, q + o.q); k = Math.max(0, k + e); });
    q = arr6(q); const q0 = l ? num(l.qte) || 0 : 0, ecart = Math.abs(q0 - q);
    return {isin, nom:l ? l.nom : (SUIVI.find(x => x.isin === isin) || {}).nom || ops[0].nom || isin, l, ops, remplace, q, q0, pru:q > 0 ? arr4(k / q) : null, pareil:!!l && ecart < 5e-5 && Math.abs((num(l.pru) || 0) - (q > 0 ? k / q : 0)) < .005, proche:!l || !q0 || ecart <= Math.max(q, q0) * .1};
  });
  return R;
}
function releveSheet(){
  const av = LS.get('invest:avant-import', null); RELEVE = null;
  openSheet(`<h2 id="sheetTitle">Importer mon relevé</h2>
    <p class="msg">Dans Trade Republic, exporte tes opérations au format CSV, puis choisis le fichier ou colle son contenu. Il est lu sur cet appareil : ton nom, ton IBAN et tes virements ne sont pas gardés.</p>
    <label class="f">Fichier<input id="relF" type="file" style="padding:11px 12px;font-size:15px" accept=".csv,.tsv,.txt,text/csv,text/plain"></label>
    <label class="f">Ou colle le relevé ici<textarea id="relT" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></label>
    <p class="msg" id="relMsg" role="status"></p>
    <button class="btn main wide" type="button" data-act="releve-lire">Voir ce qui va changer</button>
    ${av ? `<button class="btn wide" type="button" data-act="releve-annuler">Annuler l'import du ${new Date(av.le).toLocaleDateString('fr-FR', {day:'numeric', month:'long'})}</button><p class="msg">Tes placements reviennent à leur état d'avant. Ce que tu as noté depuis sera perdu.</p>` : ''}
    <div class="row-btns"><button class="btn" type="button" data-act="close">Fermer</button></div>`);
}
function releveVoir(){
  const R = lireReleve($('#relT').value); if (R.err){ $('#relMsg').textContent = R.err; return; } preparerReleve(R); RELEVE = R;
  const s = (n, m, p) => `${n} ${n > 1 ? p || m + 's' : m}`, tot = R.ops.reduce((t, o) => t + o.m, 0), v = R.ops.filter(o => o.q < 0).length, rem = R.fonds.reduce((t, x) => t + x.remplace.length, 0);
  const jl = d => new Date(d).toLocaleDateString('fr-FR', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'}), p6 = q => fmt(q, 6).replace(/,?0+$/, '');
  openSheet(`<h2 id="sheetTitle">${s(R.ops.length - v, 'achat')}${v ? ' et ' + s(v, 'vente') : ''} trouvé${R.ops.length > 1 ? 's' : ''}</h2>
    <p class="msg">Du ${jl(R.ops[0].d)} au ${jl(R.ops[R.ops.length - 1].d)}, pour <b>${fmt(tot, 2)} €</b>. Chacun sera noté à sa vraie date dans ton compte-titres.${rem ? ` ${s(rem, 'opération')} déjà notée${rem > 1 ? 's' : ''} sur cette période ${rem > 1 ? 'seront remplacées' : 'sera remplacée'} par ${rem > 1 ? 'celles' : 'celle'} du relevé.` : ''}</p>
    <form id="relForm" style="display:flex;flex-direction:column;gap:12px">
    ${R.fonds.map((x, i) => `<div class="lines glass" style="padding:12px 14px"><b>${esc(x.nom)}</b>
      <p class="msg">${s(x.ops.length, 'opération')}, ${fmt(x.ops.reduce((t, o) => t + o.m, 0), 2)} €. ${x.pareil ? `Tes ${p6(x.q)} parts et ton prix d'achat sont déjà justes.` : x.l ? `Parts dans l'appli : ${p6(x.q0)}. D'après le relevé : <b>${p6(x.q)}</b>, à ${fmt(x.pru, 4)} € la part en moyenne.` : `Ce fonds n'est pas encore dans tes placements : il sera ajouté avec <b>${p6(x.q)}</b> parts.`}</p>
      ${x.pareil || !x.l ? '' : `<label class="ck" style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" name="c${i}"${x.proche ? ' checked' : ''}> Reprendre les parts et le prix du relevé</label>${x.proche ? '' : '<p class="msg">L\'écart est grand. Coche seulement si tu n\'as pas acheté ce fonds ailleurs et si le relevé est complet.</p>'}`}</div>`).join('')}
    ${R.pea || R.crypto || R.autres ? `<p class="msg">Laissé de côté : ${[R.pea && s(R.pea, 'opération') + ' du PEA', R.crypto && s(R.crypto, 'opération') + ' en crypto', R.autres && s(R.autres, 'autre ligne avec des parts', 'autres lignes avec des parts') + ' (à vérifier)'].filter(Boolean).join(', ')}.</p>` : ''}
    <button class="btn main wide" type="submit">Importer</button></form>
    <div class="row-btns"><button class="btn" type="button" data-act="releve">Retour</button></div>`);
}
function releveImporter(f){
  const R = RELEVE; if (!R) return; if (bloque()){ closeSheet(); askUnlock(); return; }
  LS.set('invest:avant-import', {l:LIGNES, v:VERS, dep:REG.depart || null, le:Date.now()});
  /* versements notés à la main, sans opération : retirés s'ils disent la même chose que le relevé (un achat, ou le total du jour) */
  const pris = R.ops.map(o => ({j:jourDe(o.d), m:o.m, libre:true}));
  VERS = VERS.filter(v => { if (v.op || v.dep || v.compte !== 'ct') return true; const pres = pris.filter(o => o.libre && Math.abs(o.j - jourDe(v.date)) <= 4 && o.m * v.montant > 0), un = pres.find(o => Math.abs(o.m - v.montant) < .01), la = un ? [un] : Math.abs(pres.reduce((t, o) => t + o.m, 0) - v.montant) < .01 ? pres : []; la.forEach(o => { o.libre = false; }); return !la.length; });
  R.fonds.forEach((x, i) => { let l = x.l; const suit = !l || x.pareil || f[`c${i}`] && f[`c${i}`].checked;
    if (!l){ l = {compte:'ct', type:'cote', nom:x.nom, cat:catDe(x.nom), frais:null, code:x.isin, qte:0, pru:null}; LIGNES.push(l); }
    const ids = new Set(x.remplace.map(o => o.id)); VERS = VERS.filter(v => !v.op || !ids.has(v.op));
    l.ops = [...(l.ops || []).filter(o => !ids.has(o.id)), ...x.ops.map(o => ({id:o.id, d:o.d, q:o.q, m:o.m, c:Math.round(o.c * 100) / 100, ...(suit ? {a:1} : {})}))].sort((a, b) => a.d.localeCompare(b.d));
    if (suit && !x.pareil){ l.qte = x.q; l.pru = x.pru; }
    x.ops.forEach(o => VERS.push({compte:'ct', date:o.d, montant:o.m, op:o.id})); });
  regrouper('ct'); saveL(); saveV(); RELEVE = null; closeSheet(); render();
  toastMsg(`${R.ops.length} opération${R.ops.length > 1 ? 's' : ''} importée${R.ops.length > 1 ? 's' : ''}`);
}
function releveAnnuler(){
  const a = LS.get('invest:avant-import', null); if (!a || bloque()) return; LIGNES = a.l; VERS = a.v; if (a.dep) REG.depart = a.dep; else delete REG.depart;
  try{ localStorage.removeItem('invest:avant-import'); }catch{} saveL(); saveV(); saveR(); closeSheet(); render(); toastMsg('Import annulé');
}
/* ---------- versements réguliers (v221 ; v223 : quatre rythmes) ----------
   ligne.plan = {id, m:euros par versement, r:rythme, j:jour, a:mois de départ (trimestre), f:'AAAA-MM-JJ' dernière date traitée}. L'opération est notée d'elle-même au cours de
   clôture du jour d'exécution (jour ouvré suivant si besoin). Tout est déterminé par le plan et les cours : deux appareils notent exactement la même chose. */
const RYTHMES = {s:{n:'Semaine', t:'par semaine', an:52}, q:{n:'Quinzaine', t:'deux fois par mois', an:24}, m:{n:'Mois', t:'par mois', an:12}, t:{n:'Trimestre', t:'par trimestre', an:4}};
const JOURS_S = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const iso = d => new Date(d * DAY).toISOString().slice(0, 10);
const finMois = D => new Date(Date.UTC(D.getUTCFullYear(), D.getUTCMonth() + 1, 0)).getUTCDate();
/* le jour d est-il une date prévue du plan ? */
function prevu(p, d){
  const D = new Date(d * DAY), n = D.getUTCDate(), z = finMois(D);
  if (p.r === 's') return D.getUTCDay() === p.j;
  if (p.r === 'q') return n === Math.min(p.j, z) || n === Math.min(p.j + 14, z);
  return n === Math.min(p.j, z) && (p.r !== 't' || ((D.getUTCFullYear() * 12 + D.getUTCMonth() - p.a) % 3 + 3) % 3 === 0);
}
const ouvre = d => { while ([0, 6].includes(new Date(d * DAY).getUTCDay())) d++; return d; };
const suivant = p => { for (let d = Math.max(jourDe(p.f) + 1, TODAY - 5); d < TODAY + 120; d++) if (prevu(p, d) && ouvre(d) >= TODAY) return ouvre(d); return null; };
const quandPlan = p => p.r === 's' ? `le ${JOURS_S[p.j]}` : p.r === 'q' ? `les ${p.j} et ${p.j + 14}` : p.r === 't' ? `le ${p.j}, tous les 3 mois` : `le ${p.j} du mois`;
/* mois de départ d'un versement trimestriel : celui du premier versement, sinon celui de la prochaine date */
const ancre = (j, d1) => { let d = d1; if (d == null) for (d = TODAY; !prevu({r:'m', j}, d) && d < TODAY + 40; d++); const D = new Date(d * DAY); return D.getUTCFullYear() * 12 + D.getUTCMonth(); };
const parMois = p => p.m * RYTHMES[p.r].an / 12;
/* jour et prix d'exécution : {d, p} ; p null avant le début de l'historique ; null = pas encore connu */
function execPlan(l, d0){
  const d = ouvre(d0); if (d >= TODAY) return null; if (l.type === 'manuel') return {d, p:null};
  const c = quoteOf(l.code), s = serie(c); if (!s.length) return null; if (d < s[0][0]) return {d, p:null, vieux:true};
  const x = s.find(y => y[0] >= d); if (!x || x[0] >= TODAY) return null; const f = fxOf(c.cur, x[0]); return f == null ? null : {d:x[0], p:x[1] * f};
}
/* note une échéance ; compte = false : déjà dans les parts d'aujourd'hui */
function noterPlan(l, d0, ex, compte){
  const m = l.plan.m, id = `p-${l.plan.id}-${iso(d0)}`, pres = (d, x) => Math.abs(jourDe(d) - ex.d) <= 4 && Math.abs(x - m) < .01;
  if (opsDe(l).some(o => o.id === id || !String(o.id).startsWith('p-') && pres(o.d, o.m))) return null;            // déjà noté à la main
  if (ex.vieux) return {l, d:ex.d, m};
  const o = {id, d:iso(ex.d), q:l.type === 'manuel' ? 0 : arr6(m / ex.p), m, e:1}; if (compte){ appliquer(l, o); o.a = 1; }
  l.ops = [...(l.ops || []), o]; return {l, d:ex.d, m, id};
}
/* « Mes versements » : rien si l'échéance y est déjà, seule ou dans un total noté à la main pour tout le compte ce jour-là */
function versPlan(notes){
  const lies = () => new Set(VERS.map(v => v.op).filter(Boolean));
  notes.forEach(n => {
    const c = n.l.compte, libres = VERS.filter(v => !v.op && v.compte === c && v.montant > 0 && Math.abs(jourDe(v.date) - n.d) <= 4), deja = lies();
    const couverts = LIGNES.filter(l => l.compte === c).reduce((s, l) => s + opsDe(l).reduce((a, o) => a + (String(o.id).startsWith('p-') && o.id !== n.id && !deja.has(o.id) && Math.abs(jourDe(o.d) - n.d) <= 4 ? o.m : 0), 0), 0);
    if (libres.reduce((s, v) => s + v.montant, 0) + .01 >= couverts + n.m) return;
    VERS.push({compte:c, date:iso(n.d), montant:n.m, ...(n.id ? {op:n.id} : {})});
  });
}
async function planifier(){
  if (!LIGNES.length || !$('#sheetBg').hidden || saisieEnCours()) return;
  if (window.Synchro && Synchro.actif() && !(await Synchro.pret())) return;                     // synchro verrouillée : on attend ton code pour ne pas créer de conflit
  if (reprendreDepart()){ render(); toastMsg('Versements d\'avant regroupés au 1er janvier 2025'); }
  if (!LIGNES.some(l => l.plan && l.plan.m > 0)) return;
  const notes = []; let bouge = false;
  LIGNES.forEach(l => { const p = l.plan; if (!p || !(p.m > 0) || !RYTHMES[p.r]) return;
    for (let d = jourDe(p.f) + 1; d < TODAY; d++){ if (!prevu(p, d)) continue; const ex = execPlan(l, d); if (!ex) break; const n = noterPlan(l, d, ex, true); if (n) notes.push(n); p.f = iso(d); bouge = true; } });
  if (!bouge) return; if (notes.length){ versPlan(notes); saveV(); } saveL(); render();
  if (notes.length) toastMsg(`${notes.length} versement${notes.length > 1 ? 's' : ''} régulier${notes.length > 1 ? 's' : ''} noté${notes.length > 1 ? 's' : ''}`);
}
/* formulaire « Régulier » de l'écran Ajouter de l'argent */
function lirePlan(f){ const r = RYTHMES[f.r.value] ? f.r.value : 'm', d1 = f.depuis.value; return {l:ligneForm(f), m:num(f.montant.value), r, j:Math.round(num(r === 's' ? f.js.value : f.j.value) || 0), d1:d1 && isFinite(jourDe(d1)) ? jourDe(d1) : null, deja:f.deja.checked}; }
function savePlan(f){
  if (bloque()){ askUnlock(); return; }
  const x = lirePlan(f), l = x.l, dit = m => { $('#opMsg').textContent = m; }, max = x.r === 'q' ? 14 : 31;
  if (!l || !(x.m > 0)) return dit('Indique un montant.');
  if (!(x.j >= 1 && x.j <= max)) return dit(x.r === 'q' ? 'Choisis un premier jour entre 1 et 14 : le second tombe 14 jours plus tard.' : 'Le jour doit être entre 1 et 31.');
  if (f.depuis.value && x.d1 == null || x.d1 != null && x.d1 < jourDe('2000-01-01')) return dit('Vérifie la date du premier versement.');
  const av = l.plan, futur = x.d1 != null && x.d1 >= TODAY;
  const p = {id:av ? av.id : Date.now().toString(36), m:x.m, r:x.r, j:x.j, ...(x.r === 't' ? {a:av && av.a != null && av.j === x.j && x.d1 == null ? av.a : ancre(x.j, x.d1)} : {})};
  p.f = av && av.r === p.r && av.j === p.j ? av.f : iso(futur ? x.d1 - 1 : TODAY - 1);
  adopter(l); l.plan = p; const notes = [];
  if (x.d1 != null && !futur){ let der = null;
    for (let d = x.d1; d < TODAY; d++){ if (!prevu(p, d)) continue; const c = quoteOf(l.code), fx = c && fxOf(c.cur);
      const ex = execPlan(l, d) || (x.deja && ouvre(d) < TODAY && fx ? {d:ouvre(d), p:c.px * fx} : null); if (!ex) break;
      const n = noterPlan(l, d, ex, !x.deja); if (n) notes.push(n); der = d; }
    for (let d = TODAY - 1; d > (der ?? x.d1 - 1); d--) if (prevu(p, d)) p.f = iso(d - 1);                    // une échéance récente dont le cours n'est pas encore connu sera notée plus tard
  }
  if (notes.length){ if (x.deja) avecDepart(() => versPlan(notes)); else versPlan(notes); saveV(); } saveL(); toastMsg(notes.length ? `Programmé, ${notes.length} versement${notes.length > 1 ? 's' : ''} passé${notes.length > 1 ? 's' : ''} daté${notes.length > 1 ? 's' : ''}` : av ? 'Versement régulier modifié' : 'Versement régulier programmé'); aller('placements');
}
function finPlan(i){ const l = LIGNES[i]; if (!l || !l.plan) return; delete l.plan; saveL(); toastMsg('Versement régulier arrêté'); aller('placements'); }
function ecartSheet(i, dq, dm){
  const l = LIGNES[i], p = dq ? prixLe(l, new Date().toLocaleDateString('fr-CA')) : null, m = dm || (p ? Math.round(dq * p.p * 100) / 100 : 0), plus = (dq || dm) > 0;
  openSheet(`<h2 id="sheetTitle">${dq ? `${plus ? '+' : '−'}${nbP(Math.abs(dq))} parts` : `${plus ? '+' : '−'}${fmt(Math.abs(dm))} € versés`} sur ${esc(l.nom)}</h2>
    <p class="msg">D'où vient la différence ? Un ajout ou un retrait d'argent doit être daté, sinon il passe pour une performance du fonds.</p>
    <button class="btn main wide" type="button" data-act="op-ecart" data-l="${i}" data-q="${dq ? arr6(Math.abs(dq)) : ''}" data-m="${m ? Math.abs(m) : ''}" data-s="${plus ? 'plus' : 'moins'}">${plus ? 'J\'ai ajouté de l\'argent' : 'J\'ai retiré de l\'argent'}</button>
    <button class="btn wide" type="button" data-act="close">Simple correction${dq < 0 ? ' (frais, erreur)' : ''}</button>`);
}
function settingsSheet(){
  const sum = Object.values(REG.cible || {}).reduce((s, v) => s + (num(v) || 0), 0);
  openSheet(`<h2 id="sheetTitle">Réglages</h2>
    <form id="setForm" style="display:flex;flex-direction:column;gap:12px">
      <div class="card" style="padding:12px 14px;background:var(--card);border:1px solid var(--line)"><span><b>Verrouiller les montants par un code</b><br><small class="msg">${verrouActif() ? 'Activé : l\'œil demande ton code.' : 'Désactivé : les montants sont toujours visibles.'}</small></span>
        <div class="row-btns">${verrouActif() ? '<button class="btn" type="button" data-act="pin-change">Modifier le code</button><button class="btn" type="button" data-act="pin-off">Désactiver</button>' : '<button class="btn main" type="button" data-act="pin-on">Activer le verrouillage</button>'}</div></div>
      <span class="k">Répartition cible (%)</span>
      <div class="grid2">${Object.entries(CATS).map(([k, c]) => `<label class="f">${c.n}<input name="c_${k}" inputmode="decimal" value="${esc((REG.cible || {})[k] ?? '')}"></label>`).join('')}</div>
      <p class="msg" id="sumMsg">Total : ${fmt(sum)} %</p>
      <div class="grid2"><label class="f">Écart toléré (pts)<input name="tolerance" inputmode="decimal" value="${esc(REG.tolerance)}"></label>
        <label class="f">Poids max d'une ligne (%)<input name="maxLigne" inputmode="decimal" value="${esc(REG.maxLigne)}"></label></div>
      <span class="k">Pour estimer les impôts</span>
      ${radio('situation', REG.situation, [['seul', 'Seul'], ['couple', 'En couple']])}
      <div class="grid2"><label class="f">Ouverture de l'assurance-vie<input type="date" name="avOuverture" value="${esc(REG.avOuverture)}"></label>
        <label class="f">Total versé dessus (€)<input name="avVerse" inputmode="decimal" value="${esc(REG.avVerse ?? '')}"></label>
        <label class="f">Gains déjà retirés en ${YEAR} (€)<input name="gains" inputmode="decimal" value="${esc(REG.gainsAnnee.v || '')}"></label>
        <label class="f">Moins-values reportables (€)<input name="mvReport" inputmode="decimal" value="${esc(REG.mvReport || '')}"></label></div>
      <p class="msg">« Total versé » : versements moins la part de versements déjà retirée (ton relevé annuel l'indique souvent).</p>
      <div class="row-btns"><button class="btn main" type="submit">Enregistrer</button><button class="btn" type="button" data-act="close">Annuler</button></div>
    </form>`);
}
function saveSettings(f){
  if (bloque()){ closeSheet(); askUnlock(); return; }
  const g = n => f[n] ? f[n].value.trim() : '';
  REG.cible = {}; Object.keys(CATS).forEach(k => { const v = num(g('c_' + k)); if (v) REG.cible[k] = v; });
  REG.tolerance = num(g('tolerance')) ?? 5; REG.maxLigne = num(g('maxLigne')) ?? 25;
  REG.situation = f.situation.value; REG.avOuverture = g('avOuverture'); REG.avVerse = num(g('avVerse'));
  REG.gainsAnnee = {an:YEAR, v:num(g('gains')) || 0}; REG.mvReport = num(g('mvReport')) || 0;
  saveR(); closeSheet(); render();
}
const b64 = s => btoa(unescape(encodeURIComponent(s))), unb64 = s => decodeURIComponent(escape(atob(s.trim())));
function transferSheet(){
  const code = LIGNES.length ? b64(JSON.stringify({l:LIGNES, r:REG, v:VERS})) : '';
  openSheet(`<h2 id="sheetTitle">Transférer</h2>
    ${code ? `<p class="msg">Ce code contient tes lignes et réglages. Colle-le sur l'autre appareil (KiosK › Trading › Placements › Transférer). Ne le partage pas.</p>
      <textarea readonly aria-label="Code de transfert">${esc(code)}</textarea><button class="btn main" type="button" data-act="copy">Copier le code</button><hr style="border:0;border-top:1px solid var(--line);width:100%">` : ''}
    <p class="msg">Coller un code venant d'un autre appareil (remplace les lignes d'ici) :</p>
    <textarea id="codeIn" aria-label="Code à coller"></textarea>
    <p class="msg" id="trMsg"></p>
    <div class="row-btns"><button class="btn main" type="button" data-act="import">Importer</button><button class="btn" type="button" data-act="close">Fermer</button></div>`);
}

/* ========== Verrouillage des montants par un code ==========
   Le code n'est jamais gardé en clair : seulement une empreinte (SHA-256 avec un sel). Un code de secours,
   donné une seule fois à la création, permet d'en choisir un nouveau. C'est un écran de confidentialité, pas un coffre-fort. */
const PIN_KEY = 'invest:pin', TRY_KEY = 'invest:pin-essais';
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const rnd = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return a; };
const pinRec = () => LS.get(PIN_KEY, null);
function verrouActif(){ return !!(REG.verrou && pinRec()); }
const normCode = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const genSecours = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return [...rnd(12)].map(x => A[x % 32]).join('').match(/.{4}/g).join('-'); };
async function savePin(pin, secours){ const sel = hex(rnd(16)); LS.set(PIN_KEY, {sel, h:await sha(sel + pin), s:await sha(sel + 'S' + normCode(secours)), n:pin.length}); }
async function changePin(pin){ const r = pinRec(); r.h = await sha(r.sel + pin); r.n = pin.length; LS.set(PIN_KEY, r); }
const pinOk = async pin => { const r = pinRec(); return !!r && await sha(r.sel + pin) === r.h; };
const secoursOk = async c => { const r = pinRec(); return !!r && !!r.s && await sha(r.sel + 'S' + normCode(c)) === r.s; };
const attente = () => { const t = LS.get(TRY_KEY, {n:0, jusqu:0}); return t.jusqu > Date.now() ? Math.ceil((t.jusqu - Date.now()) / 1000) : 0; };
function echec(){ const t = LS.get(TRY_KEY, {n:0, jusqu:0}); t.n++; if (t.n >= 5){ t.n = 0; t.jusqu = Date.now() + 30e3; } LS.set(TRY_KEY, t); return t; }
let PAD = {val:'', len:null, ok:null, apres:null};
function padHTML(titre, sous, len, liens = ''){
  return `<h2 id="sheetTitle">${titre}</h2><p class="msg" id="pinMsg" style="text-align:center">${sous}</p>
    <div class="pin-dots" id="pinDots" aria-hidden="true">${'<i></i>'.repeat(len || 6)}</div>
    <div class="pad" role="group" aria-label="Pavé numérique">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button type="button" data-k="${n}">${n}</button>`).join('')}
      ${len ? '<span aria-hidden="true"></span>' : '<button type="button" data-k="ok" class="pad-ok" aria-label="Valider">OK</button>'}<button type="button" data-k="0">0</button><button type="button" data-k="del" aria-label="Effacer">⌫</button></div>
    ${liens}<button class="btn" type="button" data-act="close">Annuler</button>`;
}
function padOpen(titre, sous, len, ok, liens){ PAD = {val:'', len, ok, apres:null}; openSheet(padHTML(titre, sous, len, liens)); padShow(); }
function padShow(){ const d = $('#pinDots'); if (!d) return; [...d.children].forEach((i, k) => i.classList.toggle('on', k < PAD.val.length)); }
async function padKey(k){
  if (!$('#pinDots')) return;
  const w = attente(); if (w){ $('#pinMsg').textContent = `Trop d'essais : réessaie dans ${w} s.`; return; }
  if (k === 'del') PAD.val = PAD.val.slice(0, -1);
  else if (k === 'ok'){ if (PAD.val.length < 4){ $('#pinMsg').textContent = 'Le code fait 4 à 6 chiffres.'; return; } const v = PAD.val; PAD.val = ''; padShow(); await PAD.ok(v); return; }
  else if (PAD.val.length < (PAD.len || 6)) PAD.val += k;
  padShow();
  if (PAD.len && PAD.val.length === PAD.len){ const v = PAD.val; PAD.val = ''; setTimeout(padShow, 120); await PAD.ok(v); }
}
document.addEventListener('keydown', e => { if (!$('#pinDots') || $('#sheetBg').hidden) return;
  if (/^[0-9]$/.test(e.key)){ e.preventDefault(); padKey(e.key); } else if (e.key === 'Backspace'){ e.preventDefault(); padKey('del'); } else if (e.key === 'Enter'){ e.preventDefault(); padKey('ok'); } });
/* Demande le code actuel, puis fait « ensuite » */
function askPin(titre, sous, ensuite){
  const r = pinRec(); if (!r){ ensuite(); return; }
  padOpen(titre, sous, r.n, async v => {
    if (await pinOk(v)){ LS.set(TRY_KEY, {n:0, jusqu:0}); ensuite(v); return; }
    const t = echec(); $('#pinMsg').textContent = t.jusqu > Date.now() ? 'Trop d\'essais : attends 30 s.' : `Code incorrect (essai ${t.n}/5).`;
  }, '<button class="btn" type="button" data-act="pin-forgot" style="min-height:36px">Code oublié ?</button>');
}
function askUnlock(apres){ askPin('Déverrouiller', 'Entre ton code pour voir et modifier tes placements.', v => { setOuvert(true); closeSheet(); render(); if (apres) apres();
  if (v && window.Synchro && Synchro.actif()) Synchro.ouvrirAvecCode(v).then(r => { if (r === false) toastMsg('Synchronisation : ton code a changé, mets-la à jour dans État'); else if (r) syncMaintenant(); }); }); }
const siOuvert = f => bloque() ? askUnlock(f) : f();        // toute modification demande d'abord le code
/* Choisir un code (deux fois), puis « fin(code) » */
function choosePin(fin){
  padOpen('Nouveau code', 'Choisis 4 à 6 chiffres, puis touche OK.', null, async a => {
    padOpen('Confirme le code', 'Tape le même code, puis OK.', null, async b => {
      if (a !== b){ choosePin(fin); $('#pinMsg').textContent = 'Les deux codes ne correspondent pas : recommence.'; return; }
      await fin(a);
    });
  });
}
function showSecours(code, fin){
  openSheet(`<h2 id="sheetTitle">Ton code de secours</h2>
    <p class="msg">Garde-le en lieu sûr (par exemple dans Bitwarden). Il sert à choisir un nouveau code si tu oublies le tien. Il ne sera plus affiché.</p>
    <div class="secours" aria-label="Code de secours">${code}</div>
    <div class="row-btns"><button class="btn" type="button" data-act="copy-secours" data-v="${code}">Copier</button><button class="btn main" type="button" data-act="pin-noted">C'est noté</button></div>`);
  PAD.apres = fin;
}
function setupFlow(){
  choosePin(async pin => { const sc = genSecours(); showSecours(sc, async () => { await savePin(pin, sc); REG.verrou = true; saveR(); setOuvert(false); LS.set(TRY_KEY, {n:0, jusqu:0}); closeSheet(); render(); toastMsg('Verrouillage activé'); }); });
}
function recoverFlow(){
  openSheet(`<h2 id="sheetTitle">Code oublié</h2>
    <p class="msg">Entre ton code de secours (donné quand tu as créé le code).</p>
    <label class="f">Code de secours<input id="secIn" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX"></label>
    <p class="msg" id="secMsg"></p>
    <div class="row-btns"><button class="btn main" type="button" id="secGo">Valider</button><button class="btn" type="button" data-act="close">Annuler</button></div>
    <button class="btn danger" type="button" data-act="pin-reset" style="min-height:36px">Je n'ai plus le code de secours</button>`);
  $('#secGo').addEventListener('click', async () => {
    const w = attente(); if (w){ $('#secMsg').textContent = `Trop d'essais : réessaie dans ${w} s.`; return; }
    if (!(await secoursOk($('#secIn').value))){ const t = echec(); $('#secMsg').textContent = t.jusqu > Date.now() ? 'Trop d\'essais : attends 30 s.' : 'Code de secours incorrect.'; return; }
    LS.set(TRY_KEY, {n:0, jusqu:0});
    choosePin(async pin => { const sc = genSecours(); showSecours(sc, async () => { await savePin(pin, sc); setOuvert(false); closeSheet(); render(); toastMsg('Nouveau code enregistré'); }); });
  });
}
function resetFlow(){
  openSheet(`<h2 id="sheetTitle">Réinitialiser</h2>
    <p class="msg">Sans code ni code de secours, la seule solution est d'effacer le code <b>et tes lignes de placement</b> de cet appareil. Tu pourras les recopier ensuite (code de transfert d'un autre appareil, ou à la main). Tes réglages (cible, fiscalité) sont gardés.</p>
    <div class="row-btns"><button class="btn danger" type="button" data-act="pin-reset-ok">Tout effacer</button><button class="btn" type="button" data-act="close">Annuler</button></div>`);
}
function toastMsg(t){ let d = document.querySelector('.maj-toast.pin'); if (!d){ d = document.createElement('div'); d.className = 'maj-toast pin'; d.setAttribute('role', 'status'); document.body.appendChild(d); } d.textContent = t; setTimeout(() => d.remove(), 2200); }
document.addEventListener('click', e => { const b = e.target.closest('[data-act="copy-secours"]'); if (!b) return;
  (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.v) : Promise.reject()).then(() => { b.textContent = 'Copié ✓'; }).catch(() => {}); });
if (REG.verrou && !pinRec()){ REG.verrou = false; saveR(); }      // code effacé (mémoire vidée) : pas de verrou sans code

/* ========== Évènements ========== */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-perim],[data-vdel],[data-opdel],[data-act],[data-edit],[data-k]');
  if (e.target === $('#sheetBg')){ closeSheet(); return; }
  if (!t) return;
  if (t.dataset.vdel != null){ if (bloque()) return; VERS.splice(+t.dataset.vdel, 1); saveV(); versSheet(); render(); return; }
  if (t.dataset.opdel != null){ if (!bloque()) retirerOp(+t.dataset.l, t.dataset.opdel); return; }
  if (t.dataset.perim){ PERIM = t.dataset.perim; LS.set('invest:perimetre', PERIM); render(); return; }
  if (t.dataset.edit != null){ const i = +t.dataset.edit; siOuvert(() => lineSheet(i)); return; }
  const a = t.dataset.act;
  if (a === 'add') siOuvert(() => lineSheet(null));
  else if (a === 'settings') siOuvert(settingsSheet);
  else if (a === 'transfer') siOuvert(transferSheet);
  else if (a === 'op'){ const i = t.dataset.l == null ? null : +t.dataset.l; closeSheet(); siOuvert(() => ouvrirAjout(i)); }
  else if (a === 'plan'){ const i = t.dataset.l == null ? null : +t.dataset.l; siOuvert(() => ouvrirAjout(i, {reg:true})); }
  else if (a === 'plan-fin'){ const i = +t.dataset.l; siOuvert(() => finPlan(i)); }
  else if (a === 'parts') siOuvert(() => aller('parts'));
  else if (a === 'op-ecart'){ const x = t.dataset; closeSheet(); siOuvert(() => ouvrirAjout(+x.l, {q:x.q ? x.q.replace('.', ',') : '', m:x.m.replace('.', ','), sens:x.s, deja:true})); }
  else if (a === 'vers-depart'){ if (bloque()) return; regrouper(t.dataset.c); render(); toastMsg('Regroupés au 1er janvier 2025'); }
  else if (a === 'vers-trou'){ const {c, m} = t.dataset; siOuvert(() => versSheet({compte:c, m})); }
  else if (a === 'versements') siOuvert(() => versSheet());
  else if (a === 'releve') siOuvert(releveSheet);
  else if (a === 'releve-lire') releveVoir();
  else if (a === 'releve-annuler') releveAnnuler();
  else if (a === 'close') closeSheet();
  else if (a === 'unlock') askUnlock();
  else if (a === 'pin-on') setupFlow();
  else if (a === 'pin-off') askPin('Désactiver le verrouillage', 'Entre ton code actuel.', () => { LS.set(PIN_KEY, null); try{ localStorage.removeItem(PIN_KEY); }catch{} REG.verrou = false; saveR(); setOuvert(false); closeSheet(); render(); });
  else if (a === 'pin-change') askPin('Modifier le code', 'Entre ton code actuel.', ancien => choosePin(async p => { await changePin(p); if (window.Synchro && ancien) await Synchro.recoder(ancien, p); closeSheet(); toastMsg('Code modifié'); }));
  else if (a === 'pin-forgot') recoverFlow();
  else if (a === 'pin-reset') resetFlow();
  else if (a === 'pin-reset-ok'){ LIGNES = []; saveL(); VERS = []; saveV(); try{ localStorage.removeItem('invest:avant-import'); localStorage.removeItem(PIN_KEY); localStorage.removeItem(TRY_KEY); }catch{} REG.verrou = false; saveR(); setOuvert(false); closeSheet(); render(); toastMsg('Code et lignes effacés'); }
  else if (a === 'pin-noted'){ const f = PAD.apres; PAD.apres = null; f && f(); }
  else if (t.dataset.k != null) padKey(t.dataset.k);
  else if (a === 'del'){ if (bloque()){ closeSheet(); return; } const i = +$('#lineForm').dataset.i; Impots.archiver(LIGNES[i]); avecDepart(() => LIGNES.splice(i, 1)); saveL(); closeSheet(); render(); }
  else if (a === 'copy'){ const ta = $('#sheet textarea'); ta.select(); (navigator.clipboard ? navigator.clipboard.writeText(ta.value) : Promise.reject()).then(() => { t.textContent = 'Copié ✓'; }).catch(() => { try{ document.execCommand('copy'); t.textContent = 'Copié ✓'; }catch{} }); }
  else if (a === 'import'){ try{ const j = JSON.parse(unb64($('#codeIn').value)); if (!Array.isArray(j.l)) throw 0; LIGNES = j.l; REG = Object.assign(REG, j.r || {}); if (Array.isArray(j.v)){ VERS = j.v; saveV(); } if (!pinRec()) REG.verrou = false; saveL(); saveR(); closeSheet(); render(); }catch{ $('#trMsg').textContent = 'Code invalide.'; } }
});
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'lineForm') saveLine(e.target); else if (e.target.id === 'setForm') saveSettings(e.target); else if (e.target.id === 'opForm') (e.target.dataset.reg ? savePlan : saveOp)(e.target); else if (e.target.id === 'partsForm') saveParts(e.target); else if (e.target.id === 'relForm') releveImporter(e.target);
  else if (e.target.id === 'versForm'){ const f = e.target; if (bloque()){ closeSheet(); return; }
    const m = num(f.montant.value), d = f.date.value;
    if (!(m > 0) || !d){ $('#versMsg').textContent = 'Indique une date et un montant.'; return; }
    VERS.push({compte:f.compte.value, date:d, montant:f.sens.value === 'moins' ? -m : m}); saveV(); versSheet({compte:f.compte.value}); render(); } });
document.addEventListener('change', e => {
  if (e.target.id === 'relF' && e.target.files[0]) e.target.files[0].text().then(t => { if ($('#relT')){ $('#relT').value = t; releveVoir(); } }).catch(() => { const m = $('#relMsg'); if (m) m.textContent = 'Fichier illisible. Essaie de coller son contenu.'; });
  if (e.target.closest('#lineForm')) syncLineForm();
  if (e.target.closest('#opForm')){ if (e.target.name === 'ligne') delete $('#opForm').dataset.main; majAjout(e.target); }
  if (e.target.name === 'sit'){ if (bloque()){ render(); return; } REG.situation = e.target.value; saveR(); render(); }
  if (e.target.id === 'ctLine'){ ctLine = +e.target.value; $('#venteRes').innerHTML = venteRes(); }
});
let mt = null;
document.addEventListener('input', e => {
  if (e.target.id === 'montant'){ clearTimeout(mt); mt = setTimeout(() => { const v = num(e.target.value); if (v != null && v >= 0){ montant = v; $('#venteRes').innerHTML = venteRes(); } }, 300); }
  if (e.target.closest('#opForm')){ const f = e.target.form; if (e.target.name === 'qte'){ if (e.target.value.trim()) f.dataset.main = '1'; else delete f.dataset.main; } if (e.target.type !== 'checkbox' && e.target.type !== 'radio' && e.target.name !== 'ligne' && !(e.target.name === 'qte' && !e.target.value.trim())) majAjout(e.target); }
  if (e.target.closest('#partsForm')) majParts();
  if (e.target.closest('#setForm') && /^c_/.test(e.target.name)){ const f = e.target.form; $('#sumMsg').textContent = `Total : ${fmt(Object.keys(CATS).reduce((s, k) => s + (num(f['c_' + k].value) || 0), 0))} %`; }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheetBg').hidden) closeSheet(); });

/* ========== Chargement ========== */
async function loadPlacements(){
  tourne(1);
  try{
    const r = await fetch('donnees/marches/marches.json', {cache:'no-cache'});
    if (r.ok){ M = await r.json(); LS.set('invest:marches', M); }
  }catch{}
  try{
    let r = await fetch('donnees/actus/onglet-marches.json', {cache:'no-cache'});        // 8 Ko au lieu de tout le fichier des actus
    if (r.status === 404) r = await fetch('donnees/actus/actus.json', {cache:'no-cache'});
    if (r.ok){ const j = await r.json(), it = j.items || ((j.tabs || {}).marches || {}).items || []; LS.set('invest:lire', {items:it.slice(0, 15).map(i => ({title:i.title, link:i.link, source:i.source, color:i.color, date:i.date, ...(i.p ? {p:1} : {})}))}); }
  }catch{}
  loadedAt = Date.now();
  tourne(-1);
  render(); if (syncFaite) planifier();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && autoOn('marches') && Date.now() - loadedAt > 10 * 60e3) loadPlacements(); });
/* démarrage : trading.js */
let syncVu = Date.now();
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - syncVu > 60e3){ syncVu = Date.now(); syncMaintenant(); } });
