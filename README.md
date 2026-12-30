# Astra

Prototype local en français. Choisir **Nouvelle partie** pour accéder au Duel de dés, à Pile ou face et à Carte supérieure. Le menu **Jeux** permet de découvrir les huit jeux en entraînement. Les cinq hôtes légendaires déverrouillent les mises virtuelles de leurs jeux respectifs.

| Hôte | Jeu |
|---|---|
| Mira | Triple Dice |
| Aurora | Roue des fortunes |
| Lyra | Nombre mystère |
| Calista | Trois Coffres |
| Bianca | Trois Cartes |

**Gacha** affiche le prix et les probabilités des tirages. **Collection** permet de dépenser des doublons et des pièces pour améliorer un personnage, puis de choisir sa tenue. **Galerie** présente les contenus de démonstration. Dans **Revenus**, collecter le stock des communes et choisir jusqu’à trois productrices. Lune est active dès le départ.

Pour Carte supérieure et Trois Coffres, la mise est débitée avant le choix. Après un rechargement, le lien **Reprendre** retrouve la même donne ou les mêmes coffres. Terminer ce choix avant de lancer une autre partie avec des pièces ou de remplacer la sauvegarde. Le mode **Entraînement** reste disponible à solde nul et ne modifie aucune donnée sauvegardée.

## Démarrage Windows et Linux

Utiliser Node 22.16.0 et npm 10. Depuis la racine du dépôt, exécuter les commandes suivantes. Sous PowerShell, utiliser npm.cmd et npx.cmd si les scripts PowerShell sont bloqués.

```sh
npm ci
npm run dev
```

Ouvrir l’adresse locale affichée et choisir **Nouvelle partie**. Les données IndexedDB dépendent du navigateur, du profil, du domaine et du port. Exporter le JSON dans Réglages avant de changer d’origine ou de vider le stockage. Un import confirmé garde la dernière version en secours.

## Contrôles

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run simulate
npm run preview
```

Playwright utilise Edge s’il est installé au chemin Windows standard, sinon installer Chromium comme indiqué. Les tests lancent leur propre aperçu sur le port 4190 et écrivent les captures dans test-results/. Le [simulateur](docs/SIMULATEUR.md) compare les rendements des huit jeux et exporte les résultats en JSON ou CSV. Exemple avec deux supports ordonnés via `npm run simulate -- --game J04 --supports T01,T02`.

Le build produit dist/ à servir tel quel en HTTP local ou HTTPS, y compris sous un sous-répertoire. Routage par fragment, sans réécriture serveur. Aucun service distant nécessaire au jeu.

Voir [l’avancement](docs/PROGRESS.md) et [les décisions](docs/DECISIONS.md).

