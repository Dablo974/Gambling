# Avancement au 30 décembre 2026

## Jalon 0 terminé

- [x] Documents regroupés sous docs/ et référence Python sous scripts/.
- [x] React, Vite, TypeScript strict, alias, scripts npm, lockfile, workflow CI et README.
- [x] Catalogue et économie JSON, schémas Zod, portefeuille, RNG reproductible et horloge injectable dans src/domain.
- [x] Session et dépôts mémoire et IndexedDB dans src/application et src/infrastructure. Création explicite, export, import confirmé, secours et contrôle de révision.
- [x] Hall, navigation responsive, aperçu de collection, réglages de sauvegarde et écrans à venir dans src/main.tsx. Illustration temporaire sous public/.
- [x] Tests dans tests/core.test.ts et tests/browser.spec.ts.

## Vérifications Windows, Node 22.16.0

| Commande | Résultat |
| --- | --- |
| npm ci | 219 paquets installés |
| npm run typecheck et npm run lint | succès |
| npm test | 5/5, centimes, RNG, références, états invalides, dépôt mémoire |
| npm run simulate | diagnostic déterministe réussi |
| npm run build | dist/ généré, JS gzip 116,97 ko |
| npm run test:e2e | 5/5 sur Edge et aperçu Vite en 19,2 s |

Captures test-results/hall-{360,768,1440,1920}.png. Aucun débordement horizontal détecté sur les routes contrôlées. Vérification visuelle mobile, tablette et bureau. Fond blanc sous le contenu court corrigé et vérifié à 768 px. Persistance après rechargement, rejet de fichier invalide, conflit entre deux onglets et téléchargement du secours vérifiés.

## Difficultés et limites

Connexion locale bloquée dans le bac à sable, puis verrou esbuild du premier aperçu résolu en arrêtant ce serveur. Tests réussis hors bac à sable sur le port 4190. ESLint 9 signalé en fin de support, deux annotations Zod ignorées par Rollup. CI Linux configurée mais non exécutée ici. Pas de simulation statistique ni de moteur de partie à ce stade.

## Jalon 1 — Duel de dés validé

- [x] Résolution pure J01 avec RNG injecté, phases ordonnées, neuf effets et trace des tentatives. Paramètres dans src/data/duel.json.
- [x] Tests sur les 36 couples de dés. Retours bruts moyens de 1,020833… sans support, 1,077777… avec D01 et 1,14 avec D01/G01/G02. Ordre, relance sans récursion, égalité et échec vérifiés.
- [x] Commande startRound, validation des supports, règlement atomique, reprise du résultat et protection contre les doublons dans src/application et src/domain.
- [x] Plateau src/Duel.tsx, sélection et ordre, mises 10/25/50, entraînement séparé, animation désactivable, journal et règles.
- [x] npm run typecheck, npm run lint et npm run build réussis. Deux avertissements Rollup sur Zod comme au jalon 0.
- [x] npm test, 15/15. Y compris concurrence, solde insuffisant ou nul, reprise RNG, composition à trois, rejet de données incohérentes et absence d’écriture en entraînement.
- [x] npm run test:e2e, 9/9 sur Edge en 23,5 s. Navigation du hall au duel, double clic, rechargement, entraînement, changement d’équipe et nouvelle partie. Captures test-results/duel-{360,768,1440,1920}.png. Vérification visuelle mobile, tablette et bureau.

La partie normale offre deux supports de départ. Le troisième est testé par fixture. À solde nul, l’entraînement reste disponible en attendant les revenus passifs du jalon 3.

## Jalon 2 — Quatre mini-jeux

- [x] Jalon 1 intégré dans main et vérifié sur origin/main au commit b0ac66e. Travail poursuivi sur feature/jalon-2-mini-jeux.
- [x] Phases, effets transversaux et versements communs dans src/domain/duel.ts. Jeux, règles et 14 effets supplémentaires dans src/domain/tables.ts et src/data/games.json.
- [x] J02 avec prédiction, J03 avec donne persistée et choix unique, J04 avec paliers liés à Mira et entraînement gratuit. Jeux J05–J08 indiqués comme indisponibles.
- [x] Contrôle de la vue publique, des identifiants de partie, de la révision, du choix et du tirage sans remise. Les données JSON précédentes sans partie en attente restent acceptées.
- [x] Interface et journal des quatre jeux dans src/Duel.tsx. Captures dans test-results/ avec préfixes duel, piece, donne, cartes et triple.

| Jeu | Retour moyen sans support | Équipe de référence | Retour moyen avec équipe |
|---|---:|---|---:|
| Pile ou face | 1,020000 | C01 / G01 / G02 | 1,145800 |
| Carte supérieure | 1,023529 | K01 / G01 / G02 | 1,161887 |
| Triple Dice | 1,019444 | T01 / G01 / G02 | 1,104462 |

Tests déterministes des 132 600 donnes ordonnées et des 216 lancers. Les retours de T01 / T02 / G02 et T02 / T01 / G02 valent respectivement 1,138854 et 1,126069. Le lancer imposé 2, 4, 4 avec les deux activations donne 4, 4, 4 dans le premier ordre et 3, 4, 4 dans le second.

### Contrôles finaux sur Windows

- [x] npm run typecheck et npm run lint sans erreur. npm run build réussi, 128,83 ko de JavaScript gzip. Deux avertissements d’annotation Zod sans impact sur le build.
- [x] npm test, 23/23. Reprise après export/import, refus des révélations incohérentes et des cartes en double, règlement unique même lors de choix concurrents, entraînement isolé et paliers de Mira.
- [x] npm run test:e2e, 13/13 sur Edge en 35,9 s. Parcours aux largeurs 360, 768, 1440 et 1920 px, avec rechargement avant le choix de carte. Revue visuelle des plateaux sur mobile, tablette et bureau.

### Limites et suite

Les nouveaux supports et Mira sont testés par fixtures. La partie initiale conserve Iris, Nora et Lune. L’entraînement permet de découvrir Triple Dice avant le déverrouillage de Mira. Le jalon 3 introduira les tirages, les doublons, les améliorations, les revenus passifs et la galerie.

## Jalon 3 — Progression et collection

- [x] Jalon 2 intégré sur main et vérifié sur origin/main au commit d4939f6. Branche feature/jalon-3-progression.
- [x] Catalogue de 29 personnages adultes de démonstration, dont 5 communes, 23 supports et Mira. Prix, poids, niveaux, tenues et contenus dans src/data/economy.json.
- [x] Tirages Standard ×1 et ×10, doublons, améliorations et revenus dans src/domain/progression.ts. Accès permanent à Triple Dice avec Mira. Commandes versionnées dans src/application/save.ts.
- [x] Collection filtrable, fiches, tirages avec confirmation et détail des poids, revenus, galerie et portraits SVG locaux dans src/Collection.tsx et src/collection.css.
- [x] Les identifiants des résultats encore visibles sont conservés lors de la rotation de l’historique des commandes.

### Vérifications du jalon 3

- [x] npm run typecheck, npm run lint et npm run build réussis. JavaScript gzip 134,40 ko. Deux avertissements d’annotation Zod déjà connus.
- [x] npm test, 32/32. Tirages et doublons, dix tirages séquentiels, coût d’une amélioration, plafond, recul temporel, changement de poste, droits de tenue, déverrouillage de Mira, échec de commit et historique après cent commandes.
- [x] npm run test:e2e, 18/18 sur Edge en 25,7 s. Victoire, tirage, doublon de Lune, amélioration, tenue, rechargement, galerie et collecte. Double collecte refusée entre deux onglets. Captures à 360, 768, 1440 et 1920 px, revue visuelle mobile, tablette et bureau.

### Difficultés et limites

Le parcours navigateur utilise une sauvegarde de test exportée depuis le jeu et une graine fixe. Le premier essai simulait le passage du temps trop tard, après le changement de niveau. L’horloge est désormais fixée dès le chargement et le test vérifie les 200 pièces acquises au tarif initial avant la collecte.

Les tenues, illustrations et dialogues restent des exemples partagés. Les valeurs d’effet des supports se répètent sur les cinq niveaux. Les portraits sont des substitutions locales. Aucune publication, aucun paiement. Les jeux J05 à J08 et leurs hôtes relèvent du jalon 4.

## Jalon 4 — Catalogue complet, prêt à valider

- [x] Jalon 3 intégré et vérifié sur origin/main au commit a99d7fd. Suite sur feature/jalon-4-catalogue.
- [x] Huit jeux, 40 modificateurs et 50 personnages adultes de démonstration. Cinq communes, 40 supports et cinq hôtes. Entraînement disponible sur les huit jeux.
- [x] src/domain/legendary.ts et src/data/legendary.json pour les règles J05–J08. Intégration dans les commandes, les projections et le schéma de sauvegarde. Reprise J07 sans nouvelle permutation, avec contrôle du choix et du débit.
- [x] Catalogue, plateaux et journaux dans src/main.tsx, src/Legendary.tsx, src/Duel.tsx et src/duel.css. Fiches des hôtes associées à leur jeu.

| Jeu | Retour brut moyen sans support | Avec effet propre, G01, G02 |
|---|---:|---:|
| Roue des fortunes · W01 | 1,020000 | 1,165720 |
| Nombre mystère · N01, cible 5 | 1,020000 | 1,253200 |
| Nombre mystère · N01, cible 1 | 1,020000 | 1,225600 |
| Trois Coffres · H01, évitement du vide révélé | 1,020000 | 1,168100 |
| Trois Cartes · P01 | 1,017466 | 1,108527 |

- [x] npm run typecheck, npm run lint et npm run build réussis. JavaScript gzip 141,23 ko. Deux avertissements de commentaires Zod déjà connus.
- [x] npm test, 39/39. Énumération des 20 secteurs, des 10 cibles, des 6 permutations et des 22 100 mains. Le premier échantillon ne déclenchait pas T04. Un triple six imposé vérifie maintenant le cumul T04/T05/T06 et le score de 38.
- [x] npm run test:e2e, 22/22 sur Edge en 24 s. Vérification des quatre largeurs et de la reprise du troisième coffre après rechargement. Captures catalogue, roue, nombre, coffres et poker dans test-results/. Revue visuelle mobile, tablette et bureau.

Les nouveaux noms et portraits restent provisoires. N01 conserve les valeurs de MINIGAMES malgré son rendement élevé. Après validation, jalon 5 pour le simulateur, les statistiques et les exports JSON/CSV.

## Jalon 5 — Simulateur et instrumentation

- [x] scripts/simulate.ts, simulation.ts et enumeration.ts. Huit jeux, équipes ordonnées, niveaux, politiques publiques, distribution exacte ou Monte Carlo, mode wallet et rapports JSON/CSV. Exemples dans SIMULATEUR.md.
- [x] python scripts/calcul_esperances.py et npm test, 52/52 dont 13 nouveaux tests. Références reproduites à moins de 0,000005. Avec G02 en troisième position, T01 puis T02 rapporte en moyenne 13,8854 % net contre 12,6069 % dans l’ordre inverse. Contrôle de 200 paiements wallet et de la reproductibilité. Le test négatif utilise K01 car T01 est compatible avec le duel.
- [x] CLI JSON J08 et CSV J04 vérifiées. npm run typecheck, lint et build réussis, deux avertissements Zod connus.
- [x] Playwright sur Edge, 22/22 en 36,7 s avec --workers=2 après le build. Deux erreurs HTTP lors du premier passage concurrent au build. Garder les étapes séquentielles.

Aucun équilibrage global lancé. Les stratégies de mise et la progression multi-session restent hors périmètre. Après validation, jalon 6 pour l’accessibilité, les assets disponibles et la robustesse de la distribution statique.
