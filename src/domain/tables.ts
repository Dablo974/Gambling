import { z } from "zod";
import raw from "../data/games.json";
import {
  duelResult,
  duelRules,
  effectSchema,
  runPhase,
  reward,
  type Slots,
  type Attempt,
} from "./duel";
import type { Rng } from "./random";
const rate = z.int().min(0).max(10000),
  nat = z.int().nonnegative(),
  die = z.int().min(1).max(6);
const rules = z
  .strictObject({
    J02: z.strictObject({ win: nat, C01: rate, C02: nat, C03: nat, C04: rate }),
    J03: z.strictObject({
      win: nat,
      loss: nat,
      draw: nat,
      K01: rate,
      K02: z.int().min(2).max(13),
      K03: z.strictObject({
        chance: rate,
        max: z.int().min(2).max(14),
        add: nat,
      }),
      K04: rate,
    }),
    J04: z.strictObject({
      bonus: z.strictObject({
        none: nat,
        pair: nat,
        triple: nat,
        straight: nat,
      }),
      tiers: z
        .array(z.tuple([nat, nat]))
        .min(1)
        .refine((a) => a.every(([v], i) => (i ? v > a[i - 1][0] : v === 3))),
      T01: z.strictObject({ max: die, chance: rate }),
      T02: rate,
      T03: nat,
      T04: nat,
      T05: nat,
      T06: nat,
    }),
  })
  .parse(raw);
const { J02: c, J03: k, J04: t } = rules;
export const side = z.enum(["pile", "face"]);
export type Side = z.infer<typeof side>;
const summary = duelResult.pick({
  attempts: true,
  multiplier: true,
  outcome: true,
});
export const coinResult = summary.extend({
  prediction: side,
  initial: side,
  final: side,
});
const card = z.int().min(0).max(51);
const ranks = z.int().min(2).max(14);
const trio = z.tuple([card, card, card]).refine((a) => new Set(a).size === 3);
export const cardResult = summary.extend({
  cards: trio,
  choice: z.union([z.literal(0), z.literal(1)]),
  selected: z.union([z.literal(0), z.literal(1)]),
  effective: ranks,
});
const dice = z.array(die).length(3);
export const tripleResult = summary.extend({
  initial: dice,
  dice,
  category: z.enum(["none", "pair", "triple", "straight"]),
  score: nat,
  bonus: nat,
  extra: nat,
});
type Rolls = Pick<Rng, "chance" | "nextInt">;
export function flip(rng: Rolls, slots: Slots, prediction: Side) {
  const draw = (): Side => (rng.nextInt(0, 1) ? "pile" : "face");
  const initial = draw(),
    attempts: Attempt[] = [];
  let final = initial,
    changes = 0;
  for (const phase of ["reroll", "transform"] as const)
    runPhase(
      slots,
      attempts,
      phase,
      () => final,
      (id) => {
        if (id !== "C01" && id !== "C04") throw Error("Effet incompatible");
        if (final === prediction) return "ineligible";
        if (!rng.chance(c[id])) return "failed";
        const next = id === "C01" ? draw() : prediction;
        if (next !== final) changes++;
        final = next;
        return "applied";
      },
    );
  const correct = final === prediction;
  return {
    prediction,
    initial,
    final,
    attempts,
    outcome: correct ? "win" : "loss",
    multiplier: reward(
      correct ? c.win : 0,
      changes,
      slots,
      attempts,
      rng,
      prediction,
      correct,
    ),
  };
}
export const rank = (id: number) => (id % 13) + 2;
export const cardName = (id: number) =>
  (["V", "D", "R", "A"][rank(id) - 11] ?? String(rank(id))) +
  ["♣", "♦", "♥", "♠"][Math.floor(id / 13)];
export const deck = Array.from({ length: 52 }, (_, i) => i);
export const dealSchema = z
  .strictObject({
    cards: trio,
    slots: z.array(z.array(effectSchema).min(1).max(9)).max(3),
    attempts: duelResult.shape.attempts,
    revealed: z.boolean(),
    hint: z.boolean(),
    rngState: z.int().min(0).max(4294967295),
    rulesKey: z.literal(JSON.stringify([k, duelRules])),
  })
  .refine((d) => {
    const reveals = d.slots.flatMap((effects, i) =>
      effects.flatMap((id, index) =>
        id === "K01" || id === "K02" ? [{ slot: i + 1, index, id }] : [],
      ),
    );
    return (
      reveals.length === d.attempts.length &&
      reveals.every(({ id, slot, index }, i) => {
        const a = d.attempts[i];
        return (
          a.phase === "reveal" &&
          a.id === id &&
          a.slot === slot &&
          a.index === index &&
          (a.status === "applied" || (id === "K01" && a.status === "failed"))
        );
      }) &&
      d.hint === reveals.some((a) => a.id === "K02") &&
      d.revealed ===
        d.attempts.some((a) => a.id === "K01" && a.status === "applied")
    );
  });
export type Deal = z.infer<typeof dealSchema>;
export function deal(rng: Rng & { state: number }, slots: Slots) {
  const cards = rng.shuffle(deck).slice(0, 3);
  let revealed = false,
    hint = false;
  const attempts: Attempt[] = [];
  runPhase(
    slots,
    attempts,
    "reveal",
    () => (revealed ? "Rangs visibles" : hint ? "Indice" : "Masquées"),
    (id) => {
      if (id === "K02") hint = true;
      else if (id === "K01") {
        if (!rng.chance(k.K01)) return "failed";
        revealed = true;
      } else throw Error("Effet incompatible");
      return "applied";
    },
  );
  return dealSchema.parse({
    cards,
    slots,
    attempts,
    revealed,
    hint,
    rngState: rng.state,
    rulesKey: JSON.stringify([k, duelRules]),
  });
}
export function visibleCards(d: Deal) {
  return {
    host: cardName(d.cards[0]),
    options: d.cards
      .slice(1)
      .map((id, i) =>
        d.revealed
          ? String(rank(id))
          : i === 0 && d.hint
            ? rank(id) <= k.K02
              ? "≤ " + k.K02
              : "> " + k.K02
            : "?",
      ),
  };
}
export function chooseCard(
  rng: Pick<Rng, "chance">,
  d: Pick<Deal, "cards" | "attempts" | "slots">,
  choice: 0 | 1,
) {
  const { cards, slots } = d,
    attempts = [...d.attempts],
    host = rank(cards[0]);
  let selected = choice,
    effective = rank(cards[choice + 1]),
    changes = 0;
  runPhase(
    slots,
    attempts,
    "transform",
    () => String(effective),
    (id) => {
      if (id === "K03") {
        if (effective > k.K03.max) return "ineligible";
        if (!rng.chance(k.K03.chance)) return "failed";
        effective = Math.min(14, effective + k.K03.add);
      } else if (id === "K04") {
        if (effective >= host) return "ineligible";
        if (!rng.chance(k.K04)) return "failed";
        selected = selected === 0 ? 1 : 0;
        effective = rank(cards[selected + 1]);
      } else throw Error("Effet incompatible");
      changes++;
      return "applied";
    },
  );
  let outcome: "win" | "draw" | "loss" =
    effective === host ? "draw" : effective > host ? "win" : "loss";
  runPhase(
    slots,
    attempts,
    "evaluation",
    () => outcome,
    (id) => {
      if (id !== "D04") throw Error("Effet incompatible");
      if (outcome !== "draw") return "ineligible";
      if (!rng.chance(duelRules.D04.chance)) return "failed";
      outcome = "win";
      return "applied";
    },
  );
  return {
    cards,
    choice,
    selected,
    effective,
    attempts,
    outcome,
    multiplier: reward(k[outcome], changes, slots, attempts, rng),
  };
}
export function triple(rng: Rolls, slots: Slots) {
  const roll = () => rng.nextInt(1, 6);
  const initial = [roll(), roll(), roll()],
    dice = [...initial],
    attempts: Attempt[] = [];
  let changes = 0;
  for (const phase of ["reroll", "transform"] as const)
    runPhase(
      slots,
      attempts,
      phase,
      () => dice.join(" · "),
      (id) => {
        const min = Math.min(...dice);
        let index = dice.indexOf(min),
          next = min;
        switch (id) {
          case "D02":
            if (min > duelRules.D02.maximum) return "ineligible";
            if (!rng.chance(duelRules.D02.chance)) return "failed";
            next = roll();
            break;
          case "D01":
            if (min !== duelRules.D01.when) return "ineligible";
            next = duelRules.D01.to;
            break;
          case "T01":
            if (min > t.T01.max) return "ineligible";
            if (!rng.chance(t.T01.chance)) return "failed";
            next = Math.min(6, min + 1);
            break;
          case "T02": {
            const pair = dice.find(
              (n) => dice.filter((x) => x === n).length === 2,
            );
            if (!pair) return "ineligible";
            index = dice.findIndex((x) => x !== pair);
            if (Math.abs(dice[index] - pair) !== 1) return "ineligible";
            if (!rng.chance(t.T02)) return "failed";
            next = pair;
            break;
          }
          default:
            throw Error("Effet incompatible");
        }
        if (dice[index] !== next) changes++;
        dice[index] = next;
        return "applied";
      },
    );
  const count = new Set(dice).size;
  const category =
    count === 1
      ? "triple"
      : count === 2
        ? "pair"
        : Math.max(...dice) - Math.min(...dice) === 2
          ? "straight"
          : "none";
  const bonus = t.bonus[category],
    base = dice.reduce((a, b) => a + b) + bonus;
  let extra = 0;
  runPhase(
    slots,
    attempts,
    "score",
    () => String(base + extra),
    (id) => {
      const add =
        id === "T03" && category === "straight"
          ? t.T03
          : id === "T04" && category === "triple"
            ? t.T04
            : id === "T05" && dice.every((n) => n % 2 === 0)
              ? t.T05
              : id === "T06"
                ? t.T06 * dice.filter((n) => n === 6).length
                : 0;
      if (!add) return "ineligible";
      extra += add;
      return "applied";
    },
  );
  const score = base + extra;
  const tier = t.tiers.reduce((a, b) => (score >= b[0] ? b : a));
  const multiplier = reward(tier[1], changes, slots, attempts, rng);
  return {
    initial,
    dice,
    category,
    score,
    bonus,
    extra,
    attempts,
    multiplier,
    outcome:
      Number(multiplier) > 1 ? "win" : Number(multiplier) < 1 ? "loss" : "draw",
  };
}
