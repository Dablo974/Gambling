# Simulateur local

Depuis la racine, utiliser npm.cmd à la place de npm sous PowerShell si nécessaire.

```sh
npm run simulate -- --game J04 --supports naya,rhea,nora --levels 1,1,1
npm run simulate -- --game J04 --supports T01,T02,G02 --permutations --limit 16 --format csv --output ordres.csv
npm run simulate -- --game J06 --target 1 --mode wallet --rounds 10000 --seed 42 --wager 1000
npm --silent run simulate -- --game J08 --supports P02 --rounds 50000 --seconds 6
```

Sans option, le simulateur traite J01 sans support. Les jeux vont de J01 à J08. La mise fixe est en centimes et doit figurer au catalogue du jeu, tous niveaux d’hôte confondus. Par défaut, la première mise est retenue. Les supports se donnent dans l’ordre par identifiant de personnage ou code d’effet de niveau 1. Les niveaux commencent à 1 et suivent cet ordre.

Avec --permutations, les supports forment un vivier. Sans liste explicite, le vivier comprend tous les supports compatibles. Le parcours en profondeur commence par l’équipe vide et va jusqu’à trois membres distincts. La limite vaut 20 équipes par défaut. Ce parcours ne classe pas les équipes.

- --policy blind choisit toujours la première option. La valeur par défaut optimal suit les indices publics, prend le rang supérieur révélé ou évite la carte basse signalée, préfère le meilleur coffre et écarte les options défavorables signalées. Les égalités favorisent la première option. Pile et la cible 5 sont les prédictions par défaut. --target accepte 1 à 10 pour J06.
- --mode theoretical énumère la distribution avant arrondi, sauf P02 et P05 au poker qui utilisent Monte Carlo. --mode wallet échantillonne les parties et arrondit chaque versement au centime comme le jeu. Aucun solde ni sauvegarde ne sont utilisés.
- --rounds vaut 10000 par défaut, minimum 2. --seed vaut 42, entier sur 32 bits non signé, réinitialisé pour chaque équipe. En calcul exact, le nombre de parties sert uniquement à projeter la durée avec --seconds, 5 secondes par partie par défaut.
- --format json ou csv écrit sur la sortie standard. Utiliser npm --silent pour supprimer le bandeau npm. --output crée un fichier sans écraser un fichier existant. Les colonnes composites CSV contiennent du JSON.

## Lecture du rapport

meanReturn est le gain brut moyen divisé par la mise. sd et standardError sont l’écart-type du rendement et l’erreur standard estimée de sa moyenne (zéro en calcul exact). meanNet est en centimes par partie. grossQuantiles donne les gains bruts en centimes aux percentiles 5, 25, 50, 75 et 95. lossProbability mesure une perte nette et totalLossProbability un versement nul. activation donne la probabilité par partie d’au moins une application de chaque effet. outcomes compte les branches pondérées ou les parties échantillonnées. simulatedSeconds est une projection, indépendante du temps de calcul.

Pour comparer avec la référence, lancer `python scripts/calcul_esperances.py` puis `npm test`. Les valeurs Python sont arrondies à six décimales. Les tests tolèrent un écart absolu inférieur à 0,000005.
