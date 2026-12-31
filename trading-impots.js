// mon-ecran-version: 06e75cf5
/* Page Trading : « Mes impôts » (v231). Dit quoi remplir au printemps, avec les montants, et fabrique la fiche en PDF.
   Crypto : ventes calculées par le serveur (programme « suivi », sujet « -i »), selon le formulaire 2086. Compte-titres : ventes notées dans Placements (ops), calculées ici.
   Règles vérifiées le 31/12/2026 pour les revenus 2025 déclarés en 2026 : formulaire 2086 et sa notice (16043*07), brochure IR 2026 de la DGFiP (plus-values, p. 137 à 156), formulaire 3916.
   À relire chaque année au printemps : IMPO.verifie, taux, seuil, cases. */
const IMPO = {seuil:305, ir:12.8, ps:18.6, premier:2026, verifie:2026};
const Impots = (() => {
const taux = (IMPO.ir + IMPO.ps) / 100, E = v => `${fmt(v, 2)} €`, Es = v => `${v > .004 ? '+' : v < -.004 ? '−' : ''}${fmt(Math.abs(v), 2)} €`, J = t => new Date(t * 1000).toLocaleDateString('fr-FR', {timeZone:'Europe/Paris'}), jl = d => new Date(d).toLocaleDateString('fr-FR');
const reg = () => REG.impots || {}, saisie = an => (reg().an || {})[an] || {}, noter = f => { REG.impots = {...reg(), ...f}; saveR(); };
const ANS = () => { const l = []; for (let a = YEAR; a >= Math.max(IMPO.premier, YEAR - 1); a--) l.push(a); return l; };
let AN = YEAR > IMPO.premier && new Date().getMonth() < 6 ? YEAR - 1 : YEAR;

/* ventes de titres notées dans l'année ; une ligne supprimée laisse ses ventes dans REG.impots.ventes */
const lireVentes = l => l && l.compte === 'ct' ? opsDe(l).filter(o => o.m < 0).map(o => ({id:o.id, d:o.d, nom:l.nom || l.code || 'Titre', code:l.code || '', q:Math.abs(o.q || 0), m:-o.m, c:o.a ? (o.c ? Math.abs(o.c) : null) : num(l.pru) != null && o.q ? Math.abs(o.q) * num(l.pru) : null, sur:!!(o.a && o.c)})) : [];
function archiver(l){ const v = lireVentes(l); if (v.length) noter({ventes:[...(reg().ventes || []), ...v]}); }
function calcul(an){
  const X = Robots.impots, C = X ? X.an[an] || {l:[], n:0, brut:0, net:0, pv:0} : null, V = [...(reg().ventes || []), ...LIGNES.flatMap(lireVentes)].filter(v => String(v.d).slice(0, 4) === String(an)).sort((a, b) => a.d.localeCompare(b.d)), s = saisie(an);
  const imposable = !!C && C.brut > IMPO.seuil, connues = V.filter(v => v.c != null), pvT = connues.reduce((t, v) => t + v.m - v.c, 0), int = num(s.int) || 0, div = num(s.div) || 0, ret = num(s.ret) || 0, mv = num(REG.mvReport) || 0;
  const baseT = Math.max(0, pvT - mv), base = (imposable ? Math.max(0, C.pv) : 0) + baseT + int + div;
  return {an, X, C, V, imposable, pvT, inconnues:V.length - connues.length, int, div, ret, mv, base, impot:Math.max(0, base * taux - ret), du:base * taux, fini:an < YEAR, iban:reg().iban || '', vide:!V.length && !int && !div};
}

/* la liste de ce qu'il faut remplir : sert à la page et au PDF. {f:formulaire, t:pourquoi, l:[[case ou rubrique, valeur]…]} */
function aRemplir(K){
  const L = [], {C, X, an} = K;
  if (X ? X.deb && new Date(X.deb * 1000).getFullYear() <= an : Robots.relie){
    L.push({f:'3916-3916 bis', n:'Ton compte Bitvavo', t:'Obligatoire chaque année, même sans vente ni gain, car le compte est aux Pays-Bas. L’oubli est puni d’une amende de 750 €.', l:[['Type de compte', 'Compte d’actifs numériques'], ['Numéro de compte', 'L’adresse e-mail de ton compte Bitvavo'], ['Date d’ouverture', reg().bit ? jl(reg().bit) : X ? `${J(X.deb)} (premier versement, à vérifier)` : 'Sur ton compte Bitvavo'], ['Date de clôture', 'Vide'], ['Organisme', 'Bitvavo, s’il est dans la liste proposée'], ['Sinon', 'Bitvavo B.V., Keizersgracht 281, 1016 ED Amsterdam, Pays-Bas, bitvavo.com'], ['Détention', 'Titulaire en propre']]});
    if (C && C.n && !K.imposable) L.push({f:'2086', n:'Tes ventes de crypto', t:`Exonérées : ${E(C.brut)} de ventes, la limite est de ${IMPO.seuil} €. Le formulaire se joint quand même, avec les prix de vente seulement.`, l:[[`Prix de vente (${C.n} vente${C.n > 1 ? 's' : ''})`, E(C.brut)], ['Ligne 51, total net de frais', E(C.net)], ['Cases 3AN et 3BN', 'Rien']]});
    if (C && C.n && K.imposable) L.push({f:'2086', n:'Tes ventes de crypto', t:`Imposables dès le premier euro de gain : ${E(C.brut)} de ventes, au-dessus de ${IMPO.seuil} €. Le détail de chaque vente est dans le tableau de la fiche PDF.`, l:[['Ligne 51, total net de frais', E(C.net)], [`Ligne 52, ${C.pv < 0 ? 'moins' : 'plus'}-value`, Es(C.pv)], [C.pv < 0 ? 'Case 3BN (2042 C)' : 'Case 3AN (2042 C)', E(Math.abs(C.pv))]].concat(C.pv < 0 ? [['À savoir', 'Cette perte ne se reporte pas sur les années suivantes']] : [])});
  }
  if (['DE', 'MIG'].includes(K.iban)) L.push({f:'3916-3916 bis', n:'Ton compte Trade Republic allemand', t:K.iban === 'MIG' ? 'Une dernière fois, pour l’année où tu es passé à l’IBAN français.' : 'Compte tenu en Allemagne : à déclarer chaque année, même sans vente. L’oubli est puni d’une amende de 1 500 €.', l:[['Type de compte', 'Compte bancaire, « Autres » (titres et espèces)'], ['Numéro de compte', 'Ton IBAN qui commence par DE'], ['Dates', K.iban === 'MIG' ? 'Ouverture, et clôture au jour du passage' : 'Ouverture ; clôture vide'], ['Organisme et adresse', 'Ceux de ton rapport fiscal Trade Republic'], ['Détention', 'Titulaire en propre']]});
  if (K.V.length){ const p = K.pvT;
    L.push({f:K.iban === 'FR' ? '2042 C, et 2074 si besoin' : '2074', n:'Tes ventes du compte-titres', t:K.iban === 'FR' ? 'Pars du rapport fiscal de Trade Republic : c’est lui qui fait foi. Le 2074 est à remplir s’il n’a pas calculé tous tes gains ou si tu as fait d’autres opérations.' : 'Le 2074 détaille chaque vente, puis le total va dans la 2042 C.', l:[['Ventes', `${K.V.length}, pour ${E(K.V.reduce((s, v) => s + v.m, 0))}`], [p < 0 ? 'Case 3VH, moins-value' : 'Case 3VG, plus-value', E(Math.abs(p))]].concat(p < 0 ? [['À savoir', 'Cette perte se déduit des gains de titres des 10 années suivantes']] : K.mv ? [['Pertes d’avant à déduire', `${E(Math.min(K.mv, p))} (formulaire 2074-CMV)`]] : [])}); }
  if (K.int || K.div || K.ret) L.push({f:['DE', 'MIG'].includes(K.iban) ? '2047, puis 2042' : '2042', n:'Intérêts et dividendes', t:'Montants avant impôt, recopiés du rapport fiscal. Vérifie s’ils sont déjà préremplis : il ne faut pas les compter deux fois.', l:[...(K.int ? [['Case 2TR, intérêts', E(K.int)]] : []), ...(K.div ? [['Case 2DC ou 2TS, dividendes', `${E(K.div)} (case indiquée sur le rapport)`]] : []), ...(K.ret ? [['Case 2CK, impôt déjà retenu', 'Montant du rapport fiscal']] : [])]});
  return L;
}
function aVerifier(K){
  const l = [], a = K.X ? K.X.avis || {} : {};
  if (!K.X) l.push(Robots.relie ? 'Les ventes de crypto ne sont pas encore arrivées du serveur. Il faut installer « suivi-impots ».' : 'Les robots ne sont pas reliés sur cet appareil : les ventes de crypto manquent.');
  if (!K.iban) l.push('Dis si ton IBAN Trade Republic commence par FR ou DE : cela change les formulaires.');
  if (K.inconnues) l.push(`${K.inconnues} vente${K.inconnues > 1 ? 's' : ''} de titres sans prix d’achat : ${K.inconnues > 1 ? 'elles ne sont pas comptées' : 'elle n’est pas comptée'} dans le gain.`);
  if (K.V.some(v => v.c != null && !v.sur)) l.push('Une vente notée « déjà comptée » utilise ton prix d’achat d’aujourd’hui : compare avec le rapport fiscal.');
  if (K.X && Math.abs(K.X.ecart) >= .05) l.push(`L’historique Bitvavo et le solde du compte diffèrent de ${E(Math.abs(K.X.ecart))}.`);
  if (a.depot || a.retrait) l.push('Des cryptos sont entrées ou sorties du compte. Si tu en as ailleurs, leur valeur et leur prix d’achat doivent être ajoutés à la main dans le 2086.');
  if (a.gratuit || a.revenu) l.push('Tu as reçu des cryptos ou des euros offerts par Bitvavo (récompenses, bonus) : leur imposition est à vérifier à part.');
  if (a.echange) l.push('Il y a des échanges entre cryptos : non imposables seuls, mais à relire.');
  if (a.prix) l.push('Le prix d’une crypto manquait au moment d’une vente : la ligne 212 de cette vente est trop basse.');
  if (a.frais) l.push('Des frais ont été payés en crypto : ils ne sont pas déduits.');
  if (K.C && K.imposable && K.X.fa) l.push('Les frais d’achat ne sont pas ajoutés au prix payé (ligne 220) : les textes officiels ne le disent pas. Le gain est donc un peu surestimé, jamais sous-estimé.');
  if (YEAR > IMPO.verifie) l.push(`Taux, seuil et cases ont été vérifiés fin ${IMPO.verifie}. Demande à Claude de les relire avant de déclarer.`);
  return l;
}

/* ---------- page ---------- */
const etat = K => K.fini ? `Revenus ${K.an}, à déclarer au printemps ${K.an + 1}. L’année est finie.` : `Revenus ${K.an}, à déclarer au printemps ${K.an + 1}. Provisoire jusqu’au 31 décembre.`;
function html(){
  const tete = retour('Mes impôts', 'ensemble'); if (masked()) return tete + verrouHTML(); const K = calcul(AN), L = aRemplir(K), W = aVerifier(K), C = K.C, reste = C ? Math.max(0, IMPO.seuil - C.brut) : 0, pc = C ? Math.min(100, C.brut / IMPO.seuil * 100) : 0;
  return tete + `<div class="wrap">${ANS().length > 1 ? seg(ANS().map(a => [a, String(a)]), 'impan', AN, 'Année') : ''}
    <div class="tr-box"><b class="grand">${C || K.impot > 0 ? E(K.impot) : 'Incomplet'}</b><span>${!C ? 'Il manque les ventes de crypto.' : K.impot > 0 ? `Impôt estimé, à ${fmt(taux * 100, 1)} %${K.ret ? ', retenues déjà déduites' : ''}.` : 'Rien à payer d’après ce qui est noté.'} ${etat(K)}</span></div>
    <button class="btn main gros" type="button" data-imp="pdf">Ma fiche ${AN} en PDF</button>
    <div class="card"><h2>Ce que tu auras à remplir</h2>${L.length ? L.map(x => `<details class="lig"><summary><div class="x"><b>${esc(x.n)}</b><small>Formulaire ${esc(x.f)}</small></div></summary><p>${esc(x.t)}</p><div class="tr-l">${x.l.map(([a, b]) => fait(esc(a), esc(b))).join('')}</div></details>`).join('') : '<p class="tq">Rien pour l’instant.</p>'}</div>
    ${W.length ? `<div class="card"><h2>À vérifier</h2><div class="tr-l">${W.map(t => `<div class="tr-i un"><span>${esc(t)}</span></div>`).join('')}</div></div>` : ''}
    <div class="card"><h2>Crypto</h2>${C ? `<p class="tq">${C.n ? `${C.n} vente${C.n > 1 ? 's' : ''} pour ${E(C.brut)}.` : `Aucune vente en ${AN}.`} ${K.imposable ? `Au-dessus de ${IMPO.seuil} € : tous les gains de l’année sont imposables.` : `Exonéré jusqu’à ${IMPO.seuil} € de ventes dans l’année pour tout le foyer.${K.fini ? '' : ` Il reste ${E(reste)}.`}`}</p>
      <div class="tr-seuil" role="img" aria-label="${E(C.brut)} de ventes sur ${IMPO.seuil} €"><i style="width:${pc.toFixed(1)}%"></i></div>
      ${C.n ? `<div class="tr-l">${fait('Gain ou perte des ventes', Es(C.pv), sens(C.pv))}${fait('Frais de vente', E(C.brut - C.net))}</div><button class="lk" type="button" data-imp="csv">Télécharger le détail des ventes</button>` : ''}` : '<p class="tq">En attente du serveur.</p>'}</div>
    <div class="card"><div class="tr-h"><h2>Trade Republic et compte-titres</h2><button class="lk" type="button" data-imp="saisie">Compléter</button></div>
      <p class="tq">${K.vide ? 'Aucune vente, aucun intérêt et aucun dividende notés. Acheter ou garder des fonds qui réinvestissent leurs dividendes ne se déclare pas.' : 'D’après tes ventes notées dans Placements et ce que tu as complété.'}</p>
      <div class="tr-l">${fait('IBAN', {FR:'Français', DE:'Allemand', MIG:`Passé en français en ${AN}`}[K.iban] || 'À préciser')}${K.V.length ? fait(`${K.V.length} vente${K.V.length > 1 ? 's' : ''}`, Es(K.pvT), sens(K.pvT)) : ''}${K.int ? fait('Intérêts', E(K.int)) : ''}${K.div ? fait('Dividendes', E(K.div)) : ''}${K.ret ? fait('Déjà retenu', E(K.ret)) : ''}</div></div>
    ${LIGNES.some(l => l.compte !== 'ct') ? '<div class="card"><h2>Assurance-vie et PEE</h2><p class="tq">Rien à déclarer tant que tu ne retires rien. Après un retrait sur l’assurance-vie, l’assureur t’envoie les montants à reporter.</p></div>' : ''}
    <p class="pied">Une aide pour préparer ta déclaration, pas un conseil fiscal. En cas de doute, la messagerie d’impots.gouv.fr répond gratuitement.</p></div>`;
}
function feuille(){
  const s = saisie(AN), v = x => esc(x == null ? '' : String(x).replace('.', ','));
  openSheet(`<h2 id="sheetTitle">Compléter ${AN}</h2><form id="impForm" autocomplete="off" style="display:flex;flex-direction:column;gap:12px"><span class="k">Ton IBAN Trade Republic</span>${radio('iban', reg().iban || '', [['FR', 'FR'], ['DE', 'DE'], ['MIG', `DE puis FR en ${AN}`]])}<p class="msg">Dans l’appli Trade Republic, avec les coordonnées de ton compte.</p>
    <span class="k">D’après son rapport fiscal ${AN}</span><div class="grid2"><label class="f">Intérêts avant impôt (€)<input name="int" inputmode="decimal" value="${v(s.int)}"></label><label class="f">Dividendes avant impôt (€)<input name="div" inputmode="decimal" value="${v(s.div)}"></label><label class="f">Impôts déjà retenus (€)<input name="ret" inputmode="decimal" value="${v(s.ret)}"></label><label class="f">Ouverture du compte Bitvavo<input name="bit" type="date" value="${esc(reg().bit || '')}"></label></div>
    <p class="msg">Trade Republic envoie ce rapport au début de l’année suivante. Laisse vide en attendant. Les ventes, elles, se notent dans Placements avec « Retrait ou vente ».</p>
    <div class="row-btns"><button class="btn main" type="submit">Enregistrer</button><button class="btn" type="button" data-act="close">Annuler</button></div></form>`);
}

/* ---------- PDF, sans bibliothèque : texte en Helvetica, A4 ---------- */
const WIN = {'€':128, '…':133, 'Œ':140, '‘':145, '’':146, '“':147, '”':148, '•':149, '–':150, '—':151, 'œ':156, '−':45, '\u202f':160, '\u2009':160};
const enc = t => [...String(t)].map(c => { const n = WIN[c] ?? c.charCodeAt(0); return n > 255 ? 63 : n; });
const chaine = t => '(' + enc(t).map(n => n === 40 || n === 41 || n === 92 ? '\\' + String.fromCharCode(n) : n < 32 || n > 126 ? '\\' + n.toString(8).padStart(3, '0') : String.fromCharCode(n)).join('') + ')';
let toile = null; const large = (t, s, g) => { toile = toile || document.createElement('canvas').getContext('2d'); toile.font = `${g ? 'bold ' : ''}100px Helvetica, Arial, "Liberation Sans", sans-serif`; return toile.measureText(t).width * s / 100; };
function Doc(titre){
  const W = 595, H = 842, M = 48, pages = []; let y = 0, o = null;
  const page = () => { o = []; pages.push(o); y = H - M; }, place = h => { if (y - h < M + 14) page(); };
  const ecrit = (t, x, yy, s, g, c = '0.06 0.14 0.23') => o.push(`BT /${g ? 'F2' : 'F1'} ${s} Tf ${c} rg ${x.toFixed(2)} ${yy.toFixed(2)} Td ${chaine(t)} Tj ET`), GRIS = '0.34 0.39 0.44';
  const couper = (t, l, s, g) => { const r = []; let c = ''; for (const m of String(t).split(' ')){ const e = c ? c + ' ' + m : m; if (c && large(e, s, g) > l){ r.push(c); c = m; } else c = e; } if (c) r.push(c); return r; };
  const filet = (yy, e = .5, c = '0.78 0.82 0.86') => o.push(`${c} RG ${e} w ${M} ${yy.toFixed(2)} m ${W - M} ${yy.toFixed(2)} l S`);
  page();
  const D = {
    titre(t){ for (const l of couper(t, W - 2 * M, 21, 1)){ y -= 24; ecrit(l, M, y, 21, 1); } y -= 6; },
    h(t, suite = 60){ place(34 + suite); y -= 30; ecrit(t, M, y, 13.5, 1); y -= 7; filet(y, 1, '0.15 0.3 0.47'); y -= 3; },
    p(t, {s = 10.5, g = 0, gris = 0, puce = 0} = {}){ const x = M + (puce ? 12 : 0); couper(t, W - M - x, s, g).forEach((l, i) => { place(s * 1.45); y -= s * 1.4; if (puce && !i) ecrit('•', M + 1, y, s); ecrit(l, x, y, s, g, gris ? GRIS : undefined); }); y -= 3; },
    kv(a, b){ const lb = couper(b, 285, 10.5, 1), la = couper(a, 195, 10.5), n = Math.max(la.length, lb.length); place(n * 14 + 8); la.forEach((l, i) => ecrit(l, M, y - 14 - i * 14, 10.5, 0, GRIS)); lb.forEach((l, i) => ecrit(l, M + 212, y - 14 - i * 14, 10.5, 1)); y -= n * 14 + 5; filet(y); },
    tab(cols, L, pied){ const s = 7.6, T = cols.reduce((n, c) => n + c[1], 0), k = (W - 2 * M) / T, ligne = (r, g, c) => { let x = M; r.forEach((t, i) => { const w = cols[i][1] * k; ecrit(t, i < cols[0][2] ? x : x + w - large(t, s, g), y, s, g, c); x += w; }); };
      const tete = () => { y -= 13; const h = cols.map(c => c[0].split('\n')); for (let i = 0; i < Math.max(...h.map(x => x.length)); i++){ ligne(h.map(x => x[i] || ''), 1, GRIS); y -= 9.5; } y += 4; filet(y, .8); };
      place(60); tete(); for (const r of L){ if (y - 13 < M + 14){ page(); tete(); } y -= 11.5; ligne(r); y -= 0; } if (pied){ y -= 5; filet(y, .8); y -= 12; ligne(pied, 1); } y -= 6; },
    vide(n){ y -= n; },
    octets(){
      const obj = [], P = pages.length; pages.forEach((q, i) => { o = q; ecrit(titre, M, 30, 8, 0, GRIS); const n = `Page ${i + 1} sur ${P}`; ecrit(n, W - M - large(n, 8), 30, 8, 0, GRIS); });
      obj.push('<< /Type /Catalog /Pages 2 0 R /Lang (fr-FR) >>', `<< /Type /Pages /Count ${P} /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>', `<< /Title ${chaine(titre)} /Creator (KiosK) >>`);
      pages.forEach((q, i) => { const c = q.join('\n'); obj.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`, `<< /Length ${c.length} >>\nstream\n${c}\nendstream`); });
      let t = '%PDF-1.4\n'; const pos = obj.map((x, i) => { const p = t.length; t += `${i + 1} 0 obj\n${x}\nendobj\n`; return p; }), x = t.length;
      t += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${pos.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF`;
      return Uint8Array.from(t, c => c.charCodeAt(0));
    }};
  return D;
}
function pdf(an){
  const K = calcul(an), L = aRemplir(K), W = aVerifier(K), C = K.C, D = Doc(`Impôts ${an} : quoi remplir`), n = v => fmt(v, 2);
  D.titre(`Impôts sur les revenus ${an} : quoi remplir`); D.p(`${etat(K)} Fiche faite le ${new Date().toLocaleDateString('fr-FR')}.`, {gris:1});
  D.h('En bref'); D.kv('Impôt estimé', !C ? 'Incomplet : il manque les ventes de crypto' : `${E(K.impot)}${K.impot > 0 ? `, à ${fmt(taux * 100, 1)} %` : ''}`); D.kv('Formulaires', L.map(x => x.f).filter((x, i, l) => l.indexOf(x) === i).join(' ; ') || 'Aucun'); if (C) D.kv('Ventes de crypto', `${E(C.brut)}, ${K.imposable ? 'imposables' : `exonérées (limite : ${IMPO.seuil} €)`}`); D.kv('Ventes de titres', K.V.length ? `${K.V.length}, ${K.pvT < 0 ? 'perte' : 'gain'} de ${E(Math.abs(K.pvT))}` : 'Aucune');
  if (L.length){ D.h('Sur impots.gouv.fr'); D.p('Au début de la déclaration en ligne, choisis les rubriques et les annexes pour faire apparaître ces formulaires :'); if (L.some(x => /^3916/.test(x.f))) D.p('Annexe 3916 : comptes à l’étranger (case 8UU).', {puce:1}); if (L.some(x => /2086|2074|2042 C/.test(x.f))) D.p('Rubrique « Plus-values et gains divers », avec l’annexe 2086 (crypto) ou 2074 (titres).', {puce:1}); if (L.some(x => /2047/.test(x.f))) D.p('Annexe 2047 : revenus encaissés à l’étranger.', {puce:1}); }
  L.forEach(x => { D.h(`${x.n} : formulaire ${x.f}`, 30 + x.l.length * 20); D.p(x.t); x.l.forEach(([a, b]) => D.kv(a, b)); });
  if (C && C.n){ D.h('Détail des ventes de crypto', 90);
    if (K.imposable){ D.p('Les numéros sont ceux du formulaire 2086. En ligne, si seul le total est demandé, reporte la dernière ligne et garde ce tableau.');
      D.tab([['211\nDate', 46, 2], ['\nCrypto', 34], ['212\nValeur', 44], ['213\nVente', 44], ['214\nFrais', 34], ['215 et 218\nNet', 44], ['217\nPrix', 44], ['220\nPayé', 48], ['221\nUtilisé', 48], ['223\nReste', 44], ['224\nGain', 42]], C.l.map(([t, s, v, c, f, a, u, g]) => [J(t), s, n(v), n(c), n(f), n(c - f), n(c), n(a), n(u), n(a - u), Es(g).replace(' €', '')]), ['Total', '', '', n(C.brut), n(C.brut - C.net), n(C.net), '', '', '', '', Es(C.pv).replace(' €', '')]);
      D.p('Lignes 216 et 222 : vides, il n’y a pas de soulte. Calcul de chaque ligne : 218 − (223 × 217 ÷ 212).', {s:9, gris:1}); }
    else D.tab([['Date', 60, 2], ['Crypto', 60], ['Prix de vente', 80], ['Frais', 60], ['Net', 80]], C.l.map(([t, s, v, c, f]) => [J(t), s, n(c), n(f), n(c - f)]), ['Total', '', n(C.brut), n(C.brut - C.net), n(C.net)]); }
  if (K.V.length){ D.h('Détail des ventes de titres', 80); D.tab([['Date', 52, 2], ['Titre', 190], ['Parts', 60], ['Prix de vente', 66], ['Prix d’achat', 66], ['Gain', 56]], K.V.map(v => { let t = v.nom; while (large(t, 7.6) > 175) t = t.slice(0, -2); return [jl(v.d), t === v.nom ? t : t + '…', v.q ? v.q.toLocaleString('fr-FR', {maximumFractionDigits:4}) : '', n(v.m), v.c == null ? '?' : n(v.c), v.c == null ? '?' : Es(v.m - v.c).replace(' €', '')]; }), ['Total', '', '', n(K.V.reduce((s, v) => s + v.m, 0)), '', Es(K.pvT).replace(' €', '')]); }
  if (W.length){ D.h('À vérifier'); W.forEach(t => D.p(t, {puce:1})); }
  D.h('À garder'); D.p('Cette fiche, le rapport fiscal de Trade Republic et l’historique complet téléchargé chez Bitvavo.', {puce:1}); D.p('Le seuil de 305 € et les gains comptent pour tout le foyer fiscal : ajoute les ventes de crypto de ton conjoint s’il y en a.', {puce:1}); D.p('Le barème progressif peut être choisi à la place du taux unique : case 3CN pour la crypto, case 2OP pour les titres et les intérêts.', {puce:1});
  D.vide(6); D.p(`Règles : formulaire 2086 et sa notice, brochure pratique de l’impôt sur le revenu et formulaire 3916 (impots.gouv.fr), vérifiés fin ${IMPO.verifie} dans leur version 2026. Aide à la préparation, pas un conseil fiscal.`, {s:8.5, gris:1});
  return D.octets();
}
const csv = an => { const C = calcul(an).C, n = v => String(v.toFixed(2)).replace('.', ','); return '\ufeff' + [['Date', 'Crypto', '212 Valeur du portefeuille', '213 Prix de vente', '214 Frais', '218 Net', '220 Total payé', '221 Déjà utilisé', '223 Reste', '224 Gain'], ...C.l.map(([t, s, v, c, f, a, u, g]) => [new Date(t * 1000).toLocaleString('fr-FR', {timeZone:'Europe/Paris'}).replace(',', ''), s, n(v), n(c), n(f), n(c - f), n(a), n(u), n(a - u), n(g)])].map(l => l.join(';')).join('\r\n'); };
async function donner(contenu, nom, type){
  const f = new File([contenu], nom, {type}), tel = matchMedia('(pointer: coarse)').matches;
  if (tel && navigator.canShare && navigator.canShare({files:[f]})){ try{ await navigator.share({files:[f], title:nom}); }catch(e){ if (e.name !== 'AbortError') toastMsg('Le partage n’a pas marché'); } return; }
  if (tel && APP && !navigator.canShare){ toastMsg('Ouvre Trading dans Safari pour enregistrer ce fichier'); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30e3);
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-imp],[data-impan]'); if (!b) return; if (b.dataset.impan){ AN = +b.dataset.impan; rendre(); return; } const k = b.dataset.imp;
  if (k === 'saisie') siOuvert(feuille); else if (k === 'pdf') siOuvert(() => donner(pdf(AN), `Impots ${AN} - quoi remplir.pdf`, 'application/pdf')); else if (k === 'csv') donner(csv(AN), `Impots ${AN} - ventes de crypto.csv`, 'text/csv');
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'impForm') return; e.preventDefault(); const f = e.target, s = {}; for (const k of ['int', 'div', 'ret']){ const v = num(f[k].value); if (v != null) s[k] = Math.abs(v); }
  noter({iban:f.iban.value || '', bit:f.bit.value, an:{...(reg().an || {}), [AN]:s}}); closeSheet(); rendre(); toastMsg('Enregistré');
});
return {html, archiver, calcul, aRemplir, pdf, csv, get an(){ return AN; }, set an(v){ AN = v; }};
})();
