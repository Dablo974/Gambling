import { z } from "zod";
import raw from "../data/legendary.json";
import {
  duelResult,
  duelRules,
  effectSchema,
  runPhase,
  reward,
  type Attempt,
  type Slots,
} from "./duel";
import { deck, rank, cardName } from "./tables";
import type { Rng } from "./random";
const nat = z.int().nonnegative(),
  rate = nat.max(10000);
const {
  J05: w,
  J06: n,
  J07: h,
  J08: p,
} = z
  .strictObject({
    J05: z.strictObject({
      sectors: z.array(nat).length(20),
      W01: rate,
      W02: nat,
      W03: nat,
      W04: rate,
    }),
    J06: z.strictObject({
      center: nat,
      edge: nat,
      near: nat,
      N01: rate,
      N02: rate,
      N03: nat,
      N04: nat,
    }),
    J07: z.strictObject({
      values: z
        .tuple([z.literal(0), nat, nat])
        .refine((a) => a[1] > 0 && a[2] > a[1]),
      H01: rate,
      H02: rate,
      H03: rate,
      H04: nat,
    }),
    J08: z.strictObject({
      pay: z.strictObject({
        high: nat,
        pair: nat,
        flush: nat,
        straight: nat,
        trips: nat,
        royal: nat,
      }),
      P01: nat,
      P02: rate,
      P03: rate,
      P04: nat,
      P05: rate,
    }),
  })
  .parse(raw);
const summary = duelResult.pick({
  attempts: true,
  multiplier: true,
  outcome: true,
});
const sector = nat.max(19),
  index = nat.max(2);
export const target = z.int().min(1).max(10);
const permutation = z
  .array(nat)
  .length(3)
  .refine((a) => new Set(a).size === 3 && a.every((x) => h.values.includes(x)));
const cards = z.array(nat.max(51)).length(3);
const physical = cards.refine((a) => new Set(a).size === 3);
export const wheelResult = summary.extend({
  initial: sector,
  sector,
  base: nat,
});
export const numberResult = summary.extend({
  initial: target,
  number: target,
  prediction: target,
  distance: nat.max(9),
});
export const chestResult = summary.extend({
  choice: index,
  selected: index,
  values: permutation,
});
export const pokerResult = summary
  .extend({
    initial: physical,
    physical,
    effective: cards,
    category: z.enum(["high", "pair", "flush", "straight", "trips", "royal"]),
  })
  .refine(
    (r) =>
      r.category === classify(r.effective) &&
      r.physical.every(
        (card, i) => card === r.initial[i] || !r.initial.includes(card),
      ),
  );
type Roll = Pick<Rng, "nextInt" | "chance">;
function outcome(multiplier: string) {
  return Number(multiplier) > 1
    ? "win"
    : Number(multiplier) < 1
      ? "loss"
      : "draw";
}
export function wheel(rng: Roll, slots: Slots) {
  const spin = () => rng.nextInt(0, w.sectors.length - 1);
  const initial = spin(),
    attempts: Attempt[] = [];
  let sector = initial,
    changes = 0;
  runPhase(
    slots,
    attempts,
    "reroll",
    () => String(sector + 1),
    (id) => {
      if (id !== "W01") throw Error();
      if (w.sectors[sector] !== 0) return "ineligible";
      if (!rng.chance(w.W01)) return "failed";
      const next = spin();
      if (next !== sector) changes++;
      sector = next;
      return "applied";
    },
  );
  let base = w.sectors[sector];
  runPhase(
    slots,
    attempts,
    "transform",
    () => String(base / 10000),
    (id) => {
      if (id !== "W04") throw Error();
      if (base) return "ineligible";
      if (!rng.chance(w.W04)) return "failed";
      base = 10000;
      changes++;
      return "applied";
    },
  );
  const multiplier = reward(
    base,
    changes,
    slots,
    attempts,
    rng,
    undefined,
    false,
    { sector: w.sectors[sector] },
  );
  return {
    initial,
    sector,
    base,
    attempts,
    multiplier,
    outcome: outcome(multiplier),
  };
}
export function mystery(rng: Roll, slots: Slots, prediction: number) {
  target.parse(prediction);
  const draw = () => rng.nextInt(1, 10);
  const initial = draw(),
    attempts: Attempt[] = [];
  let number = initial,
    changes = 0;
  runPhase(
    slots,
    attempts,
    "reroll",
    () => String(number),
    (id) => {
      if (id !== "N02") throw Error();
      if (Math.abs(number - prediction) < 4) return "ineligible";
      if (!rng.chance(n.N02)) return "failed";
      const next = draw();
      if (next !== number) changes++;
      number = next;
      return "applied";
    },
  );
  let distance = Math.abs(number - prediction);
  runPhase(
    slots,
    attempts,
    "transform",
    () => "Écart " + distance,
    (id) => {
      if (id !== "N01") throw Error();
      if (!distance) return "ineligible";
      if (!rng.chance(n.N01)) return "failed";
      distance--;
      changes++;
      return "applied";
    },
  );
  const base =
    distance === 0
      ? prediction === 1 || prediction === 10
        ? n.edge
        : n.center
      : distance === 1
        ? n.near
        : 0;
  const multiplier = reward(
    base,
    changes,
    slots,
    attempts,
    rng,
    undefined,
    distance === 0,
    { distance },
  );
  return {
    initial,
    number,
    prediction,
    distance,
    attempts,
    multiplier,
    outcome: outcome(multiplier),
  };
}
const rulesKey = JSON.stringify([h, w.W02, duelRules]);
export const chestSchema = z
  .strictObject({
    values: permutation,
    slots: z.array(z.array(effectSchema).min(1).max(9)).max(3),
    attempts: duelResult.shape.attempts,
    rngState: nat.max(4294967295),
    rulesKey: z.literal(rulesKey),
  })
  .refine((d) => {
    const hints = d.slots.flatMap((xs, i) =>
      xs.flatMap((id, index) =>
        id === "H01" || id === "H02" ? [{ slot: i + 1, index, id }] : [],
      ),
    );
    return (
      hints.length === d.attempts.length &&
      hints.every((x, i) => {
        const a = d.attempts[i];
        return (
          a.id === x.id &&
          x.index === a.index &&
          x.slot === a.slot &&
          a.status !== "ineligible"
        );
      })
    );
  });
type Chests = z.infer<typeof chestSchema>;
export function hide(rng: Rng & { state: number }, slots: Slots) {
  const values = rng.shuffle(h.values),
    attempts: Attempt[] = [];
  let shown = 0;
  runPhase(
    slots,
    attempts,
    "reveal",
    () => shown + " indice(s)",
    (id) => {
      if (id !== "H01" && id !== "H02") throw Error();
      if (!rng.chance(h[id])) return "failed";
      shown++;
      return "applied";
    },
  );
  return chestSchema.parse({
    values,
    slots,
    attempts,
    rngState: rng.state,
    rulesKey,
  });
}
export function clues(d: Chests) {
  const known = (id: string) =>
    d.attempts.some((a) => a.id === id && a.status === "applied");
  return d.values.map((v, i) =>
    known("H01") && v === 0
      ? "Vide"
      : i === 0 && known("H02")
        ? v === h.values[2]
          ? "Meilleur"
          : "Pas le meilleur"
        : "?",
  );
}
export function openChest(
  rng: Roll,
  d: Pick<Chests, "slots" | "values" | "attempts">,
  choice: number,
) {
  index.parse(choice);
  const { slots, values } = d,
    attempts = [...d.attempts];
  let selected = choice;
  runPhase(
    slots,
    attempts,
    "transform",
    () => "Coffre " + (selected + 1),
    (id) => {
      if (id !== "H03") throw Error();
      if (values[selected] !== 0) return "ineligible";
      if (!rng.chance(h.H03)) return "failed";
      selected = [0, 1, 2].filter((i) => i !== choice)[rng.nextInt(0, 1)];
      return "applied";
    },
  );
  const multiplier = reward(
    values[selected],
    Number(selected !== choice),
    slots,
    attempts,
    rng,
  );
  return {
    choice,
    selected,
    values,
    attempts,
    multiplier,
    outcome: outcome(multiplier),
  };
}
const suit = (id: number) => Math.floor(id / 13);
export function classify(a: readonly number[]): keyof typeof p.pay {
  const [x, y, z] = a.map(rank).sort((a, b) => a - b);
  const straight =
    (x + 1 === y && y + 1 === z) || (x === 2 && y === 3 && z === 14);
  const flush = new Set(a.map(suit)).size === 1;
  return straight && flush
    ? "royal"
    : x === z
      ? "trips"
      : straight
        ? "straight"
        : flush
          ? "flush"
          : x === y || y === z
            ? "pair"
            : "high";
}
export function poker(rng: Pick<Rng, "shuffle" | "chance">, slots: Slots) {
  const shuffled = rng.shuffle(deck),
    initial = shuffled.slice(0, 3),
    physical = [...initial],
    effective = [...initial],
    attempts: Attempt[] = [];
  let changes = 0,
    cursor = 3;
  for (const phase of ["reroll", "transform"] as const)
    runPhase(
      slots,
      attempts,
      phase,
      () => effective.map(cardName).join(" "),
      (id) => {
        const ranks = effective.map(rank),
          min = ranks.indexOf(Math.min(...ranks));
        if (id === "P02") {
          if (classify(effective) !== "high") return "ineligible";
          if (!rng.chance(p.P02)) return "failed";
          physical[min] = effective[min] = shuffled[cursor++];
        } else if (id === "P03") {
          const suits = effective.map(suit),
            pair = suits.find((x) => suits.filter((y) => y === x).length === 2);
          if (pair === undefined) return "ineligible";
          if (!rng.chance(p.P03)) return "failed";
          const i = suits.findIndex((x) => x !== pair);
          effective[i] = pair * 13 + (effective[i] % 13);
        } else if (id === "P05") {
          if (
            ranks[min] === 14 ||
            !ranks.some((r, i) =>
              ranks.some((v, j) => i !== j && Math.abs(v - r) <= 1),
            )
          )
            return "ineligible";
          if (!rng.chance(p.P05)) return "failed";
          effective[min]++;
        } else throw Error("Effet incompatible");
        changes++;
        return "applied";
      },
    );
  const category = classify(effective);
  const multiplier = reward(
    p.pay[category],
    changes,
    slots,
    attempts,
    rng,
    undefined,
    false,
    { category },
  );
  return {
    initial,
    physical,
    effective,
    category,
    multiplier,
    attempts,
    outcome: outcome(multiplier),
  };
}
