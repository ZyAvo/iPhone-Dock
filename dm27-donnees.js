// mon-ecran-version: b61dfd39
/* DM27 (v184) — District Manager 27 : données du jeu. Clubs et poules réels du District du Tarn (saison 2026-2027, composition
   validée par le Comité Directeur le 17/07/2026) et la poule D de Régional 3 Occitanie où jouent quatre clubs tarnais.
   Les joueurs, dirigeants et arbitres sont inventés. Pas d'affichage ici : window.DMD. */
(function(root){
'use strict';

/* ---------- Pyramide (règlements du District du Tarn, AG d'été 2026 ; R3 = plafond du jeu) ---------- */
const DIVISIONS = [
  {id:'R3', nom:'Régional 3', court:'R3', ligue:true, niveau:13.4, ecart:0.75, poules:['D'], taille:12},
  {id:'D1', nom:'Départemental 1', court:'D1', niveau:11.7, ecart:0.75, poules:['U'], taille:10},
  {id:'D2', nom:'Départemental 2', court:'D2', niveau:10.1, ecart:0.75, poules:['A', 'B'], taille:10},
  {id:'D3', nom:'Départemental 3', court:'D3', niveau:8.6, ecart:0.75, poules:['A', 'B', 'C'], taille:10},
  {id:'D4', nom:'Départemental 4', court:'D4', niveau:7.0, ecart:0.75, poules:['A', 'B', 'C', 'D'], taille:10},
];
/* montées et descentes (article 2, saison 2026-2027) : hypothèse d'une montée de D1 en R3 et aucune descente de R3 ;
   une descente de plus par division pour chaque club tarnais qui descend de R3. D4 : montées selon le nombre de poules. */
const MONTEES = {
  R3:{monte:0, descend:2},                      // plafond du jeu : le champion reste ; deux derniers relégués (R3 : 8 poules de 12)
  D1:{monte:1, descend:2},
  D2:{monte:1, seconds:1, descend:2},           // par poule : premier, puis meilleur second des deux poules ; deux derniers de chaque poule
  D3:{monte:1, seconds:2, descend:2},
  D4:{monte:1, secondsParPoules:{3:2, 4:3, 5:4}},
};
const POINTS = {victoire:3, nul:1, defaite:0, forfait:-1};

/* ---------- Joueurs ---------- */
/* [code, nom, groupe] : 1 à 20 */
const ATTRS = [
  ['pas','Passe','Technique'], ['ctl','Contrôle','Technique'], ['dri','Dribble','Technique'], ['cen','Centres','Technique'], ['fin','Finition','Technique'],
  ['tet','Jeu de tête','Technique'], ['fra','Frappe de loin','Technique'], ['tac','Tacle','Technique'], ['mar','Marquage','Technique'], ['cpa','Coups de pied arrêtés','Technique'],
  ['vis','Vision du jeu','Mental'], ['dec','Décisions','Mental'], ['pla','Placement','Mental'], ['app','Appels de balle','Mental'], ['san','Sang-froid','Mental'],
  ['agr','Agressivité','Mental'], ['cou','Courage','Mental'], ['equi','Travail d\'équipe','Mental'], ['det','Détermination','Mental'], ['con','Concentration','Mental'], ['lea','Leadership','Mental'],
  ['vit','Vitesse','Physique'], ['acc','Accélération','Physique'], ['end','Endurance','Physique'], ['for','Puissance','Physique'], ['sau','Détente','Physique'], ['agi','Agilité','Physique'], ['res','Robustesse','Physique'],
  ['arr','Arrêts','Gardien'], ['sor','Sorties','Gardien'], ['mai','Jeu au pied','Gardien'], ['com','Commandement','Gardien'],
];
const POSTES = {
  G:{nom:'Gardien', court:'G', ligne:'G'}, DC:{nom:'Défenseur central', court:'DC', ligne:'D'}, DG:{nom:'Latéral gauche', court:'DG', ligne:'D'}, DD:{nom:'Latéral droit', court:'DD', ligne:'D'},
  MDC:{nom:'Milieu défensif', court:'MDC', ligne:'M'}, MC:{nom:'Milieu central', court:'MC', ligne:'M'}, MG:{nom:'Milieu gauche', court:'MG', ligne:'M'}, MD:{nom:'Milieu droit', court:'MD', ligne:'M'},
  MOC:{nom:'Meneur de jeu', court:'MOC', ligne:'M'}, AG:{nom:'Ailier gauche', court:'AG', ligne:'A'}, AD:{nom:'Ailier droit', court:'AD', ligne:'A'}, BU:{nom:'Avant-centre', court:'BU', ligne:'A'},
};
/* poids des attributs dans la note de chaque poste (les autres comptent 1) */
const POIDS = {
  G:{arr:6, sor:4, mai:2, com:3, pla:3, con:2, san:2, sau:2, agi:2, dec:2},
  DC:{tac:5, mar:5, tet:4, pla:5, for:3, sau:3, con:3, dec:2, vit:2, cou:2, pas:1},
  DG:{tac:4, mar:3, pla:3, vit:4, acc:3, end:4, cen:3, pas:2, dec:2, equi:2},
  DD:{tac:4, mar:3, pla:3, vit:4, acc:3, end:4, cen:3, pas:2, dec:2, equi:2},
  MDC:{tac:4, mar:3, pla:4, pas:4, dec:3, end:3, equi:3, con:2, for:2, vis:2},
  MC:{pas:5, vis:4, dec:4, ctl:3, end:3, equi:3, pla:2, tac:2, fra:1, dri:1},
  MG:{cen:4, dri:3, vit:4, acc:3, end:3, pas:3, app:2, ctl:2, equi:2, fin:1},
  MD:{cen:4, dri:3, vit:4, acc:3, end:3, pas:3, app:2, ctl:2, equi:2, fin:1},
  MOC:{pas:4, vis:5, dri:3, ctl:4, dec:4, fra:3, app:2, fin:2, san:2, agi:2},
  AG:{dri:5, vit:4, acc:4, cen:3, fin:3, app:3, ctl:2, agi:2, san:1},
  AD:{dri:5, vit:4, acc:4, cen:3, fin:3, app:3, ctl:2, agi:2, san:1},
  BU:{fin:6, app:5, tet:3, san:4, ctl:3, vit:3, acc:3, for:2, dri:2, dec:2},
};
/* postes voisins : un joueur y garde 85 % de son niveau (75 % pour un voisin de voisin, 55 % ailleurs, 20 % dans les buts) */
const VOISINS = {G:[], DC:['MDC', 'DG', 'DD'], DG:['DC', 'MG'], DD:['DC', 'MD'], MDC:['DC', 'MC'], MC:['MDC', 'MOC', 'MG', 'MD'], MG:['MC', 'DG', 'AG'], MD:['MC', 'DD', 'AD'],
  MOC:['MC', 'BU', 'AG', 'AD'], AG:['MG', 'BU', 'MOC'], AD:['MD', 'BU', 'MOC'], BU:['MOC', 'AG', 'AD']};
/* répartition de l'effectif généré (16 joueurs : 11 + 3 remplaçants + 2) */
const EFFECTIF = ['G', 'G', 'DC', 'DC', 'DC', 'DG', 'DD', 'MDC', 'MC', 'MC', 'MG', 'MD', 'MOC', 'AG', 'AD', 'BU', 'BU'];
const METIERS = ['Étudiant', 'Maçon', 'Électricien', 'Plombier', 'Commercial', 'Infirmier', 'Agriculteur', 'Boulanger', 'Agent de production', 'Cariste', 'Professeur',
  'Mécanicien', 'Pompier', 'Cuisinier', 'Comptable', 'Technicien', 'Chauffeur', 'Menuisier', 'Employé de mairie', 'Kiné', 'Lycéen', 'Intérimaire', 'Paysagiste', 'Livreur'];
const BLESSURES = [['Coup à la cheville', 3, 9, 30], ['Contracture', 5, 12, 24], ['Entorse de la cheville', 12, 30, 14], ['Élongation', 10, 21, 14], ['Déchirure musculaire', 21, 45, 7],
  ['Genou touché', 14, 40, 5], ['Commotion', 7, 14, 3], ['Rupture des ligaments croisés', 150, 220, 0.6]];

/* ---------- Systèmes de jeu : pour chaque poste, position sans le ballon puis avec (mètres ; 0 = propre but, terrain 105 × 68) ---------- */
const FORMATIONS = {
  '4-4-2':[['G',4,34,9,34], ['DG',21,8,36,5], ['DC',17,26,27,25], ['DC',17,42,27,43], ['DD',21,60,36,63], ['MG',38,9,60,7], ['MC',34,28,51,28], ['MC',34,40,49,40], ['MD',38,59,60,61], ['BU',52,29,79,28], ['BU',54,40,81,40]],
  '4-3-3':[['G',4,34,9,34], ['DG',21,8,37,5], ['DC',17,26,27,25], ['DC',17,42,27,43], ['DD',21,60,37,63], ['MDC',30,34,44,34], ['MC',37,23,56,23], ['MC',37,45,56,45], ['AG',49,10,80,8], ['BU',54,34,83,34], ['AD',49,58,80,60]],
  '4-2-3-1':[['G',4,34,9,34], ['DG',21,8,37,5], ['DC',17,26,27,25], ['DC',17,42,27,43], ['DD',21,60,37,63], ['MDC',31,27,45,27], ['MDC',31,41,45,41], ['MG',43,10,70,8], ['MOC',45,34,67,34], ['MD',43,58,70,60], ['BU',54,34,83,34]],
  '3-5-2':[['G',4,34,9,34], ['DC',18,19,30,16], ['DC',15,34,25,34], ['DC',18,49,30,52], ['MG',34,6,60,5], ['MDC',30,34,44,34], ['MC',37,23,54,24], ['MC',37,45,54,44], ['MD',34,62,60,63], ['BU',51,28,80,28], ['BU',51,40,80,40]],
  '5-3-2':[['G',4,34,9,34], ['DG',19,6,54,4], ['DC',15,20,27,20], ['DC',13,34,25,34], ['DC',15,48,27,48], ['DD',19,62,54,64], ['MC',34,22,56,22], ['MC',32,34,50,34], ['MC',34,46,56,46], ['BU',50,28,81,28], ['BU',50,40,81,40]],
};
/* consignes d'équipe : [valeur, libellé] ; la première est celle de départ */
const CONSIGNES = {
  mentalite:{nom:'Mentalité', v:[['equilibre', 'Équilibrée'], ['prudente', 'Prudente'], ['offensive', 'Offensive']]},
  bloc:{nom:'Hauteur du bloc', v:[['median', 'Médian'], ['bas', 'Bas'], ['haut', 'Haut']]},
  pressing:{nom:'Pressing', v:[['moyen', 'Moyen'], ['faible', 'Faible'], ['fort', 'Fort']]},
  passes:{nom:'Jeu de passes', v:[['mixte', 'Mixte'], ['court', 'Court'], ['direct', 'Direct']]},
  largeur:{nom:'Largeur', v:[['normale', 'Normale'], ['resserree', 'Resserrée'], ['large', 'Large']]},
  horsjeu:{nom:'Piège du hors-jeu', v:[['non', 'Non'], ['oui', 'Oui']]},
  /* v188 : coups de pied arrêtés */
  corners:{nom:'Corners', cpa:true, v:[['auto', 'Variés'], ['premier', 'Premier poteau'], ['second', 'Second poteau'], ['court', 'Joués à deux']]},
  coupsFrancs:{nom:'Coups francs', cpa:true, v:[['auto', 'Au choix du tireur'], ['frappe', 'Frappe directe'], ['centre', 'Centre'], ['court', 'Joués court']]},
  montee:{nom:'Montée sur CPA', cpa:true, v:[['normale', '4 ou 5 joueurs'], ['peu', '3 joueurs'], ['beaucoup', '6 joueurs']]},
  marquageCPA:{nom:'Marquage sur CPA', cpa:true, v:[['mixte', 'Mixte'], ['zone', 'En zone'], ['individuel', 'Individuel']]},
};

/* ---------- Réglages du moteur (calés avec outils/dev/dm27-essai.mjs) ---------- */
const EQ = {
  terrain:{L:105, l:68, surface:16.5, largSurf:40.3},
  feuille:{titulaires:11, remplacants:3, minimum:8},   // 14 joueurs sur la feuille, 3 remplaçants ; remplacements libres ; forfait à moins de 8
  temps:{mi:2700, passe:1.6, passeM:0.045, conduite:2.6, dribble:2.4, tir:1.2, centre:2.2, arret:{touche:14, sortie:20, faute:26, corner:28, but:62, horsjeu:22, coupFranc:30, penalty:55, blessure:75, changement:30}},
  forme:{decale:0.42, decaleDef:0.36, glisse:0.30, glisseDef:0.42, bloc:{bas:-8, median:0, haut:8}, blocD:{bas:-8, median:0, haut:8}, marquage:{zone:62, rayon:16, serre:0.8, ombre:{depuis:55, serre:0.5}}, mentalite:{prudente:-3, equilibre:0, offensive:5}, largeur:{resserree:0.82, normale:1, large:1.14}},
  passe:{court:0.18, direct:0.12, zone:0.022, base:2.35, pas:0.11, vis:0.05, ctl:0.05, dist:0.046, inter:0.55, marque:0.65, pression:0.32, niveau:0},   // v188 : niveau 0 (la R3 marquait plus que la D1)
  /* v188 : portée du ballon derrière la ligne (bloc haut = espace dans le dos), le hors-jeu s'apprend (apprend : pOff × apprend^n ; mefiance : envie × mefiance^n) */
  profondeur:{base:-0.7, pas:0.10, vis:0.08, vit:0.09, horsjeu:0.13, piege:0.08, piegeEspace:0.25, app:0.008, espace:0.06, portee:13, apprend:0.8, mefiance:0.8},
  pressing:{fort:6.0, ombre:1.35},
  dribble:{base:0.25, ecart:0.11, vit:0.05, espace:7.5},
  centre:{base:-0.9, cen:0.12, nombre:0.32},
  tete:{k:0.13},
  xg:{dist:6.6, angle:0.45, pression:0.6, tete:0.52, face:1.35, loin:0.012, min:0.006, max:0.82, bloc:0.7},
  but:{fin:0.055, gardien:0.055, niveauG:0.02, niveauD:0.035, pivot:12},
  penalty:{base:0.72, ecart:0.015},
  decision:{temp:0.022, tempDec:0.0016, perte:1.0, mentalite:{prudente:1.12, equilibre:1, offensive:0.86}, tir:1.0},
  faute:{duel:0.18, pression:0.06, agr:0.045, pressing:{faible:0.8, moyen:1, fort:1.3}, jaune:0.10, jauneAgr:0.012, rouge:0.004, surface:0.08, secondJaune:true, surfacePen:true},
  blessure:{duel:0.0016, faute:0.012},
  fatigue:{min:0.58, actions:0.08, pressing:{faible:0.85, moyen:1, fort:1.22}, bloc:{bas:0.95, haut:1.12}, effet:0.30},
  domicile:{bonus:0.035},
  niveau:{defBase:0.55, defPente:0.04},   // efficacité défensive (marquage, interceptions, pressing) : ≈ 0,82 en D4, 1,09 en R3
  jour:0.10,
  defConsignes:{mentalite:{prudente:1.07, offensive:0.9}, largeur:{resserree:0.98, large:1.0}, pressing:{fort:1.03, faible:0.98}, bloc:{haut:0.92, bas:1.04}},
  horsjeuPasse:0.012,
  qualConsignes:{bloc:{haut:1.5, bas:0.8}, mentalite:{offensive:1.08, prudente:0.93}},   // v188 : le prix des consignes en qualité d'occasions concédées
  /* v188 : coups de pied arrêtés (routines, montée, marquage), consignes individuelles, causerie, moral */
  cpa:{varies:[['premier', 3], ['second', 4], ['court', 1]], centre:{premier:-0.15, second:-0.55}, centreCF:-0.2, xg:{premier:0.78, second:1.1}, nombre:0.10,
    cibles:{premier:[3, 3, 2, 2, 1, 1], second:[6, 3, 2, 1, 1, 1]}, montee:{peu:3, normale:4.5, beaucoup:6}, contre:{peu:0.02, normale:0.06, beaucoup:0.18},
    zoneLibre:0.16, zoneCentre:-0.22, court:0.8, cfDirect:{auto:0.62, frappe:0.9, centre:0}, cfPortee:{auto:30, frappe:33}},
  ci:{tir:{plus:1.4, moins:0.55}, dri:{plus:1.22, moins:0.75}},
  causerie:{tons:{calme:{avanceL:1.5, avance:1.5, nul:1, retard:0, retardL:-0.5}, encourager:{avanceL:0.5, avance:1, nul:2, retard:2, retardL:1.5},
    exiger:{avanceL:2.5, avance:2, nul:1.5, retard:1, retardL:0}, secouer:{avanceL:-3, avance:-2, nul:0, retard:2.5, retardL:3}}, avant:{calme:{favori:1.5, egal:1, outsider:0}, encourager:{favori:0.5, egal:1.5, outsider:2.5}, exiger:{favori:2.5, egal:1.5, outsider:0.5}, secouer:{favori:-1.5, egal:0, outsider:1.5}},
    caractere:1.5, jeunes:1, vexe:3.5, bruit:1, moral:2},
  entrainement:0.08,   // v190 : forme du jour ± 2 % selon la présence aux deux séances de la semaine
  moral:{effet:0.03, victoire:5, nul:1, defaite:-4, note:2, banc:-1, retour:0.15, centre:55},
};
/* v188 : rôles par poste (liste courte ; le premier est celui par défaut). [id, nom, description, effets, attributs du rôle]
   effets : ax (mètres vers l'avant avec le ballon), ay (part de l'écart à l'axe gommée : > 0 rentre dans l'axe), dx (mètres vers l'avant sans le ballon),
   pref (préférences quand il a le ballon : passe, long = passe de plus de 26 m, profondeur, conduite, dribble, centre, tir, degagement),
   cible (on le cherche plus en passe), prof (on le lance plus en profondeur), profP (ses appels réussissent mieux), aerien (duels aériens),
   remise (ses passes courtes réussissent mieux), def (efficacité défensive de l'équipe), marque, presse, faute */
const R_LAT = [['polyvalent', 'Latéral polyvalent', 'Monte et défend à parts égales', {}, ['tac', 'vit', 'end']],
  ['defensif', 'Latéral défensif', 'Reste en couverture, centre peu', {ax:-8, dx:-1.5, def:1.012, pref:{centre:0.8, conduite:0.85}}, ['tac', 'mar', 'pla']],
  ['offensif', 'Latéral offensif', 'Déborde et centre, laisse son couloir', {ax:10, def:0.985, cible:1.06, pref:{centre:1.22, conduite:1.12}}, ['cen', 'vit', 'end']]];
const R_COU = [['couloir', 'Milieu de couloir', 'Reste large et centre', {ay:-0.08, pref:{centre:1.1}}, ['cen', 'vit', 'dri']],
  ['interieur', 'Milieu intérieur', 'Rentre dans l\'axe, combine et frappe', {ay:0.32, pref:{centre:0.75, tir:1.15, passe:1.05}}, ['pas', 'fra', 'ctl']]];
const R_AIL = [['debordeur', 'Ailier débordeur', 'Prend le couloir et centre', {ay:-0.1, pref:{centre:1.2, dribble:1.1}}, ['dri', 'vit', 'cen']],
  ['interieur', 'Ailier intérieur', 'Repique vers l\'axe pour frapper', {ay:0.3, pref:{centre:0.75, tir:1.15, dribble:1.08}}, ['dri', 'fin', 'fra']]];
const ROLES = {
  G:[['classique', 'Gardien classique', 'Dégage long, reste sur sa ligne', {pref:{degagement:1.3, passe:0.85}}, ['arr', 'sor', 'com']],
     ['relanceur', 'Gardien relanceur', 'Relance court au pied', {pref:{degagement:0.85, passe:1.05}}, ['mai', 'pas', 'san']]],
  DC:[['axial', 'Défenseur axial', 'Tient sa zone', {}, ['tac', 'mar', 'tet']],
      ['relanceur', 'Défenseur relanceur', 'Ressort le ballon, cherche la passe longue', {pref:{long:1.15, conduite:1.15, passe:1.05}}, ['pas', 'vis', 'san']],
      ['stoppeur', 'Stoppeur', 'Sort au duel, marque serré, plus de fautes', {dx:2.5, marque:1.15, presse:1.15, faute:1.25}, ['tac', 'for', 'agr']]],
  DG:R_LAT, DD:R_LAT,
  MDC:[['sentinelle', 'Sentinelle', 'Protège la défense', {}, ['pla', 'tac', 'mar']],
       ['recuperateur', 'Récupérateur', 'Presse et harcèle le porteur', {presse:1.2, faute:1.15, def:1.01, pref:{long:0.85}}, ['tac', 'agr', 'end']],
       ['meneur_recule', 'Meneur reculé', 'Oriente le jeu de loin', {def:0.99, cible:1.08, pref:{long:1.25, profondeur:1.25, passe:1.05}}, ['pas', 'vis', 'dec']]],
  MC:[['relayeur', 'Relayeur', 'Fait le lien d\'une surface à l\'autre', {}, ['pas', 'end', 'equi']],
      ['meneur_recule', 'Meneur reculé', 'Oriente le jeu de loin', {cible:1.08, pref:{long:1.25, profondeur:1.2}}, ['pas', 'vis', 'dec']],
      ['projection', 'Milieu qui se projette', 'Arrive lancé dans la surface', {ax:8, def:0.99, pref:{tir:1.15, conduite:1.1}}, ['app', 'fin', 'end']]],
  MG:R_COU, MD:R_COU,
  MOC:[['meneur', 'Meneur de jeu', 'Distribue et lance les attaquants', {cible:1.06, pref:{profondeur:1.15}}, ['pas', 'vis', 'ctl']],
       ['soutien', 'Soutien de l\'attaque', 'Accompagne l\'avant-centre et frappe', {ax:4, pref:{tir:1.12, conduite:1.08}}, ['app', 'fin', 'san']]],
  AG:R_AIL, AD:R_AIL,
  BU:[['renard', 'Renard des surfaces', 'Vit dans la surface, frappe vite', {ax:3, pref:{tir:1.1, passe:0.92}}, ['fin', 'app', 'san']],
      ['pivot', 'Pivot', 'Dos au but, remise et jeu de tête', {cible:1.1, aerien:1.25, remise:0.4, pref:{passe:1.04}}, ['for', 'tet', 'ctl']],
      ['profondeur', 'Attaquant de profondeur', 'Attaque l\'espace dans le dos', {prof:1.0, profP:0.7, pref:{tir:1.05, conduite:1.05}}, ['vit', 'acc', 'app']]],
};
/* consignes individuelles : [clé, libellé, valeurs] (la première est celle par défaut) */
const CONSIGNES_IND = {
  tir:{nom:'Frappes de loin', v:[['', 'Normal'], ['plus', 'Souvent'], ['moins', 'Rarement']]},
  dri:{nom:'Dribbles', v:[['', 'Normal'], ['plus', 'Plus'], ['moins', 'Moins']]},
};
/* modèle rapide (matchs des autres équipes) : buts ~ Poisson(λ), λ = exp(a + b × écart de niveau ± dom), recalé sur le moteur détaillé */
const RAPIDE = {a:0.54, b:0.467, dom:0.24, disp:0.375, niveau:-0.053};   // v184, recalé en v188 : régression de Poisson sur le moteur détaillé (dm27-essai.mjs --rapide, moyenne de deux graines)

/* ---------- Économie (ordre de grandeur : ~50 000 € pour les meilleurs clubs de R3, licence ≤ 150 €) ---------- */
const ECO = {budget:{R3:42000, D1:26000, D2:16000, D3:10000, D4:6500}, licence:{R3:150, D1:135, D2:120, D3:110, D4:100},
  buvette:{R3:520, D1:330, D2:210, D3:150, D4:110}, arbitrage:{R3:190, D1:120, D2:95, D3:80, D4:70}, deplacement:{R3:160, D1:70, D2:55, D3:45, D4:40},
  subvention:{R3:6000, D1:3500, D2:2500, D3:1800, D4:1200}};

/* ---------- Président ---------- */
const OBJECTIFS = [['titre', 'Jouer le titre'], ['montee', 'Jouer la montée'], ['haut', 'Finir dans la première moitié'], ['milieu', 'Une saison tranquille'], ['maintien', 'Assurer le maintien']];

/* ---------- Commentaires (le résumé du match) ---------- */
const TEXTES = {
  but:['{j} conclut d\'une frappe sèche', '{j} pousse le ballon au fond', '{j} trompe le gardien', '{j} ne laisse aucune chance', '{j} marque !'],
  but_tete:['{j} s\'élève plus haut que tout le monde, but de la tête', '{j} reprend de la tête au point de penalty'],
  but_loin:['{j} déclenche de loin… lucarne !', 'Énorme frappe de {j} aux 25 mètres'],
  but_pen:['{j} transforme le penalty', 'Penalty de {j} : le gardien part du mauvais côté'],
  but_cf:['Coup franc direct de {j}, magnifique !'],
  arret:['Belle parade de {g} devant {j}', '{g} sort le grand jeu face à {j}', '{g} s\'interpose'],
  pen_rate:['{j} rate son penalty !', '{g} arrête le penalty de {j}'],
  jaune:['Carton jaune pour {j}'], rouge:['Carton rouge pour {j} !'], second:['Second jaune pour {j}, expulsé !'],
  blessure:['{j} reste au sol, il ne peut pas continuer'], changement:['{e} remplace {j}'], horsjeu:['{j} signalé hors-jeu'],
  poteau:['Le poteau repousse la frappe de {j} !'],
};

/* ---------- Clubs et équipes 2026-2027 ---------- */
/* clé : [nom, sigle, département hors Tarn (null = Tarn)] */
const CLUBS = {
  "fc-pays-mazametain":["FC Pays Mazamétain", "MAZ", null],
  "fc-pamiers":["FC Pamiers", "PAM", "Ariège"],
  "castres-football-us":["Castres Football US", "CFU", null],
  "es-saint-simon":["ES Saint-Simon", "ESS", "Haute-Garonne"],
  "fc-alzonnais":["FC Alzonnais", "ALZ", "Aude"],
  "fc-mirepoix":["FC Mirepoix", "MIR", "Ariège"],
  "realmont-fc":["Réalmont FC", "REA", null],
  "us-pezenas":["US Pézenas", "PEZ", "Hérault"],
  "la-cremade-fc":["La Crémade FC", "CRE", null],
  "fc-saint-girons":["FC Saint-Girons", "SGI", "Ariège"],
  "ent-naurouze-labastidienne":["Ent. Naurouze Labastidienne", "NAU", "Haute-Garonne"],
  "luzenac-ariege-pyrenees":["Luzenac Ariège Pyrénées", "LAP", "Ariège"],
  "as-giroussens":["AS Giroussens", "GIR", null],
  "us-gaillac":["US Gaillac", "GAI", null],
  "as-pampelonne":["AS Pampelonne", "PAP", null],
  "as-payrin-rigautou":["AS Payrin-Rigautou", "PAY", null],
  "as-blan":["AS Blan", "BLA", null],
  "fc-vere-gresigne":["FC Vère-Grésigne", "VER", null],
  "union-graulhetoise":["Union Graulhétoise", "UGR", null],
  "fc-roquecourbe":["FC Roquecourbe", "ROQ", null],
  "saint-juery-olympique":["Saint-Juéry Olympique", "SJO", null],
  "us-saint-sulpice":["US Saint-Sulpice", "USS", null],
  "as-lagrave":["AS Lagrave", "LAG", null],
  "us-labruguiere":["US Labruguière", "LAB", null],
  "fc-pays-d-agout":["FC Pays d'Agout", "PDA", null],
  "as-briatexte":["AS Briatexte", "BRI", null],
  "us-albi":["US Albi", "ALB", null],
  "us-cordes-valver":["US Cordes-Valver", "COR", null],
  "hippocampe-fc":["Hippocampe FC", "HIP", null],
  "le-sequestre-la-mygale":["Le Séquestre La Mygale", "SEQ", null],
  "us-aiguefonde":["US Aiguefonde", "AIG", null],
  "us-carmaux":["US Carmaux", "CAR", null],
  "olympique-lautrecois":["Olympique Lautrécois", "LAU", null],
  "copains-d-abord-81":["Copains d'Abord 81", "CDA", null],
  "amtfa-asptt":["AMTFA ASPTT", "AMT", null],
  "sporting-castres":["Sporting Castres", "SPC", null],
  "fc-lacaune":["FC Lacaune", "LAC", null],
  "fc-brassac":["FC Brassac", "BRS", null],
  "fc-vignoble-81":["FC Vignoble 81", "VIG", null],
  "benfica-graulhet":["Benfica Graulhet", "BEN", null],
  "fc-labastide-de-levis":["FC Labastide-de-Lévis", "LDL", null],
  "cs-legendes":["CS Légendes", "LEG", null],
  "terssac-albi-fc":["Terssac Albi FC", "TER", null],
  "ent-castelnau-levis-breuil":["Ent. Castelnau-Lévis-Breuil", "CLB", null],
  "fc-trebas":["FC Trébas", "TRE", null],
  "as-lagarrigue":["AS Lagarrigue", "LGR", null],
  "us-cuq-toulza":["US Cuq-Toulza", "CUQ", null],
  "us-de-l-autan":["US de l'Autan", "AUT", null],
  "fc-pigne-lavaur":["FC Pigné Lavaur", "PIG", null],
  "fc-teillet":["FC Teillet", "TEI", null],
  "us-brens":["US Brens", "BRE", null],
  "fc-thore-81":["FC Thoré 81", "THO", null],
  "ent-les-coteaux-pcrs":["Ent. Les Coteaux PCRS", "COT", null],
  "fc-soreze":["FC Sorèze", "SOR", null],
  "af-pays-d-oc-81":["AF Pays d'Oc 81", "PDO", null],
  "us-cadalen":["US Cadalen", "CAD", null],
  "es-cagnac":["ES Cagnac", "CAG", null],
  "fc-rives-du-tescou":["FC Rives du Tescou", "RDT", null],
  "ase-puylaurens":["ASE Puylaurens", "PUY", null],
  "as-le-masnau":["AS Le Masnau", "MAS", null],
  "as-lempaut":["AS Lempaut", "LEM", null],
  "fc-albinque":["FC Albinque", "ALQ", null],
  "acs-labrespy":["ACS Labrespy", "LBY", null],
  "fc-bout-du-pont-de-l-arn":["FC Bout du Pont de l'Arn", "BPA", null],
  "jeunes-sport-aillot":["Jeunes Sport Aillot", "JSA", null],
  "fc-lavaur":["FC Lavaur", "LAV", null],
  "us-mirandol":["US Mirandol", "MRD", null],
  "fc-valence-valderies":["FC Valence-Valderiès", "VAL", null],
  "ent-ceret":["Ent. Céret", "CER", null],
  "rc-saint-benoit":["RC Saint-Benoît", "RSB", null],
  "ent-saint-jean-du-fraysse":["Ent. Saint-Jean-du-Fraysse", "SJF", null],
  "fc-le-garric":["FC Le Garric", "GAR", null],
};
/* [club, numéro d'équipe, division, poule] — composition des poules 2026-2027 (D1 à D4 : District du Tarn ; R3 : poule D, Ligue d'Occitanie) */
const EQUIPES = [
  ["fc-pays-mazametain", 1, "R3", "D"],
  ["fc-pamiers", 2, "R3", "D"],
  ["castres-football-us", 1, "R3", "D"],
  ["es-saint-simon", 1, "R3", "D"],
  ["fc-alzonnais", 1, "R3", "D"],
  ["fc-mirepoix", 1, "R3", "D"],
  ["realmont-fc", 1, "R3", "D"],
  ["us-pezenas", 1, "R3", "D"],
  ["la-cremade-fc", 1, "R3", "D"],
  ["fc-saint-girons", 1, "R3", "D"],
  ["ent-naurouze-labastidienne", 1, "R3", "D"],
  ["luzenac-ariege-pyrenees", 1, "R3", "D"],
  ["as-giroussens", 1, "D1", "U"],
  ["us-gaillac", 1, "D1", "U"],
  ["as-pampelonne", 1, "D1", "U"],
  ["as-payrin-rigautou", 1, "D1", "U"],
  ["as-blan", 1, "D1", "U"],
  ["fc-vere-gresigne", 1, "D1", "U"],
  ["union-graulhetoise", 1, "D1", "U"],
  ["fc-roquecourbe", 1, "D1", "U"],
  ["saint-juery-olympique", 2, "D1", "U"],
  ["us-saint-sulpice", 2, "D1", "U"],
  ["as-lagrave", 1, "D2", "A"],
  ["us-labruguiere", 1, "D2", "A"],
  ["fc-pays-d-agout", 1, "D2", "A"],
  ["as-briatexte", 1, "D2", "A"],
  ["us-albi", 2, "D2", "A"],
  ["us-cordes-valver", 1, "D2", "A"],
  ["hippocampe-fc", 1, "D2", "A"],
  ["saint-juery-olympique", 3, "D2", "A"],
  ["le-sequestre-la-mygale", 1, "D2", "A"],
  ["us-aiguefonde", 1, "D2", "A"],
  ["fc-pays-mazametain", 2, "D2", "B"],
  ["us-carmaux", 1, "D2", "B"],
  ["la-cremade-fc", 2, "D2", "B"],
  ["union-graulhetoise", 2, "D2", "B"],
  ["olympique-lautrecois", 1, "D2", "B"],
  ["copains-d-abord-81", 1, "D2", "B"],
  ["amtfa-asptt", 3, "D2", "B"],
  ["sporting-castres", 1, "D2", "B"],
  ["fc-lacaune", 1, "D2", "B"],
  ["fc-brassac", 1, "D2", "B"],
  ["fc-vignoble-81", 2, "D3", "A"],
  ["benfica-graulhet", 1, "D3", "A"],
  ["fc-labastide-de-levis", 1, "D3", "A"],
  ["fc-pays-d-agout", 2, "D3", "A"],
  ["as-lagrave", 2, "D3", "A"],
  ["cs-legendes", 1, "D3", "A"],
  ["terssac-albi-fc", 1, "D3", "A"],
  ["ent-castelnau-levis-breuil", 1, "D3", "A"],
  ["fc-trebas", 1, "D3", "A"],
  ["as-lagarrigue", 1, "D3", "A"],
  ["castres-football-us", 2, "D3", "B"],
  ["us-cuq-toulza", 1, "D3", "B"],
  ["us-de-l-autan", 1, "D3", "B"],
  ["fc-pays-mazametain", 3, "D3", "B"],
  ["realmont-fc", 2, "D3", "B"],
  ["fc-pigne-lavaur", 1, "D3", "B"],
  ["as-briatexte", 2, "D3", "B"],
  ["fc-teillet", 1, "D3", "B"],
  ["us-brens", 1, "D3", "B"],
  ["fc-thore-81", 1, "D3", "B"],
  ["ent-les-coteaux-pcrs", 1, "D3", "C"],
  ["fc-soreze", 1, "D3", "C"],
  ["af-pays-d-oc-81", 1, "D3", "C"],
  ["us-cadalen", 1, "D3", "C"],
  ["as-pampelonne", 2, "D3", "C"],
  ["es-cagnac", 1, "D3", "C"],
  ["fc-rives-du-tescou", 1, "D3", "C"],
  ["fc-roquecourbe", 2, "D3", "C"],
  ["saint-juery-olympique", 4, "D3", "C"],
  ["as-blan", 2, "D3", "C"],
  ["ase-puylaurens", 1, "D4", "A"],
  ["fc-thore-81", 2, "D4", "A"],
  ["olympique-lautrecois", 2, "D4", "A"],
  ["as-le-masnau", 1, "D4", "A"],
  ["us-de-l-autan", 2, "D4", "A"],
  ["union-graulhetoise", 3, "D4", "A"],
  ["as-lempaut", 1, "D4", "A"],
  ["copains-d-abord-81", 2, "D4", "A"],
  ["fc-albinque", 1, "D4", "A"],
  ["us-cadalen", 2, "D4", "A"],
  ["acs-labrespy", 1, "D4", "B"],
  ["fc-bout-du-pont-de-l-arn", 1, "D4", "B"],
  ["as-payrin-rigautou", 2, "D4", "B"],
  ["fc-brassac", 2, "D4", "B"],
  ["us-aiguefonde", 2, "D4", "B"],
  ["fc-soreze", 2, "D4", "B"],
  ["as-le-masnau", 2, "D4", "B"],
  ["us-cuq-toulza", 2, "D4", "B"],
  ["jeunes-sport-aillot", 1, "D4", "B"],
  ["fc-lavaur", 3, "D4", "B"],
  ["us-cordes-valver", 2, "D4", "C"],
  ["as-giroussens", 2, "D4", "C"],
  ["us-saint-sulpice", 3, "D4", "C"],
  ["fc-vere-gresigne", 2, "D4", "C"],
  ["us-carmaux", 2, "D4", "C"],
  ["us-mirandol", 1, "D4", "C"],
  ["as-pampelonne", 3, "D4", "C"],
  ["le-sequestre-la-mygale", 2, "D4", "C"],
  ["fc-valence-valderies", 1, "D4", "C"],
  ["es-cagnac", 2, "D4", "C"],
  ["ent-ceret", 1, "D4", "D"],
  ["rc-saint-benoit", 1, "D4", "D"],
  ["us-gaillac", 2, "D4", "D"],
  ["ent-saint-jean-du-fraysse", 1, "D4", "D"],
  ["fc-le-garric", 1, "D4", "D"],
  ["fc-labastide-de-levis", 2, "D4", "D"],
  ["us-cordes-valver", 3, "D4", "D"],
  ["us-brens", 2, "D4", "D"],
  ["fc-vignoble-81", 3, "D4", "D"],
];
/* clubs dont une équipe joue plus haut que le jeu (R3 d'une autre poule, R2…) : numéro de leur meilleure équipe hors jeu */
const AU_DESSUS = {"fc-pamiers": 1, "saint-juery-olympique": 1, "us-saint-sulpice": 1, "us-albi": 1, "amtfa-asptt": 2, "fc-vignoble-81": 1, "fc-lavaur": 2};
/* promus d'autres districts qui remplacent en R3 un club non tarnais relégué : [clé, nom, sigle, département] */
const PROMUS_EXT = [["es-saint-jean-du-falga", "ES Saint-Jean-du-Falga", "SJV", "Ariège"], ["en-mazeres", "EN Mazères", "MZR", "Ariège"], ["fc-laroque-d-olmes", "FC Laroque d'Olmes", "LDO", "Ariège"], ["ent-varilhes-saint-jean-de-verges", "Ent. Varilhes-Saint-Jean-de-Verges", "VSJ", "Ariège"], ["us-lescure", "US Lescure", "LES", "Ariège"], ["rc-pieusse", "RC Pieusse", "PIE", "Aude"], ["fc-saint-nazairois", "FC Saint-Nazairois", "SNZ", "Aude"], ["us-bouloc-saint-sauveur", "US Bouloc Saint-Sauveur", "BOU", "Haute-Garonne"], ["as-castelnau-d-estretefonds", "AS Castelnau-d'Estrétefonds", "CDE", "Haute-Garonne"], ["ef-canton-d-aurignac", "EF Canton d'Aurignac", "AUR", "Haute-Garonne"], ["efc-de-la-vallee", "EFC de la Vallée", "EFV", "Haute-Garonne"], ["us-pouvourville", "US Pouvourville", "POU", "Haute-Garonne"], ["toulouse-metropole-fc", "Toulouse Métropole FC", "TMF", "Haute-Garonne"], ["toac-football", "TOAC Football", "TOA", "Haute-Garonne"]];

/* logos des clubs : numéro d'affiliation FFF → image servie par la FFF (chargée par l'appareil ; sans réseau ou sans numéro, le blason dessiné) ;
   numéros relevés dans des documents publics de la Ligue d'Occitanie et du District du Tarn, et sur liguesdefoot.fr */
const LOGO_URL = 'https://cdn-transverse.azureedge.net/phlogos/BC{n}.jpg';
const LOGOS = {'fc-pays-mazametain':590288, 'castres-football-us':547558, 'realmont-fc':518984, 'la-cremade-fc':550861, 'fc-pamiers':511422, 'es-saint-simon':506204, 'fc-alzonnais':505991, 'fc-saint-girons':523580, 'ent-naurouze-labastidienne':506197, 'luzenac-ariege-pyrenees':505956, 'as-giroussens':525723, 'us-gaillac':551482, 'as-pampelonne':516974, 'as-payrin-rigautou':590342, 'fc-vere-gresigne':516972, 'fc-roquecourbe':530127, 'saint-juery-olympique':506024, 'us-saint-sulpice':514258, 'as-lagrave':582324, 'us-labruguiere':514373, 'fc-pays-d-agout':550911, 'as-briatexte':521335, 'us-albi':505931, 'us-cordes-valver':506010, 'le-sequestre-la-mygale':537931, 'us-aiguefonde':535404, 'us-carmaux':506066, 'copains-d-abord-81':580711, 'amtfa-asptt':560820, 'sporting-castres':561065, 'fc-lacaune':505930, 'fc-vignoble-81':580641, 'fc-labastide-de-levis':529297, 'terssac-albi-fc':553275, 'fc-trebas':538589, 'us-cuq-toulza':520365, 'us-de-l-autan':582638, 'fc-pigne-lavaur':564425, 'fc-teillet':536149, 'fc-thore-81':582733, 'af-pays-d-oc-81':560107, 'us-cadalen':506107, 'fc-rives-du-tescou':549425, 'fc-soreze':527210, 'as-le-masnau':530122, 'as-lempaut':565483, 'acs-labrespy':537344, 'fc-lavaur':548368};

/* ---------- Noms (banque française de QM27, et quelques noms courants dans le Sud-Ouest) ---------- */
const NOMS = {
FRA:{h:['Lucas','Hugo','Louis','Gabriel','Arthur','Jules','Raphaël','Théo','Nathan','Maxime','Antoine','Baptiste','Clément','Romain','Quentin','Mathis','Victor','Bastien','Adrien','Paul','Alexandre','Benjamin','Charles','Corentin','Damien','Dorian','Édouard','Émile','Étienne','Florian','François','Gaël','Guillaume','Jérémy','Julien','Kévin','Léo','Loïc','Lucien','Marius','Martin','Mathéo','Nicolas','Olivier','Pierre','Rémi','Robin','Samuel','Sébastien','Simon','Thibault','Thomas','Timothée','Tristan','Valentin','Yann','Yanis','Axel','Benoît','Gaspard','Noé'],
       f:['Léa','Chloé','Manon','Camille','Inès','Jade','Louise','Zoé','Clara','Juliette','Margaux','Élise','Romane','Anaïs','Lucie','Pauline','Mathilde','Agathe','Salomé','Eva','Adèle','Alice','Amandine','Apolline','Aurélie','Bérénice','Capucine','Céline','Charlotte','Claire','Constance','Diane','Éloïse','Emma','Estelle','Faustine','Hélène','Héloïse','Iris','Joséphine','Justine','Laure','Léonie','Lina','Lisa','Louna','Maëlle','Marine','Mélanie','Nina','Noémie','Océane','Ophélie','Rose','Sarah','Solène','Suzanne','Victoire','Violette','Yasmine','Garance'],
       n:['Aubert','Barbier','Bertrand','Blanchard','Boyer','Brunet','Carpentier','Chevalier','Clément','Colin','Delmas','Deschamps','Duval','Fabre','Faure','Fournier','Gaillard','Garnier','Guérin','Hamon','Jacquet','Joly','Lacroix','Lambert','Laurent','Leclerc','Lefèvre','Lemaire','Lenoir','Marchand','Masson','Mercier','Meunier','Moulin','Noël','Perrin','Picard','Poirier','Renard','Rey','Roche','Roussel','Roux','Sabatier','Tessier','Vasseur','Vidal','Vincent','Arnal','Cabrol','Adam','Andrieu','Arnaud','Bailly','Baron','Barre','Besson','Blanc','Bonnet','Bouvier','Brun','Caron','Chauvin','Collet','Cordier','Courtois','Cousin','Dumas','Dupont','Durand','Dubois','Fleury','Fontaine','Fortin','Gauthier','Germain','Gilbert','Girard','Gros','Guillot','Hébert','Huet','Humbert','Jacob','Julien','Lebrun','Leblanc','Lecomte','Leroy','Lemoine','Marie','Martin','Michaud','Millet','Morel','Muller','Olivier','Pagès','Payet','Petit','Philippe','Prévost','Rivière','Robin','Rolland','Rousseau','Royer','Simon','Thomas','Vallet','Vautrin','Aubry','Bousquet','Cazals','Combes','Delaunay','Dupuis','Ferrand','Guilhem','Labbé','Langlois','Marty','Maury','Pujol','Rigal','Teyssier','Vernet','Bourdon','Carré','Charpentier','Couderc','Delorme','Gay','Léger','Mallet','Maréchal','Pascal','Poulain','Raynaud','Salmon','Tardieu','Valette','Verdier','Alibert','Bonnafous','Cassagne','Delpech','Escande','Fabié']},
  POR:{h:['João','Tiago','Rui','Nuno','Hugo','Diogo','Bruno','Filipe','Ricardo','Pedro','Miguel','Sérgio','Fábio','Daniel','André'], n:['Da Silva','Pereira','Ferreira','Gonçalves','Rodrigues','Fernandes','Lopes','Teixeira','Moreira','Carvalho','Correia','Mendes','Pinto','Sousa','Marques']},
  MAG:{h:['Yassine','Mehdi','Karim','Nassim','Samir','Rayan','Bilal','Sofiane','Walid','Amine','Ilyes','Zakaria','Hamza','Adam','Anis'], n:['Benali','Haddad','Mansouri','Belkacem','Amrani','Boukhari','Cherif','Ziani','Bouaziz','Saidi','Rahmani','Djebbar','Messaoudi','Hamidi','Lahlou']},
  ESP:{h:['Alejandro','Pablo','Javier','Adrián','Sergio','Carlos','Raúl','Manuel','Antonio','Miguel'], n:['Garcia','Martinez','Lopez','Sanchez','Fernandez','Ruiz','Navarro','Moreno','Torres','Romero']},
};
const ORIGINES = [['FRA', 78], ['POR', 8], ['MAG', 9], ['ESP', 5]];

root.DMD = {DIVISIONS, MONTEES, POINTS, ATTRS, POSTES, POIDS, VOISINS, EFFECTIF, METIERS, BLESSURES, FORMATIONS, CONSIGNES, CONSIGNES_IND, ROLES, EQ, RAPIDE, ECO, OBJECTIFS, TEXTES,
  CLUBS, EQUIPES, AU_DESSUS, PROMUS_EXT, NOMS, ORIGINES, LOGO_URL, LOGOS};
})(typeof window !== 'undefined' ? window : globalThis);
