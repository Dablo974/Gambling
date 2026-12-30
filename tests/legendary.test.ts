import { it, expect } from "vitest";
import { Random } from "@/domain/random";
import {
  games,
  compatible,
  effectSchema,
  resolveDuel,
  type DuelEffect,
  type Slots,
} from "@/domain/duel";
import { flip, triple, deal, chooseCard } from "@/domain/tables";
import {
  wheel,
  mystery,
  hide,
  clues,
  openChest,
  classify,
  poker,
} from "@/domain/legendary";
import { catalog, initial } from "@/domain/model";
import { Session } from "@/application/save";
import { Memory } from "@/infrastructure/storage";
class Fixed extends Random {
  constructor(
    private numbers: number[] = [],
    private success = false,
    private order: number[] = [],
  ) {
    super(0);
  }
  override nextInt(min: number, max: number) {
    const x = this.numbers.shift();
    if (x === undefined || x < min || x > max) throw Error("Tirage inattendu");
    return x;
  }
  override chance(bps: number) {
    if (bps < 1 || bps > 10000) throw Error();
    return this.success;
  }
  override shuffle<T>(a: readonly T[]) {
    return [
      ...this.order.map((i) => a[i]),
      ...a.filter((_, i) => !this.order.includes(i)),
    ];
  }
}
const team = (id: DuelEffect): Slots => [[id], ["G01"], ["G02"]];
it("20 secteurs, relance et multiplicateurs en ordre", () => {
  function mean(slots: Slots) {
    let total = 0;
    for (let a = 0; a < 20; a++) {
      const base = Number(wheel(new Fixed([a]), slots).multiplier);
      for (let b = 0; b < 20; b++)
        total +=
          0.8 * base +
          0.2 * Number(wheel(new Fixed([a, b], true), slots).multiplier);
    }
    return total / 400;
  }
  expect(mean([])).toBeCloseTo(1.02, 6);
  expect(mean([["W01"]])).toBeCloseTo(1.0914, 6);
  expect(mean(team("W01"))).toBeCloseTo(1.16572, 6);
  expect(wheel(new Fixed([0, 10], true), [["W03"], ["W01"]])).toMatchObject({
    sector: 10,
    multiplier: "5.9",
  });
  expect(wheel(new Fixed([0], true), [["W04"]]).multiplier).toBe("1");
  expect(wheel(new Fixed([1]), [["W02"], ["G01"]]).multiplier).toBe("0.73");
  expect(wheel(new Fixed([1]), [["G01"], ["W02"]]).multiplier).toBe("0.55");
});
it("toutes les cibles et aucune proximité circulaire", () => {
  for (let t = 1; t <= 10; t++) {
    function mean(slots: Slots) {
      let total = 0;
      for (let x = 1; x <= 10; x++)
        for (const active of [false, true])
          total +=
            (active ? 0.1 : 0.9) *
            Number(mystery(new Fixed([x], active), slots, t).multiplier);
      return total / 10;
    }
    expect(mean([])).toBeCloseTo(1.02, 6);
    if (t === 1 || t === 10) expect(mean(team("N01"))).toBeCloseTo(1.2256, 6);
    if (t >= 3 && t <= 8) expect(mean(team("N01"))).toBeCloseTo(1.2532, 6);
  }
  expect(mystery(new Fixed([10]), [], 1).distance).toBe(9);
  expect(
    mystery(new Fixed([10, 2], true), [["N01"], ["N02"], ["N04"]], 1)
      .multiplier,
  ).toBe("8.5");
  expect(mystery(new Fixed([6]), [["N03"]], 5).multiplier).toBe("2.3");
  expect(flip(new Fixed([1]), [["N04"]], "pile").multiplier).toBe("2.34");
  for (const t of [0, 11, 1.5])
    expect(() => mystery(new Fixed([1]), [], t)).toThrow();
});
it("six permutations, indices, politique anti-vide et repli", () => {
  let base = 0,
    withTeam = 0;
  for (const order of [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ]) {
    for (const active of [true, false]) {
      const rng = new Fixed([], active, order);
      const d = hide(rng, team("H01"));
      const options = clues(d);
      const i = options.findIndex((x) => x !== "Vide");
      expect(options.filter((x) => x === "Vide")).toHaveLength(active ? 1 : 0);
      base += Number(openChest(rng, { ...d, slots: [] }, 0).multiplier) / 12;
      withTeam +=
        ((active ? 0.2 : 0.8) * Number(openChest(rng, d, i).multiplier)) / 6;
    }
  }
  expect(base).toBeCloseTo(1.02, 6);
  expect(withTeam).toBeCloseTo(1.1681, 6);
  const d = hide(new Fixed([], true), [["H02"], ["H03"], ["H04"]]);
  expect(clues(d)).toEqual(["Pas le meilleur", "?", "?"]);
  expect(openChest(new Fixed([0], true), d, 0).multiplier).toBe("1.2");
  expect(openChest(new Fixed([1], true), d, 0).selected).toBe(2);
  expect(d.values).toEqual([0, 10500, 20100]);
});
it("22100 mains physiques et six catégories exclusives", () => {
  const counts = {
    high: 0,
    pair: 0,
    straight: 0,
    trips: 0,
    flush: 0,
    royal: 0,
  };
  let plain = 0,
    boost = 0;
  for (let a = 0; a < 50; a++)
    for (let b = a + 1; b < 51; b++)
      for (let c = b + 1; c < 52; c++) {
        const rng = new Fixed([], false, [a, b, c]);
        counts[classify([a, b, c])]++;
        plain += Number(poker(rng, []).multiplier);
        boost += Number(poker(rng, team("P01")).multiplier);
      }
  expect(counts).toEqual({
    high: 16440,
    pair: 3744,
    straight: 720,
    trips: 52,
    flush: 1096,
    royal: 48,
  });
  expect(plain / 22100).toBeCloseTo(1.017466, 5);
  expect(boost / 22100).toBeCloseTo(1.108527, 5);
  expect(classify([12, 0, 1])).toBe("royal");
  expect(classify([10, 11, 12])).toBe("royal");
  expect(classify([11, 12, 13])).toBe("high");
}, 20000);
it("défausse hors paquet et identités effectives distinctes", () => {
  const result = poker(new Fixed([], true, [13, 4, 8, 2]), [["P03"], ["P02"]]);
  expect(result.initial).toEqual([13, 4, 8]);
  expect(result.physical).toEqual([2, 4, 8]);
  expect(result.attempts.map((x) => x.id)).toEqual(["P02", "P03"]);
  const changed = poker(new Fixed([], true, [13, 1, 2]), [["P03"], ["P04"]]);
  expect(changed.physical).toEqual([13, 1, 2]);
  expect(changed.effective).toEqual([0, 1, 2]);
  expect(changed.multiplier).toBe("10.4");
  expect(poker(new Fixed([], true, [0, 13, 9]), [["P05"]]).effective).toEqual([
    1, 13, 9,
  ]);
  expect(poker(new Fixed([], true, [12, 25, 38]), [["P05"]]).effective).toEqual(
    [12, 25, 38],
  );
});
it("40 effets accessibles, compatibilités et journaux sans récursion", () => {
  const ids = effectSchema.options;
  expect(ids).toHaveLength(40);
  const equipped = catalog.characters.flatMap((c) =>
    c.rarity === "rare" || c.rarity === "epic" ? c.levels[0].modifiers : [],
  );
  expect(new Set(equipped)).toEqual(new Set(ids));
  for (const g of catalog.games) {
    expect(compatible("W02", games[g])).toBe(["J05", "J07"].includes(g));
    for (const id of ids.filter((id) => id.startsWith("G")))
      expect(compatible(id, games[g])).toBe(true);
  }
  const applied = new Set<string>(),
    missed = new Set<string>();
  for (const id of ids) {
    const slots = [[id]];
    for (let i = 0; i < 60; i++) {
      const rng = new Random(i);
      rng.chance = () => i % 2 === 0;
      for (const g of catalog.games) {
        if (!compatible(id, games[g])) continue;
        const result =
          g === "J01"
            ? resolveDuel(rng, slots)
            : g === "J02"
              ? flip(rng, slots, i % 3 ? "pile" : "face")
              : g === "J03"
                ? chooseCard(rng, deal(rng, slots), 0)
                : g === "J04"
                  ? triple(rng, slots)
                  : g === "J05"
                    ? wheel(rng, slots)
                    : g === "J06"
                      ? mystery(rng, slots, 5)
                      : g === "J07"
                        ? openChest(rng, hide(rng, slots), 0)
                        : poker(rng, slots);
        if (
          result.attempts.length !== 1 ||
          result.attempts[0].id !== id ||
          result.attempts[0].slot !== 1
        )
          throw Error(id);
        (result.attempts[0].status === "applied" ? applied : missed).add(id);
      }
    }
  }
  const chain = triple(new Fixed([2, 4, 4], true), [["T01"], ["T02"], ["G05"]]);
  expect(chain.attempts[2].status).toBe("applied");
  applied.add("G05");
  const maximum = triple(new Fixed([6, 6, 6]), [["T04"], ["T05"], ["T06"]]);
  expect(maximum.score).toBe(38);
  expect(maximum.attempts.map((a) => a.status)).toEqual([
    "applied",
    "applied",
    "applied",
  ]);
  maximum.attempts.forEach((a) => applied.add(a.id));
  expect([...ids].filter((id) => !applied.has(id))).toEqual([]);
  expect([...ids].filter((id) => !missed.has(id))).toEqual(["K02"]);
});
it("cinq hôtes, verrouillage, reprise privée et choix unique", async () => {
  const store = new Memory(),
    clock = { nowMs: () => 0 },
    app = new Session(store, clock, () => 0);
  await app.start();
  const s = initial(clock);
  const request = {
    commandId: "round",
    practice: false,
    wager: 1000,
    expectedRevision: 0,
    supportIds: [],
  };
  for (const host of catalog.characters) {
    if (host.rarity !== "legendary") continue;
    const cmd = { ...request, gameId: host.gameId, prediction: 5 };
    await expect(app.startRound(cmd)).rejects.toThrow("requise");
    await app.startRound({ ...cmd, practice: true });
    s.owned[host.id] = { level: 1, copies: 0 };
  }
  await store.commit(0, s);
  const pub = await app.startRound({
    ...request,
    gameId: "J07",
    expectedRevision: 1,
  });
  expect(pub).toEqual({
    status: "awaitingChoice",
    id: "round",
    wager: 1000,
    supportIds: [],
    options: ["?", "?", "?"],
    host: "",
  });
  const before = await store.load();
  if (before?.pendingRound?.gameId !== "J07") throw Error();
  const values = before.pendingRound.deal.values;
  const restored = new Session(store, clock);
  expect((await restored.read())?.pending).toEqual(pub);
  await expect(restored.choose("round", 3, 2)).rejects.toThrow();
  const r = await restored.choose("round", 2, 2);
  expect(r.gross).toBe(values[2] / 10);
  await expect(restored.choose("round", 1, 3)).rejects.toThrow();
  expect((await store.load())?.balance).toBe(49000 + r.gross);
});
