# Gacha — Spécification UI/UX et assets
Version 1.0 — 29 décembre 2026

## Direction visuelle proposée (pas encore validée)
Jeu de collection fantasy anime pour adultes, ambiance salon de jeux luxueux et mystérieux, interface originale. Favoriser un fond nuit indigo / violet sombre, accents dorés, cartes ivoire, contrastes confortables, contours fins, texte lisible. Raretés : gris argenté / bleu / violet / or, toujours accompagnées du libellé et d'une icône distincte. Ne pas copier l'interface d'un jeu existant. Ne pas ajouter de badges ou paragraphes décoratifs inutiles. Pour le prototype, utiliser illustrations originales non explicites fournies par le créateur ou placeholders génériques locaux ; aucun asset commercial récupéré sans autorisation. Le jeu reste complètement utilisable sans illustrations définitives.

## 1. Layout responsive
- Desktop >=1100 px : navigation latérale compacte, barre supérieure (titre, portefeuille, settings), contenu principal centré, panneaux contextuels à droite si utile ; max-width ~1440 px, fond décoratif non interactif.
- Tablette 768–1099 px : navigation compacte, panneaux côte à côte quand place suffisante.
- Mobile 320–767 px : navigation en bas (Hall, Jeux, Collection, Gacha, Plus), portefeuille visible en haut, contenu en colonne, équipe et règles sous le plateau ; boutons tactiles >=44 px, safe-area, aucun scroll horizontal.
- Aucun ratio 16:9 imposé, pas de scaling d'une capture fixe. Écrans testés 360×800, 768×1024, 1440×900, 1920×1080.
- États loading/empty/error/success explicites, annonces accessibles, focus clavier visible, transitions respectant prefers-reduced-motion et choix utilisateur ; dialogues fermables au clavier. Les raretés/états et résultats ne se communiquent pas uniquement par couleur.
- Composants communs : AppShell, WalletBadge, Button, Modal/Drawer, Card, CharacterCard, RarityBadge, TeamSlot, BetSelector, GameCard, ResultPanel, EffectLog, AssetImage, empty/error state. Design tokens CSS (surface, accent, espacement 4/8/12/16/24/32, rayons, typographies, ombres). Aucun bouton décoratif non fonctionnel.

## 2. Parcours principal
Hall → choisir jeu → composer jusqu'à 3 supports → choisir palier → prédire si applicable → lancer → choix unique si jeu concerné → résultat + journal → rejouer ou revenir au hall.
Hall → Gacha → choisir bannière → tirage 1/10 → affichage du nouveau personnage ou doublon → collection → choisir personnage → level-up si possible → galerie + capacité améliorée.
Hall → revenus → collecter stock → portefeuille. En cas de solde insuffisant, signaler les mises abordables, le délai de revenu et proposer mode entraînement. Pas de pression temporelle, achats réels ou incitation à courir après les pertes.

## 3. Écrans / routes
| Route (hash initial) | Éléments indispensables | États / interactions |
|---|---|---|
| / | Hall ; solde, jeux de départ, aperçu collection, raccourcis vers jeux/Gacha/collection, revenu collectable et prochaine échéance | Nouvelle sauvegarde créée explicitement, continuer, partie en attente à reprendre |
| /games | Liste des huit jeux, type interaction, accessibles/verrouillés, mise minimale, règles courtes | Filtre accessibles ; verrouillé explique légendaire requise ; entraînement possible |
| /games/:id | Hôte/illustration, plateau spécifique, ordre des supports, mise, règles + probabilités, bouton lancer, journal | Compatibilité, affichage des modificateurs actifs/inactifs, prédiction ou choix si requis, résultat persisté, attente, replay, quitter/revenir |
| /collection | Grille personnages avec portrait, rareté, rôle, niveau, doublons, possédés/non possédés | Recherche, filtres rareté/possession, tri niveau/nom, verrouillé clairement indiqué |
| /collection/:id | Visuel, description, effets et compatibilités, niveau, copies et prix requis, aperçu contenu | Level-up confirmé si valide, avant/après, accès galerie, choix de tenue équipée ; pas de boutons actifs si non possédé |
| /gacha | Bannière, prix, taux par rareté, pool et poids par personnage, solde, tirage x1/x10 | Confirmation simple, résultat reveal, récapitulatif nouveau/doublon, aperçu rareté, pas de double clic ; pas de simulation payante réelle |
| /income | Communes actives et disponibles, stock actuel/plafond, intervalle, prochain crédit, bouton collecter | Ajouter/retirer du slot, collecte atomique, stock commune inactive conservé ; pas de compte à rebours trompeur |
| /gallery | Contenu débloqué par personnage et niveau, filtres, détail illustration ou scène à steps de dialogue | Placeholder discret, verrouillé indique niveau requis, plein écran optionnel, revenir |
| /settings | Réglages son/motion, export/import sauvegarde, reset explicite, version | Avertissement stockage local, confirmation import/reset, corruption/backup, import invalide sans perte |

## 4. Écran de jeu : règles d'interaction
Desktop plateau au centre + à droite composition/règles et historique ; mobile plateau et résultat en haut, équipe/mise sous le plateau. L'équipe est toujours visible avant lancement, 3 slots max, changement d'ordre par boutons up/down (drag facultatif), retrait simple. Sélecteur affiche uniquement les supports compatibles possédés, exclut ceux déjà sélectionnés ; liste des effets valides et des effets non utilisables si support multi-effets. Pas de changement d'équipe ou mise après début.

- J01 duel : deux dés identifiés joueur/adversaire, animation et valeurs numériques visibles.
- J02 pile/face : boutons exclusifs de prédiction avant lancer ; afficher résultat et prédiction.
- J03 carte : carte adverse visible, deux cartes cachées ; indice si effet, un choix ; transition vers résultat.
- J04 Triple Dice : trois dés, score/combinaison, détails des changements ; bonus expliqué.
- J05 roue : secteurs conformes aux poids du barème ; animation vers secteur déjà calculé ; afficher multiplicateur, mode motion réduit.
- J06 nombre : 1–10 sélection clavier/tactile, résultat, distance réelle/effective, barème selon cible.
- J07 coffres : trois options identifiées, indices si applicables ; sélection unique.
- J08 cartes : 3 cartes, rangs et sortes physiques/effectifs, combinaison finale et multiplicateur.
- Résultat : mise, retour brut, bénéfice net signé, FX discrets, déroulé support par support selon phase/slot, bouton rejouer (même mise/équipe si valide), changer composition. Les gains sont déjà enregistrés avant animation. Animation accélérable et désactivable ; aucune fausse proximité de victoire. Afficher la progression des actions cachées via projection filtre, jamais révéler avant la phase.
- Mode entraînement : bandeau clair « Sans mise », aucune modification de monnaie/collection.

## 5. Assets (contrat de production)
Manifest assets.json et conventions : assets/characters/{id}/portrait.webp, outfits/{id}.webp, assets/backgrounds/{screen}.webp, assets/scenes/{contentId}.webp, assets/audio/{id}.ogg. Les fichiers peuvent être ajoutés au fil du projet. Cibles indicatives : portrait 768×1024 (3:4), vignette 512×512 dérivée, fond 1920×1080, scène libérément cadrée (16:9 recommandé), compressés en WebP/AVIF. Utiliser object-fit adapté, focus position configurable, chargement différé et fallback. Assets du MVP : générer placeholders originaux abstraits, dés/cartes numériques CSS, pas de besoin de produire toutes les illustrations. Prévoir manifeste de licence (source, créateur, autorisation, attribution éventuelle). Toute production musicale originale non nécessaire au MVP ; son désactivable. Ne pas utiliser d'assets requis hébergés ailleurs.
