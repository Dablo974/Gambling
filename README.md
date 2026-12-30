# Astra

Prototype local en français. Dans le hall, choisir **Nouvelle partie**, puis **Duel de dés**. Ajouter Iris et Nora si souhaité, choisir leur ordre, sélectionner une mise et lancer les dés. Le résultat et son journal sont conservés au rechargement. Le mode **Entraînement** reste disponible à solde nul et ne modifie aucune donnée sauvegardée. Les autres jeux sont à venir.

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

Playwright utilise Edge s’il est installé au chemin Windows standard, sinon installer Chromium comme indiqué. Les tests lancent leur propre aperçu sur le port 4190 et écrivent les captures dans test-results/. La commande simulate reste un diagnostic déterministe du catalogue et du générateur. Les espérances du duel sont vérifiées par npm test.

Le build produit dist/ à servir tel quel en HTTP local ou HTTPS, y compris sous un sous-répertoire. Routage par fragment, sans réécriture serveur. Aucun service distant nécessaire au jeu.

Voir [l’avancement](docs/PROGRESS.md) et [les décisions](docs/DECISIONS.md).

