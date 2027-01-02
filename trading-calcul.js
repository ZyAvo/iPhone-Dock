// mon-ecran-version: 604a4330
/* Trading (v236) : les calculs communs à la page Trading et au widget de KiosK, pour que les deux disent toujours la même chose.
   Aucun affichage, aucune lecture réseau : on donne les données, on reçoit des nombres et des phrases.
   - TradingCalcul.placements(() => marchés) : cours, devises et valeur d'une ligne ;
   - TradingCalcul.jour(lignes, P) : total et variation du jour ;
   - TradingCalcul.robots(D, o) : statut, argent misé et valeur de chaque robot. D = « robots:donnees » ; o.prix(crypto) = prix en direct ou null. */
const TradingCalcul = (() => {
const DAY = 864e5;
const num = v => { if (v == null || v === '') return null; const n = parseFloat(String(v).replace(/\s|\u00a0|€/g, '').replace(',', '.')); return isFinite(n) ? n : null; };
const jourDe = d => Math.floor(Date.parse(d) / DAY);
const opsDe = l => Array.isArray(l.ops) ? l.ops.filter(o => isFinite(jourDe(o.d)) && isFinite(o.m)) : [];
const serie = c => c && c.t ? c.t.map((d, i) => [c.t0 + d, c.c[i]]) : [];
function at(s, d){ let lo = 0, hi = s.length - 1, r = null; while (lo <= hi){ const m = (lo + hi) >> 1; if (s[m][0] <= d){ r = s[m][1]; lo = m + 1; } else hi = m - 1; } return r; }

/* ---------- placements ---------- */
function placements(marches){
  const quoteOf = code => {
    const M = marches(); if (!M || !M.cours || !code) return null;
    const k = String(code).trim().toUpperCase();
    return M.cours[code] || Object.values(M.cours).find(c => (c.s || '').toUpperCase() === k || (c.isin || '').toUpperCase() === k) || null;
  };
  const FX = () => { const e = quoteOf('EURUSD=X'); return e ? {px:e.px, s:serie(e)} : null; };
  function fxOf(cur, d){                                   // facteur pour passer de la devise de cotation à l'euro
    if (!cur || cur === 'EUR') return 1;
    if (cur === 'USD'){ const f = FX(); if (!f) return null; const r = d == null ? f.px : (at(f.s, d) ?? f.px); return r ? 1 / r : null; }
    return null;
  }
  function valeur(l){
    if (l.type === 'manuel') return {v:num(l.valeur), prev:num(l.valeur), manuel:true};          // un versement noté aujourd'hui ne compte pas comme une hausse
    const c = quoteOf(l.code), q = num(l.qte);
    if (!c || q == null) return {v:num(l.valeur), prev:num(l.valeur), absent:true};
    const f = fxOf(c.cur);
    if (f == null) return {v:null, prev:null, devise:c.cur, c};
    const jc = c.at ? Math.floor(c.at / DAY) : c.t && c.t.length ? c.t0 + c.t[c.t.length - 1] : Math.floor(Date.now() / DAY);   // jour de la dernière séance (le petit fichier du widget ne donne pas l'heure)
    const auj = opsDe(l).filter(o => jourDe(o.d) >= jc), qa = auj.reduce((s, o) => s + (o.q || 0), 0), ma = auj.reduce((s, o) => s + o.m, 0);
    return {v:q * c.px * f, prev:(q - qa) * (c.prev ?? c.px) * f + ma, c, f};
  }
  return {quoteOf, FX, fxOf, valeur};
}
/* total, variation depuis la veille, et courbe de la séance (toutes les 5 min) ; ancien : la dernière séance n'est pas celle d'aujourd'hui */
function jour(lignes, P){
  const L = lignes.map(l => ({l, q:num(l.qte), ...P.valeur(l)})).filter(x => x.v != null), total = L.reduce((s, x) => s + x.v, 0), prev = L.reduce((s, x) => s + (x.prev ?? x.v), 0);
  const J = L.filter(x => x.c && x.c.j && x.c.j.c && x.c.j.c.length > 1), jd = J.length ? Math.max(...J.map(x => x.c.j.d)) : null, S = J.filter(x => x.c.j.d === jd), SE = L.filter(x => x.c && x.c.t && x.c.t.length).map(x => x.c.t0 + x.c.t[x.c.t.length - 1]), seance = SE.length || jd != null ? Math.max(jd ?? 0, ...SE) : null;
  const H = [...new Set(S.flatMap(x => x.c.j.t.map(m => x.c.j.t0 + m * 60)))].sort((a, b) => a - b), px = (x, t) => { const j = x.c.j; let r = x.c.prev ?? x.c.px; for (let i = 0; i < j.t.length && j.t0 + j.t[i] * 60 <= t; i++) r = j.c[i]; return r; };
  return {total, prev, e:total - prev, pc:prev > 0 ? total / prev - 1 : null, courbe:H.length > 1 ? [prev, ...H.map(t => total + S.reduce((s, x) => s + x.q * (px(x, t) - x.c.px) * x.f, 0))] : [], seance, ancien:seance != null && seance < Math.floor(Date.now() / DAY)};
}

/* ---------- robots ---------- */
const FRAIS = .0025, DEPART = 50, VERSE = 110;   // VERSE : argent versé sur Bitvavo, seulement tant que le serveur n'envoie pas les vrais versements (« cpt.f », v230)
const NOMS = {BTC:'Bitcoin', ETH:'Ethereum', XRP:'XRP', SOL:'Solana', ADA:'Cardano', HYPE:'Hyperliquid', DOGE:'Dogecoin', LINK:'Chainlink', AVAX:'Avalanche', XLM:'Stellar', USDC:'Dollars (USDC)'};
/* v237 : noms des robots choisis par Yoann (affichage seulement : sur le serveur, les commandes restent robot1, robot2, robotm, robot3, robot4, cassure2).
   Dans les textes, on écrit « robot 1 » : nommer() met le nom au moment d'afficher, y compris dans ce qu'écrit le serveur. « Robot\u00a01 » (espace insécable) reste tel quel. */
const ROBOTS = {1:'Cassure', 2:'Tendance', m:'Manuel', 3:'Imitation', 4:'Probabilités', 5:'Cassure2'}, nomRobot = b => ROBOTS[String(b).toLowerCase()] || 'Robot ' + b;
const nommer = t => t.replace(/\b(de |que )?[Rr]obot ([1-5mM])\b/g, (_, a, b) => { const n = nomRobot(b), v = n[0] === 'I'; return a ? (v ? a[0] === 'd' ? 'd’' : 'qu’' : a) + n : n; });
/* robot 4 (v237) : « r4 » du résumé = {m:{méthode:[valeur, ventes, gagnantes]}, e:euros, st, t0, vu, p:[[crypto, mise, prix d'achat, heure]], o:[[heure, crypto, a|v, euros, gain]]} ; frais et écart de prix : 0,35 % */
const FRAIS4 = .0035;
/* Cassure2 (v244, « robot 5 » dans le code) : « r5 » du résumé = {c et j:[valeur, ventes, gagnantes, euros au repos, arrêt] pour Cassure2 et son jumeau sans filtre, st, t0:premier achat possible, vu, mk:part du marché en hausse (%), ec:[achats écartés, terminés, leur total en euros, gagnants],
   p:[[crypto, prix d'achat, heure, 1 Cassure2 | 2 jumeau | 3 les deux]], o:[[heure, crypto, a|v, euros, gain]] de Cassure2}. Achats de 9,90 €, 0,15 % par ordre, comme moteur.py */
const FRAIS5 = .0015, MISE5 = 9.9, r5 = D => (D.direct || {}).r5 || null, pos5 = (D, qui) => ((r5(D) || {}).p || []).filter(x => x[3] & qui);
function val5(D, qui, prix){ const r = r5(D), c = r && (qui === 2 ? r.j : r.c); if (!c) return {v:null, vif:false}; const P = pos5(D, qui).map(x => [MISE5 / x[1], prix(x[0])]); return P.length && P.every(x => x[1]) ? {v:P.reduce((s, x) => s + x[0] * x[1] * (1 - FRAIS5), c[3]), vif:true} : {v:c[0], vif:false}; }
const caisse = (a, b) => (a && a.vif && a.vif[b]) || null, detient = c => c ? Object.keys(c.q || {}) : [];
/* robot 3 : sa page part dès qu'il agit, avant le résumé */
const caisse3 = (a, E) => E && E.e && (!a || E.t > a.t) ? {e:E.e.e, q:E.e.p ? {[E.e.p.s]:E.e.p.q} : {}, c:E.e.p ? E.e.p.c : 0} : null;
const serveur = (a, b) => { const r = a && a['r' + b]; return !r ? null : b === 2 ? r.now ?? r.val : r.val; };
/* frais de vente : 0,05 % pour une caisse tenue en USDC, rien sur l'USDC lui-même, 0,25 % ailleurs (comme « robot1 etat ») */
const fraisDe = (s, c) => s === 'USDC' ? 0 : c && c.q && 'USDC' in c.q ? .0005 : FRAIS;
const vendre = (c, px) => c.e + detient(c).reduce((s, k) => s + c.q[k] * px(k) * (1 - fraisDe(k, c)), 0);
const duree = s => { const m = Math.round(s / 60); if (m < 60) return Math.max(1, m) + ' min'; const h = Math.round(m / 60); return h < 48 ? h + ' h' : Math.round(h / 24) + ' jours'; };
const maj = s => s ? s[0].toUpperCase() + s.slice(1) : '', point = s => s ? maj(String(s).trim()).replace(/[.\s]*$/, '.') : '';

/* valeur d'un robot : euros en caisse + quantités × prix du moment, frais de vente retirés ; sans prix en direct, le chiffre du serveur */
function val(D, b, prix){
  if (b === 5) return val5(D, 1, prix);
  if (b === 4){ const r = (D.direct || {}).r4; if (!r) return {v:null, vif:false}; const P = r.p.map(x => [x[1] / x[2], prix(x[0])]); return P.length && P.every(x => x[1]) ? {v:P.reduce((s, x) => s + x[0] * x[1] * (1 - FRAIS4), r.e), vif:true} : {v:r.m.proba[0], vif:false}; }
  const f = b === 3 ? caisse3(D.direct, D.eleve) : null, c = f || caisse(D.direct, b), l = detient(c), v = f ? f.e + f.c : serveur(D.direct, b); if (v == null) return {v:null, vif:false};
  return l.length && l.every(prix) ? {v:vendre(c, prix), vif:true} : {v, vif:false};
}
/* v230 : le compte Bitvavo entier. « cpt » du résumé (suivi-solde) = {f: [[jour, euros versés ou retirés]…], t: heure de lecture, e: euros, q: {crypto: quantité}, x: {crypto: prix du serveur}}.
   Sans solde récent (clé de lecture pas installée, refus) : caisses des robots 1 et 2, plus ce qui a été versé au-delà de leurs 2 × 50 €. Robot 3, fictif, n'y est jamais. */
const cpt = D => (D.direct && D.direct.cpt) || {}, verse = D => cpt(D).f ? cpt(D).f.reduce((s, x) => s + x[1], 0) : VERSE;
function tenues(D, prix){
  const a = D.direct; if (!a) return null; const c = cpt(D), lu = !!c.q; if (!lu && !(a.vif && (a.vif[1] || a.vif[2]))) return null;
  const Q = {}, de = {}; let euros = lu ? c.e : Math.max(0, verse(D) - 2 * DEPART);
  for (const b of [1, 2, 'm']){ const k = caisse(a, b); if (!k){ if (!lu && b !== 'm') euros += DEPART; continue; } if (!lu) euros += k.e; for (const s of detient(k)){ (de[s] = de[s] || []).push([b, k.q[s]]); if (!lu) Q[s] = (Q[s] || 0) + k.q[s]; } }
  if (lu) Object.assign(Q, c.q);
  const pos = (a.r1 && a.r1.pos) || [], L = Object.entries(Q).map(([s, q]) => { const r = de[s] || [], hors = q - r.reduce((n, x) => n + x[1], 0), seul = Math.abs(hors) <= q * .01, aM = r.length === 1 && r[0][0] === 'm', p = (aM ? (a.rm || {}).pos || [] : pos).find(y => y.p === s), vf = prix(s), px = vf || (c.x || {})[s] || p && p.x || null, v = px ? q * px * (1 - fraisDe(s, r.length === 1 && r[0][0] !== 2 ? caisse(a, r[0][0]) : null)) : null;
    return {s, q, px, v, vif:!!vf, qui:[...r.map(x => nomRobot(x[0])), ...(hors > q * .01 ? ['hors robots'] : [])].join(' et ').replace(/^h/, 'H'), g:seul && r.length === 1 && r[0][0] !== 2 && p && p.cout > 0 && v != null ? v - p.cout : null}; }).filter(x => x.v == null || x.v >= .005);
  const total = L.reduce((n, x) => n + (x.v || 0), 0); return {L:L.sort((x, y) => (y.v || 0) - (x.v || 0)), euros, total, tout:euros + total, lu:lu ? c.t : 0, vif:L.some(x => x.vif) && L.every(x => x.vif || !x.px)};   // une crypto sans prix en euros ne bloque pas les autres
}
/* statut d'un robot : [actif | pause | arret | muet, ce qu'il faut savoir] */
const STATUTS = {actif:'Actif', pause:'En pause', arret:'Arrêté', muet:'Sans nouvelles'};
function statut(D, b, now){
  const a = D.direct || {}, r = a['r' + b] || {}, t = now / 1000, secours = ((r.pos || []).length && r.pos.every(p => p.sec)) ? ' Sa vente de secours reste posée chez Bitvavo.' : '';
  if (a.t && t - a.t > 75 * 60) return ['muet', `Rien reçu du serveur depuis ${duree(t - a.t)}.${secours}`];
  if (b === 3){ const e = (D.eleve || {}).e || {}; return r.st === 'fini' || e.f ? ['arret', 'Sa caisse est trop basse pour acheter.'] : r.st === 'pause' || e.a ? ['pause', 'Il n’achète et ne vend plus rien.'] : r.st === 'muet' ? ['muet', `Rien reçu depuis ${duree(t - r.vu)}.`] : ['actif', '']; }
  if (b === 4) return r.st === 'fini' ? ['arret', 'Il a perdu 15 € fictifs : il s’est arrêté tout seul.'] : r.st === 'pause' ? ['pause', 'Il ne décide plus rien.'] : t - r.vu > 9 * 3600 ? ['muet', `Aucun calcul depuis ${duree(t - r.vu)}.`] : ['actif', ''];
  if (b === 5) return r.st === 'fini' ? ['arret', 'Il a perdu 15 € fictifs : il s’est arrêté tout seul.'] : r.st === 'pause' ? ['pause', 'Il ne calcule plus rien, son jumeau non plus.'] : a.t - r.vu > 3600 ? ['muet', `Aucun calcul depuis ${duree(t - r.vu)}.`] : ['actif', ''];   // un passage tous les quarts d'heure
  if (r.stop) return ['arret', 'Arrêt d’urgence posé : il n’achète et ne vend plus rien.'];
  if (b === 2){ const j = r.j ? Date.parse(r.j.length === 8 ? '20' + r.j : r.j) + DAY : now; return now - j > 36 * 36e5 ? ['muet', `Sa dernière décision connue a plus de ${duree((now - j) / 1000)}.`] : ['actif', '']; }   // il ne décide qu'une fois par nuit
  if (b === 1 && !r.reel) return ['arret', 'Son mode réel est coupé : il ne passe plus d’ordre.'];
  if (r.st === 'pause') return ['pause', `Il n’achète plus, mais surveille ses ventes. ${point(r.mo)}`.trim()];
  if (r.st !== 'actif') return ['arret', point(r.mo) || 'Il ne passe plus d’ordre.'];
  return r.vu && a.t - r.vu > 900 ? ['muet', `Il ne tourne plus depuis ${duree(t - r.vu)}. Le serveur, lui, répond.${secours}`] : ['actif', ''];
}
/* ce qu'un robot a misé : une entrée par crypto (jamais l'USDC, qui est de l'argent au repos) ; cout : ce qu'il a payé, null si inconnu (robot 2) */
function mises(D, b, prix){
  if (b === 5) return pos5(D, 1).map(([s, x0, le]) => { const vf = prix(s), px = vf || (cpt(D).x || {})[s] || null, q = MISE5 / x0, cout = MISE5 * (1 + FRAIS5), v = px ? q * px * (1 - FRAIS5) : null; return {s, nom:NOMS[s] || s, q, px, vif:!!vf, v, cout, g:v == null ? null : v - cout, stop:null, sec:null, le, x0}; });
  if (b === 4) return (((D.direct || {}).r4 || {}).p || []).map(([s, m, x0, le]) => { const vf = prix(s), px = vf || (cpt(D).x || {})[s] || null, q = m / x0, cout = m * (1 + FRAIS4), v = px ? q * px * (1 - FRAIS4) : null; return {s, nom:NOMS[s] || s, q, px, vif:!!vf, v, cout, g:v == null ? null : v - cout, stop:null, sec:null, le, x0}; });
  const a = D.direct || {}, E = D.eleve && D.eleve.e, c = (b === 3 && caisse3(a, D.eleve)) || caisse(a, b), P = (a['r' + b] || {}).pos || [], L = [];
  const pose = (s, q, p) => { const vf = prix(s), px = vf || (cpt(D).x || {})[s] || p.x || null, v = px ? q * px * (1 - fraisDe(s, c)) : p.g != null ? p.cout * (1 + p.g / 100) : p.cout ?? null; L.push({s, nom:NOMS[s] || s, q, px, vif:!!vf, v, cout:p.cout ?? null, g:v != null && p.cout > 0 ? v - p.cout : null, stop:p.stop || null, sec:p.sec || null, le:p.le || null, x0:p.x0 || null}); };
  if (c) for (const s of detient(c)){ if (s === 'USDC' || !(c.q[s] > 0)) continue; let p = P.find(x => x.p === s);
    if (b === 3) p = E && E.p && E.p.s === s ? {cout:E.p.c, le:E.p.t, x0:E.p.x} : {}; else if (!p && b !== 2) continue;   // reste d'une vente (quelques centimes) : pas une mise
    pose(s, c.q[s], p || {}); }
  else for (const p of P) L.push({s:p.p, nom:NOMS[p.p] || p.p, q:null, px:p.x || null, vif:false, v:p.g != null ? p.cout * (1 + p.g / 100) : p.cout, cout:p.cout, g:p.g != null ? p.cout * p.g / 100 : null, stop:p.stop, sec:p.sec, le:p.le, x0:null});
  return L;
}
/* tout le tableau de bord. L'argent fictif (robots 3, 4 et 5) n'entre ni dans « misé » ni dans « au repos » */
function robots(D, {prix = () => null, now = Date.now()} = {}){
  const a = D && D.direct; if (!a) return null; const L = [], rm = a.rm;
  const pose = (b, genre, dep, reel, r = {}) => { const nom = nomRobot(b), [st, mot] = statut(D, b, now), v = val(D, b, prix); L.push({b, nom, genre, reel, dep, st, mot, v:v.v, vif:v.vif, g:v.v == null || !(dep > 0) ? null : v.v - dep, mises:mises(D, b, prix), nv:r.nv ?? null, ng:r.ng ?? null, usdc:((caisse(a, b) || {}).q || {}).USDC || 0}); };
  if (a.r1) pose(1, 'Argent réel', DEPART, true, a.r1);
  if (a.r2) pose(2, 'Argent réel', DEPART, true);
  if (rm && (rm.verse > 0 || rm.nv || (rm.pos || []).length)) pose('m', 'Tes achats, argent réel', rm.verse, true, rm);
  if (a.r3 || D.eleve){ const T = (D.eleve || {}).tot || {}; pose(3, 'Argent fictif', (a.r3 && a.r3.dep) || 10, false, {nv:T.n, ng:T.g}); }
  if (a.r4) pose(4, 'Argent fictif', DEPART, false, {nv:a.r4.m.proba[1], ng:a.r4.m.proba[2]});
  if (a.r5){ pose(5, 'Argent fictif', DEPART, false, {nv:a.r5.c[1], ng:a.r5.c[2]}); const j = val5(D, 2, prix).v, x = L[L.length - 1]; x.jumeau = {v:j, g:j == null ? null : j - DEPART, nv:a.r5.j[1], ng:a.r5.j[2], fini:!!a.r5.j[4], pos:pos5(D, 2)}; }   // le jumeau n'est pas un robot de plus : il ne compte pas dans L
  const M = L.filter(x => x.reel).flatMap(x => x.mises), T = tenues(D, prix), us = T ? T.L.find(x => x.s === 'USDC') : null, connus = M.length && M.every(x => x.g != null);
  return {L, mise:M.reduce((s, x) => s + (x.cout ?? x.v ?? 0), 0), gain:connus ? M.reduce((s, x) => s + x.g, 0) : null, repos:T ? T.euros + ((us && us.v) || 0) : null, tout:T ? T.tout : null, actifs:L.filter(x => x.st === 'actif').length, t:a.t};
}
return {num, jourDe, opsDe, serie, at, placements, jour, FRAIS, DEPART, VERSE, NOMS, STATUTS, caisse, caisse3, detient, serveur, fraisDe, vendre, val, cpt, verse, tenues, robots, duree, nomRobot, nommer};
})();
