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
