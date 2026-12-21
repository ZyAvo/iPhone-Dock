// mon-ecran-version: 3e49c09d
/* QM27 (v207) — maillots peints dans le téléphone : 26 modèles (gabarits de qm27-maillots-v207.py), manches longues ou courtes,
   sponsor, équipementier et blason brodés. window.QMKIT = {MODELES, image, modeleDe, manchesDe, sponsorDe, equipDe, couleursKit, choc, pret, charger, EQUIP}.
   Gabarits : images/qm27/maillots/gabarits-a.png (parts de couleur 1, 2 et liseré, sur 170) et gabarits-b.png (gris fixe, opacité),
   13 × 4 cases de 96 px, manches courtes à partir de la case 26. Tant que les images ne sont pas chargées, image() rend null
   (le maillot dessiné de qm27-visuel.js sert de secours) ; une fois chargées, l'écran est redessiné. */
(function(root){
'use strict';
const D = () => root.QMD;
const ORIGINES = 'bath:18,york:18,liverpool:0,glastonbury:11,whitby:13,london:4,oxford:2,inverness:8,aberdeen:4,edinburgh:1,conwy:17,cardiff:13,aberystwyth:13,galway:13,cork:15,dublin:18,rennes:0,paris:13,lyon:18,carcassonne:18,nantes:4,strasbourg:11,besancon:9,brest:13,toulouse:0,bordeaux:2,marseille:0,poitiers:11,lille:2,montpellier:8,reims:18,grenoble:0,benevento:4,perugia:3,venezia:0,milano:8,torino:13,arezzo:8,napoli:11,roma:2,firenze:17,palermo:3,bologna:15,genova:8,verona:3,trieste:8,bari:13,bergamo:4,madrid:0,barcelona:8,sevilla:17,toledo:18,stockholm:2,goteborg:17,uppsala:9,malmo:4,oslo:11,bergen:2,trondheim:9,tromso:4,kobenhavn:3,aarhus:1,odense:11,helsinki:18,turku:11,tampere:17,reykjavik:13,akureyri:4,berlin:2,munchen:4,hamburg:8,koln:8,krakow:8,warszawa:4,gdansk:8,amsterdam:18,rotterdam:11,bruxelles:0,antwerpen:8,wien:9,salzburg:15,praha:1,brno:3,luxembourg:18,canterbury:15,norwich:18,stirling:18,swansea:0,utrecht:13,ENG:2,SCO:9,WAL:17,IRL:8,FRA:8,ITA:13,ESP:1,DEN:0,SWE:8,NOR:2,FIN:18,ISL:0,GER:13,NED:2,BEL:15,LUX:11,POL:3,AUT:11,CZE:9,newyork:11,salem:8,neworleans:2,seattle:13,montreal:8,quebec:13,toronto:1,vancouver:3,habana:3,santiagocuba:4,santodomingo:15,santiagodom:18,kingston:3,montegobay:0,portofspain:3,sanfernando:3,mexico:8,oaxaca:8,merida:8,guadalajara:15,guatemala:18,xela:13,antigua:4,sanjose:1,cartago:0,limon:4,copan:1,yoro:11,sansalvador:18,izalco:18,panama:15,colon:18,bogota:9,medellin:4,cali:1,barranquilla:0,caracas:13,maracaibo:15,barquisimeto:15,meridave:15,quito:15,guayaquil:11,manta:17,cusco:9,nazca:9,iquitos:2,lapaz:9,potosi:9,saopaulo:8,rio:11,manaus:11,florianopolis:8,buenosaires:2,mendoza:0,rosario:18,bariloche:1,santiago:11,valparaiso:18,castro:4,montevideo:4,salto:3,piriapolis:8,asuncion:13,ciudaddeleste:1,casablanca:2,marrakech:3,fes:18,tanger:11,alger:11,oran:2,constantine:8,djanet:3,carthage:4,djerba:18,kairouan:8,sousse:3,cairo:3,alexandria:13,luxor:2,aswan:13,lagos:18,benincity:13,kano:17,enugu:9,accra:18,kumasi:8,tamale:18,capecoast:2,dakar:0,saintlouis:3,thies:11,abidjan:9,man:8,yamoussoukro:1,bamako:3,tombouctou:4,douala:1,yaounde:17,foumban:0,limbe:0,kinshasa:9,lubumbashi:1,kisangani:4,goma:9,libreville:11,portgentil:1,franceville:1,brazzaville:1,pointenoire:17,impfondo:2,luanda:9,malanje:3,johannesburg:3,capetown:13,durban:11,polokwane:2,nairobi:0,mombasa:11,kisumu:9,addisabeba:8,harar:8,bahirdar:2,zanzibar:9,arusha:8,harare:2,victoriafalls:0,lusaka:11,livingstone:2,beijing:11,xian:13,hangzhou:15,wuhan:3,tokyo:2,osaka:9,kyoto:11,fukuoka:13,seoul:8,busan:3,gyeongju:0,jeju:13,ulaanbaatar:4,dalanzadgad:17,hanoi:1,danang:2,bangkok:3,chiangmai:13,songkhla:18,loei:11,jakarta:17,denpasar:1,yogyakarta:3,surabaya:4,kualalumpur:13,penang:11,malacca:1,manila:0,cebu:13,siquijor:4,singapore:1,jurong:2,mumbai:13,delhi:13,chennai:8,kolkata:3,tehran:1,isfahan:18,shiraz:2,yazd:4,dubai:0,rasalkhaimah:9,sharjah:4,riyadh:18,jeddah:13,alula:4,doha:13,alrayyan:0,melbourne:2,sydney:0,hobart:11,adelaide:8,auckland:8,wellington:8,christchurch:2,rotorua:15,suva:8,lautoka:13,portmoresby:8,goroka:8,noumea:1,bourail:2,papeete:2,moorea:17,USA:0,CAN:11,CUB:17,DOM:13,JAM:8,TRI:0,MEX:1,GUA:9,CRC:11,HON:3,SLV:8,PAN:17,COL:11,VEN:1,ECU:3,PER:2,BOL:1,BRA:2,ARG:9,CHI:17,URU:1,PAR:17,MAR:0,ALG:4,TUN:18,EGY:1,NGA:0,GHA:18,SEN:11,CIV:11,MLI:1,CMR:18,COD:9,GAB:2,CGO:15,ANG:2,RSA:15,KEN:13,ETH:2,TAN:3,ZIM:4,ZAM:13,CHN:9,JPN:18,KOR:9,MGL:4,VIE:4,THA:4,INA:8,MAS:13,PHI:13,SGP:8,IND:9,IRN:11,UAE:8,KSA:15,QAT:3,AUS:17,NZL:11,FIJ:17,PNG:11,NCL:9,TAH:18';
/* id, nom, zone sponsor en couleur 2 (sinon la poitrine est en couleur 1) */
const MODELES = [['uni', 'Uni', 0], ['manches', 'Manches', 0], ['rayures', 'Rayures', 0], ['fines', 'Fines rayures', 0], ['cerceaux', 'Cerceaux', 1],
  ['mariniere', 'Marinière', 0], ['poitrine', 'Bande poitrine', 1], ['filets', 'Deux filets', 0], ['echarpe', 'Écharpe basse', 0], ['chevron', 'Chevron bas', 0],
  ['empiecement', 'Empiècement', 0], ['epaules', 'Épaules', 0], ['raglan', 'Raglan', 0], ['cotes', 'Côtés', 0], ['plastron', 'Plastron', 1],
  ['bande', 'Bande centrale', 0], ['double', 'Double bande', 0], ['moitie', 'Moitié', 0], ['croix', 'Croix nordique', 1], ['damier', 'Damier bas', 0],
  ['losanges', 'Losanges bas', 0], ['arlequin', 'Arlequin manches', 0], ['ceinture', 'Ceinture', 0], ['cerceauxbas', 'Cerceaux bas', 0],
  ['bandesmanche', 'Bandes de manche', 0], ['degrade', 'Dégradé de rayures', 0]];
const IDX = Object.fromEntries(MODELES.map((m, i) => [m[0], i]));
/* équipementiers : id, nom, profil */
const EQUIP = [['griffon', 'Griffon'], ['sylphe', 'Sylphe'], ['fildor', 'Fil d\'Or'], ['runa', 'Runa'], ['toison', 'Toison']];
/* modèle d'origine (même tirage que les maillots illustrés de v99, ramené au modèle v207 le plus proche) */
const ORIGINE = {}; ORIGINES.split(',').forEach(x => { const [k, v] = x.split(':'); ORIGINE[k] = +v; });

/* ---------- outils ---------- */
const hash = s => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
function rng(g){ let a = hash(g) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rgb = h => { h = String(h || '#445566').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const lumS = c => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;   // clarté simple (règle des maillots illustrés)
const lumG = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const x = lumG(a), y = lumG(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const CLAIR = [242, 239, 230], SOMBRE = [29, 37, 51], BLANC = [246, 243, 234], FONCE = [24, 30, 44];
const IMG = () => (root.QMV && root.QMV.IMAGES) || 'images/qm27/';
const Mjeu = () => root.QMU && root.QMU.M;

/* ---------- images ---------- */
let GA = null, GB = null, chargement = null;
const IMAGES = new Map();   // src → {etat:'charge'|'ok'|'absent', img}
let redessin = 0;
function redessiner(){ clearTimeout(redessin); redessin = setTimeout(() => { try { if (root.QMU && root.QMU.rendre && Mjeu() && Mjeu().manager) root.QMU.rendre(); } catch (e){} }, 80); }
function donnees(img){ const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight; const g = cv.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, cv.width, cv.height); }
function charger(){
  if (chargement || typeof document === 'undefined') return chargement;
  const un = f => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = IMG() + 'maillots/' + f; });
  chargement = Promise.all([un('gabarits-a.png'), un('gabarits-b.png')]).then(([a, b]) => { GA = donnees(a); GB = donnees(b); CACHE.clear(); redessiner(); }).catch(() => {});
  return chargement;
}
function image(src){
  let e = IMAGES.get(src); if (e) return e.etat === 'ok' ? e.img : null;
  e = {etat:'charge', img:null}; IMAGES.set(src, e);
  const i = new Image(); i.onload = () => { e.etat = 'ok'; e.img = i; completer(); }; i.onerror = () => { e.etat = 'absent'; completer(); }; i.src = src;
  return null;
}
/* maillots rendus avant l'arrivée d'un logo : on les complète sur place (feuilles comprises), sans redessiner l'écran */
const INCOMPLETS = new Map(); let tComp = 0;
function completer(){ clearTimeout(tComp); tComp = setTimeout(() => {
  for (const [cle, [c, opt]] of [...INCOMPLETS]){
    const url = imageKit(c, opt); if (!url) continue;
    if (dernier.complet) INCOMPLETS.delete(cle);
    if (typeof document !== 'undefined') document.querySelectorAll(`svg[data-kit="${cle.replace(/"/g, '')}"] image`).forEach(im => im.setAttribute('href', url));
  } }, 60); }
let dernier = {cle:'', complet:true};
const attendu = src => { const e = IMAGES.get(src); return !e || e.etat === 'charge'; };
const pret = () => !!GA;

/* ---------- choix du club ---------- */
const saison = () => (Mjeu() && Mjeu().saison) || 2027;
const estMoi = c => { const M = Mjeu(); return !!(M && M.manager && c && M.manager.club === c.id); };
const nation = c => !!(c && D() && (D().NATIONS && D().NATIONS[c.id] || (root.QMW && root.QMW.NATIONS && root.QMW.NATIONS[c.id])));
const origine = c => ORIGINE[c && c.id] ?? (hash('maillot' + (c && c.id)) % 12);
/* modèle : celui choisi dans la fiche du club ; sinon l'origine pour le club du manager et les sélections ;
   les clubs de l'ordinateur changent de maillot chaque saison (origine gardée près d'une fois sur deux) */
function modeleDe(c){
  if (c && c.maillot && IDX[c.maillot] !== undefined) return IDX[c.maillot];
  if (!c || estMoi(c) || nation(c) || c.etr) return origine(c);
  const r = rng('kit' + c.id + saison()); return r() < 0.45 ? origine(c) : Math.floor(r() * MODELES.length);
}
function manchesDe(c){
  if (c && (c.manches === 'c' || c.manches === 'l')) return c.manches;
  if (!c || estMoi(c) || nation(c)) return 'l';
  return rng('manches' + c.id + saison())() < 0.5 ? 'c' : 'l';
}
const SPONSORS = () => (D() && D().SPONSORS) || [];
function sponsorDe(c){
  if (!c || nation(c)) return '';
  if (estMoi(c)){ const s = c.dom && c.dom.sponsor; return s && s.fin >= saison() ? s.nom : ''; }
  const L = SPONSORS(); return L.length ? L[Math.floor(rng('sp' + c.id + saison())() * L.length)] : '';
}
/* équipementier : le contrat du club du manager ; pour l'ordinateur, selon la réputation, revu toutes les trois saisons */
function equipDe(c){
  if (!c) return '';
  if (estMoi(c)){ const e = c.dom && c.dom.equip; return e && e.fin >= saison() ? e.id : ''; }
  const r = rng('eq' + c.id + Math.floor(saison() / 3)), rep = c.rep || 60;
  const p = [['griffon', rep >= 78 ? 3 : rep >= 70 ? 1 : 0.2], ['sylphe', 2], ['fildor', 1.4], ['runa', 1.2], ['toison', rep < 72 ? 2.5 : 0.8]];
  let v = r() * p.reduce((s, x) => s + x[1], 0); for (const [id, w] of p){ v -= w; if (v < 0) return id; } return 'sylphe';
}
/* couleurs : 1, 2 et liseré ; maillot extérieur : fond clair ou sombre, couleur 1 en motif et liseré (règle de qm27-maillots.py) */
function couleursKit(c, ext){
  const [a, b] = (c && c.couleurs) || ['#445566', '#dddddd'], c1 = rgb(a), c2 = rgb(b);
  if (ext) return [lumS(c1) < 0.6 ? CLAIR : SOMBRE, c1, c1];
  const lis = Math.abs(lumS(c1) - lumS(c2)) > 0.25 ? c2 : (lumS(c1) < 0.5 ? CLAIR : SOMBRE);
  return [c1, c2, lis];
}
/* deux maillots trop proches : l'équipe à l'extérieur met son maillot extérieur */
function choc(cA, cB){ const a = couleursKit(cA)[0], b = couleursKit(cB)[0]; const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); return ratio(a, b) < 1.5 && d < 120; }

/* ---------- peinture ---------- */
const CACHE = new Map();
function peindre(px, n, idx, cols){
  const [c1, c2, c3] = cols, ca = idx % 13, li = Math.floor(idx / 13), W = GA.width, k = n / 96;
  const d = px.data;
  for (let y = 0; y < n; y++){
    const sy = li * 96 + Math.min(95, Math.floor(y / k));
    for (let x = 0; x < n; x++){
      const sx = ca * 96 + Math.min(95, Math.floor(x / k)), s = (sy * W + sx) * 4, o = (y * n + x) * 4;
      const al = GB.data[s + 1]; if (!al){ d[o + 3] = 0; continue; }
      const w1 = GA.data[s] / 170, w2 = GA.data[s + 1] / 170, w3 = GA.data[s + 2] / 170, f = GB.data[s] / 170 * 255;
      for (let q = 0; q < 3; q++) d[o + q] = Math.min(255, w1 * c1[q] + w2 * c2[q] + w3 * c3[q] + f);
      d[o + 3] = al;
    }
  }
}
/* couverture d'une image (masque en gris : rouge ; image en couleur : opacité) mise à la taille w × h */
function couverture(img, w, h, couleur){
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, a = new Float32Array(w * h), C = couleur ? new Uint8ClampedArray(w * h * 3) : null;
  for (let i = 0; i < w * h; i++){ a[i] = couleur ? d[i * 4 + 3] / 255 : d[i * 4] / 255; if (C){ C[i * 3] = d[i * 4]; C[i * 3 + 1] = d[i * 4 + 1]; C[i * 3 + 2] = d[i * 4 + 2]; } }
  return {a, C, w, h};
}
function flou(a, w, h, r){
  const t = new Float32Array(w * h), o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){ let s = 0, n = 0; for (let i = -r; i <= r; i++){ const xx = x + i; if (xx >= 0 && xx < w){ s += a[y * w + xx]; n++; } } t[y * w + x] = s / n; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){ let s = 0, n = 0; for (let i = -r; i <= r; i++){ const yy = y + i; if (yy >= 0 && yy < h){ s += t[yy * w + x]; n++; } } o[y * w + x] = s / n; }
  return o;
}
/* broderie : fil en biais, relief éclairé en haut à gauche, ombre du fil sur le tissu */
function broder(px, n, m, cx, cy, col){
  const {a, C, w, h} = m, x0 = Math.round(cx - w / 2), y0 = Math.round(cy - h / 2), d = px.data, Z = n / 96;
  const b = flou(a, w, h, Math.max(1, Math.round(Z * 0.5))), sh = flou(a, w, h, Math.max(1, Math.round(Z * 0.6))), per = Math.max(2.2, Z * 1.3);
  const ox = Math.max(1, Math.round(Z * 0.4)), oy = Math.max(1, Math.round(Z * 0.6));
  for (let y = 0; y < h + oy; y++) for (let x = 0; x < w + ox; x++){
    const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const o = (Y * n + X) * 4; if (!d[o + 3]) continue;
    const sx = x - ox, sy = y - oy, s = sx >= 0 && sy >= 0 && sx < w && sy < h ? sh[sy * w + sx] : 0;
    if (s > 0.01) for (let q = 0; q < 3; q++) d[o + q] *= 1 - 0.5 * Math.min(1, s * 1.3);
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++){
    const i = y * w + x, al = a[i]; if (al < 0.02) continue;
    const X = x0 + x, Y = y0 + y; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const o = (Y * n + X) * 4; if (!d[o + 3]) continue;
    const gx = (x < w - 1 ? b[i + 1] : b[i]) - (x > 0 ? b[i - 1] : b[i]), gy = (y < h - 1 ? b[i + w] : b[i]) - (y > 0 ? b[i - w] : b[i]);
    const rel = Math.max(-1, Math.min(1, -(gx + gy) * 2.2)), fil = 0.9 + 0.16 * Math.sin((x + y) * 2 * Math.PI / per);
    for (let q = 0; q < 3; q++){
      const base = C ? C[i * 3 + q] : col[q];
      const v = base * fil + Math.max(rel, 0) * 100 - Math.max(-rel, 0) * 90;
      d[o + q] = d[o + q] * (1 - al) + Math.max(0, Math.min(255, v)) * al;
    }
  }
}
function placer(img, n, largU, hautU, couleur){
  const Z = n / 96; let w = img.naturalWidth, h = img.naturalHeight; const k = Math.min(largU * Z / w, hautU * Z / h); w = Math.max(2, Math.round(w * k)); h = Math.max(2, Math.round(h * k));
  return couverture(img, w, h, couleur);
}
const meilleure = (fond, autre) => [BLANC, FONCE, autre].reduce((best, c) => ratio(fond, c) > ratio(fond, best) ? c : best, BLANC);
/* rend l'adresse (data:) du maillot, ou null tant que les gabarits ne sont pas là.
   opt : {ext, grand (192 px : logo complet, équipementier et blason), deco:false (sans rien sur la poitrine), sponsor (nom imposé), modele, manches} */
function imageKit(c, opt){
  opt = opt || {};
  if (!GA){ charger(); return null; }
  const idxM = opt.modele !== undefined && IDX[opt.modele] !== undefined ? IDX[opt.modele] : modeleDe(c), man = opt.manches || manchesDe(c);
  const cols = couleursKit(c, opt.ext), grand = !!opt.grand, n = grand ? 192 : 96, deco = opt.deco !== false;
  const sp = deco ? (opt.sponsor !== undefined ? opt.sponsor : sponsorDe(c)) : '', iSp = sp ? SPONSORS().indexOf(sp) : -1;
  const eq = deco && grand ? equipDe(c) : '', bl = deco && grand && c && root.QMV && root.QMV.aBlason && root.QMV.aBlason(c.id) ? c.id : '';
  const cle = [idxM, man, cols.map(x => x.join('.')).join('/'), iSp, eq, bl, n].join('|');
  if (CACHE.has(cle)){ dernier = {cle, complet:true}; return CACHE.get(cle); }
  const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'), px = g.createImageData(n, n);
  peindre(px, n, idxM + (man === 'c' ? 26 : 0), cols);
  let complet = true; const Z = n / 96;
  const zone = MODELES[idxM][2] ? cols[1] : cols[0], autre = MODELES[idxM][2] ? cols[0] : cols[1];
  if (iSp >= 0){
    const src = IMG() + 'sponsors/maillot/' + String(iSp + 1).padStart(2, '0') + (grand ? '' : '-p') + '.png', im = image(src);
    if (im) broder(px, n, grand ? placer(im, n, 30, 12) : placer(im, n, 18, 12), 48 * Z, 42.5 * Z, meilleure(zone, autre)); else if (attendu(src)) complet = false;
  }
  if (eq){
    const src = IMG() + 'equipementiers/' + eq + '-p.png', im = image(src);
    if (im){ const o = (Math.round(27.5 * Z) * n + Math.round(37 * Z)) * 4, fond = [px.data[o], px.data[o + 1], px.data[o + 2]]; broder(px, n, placer(im, n, 8, 7.5), 37 * Z, 27.5 * Z, meilleure(fond, cols[1])); }
    else if (attendu(src)) complet = false;
  }
  if (bl){
    const src = IMG() + 'blasons/' + bl + '.webp', im = image(src);
    if (im) broder(px, n, placer(im, n, 9, 9, true), 59 * Z, 27.5 * Z, null); else if (attendu(src)) complet = false;
  }
  g.putImageData(px, 0, 0);
  let url = null; try { url = cv.toDataURL('image/png'); } catch (e){ return null; }
  if (complet){ if (CACHE.size > 400) CACHE.delete(CACHE.keys().next().value); CACHE.set(cle, url); INCOMPLETS.delete(cle); } else INCOMPLETS.set(cle, [c, opt]);
  dernier = {cle, complet}; return url;
}
if (typeof document !== 'undefined') setTimeout(charger, 0);
root.QMKIT = {get dernier(){ return dernier; }, MODELES, IDX, EQUIP, image:imageKit, modeleDe, manchesDe, sponsorDe, equipDe, couleursKit, choc, pret, charger, origine};
})(typeof window !== 'undefined' ? window : globalThis);
