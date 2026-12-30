import rules4 from "../data/legendary.json";
import { z } from "zod";
import rules from "../data/duel.json";
import type { Rng } from "./random";

const die = z.int().min(1).max(6);
const rate = z.int().min(0).max(10000);
const multiplier = z.int().nonnegative();
export const duelRules = z
  .strictObject({
    sides: z.literal(6),
    payoutBps: z.strictObject({
      loss: multiplier,
      draw: multiplier,
      win: multiplier,
    }),
    D01: z.strictObject({ when: die, to: die }),
    D02: z.strictObject({ maximum: die, chance: rate }),
    D03: z.strictObject({ minimum: die.min(2), chance: rate }),
    D04: z.strictObject({ chance: rate }),
    G01: z.strictObject({ refund: rate }),
    G02: z.strictObject({ bonus: rate }),
    G03: z.strictObject({ chance: rate }),
    G04: z.strictObject({ chance: rate, returnBps: multiplier }),
    G05: z.strictObject({ changes: z.int().positive(), extra: multiplier }),
  })
  .parse(rules);
const phaseById = {
  W01: "reroll",
  W02: "reward",
  W03: "reward",
  W04: "transform",
  N01: "transform",
  N02: "reroll",
  N03: "reward",
  N04: "reward",
  H01: "reveal",
  H02: "reveal",
  H03: "transform",
  H04: "reward",
  P01: "reward",
  P02: "reroll",
  P03: "transform",
  P04: "reward",
  P05: "transform",
  C01: "reroll",
  C02: "reward",
  C03: "reward",
  C04: "transform",
  K01: "reveal",
  K02: "reveal",
  K03: "transform",
  K04: "transform",
  T01: "transform",
  T02: "transform",
  T03: "score",
  T04: "score",
  T05: "score",
  T06: "score",
  D01: "transform",
  D02: "reroll",
  D03: "transform",
  D04: "evaluation",
  G01: "reward",
  G02: "reward",
  G03: "reward",
  G04: "reward",
  G05: "reward",
} as const;
export const effectSchema = z.enum(phaseByIdKeys());
function phaseByIdKeys() {
  return Object.keys(phaseById).filter((k): k is keyof typeof phaseById =>
    Object.hasOwn(phaseById, k),
  );
}
export type DuelEffect = keyof typeof phaseById;
export const games = {
  J05: {
    tags: ["WHEEL", "MULTIPLIER", "REWARD"],
    capabilities: ["SECTOR", "PAYOUT"],
  },
  J06: {
    tags: ["NUMBER", "PREDICTION", "REWARD"],
    capabilities: ["DISTANCE", "PAYOUT"],
  },
  J07: {
    tags: ["CHOICE", "REVEAL", "MULTIPLIER", "REWARD"],
    capabilities: ["EMPTY_OPTION", "BEST_OPTION", "THREE_OPTIONS", "PAYOUT"],
  },
  J08: {
    tags: ["CARDS", "CARD_COMBINATION", "SCORE", "REWARD"],
    capabilities: ["THREE_CARDS", "CATEGORY", "PAYOUT"],
  },
  J02: {
    tags: ["COIN", "PREDICTION", "REWARD"],
    capabilities: ["COIN_SIDE", "PAYOUT"],
  },
  J03: {
    tags: ["CARDS", "CHOICE", "REVEAL", "DUEL", "REWARD"],
    capabilities: ["CARD_RANK", "TWO_OPTIONS", "DUEL_RESULT", "PAYOUT"],
  },
  J04: {
    tags: ["DICE", "DICE_COMBINATION", "SCORE", "REWARD"],
    capabilities: ["PLAYER_DICE", "THREE_DICE", "NUMERIC_SCORE", "PAYOUT"],
  },
  J01: {
    tags: ["DICE", "DUEL", "REWARD"],
    capabilities: ["PLAYER_DICE", "OPPONENT_DIE", "DUEL_RESULT", "PAYOUT"],
    resolve: resolveDuel,
  },
};
const requirement: Record<DuelEffect, [string, string]> = {
  W01: ["WHEEL", "SECTOR"],
  W02: ["MULTIPLIER", "PAYOUT"],
  W03: ["WHEEL", "SECTOR"],
  W04: ["WHEEL", "SECTOR"],
  N01: ["NUMBER", "DISTANCE"],
  N02: ["NUMBER", "DISTANCE"],
  N03: ["NUMBER", "DISTANCE"],
  N04: ["PREDICTION", "PAYOUT"],
  H01: ["CHOICE", "EMPTY_OPTION"],
  H02: ["CHOICE", "BEST_OPTION"],
  H03: ["CHOICE", "THREE_OPTIONS"],
  H04: ["MULTIPLIER", "PAYOUT"],
  P01: ["CARD_COMBINATION", "CATEGORY"],
  P02: ["CARDS", "THREE_CARDS"],
  P03: ["CARD_COMBINATION", "CATEGORY"],
  P04: ["CARD_COMBINATION", "CATEGORY"],
  P05: ["CARDS", "THREE_CARDS"],
  C01: ["COIN", "COIN_SIDE"],
  C02: ["COIN", "COIN_SIDE"],
  C03: ["COIN", "COIN_SIDE"],
  C04: ["COIN", "COIN_SIDE"],
  K01: ["CARDS", "TWO_OPTIONS"],
  K02: ["CARDS", "TWO_OPTIONS"],
  K03: ["CARDS", "CARD_RANK"],
  K04: ["CARDS", "TWO_OPTIONS"],
  T01: ["DICE", "PLAYER_DICE"],
  T02: ["DICE_COMBINATION", "THREE_DICE"],
  T03: ["DICE_COMBINATION", "NUMERIC_SCORE"],
  T04: ["DICE_COMBINATION", "NUMERIC_SCORE"],
  T05: ["DICE", "NUMERIC_SCORE"],
  T06: ["DICE", "NUMERIC_SCORE"],
  D01: ["DICE", "PLAYER_DICE"],
  D02: ["DICE", "PLAYER_DICE"],
  D03: ["DUEL", "OPPONENT_DIE"],
  D04: ["DUEL", "DUEL_RESULT"],
  G01: ["REWARD", "PAYOUT"],
  G02: ["REWARD", "PAYOUT"],
  G03: ["REWARD", "PAYOUT"],
  G04: ["REWARD", "PAYOUT"],
  G05: ["REWARD", "PAYOUT"],
};
export function compatible(
  id: DuelEffect,
  game: Pick<typeof games.J01, "tags" | "capabilities"> = games.J01,
) {
  const [tag, cap] = requirement[id];
  return (
    game.tags.includes(tag) &&
    game.capabilities.includes(cap) &&
    (id !== "D03" || game.tags.includes("DICE")) &&
    (id !== "N01" || game.tags.includes("PREDICTION")) &&
    (id !== "H03" || game.tags.includes("MULTIPLIER")) &&
    (!["H01", "H02"].includes(id) || game.tags.includes("REVEAL"))
  );
}
export const duelResult = z.strictObject({
  initial: z.strictObject({ player: die, host: die }),
  player: die,
  host: die,
  outcome: z.enum(["win", "loss", "draw"]),
  multiplier: z
    .string()
    .max(64)
    .regex(/^\d+(\.\d+)?$/),
  attempts: z
    .array(
      z
        .strictObject({
          slot: z.int().min(1).max(3),
          index: z.int().min(0).max(8),
          id: effectSchema,
          phase: z.enum([
            "reveal",
            "score",
            "reroll",
            "transform",
            "evaluation",
            "reward",
          ]),
          status: z.enum(["applied", "failed", "ineligible"]),
          before: z.string().max(64),
          after: z.string().max(64),
        })
        .refine((a) => a.phase === phaseById[a.id]),
    )
    .max(27),
});
type Phase = (typeof phaseById)[DuelEffect];
type Outcome = "win" | "loss" | "draw";
type Status = "ineligible" | "failed" | "applied";
export type Attempt = {
  slot: number;
  index: number;
  id: DuelEffect;
  phase: Phase;
  status: Status;
  before: string;
  after: string;
};

// Exact decimal fractions. Each proportional effect adds four decimal places.
function decimal(value: bigint, places: number) {
  const digits = value.toString().padStart(places + 1, "0");
  return (digits.slice(0, -places) + "." + digits.slice(-places)).replace(
    /\.?0+$/,
    "",
  );
}
import { J02 as extra, J04 } from "../data/games.json";
const extraTriple = J04.T01;
export type Slots = readonly (readonly DuelEffect[])[];
export function runPhase(
  slots: Slots,
  attempts: Attempt[],
  phase: Phase,
  snapshot: () => string,
  apply: (id: DuelEffect) => Status,
) {
  slots.forEach((effects, slot) =>
    effects.forEach((id, index) => {
      if (phaseById[id] !== phase) return;
      const before = snapshot(),
        status = apply(id);
      attempts.push({
        slot: slot + 1,
        index,
        id,
        phase,
        status,
        before,
        after: snapshot(),
      });
    }),
  );
}
export function reward(
  base: number,
  changes: number,
  slots: Slots,
  attempts: Attempt[],
  rng: Pick<Rng, "chance">,
  prediction?: string,
  correct = false,
  context: { distance?: number; category?: string; sector?: number } = {},
) {
  const r = duelRules;
  let value = 0n,
    places = 4;
  function proportional(rate: number) {
    const unit = 10n ** BigInt(places);
    const gap = value > unit ? value - unit : unit - value;
    value = value * 10000n + gap * BigInt(rate);
    places += 4;
  }
  function apply(id: DuelEffect): Status {
    const unit = 10n ** BigInt(places);
    switch (id) {
      case "W02":
      case "W03":
      case "N03":
      case "N04":
      case "H04":
      case "P01":
      case "P04": {
        const { J05: w, J06: n, J07: h, J08: p } = rules4;
        const bonus = {
          W02: value * 2n === unit ? w.W02 : 0,
          W03: (context.sector ?? 0) >= 30000 ? w.W03 : 0,
          N03: context.distance === 1 ? n.N03 : 0,
          N04: correct ? n.N04 : 0,
          H04: value * 100n === 105n * unit ? h.H04 : 0,
          P01: context.category === "pair" ? p.P01 : 0,
          P04:
            context.category === "straight" || context.category === "royal"
              ? p.P04
              : 0,
        }[id];
        if (!bonus) return "ineligible";
        value += (unit * BigInt(bonus)) / 10000n;
        break;
      }
      case "C02":
      case "C03":
        if (prediction !== (id === "C02" ? "pile" : "face") || !correct)
          return "ineligible";
        value += (unit * BigInt(extra[id])) / 10000n;
        break;
      case "G01":
        if (value >= unit) return "ineligible";
        proportional(r.G01.refund);
        break;
      case "G02":
        if (value <= unit) return "ineligible";
        proportional(r.G02.bonus);
        break;
      case "G03":
        if (value !== 0n) return "ineligible";
        if (!rng.chance(r.G03.chance)) return "failed";
        value = unit;
        break;
      case "G04":
        if (value !== unit) return "ineligible";
        if (!rng.chance(r.G04.chance)) return "failed";
        value = (unit * BigInt(r.G04.returnBps)) / 10000n;
        break;
      case "G05":
        if (changes < r.G05.changes) return "ineligible";
        value += (unit * BigInt(r.G05.extra)) / 10000n;
        break;
      default:
        throw Error("Phase incorrecte");
    }
    return "applied";
  }

  value = BigInt(base);
  runPhase(slots, attempts, "reward", () => decimal(value, places), apply);
  return decimal(value, places);
}
export function resolveDuel(
  rng: Pick<Rng, "nextInt" | "chance">,
  slots: readonly (readonly DuelEffect[])[],
) {
  if (slots.length > 3) throw RangeError("Trois supports maximum");
  const r = duelRules;
  const roll = () => rng.nextInt(1, r.sides);
  let player = roll(),
    host = roll(),
    changes = 0;
  const initial = { player, host };
  const attempts: Attempt[] = [];
  let outcome: Outcome = "draw";
  function apply(id: DuelEffect): Status {
    switch (id) {
      case "T01":
        if (player > extraTriple.max) return "ineligible";
        if (!rng.chance(extraTriple.chance)) return "failed";
        if (player < 6) {
          player++;
          changes++;
        }
        break;
      case "D02": {
        if (player > r.D02.maximum) return "ineligible";
        if (!rng.chance(r.D02.chance)) return "failed";
        const next = roll();
        if (next !== player) changes++;
        player = next;
        break;
      }
      case "D01":
        if (player !== r.D01.when) return "ineligible";
        if (player !== r.D01.to) changes++;
        player = r.D01.to;
        break;
      case "D03":
        if (host < r.D03.minimum) return "ineligible";
        if (!rng.chance(r.D03.chance)) return "failed";
        host--;
        changes++;
        break;
      case "D04":
        if (outcome !== "draw") return "ineligible";
        if (!rng.chance(r.D04.chance)) return "failed";
        outcome = "win";
        break;
      default:
        throw Error("Effet incompatible");
    }
    return "applied";
  }
  const phase = (name: Phase) =>
    runPhase(
      slots,
      attempts,
      name,
      () => (name === "evaluation" ? outcome : player + " / " + host),
      apply,
    );
  phase("reroll");
  phase("transform");
  outcome = player === host ? "draw" : player > host ? "win" : "loss";
  phase("evaluation");
  const multiplier = reward(
    r.payoutBps[outcome],
    changes,
    slots,
    attempts,
    rng,
  );
  return {
    initial,
    player,
    host,
    outcome,
    multiplier,
    attempts,
  };
}
