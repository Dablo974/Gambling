# Projet Gacha — Game Design Document
Version 0.5 — 29 décembre 2026 — document évolutif

## Vision
Un jeu de collection de personnages féminins adultes, avec une direction artistique anime suggestive mais non explicite. La motivation principale est de débloquer de nouveaux personnages, tenues, illustrations, dialogues et interactions. Les mini-jeux de hasard à monnaie virtuelle et la composition des équipes apportent la progression et la profondeur mécanique.

## Décisions prises ensemble
- Jeu strictement single-player, sans interactions entre joueurs. Une commercialisation à terme est souhaitée ; le modèle de monétisation est reporté. Plateforme web et interface responsive validées.
- Développement orienté vibe coding : l'agent de code doit pouvoir gérer intégralement le code ainsi que l'UI. Le créateur pourra fournir certains assets visuels. Privilégier des interfaces et configurations modifiables par code et tester automatiquement les parcours clés.
- Boucle centrale : jouer → obtenir de la monnaie virtuelle → tirer des personnages → améliorer les compositions et la collection → jouer.
- Quatre raretés : commune (revenu passif), rare et épique (supports), légendaire (débloque un mini-jeu associé).
- Une hôte et jusqu'à 3 supports ordonnés maximum par jeu ; les communes ne consomment pas de slot de support.
- Les supports possèdent un ou plusieurs modificateurs réutilisables dans différents jeux. Compatibilité par tags ; filtrer les personnages incompatibles lors de la composition.
- Activation automatique ; les effets s'appliquent dans l'ordre des slots pour une même étape de résolution, selon les événements compatibles. Pas de récursion arbitraire.
- Les jeux demandent très peu d'input : aucun après lancement, prédiction simple avant tirage, ou un choix simple après une première révélation. La stratégie repose sur les compositions et les synergies, non sur l'exécution.
- Les doublons sont accumulés par personnage. Lorsqu'un seuil est atteint, le joueur paie en monnaie virtuelle pour monter d'un niveau ; pas d'XP nécessaire. La progression débloque des tenues, illustrations, scènes et dialogues, et améliore la fonction du personnage.
- Commune : le niveau augmente le revenu passif. Rare/épique : le niveau améliore les modificateurs. Légendaire : le niveau débloque des paliers de mises plus élevés pour son jeu.
- L'argent des mini-jeux constitue la source principale de progression. Les revenus passifs servent principalement de filet de sécurité, pas de moyen dominant de progression.
- Mises prédéfinies par palier, avec montants accessibles croissants selon le niveau de la maîtresse de jeu. Des jeux de départ à faible mise restent disponibles ; les minimums peuvent augmenter pour les autres.
- 2 à 3 mini-jeux simples accessibles dès le départ sans dépendre des tirages ; les autres sont associés aux légendaires obtenues aléatoirement.
- Les jeux débloqués n'ont pas besoin d'une hiérarchie stricte de rentabilité ; ils peuvent se distinguer par leur risque et les synergies possibles.
- Le Gacha et les améliorations constituent les principaux postes de dépenses. Envisager des bannières avancées plus coûteuses, avec probabilités/pools différents et contenus exclusifs.
- Le fan service constitue la motivation de collection plutôt qu'une mécanique de simulation complexe.

## Hypothèses et propositions à valider
- Monnaie entièrement virtuelle, ni achetable avec argent réel pour jouer ni convertible en argent réel.
- 5 niveaux par personnage ; nombres de doublons et prix à équilibrer par rareté. Excédents et bannières ciblées à définir.
- Exemple de revenu d'une commune niveau 1 : 100 pièces par 6 h, capacité 200. Limiter éventuellement les communes actives (proposition : 3) et/ou le plafond global pour conserver le rôle de secours.
- Pas de budget de composition ni de traits de faction dans le premier prototype ; à réexaminer si utile.
- Prévoir une possibilité de récupération même à solde nul ; jeux d'entraînement sans mise.
- Progression garantie vers les légendaires et contenus essentiels en complément du hasard : à étudier.
- Les anciens jeux restent pertinents grâce aux compositions spécialisées et aux différences de style, pas uniquement à leur rendement.

## Catalogue initial proposé (à valider)
Les règles détaillées, barèmes provisoires, modificateurs et espérances exactes figurent désormais dans MINIGAMES.md ; le script calcul_esperances.py permet de les reproduire.
Les trois jeux de départ seraient accessibles gratuitement (hôtes de départ hors pool légendaire, ou jeux intégrés) ; le mode précis d'attribution reste à décider. Les cinq jeux suivants sont des exemples de mini-jeux liés aux légendaires. Les noms et les versements ne sont pas définitifs.

| Jeu | Accès | Interaction | Résolution | Tags |
|---|---|---|---|---|
| Duel de dés | Départ | Automatique | Chaque camp lance un d6 ; le plus haut gagne, égalité = mise rendue. | DICE, DUEL |
| Pile ou face | Départ | Prédiction | Choisir pile ou face ; un tirage détermine l'issue. | COIN, PREDICTION |
| Carte supérieure | Départ | Choix simple | Une carte adverse visible ; choisir l'une de deux cartes face cachée ; la valeur la plus haute gagne, égalité = remboursement. | CARDS, DUEL, CHOICE |
| Triple Dice | Légendaire | Automatique | Trois d6, somme et bonus de combinaisons ; barème de score à convertir en versements. | DICE, DICE_COMBINATION, SCORE |
| Roue des fortunes | Légendaire | Automatique | Une roue à secteurs de valeurs de retour différentes ; poids explicites. | WHEEL, MULTIPLIER |
| Le Nombre mystère | Légendaire | Prédiction | Choisir un nombre de 1 à 10 ; tirage uniforme ; gain exact ou gain moindre si distance 1, sans bouclage. | NUMBER, PREDICTION |
| Les Trois Coffres | Légendaire | Choix simple | Trois coffres mélangés contiennent des multiplicateurs distincts ; choisir un coffre, recevoir sa valeur. | REVEAL, CHOICE, MULTIPLIER |
| Les Trois Cartes | Légendaire | Automatique | Tirer trois cartes d'un paquet standard sans remise, combinaison (paire, brelan, suite, etc.) selon le barème de MINIGAMES.md. | CARDS, CARD_COMBINATION, SCORE |

## Système des effets et des tags
- Tags de matériel : DICE, CARDS, COIN, WHEEL, NUMBER ; tags de capacités : DUEL, PREDICTION, CHOICE, REVEAL, SCORE, MULTIPLIER, DICE_COMBINATION, CARD_COMBINATION ; tags transversaux : BET, REWARD.
- Chaque jeu annonce les tags et les événements qu'il supporte. Un modificateur déclare ses tags requis et, si nécessaire, ses préconditions (p. ex. nombre de dés). Un personnage est sélectionnable si au moins un de ses modificateurs est compatible ; montrer lesquels sont actifs.
- Exemples : relancer le plus petit dé (DICE), révéler une option (CHOICE/REVEAL si le jeu propose une révélation partielle), rapprocher un écart de cible (NUMBER), augmenter un score (SCORE), rembourser une partie de la mise perdue (BET).
- Un effet ne peut pas inventer une décision supplémentaire. Pour les jeux à choix, l'information révélée aide l'unique décision autorisée ; pour les jeux automatiques, ne pas introduire de choix manuel.
- Résoudre dans les phases naturelles du jeu (tirage, modification, révélation/choix si pertinent, évaluation, versement). Ordre des slots à l'intérieur d'une phase ; tester les synergies et anti-synergies.
- Pas de versement ou de multiplicateur définitif sans simulation des combinaisons de supports. Retour brut = mise incluse ; bénéfice net = retour brut − mise. Tester espérance, dispersion, risque de ruine virtuelle, durée jusqu'aux améliorations, stratégies dominantes.
- Durée cible proposée : 3–15 secondes, avec accélération éventuelle des animations.

## Architecture et distribution — décision validée et choix techniques de référence
- Application web 2D centrée sur l'UI : TypeScript, React, Vite (validés) ; CSS/Motion pour les animations ; Zustand pour l'état d'interface ; schémas JSON validés avec Zod ; Vitest et Playwright pour les tests. Moteur TypeScript pur indépendant du rendu et de la persistence.
- Développer et tester dans le navigateur avec interface responsive mobile/tablette/desktop. Distribution web statique ; pas d'Electron ni de packaging desktop au MVP.
- Jeu local-first, sauvegarde versionnée derrière une interface de persistance ; pas de serveur, compte, réseau joueur ou paiement dans le MVP. Ajouter une couche d'accès au contenu/licences plus tard si la distribution et le modèle économique le justifient.
- Monétisation à décider après prototype ; aucun paiement ni compte dans le MVP. Modèle possible à étudier : achat du jeu ou extension à contenu déterminé. La monnaie de jeu reste entièrement virtuelle, ni achetable pour miser ni convertible ; vérifier les exigences de distribution avant commercialisation. Le stockage est local au navigateur ; fonctionnement hors connexion après fermeture non garanti sans PWA.
- L'équilibrage détaillé n'est pas un préalable au développement ; conserver les valeurs provisoires de MINIGAMES.md et déplacer les paramètres dans des configurations. Priorité au prototype jouable et au simulateur sans UI.

## À définir ultérieurement
- Structure et probabilités du Gacha, doublons requis par niveau, excédents.
- Économie : coûts, gains, revenu passif exact, paliers, plafonds, récupération gratuite, équilibrage et dépenses de fin de jeu.
- Direction artistique et univers définitifs, contenu, modèle de monétisation ultérieur (sans mise réelle). L'interface et l'architecture sont cadrées par les documents techniques.
- Valider les règles et tables de versement proposées dans MINIGAMES.md ; liste de personnages et plan de production.

## Prochaine étape
Démarrer le développement selon IMPLEMENTATION_PLAN.md. L'architecture, les contrats de données et l'UI sont décrits dans TECHNICAL_ARCHITECTURE.md, DATA_MODELS.md et UI_SPEC.md. AGENTS.md est le point d'entrée de l'agent de code. Les barèmes de MINIGAMES.md et paramètres initiaux de DATA_MODELS.md restent provisoires ; aucun équilibrage complet requis avant le prototype. CASE_STUDY_TRIPLE_DICE.md est un laboratoire historique d'effets, pas le barème de production.

