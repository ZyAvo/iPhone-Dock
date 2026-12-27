// mon-ecran-version: e3d361a7
/* QM27 (v83, lot 2 : v84, lot 3 : v85) — données du jeu : nations, clubs, banques de noms, balais, commentaires, équilibrage.
   Tout est inventé (clubs, joueurs, balais) ; seul le vocabulaire du sport est gardé. Pas d'affichage ici : window.QMD.
   Ajouter une nation : une entrée dans NATIONS (+ ses noms dans NOMS), ses clubs dans CLUBS avec une ligue de LIGUES. */
(function(root){
'use strict';

const NATIONS = {
  ENG:{nom:'Angleterre', court:'ANG', drapeau:'🏴󠁧󠁢󠁥󠁮󠁧󠁿'},
  SCO:{nom:'Écosse', court:'ÉCO', drapeau:'🏴󠁧󠁢󠁳󠁣󠁴󠁿'},
  WAL:{nom:'Pays de Galles', court:'GAL', drapeau:'🏴󠁧󠁢󠁷󠁬󠁳󠁿'},
  IRL:{nom:'Irlande', court:'IRL', drapeau:'🇮🇪'},
  FRA:{nom:'France', court:'FRA', drapeau:'🇫🇷'},
  ITA:{nom:'Italie', court:'ITA', drapeau:'🇮🇹'},
  /* v106 : treize nations de plus (championnats latin, scandinave et d'Europe centrale) */
  ESP:{nom:'Espagne', court:'ESP', drapeau:'🇪🇸'},
  DEN:{nom:'Danemark', court:'DAN', drapeau:'🇩🇰'},
  SWE:{nom:'Suède', court:'SUÈ', drapeau:'🇸🇪'},
  NOR:{nom:'Norvège', court:'NOR', drapeau:'🇳🇴'},
  FIN:{nom:'Finlande', court:'FIN', drapeau:'🇫🇮'},
  ISL:{nom:'Islande', court:'ISL', drapeau:'🇮🇸'},
  GER:{nom:'Allemagne', court:'ALL', drapeau:'🇩🇪'},
  NED:{nom:'Pays-Bas', court:'P-B', drapeau:'🇳🇱'},
  BEL:{nom:'Belgique', court:'BEL', drapeau:'🇧🇪'},
  LUX:{nom:'Luxembourg', court:'LUX', drapeau:'🇱🇺'},
  POL:{nom:'Pologne', court:'POL', drapeau:'🇵🇱'},
  AUT:{nom:'Autriche', court:'AUT', drapeau:'🇦🇹'},
  CZE:{nom:'Tchéquie', court:'TCH', drapeau:'🇨🇿'},
};
const SIX_NATIONS = ['ENG', 'FRA', 'IRL', 'ITA', 'SCO', 'WAL'];   // les six nations historiques (emblèmes illustrés)
const SELECTIONS = Object.keys(NATIONS);   // v106 : toutes les sélections (Ligue des nations, amicaux)
const TOURNOI = {nom:'Tournoi des Six Emblèmes', court:'Six Emblèmes'};   // v91-v105 : l'ancien tournoi des sélections (palmarès des anciennes saisons)
const LDN = {nom:'Ligue des nations', court:'Ligue des nations', mini:'LDN'};   // v106 : l'été, une saison sur deux (poules puis élimination)
/* v160 : note au poste. poids : part de chaque attribut (75 % effet mesuré en match sur le moteur v160, attribut porté de 12 à 20 pour tout le poste, rôles mélangés ;
   25 % profil du poste ● ○) ; cal : recalage a + b × moyenne pondérée, pour garder la moyenne et la dispersion des notes d'avant (valeurs, salaires) */
const NOTE = {poids:{P:{vit:4.9, acc:6.4, end:2.6, for:1.3, agi:1.2, res:0.6, pil:0.7, vir:3.5, equ:1.5, frm:3.1, pas:6.5, rec:3.1, tir:10.8, pre:6.3, ctl:8.9, int:5.8, bou:3.1, vis:6.5, ant:5.3, pla:3, dec:2, con:3.5, san:3.3, cou:1, equi:4.1, det:0.8}, B:{vit:3.8, acc:0.6, end:2.3, for:8.1, agi:0.6, ref:4.4, acu:0.6, res:2.2, pil:0.6, equ:2.2, frm:0.6, pre:20.1, bou:0.6, fra:18.3, vis:0.6, ant:10.3, pla:6.6, dec:0.6, con:2.1, agr:8.5, cou:2.6, equi:0.6, det:2.7}, A:{vit:8.5, acc:8.5, end:2.5, agi:9.3, ref:4.4, acu:10.6, res:0.6, pil:2.7, vir:4.4, piq:10.7, equ:0.6, bou:3.3, vis:2.2, ant:4.4, pla:0.6, dec:4.3, con:5.1, san:9.6, cou:5.3, det:2.3}, G:{acc:0.5, end:2.8, for:0.5, agi:6.9, ref:11.7, acu:0.5, res:0.5, pil:0.5, equ:1.6, pas:1.1, rec:0.5, int:0.5, vis:2.5, ant:7.8, pla:7.2, dec:0.5, con:7.2, san:0.5, cou:0.5, det:1.3, 'g:arr':15.4, 'g:cou_a':11.7, 'g:sor':6.9, 'g:rel':7.7, 'g:com':2.8}},
  cal:{P:[0.263, 0.9943], B:[0.217, 0.9514], A:[0.073, 1.0068], G:[-0.054, 0.9751]}};
/* v158 : arbitres (nom, nation, sévérité : moins de 0,9 laxiste, plus de 1,15 sévère) */
const ARBITRES = [['Hilda Grünewald', 'GER', 1.3], ['Bertrand Moreau', 'FRA', 1.22], ['Owain Pritchard', 'WAL', 0.82], ['Agnes Lindqvist', 'SWE', 1.05], ['Rafael Ortega', 'ESP', 0.9],
  ['Cormac Doyle', 'IRL', 0.75], ['Ottavia Ricci', 'ITA', 1.15], ['Pieter van Dam', 'NED', 0.98], ['Margaret Hollis', 'ENG', 1.1], ['Kjetil Aas', 'NOR', 0.88], ['Zofia Kowalczyk', 'POL', 1.25],
  ['Fergus MacLeod', 'SCO', 0.8], ['Anouk Peeters', 'BEL', 1.0], ['Václav Novák', 'CZE', 1.18], ['Eira Halvorsen', 'NOR', 0.95], ['Lucien Fabre', 'FRA', 0.85], ['Ingrid Sørensen', 'DEN', 1.08],
  ['Desmond Ashworth', 'ENG', 0.92], ['Matthias Leitner', 'AUT', 1.35], ['Sigrún Jónsdóttir', 'ISL', 1.02], ['Aino Virtanen', 'FIN', 0.78], ['Teodoro Bassi', 'ITA', 1.12], ['Marie-Claire Wagner', 'LUX', 0.96], ['Henrik Strand', 'SWE', 1.2]];
const AMICAUX = {nom:'Matchs amicaux', court:'Amical', fenetres:'Trêve internationale'};   // v106 : trois ou quatre trêves par saison, adversaires tirés au sort

const LIGUES = [   // v106 : quatre championnats de 16 clubs (avant : B&I, France, Italie)
  /* v114 : noms sorciers et régionaux, dans trois langues (local / en / fr) : l'île d'Avalon (Merlin, Morgane), Circé l'enchanteresse
     de la Méditerranée (mont Circé en Italie), l'arbre-monde Yggdrasil, la nuit de Walpurgis (sabbat du Brocken) */
  {id:'bi', nom:'Avalon League', court:'Avalon', noms:{local:['Avalon League', 'Avalon'], en:['Avalon League', 'Avalon'], fr:["Ligue d'Avalon", 'Avalon']}},
  {id:'la', nom:'Lega di Circe', court:'Circe', noms:{local:['Lega di Circe', 'Circe'], en:['Circe League', 'Circe'], fr:['Ligue de Circé', 'Circé']}},
  {id:'sc', nom:'Yggdrasilligaen', court:'Yggdrasil', noms:{local:['Yggdrasilligaen', 'Yggdrasil'], en:['Yggdrasil League', 'Yggdrasil'], fr:["Ligue d'Yggdrasil", 'Yggdrasil']}},
  {id:'ce', nom:'Walpurgisliga', court:'Walpurgis', noms:{local:['Walpurgisliga', 'Walpurgis'], en:['Walpurgis League', 'Walpurgis'], fr:['Ligue de Walpurgis', 'Walpurgis']}},
];
const LIGUES_ANCIENNES = {fr:{id:'fr', nom:'Ligue de France', court:'Ligue FR', noms:{local:['Ligue de France', 'Ligue FR'], en:['League of France', 'France'], fr:['Ligue de France', 'Ligue FR']}},
  it:{id:'it', nom:"Lega d'Italia", court:'Lega IT', noms:{local:["Lega d'Italia", 'Lega IT'], en:['League of Italy', 'Italy'], fr:["Ligue d'Italie", 'Ligue IT']}}};   // palmarès d'avant v106
/* v106 : clubs mis de côté (future deuxième division) ; une partie d'avant v106 les sort du jeu à la fin de sa saison */
const RESERVE = ['nantes', 'lille', 'strasbourg', 'montpellier', 'grenoble', 'poitiers', 'brest', 'reims', 'carcassonne', 'besancon',
  'bologna', 'genova', 'palermo', 'verona', 'bari', 'trieste', 'perugia', 'bergamo', 'benevento', 'arezzo'];

/* v193 : villes remplacées dans les nouvelles parties (nouvelle : ancienne) ; une partie en cours garde l'ancienne */
const REMPLACE = {liverpool:'canterbury', london:'norwich', edinburgh:'stirling', cardiff:'swansea', rotterdam:'utrecht'};
/* [id, nom, ville, nation, ligue, réputation 1-100, couleur 1, couleur 2, capacité du stade] */
const CLUBS = [
  ['bath', 'Bath Gorgons', 'Bath', 'ENG', 'bi', 70, '#d8bd8a', '#0f4a33', 18000],
  ['york', 'York Phantoms', 'York', 'ENG', 'bi', 74, '#7a1228', '#f4f1e8', 22000],
  ['liverpool', 'Liverpool Liver Birds', 'Liverpool', 'ENG', 'bi', 70, '#1f5fd0', '#f2a900', 19000],
  ['glastonbury', 'Glastonbury Grimoires', 'Glastonbury', 'ENG', 'bi', 52, '#7a4a25', '#d8bd8a', 9000],
  ['whitby', 'Whitby Warlocks', 'Whitby', 'ENG', 'bi', 48, '#8b929c', '#1c1c20', 8000],
  ['london', 'London Ravens', 'London', 'ENG', 'bi', 74, '#1c1c20', '#d62828', 23500],
  ['oxford', 'Oxford Oracles', 'Oxford', 'ENG', 'bi', 82, '#14264f', '#f2a900', 30000],
  ['inverness', 'Inverness Kelpies', 'Inverness', 'SCO', 'bi', 64, '#12918a', '#f4f1e8', 15000],
  ['aberdeen', 'Aberdeen Alchemists', 'Aberdeen', 'SCO', 'bi', 72, '#f2a900', '#7a1228', 21000],
  ['edinburgh', 'Edinburgh Poltergeists', 'Edinburgh', 'SCO', 'bi', 66, '#8fc7ee', '#14264f', 16000],
  ['conwy', 'Conwy Cauldrons', 'Conwy', 'WAL', 'bi', 46, '#f26a1b', '#1c1c20', 7500],
  ['cardiff', 'Cardiff Red Dragons', 'Cardiff', 'WAL', 'bi', 68, '#f4f1e8', '#d62828', 18500],
  ['aberystwyth', 'Aberystwyth Augurs', 'Aberystwyth', 'WAL', 'bi', 44, '#b79ae0', '#6a2fa0', 7000],
  ['galway', 'Galway Banshees', 'Galway', 'IRL', 'bi', 60, '#6a2fa0', '#f4f1e8', 14000],
  ['cork', 'Cork Cloakwings', 'Cork', 'IRL', 'bi', 62, '#d62828', '#1c1c20', 15000],
  ['dublin', 'Dublin Druids', 'Dublin', 'IRL', 'bi', 80, '#1f8a3b', '#ffdd33', 28000],
  ['rennes', 'Enchanteurs de Rennes', 'Rennes', 'FRA', 'la', 64, '#d62828', '#f4f1e8', 16000],
  ['paris', 'Gargouilles de Paris', 'Paris', 'FRA', 'la', 85, '#8b929c', '#14264f', 32000],
  ['lyon', 'Mages de Lyon', 'Lyon', 'FRA', 'la', 78, '#1f5fd0', '#d62828', 27000],
  ['carcassonne', 'Sorcières de Carcassonne', 'Carcassonne', 'FRA', 'reserve', 46, '#6a1b4d', '#f2cc8f', 8000],
  ['nantes', 'Faucons de Nantes', 'Nantes', 'FRA', 'reserve', 62, '#f4d35e', '#1f6f50', 17000],
  ['strasbourg', 'Hiboux de Strasbourg', 'Strasbourg', 'FRA', 'reserve', 58, '#1e5aa8', '#f2f2f2', 15000],
  ['besancon', 'Vouivres de Besançon', 'Besançon', 'FRA', 'reserve', 44, '#2e7d32', '#ffd166', 7000],
  ['brest', 'Korrigans de Brest', 'Brest', 'FRA', 'reserve', 50, '#d00000', '#f7f7f2', 9500],
  ['toulouse', 'Pédauques de Toulouse', 'Toulouse', 'FRA', 'la', 70, '#6a2fa0', '#f3a0bd', 22000],
  ['bordeaux', 'Spectres de Bordeaux', 'Bordeaux', 'FRA', 'la', 66, '#7a1228', '#f4f1e8', 19000],
  ['marseille', 'Sirènes de Marseille', 'Marseille', 'FRA', 'la', 74, '#1fb5d8', '#f4f1e8', 26000],
  ['poitiers', 'Mélusines de Poitiers', 'Poitiers', 'FRA', 'reserve', 52, '#0b6e4f', '#d4af37', 10000],
  ['lille', 'Comètes de Lille', 'Lille', 'FRA', 'reserve', 60, '#c1121f', '#fdf0d5', 16000],
  ['montpellier', 'Mandragores de Montpellier', 'Montpellier', 'FRA', 'reserve', 56, '#ff6f00', '#1a2a6c', 13000],
  ['reims', 'Licornes de Reims', 'Reims', 'FRA', 'reserve', 48, '#e8e8e8', '#b00020', 9000],
  ['grenoble', 'Sortilèges de Grenoble', 'Grenoble', 'FRA', 'reserve', 54, '#264653', '#e9c46a', 11000],
  ['benevento', 'Streghe di Benevento', 'Benevento', 'ITA', 'reserve', 44, '#3c1642', '#e0c3fc', 7000],
  ['perugia', 'Grifoni di Perugia', 'Perugia', 'ITA', 'reserve', 48, '#a4161a', '#f5f3f4', 9000],
  ['venezia', 'Fenici di Venezia', 'Venezia', 'ITA', 'la', 66, '#f26a1b', '#1c1c20', 17000],
  ['milano', 'Biscioni di Milano', 'Milano', 'ITA', 'la', 84, '#0f4a33', '#f2a900', 31000],
  ['torino', 'Talismani di Torino', 'Torino', 'ITA', 'la', 76, '#d8bd8a', '#7a1228', 25000],
  ['arezzo', 'Chimere di Arezzo', 'Arezzo', 'ITA', 'reserve', 42, '#9c6644', '#ede0d4', 6500],
  ['napoli', 'Sibille di Napoli', 'Napoli', 'ITA', 'la', 72, '#8fc7ee', '#14264f', 24000],
  ['roma', 'Aruspici di Roma', 'Roma', 'ITA', 'la', 82, '#f2a900', '#6a2fa0', 30000],
  ['firenze', 'Astrologi di Firenze', 'Firenze', 'ITA', 'la', 68, '#b79ae0', '#6a2fa0', 19000],
  ['palermo', 'Gorgoni di Palermo', 'Palermo', 'ITA', 'reserve', 56, '#f6aa1c', '#941b0c', 13000],
  ['bologna', 'Folletti di Bologna', 'Bologna', 'ITA', 'reserve', 62, '#ae2012', '#001219', 16000],
  ['genova', 'Lanterne di Genova', 'Genova', 'ITA', 'reserve', 58, '#023e8a', '#ffb703', 15000],
  ['verona', 'Incantatori di Verona', 'Verona', 'ITA', 'reserve', 54, '#3a86ff', '#ffbe0b', 12000],
  ['trieste', 'Spiriti di Trieste', 'Trieste', 'ITA', 'reserve', 50, '#adb5bd', '#212529', 10000],
  ['bari', 'Draghi di Bari', 'Bari', 'ITA', 'reserve', 52, '#d62828', '#003049', 12000],
  ['bergamo', 'Befane di Bergamo', 'Bergamo', 'ITA', 'reserve', 46, '#283618', '#dda15e', 8500],
  /* v106 : Ligue latine (les 6 premiers clubs français et italiens + 4 espagnols) */
  ['madrid', 'Osos de Madrid', 'Madrid', 'ESP', 'la', 83, '#f4f1e8', '#6a2fa0', 31000],
  ['barcelona', 'Dracs de Barcelona', 'Barcelona', 'ESP', 'la', 80, '#12918a', '#f26a1b', 29000],
  ['sevilla', 'Lagartos de Sevilla', 'Sevilla', 'ESP', 'la', 68, '#1c1c20', '#f2a900', 19000],
  ['toledo', 'Hechiceros de Toledo', 'Toledo', 'ESP', 'la', 58, '#14264f', '#8cc63f', 12000],
  /* v106 : Ligue scandinave */
  ['stockholm', 'Stockholm Runmästare', 'Stockholm', 'SWE', 'sc', 78, '#8b929c', '#1fb5d8', 27000],
  ['goteborg', 'Göteborg Krakar', 'Göteborg', 'SWE', 'sc', 70, '#12918a', '#d8bd8a', 21000],
  ['uppsala', 'Uppsala Völvor', 'Uppsala', 'SWE', 'sc', 60, '#6a2fa0', '#f2a900', 13000],
  ['malmo', 'Malmö Gripar', 'Malmö', 'SWE', 'sc', 55, '#f4f1e8', '#d62828', 11000],
  ['oslo', 'Oslo Valkyrjer', 'Oslo', 'NOR', 'sc', 76, '#d62828', '#f4f1e8', 25000],
  ['bergen', 'Bergen Huldrer', 'Bergen', 'NOR', 'sc', 68, '#1f8a3b', '#f26a1b', 19000],
  ['trondheim', 'Trondheim Nøkker', 'Trondheim', 'NOR', 'sc', 61, '#1f5fd0', '#8fc7ee', 14000],
  ['tromso', 'Tromsø Nordlys', 'Tromsø', 'NOR', 'sc', 52, '#14264f', '#8cc63f', 9000],
  ['kobenhavn', 'København Lindorme', 'København', 'DEN', 'sc', 79, '#0f4a33', '#f2a900', 28000],
  ['aarhus', 'Aarhus Ellefolk', 'Aarhus', 'DEN', 'sc', 64, '#8cc63f', '#0f4a33', 16000],
  ['odense', 'Odense Snedronninger', 'Odense', 'DEN', 'sc', 56, '#1fb5d8', '#f4f1e8', 11000],
  ['helsinki', 'Helsinki Sammot', 'Helsinki', 'FIN', 'sc', 69, '#7a1228', '#f2a900', 20000],
  ['turku', 'Turku Tietäjät', 'Turku', 'FIN', 'sc', 58, '#ffdd33', '#1f5fd0', 12000],
  ['tampere', 'Tampere Tuliketut', 'Tampere', 'FIN', 'sc', 54, '#f26a1b', '#14264f', 10000],
  ['reykjavik', 'Reykjavík Álfar', 'Reykjavík', 'ISL', 'sc', 60, '#1c1c20', '#d62828', 13000],
  ['akureyri', 'Akureyri Tröll', 'Akureyri', 'ISL', 'sc', 47, '#7a4a25', '#d8bd8a', 7500],
  /* v106 : Ligue d'Europe centrale */
  ['berlin', 'Berliner Weiße Frauen', 'Berlin', 'GER', 'ce', 82, '#1c1c20', '#f4f1e8', 30000],
  ['munchen', 'Münchner Wolpertinger', 'München', 'GER', 'ce', 80, '#1f5fd0', '#f4f1e8', 29000],
  ['hamburg', 'Hamburger Klabauter', 'Hamburg', 'GER', 'ce', 68, '#d62828', '#f2a900', 19000],
  ['koln', 'Kölner Heinzelmännchen', 'Köln', 'GER', 'ce', 62, '#f4f1e8', '#d62828', 15000],
  ['krakow', 'Smoki Kraków', 'Kraków', 'POL', 'ce', 74, '#8fc7ee', '#14264f', 24000],
  ['warszawa', 'Bazyliszki Warszawa', 'Warszawa', 'POL', 'ce', 70, '#7a1228', '#f2a900', 21000],
  ['gdansk', 'Bursztyny Gdańsk', 'Gdańsk', 'POL', 'ce', 56, '#f2a900', '#14264f', 11000],
  ['amsterdam', 'Amsterdamse Heksen', 'Amsterdam', 'NED', 'ce', 73, '#f26a1b', '#6a2fa0', 23000],
  ['rotterdam', 'Rotterdamse Spookschepen', 'Rotterdam', 'NED', 'ce', 62, '#12918a', '#f4f1e8', 14000],
  ['bruxelles', 'Sorciers de Bruxelles', 'Bruxelles', 'BEL', 'ce', 69, '#ffdd33', '#1c1c20', 19000],
  ['antwerpen', 'Antwerpse Reuzen', 'Antwerpen', 'BEL', 'ce', 60, '#d8bd8a', '#7a1228', 13500],
  ['wien', 'Wiener Zauberflöten', 'Wien', 'AUT', 'ce', 75, '#d81b78', '#f4f1e8', 25000],
  ['salzburg', 'Salzburger Perchten', 'Salzburg', 'AUT', 'ce', 58, '#8b929c', '#d62828', 12000],
  ['praha', 'Golemové Praha', 'Praha', 'CZE', 'ce', 72, '#7a4a25', '#f2a900', 22000],
  ['brno', 'Draci Brno', 'Brno', 'CZE', 'ce', 55, '#8cc63f', '#0f4a33', 10500],
  ['luxembourg', 'Melusina Lëtzebuerg', 'Luxembourg', 'LUX', 'ce', 50, '#1fb5d8', '#f4f1e8', 8000],
  /* v193 : cinq villes remplacées (Canterbury, Norwich, Stirling, Swansea, Utrecht) ; elles restent dans les parties commencées avant, avec des couleurs distinctes */
  ['canterbury', 'Canterbury Conjurers', 'Canterbury', 'ENG', 'reserve', 66, '#1f5fd0', '#f2a900', 16000],
  ['norwich', 'Norwich Nightshades', 'Norwich', 'ENG', 'reserve', 58, '#1c1c20', '#8cc63f', 14000],
  ['stirling', 'Stirling Selkies', 'Stirling', 'SCO', 'reserve', 50, '#8fc7ee', '#14264f', 9000],
  ['swansea', 'Swansea Sorcerers', 'Swansea', 'WAL', 'reserve', 68, '#f4f1e8', '#0f4a33', 19000],
  ['utrecht', 'Utrechtse Witte Wieven', 'Utrecht', 'NED', 'reserve', 57, '#12918a', '#f4f1e8', 11500],
];

/* v114 : noms des clubs et des ligues au choix (Règles et réglages › Noms) : « local » = la langue du pays (CLUBS[1], ville CLUBS[2]),
   « en » = tout en anglais, « fr » = tout en français. NOMS_CLUBS[id] = [anglais, français] ; VILLES_LANGUES[id] = [ville en anglais, en français]
   quand elle diffère de la ville locale. Les ligues portent leurs trois noms dans LIGUES[i].noms (nom long, nom court). */
const NOMS_CLUBS = {
  bath:['Bath Gorgons', 'Gorgones de Bath'], york:['York Phantoms', 'Fantômes d\'York'], canterbury:['Canterbury Conjurers', 'Conjurateurs de Cantorbéry'],
  glastonbury:['Glastonbury Grimoires', 'Grimoires de Glastonbury'], whitby:['Whitby Warlocks', 'Sorciers de Whitby'], norwich:['Norwich Nightshades', 'Belladones de Norwich'],
  oxford:['Oxford Oracles', 'Oracles d\'Oxford'], inverness:['Inverness Kelpies', 'Kelpies d\'Inverness'], aberdeen:['Aberdeen Alchemists', 'Alchimistes d\'Aberdeen'],
  stirling:['Stirling Selkies', 'Selkies de Stirling'], conwy:['Conwy Cauldrons', 'Chaudrons de Conwy'], swansea:['Swansea Sorcerers', 'Ensorceleurs de Swansea'],
  aberystwyth:['Aberystwyth Augurs', 'Augures d\'Aberystwyth'], galway:['Galway Banshees', 'Banshees de Galway'], cork:['Cork Cloakwings', 'Capes volantes de Cork'],
  dublin:['Dublin Druids', 'Druides de Dublin'],
  rennes:['Rennes Enchanters', 'Enchanteurs de Rennes'], paris:['Paris Gargoyles', 'Gargouilles de Paris'], lyon:['Lyon Mages', 'Mages de Lyon'],
  carcassonne:['Carcassonne Witches', 'Sorcières de Carcassonne'], nantes:['Nantes Falcons', 'Faucons de Nantes'], strasbourg:['Strasbourg Owls', 'Hiboux de Strasbourg'],
  besancon:['Besançon Wyverns', 'Vouivres de Besançon'], brest:['Brest Korrigans', 'Korrigans de Brest'], toulouse:['Toulouse Goosefoot Queens', 'Pédauques de Toulouse'],
  bordeaux:['Bordeaux Spectres', 'Spectres de Bordeaux'], marseille:['Marseille Sirens', 'Sirènes de Marseille'], poitiers:['Poitiers Melusines', 'Mélusines de Poitiers'],
  lille:['Lille Comets', 'Comètes de Lille'], montpellier:['Montpellier Mandrakes', 'Mandragores de Montpellier'], reims:['Reims Unicorns', 'Licornes de Reims'],
  grenoble:['Grenoble Spells', 'Sortilèges de Grenoble'],
  benevento:['Benevento Witches', 'Sorcières de Bénévent'], perugia:['Perugia Griffins', 'Griffons de Pérouse'], venezia:['Venice Phoenixes', 'Phénix de Venise'],
  milano:['Milan Serpents', 'Guivres de Milan'], torino:['Turin Talismans', 'Talismans de Turin'], arezzo:['Arezzo Chimeras', 'Chimères d\'Arezzo'],
  napoli:['Naples Sibyls', 'Sibylles de Naples'], roma:['Rome Haruspices', 'Haruspices de Rome'], firenze:['Florence Astrologers', 'Astrologues de Florence'],
  palermo:['Palermo Gorgons', 'Gorgones de Palerme'], bologna:['Bologna Imps', 'Follets de Bologne'], genova:['Genoa Lanterns', 'Lanternes de Gênes'],
  verona:['Verona Charmers', 'Charmeurs de Vérone'], trieste:['Trieste Spirits', 'Esprits de Trieste'], bari:['Bari Dragons', 'Dragons de Bari'],
  bergamo:['Bergamo Befanas', 'Befanas de Bergame'],
  madrid:['Madrid Bears', 'Ours de Madrid'], barcelona:['Barcelona Drakes', 'Dracs de Barcelone'], sevilla:['Seville Lizards', 'Lézards de Séville'],
  toledo:['Toledo Necromancers', 'Nécromanciens de Tolède'],
  stockholm:['Stockholm Runemasters', 'Maîtres des runes de Stockholm'], goteborg:['Gothenburg Krakens', 'Krakens de Göteborg'], uppsala:['Uppsala Seeresses', 'Voyantes d\'Uppsala'],
  malmo:['Malmö Griffins', 'Griffons de Malmö'], oslo:['Oslo Valkyries', 'Valkyries d\'Oslo'], bergen:['Bergen Hulders', 'Huldres de Bergen'],
  trondheim:['Trondheim Nixies', 'Nixes de Trondheim'], tromso:['Tromsø Auroras', 'Aurores de Tromsø'], kobenhavn:['Copenhagen Lindorms', 'Lindorms de Copenhague'],
  aarhus:['Aarhus Elfkin', 'Elfes d\'Aarhus'], odense:['Odense Snow Queens', 'Reines des neiges d\'Odense'], helsinki:['Helsinki Sampos', 'Sampos d\'Helsinki'],
  turku:['Turku Sages', 'Sages de Turku'], tampere:['Tampere Firefoxes', 'Renards de feu de Tampere'], reykjavik:['Reykjavík Hidden Folk', 'Peuple caché de Reykjavík'],
  akureyri:['Akureyri Trolls', 'Trolls d\'Akureyri'],
  berlin:['Berlin White Ladies', 'Dames blanches de Berlin'], munchen:['Munich Wolpertingers', 'Wolpertingers de Munich'], hamburg:['Hamburg Kobolds', 'Kobolds de Hambourg'],
  koln:['Cologne Heinzelmen', 'Lutins de Cologne'], krakow:['Kraków Dragons', 'Dragons de Cracovie'], warszawa:['Warsaw Basilisks', 'Basilics de Varsovie'],
  gdansk:['Gdańsk Ambers', 'Ambres de Gdańsk'], amsterdam:['Amsterdam Witches', 'Sorcières d\'Amsterdam'], utrecht:['Utrecht White Ladies', 'Dames blanches d\'Utrecht'],
  bruxelles:['Brussels Spellbinders', 'Sorciers de Bruxelles'], antwerpen:['Antwerp Giants', 'Géants d\'Anvers'], wien:['Vienna Magic Flutes', 'Flûtes enchantées de Vienne'],
  salzburg:['Salzburg Perchten', 'Perchten de Salzbourg'], praha:['Prague Golems', 'Golems de Prague'], brno:['Brno Wyrms', 'Wyrms de Brno'],
  luxembourg:['Luxembourg Melusines', 'Mélusines de Luxembourg'],
  liverpool:['Liverpool Liver Birds', 'Oiseaux Liver de Liverpool'], london:['London Ravens', 'Corbeaux de Londres'], edinburgh:['Edinburgh Poltergeists', 'Esprits frappeurs d\'Édimbourg'], cardiff:['Cardiff Red Dragons', 'Dragons rouges de Cardiff'], rotterdam:['Rotterdam Ghost Ships', 'Vaisseaux fantômes de Rotterdam'],   // v193
};
const VILLES_LANGUES = {london:[null, 'Londres'], edinburgh:[null, 'Édimbourg'], canterbury:[null, 'Cantorbéry'], benevento:[null, 'Bénévent'], perugia:[null, 'Pérouse'], venezia:['Venice', 'Venise'], milano:['Milan', 'Milan'],
  torino:['Turin', 'Turin'], napoli:['Naples', 'Naples'], roma:['Rome', 'Rome'], firenze:['Florence', 'Florence'], palermo:[null, 'Palerme'], bologna:[null, 'Bologne'],
  genova:['Genoa', 'Gênes'], verona:[null, 'Vérone'], bergamo:[null, 'Bergame'], barcelona:[null, 'Barcelone'], sevilla:['Seville', 'Séville'], toledo:[null, 'Tolède'],
  goteborg:['Gothenburg', null], kobenhavn:['Copenhagen', 'Copenhague'], munchen:['Munich', 'Munich'], hamburg:[null, 'Hambourg'], koln:['Cologne', 'Cologne'],
  krakow:[null, 'Cracovie'], warszawa:['Warsaw', 'Varsovie'], bruxelles:['Brussels', null], antwerpen:['Antwerp', 'Anvers'], wien:['Vienna', 'Vienne'],
  salzburg:[null, 'Salzbourg'], praha:['Prague', 'Prague']};
const LANGUES_NOMS = [['local', 'Langue du pays', 'Gargouilles de Paris, Golemové Praha'], ['en', 'Tout en anglais', 'Paris Gargoyles, Prague Golems'], ['fr', 'Tout en français', 'Oracles d\'Oxford, Golems de Prague']];

/* Origine des joueurs d'un club selon sa nation : [nation, poids] */
const ORIGINES = {   // v106 : les nouveaux joueurs d'un club viennent surtout de son pays, un peu des voisins
  ENG:[['ENG', 70], ['SCO', 8], ['WAL', 8], ['IRL', 7], ['FRA', 4], ['ITA', 3]],
  SCO:[['SCO', 65], ['ENG', 15], ['IRL', 8], ['WAL', 6], ['FRA', 3], ['ITA', 3]],
  WAL:[['WAL', 65], ['ENG', 15], ['SCO', 7], ['IRL', 7], ['FRA', 3], ['ITA', 3]],
  IRL:[['IRL', 68], ['ENG', 12], ['SCO', 8], ['WAL', 6], ['FRA', 3], ['ITA', 3]],
  FRA:[['FRA', 82], ['ITA', 5], ['ESP', 5], ['BEL', 3], ['ENG', 3], ['LUX', 2]],
  ITA:[['ITA', 83], ['FRA', 6], ['ESP', 5], ['AUT', 2], ['ENG', 2], ['CZE', 2]],
  ESP:[['ESP', 82], ['FRA', 6], ['ITA', 5], ['ENG', 3], ['IRL', 2], ['GER', 2]],
  SWE:[['SWE', 72], ['NOR', 8], ['DEN', 8], ['FIN', 8], ['ISL', 4]],
  NOR:[['NOR', 72], ['SWE', 10], ['DEN', 8], ['ISL', 6], ['FIN', 4]],
  DEN:[['DEN', 72], ['SWE', 10], ['NOR', 8], ['GER', 6], ['ISL', 4]],
  FIN:[['FIN', 76], ['SWE', 12], ['NOR', 5], ['DEN', 4], ['ISL', 3]],
  ISL:[['ISL', 70], ['NOR', 10], ['DEN', 10], ['SWE', 6], ['FIN', 4]],
  GER:[['GER', 74], ['AUT', 7], ['POL', 6], ['NED', 4], ['CZE', 4], ['BEL', 3], ['LUX', 2]],
  POL:[['POL', 80], ['CZE', 8], ['GER', 8], ['AUT', 4]],
  NED:[['NED', 72], ['BEL', 12], ['GER', 8], ['LUX', 4], ['DEN', 4]],
  BEL:[['BEL', 68], ['NED', 12], ['FRA', 8], ['LUX', 6], ['GER', 6]],
  AUT:[['AUT', 72], ['GER', 12], ['CZE', 8], ['POL', 4], ['ITA', 4]],
  CZE:[['CZE', 78], ['POL', 8], ['AUT', 7], ['GER', 7]],
  LUX:[['LUX', 62], ['BEL', 12], ['FRA', 10], ['GER', 10], ['NED', 6]],
};

/* Banques de noms (courants et réels, jamais ceux d'un personnage connu de l'univers d'origine). v105 : environ 60 prénoms masculins (h),
   60 féminins (f) et 120 à 150 noms par nation ; p = h puis f (tirage à parts égales, et les anciens joueurs gardent leur prénom et leur genre). */
const NOMS = {
  ENG:{h:['James','Thomas','Oliver','Jack','Samuel','Daniel','Joseph','Matthew','Luke','Ethan','Callum','Ryan','Adam','Ben','Henry','Edward','Lewis','Toby','Alfie','Archie','William','George','Charlie','Harrison','Joshua','Alexander','Benjamin','Isaac','Max','Theo','Leo','Freddie','Jacob','Noah','Elliot','Reuben','Sebastian','Tobias','Dominic','Frederick','Jasper','Rupert','Nathaniel','Barnaby','Christopher','Michael','Andrew','Peter','Simon','Stephen','Mark','Jonathan','Nicholas','Robert','Richard','Anthony','Joel','Aaron','Connor'],
       f:['Emily','Sophie','Charlotte','Amelia','Grace','Lucy','Hannah','Ellie','Megan','Chloe','Isabel','Rosie','Abigail','Freya','Holly','Jessica','Lauren','Phoebe','Martha','Imogen','Olivia','Ava','Mia','Ella','Evie','Poppy','Sienna','Florence','Matilda','Daisy','Alice','Harriet','Eleanor','Georgia','Rebecca','Sarah','Rachel','Laura','Natalie','Victoria','Bethany','Jasmine','Kate','Emma','Anna','Zoe','Millie','Esme','Beatrice','Penelope','Ruby','Scarlett','Maisie','Elizabeth','Catherine','Joanna','Naomi','Tilly','Faye','Rosalind'],
       n:['Ashworth','Barlow','Bentley','Blackwell','Bradshaw','Brook','Cartwright','Clayton','Cooke','Crossley','Dawson','Denton','Ellison','Fairley','Fletcher','Foster','Garside','Gould','Hadley','Hargreaves','Hartley','Hewitt','Holloway','Hopkins','Kendall','Lambert','Langley','Lowe','Marsh','Mercer','Middleton','Norris','Oakley','Parsons','Pickering','Prescott','Radcliffe','Rowley','Sheridan','Shaw','Simmonds','Stanton','Thornton','Townsend','Walsh','Warren','Whitaker','Winslow','Yates','Hastings','Ackroyd','Ainsworth','Allerton','Appleby','Armitage','Ashby','Atherton','Bainbridge','Barker','Barnes','Bartlett','Baxter','Beckett','Bellamy','Benson','Birch','Bishop','Booth','Bramley','Briggs','Broadbent','Buckley','Burton','Butler','Carver','Chadwick','Chapman','Coates','Collier','Cowley','Crane','Dale','Davenport','Dixon','Draper','Eastwood','Elliott','Emerson','Farrow','Fenwick','Fielding','Foxley','Gardner','Gibbs','Goodwin','Greaves','Hales','Hammond','Harding','Hawkins','Haywood','Hollis','Holt','Horton','Ingram','Jarvis','Kirby','Knowles','Lancaster','Latham','Lockwood','Mallory','Mason','Metcalfe','Milner','Morley','Nash','Newman','Nicholls','Oldham','Osborne','Palmer','Payne','Pearce','Penrose','Pollard','Porter','Ratcliffe','Redfern','Rhodes','Ridley','Rushworth','Sadler','Sanderson','Sargent','Sawyer','Sexton','Shepherd','Slater','Spencer','Stokes','Sumner','Swift','Tanner','Thwaite','Tillotson','Turnbull','Underwood','Wainwright','Webster','Wheeler','Whitmore','Wilkinson','Woodhouse']},
  SCO:{h:['Callum','Euan','Fraser','Hamish','Angus','Ross','Lachlan','Calum','Duncan','Alasdair','Ewan','Gregor','Malcolm','Rory','Struan','Andrew','Archie','Blair','Bruce','Cameron','Craig','Dougal','Douglas','Finlay','Gordon','Graeme','Iain','Innes','Jamie','Keir','Kenneth','Logan','Murdo','Neil','Robbie','Ruaridh','Scott','Stuart','Torquil','Alistair','Archibald','Brodie','Colin','Fergus','Gavin','Grant','Hector','Kyle','Lennox','Lewis','Magnus','Ninian','Ewen','Robert','Alexander','Thomas','Calan','Callan','Hugh','Jock'],
       f:['Kirsty','Isla','Eilidh','Morag','Fiona','Ailsa','Catriona','Mhairi','Skye','Iona','Shona','Heather','Rhona','Kenzie','Elspeth','Aileen','Alison','Annie','Bonnie','Caitlin','Christina','Elsie','Effie','Esme','Fenella','Flora','Freya','Georgina','Gillian','Greer','Hannah','Isobel','Jean','Jessie','Kirsten','Leah','Lorna','Maisie','Mairi','Marion','Moira','Morven','Nicola','Rachel','Rowan','Sheena','Sophie','Una','Lesley','Ishbel','Kenna','Thea','Rosslyn','Senga','Euphemia','Alexis','Beth','Eilish','Shonagh'],
       n:['MacLeod','Campbell','Fraser','Murray','Sinclair','Buchanan','Drummond','Ferguson','Gillespie','Graham','Henderson','Kerr','Lindsay','MacAulay','MacIntyre','MacKenzie','MacNeil','Munro','Ogilvy','Paterson','Ramsay','Robertson','Ross','Sutherland','Urquhart','Wallace','Cameron','Grant','Abernethy','Dunbar','Aitken','Allan','Anderson','Baird','Balfour','Boyd','Brodie','Bruce','Burns','Cairns','Chalmers','Christie','Crawford','Cunningham','Dalgleish','Davidson','Dickson','Douglas','Duff','Elliot','Erskine','Findlay','Fleming','Forbes','Forsyth','Galbraith','Gibson','Gordon','Gow','Guthrie','Haig','Hamilton','Hay','Hunter','Inglis','Innes','Irvine','Jardine','Johnston','Keith','Kidd','Kinnear','Kirkland','Lamont','Leslie','Liddell','Little','Logan','Mackay','MacDonald','MacGregor','MacInnes','MacKinnon','MacLean','MacPherson','MacRae','Maxwell','McBride','McCallum','McDougall','McEwan','McFarlane','McGill','McLaren','McNab','Menzies','Moffat','Morrison','Muir','Napier','Nicolson','Pringle','Rae','Reid','Rennie','Ritchie','Scott','Stewart','Strachan','Swanson','Tait','Thomson','Wilson','Wishart','Young','Aird','Dunlop','Lennox','Lyall','Mathieson','Melville','Mowat','Rankin','Shearer','Souter','Tulloch','Waddell','Weir','Bannerman','Carnegie','Cochrane','Dewar','Fyfe','Laird','Lauder','Rutherford']},
  WAL:{h:['Rhys','Dylan','Gethin','Iwan','Owain','Gareth','Dafydd','Emyr','Huw','Aled','Tomos','Cai','Ieuan','Rhodri','Sion','Alun','Arwel','Bryn','Caradog','Carwyn','Cledwyn','Dai','Deiniol','Dewi','Dyfan','Eifion','Elis','Emlyn','Gruffydd','Gwilym','Gwion','Hywel','Idris','Ifan','Islwyn','Llŷr','Macsen','Meirion','Osian','Peredur','Rhydian','Steffan','Taliesin','Tegid','Trystan','Wyn','Ynyr','Brychan','Cadoc','Cynan','Einion','Geraint','Glyn','Iestyn','Ioan','Math','Prys','Rhun','Twm','Gwyn'],
       f:['Cerys','Ffion','Seren','Lowri','Nia','Carys','Bethan','Eleri','Gwen','Mali','Elin','Megan','Angharad','Tegan','Rhiannon','Alaw','Anwen','Awen','Betsan','Branwen','Catrin','Delyth','Eirlys','Elain','Eluned','Enfys','Glenys','Gwenllian','Gwenno','Haf','Heledd','Heulwen','Lleucu','Llinos','Luned','Mabli','Mair','Mererid','Morwenna','Nerys','Nesta','Olwen','Rhian','Rhoswen','Sara','Sian','Sioned','Tanwen','Tirion','Wenna','Ceinwen','Dilys','Efa','Gwyneth','Lois','Menna','Siwan','Teleri','Manon','Eirian'],
       n:['Llewellyn','Pritchard','Bowen','Griffiths','Howells','Jenkins','Lloyd','Meredith','Morgan','Parry','Powell','Price','Pugh','Rees','Roberts','Thomas','Vaughan','Watkins','Hughes','Evans','Owen','Prosser','Probert','Gwynne','Bevan','Cadwallader','Maddock','Pryce','Rowlands','Tudor','Beddoe','Breese','Davies','Edwards','Ellis','Gittins','Gough','Griffin','Gwyther','Harries','Hopkin','Humphreys','Jarman','Jones','Kinsey','Lewis','Llywelyn','Madoc','Mathias','Mostyn','Nicholas','Perkins','Phillips','Pennant','Powys','Preece','Prothero','Pryor','Rowland','Samuel','Trevor','Walters','Wynn','Bennett','Brace','Daniel','David','Dyer','Eynon','Gower','Hoskins','Jeffreys','John','Kendrick','Lougher','Merrick','Moses','Owens','Parkhouse','Penry','Philpin','Pumphrey','Rhydderch','Richards','Rosser','Sayce','Seys','Stradling','Treharne','Upton','Voyle','Waters','Wogan','Yorath','Bowden','Cadogan','Caradoc','Cradock','Ednyfed','Gwilliam','Ithel','Jenkin','Kemeys','Lewys','Mathew','Meyrick','Morris','Nanney','Picton','Prydderch','Rhys','Salusbury','Vychan']},
  IRL:{h:['Cian','Darragh','Eoin','Fionn','Oisín','Ronan','Seán','Tadhg','Niall','Cathal','Ciarán','Diarmuid','Colm','Liam','Pádraig','Aidan','Alan','Barry','Brendan','Brian','Cormac','Conor','Conall','Declan','Dónal','Donnacha','Eamon','Enda','Fergal','Fiachra','Finbar','Garrett','Kevin','Killian','Lorcan','Mícheál','Odhrán','Pearse','Peadar','Ruairí','Senan','Shane','Tiernan','Ultan','Cillian','Dara','Emmet','Kieran','Rian','Seosamh','Darren','Dermot','Fintan','Jarlath','Turlough','Colman','Muiris','Proinsias','Caolán','Daithí'],
       f:['Aoife','Ciara','Niamh','Saoirse','Róisín','Clodagh','Orla','Siobhán','Caoimhe','Áine','Gráinne','Maeve','Sorcha','Éabha','Muireann','Ailbhe','Aisling','Aoibheann','Bláthnaid','Bríd','Clíona','Dearbhla','Deirdre','Eimear','Eileen','Emer','Fiadh','Fionnuala','Gobnait','Laoise','Líadan','Mairéad','Máire','Nuala','Órfhlaith','Ríona','Rónait','Sadhbh','Sinéad','Úna','Darina','Doireann','Ellen','Fidelma','Isolde','Mella','Neasa','Nessa','Oonagh','Ríonach','Sláine','Treasa','Aoibhinn','Caitríona','Ciannait','Méabh','Ailís','Brónach','Cáit','Eithne'],
       n:['Brennan','Byrne','Callaghan','Daly','Doherty','Dunne','Fitzgerald','Gallagher','Healy','Hennessy','Kavanagh','Keane','Kennedy','Madden','McCarthy','McGrath','Nolan','O\'Brien','O\'Connell','O\'Donnell','O\'Neill','O\'Sullivan','Power','Quinlan','Regan','Sheehan','Tierney','Whelan','Cullen','Delaney','Ahern','Barrett','Boland','Bourke','Boyle','Brady','Buckley','Cahill','Carey','Carroll','Casey','Clancy','Coakley','Coleman','Collins','Concannon','Connolly','Corcoran','Costello','Coughlan','Cronin','Crowley','Cunningham','Curran','Deasy','Dempsey','Devlin','Dolan','Donnelly','Donovan','Dooley','Dowling','Doyle','Duggan','Egan','Fahy','Fallon','Farrell','Feeney','Flanagan','Flynn','Foley','Gaffney','Garvey','Geraghty','Gilligan','Gleeson','Griffin','Hanlon','Hayes','Hegarty','Higgins','Hogan','Horgan','Hurley','Kearney','Keating','Kelleher','Kenny','Keogh','Kinsella','Lalor','Lenihan','Lynch','Mahony','Maguire','McAuliffe','McCann','McDermott','McEvoy','McGovern','McKenna','McLoughlin','McNamara','Meagher','Molloy','Moloney','Moran','Mulcahy','Mullan','Murphy','Naughton','O\'Callaghan','O\'Dwyer','O\'Flaherty','O\'Mahony','O\'Reilly','O\'Rourke','O\'Shea','Phelan','Quigley','Quinn','Rafferty','Redmond','Roche','Ryan','Scanlon','Shanahan','Slattery','Sweeney','Toomey','Tracey','Twomey','Ward','Hickey','Hartnett','Fennelly','Moynihan','Lacey','Mooney','Brosnan','Cleary','Considine','Dunphy','Galvin','Hanrahan','Lyons','Morrissey']},
  FRA:{h:['Lucas','Hugo','Louis','Gabriel','Arthur','Jules','Raphaël','Théo','Nathan','Maxime','Antoine','Baptiste','Clément','Romain','Quentin','Mathis','Victor','Bastien','Adrien','Paul','Alexandre','Benjamin','Charles','Corentin','Damien','Dorian','Édouard','Émile','Étienne','Florian','François','Gaël','Guillaume','Jérémy','Julien','Kévin','Léo','Loïc','Lucien','Marius','Martin','Mathéo','Nicolas','Olivier','Pierre','Rémi','Robin','Samuel','Sébastien','Simon','Thibault','Thomas','Timothée','Tristan','Valentin','Yann','Yanis','Axel','Benoît','Gaspard','Noé'],
       f:['Léa','Chloé','Manon','Camille','Inès','Jade','Louise','Zoé','Clara','Juliette','Margaux','Élise','Romane','Anaïs','Lucie','Pauline','Mathilde','Agathe','Salomé','Eva','Adèle','Alice','Amandine','Apolline','Aurélie','Bérénice','Capucine','Céline','Charlotte','Claire','Constance','Diane','Éloïse','Emma','Estelle','Faustine','Hélène','Héloïse','Iris','Joséphine','Justine','Laure','Léonie','Lina','Lisa','Louna','Maëlle','Marine','Mélanie','Nina','Noémie','Océane','Ophélie','Rose','Sarah','Solène','Suzanne','Victoire','Violette','Yasmine','Garance'],
       n:['Aubert','Barbier','Bertrand','Blanchard','Boyer','Brunet','Carpentier','Chevalier','Clément','Colin','Delmas','Deschamps','Duval','Fabre','Faure','Fournier','Gaillard','Garnier','Guérin','Hamon','Jacquet','Joly','Lacroix','Lambert','Laurent','Leclerc','Lefèvre','Lemaire','Lenoir','Marchand','Masson','Mercier','Meunier','Moulin','Noël','Perrin','Picard','Poirier','Renard','Rey','Roche','Roussel','Roux','Sabatier','Tessier','Vasseur','Vidal','Vincent','Arnal','Cabrol','Adam','Andrieu','Arnaud','Bailly','Baron','Barre','Besson','Blanc','Bonnet','Bouvier','Brun','Caron','Chauvin','Collet','Cordier','Courtois','Cousin','Dumas','Dupont','Durand','Dubois','Fleury','Fontaine','Fortin','Gauthier','Germain','Gilbert','Girard','Gros','Guillot','Hébert','Huet','Humbert','Jacob','Julien','Lebrun','Leblanc','Lecomte','Leroy','Lemoine','Marie','Martin','Michaud','Millet','Morel','Muller','Olivier','Pagès','Payet','Petit','Philippe','Prévost','Rivière','Robin','Rolland','Rousseau','Royer','Simon','Thomas','Vallet','Vautrin','Aubry','Bousquet','Cazals','Combes','Delaunay','Dupuis','Ferrand','Guilhem','Labbé','Langlois','Marty','Maury','Pujol','Rigal','Teyssier','Vernet','Bourdon','Carré','Charpentier','Couderc','Delorme','Gay','Léger','Mallet','Maréchal','Pascal','Poulain','Raynaud','Salmon','Tardieu','Valette','Verdier','Alibert','Bonnafous','Cassagne','Delpech','Escande','Fabié']},
  ITA:{h:['Lorenzo','Matteo','Leonardo','Alessandro','Francesco','Andrea','Riccardo','Tommaso','Gabriele','Davide','Federico','Simone','Pietro','Marco','Luca','Alberto','Antonio','Angelo','Bruno','Carlo','Cristian','Daniele','Diego','Edoardo','Elia','Emanuele','Enrico','Fabio','Filippo','Giacomo','Giorgio','Giovanni','Giuseppe','Jacopo','Manuel','Massimo','Mattia','Michele','Nicolò','Paolo','Raffaele','Roberto','Salvatore','Samuele','Sergio','Stefano','Valerio','Vincenzo','Umberto','Ettore','Gianluca','Luigi','Nicola','Ottavio','Renato','Tiziano','Vittorio','Alessio','Dario','Ivo'],
       f:['Giulia','Sofia','Aurora','Alice','Ginevra','Chiara','Martina','Beatrice','Francesca','Elena','Sara','Vittoria','Noemi','Camilla','Bianca','Alessia','Anna','Arianna','Benedetta','Carlotta','Caterina','Cecilia','Claudia','Costanza','Elisa','Eleonora','Emma','Federica','Gaia','Giada','Greta','Ilaria','Irene','Laura','Letizia','Lucia','Ludovica','Maria','Marta','Matilde','Michela','Nicole','Paola','Rebecca','Serena','Silvia','Sveva','Teresa','Valentina','Viola','Agnese','Angelica','Asia','Debora','Emilia','Fiamma','Giorgia','Linda','Margherita','Rachele'],
       n:['Bianchi','Romano','Colombo','Ricci','Marino','Greco','Bruno','Gallo','Conti','De Luca','Mancini','Costa','Giordano','Rizzo','Lombardi','Moretti','Barbieri','Fontana','Santoro','Mariani','Rinaldi','Caruso','Ferrara','Galli','Martini','Leone','Longo','Gentile','Martinelli','Vitale','Serra','Coppola','De Santis','Fabbri','Bellini','Ferri','Pellegrini','Palumbo','Sanna','Orlando','Amato','Basile','Battaglia','Bernardi','Bianco','Bonetti','Bruni','Caputo','Carbone','Cattaneo','Cirillo','Colonna','Conte','Cristiani','D\'Amico','D\'Angelo','De','Rosa','Donati','Esposito','Farina','Ferraro','Fiore','Gatti','Giuliani','Grasso','Guerra','Lanza','Lombardo','Mancuso','Marchetti','Marini','Mazza','Messina','Monti','Morelli','Negri','Neri','Palmieri','Parisi','Pace','Pagano','Piras','Poli','Porcu','Riva','Rossetti','Rossi','Ruggiero','Russo','Sala','Salvi','Sartori','Silvestri','Testa','Valentini','Villa','Zanetti','Zanella','Agostini','Albanese','Arena','Barone','Benedetti','Bertolini','Brambilla','Castelli','Cocco','Corsi','Damiani','Di','Stefano','Fadda','Ferrante','Franco','Gentili','Grassi','Leoni','Longhi','Lucchesi','Magri','Mele','Melis','Montanari','Mura','Nardi','Orsini','Pellegrino','Pepe','Piazza','Pozzi','Rocca','Romeo','Sacco','Santini','Sorrentino','Tedesco','Toscano','Vacca','Valli','Vitali','Zappa']},
  ESP:{h:['Alejandro','Pablo','Daniel','Javier','Adrián','Álvaro','Diego','Hugo','Marcos','Sergio','Carlos','Mario','Iván','Rubén','Raúl','Jorge','Alberto','Fernando','Rafael','Andrés','Manuel','Antonio','Miguel','Ignacio','Gonzalo','Íñigo','Unai','Jaime','Óscar','Víctor','Enrique','Luis','Joaquín','Rodrigo','Martín','Samuel','Bruno','Nicolás','Guillermo','Tomás','Lucas','Aitor','Pau','Jordi','Xavier','Mateo','Ángel','Eduardo'],
       f:['Lucía','María','Paula','Laura','Marta','Andrea','Carmen','Sara','Alba','Elena','Claudia','Irene','Nerea','Julia','Ana','Cristina','Noelia','Rocío','Natalia','Patricia','Beatriz','Silvia','Raquel','Lorena','Teresa','Inés','Pilar','Aitana','Martina','Carla','Valeria','Olivia','Ainhoa','Leire','Nuria','Montse','Marina','Sofía','Celia','Blanca','Esther','Mireia','Gemma','Alicia','Isabel','Victoria'],
       n:['García','Martínez','López','Sánchez','Pérez','Gómez','Fernández','Ruiz','Díaz','Moreno','Muñoz','Álvarez','Romero','Alonso','Gutiérrez','Navarro','Torres','Domínguez','Vázquez','Ramos','Gil','Ramírez','Serrano','Blanco','Molina','Morales','Suárez','Ortega','Delgado','Castro','Ortiz','Rubio','Marín','Sanz','Iglesias','Medina','Garrido','Cortés','Castillo','Santos','Lozano','Guerrero','Cano','Prieto','Méndez','Cruz','Calvo','Gallego','Vidal','León','Márquez','Herrera','Peña','Flores','Cabrera','Campos','Vega','Fuentes','Carrasco','Diez','Caballero','Reyes','Nieto','Aguilar','Pascual','Santana','Herrero','Lorenzo','Montero','Hidalgo','Giménez','Ibáñez','Ferrer','Durán','Santiago','Benítez','Mora','Vicente','Arias','Vargas','Carmona','Crespo','Román','Pastor','Soto','Sáez','Velasco','Moya','Soler','Parra','Esteban','Bravo','Gallardo','Rojas','Echeverría','Aranda','Urquiza','Zubizarreta','Goikoetxea','Etxeberria','Puig','Vilanova','Casals']},
  DEN:{h:['Mads','Rasmus','Mikkel','Frederik','Christian','Anders','Jonas','Kasper','Oliver','Emil','Magnus','Nikolaj','Søren','Lars','Jens','Henrik','Peter','Thomas','Martin','Jesper','Morten','Simon','Mathias','Tobias','Lasse','Jakob','Asger','Malthe','Viktor','Aksel','Laurits','Carl','William','Noah','Oscar','Elias','Villads','Bertil','Esben','Troels','Torben','Ulrik','Niels','Kristian','Bjarke'],
       f:['Anna','Emma','Ida','Freja','Clara','Laura','Sofie','Mathilde','Cecilie','Line','Julie','Maja','Signe','Astrid','Karoline','Josefine','Mette','Camilla','Louise','Katrine','Marie','Pernille','Sara','Christina','Rikke','Tove','Nanna','Ingrid','Johanne','Alberte','Agnes','Esther','Karla','Liva','Sigrid','Silje','Dorthe','Hanne','Lise','Birgitte','Ellen','Vigga','Asta','Merete'],
       n:['Jensen','Nielsen','Hansen','Pedersen','Andersen','Christensen','Larsen','Sørensen','Rasmussen','Jørgensen','Petersen','Madsen','Kristensen','Olsen','Thomsen','Christiansen','Poulsen','Johansen','Møller','Mortensen','Knudsen','Jakobsen','Mikkelsen','Olesen','Frederiksen','Laursen','Henriksen','Lund','Schmidt','Eriksen','Holm','Kristiansen','Clausen','Simonsen','Svendsen','Andreasen','Iversen','Østergaard','Jeppesen','Vestergaard','Nissen','Lauridsen','Kjær','Jepsen','Mogensen','Bach','Thygesen','Friis','Dahl','Bruun','Lind','Skov','Damgaard','Brandt','Juhl','Toft','Holst','Bang','Krogh','Winther','Overgaard','Bundgaard','Thorsen','Kirkegaard','Rask','Lykke','Ravn','Gregersen','Mathiesen','Bertelsen','Fisker','Hald','Kofoed','Wulff','Egholm','Kjeldsen']},
  SWE:{h:['Erik','Lars','Karl','Anders','Johan','Per','Nils','Lennart','Mikael','Jan','Hans','Olof','Gustav','Axel','Oskar','Viktor','Filip','Emil','Linus','Isak','Hugo','Ludvig','Alexander','Sebastian','Jonas','Fredrik','Henrik','Magnus','Mattias','Andreas','Daniel','Joakim','Niklas','Pontus','Rasmus','Simon','Albin','Elias','Melker','Vilgot','Teodor','Valter','Sixten','Folke','Måns','Björn','Gunnar','Sven'],
       f:['Anna','Eva','Maria','Karin','Sara','Lena','Kerstin','Emma','Ingrid','Linnea','Elin','Ida','Klara','Maja','Ebba','Alva','Wilma','Astrid','Saga','Freja','Elsa','Alice','Julia','Moa','Matilda','Tilda','Hanna','Johanna','Sofia','Frida','Josefin','Malin','Therese','Jenny','Amanda','Lovisa','Agnes','Signe','Tove','Stina','Märta','Greta','Sigrid','Selma','Vera'],
       n:['Andersson','Johansson','Karlsson','Nilsson','Eriksson','Larsson','Olsson','Persson','Svensson','Gustafsson','Pettersson','Jonsson','Jansson','Hansson','Bengtsson','Jönsson','Lindberg','Jakobsson','Magnusson','Lindström','Olofsson','Lindqvist','Lindgren','Berg','Axelsson','Bergström','Lundberg','Lind','Lundgren','Lundqvist','Mattsson','Berglund','Fredriksson','Sandberg','Henriksson','Forsberg','Sjöberg','Wallin','Engström','Eklund','Danielsson','Lundin','Håkansson','Björk','Bergman','Gunnarsson','Holm','Wikström','Samuelsson','Isaksson','Fransson','Bergqvist','Nyström','Holmberg','Arvidsson','Löfgren','Söderberg','Nyberg','Blomqvist','Claesson','Nordström','Mårtensson','Lundström','Viklund','Björklund','Eliasson','Pålsson','Berggren','Sandström','Lund','Nordin','Ström','Åberg','Hermansson','Ekström','Holmgren','Sundberg','Hedlund','Dahlberg','Hellström','Sjögren','Abrahamsson','Falk','Öberg','Ek']},
  NOR:{h:['Ole','Lars','Jan','Per','Bjørn','Kjell','Svein','Arne','Knut','Hans','Geir','Tor','Terje','Morten','Rune','Trond','Espen','Øyvind','Eirik','Håkon','Sindre','Magnus','Sander','Jonas','Henrik','Kristian','Martin','Andreas','Even','Vegard','Aksel','Mathias','Tobias','Fredrik','Sigurd','Halvor','Torstein','Erlend','Audun','Gaute','Ivar','Leif','Steinar','Vidar','Ulrik','Kasper','Jørgen'],
       f:['Anne','Inger','Kari','Marit','Ingrid','Liv','Eva','Berit','Astrid','Bjørg','Hilde','Anna','Solveig','Marianne','Randi','Ida','Silje','Hege','Tone','Nina','Kristin','Ragnhild','Ingeborg','Sigrid','Synnøve','Guro','Tuva','Thea','Nora','Emma','Sara','Maja','Ingvild','Live','Selma','Frida','Oda','Mathilde','Vilde','Hedda','Tiril','Mari','Siri','Torunn','Aud','Sunniva'],
       n:['Hansen','Johansen','Olsen','Larsen','Andersen','Pedersen','Nilsen','Kristiansen','Jensen','Karlsen','Johnsen','Pettersen','Eriksen','Berg','Haugen','Hagen','Johannessen','Andreassen','Jacobsen','Dahl','Jørgensen','Halvorsen','Henriksen','Lund','Sørensen','Jakobsen','Moen','Gundersen','Iversen','Strand','Solberg','Svendsen','Eide','Knutsen','Martinsen','Paulsen','Bakken','Kristoffersen','Mathisen','Lie','Amundsen','Rasmussen','Solheim','Ruud','Kristensen','Bakke','Myhre','Sæther','Lunde','Tangen','Hauge','Fredriksen','Vik','Holm','Haugland','Aas','Bøe','Ødegård','Nygård','Nordby','Brekke','Sandvik','Lien','Fjeld','Aasen','Strøm','Moe','Tveit','Rønning','Vold','Hovland','Sunde','Berge','Engen','Midtbø','Rønningen']},
  FIN:{h:['Juha','Timo','Matti','Kari','Mikko','Jari','Antti','Jukka','Mika','Markku','Pekka','Hannu','Heikki','Seppo','Janne','Ari','Sami','Petri','Ville','Tuomas','Jussi','Lauri','Eero','Aleksi','Joonas','Onni','Väinö','Eino','Leevi','Elias','Oliver','Aatu','Veeti','Niilo','Otto','Akseli','Kasper','Joel','Arttu','Riku','Teemu','Toni','Olli','Jarkko','Ilkka','Esa','Tapio'],
       f:['Anna','Maria','Liisa','Hanna','Elina','Johanna','Laura','Tiina','Sari','Päivi','Riikka','Minna','Satu','Kaisa','Heidi','Katja','Anu','Emilia','Aino','Helmi','Sofia','Ellen','Venla','Eevi','Aada','Lilja','Iida','Siiri','Pihla','Noora','Ella','Oona','Veera','Inka','Milla','Nelli','Saara','Tuuli','Kirsi','Marjut','Leena','Pirjo','Hilkka','Aili','Sanni'],
       n:['Korhonen','Virtanen','Mäkinen','Nieminen','Mäkelä','Hämäläinen','Laine','Heikkinen','Koskinen','Järvinen','Lehtonen','Lehtinen','Saarinen','Salminen','Heinonen','Niemi','Heikkilä','Kinnunen','Salonen','Turunen','Salo','Laitinen','Tuominen','Rantanen','Karjalainen','Jokinen','Mattila','Savolainen','Lahtinen','Ahonen','Hiltunen','Hirvonen','Lindholm','Leppänen','Kallio','Väisänen','Miettinen','Aaltonen','Manninen','Pitkänen','Lappalainen','Seppälä','Huttunen','Ojala','Kauppinen','Laaksonen','Kettunen','Hakala','Leinonen','Mustonen','Toivonen','Räsänen','Peltonen','Rautio','Kivelä','Halonen','Koivisto','Vainio','Hyvönen','Pesonen','Honkanen','Anttila','Niskanen','Laakso','Suominen','Rinne','Kokkonen','Lundqvist','Eskola','Valtonen','Ikonen','Partanen','Hakkarainen','Korpela']},
  ISL:{h:['Jón','Sigurður','Guðmundur','Gunnar','Ólafur','Einar','Kristján','Magnús','Stefán','Jóhann','Björn','Árni','Þórður','Halldór','Ragnar','Bjarni','Helgi','Pétur','Sveinn','Haraldur','Jónas','Ari','Aron','Atli','Birkir','Davíð','Egill','Elías','Emil','Gylfi','Hannes','Hörður','Ingi','Kári','Logi','Orri','Rúnar','Sindri','Snorri','Tómas','Viktor','Þór','Ásgeir','Hilmar'],
       f:['Guðrún','Anna','Sigríður','Kristín','Margrét','Helga','Sigrún','Ingibjörg','María','Jóhanna','Katrín','Ragnheiður','Elín','Hildur','Þórunn','Ásta','Erla','Eva','Hrefna','Lilja','Sara','Sólveig','Embla','Hekla','Freyja','Saga','Ylfa','Iðunn','Rakel','Agnes','Brynja','Dagný','Elísabet','Hulda','Íris','Karen','Una','Védís','Þóra','Unnur','Bryndís','Gerður','Arna','Edda'],
       n:['Jónsson','Sigurðsson','Guðmundsson','Gunnarsson','Ólafsson','Einarsson','Kristjánsson','Magnússon','Stefánsson','Jóhannsson','Björnsson','Árnason','Þórðarson','Halldórsson','Ragnarsson','Bjarnason','Helgason','Pétursson','Sveinsson','Haraldsson','Jónasson','Arason','Atlason','Birkisson','Davíðsson','Egilsson','Gylfason','Hannesson','Harðarson','Ingason','Kárason','Logason','Orrason','Rúnarsson','Snorrason','Tómasson','Viktorsson','Þórsson','Ásgeirsson','Hilmarsson','Jónsdóttir','Sigurðardóttir','Guðmundsdóttir','Gunnarsdóttir','Ólafsdóttir','Einarsdóttir','Kristjánsdóttir','Magnúsdóttir','Stefánsdóttir','Jóhannsdóttir','Björnsdóttir','Árnadóttir','Halldórsdóttir','Ragnarsdóttir','Bjarnadóttir','Helgadóttir','Pétursdóttir','Sveinsdóttir','Haraldsdóttir','Hannesdóttir','Snorradóttir','Egilsdóttir']},
  GER:{h:['Lukas','Leon','Finn','Jonas','Paul','Felix','Maximilian','Elias','Ben','Noah','Luca','Tim','Jan','Niklas','Moritz','Philipp','Julian','Tobias','Florian','Sebastian','Fabian','Dominik','Matthias','Stefan','Andreas','Michael','Thomas','Markus','Christian','Daniel','Alexander','Johannes','Simon','David','Erik','Anton','Emil','Jakob','Konstantin','Leonhard','Valentin','Benedikt','Kilian','Lennart','Henrik','Theo','Mats','Jannik','Torben'],
       f:['Anna','Lena','Lea','Laura','Hannah','Leonie','Sophie','Marie','Julia','Lisa','Sarah','Katharina','Johanna','Lara','Mia','Emma','Clara','Charlotte','Ida','Paula','Greta','Frieda','Mathilda','Nele','Pia','Jana','Franziska','Theresa','Christina','Sabine','Petra','Andrea','Stefanie','Melanie','Nicole','Kerstin','Anja','Vanessa','Svenja','Annika','Jule','Luisa','Antonia','Helene','Magdalena','Elisa','Merle'],
       n:['Müller','Schmidt','Schneider','Fischer','Weber','Meyer','Wagner','Becker','Schulz','Hoffmann','Schäfer','Koch','Bauer','Richter','Klein','Wolf','Schröder','Neumann','Schwarz','Zimmermann','Braun','Krüger','Hofmann','Hartmann','Lange','Schmitt','Werner','Schmitz','Krause','Meier','Lehmann','Schmid','Schulze','Maier','Köhler','Herrmann','König','Walter','Mayer','Huber','Kaiser','Fuchs','Peters','Lang','Scholz','Möller','Weiß','Jung','Hahn','Schubert','Vogel','Friedrich','Keller','Günther','Frank','Berger','Winkler','Roth','Beck','Lorenz','Baumann','Franke','Albrecht','Schuster','Simon','Ludwig','Böhm','Winter','Kraus','Martin','Schumacher','Krämer','Vogt','Stein','Jäger','Otto','Sommer','Groß','Seidel','Heinrich','Brandt','Haas','Schreiber','Graf','Dietrich','Ziegler','Kuhn','Kühn','Pohl','Engel','Horn','Busch','Bergmann','Thomas','Voigt','Sauer','Arnold']},
  NED:{h:['Daan','Sem','Lucas','Levi','Finn','Milan','Jesse','Thijs','Bram','Ruben','Lars','Stijn','Tim','Niels','Jasper','Wouter','Joost','Pieter','Maarten','Bas','Sander','Koen','Jeroen','Rik','Floris','Gijs','Teun','Siem','Mees','Luuk','Thomas','Hidde','Jelle','Sjoerd','Joris','Willem','Hendrik','Dirk','Gerrit','Bart','Roel','Tygo','Jurre','Wessel','Mats'],
       f:['Emma','Julia','Sophie','Lotte','Fleur','Sanne','Anouk','Lisa','Eva','Femke','Iris','Noor','Tess','Sara','Lieke','Isa','Fenna','Jet','Roos','Maud','Vera','Marloes','Esther','Ingrid','Annemiek','Wendy','Linda','Mirjam','Floor','Nina','Lynn','Saar','Yara','Evi','Liv','Mila','Puck','Hanna','Merel','Ilse','Romy','Demi','Anne','Maartje','Nienke'],
       n:['de Jong','Jansen','de Vries','van den Berg','van Dijk','Bakker','Janssen','Visser','Smit','Meijer','de Boer','Mulder','de Groot','Bos','Vos','Peters','Hendriks','van Leeuwen','Dekker','Brouwer','de Wit','Dijkstra','Smits','de Graaf','van der Meer','van der Linden','Kok','Jacobs','de Haan','Vermeulen','van den Heuvel','van der Veen','van den Broek','de Bruijn','de Bruin','van der Heijden','Schouten','van Beek','Willems','van Vliet','van de Ven','Hoekstra','Maas','Verhoeven','Koster','van Dam','van der Wal','Prins','Blom','Huisman','Peeters','de Jonge','Kuipers','van Veen','Post','Kuiper','Veenstra','Kramer','van den Brink','Scholten','van Wijk','Postma','Martens','Vink','de Ruiter','Timmermans','Groen','Gerritsen','Jonker','van Loon','Boer','van der Velde','Willemsen','Smeets','Lammers']},
  BEL:{h:['Lucas','Louis','Noah','Arthur','Jules','Victor','Adam','Liam','Mathis','Nathan','Hugo','Thomas','Maxime','Simon','Arnaud','Julien','Nicolas','Antoine','Guillaume','Pieter','Jens','Wout','Lander','Seppe','Robbe','Thibault','Bert','Stijn','Tom','Koen','Jef','Wannes','Matthias','Michiel','Bram','Kobe','Siebe','Cédric','Grégory','Benoît','Olivier','Sébastien','Laurent','Xavier','Dries'],
       f:['Emma','Olivia','Louise','Mila','Alice','Juliette','Elena','Camille','Lina','Marie','Lotte','Fien','Nore','Lien','Jana','Ellen','Hanne','Elise','Charlotte','Manon','Chloé','Laura','Sarah','Julie','Lisa','Amélie','Noémie','Céline','Sofie','Leen','Ine','Eline','Kaat','Margot','Febe','Roos','Anaïs','Pauline','Mathilde','Valérie','Nathalie','Isabelle','Delphine','Hélène','Annelies'],
       n:['Peeters','Janssens','Maes','Jacobs','Mertens','Willems','Claes','Goossens','Wouters','De Smet','Dubois','Lambert','Dupont','Martin','Simon','Leclercq','Dumont','Laurent','Lemaire','Renard','Michel','Mathieu','Lejeune','Gérard','Denis','Hermans','Aerts','Pauwels','Smets','Vermeulen','Van Damme','De Backer','Verbeke','Desmet','Vandenberghe','Declercq','Wuyts','Coppens','Michiels','Hendrickx','Martens','Lemmens','Bogaert','Cools','Segers','Vervoort','Stevens','Baert','Verstraete','Moens','Delvaux','Collard','Lecomte','Piron','Wauters','Gilson','Dethier','Fontaine','Henrard','Lenaerts','Verhaegen','Van Hoof','Geerts','Van de Velde','Vandamme','Sterckx','Thys']},
  LUX:{h:['Luca','Noah','Gabriel','Léo','Tom','Ben','Max','Liam','Mathis','Jules','Paul','Nico','Lucas','Tim','Leon','Felix','Luc','Marc','Jean','Pierre','Laurent','Philippe','Michel','Patrick','Gilles','Yves','Claude','Joé','Charel','Gil','Jang','Pit','Mil','Raoul','Jeff','Steve','Sven','Kevin','Pol','Lex','Mike','Ricardo','Tiago','Jos'],
       f:['Emma','Léa','Mia','Sophie','Lara','Lena','Zoé','Chloé','Laura','Julie','Sarah','Anne','Marie','Claire','Sandra','Nathalie','Martine','Carole','Isabelle','Monique','Christiane','Nadine','Joëlle','Josiane','Fabienne','Michèle','Lynn','Lisa','Elena','Nora','Tessy','Lily','Romy','Maïté','Jil','Liz','Kim','Mandy','Sandy','Tania','Ana','Inês','Beatriz','Rita','Sylvie'],
       n:['Schmit','Muller','Weber','Wagner','Hoffmann','Thill','Schmitz','Klein','Becker','Kremer','Meyer','Schroeder','Reuter','Kieffer','Hansen','Ries','Welter','Majerus','Feller','Wolff','Bertemes','Faber','Simon','Steffen','Peters','Hilbert','Bauler','Kayser','Weis','Kohn','Mangen','Zeimet','Lentz','Frising','Theis','Goergen','Schiltz','Nilles','Jacoby','Gaasch','Heinen','Reding','Wirtz','Goedert','Hoss','Thein','Back','Biver','Krier','Frisch','Hentges','Flammang','Ewen','Kirsch','Dos Santos','Ferreira','Da Silva','Pereira','Gonçalves']},
  POL:{h:['Jakub','Kacper','Szymon','Filip','Jan','Mateusz','Bartosz','Michał','Wojciech','Piotr','Paweł','Tomasz','Krzysztof','Marcin','Łukasz','Adam','Dawid','Kamil','Rafał','Grzegorz','Maciej','Damian','Sebastian','Patryk','Hubert','Igor','Oskar','Wiktor','Antoni','Franciszek','Aleksander','Stanisław','Tymon','Ignacy','Bruno','Leon','Mikołaj','Dominik','Karol','Konrad','Artur','Daniel','Przemysław','Zbigniew','Jarosław'],
       f:['Zuzanna','Julia','Maja','Zofia','Hanna','Lena','Alicja','Maria','Amelia','Oliwia','Wiktoria','Natalia','Aleksandra','Agnieszka','Katarzyna','Magdalena','Joanna','Anna','Małgorzata','Ewa','Monika','Karolina','Paulina','Dominika','Martyna','Weronika','Kinga','Marta','Justyna','Patrycja','Gabriela','Laura','Emilia','Pola','Nina','Liliana','Antonina','Iga','Helena','Barbara','Dorota','Beata','Izabela','Klaudia','Sylwia'],
       n:['Nowak','Kowalski','Wiśniewski','Wójcik','Kowalczyk','Kamiński','Lewandowski','Zieliński','Szymański','Woźniak','Dąbrowski','Kozłowski','Jankowski','Mazur','Wojciechowski','Kwiatkowski','Krawczyk','Kaczmarek','Piotrowski','Grabowski','Zając','Pawłowski','Michalski','Król','Wieczorek','Jabłoński','Wróbel','Nowakowski','Majewski','Olszewski','Stępień','Malinowski','Jaworski','Adamczyk','Dudek','Nowicki','Pawlak','Górski','Witkowski','Walczak','Sikora','Baran','Rutkowski','Michalak','Szewczyk','Ostrowski','Tomaszewski','Pietrzak','Zalewski','Wróblewski','Marciniak','Jasiński','Zawadzki','Bąk','Jakubowski','Sadowski','Duda','Włodarczyk','Wilk','Chmielewski','Borkowski','Sokołowski','Szczepański','Sawicki','Lis','Kucharski','Kalinowski','Wysocki','Mazurek','Kubiak','Kołodziej','Czarnecki']},
  AUT:{h:['Lukas','Tobias','David','Jakob','Maximilian','Elias','Paul','Felix','Simon','Julian','Florian','Fabian','Stefan','Thomas','Michael','Andreas','Markus','Christoph','Martin','Manuel','Patrick','Dominik','Matthias','Bernhard','Georg','Johannes','Clemens','Valentin','Leopold','Ferdinand','Konstantin','Raphael','Moritz','Noah','Jonas','Leon','Anton','Emil','Vinzenz','Benedikt','Lorenz','Theodor','Gregor','Severin','Quirin'],
       f:['Anna','Hannah','Sophie','Lena','Marie','Laura','Lea','Julia','Sarah','Katharina','Johanna','Magdalena','Theresa','Elisabeth','Valentina','Emilia','Lina','Mia','Emma','Leonie','Christina','Barbara','Andrea','Sabine','Petra','Claudia','Martina','Verena','Teresa','Franziska','Viktoria','Antonia','Rosa','Paulina','Helena','Klara','Ida','Amelie','Leni','Marlene','Romana','Gertraud','Hemma','Waltraud','Ingrid'],
       n:['Gruber','Huber','Bauer','Wagner','Müller','Pichler','Steiner','Moser','Mayer','Hofer','Leitner','Berger','Fuchs','Eder','Fischer','Schmid','Winkler','Weber','Schwarz','Maier','Schneider','Reiter','Mayr','Schmidt','Wimmer','Egger','Brunner','Lang','Baumgartner','Auer','Binder','Lechner','Wolf','Wallner','Aigner','Ebner','Koller','Lehner','Haas','Schuster','Holzer','Lackner','Wieser','Strasser','Pirker','Hofmann','Stadler','Riegler','Pfeiffer','Kofler','Rainer','Hauser','Grabner','Kaiser','Unterberger','Kogler','Hackl','Pölzl','Gasser','Hinterberger','Ortner','Zauner','Kern','Mader','Prem','Thaler']},
  CZE:{h:['Jakub','Jan','Tomáš','Lukáš','Matěj','Adam','Ondřej','Vojtěch','Filip','David','Petr','Martin','Pavel','Jiří','Josef','Karel','Václav','Michal','Marek','Radek','Roman','Zdeněk','Milan','Vladimír','Miroslav','Daniel','Dominik','Šimon','Antonín','Tadeáš','Kryštof','Viktor','Štěpán','Prokop','Vít','Matyáš','Kamil','Aleš','Libor','Dalibor','Bohumil','Jaromír','Ladislav','Oldřich'],
       f:['Eliška','Tereza','Anna','Adéla','Natálie','Karolína','Kristýna','Barbora','Klára','Lucie','Kateřina','Veronika','Michaela','Markéta','Petra','Jana','Lenka','Hana','Zuzana','Monika','Simona','Alena','Ivana','Martina','Šárka','Pavla','Vendula','Nikola','Sofie','Viktorie','Amálie','Julie','Ema','Rozálie','Magdaléna','Bára','Laura','Linda','Daniela','Denisa','Dagmar','Radka','Blanka','Věra','Libuše'],
       n:['Novák','Svoboda','Novotný','Dvořák','Černý','Procházka','Kučera','Veselý','Horák','Němec','Marek','Pospíšil','Pokorný','Hájek','Král','Jelínek','Růžička','Beneš','Fiala','Sedláček','Doležal','Zeman','Kolář','Navrátil','Čermák','Vaněk','Urban','Blažek','Kříž','Kovář','Kratochvíl','Bartoš','Vlček','Polák','Musil','Kopecký','Šimek','Konečný','Malý','Holub','Štěpánek','Čech','Kadlec','Staněk','Dostál','Soukup','Šťastný','Mareš','Moravec','Sýkora','Tichý','Valenta','Vávra','Matoušek','Říha','Bureš','Ševčík','Hruška','Mašek','Pavlík','Janda','Hrubý','Mach','Dušek','Šebesta','Skála','Tůma','Kopal','Štěpán']},
};
for (const N of Object.values(NOMS)) N.p = [...N.h, ...N.f];

/* Attributs (1 à 20) : [clé, nom, famille] ; poids par poste : ● = 3 (cible), ○ = 1 (utile) — P poursuiveur, B batteur, A attrapeur, G gardien */
const ATTRS = [
  ['vit','Vitesse','Physique','○○● '], ['acc','Accélération','Physique','●○●○'], ['end','Endurance','Physique','○○○○'], ['for','Force','Physique','○● ○'],
  ['agi','Agilité','Physique','○○●●'], ['ref','Réflexes','Physique',' ○●●'], ['acu','Acuité visuelle','Physique',' ○●○'], ['res','Résistance aux chocs','Physique','○●○○'],
  ['pil','Pilotage','Vol','○○●○'], ['vir','Virages serrés','Vol','○ ● '], ['piq','Piqué','Vol','  ● '], ['equ','Équilibre sur balai','Vol','○●○●'], ['frm','Vol en formation','Vol','●○  '],
  ['pas','Passe','Balle','●   '], ['rec','Réception','Balle','●  ○'], ['tir','Tir','Balle','●   '], ['pre','Précision','Balle','●●  '], ['ctl','Contrôle du souaffle','Balle','●   '],
  ['int','Interception','Balle','○  ○'], ['bou','Bousculade','Balle','○○  '], ['fra','Frappe (batte)','Balle',' ●  '],
  ['vis','Vision du jeu','Mental','●○○○'], ['ant','Anticipation','Mental','○●○●'], ['pla','Placement','Mental','○●○●'], ['dec','Décisions','Mental','○○○○'],
  ['con','Concentration','Mental','○○●●'], ['san','Sang-froid','Mental','● ●○'], ['agr','Agressivité','Mental',' ●  '], ['cou','Courage','Mental',' ○○○'],
  ['equi','Travail d\'équipe','Mental','●○  '], ['det','Détermination','Mental','○○○○'],
];
const GARDIEN = [['arr','Arrêts'], ['cou_a','Couverture des anneaux'], ['sor','Sorties'], ['rel','Relance'], ['com','Commandement']];
const CACHES = [['pot','Potentiel'], ['reg','Régularité'], ['pro','Professionnalisme'], ['amb','Ambition'], ['frag','Fragilité'], ['gm','Matchs importants'], ['ada','Adaptabilité'], ['loy','Loyauté']];
const POSTES = {P:{nom:'Poursuiveur', pl:'Poursuiveurs', court:'P'}, B:{nom:'Batteur', pl:'Batteurs', court:'B'}, A:{nom:'Attrapeur', pl:'Attrapeurs', court:'A'}, G:{nom:'Gardien', pl:'Gardiens', court:'G'}};
/* Pic de forme par poste (âges) */
const PICS = {A:[23, 29], P:[25, 31], B:[26, 32], G:[27, 34]};

/* Balais inventés : vitesse, maniabilité, stabilité (1 à 10), prix */
const BALAIS = [
  {id:'zephyr', nom:'Zéphyr 2', vit:4, man:5, sta:6, prix:180},
  {id:'albatros', nom:'Albatros', vit:5, man:5, sta:7, prix:260},
  {id:'mistral', nom:'Mistral 3', vit:6, man:6, sta:5, prix:340},
  {id:'sirocco', nom:'Sirocco', vit:7, man:6, sta:6, prix:450},
  {id:'strix', nom:'Strix', vit:7, man:8, sta:6, prix:560},
  {id:'aquilon', nom:'Aquilon 7', vit:9, man:7, sta:7, prix:720},
];

/* Météo : poids selon le mois (0 = janvier) et effets */
const METEOS = {
  soleil:{nom:'Soleil', ico:'☀️'}, nuages:{nom:'Nuageux', ico:'⛅'}, pluie:{nom:'Pluie', ico:'🌧️'}, vent:{nom:'Vent fort', ico:'💨'},
  brouillard:{nom:'Brouillard', ico:'🌫️'}, orage:{nom:'Orage', ico:'⛈️'},
};
const METEO_MOIS = m => (m >= 4 && m <= 8) ? {soleil:45, nuages:30, pluie:12, vent:8, brouillard:2, orage:3}
  : (m === 11 || m <= 1) ? {soleil:12, nuages:30, pluie:28, vent:16, brouillard:11, orage:3} : {soleil:22, nuages:32, pluie:22, vent:14, brouillard:7, orage:3};

/* Blessures : [nom, jours min, jours max, poids] — de la contusion d'un jour à la fracture */
/* [nom, jours min, jours max, poids]. v98 : durées allongées — une blessure sur deux environ fait manquer au moins un match
   (la semaine du match compte déjà 7 jours de soins). Les 4 premières servent aussi aux blessures d'entraînement (plafonnées à 12 jours). */
const BLESSURES = [
  ['Contusion à l\'épaule', 2, 6, 25], ['Doigts retournés par un cognard', 6, 14, 16], ['Entorse du poignet', 10, 24, 14], ['Côtes froissées', 12, 28, 10],
  ['Commotion légère (voit des vifs d\'or partout)', 9, 20, 9], ['Cheville tordue à l\'atterrissage', 10, 26, 10], ['Claquage en plein piqué', 14, 35, 6],
  ['Clavicule fêlée', 28, 56, 5], ['Fracture du bras', 42, 84, 3], ['Ligaments du genou arrachés à l\'atterrissage', 70, 140, 1],
  ['Torticolis de piqué', 3, 8, 10], ['Brûlure d\'échardes de balai', 1, 4, 8],
];

/* Commentaires : {j} joueur, {c} son club, {a} l'adversaire, {g} gardien adverse, {s} score, {m} minute */
const TEXTES = {
  debut:['Coup d\'envoi ! Le souaffle est lancé et les quatorze joueurs décollent.', 'C\'est parti : les balais fendent l\'air sous les cris du public.', 'Le souaffle monte, les cognards sont lâchés : c\'est parti !'],
  but_contre:['Contre éclair ! {j} part seul et marque : {s}.', 'Récupération, deux passes, et {j} conclut le contre. {s}.', 'La défense est prise de vitesse : {j} marque en contre. {s}.'],
  vif_course:['COURSE AU VIF D\'OR ! {j} et {k} plongent côte à côte.', '{j} et {k} l\'ont vu en même temps : la course est lancée !', 'Les deux attrapeurs piquent vers le vif d\'or, coude à coude !'],
  vif_rate:['{j} tend la main… le vif d\'or lui glisse entre les doigts !', 'À quelques centimètres ! {j} referme la main sur du vide.', '{j} y était presque : le vif d\'or s\'échappe d\'un crochet.'],
  plan_ouvre:['{c} change de plan : le jeu s\'ouvre.', 'Mené, le banc de {c} demande de prendre plus de risques.'],
  plan_ferme:['{c} gère son avance et ralentit le jeu.', 'Le banc de {c} demande de garder le souafle.'],
  plan_defense:['{c} réorganise sa défense.', 'Le banc de {c} a vu d\'où venait le danger : la défense se replace.'],
  moment_serie_A:['{c} casse le rythme.'], moment_serie_B:['{c} répond tout de suite et se jette à l\'attaque.'],
  moment_course_A:['Les batteurs de {c} couvrent leur attrapeur.'], moment_course_B:['{c} profite de l\'espace et laisse son attrapeur seul.'],
  moment_feu_A:['{c} joue tout pour {j}.'], moment_feu_B:['{c} se sert de {j} comme leurre.'],
  moment_sup_A:['{c} pousse en supériorité.'], moment_sup_B:['{c} fait courir l\'adversaire.'],
  moment_ecart_A:['{c} gèle le match.'], moment_ecart_B:['{c} ouvre tout.'],
  but:['BUT pour {c} ! {j} trompe {g} : {s}.', '{j} enroule son tir dans l\'anneau de gauche. {s}.', 'Passe en triangle et {j} conclut sans trembler. {s}.', '{j} s\'arrache dans la défense et marque. {s}.', 'Quel tir de {j} ! {g} n\'a rien vu passer. {s}.', '{j} fait la feinte du piqué et loge le souaffle au centre. {s}.', 'Encore {j} ! {c} enchaîne. {s}.', 'Contre éclair de {c}, {j} finit l\'action. {s}.'],
  arret:['Superbe parade de {g} devant {j} !', '{g} se détend et repousse le tir de {j}.', '{j} s\'essaie de loin : {g} capte sans trembler.', '{g} sort au bon moment et coupe la trajectoire de {j}.', 'Arrêt réflexe de {g}, le public se lève !'],
  rate:['{j} vise trop haut, le souaffle file au-dessus des anneaux.', 'Tir précipité de {j}, à côté.', '{j} touche le cercle de l\'anneau ! Pas loin.'],
  cognard_devie:['L\'ange gardien détourne le cognard : {j} ne bronche pas.', '{j} esquive le cognard d\'un battement de balai.'],
  cognard_tenu:['{j} encaisse le cognard sans lâcher le souafle !', 'Cognard sur {j}, qui tient bon sur son balai.'],
  cognard:['{j} frappe un cognard monstrueux : {a} perd le souaffle.', 'Cognard bien placé de {j}, l\'attaque adverse s\'écroule.', '{j} détourne la trajectoire d\'un poursuiveur adverse d\'un revers sec.', 'Le cognard de {j} siffle aux oreilles de {a}. Ballon perdu !'],
  cognard_att:['{j} envoie un cognard sur l\'attrapeur adverse, qui doit plonger pour l\'éviter.', 'L\'attrapeur adverse est sonné par un cognard de {j} !'],
  cognard_gar:['{j} vise les anneaux : le gardien adverse est bousculé.', 'Cognard sur le gardien adverse, signé {j}. Les anneaux sont exposés.'],
  blessure:['Aïe. {j} ({c}) reste au sol après le choc : {b}.{r}', '{j} ({c}) grimace et se tient le bras… {b}.{r}', 'Mauvaise nouvelle pour {c} : {j} est touché ({b}).{r}'],   // v202 : club et remplaçant
  faute:['Faute de {j} qui accroche le balai adverse dans la zone : penalty !', 'Coup de coude de {j} devant les anneaux, l\'arbitre siffle un penalty.', '{j} bloque le passage en croisant : penalty.'],
  faute_cf:['Faute de {j} au milieu du terrain : coup franc.', '{j} accroche un manche, {r} siffle. Coup franc.', '{j} coupe la trajectoire de trop près : coup franc pour {a}.', 'Petit coup d\'épaule de {j}, {r} ne laisse rien passer : coup franc.'],
  faute_grave:['FAUTE GRAVE de {j} ! Charge dangereuse, {r} est furieux. Penalty.', '{j} percute volontairement un adversaire : faute grave et penalty.'],
  carton_jaune:['Carton jaune pour {j}.', '{r} sort le jaune : {j} est averti.', '{j} prend un avertissement.'],
  carton_rouge:['CARTON ROUGE ! {j} est exclu, {c} finit à un de moins.', '{r} n\'hésite pas : rouge direct pour {j}. {c} jouera en infériorité.'],
  second_jaune:['Deuxième jaune pour {j}, donc rouge : il quitte le terrain.', '{j} récidive : second avertissement et exclusion. {c} à un de moins.'],
  penalty_but:['Penalty transformé par {j}. {s}.', '{j} ne tremble pas sur le penalty. {s}.'],
  penalty_rate:['{g} arrête le penalty de {j} !', 'Penalty manqué par {j} !'],
  vif_apercu:['LE VIF D\'OR ! Une lueur dorée près des tribunes… les attrapeurs s\'élancent !', 'Le vif d\'or est apparu ! Les deux attrapeurs foncent en piqué.', 'Un éclat doré au-dessus du terrain : le vif d\'or est là !'],
  vif_cache:['Le vif d\'or disparaît derrière les tribunes. Les attrapeurs reprennent de l\'altitude.', 'Plus de trace du vif d\'or… il s\'est caché.'],
  vif_poursuite:['{j} est à deux mètres du vif d\'or !', 'Course poursuite folle : {j} tend le bras… raté !', '{j} frôle le vif d\'or en rase-mottes.'],
  vif_refus:['{j} tient le vif d\'or à portée mais retient son geste : l\'attraper ferait perdre {c}.', '{j} laisse filer le vif d\'or, {c} est trop loin au score.'],
  vif_attrape:['{j} ATTRAPE LE VIF D\'OR ! +80 pour {c}. Score final : {s}.', 'C\'est fini ! {j} referme la main sur le vif d\'or. {s}.', 'Piqué vertigineux et {j} s\'empare du vif d\'or ! {s}.'],
  temps_mort:['Temps mort demandé par {c}.'],
  remplacement:['Changement pour {c} : {j} entre à la place de {k}.'],
  remplacement_adjoint:['L\'adjoint fait tourner pour {c} : {j} entre à la place de {k}.', 'Changement décidé par l\'adjoint ({c}) : {j} remplace {k}.'],   // v210
  fin_perdu:['{j} attrape le vif d\'or… mais {c} perd quand même ! {s}.'],
};

/* Équilibrage : tous les chiffres du moteur, à régler sans toucher au code (outils/dev/qm27-essai.mjs vérifie les moyennes) */
const EQ = {
  banc:5,                         // v86 : 7 titulaires + 5 remplaçants (3 changements par match)
  niveauMin:10, niveauMax:12.6,   // niveau moyen des titulaires (sur 20) du club le moins réputé (40) au plus réputé (85)
  points:{but:10, vif:80, victoire:3, nul:1},   // v153 : vif d'or à 80 points (150 avant : il décidait 99 % des matchs serrés et écrasait la gestion)
  pas:15,                       // secondes de jeu par pas
  echelleTir:6,               // s dans P(tir) = 1 / (1 + e^(−(A − D) / s))
  baseTir:-0.8,                    // décalage de la sigmoïde (v157 : −0,7 avant les tirs multipliés par les consignes)
  baseBut:0.385, kBut:0.022, butMin:0.10, butMax:0.80,   // v89 : baseBut 0,40 avant les dispositions et les zones d'attaque
  garde:0.55,                   // possession gardée après une action sans tir
  cognard:0.05, cogEchelle:7, blessure:0.035,   // v160 : cogEchelle (avant 15) : l'écart de force des batteurs pèse deux fois plus sur les cognards
  faute:0.012, fauteGrave:0.12, penalty:0.70,
  /* v158 : fautes et sanctions. agr : fautes selon l'agressivité (calme, normale, dure) ; pen : part des fautes sifflées en penalty (les autres : coup franc, cf = bonus au tir
     de l'action suivante) ; grave : part des fautes graves (penalty, rouge direct possible) ; jaune : avertissement sur une faute ordinaire ; rouge : rouge direct sur une faute grave ;
     inf : force perdue par place vide après une exclusion ; accumul : jaunes en club qui valent un match de suspension ; susp : matchs de suspension (second jaune, rouge direct) */
  fautes:{agr:{1:0.55, 2:1, 3:1.75}, pressing:1.25, harcelement:1.15, pen:0.27, cf:0.08, grave:0.07, jaune:0.15, rouge:0.25, inf:{P:0.2, B:0.35}, accumul:5, susp:{j2:1, r:2}, fatigue:0.6},
  vifApparitionMin:20, vifApparitionMax:50, p0:0.00245, vifRef:13, vifCache:0.008, vifMaxMin:240,
  fatigue:0.09, domicile:1.05, jour:0.075,   // jour : forme du jour d'une équipe (écart type)
  refus:0.8,                    // attrapeur « seulement si ça fait gagner » : refuse la prise perdante (+ décisions)
  /* v84 : économie (Gallions fictifs). Salaire hebdomadaire = base × facteur^(note sur 20 − pivot) × (0,85 + réputation du club / 250) */
  eco:{semaines:44, salaireBase:2500, salaireFacteur:1.6, salairePivot:9, valeurAns:2.4,
       tv:2.4e6, tvRep:20e3,   /* v113 : 1,3e6 et 15e3 avant : les petits clubs démarraient à 85-90 % du plafond, sans marge pour recruter */
       sponsors:0.2e6, sponsorsRep:3.0e6, merch:1.8e6, repasBase:3, entretien:1.2, deplacement:12e3, prime:25e3,
       masse:0.9, staffBase:600, staffFacteur:1.25, effectifMax:22, effectifMin:14, libresMax:60, offreHors:0.14},
  /* v84 : entraînement (progression par semaine) et cohésion */
  ent:{semaines:35, focus:1.7, horsFocus:0.55, cible:1.3, autre:0.6, joue:0.3, intensite:[0.7, 1, 1.3], fatigue:[0, 4, 9], blessure:0.001, cohesion:70},
  /* v152 : maîtrise tactique par élément (chaque option du système de jeu a sa maîtrise, 0-100) ; la maîtrise d'un plan = moyenne pondérée de ses éléments.
     En match, l'écart à 60 % (neutre) multiplie l'attaque et la défense des poursuiveurs (force) et la frappe des batteurs (force / 2),
     et une équipe mal rodée perd plus de ballons (pertes) ; calibré pour qu'un plan maîtrisé à 90 % gagne environ 7 matchs de plus sur 100 qu'à 30 %. */
  maitrise:{poids:{sans:0.24, avec:0.2, zone:0.14, passes:0.14, batAvec:0.14, batSans:0.14}, neutre:60, force:0.14, pertes:0.03, depart:60, autre:40, plancher:30, erosion:0.25, secondaire:0.35, ia:1.1},
  /* v153 : poids des leviers de rôles dans un pas de jeu (voir ROLE_DEF), et part d'inconnu (forme du jour individuelle selon la Régularité,
     matchs importants, Adaptabilité à la météo, sursaut de l'outsider) */
  /* v157 : identités tactiques. k amplifie les effets des consignes (QMD.STYLE) ; contre : bonus de tir au pas qui suit une récupération
     (doublé pour une équipe en repli) ; duel : ballons perdus en plus face à une défense au jeu dur (selon Force, Bousculade, Équilibre) */
  /* v200 : attaques en trois temps (relance, construction, finition), 5 s par action. Les chances de l'attaque entière viennent de probas() et sont réparties sur les trois
     duels, ce qui garde l'équilibre. rythme, recal : calage des tirs et de la réussite ; surnombre, ctRepli, ctLong : chance qu'un contre saute la relance ; duel : poids de l'écart
     d'attributs (qa, qd : moyennes du jeu) ; occ : [poids, bonus] de loin, posé, seul ; zone : proportions selon la zone d'attaque ; vif : course (s : réussite, k : calage, pas min et max) ;
     mom* et fx : moments à jouer (effets [durée en s, {tir, vit : multiplicateurs ; but, butC : réussite pour et contre ; vif : part de la course}]) ; adjoint : part de bons choix */
  act:{adjoint:0.75, rythme:0.91,recal:-0.022,surnombre:0.42,ctRepli:0.3,ctLong:0.1,duel:0.06,porteur:0.5,qa:[11.83,12.97,11.72],qd:10.68,occ:[[0.33,-0.13],[0.42,0],[0.25,0.17]],
 zone:{axe:[0.8,1,1.25],couloirs:[0.9,1.1,1],loin:[1.7,1,0.6]},vif:{s:0.45,k:1.35,min:4,max:8},momMax:5,momEcart:300,fx:{serie:{A:[[300,{vit:0.6}]],B:[[300,{tir:1.35,but:0.02,butC:0.05}]]},
     course:{A:[[180,{vif:1.7,butC:0.12}]],B:[[180,{but:0.1}]]},
     feu:{A:[[240,{cible:'J',but:0.06}],[480,{but:-0.02}]],B:[[300,{evite:'J',but:0.05}]]},
     sup:{A:[[240,{tir:1.3,but:0.05}],[480,{butC:0.03}]],B:[[600,{tir:1.1,but:0.02}]]},
     ecart:{A:[[600,{vit:0.6}]],B:[[600,{tir:1.3,butC:0.02,but:0.04}]]}}},
  roleAd:{points:36, jeune:1.25, vieux:0.8, cible:1.2},   // v215 : adaptation à un rôle : 1 point par match joué dans ce rôle, 1 par semaine de focus ; plus vite jusqu'à 21 ans, moins vite dès 29 ; cible = écart du rôle une fois appris (pastille)
  syn:{matchs:10, max:3},   // v196 : rodage d'un duo en synergie (matchs ensemble, effet au bout)
  style:{k:1.3, contre:0.02, contreRepli:0.04, duel:0.042},
  lev:{constr:0.07, finit:0.045, garde:0.07, recup:0.07, rempart:0.045, bouclier:0.4, marteau:0.4, ange:0.75, vif:0.35, gene:0.3, contre:0.12, decr:[1, 0.6, 0.35, 0.2],
    ref:{constr:0.64, finit:1, garde:0.17, recup:0.7, rempart:1, bouclier:0.52, marteau:0.5, vif:0.46, gene:0.26, contre:0.35}},   // valeurs d'une équipe moyenne de l'ordinateur : effet nul
  surprise:{regMin:0.02, regMax:0.09, gm:0.008, outsider:12, elan:0.06},
  charge:{match:0.5, plancher:0.6, baisse:0.25, fixe:2.5, repos:9, entrainement:0.4},   // v96 : fatigue cumulée (voir QM.recuperer)
  usure:1.2,                    // usure des balais par match (sur 100)
  /* v85 : stade et installations (niveaux 1 à 5 ; coût du niveau suivant = base × niveau actuel ; entretien par niveau et par semaine) */
  stade:{tranche:2000, coutPlace:600, semaines:8, max:60000, niveau:0.04, supporters:0.25},   // v165 : +4 % de remplissage et +0,25 supporter par semaine par niveau de tribunes au-dessus de 2 (v85 : +2 %)
  /* v165 : coût et entretien des tribunes et de la Taverne suivent la taille du stade (15 000 places = ×1, entre ×0,5 et ×2) : leurs recettes en dépendent */
  taille:{ref:15000, min:0.5, max:2},
  /* v165 : Salle des trophées : visites par semaine et par niveau, en plus par titre ; Guide-fantôme ×1,5, Musée ×1,4 (v88 : 900, 250, ×2) */
  visites:{base:1350, titre:375, fantome:1.5, musee:1.4},
  inst:{boutique:{base:400e3, entretien:500, semaines:4}, buvettes:{base:300e3, entretien:400, semaines:3, taille:true}, tribunes:{base:400e3, entretien:800, semaines:8, taille:true}, formation:{base:600e3, entretien:1200, semaines:6}},
  /* v85 : carrière */
  /* v166 : connaissance des joueurs supervisés : premier rapport, gain par semaine (×(0,5 + note du recruteur / 20) × Volière), ×1,5 pendant le mercato,
     8 joueurs suivis à plein régime (au-delà, le travail se partage) ; v90 : 10 par semaine, rien au départ, pas de limite */
  scouting:{premier:20, semaine:20, mercato:1.5, plein:8},
  changerAmel:{part:0.25, semaines:2},   // v166 : changer d'amélioration : 25 % du prix du niveau, 2 semaines
  carriere:{repSelection:70, licenciement:5, offreSemaine:0.05, chomageOffre:0.6, academieMax:12},
  /* v88 : domaine du club. Bâtiments (niveau 1 à 5) : coût du niveau suivant = base × niveau actuel, entretien par niveau et par semaine.
     boutique, buvettes, tribunes (= le stade) et formation reprennent les réglages de « inst » ci-dessus. */
  bat:{infirmerie:{base:350e3, entretien:300, semaines:4}, aire:{base:450e3, entretien:350, semaines:5}, hangar:{base:250e3, entretien:200, semaines:3},
       salle:{base:250e3, entretien:200, semaines:3}, voliere:{base:200e3, entretien:150, semaines:3}, divination:{base:300e3, entretien:200, semaines:4},
       trophees:{base:300e3, entretien:150, semaines:4}, residence:{base:400e3, entretien:300, semaines:5}},
  partenaires:{maillot:0.7, panneaux:0.3, offres:3, panneauxBase:4, equip:0.08},   // v207 : équipementier, 8 % des sponsors en moyenne (l'ordinateur le touche aussi)   // part des sponsors : maillot 70 %, panneaux 30 % (tous vendus)
  supporters:{depart:60, equilibre:55},
  banque:{tauxMin:0.03, tauxMax:0.09, maxRevenus:0.6, frais:0.02},
  evenements:0.04,              // chance d'un petit événement au domaine chaque semaine
};

/* v84 : staff du club : [clé, nom, groupe entraîné] */
const STAFF = [['entP', 'Entraîneur des poursuiveurs', 'P'], ['entB', 'Entraîneur des batteurs', 'B'], ['entA', 'Entraîneur des attrapeurs', 'A'], ['entG', 'Entraîneur des gardiens', 'G'],
  ['prepa', 'Préparateur physique', ''], ['medecin', 'Médecin', ''], ['recruteur', 'Recruteur', ''], ['formation', 'Responsable de la formation', '']];   // v85 : formation
const EFFETS_STAFF = {entP:'progression des poursuiveurs', entB:'progression des batteurs', entA:'progression des attrapeurs', entG:'progression des gardiens',
  prepa:'physique, récupération, déclin plus lent', medecin:'durée des blessures', recruteur:'estimation du potentiel et des notes au mercato', formation:'potentiel et progrès des jeunes du centre'};
/* v85 : installations du stade */
const INSTALLATIONS = [['boutique', 'Boutique', 'Recettes de la boutique'], ['buvettes', 'Buvettes', 'Recettes de restauration par spectateur'],
  ['tribunes', 'Tribunes couvertes', 'Remplissage du stade'], ['formation', 'Centre de formation', 'Nombre et qualité des jeunes chaque été']];
/* v88 : bâtiments du domaine. [clé, nom, icône du plan, ce que fait chaque niveau, vue ouverte depuis le bâtiment,
   améliorations au choix au niveau 3 puis au niveau 5 : [clé, nom, effet]]. La clé « tribunes » est le stade (capacité à part). */
const BATIMENTS = [
  ['tribunes', 'Stade', 'stade', 'Tribunes couvertes : le stade se remplit mieux (+4 % par niveau au-dessus de 2) et les supporters y sont mieux (+1 par mois et par niveau). Coût selon la taille du stade.', 'stade',
    [['loges', 'Loges des mécènes', 'Recettes VIP à chaque match à domicile.'], ['ecran', 'Écran géant enchanté', 'Affluence +4 %.']],
    [['lanternes', 'Lanternes féeriques', 'Matchs en soirée : billetterie +10 %.'], ['dragon', 'Dragon de pierre gardien', 'Avantage du terrain +2 %.']]],
  ['boutique', 'Bazar du club', 'bazar', 'Recettes de la boutique (×0,85 au niveau 1, ×1,45 au niveau 5) et un produit de plus en rayon par niveau (4 au moins).', 'boutique',
    [['hibou', 'Vente par hibou', 'Commandes par hibou toute la saison : recettes du Bazar +20 %.'], ['atelier', 'Atelier de maillots', 'Nouveau produit : maillots éditions spéciales.']],
    [['echarpes', 'Écharpes qui changent de couleur', 'Nouveau produit vedette.'], ['chocolat', 'Vifs d\'or en chocolat', 'Nouveau produit vedette.']]],
  ['buvettes', 'Taverne du stade', 'taverne', 'Recettes de restauration par spectateur (×0,85 au niveau 1, ×1,45 au niveau 5) et une place de plus à la carte de la buvette par niveau. Coût selon la taille du stade.', 'buvette',
    [['chaudron', 'Chaudron géant', 'Restauration +15 % et le ragoût à la carte de la buvette.'], ['ouverte', 'Taverne ouverte en semaine', 'Recettes même sans match à domicile.']],
    [['hydromel', 'Hydromel maison', 'Restauration +15 %, l\'hydromel à la carte de la buvette, les supporters adorent.'], ['banquets', 'Banquets d\'après-match', 'Recettes VIP après les victoires à domicile.']]],
  ['formation', 'Pensionnat des jeunes ailes', 'pensionnat', 'Centre de formation : plus de jeunes chaque été, et de meilleurs.', 'formation',
    [['dortoirs', 'Dortoirs agrandis', '2 places de plus au centre.'], ['terrain', 'Terrain miniature', 'Les jeunes du centre progressent 25 % plus vite.']],
    [['detection', 'Réseau de détection dans les écoles', 'Chaque été, un des nouveaux est un prodige.'], ['bourses', 'Bourses d\'études', 'Un jeune de plus chaque été.']]],
  ['infirmerie', 'Infirmerie', 'infirmerie', 'Blessures plus courtes : −6 % par niveau.', 'infirmerie',
    [['serre', 'Serre de plantes médicinales', 'Blessures légères (10 jours ou moins) : 3 jours de moins.'], ['bains', 'Bains chauds enchantés', 'La fatigue part 25 % plus vite.']],
    [['apothicaire', 'Apothicaire attitré', 'Une potion de forme par mois (fiche du joueur).'], ['guerisseur', 'Guérisseur réputé', 'Blessures graves (plus de 3 semaines) : −30 %.']]],
  ['aire', 'Aire d\'envol', 'aire', 'Terrain d\'entraînement : progression de tous (+4 % par niveau au-dessus de 2).', 'entrainement',
    [['anneaux', 'Anneaux mobiles', 'Poursuiveurs et gardiens : +10 % de progression.'], ['cognards', 'Cognards apprivoisés', 'Batteurs : +15 % de progression.']],
    [['brumes', 'Vents et brumes artificiels', 'La météo gêne deux fois moins ton équipe.'], ['vifs', 'Volière à vifs d\'or d\'exercice', 'Attrapeurs : +20 % de progression.']]],
  ['hangar', 'Hangar à balais', 'hangar', 'Balais mieux entretenus : vitesse et maniabilité (+0,5 par niveau au-dessus de 2).', 'balais',
    [['etabli', 'Établi d\'artisan', 'Balais neufs 25 % moins chers.'], ['vernis', 'Vernis anti-usure', 'Les balais s\'usent deux fois moins vite.']],
    [['fabricant', 'Contrat avec un fabricant', '16 000 Gallions de sponsoring par saison.'], ['prototype', 'Prototype maison', 'Un balai unique : +1 partout.']]],
  ['salle', 'Salle commune', 'salle', 'Vestiaires : la cohésion monte plus vite (+0,5 par semaine et par niveau au-dessus de 2).', 'tactique',
    [['cheminee', 'Cheminée et fauteuils', 'Le moral baisse moins après une défaite.'], ['tableau', 'Tableau noir enchanté', 'Cohésion +0,5 par semaine.']],
    [['portraits', 'Portraits des légendes du club', 'Moral de l\'équipe en hausse à domicile.'], ['jeunes', 'Coin des jeunes', 'Les moins de 22 ans progressent 10 % plus vite.']]],
  ['voliere', 'Volière à hiboux', 'voliere', 'Recrutement : ton recruteur estime mieux le potentiel (+2,5 par niveau au-dessus de 2).', 'mercato',
    [['grandsducs', 'Grands-ducs voyageurs', 'Les clubs vendeurs demandent 8 % de moins.'], ['correspondants', 'Correspondants à l\'étranger', 'Estimations encore plus justes (+3).']],
    [['espion', 'Hibou espion', 'Composition adverse connue avant chaque match.'], ['agent', 'Agent attitré', 'Salaires demandés 6 % plus bas.']]],
  ['divination', 'Cabinet de divination', 'divination', 'Rapport sur l\'adversaire avant chaque match : plus de détails à chaque niveau.', null,
    [['boule', 'Boule de cristal', 'La météo du prochain match est connue une semaine avant.'], ['pensine', 'Pensine des matchs', 'Cohésion +1 après chaque match.']],
    [['astres', 'Carte du ciel', 'Force +1,5 % contre les 4 premiers du classement.'], ['prophetie', 'Prophétie du vif', 'Ton attrapeur +3 % sur le vif d\'or.']]],
  ['trophees', 'Salle des trophées', 'trophees', 'Visites payantes chaque semaine, selon le niveau et le palmarès.', 'trophees',
    [['fantome', 'Guide-fantôme', 'Visites 50 % plus chères.'], ['archives', 'Archives du club', 'Réputation +1 à chaque titre, les supporters s\'en souviennent.']],
    [['musee', 'Musée du Quidditch', 'Visites 40 % plus chères.'], ['legendes', 'Allée des légendes', 'Supporters +1 par mois.']]],
  ['residence', 'Résidence des joueurs', 'residence', 'La fatigue part plus vite (+4 % par niveau au-dessus de 1).', null,
    [['chambres', 'Chambres insonorisées', 'La fatigue part encore 15 % plus vite.'], ['jardin', 'Jardin d\'hiver', 'Le moral remonte plus vite chaque semaine.']],
    [['manoir', 'Manoir des stars', 'Salaires demandés 3 % plus bas, les vedettes aiment venir.'], ['spa', 'Thermes du club', 'Blessures −10 % et fatigue −10 %.']]],
];
/* v89 : manies des joueurs : [clé, nom, postes, effet, attributs qui la rendent probable] */
const MANIES = [
  ['loin', 'Tire de loin', 'P', 'Tente plus souvent sa chance, de plus loin.', ['tir', 'pre']],
  ['passeur', 'Cherche la passe', 'P', 'Fait mieux jouer les autres poursuiveurs.', ['pas', 'vis']],
  ['provoc', 'Provoque les fautes', 'P', 'Les défenseurs commettent plus de fautes sur lui.', ['agi', 'cou']],
  ['cogneur', 'Frappe à boulet rouge', 'B', 'Ses cognards blessent plus souvent.', ['fra', 'for']],
  ['garde', 'Garde du corps', 'B', 'Protège le porteur du souafle des cognards.', ['pla', 'equi']],
  ['feinte', 'Feinte de Wronski', 'A', 'Un peu plus dangereux sur le vif d\'or.', ['piq', 'san']],
  ['oeil', 'Œil de lynx', 'A', 'Repère le vif d\'or plus vite.', ['acu', 'con']],
  ['mur', 'Reste sur sa ligne', 'G', 'Meilleur sur les tirs de près.', ['pla', 'ref']],
  ['relance', 'Relance vite', 'G', 'Après un arrêt, son équipe garde mieux le souafle.', ['vis', 'pas']],
  ['tete', 'Tête brûlée', 'PBAG', 'Commet plus de fautes en défense, mais ne lâche rien.', ['agr', 'cou']],
];
/* v88 : produits du Bazar : [clé, nom, attrait, prix unitaire de base (unités internes : 5 = 1 Gallion), amélioration qui le débloque] */
const PRODUITS = [
  ['echarpe', 'Écharpes aux couleurs du club', 1, 15, null], ['maillot', 'Maillots officiels', 1.3, 60, null], ['peluche', 'Vifs d\'or en peluche', 0.9, 18, null],
  ['balai', 'Balais miniatures', 0.8, 25, null], ['chapeau', 'Chapeaux pointus', 0.7, 20, null], ['fanion', 'Fanions et drapeaux', 0.6, 8, null],
  ['edition', 'Maillots éditions spéciales', 1.1, 90, 'atelier'], ['echarpe2', 'Écharpes qui changent de couleur', 1.4, 35, 'echarpes'], ['choco', 'Vifs d\'or en chocolat', 1.2, 6, 'chocolat'],
];
/* v133 : la carte de la buvette du stade : [clé, nom, attrait, prix de base (unités internes : 5 = 1 Gallion), amélioration qui le débloque, emoji] ;
   les quatre premiers sont à la carte au départ (ils donnent exactement les recettes de restauration d'avant la v133) */
const CARTE = [
  ['biere', 'Bière au beurre', 1.3, 2, null, '🍺'], ['citrouille', 'Jus de citrouille', 0.8, 1.2, null, '🎃'], ['tourte', 'Tourtes à la citrouille', 1, 2.5, null, '🥧'],
  ['the', 'Thé fumant des tribunes', 0.6, 0.8, null, '🍵'], ['grenouilles', 'Grenouilles en chocolat', 0.9, 1.5, null, '🐸'], ['marrons', 'Marrons grillés au feu de dragon', 0.7, 1, null, '🌰'],
  ['ragout', 'Ragoût du chaudron géant', 1.2, 3.5, 'chaudron', '🍲'], ['hydromel', 'Hydromel maison', 1.4, 4, 'hydromel', '🍯'],
  /* v163 : douze classiques de plus, débloqués par le niveau de la Taverne (« niv2 » : niveau 2…) */
  ['plumes', 'Plumes en sucre', 0.8, 1.2, 'niv2', '🪶'], ['reglisse', 'Baguettes de réglisse', 0.7, 1, 'niv2', '🍬'], ['chaudrons', 'Gâteaux-chaudrons', 1, 2, 'niv2', '🧁'],
  ['pomme', 'Pomme d\'amour flottante', 0.9, 1.5, 'niv3', '🍎'], ['popcorn', 'Pop-corn feu follet', 1, 1.5, 'niv3', '🍿'], ['sorbet', 'Sorbet givre-doux', 0.9, 2, 'niv3', '🍨'],
  ['dragon', 'Saucisses au feu de dragon', 1.2, 3, 'niv4', '🌭'], ['lune', 'Lait de lune', 0.8, 1.5, 'niv4', '🥛'], ['soupe', 'Soupe de citrouille', 0.9, 2, 'niv4', '🥣'],
  ['hibou', 'Pain d\'épices hibou', 0.9, 1.5, 'niv5', '🦉'], ['petillants', 'Bonbons pétillants', 1, 1.5, 'niv5', '✨'], ['fees', 'Fruits des fées', 1.1, 2.5, 'niv5', '🍇'],
];
/* v163 : la spécialité de chaque club, débloquée quand le manager joue avec ou contre lui (M.manager.plats) ; servie le jour où ce club vient jouer chez nous, elle fait +10 % de restauration */
const PLATS_LOCAUX = {
  bath:'Brioche de Bath', canterbury:'Tarte aux cerises du Kent', glastonbury:'Cidre d\'Avalon', norwich:'Saucisses à la moutarde de Norwich', oxford:'Tartines à la marmelade d\'Oxford',
  whitby:'Poisson-frites de Whitby', york:'Yorkshire puddings', cork:'Bœuf épicé de Cork', dublin:'Coddle de Dublin', galway:'Huîtres de Galway', aberdeen:'Butteries d\'Aberdeen',
  inverness:'Haggis des Highlands', stirling:'Sablés écossais', aberystwyth:'Welsh cakes', conwy:'Moules de Conwy', swansea:'Welsh rarebit',
  salzburg:'Salzburger Nockerl', wien:'Sachertorte', antwerpen:'Mains d\'Anvers en chocolat', bruxelles:'Gaufre de Bruxelles', brno:'Koláč morave', praha:'Jambon de Prague',
  berlin:'Currywurst', hamburg:'Fischbrötchen de Hambourg', koln:'Halve Hahn de Cologne', munchen:'Bretzel géant de Munich', luxembourg:'Gromperekichelcher', amsterdam:'Ossenworst d\'Amsterdam',
  utrecht:'Poffertjes', gdansk:'Goldwasser de Gdańsk', krakow:'Obwarzanek de Cracovie', warszawa:'Wuzetka de Varsovie (gâteau au chocolat)',
  barcelona:'Crème catalane', madrid:'Cocido madrilène', sevilla:'Gazpacho andalou', toledo:'Massepain de Tolède', bordeaux:'Canelés de Bordeaux', lyon:'Tarte aux pralines roses',
  marseille:'Navettes de Marseille', paris:'Macarons de Paris', rennes:'Galette-saucisse rennaise', toulouse:'Violettes de Toulouse', firenze:'Schiacciata florentine', milano:'Panettone',
  napoli:'Pizza napolitaine', roma:'Supplì romains', torino:'Bicerin de Turin', venezia:'Fritole vénitiennes',
  aarhus:'Smørrebrød', kobenhavn:'Wienerbrød', odense:'Brunsviger de Fionie', helsinki:'Korvapuusti', tampere:'Mustamakkara de Tampere', turku:'Pain noir de l\'archipel', akureyri:'Kleinur',
  reykjavik:'Pylsur de Reykjavík', bergen:'Skillingsboller de Bergen', oslo:'Gaufres au brunost', tromso:'Ragoût de renne', trondheim:'Sodd de Trondheim', goteborg:'Räksmörgås',
  malmo:'Spettekaka', stockholm:'Prinsesstårta', uppsala:'Semla d\'Uppsala',
  liverpool:'Scouse de Liverpool (ragoût)', london:'Pie and mash de Londres', edinburgh:'Edinburgh rock (bâtons de sucre)', cardiff:'Tourte à la viande de Cardiff', rotterdam:'Kapsalon de Rotterdam',   // v193
};
/* v193 : plats qui attendent leur image (Série « plats » des prompts) : l'écran montre une assiette ; retirer l'identifiant quand images/qm27/buvette/l_<id>.webp est déposée */
const PLATS_SANS_IMAGE = new Set([]);   // v197 : les douze plats sont arrivés
/* v88 : partenaires inventés (sponsor maillot et panneaux) */
const SPONSORS = ['Balais Aquilon', 'Chocolaterie Lune d\'Or', 'La Gazette du Soir', 'Chaudrons Martel', 'Hydromel Brasse-Brume', 'Plumes & Parchemins', 'Thés de la Pythie',
  'Potions Mirabelle', 'Fromagerie des Trois Lunes', 'Assurances Paratonnerre', 'Bottes de Sept Lieues', 'Sorbets Givre-Doux', 'Lunettes Œil-de-Lynx', 'Cheminée Express',
  'Banque des Gobelins', 'Encres Corbeau', 'Grimoires Ardoise', 'Confiserie Feu Follet', 'Ménagerie Griffe & Plume', 'Radio Sorcière FM',
  'Poste-Hibou Express', 'Baguettes Sorbier', 'Auberge du Sanglier d\'Argent', 'Tapis Volants Zéphyr', 'Bougies Lumignon', 'Horlogerie du Sablier d\'Or',
  'Cidrerie de la Pomme Dorée', 'Forges du Dragon', 'Cartographie Rose des Vents', 'Pâtisserie du Chou Volant'];   // v207 : dix de plus (logos brodés sur les maillots)
/* v207 : équipementiers [id, nom, style, description] ; montants en part de la recette moyenne (EQ.partenaires.equip × sponsors du club) */
const EQUIPEMENTIERS = [['griffon', 'Griffon', 'Prestige', 'Haut de gamme : le plus généreux, avec une prime si l\'objectif de la saison est atteint. Réservé aux clubs réputés.'],
  ['sylphe', 'Sylphe', 'Équilibre', 'Tissus légers comme l\'air : un bon fixe et des maillots un peu mieux vendus au Bazar.'],
  ['fildor', 'Fil d\'Or', 'Artisan', 'Tisserands nains : petit fixe, mais des maillots inusables qui font grimper les ventes du Bazar.'],
  ['runa', 'Runa', 'Coup d\'éclat', 'Marque montante : une prime à la signature, puis un fixe modeste, sur un contrat court.'],
  ['toison', 'Toison', 'Fidélité', 'Tradition et laine enchantée : un fixe stable sur un long contrat. Préfère les clubs modestes.']];
const EVENEMENTS = [
  ['Un cognard échappé', 'Un cognard s\'est échappé de sa malle et a traversé le toit de la volière. Réparations payées.', -12000],
  ['Inspection du ministère', 'Les inspecteurs du ministère ont trouvé le domaine en ordre et sont repartis les bras chargés d\'écharpes.', 8000],
  ['Tempête sur le domaine', 'Une tempête a arraché deux panneaux publicitaires. Les annonceurs ont été dédommagés.', -6000],
  ['Visite d\'une école', 'Une classe entière est venue visiter le domaine. Les enfants ont dévalisé le Bazar.', 5000],
  ['Lutins dans la taverne', 'Des lutins ont vidé la réserve de la taverne pendant la nuit. Il a fallu tout racheter.', -4000],
  ['Gala de charité', 'Le gala organisé au stade a rapporté un peu d\'argent au club et beaucoup de sympathie.', 10000],
  ['Gnomes au jardin', 'Les gnomes ont retourné la pelouse de l\'aire d\'envol. Un jardinier a dû passer la semaine à les chasser.', -3000],
];
/* v153 : vingt rôles. Chaque rôle a un effet propre : il répartit l'influence du joueur entre des LEVIERS de jeu (lev, parts qui font 1)
   selon ses attributs (at, poids). Leviers : constr (on tire plus), finit (on marque mieux), garde (on garde le souafle), recup (l'adversaire
   perd le souafle), rempart (l'adversaire marque moins bien), bouclier (moins de cognards sur nos poursuiveurs), marteau (nos cognards),
   ange (notre attrapeur protégé), vif (course au vif), gene (gêne l'attrapeur adverse), contre (tir rapide après une récupération ou un arrêt).
   Les leviers d'attrapeur marqués « avant » ne jouent qu'avant l'apparition du vif (ou s'il reste dans le jeu), ceux marqués « course » après. */
const ROLES = {
  P:[['polyvalent', 'Polyvalent', 'Un peu de tout, en attaque comme en défense.'], ['meneur', 'Meneur', 'Construit le jeu ; ses coéquipiers tirent plus souvent et mieux.'],
     ['finisseur', 'Finisseur', 'Tire beaucoup plus souvent, et mieux près des anneaux.'], ['ailier', 'Ailier', 'Contre-attaques et couloirs.'],
     ['pivot', 'Pivot', 'Garde le souafle sous la pression et les cognards.'], ['harceleur', 'Harceleur', 'Presse le porteur : l\'adversaire perd plus de ballons.']],
  B:[['escorteur', 'Escorteur', 'Colle au porteur : moins de cognards sur nos poursuiveurs.'], ['briseur', 'Briseur', 'Cogne le porteur adverse : ballons récupérés.'],
     ['gardeAnneaux', 'Garde des anneaux', 'Couvre les anneaux et le gardien.'], ['ange', 'Ange gardien', 'Protège notre attrapeur des cognards.'],
     ['traqueur', 'Traqueur', 'Chasse l\'attrapeur adverse.']],
  A:[['chasseur', 'Chasseur', 'Ne joue que le vif d\'or, et arrive frais.'], ['eclaireur', 'Éclaireur', 'Lit le jeu avant le vif ; le repère plus vite.'],
     ['perturbateur', 'Perturbateur', 'Gêne les poursuiveurs adverses avant le vif, au prix de sa fraîcheur.'], ['leurre', 'Leurre', 'Ses feintes attirent un batteur et gênent l\'attrapeur adverse.'],
     ['tacticien', 'Tacticien', 'Marque l\'attrapeur adverse ; refuse les prises perdantes.']],
  G:[['ligne', 'De ligne', 'Meilleur sur sa ligne.'], ['libero', 'Libéro', 'Sort au-devant : moins de tirs, mais plus faciles ; relance courte.'],
     ['organisateur', 'Organisateur', 'Organise la défense de ses poursuiveurs.'], ['relanceur', 'Relanceur', 'Lance un contre après chaque arrêt.']],
};
const ROLE_DEF = {
  P:{polyvalent:{lev:{constr:0.25, finit:0.15, garde:0.15, recup:0.25, contre:0.2}, at:{pas:1, tir:1, int:1, vit:1, ctl:1, ant:1}},
     meneur:{lev:{constr:0.6, finit:0.25, contre:0.15}, at:{pas:2, vis:2, ctl:1, equi:1}},
     finisseur:{lev:{finit:0.8, constr:0.2}, at:{tir:2, pre:2, san:1}},
     ailier:{lev:{contre:0.5, constr:0.3, recup:0.2}, at:{vit:2, vir:1, acc:1}},
     pivot:{lev:{garde:0.65, constr:0.2, recup:0.15}, at:{for:1, equ:1, cou:1, ctl:1}},
     harceleur:{lev:{recup:0.75, rempart:0.25}, at:{int:2, ant:1, bou:1}}},
  B:{escorteur:{lev:{bouclier:0.65, garde:0.2, rempart:0.15}, at:{pla:1, ant:1, for:1, ref:1}},
     briseur:{lev:{marteau:0.65, recup:0.35}, at:{fra:2, pre:1, agr:1}},
     gardeAnneaux:{lev:{rempart:0.7, bouclier:0.3}, at:{ant:1, ref:1, cou:1, pla:1}},
     ange:{lev:{ange:0.7, bouclier:0.3}, at:{vit:1, pla:1, fra:1}},
     traqueur:{lev:{gene:0.6, marteau:0.4}, at:{pre:1, vit:1, fra:1}}},
  /* v156 : pour l'attrapeur, les parts d'avant le vif et celles de la course se comptent à part (chacune fait 1, ou moins) : participer ne coûte
     plus la course entière ; le chasseur garde la course pleine et arrive frais */
  A:{chasseur:{lev:{vif:1}, course:['vif'], at:{vit:1, acc:1, piq:1, acu:1}},
     eclaireur:{lev:{constr:0.55, bouclier:0.45, vif:0.75}, course:['vif'], at:{acu:2, vis:1, con:1}},
     perturbateur:{lev:{recup:1, vif:0.7}, course:['vif'], at:{bou:1, agi:1, cou:1}},
     leurre:{lev:{bouclier:0.6, recup:0.4, gene:0.45, vif:0.55}, course:['gene', 'vif'], at:{piq:1, san:1, cou:1, agi:1}},
     tacticien:{lev:{constr:0.5, rempart:0.5, gene:0.7, vif:0.4}, course:['gene', 'vif'], at:{dec:1, ant:1, san:1}}},
  G:{ligne:{lev:{rempart:1}, at:{'g:arr':1, 'g:cou_a':1, ref:1}},
     libero:{lev:{rempart:0.5, contre:0.5}, at:{'g:sor':1, agi:1, vit:1}},
     organisateur:{lev:{rempart:0.5, recup:0.5}, at:{'g:com':2, ant:1, vis:1}},
     relanceur:{lev:{contre:0.8, garde:0.2}, at:{'g:rel':2, pas:1, vis:1}}},
};
/* anciens rôles (avant v153) : celui qui les remplace (null : choisi d'après les attributs) */
/* v157 : effets des consignes, par option : att = quand l'équipe a le souafle, def = quand l'adversaire l'a (appliqué à l'adversaire) ;
   [tir, but, perte] en points de probabilité (tir : tenter un tir à ce pas ; but : réussite ; perte : perdre le souafle sans tirer), × EQ.style.k */
const STYLE = {
  rythme:{1:{att:[-0.05, 0, -0.065], def:[-0.015, 0, 0]}, 3:{att:[0.05, 0, 0.04], def:[0.01, 0, 0]}},
  risque:{1:{att:[-0.04, 0.01, 0], def:[-0.02, -0.01, 0]}, 3:{att:[0.045, -0.005, 0], def:[0.015, 0.005, 0]}},
  agressivite:{3:{def:[0, 0.005, 0]}},
  passes:{court:{att:[-0.02, 0.01, -0.04]}, long:{att:[0.035, -0.01, 0.01]}},
  avec:{triangle:{att:[0, 0, -0.015]}, ligne:{att:[0.035, -0.01, -0.02]}, pointe:{att:[-0.01, 0.025, 0.03]}},
  zone:{axe:{att:[-0.02, 0.01, 0]}, couloirs:{att:[0.01, -0.005, 0]}, loin:{att:[0.035, -0.012, 0]}},
  sans:{pressing:{att:[0.02, 0, 0], def:[-0.04, 0.005, 0.07]}, repli:{att:[-0.045, 0, 0], def:[-0.015, -0.012, -0.02]}},
  batAvec:{devant:{att:[0, 0.012, 0], def:[0, 0.004, 0]}},
  batSans:{protection:{def:[0, -0.012, 0]}, harcelement:{def:[0, 0.005, 0]}},
};
const ROLES_ANCIENS = {B:{equilibre:null, protecteur:'escorteur', chasseur:'briseur'}, A:{equilibre:null}, G:{equilibre:null}};
/* badges indicatifs d'un joueur dans un rôle (sa note du rôle comparée à celle d'un joueur typique du poste) */
const BADGES = [['or', 'Or', 4.5], ['argent', 'Argent', 3], ['bronze', 'Bronze', 1.5]];   // points au-dessus de la valeur typique du rôle à ce poste
/* v153 : synergies entre deux rôles (r : [poste, rôle] × 2 ; cond : attribut et seuil du premier ou du second ; lev : leviers ajoutés ;
   avant : seulement avant l'apparition du vif) et anti-synergies (même rôle en double) */
const SYNERGIES = [
  {id:'passe', nom:'Passe décisive', r:[['P', 'meneur'], ['P', 'finisseur']], cond:[0, 'vis', 13], lev:{finit:0.3}, d:'La réussite du finisseur monte avec la Vision du meneur.'},
  {id:'enclume', nom:'L\'enclume et le marteau', r:[['B', 'escorteur'], ['B', 'briseur']], cond:[1, 'fra', 12], lev:{bouclier:0.15, marteau:0.15}, d:'Un batteur protège, l\'autre cogne.'},
  {id:'mur', nom:'Le mur', r:[['B', 'gardeAnneaux'], ['G', 'ligne']], cond:[0, 'pla', 12], lev:{rempart:0.25}, d:'Gardien de ligne couvert par un batteur : les tirs proches passent moins.'},
  {id:'intouchable', nom:'Porteur intouchable', r:[['B', 'escorteur'], ['P', 'pivot']], cond:[1, 'for', 13], lev:{garde:0.25, bouclier:0.1}, d:'Le pivot escorté garde le souafle.'},
  {id:'eclair', nom:'Contre éclair', r:[['P', 'harceleur'], ['B', 'briseur']], cond:null, lev:{contre:0.3}, d:'Un ballon récupéré devient vite un tir.'},
  {id:'relance', nom:'Relance longue', r:[['G', 'relanceur'], ['P', 'ailier']], cond:[1, 'vit', 14], lev:{contre:0.3}, d:'Après un arrêt, l\'ailier part dans le couloir.'},
  {id:'protegee', nom:'Course protégée', r:[['B', 'ange'], ['A', 'chasseur']], cond:null, lev:{ange:0.35}, d:'Notre attrapeur n\'est presque plus sonné.'},
  {id:'peine', nom:'Double peine', r:[['B', 'traqueur'], ['A', 'tacticien']], cond:null, lev:{gene:0.25}, d:'Leur attrapeur est marqué et visé.'},
  {id:'lecture', nom:'Lecture du jeu', r:[['A', 'eclaireur'], ['G', 'organisateur']], cond:null, lev:{rempart:0.2, recup:0.1}, avant:true, d:'Avant le vif, la défense lit le jeu adverse.'},
  {id:'feinte', nom:'Feinte et frappe', r:[['A', 'leurre'], ['B', 'briseur']], cond:null, lev:{marteau:0.2}, avant:true, d:'La feinte du leurre libère un cognard pour le briseur.'},
];
const ANTI_SYNERGIES = [
  {id:'finisseurs', nom:'Deux finisseurs', poste:'P', role:'finisseur', d:'Ils se marchent dessus : le second tire moins souvent.'},
  {id:'briseurs', nom:'Deux briseurs', poste:'B', role:'briseur', d:'Personne ne protège le porteur : bouclier divisé par deux.'},
  {id:'libero', nom:'Libéro sans garde', poste:'G', role:'libero', d:'Sans garde des anneaux, ses sorties manquées coûtent plus cher.'},
];
/* v84 : entraînement : focus et familles d'attributs travaillées */
const FOCUS = [['technique', 'Technique', ['Vol', 'Balle', 'Gardien']], ['physique', 'Physique', ['Physique']], ['tactique', 'Tactique', ['Mental']], ['repos', 'Repos', []]];
const INTENSITES = [[1, 'Légère'], [2, 'Normale'], [3, 'Intense']];

root.QMD = {REMPLACE, PLATS_SANS_IMAGE, PLATS_LOCAUX, NOTE, ARBITRES, STYLE, ROLE_DEF, ROLES_ANCIENS, BADGES, SYNERGIES, ANTI_SYNERGIES, NOMS_CLUBS, VILLES_LANGUES, LANGUES_NOMS, TOURNOI, LDN, AMICAUX, SELECTIONS, LIGUES_ANCIENNES, RESERVE, MANIES, BATIMENTS, PRODUITS, CARTE, SPONSORS, EQUIPEMENTIERS, EVENEMENTS, INSTALLATIONS, STAFF, EFFETS_STAFF, ROLES, FOCUS, INTENSITES, NATIONS, SIX_NATIONS, LIGUES, CLUBS, ORIGINES, NOMS, ATTRS, GARDIEN, CACHES, POSTES, PICS, BALAIS, METEOS, METEO_MOIS, BLESSURES, TEXTES, EQ};
})(typeof window !== 'undefined' ? window : globalThis);
