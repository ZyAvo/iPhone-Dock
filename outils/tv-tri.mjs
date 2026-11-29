// mon-ecran-version: f34bf394
// Trie le programme TV (XMLTV) et ne garde que le sport -> tv.json
import fs from 'node:fs';
const [,, src = 'guide.xml', out = 'tv.json', logFile = ''] = process.argv;
const NAMES = {
  CPLUS: 'Canal+',
  CPLUS_B: 'Canal+',
  CPSPORT: 'Canal+ Sport',
  CPSPORT_B: 'Canal+ Sport',
  CPFOOT: 'Canal+ Foot',
  CPFOOT_B: 'Canal+ Foot',
  CP360: 'Canal+ Sport 360',
  CP360_B: 'Canal+ Sport 360',
  CPLIVE1: 'Canal+ Live 1',
  CPLIVE2: 'Canal+ Live 2',
  CPLIVE3: 'Canal+ Live 3',
  CPLIVE4: 'Canal+ Live 4',
  CPLIVE5: 'Canal+ Live 5',
  CPLIVE6: 'Canal+ Live 6',
  CPLIVE7: 'Canal+ Live 7',
  CPLIVE8: 'Canal+ Live 8',
  CPLIVE9: 'Canal+ Live 9',
  CPLIVE10: 'Canal+ Live 10',
  CPLIVE11: 'Canal+ Live 11',
  CPLIVE12: 'Canal+ Live 12',
  CPLIVE13: 'Canal+ Live 13',
  CPLIVE14: 'Canal+ Live 14',
  CPLIVE15: 'Canal+ Live 15',
  CPLIVE16: 'Canal+ Live 16',
  CPLIVE17: 'Canal+ Live 17',
  CPLIVE18: 'Canal+ Live 18',
  CPLIVE19: 'Canal+ Live 19',
  BEIN1: 'beIN Sports 1',
  BEIN2: 'beIN Sports 2',
  BEIN3: 'beIN Sports 3',
  BEINMAX4: 'beIN Sports Max 4',
  BEINMAX5: 'beIN Sports Max 5',
  BEINMAX6: 'beIN Sports Max 6',
  BEINMAX7: 'beIN Sports Max 7',
  BEINMAX8: 'beIN Sports Max 8',
  BEINMAX9: 'beIN Sports Max 9',
  BEINMAX10: 'beIN Sports Max 10',
  DAZN1: 'DAZN 1',
  DAZN2: 'DAZN 2',
  DAZN3: 'DAZN 3',
  DAZN4: 'DAZN 4',
  DAZN5: 'DAZN 5',
  L1P1: 'Ligue 1+',
  L1P2: 'Ligue 1+ 2',
  L1P3: 'Ligue 1+ 3',
  L1P4: 'Ligue 1+ 4',
  L1P5: 'Ligue 1+ 5',
  L1P6: 'Ligue 1+ 6',
  L1P7: 'Ligue 1+ 7',
  L1P8: 'Ligue 1+ 8',
  L1P9: 'Ligue 1+ 9',
  EQUIPE: "La chaîne L'Équipe",
  EUROSPORT1: 'Eurosport 1',
  EUROSPORT2: 'Eurosport 2',
  INFOSPORT: 'Infosport+',
  CPPL: 'Canal+ Premier League',
  CPTOP14: 'Canal+ Top 14',
  RMC1: 'RMC Sport 1',
  RMC2: 'RMC Sport 2'
};
// chaînes ajoutées dans le classeur (config/tv.json) : leur nom vient de là
try{ for (const c of JSON.parse(fs.readFileSync('config/tv.json', 'utf8')).chaines || []){ const b = String(c.xmltv_id || '').replace(/_(S|E|W|P)$/, ''); if (b && !NAMES[b]) NAMES[b] = c.nom; } }catch{}
const xml = src.split(',').filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n');   // v182 : plusieurs guides (Canal+ à part)
const dec = s => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&').trim();
const tag = (body, t) => { const m = body.match(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`)); return m ? dec(m[1]) : ''; };
const tags = (body, t) => [...body.matchAll(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`, 'g'))].map(m => dec(m[1]));
const time = s => { const m = /^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)\s*([+-]\d{4})?/.exec(s || ''); if (!m) return null;
  const z = m[7] ? `${m[7].slice(0, 3)}:${m[7].slice(3)}` : 'Z'; return new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${z}`).toISOString(); };
const SPORT = /sport|foot|soccer|rugby|basket|nba|nfl|nhl|hockey|ligue|league|liga|serie a|bundesliga|top 14|pro d2|champions|europa|coupe|cup|tournoi|nations|match|multiplex/i;
const now = Date.now(), seen = new Set(), list = [];
for (const m of xml.matchAll(/<programme\s+([^>]*)>([\s\S]*?)<\/programme>/g)){
  const attr = k => (m[1].match(new RegExp(`${k}="([^"]*)"`)) || [])[1];
  // Plusieurs sources par chaîne : sans suffixe = principale, puis _S (SFR), _E (epgshare01), _W (site beIN ; Canal+ pour Ligue 1+ 3/4/5), _P (programme-tv.net)
  const id = attr('channel') || '', sfx = (id.match(/_(S|E|W|P)$/) || [''])[0], c = NAMES[sfx ? id.slice(0, -sfx.length) : id]; if (!c) continue;
  const prio = {'':0, _S:1, _E:2, _W:3, _P:4}[sfx];                // v182 : _P = programme-tv.net (outils/chaines-tv-secours.xml)
  const s = time(attr('start')), e = time(attr('stop')); if (!s) continue;
  if (Date.parse(e || s) < now - 6 * 3600e3) continue;
  const title = tag(m[2], 'title'), sub = tag(m[2], 'sub-title'), desc = tag(m[2], 'desc'), cats = tags(m[2], 'category').join(' ');
  if (c === 'Canal+' && !SPORT.test(`${title} ${sub} ${cats} ${desc}`)) continue;   // Canal+ : seulement le sport
  const key = `${c}|${prio}|${s}|${title}`; if (seen.has(key)) continue; seen.add(key);
  list.push({c, s, e, t: title, d: [sub, desc].filter(Boolean).join(' — ').slice(0, 240), prio});
}
// Pour chaque chaîne, on ne garde que la meilleure source qui a répondu
const best = {}; list.forEach(p => { if (best[p.c] == null || p.prio < best[p.c]) best[p.c] = p.prio; });
const source = {}; Object.entries(best).forEach(([c, p]) => { source[c] = p === 3 && /^Ligue 1\+/.test(c) ? 'Canal+' : ['principale', 'SFR', 'epgshare01', 'site beIN', 'programme-tv.net'][p]; });   // v183 : _W de Ligue 1+ 3/4/5 = Canal+
for (let i = list.length - 1; i >= 0; i--){ if (list[i].prio !== best[list[i].c]) list.splice(i, 1); else delete list[i].prio; }
// Si une chaîne n'a rien renvoyé pour un jour (site saturé, erreur passagère), on garde ce que l'on avait déjà pour ce jour-là
let prev = []; try{ prev = JSON.parse(fs.readFileSync(out, 'utf8')).programmes || []; }catch{}
const have = new Set(list.map(p => `${p.c}|${p.s.slice(0, 10)}`));
const kept = prev.filter(p => Date.parse(p.e || p.s) >= now - 6 * 3600e3 && !have.has(`${p.c}|${p.s.slice(0, 10)}`));
list.push(...kept);
list.sort((a, b) => a.s.localeCompare(b.s));

// État de la récupération (lu par Claude pour diagnostiquer, sans avoir besoin du journal GitHub)
const per = {}; list.forEach(p => { const x = per[p.c] || (per[p.c] = {n:0, jusqu:'', source:source[p.c] || 'passage précédent'}); x.n++; if (p.s > x.jusqu) x.jusqu = p.s.slice(0, 10); });
const vides = [...new Set(Object.values(NAMES))].filter(c => !per[c]);
let erreurs = [], zero = {};
if (logFile && fs.existsSync(logFile)){
  const lines = fs.readFileSync(logFile, 'utf8').split('\n');
  lines.forEach(l => { const m = l.match(/-\s*([A-Z0-9_]+)\s*-.*\((0) programs?\)/); if (m) zero[m[1]] = (zero[m[1]] || 0) + 1; });
  erreurs = resumerErreurs(lines);
}
const etat = {chaines:per, vides, joursVides:zero, reprisDeLaVeille:kept.length, erreurs};
fs.writeFileSync(out, JSON.stringify({updated: new Date().toISOString(), etat, programmes: list}));
console.log(`${list.length} programmes de sport écrits dans ${out} (dont ${kept.length} repris du passage précédent)`);
console.log(Object.entries(per).map(([c, x]) => `  ${c} : ${x.n} (jusqu'au ${x.jusqu})`).join('\n') || '  (aucune chaîne)');
if (vides.length) console.log(`Chaînes sans programme : ${vides.join(', ')}`);
if (erreurs.length) console.log(`Erreurs vues dans la récupération :\n  ${erreurs.slice(-10).join('\n  ')}`);

/* v181 : erreurs résumées par site au lieu des messages bruts (l'outil recopie des objets entiers : « _idlePrev: [Timeout], »…).
   « Grille » = journée d'une chaîne en échec (ligne « ERR: » après « [i/n] site (fr) - CHAINE - date ») ;
   « fiches détaillées » = erreurs des requêtes annexes (détail d'une émission), sans effet sur la grille. */
function resumerErreurs(lines){
  const court = m => { m = String(m || '').trim(); const c = m.match(/status code (\d{3})/i); if (c) return c[1];
    const e = m.match(/\b(E[A-Z]{3,}|ETIMEDOUT|socket hang up|timeout[^,]*)/i); return e ? e[1] : m.slice(0, 60); };
  const grilles = {}, annexes = {};
  let ctx = null, attente = null;
  const ajoute = (T, cle, motif, chaine) => { const x = T[cle] || (T[cle] = {n:0, motifs:{}, chaines:new Set()}); x.n++; x.motifs[motif] = (x.motifs[motif] || 0) + 1; if (chaine) x.chaines.add(chaine); };
  for (const brut of lines){
    const l = brut.replace(/\x1b\[[0-9;]*m/g, '').trim();
    const pr = l.match(/\[\d+\/\d+\]\s+(\S+)\s+\([^)]*\)\s+-\s+(\S*)\s+-/);
    if (pr){ ctx = {site:pr[1], chaine:pr[2]}; attente = null; continue; }
    const er = l.match(/^(?:\[\w+\]\s*)?ERR:\s*(.*)$/);
    if (er){ ajoute(grilles, ctx ? ctx.site : 'site inconnu', court(er[1]), ctx && ctx.chaine); continue; }
    const ax = l.match(/^(?:AxiosError|Error|TypeError|FetchError)\b[^:]*:\s*(.*)$/);
    if (ax){ attente = court(ax[1]); continue; }
    const u = l.match(/^url:\s*'https?:\/\/([^/']+)/);
    if (u && attente){ ajoute(annexes, u[1], attente, null); attente = null; }
  }
  const motifs = x => Object.entries(x.motifs).sort((a, b) => b[1] - a[1]).map(([m, n]) => n > 1 ? `${m} ×${n}` : m).join(', ');
  const out = [];
  Object.entries(grilles).sort((a, b) => b[1].n - a[1].n).forEach(([site, x]) => {
    const ch = [...new Set([...x.chaines].filter(Boolean).map(c => NAMES[c.replace(/_(S|E|W|P)$/, '')] || c))];
    out.push(`Grille en échec — ${site} : ${x.n} journée${x.n > 1 ? 's' : ''} (${motifs(x)})${ch.length ? ' — ' + ch.slice(0, 6).join(', ') + (ch.length > 6 ? '…' : '') : ''}`);
  });
  Object.entries(annexes).sort((a, b) => b[1].n - a[1].n).forEach(([hote, x]) => {
    out.push(`Fiches détaillées — ${hote} : ${x.n} refus ou coupure${x.n > 1 ? 's' : ''} (${motifs(x)}), sans effet sur la grille`);
  });
  return out.slice(0, 12);
}