import { it, expect } from "vitest";
import { Memory } from "@/infrastructure/storage";
import { Session, Conflict } from "@/application/save";
import { type StartRound, settle } from "@/application/round";
import { initial, saveSchema } from "@/domain/model";
import { compatible } from "@/domain/duel";
const clock = { nowMs: () => 100 };
const request: StartRound = {
  commandId: "a",
  gameId: "J01",
  expectedRevision: 0,
  wager: 1000,
  practice: false,
  supportIds: ["nora", "iris"],
};
async function setup(balance = 50000) {
  const store = new Memory();
  await store.commit(null, { ...initial(clock), balance });
  return { store, app: new Session(store, clock, () => 42) };
}
it("règle une fois et restitue la même partie sans RNG privé", async () => {
  const { store, app } = await setup();
  const attempts = await Promise.allSettled([
    app.startRound(request),
    app.startRound(request),
  ]);
  expect(attempts.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  const round = await app.startRound(request);
  if (round.status !== "settled") throw Error("Duel non réglé");
  const saved = await store.load();
  expect(saved).toMatchObject({
    revision: 1,
    balance: 50000 + round.net,
    recentResults: [round],
    teams: { J01: ["nora", "iris"] },
  });
  expect(saved?.rngState).toBeDefined();
  const reload = new Session(store, clock, () => {
    throw Error("Réinitialisation inattendue");
  });
  expect(await reload.read()).not.toHaveProperty("rngState");
  await expect(
    reload.startRound({ ...request, commandId: "b" }),
  ).rejects.toThrow(Conflict);
  await reload.startRound({ ...request, commandId: "b", expectedRevision: 1 });
  expect((await store.load())?.revision).toBe(2);
});
it.each([0, 999])("isole l'entraînement avec %i centimes", async (balance) => {
  const { app } = await setup(balance);
  const before = await app.export();
  await expect(app.startRound(request)).rejects.toThrow("insuffisant");
  expect((await app.startRound({ ...request, practice: true })).status).toBe(
    "settled",
  );
  expect(await app.export()).toBe(before);
});
it("rejette mise et équipe invalides sans écrire", async () => {
  const { app } = await setup();
  for (const params of [
    { wager: 1 },
    { supportIds: ["iris", "iris"] },
    { supportIds: ["lune"] },
    { supportIds: ["jade"] },
  ]) {
    await expect(app.startRound({ ...request, ...params })).rejects.toThrow();
  }
  expect((await app.read())?.revision).toBe(0);
});
it("fixture à trois supports, filtrage et intégrité du règlement", () => {
  const s = initial(clock);
  s.owned.jade = { level: 1, copies: 0 };
  const transition = settle(
    s,
    { ...request, supportIds: ["jade", "iris", "nora"] },
    () => 5,
  );
  if (!("round" in transition)) throw Error("Duel non réglé");
  const { next, round } = transition;
  expect(round.result.attempts.map((a) => a.id)).toEqual(["D01", "G01", "G02"]);
  expect(compatible("D01", { tags: ["DICE"], capabilities: [] })).toBe(false);
  expect(
    saveSchema.safeParse({
      ...next,
      recentResults: [{ ...round, net: round.net + 1 }],
    }).success,
  ).toBe(false);
});
