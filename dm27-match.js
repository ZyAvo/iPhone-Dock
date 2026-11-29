// mon-ecran-version: ea5a10e6
/* DM27 (v184) — moteur de match, sans affichage : window.DMM.
   Moteur détaillé « actions en temps continu » : chaque équipe garde sa forme (positions de base de son système, avec et sans le ballon,
   qui glissent avec le ballon, selon le bloc, la mentalité et la largeur) ; seul le porteur décide, parmi ses options (passes vers chaque
   coéquipier, ballon en profondeur, conduite ou dribble, centre, tir, temporiser), notées par la menace créée (xT) et leurs chances de
   réussite d'après la géométrie (adversaires sur la ligne de passe, pression, marquage) et les attributs. Chaque action dure un temps réel ;
   arrêts de jeu, temps additionnel, hors-jeu, fautes, cartons, coups de pied arrêtés, blessures, fatigue, remplacements libres.
   Moteur rapide (autres matchs) : buts tirés d'une loi de Poisson calée sur le moteur détaillé (outils/dev/dm27-essai.mjs).
   Repère : l'équipe qui a le ballon attaque vers x = 105 ; les positions de l'adversaire sont retournées (105 − x, 68 − y). */
(function(root){
'use strict';
const D = () => root.DMD;

/* ---------- hasard à graine (mulberry32, comme QM27) ---------- */
function hasard(graine){
  let a = graine >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.ent = (min, max) => min + Math.floor(r() * (max - min + 1));
  r.choix = L => L[Math.floor(r() * L.length)];
  r.gauss = () => { let u = 0, v = 0; while (!u) u = r(); while (!v) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  r.pondere = L => { let s = 0; for (const x of L) s += x[1]; let t = r() * s; for (const x of L){ t -= x[1]; if (t <= 0) return x[0]; } return L[L.length - 1][0]; };
  return r;
}
const melange = (...n) => { let h = 2166136261; for (const x of n){ const s = String(x); for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } } return h >>> 0; };
const borne = (x, a, b) => x < a ? a : x > b ? b : x;
const sig = z => 1 / (1 + Math.exp(-z));

/* ---------- attributs ---------- */
let IDX = null, PHYS = null;
function idx(){ if (!IDX){ IDX = {}; D().ATTRS.forEach((a, i) => { IDX[a[0]] = i; }); PHYS = new Set(['vit', 'acc', 'end', 'for', 'sau', 'agi'].map(k => IDX[k])); } return IDX; }
const at = (j, k) => j.a[idx()[k]];
/* note d'un joueur à un poste (sur 20, une décimale) : moyenne pondérée */
const POIDS_CACHE = {};
function poidsPoste(poste){
  if (POIDS_CACHE[poste]) return POIDS_CACHE[poste];
  const A = D().ATTRS, P = D().POIDS[poste] || {}, w = A.map(([k, , g]) => (poste === 'G' ? (g === 'Technique' ? 0.05 : 0.25) : (g === 'Gardien' ? 0 : 0.3)) + (P[k] || 0));
  const s = w.reduce((a, b) => a + b, 0); return (POIDS_CACHE[poste] = w.map(x => x / s));
}
function note20(j, poste){ const w = poidsPoste(poste || j.poste); let s = 0; for (let i = 0; i < w.length; i++) if (w[i]) s += w[i] * j.a[i]; return s; }
/* familiarité d'un joueur avec un poste (1 au sien) */
function familiarite(j, poste){
  if (!j) return 0; if (j.poste === poste) return 1; if (j.fam && j.fam[poste]) return j.fam[poste];
  if (poste === 'G' || j.poste === 'G') return 0.2;
  const V = D().VOISINS; if ((V[j.poste] || []).includes(poste)) return 0.85;
  if ((V[j.poste] || []).some(p => (V[p] || []).includes(poste))) return 0.72; return 0.55;
}
const niveauA = (j, poste) => note20(j, poste) * (0.45 + 0.55 * familiarite(j, poste));   // niveau à ce poste (la familiarité pèse)

/* ---------- géométrie ---------- */
const GX = 105, GY = 34;
function angleR(x, y){   // angle du but vu de (x, y), rapporté à celui du point de penalty (≤ 1,6)
  const dx = Math.max(0.5, GX - x), dy = Math.abs(GY - y);
  const a = Math.atan2(7.32 * dx, dx * dx + dy * dy - 3.66 * 3.66); return Math.min(1.6, (a < 0 ? a + Math.PI : a) / 0.6435);
}
function xT(x, y){ const dg = Math.hypot(GX - x, GY - y); return Math.max(0.004, 0.30 * Math.exp(-dg / 15)) * (0.6 + 0.4 * Math.min(1, angleR(x, y))); }
function xG(x, y, o){
  const E = D().EQ.xg, dg = Math.hypot(GX - x, GY - y), ar = Math.min(1.3, angleR(x, y));
  let v = Math.exp(-dg / E.dist) * (0.25 + 0.75 * ar);
  if (o){ if (o.pression) v *= 1 - E.pression * o.pression; if (o.tete) v *= E.tete; if (o.face) v *= E.face; }
  return borne(v, E.min, E.max);
}
const dans = (x, y) => x > GX - 16.5 && Math.abs(y - GY) < 20.15;   // surface de réparation adverse
/* adversaires entre le tireur et le but (cône vers les poteaux), le gardien à part */
function devant(PD, x, y){ let n = 0; for (const q of PD){ if (q.poste === 'G' || q.x <= x + 0.5) continue; const t = (q.x - x) / (GX - x); if (t > 1) continue;
  const ymin = y + (GY - 4 - y) * t, ymax = y + (GY + 4 - y) * t; if (q.y > ymin - 0.6 && q.y < ymax + 0.6) n++; } return n; }
function distSeg(px, py, ax, ay, bx, by){ const vx = bx - ax, vy = by - ay, L = vx * vx + vy * vy || 1; let t = ((px - ax) * vx + (py - ay) * vy) / L; if (t < 0.08 || t > 0.97) return {d:99, t}; return {d:Math.hypot(ax + t * vx - px, ay + t * vy - py), t}; }

/* ---------- préparation ---------- */
const J = (X, id) => X.M.joueurs[id];
/* une équipe de match : {id, nom, form, T (consignes), tit: 11 ids dans l'ordre des postes du système, banc: ids, tireurs, dom} */
function creerMatch(M, e0, e1, graine, opts = {}){
  idx();
  const r = hasard(graine), rt = hasard(melange(graine, 'texte')), EQ = D().EQ;
  const X = {graine, M, e:[e0, e1], r, rt, t:0, mi:1, fini:false, score:[0, 0], poss:0, porteur:null, bx:52.5, by:34, ev:[], evNouv:[],
    fin1:EQ.temps.mi, fin2:2 * EQ.temps.mi, arretMi:[0, 0, 0], stats:[statsVides(), statsVides()], perf:{}, E:{}, fj:{}, fam:{}, sur:[[], []],
    banc:[[], []], sortis:[[], []], hjN:[0, 0], exclus:[[], []], cartons:{}, changements:[0, 0], blessures:[], domicile:opts.domicile !== false, neutre:!!opts.neutre,
    jour:[1 + r.gauss() * EQ.jour, 1 + r.gauss() * EQ.jour], dernierPasseur:null, debut:0, pasN:0, avecTexte:opts.texte !== false, trace:opts.trace ? [] : null, diag:opts.diag ? {} : null};
  X.e.forEach((e, k) => {
    const F = D().FORMATIONS[e.form] || D().FORMATIONS['4-4-2'];
    X.sur[k] = F.map((f, s) => ({s, poste:f[0], id:e.tit[s] || null}));
    X.banc[k] = (e.banc || []).slice();
    for (const id of [...e.tit, ...(e.banc || [])]) if (id) preparerJoueur(X, k, id);
    for (const o of X.sur[k]) if (o.id) X.fam[o.id] = familiarite(J(X, o.id), o.poste);
  });
  if (!X.neutre && X.domicile) X.jour[0] *= 1 + EQ.domicile.bonus;
  /* niveau moyen des joueurs de champ de chaque équipe : les duels se jugent par rapport à l'adversaire ; un niveau faible défend moins bien (plus d'occasions) */
  X.niv = X.sur.map(L => { const v = L.filter(o => o.id && o.poste !== 'G').map(o => note20(J(X, o.id), o.poste)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 8; });
  X.defF = X.niv.map(n => EQ.niveau.defBase + EQ.niveau.defPente * n);
  X.fauteF = X.niv.map(n => 1.25 - 0.025 * n);
  /* les consignes ont un prix en défense : une équipe offensive ou très large se replie moins bien, une équipe prudente ou resserrée mieux */
  X.defF = X.defF.map((f, k) => { const T = X.e[k].T || {}, Dm = EQ.defConsignes; return f * (Dm.mentalite[T.mentalite] || 1) * (Dm.largeur[T.largeur] || 1) * (Dm.pressing[T.pressing] || 1); });
  X.qual = X.niv.map(n => Math.exp(EQ.but.niveauD * (EQ.but.pivot - n)));   // qualité des occasions concédées : un niveau faible défend mal (xG plus forts)
  X.poss = r() < 0.5 ? 0 : 1; X.debut = X.poss; engagement(X, X.poss);
  dire(X, 'debut', -1, null, 'Coup d\'envoi');
  return X;
}
function preparerJoueur(X, k, id){
  const j = J(X, id); if (!j) return;
  const reg = (j.cache && j.cache.reg) || 11;
  X.E[id] = borne(j.energie ?? 100, 30, 100);
  X.fj[id] = borne(1 + X.r.gauss() * (0.02 + (18 - reg) / 14 * 0.06), 0.82, 1.18);
  X.perf[id] = X.perf[id] || {k, min0:null, min1:null, b:0, pd:0, tirs:0, cad:0, xg:0, pas:0, pasOk:0, dri:0, driOk:0, duelsG:0, inter:0, perdus:0, arr:0, enc:0, fautes:0, note:6};
}
function statsVides(){ return {buts:0, tirs:0, cadres:0, xg:0, corners:0, fautes:0, jaunes:0, rouges:0, hj:0, passes:0, passesOk:0, poss:0, pen:0}; }

/* valeur effective d'un attribut en match : forme du jour, jour de l'équipe, familiarité, fatigue (physique) */
function A(X, k, id, cle){
  const j = J(X, id); if (!j) return 5;
  const i = IDX[cle]; let v = j.a[i] * X.fj[id] * X.jour[k];
  const fam = X.fam[id] ?? 1; if (cle !== 'arr' && cle !== 'sor' && cle !== 'mai' && cle !== 'com') v *= 0.55 + 0.45 * fam;
  const e = X.E[id] ?? 100; if (PHYS.has(i)) v *= 1 - D().EQ.fatigue.effet * (1 - e / 100); else if (e < 60) v *= 1 - 0.12 * (60 - e) / 60;
  return v;
}

/* ---------- positions : forme de l'équipe autour du ballon ---------- */
function positions(X){
  const a = X.poss, d = 1 - a, F = D().EQ.forme, Ta = X.e[a].T || {}, Td = X.e[d].T || {}, bx = X.bx, by = X.by;
  const FA = D().FORMATIONS[X.e[a].form] || D().FORMATIONS['4-4-2'], FD = D().FORMATIONS[X.e[d].form] || D().FORMATIONS['4-4-2'];
  const larg = F.largeur[Ta.largeur] || 1, ment = F.mentalite[Ta.mentalite] || 0, bloc = F.bloc[Td.bloc] || 0, mentD = Td.mentalite === 'offensive' ? 4 : Td.mentalite === 'prudente' ? -3 : 0;
  /* défenseurs (repère de l'attaquant) */
  const PD = [], bxD = GX - bx, byD = 68 - by;
  for (const o of X.sur[d]){ if (!o.id) continue; const f = FD[o.s];
    let x, y;
    if (o.poste === 'G'){ x = 4 + Math.max(0, bloc) * 0.35 + Math.max(0, bxD - 60) * 0.12; y = 34 + (byD - 34) * 0.12; }
    else { const dx = bxD - 52.5, lg = D().POSTES[o.poste].ligne; x = borne(f[1] + bloc + (lg === 'D' ? 0 : mentD) + (dx < 0 ? F.decaleDef * 0.62 : F.decaleDef) * dx, lg === 'D' ? 9.5 : lg === 'M' ? 15 : 22, 66); y = borne(34 + (f[2] - 34) * 0.92 + (byD - 34) * F.glisseDef, 2, 66); }
    PD.push({id:o.id, x:GX - x, y:68 - y, poste:o.poste}); }
  /* ligne du hors-jeu : avant-dernier adversaire (gardien compris), au moins la ligne médiane */
  let l1 = 0, l2 = 0; for (const p of PD){ if (p.x > l1){ l2 = l1; l1 = p.x; } else if (p.x > l2) l2 = p.x; }
  const ligne = Math.max(52.5, l2);
  const PA = [];
  for (const o of X.sur[a]){ if (!o.id) continue; const f = FA[o.s];
    if (o.id === X.porteur){ PA.push({id:o.id, x:bx, y:by, poste:o.poste}); continue; }
    let x, y;
    if (o.poste === 'G'){ x = borne(f[3] + Math.max(0, bx - 52.5) * 0.12, 5, 22); y = 34; }
    else { const lg = D().POSTES[o.poste].ligne; x = f[3] + F.decale * (bx - 52.5) + (lg === 'D' ? ment * 0.4 : ment); x = borne(x, 4, Math.min(101, ligne - 0.6)); y = borne(34 + (f[4] - 34) * larg + (by - 34) * F.glisse, 2, 66); }
    PA.push({id:o.id, x, y, poste:o.poste}); }
  /* marquage : près de son but, chaque attaquant dangereux est suivi par le défenseur le plus proche (côté but), plus ou moins serré */
  const libres = PD.filter(q => q.poste !== 'G'), M_ = F.marquage;
  const cibles = PA.filter(q => q.poste !== 'G' && q.x > M_.zone).sort((u, v) => v.x - u.x);
  for (const q of cibles){ let best = null, bd = 1e9; for (const p of libres){ if (p.pris) continue; const dd = (p.x - q.x) ** 2 + (p.y - q.y) ** 2; if (dd < bd){ bd = dd; best = p; } }
    if (!best || bd > M_.rayon * M_.rayon) continue; best.pris = true;
    const dx = GX - q.x, dy = GY - q.y, n = Math.hypot(dx, dy) || 1, w = Math.min(0.95, M_.serre * X.defF[d]) * (0.55 + 0.45 * (A(X, d, best.id, 'mar') + A(X, d, best.id, 'con')) / 40) * (q.id === X.porteur ? 0.5 : 1);
    best.x += (q.x + dx / n * 1.3 - best.x) * w; best.y += (q.y + dy / n * 1.3 - best.y) * w; }
  return {PA, PD, ligne};
}

/* ---------- options du porteur ---------- */
function plusProche(L, x, y, sauf){ let m = 99, p = null; for (const q of L){ if (q.id === sauf) continue; const dd = Math.hypot(q.x - x, q.y - y); if (dd < m){ m = dd; p = q; } } return {d:m, p}; }
function pression(X, PD){
  const d = 1 - X.poss, T = X.e[d].T || {}, {d:dp, p} = plusProche(PD, X.bx, X.by);
  const zone = GX - X.bx;   // position du ballon vue du défenseur
  const ferme = T.pressing === 'fort' ? 6.5 : T.pressing === 'faible' ? (zone < 38 ? 2 : 0.5) : (zone < 72 ? 3 : 1.2);
  const vit = p ? (A(X, d, p.id, 'acc') + A(X, d, p.id, 'vit')) / 20 : 1;
  const de = Math.max(0.6, dp - ferme * (0.6 + 0.4 * vit) * X.defF[d]);
  return {dp, de, p, pr:borne((6.5 - de) / 6.5, 0, 1)};
}
function options(X, P){
  const a = X.poss, d = 1 - a, EQ = D().EQ, T = X.e[a].T || {}, c = X.porteur, bx = X.bx, by = X.by, {PA, PD, ligne} = P;
  const pr = pression(X, PD), O = [], wl = EQ.decision.perte * (EQ.decision.mentalite[T.mentalite] || 1);
  const pas = A(X, a, c, 'pas'), vis = A(X, a, c, 'vis'), san = A(X, a, c, 'san'), Lr = X.niv[d], dF = X.defF[d];
  const perteXT = (x, y) => xT(GX - x, 68 - y) * wl;
  const estG = (X.sur[a].find(o => o.id === c) || {}).poste === 'G';
  const EP = EQ.passe;
  /* passes */
  for (const q of PA){
    if (q.id === c) continue; const dd = Math.hypot(q.x - bx, q.y - by); if (dd < 4 || dd > (estG ? 62 : 46)) continue;
    if (q.poste === 'G' && (pr.pr < 0.5 || bx > 45)) continue;
    let inter = 0; for (const o of PD){ const s = distSeg(o.x, o.y, bx, by, q.x, q.y); if (s.d < 2.8) inter += (2.8 - s.d) / 2.8 * (0.7 + 0.03 * (A(X, d, o.id, 'pla') + A(X, d, o.id, 'mar') - 2 * Lr)) * dF; }
    const m = plusProche(PD, q.x, q.y); let marque = 0; if (m.d < 2.6) marque = (2.6 - m.d) / 2.6 * (1 + 0.03 * (A(X, d, m.p.id, 'mar') - A(X, a, q.id, 'ctl'))) * dF;
    const z = EP.base + EP.pas * (pas - Lr) + EP.vis * (vis - Lr) * (dd > 22 ? 1 : 0.4) + EP.ctl * (A(X, a, q.id, 'ctl') - Lr) - EP.dist * dd - EP.inter * inter - EP.marque * marque + EP.niveau * (X.niv[a] - 10)
      - EP.pression * pr.pr * (1.25 - san / 20) - (dd > 34 ? 0.35 : 0) - EP.zone * Math.max(0, q.x - 70);
    const p = sig(z); let V = xT(q.x, q.y) * (1 + 0.12 * Math.min(1, m.d / 8));
    if (T.passes === 'court'){ if (dd < 20) V *= 1.08; else if (dd > 30) V *= 0.85; } else if (T.passes === 'direct'){ if (dd > 26 && q.x > bx + 8) V *= 1.14; else if (dd < 14) V *= 0.92; }
    const mx = (bx + q.x) / 2, my = (by + q.y) / 2, hj = q.x > ligne - 0.9 && q.x > bx + 5 ? EQ.horsjeuPasse * Math.pow(0.8, X.hjN[a]) * (1.3 - A(X, a, q.id, 'app') / 30) : 0;
    O.push({type:'passe', q, p, hj, U:p * (1 - hj) * V - (1 - p * (1 - hj)) * perteXT(mx, my), lx:mx, ly:my, dd});
  }
  /* ballon en profondeur : seulement s'il y a de l'espace entre la ligne et la zone du gardien */
  const espace = (GX - 13) - ligne;
  if (bx < ligne - 4 && bx > 25 && espace > 8){
    const EP2 = EQ.profondeur, gkD = PD.find(q => q.poste === 'G');
    for (const q of PA){ if (q.id === c || q.x < ligne - 9 || D().POSTES[q.poste].ligne === 'D' || q.poste === 'G') continue;
      const tx = ligne + Math.min(13, espace * 0.6), ty = borne(q.y + (GY - q.y) * 0.25, 8, 60), dd = Math.hypot(tx - bx, ty - by); if (dd > 50) continue;
      const def = plusProche(PD.filter(o => o.poste !== 'G'), q.x, q.y).p, vA = (A(X, a, q.id, 'vit') + A(X, a, q.id, 'acc')) / 2, vD = def ? (A(X, d, def.id, 'vit') + A(X, d, def.id, 'acc')) / 2 : 8;
      const piege = (X.e[d].T || {}).horsjeu === 'oui', sortie = gkD ? 0.03 * (A(X, d, gkD.id, 'sor') - 10) : 0;
      const pOff = borne(EP2.horsjeu + (piege ? EP2.piege : 0) - EP2.app * (A(X, a, q.id, 'app') - 10) * 2 + (def ? 0.01 * (A(X, d, def.id, 'pla') - 10) : 0), 0.05, 0.55);
      const p = sig(EP2.base + EP2.pas * (pas - Lr) + EP2.vis * (vis - Lr) + EP2.vit * (vA - vD) + (1 - dF) * 1.2 - 0.025 * dd + (piege ? 0.25 : 0) - 0.6 * pr.pr - sortie * 3 + EP2.espace * (espace - 20));
      const V = xT(tx, ty) * 1.45 * (tx > 76 ? 1.25 : 1) * Math.pow(0.86, X.hjN[a]);   // après plusieurs hors-jeu, l'équipe s'en méfie
      O.push({type:'profondeur', q, p, pOff, tx, ty, U:(1 - pOff) * p * V - (1 - (1 - pOff) * p) * perteXT((bx + tx) / 2, ty), dd});
    }
  }
  /* dégagement long du gardien */
  if (estG){ const tx = 58 + X.r() * 8; O.push({type:'degagement', p:0.5, U:0.5 * xT(tx, 34) - 0.5 * perteXT(tx, 34) * 0.6, tx}); }
  if (!estG){
    /* conduite ou dribble */
    const ED = EQ.dribble;
    if (pr.de > ED.espace){ const g = Math.min(12, pr.de - 3), nx = Math.min(X.lance > 0 ? GX - 6 : Math.max(bx + 2, ligne + 1), GX - 6, bx + g), ny = by + (GY - by) * 0.12; O.push({type:'conduite', p:0.97, nx, ny, U:0.97 * xT(nx, ny) - 0.03 * perteXT(bx, by)}); }
    else if (pr.p){ const def = pr.p.id, att = A(X, a, c, 'dri') * 0.6 + A(X, a, c, 'agi') * 0.2 + A(X, a, c, 'acc') * 0.2, df = A(X, d, def, 'tac') * 0.6 + A(X, d, def, 'pla') * 0.2 + A(X, d, def, 'vit') * 0.2;
      const p = sig(ED.base + ED.ecart * (att - df) - 0.25 * pr.pr - (bx > 85 ? 0.35 : 0)), nx = Math.min(GX - 5, bx + 7), ny = by + (GY - by) * 0.18;
      O.push({type:'dribble', p, def, nx, ny, U:p * xT(nx, ny) * 1.05 - (1 - p) * perteXT(bx, by)}); }
    /* centre */
    if (bx > 72 && Math.abs(by - GY) > 11){
      const nA = PA.filter(q => q.id !== c && dans(q.x, q.y)).length, nD = PD.filter(q => dans(q.x, q.y)).length, EC = EQ.centre;
      if (nA){ const p = sig(EC.base + EC.cen * (A(X, a, c, 'cen') - Lr) + EC.nombre * (nA - 0.7 * nD * dF) - 0.4 * pr.pr);
        O.push({type:'centre', p, nA, nD, U:p * 0.5 * xG(96, GY, {tete:true}) * 1.4 - (1 - p) * perteXT(94, GY) * 0.5}); }
    }
    /* tir */
    const dg = Math.hypot(GX - bx, GY - by);
    if (dg < 36){ const loin = dg > 18, nb = devant(PD, bx, by), bloc = Math.pow(EQ.xg.bloc, Math.min(3, nb)), g = xG(bx, by, {pression:pr.pr}) * (loin ? 1 + EQ.xg.loin * (A(X, a, c, 'fra') - 10) * 3 : 1);
      const face = X.lance > 0 && nb === 0;
      O.push({type:'tir', p:1, xg:face ? xG(bx, by, {face:true}) : g, bloc, loin, face, U:(face ? xG(bx, by, {face:true}) : g * bloc) * X.qual[d] * EQ.decision.tir + (1 - g) * 0.015 - 0.03 * (loin ? 1 : 0)}); }
    /* temporiser */
    const pg = 1 - (0.22 + (bx > 80 ? 0.33 : 0)) * Math.pow(pr.pr, 1.4) * (1.2 - A(X, a, c, 'ctl') / 25);
    O.push({type:'garder', p:pg, U:pg * xT(bx, by) * 0.95 - (1 - pg) * perteXT(bx, by)});
  }
  return {O, pr};
}
function choisir(X, O){
  const a = X.poss, EQ = D().EQ.decision, dec = A(X, a, X.porteur, 'dec'), T = EQ.temp + EQ.tempDec * (20 - dec);
  let m = -1; for (const o of O) if (o.U > m) m = o.U;
  let s = 0; const w = O.map(o => { const v = Math.exp((o.U - m) / T); s += v; return v; });
  let t = X.r() * s; for (let i = 0; i < O.length; i++){ t -= w[i]; if (t <= 0) return O[i]; } return O[O.length - 1];
}

/* ---------- déroulement ---------- */
function avancer(X, s){ X.t += s; X.stats[X.poss].poss += s; for (const k of [0, 1]) fatiguer(X, k, s); }
function arret(X, s, cle){ X.t += s; if (cle) X.arretMi[X.mi] += D().EQ.temps.arret[cle] ? 1 : 0; }
function fatiguer(X, k, s){
  const F = D().EQ.fatigue, pf = k !== X.poss ? (F.pressing[(X.e[k].T || {}).pressing] || 1) : 1;
  for (const o of X.sur[k]){ if (!o.id) continue; const e = X.E[o.id]; const end = A(X, k, o.id, 'end') / X.fj[o.id];
    const j = J(X, o.id), age = j ? Math.max(0, j.age - 30) * 0.03 : 0;
    X.E[o.id] = Math.max(5, e - F.min * s / 60 * (1.2 - end / 40) * pf * (o.poste === 'G' ? 0.3 : 1) * (1 + age)); }
}
function changerPoss(X, x, y){ X.poss = 1 - X.poss; X.lance = 0; X.bx = borne(GX - x, 2, 103); X.by = borne(68 - y, 1, 67); X.dernierPasseur = null;
  const P = positions(X); X.porteur = plusProche(P.PA.filter(q => q.poste !== 'G' || X.bx < 18), X.bx, X.by).p?.id || X.sur[X.poss].find(o => o.id)?.id; positionner(X); }
function positionner(X){ /* le porteur est au ballon : rien à faire de plus, la forme suit */ }
function engagement(X, k){ X.poss = k; X.bx = 52.5; X.by = 34; X.dernierPasseur = null;
  const L = X.sur[k].filter(o => o.id && (o.poste === 'MC' || o.poste === 'MOC' || o.poste === 'MDC' || o.poste === 'BU')); X.porteur = (L[0] || X.sur[k].find(o => o.id && o.poste !== 'G')).id; }
function remiseGardien(X, k){ X.poss = k; X.bx = 6; X.by = 34; X.dernierPasseur = null; const g = X.sur[k].find(o => o.id && o.poste === 'G'); X.porteur = g ? g.id : X.sur[k].find(o => o.id).id; }

function pas(X){
  if (X.fini) return; X.evNouv = []; X.pasN++;
  const a = X.poss, d = 1 - a, EQ = D().EQ, TT = EQ.temps;
  if (!X.porteur || !X.sur[a].some(o => o.id === X.porteur)) changerPorteur(X);
  if (X.lance > 0) X.lance--;
  const P = positions(X), {O, pr} = options(X, P), o = choisir(X, O), c = X.porteur, pc = X.perf[c];
  if (X.trace) X.trace.push([Math.round(X.t), a, Math.round(X.bx), Math.round(X.by), o.type]);
  if (X.diag){ const g = X.diag[o.type] || (X.diag[o.type] = {n:0, p:0, U:0}); g.n++; g.p += o.p; g.U += o.U; }
  /* faute sous la pression (le défenseur qui presse) */
  if (pr.p && pr.pr > 0.55 && X.r() < EQ.faute.pression * X.fauteF[d] * pr.pr * (X.cartons[pr.p.id] ? 0.4 : 1) * (dans(X.bx, X.by) ? EQ.faute.surface : 1) * (EQ.faute.pressing[(X.e[d].T || {}).pressing] || 1) * (1 + EQ.faute.agr * (A(X, d, pr.p.id, 'agr') - X.niv[d]))){
    avancer(X, 1.5); return faute(X, d, pr.p.id, c, false);
  }
  switch (o.type){
    case 'passe':{
      const dur = TT.passe + TT.passeM * o.dd; avancer(X, dur); X.stats[a].passes++; pc.pas++;
      if (o.hj && X.r() < o.hj){ X.stats[a].hj++; X.hjN[a]++; dire(X, 'horsjeu', a, o.q.id); arret(X, TT.arret.horsjeu); return coupFrancDef(X, o.q.x, o.q.y); }
      if (X.r() < o.p){ X.stats[a].passesOk++; pc.pasOk++; X.dernierPasseur = c; X.porteur = o.q.id; X.bx = o.q.x; X.by = o.q.y; }
      else { pc.perdus++; perte(X, o.lx, o.ly, P); }
      return; }
    case 'profondeur':{
      avancer(X, TT.passe + TT.passeM * o.dd + 1.2); X.stats[a].passes++; pc.pas++;
      if (X.r() < o.pOff){ X.stats[a].hj++; X.hjN[a]++; dire(X, 'horsjeu', a, o.q.id); arret(X, TT.arret.horsjeu); return coupFrancDef(X, P.ligne, o.ty); }
      if (X.r() < o.p){ X.stats[a].passesOk++; pc.pasOk++; X.dernierPasseur = c; X.porteur = o.q.id; X.bx = o.tx; X.by = o.ty; X.lance = 2; return Math.hypot(GX - o.tx, GY - o.ty) < 30 ? faceAFace(X) : undefined; }
      pc.perdus++; perte(X, P.ligne + 3, o.ty, P); return; }
    case 'degagement':{
      avancer(X, 3.2); const L = P.PA.filter(q => q.id !== c && q.x > 40), q = L.sort((u, v) => v.x - u.x)[0];
      const dq = q ? plusProche(P.PD, q.x, q.y).p : null;
      if (q && dq && duelAerien(X, a, q.id, d, dq.id)){ X.porteur = q.id; X.bx = o.tx; X.by = q.y; } else perte(X, o.tx, q ? q.y : 34, P);
      return; }
    case 'conduite':{ avancer(X, TT.conduite); X.bx = o.nx; X.by = o.ny; return; }
    case 'dribble':{
      avancer(X, TT.dribble); pc.dri++;
      if (blessureDuel(X, a, c, d, o.def)) return;
      if (X.r() < o.p){ pc.driOk++; X.bx = o.nx; X.by = o.ny; return; }
      const fx = EQ.faute, pf = fx.duel * X.fauteF[d] * (X.cartons[o.def] ? 0.4 : 1) * (dans(X.bx, X.by) ? fx.surface : 1) * (1 + fx.agr * (A(X, d, o.def, 'agr') - X.niv[d])) * (fx.pressing[(X.e[d].T || {}).pressing] || 1);
      if (X.r() < pf) return faute(X, d, o.def, c, false);
      X.perf[o.def].duelsG++; pc.perdus++; perte(X, X.bx, X.by, P); return; }
    case 'centre':{
      avancer(X, TT.centre); return centre(X, P, o, false); }
    case 'tir':{ avancer(X, TT.tir);
      if (!o.face && X.r() > o.bloc){ X.stats[a].tirs++; pc.tirs++; X.stats[a].contres = (X.stats[a].contres || 0) + 1; if (X.r() < 0.35) return corner(X); return perte(X, Math.min(100, X.bx + 3), X.by, P); }
      return tir(X, c, o.xg, {loin:o.loin, face:o.face}); }
    default:{ avancer(X, 1.8 + X.r() * 1.5); if (X.r() > o.p){ pc.perdus++; perte(X, X.bx, X.by, P); } return; }
  }
}
function changerPorteur(X){ const P = positions(X); X.porteur = plusProche(P.PA, X.bx, X.by).p?.id; }
function perte(X, x, y, P){
  const d = 1 - X.poss, near = plusProche(P.PD, x, y).p; if (near && X.perf[near.id]) X.perf[near.id].inter++;
  if (X.r() < 0.22){ arret(X, D().EQ.temps.arret.touche); }   // ballon sorti : touche
  changerPoss(X, x, y); if (near && X.sur[X.poss].some(o => o.id === near.id)) X.porteur = near.id;
}
function duelAerien(X, a, ida, d, idd){
  const v = (k, id) => A(X, k, id, 'tet') * 0.5 + A(X, k, id, 'sau') * 0.3 + A(X, k, id, 'for') * 0.2, w = X.r() < sig(D().EQ.tete.k * (v(a, ida) - v(d, idd)) * 2);
  if (w) X.perf[ida].duelsG++; else X.perf[idd].duelsG++; return w;
}
function blessureDuel(X, a, ida, d, idd){
  const B = D().EQ.blessure; for (const [k, id] of [[a, ida], [d, idd]]){ const j = J(X, id); if (!j) continue;
    if (X.r() < B.duel * ((j.cache && j.cache.frag) || 10) / 10 * (1.3 - A(X, k, id, 'res') / 40)){ blesser(X, k, id); return k === X.poss ? (perte(X, X.bx, X.by, positions(X)), true) : false; } }
  return false;
}
function faceAFace(X){
  const a = X.poss, d = 1 - a, c = X.porteur, g = gardienDe(X, d);
  avancer(X, 2.2);
  /* le gardien sort ou le défenseur revient */
  if (g && X.r() < 0.18 + 0.02 * (A(X, d, g, 'sor') - 10)){ X.perf[g].arr++; X.stats[d].arrets = (X.stats[d].arrets || 0) + 1; dire(X, 'sortie', d, g, null, `Sortie autoritaire de ${nomJ(J(X, g))}`); return changerPoss(X, 96, X.by); }
  X.bx = Math.min(97, X.bx + 4); X.by = X.by + (GY - X.by) * 0.4;
  return tir(X, c, xG(X.bx, X.by, {face:true}), {face:true});
}
const gardienDe = (X, k) => (X.sur[k].find(o => o.id && o.poste === 'G') || {}).id || null;
function tir(X, id, g, o = {}){
  const a = X.poss, d = 1 - a, EQ = D().EQ, gk = gardienDe(X, d), p = X.perf[id];
  if (!o.penalty) g = Math.min(EQ.xg.max, g * X.qual[d]);
  X.stats[a].tirs++; X.stats[a].xg += g; p.tirs++; p.xg += g;
  if (X.diag){ const t = o.penalty ? 'pen' : o.cf ? 'cf' : o.tete ? 'tete' : o.face ? 'face' : o.loin ? 'loin' : 'tir', q = X.diag['shot_' + t] || (X.diag['shot_' + t] = {n:0, xg:0, b:0}); q.n++; q.xg += g; X._shot = q; }
  const fin = o.penalty ? (A(X, a, id, 'cpa') * 0.5 + A(X, a, id, 'fin') * 0.3 + A(X, a, id, 'san') * 0.2) : o.loin || o.cf ? A(X, a, id, o.cf ? 'cpa' : 'fra') : o.tete ? A(X, a, id, 'tet') : (A(X, a, id, 'fin') * 0.8 + A(X, a, id, 'san') * 0.2);
  const arr = gk ? A(X, d, gk, 'arr') * (o.tete ? 0.8 : 1) + (o.tete && gk ? A(X, d, gk, 'sor') * 0.2 : 0) : 3;
  let pG;
  if (o.penalty) pG = borne(EQ.penalty.base + EQ.penalty.ecart * (fin - arr), 0.5, 0.9);
  else pG = borne(g * Math.exp(EQ.but.fin * (fin - 10) - EQ.but.gardien * (arr - 10)) * (1 + EQ.but.niveauG * (11 - arr)), 0.003, 0.92);
  const cadre = borne(0.42 + 1.5 * g + 0.012 * (fin - 10), 0.25, 0.95);
  if (X.r() < pG){ X.stats[a].cadres++; p.cad++; if (X.diag) X._shot.b++; return but(X, a, id, o); }
  if (X.r() < (cadre - pG) / (1 - pG)){
    X.stats[a].cadres++; p.cad++; if (gk){ X.perf[gk].arr++; } X.stats[d].arrets = (X.stats[d].arrets || 0) + 1;
    if (o.penalty){ dire(X, 'pen_rate', a, id, gk); arret(X, 10); return remiseGardien(X, d); }
    if (g > 0.12 || X.rt() < 0.3) dire(X, 'arret', a, id, gk);
    const u = X.r();
    if (u < 0.3){ avancer(X, 1); return corner(X); }
    if (u < 0.45 && !o.cf){ /* rebond */ X.bx = 92; X.by = 34 + (X.r() - 0.5) * 20; const P = positions(X); X.porteur = plusProche(P.PA, X.bx, X.by).p?.id; return; }
    arret(X, 6); return remiseGardien(X, d);
  }
  if (X.r() < 0.05) dire(X, 'poteau', a, id);
  if (o.penalty) dire(X, 'pen_rate', a, id, gk);
  arret(X, D().EQ.temps.arret.sortie); remiseGardien(X, d);
}
function but(X, a, id, o){
  const d = 1 - a; X.score[a]++; X.stats[a].buts++; X.perf[id].b++;
  const gk = gardienDe(X, d); if (gk) X.perf[gk].enc++;
  for (const q of X.sur[d]) if (q.id && D().POSTES[q.poste].ligne === 'D') X.perf[q.id].enc = (X.perf[q.id].enc || 0) + 0.34;
  const pd = X.dernierPasseur && X.dernierPasseur !== id && !o.penalty && !o.cf ? X.dernierPasseur : null; if (pd) X.perf[pd].pd++;
  const cle = o.penalty ? 'but_pen' : o.cf ? 'but_cf' : o.tete ? 'but_tete' : o.loin ? 'but_loin' : 'but';
  dire(X, cle, a, id, null, null, {but:true, pd, score:X.score.slice()});
  arret(X, D().EQ.temps.arret.but, 'but'); engagement(X, d);
}
function centre(X, P, o, cpa){
  const a = X.poss, d = 1 - a, c = X.porteur;
  const att = P.PA.filter(q => q.id !== c && dans(q.x, q.y)), def = P.PD.filter(q => dans(q.x, q.y) && q.poste !== 'G');
  if (!(X.r() < o.p) || !att.length){ X.perf[c].perdus++; const gk = gardienDe(X, d); if (gk && X.r() < 0.35 + 0.03 * (A(X, d, gk, 'sor') - 10)){ X.perf[gk].arr++; return remiseGardien(X, d); }
    if (X.r() < 0.28) return corner(X); return perte(X, 90, GY + (X.r() - 0.5) * 30, P); }
  const v = (k, id) => A(X, k, id, 'tet') * 0.5 + A(X, k, id, 'sau') * 0.25 + A(X, k, id, 'app') * 0.25;
  const q = att.sort((u, w) => v(a, w.id) - v(a, u.id))[0], m = def.length ? plusProche(def, q.x, q.y).p : null;
  if (m && !duelAerien(X, a, q.id, d, m.id)){ if (X.r() < 0.3) return corner(X); return perte(X, 92, q.y, P); }
  X.dernierPasseur = c; X.porteur = q.id; X.bx = 95 + X.r() * 3; X.by = GY + (X.r() - 0.5) * 12;
  const tete = X.r() < 0.72; avancer(X, 0.8);
  return tir(X, q.id, xG(X.bx, X.by, {tete, pression:m ? 0.45 : 0.15}), {tete});
}
function corner(X){
  const a = X.poss, EQ = D().EQ; X.stats[a].corners++; arret(X, EQ.temps.arret.corner);
  const tir_ = tireur(X, a, 'corner'); X.porteur = tir_; X.bx = 104; X.by = X.r() < 0.5 ? 1 : 67;
  const P = positions(X), nA = Math.min(6, 2 + P.PA.filter(q => D().POSTES[q.poste].ligne !== 'M' || q.poste === 'MC').length / 3), nD = 7;
  const p = sig(-0.4 + 0.12 * (A(X, a, tir_, 'cpa') - 10));
  /* les grands montent : on compte les meilleurs de la tête */
  const L = X.sur[a].filter(o => o.id && o.id !== tir_ && o.poste !== 'G').map(o => ({id:o.id, x:96, y:34, poste:o.poste})).sort((u, w) => (A(X, a, w.id, 'tet') + A(X, a, w.id, 'sau')) - (A(X, a, u.id, 'tet') + A(X, a, u.id, 'sau'))).slice(0, Math.round(nA));
  return centre(X, {PA:[...L, {id:tir_, x:104, y:X.by, poste:'X'}], PD:P.PD.map(q => ({...q, x:Math.max(q.x, 90), y:34 + (q.y - 34) * 0.4})).slice(0, nD)}, {p}, true);
}
function tireur(X, k, type){ const t = X.e[k].tireurs || {}, id = t[type]; if (id && X.sur[k].some(o => o.id === id)) return id;
  const L = X.sur[k].filter(o => o.id && o.poste !== 'G'); return L.sort((u, w) => A(X, k, w.id, 'cpa') - A(X, k, u.id, 'cpa'))[0].id; }

/* ---------- fautes, cartons, coups francs ---------- */
function faute(X, k, fautif, victime, grave){
  const a = 1 - k, EQ = D().EQ, F = EQ.faute; X.stats[k].fautes++; X.perf[fautif].fautes++;
  if (blessureDuel(X, a, victime, k, fautif)) return;
  if (X.r() < D().EQ.blessure.faute * ((J(X, victime).cache || {}).frag || 10) / 10) blesser(X, a, victime);
  const bx = X.bx, by = X.by, enSurface = dans(bx, by), occasion = bx > 70 && Math.abs(by - GY) < 22;
  let carton = null;
  if (X.r() < F.rouge * (1 + 0.08 * (A(X, k, fautif, 'agr') - X.niv[k])) + (occasion && enSurface ? 0.06 : 0)) carton = 'r';
  else if (X.r() < (F.jaune + F.jauneAgr * (A(X, k, fautif, 'agr') - X.niv[k]) + (occasion ? 0.12 : 0) + (X.t > 4800 ? 0.05 : 0)) * (X.cartons[fautif] ? 0.35 : 1)) carton = 'j';
  dire(X, 'faute', k, fautif, null, null, {faute:true});
  if (carton) sanction(X, k, fautif, carton);
  if (!X.sur[a].some(o => o.id === X.porteur)) changerPorteur(X);
  if (enSurface) return penalty(X);
  arret(X, EQ.temps.arret.faute, 'faute');
  return coupFranc(X);
}
function sanction(X, k, id, c){
  const prec = X.cartons[id]; X.stats[k].jaunes += c === 'j' ? 1 : 0;
  if (c === 'j' && prec === 'j'){ X.cartons[id] = 'jr'; X.stats[k].rouges++; dire(X, 'second', k, id, null, null, {carton:'jr'}); exclure(X, k, id); }
  else if (c === 'r'){ X.cartons[id] = (prec || '') + 'r'; X.stats[k].rouges++; dire(X, 'rouge', k, id, null, null, {carton:'r'}); exclure(X, k, id); }
  else { X.cartons[id] = 'j'; dire(X, 'jaune', k, id, null, null, {carton:'j'}); }
}
function exclure(X, k, id){ const o = X.sur[k].find(q => q.id === id); if (o){ o.id = null; X.perf[id].min1 = minute(X); } X.exclus[k].push(id); if (X.porteur === id) changerPorteur(X);
  /* le gardien exclu : un joueur de champ va dans les buts (ou un remplaçant) */
  if (o && o.poste === 'G') gardienDeSecours(X, k);
  if (X.sur[k].filter(q => q.id).length < D().EQ.feuille.minimum){ X.forfait = k; terminer(X); } }
function gardienDeSecours(X, k){ const o = X.sur[k].find(q => q.poste === 'G'); const b = X.banc[k].find(id => J(X, id) && J(X, id).poste === 'G');
  const cand = X.sur[k].filter(q => q.id && q !== o).sort((u, w) => note20(J(X, w.id), 'G') - note20(J(X, u.id), 'G'))[0];
  if (b && cand){ remplacer(X, k, cand.id, b, 'G'); const c2 = X.sur[k].find(q => q.id === b); if (c2 && c2 !== o){ c2.id = null; o.id = b; X.fam[b] = 1; } return; }
  if (cand){ o.id = cand.id; cand.id = null; X.fam[o.id] = familiarite(J(X, o.id), 'G'); } }
function coupFranc(X){
  const a = X.poss, bx = X.bx, by = X.by, dg = Math.hypot(GX - bx, GY - by);
  if (dg < 30 && Math.abs(by - GY) < 18){ const t = tireur(X, a, 'cf'); X.porteur = t;
    if (X.r() < 0.62){ const g = 0.055 * Math.exp(0.09 * (A(X, a, t, 'cpa') - 10)) * (1 - (dg - 18) / 30); return tir(X, t, borne(g, 0.015, 0.14), {cf:true}); } }
  if (bx > 66){ const t = tireur(X, a, 'cf'); X.porteur = t; const P = positions(X); return centre(X, P, {p:sig(-0.2 + 0.12 * (A(X, a, t, 'cpa') - 10))}, true); }
}
function coupFrancDef(X, x, y){ changerPoss(X, x, y); }
function penalty(X){
  const a = X.poss, EQ = D().EQ; X.stats[a].pen++; arret(X, EQ.temps.arret.penalty); const t = tireur(X, a, 'pen'); X.porteur = t; X.bx = 94; X.by = GY;
  return tir(X, t, 0.76, {penalty:true});
}
function blesser(X, k, id){
  const j = J(X, id); if (!j || X.blessures.some(b => b.id === id)) return;
  const B = D().BLESSURES, b = X.r.pondere ? X.r.pondere(B.map(x => [x, x[3]])) : B[0];
  X.blessures.push({id, k, nom:b[0], jours:X.r.ent(b[1], b[2]), min:minute(X)}); dire(X, 'blessure', k, id); arret(X, D().EQ.temps.arret.blessure, 'blessure');
  /* remplacement immédiat si possible, sinon il reste diminué */
  const r = remplacantPour(X, k, id, true); if (r) remplacer(X, k, id, r); else X.E[id] = Math.min(X.E[id], 35);
}

/* ---------- remplacements (libres : un joueur remplacé peut revenir) ---------- */
function remplacantPour(X, k, sortant, force){
  const o = X.sur[k].find(q => q.id === sortant); if (!o) return null;
  /* un joueur déjà sorti ne revient que si on en a besoin (blessure) : remplacements libres, mais pas d'allers-retours */
  const L = X.banc[k].filter(id => J(X, id) && !X.blessures.some(b => b.id === id) && !X.exclus[k].includes(id) && (X.E[id] ?? 100) > 50 && (force || !X.sortis[k].includes(id)));
  if (!L.length) return null;
  return L.map(id => [id, niveauA(J(X, id), o.poste) * (0.6 + 0.4 * (X.E[id] ?? 100) / 100)]).sort((u, w) => w[1] - u[1])[0][0];
}
function remplacer(X, k, sort, entre){
  const o = X.sur[k].find(q => q.id === sort); if (!o) return;
  o.id = entre; X.fam[entre] = familiarite(J(X, entre), o.poste); X.banc[k] = X.banc[k].filter(id => id !== entre);
  if (!X.blessures.some(b => b.id === sort)) X.banc[k].push(sort);   // remplacement libre : il pourra revenir
  X.sortis[k].push(sort); X.changements[k]++;
  if (X.perf[entre].min0 == null) X.perf[entre].min0 = minute(X); X.perf[sort].min1 = minute(X);
  if (X.porteur === sort) X.porteur = entre;
  dire(X, 'changement', k, sort, entre); arret(X, 8, 'changement');
}
function changementsAuto(X){
  const m = minute(X);
  for (const k of [0, 1]){
    if (m < 55 || m > 88 || X.changements[k] >= 3) continue; const e = X.e[k]; if (e.manuel) continue;
    const fat = X.sur[k].filter(o => o.id && o.poste !== 'G').map(o => [o, X.E[o.id] * (0.5 + 0.5 * niveauA(J(X, o.id), o.poste) / 12)]).sort((u, w) => u[1] - w[1])[0];
    if (!fat) continue; const [o, v] = fat, seuil = m > 75 ? 72 : m > 65 ? 64 : 56;
    if (X.E[o.id] > seuil) continue; const r = remplacantPour(X, k, o.id); if (!r) continue;
    const gain = niveauA(J(X, r), o.poste) * (X.E[r] / 100) - niveauA(J(X, o.id), o.poste) * (X.E[o.id] / 100) * (1 - 0.3 * (1 - X.E[o.id] / 100));
    if (gain > -1.2 || X.E[o.id] < 45) remplacer(X, k, o.id, r);
  }
}

/* ---------- temps ---------- */
const minute = X => Math.min(X.mi === 1 ? 45 : 90, Math.floor(X.t / 60) + 1);
function temps(X){
  if (X.fini) return;
  if (X.mi === 1 && X.t >= X.fin1 + additionnel(X, 1) * 60){ X.mi = 2; X.add1 = additionnel(X, 1); X.t = X.fin1; dire(X, 'mi', -1, null, null, 'Mi-temps');
    for (const k of [0, 1]) for (const o of X.sur[k]) if (o.id) X.E[o.id] = Math.min(100, X.E[o.id] + 4); engagement(X, 1 - X.debut); return; }
  if (X.mi === 2 && X.t >= X.fin2 + additionnel(X, 2) * 60){ X.add2 = additionnel(X, 2); terminer(X); }
}
const additionnel = (X, mi) => Math.min(7, 1 + Math.round(X.arretMi[mi] * 0.45));
function terminer(X){
  if (X.fini) return; X.fini = true;
  if (X.forfait != null){ X.score[X.forfait] = 0; X.score[1 - X.forfait] = Math.max(3, X.score[1 - X.forfait]); }
  for (const k of [0, 1]) for (const o of X.sur[k]) if (o.id && X.perf[o.id].min1 == null) X.perf[o.id].min1 = 90;
  notes(X); dire(X, 'fin', -1, null, null, 'Fin du match');
}
/* état du match : en fin de rencontre, celui qui mène gère, celui qui est mené prend des risques (l'adjoint ajuste la mentalité) */
function etatMatch(X){
  if (!X.T0) X.T0 = X.e.map(e => e.T.mentalite || 'equilibre');
  const m = minute(X); if (X.mi < 2 || m < 68) return;
  for (const k of [0, 1]){ const diff = X.score[k] - X.score[1 - k], T = X.e[k].T;
    T.mentalite = diff === 0 ? X.T0[k] : diff > 0 && diff <= 2 ? 'prudente' : diff < 0 && diff >= -2 ? 'offensive' : X.T0[k]; }
}
function jouer(X){ let n = 0; while (!X.fini && n++ < 20000){ pas(X); if (X.pasN % 25 === 0){ changementsAuto(X); etatMatch(X); } temps(X); } if (!X.fini) terminer(X); return X; }

/* ---------- notes des joueurs ---------- */
function notes(X){
  for (const [id, p] of Object.entries(X.perf)){
    if (p.min0 == null && !X.e[p.k].tit.includes(id)) continue; if (p.min0 == null) p.min0 = 0;
    const j = J(X, id), poste = (X.sur[p.k].find(o => o.id === id) || {}).poste || j.poste, lg = D().POSTES[poste] ? D().POSTES[poste].ligne : 'M';
    let n = 6 + p.b * 0.8 + p.pd * 0.5 + p.pasOk * 0.012 - (p.pas - p.pasOk) * 0.03 + p.driOk * 0.08 + p.duelsG * 0.07 + p.inter * 0.05 - p.perdus * 0.035 + p.cad * 0.08;
    if (lg === 'G') n += p.arr * 0.28 - p.enc * 0.4; else if (lg === 'D') n -= (p.enc || 0) * 0.35;
    const k = p.k, diff = X.score[k] - X.score[1 - k]; n += borne(diff, -3, 3) * 0.12;
    const c = X.cartons[id]; if (c === 'j') n -= 0.3; else if (c) n -= 1.4;
    if (X.blessures.some(b => b.id === id)) n -= 0.1;
    p.note = Math.round(borne(n, 3, 9.8) * 10) / 10;
  }
}

/* ---------- textes ---------- */
const nomJ = j => j ? `${j.p} ${j.n}` : '?';
function dire(X, cle, k, id, id2, txt, extra){
  const T = D().TEXTES[cle];
  let s = txt;
  if (!s && T && X.avecTexte){ s = X.rt.choix ? X.rt.choix(T) : T[0]; s = s.replace('{j}', nomJ(J(X, id))).replace('{g}', nomJ(J(X, id2))).replace('{e}', nomJ(J(X, id2))); }
  const ev = {min:minute(X), t:Math.round(X.t), k, type:cle, j:id || null, j2:id2 || null, txt:s || '', ...(extra || {})};
  if (cle === 'changement'){ ev.j = id2; ev.j2 = id; ev.txt = X.avecTexte ? `${nomJ(J(X, id2))} remplace ${nomJ(J(X, id))}` : ''; }
  if (ev.min > 45 && X.mi === 1) ev.plus = ev.min - 45;
  X.ev.push(ev); X.evNouv.push(ev);
}

/* ---------- résultat ---------- */
function resume(X){
  return {score:X.score.slice(), stats:X.stats.map(s => ({...s, xg:Math.round(s.xg * 100) / 100, poss:0})), poss:Math.round(100 * X.stats[0].poss / ((X.stats[0].poss + X.stats[1].poss) || 1)),
    ev:X.ev.filter(e => e.type !== 'debut' && e.type !== 'fin' && e.type !== 'faute' && e.type !== 'arret' && e.type !== 'horsjeu' && e.type !== 'poteau' && e.type !== 'sortie' || e.but),
    perf:Object.fromEntries(Object.entries(X.perf).filter(([, p]) => p.min0 != null).map(([id, p]) => [id, {k:p.k, b:p.b, pd:p.pd, note:p.note, min:Math.max(0, (p.min1 ?? 90) - (p.min0 || 0)), tit:X.e[p.k].tit.includes(id) ? 1 : 0}])),
    cartons:{...X.cartons}, blessures:X.blessures.map(b => ({id:b.id, k:b.k, nom:b.nom, jours:b.jours})), forfait:X.forfait ?? null, add:[X.add1 || 0, X.add2 || 0], detaille:true};
}

/* ---------- niveau d'une équipe de match (moteur rapide, prévisions) ---------- */
function niveauEquipe(M, e){
  const F = D().FORMATIONS[e.form] || D().FORMATIONS['4-4-2']; let s = 0, n = 0;
  F.forEach((f, i) => { const j = M.joueurs[e.tit[i]]; if (!j) return; const w = f[0] === 'G' ? 1.6 : 1; s += niveauA(j, f[0]) * w * (0.75 + 0.25 * (j.energie ?? 100) / 100); n += w; });
  const manque = F.length - e.tit.filter(id => M.joueurs[id]).length;
  return n ? s / n - manque * 0.9 : 0;
}
/* moteur rapide : mêmes sorties que le moteur détaillé (score, buteurs, cartons, blessures, notes approximatives) */
function rapide(M, e0, e1, graine, opts = {}){
  const r = hasard(graine), R = D().RAPIDE, n0 = niveauEquipe(M, e0), n1 = niveauEquipe(M, e1), moy = (n0 + n1) / 2;
  const dom = opts.domicile === false || opts.neutre ? 0 : R.dom;
  const gam = () => { const k = 1 / R.disp; let s = 0; for (let i = 0; i < Math.round(k); i++) s -= Math.log(r() || 1e-9); return s / Math.round(k); };   // gamma de moyenne 1
  const lam = [Math.exp(R.a + R.b * (n0 - n1) + dom / 2 + R.niveau * (moy - 10)) * gam(), Math.exp(R.a + R.b * (n1 - n0) - dom / 2 + R.niveau * (moy - 10)) * gam()];
  const pois = l => { let L = Math.exp(-l), k = 0, p = 1; do { k++; p *= r(); } while (p > L && k < 25); return k - 1; };
  const score = lam.map(pois), ev = [], perf = {}, cartons = {}, blessures = [];
  [e0, e1].forEach((e, k) => {
    const F = D().FORMATIONS[e.form] || D().FORMATIONS['4-4-2'], ids = e.tit.filter(id => M.joueurs[id]);
    ids.forEach(id => { perf[id] = {k, b:0, pd:0, note:6, min:90, tit:1}; });
    const poidsBut = ids.map((id, i) => { const p = F[i] ? F[i][0] : 'MC', lg = D().POSTES[p].ligne; return [id, (lg === 'A' ? 5 : lg === 'M' ? 2.2 : lg === 'D' ? 0.6 : 0) * (0.5 + at(M.joueurs[id], 'fin') / 20)]; }).filter(x => x[1] > 0);
    for (let i = 0; i < score[k]; i++){ const id = r.pondere(poidsBut), pd = r() < 0.6 ? r.pondere(poidsBut.filter(x => x[0] !== id).map(x => [x[0], x[1] + 1.5])) : null;
      perf[id].b++; if (pd) perf[pd].pd++; ev.push({min:r.ent(1, 90), k, type:'but', j:id, pd, but:true}); }
    for (const id of ids){ const j = M.joueurs[id]; if (r() < 0.12 + 0.012 * (at(j, 'agr') - 10)){ cartons[id] = r() < 0.06 ? 'jr' : 'j'; ev.push({min:r.ent(10, 90), k, type:cartons[id] === 'j' ? 'jaune' : 'second', j:id, carton:cartons[id]}); }
      else if (r() < 0.006) { cartons[id] = 'r'; ev.push({min:r.ent(10, 90), k, type:'rouge', j:id, carton:'r'}); }
      if (r() < 0.022 * ((j.cache && j.cache.frag) || 10) / 10){ const B = D().BLESSURES, b = r.pondere(B.map(x => [x, x[3]])); blessures.push({id, k, nom:b[0], jours:r.ent(b[1], b[2])}); } }
    const diff = score[k] - score[1 - k]; for (const id of ids) perf[id].note = Math.round(borne(6 + diff * 0.15 + perf[id].b * 0.9 + perf[id].pd * 0.5 + r.gauss() * 0.45 - (cartons[id] ? 0.3 : 0), 3.5, 9.5) * 10) / 10;
  });
  ev.sort((a, b) => a.min - b.min);
  return {score, stats:null, poss:null, ev, perf, cartons, blessures, forfait:null, detaille:false};
}

root.DMM = {hasard, melange, borne, sig, at, note20, familiarite, niveauA, xT, xG, creerMatch, pas, jouer, temps, changementsAuto, remplacer, resume, niveauEquipe, rapide, positions, minute, nomJ};
})(typeof window !== 'undefined' ? window : globalThis);
