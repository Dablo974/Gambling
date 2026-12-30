# Projet Gacha — Mini-jeux et catalogue de modificateurs
Version 0.1 — 29 décembre 2026 — spécification chiffrée proposée, à tester.

## 1. Conventions communes
- Monnaie exclusivement virtuelle, non achetable pour miser et non convertible en argent réel.
- Trois jeux de départ : Duel de dés, Pile ou face, Carte supérieure. Cinq jeux liés aux légendaires : Triple Dice, Roue des fortunes, Nombre mystère, Trois Coffres, Trois Cartes.
- L'hôte détermine les paliers de mises, pas les probabilités de base. Trois supports différents maximum, choisis et ordonnés avant le lancement. Un support peut avoir plusieurs modificateurs compatibles ; les exemples ci-dessous sont des briques individuelles, pas des personnages ni des designs.
- Une partie dure idéalement 3–15 s. Aucun choix récurrent : au plus une prédiction ou une sélection. Le choix de mise et de composition ne compte pas comme décision en cours de partie.
- Une fois la mise B débitée, le jeu verse B × R ; R est le multiplicateur de retour brut, mise comprise. Le résultat net est B × (R − 1). R=1 rembourse ; R=0 perd tout ; R=2 double la mise. Aucun résultat n'entraîne une perte supérieure à B.
- Les espérances sont calculées sans arrondi intermédiaire, en centièmes/dix-millièmes de pièce ou rationnels ; afficher les décimales utiles. Avant production, décider d'une précision du portefeuille et mesurer l'effet de l'arrondi sur les petites mises.
- Espérance nette par unité de mise : E[R] − 1 = somme(p_i × R_i) − 1. Écart-type normalisé : sqrt(E[R²] − E[R]²). Probabilité de perte nette : P(R<1), distincte de la probabilité de perdre toute la mise : P(R=0).
- Cible proposée : environ +2 % sans support, +5–12 % avec un support, +10–25 % avec trois supports (pas un plafond absolu). Pas d'ajustement secret du RNG selon la richesse du joueur. Les probabilités des tirages et effets sont affichées.
- Mises et recettes de Gacha restent à équilibrer ensemble en testant la progression sur plusieurs parties et sessions ; l'espérance ne garantit pas un bénéfice à court terme.

### Résolution commune
1. Mise, composition, choix de prédiction si applicable ; verrouiller la composition.
2. Tirage initial / initialisation des résultats cachés. Ne pas redéfinir après le choix du joueur.
3. Effets de révélation précédant l'unique choix éventuel ; tous les choix disponibles restent identifiables.
4. Si nécessaire, choix unique du joueur. Aucun support n'ajoute un choix manuel.
5. Relances et transformations dans les phases prévues par le jeu, selon l'ordre des slots pour les effets d'une même phase. Chaque effet se tente une seule fois, une relance ne réinitialise pas les phases ; les nouveaux résultats sont acceptés sauf effet indiquant le contraire.
6. Évaluation du résultat final, calcul du score/combinaison s'il y a lieu, application du barème.
7. Modificateurs de versement puis règlement. Un modificateur lit l'état courant ; journaliser la valeur avant/après, le déclenchement et RNG injecté. Pas de récursion.
- Pour chaque modificateur, compatibilité = tags et préconditions (p. ex. nombre de dés >=3, présence de deux options cachées). Une équipe peut intégrer un support si au moins un de ses effets est compatible. Les incompatibles restent désactivés et identifiés.
- Un effet de révélation peut servir plusieurs jeux, mais doit utiliser les données exposées par le jeu. Les résultats cachés restent invisibles sauf révélation explicite. Pour égalité dans un choix automatique (plus bas/haut), retenir la première option selon l'ordre initial.
- Unités des chances : 20 % = probabilité de déclenchement, pas +20 points de pourcentage de chance de victoire. Tirages de déclenchement indépendants, sauf règle contraire.
- Rare/épique sont des suggestions à équilibrer ; les valeurs décrivent le niveau 1. Ne pas supposer que la rareté représente une puissance strictement supérieure.

## 2. Modificateurs transversaux (catalogue V1)
| ID | Rareté suggérée | Phase | Tags / condition | Effet niveau 1 |
|---|---|---|---|---|
| G01 Filet | Rare | Versement | REWARD, R<1 | R ← R + 0,10 × (1−R). Rembourse 10 % du manque à gagner par rapport à la mise initiale. |
| G02 Prime | Rare | Versement | REWARD, R>1 | R ← R + 0,05 × (R−1). Ajoute 5 % du bénéfice net, pas du retour brut. |
| G03 Assurance | Épique | Versement | REWARD, R=0 | 10 % de chance de remplacer R par 1. |
| G04 Bonus modeste | Rare | Versement | REWARD, R=1 | 25 % de chance de verser R=1,2. |
| G05 Enchaînement | Épique | Versement | REWARD, >=2 modifications matérielles réussies | Ajoute 0,10 à R (une fois). Les révélations et les modifications de versement ne comptent pas. |
Tous les jeux possèdent REWARD. Les versements évoluent selon l'ordre des slots ; exemple : G01 peut empêcher une activation suivante qui exige R=0. G01 et G02 ne changent pas le signe du bénéfice, donc commutent entre eux. Attention aux garanties involontaires et aux compositions dominantes : valider toutes les combinaisons avant publication. G01/G02 servent ici de référence standard de calcul, pas de supports obligatoires.

## 3. Mini-jeux de départ

### J01 — Duel de dés
- Tags DICE, DUEL, REWARD. Automatique. Le joueur et l'hôte lancent chacun un d6 indépendant uniforme.
- Comparer valeurs après les effets de relance et de transformation.

| Issue | Probabilité sans support | R |
|---|---:|---:|
| Dé joueur < dé hôte | 15/36 | 0 |
| Égalité | 6/36 | 1 |
| Dé joueur > dé hôte | 15/36 | 2,05 |

E[R]=(15×2,05+6)/36=1,020833. Bénéfice moyen +2,0833 %.
| ID | Rareté | Conditions / phase | Effet |
|---|---|---|---|
| D01 Petit coup de pouce | Rare | DICE, transformation, min joueur=1 | Le plus petit dé du joueur vaut désormais 2. Compatible aussi avec Triple Dice (à tester séparément). |
| D02 Relance basse | Rare | DICE, relance, min joueur<=2 | 20 % de chance de relancer le plus petit dé du joueur ; accepter le nouveau résultat. |
| D03 Malus adverse | Épique | DICE+DUEL, transformation, dé adverse>=5 | 25 % de chance de diminuer le dé adverse de 1. |
| D04 Égalité favorable | Épique | DUEL, évaluation, égalité | 15 % de chance de convertir l'égalité en victoire. |
Référence calculée D01 seul : +7,7778 %. D01→G01→G02 : +14 %. Une composition de contrôle peut utiliser D02 puis D01 (phase relance avant transformation), suivis de G02. Variante D03+D04 : spécialisation duel, non chiffrée.

### J02 — Pile ou face
- Tags COIN, PREDICTION, REWARD. Prédiction pile/face avant tirage. Pièce équilibrée. Après les effets, égalité avec la prédiction = victoire. Pas de choix après tirage.

| Issue | Probabilité | R |
|---|---:|---:|
| Incorrect | 1/2 | 0 |
| Correct | 1/2 | 2,04 |

E[R]=2,04/2=1,02 ; net +2 %.
| ID | Rareté | Conditions / phase | Effet |
|---|---|---|---|
| C01 Seconde chance | Rare | COIN, relance, mauvais côté | 10 % de chance de relancer une fois la pièce ; accepter le nouveau résultat. |
| C02 Spécialiste pile | Rare | COIN, versement, prédiction pile gagnante | R+0,10. |
| C03 Spécialiste face | Rare | COIN, versement, prédiction face gagnante | R+0,10. |
| C04 Bascule | Épique | COIN, transformation, mauvais côté | 8 % de chance de retourner la pièce (pas de nouveau tirage). |
C01 : P(victoire)=0,5+0,5×0,10×0,5=0,525 ; E[R]=1,071 (+7,10 %). C01→G01→G02 : +14,58 %. C01+C04 peuvent se compléter ; C02/C03 ne sont pas cumulables utilement sur une même prédiction.

### J03 — Carte supérieure
- Tags CARDS, DUEL, CHOICE, REVEAL, REWARD. Paquet standard de 52 cartes mélangé à chaque partie (13 valeurs, 4 couleurs/sortes ; as=14, roi=13, dame=12, valet=11). Trois cartes distinctes tirées sans remise. Une est montrée pour l'hôte, deux sont cachées pour le joueur.
- Les supports de révélation se déclenchent avant que le joueur sélectionne exactement une des deux cartes. La carte choisie est révélée ; les transformations post-choix sont ensuite appliquées. Seuls les rangs comptent, pas les couleurs/sortes.

| Issue | Probabilité sans support (choix aveugle) | R |
|---|---:|---:|
| Inférieure | 24/51 | 0 |
| Égale | 3/51 | 1 |
| Supérieure | 24/51 | 2,05 |

E[R]=(24×2,05+3)/51=1,023529 ; net +2,3529 %.
| ID | Rareté | Conditions / phase | Effet |
|---|---|---|---|
| K01 Clairvoyance | Épique | CARDS+CHOICE, révélation | 20 % de chance de révéler le rang des deux options avant le choix. |
| K02 Indice | Rare | CARDS+CHOICE, révélation | Révèle si la première carte a un rang <=7 ou >=8. |
| K03 Correction | Rare | CARDS+DUEL, transformation, rang choisi<=5 | 25 % de chance d'ajouter 2 au rang choisi (max 14) ; modifie le rang effectif, pas le paquet physique. |
| K04 Seconde carte | Épique | CARDS+CHOICE, transformation, carte choisie perdante | 10 % de chance de remplacer la carte choisie par l'autre option ; accepte le nouveau résultat (sans choix supplémentaire). |
K01 : lorsqu'il s'active, la stratégie de référence est de sélectionner la plus forte. E[R] avec ce support = 1,091702 (+9,1702 %) par énumération de 52×51×50 tirages ordonnés distincts et mélange 80 % aveugle/20 % informé. K01→G01→G02 : +16,1887 %. Pour K02, simuler une politique utilisant l'indice ; ne pas supposer qu'il révèle la meilleure option.

## 4. Mini-jeux légendaires

### J04 — Triple Dice
- Tags DICE, DICE_COMBINATION, SCORE, REWARD. Automatique. Trois d6 indépendants. Après modification, score S = somme des dés + bonus de combinaison + bonus de score de supports.
- Bonus : exactement deux mêmes valeurs +3 ; triple +12 ; trois valeurs distinctes consécutives +5 ; sinon +0. Catégories mutuellement exclusives.
- Les effets de score lisent le classement final, ne relancent pas de transformations.

| Score final | Nombre de résultats initiaux sur 216 | R |
|---|---:|---:|
| <=10 | 69 | 0,40 |
| 11–14 | 93 | 0,80 |
| 15–18 | 35 | 1,80 |
| 19–22 | 16 | 2,70 |
| >=23 | 3 | 4,00 |

E[R]=220,2/216=1,019444 ; net +1,9444 %. Aucun résultat de base n'entraîne une perte totale.
| ID | Rareté | Conditions / phase | Effet |
|---|---|---|---|
| T01 Petit ajustement | Rare | DICE, transformation, min joueur<=2 | 25 % de chance d'ajouter 1 au plus petit dé, plafond 6. |
| T02 Compléter le triple | Épique | DICE_COMBINATION, transformation, exactement un double et écart triple potentiel=1 | 20 % de chance de remplacer le troisième dé par la valeur de la paire. |
| T03 Prime suite | Rare | DICE_COMBINATION+SCORE, score, suite finale | +2 points. |
| T04 Prime triple | Épique | DICE_COMBINATION+SCORE, score, triple final | +3 points. |
| T05 Prime parité | Rare | DICE+SCORE, score, tous les dés pairs | +2 points. |
| T06 Valeurs élevées | Rare | DICE+SCORE, score | +1 point par six final. |
D01 et D02 sont aussi compatibles, sous réserve d'équilibrage ; T01 partage la mécanique de D01 en version conditionnelle. CASE_STUDY_TRIPLE_DICE.md conserve des valeurs de laboratoire plus fortes qui ne sont pas les valeurs chiffrées de ce catalogue.
T01 seul : +6,3079 %. T01→G01→G02 : +10,4462 %.
Exemple d'ordre calculé avec T01, T02 et G02 :
- T01→T02→G02 : +13,8854 % ;
- T02→T01→G02 : +12,6069 %.
L'ordre change bien l'espérance de la même composition. Ces valeurs incluent les probabilités d'activation exactes.

### J05 — Roue des fortunes
- Tags WHEEL, MULTIPLIER, REWARD. Automatique. 20 secteurs de taille égale, résultats ci-dessous. Le moteur tire un secteur uniforme ; l'animation montre le secteur réellement tiré.

| Secteurs | Probabilité | R |
|---:|---:|---:|
| 7 | 35 % | 0 |
| 6 | 30 % | 0,50 |
| 4 | 20 % | 1,50 |
| 2 | 10 % | 3,00 |
| 1 | 5 % | 5,40 |

E[R]=0,30×0,5+0,20×1,5+0,10×3+0,05×5,4=1,02 ; net +2 %.
| ID | Rareté | Conditions / phase | Effet |
|---|---|---|---|
| W01 Relance roue | Rare | WHEEL, relance, R brut secteur=0 | 20 % de chance de tirer un deuxième secteur ; accepter le résultat. |
| W02 Coussin | Rare | MULTIPLIER, versement, R=0,5 | R+0,2. Compatible avec les autres jeux possédant ce multiplicateur exact. |
| W03 Secteur doré | Épique | WHEEL, versement, secteur initialement évalué à >=3 | R+0,5. |
| W04 Transformation secteur | Épique | WHEEL, transformation, secteur=0 | 12 % de chance de transformer son multiplicateur en 1 (sans nouveau tirage). |
W01 : E[R]=1,02+(0,35×0,20×1,02)=1,0914, net +9,14 %. W01→G01→G02 : +16,572 %. La roue possède une forte dispersion sans être plus rentable de base.

### J06 — Nombre mystère
- Tags NUMBER, PREDICTION, REWARD. Prédire un entier t de 1 à 10. Tirage uniforme x de 1 à 10. Distance d=abs(x−t), sans bouclage (1 et 10 ne sont pas voisins).
- Les extrémités ont un seul voisin, contre deux pour les valeurs centrales ; le jackpot exact des extrémités est plus élevé pour égaliser l'espérance de base.

| Issue | P(t=2…9) | R centre | P(t=1 ou 10) | R extrémité |
|---|---:|---:|---:|---:|
| Exact (d=0) | 10 % | 6,20 | 10 % | 8,20 |
| Proche (d=1) | 20 % | 2 | 10 % | 2 |
| Autre | 70 % | 0 | 80 % | 0 |

E[R]=1,02 pour tout t ; net +2 %. Les joueurs peuvent préférer une extrémité pour le risque plus élevé.
| ID | Rareté | Conditions / phase | Effet |
|---|---|---|---|
| N01 Correction cible | Épique | NUMBER+PREDICTION, transformation, d>0 | 10 % de chance de réduire la distance de 1, sans passer sous zéro. |
| N02 Relance distante | Rare | NUMBER, relance, d>=4 | 10 % de chance de tirer à nouveau x, accepter le nouveau résultat. |
| N03 Prime proximité | Rare | NUMBER, versement, d=1 | R+0,30. |
| N04 Prime exactitude | Épique | PREDICTION, versement, prédiction exacte | R+0,30. Compatible avec la pièce ; tester adéquation du niveau de puissance. |
N01 seul pour cible 5 : +14,40 % ; N01→G01→G02 : +25,32 %. Pour cible 1 : +10,20 % et +22,56 %. Les valeurs 2 et 9 ont une seule distance 2 disponible et peuvent différer des cibles 3–8 avec N01 ; mesurer chaque cible. Le support N01 est potentiellement trop fort ; premier candidat à réduction après tests. Conserver la règle des extrémités plutôt que forcer un choix central.

### J07 — Trois Coffres
- Tags CHOICE, REVEAL, MULTIPLIER, REWARD. Les trois coffres contiennent exactement les trois récompenses suivantes, permutées uniformément en début de partie. Un seul choix et ouverture du coffre sélectionné.
- Les supports peuvent révéler des informations sans modifier le contenu ; les effets qui modifient un versement se déclenchent après le choix.

| Contenu | P sans support | R |
|---|---:|---:|
| Vide | 1/3 | 0 |
| Modeste | 1/3 | 1,05 |
| Important | 1/3 | 2,01 |

E[R]=(0+1,05+2,01)/3=1,02 ; net +2 %.
| ID | Rareté | Conditions / phase | Effet |
|---|---|---|---|
| H01 Détection vide | Épique | CHOICE+REVEAL, révélation, jeu expose une option vide | 20 % de chance d'identifier le coffre vide avant le choix. |
| H02 Indice de valeur | Rare | CHOICE+REVEAL, révélation | 25 % de chance d'identifier si le premier coffre est le meilleur (oui/non, sans révéler directement les autres). |
| H03 Repli | Épique | CHOICE+MULTIPLIER, transformation, choix initial vide | 10 % de chance de sélectionner uniformément un des deux coffres non choisis, sans nouvelle décision. |
| H04 Prime modeste | Rare | MULTIPLIER, versement, R=1,05 | R+0,15. |
H01 : quand il s'active et que le joueur évite le coffre vide, E[R]=(1,05+2,01)/2=1,53 ; sinon 1,02. E[R]=0,2×1,53+0,8×1,02=1,122 (+12,20 %). H01→G01→G02 : +16,81 %. Les indices H01/H02 peuvent se compléter sans multiplier les actions.

### J08 — Trois Cartes
- Tags CARDS, CARD_COMBINATION, SCORE (catégorie), REWARD. Automatique. Trois cartes sans remise d'un paquet standard de 52, remélangé chaque partie.
- Combinaisons : trois rangs consécutifs (A–2–3 ou D–R–A valides, pas R–A–2) = suite ; trois mêmes couleurs/sortes = couleur (pique, cœur, carreau, trèfle, distinctes). Priorité de classification : suite couleur > brelan > suite > couleur > paire > carte haute. Pas de cumul des combinaisons.

| Combinaison | Nombre sur C(52,3)=22 100 | Probabilité approximative | R |
|---|---:|---:|---:|
| Carte haute (aucune combinaison) | 16 440 | 74,389 % | 0,67 |
| Paire | 3 744 | 16,941 % | 1,80 |
| Couleur | 1 096 | 4,959 % | 2,00 |
| Suite | 720 | 3,258 % | 2,50 |
| Brelan | 52 | 0,235 % | 5,00 |
| Suite couleur | 48 | 0,217 % | 10,00 |

E[R]=(16440×0,67+3744×1,8+1096×2+720×2,5+52×5+48×10)/22100≈1,017466 ; net +1,7466 %. Pas de perte intégrale de la mise en l'absence d'effets.
| ID | Rareté | Conditions / phase | Effet |
|---|---|---|---|
| P01 Prime paire | Rare | CARD_COMBINATION, versement, combinaison finale paire | R+0,30. |
| P02 Remplacement | Épique | CARDS, relance, trois cartes et aucun motif (carte haute) | 15 % de chance de remplacer la carte au rang le plus faible par une carte tirée uniformément du paquet restant (la défaussée ne revient pas). |
| P03 Couleur adaptative | Épique | CARD_COMBINATION, transformation, exactement deux mêmes sortes | 10 % de chance de modifier la sorte effective de la troisième carte pour compléter la couleur, sans modifier son rang. Ne change pas l'identité physique de la carte. |
| P04 Prime suite | Rare | CARD_COMBINATION, versement, suite ou suite couleur | R+0,40. |
| P05 Ajustement de rang | Épique | CARDS, transformation, 3 cartes, deux rangs égaux ou deux rangs consécutifs | 15 % de chance d'augmenter de 1 le rang effectif de la carte la plus faible (max 14). Reclasser ensuite. |
P01 seul : +6,8290 %. P01→G01→G02 : +10,8527 %. P02 et P03 suivent des phases distinctes, et peuvent produire des combinaisons ; leurs espérances ne sont pas encore évaluées. Les effets sur carte physique et sur rang/sorte effectifs doivent être distingués pour ne pas générer une incohérence de pioche. Un support SCORE nécessitant un nombre n'est pas compatible ici sans conversion numérique explicite.

## 5. Tableau comparatif (calculs exacts, arrondis pour présentation)

Les équipes de référence ont le modificateur propre au jeu, G01 puis G02. Les colonnes de risque sont sans support. Tous les pourcentages de rendement sont des bénéfices nets moyens par unité de mise (pas des chances de gagner).

| Jeu | Net de base | Écart-type R | P(perte nette) | P(perte totale) | Support | Net seul | Net équipe |
|---|---:|---:|---:|---:|---|---:|---:|
| Duel de dés | +2,08 % | 0,936 | 41,67 % | 41,67 % | D01 | +7,78 % | +14,00 % |
| Pile ou face | +2,00 % | 1,020 | 50,00 % | 50,00 % | C01 | +7,10 % | +14,58 % |
| Carte supérieure | +2,35 % | 0,994 | 47,06 % | 47,06 % | K01 | +9,17 % | +16,19 % |
| Triple Dice | +1,94 % | 0,758 | 75,00 % | 0 % | T01 | +6,31 % | +10,45 % |
| Roue des fortunes | +2,00 % | 1,357 | 65,00 % | 35,00 % | W01 | +9,14 % | +16,57 % |
| Nombre mystère (t=5) | +2,00 % | 1,898 | 70,00 % | 70,00 % | N01 | +14,40 % | +25,32 % |
| Nombre mystère (t=1) | +2,00 % | 2,466 | 80,00 % | 80,00 % | N01 | +10,20 % | +22,56 % |
| Trois Coffres | +2,00 % | 0,821 | 33,33 % | 33,33 % | H01 | +12,20 % | +16,81 % |
| Trois Cartes | +1,75 % | 0,725 | 74,39 % | 0 % | P01 | +6,83 % | +10,85 % |

Exemple : mise 100 dans le Duel avec D01/G01/G02 => bénéfice moyen 14,00 pièces, retour brut moyen 114,00 ; les résultats individuels diffèrent. Si le joueur mise 100 pendant 10 parties et peut les financer toutes, gain net moyen 140 pièces. Ce n'est pas une garantie.

## 6. Progression des supports et validation future
- Proposer qu'un niveau augmente une intensité OU un taux de déclenchement, pas systématiquement les deux ; certains paliers peuvent débloquer une précondition ou un nouvel effet. Ne pas fixer de courbe universelle avant d'avoir mesuré le niveau 1.
- Exemple purement indicatif : G01 rembourse 10/12/14/16/18 % du manque à gagner du niveau 1 à 5. Les valeurs d'autres supports devront être mesurées individuellement.
- Les références chiffrées ne sont pas les maxima théoriques. Les effets non inclus dans les équipes calculées sont des propositions non équilibrées.
- Vérifier les permutations de 0 à 3 supports distincts, y compris modificateurs multiples, ordre, tags/préconditions, interactions de niveau, et stratégies de choix/prédiction. Énumérer exactement lorsqu'il y a peu d'états ; sinon simuler avec RNG déterministe et intervalles d'incertitude. Tester d'abord J01 à J04.
- Comparer E[R], écart-type, probabilité de perte, temps moyen par partie et monnaie nette par minute ; extrapoler à la progression, aux coûts de tirage et au risque de solde nul à partir d'une politique de mise explicite. Ne pas corriger les jeux dynamiquement selon la richesse.
- Détecter compositions dominantes, boucles de relance, victoire garantie, effets mutuellement exclusifs/inutiles, bonus illimités. Toute modification du barème exige de recalculer les résultats.
- Fournir un mode d'entraînement sans mise et une fiche de règles lisible avec probabilités/effets transparents. Pas de pression temporelle pour jouer.
- Script associé : calcul_esperances.py (Python standard, exécuter python calcul_esperances.py). Il vérifie la normalisation des probabilités, énumère les états de base et calcule les compositions de référence, y compris les deux ordres de Triple Dice. Il ne contient pas encore tous les modificateurs ni un simulateur de progression à long terme.
