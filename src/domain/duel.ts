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
  J01: {
    tags: ["DICE", "DUEL", "REWARD"],
    capabilities: ["PLAYER_DICE", "OPPONENT_DIE", "DUEL_RESULT", "PAYOUT"],
    resolve: resolveDuel,
  },
};
const requirement: Record<DuelEffect, [string, string]> = {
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
    (id !== "D03" || game.tags.includes("DICE"))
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
          phase: z.enum(["reroll", "transform", "evaluation", "reward"]),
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
type Attempt = {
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
    }
    return "applied";
  }
  function phase(name: Phase) {
    const snapshot = () =>
      name === "reward"
        ? decimal(value, places)
        : name === "evaluation"
          ? outcome
          : player + " / " + host;
    slots.forEach((effects, slot) =>
      effects.forEach((id, index) => {
        if (phaseById[id] !== name) return;
        const before = snapshot();
        const status = apply(id);
        attempts.push({
          slot: slot + 1,
          index,
          id,
          phase: name,
          status,
          before,
          after: snapshot(),
        });
      }),
    );
  }
  phase("reroll");
  phase("transform");
  outcome = player === host ? "draw" : player > host ? "win" : "loss";
  phase("evaluation");
  value = BigInt(r.payoutBps[outcome]);
  phase("reward");
  return {
    initial,
    player,
    host,
    outcome,
    multiplier: decimal(value, places),
    attempts,
  };
}
