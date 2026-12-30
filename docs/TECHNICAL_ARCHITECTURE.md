# Gacha — Architecture technique
Version 1.0 — 29 décembre 2026

## 1. Décisions et périmètre
Validé : application web, React + TypeScript + Vite, responsive, jeu solo, code et interface développés par agent. La monnaie est exclusivement virtuelle. Monétisation reportée. Pas de backend, compte, paiement, multijoueur, classement, Electron ou PWA obligatoire pour le MVP. L'équilibrage n'est pas un préalable. Les règles et chiffres provisoires de MINIGAMES.md constituent le référentiel ; CASE_STUDY_TRIPLE_DICE.md est un laboratoire historique, pas le barème de production.

Choix techniques proposés pour démarrer (révisables si nécessaire) :
- Node LTS compatible avec Vite, npm, TypeScript strict, React, Vite ; verrouiller les versions avec package-lock, déclarer Node dans engines et .nvmrc.
- React Router pour navigation SPA (HashRouter initial, évite les problèmes de fallback sur hébergement statique).
- CSS Modules + tokens CSS ; Motion facultatif uniquement pour animations utiles ; privilégier CSS d'abord.
- Zustand pour orchestration UI et état de session, sans logique métier ni persistance concurrente implicite ; Zod pour validation runtime des configurations et sauvegardes.
- IndexedDB pour sauvegarde locale, avec API de dépôt abstraite (adaptateur mémoire pour tests). Utiliser un petit wrapper IndexedDB si nécessaire.
- Vitest pour unitaires/intégration, Playwright pour navigateur et captures de référence, ESLint + Prettier.
- Pas de bibliothèque de UI massive ni de moteur graphique. HTML/CSS pour les jeux simples ; Canvas uniquement si un besoin réel le justifie.
- Déploiement statique de dist/ ; prévoir base Vite configurable pour sous-répertoire. Éviter les ressources distantes indispensables au fonctionnement.

## 2. Séparation des responsabilités et dépendances
Flux : UI → commandes applicatives → moteur pur + configurations → état suivant / événements → dépôt de sauvegarde → projection UI. Les animations consomment les événements, jamais l'inverse.

- domain : types, invariants, calculs, RNG injecté, règles des jeux, modificateurs, portefeuille, collection, Gacha, revenu passif. Aucun import React, Zustand, DOM, Date.now, IndexedDB, réseau.
- application : orchestration des commandes, validation des données, gestion des transactions et des erreurs, projections de lecture, horloge/RNG et stockage injectés.
- infrastructure : implémentations de SaveRepository, Clock, SeedSource, chargement/validation des catalogues, export/import, communication entre onglets.
- UI : routes, composants, affichage, état local de présentation, traductions, animations. Appelle application ; n'accède pas au dépôt directement ni à l'état privé d'un tirage.
- simulation : CLI Node appelant le même domaine et les mêmes JSON ; pas de duplication des règles en Python/JS. Le script calcul_esperances.py demeure une référence mathématique indépendante.
- Toute dépendance persistante est injectée via une interface. Ne pas créer de microservices.

## 3. Arborescence cible
```
gacha-game/
  AGENTS.md
  README.md
  docs/
    GAME_DESIGN.md
    MINIGAMES.md
    CASE_STUDY_TRIPLE_DICE.md
    TECHNICAL_ARCHITECTURE.md
    DATA_MODELS.md
    UI_SPEC.md
    IMPLEMENTATION_PLAN.md
    PROGRESS.md                  # créé par l'agent
    DECISIONS.md                 # créé par l'agent
  scripts/
    calcul_esperances.py          # référence
  public/
    assets/
      characters/
      backgrounds/
      scenes/
      audio/
      placeholders/
  src/
    app/                          # bootstrap, routes, providers
    domain/
      common/                     # Money, RNG, types, erreurs
      minigames/                  # contrat GameDefinition, registre J01–J08
      modifiers/                  # registre d'effets, phases, compatibilité
      economy/
      gacha/
      characters/
      content/
    application/
      commands/
      queries/
      ports/
    infrastructure/
      persistence/
      catalog/
      clock/
      rng/
    data/
      characters.json
      modifiers.json
      minigames.json
      banners.json
      economy.json
      content.json
      assets.json
    ui/
      screens/
      components/
      minigames/
      store/
      styles/
      i18n/
    simulation/
  tests/
    unit/
    integration/
    e2e/
  package.json
  vite.config.ts
  tsconfig.json
```

## 4. Moteur des mini-jeux
Chaque jeu s'enregistre via un adaptateur typé ; ne pas créer un switch géant dans UI. Les JSON déterminent les paramètres, barèmes, tags et groupes de choix. Un nouveau type de jeu ou d'effet nécessite du code dans un registre explicite, pas de scripts arbitraires dans les JSON.

Contrat : validateRequest, initialize, getPublicView, applyChoice (si nécessaire), classify, basePayout, capabilities. Le moteur commun valide solde, mise, accès, équipe, prédiction puis avance les phases. Implémenter les huit jeux progressivement, d'abord J01 à J04. Les tags aident le filtrage mais les capacités typées (p. ex. playerDice, opponentDie, numericScore, hiddenOptions, physicalDeck) empêchent les effets invalides. État discriminé par gameId ; jamais de any ou de cast non vérifié.

### Machine à états
- idle (pas de partie active), awaitingChoice pour J03/J07, settled (résultat enregistré). Les phases internes d'une commande sont synchrones : draw → reveal → choice éventuel → reroll → transform → classify → evaluation effects → score effects → base payout → reward effects → settlement. Dans J02/J06, prédiction validée avant draw ; pas de pause après.
- Ordre des slots 1–3 dans chaque phase, puis ordre du tableau d'effets du personnage ; phase prioritaire sur slot. Un effet se tente une fois par partie (identité instance = slot + index) même si échec ; pas de récursion. Les effets de classification/score lisent le résultat approprié. Les versements utilisent le R courant. Journal des effets et changements.
- Pour choix, tirer et persister les options AVANT révélation et entrée du joueur. UI ne reçoit que les données publiques. Pour indices, exposer explicitement le détail autorisé. Au choix, terminer le même état, aucune seconde mise ni nouveau tirage initial.
- Chaque transaction de début débite au plus une fois ; le règlement crédite au plus une fois. Pour jeu automatique, débit et règlement dans la même sauvegarde atomique. Pour choix, début atomique avec débit + état privé en attente ; résolution atomique avec choix, crédit et clôture. L'interdiction de départ d'une autre partie active simplifie l'intégrité.
- Quitter/recharger une page ne relance pas le RNG. Une partie en attente se reprend après retour. Pas d'annulation avec remboursement automatique ; pas d'animation qui décide du hasard. Si catalogue changé, sauvegarder un snapshot minimal des paramètres/effets pour finir la partie selon l'ancienne version, ou bloquer la nouvelle version tant que la partie n'est pas résolue avec son snapshot.
- Mode entraînement : même moteur, copie du catalogue et état isolé, aucun changement de portefeuille, gains, collection ni compteurs de progression. Permet de tester les jeux non débloqués ; affichage clair.

### Aléatoire et temps
- Interface Rng : nextInt(min inclus,max inclus), chance(basisPoints) (0..10000), shuffle Fisher–Yates. Rejet du modulo biaisé. Générateur déterministe documenté avec seed et état sérialisable (p. ex. xoshiro/Pcg avec implémentation testée), seed de production via crypto.getRandomValues ; injecter séquences fixes en tests.
- Pas d'appel Math.random dans le moteur ni dans les composants pour déterminer un résultat.
- Clock.nowMs injectée ; horloge locale non fiable : clamp du temps écoulé à zéro si recul, plafond de production ; pas de promesse anti-triche. Tous timestamps UTC epoch ms.
- Cartes : identité physique distincte (rang et sorte originels), valeurs effectives séparées. Aucun remplacement ne remet la défausse dans le paquet ; ordre et égalité déterministes.

## 5. Économie et sûreté de la sauvegarde
Monnaie : entier de centimes de pièce, limite sûre définie dans le catalogue. Rationnels exacts via BigInt internes pour les multiplicateurs combinés ; JSON stocke uniquement entiers sûrs et fractions sous forme de chaînes décimales ou numérateur/dénominateur validés. Arrondir une fois au centime le retour final (half-up), jamais à chaque effet. En simulation théorique sans arrondi, comparer au script historique ; en simulation portefeuille, appliquer le vrai règlement. Débit/versement/achat/level-up/collecte sont des commandes atomiques, refusent solde négatif, débordement, IDs invalides, révision obsolète.

IndexedDB : un état canonique avec revision et schemaVersion ; lire/valider puis compare-and-swap dans une transaction readwrite. La transaction ne fait pas d'attente réseau ni d'animation. Au démarrage, chargement, validation, migration pure et sauvegarde ; sauvegarde précédente valide conservée dans un enregistrement de secours, récupération explicite si corruption. Ne jamais écraser une sauvegarde plus récente/inconnue. Export JSON téléchargeable, import avec validation complète, confirmation de remplacement, copie de secours ; aucune exécution de code importé. Une sauvegarde appartient à une origine/profil de navigateur ; effacement des données navigateur peut l'effacer. Aucun secret ni donnée sensible. Pas de promesse inviolable pour monnaie locale hors serveur.

Multi-onglets (toujours solo) : transactions avec révision CAS, commande en conflit refusée, resynchronisation depuis dépôt ; BroadcastChannel si disponible pour notification. Pas de double crédit sur double clic ou onglets. UI affiche en cours et désactive commandes incompatibles, mais le contrôle de domaine/dépôt reste impératif. Les résultats persistés sont rejouables visuellement et les IDs de commande/partie assurent l'idempotence ; conserver un historique borné et refuser les commandes de round déjà clos ou non courant. Ne pas utiliser localStorage pour les opérations économiques.

## 6. Évolutivité et hébergement
- Catalogue versionné, IDs stables, paramètres remplacés au build ou chargement validé ; pas de code distant arbitraire. Plugins d'effets limités aux handlers enregistrés.
- Présentation découplée : une scène ou une tenue référence assets stables, pas des chemins libres venant de sauvegardes.
- Futur modèle commercial non décidé : ne pas coder paiement, DRM, compte, backend, télémétrie, gestion de droits complexe. Prévoir simplement l'identité stable de contenu et une frontière ContentAccess qui, en MVP, autorise tout contenu installé sous réserve des conditions de progression. Une version commerciale peut nécessiter un serveur pour droits/sauvegarde cloud. Les assets d'une application statique sont accessibles publiquement si distribués ; ne pas y placer des contenus réservés avant avoir défini une distribution appropriée. Ce n'est pas une architecture de protection des achats.
- Aucune mise, monnaie ou récompense convertible en argent réel ; pas de vente de tirages randomisés prévue. Avant lancement commercial : exigences de distribution, droits des assets, conformité au contenu et aux mécanismes aléatoires à vérifier séparément.
- Déploiement statique HTTPS ; pipeline build/test sur chaque changement ; prévoir compression d'images, lazy loading, cache des assets avec hash de version, gestion des erreurs et des migrations. Offline après fermeture non garanti sans PWA (hors MVP).
