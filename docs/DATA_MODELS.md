# Gacha — Modèles et contrats de données
Version 1.0 — 29 décembre 2026. Spécification à implémenter, non code déjà compilé.

## 1. Règles des données
TypeScript strict + schémas Zod comme source runtime et types inférés, identifiants stables uniques. Configurations JSON validées au démarrage/build. Pas de chaînes exécutables ni eval. Catalogue invalidé si référence inconnue, doublon d'ID, pool vide, poids incohérents, niveaux manquants, valeurs négatives, seuils/payouts chevauchants ou dimensions de données incompatibles. Les fichiers versionnés sont les seules valeurs d'équilibrage modifiables ; MINIGAMES.md reste le référentiel de leur transcription.

## 2. Contrats (pseudo-TypeScript)
```ts
type Rarity = "common" | "rare" | "epic" | "legendary";
type GameId = "J01"|"J02"|"J03"|"J04"|"J05"|"J06"|"J07"|"J08";
type Phase = "reveal"|"reroll"|"transform"|"evaluation"|"score"|"reward";
type Money = number; // entier sûr, 1 centième de pièce
type Bps = number; // entier 0..10000
type Decimal = string; // décimal exact non négatif, ex. "2.05"
type AssetId = string;
type Tag = string; // enum validé par registre (MINIGAMES)
type Capability = string; // enum validé par registre
type CharacterId = string;
interface ModifierRef { id: string }
interface LevelUpgrade { copies: number; cost: Money }
interface CommonLevel { income: Money; intervalMs: number; capacity: Money }
interface SupportLevel { modifiers: ModifierRef[] }
interface HostLevel { bets: Money[] }
interface BaseCharacter {
  id: CharacterId; rarity: Rarity; nameKey: string; descriptionKey: string;
  portrait: AssetId; upgrades: LevelUpgrade[]; // index 0: niv.1→2
  contentUnlocks: {contentId:string; minLevel:number}[];
}
type CharacterDefinition =
 | (BaseCharacter & {rarity:"common"; levels:CommonLevel[]})
 | (BaseCharacter & {rarity:"rare"|"epic"; levels:SupportLevel[]})
 | (BaseCharacter & {rarity:"legendary"; gameId:GameId; levels:HostLevel[]});
interface ModifierDefinition {
  id: string; labelKey: string; descriptionKey: string;
  handler: string; phase: Phase; requiredTags: Tag[];
  requiredCapabilities: Capability[];
  paramsByLevel: unknown[]; // union discriminée par handler, jamais unknown au runtime
}
// Le handler définit le schéma de paramètres, les types de state compatibles et le domaine de valeurs.
interface GameDefinition {
  id: GameId; labelKey:string; descriptionKey:string;
  interaction:"automatic"|"prediction"|"choice";
  starter:boolean; tags:Tag[]; capabilities:Capability[];
  rules:unknown; // union discriminée par id
  starterBets?:Money[];
}
interface Banner {
  id:string; labelKey:string; price:Money;
  rarityWeights:Record<Rarity,Bps>; // total 10000
  pool: {characterId:CharacterId; weight:number}[];
  enabled:boolean; unlockCondition:UnlockCondition; // union explicite
}
type UnlockCondition = {kind:"always"} | {kind:"owned";id:CharacterId} |
 {kind:"collectionCount";count:number};
interface ContentDefinition {
  id:string; characterId:CharacterId; levelRequired:number;
  type:"outfit"|"illustration"|"dialogue"|"scene";
  thumbnail:AssetId; asset?:AssetId; dialogue?:{speakerKey:string;textKey:string;portrait?:AssetId}[];
}
interface AssetDefinition {id:AssetId; path:string; kind:"image"|"audio"; altKey?:string; fallback?:AssetId}
interface OwnedCharacter {
  level:number; copies:number; // doublons NON dépensés, exclut la première acquisition
  passive?: {stored:Money; lastAccrualMs:number}; // uniquement commun
}
interface PublicRound {
  id:string; gameId:GameId; status:"awaitingChoice"|"settled";
  publicState:unknown; // union par jeu, informations autorisées uniquement
  wager:Money; supportIds:CharacterId[];
  availableChoices?:string[];
  result?:{gross:Money; net:Money; multiplier:Decimal; outcomeKey:string; events:PublicEvent[]};
}
interface SaveState {
  schemaVersion:number; catalogVersion:string; revision:number;
  balance:Money; owned:Record<CharacterId,OwnedCharacter>;
  teams:Partial<Record<GameId,CharacterId[]>>; // <=3, ordre conservé
  selectedOutfits:Partial<Record<CharacterId,string>>;
  selectedCommonIds:CharacterId[]; // plafond configurable
  bannerCounters:Record<string,number>; // réservé, pas de pity actif au MVP
  pendingRound?:InternalRound; // privé, contient RNG, snapshot et choix cachés
  recentResults:PublicRound[]; // borné
  settings:{locale:"fr"; reducedMotion:boolean; sound:boolean};
  lastCommandIds:string[]; // bornés; contrôle round en plus
  updatedAtMs:number;
}
```
InternalRound : roundId, catalogVersion, phase, wager, hostId éventuel, snapshot de game/équipe/effets/règles et niveaux, état RNG, état matériel discriminé (dé, carte physique + effective, roue, etc.), prédiction validée ou choix disponible, journal d'effets interne, instances déjà tentées. Ne jamais envoyer l'état privé au composant. Toute projection publique filtre résultats et traces cachées jusqu'à la phase pertinente. Après settlement, trace publique complète autorisée.

### Commandes et retours
```ts
type Command =
 | {type:"startRound"; gameId:GameId; wager:Money; prediction?:string|number}
 | {type:"choose"; roundId:string; choiceId:string}
 | {type:"setTeam"; gameId:GameId; supportIds:CharacterId[]}
 | {type:"pull"; bannerId:string; count:1|10}
 | {type:"upgrade"; characterId:CharacterId}
 | {type:"setActiveCommon"; characterIds:CharacterId[]}
 | {type:"claimIncome"}
 | {type:"selectOutfit"; characterId:CharacterId; contentId:string};
type Result<T> = {ok:true; value:T} | {ok:false; code:string; messageKey:string};
```
Chaque commande reçoit commandId et expectedRevision au niveau applicatif, avec clock/RNG injectés. Dépôt load/commit(expectedRevision,next), export/import explicites hors Command. Un seul round économique actif ; bloquer changement de composition/level de l'équipe, achat ou collecte pendant ce round pour simplifier MVP (selon UX, permettre navigation mais informer). Toutes les validations sont refaites au moment du commit. Les commandes de test n'affectent pas la sauvegarde réelle.

### Événements et journal
Event discriminé : roll/draw, reveal, effectAttempt (phase, modifierId, slot, probabilité, état visible avant/après, skipped/ineligible/failed/applied), choice, evaluation, payoutAdjusted, settlement. Identité stable et ordre monotone. Journal privé en attente ; masque les informations non révélées dans la projection. UI anime les événements après commit, y compris si animation interrompue ; n'émet jamais d'événement mécanique.

## 3. Illustrations JSON
Exemple réel de D01 niveau 1, à développer selon registre :
```json
{
  "id": "D01",
  "handler": "set_lowest_player_die_if",
  "phase": "transform",
  "requiredTags": ["DICE"],
  "requiredCapabilities": ["PLAYER_DICE"],
  "labelKey": "modifier.D01.name",
  "descriptionKey": "modifier.D01.description",
  "paramsByLevel": [
    {"whenEquals": 1, "setTo": 2, "chanceBps": 10000}
  ]
}
```
Lorsque 5 niveaux sont activés, fournir cinq lignes explicites (répéter la valeur niveau 1 si non équilibrée). Ne pas inventer une progression cachée. Chaque type d'effet a son schéma : reroll minimum, add/clamp, compare/completion, reveal option, adjust payout, etc. Handler G01 reçoit fraction 0.10 ; G02 0.05, selon MINIGAMES. Rationnel exact, arrondi seulement au versement.

Exemple J01 :
```json
{
  "id":"J01", "labelKey":"game.J01.name", "descriptionKey":"game.J01.description",
  "starter":true, "interaction":"automatic",
  "tags":["DICE","DUEL","REWARD"],
  "capabilities":["PLAYER_DICE","OPPONENT_DIE","DUEL_RESULT","PAYOUT"],
  "starterBets":[1000,2500,5000],
  "rules":{"sides":6,"payout":{"loss":"0","draw":"1","win":"2.05"}}
}
```
Les trois jeux de départ ont des hôtes intégrées non tirables pendant MVP, sans niveau. Pas de légendaire associée aux jeux de départ dans le pool initial. Les autres hôtes sont tirables et débloquent leur jeu pour toujours. Tous les jeux ont REWARD ; tag SCORE numérique sur J04, capacité CATEGORY sur J08. J03 inclut REVEAL conformément à MINIGAMES. Compatibilité : tous requiredTags ET toutes requiredCapabilities ; préconditions dynamiques n'interdisent pas sélection (p.ex. dé=1), seulement activation.

## 4. Valeurs de départ techniques (provisoires, non équilibrées)
Objectif : tester toute la boucle immédiatement sans retarder le code. Centraliser dans economy.json.
- Solde nouveau joueur : 500 pièces (=50000 centimes), 1 commune gratuite et 2 supports rares gratuits G01/G02, hôtes J01–J03 accessibles.
- 5 niveaux pour chaque personnage ; copies additionnelles pour niveaux 2–5 : 1,2,3,4 ; coûts 200,500,1500,5000 pièces ; mêmes valeurs temporaires toutes raretés. Déduire copies ET monnaie dans une transaction. Au niveau max, stocker surplus de doublons sans conversion (choix temporaire).
- Standard : 100 pièces par tirage, 10 tirages=1000, poids raretés 55/30/12/3 % ; uniforme au sein d'une rareté via poids 1 ; aucun pity, bannière ciblée ni prix dynamique dans MVP. Pour 10 tirages, débiter une seule fois et produire 10 tirages indépendants avec traitement séquentiel des doublons. Chaque rareté à poids positif doit avoir au moins un personnage actif. Test de garantie : ne pas forcer une légendaire par défaut ; fixture permettant de tester les déblocages.
- Commune niveau 1 : 100 pièces par 6 h, capacité 200. Jusqu'à 3 communes actives ; niveaux 1–5 : revenu 100/125/150/175/200 et plafond 2 fois revenu. Pour v1, compter seulement intervalles complets depuis lastAccrualMs, conserver reste ; à saturation jeter le temps excédentaire, collecter uniquement le stock existant. Changement de slot/level : accrual à anciens paramètres, appliquer nouveau niveau/plafond à partir de maintenant ; commune inactive ne génère pas, stock conservé et collectable. Horloge reculée : aucun crédit jusqu'au retour du temps valide. Commune gratuite évite blocage permanent.
- Mises départ 10/25/50 ; légendaires niveaux 1–5 : [10,25,50], [25,50,100], [50,100,250], [100,250,500], [250,500,1000]. Une nouvelle hôte ne modifie pas les probabilités. Monnaie uniquement virtuelle.
- Catalogues de démonstration : 1 commune minimum, deux supports universels + au moins un support par mécanique, au moins une épique, une légendaire de test J04. Pour étapes ultérieures, créer 5 communes, jusqu'à 35 supports spécialisés et 5 hôtes légendaires (placeholders). Le nombre de personnages n'est pas un engagement de contenu final. Prévoir associations multi-effets par data (sans imposer un unique effet par personnage).
- Aucun équilibrage exhaustif ni progression finale à ce stade. Environ toutes les valeurs ci-dessus sont modifiables sans édition du moteur.

## 5. Assets, langues et sauvegarde
- Manifest asset ID -> chemin relatif sous public/assets, type, fallback ; liste de sources/licences documentée. Pas de chemin venant directement d'une sauvegarde, URL distante non nécessaire, pas de texte HTML interprété. UI doit fonctionner avec 100 % de placeholders locaux.
- Noms et descriptions via clés de traduction FR (langue initiale) ; code/IDs anglais ; support futur EN via dictionnaire distinct, pas d'i18n complexe.
- Sauvegarde JSON versionnée : pas de fonctions, Date ou BigInt non sérialisés ; valider limites et références, backup avant migration/import. Un ID inconnu n'est jamais silencieusement converti en autre personnage ; demander mise à jour/migration ou conserver entrée orpheline non jouable si explicitement compatible. Un catalogue de contenu retiré ne détruit pas la collection.
- Les conditions de contenu se déduisent du personnage possédé et niveau requis, pas de booléens dupliqués ; seuls choix de tenue vus/équipés peuvent être persistés.
