# Pronos entre amis (v50, module d'essai ; v55 : mode partagé branché ; v56 : présentation « fun » ; v60 : paris en crédits fictifs ; v63 : reconnexion)

Résultats : fichiers de la tâche Sport (toutes les 30 min les soirs et le week-end depuis la v67, sinon toutes les 2 h) ; points et paris réglés 15 à 45 min après la fin du match.
Page `pronos.html` : tuile « Pronos » de l'accueil (pastille : pronos à faire cette semaine) et bouton trophée en haut de la page Sport (v66). Lien à partager : `https://zyavo.github.io/iPhone-Dock/pronos.html?groupe=CODE`
(bouton de partage en haut de la page une fois inscrit).

## Serveur en service (v55)
Appli web Apps Script du **compte Google perso** de Yoann (tableur « Pronos KiosK », déploiement `v55`) :
`https://script.google.com/macros/s/AKfycby6vzzsVzPJ8DuTBqexvEqGBnqMGZy2Os5RU5DDvTxEAvUwFlbH9S9StR2nVjpLuGCLug/exec`
v65 : l'adresse est dans le classeur, onglet **Pronos** (« Adresse du serveur » et « Compte GitHub » = ZyAvo). La page la lit par `Noyau.pronos.serveur()` (`noyau.js`).
Une copie du dépôt reprend ce classeur, mais sous un autre compte GitHub l'adresse est ignorée : simulation (rien n'arrive dans ton tableur). Tant que ton classeur n'a pas l'adresse,
ton dépôt (et lui seul) utilise l'adresse de secours écrite dans `noyau.js`. La page État dit d'où vient l'adresse (« Pronos entre amis »).
Adresse publique (lisible dans la page) : risque = faux joueurs dans le tableur, sans accès au reste du compte Google.

## Compte sur plusieurs appareils (v63)
- **Tes appareils** : l'identité (groupe, pseudo, code, avatar) passe par la synchro chiffrée (partie « prefs »). Un appareil où la synchro est activée retrouve le compte tout seul ;
  synchro verrouillée : la page Pronos demande le code d'Investissements. Une nouvelle identité (changer de joueur puis se connecter) part sur tous tes appareils.
- **Lien de reconnexion** (amis, nouveau site après un renommage) : `pronos.html?groupe=CODE&pseudo=PSEUDO`, jamais le code. Pronos › Classement › Mon profil › choisir le joueur › Partager le lien.
  Le formulaire « Bon retour » ne demande que le code ; il ne crée pas de compte (faute de frappe → « pseudo ou code incorrect ») et garde l'avatar.

## Accueil (v62)
À chaque ouverture (lien d'invitation ou dock) : accueil avec trois cartes, **Pronos**, **Paris**, **Règles** (la page des règles reprend tout ce qui suit, en clair pour les amis).
Un invité non inscrit voit la carte Règles et le formulaire.

## Matchs en cours (v73)
- Dès le coup d'envoi, la carte montre le **vrai score** (minute ou « Mi-temps » à gauche) et, dessous, ton prono avec les points qu'il rapporterait si le
  match s'arrêtait là (« pour l'instant »). Les pronos des autres apparaissent en pointillé tant que c'est provisoire.
- NBA, NFL : le score et si ton vainqueur **mène** ou **est mené**. Paris : le score et si ton pari **gagne** ou **perd** pour l'instant.
- Le score vient d'ESPN, relu toutes les minutes quand la page est ouverte. Le classement, lui, ne compte que les matchs terminés (mis à jour par la tâche Sport).

## Points (v62 : rugby)
- **Foot** : score exact 3, bon résultat (vainqueur ou nul) 1, sinon 0.
- **Rugby** (compétition à identifiant ESPN sans point : Top 14…) : bon résultat 1 ; parmi les joueurs qui ont le bon résultat, le plus proche du score prend 3
  (plus petite somme des écarts |dom − réel| + |ext − réel| ; ex æquo : 3 chacun ; seul à avoir le bon résultat : 3). Calculé dans la page (`points`), d'après les pronos du match.
- Badge « 🎯 +3 · le plus proche » en rugby ; stats et trophée Sniper : « pronos à 3 points ».

## Pseudos trop proches (v236, Code.gs v236)
- Inscription refusée (`existe`) si un joueur du groupe ne diffère que par un accent, une majuscule, un espace ou un tiret. `toutRegler` montre tout de suite une correction faite à la main dans le classeur.
- **Mise en place** : Apps Script : remplacer tout `Code.gs`, Enregistrer, Déployer › Gérer les déploiements › ✏️ › Version : Nouvelle version › Déployer. Contient la v235.

## Serveur rapide (v235, Code.gs v235)
- Les pronos sont gardés sur le téléphone puis envoyés ensemble (`parierLot`) ; les matchs finis sont réglés toutes les 30 min par `relancerTaches` (fonction `entretien`).
- **Mise en place** : 1. déposer le lot v235 ; 2. Apps Script : remplacer tout `Code.gs`, Enregistrer, Déployer › Gérer les déploiements › ✏️ › Version : Nouvelle version › Déployer (l'adresse ne change pas). Le déclencheur de `relancerTaches` déjà posé suffit.
- Contrôle : exécuter `relancerTaches` depuis l'éditeur ; le journal liste les tâches lancées.

## Rangement des pronos (v192, Code.gs v192)
- **Pronos** : matchs à venir et terminés depuis moins de 48 h. **Récents** : pronos réglés depuis plus de 48 h, gardés 45 jours (onglet Résultats de la page, clôture du mois). **Archives** : au-delà de 45 jours, une fois le mois clôturé ; plus jamais lus, gardés pour mémoire.
- Tri chaque nuit vers 4 h : exécuter `installerRangement` une fois depuis l'éditeur (pose le déclencheur et range tout de suite). `ranger` peut aussi se lancer à la main.
- Ne pas trier ni supprimer de lignes à la main dans ces onglets ; l'Historique reste la référence des classements.

## Onglet plein (v192, Code.gs v192)
- Le script écrit chaque nouvelle ligne juste sous la dernière remplie. Si l'onglet n'a plus de ligne vide (par exemple après la suppression d'une ligne à la main), les versions d'avant la v192 n'enregistraient plus aucun nouveau prono ; la v192 ajoute 200 lignes toute seule.
- Pour retirer un prono à la main : effacer le contenu de la ligne plutôt que supprimer la ligne.
- Mise en place : coller `outils/pronos/Code.gs` v192, Enregistrer, Déployer › Gérer les déploiements › ✏️ › Version : Nouvelle version › Déployer.

## Résultats sans la tâche Sport (v180, Code.gs v180)
- GitHub saute parfois les passages programmés de la tâche Sport pendant des heures. Désormais un match commencé reste dans « À pronostiquer »
  (« ⏳ Résultat en attente ») jusqu'à son résultat (48 h au plus) ; la page lit le score final chez ESPN et le garde sur l'appareil, puis le match passe dans Résultats.
- Le serveur demande lui aussi à ESPN les résultats manquants (2 h 30 après le coup d'envoi) : points, paris et combinés réglés sans attendre la tâche Sport.
- Mise en place : coller `outils/pronos/Code.gs` v180, Enregistrer, Déployer › Gérer les déploiements › ✏️ › Version : Nouvelle version › Déployer.
- v181 : la relance couvre aussi le Programme TV ; la liste des tâches relancées est dans `outils/relances.json` (modifiable par un lot, sans redéployer).
- Facultatif, relance des tâches Sport et Actus : jeton GitHub à grain fin (dépôt iPhone-Dock seulement, « Actions : Read and write ») dans
  ⚙️ Paramètres du projet › Propriétés du script › `GH_JETON`, puis exécuter `installerRelance` une fois depuis l'éditeur (autorisations).

## Points réglés par le serveur et historique des mois (v154, Code.gs v154)
- Avant : le serveur ne gardait que les pronos ; points et classements étaient calculés par la page sur les matchs qu'elle charge (45 jours). Un fichier de la tâche Sport vidé (Ligue des nations, 18/11/2026) faisait disparaître des points, et la « Saison » ne couvrait que 45 jours.
- Onglet **Pronos**, colonnes H à L ajoutées toutes seules : `coup d'envoi` (noté dès le prono), `score dom`, `score ext`, `points`, `réglé le`. Réglage à chaque ouverture de la page (action `etat`), avec les règles de la page (`pointsDe`). `-` en points : match annulé, pas compté. Une ligne réglée ne bouge plus.
- Onglet **Historique** : une ligne par mois, groupe, joueur et jeu (`base` ou `plus`) : points, exacts, justes, pronos, rang, clôturé le. Un mois est clôturé quand tous ses pronos sont réglés, au plus tard 3 jours après sa fin (mois du coup d'envoi, heure de Paris). On peut corriger une ligne à la main : la page lit l'Historique tel quel.
- Onglet **Tableau** (lecture seule, réécrit à chaque clôture) : par groupe et par jeu, joueurs en colonnes, mois en lignes, total.
- `etat` renvoie en plus `res` (résultats des matchs réglés pas encore clôturés : la page les compte même s'ils ne sont plus dans ses fichiers), `histo` (mois clôturés) et `debut` (début de saison, juillet). Page : « Saison » = mois clôturés depuis juillet + mois pas encore clôturés ; « 📜 Mois précédents » (podium de chaque mois) sous le classement de la saison.
- Mise en place : coller `outils/pronos/Code.gs` v154, Enregistrer, Déployer › Gérer les déploiements › ✏️ › Version : Nouvelle version › Déployer. Facultatif : lancer `toutRegler` depuis l'éditeur pour remplir tout de suite les colonnes et les onglets (sinon, à la première ouverture de la page). Une page v154 avec un ancien Code.gs marche comme avant.

## Présentation (v56)
- **À pronostiquer** : en-tête (avatar, rang du mois, compte à rebours du prochain coup d'envoi, barre « pronos faits / matchs ouverts »), matchs par jour puis
  par compétition (logo de la compétition, sinon ⚽/🏉 ; n° de journée), logos des équipes (`t.logo`, sinon logo ESPN foot d'après l'identifiant ; repli : pastille
  colorée), score au clavier (toucher le chiffre) ou avec − / + (un seul côté touché : l'autre passe à 0), « x/y amis ont joué » (serveur v56).
- **Résultats** : bilan du mois, score réel, ton prono + badge (🎯 +3, ✓ +1, ✗ 0), pastilles des amis ; confettis + message à la première vue d'un score exact
  de moins de 4 jours (`pronos:fete` ; la première visite retient sans fêter).
- **Classement** : podium, ▲▼ depuis la dernière journée (classement sans le dernier jour joué), stats (🎯 exacts, ✓ %, 🔥 série), trophées de la période
  (🎯 Sniper, 🔥 En feu ≥ 2, 💪 Assidu, 🐢 Lanterne rouge dès 3 joueurs), Mon profil (changer d'avatar, changer de joueur).
- **Avatars** : « emoji|n° de couleur » (16 emojis, 8 couleurs) choisis à l'inscription ; sans avatar enregistré, tirage stable d'après le pseudo.
- **Photo de profil (v69)** : Mon profil › « 📷 Choisir une photo » ; réduite à un carré 128 × 128 (le centre de l'image) avant l'envoi, elle remplace l'emoji pour tout le groupe.
  Gardée dans l'onglet Joueurs (colonnes F et G) ; chaque appareil la télécharge une fois. « Retirer la photo » remet l'emoji. Il faut le Code.gs v69.
- **v70** : toucher son avatar (en haut) ouvre Mon profil. Serveur injoignable : la page montre le dernier état connu du groupe, avec sa date.
  Données : `donnees/sport/pronos.json`, préparé par la tâche Sport (4 fois plus léger que les fichiers de saison, lus en secours).
- **Forme et classement des équipes (v69)** : interrupteur en haut de « À pronostiquer » et des paris du jour, masqué par défaut : rang, points et 5 derniers matchs sous chaque équipe
  (NBA, NFL : bilan et place dans la conférence).
- Serveur v55 : la page marche (pas d'avatars des autres ni de « qui a joué » ; changer d'avatar → message « serveur à mettre à jour »).

## Mode compact (v77)
À pronostiquer, Résultats et Paris du jour : un match par ligne (score à saisir sur la ligne, cotes 1 / N / 2), le détail s'ouvre à l'appui. Bouton Compact / Détaillé, gardé sur l'appareil.

## Paris combinés (v77, Code.gs v77)
De 2 à 8 matchs du jour dans un seul pari, onglet « 🧩 Combiné » des paris : les cotes se multiplient. Tout juste : mise × cote totale (arrondi). Un match faux : mise perdue. Match reporté ou annulé : retiré du calcul ; tous annulés : remboursé. Modifiable ou annulable jusqu'au premier coup d'envoi. Sélections des autres visibles match par match, au coup d'envoi. Dans le classement : un pari comme un autre pour les crédits, colonne Comb. (gagnés / joués) et tuile « Plus gros combiné ».

## Paris en crédits fictifs (v60, onglet « Paris »)
Jeu entre amis **sans argent** : les crédits ne s'achètent pas, ne s'échangent pas, ne valent rien ; aucun lot réel, aucun lien vers un site de paris.
- **Crédits** : 100 au début de chaque mois (mois du coup d'envoi, heure de Paris) ; podium du mois fini (joueurs ayant parié au moins une fois ; égalité : ordre alphabétique) :
  +20 / +10 / +5 au départ du mois suivant. À 0 (et rien en jeu) : plus de pari jusqu'au 1ᵉʳ. **Général** : cumul des soldes de fin de mois (mois joués).
- **Pari** : simple 1 / N / 2, un par match, mise entière de 1 au solde disponible, modifiable ou annulable jusqu'au coup d'envoi. Ouvert dès qu'il y a la cote du matin (le jour du match,
  vers 8 h ; compétitions de la tâche Cotes : 5 grands championnats, 3 coupes d'Europe et, depuis la v78, Ligue des nations ; pas de rugby). Cote figée = moyenne des sites du relevé « matin » (`donnees/cotes/cotes.json`).
- **Règlement** (serveur, à chaque appel `paris` ou `miser`) : score final de `jours.json` / `passe.json` (sinon fichier de la compétition) ; gain = arrondi(mise × cote), 0 si perdu ;
  match reporté ou annulé depuis plus d'un jour : remboursé. Paris des autres visibles au coup d'envoi (avant : seulement qui a parié).
- **Onglet Paris** du tableur : groupe, pseudo, match, ligue, choix (h/d/a), mise, cote, le, mois, dom, ext, coup d'envoi, gain (vide = en cours).
- **v61 (serveur seul)** : `appendRow` lit les valeurs comme une saisie au clavier : « 2026-11 » devenait une date même en colonne texte (pari non compté, « Invalid Date »).
  Lignes écrites par `setValues` (`ajouter`) ; mois d'un pari = mois du coup d'envoi (colonne L, `moisL`), les lignes déjà abîmées restent comptées.
- Serveur : actions `miser` (`choix` vide = annuler) et `paris` (soldes du mois, podiums, général, cotes du jour, paris, qui). Simulation : pas de paris (message).

## Mode simulation (sans serveur)
Sans adresse de serveur, tout reste sur l'appareil (clé `pronos:sim`) : 3 amis fictifs (Lucas, Inès, Théo) avec des pronos tirés au hasard,
vrais matchs et vrais résultats (Ligue 1, Top 14, Ligue des champions ; 7 jours à venir, 45 jours passés). Classement › « Simuler mes pronos passés »
remplit tes pronos sur les matchs déjà joués pour voir le classement ; « Tout effacer » repart de zéro.

## Passer en mode partagé (Google Sheets + Apps Script, gratuit)
1. Créer un Google Sheets vide « Pronos KiosK ».
2. Extensions › Apps Script : remplacer le contenu par `outils/pronos/Code.gs`, enregistrer.
3. Choisir la fonction **verifier** (menu à côté de Exécuter, sinon c'est `doPost` qui tourne) › Exécuter › Examiner les autorisations ›
   « Google n'a pas validé cette application » : Paramètres avancés › Accéder à … (non sécurisé) › Autoriser. Journal : « N matchs trouvés sur … ».
4. Déployer › Nouveau déploiement › type « Application Web » : exécuter en tant que **moi**, accès **Tout le monde** → copier l'adresse
   `https://script.google.com/macros/s/…/exec` (pas l'adresse `script.googleusercontent.com/macros/echo…` vue après ouverture : temporaire).
   Vérifier en fenêtre privée : `{"ok":true,"service":"pronos"}`.
5. Mettre cette adresse dans l'onglet Pronos du classeur (« Adresse du serveur »), avec ton pseudo GitHub (« Compte GitHub »), puis déposer le classeur.
Modifier le script ensuite : Déployer › Gérer les déploiements › crayon › Version : **Nouvelle version** › Déployer (l'adresse /exec ne change pas).
Les onglets Joueurs et Pronos se créent au premier usage (ou par `verifier`) ; tu peux les lire et corriger dans le tableau (le code des joueurs n'y est qu'en empreinte).
v55 : colonnes groupe, pseudo, match, ligue au format texte et comparaisons en texte (sinon un groupe « 2026 » devenait un nombre : doublons, « mauvais code »).
v56 : colonne E `avatar` de Joueurs (ajoutée toute seule à un onglet existant), action `avatar`, `etat` renvoie aussi `avatars` et `qui` (pseudos ayant pronostiqué un match pas commencé, sans le score).
Page : bandeau si le serveur ne répond pas ; « code non reconnu » → retour à l'inscription ; Classement › « Changer de joueur ou de groupe » (oublie l'identité sur l'appareil).

## Règles
Score exact 3 points, bon résultat (vainqueur ou nul) 1 point. Prono modifiable jusqu'au coup d'envoi (vérifié par le script avec les horaires
publiés par la tâche Sport) ; pronos des autres visibles une fois le match commencé. Classement du mois et de la saison, calculé par la page.
Compétitions (v68 : Ligue 1, Premier League, Top 14, Ligue des champions ; v79 : Ligue des nations, Championnat des nations de rugby ; « Pronos en plus » au choix de chaque joueur, classement à part : Liga, Serie A, Bundesliga, Ligue Europa, Ligue Conférence, NBA, NFL — `Noyau.pronos.extras()` et `EXTRAS` dans Code.gs) : `Noyau.pronos.ligues()` (`noyau.js`, page et pastille de l'accueil) et `LIGUES` dans Code.gs (à garder identiques : un match d'une compétition absente de Code.gs est refusé, `err:'match'`).
Gratuit, entre amis, sans mise ni gain : rester hors des jeux d'argent (pas de droit d'entrée, pas de lot).

## Renommage du dépôt (iPhone-Dock → kiosk)
- `Code.gs` : changer `SITE` (`https://zyavo.github.io/kiosk/`), puis Gérer les déploiements › Nouvelle version (adresse /exec inchangée, rien à refaire dans le dock).
  Sans ça, le serveur ne lit plus les horaires : tous les pronos sont refusés (« Match pas encore connu du serveur »).
- Lien d'invitation : construit à partir de l'adresse de la page, il suit tout seul. Mais l'ancien site ne répond plus : renvoyer le lien aux amis.
  v63 : envoyer à chacun son **lien de reconnexion** (Mon profil › choisir l'ami › Partager le lien) : il n'a plus qu'à taper son code.
  Le Sheets garde joueurs et pronos ; sur un nouveau site, chacun se reconnecte avec le même groupe, pseudo et code.

## Partager avec des amis et rappels (v72)
- **Inviter** : bouton de partage en haut des Pronos. Le message donne le lien, le code de groupe et rappelle que c'est un jeu entre amis, gratuit et sans argent.
- **Installer** : la page explique comment mettre les Pronos sur l'écran d'accueil (iPhone : Safari › Partager › « Sur l'écran d'accueil » ;
  Android : bouton « Installer » de Chrome, ou menu ⋮ › « Installer l'application »). Installée depuis la page Pronos, l'appli s'appelle « Pronos »
  et s'ouvre directement sur les Pronos (`manifest-pronos.json`). Sur iPhone, l'appli de l'écran d'accueil a sa propre mémoire : on s'y reconnecte
  (groupe, pseudo, code).
- **Rappels** : Mon profil › 🔔 Rappels › « Me prévenir sur cet appareil ». Le matin s'il reste des pronos à faire dans la journée, puis environ une heure
  avant un match pas pronostiqué (compétitions des Pronos, et « en plus » si activées). iPhone : iOS 16.4 ou plus, Pronos installés sur l'écran d'accueil.
  Pas dans l'appli KiosK d'essai (vue web iOS).

### Mise en place des rappels (une seule fois)
1. Apps Script : coller `outils/pronos/Code.gs` v72, Enregistrer, puis Déployer › Gérer les déploiements › ✏️ › Version : Nouvelle version › Déployer.
2. Sur l'ordinateur, ouvrir `https://<compte>.github.io/<dépôt>/outils/cles-notifications.html` › « Créer les clés » (trois valeurs, créées dans la page).
3. GitHub › Settings › Secrets and variables › Actions › New repository secret : `PUSH_PUBLIC`, `PUSH_PRIVE`, `PRONOS_CLE`.
4. Apps Script › ⚙︎ Paramètres du projet › Propriétés du script › Ajouter : `CLE_TACHE` = la valeur de `PRONOS_CLE`.
5. Déposer à la main `.github/workflows/rappels-pronos.yml`, puis Actions › « Rappels des pronos » › Run workflow (publie la clé publique,
   en ligne à la publication suivante, un quart d'heure environ).
6. Chaque joueur active les rappels dans Mon profil.
Contrôle : le journal de la tâche donne le nombre d'appareils abonnés et de rappels envoyés ; « Rappels pas encore en place » = secrets absents ;
« clé refusée » = `CLE_TACHE` différente de `PRONOS_CLE`. Onglet « Abonnements » du Google Sheets : un appareil par ligne (supprimer une ligne = plus de rappels sur cet appareil).
