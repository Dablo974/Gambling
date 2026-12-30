import {
  wheelResult,
  numberResult,
  chestResult,
  pokerResult,
  chestSchema,
} from "./legendary";
import { coinResult, cardResult, tripleResult, dealSchema } from "./tables";
import { z } from "zod";
import { compatible, games, duelResult, effectSchema } from "./duel";
import data from "../data/economy.json";
import fr from "../data/fr.json";
const nat = z.int().nonnegative(),
  positive = z.int().positive();
const unique = <T>(a: T[]) => new Set(a).size === a.length;
const bets = z
  .array(positive)
  .min(1)
  .refine((a) => a.every((x, i) => !i || x > a[i - 1]));
const id = z
  .string()
  .regex(/^[a-z]+$/)
  .refine((k) => Object.hasOwn(fr, k));
const hosts = z.enum(["J04", "J05", "J06", "J07", "J08"]);
const game = z.enum(["J01", "J02", "J03", ...hosts.options]);
const rarity = z.enum(["common", "rare", "epic", "legendary"]);
const character = z.discriminatedUnion("rarity", [
  z.strictObject({
    id,
    rarity: z.literal("common"),
    levels: z
      .array(
        z
          .strictObject({
            income: positive,
            capacity: positive,
            intervalMs: positive,
          })
          .refine((l) => l.capacity >= l.income),
      )
      .length(5),
  }),
  z.strictObject({
    id,
    rarity: z.enum(["rare", "epic"]),
    levels: z
      .array(
        z.strictObject({
          modifiers: z.array(effectSchema).min(1).refine(unique),
        }),
      )
      .length(5),
  }),
  z.strictObject({
    id,
    rarity: z.literal("legendary"),
    gameId: hosts,
    levels: z.array(z.strictObject({ bets })).length(5),
  }),
]);
export const catalogSchema = z
  .strictObject({
    version: z.string().min(1),
    limit: positive,
    balance: nat,
    slots: positive,
    starter: z.array(id).length(3).refine(unique),
    starterBets: bets,
    games: z.array(game).length(8).refine(unique),
    characters: z.array(character),
    content: z
      .array(
        z
          .strictObject({
            id: z.string().regex(/^[a-z]+$/),
            name: z.string().min(1),
            kind: z.enum(["outfit", "illustration", "dialogue"]),
            level: positive.max(5),
            lines: z.array(z.string().min(1)).min(1).optional(),
          })
          .refine((x) => x.kind !== "dialogue" || !!x.lines),
      )
      .refine(
        (xs) =>
          unique(xs.map((x) => x.id)) &&
          xs.some((x) => x.kind === "outfit" && x.level === 1),
      ),
    upgrades: z
      .array(z.strictObject({ copies: positive, cost: nat }))
      .length(4),
    banner: z.strictObject({
      price: positive,
      weights: z.record(rarity, nat),
      pool: z.array(z.strictObject({ id, weight: positive })).min(1),
    }),
  })
  .refine((c) => {
    const ids = c.characters.map((x) => x.id),
      pool = c.banner.pool.map((x) => x.id);
    return (
      unique(ids) &&
      hosts.options.every(
        (g) =>
          c.characters.filter((x) => x.rarity === "legendary" && x.gameId === g)
            .length === 1,
      ) &&
      unique(pool) &&
      c.banner.pool.reduce((n, x) => n + x.weight, 0) <= 2 ** 32 &&
      pool.every((x) => ids.includes(x)) &&
      c.starter.every((x, i) =>
        c.characters.some(
          (y) => y.id === x && y.rarity === (i ? "rare" : "common"),
        ),
      ) &&
      Object.values(c.banner.weights).reduce((a, b) => a + b) === 10000 &&
      rarity.options.every(
        (r) =>
          !c.banner.weights[r] ||
          c.characters.some((x) => x.rarity === r && pool.includes(x.id)),
      ) &&
      [
        c.balance,
        c.banner.price,
        ...c.starterBets,
        ...c.upgrades.map((x) => x.cost),
      ].every((x) => x <= c.limit) &&
      c.characters.every((x) =>
        x.levels.every((l) =>
          "bets" in l
            ? l.bets.every((b) => b <= c.limit)
            : !("capacity" in l) || l.capacity <= c.limit,
        ),
      )
    );
  });
export const catalog = catalogSchema.parse(data);
export const money = nat.max(catalog.limit);
const owned = z.strictObject({
  level: positive.max(5),
  copies: nat,
  passive: z.strictObject({ stored: money, lastAccrualMs: nat }).optional(),
});
const list = z.array(id).max(3).refine(unique);
const baseRound = z.strictObject({
  id: z.string().min(1).max(100),

  status: z.literal("settled"),
  supportIds: list,
  wager: money.refine((n) => n > 0),
  gross: money,
  net: z.int(),
});
const pendingBase = baseRound.pick({ id: true, supportIds: true, wager: true });
export const pendingSchema = z
  .discriminatedUnion("gameId", [
    pendingBase.extend({ gameId: z.literal("J03"), deal: dealSchema }),
    pendingBase.extend({ gameId: z.literal("J07"), deal: chestSchema }),
  ])
  .refine(
    (p) =>
      p.supportIds.length === p.deal.slots.length &&
      (p.gameId === "J07" || catalog.starterBets.includes(p.wager)),
  );
export type Pending = z.infer<typeof pendingSchema>;
export const roundSchema = z
  .discriminatedUnion("gameId", [
    baseRound.extend({ gameId: z.literal("J01"), result: duelResult }),
    baseRound.extend({ gameId: z.literal("J02"), result: coinResult }),
    baseRound.extend({ gameId: z.literal("J03"), result: cardResult }),
    baseRound.extend({ gameId: z.literal("J04"), result: tripleResult }),
    baseRound.extend({ gameId: z.literal("J05"), result: wheelResult }),
    baseRound.extend({ gameId: z.literal("J06"), result: numberResult }),
    baseRound.extend({ gameId: z.literal("J07"), result: chestResult }),
    baseRound.extend({ gameId: z.literal("J08"), result: pokerResult }),
  ])
  .refine((r) =>
    hosts.safeParse(r.gameId).success
      ? catalog.characters.some(
          (c) =>
            c.rarity === "legendary" &&
            c.gameId === r.gameId &&
            c.levels.some((l) => l.bets.includes(r.wager)),
        )
      : catalog.starterBets.includes(r.wager),
  )
  .refine(
    (r) =>
      money.safeParse(r.wager).success &&
      money.safeParse(r.gross).success &&
      /^\d+(\.\d+)?$/.test(r.result.multiplier) &&
      r.net === r.gross - r.wager &&
      r.result.attempts.every((a) => a.slot <= r.supportIds.length) &&
      BigInt(r.gross) === rounded(r.wager, [r.result.multiplier]),
  );
export type Round = z.infer<typeof roundSchema>;
export const saveSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    catalogVersion: z.literal(catalog.version),
    revision: nat,
    balance: money,
    owned: z.record(id, owned),
    teams: z.partialRecord(game, list),
    selectedCommonIds: list.max(catalog.slots),
    selectedOutfits: z.record(id, z.string()),
    bannerCounters: z.strictObject({}),
    rngState: z.int().min(0).max(4294967295).optional(),
    pendingRound: pendingSchema.optional(),
    recentResults: z.array(roundSchema).max(20),
    lastCommandIds: z.array(z.string().min(1)).max(100).refine(unique),
    settings: z.strictObject({
      locale: z.literal("fr"),
      sound: z.boolean(),
      reducedMotion: z.boolean(),
    }),
    updatedAtMs: nat,
  })
  .refine((s) => {
    const pending = s.pendingRound;
    if (
      pending?.gameId === "J07" &&
      !catalog.characters.some(
        (c) =>
          c.rarity === "legendary" &&
          c.gameId === "J07" &&
          c.levels[(s.owned[c.id]?.level ?? 0) - 1]?.bets.includes(
            pending.wager,
          ),
      )
    )
      return false;
    const find = (k: string) => catalog.characters.find((x) => x.id === k);
    return (
      catalog.starter.every((k) => Object.hasOwn(s.owned, k)) &&
      Object.entries(s.selectedOutfits).every(
        ([k, v]) =>
          s.owned[k] &&
          catalog.content.some(
            (x) =>
              x.id === v && x.kind === "outfit" && x.level <= s.owned[k].level,
          ),
      ) &&
      (!s.pendingRound ||
        (s.pendingRound.deal.rngState === s.rngState &&
          JSON.stringify(s.pendingRound.supportIds) ===
            JSON.stringify(s.teams[s.pendingRound.gameId]) &&
          s.lastCommandIds.includes(s.pendingRound.id) &&
          !s.recentResults.some((r) => r.id === s.pendingRound?.id) &&
          s.pendingRound.supportIds.every((id, i) => {
            const c = find(id),
              owned = s.owned[id];
            return (
              owned &&
              c &&
              (c.rarity === "rare" || c.rarity === "epic") &&
              JSON.stringify(
                c.levels[owned.level - 1]?.modifiers.filter((m) =>
                  compatible(m, games[pending?.gameId ?? "J03"]),
                ),
              ) === JSON.stringify(s.pendingRound?.deal.slots[i])
            );
          }))) &&
      unique(s.recentResults.map((r) => r.id)) &&
      s.recentResults.every(
        (r) =>
          s.lastCommandIds.includes(r.id) &&
          r.supportIds.every(
            (k) =>
              s.owned[k] && ["rare", "epic"].includes(find(k)?.rarity ?? ""),
          ),
      ) &&
      Object.entries(s.owned).every(([k, v]) => {
        const c = find(k);
        return (
          c &&
          (c.rarity === "common"
            ? v.passive && v.passive.stored <= c.levels[v.level - 1].capacity
            : !v.passive)
        );
      }) &&
      s.selectedCommonIds.every(
        (k) => s.owned[k] && find(k)?.rarity === "common",
      ) &&
      Object.values(s.teams).every((team) =>
        team.every(
          (k) => s.owned[k] && ["rare", "epic"].includes(find(k)?.rarity ?? ""),
        ),
      )
    );
  });
export type Save = z.infer<typeof saveSchema>;
export interface Clock {
  nowMs(): number;
}
export function initial(clock: Clock): Save {
  const now = clock.nowMs();
  return saveSchema.parse({
    schemaVersion: 1,
    catalogVersion: catalog.version,
    revision: 0,
    balance: catalog.balance,
    owned: Object.fromEntries(
      catalog.starter.map((k, i) => [
        k,
        {
          level: 1,
          copies: 0,
          ...(i ? {} : { passive: { stored: 0, lastAccrualMs: now } }),
        },
      ]),
    ),
    teams: {},
    selectedCommonIds: [catalog.starter[0]],
    selectedOutfits: {},
    bannerCounters: {},
    recentResults: [],
    lastCommandIds: [],
    settings: { locale: "fr", sound: false, reducedMotion: false },
    updatedAtMs: now,
  });
}
export function change(balance: number, delta: number) {
  return money.parse(money.parse(balance) + z.int().parse(delta));
}
export function payout(wager: number, ...factors: string[]) {
  return money.parse(Number(rounded(wager, factors)));
}
function rounded(wager: number, factors: string[]) {
  let n = BigInt(money.parse(wager)),
    d = 1n;
  for (const f of factors) {
    if (!/^\d+(\.\d+)?$/.test(f)) throw Error("Facteur invalide");
    n *= BigInt(f.replace(".", ""));
    d *= 10n ** BigInt(f.split(".")[1]?.length ?? 0);
  }
  return (2n * n + d) / (2n * d);
}
