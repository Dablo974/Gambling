# Triple Dice — Mini-jeu de référence
Version 0.3 — 29 décembre 2026 — proposition à valider

**Note :** ce document conserve le laboratoire historique de score et ses effets illustratifs. Le barème économique et les valeurs des effets de référence sont désormais proposés dans MINIGAMES.md, section J04 ; calcul_esperances.py vérifie les espérances correspondantes. Ne pas utiliser les valeurs de laboratoire ci-dessous comme valeurs d'équilibrage finales.

## Objectif
Vérifier qu'un jeu à un clic permet de produire des compositions distinctes grâce aux capacités automatiques. Tous les noms, règles, niveaux et nombres sont provisoires.

## Règles
Trois dés à six faces indépendants. Une action Lancez suffit. L'hôte légendaire débloque le jeu. Jusqu'à 3 supports sélectionnés avant le lancement. Pas de décision après le lancement.
Le score de démonstration = somme finale des dés + bonus de combinaison (exactement un double +3, triple +12, suite de trois valeurs distinctes consécutives +5) + bonus des supports de score. Ce sont des points de test, pas une table de versement ni des gains monétaires. Mise et conversion des points vers la monnaie virtuelle restent à définir.
Probabilités naturelles sur 216 résultats équiprobables : distincts 120/216, double exact 90/216, triple 6/216, suite 24/216 (sous-ensemble des distincts), au moins un six 91/216.

## Supports fictifs (tous adultes)
| Nom | Rareté | Phase | Capacité au premier niveau |
|---|---|---|---|
| Iris | Rare | Relance | Relance une seule fois le plus petit dé s'il vaut 1 ou 2 ; accepte le nouveau résultat. |
| Jade | Rare | Transformation | Augmente de 1 le plus petit dé, dans la limite de 6. |
| Sélène | Rare | Transformation | Augmente de 1 chaque dé impair, maximum 6. |
| Mira | Épique | Transformation | Si exactement deux dés sont égaux et le troisième diffère de 1, remplace le troisième par leur valeur. |
| Alma | Rare | Score | +4 points si le résultat final contient exactement un double. |
| Nyx | Épique | Score | +10 points si le résultat final est un triple. |
| Véra | Rare | Score | +2 points par six final. |
| Lune | Rare | Score | +5 points si le résultat final est une suite. |
| Cassia | Épique | Score | +2 points par effet de support ayant effectivement modifié le résultat pendant les phases de relance et transformation. |
| Opale | Rare | Score | +5 points si tous les dés finaux sont pairs. |
Tous sont compatibles avec le tag DICE si le jeu met à disposition les événements et les données nécessaires à leur effet. Un jeu à un seul dé ne permet pas de déclencher un effet de suite ou de triple. Les modificateurs spécifiques à une combinaison exigent le tag DICE_COMBINATION. Cassia pourrait être généralisée aux jeux disposant d'événements de modification du résultat. Les valeurs illustrent la mécanique, pas les niveaux de puissance définitifs.

## Résolution déterministe
1. Lancer initial (événement horodaté dans le journal).
2. Phase relance : appliquer les effets de relance dans l'ordre des slots. Un effet au plus une fois par partie. Si plusieurs dés ont la même valeur minimale, prendre le premier dans leur ordre d'origine.
3. Phase transformation : appliquer les effets dans l'ordre des slots, chaque effet lisant le résultat courant. Sélène transforme simultanément les dés éligibles.
4. Classification finale : somme, parité, valeurs, suite, double exact ou triple. Un triple n'est pas un double exact.
5. Score : somme + bonus de combinaison puis bonus de supports. Tous les supports de score lisent le même état final. Cassia compte les effets effectivement appliqués, pas les dés modifiés ni les bonus de score.
6. Afficher résultat, effets déclenchés et score. Plus tard, appliquer la conversion économique séparément.
Un support ne relance pas les phases précédentes. Pas d'effet récursif. Tous les dés restent dans [1,6]. Journal avant/après, ordre et motif de déclenchement. RNG injecté pour les tests.

## Compositions de référence (3 supports maximum)
1. Triples : Jade → Mira → Nyx. Lancer [2,3,3] → Jade [3,3,3] ; Mira ne se déclenche pas ; Nyx +10. Score 9+12+10=31. Lancer [2,4,4] → Jade [3,4,4] → Mira [4,4,4] ; Nyx +10. Score 12+12+10=34. Inverser les deux transformations sur [2,4,4] ne produit pas de triple (Mira ne se déclenche pas avant Jade).
2. Parité : Sélène → Jade → Opale. Lancer [3,5,5] → [4,6,6] → [5,6,6] ; Opale ne s'active pas. Score 17+3=20. Inverser Jade puis Sélène donne [4,6,6] ; Opale +5. Score 16+3+5=24. Exemple de conflit d'effets.
3. Suites : Iris → Jade → Lune. Lancer [2,4,5], relance Iris donnant 3, puis Jade → [4,4,5] ; la suite disparaît. Score 13+3=16. Avec Iris → Lune → Cassia, on conserve [3,4,5] : score 12+5+5+2=24. Il faut tester les effets qui peuvent se contrarier.

## Critères de validation
- Énumérer les 216 résultats dans un script de test ; si une relance existe, énumérer aussi ses 6 résultats possibles.
- Mesurer score moyen, dispersion, fréquence de combinaisons et contribution marginale de chaque support sur toutes les équipes pertinentes, sans extrapoler aux futurs gains.
- Vérifier les cas limites : triple, double, valeur 6, égalité des minima, relance identique, conflits, effet inactif.
- Observer si plusieurs stratégies sont compréhensibles et intéressantes, plutôt qu'une composition dominante partout.
- Afficher les effets dans un journal lisible et prévisualiser les compositions sans mise virtuelle via le mode entraînement.
- Introduire d'autres jeux seulement après avoir validé le moteur générique d'effets.
