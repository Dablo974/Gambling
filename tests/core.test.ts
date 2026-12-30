import { it, expect } from "vitest";
import {
  catalog,
  catalogSchema,
  saveSchema,
  initial,
  change,
  payout,
} from "@/domain/model";
import { Random } from "@/domain/random";
import { Memory } from "@/infrastructure/storage";
import { Session, Conflict } from "@/application/save";
const clock = { nowMs: () => 42 },
  s = initial(clock);
it("centimes et arrondi unique", () => {
  expect(change(10, -10)).toBe(0);
  expect(() => change(0, -1)).toThrow();
  expect(() => change(catalog.limit, 1)).toThrow();
  expect(payout(1, "0.5", "1.5")).toBe(1);
  expect(payout(10, "2.05")).toBe(21);
});
it("reprise du générateur", () => {
  const r = new Random(0);
  expect(r.chance(0)).toBe(false);
  expect(r.chance(10000)).toBe(true);
  expect(new Random(r.state).shuffle([1, 2, 3])).toEqual(r.shuffle([1, 2, 3]));
  expect(() => r.nextInt(3, 2)).toThrow();
});
it("références, poids, niveaux", () => {
  for (const edit of [
    (c: typeof catalog) => c.characters.pop(),
    (c: typeof catalog) => c.characters[0].levels.pop(),
    (c: typeof catalog) => c.banner.weights.common++,
    (c: typeof catalog) => c.games.push("J01"),
  ]) {
    const c = structuredClone(catalog);
    edit(c);
    expect(catalogSchema.safeParse(c).success).toBe(false);
  }
});
it("rejette états incohérents", () => {
  for (const x of [
    { balance: 1.2 },
    { teams: { J01: ["iris", "iris"] } },
    { teams: { J02: ["lune"] } },
    { selectedCommonIds: ["nora"] },
    { schemaVersion: 2 },
    { pendingRound: {} },
  ])
    expect(saveSchema.safeParse({ ...s, ...x }).success).toBe(false);
});
it("CAS, isolation, import et secours", async () => {
  const repo = new Memory(),
    app = new Session(repo, clock);
  await app.start();
  await expect(app.start()).rejects.toThrow(Conflict);
  const file = await app.export();
  await app.import(JSON.stringify({ ...s, balance: 2 }), 0);
  expect(await app.export(true)).toBe(file);
  await expect(repo.commit(0, s)).rejects.toThrow(Conflict);
  expect(() => app.import("{}", 1)).toThrow();
  expect((await repo.load())?.balance).toBe(2);
  await app.import(file, 1);
  expect((await repo.load())?.revision).toBe(2);
});
