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

export type StartRound = {
  gameId: "J01";
  commandId: string;
  expectedRevision: number;
  wager: number;
  supportIds: string[];
  practice: boolean;
};
export class RoundError extends Error {}
export function supports(s: Save) {
  return catalog.characters.flatMap((c) => {
    const owned = s.owned[c.id];
    if (!owned || c.rarity === "common" || c.rarity === "legendary") return [];
    const effects = c.levels[owned.level - 1].modifiers.filter((id) =>
      compatible(id),
    );
    return effects.length
      ? [
          {
            id: c.id,
            name: fr[c.id as keyof typeof fr],
            effects,
            level: owned.level,
          },
        ]
      : [];
  });
}
export function project(s: Save) {
  return {
    team: s.teams.J01 ?? [],
    supports: supports(s),
    last: s.recentResults.at(-1),
    reduced: s.settings.reducedMotion,
    bets: catalog.starterBets.map((wager) => ({
      wager,
      available: s.balance >= wager,
    })),
  };
}
export function settle(s: Save, command: StartRound, seed: () => number) {
  const { supportIds, wager, practice, commandId, gameId } = command;
  if (gameId !== "J01" || !catalog.starterBets.includes(wager))
    throw new RoundError("Jeu ou mise invalide.");
  if (!practice && s.balance < wager)
    throw new RoundError("Solde insuffisant.");
  if (supportIds.length > 3 || new Set(supportIds).size !== supportIds.length)
    throw new RoundError("Équipe invalide.");
  const available = supports(s);
  const slots = supportIds.map((id) => {
    const member = available.find((x) => x.id === id);
    if (!member) throw new RoundError("Support indisponible.");
    return member.effects;
  });
  const rng = new Random(practice ? seed() : (s.rngState ?? seed()));
  const result = games[gameId].resolve(rng, slots);
  const gross = payout(wager, result.multiplier);
  const round = roundSchema.parse({
    gameId,
    id: commandId,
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
    balance: change(change(s.balance, -wager), gross),
    rngState: rng.state,
    teams: { ...s.teams, [gameId]: supportIds },
    recentResults: [...s.recentResults, round].slice(-20),
    lastCommandIds: [...s.lastCommandIds, commandId].slice(-100),
  };
  return { round, next };
}
