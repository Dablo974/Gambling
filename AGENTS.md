# AGENTS.md — Gacha game
Instructions pour l'agent de développement. À placer à la racine du dépôt. Le projet est un jeu web original, single-player, responsive, de collection de personnages adultes et de mini-jeux à monnaie virtuelle.

## Mission
Construire le code ET l'interface de façon autonome, par jalons testés. Le créateur valide le gameplay et peut produire certains assets ; ne pas l'obliger à manipuler un éditeur, coder ou fournir des illustrations pour démarrer. Les valeurs d'équilibrage sont provisoires. Ne pas démarrer de backend, compte, paiement, multijoueur, DRM, app desktop ou publication sans demande explicite.

## Documents à lire dans cet ordre
1. docs/GAME_DESIGN.md : objectifs, progression, contraintes.
2. docs/MINIGAMES.md : règles et 40 modificateurs, barèmes provisoires (référentiel de gameplay).
3. docs/TECHNICAL_ARCHITECTURE.md : séparation des couches, intégrité des transactions, RNG/temps.
4. docs/DATA_MODELS.md : schémas et fixtures, valeurs de départ.
5. docs/UI_SPEC.md : design responsive, écrans et parcours.
6. docs/IMPLEMENTATION_PLAN.md : jalons, tests et critères de fin.
7. docs/CASE_STUDY_TRIPLE_DICE.md : laboratoire historique ; ne pas reprendre ses valeurs de support au détriment de MINIGAMES.
8. scripts/calcul_esperances.py : référence des tests statistiques.
Si docs sont initialement au même niveau qu'AGENTS.md, les déplacer vers docs/ (script vers scripts/) lors de l'initialisation, sans en perdre le contenu. Ne pas modifier le gameplay validé pour résoudre un problème technique ; signaler les ambiguïtés et décisions de faible impact dans docs/DECISIONS.md.

## Règles d'implémentation
- React + TypeScript strict + Vite. Moteur déterministe pur, UI séparée. Ne jamais mettre règles, solde ou RNG dans React. Zod pour validation, Zustand UI, IndexedDB versionnée, tests Vitest/Playwright. Pas de any, pas d'eval ni d'accès réseau inutile.
- Configuration data-driven : paramètres/catalogues en JSON ; schémas et registres de handlers explicites. Nouvelles mécaniques = code typé ; nouveau contenu = données et assets. IDs stables.
- Règles métier : 4 raretés, 3 supports distincts ordonnés, phases automatiques, choix minimal, une seule monnaie virtuelle, progression par doublons + coût, légendaires déverrouillent les jeux ; trois jeux de départ gratuits.
- Économie : centimes entiers, multiplicateurs rationnels, arrondi unique. Toutes commandes atomiques, révision CAS, reprise round, idempotence, aucun double débit/versement, RNG injecté et état persisté. Animations ne déterminent jamais le résultat. Vue publique n'expose pas état caché.
- Afficher taux/règles exactes, pas d'ajustement de hasard selon solde, pas de mises ni achats en argent réel, pas de paiement au MVP.
- UI originale, CSS responsive, navigation fonctionnelle, accessibilité clavier, reduced motion, placeholders locaux propres. Assets non explicites et personnages adultes ; ne pas utiliser de ressources non autorisées ni reproduire une interface propriétaire. Aucun bouton inactif déguisé en fonctionnalité.
- Aucune donnée réelle sensible, clé API ou secret dans repo/client. Ne pas installer des dépendances inutiles, publier, push, supprimer fichiers utilisateur ou écraser une sauvegarde sans accord. Respecter les règles de l'environnement.
- Tests unitaires + intégration + E2E, RNG et horloge injectés. Tester success/error/edge cases et reload ; UI à plusieurs dimensions. Pas de tests probabilistes instables.
- Éviter la surarchitecture. Les choix facultatifs (Motion, wrapper IndexedDB) ne sont pas requis si une solution simple suffit. Préserver la capacité de distribution statique.

## Processus
- Commencer par le jalon demandé (0 si repo vide). Lire README et docs/PROGRESS.md si existent.
- Implémenter et tester jusqu'au critère de fin. Ne pas déclarer un jalon complet sur simple code généré : exécuter les commandes. Garder la branche jouable.
- Mettre à jour docs/PROGRESS.md avec checklists, résultats réels, problèmes ouverts, prochain jalon ; docs/DECISIONS.md pour modifications architecturales et hypothèses. README avec commandes à jour.
- En cas d'ambiguïté mineure, choisir l'option simple et réversible, la consigner. En cas de divergence significative de gameplay, monétisation, contenu ou périmètre, demander au créateur avant de changer.
- À la fin du jalon : résumé des fonctionnalités, commandes/tests exécutés, résultats, limites et prochaine étape. Ne pas prétendre avoir testé ce qui ne l'a pas été.
