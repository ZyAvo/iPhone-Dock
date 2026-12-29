// mon-ecran-version: 094a2533
/* Mon Écran — thèmes de couleurs (v42), communs à toutes les pages.
   Chargé dans <head> juste après noyau.js : applique le thème et le mode choisis dans État avant l'affichage,
   écrit les couleurs du thème et le fond dégradé (calque fixe : sur iPhone, Safari ignore « background-attachment:fixed »
   et étirait le dégradé sur toute la hauteur des pages qui défilent).

   AJOUTER UN THÈME : une ligne dans THEMES ci-dessous, par exemple
     {id:'lagon', nom:'Lagon', d:'Turquoise et corail', c:['#0b3954', '#087e8b', '#bfd7ea', '#ff5a5f', '#c81d25']},
   « c » = 5 couleurs (celles d'une palette coolors.co conviennent : coller les codes de l'adresse) ; le clair et le sombre
   sont calculés à partir d'elles. Options : accent (couleur des boutons), glyphe (pictogrammes des tuiles), et clair/sombre
   pour imposer des valeurs (noms des variables sans « -- »). L'identifiant ne doit plus changer ensuite (il est gardé sur
   les appareils). Un thème que le classeur ne connaît pas encore est proposé dans État ; le classeur sert à en masquer.
   Thème perso : créé dans État › Thème › « Créer mon thème », gardé sous « theme:perso » et partagé par la synchro.
   Logos de l'appli (v43) : LOGOS plus bas ; après l'ajout d'un thème, relancer outils/dev/icones.py (images de l'écran d'accueil). */
(function(){
const THEMES = [
  {id:'bleu', nom:"Bleu", d:"Le thème d'origine", c:["#e7ecef", "#a3cef1", "#6096ba", "#274c77", "#8b8c89"],
   clair:{'blob-1':'rgba(163,206,241,.95)', 'blob-2':'rgba(96,150,186,.68)', 'blob-3':'rgba(39,76,119,.48)', 'blob-4':'rgba(127,176,216,.6)'},
   sombre:{'blob-1':'rgba(39,86,140,.9)', 'blob-2':'rgba(96,150,186,.52)', 'blob-3':'rgba(163,206,241,.3)', 'blob-4':'rgba(27,54,86,.85)'}},
  {id:'gris', nom:"Gris", d:"Icônes noires", c:["#eef0f2", "#c6c7c4", "#a2999e", "#846a6a", "#353b3c"],
   clair:{'base':'#eef0f2', 'blob-1':'rgba(198,199,196,.85)', 'blob-2':'rgba(162,153,158,.62)', 'blob-3':'rgba(132,106,106,.46)', 'ink':'#1c1f20', 'ink-soft':'#5b5557', 'ink-faint':'#8f8a8c', 'glass':'rgba(255,255,255,.28)', 'glass-tint':'rgba(198,199,196,.12)', 'shadow':'0 14px 34px -16px rgba(53,59,60,.42)', 'head':'rgba(238,240,242,.74)', 'panel':'#eef0f2', 'card':'rgba(255,255,255,.62)', 'line':'rgba(53,59,60,.13)', 'accent':'#353b3c', 'on-accent':'#eef0f2', 'accent-soft':'rgba(53,59,60,.09)', 'sheet':'rgba(240,241,243,.95)', 'sheet-solid':'#f0f1f3', 'scrim':'rgba(28,31,32,.3)', 't-brick':'#c6c7c4', 't-slate':'#d8d9d6', 't-olive':'#a2999e', 't-plum':'#b8b0b4', 't-teal':'#cfd0cd', 't-ochre':'#c9b8b8', 't-char':'#9a9497', 't-rose':'#e3e4e2', 'glyph':'#111111', 'sport-accent':'#6b4f4f', 'blob-4':'rgba(214,200,196,.7)'},
   sombre:{'base':'#1b1e1f', 'blob-1':'rgba(60,66,67,.95)', 'blob-2':'rgba(132,106,106,.5)', 'blob-3':'rgba(162,153,158,.3)', 'ink':'#eef0f2', 'ink-soft':'#b5b0b2', 'ink-faint':'#8f8a8c', 'glass':'rgba(238,240,242,.07)', 'glass-tint':'rgba(198,199,196,.05)', 'rim-1':'rgba(238,240,242,.5)', 'rim-2':'rgba(238,240,242,.04)', 'rim-3':'rgba(198,199,196,.3)', 'spec':'rgba(238,240,242,.14)', 'shadow':'0 14px 34px -14px rgba(0,0,0,.75)', 'head':'rgba(27,30,31,.7)', 'panel':'#1b1e1f', 'card':'rgba(238,240,242,.06)', 'line':'rgba(238,240,242,.1)', 'accent':'#c6c7c4', 'on-accent':'#1b1e1f', 'accent-soft':'rgba(198,199,196,.12)', 'sheet':'rgba(30,33,34,.95)', 'sheet-solid':'#1e2122', 'scrim':'rgba(0,0,0,.45)', 'blob-4':'rgba(132,106,106,.32)'}},
  {id:'ardoise', nom:"Ardoise et corail", d:"Bleu nuit, touche orangée", c:["#2d3142", "#4f5d75", "#bfc0c0", "#ffffff", "#ef8354"],
   clair:{'base':'#f4f4f4', 'blob-1':'rgba(191,192,192,.8)', 'blob-2':'rgba(79,93,117,.5)', 'blob-3':'rgba(239,131,84,.45)', 'ink':'#2d3142', 'ink-soft':'#5d6273', 'ink-faint':'#8e93a0', 'glass':'rgba(255,255,255,.3)', 'glass-tint':'rgba(191,192,192,.12)', 'shadow':'0 14px 34px -16px rgba(45,49,66,.42)', 'head':'rgba(244,244,244,.76)', 'panel':'#f4f4f4', 'card':'rgba(255,255,255,.66)', 'line':'rgba(45,49,66,.12)', 'accent':'#2d3142', 'on-accent':'#ffffff', 'accent-soft':'rgba(45,49,66,.08)', 'sheet':'rgba(246,246,246,.95)', 'sheet-solid':'#f6f6f6', 'scrim':'rgba(45,49,66,.3)', 't-brick':'#e0703c', 't-slate':'#4f5d75', 't-olive':'#2d3142', 't-plum':'#3b4256', 't-teal':'#6b7891', 't-ochre':'#ef8354', 't-char':'#2d3142', 't-rose':'#8a96ab', 'glyph':'#ffffff', 'sport-accent':'#ef8354', 'blob-4':'rgba(239,131,84,.3)'},
   sombre:{'base':'#1f2230', 'blob-1':'rgba(52,58,82,.95)', 'blob-2':'rgba(79,93,117,.6)', 'blob-3':'rgba(239,131,84,.32)', 'ink':'#f4f4f4', 'ink-soft':'#bfc0c0', 'ink-faint':'#8e93a0', 'glass':'rgba(255,255,255,.07)', 'glass-tint':'rgba(191,192,192,.05)', 'rim-1':'rgba(255,255,255,.5)', 'rim-2':'rgba(255,255,255,.04)', 'rim-3':'rgba(239,131,84,.3)', 'spec':'rgba(255,255,255,.14)', 'shadow':'0 14px 34px -14px rgba(0,0,0,.75)', 'head':'rgba(31,34,48,.72)', 'panel':'#1f2230', 'card':'rgba(255,255,255,.06)', 'line':'rgba(255,255,255,.1)', 'accent':'#ef8354', 'on-accent':'#1f2230', 'accent-soft':'rgba(239,131,84,.14)', 'sheet':'rgba(34,37,52,.95)', 'sheet-solid':'#222534', 'scrim':'rgba(0,0,0,.45)', 'blob-4':'rgba(239,131,84,.18)'}},
  {id:'minuit', nom:"Minuit et or", d:"Marine profond, icônes dorées", c:["#000814", "#001d3d", "#003566", "#ffc300", "#ffd60a"],
   clair:{'base':'#eef2f7', 'blob-1':'rgba(255,214,10,.52)', 'blob-2':'rgba(0,53,102,.45)', 'blob-3':'rgba(0,29,61,.36)', 'ink':'#001d3d', 'ink-soft':'#46566b', 'ink-faint':'#8794a6', 'glass':'rgba(255,255,255,.28)', 'glass-tint':'rgba(238,242,247,0.12)', 'shadow':'0 14px 34px -16px rgba(0,29,61,0.42)', 'head':'rgba(238,242,247,0.76)', 'panel':'#eef2f7', 'card':'rgba(255,255,255,.64)', 'line':'rgba(0,29,61,0.12)', 'accent':'#003566', 'on-accent':'#ffffff', 'accent-soft':'rgba(0,53,102,0.09)', 'sheet':'rgba(238,242,247,0.95)', 'sheet-solid':'#eef2f7', 'scrim':'rgba(0,29,61,0.3)', 't-brick':'#003566', 't-slate':'#0d2b52', 't-olive':'#0a3d73', 't-plum':'#1a3a63', 't-teal':'#00467f', 't-ochre':'#24456b', 't-char':'#123257', 't-rose':'#2d5585', 'glyph':'#ffd60a', 'sport-accent':'#ffc300', 'blob-4':'rgba(255,195,0,.32)'},
   sombre:{'base':'#000814', 'blob-1':'rgba(0,63,122,.95)', 'blob-2':'rgba(0,40,84,.75)', 'blob-3':'rgba(255,195,0,.28)', 'ink':'#f2f5f9', 'ink-soft':'#a9b6c8', 'ink-faint':'#7d8aa0', 'glass':'rgba(242,245,249,0.07)', 'glass-tint':'rgba(255,195,0,0.05)', 'rim-1':'rgba(242,245,249,0.5)', 'rim-2':'rgba(242,245,249,0.04)', 'rim-3':'rgba(255,195,0,0.3)', 'spec':'rgba(242,245,249,0.14)', 'shadow':'0 14px 34px -14px rgba(0,0,0,.75)', 'head':'rgba(0,8,20,0.72)', 'panel':'#000814', 'card':'rgba(242,245,249,0.06)', 'line':'rgba(242,245,249,0.1)', 'accent':'#ffc300', 'on-accent':'#000814', 'accent-soft':'rgba(255,195,0,0.14)', 'sheet':'rgba(0,8,20,0.95)', 'sheet-solid':'#000814', 'scrim':'rgba(0,0,0,.45)', 'blob-4':'rgba(255,214,10,.14)'}},
  {id:'encre', nom:"Encre et ambre", d:"Noir et marine, icônes ambre", c:["#000000", "#14213d", "#fca311", "#e5e5e5", "#ffffff"],
   clair:{'base':'#f3f3f3', 'blob-1':'rgba(252,163,17,.42)', 'blob-2':'rgba(20,33,61,.4)', 'blob-3':'rgba(252,163,17,.36)', 'ink':'#14213d', 'ink-soft':'#525a69', 'ink-faint':'#8b919c', 'glass':'rgba(255,255,255,.28)', 'glass-tint':'rgba(243,243,243,0.12)', 'shadow':'0 14px 34px -16px rgba(20,33,61,0.42)', 'head':'rgba(243,243,243,0.76)', 'panel':'#f3f3f3', 'card':'rgba(255,255,255,.64)', 'line':'rgba(20,33,61,0.12)', 'accent':'#14213d', 'on-accent':'#ffffff', 'accent-soft':'rgba(20,33,61,0.09)', 'sheet':'rgba(243,243,243,0.95)', 'sheet-solid':'#f3f3f3', 'scrim':'rgba(20,33,61,0.3)', 't-brick':'#14213d', 't-slate':'#1f3a68', 't-olive':'#24365e', 't-plum':'#2a3157', 't-teal':'#33487a', 't-ochre':'#3b4a73', 't-char':'#1d2c4f', 't-rose':'#46557a', 'glyph':'#fca311', 'sport-accent':'#fca311', 'blob-4':'rgba(36,54,94,.28)'},
   sombre:{'base':'#030407', 'blob-1':'rgba(28,46,88,.95)', 'blob-2':'rgba(40,62,112,.6)', 'blob-3':'rgba(252,163,17,.3)', 'ink':'#ffffff', 'ink-soft':'#bcbcbc', 'ink-faint':'#8a8a8a', 'glass':'rgba(255,255,255,0.07)', 'glass-tint':'rgba(252,163,17,0.05)', 'rim-1':'rgba(255,255,255,0.5)', 'rim-2':'rgba(255,255,255,0.04)', 'rim-3':'rgba(252,163,17,0.3)', 'spec':'rgba(255,255,255,0.14)', 'shadow':'0 14px 34px -14px rgba(0,0,0,.75)', 'head':'rgba(3,4,7,0.72)', 'panel':'#030407', 'card':'rgba(255,255,255,0.06)', 'line':'rgba(255,255,255,0.1)', 'accent':'#fca311', 'on-accent':'#000000', 'accent-soft':'rgba(252,163,17,0.14)', 'sheet':'rgba(3,4,7,0.95)', 'sheet-solid':'#030407', 'scrim':'rgba(0,0,0,.45)', 'blob-4':'rgba(252,163,17,.14)'}},
  {id:'petrole', nom:"Pétrole et cuivre", d:"Bleu pétrole, crème, orange", c:["#001524", "#15616d", "#ffecd1", "#ff7d00", "#78290f"],
   clair:{'base':'#fff5e8', 'blob-1':'rgba(255,236,209,.95)', 'blob-2':'rgba(21,97,109,.5)', 'blob-3':'rgba(255,125,0,.4)', 'ink':'#001524', 'ink-soft':'#4c5b5f', 'ink-faint':'#8b9496', 'glass':'rgba(255,255,255,.28)', 'glass-tint':'rgba(255,245,232,0.12)', 'shadow':'0 14px 34px -16px rgba(0,21,36,0.42)', 'head':'rgba(255,245,232,0.76)', 'panel':'#fff5e8', 'card':'rgba(255,255,255,.64)', 'line':'rgba(0,21,36,0.12)', 'accent':'#15616d', 'on-accent':'#ffffff', 'accent-soft':'rgba(21,97,109,0.09)', 'sheet':'rgba(255,245,232,0.95)', 'sheet-solid':'#fff5e8', 'scrim':'rgba(0,21,36,0.3)', 't-brick':'#15616d', 't-slate':'#78290f', 't-olive':'#001524', 't-plum':'#b35400', 't-teal':'#0f4a54', 't-ochre':'#9a3a17', 't-char':'#002a40', 't-rose':'#1d7a88', 'glyph':'#ffecd1', 'sport-accent':'#ff7d00', 'blob-4':'rgba(21,97,109,.3)'},
   sombre:{'base':'#001524', 'blob-1':'rgba(21,108,122,.9)', 'blob-2':'rgba(120,41,15,.55)', 'blob-3':'rgba(255,125,0,.3)', 'ink':'#ffecd1', 'ink-soft':'#c9baa5', 'ink-faint':'#8f8676', 'glass':'rgba(255,236,209,0.07)', 'glass-tint':'rgba(255,125,0,0.05)', 'rim-1':'rgba(255,236,209,0.5)', 'rim-2':'rgba(255,236,209,0.04)', 'rim-3':'rgba(255,125,0,0.3)', 'spec':'rgba(255,236,209,0.14)', 'shadow':'0 14px 34px -14px rgba(0,0,0,.75)', 'head':'rgba(0,21,36,0.72)', 'panel':'#001524', 'card':'rgba(255,236,209,0.06)', 'line':'rgba(255,236,209,0.1)', 'accent':'#ff7d00', 'on-accent':'#001524', 'accent-soft':'rgba(255,125,0,0.14)', 'sheet':'rgba(0,21,36,0.95)', 'sheet-solid':'#001524', 'scrim':'rgba(0,0,0,.45)', 'blob-4':'rgba(29,122,136,.35)'}},
  {id:'azur', nom:"Azur et mandarine", d:"Bleu roi, gris clair, orange", c:["#ff6700", "#ebebeb", "#c0c0c0", "#3a6ea5", "#004e98"],
   clair:{'base':'#f1f1f1', 'blob-1':'rgba(58,110,165,.5)', 'blob-2':'rgba(255,103,0,.36)', 'blob-3':'rgba(0,78,152,.42)', 'ink':'#0a2a4f', 'ink-soft':'#56616d', 'ink-faint':'#8e959e', 'glass':'rgba(255,255,255,.28)', 'glass-tint':'rgba(241,241,241,0.12)', 'shadow':'0 14px 34px -16px rgba(10,42,79,0.42)', 'head':'rgba(241,241,241,0.76)', 'panel':'#f1f1f1', 'card':'rgba(255,255,255,.64)', 'line':'rgba(10,42,79,0.12)', 'accent':'#004e98', 'on-accent':'#ffffff', 'accent-soft':'rgba(0,78,152,0.09)', 'sheet':'rgba(241,241,241,0.95)', 'sheet-solid':'#f1f1f1', 'scrim':'rgba(10,42,79,0.3)', 't-brick':'#004e98', 't-slate':'#3a6ea5', 't-olive':'#003a72', 't-plum':'#2b5a8a', 't-teal':'#4f82b8', 't-ochre':'#d65600', 't-char':'#23364d', 't-rose':'#6c8fb8', 'glyph':'#ffffff', 'sport-accent':'#ff6700', 'blob-4':'rgba(192,192,192,.6)'},
   sombre:{'base':'#0a1622', 'blob-1':'rgba(0,88,172,.85)', 'blob-2':'rgba(58,110,165,.5)', 'blob-3':'rgba(255,103,0,.3)', 'ink':'#ebebeb', 'ink-soft':'#b2bac4', 'ink-faint':'#848c96', 'glass':'rgba(235,235,235,0.07)', 'glass-tint':'rgba(255,122,31,0.05)', 'rim-1':'rgba(235,235,235,0.5)', 'rim-2':'rgba(235,235,235,0.04)', 'rim-3':'rgba(255,122,31,0.3)', 'spec':'rgba(235,235,235,0.14)', 'shadow':'0 14px 34px -14px rgba(0,0,0,.75)', 'head':'rgba(10,22,34,0.72)', 'panel':'#0a1622', 'card':'rgba(235,235,235,0.06)', 'line':'rgba(235,235,235,0.1)', 'accent':'#ff7a1f', 'on-accent':'#0a1622', 'accent-soft':'rgba(255,122,31,0.14)', 'sheet':'rgba(10,22,34,0.95)', 'sheet-solid':'#0a1622', 'scrim':'rgba(0,0,0,.45)', 'blob-4':'rgba(255,122,31,.14)'}},
  /* v42 : thèmes calculés à partir de leurs 5 couleurs */
  {id:'corail',    nom:'Corail et violet', d:'Coucher de soleil',              c:['#ff6b6b', '#ffa36c', '#c06c84', '#6c5b7b', '#355c7d']},
  {id:'menthe',    nom:'Menthe et mangue', d:'Turquoise frais, orange vif',    c:['#2ec4b6', '#cbf3f0', '#ffffff', '#ffbf69', '#ff9f1c'], accent:'#0f8b80'},
  {id:'aurore',    nom:'Aurore',           d:'Nuit boréale, vert et violet',   c:['#0d1b2a', '#1b998b', '#2de1c2', '#7b2cbf', '#c77dff']},
  {id:'framboise', nom:'Framboise',        d:'Rouge profond et rose',          c:['#590d22', '#a4133c', '#ff4d6d', '#ffb3c1', '#fff0f3']},
  /* v125 : le thème de QM27, tiré des scènes du jeu (bois sombre, bordeaux, or des lanternes, parchemin, vert sapin) */
  {id:'grimoire', nom:'Grimoire', d:'Bois sombre, bordeaux et or, comme QM27', c:['#1f150f', '#7a1f2b', '#d4a23a', '#f2e4c4', '#2e4a3b'], accent:'#8f2433', glyphe:'#b8862a',
   clair:{'blob-1':'rgba(212,162,58,.5)', 'blob-2':'rgba(122,31,43,.38)', 'blob-3':'rgba(46,74,59,.38)', 'blob-4':'rgba(242,228,196,.9)', 'ink':'#2a1a12', 'ink-soft':'#6b5544', 'ink-faint':'#9c8672'},
   sombre:{'accent':'#d4a23a', 'on-accent':'#1f150f', 'accent-soft':'rgba(212,162,58,.16)', 'blob-1':'rgba(122,31,43,.75)', 'blob-2':'rgba(46,74,59,.6)', 'blob-3':'rgba(212,162,58,.3)', 'blob-4':'rgba(60,36,22,.9)', 'ink':'#f2e4c4', 'ink-soft':'#cdb894', 'ink-faint':'#998568'}},
  /* v222 : palettes calculées, rangées par genre (g). img:0 : pas d'images d'icône fabriquées, l'icône est dessinée sur l'appareil */
  {id:"plage", nom:"Plage", d:"Sable, corail et mer", g:'vif', img:0, c:['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51']},
  {id:"tropique", nom:"Tropique", d:"Menthe, bleu lagon, rose vif", g:'vif', img:0, c:['#06d6a0', '#118ab2', '#073b4c', '#ffd166', '#ef476f']},
  {id:"neon", nom:"Néon", d:"Rose, violet et bleu électrique", g:'vif', img:0, c:['#f72585', '#7209b7', '#3a0ca3', '#4361ee', '#4cc9f0']},
  {id:"pop", nom:"Pop", d:"Jaune, orange, rose, bleu", g:'vif', img:0, c:['#ffbe0b', '#fb5607', '#ff006e', '#8338ec', '#3a86ff']},
  {id:"citron", nom:"Citron vert", d:"Du jaune au bleu profond", g:'vif', img:0, c:['#d9ed92', '#99d98c', '#52b69a', '#168aad', '#1e6091']},
  {id:"coton", nom:"Coton et lavande", d:"Rose, lilas et bleu pastel", g:'doux', img:0, c:['#cdb4db', '#ffc8dd', '#ffafcc', '#bde0fe', '#a2d2ff'], accent:'#7a5aa6'},
  {id:"sorbet", nom:"Sorbet", d:"Pêche, rose et mauve", g:'doux', img:0, c:['#f7b2bd', '#f9dcc4', '#fec89a', '#b8c0ff', '#c8b6ff']},
  {id:"sable", nom:"Sable", d:"Lin, beige et brun léger", g:'doux', img:0, c:['#edede9', '#d6ccc2', '#f5ebe0', '#e3d5ca', '#8a7563']},
  {id:"bordeaux", nom:"Bordeaux poudré", d:"Lie-de-vin et rose ancien", g:'doux', img:0, c:['#6d2e46', '#a26769', '#d5b9b2', '#ece2d0', '#2f1b25']},
  {id:"foret", nom:"Forêt", d:"Du vert tendre au sapin", g:'nature', img:0, c:['#d8f3dc', '#95d5b2', '#52b788', '#2d6a4f', '#1b4332']},
  {id:"sauge", nom:"Sauge et miel", d:"Olive, crème et caramel", g:'nature', img:0, c:['#606c38', '#283618', '#fefae0', '#dda15e', '#bc6c25']},
  {id:"terre", nom:"Terre cuite", d:"Argile, sauge et abricot", g:'nature', img:0, c:['#e07a5f', '#f4f1de', '#3d405b', '#81b29a', '#f2cc8f']},
  {id:"ocean", nom:"Océan", d:"Tous les bleus de la mer", g:'nature', img:0, c:['#03045e', '#0077b6', '#00b4d8', '#90e0ef', '#caf0f8']},
  {id:"automne", nom:"Automne", d:"Écorce, mousse et châtaigne", g:'nature', img:0, c:['#582f0e', '#7f4f24', '#a68a64', '#656d4a', '#333d29']},
  {id:"nordique", nom:"Nordique", d:"Gris bleu, glacier et mousse", g:'sobre', img:0, c:['#2e3440', '#5e81ac', '#88c0d0', '#d8dee9', '#a3be8c']},
  {id:"graphite", nom:"Graphite", d:"Nuances de gris", g:'sobre', img:0, c:['#212529', '#495057', '#adb5bd', '#dee2e6', '#f8f9fa']},
  {id:"brume", nom:"Brume et rouge", d:"Gris ardoise, touche rouge", g:'sobre', img:0, c:['#edf2f4', '#8d99ae', '#2b2d42', '#ef233c', '#d90429']},
  {id:"ligne", nom:"Ligne d'eau", d:"La palette de la maquette Trading", g:'sobre', img:0, c:['#10304b', '#e9eef1', '#2f8f6b', '#1f5f99', '#8be3bc'], accent:'#1f5f99'},
  {id:"cafe", nom:"Café", d:"Expresso, noisette et crème", g:'sombre', img:0, c:['#3e2723', '#6f4e37', '#a67b5b', '#ecb176', '#fed8b1']},
  {id:"violette", nom:"Nuit violette", d:"Violet profond et lilas", g:'sombre', img:0, c:['#10002b', '#3c096c', '#7b2cbf', '#c77dff', '#e0aaff']},
];
const GENRES = {'bleu': 'sobre', 'gris': 'sobre', 'ardoise': 'sobre', 'minuit': 'sombre', 'encre': 'sombre', 'petrole': 'sombre', 'azur': 'vif', 'corail': 'vif', 'menthe': 'vif', 'aurore': 'sombre', 'framboise': 'vif', 'grimoire': 'sombre'};   // v222 : genre des thèmes d'avant
THEMES.forEach(x => { x.g = x.g || GENRES[x.id] || 'sobre'; });
/* thèmes que connaît le classeur actuel (onglet Apparence) : les autres sont proposés même s'il ne les cite pas */
const CONNUS_V41 = ['bleu', 'gris', 'ardoise', 'minuit', 'encre', 'petrole', 'azur'];
const CFGv = (k, d) => { try{ return window.CFG ? CFG(k, d) : d; }catch{ return d; } };
const LS = {lire(k){ try{ return localStorage.getItem(k); }catch{ return null; } }, ecrire(k, v){ try{ v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); }catch{} }};

/* ---------- couleurs (OKLCH : clarté, intensité, teinte) ---------- */
const hexRgb = h => { h = String(h).replace('#', ''); if (h.length === 3) h = [...h].map(x => x + x).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
const delin = c => c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055;
function oklch(hex){
  const [r, g, b] = hexRgb(hex).map(lin);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const L = .2104542553 * l + .7936177850 * m - .0040720468 * s, A = 1.9779984951 * l - 2.4285922050 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .8086757660 * s;
  return [L, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
function versRgb(L, C, H){
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.2914855480 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.7076147010 * s];
}
/* couleur affichable la plus proche (intensité réduite si besoin), en #rrggbb ou rgba(…, alpha) */
function couleur(L, C, H, alpha){
  const ok = x => x.every(v => v >= -1e-4 && v <= 1 + 1e-4);
  let rgb = versRgb(L, C, H);
  if (!ok(rgb)){ let lo = 0, hi = C; for (let i = 0; i < 18; i++){ const mi = (lo + hi) / 2; if (ok(versRgb(L, mi, H))) lo = mi; else hi = mi; } rgb = versRgb(L, lo, H); }
  const v = rgb.map(x => Math.round(Math.min(1, Math.max(0, delin(Math.min(1, Math.max(0, x))))) * 255));
  return alpha == null ? '#' + v.map(x => x.toString(16).padStart(2, '0')).join('') : `rgba(${v.join(',')},${alpha})`;
}
const HEX = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i;

/* ---------- variables d'un thème calculé ---------- */
function calculer(t){
  const P = t.c.filter(h => HEX.test(h)).map(h => oklch(h.startsWith('#') ? h : '#' + h));
  if (!P.length) return {clair:{}, sombre:{}};
  const parL = [...P].sort((a, b) => a[0] - b[0]), fonce = parL[0], pale = parL[parL.length - 1];
  const vifs = [...P].sort((a, b) => b[1] - a[1]), v = i => vifs[i % vifs.length];
  /* en sombre, un orange ou un jaune assombri vire au brun : ces teintes passent en dernier (petite tache lumineuse) */
  const chaud = o => o[1] > .06 && o[2] > 45 && o[2] < 110, vifsS = [...vifs.filter(o => !chaud(o)), ...vifs.filter(chaud)], w = i => vifsS[i % vifsS.length];
  const hF = fonce[1] > .02 ? fonce[2] : v(0)[2], cF = Math.min(Math.max(fonce[1], .02), .05);
  const hC = pale[1] > .012 ? pale[2] : v(0)[2], cC = Math.min(Math.max(pale[1], .008), .025);
  const ac = t.accent ? oklch(t.accent) : v(0);
  const accClair = couleur(Math.min(ac[0], .5), Math.min(ac[1], .16), ac[2]), accSombre = couleur(Math.max(ac[0], .78), Math.min(ac[1], .15), ac[2]);
  const acO = oklch(accClair), asO = oklch(accSombre);
  const base = couleur(.968, cC, hC), baseS = couleur(.17, cF, hF);
  const AV = t.av || {}, fT = AV.taches != null && isFinite(+AV.taches) ? Math.max(0, Math.min(1, +AV.taches / 100)) : 1;   // v48 : intensité des taches du fond
  const tache = (o, L, al) => couleur(L, Math.min(o[1] * 1.1 + .03, .17), o[2], +(al * fT).toFixed(3));
  const tuile = (o, L) => couleur(L, Math.min(Math.max(o[1], .05), .15), o[2]);
  const clair = {
    base, 'blob-1':tache(v(0), .8, .58), 'blob-2':tache(v(1), .72, .5), 'blob-3':tache(v(2), .6, .42), 'blob-4':tache(v(3), .84, .5),
    ink:couleur(.24, Math.min(cF, .06), hF), 'ink-soft':couleur(.48, Math.min(cF, .04), hF), 'ink-faint':couleur(.64, Math.min(cF, .03), hF),
    glass:'rgba(255,255,255,.28)', 'glass-tint':tache(v(0), .86, .12), shadow:`0 14px 34px -16px ${couleur(.3, cF, hF, .42)}`,
    head:couleur(.968, cC, hC, .76), panel:base, card:'rgba(255,255,255,.64)', line:couleur(.24, cF, hF, .12),
    accent:accClair, 'on-accent':'#ffffff', 'accent-soft':couleur(acO[0], acO[1], acO[2], .09),
    sheet:couleur(.968, cC, hC, .95), 'sheet-solid':base, scrim:couleur(.24, cF, hF, .3),
    't-brick':tuile(v(0), .52), 't-slate':tuile(v(1), .5), 't-olive':tuile(v(2), .44), 't-plum':tuile(v(0), .38),
    't-teal':tuile(v(3), .55), 't-ochre':tuile(v(1), .4), 't-char':couleur(.3, cF, hF), 't-rose':tuile(v(2), .58),
    glyph:t.glyphe || '#ffffff', 'sport-accent':tuile(v(1), .62)
  };
  const sombre = {
    base:baseS, 'blob-1':tache(w(0), .44, .82), 'blob-2':tache(w(1), .38, .6), 'blob-3':tache(w(vifsS.length - 1), .66, .3), 'blob-4':tache(w(2), .5, .24),
    ink:couleur(.95, cC, hC), 'ink-soft':couleur(.78, Math.min(cC, .02), hC), 'ink-faint':couleur(.62, Math.min(cC, .02), hC),
    glass:couleur(.95, cC, hC, .07), 'glass-tint':tache(w(0), .6, .05),
    'rim-1':couleur(.95, cC, hC, .5), 'rim-2':couleur(.95, cC, hC, .04), 'rim-3':tache(w(0), .72, .3), spec:couleur(.95, cC, hC, .14),
    shadow:'0 14px 34px -14px rgba(0,0,0,.75)',
    head:couleur(.17, cF, hF, .72), panel:baseS, card:couleur(.95, cC, hC, .06), line:couleur(.95, cC, hC, .1),
    accent:accSombre, 'on-accent':baseS, 'accent-soft':couleur(asO[0], asO[1], asO[2], .14),
    sheet:couleur(.17, cF, hF, .95), 'sheet-solid':baseS, scrim:'rgba(0,0,0,.45)'
  };
  avance(AV, clair, sombre);
  return {clair:{...clair, ...(t.clair || {})}, sombre:{...sombre, ...(t.sombre || {})}};
}
/* Réglages avancés du thème perso (v48) : {fond, texte, accent, neon, taches} — couleurs imposées telles quelles.
   fond / texte : mode clair (le sombre reste calculé) ; accent : boutons et liens, dans les deux modes ;
   neon : l'accent garde sa couleur vive (sinon il est assombri en clair pour rester lisible), texte des boutons foncé s'il est clair. */
function avance(AV, clair, sombre){
  const hex = h => HEX.test(h || '') ? (h.startsWith('#') ? h : '#' + h) : null;
  const fond = hex(AV.fond), texte = hex(AV.texte), acc = hex(AV.accent);
  if (fond){ const o = oklch(fond);
    Object.assign(clair, {base:fond, panel:fond, 'sheet-solid':fond, head:couleur(o[0], o[1], o[2], .76), sheet:couleur(o[0], o[1], o[2], .95)});
    if (o[0] < .93) Object.assign(clair, {card:'rgba(255,255,255,.5)', glass:'rgba(255,255,255,.34)'}); }
  if (texte){ const o = oklch(texte), f = oklch(fond || clair.base), mi = k => couleur(o[0] + (f[0] - o[0]) * k, o[1] * (1 - k * .6), o[2]);
    Object.assign(clair, {ink:texte, 'ink-soft':mi(.42), 'ink-faint':mi(.6), line:couleur(o[0], o[1], o[2], .12), scrim:couleur(o[0], o[1], o[2], .3), shadow:`0 14px 34px -16px ${couleur(o[0], o[1], o[2], .42)}`}); }
  if (acc){ const o = oklch(acc), sur = h => oklch(h)[0] > .68 ? (texte || '#10141a') : '#ffffff';
    const cl = AV.neon ? acc : couleur(Math.min(o[0], .5), Math.min(o[1], .16), o[2]), so = AV.neon ? acc : couleur(Math.max(o[0], .78), Math.min(o[1], .15), o[2]);
    Object.assign(clair, {accent:cl, 'on-accent':sur(cl), 'accent-soft':couleur(o[0], o[1], o[2], AV.neon ? .16 : .09)});
    Object.assign(sombre, {accent:so, 'on-accent':oklch(so)[0] > .68 ? sombre.base : '#ffffff', 'accent-soft':couleur(o[0], o[1], o[2], .16)}); }
}
/* thème écrit à la main (tous ceux d'avant la v42) : ses valeurs telles quelles ; sinon calculé */
const variables = t => t.clair && (t.id === 'bleu' || t.clair.base) ? {clair:t.clair, sombre:t.sombre || {}} : calculer(t);

/* ---------- CSS ---------- */
const decl = o => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(';');
function cssDe(t){
  const sel = t.id === 'bleu' ? [':root:not([data-palette])', ':root[data-palette="bleu"]'] : [`:root[data-palette="${t.id}"]`];
  const {clair, sombre} = variables(t);
  let N = ''; try{ const n = s => sel.map(x => x + '[data-fond="net"]' + s).join(','), c = netDe(t, clair, false), d = netDe(t, sombre, true);   // v224 : style « Net »
    N = `${n('')}{${decl(c)}}\n@media (prefers-color-scheme: dark){${n(':not([data-theme="light"])')}{${decl(d)}}}\n${n('[data-theme="dark"]')}{${decl(d)}}\n`; }catch{}
  return `${sel.join(',')}{${decl(clair)}}\n`
    + `@media (prefers-color-scheme: dark){${sel.map(s => s + ':not([data-theme="light"])').join(',')}{${decl(sombre)}}}\n`
    + `${sel.map(s => s + '[data-theme="dark"]').join(',')}{${decl(sombre)}}\n` + N;
}
/* v224 : style « Net » (celui de la page Trading) : fond uni, cartes opaques à filet, en-tête en couleur. Tiré de la même palette, contrastes compris (Themes.trading) */
function netDe(t, v, nuit){
  const D = nuit ? {base:'#08121f', ink:'#e7ecef', 'ink-soft':'#a7b6c4', accent:'#a3cef1', 'on-accent':'#08121f'} : {base:'#e7ecef', ink:'#10233a', 'ink-soft':'#56636f', accent:'#274c77', 'on-accent':'#e7ecef'};
  const T = window.Themes.trading({...D, ...v}), rien = 'transparent';
  return {'blob-1':rien, 'blob-2':rien, 'blob-3':rien, 'blob-4':rien, glass:T['tr-surf'], 'glass-tint':T['tr-surf'], 'rim-1':T['tr-line'], 'rim-2':T['tr-line'], 'rim-3':T['tr-line'], spec:rien, shadow:'none', card:T['tr-surf'], panel:v.base || D.base, sheet:T['tr-surf'], 'sheet-solid':T['tr-surf'],
    line:T['tr-line'], 'ink-soft':T['tr-soft'], 'ink-faint':T['tr-soft'], accent:T['tr-acc'], 'on-accent':T['tr-on'], head:T['tr-hero'], ...Object.fromEntries(['tr-hero', 'tr-hi', 'tr-hs'].map(k => [k, T[k]]))};
}
const NET = `:root[data-fond="net"] body::after{background-image:none!important}
:root[data-fond="net"] .glass:not(#sheet){-webkit-backdrop-filter:none;backdrop-filter:none}
:root[data-fond="net"] body>header{--ink:var(--tr-hi);--ink-soft:var(--tr-hs);--ink-faint:var(--tr-hs);--accent:var(--tr-hi);--on-accent:var(--tr-hero);--line:rgba(255,255,255,.2);--card:rgba(255,255,255,.1);--glass:rgba(255,255,255,.12);--glass-tint:rgba(255,255,255,.12);--base:var(--tr-hero);--accent-soft:rgba(255,255,255,.14);--rim-1:transparent;--rim-2:transparent;--rim-3:transparent;background:var(--tr-hero);color:var(--tr-hi);-webkit-backdrop-filter:none;backdrop-filter:none}
:root[data-fond="net"] body:has(>header)::before{background:var(--tr-hero)!important}
:root[data-fond="net"] .w-clock{--ink:var(--tr-hi);--ink-soft:var(--tr-hs);--ink-faint:var(--tr-hs);--accent:var(--tr-hi);--glass:var(--tr-hero);--glass-tint:var(--tr-hero);--rim-1:transparent;--rim-2:transparent;--rim-3:transparent;color:var(--tr-hi)}
`;
const styleIci = () => { if (dansJeu() || /(?:^|\/)trading(?:\.html)?\/?$/.test(location.pathname)) return 'verre'; return LS.lire('fond') === 'net' ? 'net' : 'verre'; };
function poserStyle(){ const d = document.documentElement; if (styleIci() === 'net') d.dataset.fond = 'net'; else delete d.dataset.fond;
  const m = document.querySelector('meta[name="theme-color"]'); if (m && !dansJeu() && !/trading/.test(location.pathname)){ if (m.dataset.o == null) m.dataset.o = m.content; const h = styleIci() === 'net' && getComputedStyle(d).getPropertyValue('--tr-hero').trim(); m.content = h || m.dataset.o; } }
/* fond : calque fixe derrière la page (4 taches de couleur + grain très léger contre les bandes) */
const GRAIN = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)' opacity='.32'/%3E%3C/svg%3E\")";
const taches = esp => `radial-gradient(${esp}62% 44% at 6% 4%, var(--blob-1), transparent 72%),`
  + `radial-gradient(${esp}56% 40% at 100% 28%, var(--blob-2), transparent 72%),`
  + `radial-gradient(${esp}60% 40% at 0% 68%, var(--blob-4, transparent), transparent 72%),`
  + `radial-gradient(${esp}78% 48% at 86% 102%, var(--blob-3), transparent 72%)`;
const FOND = `.app-logo{display:inline-block;width:.9em;height:.9em;border-radius:22%;overflow:hidden;line-height:0;vertical-align:-.08em;margin-right:.28em;box-shadow:0 2px 6px rgba(0,0,0,.18)}.app-logo svg{display:block;width:100%;height:100%}\n`
  + `body::after{content:"";position:fixed;left:0;right:0;top:-12vh;bottom:-12vh;z-index:-1;pointer-events:none;background-image:${GRAIN},${taches('')};background-size:160px 160px,auto,auto,auto,auto}\n`
  + `@supports (background-image:radial-gradient(in oklab, red, blue)){body::after{background-image:${GRAIN},${taches('in oklab ')}}}\n`;

/* ---------- thème perso ---------- */
/* v222 : plusieurs palettes perso. « theme:perso » garde sa forme d'avant pour la première ({nom, c, av}, id « perso ») ; les autres sont dans plus:[{id:'p-…', nom, c, av}] */
const lirePerso = () => { try{ const p = JSON.parse(LS.lire('theme:perso')); return p && typeof p === 'object' ? p : {}; }catch{ return {}; } };
const unPerso = (p, id) => p && Array.isArray(p.c) && p.c.length >= 2 ? {id, nom:String(p.nom || 'Ma palette').slice(0, 30), d:'Ma palette', g:'perso', c:p.c.filter(h => HEX.test(h)).slice(0, 5), perso:true, ...(p.av ? {av:p.av} : {})} : null;
function persos(){ const p = lirePerso(), vus = new Set(['perso']);
  return [unPerso(p, 'perso'), ...(Array.isArray(p.plus) ? p.plus : []).map(x => /^p-[a-z0-9]{1,20}$/.test(x && x.id) && !vus.has(x.id) && vus.add(x.id) ? unPerso(x, x.id) : null)].filter(x => x && x.c.length >= 2); }
const perso = () => persos().find(p => p.id === 'perso') || null;
/* couleurs lues dans un texte : adresse coolors.co (…/ff6b6b-ffa36c-…), codes #rrggbb séparés par des espaces, virgules… */
function lireCouleurs(txt){
  const s = String(txt || ''), m = s.match(/coolors\.co\/(?:[a-z-]+\/)*([0-9a-f]{6}(?:-[0-9a-f]{6})+)/i);          // v222 : toutes les adresses de coolors.co (palette/, visualizer/, gradient-palette/…)
  const l = [...new Set((m ? m[1].split('-') : (s.match(/#?\b[0-9a-f]{6}\b/gi) || [])).map(h => '#' + h.replace('#', '').toLowerCase()))];
  if (l.length <= 5) return l;
  const o = l.map(h => [h, oklch(h)[0]]).sort((a, b) => a[1] - b[1]), pris = new Set([0, 1, 2, 3, 4].map(i => o[Math.round(i * (o.length - 1) / 4)][0]));   // plus de 5 couleurs : 5 réparties de la plus foncée à la plus claire
  return l.filter(h => pris.has(h));
}

let apercu = null;
function ecrireCSS(){
  const l = [...THEMES, ...persos(), ...(apercu ? [apercu] : [])];
  let el = document.getElementById('themes-css');
  if (!el){ el = document.createElement('style'); el.id = 'themes-css'; (document.head || document.documentElement).appendChild(el); }
  el.textContent = FOND + NET + l.map(t => { try{ return cssDe(t); }catch{ return ''; } }).join('');
}

/* ---------- choix de l'appareil ---------- */
const DEF = () => CFGv('apparence.palette', 'bleu');
/* v169 : QM27 est une appli à part (qm27.html) : thème Grimoire imposé, clair ou sombre selon son propre réglage (« qm27:mode »),
   ses propres icônes (manifest-qm27.json) ; le choix de thème de KiosK ne s'y applique plus */
const JEU = () => (location.pathname.match(/(?:^|\/)(qm27|dm27)(?:\.html)?\/?$/) || [])[1] || null;   // v202 : aussi …/qm27 sans « .html » (GitHub Pages sert la page sous les deux adresses)   // v184 : DM27 (District Manager 27), appli à part au même thème
const dansJeu = () => !!JEU();
const JEU_THEME = 'grimoire', MODES = ['clair', 'sombre'];
const modeJeu = () => { const m = LS.lire((JEU() || 'qm27') + ':mode'); return MODES.includes(m) ? m : 'auto'; };
function poserMode(){ const d = document.documentElement, m = dansJeu() ? modeJeu() : (LS.lire('mode') || CFGv('apparence.mode', ''));
  if (m === 'clair') d.dataset.theme = 'light'; else if (m === 'sombre') d.dataset.theme = 'dark'; else if (dansJeu()) delete d.dataset.theme; }
const existe = id => id === 'bleu' || persos().some(t => t.id === id) || THEMES.some(t => t.id === id);
function poser(id){ poserStyle(); const d = document.documentElement; if (id && id !== 'bleu' && (existe(id) || id === 'apercu')) d.dataset.palette = id; else delete d.dataset.palette; }
const actuel = () => { if (dansJeu()){ const j = LS.lire(JEU() + ':palette'); return j && existe(j) ? j : JEU_THEME; } const p = LS.lire('palette') || DEF(); return existe(p) ? p : 'bleu'; };

function liste(){
  const choisis = CFGv('apparence.palettes', null), connus = CFGv('apparence.palettes_connues', null) || CONNUS_V41;
  const l = choisis ? THEMES.filter(t => choisis.includes(t.id) || !connus.includes(t.id)) : THEMES.slice();
  return [...l, ...persos()];
}


/* ---------- logos de l'appli (v43) : 7 dessins, aux couleurs du thème ----------
   Dans l'appli (onglet du navigateur, titres d'État et de Réglages) : dessinés en direct. Icône de l'écran d'accueil : figée par
   l'iPhone (ou Android, PC) au moment de l'ajout ; elle vient de icones/<logo>-<thème>-180.png (+ manifest-<logo>-<thème>.json pour
   192 et 512 px), images faites à l'avance par outils/dev/icones.py — à relancer après l'ajout d'un thème. Thème perso : image
   dessinée sur l'appareil (si le navigateur l'accepte). Choix gardé sur l'appareil (« logo »). */
const LOGO_DEF = 'origine';
const BLEU_BASE = {clair:{base:'#e7ecef', accent:'#274c77', 't-slate':'#6096ba', 't-ochre':'#8b8c89'}, sombre:{base:'#08121f', accent:'#a3cef1'}};
const enHex = v => { const t = String(v || '').trim(), m = t.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (m) return '#' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join(''); return HEX.test(t) ? (t.startsWith('#') ? t : '#' + t) : null; };
const auMoins = (hex, L) => { const o = oklch(hex); return o[0] >= L ? hex : couleur(L, o[1], o[2]); };
const proches = (x, y) => { const a = oklch(x), b = oklch(y), r = Math.PI / 180;
  return Math.hypot(a[0] - b[0], a[1] * Math.cos(a[2] * r) - b[1] * Math.cos(b[2] * r), a[1] * Math.sin(a[2] * r) - b[1] * Math.sin(b[2] * r)) < .09; };
function themeDe(id){ return (id === 'apercu' ? apercu : THEMES.find(t => t.id === id) || persos().find(t => t.id === id)) || THEMES[0]; }
function logoCouleurs(t){
  t = t || THEMES[0];
  const V = variables(t), c = {...(t.id === 'bleu' ? BLEU_BASE.clair : {}), ...V.clair}, s = {...(t.id === 'bleu' ? BLEU_BASE.sombre : {}), ...V.sombre};
  const encre = enHex(c.accent) || '#274c77', oA = oklch(encre);
  const f1 = couleur(Math.min(Math.max(oA[0] + .08, .42), .55), oA[1], oA[2]);
  const oB = oklch(enHex(s.base) || '#08121f'), f2 = couleur(Math.max(oB[0], .2), oB[1], oB[2]);
  const clair = enHex(c.base) || '#e7ecef', sa = enHex(s.accent);
  const vif = sa && oklch(sa)[1] > .1 ? sa : '#ff9f43';
  let b = auMoins(enHex(c['t-slate']) || encre, .6); { const o = oklch(b); if (o[0] > .78) b = couleur(.62, o[1], o[2]); }   // tuile moyenne, distincte des claires
  let a = auMoins(enHex(c['blob-1']) || '#a3cef1', .74); if (proches(a, vif) || proches(a, b)) a = auMoins(b, .84);
  const gris = auMoins(enHex(c['t-ochre']) || '#8b8c89', .55);
  const oC = oklch(clair), oV = oklch(vif);
  return {f1, f2, encre, a, b, clair, vif, gris, fondClair:couleur(Math.max(oC[0] - .1, .82), oC[1] < .008 ? oC[1] : Math.max(oC[1], .02), oC[2]), soleil:couleur(Math.min(oV[0] + .12, .92), oV[1], oV[2] + 12)};
}
let nLogo = 0;
const deg = (u, x1, y1, x2, y2, a, b) => `<linearGradient id="${u}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const ray = (u, cx, cy, r, c, o) => `<radialGradient id="${u}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const LOGOS = [
  {id:'origine', nom:"D'origine", svg:(P, u) => `<defs>${deg(u + 'f', 0, 0, 0, 1, P.encre, P.f2)}</defs><rect width="512" height="512" fill="url(#${u}f)"/>`
    + `<rect x="105" y="105" width="131" height="131" rx="40" fill="${P.a}"/><rect x="276" y="105" width="131" height="131" rx="40" fill="${P.b}"/>`
    + `<rect x="105" y="276" width="131" height="131" rx="40" fill="${P.clair}"/><rect x="276" y="276" width="131" height="131" rx="40" fill="${P.gris}"/>`},
  {id:'grille', nom:'Grille', svg:(P, u) => `<defs>${deg(u + 'f', 0, 0, 0, 1, P.f1, P.f2)}</defs><rect width="512" height="512" fill="url(#${u}f)"/>`
    + `<rect x="112" y="112" width="128" height="128" rx="34" fill="${P.a}"/><rect x="272" y="112" width="128" height="128" rx="34" fill="${P.b}"/>`
    + `<rect x="112" y="272" width="128" height="128" rx="34" fill="${P.clair}"/><rect x="272" y="272" width="128" height="128" rx="34" fill="${P.vif}"/>`
    + `<circle cx="336" cy="336" r="22" fill="#fff"/><circle cx="336" cy="336" r="40" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="8"/>`},
  {id:'monogramme', nom:'Monogramme', svg:(P, u) => `<defs>${deg(u + 'f', 0, 0, 1, 1, P.f1, P.f2)}${ray(u + 'h', .25, .15, .7, P.a, .35)}</defs><rect width="512" height="512" fill="url(#${u}f)"/><rect width="512" height="512" fill="url(#${u}h)"/>`
    + `<polyline points="140,356 140,156 256,292 372,156 372,356" fill="none" stroke="#fff" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<rect x="176" y="404" width="160" height="24" rx="12" fill="${P.vif}"/>`},
  {id:'ecran', nom:'Écran', svg:(P, u) => `<defs>${deg(u + 'f', 0, 0, 0, 1, P.clair, P.fondClair)}</defs><rect width="512" height="512" fill="url(#${u}f)"/>`
    + `<rect x="136" y="76" width="240" height="360" rx="52" fill="#fff" stroke="${P.encre}" stroke-width="16"/>`
    + `<rect x="172" y="116" width="168" height="92" rx="22" fill="${P.encre}"/><rect x="194" y="140" width="72" height="14" rx="7" fill="${P.a}"/><rect x="194" y="166" width="112" height="14" rx="7" fill="#fff" fill-opacity=".5"/>`
    + `<rect x="172" y="232" width="72" height="72" rx="20" fill="${P.a}"/><rect x="268" y="232" width="72" height="72" rx="20" fill="${P.b}"/>`
    + `<rect x="172" y="328" width="72" height="72" rx="20" fill="${P.fondClair}"/><rect x="268" y="328" width="72" height="72" rx="20" fill="${P.vif}"/>`},
  {id:'horizon', nom:'Horizon', svg:(P, u) => `<defs>${deg(u + 'f', 0, 0, 0, 1, P.f2, P.f1)}${deg(u + 's', 0, 0, 0, 1, P.soleil, P.vif)}${ray(u + 'l', .5, .57, .45, P.vif, .35)}</defs>`
    + `<rect width="512" height="512" fill="url(#${u}f)"/><rect width="512" height="512" fill="url(#${u}l)"/><path d="M140,290 A116,116 0 0 1 372,290 Z" fill="url(#${u}s)"/>`
    + `<rect x="108" y="322" width="296" height="28" rx="14" fill="${P.a}" fill-opacity=".95"/><rect x="152" y="372" width="208" height="28" rx="14" fill="${P.a}" fill-opacity=".7"/><rect x="200" y="422" width="112" height="28" rx="14" fill="${P.a}" fill-opacity=".45"/>`},
  {id:'cadran', nom:'Cadran', svg:(P, u) => `<defs><radialGradient id="${u}f" cx=".3" cy=".2" r=".9"><stop offset="0" stop-color="${P.f1}"/><stop offset="1" stop-color="${P.f2}"/></radialGradient></defs><rect width="512" height="512" fill="url(#${u}f)"/>`
    + [P.vif, P.b, P.clair, P.a].map((c, i) => `<circle cx="256" cy="256" r="123" fill="none" stroke="${c}" stroke-width="90" stroke-dasharray="177.2 595.6" transform="rotate(${-86.27 + 90 * i} 256 256)"/>`).join('')
    + `<circle cx="256" cy="256" r="26" fill="#fff"/>`},
  {id:'point', nom:'Point live', svg:(P, u) => `<defs>${deg(u + 'f', 0, 0, 0, 1, P.f1, P.f2)}${ray(u + 'h', .73, .73, .35, P.vif, .4)}</defs><rect width="512" height="512" fill="url(#${u}f)"/><rect width="512" height="512" fill="url(#${u}h)"/>`
    + [[136, 136, P.a, 1], [256, 136, P.clair, .85], [376, 136, P.clair, .85], [136, 256, P.clair, .85], [256, 256, P.b, 1], [376, 256, P.clair, .85], [136, 376, P.clair, .85], [256, 376, P.clair, .85]]
      .map(([x, y, c, o]) => `<circle cx="${x}" cy="${y}" r="32" fill="${c}" fill-opacity="${o}"/>`).join('')
    + `<circle cx="376" cy="376" r="56" fill="none" stroke="${P.vif}" stroke-opacity=".5" stroke-width="10"/><circle cx="376" cy="376" r="34" fill="${P.vif}"/>`},
];
/* dessin SVG (carré, 512 × 512) d'un logo aux couleurs d'un thème (objet ou identifiant ; défaut : le thème affiché) */
function logoSVG(id, theme){
  const L = LOGOS.find(x => x.id === id) || LOGOS[0], t = typeof theme === 'object' && theme ? theme : themeDe(theme || actuel());
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%" aria-hidden="true">${L.svg(logoCouleurs(t), 'lg' + (++nLogo))}</svg>`;
}
const logoActuel = () => { const l = LS.lire('logo'); return LOGOS.some(x => x.id === l) ? l : LOGO_DEF; };
function lien(rel, href, type){
  let el = document.querySelector(`link[rel="${rel}"]`);
  if (!el){ el = document.createElement('link'); el.rel = rel; (document.head || document.documentElement).appendChild(el); }
  if (type) el.type = type; if (el.getAttribute('href') !== href) el.setAttribute('href', href);
}
/* image PNG dessinée sur l'appareil (thème perso) ; null si le navigateur refuse */
function dessinerPNG(svg, px){
  return new Promise(res => { try{
    const img = new Image(); img.onload = () => { try{ const c = document.createElement('canvas'); c.width = c.height = px; c.getContext('2d').drawImage(img, 0, 0, px, px); res(c.toDataURL('image/png')); }catch{ res(null); } };
    img.onerror = () => res(null); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('width="100%" height="100%"', `width="${px}" height="${px}"`));
  }catch{ res(null); } });
}
function poserIcones(){
  if (/(?:^|\/)trading(?:\.html)?\/?$/.test(location.pathname)) return;   // v223 : l'appli Trading garde son icône
  if (dansJeu()) return;   // v169 : QM27 garde ses icônes et son manifeste (qm27.html) ; v184 : DM27 aussi (dm27.html)
  try{
    const l = logoActuel(), pal = document.documentElement.dataset.palette || 'bleu', svg = logoSVG(l, pal);
    lien('icon', 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), 'image/svg+xml');
    if (l === LOGO_DEF && pal === 'bleu'){ lien('apple-touch-icon', 'apple-touch-icon.png'); lien('manifest', 'manifest.json'); }
    else if (pal === 'apercu' || (themeDe(pal) || {}).perso || (themeDe(pal) || {}).img === 0){   // v222 : palettes perso et nouvelles palettes, dessinées ici
       lien('manifest', `icones/manifest-${l}-bleu.json`); dessinerPNG(svg, 180).then(u => lien('apple-touch-icon', u || `icones/${l}-bleu-180.png`)); }
    else { lien('apple-touch-icon', `icones/${l}-${pal}-180.png`); lien('manifest', `icones/manifest-${l}-${pal}.json`); }
    document.querySelectorAll('[data-logo-app]').forEach(el => { el.innerHTML = logoSVG(l, pal); });
  }catch(e){}
}

/* ---------- v126 : police des titres ----------
   Réglage de KiosK « police » (État › Thème) et réglage propre au jeu « qm27:police » (QM27 › Règles et réglages ; « kiosk » = suivre KiosK).
   Seulement les titres (h1, h2, .grand, hors en-têtes de page à hauteur fixe) et les étiquettes des pièces illustrées de QM27 (.sc-plaque, v132) : textes, chiffres et tableaux gardent Geist. Polices dans polices/ (licence LICENCE-titres.txt). */
const POLICES = [
  {id:'geist', nom:'Geist', d:'La police de KiosK', famille:''},
  {id:'cinzel', nom:'Cinzel', d:'Capitales gravées dans la pierre', famille:'"Cinzel", "Trajan Pro", serif', fichier:'Cinzel-Variable.woff2', poids:'400 900', ajust:'letter-spacing:.01em'},
  {id:'almendra', nom:'Almendra', d:'Calligraphie médiévale', famille:'"Almendra", "Palatino", serif', fichier:'Almendra-Bold.woff2', poids:'700'},
  {id:'fell', nom:'IM Fell English', d:'Vieux livre imprimé', famille:'"IM Fell English", "Iowan Old Style", serif', fichier:'IMFellEnglish-Regular.woff2', poids:'400', ajust:'font-weight:400!important'},
  /* v222 : polices libres (LICENCE-apparence.txt). g : genre ; corps:1 si elle convient aussi au texte ; taille : ajustement pour garder la hauteur de Geist */
  {id:'inter', nom:"Inter", d:"Nette, faite pour les écrans", famille:'"K Inter", system-ui, sans-serif', fichier:'Inter-Variable.woff2', poids:'100 900', g:'sans', corps:1, taille:97},
  {id:'dm-sans', nom:"DM Sans", d:"Ronde et calme", famille:'"K DM Sans", system-ui, sans-serif', fichier:'DmSans-Variable.woff2', poids:'100 1000', g:'sans', corps:1, taille:105},
  {id:'manrope', nom:"Manrope", d:"Moderne, chiffres clairs", famille:'"K Manrope", system-ui, sans-serif', fichier:'Manrope-Variable.woff2', poids:'200 800', g:'sans', corps:1, taille:98},
  {id:'figtree', nom:"Figtree", d:"Simple et amicale", famille:'"K Figtree", system-ui, sans-serif', fichier:'Figtree-Variable.woff2', poids:'300 900', g:'sans', corps:1, taille:106},
  {id:'outfit', nom:"Outfit", d:"Géométrique, très ronde", famille:'"K Outfit", system-ui, sans-serif', fichier:'Outfit-Variable.woff2', poids:'100 900', g:'sans', corps:1, taille:114},
  {id:'plus-jakarta-sans', nom:"Plus Jakarta Sans", d:"Élégante, un peu large", famille:'"K Plus Jakarta Sans", system-ui, sans-serif', fichier:'PlusJakartaSans-Variable.woff2', poids:'200 800', g:'sans', corps:1, taille:99},
  {id:'space-grotesk', nom:"Space Grotesk", d:"Technique, lettres marquées", famille:'"K Space Grotesk", system-ui, sans-serif', fichier:'SpaceGrotesk-Variable.woff2', poids:'300 700', g:'carac', corps:1, taille:109},
  {id:'nunito', nom:"Nunito", d:"Bouts arrondis, douce", famille:'"K Nunito", system-ui, sans-serif', fichier:'Nunito-Variable.woff2', poids:'200 1000', g:'sans', corps:1, taille:110},
  {id:'atkinson-hyperlegible-next', nom:"Atkinson Hyperlegible", d:"Pensée pour les malvoyants", famille:'"K Atkinson Hyperlegible", system-ui, sans-serif', fichier:'AtkinsonHyperlegibleNext-Variable.woff2', poids:'200 800', g:'sans', corps:1, taille:107},
  {id:'bricolage-grotesque', nom:"Bricolage Grotesque", d:"Affiche française, du relief", famille:'"K Bricolage Grotesque", system-ui, sans-serif', fichier:'BricolageGrotesque-Variable.woff2', poids:'200 800', g:'carac', corps:1, taille:100},
  {id:'syne', nom:"Syne", d:"Large et décalée", famille:'"K Syne", system-ui, sans-serif', fichier:'Syne-Variable.woff2', poids:'400 800', g:'carac', corps:0, taille:106},
  {id:'unbounded', nom:"Unbounded", d:"Très large, futuriste", famille:'"K Unbounded", system-ui, sans-serif', fichier:'Unbounded-Variable.woff2', poids:'200 900', g:'carac', corps:0, taille:94},
  {id:'fraunces', nom:"Fraunces", d:"Rétro et généreuse", famille:'"K Fraunces", Georgia, serif', fichier:'Fraunces-Variable.woff2', poids:'100 900', g:'serif', corps:1, taille:110},
  {id:'newsreader', nom:"Newsreader", d:"Journal en ligne", famille:'"K Newsreader", Georgia, serif', fichier:'Newsreader-Variable.woff2', poids:'200 800', g:'serif', corps:1, taille:114},
  {id:'lora', nom:"Lora", d:"Livre, courbes douces", famille:'"K Lora", Georgia, serif', fichier:'Lora-Variable.woff2', poids:'400 700', g:'serif', corps:1, taille:106},
  {id:'playfair-display', nom:"Playfair Display", d:"Magazine, forts contrastes", famille:'"K Playfair Display", Georgia, serif', fichier:'PlayfairDisplay-Variable.woff2', poids:'400 900', g:'serif', corps:0, taille:103},
  {id:'source-serif-4', nom:"Source Serif", d:"Lecture longue", famille:'"K Source Serif", Georgia, serif', fichier:'SourceSerif4-Variable.woff2', poids:'200 900', g:'serif', corps:1, taille:112},
  {id:'archivo-narrow', nom:"Archivo Narrow", d:"Étroite, tient plus de texte", famille:'"K Archivo Narrow", system-ui, sans-serif', fichier:'ArchivoNarrow-Variable.woff2', poids:'400 700', g:'carac', corps:1, taille:101},
  {id:'systeme', nom:"Police de l'appareil", d:'San Francisco sur iPhone', famille:'-apple-system, "SF Pro Text", system-ui, sans-serif', g:'sans', corps:1},
];
const NOMS_POL = {cinzel:'Cinzel', almendra:'Almendra', fell:'IM Fell English'};
const JEUX_POL = ['geist', 'cinzel', 'almendra', 'fell'];                                       // choix proposés dans QM27 et DM27
const nomFace = P => NOMS_POL[P.id] || 'K ' + P.nom;
const face = P => P && P.fichier ? `@font-face{font-family:"${nomFace(P)}";src:url(polices/${P.fichier}) format("woff2");font-weight:${P.poids};font-style:normal;font-display:swap${P.taille ? `;size-adjust:${P.taille}%` : ''}}\n` : '';
const polDe = id => POLICES.find(x => x.id === id);
/* v222 : trois rôles. titres : « police » (réglage d'avant) ; sous-titres : « police:sous » (sinon comme les titres) ; texte : « police:corps » (sinon Geist) */
const roles = () => ({titres:policeKiosk(), sous:polDe(LS.lire('police:sous')) ? LS.lire('police:sous') : 'idem', corps:(polDe(LS.lire('police:corps')) || {}).corps ? LS.lire('police:corps') : 'geist'});
const CLES_POL = {titres:['police', 'geist'], sous:['police:sous', 'idem'], corps:['police:corps', 'geist']};
let rolesVus = null;                                                                             // aperçu sans rien garder
function poserRoles(){
  const d = document.documentElement, r = rolesVus || roles(), T = polDe(r.titres) || POLICES[0], S = r.sous === 'idem' ? T : polDe(r.sous) || T, C = polDe(r.corps) || POLICES[0];
  let st = document.getElementById('police-titres'); if (!st){ st = document.createElement('style'); st.id = 'police-titres'; (document.head || d).appendChild(st); }
  delete d.dataset.police; const g = '"Geist", -apple-system, "SF Pro Text", system-ui, sans-serif', f = P => P.famille || g, base = C.id === 'geist';
  st.textContent = [...new Set([T, S, C])].map(face).join('')
    + (base ? '' : `:root:root{--f-ui:${C.famille}}\n`)
    + (T.id === C.id ? '' : `:root :is(h1,.grand){font-family:${f(T)};${T.ajust || ''}}\n`)
    + (S.id === C.id ? '' : `:root :is(h2,h3,h4,.k,.w-label){font-family:${f(S)};${S.ajust || ''}}\n`);
}
const policeKiosk = () => { const p = LS.lire('police'); return POLICES.some(x => x.id === p) ? p : 'geist'; };
const policeJeu = () => { const p = LS.lire((JEU() || 'qm27') + ':police'); return POLICES.some(x => x.id === p) ? p : 'kiosk'; };
const corpsJeu = () => { const p = LS.lire((JEU() || 'qm27') + ':police:corps'); return (polDe(p) || {}).corps ? p : 'geist'; };   // v224 : police du texte dans le jeu
const policeIci = () => { const j = dansJeu() ? policeJeu() : 'kiosk'; return j === 'kiosk' ? policeKiosk() : j; };
function poserPolice(id){
  try{
    if (!dansJeu() && !id) return poserRoles();                                                 // v222 : KiosK, trois rôles ; les jeux gardent une police de titres
    const d = document.documentElement, P = POLICES.find(x => x.id === (id || policeIci())) || POLICES[0];
    let st = document.getElementById('police-titres'); if (!st){ st = document.createElement('style'); st.id = 'police-titres'; (document.head || d).appendChild(st); }
    const C = polDe(corpsJeu()) || POLICES[0], texte = dansJeu() && C.id !== 'geist' ? face(C) + `:root:root{--f-ui:${C.famille}}\n` : '';
    if (!P.famille){ delete d.dataset.police; st.textContent = texte; return; }
    d.dataset.police = P.id;
    st.textContent = texte + face(P)
      + `:root[data-police="${P.id}"] :is(h1,h2,.grand):not(header *),:root[data-police="${P.id}"] :is(.sc-plaque,.sc-ecrit){font-family:${P.famille};${P.ajust || ''}}`;   // pas les titres d'en-tête (hauteur fixe) ; v132 : les étiquettes des pièces illustrées aussi ; v149 : et les écritures des scènes (.sc-ecrit)
  }catch(e){}
}

const coulTrading = () => { try{ const o = JSON.parse(LS.lire('trading:couleurs')) || {}; return Object.fromEntries(['verse', 'gain', 'perte'].filter(k => HEX.test(o[k] || '')).map(k => [k, o[k]])); }catch{ return {}; } };
window.Themes = {
  polices:POLICES.filter(p => JEUX_POL.includes(p.id)).map(({id, nom, d, famille}) => ({id, nom, d, famille})), policeKiosk, policeJeu,
  /* v222 : les polices par rôle (apparence.html) */
  toutesPolices:POLICES.map(({id, nom, d, famille, g, corps}) => ({id, nom, d, famille, g:g || (id === 'geist' ? 'sans' : 'carac'), corps:id === 'geist' ? 1 : corps || 0})), roles,
  choisirRole(role, id){ const [k, def] = CLES_POL[role]; LS.ecrire(k, id === def || !(id === 'idem' || polDe(id)) ? null : id); rolesVus = null; poserPolice(); },
  apercuRoles(r){ rolesVus = r ? {...roles(), ...r} : null; poserPolice(); },
  /* v224 : style des pages de KiosK (« verre » : dégradés et transparences ; « net » : aplats, comme Trading) */
  style:() => LS.lire('fond') === 'net' ? 'net' : 'verre', choisirStyle(s){ LS.ecrire('fond', s === 'net' ? 'net' : null); poserStyle(); },
  /* v224 : palette et police du texte propres au jeu (« grimoire » ou « geist » : réglage d'origine) */
  choisirPaletteJeu(id){ LS.ecrire((JEU() || 'qm27') + ':palette', id === JEU_THEME || !existe(id) ? null : id); poser(actuel()); }, corpsJeu,
  choisirCorpsJeu(id){ LS.ecrire((JEU() || 'qm27') + ':police:corps', id !== 'geist' && (polDe(id) || {}).corps ? id : null); poserPolice(); },
  persos, genres:['doux', 'vif', 'nature', 'sobre', 'sombre'],
  choisirPolice(id){ LS.ecrire('police', id === 'geist' || !POLICES.some(x => x.id === id) ? null : id); poserPolice(); },
  policeIci, modeJeu, choisirModeJeu(m){ LS.ecrire((JEU() || 'qm27') + ':mode', MODES.includes(m) ? m : null); poserMode(); },   // v169
  choisirPoliceJeu(id){ LS.ecrire((JEU() || 'qm27') + ':police', id === 'kiosk' || !POLICES.some(x => x.id === id) ? null : id); poserPolice(); },
  apercuPolice:id => poserPolice(id),
  /* polices chargées pour les aperçus des listes de choix */
  facesPolices(tout){ return POLICES.filter(p => tout || JEUX_POL.includes(p.id)).map(face).join(''); },
  toutes:THEMES, liste, actuel, defaut:DEF, perso, lireCouleurs,
  logos:LOGOS.map(({id, nom}) => ({id, nom})), logoSVG, logoActuel, logoCouleurs:t => logoCouleurs(typeof t === 'object' ? t : themeDe(t)),
  choisirLogo(id){ LS.ecrire('logo', id === LOGO_DEF || !LOGOS.some(x => x.id === id) ? null : id); poserIcones(); },
  variables:t => variables(t),
  /* v223 : couleurs de la page Trading, tirées de la palette affichée ({base, ink, ink-soft, accent, on-accent}) : bandeau, gain et perte toujours lisibles (contraste vérifié ici) */
  trading(v, P = coulTrading()){
    const hx = (k, d) => enHex(v[k]) || d, base = hx('base', '#e7ecef'), ink = hx('ink', '#10233a'), lum = h => { const c = hexRgb(h).map(lin); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }, ct = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const b = oklch(base), s = b[0] < .5, ac = oklch(hx('accent', '#274c77')), borne = (x, m, M) => Math.min(M, Math.max(m, x));
    const surf = s ? couleur(b[0] + .055, b[1], b[2]) : couleur(Math.max(.992, b[0]), Math.min(b[1], .012), b[2]);
    const pire = c => Math.min(ct(c, base), ct(c, surf)), pousse = (L, C, H, min, d) => { let c = couleur(L, C, H); for (let i = 0; i < 90 && pire(c) < min; i++) c = couleur(borne(L += d, 0, 1), C, H); return c; };
    const lis = (L, C, H, min) => { const c = pousse(L, C, H, min, s ? .01 : -.01); if (pire(c) >= min) return c; const o = pousse(L, C, H, min, s ? -.01 : .01); return pire(o) > pire(c) ? o : c; };   // fond perso très vif : l'autre sens, sinon le mieux possible
    const net = b[1] > .012, hero = s ? couleur(Math.min(b[0] + .14, .33), net ? borne(b[1] * 1.5, .055, .085) : Math.min(ac[1] * .35, .05), net ? b[2] : ac[2]) : couleur(Math.min(ac[0], .36), Math.min(ac[1], .11), ac[2]), h = oklch(hero), so = oklch(hx('ink-soft', ink)), acc = lis(ac[0], ac[1], ac[2], 4.6), on = hx('on-accent', '#ffffff');
    /* v225 : couleurs choisies. Les aplats (courbe, barres) les prennent telles quelles ; les chiffres gardent la teinte, éclaircie ou foncée jusqu'à être lisibles */
    const surHero = x => { const o = oklch(x); let L = Math.max(o[0], .72), c = couleur(L, Math.min(o[1], .16), o[2]); while (ct(c, hero) < 4.6 && L < .99) c = couleur(L += .01, Math.min(o[1], .16), o[2]); return c; }, lisible = x => { const o = oklch(x); return pire(x) >= 4.6 ? x : lis(o[0], o[1], o[2], 4.6); };
    const choix = {...(P.verse ? {'tr-verse':P.verse} : {}), ...(P.gain ? {'tr-hf':P.gain, 'tr-hg':surHero(P.gain), 'tr-gain':lisible(P.gain)} : {}), ...(P.perte ? {'tr-hr':P.perte, 'tr-hp':surHero(P.perte), 'tr-perte':lisible(P.perte)} : {})};
    return {'tr-hero':hero, 'tr-hi':couleur(.97, .01, h[2]), 'tr-hs':couleur(.86, .03, h[2]), 'tr-verse':couleur(h[0] + (s ? .09 : .1), h[1], h[2]), 'tr-hg':couleur(.86, .13, 162), 'tr-hf':couleur(.53, .11, 162), 'tr-hp':couleur(.8, .12, 32), 'tr-hr':couleur(.55, .15, 32),
      'tr-surf':surf, 'tr-line':s ? couleur(b[0] + .17, Math.min(b[1], .04), b[2]) : couleur(b[0] - .1, Math.min(b[1] + .006, .03), b[2]), 'tr-soft':lis(so[0], so[1], so[2], 4.6), 'tr-acc':acc, 'tr-on':ct(on, acc) >= 4.5 ? on : ct('#ffffff', acc) > ct('#0b0d10', acc) ? '#ffffff' : '#0b0d10', 'tr-gain':lis(s ? .55 : .62, .13, 160, 4.6), 'tr-perte':lis(s ? .55 : .62, .16, 32, 4.6), ...choix};
  },
  /* v225 : {verse, gain, perte} en #rrggbb ; absente = tirée de la palette */
  couleursTrading:() => coulTrading(), tropProches:(a, b) => proches(a, b),
  choisirCouleursTrading(o){ const c = {}; for (const k of ['verse', 'gain', 'perte']) if (o && HEX.test(o[k] || '')) c[k] = o[k]; LS.ecrire('trading:couleurs', Object.keys(c).length ? JSON.stringify(c) : null); },
  choisir(id){ LS.ecrire('palette', id === DEF() ? null : id); apercu = null; ecrireCSS(); poser(actuel()); poserIcones(); },
  /* aperçu sans rien garder (État › Créer mon thème) ; Themes.apercu(null) revient au thème choisi */
  apercu(c, av){ apercu = c && c.length >= 2 ? {id:'apercu', c, ...(av ? {av} : {})} : null; ecrireCSS(); poser(apercu ? 'apercu' : actuel()); poserIcones(); },
  /* id : palette à modifier ; sans id : nouvelle palette. Rend son identifiant */
  enregistrerPerso(nom, c, av, id){ const p = lirePerso(), plus = (Array.isArray(p.plus) ? p.plus : []).slice(0, 40), v = {nom:String(nom || 'Ma palette').slice(0, 30), c:c.slice(0, 5), ...(av ? {av} : {})};
    if (!id) id = perso() ? 'p-' + Date.now().toString(36) : 'perso';
    let r; if (id === 'perso') r = {...v, ...(plus.length ? {plus} : {})}; else { const i = plus.findIndex(x => x.id === id); if (i >= 0) plus[i] = {id, ...v}; else plus.push({id, ...v}); r = {...p, plus}; }
    LS.ecrire('theme:perso', JSON.stringify(r)); apercu = null; this.choisir(id); try{ window.Synchro && Synchro.prefsPlusTard && Synchro.prefsPlusTard(); }catch{} return id; },
  /* v224 : ajoute une palette perso sans l'appliquer à KiosK (QM27) ; rend son identifiant */
  ajouterPerso(nom, c){ const p = LS.lire('palette'), id = this.enregistrerPerso(nom, c); LS.ecrire('palette', p); this.rafraichir(); return id; },
  effacerPerso(id = 'perso'){ const p = lirePerso(), plus = (Array.isArray(p.plus) ? p.plus : []).filter(x => x.id !== id), r = id === 'perso' ? {} : {...p}; delete r.plus; if (plus.length) r.plus = plus;
    LS.ecrire('theme:perso', r.c || r.plus ? JSON.stringify(r) : null); if (LS.lire('palette') === id) LS.ecrire('palette', null); apercu = null; ecrireCSS(); poser(actuel()); poserIcones();
    try{ window.Synchro && Synchro.prefsPlusTard && Synchro.prefsPlusTard(); }catch{} },
  rafraichir(){ ecrireCSS(); poser(actuel()); poserIcones(); }
};

/* au chargement : thème, mode clair/sombre et mise en page PC, avant l'affichage */
try{
  ecrireCSS(); poser(actuel()); poserIcones(); poserPolice();
  document.addEventListener('DOMContentLoaded', poserStyle, {once:true}); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', poserStyle);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poserIcones, {once:true});
  const d = document.documentElement; poserMode();
  const q = matchMedia('(min-width:1024px) and (hover:hover) and (pointer:fine)');
  d.classList.toggle('desk', q.matches); q.addEventListener && q.addEventListener('change', e => d.classList.toggle('desk', e.matches));
}catch(e){}
/* thème perso arrivé par la synchro, ou changé dans un autre onglet */
window.addEventListener('synchro:prefs', () => { Themes.rafraichir(); poserPolice(); });
window.addEventListener('storage', e => { if (['theme:perso', 'palette', 'logo', 'fond', 'qm27:palette', 'dm27:palette'].includes(e.key)) Themes.rafraichir(); if (/^police/.test(e.key || '') || e.key === 'qm27:police' || e.key === 'dm27:police') poserPolice(); if (e.key === 'qm27:mode' && dansJeu()) poserMode(); });
})();
