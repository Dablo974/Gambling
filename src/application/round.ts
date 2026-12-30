import {
  wheel,
  mystery,
  hide,
  clues,
  openChest,
  poker,
  target,
} from "@/domain/legendary";
import {
  flip,
  triple,
  deal,
  chooseCard,
  side,
  visibleCards,
  type Side,
} from "@/domain/tables";
import { pendingSchema, type Pending, type Round } from "@/domain/model";
export type Game = Round["gameId"];
import {
  catalog,
  change,
  payout,
  roundSchema,
  type Save,
} from "@/domain/model";
import { games, compatible } from "@/domain/duel";
import { Random } from "@/domain/random";
import fr from "@/data/fr.json";

// Keep the receipt of every round still visible in the history.
export function trackCommand(s: Save, id: string) {
  const ids = [...s.lastCommandIds, id];
  if (ids.length > 100) {
    const retained = new Set(s.recentResults.map((r) => r.id));
    ids.splice(
      ids.findIndex((key) => !retained.has(key)),
      1,
    );
  }
  return ids;
}

export type StartRound = {
  gameId: Game;
  prediction?: Side | number;
  commandId: string;
  expectedRevision: number;
  wager: number;
  supportIds: string[];
  practice: boolean;
};
export class RoundError extends Error {}
export function supports(s: Save, gameId: Game) {
  return catalog.characters.flatMap((c) => {
    const owned = s.owned[c.id];
    if (!owned || c.rarity === "common" || c.rarity === "legendary") return [];
    const effects = c.levels[owned.level - 1].modifiers.filter((id) =>
      compatible(id, games[gameId]),
    );
    return effects.length
      ? [
          {
            id: c.id,
            name: fr[c.id as keyof typeof fr],
            effects,
            inactive: c.levels[owned.level - 1].modifiers.filter(
              (m) => !effects.includes(m),
            ),
            level: owned.level,
          },
        ]
      : [];
  });
}

export function publicDeal(p: Pending) {
  return {
    status: "awaitingChoice" as const,
    id: p.id,
    wager: p.wager,
    supportIds: p.supportIds,
    ...(p.gameId === "J03"
      ? visibleCards(p.deal)
      : { host: "", options: clues(p.deal) }),
  };
}
export type Open = ReturnType<typeof publicDeal>;
export function project(s: Save, gameId: Game) {
  const host = catalog.characters.find(
    (c) => c.rarity === "legendary" && c.gameId === gameId,
  );
  const level = host && s.owned[host.id]?.level;
  const bets =
    host?.rarity === "legendary"
      ? host.levels[(level || 1) - 1].bets
      : catalog.starterBets;
  const last = [...s.recentResults].reverse().find((r) => r.gameId === gameId);
  return {
    gameId,
    hostName: host ? fr[host.id as keyof typeof fr] : undefined,
    locked: !!host && !level,
    team: s.teams[gameId] ?? [],
    supports: supports(s, gameId),
    last,
    reduced: s.settings.reducedMotion,
    bets: bets.map((wager) => ({ wager, available: s.balance >= wager })),
  };
}
function finish(
  s: Save,
  practice: boolean,
  id: string,
  gameId: Game,
  wager: number,
  supportIds: string[],
  result:
    | ReturnType<typeof wheel>
    | ReturnType<typeof mystery>
    | ReturnType<typeof openChest>
    | ReturnType<typeof poker>
    | ReturnType<typeof flip>
    | ReturnType<typeof triple>
    | ReturnType<typeof chooseCard>
    | ReturnType<typeof games.J01.resolve>,
  rng: Random,
  alreadyPaid = false,
) {
  const gross = payout(wager, result.multiplier);
  const round = roundSchema.parse({
    gameId,
    id,
    status: "settled",
    wager,
    supportIds,
    result,
    gross,
    net: gross - wager,
  });
  if (practice) return { round };
  const next: Save = {
    ...s,
    balance: change(alreadyPaid ? s.balance : change(s.balance, -wager), gross),
    rngState: rng.state,
    teams: { ...s.teams, [gameId]: supportIds },
    recentResults: [...s.recentResults, round].slice(-20),
    lastCommandIds: alreadyPaid ? s.lastCommandIds : trackCommand(s, id),
  };
  delete next.pendingRound;
  return { round, next };
}
export function complete(
  s: Save,
  p: Pending,
  choice: number,
  practice: boolean,
) {
  if (choice !== 0 && choice !== 1 && !(p.gameId === "J07" && choice === 2))
    throw new RoundError("Choix inconnu.");
  const rng = new Random(p.deal.rngState);
  return finish(
    s,
    practice,
    p.id,
    p.gameId,
    p.wager,
    p.supportIds,
    p.gameId === "J07"
      ? openChest(rng, p.deal, choice)
      : chooseCard(rng, p.deal, choice === 1 ? 1 : 0),
    rng,
    true,
  );
}
export function settle(
  s: Save,
  command: StartRound,
  seed: () => number,
): { round: Round; next?: Save } | { pending: Pending; next?: Save } {
  const { supportIds, wager, practice, commandId, gameId } = command;
  if (!catalog.games.includes(gameId) || typeof practice !== "boolean")
    throw new RoundError("Jeu invalide.");
  if (!practice && s.pendingRound)
    throw new RoundError("Terminez d’abord votre choix.");
  const view = project(s, gameId);
  if (view.locked && !practice)
    throw new RoundError(view.hostName + " est requise.");
  if (!view.bets.some((b) => b.wager === wager))
    throw new RoundError("Mise invalide.");
  if (!practice && s.balance < wager)
    throw new RoundError("Solde insuffisant.");
  if (supportIds.length > 3 || new Set(supportIds).size !== supportIds.length)
    throw new RoundError("Équipe invalide.");
  const slots = supportIds.map((id) => {
    const member = view.supports.find((x) => x.id === id);
    if (!member) throw new RoundError("Support indisponible.");
    return member.effects;
  });
  const rng = new Random(practice ? seed() : (s.rngState ?? seed()));
  if (gameId === "J03" || gameId === "J07") {
    const pending = pendingSchema.parse({
      gameId,
      id: commandId,
      supportIds,
      wager,
      deal: gameId === "J03" ? deal(rng, slots) : hide(rng, slots),
    });
    if (practice) return { pending };
    return {
      pending,
      next: {
        ...s,
        pendingRound: pending,
        balance: change(s.balance, -wager),
        rngState: rng.state,
        teams: { ...s.teams, [gameId]: supportIds },
        lastCommandIds: trackCommand(s, commandId),
      },
    };
  }
  const result =
    gameId === "J01"
      ? games.J01.resolve(rng, slots)
      : gameId === "J02"
        ? flip(rng, slots, side.parse(command.prediction))
        : gameId === "J04"
          ? triple(rng, slots)
          : gameId === "J05"
            ? wheel(rng, slots)
            : gameId === "J06"
              ? mystery(rng, slots, target.parse(command.prediction))
              : poker(rng, slots);
  return finish(s, practice, commandId, gameId, wager, supportIds, result, rng);
}
