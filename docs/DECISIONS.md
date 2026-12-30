# Décisions du jalon 0

- Astra et les noms français sont provisoires. Les personnages de démonstration sont adultes. Le décor SVG et les cartes CSS sont des créations locales de substitution. Icônes Lucide sous licence ISC, polices système.
- Catalogue de démonstration limité à J01–J04, cinq personnages et une bannière. Références de modificateurs fermées. Les paramètres et handlers de jeu arrivent avec chaque moteur. Les niveaux de support répètent la valeur initiale. La première commune est active dès la création explicite.
- Schéma v1 strict. Champs de parties et tenues non implémentés refusés ou vides. Aucune migration nécessaire pour cette première version. Une version inconnue ou illisible bloque les écritures. La copie précédente reste téléchargeable séparément. Pas de restauration automatique.
- Stockage via idb, CAS dans une transaction unique. La révision locale prévaut sur celle du fichier importé. BroadcastChannel informe les autres onglets, le CAS fonctionne indépendamment.
- Centimes bornés dans economy.json. Multiplication par fractions décimales exactes puis arrondi half-up. SplitMix32 à compteur entier non signé, rejet du biais de modulo et Fisher–Yates. Seed de production via Web Crypto pour les futurs rounds, horloge fournie à la session. Aucun tirage économique au jalon 0.
- HashRouter et base relative pour hébergement statique. CSS global pour le shell. Port 4190 réservé aux tests du build.

## Jalon 1

- Pour G05, une relance qui laisse le dé inchangé ne compte pas comme modification matérielle. D04 modifie la classification uniquement. Chaque changement de valeur est compté, même si deux effets successifs touchent le même dé.
- Le moteur reçoit les effets par emplacement et produit le multiplicateur décimal exact. Le portefeuille reste responsable de l’arrondi au versement.
- J01 est automatique. Le tirage et le règlement ont lieu dans la même commande. Le dépôt valide la révision et écrit ensemble solde, équipe, état RNG, 20 derniers résultats et 100 identifiants de commande. Le premier duel initialise le générateur par Web Crypto. Le format v1 accepte toujours les sauvegardes du jalon 0 sans état RNG.
- Le mode entraînement copie la sélection au premier essai, puis conserve ses propres réglages en mémoire. Chaque simulation reçoit une graine séparée. Aucun gain ni historique de simulation ne rejoint la sauvegarde.
- Les deux supports de départ sont disponibles normalement. Les autres effets sont couverts via des fixtures du moteur. La composition et la mise sont mémorisées lors du règlement. Le réglage d’animation du plateau est temporaire et respecte aussi la préférence système.

## Jalon 2

- Le moteur partage la résolution ordonnée des phases et le calcul exact du retour. Les capacités permettent notamment D01/D02 sur Triple Dice, T01 sur Duel de dés et D04 sur Carte supérieure. Les nouveaux supports de démonstration sont adultes, avec cinq niveaux provisoirement identiques. La collection initiale reste inchangée.
- J03 représente chaque carte physique par un entier entre 0 et 51. Une transformation modifie uniquement le rang effectif. K04 prend le rang de l’autre carte physique. K01 et K02 sont résolus avant le choix.
- La donne avec mise enregistre en une transaction débit, trois cartes, état RNG, effets ordonnés et révélations. Une signature des paramètres de règles bloque une reprise incompatible. Le choix règle la partie une fois sous contrôle de révision. La vue de jeu expose uniquement les indices autorisés. Le JSON de secours contient la donne privée et doit rester local.
- Les parties d’entraînement utilisent un état éphémère. Le rechargement abandonne un essai sans toucher à la partie sauvegardée. J04 utilise les paliers de Mira si elle est possédée, sinon le premier niveau en entraînement.

## Jalon 3

- La bannière Standard utilise le générateur de la sauvegarde. Chaque tirage choisit une rareté puis une entrée pondérée dans cette rareté. Les probabilités individuelles s’affichent en fractions exactes. Les dix acquisitions d’un lot sont résolues dans l’ordre avant une écriture unique. Les doublons au niveau maximum restent stockés.
- Quatre communes supplémentaires portent le total à cinq. Les nouvelles communes commencent inactives. Le revenu est projeté à la lecture, puis recalculé dans la commande de collecte, de déplacement ou d’amélioration. Seules les communes déplacées changent d’origine temporelle lors d’une modification des postes. L’interface actualise les stocks toutes les 15 secondes et au retour sur l’onglet.
- Les personnages adultes ont des portraits SVG de substitution dessinés localement. Les mêmes cinq contenus provisoires sont déclinés par personnage. Les niveaux 1, 2 et 5 ouvrent des tenues, le niveau 3 une illustration et le niveau 4 un court dialogue. Les effets des supports restent identiques aux cinq niveaux en attendant l’équilibrage.
- Le format v1 accepte les anciennes sauvegardes. Une tenue sélectionnée doit être un contenu accessible du personnage. Pendant une donne en attente, les commandes de progression sont refusées. Aucun achat en argent réel.

## Jalon 4

- Les 17 nouveaux supports adultes et les quatre nouvelles hôtes ont des noms provisoires. Chaque effet a un support dédié. Les taux par rareté sont inchangés. Chaque légendaire a un poids de 1 sur 5 dans les 3 % de cette rareté.
- La roue présente 20 secteurs égaux dans un ordre fixe défini en JSON. Le repère indique le secteur retenu après relance. W03 consulte la valeur de ce secteur avant transformation et avant les primes. W02 et H04 lisent le multiplicateur courant.
- N01 modifie seulement la distance effective. Une distance corrigée à zéro déclenche N04. Une prédiction gagnante de Pile ou face est également éligible.
- La permutation des coffres, les indices déjà tentés et le générateur sont enregistrés avec le débit. H03 utilise le générateur repris après le choix. Seuls les indices autorisés sont projetés avant ouverture. Comme pour J03, un changement incompatible des règles bloque la reprise.
- Pour P05, deux rangs voisins ont une différence numérique de 1, avec as à 14. La suite A–2–3 est reconnue séparément au classement. P02 utilise la carte suivante du paquet mélangé. P03 et P05 ne réécrivent jamais les cartes physiques.

## Jalon 5 — Simulation

Le simulateur rejoue les choix du RNG dans le moteur, sans importer React ni ouvrir une sauvegarde. J03 regroupe les couleurs équivalentes avec les poids du tirage sans remise. J08 énumère 22 100 mains, sauf avec P02 (carte supplémentaire) ou P05 (ordre en cas d’égalité), où le calcul utilise Monte Carlo. Toute nouvelle règle sensible aux couleurs ou à l’ordre devra réexaminer ces réductions.

La politique optimal suit les indices publics de la référence. Elle ne recherche pas une stratégie globale de progression. Le mode wallet applique le règlement à mise constante. La durée conventionnelle de cinq secondes par partie est configurable et ne représente pas une mesure de temps utilisateur.
