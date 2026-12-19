// mon-ecran-version: b469af4b
/* QM27 (v94) — conférences de presse, sans affichage. Expose window.QMP. Chargé après qm27-vestiaire.js.
   Après chaque match : 1 à 3 questions (réglage), posées par des médias différents et tirées selon le contexte
   (résultat, vif d'or, joueurs du match, blessures, série, classement, objectif, mercato, vestiaire, supporters, finances,
   arbitrage, météo, prochain adversaire, sélections, contrat, rumeurs du Chicaneur…). Chaque réponse a un ton et des effets :
   moral du groupe ou d'un joueur, confiance du président, supporters, réputation, relation avec la presse (0 à 100).
   La Gazette du sorcier publie ensuite un article qui reprend les réponses. */
(function(root){
'use strict';
const D = root.QMD, EQ = D.EQ;
const Q = () => root.QM, C = () => root.QMC, H = () => root.QMH;
const borne = (x, a, b) => Math.max(a, Math.min(b, x));
const nomJ = j => Q().nomJ(j);

const MEDIAS = {
  gazette:['La Gazette du sorcier', 'Ambroise Fétu'], souaffle:['Le Souaffle', 'Hector Cognard'], radio:['Radio Balai', 'Gaspard Vivier'],
  local:['La Voix {deVille}', 'Odile Ferrand'], chicaneur:['Le Chicaneur', 'Zéphyrine Lune'], hebdo:['Sorcière Hebdo', 'Mélusine Broc'],
};
/* [libellé, titres possibles de la Gazette] */
const TONS = {
  collectif:['Collectif', ['« Tous ensemble » : {c} fait bloc', 'Le collectif de {c} fait plaisir à voir']],
  elogieux:['Élogieux', ['{m} sous le charme de {j}', '{j}, pièce maîtresse de {c}']],
  ambitieux:['Ambitieux', ['{c} vise les sommets', 'L\'ambition s\'affiche à {c}']],
  humble:['Humble', ['{m} garde les pieds sur terre', 'À {c}, on reste humble']],
  exigeant:['Exigeant', ['{m} en veut plus', '« On peut faire beaucoup mieux », prévient {m}']],
  confiant:['Confiant', ['{m} affiche sa confiance', '{c} ne doute de rien']],
  provocateur:['Provocateur', ['{m} jette de l\'huile sur le feu', 'La petite phrase de {m} qui fait parler']],
  combatif:['Combatif', ['{m} appelle au combat', '{c} ne lâchera rien']],
  protecteur:['Protecteur', ['{m} fait bouclier', '{m} protège ses joueurs']],
  critique:['Critique', ['{m} règle ses comptes', 'Le vestiaire de {c} piqué au vif']],
  calme:['Calme', ['{m} ne s\'affole pas', 'Sérénité à {c}']],
  drole:['Drôle', ['{m} fait rire la salle de presse', 'L\'humour de {m}, arme anti-crise']],
  evasif:['Évasif', ['{m} botte en touche', 'Silence radio à {c}']],
  respectueux:['Respectueux', ['{m} salue {adv}', 'Fair-play à {c}']],
  franc:['Franc', ['{m} joue cartes sur table', 'Le constat lucide de {m}']],
  polemique:['Polémique', ['{m} s\'en prend à l\'arbitre', 'Polémique après {c} – {adv}']],
  ferme:['Ferme', ['{m} remet les choses à leur place', '{m} répond du tac au tac']],   // v202 : tons des affaires
  accueillant:['Accueillant', ['{m} ouvre sa porte à {j}', '{j} attendu à {c} ?']],
  prudent:['Prudent', ['{m} reste prudent au sujet de {j}', 'Pas de rumeur, assure {m}']],
  froid:['Froid', ['{m} ferme la porte à {j}', 'Glacial, {m} ignore {j}']],
  comprehensif:['Compréhensif', ['{m} comprend {j}', 'Porte entrouverte pour {j}']],
};
/* effets : eq = moral de tout le groupe, j = moral du joueur visé, aut = les autres, conf = président, supp = supporters, rep = réputation, pr = relation presse */
const SUJETS = {
  /* ---- le résultat (toujours la première question) ---- */
  victoire:{res:1, m:'gazette', q:['Belle victoire contre {adv}. Qu\'est-ce qui a fait la différence ?', '{sc} face à {adv}. Quel est votre sentiment ?', 'Une victoire de plus. Qu\'avez-vous préféré ce soir ?'],
    cible:x => x.top, r:[
    ['collectif', 'Le collectif. Tout le monde a tiré dans le même sens.', {eq:3, pr:1}],
    ['elogieux', '{j} a été immense ce soir, il faut le dire.', {j:8, aut:-1, pr:2}],
    ['ambitieux', 'On joue le haut du tableau et on ne s\'en cache plus.', {conf:2, supp:2, eq:1, pr:1}],
    ['humble', 'Rien n\'est fait. On savoure ce soir et on se remet au travail demain.', {eq:1, conf:1}],
    ['exigeant', 'On a gagné, mais j\'ai vu trop de déchet. On peut faire beaucoup mieux.', {eq:-1, conf:1, pr:1}]]},
  large:{res:1, m:'souaffle', q:['{sc} ! Une démonstration. Vous attendiez-vous à un tel écart ?', '{adv} n\'a jamais existé ce soir. C\'est votre match référence ?'],
    r:[
    ['respectueux', 'Non, et je respecte trop {adv} pour en rajouter.', {rep:0.4, pr:2, eq:1}],
    ['confiant', 'Oui. C\'est le niveau que j\'attends chaque semaine.', {eq:2, conf:2, pr:1}],
    ['provocateur', 'On aurait pu en mettre davantage.', {supp:3, rep:-0.3, pr:1, eq:1}],
    ['collectif', 'Quand les poursuiveurs combinent comme ça, on est injouables.', {eq:3}]]},
  arrache:{res:1, m:'radio', q:['Menés une bonne partie du match, sauvés par le vif d\'or. Un hold-up ?', 'Sans le vif d\'or, vous perdiez. Cette victoire vous suffit-elle ?'],
    cible:x => x.attrapeur, r:[
    ['elogieux', 'Le vif d\'or fait partie du jeu. {j} a fait son travail, et très bien.', {j:8, eq:1, pr:1}],
    ['franc', 'On a eu de la réussite, il faut l\'admettre. Le contenu ne me plaît pas.', {eq:-1, conf:1, pr:2}],
    ['combatif', 'Les équipes qui ne lâchent rien finissent par être récompensées.', {eq:3, supp:2}],
    ['evasif', 'Je ne retiens que le résultat.', {pr:-1}]]},
  defaite:{res:-1, m:'gazette', q:['Une défaite difficile face à {adv}. Comment l\'expliquez-vous ?', '{sc}. Qu\'est-ce qui n\'a pas fonctionné ?', 'Défaite contre {adv}. Que dites-vous à vos joueurs ce soir ?'],
    r:[
    ['protecteur', 'J\'en prends la responsabilité. C\'est moi qui ai préparé ce match.', {eq:2, conf:1, pr:1}],
    ['critique', 'Certains n\'étaient pas au niveau, et ils le savent.', {eq:-4, conf:1}],
    ['polemique', 'L\'arbitrage nous a coûté cher ce soir.', {supp:2, rep:-0.5, pr:-1}],
    ['respectueux', '{adv} a été meilleur, tout simplement. Bravo à eux.', {rep:0.4, pr:2, supp:-1}],
    ['calme', 'Une défaite ne fait pas une saison. On analyse et on avance.', {eq:1}]]},
  lourde:{res:-1, m:'souaffle', q:['{sc}… Une humiliation. Que s\'est-il passé ?', 'Vos supporters ont quitté les tribunes avant la fin. Que leur dites-vous ?'],
    r:[
    ['humble', 'Je présente mes excuses aux supporters. Ils méritent mieux que ça.', {supp:3, conf:-1, pr:2}],
    ['protecteur', 'Je ne lâcherai pas mes joueurs, surtout pas ce soir.', {eq:4, supp:-1}],
    ['critique', 'Ce soir, personne n\'a mérité son maillot. Il y aura des conséquences.', {eq:-5, conf:2, supp:1}],
    ['evasif', 'Je n\'ai rien à ajouter.', {pr:-3}]]},
  vifPerdu:{res:-1, m:'radio', q:['Vous meniez, et {adv} vous prend tout sur le vif d\'or. Frustrant ?', 'Un vif d\'or et tout s\'écroule. Comment digérer ça ?'],
    cible:x => x.attrapeur, r:[
    ['calme', 'C\'est le Quidditch. On doit apprendre à fermer un match.', {eq:1, pr:1}],
    ['critique', '{j} doit faire mieux, et le sait très bien.', {j:-8, aut:1, conf:1}],
    ['drole', 'Le vif d\'or n\'a pas été juste avec nous. Je vais lui écrire.', {pr:2}],
    ['collectif', 'Les poursuiveurs ont fait un match énorme, c\'est ce que je retiens.', {eq:2, j:-2}]]},
  nul:{res:0, m:'gazette', q:['Un match nul, ce n\'est pas fréquent au Quidditch. Le résultat vous convient-il ?', '{sc} : personne n\'a su faire la différence. Votre analyse ?'],
    r:[
    ['collectif', 'On prend le point, le groupe a montré du caractère.', {eq:2}],
    ['ambitieux', 'Il fallait gagner, point final.', {conf:1, eq:-1, supp:1}],
    ['drole', 'Au moins, personne ne pourra dire qu\'on a perdu.', {pr:2}],
    ['calme', 'On fera mieux la semaine prochaine.', {eq:1}]]},

  /* ---- les joueurs du match ---- */
  vedette:{w:x => x.top && x.notes[x.top.id] >= 7.8 ? 4 : 0, m:'souaffle', cible:x => x.top,
    q:['{j} a encore brillé ce soir. Est-ce le meilleur joueur du championnat ?', '{j}, note de {nt} sur 10 : que pensez-vous de cette prestation ?'],
    r:[
    ['elogieux', 'Pour moi, oui. Je ne l\'échangerais contre personne.', {j:7, aut:-1, pr:1}],
    ['exigeant', 'Un grand match, mais {j} peut encore progresser.', {j:2, eq:1}],
    ['collectif', '{j} brille parce que les autres travaillent dans l\'ombre.', {eq:2, j:-2}],
    ['drole', 'Ne lui dites pas, ou on va me demander une augmentation.', {pr:2, j:1}]]},
  decevant:{w:x => x.flop && x.notes[x.flop.id] <= 5.2 ? 3 : 0, m:'souaffle', cible:x => x.flop,
    q:['{j} est passé à côté de son match. Sa place est-elle menacée ?', '{nt} sur 10 pour {j}. Que lui avez-vous dit ?'],
    r:[
    ['protecteur', 'J\'ai confiance. Tout le monde a le droit à un jour sans.', {j:6, eq:1}],
    ['exigeant', 'Il faudra montrer autre chose à l\'entraînement.', {j:-4, conf:1}],
    ['critique', 'La concurrence est ouverte. Personne n\'est intouchable.', {j:-6, aut:1}],
    ['evasif', 'Je ne parlerai pas d\'un joueur en particulier.', {pr:-1}]]},
  attrapeurBattu:{w:x => x.vifAdv && !x.vifPerdu && x.attrapeur ? 2 : 0, m:'radio', cible:x => x.attrapeur,
    q:['{adv} a attrapé le vif d\'or. Le duel des attrapeurs était-il perdu d\'avance pour {j} ?', 'Le duel des attrapeurs a tourné en faveur de {adv}. Un problème à ce poste ?'],
    r:[
    ['protecteur', '{j} n\'y est pour rien, le match s\'est perdu ailleurs.', {j:5, eq:-1}],
    ['critique', 'Oui. Un attrapeur doit gagner ces duels-là.', {j:-6, conf:1}],
    ['respectueux', 'Leur attrapeur a fait un très grand match.', {pr:1, rep:0.2}]]},
  blessure:{w:x => x.blesse ? 5 : 0, m:'local', cible:x => x.blesse,
    q:['{j} est sorti blessé. Avez-vous des nouvelles ?', 'La blessure de {j} vous inquiète-t-elle ?'],
    r:[
    ['calme', 'Les guérisseurs s\'en occupent. J\'espère que ce n\'est rien de grave.', {j:3, pr:1}],
    ['franc', 'Ce n\'est pas bon signe. On va devoir faire sans un moment.', {eq:-1, pr:1}],
    ['polemique', 'Leurs batteurs y sont allés très fort. La fédération devrait regarder ça.', {supp:2, rep:-0.3, eq:1}],
    ['evasif', 'Je ne suis pas guérisseur. Demandez à l\'infirmerie.', {pr:-3}]]},
  jeune:{w:x => x.jeune ? 3 : 0, m:'local', cible:x => x.jeune,
    q:['{j}, {age} ans, a impressionné. Le moment est-il venu de lui confier une place de titulaire ?', 'On a beaucoup parlé de {j} ce soir. Que représente {j} pour le club ?'],
    r:[
    ['confiant', 'Oui, la place est méritée.', {j:8, aut:-1}],
    ['calme', 'Doucement. Il faut protéger les jeunes, {j} a le temps.', {j:2, pr:1}],
    ['ambitieux', 'C\'est l\'avenir du club, je n\'ai aucun doute.', {j:5, supp:2, pr:1}],
    ['drole', 'Surtout, {j} a impressionné à la cantine.', {j:1, pr:2}]]},
  starAdverse:{w:x => x.topAdv && x.notes[x.topAdv.id] >= 8 ? 2 : 0, m:'souaffle', cible:x => x.topAdv,
    q:['{j}, chez {adv}, vous a fait souffrir. Aimeriez-vous l\'avoir dans votre équipe ?'],
    r:[
    ['respectueux', 'Quel joueur ! Évidemment, qui ne voudrait pas ?', {eq:-2, pr:2, supp:-1}],
    ['confiant', 'J\'ai mieux dans mon effectif.', {eq:2, pr:1}],
    ['franc', 'On l\'a laissé jouer, c\'est notre faute.', {eq:1}]], visePasMoi:true},

  /* ---- la saison ---- */
  serieV:{w:x => x.serie >= 3 && x.res > 0 ? 4 : 0, m:'gazette', q:['{n} victoires d\'affilée. Jusqu\'où peut aller {c} ?', 'Encore une victoire, la {n}e de suite. Quel est le secret ?'],
    r:[
    ['ambitieux', 'Tout en haut.', {conf:2, supp:3, eq:1, pr:1}],
    ['humble', 'Match après match. Rien de plus.', {eq:1}],
    ['drole', 'Ce soir, jusqu\'à la buvette.', {pr:2, eq:1}],
    ['collectif', 'Le secret, c\'est un groupe qui vit bien.', {eq:3}]]},
  serieD:{w:x => x.serie >= 3 && x.res < 0 ? 5 : 0, m:'gazette', q:['{n} défaites de suite. Est-ce la crise à {c} ?', 'Encore une défaite, la {n}e d\'affilée. Comment sortir de cette spirale ?'],
    r:[
    ['calme', 'Non. On travaille, les résultats vont revenir.', {eq:1, pr:1}],
    ['combatif', 'C\'est maintenant qu\'on va voir qui sont les vrais compétiteurs.', {eq:2, supp:1}],
    ['critique', 'Certains joueurs vont devoir se regarder dans le miroir.', {eq:-3, conf:1}],
    ['protecteur', 'Si quelqu\'un doit payer, c\'est moi.', {eq:3, conf:-2, pr:2}]]},
  leader:{w:x => x.rang === 1 && x.journee >= 5 ? 3 : 0, m:'souaffle', q:['{c} est en tête du championnat. Êtes-vous désormais l\'équipe à battre ?', 'Premiers au classement : la pression change-t-elle de camp ?'],
    r:[
    ['ambitieux', 'Oui, et on ne va pas se cacher.', {conf:2, supp:2, eq:1}],
    ['humble', 'Le favori, c\'est celui qui sera en tête à la dernière journée.', {pr:1, eq:1}],
    ['provocateur', 'La pression est sur les autres : ils ont plus de moyens que nous.', {rep:0.2, pr:1, supp:1}]]},
  bas:{w:x => x.rang && x.rang >= x.nClubs - 2 && x.journee >= 6 ? 4 : 0, m:'local', q:['{c} pointe à la {rang}e place. La situation vous inquiète-t-elle ?', 'Le bas du classement, c\'est votre réalité. Comment en sortir ?'],
    r:[
    ['calme', 'Non. Il reste beaucoup de matchs à jouer.', {eq:1}],
    ['franc', 'La situation est sérieuse, et nous en sommes conscients.', {conf:1, pr:2, eq:-1}],
    ['critique', 'J\'attends des renforts au prochain mercato.', {conf:-2, supp:1, eq:-2}],
    ['combatif', 'On va se battre jusqu\'au bout, j\'en fais le serment.', {supp:2, eq:2}]]},
  objectifBas:{w:x => x.vise && x.rang > x.vise + 2 && x.journee >= 8 ? 3 : 0, m:'gazette', q:['Le président vise : « {obj} ». Est-ce encore réaliste ?'],
    r:[
    ['confiant', 'Oui, j\'y crois toujours.', {conf:1, supp:1}],
    ['franc', 'Il faudra sans doute revoir nos ambitions.', {conf:-3, pr:2, eq:1}],
    ['evasif', 'Je ne commente pas les objectifs du président.', {pr:-1}]]},
  objectifHaut:{w:x => x.vise && x.rang < x.vise - 1 && x.journee >= 8 ? 3 : 0, m:'gazette', q:['Vous faites mieux que l\'objectif fixé (« {obj} »). Faut-il le revoir à la hausse ?'],
    r:[
    ['ambitieux', 'Oui, on ne s\'interdit plus rien.', {conf:2, supp:2, eq:1}],
    ['humble', 'Non, restons humbles. La saison est longue.', {conf:1, pr:1}],
    ['drole', 'Demandez au président, c\'est lui qui signe les parchemins.', {pr:2, conf:-1}]]},
  debut:{w:x => x.journee === 1 ? 6 : 0, m:'radio', q:['Premier match de la saison. Quel est votre objectif cette année ?'],
    r:[
    ['ambitieux', 'Le titre. Rien d\'autre.', {conf:2, supp:2, eq:1}],
    ['calme', 'Faire mieux que la saison dernière, étape par étape.', {conf:1}],
    ['drole', 'Prendre du plaisir, et en donner. Et gagner, si possible.', {pr:2, supp:1}]]},
  fin:{w:x => x.journee && x.journee === x.derniere ? 6 : 0, m:'gazette', q:['Dernier match de la saison. Quel bilan en tirez-vous ?'],
    r:[
    ['collectif', 'Positif. Le groupe a énormément grandi.', {eq:2}],
    ['franc', 'Mitigé. On attendait plus, moi le premier.', {conf:1, eq:-1, pr:1}],
    ['evasif', 'On en reparlera après les vacances.', {pr:-1}]]},
  prochain:{w:x => x.prochain ? 2 : 0, m:'radio', q:['Prochain rendez-vous : {prochain}. Un mot sur cet adversaire ?', '{prochain} la semaine prochaine. Vous y pensez déjà ?'],
    r:[
    ['respectueux', 'Une très belle équipe. Il faudra être parfaits.', {pr:1, eq:1}],
    ['confiant', 'On ira pour gagner, comme partout.', {eq:2, supp:1}],
    ['provocateur', 'Je ne connais même pas le nom de leur gardien.', {supp:2, rep:-0.4, pr:2}],
    ['evasif', 'Chaque chose en son temps.', {}]]},
  tactique:{w:() => 1, m:'souaffle', q:['Vos choix tactiques ont surpris ce soir. Pouvez-vous les expliquer ?', 'Votre plan de jeu a-t-il été respecté ?'],
    r:[
    ['evasif', 'Je ne dévoile pas mes plans à la presse.', {pr:-1}],
    ['confiant', 'Le plan était clair et les joueurs l\'ont appliqué.', {eq:1}],
    ['collectif', 'Les joueurs ont fait mieux que ce que j\'avais dessiné au tableau.', {eq:2, rep:-0.1}],
    ['franc', 'J\'ai peut-être trop compliqué les choses.', {eq:1, pr:2, conf:-1}]]},
  arbitre:{w:x => x.fautes >= 6 || x.penAdv >= 2 || x.rouges ? 3 : 0, m:'radio', q:['Plusieurs décisions de l\'arbitre ont fait débat. Votre avis ?', '{fautes} fautes sifflées ce soir. L\'arbitre a-t-il été à la hauteur ?'],
    r:[
    ['respectueux', 'Un match difficile à arbitrer. Je ne l\'accablerai pas.', {rep:0.3, pr:1}],
    ['polemique', 'Il a sifflé à sens unique.', {supp:2, rep:-0.5, conf:-1}],
    ['drole', 'Les arbitres auraient besoin de balais plus rapides.', {pr:2}],
    ['evasif', 'Je garde mon avis pour la fédération.', {pr:-1, rep:0.1}]]},
  meteo:{w:x => ['pluie', 'orage', 'brouillard', 'vent'].includes(x.meteo) ? 2 : 0, m:'local', q:['Jouer par ce temps ({meteoNom}), qu\'est-ce que ça change pour vos joueurs ?'],
    r:[
    ['confiant', 'Rien. On s\'entraîne par tous les temps.', {eq:1}],
    ['drole', 'Par ce temps-là, ce n\'est plus du Quidditch, c\'est de la loterie.', {pr:2}],
    ['franc', 'On aurait dû s\'adapter plus vite. C\'est mon erreur.', {eq:1, pr:1}]]},

  /* ---- le club ---- */
  rumeur:{w:x => x.ouvert && x.star && x.riche ? 4 : 0, m:'gazette', cible:x => x.star, q:['On dit que {riche} s\'intéresse à {j}. Est-ce un joueur à vendre ?', '{riche} prépare une offre pour {j}. Que répondez-vous ?'],
    r:[
    ['protecteur', 'Personne ne partira. {j} n\'est pas à vendre.', {j:4, supp:2}],
    ['franc', 'Tout le monde a un prix.', {j:-6, conf:2, supp:-2}],
    ['evasif', 'Je ne commente pas les rumeurs.', {pr:-1}],
    ['provocateur', 'Si {riche} veut voir {j} de près, qu\'ils achètent un billet.', {supp:3, pr:2, j:3, rep:-0.2}]]},
  recrues:{w:x => x.ouvert ? 2 : 0, m:'radio', q:['Le mercato est ouvert. Allez-vous recruter ?', 'Des renforts sont-ils prévus pendant le mercato ?'],
    r:[
    ['ambitieux', 'Oui, un ou deux profils très précis.', {eq:-1, conf:1, supp:1}],
    ['collectif', 'Non, j\'ai confiance en ce groupe.', {eq:3, supp:-1}],
    ['drole', 'Ça dépend du président et de son coffre à Gringotts.', {conf:-1, pr:2}]]},
  menace:{w:x => x.confiance < 35 ? 5 : 0, m:'gazette', q:['On dit votre poste menacé. Avez-vous toujours la confiance du président ?', 'Le président semble s\'impatienter. Craignez-vous pour votre avenir ?'],
    r:[
    ['calme', 'Je me sens soutenu. Je ne pense qu\'au prochain match.', {eq:1}],
    ['combatif', 'Si on me juge sur un mois, c\'est qu\'on ne me connaît pas.', {conf:-2, pr:2, supp:1}],
    ['confiant', 'Les résultats parleront pour moi.', {eq:1, conf:1}],
    ['evasif', 'Question suivante.', {pr:-2}]]},
  contrat:{w:x => x.finContrat ? 3 : 0, m:'gazette', q:['Votre contrat arrive à échéance. Allez-vous prolonger ?'],
    r:[
    ['confiant', 'Je veux rester, c\'est clair.', {conf:2, supp:1}],
    ['calme', 'On en discute avec le président, rien ne presse.', {pr:1}],
    ['provocateur', 'J\'écoute toutes les propositions.', {conf:-4, rep:0.3, pr:2}]]},
  vestiaire:{w:x => x.ambiance < 45 || x.mecontent ? 3 : 0, m:'hebdo', cible:x => x.mecontent, q:['On parle de tensions dans votre vestiaire. Que se passe-t-il ?'],
    r:[
    ['evasif', 'Tout va bien, ce sont des rumeurs.', {pr:-1}],
    ['franc', 'Il y a des frustrations, c\'est normal, et on en parle entre nous.', {eq:2, pr:1}],
    ['critique', 'Ceux qui ne sont pas contents connaissent le chemin de la porte.', {eq:-4, conf:1}],
    ['exigeant', 'Si {j} veut plus de temps de jeu, l\'entraînement est là pour le prouver.', {j:-5, aut:1}, x => !!x.mecontent]]},
  suppFache:{w:x => x.supp != null && x.supp < 40 ? 3 : 0, m:'local', q:['Les supporters grondent. Que voulez-vous leur dire ?'],
    r:[
    ['humble', 'Je comprends leur frustration. On va tout donner pour eux.', {supp:3, pr:1}],
    ['combatif', 'Qu\'ils continuent à pousser, on a besoin d\'eux.', {supp:2, eq:1}],
    ['provocateur', 'Je ne travaille pas pour les tribunes.', {supp:-4, pr:1}]]},
  suppRavi:{w:x => x.supp != null && x.supp >= 75 && x.domicile ? 2 : 0, m:'local', q:['Le stade était en feu ce soir. Un mot pour vos supporters ?'],
    r:[
    ['collectif', 'Merci. Ce sont eux, notre huitième joueur.', {supp:3, eq:1}],
    ['ambitieux', 'Ils méritent un trophée. On va essayer de le leur offrir.', {supp:3, conf:1}],
    ['drole', 'Qu\'ils viennent encore plus nombreux : la buvette a besoin d\'eux.', {supp:1, pr:2}]]},
  finances:{w:x => x.budget < 0 ? 3 : 0, m:'gazette', q:['Les comptes du club sont dans le rouge. Cela pèse-t-il sur le groupe ?'],
    r:[
    ['calme', 'Les joueurs ne pensent qu\'au terrain.', {eq:1}],
    ['franc', 'Il faudra peut-être vendre, oui.', {eq:-3, conf:2}],
    ['drole', 'Demandez aux gobelins de Gringotts.', {pr:2, conf:-1}]]},
  appeles:{w:x => x.appeles >= 2 ? 2 : 0, m:'souaffle', q:['{n2} de vos joueurs sont appelés en sélection. Une fierté ou un problème ?'],
    r:[
    ['elogieux', 'Une fierté. Ils le méritent.', {eq:2, pr:1}],
    ['franc', 'Un problème : on jouera sans eux en championnat.', {pr:1, conf:1}],
    ['drole', 'J\'espère surtout qu\'ils reviendront entiers.', {pr:2}]]},
  selection:{w:x => x.sixn ? 6 : 0, m:'souaffle', q:['Tout le pays rêve de la {tournoi}. Est-ce un objectif réaliste ?', 'Sélectionner, c\'est choisir. Avez-vous des regrets sur votre liste ?'],
    r:[
    ['ambitieux', 'Oui. Nous avons les joueurs pour aller au bout.', {eq:2, rep:0.3, pr:1}],
    ['humble', 'D\'autres nations sont mieux armées. Nous jouerons crânement.', {eq:1, pr:1}],
    ['evasif', 'Je ne parle pas des absents.', {pr:-1}]]},

  /* ---- la presse à scandale ---- */
  animagus:{w:x => x.attrapeur ? 1 : 0, m:'chicaneur', cible:x => x.attrapeur, q:['Le Chicaneur affirme que {j} est un Animagus qui se transforme en hirondelle pendant les matchs. Vous confirmez ?'],
    r:[
    ['drole', 'Je ne confirme ni ne démens.', {pr:2}],
    ['evasif', 'Ridicule. Question suivante.', {pr:-2}],
    ['drole', 'Si c\'était possible, je lui aurais demandé depuis longtemps.', {pr:3, j:1}]]},
  vifEnsorcele:{w:() => 1, m:'chicaneur', q:['Nos lecteurs pensent que le vif d\'or est ensorcelé par le ministère. Votre avis ?'],
    r:[
    ['drole', 'Ça expliquerait certaines choses.', {pr:2, rep:-0.1}],
    ['calme', 'Le vif d\'or est le seul arbitre honnête de ce sport.', {pr:2}],
    ['evasif', 'Je ne lis pas Le Chicaneur.', {pr:-3}]]},
  balai:{w:() => 1, m:'chicaneur', q:['Vrai ou faux : vous dormez avec votre balai ?'],
    r:[
    ['drole', 'Seulement les veilles de match.', {pr:3}],
    ['evasif', 'Ma vie privée ne regarde que moi.', {pr:-1}],
    ['drole', 'Faux. C\'est le balai qui dort avec moi.', {pr:3}]]},
  ronflak:{w:x => x.domicile ? 1 : 0, m:'chicaneur', q:['Un Ronflak Cornu aurait été aperçu dans vos tribunes. Est-ce un porte-bonheur ?'],
    r:[
    ['drole', 'S\'il revient la semaine prochaine, je lui offre un abonnement.', {pr:3, supp:1}],
    ['calme', 'Je n\'ai vu que des supporters, et ils étaient formidables.', {supp:1}],
    ['provocateur', 'Vous devriez consulter, sincèrement.', {pr:-3}]]},
  diner:{w:x => x.riche ? 1 : 0, m:'hebdo', q:['On vous aurait vu dîner au Chaudron Baveur avec le président de {riche}. Un nouveau projet ?'],
    r:[
    ['evasif', 'On parlait de la pluie et du beau temps.', {pr:1}],
    ['protecteur', 'Je me sens très bien à {c}. Fin de l\'histoire.', {conf:2, supp:1}],
    ['provocateur', 'Il paie bien et ses dîners sont excellents.', {conf:-3, pr:3, supp:-1}]]},
  robe:{w:() => 1, m:'hebdo', q:['Votre robe de sorcier sur le banc fait jaser. Un commentaire ?'],
    r:[
    ['drole', 'Elle porte chance, je ne la change plus.', {pr:2}],
    ['calme', 'Je laisse la mode à Sorcière Hebdo.', {pr:1}],
    ['evasif', 'On parle de Quidditch, ici ?', {pr:-2}]]},
  /* ---- v202 : rivalités (derby, classique, rivalité née des matchs) ; riv = intensité de la rivalité avec l'adversaire ---- */
  rivalV:{w:x => x.riv && x.riv.i >= 40 && x.res > 0 ? 7 : 0, m:'local', club:x => x.advId, q:['Victoire dans {rivNom} ! Que représente ce succès ?', 'Battre {adv}, ça a une saveur particulière ?'],
    r:[
    ['collectif', 'C\'est pour les supporters. Ils attendaient ce match depuis des semaines.', {supp:3, eq:1}],
    ['provocateur', '{adv} a jusqu\'au match retour pour s\'en remettre.', {supp:4, riv:8, rep:-0.2}],
    ['respectueux', 'Un grand rival mérite le respect, même battu.', {riv:-6, rep:0.3, pr:1, supp:-1}],
    ['humble', 'Trois points, comme les autres. On ne s\'enflamme pas.', {eq:1, supp:-1}]]},
  rivalD:{w:x => x.riv && x.riv.i >= 40 && x.res < 0 ? 7 : 0, m:'local', club:x => x.advId, q:['Défaite face à {adv}. La plus dure à avaler de la saison ?', 'Perdre {rivNom}, ça laisse des traces ?'],
    r:[
    ['humble', 'Je m\'excuse auprès des supporters. Ce match-là, on n\'a pas le droit de le perdre.', {supp:3, conf:-1}],
    ['combatif', 'Le match retour arrive. On s\'en souviendra.', {eq:2, supp:2, riv:5}],
    ['respectueux', 'Ils ont été meilleurs, je les félicite.', {rep:0.3, riv:-4, supp:-2}],
    ['polemique', 'On nous a volé ce match.', {supp:2, riv:8, rep:-0.4}]]},
  rivalProchain:{w:x => x.rivProchain && x.rivProchain.i >= 40 ? 3 : 0, m:'radio', club:x => x.prochainId, q:['Prochain match : {prochain}. On sent déjà la tension en ville ?', '{prochain} arrive. Un match comme les autres ?'],
    r:[
    ['calme', 'Un match à trois points. On le prépare comme les autres.', {eq:1, riv:-3}],
    ['combatif', 'Non. Celui-là, tout le monde l\'attend, nous les premiers.', {supp:2, eq:1, riv:4}],
    ['provocateur', 'Qu\'ils viennent. Notre stade va leur sembler très petit.', {supp:3, riv:8, rep:-0.2}]]},
};
const PAS_DE_COMMENTAIRE = {pr:-2}, QUITTER = {pr:-5, rep:-0.2};

/* v202 : les « prix » ajoutés d'office en v200 (un malus pris dans une table selon le ton, quelle que soit la question) sont retirés : ils donnaient
   des effets sans logique (préserver un joueur fâchait les supporters). Chaque réponse garde ses effets écrits, et tout effet négatif est expliqué (RAISONS). */
/* le contexte, l'usure d'un ton et le caractère du joueur visé changent les effets d'une réponse ; renvoie {fx, note} */
const TONS_DOUX = ['calme', 'drole', 'confiant', 'collectif', 'humble'], TONS_DURS = ['exigeant', 'critique'];
function ajuster(M, P, q, ton, fx0){
  const mg = M.manager, cx = P.ctx, fx = {...fx0}, notes = []; if (!mg || ton === 'evasif') return {fx, note:''};
  const plus = (k, v) => { fx[k] = Math.round(((fx[k] || 0) + v) * 10) / 10; };
  const hors = !!q.affaire;   // v202 : une affaire ne parle pas du match : les règles liées au résultat ne s'y appliquent pas
  if (!hors && cx.crise && ['calme', 'drole', 'confiant'].includes(ton)){ plus('conf', -1); plus('supp', -1); notes.push('Après un tel résultat, la réponse passe mal.'); }
  if (!hors && cx.crise && TONS_DURS.includes(ton)){ plus('conf', 1); if (fx.eq < 0 && cx.ambiance >= 60) fx.eq = Math.round(fx.eq / 2 * 10) / 10; notes.push('Après un tel résultat, la fermeté est attendue.'); }
  if (!hors && cx.res > 0 && ['critique', 'polemique'].includes(ton)){ plus('eq', -1); notes.push('Se plaindre après une victoire agace le groupe.'); }
  if (!hors && cx.serieV && ton === 'exigeant'){ plus('eq', 1.5); notes.push('En pleine série, l\'exigence garde le groupe éveillé.'); }
  const j = q.cible && M.joueurs[q.cible]; if (j && fx.j < 0 && j.cache){ const p = j.cache.pro || 11; fx.j = Math.round(fx.j * Math.max(0.4, Math.min(1.5, 1.6 - p / 18))); if (p >= 15) notes.push('Un vrai professionnel : il l\'accepte.'); else if (p <= 7) notes.push('Il le prend très mal.'); }
  const T = mg.tons || [], n = T.filter(t => t === ton).length;   // les neuf dernières réponses, trois conférences
  if (n >= 2){ for (const k in fx) if (fx[k] > 0) fx[k] = n >= 4 ? 0 : Math.round(fx[k] * 5) / 10; if (n >= 4) plus('pr', -2); notes.push(n >= 4 ? 'Toujours la même chanson : les journalistes n\'écoutent plus.' : 'Déjà entendu : l\'effet s\'use.'); }
  for (const k in fx) if (!fx[k]) delete fx[k];
  return {fx, note:notes.join(' ')};
}
/* promesses : viser le haut (rang à tenir), garder un joueur ; vérifiées cinq conférences plus tard (tout de suite si le joueur est parti) */
const PROMESSES = {haut:{victoire:1, serieV:1, leader:1, objectifHaut:1, debut:1}, joueur:{rumeur:1}};
function promettre(M, X, P, q, ton){
  const mg = M.manager, U = !X.sixn && mg && mg.club ? M.clubs[mg.club] : null; if (!U) return; const L = mg.promesses || (mg.promesses = []);
  if (ton === 'ambitieux' && PROMESSES.haut[q.k] && !L.some(p => p.k === 'haut')) L.push({k:'haut', n:mg.nConf || 0, club:U.id, rang:Math.max(3, P.ctx.rang || 8)});
  if (ton === 'protecteur' && PROMESSES.joueur[q.k] && q.cible && !L.some(p => p.j === q.cible)) L.push({k:'joueur', n:mg.nConf || 0, club:U.id, j:q.cible});
}
function verifierPromesses(M, X, x){
  const mg = M.manager, U = x.U; if (!U) return []; mg.nConf = (mg.nConf || 0) + 1; const L = mg.promesses || [], out = [], reste = [];
  for (const p of L){ if (p.club !== U.id) continue; const j = p.j && M.joueurs[p.j], parti = p.k === 'joueur' && (!j || j.club !== U.id || (U.aVendre || []).includes(p.j));
    if (!parti && mg.nConf - p.n < 5){ reste.push(p); continue; } if (p.k === 'joueur' && !j) continue;
    const ok = p.k === 'haut' ? x.rang <= p.rang : !parti; out.push({ok, q:p.k === 'haut' ? `Tu visais le haut du tableau. ${U.nom} est ${x.rang === 1 ? 'en tête' : x.rang + 'e'}.` : ok ? `Tu avais promis de garder ${nomJ(j)} : c'est tenu.` : `Tu avais juré que ${nomJ(j)} n'était pas à vendre.`,
      fx:ok ? {conf:1, supp:2, pr:2} : p.k === 'haut' ? {conf:-2, supp:-3, pr:-2} : {supp:-4, pr:-3, eq:-1}}); }
  mg.promesses = reste; return out;
}
/* relance d'un journaliste après une esquive, ou quand la relation est mauvaise (une fois par conférence) */
const RELANCE = {q:['Vous n\'avez pas répondu. Nos lecteurs attendent autre chose.', 'Permettez-moi d\'insister : que se passe-t-il vraiment ?', 'On a l\'impression que vous cachez quelque chose. On se trompe ?'],
  r:[['franc', 'Très bien. Ce soir, je ne suis pas satisfait de mon propre travail.', {pr:3, conf:-2}], ['calme', 'Je vous ai dit ce que j\'avais à dire, avec tout le respect que je vous dois.', {pr:-1, conf:1}], ['provocateur', 'Écrivez ce que vous voulez, vous le ferez de toute façon.', {pr:-4, supp:2}]]};

/* ---------- v202 : rivalités, caractère du manager, avis des joueurs, affaires de la semaine ----------
   Rivalités : de proximité (deux clubs d'une même ville = derby ; deux grands d'un même pays = classique), calculées sans rien enregistrer,
   plus celles nées des matchs du manager (finale, élimination directe, humiliation, match houleux, lutte pour le titre) et des affaires,
   gardées dans M.rivalites {clé triée « a|b » : {i, r:[raisons]}}, qui retombent de 30 % chaque saison.
   Caractère : trois axes (-100 à 100) nourris par chaque réponse à la presse : dip (diplomate − / provocateur +), exi (protecteur − / exigeant +),
   fla (discret − / flamboyant +). Avis d'un joueur sur le manager : sa personnalité (attributs cachés) face à ce caractère, la réputation du manager
   et ce qu'il a vécu (j.avMg : éloges ou critiques publiques, affaires). Il joue sur le salaire demandé, les refus, les prolongations et un peu sur le moral.
   Affaires : rares (au moins 6 semaines d'écart, environ trois par saison), annoncées par hibou et posées à la conférence suivante. */
const saisonTxt = M => `${M.saison}-${String((M.saison + 1) % 100).padStart(2, '0')}`;
const clubDe = (M, id) => (M.clubs && M.clubs[id]) || (M.reserve && M.reserve[id]) || null;
const cleRiv = (a, b) => a < b ? a + '|' + b : b + '|' + a;
/* derbys de proximité (aucun club ne partage sa ville) : deux voisins ou deux rivaux historiques par pays ; nom propre facultatif après « = » */
const DERBYS = Object.fromEntries(('liverpool-york,london-oxford=Derby de la Tamise,canterbury-norwich,aberdeen-inverness=Derby des Highlands,edinburgh-stirling,cardiff-swansea=Derby du pays de Galles,'
  + 'dublin-cork,rennes-brest=Derby breton,nantes-rennes=Derby de l\'Ouest,bordeaux-toulouse=Derby de la Garonne,marseille-montpellier=Derby de la Méditerranée,lyon-grenoble=Derby des Alpes,'
  + 'strasbourg-besancon=Derby de l\'Est,lille-reims=Derby du Nord,paris-marseille=Le Classique,milano-torino=Derby d\'Italie,roma-napoli=Derby du Soleil,bologna-firenze=Derby de l\'Apennin,'
  + 'venezia-verona=Derby de Vénétie,trieste-venezia,bari-benevento=Derby du Sud,genova-torino,bergamo-milano,palermo-napoli,madrid-barcelona=El Clásico,sevilla-toledo,stockholm-goteborg,uppsala-stockholm,'
  + 'malmo-kobenhavn=Derby de l\'Øresund,oslo-bergen,trondheim-tromso,helsinki-turku,tampere-helsinki,aarhus-odense,reykjavik-akureyri,berlin-hamburg=Nordderby,munchen-koln,krakow-warszawa,'
  + 'amsterdam-rotterdam=De Klassieker,utrecht-amsterdam,bruxelles-antwerpen,wien-salzburg,praha-brno,newyork-salem,neworleans-seattle,montreal-quebec=Derby de la Belle Province,toronto-montreal,'
  + 'habana-santiagocuba,santodomingo-santiagodom,kingston-montegobay,portofspain-sanfernando,mexico-guadalajara=Clásico de México,oaxaca-merida,guatemala-xela,sanjose-cartago=Clásico tico,'
  + 'copan-yoro,sansalvador-izalco,panama-colon,bogota-medellin,cali-barranquilla,caracas-maracaibo,quito-guayaquil,cusco-nazca,lapaz-potosi,saopaulo-rio=Clássico Rio–São Paulo,'
  + 'buenosaires-rosario,santiago-valparaiso,montevideo-salto,asuncion-ciudaddeleste,casablanca-fes,alger-oran,carthage-sousse,cairo-alexandria,lagos-benincity,accra-kumasi,dakar-thies,'
  + 'abidjan-yamoussoukro,bamako-tombouctou,douala-yaounde,kinshasa-lubumbashi,libreville-portgentil,brazzaville-pointenoire,luanda-malanje,johannesburg-capetown,nairobi-mombasa,addisabeba-harar,'
  + 'zanzibar-arusha,harare-victoriafalls,lusaka-livingstone,beijing-xian,tokyo-osaka=Derby Tokyo–Osaka,seoul-busan,ulaanbaatar-dalanzadgad,hanoi-danang,bangkok-chiangmai,jakarta-surabaya,'
  + 'kualalumpur-penang,manila-cebu,singapore-jurong,mumbai-delhi,tehran-isfahan,dubai-sharjah,riyadh-jeddah,doha-alrayyan,melbourne-sydney,auckland-wellington,suva-lautoka')
  .split(',').map(x => { const [p, n] = x.split('='), [a, b] = p.split('-'); return [cleRiv(a, b), n || '']; }));
function baseRivalite(M, a, b){
  const A = clubDe(M, a), B = clubDe(M, b); if (!A || !B || a === b) return {i:0};
  const d = DERBYS[cleRiv(a, b)]; if (d != null) return {i:55, type:'derby', txt:d || `Derby ${A.ville}–${B.ville}`};
  if (A.nat && A.nat === B.nat && A.rep >= 70 && B.rep >= 70){
    const top = Object.values(M.clubs).filter(c => c.nat === A.nat).sort((p, q) => q.rep - p.rep).slice(0, 3).map(c => c.id);
    if (top.includes(a) && top.includes(b)) return {i:30, type:'classique', txt:'Le classique du pays'};
  }
  return {i:0};
}
function rivalite(M, a, b){
  if (!M || !a || !b || a === b) return {i:0, type:null, raisons:[]};
  const base = baseRivalite(M, a, b), e = (M.rivalites || {})[cleRiv(a, b)], i = Math.min(100, Math.round(base.i + (e ? e.i : 0)));
  return {i, type:base.type || (i >= 40 ? 'rivalite' : null), raisons:[...(base.txt ? [base.txt] : []), ...(e ? e.r : [])]};
}
function ajouterRivalite(M, a, b, v, raison){
  if (!a || !b || a === b) return 0; const R = M.rivalites || (M.rivalites = {}), k = cleRiv(a, b), e = R[k] || (R[k] = {i:0, r:[]}), avant = e.i;
  e.i = Math.round(borne(e.i + v, 0, 100)); if (raison && !e.r.includes(raison)) e.r = [...e.r, raison].slice(-3);
  if (!e.i && !e.r.length) delete R[k];
  return e.i - avant;
}
function rivalitesDe(M, id){ return Object.values(M.clubs).filter(c => c.id !== id).map(c => ({club:c.id, ...rivalite(M, id, c.id)})).filter(x => x.i >= 20).sort((p, q) => q.i - p.i); }
const TOURS_TXT = {qf1:'quart de finale', qf2:'quart de finale', sf1:'demi-finale', sf2:'demi-finale', f:'finale'};
function apresMatchRivalite(M, m){
  const mg = M.manager, U = mg && mg.club && M.clubs[mg.club]; if (!U || !m || !m.res || m.ligue === 'sixn' || (m.dom !== U.id && m.ext !== U.id)) return;
  const k = m.dom === U.id ? 0 : 1, adv = k ? m.dom : m.ext, A = M.clubs[adv]; if (!A) return;
  const sc = m.res.score, d = sc[k] - sc[1 - k], st = saisonTxt(M), L = [];
  if (m.tour && !/^g/.test(m.tour)){ const t = TOURS_TXT[m.tour] || 'match à élimination';
    L.push(m.tour === 'f' ? [20, `Finale ${st} ${d > 0 ? 'gagnée' : 'perdue'}`] : [/2$/.test(m.tour) || m.comp === 'mc' ? 10 : 4, `${t[0].toUpperCase() + t.slice(1)} ${st}`]); }
  if (Math.abs(d) >= 250) L.push([8, `${d > 0 ? 'Victoire écrasante' : 'Humiliation'} ${sc[k]}–${sc[1 - k]} (${st})`]);
  if ((m.res.ca || []).some(c => c[2] !== 'j')) L.push([4, `Match houleux (${st})`]); else if ((m.res.bless || []).length >= 2) L.push([3, `Match rugueux (${st})`]);
  if (m.ligue === U.ligue && M.ligues[U.ligue]){ const CL = Q().classement(M, U.ligue), rg = id => CL.findIndex(x => x.id === id), S = Q().semaine(M) || {};
    const der = Math.max(0, ...M.calendrier.map(s => s.journee || 0)); if (rg(U.id) <= 1 && rg(adv) >= 0 && rg(adv) <= 1 && (S.journee || 0) >= der - 5) L.push([10, `Lutte pour le titre ${st}`]); }
  for (const [v, t] of L) ajouterRivalite(M, U.id, adv, v, t);
}

/* caractère du manager */
const CARAC_TON = {provocateur:{dip:6, fla:3}, polemique:{dip:5}, critique:{dip:2, exi:6}, respectueux:{dip:-5}, calme:{dip:-2, fla:-3}, humble:{dip:-3, fla:-3},
  drole:{fla:4, dip:-1}, combatif:{dip:1, fla:1}, exigeant:{exi:5}, protecteur:{exi:-6}, elogieux:{exi:-2, fla:1}, collectif:{exi:-2}, franc:{exi:2}, ambitieux:{fla:4},
  confiant:{fla:2}, evasif:{fla:-4}, ferme:{dip:2, exi:2}, accueillant:{fla:3}, prudent:{dip:-2, fla:-2}, froid:{fla:-2}, comprehensif:{exi:-4, dip:-2}};
const caractere = M => { const mg = M.manager || {}; return mg.carac || (mg.carac = {dip:0, exi:0, fla:0}); };
function marquerCaractere(M, d){ if (!M.manager || !d) return; const k = caractere(M); for (const x of ['dip', 'exi', 'fla']) k[x] = Math.round(borne(k[x] * 0.96 + (d[x] || 0), -100, 100) * 10) / 10; }
const AXES = [['exi', 'Protecteur', 'Exigeant'], ['dip', 'Diplomate', 'Provocateur'], ['fla', 'Discret', 'Flamboyant']];
function caracTexte(M){
  const k = caractere(M), t = (v, pos, neg) => v >= 60 ? 'très ' + pos : v >= 25 ? pos : v <= -60 ? 'très ' + neg : v <= -25 ? neg : null;
  const L = [t(k.exi, 'exigeant', 'protecteur'), t(k.dip, 'provocateur', 'diplomate'), t(k.fla, 'flamboyant', 'discret')].filter(Boolean);
  return L.length ? `La presse te décrit comme un manager ${L.length > 1 ? L.slice(0, -1).join(', ') + ' et ' + L[L.length - 1] : L[0]}.` : 'Ton style reste neutre : la presse ne t\'a pas encore cerné.';
}
function caracHTML(M){
  const k = caractere(M);
  return `<div class="carte"><h2>Caractère</h2><p style="margin:0 0 10px">${caracTexte(M)}</p>${AXES.map(([x, g, d]) => { const v = k[x] || 0, l = Math.abs(v) / 2;
    return `<div style="display:grid;grid-template-columns:5.6em 1fr 5.6em;gap:8px;align-items:center;margin:6px 0"><span class="petit" style="text-align:right">${g}</span><div style="position:relative;height:8px;border-radius:4px;background:var(--card-2);border:1px solid var(--line)"><i style="position:absolute;top:-1px;bottom:-1px;${v < 0 ? `right:50%;width:${l}%` : `left:50%;width:${l}%`};background:var(--or);border-radius:4px"></i><i style="position:absolute;left:50%;top:-3px;bottom:-3px;width:1px;background:var(--ink-faint)"></i></div><span class="petit">${d}</span></div>`; }).join('')}
    <p class="petit mut" style="margin:8px 0 0">Il se forge réponse après réponse devant la presse. Les fragiles aiment être protégés, les ambitieux aiment l'exigence, les grands professionnels n'aiment pas les provocations : leur avis sur toi pèse sur les salaires, les transferts et les prolongations.</p></div>`;
}
/* avis d'un joueur sur le manager, de -100 à 100 */
function avis(M, j){
  const mg = M.manager; if (!mg || !j) return 0; const k = caractere(M), C = j.cache || {}, c = x => C[x] ?? 11;
  let v = 0;
  v += k.dip > 0 ? k.dip / 100 * (-(c('pro') - 9) * 2 + (c('gm') - 11) * 0.8) : -k.dip / 100 * (c('pro') - 9) * 1.2;
  v += k.exi > 0 ? k.exi / 100 * ((c('amb') - 10) * 1.2 + (c('pro') - 10) * 1.2 - (c('frag') - 9) * 1.8) : -k.exi / 100 * ((c('frag') - 8) * 1.6 + (c('loy') - 10) - (c('amb') - 12) * 0.8);
  v += k.fla > 0 ? k.fla / 100 * (c('amb') - 10) * 1.5 : -k.fla / 100 * (c('pro') - 10);
  v = v * 2.5 + (mg.rep - 50) / 2.5 + (j.avMg || 0);
  if (j.reve && !j.reve.rival && j.reve.club === mg.club) v += 15;
  return Math.round(borne(v, -100, 100));
}
const avisTexte = v => v >= 40 ? 'T\'apprécie beaucoup' : v >= 15 ? 'T\'apprécie' : v > -15 ? 'Neutre à ton égard' : v > -40 ? 'Réservé à ton égard' : 'Ne t\'aime pas';
function facteurAvis(M, j){ const mg = M.manager || {}, rv = j.reve && !j.reve.rival && j.reve.club === mg.club ? (j.reve.porte ? 0.1 : 0.05) : 0; return borne(1 - avis(M, j) / 600 - rv, 0.75, 1.25); }
function refusAvis(M, j){
  const mg = M.manager; if (!mg || !mg.club) return null; const rv = j.reve && !j.reve.rival && j.reve.club === mg.club;
  if (!rv && avis(M, j) <= -50) return `${nomJ(j)} n'a pas envie de jouer sous tes ordres.`;
  if (j.club && (j.cache || {}).loy >= 14 && rivalite(M, j.club, mg.club).i >= 60) return `${nomJ(j)} est trop attaché à ${clubDe(M, j.club).nom} pour rejoindre son rival.`;
  return null;
}

/* effets négatifs expliqués (réponses écrites avant la v202 ; les affaires ont leur propre explication) */
const RAISONS = {eq:'Le groupe le prend pour lui.', j:'Le joueur visé le prend mal.', aut:'Les autres joueurs se sentent oubliés.', conf:'Le président attendait autre chose.',
  supp:'Les supporters attendaient autre chose.', rep:'Le milieu trouve la sortie déplacée.', pr:'Les journalistes repartent sans rien.', poste:'Ils craignent pour leur place.'};
const RAISONS_TON = {
  respectueux:{supp:'Les supporters attendaient plus de mordant.'}, protecteur:{supp:'Les supporters voulaient que quelqu\'un rende des comptes.', eq:'Le groupe trouve que tu en fais trop.'},
  humble:{conf:'Le président n\'aime pas voir son entraîneur s\'excuser.', supp:'Les supporters voulaient savourer.'}, critique:{eq:'Le groupe se sent visé publiquement.', j:'Être critiqué en public, ça ne passe pas.'},
  exigeant:{eq:'Le groupe aurait aimé savourer un peu.', j:'Il espérait plus de reconnaissance.'}, ambitieux:{eq:'Le groupe sent la pression monter.', conf:'Le président trouve l\'objectif imprudent.'},
  polemique:{rep:'S\'en prendre à l\'arbitre fait mauvais genre.', pr:'La presse n\'aime pas les excuses.', conf:'Le président n\'aime pas les polémiques.'},
  provocateur:{rep:'Le milieu trouve ça arrogant.', conf:'Le président n\'aime pas ce genre de sortie.', supp:'Les supporters n\'ont pas aimé le ton.', pr:'Les journalistes n\'aiment pas être bousculés.'},
  franc:{eq:'Le groupe aurait préféré que ça reste au vestiaire.', j:'Il apprend par la presse qu\'il pourrait partir.', supp:'Les supporters n\'aiment pas entendre qu\'un joueur est à vendre.', conf:'Le président n\'aime pas ce constat public.'},
  collectif:{j:'Il aurait aimé qu\'on parle de lui.', supp:'Les supporters espéraient des renforts.'}, elogieux:{aut:'Les autres se sentent oubliés.'}, evasif:{pr:'Les journalistes repartent les mains vides.'},
  combatif:{conf:'Le président attendait plus de recul.'}, calme:{supp:'Les supporters attendaient plus de passion.'}, drole:{conf:'Le président n\'a pas ri.'}};
function raisons(q, a, fx, c0){
  const rem = t => String(t).replace('{club}', c0 ? c0.nom : '');
  if (a.why) return rem(a.why);
  const L = [...new Set(Object.entries(fx).filter(([k, v]) => v < 0 && k !== 'riv').map(([k]) => (RAISONS_TON[a.ton] || {})[k] || RAISONS[k]).filter(Boolean))];
  return L.slice(0, 2).join(' ');
}

/* ---------- les affaires ---------- */
const AFFAIRES = {
  critique:{media:'souaffle', themes:{
    style:['Le jeu de {c} ? On s\'endort dans les tribunes.', '{c} ne joue pas au Quidditch, il le subit.'],
    dur:['{m} use ses joueurs jusqu\'à la corde. Ça finira mal.', 'Chez {m}, on hurle plus qu\'on n\'entraîne.'],
    tendre:['{m} couve ses joueurs comme des œufs de dragon. Aucune exigence.', 'À {c}, personne n\'est jamais responsable de rien.'],
    bavard:['{m} parle beaucoup. Qu\'il gagne d\'abord quelque chose.', 'Moins de conférences, plus de travail, {m}.'],
    argent:['Avec l\'argent de {c}, n\'importe qui gagnerait.', '{m} ? Un carnet de chèques avec un sifflet.'],
    resultats:['{c} ? Aucune idée de jeu, et ça se voit au classement.', 'Je ne vois pas ce que {m} apporte à {c}.']},
    q:'{coach}, l\'entraîneur de {riv}, a déclaré : « {cit} » Que lui répondez-vous ?'},
  venir:{media:'gazette', q:['{j} ({club}) l\'a confié : « Jouer sous les ordres de {m}, c\'est mon rêve. » Votre réaction ?', '{j} ({club}) l\'a dit à la radio : porter le maillot de {c}, c\'est son rêve. Votre réaction ?']},
  rival:{media:'hebdo', q:['{j} a confié avoir toujours rêvé de jouer pour {riv}. Comment le prenez-vous ?', 'Interrogé par Sorcière Hebdo, {j} a avoué que {riv} était le club de son enfance. Un problème ?']},
};
function nouvelleAffaire(M, kForce){
  const mg = M.manager, U = mg && mg.club && M.clubs[mg.club]; if (!U) return null;
  const r = Q().hasard(Q().melange(M.graine, M.tic || 0, 'affaire')), n20 = j => Q().note20(j, j.poste);
  const S = Q().semaine(M) || {}, cands = [];
  /* entraîneur rival : le plus grand rival, sinon le prochain adversaire, sinon un club réputé du championnat */
  { let c = rivalitesDe(M, U.id).map(x => M.clubs[x.club]).find(Boolean);
    if (!c) for (let i = M.semaine + 1; i < M.calendrier.length && !c; i++){ const m = (M.calendrier[i].matchs || []).find(m => m.ligue === U.ligue && (m.dom === U.id || m.ext === U.id)); if (m) c = M.clubs[m.dom === U.id ? m.ext : m.dom]; }
    if (c) cands.push(['critique', 5, c]); }
  /* un joueur d'un autre club rêve de venir */
  { const mien = U.effectif.map(id => M.joueurs[id]).filter(Boolean).map(n20).sort((a, b) => a - b), med = mien[Math.floor(mien.length / 2)] || 12;
    const L = Object.values(M.clubs).filter(c => c.id !== U.id && c.rep <= U.rep + 8).flatMap(c => c.effectif.map(id => M.joueurs[id])).filter(j => j && !j.pret && j.age <= 31 && (j.cache || {}).amb >= 11 && n20(j) >= med && avis(M, j) >= 0 && !(j.reve && j.reve.club === U.id));
    if (L.length) cands.push(['venir', 3, r.choix(L.sort((a, b) => avis(M, b) - avis(M, a)).slice(0, 6))]); }
  /* (rare, une fois par saison) un de tes joueurs rêve d'un rival */
  if (mg.affRival !== M.saison){ const riv = [...rivalitesDe(M, U.id).map(x => M.clubs[x.club]), ...Object.values(M.clubs).filter(c => c.ligue === U.ligue).sort((a, b) => b.rep - a.rep)].find(c => c && c.id !== U.id && c.rep >= U.rep + 3);
    const L = U.effectif.map(id => M.joueurs[id]).filter(j => j && !j.pret && (j.cache || {}).loy <= 8 && (j.cache || {}).amb >= 12 && !j.reve);
    if (riv && L.length) cands.push(['rival', 1, [r.choix(L), riv]]); }
  const C = kForce ? cands.filter(c => c[0] === kForce) : cands; if (!C.length) return null;
  let v = r() * C.reduce((t, c) => t + c[1], 0), pick = C[0]; for (const c of C){ v -= c[1]; if (v <= 0){ pick = c; break; } }
  const [k, , o] = pick, A = {k, t:M.tic || 0};
  if (k === 'critique'){ const en = root.QMG && root.QMG.entraineurDe ? root.QMG.entraineurDe(M, o) : null, kc = caractere(M), T = AFFAIRES.critique.themes, CL = Q().classement(M, U.ligue), rg = CL.findIndex(x => x.id === U.id) + 1;
    const th = kc.dip >= 25 ? 'bavard' : kc.exi >= 25 ? 'dur' : kc.exi <= -25 ? 'tendre' : U.rep >= o.rep + 8 ? 'argent' : rg > CL.length / 2 ? 'resultats' : 'style';
    Object.assign(A, {club:o.id, coach:en ? en.nom : `L'entraîneur de ${o.nom}`, cit:r.choix(T[th])});
    Q().message(M, `${A.coach} s'en prend à toi`, `Dans Le Souaffle, ${A.coach} (${o.nom}) a lancé : « ${remplirAff(A.cit, M, U)} »\n\nTu pourras lui répondre à ta prochaine conférence de presse.`, 'presse'); }
  if (k === 'venir'){ Object.assign(A, {j:o.id, club:o.club, q:r.choix(AFFAIRES.venir.q)});
    Q().message(M, `${nomJ(o)} rêve de rejoindre ${U.nom}`, `${nomJ(o)} (${M.clubs[o.club].nom}, ${o.age} ans) l'a dit dans La Gazette du sorcier : jouer pour toi, c'est son rêve.\n\nLa presse attend ta réaction à la prochaine conférence.`, 'presse'); }
  if (k === 'rival'){ const [j, c] = o; mg.affRival = M.saison; Object.assign(A, {j:j.id, club:c.id, q:r.choix(AFFAIRES.rival.q)});
    Q().message(M, `${nomJ(j)} et ${c.nom}`, `Sorcière Hebdo publie une confidence de ${nomJ(j)} : ${c.nom} est le club de ses rêves. Le vestiaire et les supporters n'en parlent plus que de ça.\n\nTu devras réagir à la prochaine conférence de presse.`, 'presse'); }
  mg.affaire = A; mg.affT = M.tic || 0; return A;
}
const remplirAff = (t, M, U) => String(t).replace(/\{c\}/g, U.nom).replace(/\{m\}/g, M.manager.nom);
function questionAffaire(M, x){
  const mg = M.manager, A = mg && mg.affaire, U = x.U; if (!A || !U) return null;
  const c = M.clubs[A.club], j = A.j ? M.joueurs[A.j] : null; if (!c || (A.j && !j) || (A.k === 'rival' && j.club !== U.id) || (A.k === 'venir' && j.club === U.id)){ delete mg.affaire; return null; }
  const derby = rivalite(M, U.id, c.id).type === 'derby', st = saisonTxt(M), rem = t => remplirAff(t, M, U).replace(/\{riv\}/g, c.nom).replace(/\{club\}/g, c.nom).replace(/\{coach\}/g, A.coach || '').replace(/\{j\}/g, j ? nomJ(j) : '').replace(/\{cit\}/g, A.cit ? remplirAff(A.cit, M, U) : '');
  const [media, journaliste] = MEDIAS[AFFAIRES[A.k].media], base = {k:'aff_' + A.k, affaire:true, media:remplir(media, x), journaliste, club:c.id, cible:j ? j.id : null};
  const R = (ton, t, fx, why, act, cr) => ({ton, t:rem(t), fx, ...(why ? {why} : {}), ...(act ? {act} : {}), ...(cr ? {cr} : {})});
  if (A.k === 'critique') return {...base, raison:`Prise de bec avec ${A.coach} (${st})`, q:rem(AFFAIRES.critique.q), r:[
    R('drole', 'Je l\'invite à prendre un thé à la buvette. Il verra que je ne mords pas.', derby ? {riv:-8, pr:2, supp:-1} : {riv:-8, pr:2}, derby ? 'Les supporters voulaient une vraie réponse au voisin.' : 'Tu désamorces : la tension retombe.'),
    R('ferme', 'Je respecte {coach}, mais je n\'ai pas de leçon à recevoir. On se parlera sur le terrain.', {riv:6, supp:2, eq:1}, 'Une réponse nette : tes joueurs et tes supporters apprécient.'),
    R('provocateur', 'Qu\'il s\'occupe de son équipe : vu ses résultats, il a du travail.', {riv:14, supp:derby ? 5 : 3, eq:1, rep:-0.3, pr:1}, 'Les tiens adorent. Le milieu, moins : la rivalité s\'envenime.'),
    R('calme', 'Je ne commente pas les propos des autres entraîneurs.', {riv:-3, pr:-1}, 'Les journalistes espéraient mieux, mais l\'affaire retombe.', null, {dip:-3, fla:-4})]};
  if (A.k === 'venir'){ const nP = NOM_POSTES[j.poste] || 'joueurs';
    return {...base, poste:j.poste, raison:`${nomJ(j)} veut rejoindre ${U.nom} (${st})`, q:rem(A.q), r:[
    R('accueillant', 'Ma porte lui est ouverte. Les bons joueurs sont toujours les bienvenus ici.', {riv:8, pr:2, poste:-3}, `Il sera plus facile à recruter. ${c.nom} n'apprécie pas, et tes ${nP} s'inquiètent.`, 'porte'),
    R('prudent', 'C\'est flatteur. Mais il appartient à {club}, et je respecte ça.', {rep:0.2, pr:1}, 'Il retient ta réponse : un peu plus facile à convaincre, sans froisser personne.', 'flatte'),
    R('froid', 'Je ne parle pas des joueurs des autres clubs.', {pr:-1}, 'Il se sent éconduit, et les journalistes restent sur leur faim.', 'froid')]}; }
  if (A.k === 'rival') return {...base, raison:`${nomJ(j)} rêve de ${c.nom} (${st})`, q:rem(A.q), r:[
    R('critique', 'Il porte le maillot de {c}. Qu\'il le respecte, ou qu\'il le rende.', {j:-8, supp:3, eq:1, riv:5}, 'Les supporters et le vestiaire apprécient la fermeté. Lui, beaucoup moins.', 'recadre'),
    R('drole', 'Moi, je rêvais d\'être attrapeur. On a tous nos rêves d\'enfant.', {pr:2, supp:-1}, 'L\'humour désamorce, mais les supporters auraient voulu plus de fermeté.', 'rire'),
    R('comprehensif', 'Je le comprends. S\'il veut partir, on en parlera, mais en attendant il joue pour nous.', {j:4, supp:-3}, `Il t'en sait gré, et ${c.nom} pourrait faire une offre au mercato. Les supporters grincent.`, 'porteRival'),
    R('exigeant', 'Il est sur la liste des transferts. Personne n\'est plus grand que le club.', {j:-6, supp:2, eq:-1}, 'Les supporters approuvent ; le vestiaire trouve la sanction dure.', 'vendre')]};
  return null;
}
const ACTIONS = {
  porte:(M, q) => { const j = M.joueurs[q.cible]; if (j){ j.reve = {club:M.manager.club, porte:1, s:M.saison}; j.avMg = borne((j.avMg || 0) + 15, -50, 50); } },
  flatte:(M, q) => { const j = M.joueurs[q.cible]; if (j){ j.reve = {club:M.manager.club, porte:0, s:M.saison}; j.avMg = borne((j.avMg || 0) + 8, -50, 50); } },
  froid:(M, q) => { const j = M.joueurs[q.cible]; if (j){ delete j.reve; j.avMg = borne((j.avMg || 0) - 10, -50, 50); } },
  recadre:(M, q) => { const j = M.joueurs[q.cible]; if (j){ j.reve = {club:q.club, rival:1, porte:0, s:M.saison}; j.avMg = borne((j.avMg || 0) - 10, -50, 50); } },
  rire:(M, q) => { const j = M.joueurs[q.cible]; if (j) j.reve = {club:q.club, rival:1, porte:0, s:M.saison}; },
  porteRival:(M, q) => { const j = M.joueurs[q.cible]; if (j){ j.reve = {club:q.club, rival:1, porte:1, s:M.saison}; j.avMg = borne((j.avMg || 0) + 8, -50, 50); } },
  vendre:(M, q) => { const j = M.joueurs[q.cible], U = M.clubs[M.manager.club]; if (j && U){ j.reve = {club:q.club, rival:1, porte:1, s:M.saison}; j.avMg = borne((j.avMg || 0) - 15, -50, 50); U.aVendre = U.aVendre || []; if (!U.aVendre.includes(j.id)) U.aVendre.push(j.id); } },
};
/* chaque semaine : saison nouvelle (les rivalités retombent), avis qui s'estompent, un peu de moral selon l'avis, affaire éventuelle */
function semaineAffaires(M, S){
  const mg = M.manager, U = mg && mg.club && M.clubs[mg.club]; if (!U) return;
  if (M.rivSaison == null) M.rivSaison = M.saison;
  if (M.rivSaison !== M.saison){ M.rivSaison = M.saison; for (const [k, e] of Object.entries(M.rivalites || {})){ e.i = Math.round(e.i * 0.7); if (e.i < 3) delete M.rivalites[k]; } }
  for (const j of Object.values(M.joueurs)){ if (j.avMg) j.avMg = Math.abs(j.avMg) < 0.5 ? 0 : Math.round(j.avMg * 0.97 * 10) / 10; if (!j.avMg) delete j.avMg; if (j.reve && j.reve.s < M.saison - 1) delete j.reve; }
  for (const id of U.effectif){ const j = M.joueurs[id]; if (j) j.moral = borne(j.moral + borne(avis(M, j) / 250, -0.3, 0.3), 5, 100); }
  if (mg.affaire && (M.tic || 0) - mg.affaire.t > 3) delete mg.affaire;
  if (mg.affaire || (S && S.type === 'sixn') || (M.tic || 0) - (mg.affT ?? -99) < 6) return;
  if (Q().hasard(Q().melange(M.graine, M.tic || 0, 'affaire?'))() < 0.15) nouvelleAffaire(M);
}

/* ---------- Contexte du match ---------- */
function contexte(M, X){
  const moi = X.joueur, adv = 1 - moi, mg = M.manager, U = !X.sixn && mg && mg.club ? M.clubs[mg.club] : null;
  const d = X.score[moi] - X.score[adv], vifMoi = X.vif === moi, vifAdv = X.vif === adv;
  const notes = Q().notesMatch(X), mien = id => X.perf[id] && X.perf[id].eq === moi;
  const joues = Object.keys(notes).map(id => M.joueurs[id]).filter(Boolean);
  const mes = joues.filter(j => mien(j.id)).sort((a, b) => notes[b.id] - notes[a.id]), siens = joues.filter(j => !mien(j.id)).sort((a, b) => notes[b.id] - notes[a.id]);
  const S = Q().semaine(M), x = {M, X, U, mg, moi, d, notes, res:Math.sign(d), vifMoi, vifAdv, sixn:!!X.sixn, domicile:moi === 0 && X.domicile, meteo:X.meteo,
    meteoNom:((D.METEOS[X.meteo] || {}).nom || '').toLowerCase(), adv:X.e[adv].nom, c:X.e[moi].nom, sc:`${X.score[moi]}–${X.score[adv]}`,
    top:mes[0], flop:mes.length > 1 ? mes[mes.length - 1] : null, topAdv:siens[0], fautes:X.stats[moi].fautes, penAdv:X.stats[adv].pen, rouges:(X.cartons || []).filter(c => c.eq === moi && c.c !== 'j').length,   // v158
    tournoi:D.LDN.nom, confiance:mg ? mg.confiance : 60};   // v106 : la Ligue des nations remplace le Tournoi des Six Emblèmes
  x.vifPerdu = d < 0 && vifAdv && X.score[moi] > X.score[adv] - EQ.points.vif;
  x.arrache = d > 0 && vifMoi && X.score[moi] - EQ.points.vif <= X.score[adv] - 30;   // mené d'au moins trois buts avant le vif d'or
  x.ecartButs = (X.stats[moi].buts - X.stats[adv].buts) * 10;
  const a = X.e[moi].A && X.e[moi].A[0]; x.attrapeur = a && M.joueurs[a] || null;
  const bl = (X.bless || []).find(b => b.eq === moi && M.joueurs[b.id]); x.blesse = bl ? M.joueurs[bl.id] : null;
  x.jeune = mes.find(j => j.age <= 20 && notes[j.id] >= 6.6 && j !== x.top) || null;
  if (U){
    const T = M.tables[U.ligue] && M.tables[U.ligue][U.id], forme = (T && T.forme || []).slice(), r = x.res > 0 ? 'V' : x.res < 0 ? 'D' : 'N';
    let n = 1; for (let i = forme.length - 1; i >= 0 && forme[i] === r; i--) n++; x.serie = n;
    const CL = Q().classement(M, U.ligue); x.rang = CL.findIndex(l => l.id === U.id) + 1; x.nClubs = CL.length;
    x.journee = S && S.journee || 0; x.derniere = Math.max(0, ...M.calendrier.map(s => s.journee || 0));
    if (mg.objectif){ x.vise = mg.objectif.vise; x.obj = mg.objectif.txt; }
    x.ouvert = C() && C().mercatoOuvert(S);
    const eff = U.effectif.map(id => M.joueurs[id]).filter(Boolean).sort((p, q) => Q().note20(q, q.poste) - Q().note20(p, p.poste));
    x.star = eff[0] || null;
    const riches = Object.values(M.clubs).filter(c => c.id !== U.id && c.rep >= U.rep + 6).sort((p, q) => q.rep - p.rep);
    x.riche = riches.length ? riches[Math.abs(Q().melange(M.graine, X.idMatch || 0, 'riche')) % Math.min(3, riches.length)].nom : null;
    x.supp = U.dom ? U.dom.supp : null; x.budget = U.budget;
    x.ambiance = H() ? H().ambiance(M, U) : 60; const mc = H() ? H().mecontents(M, U) : []; x.mecontent = mc[0] || null;
    x.appeles = U.effectif.filter(id => M.joueurs[id] && M.joueurs[id].inter).length;
    const p = root.QMG && root.QMG.profil ? root.QMG.profil(M) : null; x.finContrat = !!(p && p.contrat && p.contrat.fin <= M.saison && x.journee >= 10);
    for (let i = M.semaine; i < M.calendrier.length && !x.prochain; i++){
      const m = (M.calendrier[i].matchs || []).find(m => m.ligue !== 'sixn' && (m.dom === U.id || m.ext === U.id) && !m.res && m.id !== X.idMatch);
      if (m){ x.prochainId = m.dom === U.id ? m.ext : m.dom; x.prochain = M.clubs[x.prochainId].nom; }
    }
    x.ville = U.ville || U.nom;
    x.advId = X.e[adv].id; x.riv = M.clubs[x.advId] ? rivalite(M, U.id, x.advId) : null;   // v202
    x.rivNom = x.riv && x.riv.type === 'derby' ? 'le derby' : x.riv && x.riv.type === 'classique' ? 'le classique' : 'ce match de rivalité';
    x.rivProchain = x.prochainId ? rivalite(M, U.id, x.prochainId) : null;
  } else { x.serie = 0; x.ville = x.c; x.budget = 0; x.ambiance = 60; }
  x.deVille = (/^[aeiouyhéèêâîôûAEIOUYHÉÈÊÂÎÔÛ]/.test(x.ville) ? 'd\'' : 'de ') + x.ville;
  return x;
}
const remplir = (t, x, cible) => String(t).replace(/\{(\w+)\}/g, (s, k) => k === 'j' ? (cible ? nomJ(cible) : '') : k === 'nt' ? String(cible ? x.notes[cible.id] : '').replace('.', ',')
  : k === 'age' ? (cible ? cible.age : '') : k === 'n' ? x.serie : k === 'n2' ? x.appeles : k === 'm' ? (x.mg ? x.mg.nom : '') : k === 'rang' ? x.rang : x[k] != null ? x[k] : s);

/* ---------- La conférence ---------- */
function conference(M, X, n){
  if (X.presse) return X.presse;
  const x = contexte(M, X), r = Q().hasard(Q().melange(M.graine, X.idMatch || X.graine || 0, 'presse'));
  const k0 = x.res > 0 ? (x.arrache ? 'arrache' : x.ecartButs >= 150 && x.d >= 250 ? 'large' : 'victoire') : x.res < 0 ? (x.vifPerdu ? 'vifPerdu' : x.ecartButs <= -150 && x.d <= -250 ? 'lourde' : 'defaite') : 'nul';
  const choisis = [k0], medias = new Set([SUJETS[k0].m]);
  let pool = Object.entries(SUJETS).filter(([k, s]) => s.w && s.w(x) > 0);
  while (choisis.length < borne(n || 3, 1, 3) && pool.length){
    const tot = pool.reduce((t, [k, s]) => t + s.w(x) * (medias.has(s.m) ? 0.25 : 1), 0); let v = r() * tot, pick = pool[0];
    for (const p of pool){ v -= p[1].w(x) * (medias.has(p[1].m) ? 0.25 : 1); if (v <= 0){ pick = p; break; } }
    choisis.push(pick[0]); medias.add(pick[1].m);
    const cib = pick[1].cible ? pick[1].cible(x) : null;
    pool = pool.filter(p => p !== pick && !(cib && p[1].cible && p[1].cible(x) === cib) && !(pick[1].m === 'chicaneur' && p[1].m === 'chicaneur'));
  }
  const qs = choisis.map(k => {
    const s = SUJETS[k], cible = s.cible ? s.cible(x) : null, [media, journaliste] = MEDIAS[s.m];
    return {k, media:remplir(media, x), journaliste, cible:cible ? cible.id : null, visePasMoi:!!s.visePasMoi, club:s.club ? s.club(x) : null,
      q:remplir(s.q[Math.floor(r() * s.q.length)], x, cible),
      r:s.r.filter(a => !a[3] || a[3](x)).map(a => ({ton:a[0], t:remplir(a[1], x, cible), fx:a[2], ...(a[4] ? {why:a[4]} : {})}))};
  });
  X.presse = {qs, i:0, faits:[], fin:false, ctx:{c:x.c, adv:x.adv, m:x.mg ? x.mg.nom : '', sixn:x.sixn, res:x.res, rang:x.rang || 0, ambiance:x.ambiance ?? 60, crise:k0 === 'lourde' || (x.res < 0 && x.serie >= 3), serieV:x.res > 0 && x.serie >= 3}};
  /* v202 : l'affaire de la semaine (entraîneur rival, joueur qui rêve de venir ou de partir) passe en deuxième question */
  const qa = !x.sixn ? questionAffaire(M, x) : null; if (qa) X.presse.qs.splice(Math.min(1, X.presse.qs.length), 0, qa);
  /* v200 : les promesses passées sont rappelées avant les questions */
  for (const p of verifierPromesses(M, X, x)) X.presse.faits.push({q:p.q, media:'La Gazette du sorcier', ton:p.ok ? 'confiant' : 'franc', t:p.ok ? 'Je n\'ai qu\'une parole.' : 'Les circonstances ont changé.', puces:appliquer(M, X, p.fx, null), cible:null, poids:0, note:p.ok ? 'Promesse tenue.' : 'Promesse non tenue.'});
  if (!x.sixn && root.QMK && root.QMK.parole(M)){ X.parole = true; X.presse.parole = true; }   // v187
  return X.presse;
}
/* applique les effets, renvoie les puces [libellé, valeur, type] */
function appliquer(M, X, fx, cibleId, opts){
  const mg = M.manager, U = !X.sixn && mg && mg.club ? M.clubs[mg.club] : null, out = [];
  const ids = U ? U.effectif : [...['P', 'B', 'A', 'G'].flatMap(p => X.e[X.joueur][p] || []), ...(X.e[X.joueur].banc || [])];
  const eff = ids.map(id => M.joueurs[id]).filter(Boolean), cible = cibleId && M.joueurs[cibleId] && ids.includes(cibleId) ? M.joueurs[cibleId] : null;
  if (X.parole) fx = Object.fromEntries(Object.entries(fx).map(([k, v]) => [k, Math.max(0, v)]));   // v187 : élixir de belle parole (les Caves)
  const mor = (j, v) => { j.moral = borne(j.moral + v, 5, 100); };
  if (fx.eq){ for (const j of eff) mor(j, fx.eq); out.push(['Moral du groupe', fx.eq]); }
  if (fx.j && cible){ mor(cible, fx.j); out.push([nomJ(cible), fx.j]); }
  if (fx.aut){ for (const j of eff) if (j !== cible) mor(j, fx.aut); out.push([cible ? 'Les autres joueurs' : 'Moral du groupe', fx.aut]); }
  if (fx.conf && U){ mg.confiance = Math.round(borne(mg.confiance + fx.conf, 0, 100) * 10) / 10; out.push(['Président', fx.conf]); }
  if (fx.supp && U && U.dom){ U.dom.supp = borne(U.dom.supp + fx.supp, 0, 100); out.push(['Supporters', fx.supp]); }
  if (mg && mg.presse == null) mg.presse = 50;
  if (fx.rep && mg){ const v = fx.rep * (fx.rep > 0 ? 0.6 + mg.presse / 125 : 1); mg.rep = Math.round(borne(mg.rep + v, 1, 100) * 10) / 10; out.push(['Réputation', Math.round(v * 10) / 10]); }
  if (fx.pr && mg){ mg.presse = Math.round(borne(mg.presse + fx.pr, 0, 100)); out.push(['Presse', fx.pr]); }
  /* v202 : rivalité avec le club visé, inquiétude des joueurs du même poste, souvenir d'une réponse publique chez le joueur visé */
  if (fx.riv && U && opts && opts.club && opts.club !== U.id && M.clubs[opts.club]){ const v = ajouterRivalite(M, U.id, opts.club, fx.riv, fx.riv > 0 && opts.raison ? opts.raison : null); if (v) out.push([`Rivalité · ${M.clubs[opts.club].nom}`, v]); }
  if (fx.poste && U && opts && opts.poste){ const L = eff.filter(j => j.poste === opts.poste && j.id !== cibleId); for (const j of L) mor(j, fx.poste); if (L.length) out.push([`Tes ${NOM_POSTES[opts.poste] || 'joueurs'}`, fx.poste]); }
  if (cible && fx.j) cible.avMg = borne((cible.avMg || 0) + fx.j * 1.5, -50, 50);
  return out;
}
const NOM_POSTES = {P:'poursuiveurs', B:'batteurs', A:'attrapeurs', G:'gardiens'};
function repondre(M, X, idx){
  const P = X.presse; if (!P || P.fin) return null;
  const q = P.qs[P.i], a = idx >= 0 ? q.r[idx] : null, fx = a ? a.fx : idx === -2 ? QUITTER : PAS_DE_COMMENTAIRE;
  const aj = a ? ajuster(M, P, q, a.ton, fx) : {fx, note:''};   // v200
  const c0 = q.club && M.clubs[q.club], puces = appliquer(M, X, aj.fx, q.cible, {club:q.club, poste:q.poste, raison:q.raison});
  if (a){ const why = raisons(q, a, aj.fx, c0); if (why) aj.note = [why, aj.note].filter(Boolean).join(' ');   // v202 : chaque effet négatif est expliqué
    marquerCaractere(M, a.cr || CARAC_TON[a.ton]); if (a.act && ACTIONS[a.act]) ACTIONS[a.act](M, q); }
  if (q.affaire && M.manager) delete M.manager.affaire;
  if (a){ promettre(M, X, P, q, a.ton); const mg = M.manager; if (mg && a.ton !== 'evasif') mg.tons = [...(mg.tons || []), a.ton].slice(-9); }
  P.faits.push({note:aj.note, q:q.q, media:q.media, ton:a ? a.ton : 'evasif', t:a ? a.t : idx === -2 ? '(Tu quittes la salle de presse.)' : 'Pas de commentaire.', puces, cible:q.cible, poids:Object.values(fx).reduce((s, v) => s + Math.abs(v), 0)});
  P.i++;
  if (idx !== -2 && !P.rel && q.k !== 'relance'){ const pr = (M.manager && M.manager.presse) ?? 50, esq = !a || a.ton === 'evasif', h = Math.abs(Q().melange(M.graine, X.idMatch || 0, 'relance', P.i)) % 100;   // v200 : le journaliste insiste
    if ((esq && h < 70) || (pr < 35 && h < 40)){ P.rel = true; P.qs.splice(P.i, 0, {k:'relance', media:q.media, journaliste:q.journaliste, cible:null, q:RELANCE.q[h % RELANCE.q.length], r:RELANCE.r.map(([ton, t, fx]) => ({ton, t, fx}))}); } }
  if (idx === -2 || P.i >= P.qs.length) terminer(M, X);
  return puces;
}
function terminer(M, X){
  const P = X.presse; P.fin = true;
  if (X.parole && root.QMK) root.QMK.consommerParole(M);   // v187
  const mg = M.manager, cx = P.ctx, h = H() ? H().etat(M) : null;
  const marquant = P.faits.filter(f => f.ton !== 'evasif').sort((a, b) => b.poids - a.poids)[0] || P.faits[0];
  const L = TONS[marquant.ton][1], cible = marquant.cible && M.joueurs[marquant.cible];
  let titre = L[Math.abs(Q().melange(M.graine, X.idMatch || 0, marquant.ton)) % L.length].replace('{c}', cx.c).replace('{m}', cx.m).replace('{adv}', cx.adv).replace('{j}', cible ? nomJ(cible) : cx.c);
  const corps = `Après ${cx.c} – ${cx.adv}, en conférence de presse :\n\n` + P.faits.map(f => `${f.media} : « ${f.q} »\n— « ${f.t} »`).join('\n\n')
    + `\n\nRelation avec la presse : ${mg && mg.presse != null ? mg.presse : 50} / 100.` + (X.parole ? '\n\nÉlixir de belle parole : aucun faux pas.' : '');
  Q().message(M, `La Gazette du sorcier : ${titre}`, corps, 'presse');
  if (h){ h.presse = h.presse || {}; h.presse[X.idMatch || ('t' + (M.tic || 0))] = P.faits.map(f => f.ton); const ks = Object.keys(h.presse); for (const k of ks.slice(0, Math.max(0, ks.length - 30))) delete h.presse[k]; }
}
/* compatibilité : l'ancienne question unique */
function questionPresse(M, X){ const P = conference(M, X, 1), q = P.qs[0]; return {k:q.k, q:q.q, r:q.r.map((a, i) => [String(i), a.t])}; }

root.QMP = {ajuster, conference, repondre, contexte, TONS, SUJETS, MEDIAS, questionPresse,
  rivalite, ajouterRivalite, rivalitesDe, apresMatchRivalite, caractere, caracTexte, caracHTML, avis, avisTexte, facteurAvis, refusAvis, semaineAffaires, nouvelleAffaire, AFFAIRES};   // v202
})(typeof window !== 'undefined' ? window : globalThis);
