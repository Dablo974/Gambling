import { it, expect, vi } from "vitest";
import { Session, Conflict } from "@/application/save";
import { Memory } from "@/infrastructure/storage";
import { initial, saveSchema } from "@/domain/model";
import { progress, collection, draw } from "@/domain/progression";
const clock = { nowMs: () => 0 },
  hour = 3600000,
  seed = () => 13143;
const fresh = () => initial(clock);
const single = { type: "pull", count: 1 } as const;
it("conserve les reçus de partie après cent actions de progression", async () => {
  const repo = new Memory(),
    app = new Session(repo, clock, seed);
  await app.start();
  const base = {
    gameId: "J01" as const,
    wager: 1000,
    practice: false,
    supportIds: [],
  };
  await app.startRound({ ...base, expectedRevision: 0, commandId: "first" });
  for (let i = 1; i <= 100; i++)
    await app.transact(
      { type: "active", ids: i % 2 ? [] : ["lune"] },
      i,
      String(i),
    );
  await app.startRound({ ...base, expectedRevision: 101, commandId: "last" });
  const state = await repo.load();
  expect(state?.lastCommandIds).toHaveLength(100);
  expect(state?.recentResults.map((r) => r.id)).toEqual(["first", "last"]);
});
it("poids et frontières des quatre raretés", () => {
  for (const [ticket, id] of [
    [1, "lune"],
    [5500, "lune"],
    [5501, "iris"],
    [8500, "iris"],
    [8501, "jade"],
    [9700, "jade"],
    [9701, "mira"],
    [10000, "mira"],
  ] as const) {
    const sequence = [ticket, 1];
    expect(draw({ nextInt: () => sequence.shift()! })).toBe(id);
  }
});
it("acquisition, doublon, déverrouillage, coût exact et tenue", async () => {
  const repo = new Memory(),
    app = new Session(repo, clock, seed);
  await app.start();
  expect((await app.read())?.games.J04.locked).toBe(true);
  expect((await app.transact(single, 0, "a")).drops).toEqual([
    { id: "mira", duplicate: false },
  ]);
  expect((await repo.load())?.owned.mira).toEqual({ level: 1, copies: 0 });
  expect((await app.read())?.games.J04.locked).toBe(false);
  expect((await app.transact(single, 1, "b")).drops).toEqual([
    { id: "mira", duplicate: true },
  ]);
  await app.transact({ type: "upgrade", id: "mira" }, 2, "c");
  expect(await repo.load()).toMatchObject({
    balance: 10000,
    owned: { mira: { level: 2, copies: 0 } },
  });
  expect((await app.read())?.games.J04.bets.map((x) => x.wager)).toEqual([
    2500, 5000, 10000,
  ]);
  await app.transact({ type: "outfit", id: "mira", content: "night" }, 3, "d");
  expect((await repo.load())?.selectedOutfits.mira).toBe("night");
});
it("lot de dix équivalent aux dix commandes séquentielles", () => {
  const s = { ...fresh(), balance: 100000 };
  const batch = progress(s, { type: "pull", count: 10 }, 0, seed);
  expect(batch.s.balance).toBe(0);
  expect(batch.drops).toHaveLength(10);
  let next = s;
  for (let i = 0; i < 10; i++) next = progress(next, single, 0, seed).s;
  expect(next).toEqual(batch.s);
  expect(batch.drops[1]).toEqual({ id: "mira", duplicate: true });
  expect(() =>
    progress(fresh(), { type: "pull", count: 10 }, 0, seed),
  ).toThrow();
});
it("refus des améliorations invalides, tenue verrouillée et solde insuffisant", () => {
  const s = fresh(),
    upgrade = { type: "upgrade", id: "iris" } as const;
  expect(() => progress(s, upgrade, 0, seed)).toThrow("Doublons");
  expect(() =>
    progress(s, { type: "outfit", id: "iris", content: "night" }, 0, seed),
  ).toThrow();
  expect(
    saveSchema.safeParse({ ...s, selectedOutfits: { iris: "night" } }).success,
  ).toBe(false);
  s.owned.iris.copies = 10;
  expect(() => progress({ ...s, balance: 0 }, upgrade, 0, seed)).toThrow(
    "Solde",
  );
  s.owned.iris.level = 5;
  expect(() => progress(s, upgrade, 0, seed)).toThrow("maximum");
});
it("revenu, intervalles entiers, saturation, recul du temps, collecte unique", () => {
  const s = fresh();
  expect(collection(s, 6 * hour - 1).stored).toBe(0);
  expect(collection(s, 6 * hour).stored).toBe(10000);
  const first = progress(s, { type: "claim" }, 7 * hour, seed);
  expect(first.s.balance).toBe(60000);
  expect(collection(first.s, 2 * hour).stored).toBe(0);
  expect(collection(first.s, 12 * hour).stored).toBe(10000);
  const capped = progress(first.s, { type: "claim" }, 50 * hour, seed);
  expect(capped.collected).toBe(20000);
  expect(collection(capped.s, 55 * hour).stored).toBe(0);
  expect(() =>
    progress(capped.s, { type: "claim" }, 55 * hour, seed),
  ).toThrow();
});
it("désactivation garde le stock, changement de niveau au tarif précédent", () => {
  const s = fresh();
  s.owned.lune.copies = 1;
  const inactive = progress(s, { type: "active", ids: [] }, 7 * hour, seed).s;
  expect(collection(inactive, 40 * hour).stored).toBe(10000);
  expect(progress(inactive, { type: "claim" }, 40 * hour, seed).collected).toBe(
    10000,
  );
  const resumed = progress(
    inactive,
    { type: "active", ids: ["lune"] },
    40 * hour,
    seed,
  ).s;
  expect(collection(resumed, 45 * hour).stored).toBe(10000);
  const upgraded = progress(
    s,
    { type: "upgrade", id: "lune" },
    7 * hour,
    seed,
  ).s;
  expect(collection(upgraded, 12 * hour).stored).toBe(10000);
  expect(collection(upgraded, 13 * hour).stored).toBe(22500);
  expect(() =>
    progress(s, { type: "active", ids: ["iris"] }, 0, seed),
  ).toThrow();
  expect(() =>
    progress(s, { type: "active", ids: ["lune", "lune"] }, 0, seed),
  ).toThrow();
});
it("deux onglets, rejet du rejeu et échec du commit sans perte", async () => {
  const repo = new Memory(),
    app = new Session(repo, clock, seed),
    other = new Session(repo, clock, seed);
  await app.start();
  const results = await Promise.allSettled([
    app.transact(single, 0, "a"),
    other.transact(single, 0, "b"),
  ]);
  expect(results.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  const id = (await repo.load())!.lastCommandIds[0];
  await expect(app.transact(single, 1, id)).rejects.toThrow(Conflict);
  await app.transact(single, 1, "c");
  const before = await app.export();
  vi.spyOn(repo, "commit").mockRejectedValueOnce(Error("quota"));
  await expect(
    app.transact({ type: "upgrade", id: "mira" }, 2, "d"),
  ).rejects.toThrow("quota");
  expect(await app.export()).toEqual(before);
});
it("une donne en attente interdit la progression", async () => {
  const app = new Session(new Memory(), clock, seed);
  await app.start();
  await app.startRound({
    gameId: "J03",
    wager: 1000,
    practice: false,
    supportIds: [],
    expectedRevision: 0,
    commandId: "a",
  });
  await expect(app.transact(single, 1, "b")).rejects.toThrow("carte");
});
