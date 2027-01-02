// mon-ecran-version: f94561c6
// Prépare les cours de la page Investissements (lancé par la tâche GitHub « Marchés »).
// Lit dans trading-placements.js (v223 ; avant : invest.html) la liste des indices (INDICES) et des placements suivis (SUIVI_CLASSEUR et SUIVI_PLUS : codes ou ISIN seulement,
// jamais de quantités ni de montants), télécharge les cours sur 1 an et quelques taux officiels, puis écrit :
//   donnees/marches/marches.json → {updated, cours:{clé:{…}}, taux:{…}, isin:{ISIN:symbole}, diag}
//   donnees/marches/bougies.json → {updated, f:{symbole:{cur, j, h, d}}} (v242) : bougies de 5 min, d'une heure et d'un jour des placements suivis
// Si une source ne répond pas, on garde la valeur du passage précédent.
import fs from 'node:fs';
import vm from 'node:vm';
import {CFG, listePage} from './config-lire.mjs';
import {execFileSync} from 'node:child_process';

const PAGE = process.env.INVEST_PAGE || 'trading-placements.js';
const OUT = process.env.MARCHES_OUT || 'donnees/marches';
const NOW = Date.now(), DAY = 86400e3;
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';

/* ---------- Réglages lus dans trading-placements.js ---------- */
const page = fs.readFileSync(PAGE, 'utf8');
const list = name => listePage(page, name) || [];
const INDICES = CFG('marches.indices', list('INDICES')), BASE = CFG('marches.suivi', list('SUIVI_CLASSEUR'));   // classeur, sinon trading-placements.js
const SUIVI = [...BASE, ...list('SUIVI_PLUS').filter(x => !BASE.some(y => (y.isin || y.code) === x.isin || y.code === x.code))];   // v223 : fonds ajoutés sans passer par le classeur
const prev = (() => { try{ return JSON.parse(fs.readFileSync(`${OUT}/marches.json`, 'utf8')); }catch{ return null; } })();
const diag = {ok:0, ko:[]};

async function get(url, type = 'json', tries = 2){
  let last;
  for (let i = 0; i < tries; i++){
    try{
      const r = await fetch(url, {headers:{'user-agent':UA, accept:type === 'json' ? 'application/json' : 'text/csv,*/*'}, signal:AbortSignal.timeout(10000)});
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return type === 'json' ? await r.json() : await r.text();
    }catch(e){ last = e; await new Promise(res => setTimeout(res, 1200 * (i + 1))); }
  }
  throw last;
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const round = x => x == null || !isFinite(x) ? null : Number(x.toPrecision(7));

/* ---------- Yahoo Finance : tout passe par outils/yahoo.py (imite un navigateur, sinon Yahoo répond 429) ---------- */
function yahoo(urls){
  if (!urls.length) return {};
  try{
    const r = execFileSync('python3', [new URL('./yahoo.py', import.meta.url).pathname], {input:JSON.stringify(urls), maxBuffer:256 << 20, timeout:8 * 60e3, stdio:['pipe', 'pipe', 'inherit']});
    return JSON.parse(r.toString());
  }catch(e){
    console.log('yahoo.py indisponible (' + e.message.split('\n')[0] + ') : essai direct');
    return null;
  }
}
async function yahooDirect(urls){
  const out = {};
  for (const u of urls){ try{ out[u] = {status:200, body:JSON.stringify(await get(u, 'json', 1))}; }catch(e){ out[u] = {status:e.message, body:null}; } await sleep(400); }
  return out;
}
const yahooAll = async urls => yahoo(urls) || await yahooDirect(urls);
const parse = res => { try{ return res && res.body ? JSON.parse(res.body) : null; }catch{ return null; } };

/* ISIN → symbole Yahoo (mémorisé d'un passage à l'autre) */
const ISIN = {...((prev && prev.isin) || {})};
const searchUrl = isin => `https://query2.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(isin)}&quotesCount=6&newsCount=0`;
const chartUrl = sym => `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1y&interval=1d&includePrePost=false`;
const jourUrl = sym => `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1d&interval=5m&includePrePost=false`;   // séance du jour (courbe « jour » du widget)

const heureUrl = sym => `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=1mo&interval=60m&includePrePost=false`;   // v242 : bougies d'une heure

/* v242 : bougies [instant (s), ouverture, plus haut, plus bas, clôture, parts échangées]. Une valeur absente est remplacée par la clôture ; sans clôture, la bougie est sautée.
   sorte : 'd' un jour (datée à minuit UTC du jour de cotation), 'h' une heure, 'j' 5 minutes de la dernière séance seulement */
function bougies(j, sorte){
  const res = j && j.chart && j.chart.result && j.chart.result[0]; if (!res) return null;
  const off = (res.meta || {}).gmtoffset || 0, q = ((res.indicators || {}).quote || [])[0] || {}, jour = s => Math.floor((s + off) / 86400), bon = x => typeof x === 'number' && isFinite(x) && x > 0, l = [];
  (res.timestamp || []).forEach((s, i) => {
    const c = (q.close || [])[i]; if (!bon(c)) return;
    const [o, h, b] = ['open', 'high', 'low'].map(k => bon((q[k] || [])[i]) ? q[k][i] : c), v = (q.volume || [])[i];
    const x = [sorte === 'd' ? jour(s) * 86400 : s, round(o), round(Math.max(o, h, b, c)), round(Math.min(o, h, b, c)), round(c), bon(v) ? Math.round(v) : 0], z = l[l.length - 1];
    if (z && z[0] === x[0]) l[l.length - 1] = [z[0], z[1], Math.max(z[2], x[2]), Math.min(z[3], x[3]), x[4], Math.max(z[5], x[5])]; else l.push(x);      // la journée en cours peut arriver en deux lignes
  });
  const fin = l.length && jour(l[l.length - 1][0]), L = sorte === 'j' ? l.filter(x => jour(x[0]) === fin) : l;
  return L.length > 2 ? L : null;
}

/* Séance du jour : cours toutes les 5 min → {d:jour local, t0:début (s), t:[minutes depuis t0], c:[cours]} */
function seance(j){
  const res = j && j.chart && j.chart.result && j.chart.result[0]; if (!res) return null;
  const off = ((res.meta || {}).gmtoffset || 0) * 1000, ts = res.timestamp || [], cl = (((res.indicators || {}).quote || [])[0] || {}).close || [];
  const pts = ts.map((s, i) => [s, cl[i]]).filter(([, c]) => c != null && isFinite(c));
  if (pts.length < 2) return null;
  const d = Math.floor((pts[pts.length - 1][0] * 1000 + off) / DAY), keep = pts.filter(([s]) => Math.floor((s * 1000 + off) / DAY) === d);
  const t0 = keep[0][0];
  return {d, t0, t:keep.map(([s]) => Math.round((s - t0) / 60)), c:keep.map(([, c]) => round(c))};
}

/* Cours sur 1 an (graphique journalier) */
function quote(sym, j){
  const res = j && j.chart && j.chart.result && j.chart.result[0];
  if (!res) throw new Error((j && j.chart && j.chart.error && j.chart.error.description) || 'pas de données');
  const m = res.meta || {}, off = (m.gmtoffset || 0) * 1000;
  const ts = res.timestamp || [], cl = (((res.indicators || {}).quote || [])[0] || {}).close || [];
  const dayNo = ms => Math.floor((ms + off) / DAY);                       // jour local de la place de cotation
  const t = [], c = [];
  ts.forEach((s, i) => { if (cl[i] != null && isFinite(cl[i])){ const d = dayNo(s * 1000); if (t.length && t[t.length - 1] === d){ c[c.length - 1] = cl[i]; } else { t.push(d); c.push(cl[i]); } } });
  const px = m.regularMarketPrice ?? c[c.length - 1];
  if (px == null) throw new Error('pas de cours');
  const at = (m.regularMarketTime || ts[ts.length - 1] || NOW / 1000) * 1000, today = dayNo(at);
  if (t.length && t[t.length - 1] === today) c[c.length - 1] = px; else { t.push(today); c.push(px); }
  const k = t.length - 2, prevClose = k >= 0 ? c[k] : (m.chartPreviousClose ?? null);
  const jan1 = Math.floor(Date.UTC(new Date(today * DAY).getUTCFullYear(), 0, 1) / DAY);
  let y0 = null; for (let i = t.length - 1; i >= 0; i--) if (t[i] < jan1){ y0 = c[i]; break; }
  const dt = new Date(today * DAY), m1 = Math.floor(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), 1) / DAY);
  let m0 = null; for (let i = t.length - 1; i >= 0; i--) if (t[i] < m1){ m0 = c[i]; break; }     // dernière clôture du mois précédent
  const yr = c.filter((_, i) => t[i] > today - 366);
  return {s:sym, n:m.longName || m.shortName || sym, cur:m.currency || '', px:round(px), prev:round(prevClose), at,
    y0:round(y0), m0:round(m0), hi:round(Math.max(...yr)), lo:round(Math.min(...yr)), t0:t[0], t:t.map(d => d - t[0]), c:c.map(round)};
}

const cours = {};
const keep = k => { if (prev && prev.cours && prev.cours[k]){ cours[k] = {...prev.cours[k], ancien:true}; } };
const items = [...INDICES, ...SUIVI].map(it => ({...it, key:it.id || it.isin || it.code})).filter((it, i, a) => it.key && a.findIndex(x => x.key === it.key) === i);
if (!items.some(it => it.code === 'EURUSD=X')) items.push({key:'EURUSD=X', code:'EURUSD=X'});   // conversion des placements cotés en dollars
// 1) ISIN sans symbole connu
const toFind = items.filter(it => !it.code && it.isin && !ISIN[it.isin]);
const found = await yahooAll(toFind.map(it => searchUrl(it.isin)));
toFind.forEach(it => { const q = ((parse(found[searchUrl(it.isin)]) || {}).quotes || []).filter(x => x.symbol);
  const pick = q.find(x => /\.(PA|AS|DE|F|MI|BR|MC|LS|VI)$/.test(x.symbol)) || q[0];            // de préférence une place européenne
  if (pick) ISIN[it.isin] = pick.symbol; });
// 2) cours
items.forEach(it => { it.sym = it.code || (it.isin && ISIN[it.isin]) || null; });
const syms = [...new Set(items.filter(it => it.sym).map(it => it.sym))];
// séance du jour (5 min) seulement pour les placements suivis : les indices n'en ont pas besoin (moins d'appels, moins de refus 429)
const SUIVI_KEYS = new Set(SUIVI.map(x => x.id || x.isin || x.code));
const symsJour = [...new Set(items.filter(it => it.sym && SUIVI_KEYS.has(it.key)).map(it => it.sym))];
const charts = await yahooAll([...syms.map(chartUrl), ...symsJour.map(jourUrl), ...symsJour.map(heureUrl)]);      // v242 : les heures en dernier
for (const it of items){
  try{
    if (!it.sym) throw new Error('ISIN introuvable chez Yahoo : ajoute le code (ex. « EUNL.DE ») dans SUIVI');
    const r = charts[chartUrl(it.sym)];
    if (!r || (!r.body && r.status !== 200)) throw new Error(r && typeof r.status !== 'number' ? String(r.status) : 'HTTP ' + (r ? r.status : '?'));
    cours[it.key] = {...quote(it.sym, parse(r)), ...(it.isin ? {isin:it.isin} : {})};
    let jr = null; if (SUIVI_KEYS.has(it.key)) try{ jr = seance(parse(charts[jourUrl(it.sym)])); }catch{}
    const pj = prev && prev.cours && prev.cours[it.key] && prev.cours[it.key].j;
    if (jr) cours[it.key].j = jr; else if (pj && pj.d === Math.floor((cours[it.key].at + 0) / DAY)) cours[it.key].j = pj;   // séance du passage précédent, si c'est la même journée
    diag.ok++;
  }catch(e){ diag.ko.push(`${it.key} : ${e.message}`); keep(it.key); }
}


/* ---------- Taux officiels (Banque centrale européenne, sans clé) ---------- */
const ECB = {
  oat:      {serie:'IRS/M.FR.L.L40.CI.0000.EUR.N.Z', nom:'OAT 10 ans (France)', freq:'mois'},
  bund:     {serie:'IRS/M.DE.L.L40.CI.0000.EUR.N.Z', nom:'Bund 10 ans (Allemagne)', freq:'mois'},
  depot:    {serie:'FM/D.U2.EUR.4F.KR.DFR.LEV', nom:'Taux de dépôt BCE', freq:'jour'},
  inflation:{serie:['HICP/M.FR.N.000000.4.ANR', 'HICP/M.FR.N.000000.4F0.ANR', 'ICP/M.FR.N.000000.4.ANR'], nom:'Inflation France (sur 1 an)', freq:'mois'}
};
function csv(text){
  const rows = text.trim().split(/\r?\n/).map(l => { const out = []; let cur = '', q = false;
    for (const ch of l){ if (ch === '"') q = !q; else if (ch === ',' && !q){ out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out; });
  const h = rows.shift(), iT = h.indexOf('TIME_PERIOD'), iV = h.indexOf('OBS_VALUE');
  return rows.map(r => ({per:r[iT], v:parseFloat(r[iV])})).filter(r => r.per && isFinite(r.v)).sort((a, b) => a.per < b.per ? -1 : 1);
}
const taux = {};
for (const [k, s] of Object.entries(ECB)){
  try{
    let obs = [];
    for (const serie of [].concat(s.serie)){                 // séries de remplacement : la BCE a changé ses séries d'inflation en 2026
      try{ const o = csv(await get(`https://data-api.ecb.europa.eu/service/data/${serie}?lastNObservations=14&format=csvdata`, 'csv'));
        if (o.length && (!obs.length || o[o.length - 1].per > obs[obs.length - 1].per)) obs = o; }catch{}
    }
    if (!obs.length) throw new Error('aucune valeur');
    const last = obs[obs.length - 1];
    // valeur un an plus tôt (mensuel) ou au 1er janvier (quotidien) pour la tendance
    const before = s.freq === 'mois' ? obs[Math.max(0, obs.length - 13)] : obs[0];
    taux[k] = {nom:s.nom, v:round(last.v), per:last.per, freq:s.freq, avant:before && before !== last ? {v:round(before.v), per:before.per} : null};
    diag.ok++;
  }catch(e){ diag.ko.push(`${k} : ${e.message}`); if (prev && prev.taux && prev.taux[k]) taux[k] = {...prev.taux[k], ancien:true}; }
}

fs.mkdirSync(OUT, {recursive:true});
fs.writeFileSync(`${OUT}/marches.json`, JSON.stringify({v:1, updated:new Date(NOW).toISOString(), cours, taux, isin:ISIN, diag}));
/* v242 : bougies à part, lues seulement quand un graphique s'ouvre. Une série non reçue garde celle du passage précédent */
const avantB = (() => { try{ return JSON.parse(fs.readFileSync(`${OUT}/bougies.json`, 'utf8')).f || {}; }catch{ return {}; } })(), F = {};
for (const sym of symsJour){
  const p = avantB[sym] || {}, lu = (u, k) => { try{ return bougies(parse(charts[u(sym)]), k); }catch{ return null; } }, c = Object.values(cours).find(x => x.s === sym);
  const x = {cur:(c && c.cur) || p.cur || '', j:lu(jourUrl, 'j') || p.j, h:lu(heureUrl, 'h') || p.h, d:lu(chartUrl, 'd') || p.d};
  if (x.j || x.h || x.d) F[sym] = x;
}
fs.writeFileSync(`${OUT}/bougies.json`, JSON.stringify({v:1, updated:new Date(NOW).toISOString(), f:F}));
/* Petit fichier pour le widget de l'accueil : placements suivis (+ EUR/USD) avec leurs cours depuis le 1er janvier et la séance du jour ;
   indices réduits à leur cours, la veille, fin du mois dernier et fin d'année dernière */
const jan = Math.floor(Date.UTC(new Date(NOW).getUTCFullYear(), 0, 1) / DAY) - 10;
const mini = {};
for (const [k, c] of Object.entries(cours)){
  const base = {s:c.s, cur:c.cur, px:c.px, prev:c.prev, m0:c.m0, y0:c.y0, ...(c.isin ? {isin:c.isin} : {}), ...(c.ancien ? {ancien:true} : {})};
  if (SUIVI_KEYS.has(k) || c.s === 'EURUSD=X'){
    const keep = (c.t || []).map((d, i) => [c.t0 + d, c.c[i]]).filter(([d]) => d >= jan);
    if (keep.length){ const t0 = keep[0][0]; Object.assign(base, {t0, t:keep.map(([d]) => d - t0), c:keep.map(([, v]) => v)}); }
    if (c.j) base.j = c.j;
  }
  mini[k] = base;
}
fs.writeFileSync(`${OUT}/widget.json`, JSON.stringify({v:1, updated:new Date(NOW).toISOString(), cours:mini}));
console.log(`${diag.ok} séries à jour, ${diag.ko.length} en échec.`);
diag.ko.forEach(l => console.log('  ✗ ' + l));
