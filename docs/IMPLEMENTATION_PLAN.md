# Gacha — Plan de développement pour agent de code
Version 1.0 — 29 décembre 2026
Le projet doit être jouable et testable à chaque jalon. Ne pas commencer l'équilibrage exhaustif ni produire tous les assets avant le prototype. Les tests constituent les critères de fin de phase, pas de simples suggestions.

## Jalon 0 — Initialisation et fondations
- Initialiser React/TS/Vite, Node LTS/npm, scripts dev/build/preview/typecheck/lint/test/test:e2e/simulate. Installer Zustand, Zod, router, Vitest/Playwright ; épingler versions et lockfile. CI : install propre, typecheck, lint, test, build, smoke e2e si disponible.
- Copier les docs, créer README (Windows/Linux, npm ci, npm run dev, commandes, build statique), PROGRESS.md et DECISIONS.md. Configurer alias, TS strict, style tokens et shell responsive avec routes réelles ou états explicitement non implémentés.
- Créer schémas catalogue/SaveState, fixtures et validation des références. Portefeuille en centimes, Rng/Clock injectés, dépôt mémoire + IndexedDB avec save versionnée, init, export/import, sauvegarde précédente, CAS.
- Critères : build propre, shell 360/768/1440, données invalides rejetées, sauvegarde rechargée, dépôt testable sans navigateur, concurrence entre onglets sans écrasement.

## Jalon 1 — Tranche verticale : Duel de dés J01
- Créer registre des jeux et machine de phases, command startRound, validation/settlement atomique, projection publique, journal des effets.
- Implémenter D01–D04 et G01–G05 selon MINIGAMES et compatibles avec J01. 2 supports de départ et fixtures pour tests ; sélection, ordre, tags/capacités, une mise parmi paliers. Mode entraînement isolé.
- Hall → J01 → équipe/mise → jouer → résultat → rejouer ; sauvegarde, animation dés légère, détails effets, gestion solde.
- Critères : 36 résultats équiprobables de base, E[R] 1.020833 sans arrondi ; D01 1.077778 ; D01/G01/G02 1.14. Tester égalité, refus mise insuffisante, zéro solde, double clic, refresh après règlement, ordre G01/G03, anti-récursion ; e2e trajet complet.
- Jalon livré avec un vrai mini-jeu visuellement cohérent, aucun Gacha encore requis.

## Jalon 2 — Moteur générique et trois autres jeux
- J02 prédiction + C01–C04 ; J03 choix persistant + K01–K04 ; J04 Triple Dice + T01–T06. D01/D02 utilisables sur J04 ; capacités complémentaires précises. Les hôtes de départ gratuites et J04 verrouillé sauf fixture/gacha futur ; entraînement pour découverte.
- Gestion de reprise de J03 après refresh entre tirage et choix, snapshot/rng stable. UI spécifique aux jeux et journal filtré. Énumérer scores 216 états J04, cartes distinctes, aucun spoiler.
- Critères : espérances en mode théorique J02 +2 %, J03 +2.3529 %, J04 +1.9444 % ; équipes de référence +14.58 %, +16.1887 %, +10.4462 %. T01/T02/G02 +13.8854 %, inverse +12.6069 %. Tolérance 1e-5 sur R lorsque testé par énumération. Test script RNG fixé [2,4,4] et activations pour vérifier ordre ; refus choix double ou inconnu.
- Les quatre jeux sont jouables, les autres cartes de jeu sont verrouillées/non disponibles, pas de boutons factices.

## Jalon 3 — Boucle collection / Gacha / progression
- Pool de démonstration ; prix et raretés de DATA_MODELS, catalogue stable, tirages pondérés, doublons, level-up, contenu déverrouillé, hôtes débloquent leur jeu et paliers, communes actives et revenus calculés depuis l'horloge, sélection de tenue. Prévoir 5 niveaux, valeurs d'effet répétées si équilibrage futur.
- Créer écrans Collection (filtres/détail), Gacha, revenus, galerie en placeholders. Paramètres/probabilités affichées ; 1/10 tirages. Pas de paiement ou compte.
- Critères : premier tirage ajoute niveau 1 sans doublon ; deuxième ajoute copie ; upgrade consomme exactement copies/coût ; refus max/insuffisant ; nouvelle hôte ouvre jeu ; aucune copie/monnaie perdue si commit échoue ; vérif multi-onglet, intervalle complet 6h, plafond, recul temps, changement slot, collecte unique. E2E gagner → tirer → doublon → upgrade ; RNG de fixture contrôlée, pas de dépendance à la chance réelle.
- MVP jouable en fin de ce jalon : boucle complète sur 4 jeux, sauvegarde locale, UI responsive, placeholders.

## Jalon 4 — Catalogue complet
- J05 à J08 + W01–W04, N01–N04, H01–H04, P01–P05. Associer les 5 légendaires aux jeux J04–J08 ; compléter pools de démonstration ; les effets non implémentés sont absents des pools jusqu'à readiness.
- Vérifier les 40 IDs de MINIGAMES avec tests unitaires d'éligibilité, déclenchement/non-déclenchement, min/max, bon ordre, journal. Cartes : identité physique vs effective, suit/straight, suites A–2–3 et D–R–A, pas R–A–2. J07 permutation stable, indice ne re-tire pas.
- Critères : barèmes de base et équipes de référence selon MINIGAMES, jeu verrouillé hors entraînement si hôte absente, 8 jeux testés, 40 modificateurs enregistrés. Test des cas croisés (N04 avec Pile ou face, D01/D02 avec Triple Dice, W02 uniquement jeux MULTIPLIER, Gxx transversaux).

## Jalon 5 — Simulateur et instrumentation
- CLI de simulation utilisant le moteur ; options game, support IDs ordonnés, niveaux, mise, seed, nombre de parties, politique de choix (aveugle/optimale basée UNIQUEMENT sur vue publique), mode theoretical/wallet. En mode theoretical, énumérer lorsque raisonnable, sinon Monte Carlo avec seed et erreur statistique. En wallet, arrondir comme le jeu.
- Rapports JSON/CSV : E[R], net moyen, écart-type, P(net<0), P(total loss), activation par effet, quantiles de gain, durée simulée, jeu/équipe/seed/version catalogue. Énumération des permutations des supports 0..3, limite configurable ; progression multi-session et stratégies de mise explicites à ajouter plus tard.
- Critères : mêmes résultats de référence que calcul_esperances.py à la tolérance définie, seed reproductible, aucune dépendance UI, comparer deux ordres, mode wallet cohérent. Ne pas lancer l'équilibrage global automatiquement ; laisser valeurs configurables et documenter résultats.

## Jalon 6 — Qualité du jeu, assets définitifs et publication technique
- Revue responsive et accessibilité ; captures Playwright 360/768/1440, clavier et reduced motion, aucun overflow, erreur console ou lien mort ; remplacer placeholders disponibles selon manifeste, conserver fallbacks.
- Tests build / preview et déploiement statique sur hébergeur de test si demandé ; vérifier migrations/export/import avec sauvegarde ancienne, reprise/interruption, tabs. Optimisation images lazy load et découpage de bundle prudent. Documenter limites stockage et navigateur.
- Monétisation, backend, droits de téléchargement, conformité de distribution, contenu définitif : décision ultérieure ; ne pas commercialiser/publier sans instruction spécifique.

## Workflow de l'agent à chaque jalon
1. Lire AGENTS et documents ; inspecter repo, git et PROGRESS. Ne pas refaire ce qui existe.
2. Implémenter une tranche testable de bout en bout ; écrire tests à mesure. Utiliser fixtures, Clock/Rng déterministes. Les changements de paramètres doivent être dans JSON.
3. Exécuter npm run typecheck, npm run lint, npm test (non interactif), npm run build, puis npm run test:e2e pour parcours modifiés. Vérifier visuellement screenshots quand UI ; corriger défauts avant de déclarer fini.
4. Mettre à jour PROGRESS : jalon/tâches, fichiers modifiés, commandes et résultats réels, captures de test si utiles, erreurs ou limites restantes. DECISIONS : hypothèses, choix et raisons. Consigner ce qui n'a pas été exécuté.
5. Commits petits et descriptifs si dépôt Git ; pas de push ni déploiement sans demande, pas de secrets. Si blocage réel, documenter et poser question ciblée. Ne pas demander confirmation pour les décisions techniques mineures réversibles déjà cadrées.

## Définition du MVP
4 jeux (J01–J04), supports correspondants, team builder, collection/gacha/doublons/upgrade, monnaie virtuelle + secours passif, galerie placeholders, paramètres, sauvegarde et reprise, UI mobile/desktop, tests. Les 8 jeux et 40 effets constituent le périmètre de la version suivante. Pas de nécessité d'équilibrage final, d'assets définitifs, de compte ou d'achat pour déclarer le MVP fonctionnel.
