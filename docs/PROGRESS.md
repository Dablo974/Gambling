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

## Jalon 1 en cours — moteur du duel

- [x] Résolution pure J01 avec RNG injecté, phases ordonnées, neuf effets et trace des tentatives. Paramètres dans src/data/duel.json.
- [x] Tests sur les 36 couples de dés. Retours bruts moyens de 1,020833… sans support, 1,077777… avec D01 et 1,14 avec D01/G01/G02. Ordre, relance sans récursion, égalité et échec vérifiés.
- [x] npm run typecheck, npm run lint, npm test (10/10) et npm run build réussis. Parcours navigateur inchangés, Playwright non relancé pour cette étape.
- [ ] Raccorder le moteur aux commandes, aux personnages et au plateau. Le duel reste inaccessible depuis le hall à ce stade.
- [ ] Mises, règlement atomique, entraînement, composition, journal public et parcours complet avec rechargement.
