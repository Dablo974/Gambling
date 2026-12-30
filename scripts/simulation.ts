import { z } from "zod";
import { games, compatible, resolveDuel, type Slots } from "../src/domain/duel";
import { Random, type Rng } from "../src/domain/random";
import {
  flip,
  triple,
  deal,
  visibleCards,
  chooseCard,
} from "../src/domain/tables";
import {
  wheel,
  mystery,
  hide,
  clues,
  openChest,
  poker,
} from "../src/domain/legendary";
import { catalog, payout } from "../src/domain/model";
import { enumerate } from "./enumeration";

const positive = z.coerce.number().int().positive();
const options = z.strictObject({
  game: z
    .enum(Object.keys(games) as [keyof typeof games, ...(keyof typeof games)[]])
    .default("J01"),
  supports: z.string().optional(),
  levels: z.string().optional(),
  wager: positive.optional(),
  seed: z.coerce.number().int().min(0).max(4294967295).default(42),
  rounds: positive.min(2).default(10000),
  seconds: z.coerce.number().positive().default(5),
  target: positive.max(10).default(5),
  policy: z.enum(["blind", "optimal"]).default("optimal"),
  mode: z.enum(["wallet", "theoretical"]).default("theoretical"),
  permutations: z.boolean().default(false),
  limit: positive.default(20),
});
type Options = z.output<typeof options>;
type Member = { id: string; level: number; effects: Slots[number] };
function* orders(pool: Member[], prefix: Member[] = []): Generator<Member[]> {
  yield prefix;
  if (prefix.length < 3)
    for (const m of pool)
      yield* orders(
        pool.filter((x) => x !== m),
        [...prefix, m],
      );
}

function card(options: string[]) {
  return options[0].startsWith("≤") || Number(options[1]) > Number(options[0])
    ? 1
    : 0;
}
function chest(labels: string[]) {
  const best = labels.indexOf("Meilleur");
  return best >= 0 ? best : labels.indexOf("?");
}
function play(o: Options, slots: Slots, rng: Rng & { state: number }) {
  const blind = o.policy === "blind";
  switch (o.game) {
    case "J01":
      return resolveDuel(rng, slots);
    case "J02":
      return flip(rng, slots, "pile");
    case "J03": {
      const d = deal(rng, slots);
      return chooseCard(rng, d, blind ? 0 : card(visibleCards(d).options));
    }
    case "J04":
      return triple(rng, slots);
    case "J05":
      return wheel(rng, slots);
    case "J06":
      return mystery(rng, slots, o.target);
    case "J07": {
      const d = hide(rng, slots);
      return openChest(rng, d, blind ? 0 : chest(clues(d)));
    }
    case "J08":
      return poker(rng, slots);
  }
}

function report(o: Options, team: Member[], wager: number) {
  const slots = team.map((m) => m.effects),
    effects = slots.flat();
  const exact =
    o.mode === "theoretical" &&
    !effects.some((id) => id === "P02" || id === "P05");
  const distribution = new Map<number, number>();
  const activation: Record<string, number> = Object.fromEntries(
    effects.map((id) => [id, 0]),
  );
  let outcomes = 0;
  function record(rng: Rng & { state: number }, weight: number) {
    const result = play(o, slots, rng);
    const r =
      o.mode === "wallet"
        ? payout(wager, result.multiplier) / wager
        : Number(result.multiplier);
    distribution.set(r, (distribution.get(r) ?? 0) + weight);
    for (const id of new Set(
      result.attempts.filter((a) => a.status === "applied").map((a) => a.id),
    ))
      activation[id] += weight;
    outcomes++;
  }
  if (exact) enumerate(o.game, record);
  else {
    const rng = new Random(o.seed);
    for (let i = 0; i < o.rounds; i++) record(rng, 1 / o.rounds);
  }
  const bins = [...distribution].sort(([a], [b]) => a - b);
  const sum = (f: (r: number) => number) =>
    bins.reduce((s, [r, p]) => s + p * f(r), 0);
  const mass = sum(() => 1);
  if (Math.abs(mass - 1) > 1e-7) throw Error("Distribution incomplète");
  for (const id in activation)
    activation[id] = Math.min(1, activation[id] / mass);
  const meanReturn = sum((r) => r) / mass;
  const sd = Math.sqrt(sum((r) => (r - meanReturn) ** 2) / mass);
  function quantile(q: number) {
    let cumulative = 0;
    for (const [r, p] of bins) {
      cumulative += p;
      if (cumulative + 1e-12 >= q * mass) return r * wager;
    }
    throw Error("Quantile absent");
  }
  return {
    game: o.game,
    catalogVersion: catalog.version,
    team,
    seed: o.seed,
    mode: o.mode,
    policy: o.policy,
    target: o.game === "J06" ? o.target : null,
    wager,
    rounds: o.rounds,
    simulatedSeconds: o.seconds * o.rounds,
    method: exact ? "exact" : "monteCarlo",
    outcomes,
    meanReturn,
    meanNet: (meanReturn - 1) * wager,
    sd,
    standardError: exact ? 0 : sd / Math.sqrt(o.rounds - 1),
    lossProbability: sum((r) => Number(r < 1)) / mass,
    totalLossProbability: sum((r) => Number(r === 0)) / mass,
    activation,
    grossQuantiles: [0.05, 0.25, 0.5, 0.75, 0.95].map(quantile),
  };
}
export function simulate(input: unknown) {
  const o = options.parse(input);
  const host = catalog.characters.find(
    (c) => c.rarity === "legendary" && c.gameId === o.game,
  );
  const bets =
    host?.rarity === "legendary"
      ? host.levels.flatMap((l) => l.bets)
      : catalog.starterBets;
  const wager = o.wager ?? bets[0];
  if (!bets.includes(wager))
    throw Error("Mises disponibles en centimes : " + bets.join(", "));
  const available = catalog.characters.flatMap((c) =>
    c.rarity === "rare" || c.rarity === "epic" ? [c] : [],
  );
  const ids =
    o.supports?.split(",") ??
    (o.permutations
      ? available
          .filter((c) =>
            c.levels[0].modifiers.some((id) => compatible(id, games[o.game])),
          )
          .map((c) => c.id)
      : []);
  const levels =
    o.levels?.split(",").map((x) => positive.parse(x)) ?? ids.map(() => 1);
  if (levels.length !== ids.length || (!o.permutations && ids.length > 3))
    throw Error("Équipe ou niveaux invalides");
  const pool = ids.map((key, i) => {
    const c = available.find(
      (x) => x.id === key || x.levels[0].modifiers.some((id) => id === key),
    );
    const level = levels[i];
    const effects = c?.levels[level - 1]?.modifiers.filter((id) =>
      compatible(id, games[o.game]),
    );
    if (!c || !effects?.length)
      throw Error("Support incompatible ou niveau invalide : " + key);
    return { id: c.id, level, effects };
  });
  if (new Set(pool.map((m) => m.id)).size !== pool.length)
    throw Error("Support répété");
  const reports = [];
  for (const team of o.permutations ? orders(pool) : [pool]) {
    reports.push(report(o, team, wager));
    if (reports.length === o.limit) break;
  }
  return reports;
}
export function csv(rows: ReturnType<typeof simulate>) {
  const encode = (v: unknown) =>
    '"' +
    String(typeof v === "object" ? JSON.stringify(v) : v).replaceAll(
      '"',
      '""',
    ) +
    '"';
  return [
    Object.keys(rows[0]).join(","),
    ...rows.map((row) => Object.values(row).map(encode).join(",")),
  ].join("\n");
}
