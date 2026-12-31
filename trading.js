// mon-ecran-version: 60260b7e
/* Page Trading (v223) : l'affichage. Placements (trading-placements.js) et robots, cours Bitvavo (trading-robots.js) y sont réunis ; maquette du 29/12/2026, version 2.
   Idée directrice : partout, un trait marque l'argent versé ; au-dessus tu gagnes, en dessous tu perds. L'argent ajouté ne compte jamais comme un gain.
   Vues (adresse « #… ») : ensemble, placements, robots, cours ; et fonds-<ligne>, ajout-<ligne>, parts, vente, temoin, eleve (robot 3). */
const APP = (() => { try{ return sessionStorage.getItem('trading') === 'app'; }catch{ return false; } })();   // appli Trading à part : pas de retour vers KiosK
const ONGLETS = {ensemble:['Ensemble', '<path d="M3 15h18M3 15l5-6 4 3 6-8"/>'], placements:['Placements', '<path d="M5 20v-5M12 20V9M19 20V4"/>'], robots:['Robots', '<rect x="4.5" y="8" width="15" height="11" rx="3"/><path d="M12 8V4.5M9.5 13v.01M14.5 13v.01"/>'], cours:['Cours', '<path d="M7 4v4M7 15v5M4.5 8h5v7h-5zM17 3v3M17 14v7M14.5 6h5v8h-5z"/>']};
const PARENT = {fonds:'placements', ajout:'placements', parts:'placements', vente:'placements', temoin:'robots', eleve:'robots', impots:'ensemble'};
const PERIODES = [[1, '1 j', 'Aujourd’hui', 'ce jour'], [30, '1 mois', 'Sur un mois', 'sur 1 mois'], [91, '3 mois', 'Sur trois mois', 'sur 3 mois'], [182, '6 mois', 'Sur six mois', 'sur 6 mois'], [366, '1 an', 'Sur un an', 'sur 1 an'], [0, 'Tout', 'Depuis le début', '']];   // v224 : 1 jour et Tout
let VUE = 'ensemble', ARG = null, PRE = {}, TOURNE = 0, CH = null, IDX = '', TOUTOPS = false;
let PERV = LS.get('trading:per', 366), GRP = LS.get('trading:groupe', 'tous'), REP = LS.get('trading:repart', 'region'), JRN = LS.get('trading:journal', 'tout');
if (!PERIODES.some(x => x[0] === PERV)) PERV = 366;
const vueActuelle = () => VUE;
const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const e2 = v => eur(v, Math.abs(v) < 1e5 ? 2 : 0);
const es = v => masked() ? '•• €' : `${v > .004 ? '+' : v < -.004 ? '−' : ''}${fmt(Math.abs(v), Math.abs(v) < 1e5 ? 2 : 0)} €`;
const sens = v => v > .004 ? 'up' : v < -.004 ? 'down' : 'flat';
const seg = (l, attr, on, nom) => `<div class="tr-seg" role="group" aria-label="${nom}" style="--n:${l.length}">${l.map(([k, t]) => `<button type="button" data-${attr}="${k}" aria-pressed="${String(k) === String(on)}">${t}</button>`).join('')}</div>`;

/* ---------- couleurs : tirées de la palette choisie (themes.js) ---------- */
function couleurs(){ try{ const s = getComputedStyle(document.documentElement), v = Themes.trading(Object.fromEntries(['base', 'ink', 'ink-soft', 'accent', 'on-accent'].map(k => [k, s.getPropertyValue('--' + k).trim()])));
  let el = document.getElementById('tr-couleurs'); if (!el){ el = document.createElement('style'); el.id = 'tr-couleurs'; document.head.appendChild(el); }
  el.textContent = `body.tr{${Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(';')}}`; const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = v['tr-hero']; }catch{} }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', couleurs); addEventListener('pageshow', couleurs); addEventListener('storage', couleurs);

/* ---------- argent versé, jour par jour ---------- */
const verseAuj = l => cout(l) ?? valeur(l).v ?? 0;                                                       // prix d'achat inconnu : compté à sa valeur, donc sans gain
const verseLe = (l, d) => Math.max(0, verseAuj(l) - opsDe(l).reduce((s, o) => s + (jourDe(o.d) > d ? (o.a && o.c != null ? o.c : o.m) : 0), 0));
const jourN = j => { const d = Robots.jour(j); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
/* le compte Bitvavo : versements réels (« cpt.f », v230 ; à défaut 110 € au premier jour du duel). Aujourd'hui, le solde ; les jours passés, valeur des robots en fin de journée + ce qu'ils n'utilisent pas */
function robotsLe(){
  if (!Robots.relie) return null; const D = Robots.d, a = D.direct || {}, J = (D.jours || []).map(x => [jourN(x[0]), x[1], x[3]]), dep = Robots.depart(); if (!a.r1 && !a.r2 && !J.length) return null;
  const dd = dep ? jourN(dep) : TODAY, F = a.cpt && a.cpt.f && a.cpt.f.length ? a.cpt.f.map(x => ({d:jourN(x[0]), m:x[1]})) : [{d:dd, m:Robots.VERSE}], d0 = F[0].d, verse = d => F.reduce((s, x) => s + (x.d <= d ? x.m : 0), 0), n = a.r2 || J.some(x => x[2] != null) ? 2 : 1, V = d => { let v1 = null, v2 = null; for (const x of J) if (x[0] <= d){ v1 = x[1] ?? v1; v2 = x[2] ?? v2; } return (v1 ?? Robots.DEPART) + (n > 1 ? v2 ?? Robots.DEPART : 0); };
  const auj = Robots.val(1).v, auj2 = Robots.val(2).v, fin = auj == null && auj2 == null ? V(TODAY) : (auj ?? Robots.DEPART) + (n > 1 ? auj2 ?? Robots.DEPART : 0);
  const le = d => d < d0 ? 0 : d < dd ? verse(d) : V(d) + Math.max(0, verse(d) - n * Robots.DEPART), T = Robots.tenues();
  return {d0, n, flux:F, verse, mise:verse(TODAY), v:T ? T.tout : fin + Math.max(0, verse(TODAY) - n * Robots.DEPART), le};
}
/* v224 : tout se rapporte à la période : p = valeur au départ + argent ajouté depuis (le trait), ve = argent ajouté depuis, g = gain depuis. « Tout » (jours = 0) : p = ve = argent versé en tout.
   → {pts:[{d, v:valeur, p, ve, g}], aj:argent ajouté sur la période, ga:gain de la période, pc:en % (Dietz)} ; null sans cours */
function historique(LIG, jours, rob){
  const cotes = LIG.filter(l => l.type !== 'manuel').map(l => ({l, c:quoteOf(l.code)})).filter(x => x.c && num(x.l.qte) != null && fxOf(x.c.cur) != null).map(x => ({l:x.l, cur:x.c.cur, s:serie(x.c), j:Math.floor((x.c.at || Date.now()) / DAY)})).filter(x => x.s.length);
  const man = LIG.filter(l => l.type === 'manuel' && num(l.valeur) != null), tenues = [...cotes.map(x => x.l), ...man]; if (!tenues.length && !rob) return null;
  const tout = !jours, seance = cotes.length ? Math.min(TODAY, Math.max(...cotes.map(x => x.j))) : TODAY; if (tout) jours = 366;
  const deb = Math.max(jours === 1 ? seance - 1 : TODAY - jours, ...cotes.map(x => x.s[0][0])), S = new Set([deb, TODAY]); cotes.forEach(x => x.s.forEach(([d]) => { if (d >= deb) S.add(d); })); tenues.forEach(l => opsDe(l).forEach(o => { const d = jourDe(o.d); if (d >= deb && d <= TODAY) S.add(d); }));
  if (rob) rob.flux.forEach(x => { if (x.d >= deb && x.d <= TODAY) S.add(x.d); }); if (!cotes.length) for (let d = deb; d < TODAY; d += 7) S.add(d);
  const pts = [...S].sort((a, b) => a - b).map(d => { const f = d === TODAY;
    return {d, v:man.reduce((s, l) => s + manuelLe(l, d), 0) + cotes.reduce((s, x) => s + (f ? valeur(x.l).v : partsLe(x.l, d) * (at(x.s, d) ?? 0) * (fxOf(x.cur, d) ?? 0)), 0) + (rob ? (f ? rob.v : rob.le(d)) : 0), p:tenues.reduce((s, l) => s + verseLe(l, d), 0) + (rob ? rob.verse(d) : 0)}; });
  if (pts.length < 2) return null; const A0 = pts[0], Z = pts[pts.length - 1], fl = [ ...fluxDe(tenues, A0.d), ...(rob ? rob.flux.filter(x => x.d > A0.d) : [])], g = gainPeriode(A0.v, Z.v, fl, A0.d, Z.d);
  if (!tout) fl.sort((a, b) => a.d - b.d); pts.forEach(p => { if (!tout){ p.ve = fl.reduce((s, x) => s + (x.d <= p.d ? x.m : 0), 0); p.p = A0.v + p.ve; } else p.ve = p.p; p.g = p.v - p.p; });
  return {pts, tout, seance, aj:tout ? Z.p : g.f, ga:tout ? Z.g : g.e, pc:tout ? (Z.p > 1 ? Z.g / Z.p : null) : g.v, court:!tout && jours > 1 && deb > TODAY - jours + 12, date:LIG.some(l => opsDe(l).length)};
}

/* ---------- morceaux ---------- */
function outils(){
  return `<div class="tool-row"><button class="ib${TOURNE > 0 ? ' spin' : ''}" id="refreshBtn" type="button" aria-label="Actualiser">${ic('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>')}</button>
    ${verrouActif() ? `<button class="ib" id="eyeBtn" type="button" aria-pressed="${ouvert()}" aria-label="${ouvert() ? 'Verrouiller (masquer et bloquer les modifications)' : 'Déverrouiller avec le code'}">${ic(ouvert() ? LOCK_IC.ouvert : LOCK_IC.ferme)}</button>` : ''}
    <a class="ib" href="apparence.html?retour=trading" aria-label="Apparence">${ic('<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-.9 2-1.8 0-1.3-1.1-1.6-1.1-2.7 0-.8.7-1.5 1.6-1.5h2.2c2.2 0 3.8-1.7 3.8-3.8 0-4-3.8-7.2-8.5-7.2z"/><path d="M7.5 12.5v.01M9.5 8.3v.01M14 7.5v.01"/>')}</a>
    <button class="ib" type="button" data-menu aria-label="Réglages">${ic('<path d="M4 7h9M18 7h2M4 17h2M11 17h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>')}</button></div>`;
}
const versKiosk = APP ? '' : `<a class="ib" href="index.html" aria-label="Retour à KiosK">${ic('<path d="M15 5l-7 7 7 7"/>')}</a>`;
const entete = t => `<div class="tr-tete">${versKiosk}<h1>${t}</h1>${outils()}</div>`;
const retour = (t, v) => `<div class="tr-tete"><button class="ib" type="button" data-aller="${v}" aria-label="Retour">${ic('<path d="M15 5l-7 7 7 7"/>')}</button><h1 class="p">${t}</h1></div>`;
function bandeau(H, tete, tot){
  CH = H; const z = H ? H.pts[H.pts.length - 1] : tot && {...tot, ve:tot.p}, g = z ? z.v - z.p : 0, su = H && !H.tout ? ' ' + PERIODES.find(x => x[0] === PERV)[3] : '';
  const leg = (c, n, id, v, k = '') => `<div><span class="tr-leg">${c ? `<i style="background:${c}"></i>` : ''}${n}</span><b class="grand ${k}" id="${id}">${v}</b></div>`;
  let svg = '';
  if (H){
    const P = H.pts, a = P[0].d, b = P[P.length - 1].d, W = 1000, h = 150, lo = Math.min(...P.map(p => Math.min(p.v, p.p))), hi = Math.max(...P.map(p => Math.max(p.v, p.p))), e = hi - lo || 1, X = p => +((p.d - a) / (b - a || 1) * W).toFixed(1), Y = v => +(h - 22 - (v - lo) / e * (h - 32)).toFixed(1);
    let ma = `M0 ${Y(P[0].p)}`; P.forEach((p, i) => { if (i && p.p !== P[i - 1].p) ma += ` H${X(p)} V${Y(p.p)}`; }); ma += ` H${W}`;
    const zone = f => { let u = '', w = ''; P.forEach((p, i) => { const q = i ? P[i - 1].p : p.p, pas = i && q !== p.p; if (pas) u += ` L${X(p)} ${Y(f(p.v, q))}`; u += `${i ? ' L' : 'M'}${X(p)} ${Y(f(p.v, p.p))}`; w = ` L${X(p)} ${Y(p.p)}${pas ? ` L${X(p)} ${Y(q)}` : ''}` + w; }); return u + w + ' Z'; };
    H.x = p => X(p) / W * 100; H.y = v => Y(v) / h * 100;
    svg = `<div class="tr-ch" id="trCh"><svg viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" role="img" aria-label="${H.tout ? 'Valeur et argent versé' : 'Valeur, et trait de ce que tu avais au départ plus l’argent ajouté'}. ${esc(phrase(H))}"><path d="${ma} V${h} H0 Z" fill="var(--tr-verse)"/><path d="${zone(Math.max)}" fill="var(--tr-hf)"/><path d="${zone(Math.min)}" fill="var(--tr-hr)"/><path d="${P.map((p, i) => `${i ? 'L' : 'M'}${X(p)} ${Y(p.v)}`).join(' ')}" fill="none" stroke="var(--tr-hg)" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="${ma}" fill="none" stroke="var(--tr-hi)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg><i class="tr-fil" id="trFil"></i><i class="tr-pt" id="trPt"></i></div>`;
  }
  return `<div class="tr-hero"><div class="in">${tete}
    <div class="tr-mt"><span class="grand" id="hVal">${z ? e2(z.v) : '–'}</span><span id="hQd" aria-live="polite"></span></div>
    ${z ? `<div class="tr-duo">${leg(su ? '' : 'var(--tr-verse)', (z.ve < -.004 ? 'Retiré' : 'Versé') + su, 'hVe', e2(Math.abs(z.ve)))}${leg(`var(--tr-h${g < 0 ? 'r' : 'f'})`, (g < 0 ? 'Perdu' : 'Gagné') + su, 'hGa', es(g), g < 0 ? 'per' : 'gag')}</div>` : ''}
    ${svg}${H ? `<div class="tr-per" role="group" aria-label="Période">${PERIODES.map(([k, t]) => `<button type="button" data-perv="${k}" aria-pressed="${k === PERV}">${t}</button>`).join('')}</div>` : ''}
    <p class="tr-ph">${H ? phrase(H) : 'La courbe apparaît dès qu’un fonds a reçu son cours.'}</p></div></div>`;
}
function phrase(H){
  const n = PERIODES.find(x => x[0] === PERV)[2], q = PERV === 1 && H.seance < TODAY ? `Le ${jj(H.seance).replace(/ \d{4}$/, '')}` : H.court ? `Depuis le ${jj(H.pts[0].d)}` : n, pc = H.pc == null ? '' : pct(H.pc);
  if (masked()) return `${q}, tes placements ont fait ${pc || '–'}, sans compter l’argent ajouté.`;
  if (H.tout) return `${q}, tu as versé ${fmt(H.aj, H.aj % 1 ? 2 : 0)} €. Les cours t’ont ${H.ga >= 0 ? 'rapporté' : 'coûté'} ${fmt(Math.abs(H.ga), 2)} €${pc ? ` (${pc})` : ''}.`;
  return `${q}, ${Math.abs(H.aj) < .5 ? 'tu n’as rien ajouté' : H.aj > 0 ? `tu as ajouté ${fmt(H.aj, H.aj % 1 ? 2 : 0)} €` : `tu as retiré ${fmt(-H.aj, H.aj % 1 ? 2 : 0)} €`}. Les cours t’ont ${H.ga >= 0 ? 'rapporté' : 'coûté'} ${fmt(Math.abs(H.ga), 2)} €${pc ? ` (${pc})` : ''}.`;
}
function poserPoint(i){
  if (!CH || !$('#trPt')) return; const P = CH.pts, auj = i == null, p = P[auj ? P.length - 1 : i], g = p.g, x = CH.x(p), a = CH.y(p.v), b = CH.y(p.p);
  Object.assign($('#trPt').style, {left:x + '%', top:a + '%'}); Object.assign($('#trFil').style, {left:x + '%', top:Math.min(a, b) + '%', height:Math.abs(a - b) + '%'});
  $('#hVal').textContent = e2(p.v); $('#hVe').textContent = e2(Math.abs(p.ve)); $('#hGa').textContent = es(g); $('#hGa').className = 'grand ' + (g < 0 ? 'per' : 'gag'); $('#hQd').textContent = auj ? '' : `Le ${jj(p.d)}`;
}
const suivre = e => { const c = e.target.closest && e.target.closest('#trCh'); if (!c || !CH){ if (e.type !== 'pointerdown' && $('#hQd') && $('#hQd').textContent) poserPoint(null); return; }
  const r = c.getBoundingClientRect(), f = (e.clientX - r.left) / r.width * 100; let k = 0, m = 1e9; CH.pts.forEach((p, i) => { const z = Math.abs(CH.x(p) - f); if (z < m){ m = z; k = i; } }); poserPoint(k); };
['pointerdown', 'pointermove'].forEach(t => document.addEventListener(t, suivre)); ['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, () => { if ($('#hQd') && $('#hQd').textContent) poserPoint(null); })); document.addEventListener('pointerleave', () => poserPoint(null));
const jauge = (p, ech = 30) => { const w = p ? Math.min(50, Math.max(1, Math.abs(p) / ech * 50)) : 0; return `<span class="tr-j" aria-hidden="true">${w ? `<i class="${p > 0 ? 'g' : 'p'}" style="width:${w.toFixed(1)}%"></i>` : ''}</span>`; };
const rang = (attr, n, sub, v, g, k, p, ech, plus = '') => `<${attr ? 'button type="button"' : 'div'} class="tr-r" ${attr}><b class="s">${n}</b><b class="grand">${v}</b><small>${sub}</small><span class="${k}">${g}</span>${p == null ? '' : jauge(p, ech)}${plus ? `<span class="plus-l">${plus}</span>` : ''}</${attr ? 'button' : 'div'}>`;
const info = (q, x) => `<div class="tr-i"><b>${q}</b><span>${x}</span></div>`;
const fait = (a, b, k = '') => `<div class="tr-f"><span>${a}</span><b class="${k}">${b}</b></div>`;
const echelle = L => { const m = Math.max(...L.filter(x => x != null).map(Math.abs), 0); return [30, 50, 100, 200, 500].find(x => x >= m) || m; };
const alerteRobots = () => Robots.relie ? Robots.alertes().map(t => `<div class="al" role="status">${ic('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.01"/>')}<span>${t}</span></div>`).join('') : '';
const videPlacements = () => `<div class="card"><h2>Ajoute tes placements</h2><p class="tq">Compte-titres, assurance-vie, épargne salariale. Les montants restent sur tes appareils.</p>
  <button class="btn main wide" type="button" data-act="add">Ajouter une ligne</button><button class="btn wide" type="button" data-act="transfer">Coller un code de transfert</button>${window.Synchro && Synchro.actif() ? '' : '<a class="btn wide" href="etat.html">Les retrouver par la synchronisation</a>'}</div>`;
const mene = () => { const d = (Robots.d.direct || {}).duel; if (!d) return 'Le duel n’a pas encore commencé'; const e = d.g1 - d.g2; return Math.abs(e) < .005 ? 'Égalité' : `Robot ${e > 0 ? 1 : 2} mène de ${Robots.eur(Math.abs(e))}`; };
const plans = () => LIGNES.map((l, i) => ({l, i, p:l.plan})).filter(x => x.p && x.p.m > 0 && RYTHMES[x.p.r]);
const court = l => (l.nom || l.code || 'Ligne').replace(/\s*(USD|EUR)?\s*\((Acc|Dist)\)\s*$/i, '');

/* ---------- Ensemble ---------- */
function ensembleHTML(){
  const rob = robotsLe(), H = historique(LIGNES, PERV, rob), Lc = A.rows.filter(r => r.v != null), v = A.total, p = Lc.reduce((s, r) => s + verseAuj(r.l), 0);
  const tete = `<div class="tr-tete">${versKiosk}<h1 class="p">Trading</h1>${outils()}</div>`, pl = plans(), dem = pl.length ? Math.min(...pl.map(x => suivant(x.p) ?? 1e9)) : null, du = dem && dem < 1e9 ? pl.filter(x => suivant(x.p) === dem) : [];
  const av = A.rules.filter(r => r.lvl === 'warn' && !/ pèse /.test(r.court)).slice(0, 2), ag = [...AGENDA].filter(a => jourDe(a.d) >= TODAY && jourDe(a.d) < TODAY + 8)[0];
  const HP = H && !H.tout ? historique(LIGNES, PERV, null) : null, r0 = !rob ? 0 : HP ? rob.le(HP.pts[0].d) + rob.flux.reduce((s, x) => s + (x.d > HP.pts[0].d ? x.m : 0), 0) : rob.mise, gP = HP ? HP.ga : v - p, gR = rob ? rob.v - r0 : 0;   // v224 : gains de la période choisie
  const pcP = HP ? HP.pc == null ? null : HP.pc * 100 : p > 0 ? (v / p - 1) * 100 : null, pcR = rob && r0 > 0 ? (rob.v / r0 - 1) * 100 : null, ech = echelle([pcP, pcR]);
  const te = rob && Robots.tenues(), cry = !te ? '' : te.L.length ? `Dont ${Robots.eur(te.total)} en crypto${te.L.some(x => x.s === 'USDC') ? ' et USDC' : ''}${te.vif ? ', en direct' : ''}` : 'Aucune crypto en ce moment, que des euros';   // v229
  return bandeau(H, tete, {v:v + (rob ? rob.v : 0), p:p + (rob ? rob.mise : 0)}) + `<div class="wrap">${alerteRobots()}
    ${LIGNES.length ? rang('data-aller="placements"', 'Placements', `${LIGNES.length} ligne${LIGNES.length > 1 ? 's' : ''}${pl.length ? `, ${eur(pl.reduce((s, x) => s + parMois(x.p), 0))} par mois` : ''}`, e2(v), es(gP), sens(gP), pcP, ech) : videPlacements()}
    ${Robots.relie ? rang('data-aller="robots"', 'Robots', rob ? mene() : 'Chargement…', rob ? Robots.eur(rob.v) : '–', rob ? Robots.se(gR) : '', rob ? sens(gR) : 'flat', pcR ?? 0, ech, cry) : ''}
    <div class="tr-l">${du.length ? info(jj(dem).replace(/ \d{4}$/, ''), `${masked() ? 'Un versement' : fmt(du.reduce((s, x) => s + x.p.m, 0), du.some(x => x.p.m % 1) ? 2 : 0) + ' €'} ${du.length > 1 ? `partent sur ${du.length} fonds` : `part sur ${esc(court(du[0].l))}`}.`) : ''}
      ${ag ? info(new Date(ag.d).toLocaleDateString('fr-FR', {day:'numeric', month:'short'}), esc(ag.t) + '.') : ''}${av.map(r => `<div class="tr-i un"><span>${r.t}</span></div>`).join('')}</div>
    ${LIGNES.length && !pl.length ? '<button class="btn wide" type="button" data-act="plan">Programmer mes versements réguliers</button>' : ''}<button class="btn wide" type="button" data-aller="impots">Mes impôts</button></div>`;
}

/* ---------- Placements ---------- */
function repartition(){
  const t = A.total; let L;
  if (REP === 'region'){ const o = {}; A.rows.forEach(r => { if (r.v == null) return; const g = REGIONS[r.l.cat] || {st:1}; Object.entries(g).forEach(([k, w]) => { o[k] = (o[k] || 0) + r.v * w; }); }); L = Object.entries(o).map(([k, v]) => ({n:NOMS_REG[k], w:v / t * 100})); }
  else L = Object.entries(A.cats).map(([k, v]) => ({n:(CATS[k] || CATS.autre).n, w:v / t * 100, c:num((REG.cible || {})[k])}));
  L.sort((a, b) => b.w - a.w); const op = i => [1, .62, .38, .24, .15][Math.min(i, 4)], us = L.find(x => x.n === 'États-Unis');
  return `<div class="card"><h2>Où va ton argent</h2>${seg([['region', 'Par région'], ['type', 'Par type']], 'rep', REP, 'Répartition')}
    <div class="tr-b">${L.map((x, i) => `<i style="width:${x.w.toFixed(2)}%;opacity:${op(i)}"></i>`).join('')}</div>
    <div class="tr-bl">${L.map((x, i) => `<div><b class="grand">${fmt(x.w)} %</b><span><i style="opacity:${op(i)}"></i>${esc(x.n)}</span>${x.c > 0 ? `<small>cible ${fmt(x.c)} %</small>` : ''}</div>`).join('')}</div>
    ${REP === 'region' ? `<p class="tq">${us && A.rows.some(r => r.l.cat === 'monde') ? 'Un fonds « monde » est déjà américain à 71 % : c’est compté ici.' : 'Selon la catégorie de chaque ligne.'}</p>` : ''}</div>`;
}
function plansHTML(){
  const P = plans(); return `<div class="card"><div class="tr-h"><h2>Versements réguliers</h2><button class="lk" type="button" data-act="plan">Ajouter</button></div>
    ${P.length ? `<div class="tr-l">${P.map(x => `<button type="button" class="tr-f" data-act="plan" data-l="${x.i}"><span>${esc(court(x.l))}, ${quandPlan(x.p)}</span><b>${eur(x.p.m, x.p.m % 1 ? 2 : 0)}</b></button>`).join('')}</div><p class="tq">${eur(P.reduce((s, x) => s + parMois(x.p), 0))} par mois. Notés tout seuls, au cours de clôture : compare tes parts de temps en temps avec ton relevé.</p>` : '<p class="tq">Programme ce qui part chaque mois ou chaque semaine : l’appli le note toute seule, à la bonne date.</p>'}</div>`;
}
function placementsHTML(){
  if (!LIGNES.length) return entete('Placements') + `<div class="wrap">${videPlacements()}</div>`;
  const S = A.sel, sel = A.rows.filter(r => dansPerim(r.l) && r.v != null), co = sel.filter(r => r.cost != null && r.cost > 0), pv = co.reduce((s, r) => s + r.v - r.cost, 0), ver = co.reduce((s, r) => s + r.cost, 0), cpt = Object.keys(COMPTES).filter(c => LIGNES.some(l => l.compte === c) && dansPerim({compte:c})), aCT = LIGNES.some(l => l.compte === 'ct') && LIGNES.some(l => l.compte !== 'ct');
  const pr = r => r.cost > 0 && r.v != null ? (r.v / r.cost - 1) * 100 : null, ech = echelle(A.rows.map(pr));
  const lig = r => { const i = LIGNES.indexOf(r.l), q = num(r.l.qte), g = r.cost > 0 && r.v != null ? r.v - r.cost : null, bl = r.l.compte === 'pee' && r.l.dispo && Date.parse(r.l.dispo) > Date.now() ? `, bloqué jusqu’au ${new Date(r.l.dispo).toLocaleDateString('fr-FR')}` : '';
    const sub = (vide(r.l) ? (n => n ? `Premier achat le ${jj(n).replace(/ \d{4}$/, '')}` : 'Pas encore d’achat')(r.l.plan && suivant(r.l.plan)) : r.manuel ? `Saisie${r.l.date ? ' le ' + new Date(r.l.date).toLocaleDateString('fr-FR') : ' à la main'}` : r.absent ? 'En attente du cours' : `${masked() ? '••' : nbP(q)} part${q >= 2 ? 's' : ''}${r.c ? ` à ${fmt(r.c.px, r.c.px < 10 ? 3 : 2)} ${r.c.cur === 'USD' ? '$' : '€'}` : ''}`) + bl;
    return rang(`data-fonds="${i}"`, esc(court(r.l)), sub, r.v == null ? '–' : e2(r.v), vide(r.l) ? (r.l.plan ? eur(r.l.plan.m, r.l.plan.m % 1 ? 2 : 0) : '') : g == null ? 'prix d’achat ?' : es(g), g == null ? 'flat' : sens(g), pr(r) ?? 0, ech); };
  const infos = A.rules.filter(r => r.lvl !== 'ok');
  return entete('Placements') + `<div class="wrap cols"><div>
    ${aCT ? seg([['tout', 'Tout'], ['ct', 'Compte-titres']], 'perim', PERIM, 'Périmètre') : ''}
    <p class="tr-res">${e2(S.total)}${co.length ? ` pour ${eur(ver, ver % 1 ? 2 : 0)} versés : <b class="${sens(pv)}">${pct(pv / ver)}</b>` : ''}<br><small>Aujourd’hui <b class="${cls(S.day)}">${pct(S.day, 2)}</b>${masked() || S.day == null ? '' : ` (${es(S.dayEur)})`}, ${marketOpen() ? 'bourse ouverte' : 'bourse fermée'}</small></p>
    ${cpt.map(c => `${cpt.length > 1 ? `<div class="tr-g"><span>${COMPTES[c]}</span><span>${e2(A.env[c] || 0)}</span></div>` : ''}${A.rows.filter(r => r.l.compte === c).map(lig).join('')}`).join('')}
    <div class="tr-2"><button class="btn" type="button" data-act="parts">Corriger mes parts</button><button class="btn" type="button" data-aller="vente">Si je vends</button><button class="btn" type="button" data-act="add">Ajouter une ligne</button><button class="btn" type="button" data-act="versements">Mes versements</button></div></div>
    <div>${A.total > 0 ? repartition() : ''}${plansHTML()}${perfHTML()}
    ${infos.length ? `<div class="card"><h2>À surveiller</h2>${infos.map(r => `<div class="rule ${r.lvl}"><span class="ic">${r.ic || (r.lvl === 'warn' ? '!' : 'i')}</span><span>${r.t}</span></div>`).join('')}</div>` : ''}</div></div>`;
}

/* ---------- Un fonds ---------- */
function fondsHTML(){
  const l = LIGNES[ARG]; if (!l) return placementsHTML(); const r = A.rows[ARG], c = r.c, s = c ? serie(c) : [], H = historique([l], PERV, null), av = s.length && PERV > 1 ? at(s, TODAY - PERV) ?? s[0][1] : null, ev = c && av ? c.px / av - 1 : null, P = PERIODES.find(x => x[0] === PERV), ops = opsDe(l).slice().sort((a, b) => b.d.localeCompare(a.d)), n = TOUTOPS ? ops.length : 6, dj = r.prev && r.v != null && !r.manuel ? r.v / r.prev - 1 : null;
  const tete = `<div class="tr-tete"><button class="ib" type="button" data-aller="placements" aria-label="Retour">${ic('<path d="M15 5l-7 7 7 7"/>')}</button><h1 class="p">${LIGNES.length > 1 ? 'Mes fonds' : esc(court(l))}</h1>${outils()}</div>${LIGNES.length > 1 ? `<div class="tr-o" role="group" aria-label="Fonds">${LIGNES.map((x, i) => `<button type="button" data-fonds="${i}" aria-pressed="${i === ARG}">${esc(court(x))}</button>`).join('')}</div>` : ''}`;
  return bandeau(H, tete, r.v == null ? null : {v:r.v, p:verseAuj(l)}) + `<div class="wrap">${vide(l) ? `<p class="tq">${l.plan ? `Premier achat prévu le ${jj(suivant(l.plan) ?? TODAY)}. Le lendemain, l’appli note toute seule les parts et le prix d’achat, au cours de clôture.` : 'Pas encore d’achat sur ce fonds.'} Tu pourras corriger avec ton avis d’opération.</p>` : r.cost == null ? '<p class="tq">Le prix d’achat de cette ligne manque : le gain ne peut pas être calculé.</p>' : H && !H.date && !r.manuel && !(REG.depart || {})[l.compte] ? '<p class="tq">Aucun versement daté : la courbe suppose que tu avais déjà toutes tes parts au départ. Programme ton versement régulier avec sa première date pour la corriger.</p>' : ''}
    <div class="tr-l">${ev != null ? fait(`Le fonds seul, ${P[2].toLowerCase()}`, pct(ev), cls(ev)) : ''}${dj != null ? fait('Aujourd’hui', `${pct(dj, 2)}${masked() ? '' : ` (${es(r.v - r.prev)})`}`, cls(dj)) : ''}
      ${r.manuel ? fait('Versé', l.investi != null ? e2(num(l.investi)) : '–') : `${fait('Tes parts', masked() ? '••' : nbP(num(l.qte)))}${l.compte === 'ct' ? fait('Prix d’achat moyen', num(l.pru) != null ? `${fmt(num(l.pru), num(l.pru) < 10 ? 3 : 2)} €` : '–') : fait('Versé', l.investi != null ? e2(num(l.investi)) : '–')}${c ? fait(`Dernier cours, ${new Date(c.at).toLocaleDateString('fr-FR', {day:'numeric', month:'short'})} à ${new Date(c.at).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'})}`, `${fmt(c.px, c.px < 10 ? 3 : 2)} ${c.cur === 'USD' ? '$' : '€'}`) : ''}`}
      ${l.plan && RYTHMES[l.plan.r] ? `<button type="button" class="tr-f" data-act="plan" data-l="${ARG}"><span>Régulier, ${quandPlan(l.plan)}</span><b>${eur(l.plan.m, l.plan.m % 1 ? 2 : 0)}</b></button>` : ''}</div>
    <div class="card"><div class="tr-h"><h2>Argent ajouté</h2><button class="lk" type="button" data-act="op" data-l="${ARG}">Ajouter</button></div>
      ${ops.length ? `<div class="tr-l">${ops.slice(0, n).map(o => `<div class="tr-op"><span>${jj(jourDe(o.d)).replace(new RegExp(' ' + YEAR + '$'), '')}</span><span>${l.type === 'manuel' ? '' : `${o.q < 0 ? '−' : ''}${nbP(Math.abs(o.q))} part${Math.abs(o.q) >= 2 ? 's' : ''}, `}${String(o.id).startsWith('p-') ? 'régulier' : o.a ? 'à la main' : 'déjà compté'}</span><b class="${o.m < 0 ? 'down' : ''}">${masked() ? '••' : `${o.m < 0 ? '−' : ''}${fmt(Math.abs(o.m), o.m % 1 ? 2 : 0)}`} €</b><button type="button" class="vdel" data-opdel="${esc(o.id)}" data-l="${ARG}" aria-label="Annuler cette opération">✕</button></div>`).join('')}</div>${ops.length > n ? `<button class="lk" type="button" data-toutops>Voir les ${ops.length} opérations</button>` : ''}` : '<p class="tq">Rien de noté pour l’instant.</p>'}</div>
    <div class="tr-2"><button class="btn" type="button" data-act="parts">Corriger mes parts</button><button class="btn" type="button" data-edit="${ARG}">Modifier la ligne</button></div></div>`;
}

/* ---------- Ajouter de l'argent ---------- */
function ouvrirAjout(i, pre = {}){ if (!LIGNES.length && !pre.reg){ lineSheet(null); return; } PRE = pre; aller('ajout', i == null ? null : i, {force:true}); }
function ajoutHTML(){
  if (!LIGNES.length && !PRE.reg && !PRE.neuf) return retour('Ajouter de l’argent', 'ensemble') + `<div class="wrap">${videPlacements()}</div>`; if (masked()) return retour('Ajouter de l’argent', 'ensemble') + verrouHTML();
  const reg = !!PRE.reg, i = LIGNES[ARG] ? ARG : Math.max(0, LIGNES.findIndex(l => reg ? !l.plan : l.type === 'cote')), N = PRE.neuf ? ligneNeuve(PRE.neuf) : null, l = N || LIGNES[i] || ligneNeuve((aSuivre()[0] || {}).isin), p = reg && l.plan, der = plans().slice(-1)[0], b = p || (der && der.p) || {r:'m', j:16}, auj = new Date().toLocaleDateString('fr-CA');
  const fonds = LIGNES.map((x, k) => `<label class="tr-rd"><input type="radio" name="ligne" value="${k}"${x === l ? ' checked' : ''}><span>${esc(court(x))}</span><small>${x.plan && RYTHMES[x.plan.r] ? `${fmt(x.plan.m, x.plan.m % 1 ? 2 : 0)} € ${RYTHMES[x.plan.r].t}` : LIGNES.some(y => y.compte !== x.compte) ? COMPTES[x.compte] : ''}</small></label>`).join('') + aSuivre().map(x => { const k = x.isin || x.code; return `<label class="tr-rd"><input type="radio" name="ligne" value="n:${esc(k)}"${l === NEUVES[k] ? ' checked' : ''}><span>${esc(court(x))}</span><small>nouveau</small></label>`; }).join('');
  const oui = (n, v, t, s) => `<label class="tr-ck"><span>${t}<small>${s}</small></span><input type="checkbox" name="${n}"${v ? ' checked' : ''}></label>`;
  return retour('Ajouter de l’argent', 'placements') + `<form class="wrap" id="opForm"${reg ? ' data-reg="1"' : ''}${PRE.q ? ' data-main="1"' : ''} autocomplete="off">
    ${seg([['', 'Une fois'], ['1', 'Régulier']], 'reg', reg ? '1' : '', 'Type de versement')}
    ${reg ? '' : radio('sens', PRE.sens || 'plus', [['plus', 'Ajout'], ['moins', 'Retrait ou vente']])}
    <label class="tr-m"><span>Montant</span><span class="z"><input name="montant" inputmode="decimal" class="grand" placeholder="0" value="${esc(PRE.m ?? (p ? String(p.m).replace('.', ',') : ''))}"><b class="grand">€</b></span></label>
    ${reg ? `<div><span class="lab">Tous les combien ?</span>${radio('r', b.r, Object.entries(RYTHMES).map(([k, x]) => [k, x.n]))}</div>
      <div class="grid2"><label class="f" data-j><span>Jour du mois</span><input name="j" inputmode="numeric" value="${b.r === 's' ? 16 : b.j}"></label><label class="f" data-js><span>Jour de la semaine</span><select name="js">${[1, 2, 3, 4, 5].map(d => `<option value="${d}"${b.r === 's' && b.j === d ? ' selected' : ''}>${JOURS_S[d]}</option>`).join('')}</select></label>
        <label class="f"><span>Premier versement</span><input name="depuis" type="date" value="${esc(PRE.depuis || '')}"></label></div>` : ''}
    <fieldset class="tr-fs"><legend class="lab">Sur quel fonds ?</legend>${fonds}<button type="button" class="tr-rd" data-act="add"><i></i><span>Un autre fonds</span><small>code ISIN</small></button></fieldset>
    ${reg ? oui('deja', true, 'Versements passés déjà dans mes parts', 'Ils sont seulement datés. Sert si le premier versement est passé.')
      : `<div class="grid2"><label class="f"><span>Date</span><input name="date" type="date" value="${esc(PRE.date || auj)}"></label><label class="f op-cote"><span>Parts</span><input name="qte" inputmode="decimal" value="${esc(PRE.q ?? '')}"></label></div>
        ${oui('deja', PRE.deja, 'Déjà compté dans mes parts', 'Pour dater un ancien versement sans rien ajouter.')}${oui('neuf', true, 'Noter aussi dans « Mes versements »', 'Décoche s’il y est déjà.')}`}
    <div class="tr-box" aria-live="polite"><b class="grand" id="opGros"></b><span id="opInfo"></span></div><p class="msg" id="opMsg" role="status"></p>
    <button class="btn main gros" type="submit" id="opGo">Enregistrer</button>${p ? `<button class="btn danger wide" type="button" data-act="plan-fin" data-l="${i}">Arrêter ce versement régulier</button>` : ''}</form>`;
}
function majAjout(t){
  const f = $('#opForm'); if (!f) return; f.montant.style.width = `calc(${Math.max(1, f.montant.value.length)}ch + 8px)`; if (!f.dataset.reg) return majOp();
  if (t && t.name === 'ligne' && (LIGNES[+t.value] || {}).plan){ ARG = +t.value; PRE = {reg:true}; rendre(true); return; }
  const x = lirePlan(f), R = RYTHMES[x.r]; f.querySelector('[data-j]').hidden = x.r === 's'; f.querySelector('[data-js]').hidden = x.r !== 's';
  const ok = x.j >= 1 && x.j <= (x.r === 'q' ? 14 : 31), nx = ok ? suivant({r:x.r, j:x.j, a:ancre(x.j, x.d1), f:iso((x.d1 != null && x.d1 >= TODAY ? x.d1 : TODAY) - 1)}) : null, m = x.m || 0, av = x.l && x.l.plan;
  const dj = f.deja.closest('.tr-ck'); if (dj){ const h = x.l && vide(x.l); dj.hidden = h; if (h) f.deja.checked = false; else if (dj.dataset.h) f.deja.checked = true; dj.dataset.h = h ? '1' : ''; }
  $('#opGros').textContent = m > 0 ? `${fmt(m * R.an, m * R.an % 1 ? 2 : 0)} € par an` : 'Quel montant ?';
  $('#opInfo').textContent = `${nx ? `Prochain : ${jj(nx)}. ` : ''}${x.l && vide(x.l) ? 'Tu n’as pas à saisir de prix d’achat : l’appli le note le lendemain de chaque achat, au cours de clôture.' : 'Noté tout seul le lendemain, au cours de clôture.'}${av && av.m !== m && m > 0 ? ` Remplace les ${fmt(av.m, av.m % 1 ? 2 : 0)} € ${RYTHMES[av.r] ? RYTHMES[av.r].t : ''}.` : ''}`;
  $('#opGo').textContent = m > 0 ? `Programmer ${fmt(m, m % 1 ? 2 : 0)} € ${R.t}` : 'Programmer';
}
const verrouHTML = () => '<div class="wrap"><div class="card"><h2>Montants verrouillés</h2><p class="tq">Entre ton code pour voir et modifier tes placements.</p><button class="btn main" type="button" data-act="unlock">Déverrouiller</button></div></div>';

/* ---------- Corriger mes parts ---------- */
const nbS = v => v == null ? '' : String(v).replace('.', ',');
function partsHTML(){
  if (masked()) return retour('Corriger mes parts', 'placements') + verrouHTML();
  const ch = (n, t, v) => `<label class="f"><span>${t}</span><input name="${n}" inputmode="decimal" value="${esc(nbS(num(v)))}"></label>`;
  return retour('Corriger mes parts', 'placements') + `<form class="wrap" id="partsForm" autocomplete="off"><p class="tr-res">Recopie les chiffres de Trade Republic, de ta banque ou de ton assurance. Les gains se recalculent tout de suite.</p>
    ${LIGNES.map((l, i) => `<div class="tr-p" data-i="${i}"><b class="s">${esc(court(l))}</b><b class="grand" data-v></b><div class="grid2">${l.type === 'manuel' ? ch('a' + i, 'Valeur, en €', l.valeur) + ch('b' + i, 'Versé, en €', l.investi) : ch('a' + i, 'Parts', l.qte) + (l.compte === 'ct' ? ch('b' + i, 'Prix d’achat moyen, en €', l.pru) : ch('b' + i, 'Versé, en €', l.investi))}</div><small data-e></small><span data-g></span></div>`).join('')}
    <div class="tr-tot"><span>Total</span><b class="grand" id="ptTot"></b></div><p class="tq">Tu as remis de l’argent ? Passe plutôt par le bouton +, sinon cet ajout passerait pour un gain.</p>
    <button class="btn main gros" type="submit">Enregistrer les corrections</button></form>`;
}
function ligneCorrigee(l, f, i){ const c = {...l}, a = num(f['a' + i].value), b = num(f['b' + i].value); if (l.type === 'manuel'){ c.valeur = a; c.investi = b; } else { c.qte = a; if (l.compte === 'ct') c.pru = b; else c.investi = b; } return c; }
function majParts(){
  const f = $('#partsForm'); if (!f) return; let tot = 0;
  f.querySelectorAll('.tr-p').forEach(z => { const i = +z.dataset.i, l = LIGNES[i], c = ligneCorrigee(l, f, i), v = valeur(c).v, co = cout(c), g = v != null && co > 0 ? v - co : null, d = l.type === 'manuel' ? (num(c.valeur) || 0) - (num(l.valeur) || 0) : (num(c.qte) || 0) - (num(l.qte) || 0); tot += v || 0;
    z.querySelector('[data-v]').textContent = v == null ? '–' : e2(v); const e = z.querySelector('[data-g]'); e.textContent = g == null ? '' : es(g); e.className = sens(g || 0);
    z.querySelector('[data-e]').textContent = Math.abs(d) < 1e-6 ? (num(cout(l)) !== num(co) && Math.abs((cout(l) || 0) - (co || 0)) > .005 ? 'Prix d’achat corrigé' : 'Rien de changé') : l.type === 'manuel' ? `${es(d)}, correction` : `${d > 0 ? '+' : '−'}${nbP(Math.abs(d))} part, correction`; });
  $('#ptTot').textContent = e2(tot);
}
function saveParts(f){
  if (bloque()){ askUnlock(); return; } let n = 0;
  avecDepart(() => { LIGNES.forEach((l, i) => { const c = ligneCorrigee(l, f, i), k = l.type === 'manuel' ? 'valeur' : 'qte'; if (num(c[k]) == null) return; ['valeur', 'qte', 'pru', 'investi'].forEach(x => { if ((num(c[x]) ?? null) !== (num(l[x]) ?? null)){ if (num(c[x]) == null) delete l[x]; else l[x] = num(c[x]); n++; if (x === 'valeur') l.date = new Date().toLocaleDateString('fr-CA'); } }); });
  }); if (n) saveL(); toastMsg(n ? 'Corrections enregistrées' : 'Rien à corriger'); aller('placements');
}

/* ---------- Robots ---------- */
function robotsHTML(){
  if (!Robots.relie) return entete('Robots') + `<div class="wrap">${Robots.lierHTML()}</div>`;
  const D = Robots.d, a = D.direct || {}, r1 = a.r1, r2 = a.r2, n = Robots.DEPART, w1 = Robots.attente1(), w2 = Robots.attente2(), oui = w2 && w2.filter(x => x[1]).length, V = (D.ops || []).filter(x => x.s === 'v' && !x.essai && x.b === 1).length, J = D.jours || [];
  const pr = v => v == null ? 0 : (v / n - 1) * 100, v1 = Robots.val(1).v, v2 = Robots.val(2).v, ech = echelle([pr(v1), pr(v2)]), R = (nom, sub, v, plus) => rang('', nom, sub, v == null ? '–' : Robots.eur(v), v == null ? '' : Robots.se(v - n), sens((v ?? n) - n), pr(v), ech, plus);
  const t1 = w1 ? `${w1.pos.length ? `Détient ${w1.pos.map(p => esc(Robots.NOMS[p] || p)).join(' et ')}. ` : ''}${w1.nom ? w1.signal ? `Signal d’achat sur ${esc(w1.nom)}.` : w1.manque > 0 ? `Le plus proche d’un achat : ${esc(w1.nom)}, s’il monte encore de ${fmt(w1.manque, 1)} %.` : `${esc(w1.nom)} est au-dessus de son seuil, à confirmer.` : ''}` : r1 && r1.mo ? esc(r1.mo) : '';
  const t2 = w2 ? `${oui ? `${oui} oui sur 4.` : 'Aucun oui sur 4.'} Il lui en faut 2 pour acheter.` : '';
  const T = D.tem && D.tem.mois, L = T ? [['Joueur parfait', T.r1 && T.r1.p], ['Robot 1', T.r1 && T.r1.g], ['Robot 2', T.r2 && T.r2.g], ['Bitcoin gardé', T.r2 && T.r2.btc]].filter(x => x[1] != null).sort((x, y) => y[1] - x[1]) : [];
  /* v226 : robot3 joue 10 € virtuels depuis peu : hors du duel, dernière ligne, en %. Sa barre est ramenée à 50 € pour garder l'échelle des autres */
  const r3 = L.length && a.r3 && a.r3.dep > 0 ? a.r3 : null, p3 = r3 && (Robots.val(3).v / r3.dep - 1) * 100;
  if (r3) L.push(['Robot 3', p3 * n / 100, Robots.sp(p3), `${Robots.nb(r3.dep, 0)} € fictifs, depuis le ${esc(Robots.jm(new Date(r3.t0 * 1000)))}${{fini:' · arrêté, caisse épuisée', pause:' · arrêté', muet:' · sans nouvelles depuis plus de 2 h'}[r3.st] || ''}`]);
  const hi = Math.max(0, ...L.map(x => x[1])), lo = Math.min(0, ...L.map(x => x[1])), et = hi - lo || 1, z = -lo / et * 100;
  const duel = Robots.duelHTML(), suite = duel.slice(duel.indexOf('</section>') + 10);
  return entete('Robots') + `<div class="wrap cols"><div>${alerteRobots()}<p class="tr-res">${mene()}. Chacun est parti avec ${n} €.</p>
    ${Robots.cryptosHTML()}${Robots.mainHTML()}${R('Robot 1', Robots.usdc() ? 'Cassures sur 5 cryptos, en USDC' : 'Cassures sur 10 cryptos', v1, t1)}${R('Robot 2', 'Tendance lente du Bitcoin', v2, t2)}
    <p class="tq">${V < 30 ? `Trop tôt pour conclure : ${V} vente${V > 1 ? 's' : ''} de robot 1, il en faut au moins 30.` : `${V} ventes de robot 1 : on peut commencer à comparer.`}</p>
    ${L.length ? `<div class="card"><h2>Sur 30 jours, face au joueur parfait</h2>${L.map(([nom, v, txt, sous]) => `<div class="tr-d"><span>${nom}${sous ? `<small>${sous}</small>` : ''}</span><b class="${sens(v)}">${txt || Robots.se(v)}</b><span class="tr-z" style="--z:${z.toFixed(2)}%"><i class="${v >= 0 ? 'g' : 'p'}" style="left:${(v >= 0 ? z : z - Math.abs(v) / et * 100).toFixed(2)}%;width:${(Math.abs(v) / et * 100).toFixed(2)}%"></i></span></div>`).join('')}
      <p class="tq">${r3 ? 'Robots 1 et 2 : ce que leurs' : 'Ce que leurs'} règles auraient fait sur les 30 derniers jours. Le joueur parfait connaît l’avenir.${r3 ? ' Robot 3 : son vrai parcours, en argent virtuel.' : ''}</p><button class="lk" type="button" data-aller="temoin">Voir pourquoi</button>${r3 ? '<button class="lk" type="button" data-aller="eleve">Suivre robot 3 en direct</button>' : ''}</div>` : ''}${Robots.verifHTML()}${suite}</div>
    <div><div class="card"><h2>Journal</h2>${seg([['tout', 'Tout'], ['ordres', 'Ordres'], ['dec', 'Décisions'], ['ia', 'IA']], 'jrn', JRN, 'Filtrer le journal')}</div>${JRN === 'ordres' ? Robots.opsHTML() : JRN === 'dec' ? Robots.decHTML() : JRN === 'ia' ? Robots.iaHTML() : journalHTML()}
    <p class="pied">Lecture seule : cette page ne peut rien acheter ni vendre. <button type="button" data-oublier>Retirer le code</button></p></div></div>`;
}
function journalHTML(){
  const D = Robots.d, q = t => { const d = new Date(t * 1000), j = d.toLocaleDateString('fr-CA'); return j === new Date().toLocaleDateString('fr-CA') ? 'Auj. ' + d.getHours() + ' h' : Robots.jm(d); }, m = s => s ? s[0].toUpperCase() + s.slice(1) : '';
  const l = [...(D.ops || []).map(x => ({t:x.t, a:`Robot ${x.b} ${x.s === 'a' ? 'achète' : 'vend'} ${x.p}${x.essai ? ' (essai)' : ''}`, b:`${x.s === 'v' ? Robots.se(x.g || 0) : Robots.eur(x.e || 0)}. ${m(x.txt)}.`})), ...(D.notables || []).filter(x => !['achat', 'vente', 'sortie', 'secours'].includes(x.k)).map(x => ({t:x.t, a:`Robot ${x.b || 1}, ${x.p}`, b:m(x.txt) + '.'})), ...(D.ia || []).map(x => ({t:x.t, a:'Avis de Claude', b:m(x.avis) + '.'}))].sort((x, y) => y.t - x.t).slice(0, 8);
  return l.length ? `<div class="tr-l">${l.map(x => `<div class="tr-i"><b>${esc(q(x.t))}</b><span>${esc(x.a)}<small>${esc(x.b)}</small></span></div>`).join('')}</div>` : '<p class="tq">Rien pour l’instant. Les achats, les ventes et les avis arriveront ici.</p>';
}

/* ---------- Cours ---------- */
const JP = {j:1, s:7, m:30, x:182, a:365}, DIT = {j:'aujourd’hui', s:'sur 7 jours', m:'sur un mois', x:'sur six mois', a:'sur un an'};
const allege = (l, n = 26) => l.length <= n ? l : Array.from({length:n}, (_, i) => l[Math.round(i * (l.length - 1) / (n - 1))]);
function evo(c, p){ const s = serie(c), d = c.t ? s[s.length - 1][0] : 0, b = s.filter(x => x[0] >= d - Math.max(9, JP[p])).map(x => x[1]), av = p === 'j' ? c.prev : at(s, d - JP[p]) ?? (s[0] || [])[1]; return {v:av > 0 ? (c.px / av - 1) * 100 : null, l:p === 'j' && c.j && c.j.c.length > 4 ? c.j.c : b}; }
function coursHTML(){
  const p = Robots.per, L = [], vus = new Set();
  const cote = (x, g) => { const c = M && M.cours && (M.cours[x.id || x.isin || x.code] || quoteOf(x.isin || x.code)); if (vus.has(x.isin || x.code) || c && vus.has(c.s)) return; vus.add(x.isin || x.code); if (c) vus.add(c.s); const i = LIGNES.findIndex(l => l.code && c && quoteOf(l.code) === c), e = c && evo(c, p); L.push({g, n:x.c || (i >= 0 ? court(LIGNES[i]) : court({nom:x.nom}).replace(/^(iShares|Amundi|Xtrackers)\s+/, '')), c, e:e ? e.v : null, l:e ? e.l : [], pr:c ? `${g === 'fonds' ? 'Fonds, ' : ''}${fmt(c.px, x.change ? 4 : c.px < 10 ? 3 : c.px < 1000 ? 2 : 0)}${/^\^/.test(x.code) || x.change ? '' : c.cur === 'USD' ? ' $' : ' €'}${i >= 0 ? ', tu en as' : ''}` : g === 'fonds' ? 'Fonds, cours pas encore reçu' : 'cours pas encore reçu', attr:i >= 0 ? `data-fonds="${i}"` : `data-idx="${esc(x.isin || x.code)}"`, k:x.isin || x.code, x}); };
  SUIVI.forEach(x => cote(x, 'fonds')); INDICES.filter(x => !/^(BTC|ETH)-/.test(x.code)).forEach(x => cote(x, 'reste'));
  Robots.cryptos().forEach(s => { const o = Robots.mesures(s); L.push({g:'crypto', s, o, n:Robots.NOMS[s] || s, e:o.k ? o.ev.v : null, l:o.ev.l, pr:o.k ? Robots.prix(o.k.last) : Robots.erreur ? 'cours non reçu' : 'lecture…', attr:`data-crypto="${esc(s)}"`, k:s}); });
  const G = GRP === 'reperes' ? [] : L.filter(x => GRP === 'tous' || x.g === GRP), tri = GRP === 'crypto' ? Robots.tri : 'var', cle = {vol:x => x.o && x.o.vol, var:x => x.e, manque:x => !x.o || x.o.manque == null || !Robots.suivie(x.s) ? null : -x.o.manque}[tri] || (x => x.e); G.sort((a, b) => (cle(b) ?? -1e18) - (cle(a) ?? -1e18));
  const con = G.filter(x => x.e != null), h = con.filter(x => x.e > .05).length, us = Robots.relie && Robots.usdc() && ['tous', 'crypto'].includes(GRP), w2 = Robots.relie && ['tous', 'crypto'].includes(GRP) ? Robots.attente2() : null;
  const lig = x => { const ouv = x.s ? Robots.ouv === x.s : IDX === x.k, k = x.e == null ? 'flat' : x.e > .05 ? 'up' : x.e < -.05 ? 'down' : 'flat', s = x.s && GRP === 'crypto' && x.o.k ? (tri === 'manque' && !Robots.suivie(x.s) ? 'pas suivie par robot 1' : tri === 'manque' && x.o.manque != null ? (x.o.signal ? 'signal d’achat' : x.o.manque > 0 ? `il manque ${Robots.sp(x.o.manque)}` : 'au-dessus, à confirmer') : `${Robots.gros(x.o.vol)} échangés`) : '';
    return `<div class="tr-c"><button type="button" ${x.attr}${/^data-fonds/.test(x.attr) ? '' : ` aria-expanded="${ouv}"`}><span class="x"><b class="s">${esc(x.n)}${x.s && us && Robots.suivie(x.s) ? '<i class="tr-us" role="img" aria-label=", suivie par robot 1">$</i>' : ''}</b><small>${x.pr}${s ? `<br>${s}` : ''}${x.o && x.o.ev.depuis ? `<br>coté depuis le ${Robots.dateC(x.o.ev.depuis, 'a')}` : ''}</small></span><span class="${k} m">${Robots.petite(allege(x.l))}</span><b class="grand ${k}">${x.e == null ? (x.s && Robots.an ? '…' : '–') : Robots.sp(x.e)}</b></button>${!ouv ? '' : x.s ? Robots.detailCours(x.s, x.o) : detailIndice(x)}</div>`; };
  return entete('Cours') + `<div class="wrap">${GRP === 'reperes' ? '' : `<p class="tr-res">${con.length ? `${h} en hausse, ${con.length - h} en baisse ou stable${con.length - h > 1 ? 's' : ''} ${DIT[p]}.` : 'Lecture des cours…'}</p>${seg([['j', 'Jour'], ['s', '7 j'], ['m', '1 mois'], ['x', '6 mois'], ['a', '1 an']], 'perc', p, 'Période')}`}
    <div class="tr-o clair" role="group" aria-label="Quoi afficher">${[['tous', 'Tout'], ['fonds', 'Fonds'], ['crypto', 'Crypto'], ['reste', 'Indices et or'], ['reperes', 'Repères']].map(([k, t]) => `<button type="button" data-grp="${k}" aria-pressed="${k === GRP}">${t}</button>`).join('')}</div>
    ${GRP === 'crypto' ? seg([['vol', 'Volume'], ['var', 'Hausse'], ['manque', 'Proche d’un achat']], 'tri', tri, 'Trier par') : ''}${Robots.erreur && ['tous', 'crypto'].includes(GRP) ? `<p class="tq" role="status">${esc(Robots.erreur)}</p>` : ''}
    ${GRP === 'reperes' ? reperesHTML() : `${us ? '<p class="tq tr-usl"><i class="tr-us" aria-hidden="true">$</i> suivie par robot 1, qui l’achète en USDC. Prix affichés en euros.</p>' : ''}<div>${G.map(lig).join('')}</div>`}
    ${w2 ? `<div class="card"><h2>Bitcoin, vu par robot 2</h2><div class="tr-v">${w2.map(([n, o]) => `<div class="${o ? 'o' : ''}"><b>${o ? 'Oui' : 'Non'}</b><span>${n} jours</span></div>`).join('')}</div><p class="tq">Oui, si le cours dépasse celui d’il y a 28, 56, 112 ou 224 jours. Il faut 2 oui pour acheter.</p></div>` : ''}
    ${GRP === 'reperes' ? '' : '<a class="lk" href="reglages.html?retour=invest#marches">Choisir les marchés et fonds suivis</a>'}<p class="pied">Bourse : cours différés d’environ 15 à 30 min. Cryptos : Bitvavo.</p></div>`;
}
function detailIndice(x){
  const c = x.c, isin = x.x.isin ? `<div class="tr-l">${fait('Code ISIN', esc(x.x.isin))}</div><button class="btn" type="button" data-nouveau="${esc(x.x.isin)}">J’en ai, l’ajouter à mes placements</button>` : ''; if (!c) return `<div class="det"><p class="tq">Le cours arrive au prochain passage de la tâche « Marchés », quelques minutes après le dépôt.</p>${isin}</div>`;
  const p = Robots.per, s = serie(c), d = s.length ? s[s.length - 1][0] : 0, l = s.filter(y => y[0] >= d - Math.max(7, JP[p])), dec = c.px < 10 ? 3 : c.px < 1000 ? 2 : 0, a = Math.min(...l.map(y => y[1])), b = Math.max(...l.map(y => y[1])), e = b - a || 1, y0 = c.y0 ? (c.px / c.y0 - 1) * 100 : null;
  return `<div class="det">${l.length > 2 ? `<svg class="tr-g1 ${x.e > 0 ? 'up' : 'down'}" viewBox="0 0 1000 120" preserveAspectRatio="none" role="img" aria-label="${esc(x.n)}, ${DIT[p]}"><polyline points="${l.map(y => `${((y[0] - l[0][0]) / (d - l[0][0] || 1) * 1000).toFixed(1)},${(112 - (y[1] - a) / e * 104).toFixed(1)}`).join(' ')}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><div class="tr-ax"><span>${jj(l[0][0])}</span><span>${jj(d)}</span></div>` : ''}
    <div class="tr-l">${fait('Depuis le 1er janvier', y0 == null ? '–' : Robots.sp(y0), sens(y0 || 0))}${fait('Plus haut sur un an', fmt(c.hi, dec))}${fait('Plus bas sur un an', fmt(c.lo, dec))}</div>${isin}</div>`;
}
const reperesHTML = () => { const h = marchesHTML(); return h.slice(h.indexOf('<span class="k"')); };

/* ---------- menu ---------- */
function menuSheet(){
  const b = (a, t, s) => `<button type="button" class="tr-f" ${a}><span>${t}<small>${s}</small></span></button>`, h = (u, t, s) => `<a class="tr-f" href="${u}"><span>${t}<small>${s}</small></span></a>`;
  openSheet(`<h2 id="sheetTitle">Réglages</h2><div class="tr-l">${b('data-act="settings"', 'Mes placements', 'code de verrouillage, cible, impôts')}${h('apparence.html?retour=trading', 'Apparence', 'couleurs du versé, du gagné et du perdu, palettes, polices')}${h('etat.html', 'Synchronisation', 'retrouver tes placements sur un autre appareil')}${b('data-act="transfer"', 'Transférer', 'copier tes lignes avec un code')}${h('reglages.html?retour=invest#marches', 'Marchés et fonds suivis', 'ce qui apparaît dans Cours')}${Robots.relie ? '' : b('data-aller="robots"', 'Relier mes robots', 'coller le code de suivi du serveur')}</div>
    <p class="msg" id="stamp"></p><button class="btn" type="button" data-act="close">Fermer</button>`); stamp();
}
function stamp(){
  const e = $('#stamp'); if (!e) return; const sy = window.Synchro && Synchro.actif() ? Synchro.etat() : null;
  e.textContent = [M && M.updated ? `Cours de ${new Date(M.updated).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'})}` : 'Cours pas encore reçus', autoOn('marches') ? '' : 'actualisation automatique coupée', sy ? (sy.err ? 'synchronisation en échec' : sy.at ? 'synchronisé' : '') : 'synchronisation non activée'].filter(Boolean).join(', ') + '.';
}

/* ---------- affichage et navigation ---------- */
const FAIRE = {ensemble:ensembleHTML, placements:placementsHTML, fonds:fondsHTML, ajout:ajoutHTML, parts:partsHTML, vente:() => retour('Si je vends', 'placements') + `<div class="wrap">${venteHTML()}</div>`, robots:robotsHTML, eleve:() => retour('Robot 3', 'robots') + `<div class="wrap cols">${Robots.eleveHTML()}</div>`, temoin:() => retour('Le joueur parfait', 'robots') + `<div class="wrap">${Robots.temHTML()}</div>`, cours:coursHTML, impots:() => Impots.html()};
const saisieEnCours = () => ['ajout', 'parts'].includes(VUE) && !!$('#out form');
function tourne(n){ TOURNE = Math.max(0, TOURNE + n); const b = $('#refreshBtn'); if (b) b.classList.toggle('spin', TOURNE > 0); }
/* v229 : met la page à jour sur place : textes et attributs changés seulement. Garde le focus, les détails ouverts et le défilement quand les montants bougent toutes les 3 secondes */
function ajuster(a, b){
  const A1 = [...a.childNodes], B1 = [...b.childNodes]; if (A1.length !== B1.length) return a.replaceChildren(...B1);
  A1.forEach((x, i) => { const y = B1[i]; if (x.nodeName !== y.nodeName) return x.replaceWith(y); if (x.nodeType !== 1){ if (x.data !== y.data) x.data = y.data; return; }
    for (const t of [...x.attributes]) if (t.name !== 'open' && !y.hasAttribute(t.name)) x.removeAttribute(t.name);
    for (const t of y.attributes) if (x.getAttribute(t.name) !== t.value) x.setAttribute(t.name, t.value); ajuster(x, y); });
}
function rendre(force){
  A = analyse(); const w = A.rules.filter(r => r.lvl === 'warn'); LS.set('invest:resume', {alerte:w.length ? w[0].court : '', n:w.length}); stamp();
  if (!force && saisieEnCours() && !masked()) return;                                                       // une saisie en cours n'est jamais effacée par l'arrivée des cours
  if (VUE === 'fonds' && !LIGNES[ARG]){ VUE = 'placements'; ARG = null; }
  const y = scrollY; CH = null; const o = document.querySelector('.tr-o'), x = o ? o.scrollLeft : 0; const html = FAIRE[VUE]().replace(/ ([:;!?»%€])(?=[\s<.,)]|$)/g, '\u00a0$1').replace(/« /g, '«\u00a0'); if (force === 'vif'){ const t = document.createElement('template'); t.innerHTML = html; ajuster($('#out'), t.content); } else $('#out').innerHTML = html;
  const act = PARENT[VUE] || VUE; $('#trNav').innerHTML = nav(act); document.body.dataset.vue = VUE; document.title = VUE === 'ensemble' ? 'Trading' : `${ONGLETS[act][0]}, Trading`;
  if (CH) poserPoint(null); if (VUE === 'ajout') majAjout(); if (VUE === 'parts') majParts(); const n = document.querySelector('.tr-o'); if (n){ n.scrollLeft = x; const s = n.querySelector('[aria-pressed="true"]'); if (s && (s.offsetLeft < n.scrollLeft || s.offsetLeft + s.offsetWidth > n.scrollLeft + n.clientWidth)) n.scrollLeft = s.offsetLeft - 24; }
  scrollTo(0, force === true ? 0 : y);
}
function render(){ rendre(); }
function nav(act){
  const a = k => `<button type="button" data-aller="${k}"${k === act ? ' aria-current="page"' : ''}>${ic(ONGLETS[k][1])}${ONGLETS[k][0]}</button>`, rob = Robots.relie || APP || act === 'robots';
  return `${a('ensemble')}${a('placements')}<button type="button" class="plus" data-act="op" aria-label="Ajouter de l’argent">${ic('<path d="M12 5v14M5 12h14"/>')}</button>${rob ? a('robots') : ''}${a('cours')}`;
}
const adresse = () => '#' + VUE + (ARG == null ? '' : '-' + ARG);
function aller(v, arg = null, o = {}){
  const meme = v === VUE && arg === ARG && !o.force, avant = VUE; if (v !== 'ajout') PRE = {}; VUE = v; ARG = arg; TOUTOPS = false; closeSheet();
  if (!meme){ const r = !(v in ONGLETS) && avant !== v && !(avant in PARENT && v in PARENT && avant !== 'fonds'); history[r ? 'pushState' : 'replaceState'](null, '', adresse()); }
  try{ if (v in ONGLETS) localStorage.setItem('trading:vue', v); }catch{} rendre(true); ouvrirVue();
}
const allerFonds = i => aller('fonds', i);
function ouvrirVue(){ if (VUE === 'impots') Robots.chargerImpots(true); if (['cours', 'robots'].includes(VUE)){ if (Date.now() - Robots.t > 30e3) Robots.chargerCours(); if (VUE === 'cours' && Robots.AN()) Robots.chargerAn(); } }
function lireAdresse(){ const m = location.hash.match(/^#([a-z]+)(?:-(\d+))?$/), v = m && FAIRE[m[1]] ? m[1] : null; if (!v) return false; VUE = v; ARG = m[2] == null ? null : +m[2]; return true; }
addEventListener('popstate', () => { closeSheet(); PRE = {}; if (!lireAdresse()){ VUE = 'ensemble'; ARG = null; } rendre(true); ouvrirVue(); });
document.addEventListener('click', e => {
  const t = e.target.closest('[data-aller],[data-fonds],[data-perv],[data-rep],[data-jrn],[data-grp],[data-idx],[data-reg],[data-menu],[data-toutops],[data-nouveau],#refreshBtn,#eyeBtn'); if (!t) return; const d = t.dataset;
  if (d.aller) return aller(d.aller); if (d.fonds != null) return VUE === 'fonds' ? (ARG = +d.fonds, TOUTOPS = false, history.replaceState(null, '', adresse()), rendre()) : aller('fonds', +d.fonds);
  if (d.perv){ PERV = +d.perv; LS.set('trading:per', PERV); return rendre(); } if (d.rep){ REP = d.rep; LS.set('trading:repart', REP); return rendre(); }
  if (d.jrn){ JRN = d.jrn; LS.set('trading:journal', JRN); return rendre(); } if (d.grp){ GRP = d.grp; LS.set('trading:groupe', GRP); IDX = ''; Robots.ouv = ''; return rendre(); }
  if (d.idx){ IDX = IDX === d.idx ? '' : d.idx; return rendre(); } if (d.reg != null && t.matches('button')){ const f = $('#opForm'), lv = f ? f.ligne.value : '', n = lv.startsWith('n:'), i = n ? null : f ? +lv : ARG; PRE = {reg:!!d.reg, m:f && f.montant.value || undefined, ...(n ? {neuf:lv.slice(2)} : {})}; ARG = i; return rendre(true); }
  if ('menu' in d) return menuSheet(); if ('toutops' in d){ TOUTOPS = true; return rendre(); }
  if (d.nouveau) return siOuvert(() => { lineSheet(null); const f = $('#lineForm'), x = SUIVI.find(y => y.isin === d.nouveau); f.code.value = d.nouveau; if (x){ f.nom.value = x.nom; f.cat.value = /gold|\bor\b/i.test(x.nom) ? 'or' : /europe|stoxx/i.test(x.nom) ? 'europe' : 'monde'; } });
  if (t.id === 'refreshBtn'){ loadPlacements(); if (Robots.relie) Robots.load(); if (['cours', 'robots'].includes(VUE)) Robots.chargerCours(); return; }
  if (t.id === 'eyeBtn'){ if (ouvert()){ setOuvert(false); rendre(); toastMsg('Verrouillé'); } else askUnlock(); }
});

/* ---------- démarrage ---------- */
if (!lireAdresse()){ const v = APP ? (() => { try{ return localStorage.getItem('trading:vue'); }catch{ return null; } })() : null; if (v in ONGLETS) VUE = v; }
couleurs(); rendre(true); loadPlacements(); if (Robots.relie) Robots.load(); ouvrirVue();
/* ouvert depuis Réglages : ?ouvrir=reglages → réglages des placements (le code est demandé s'ils sont verrouillés) */
if (new URLSearchParams(location.search).get('ouvrir') === 'reglages'){ try{ history.replaceState(null, '', location.pathname + location.hash); }catch{} setTimeout(() => { try{ siOuvert(settingsSheet); }catch{} }, 200); }
syncMaintenant();                                                                                          // session de synchronisation déjà ouverte (code donné ailleurs dans l'appli)
