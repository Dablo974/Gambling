import { it, expect } from "vitest";
import {
  chooseCard,
  flip,
  triple,
  deck,
  deal,
  visibleCards,
  rank,
} from "@/domain/tables";
import { type DuelEffect } from "@/domain/duel";
import { Random } from "@/domain/random";
import { Memory } from "@/infrastructure/storage";
import { Session } from "@/application/save";
import { initial } from "@/domain/model";
import type { StartRound } from "@/application/round";
function script(dice: number[], flags: boolean[] = []) {
  return {
    nextInt() {
      const n = dice.shift();
      if (n === undefined) throw Error("tirage imprévu");
      return n;
    },
    chance() {
      return flags.shift() ?? false;
    },
  };
}
it("pile ou face, erreur relancée ou retournée et primes", () => {
  const mean = (...ids: DuelEffect[]) =>
    [
      [1, 1, 0.5],
      [0, 0, 0.45],
      [0, 1, 0.025],
      [0, 0, 0.025],
    ].reduce(
      (sum, [a, b, p], i) =>
        sum +
        p *
          Number(
            flip(
              script([a, b], [i >= 2]),
              ids.map((x) => [x]),
              "pile",
            ).multiplier,
          ),
      0,
    );
  expect(mean()).toBeCloseTo(1.02, 6);
  expect(mean("C01")).toBeCloseTo(1.071, 6);
  expect(mean("C01", "G01", "G02")).toBeCloseTo(1.1458, 6);
  expect(flip(script([0], [true]), [["C04"], ["C02"]], "pile").multiplier).toBe(
    "2.14",
  );
  expect(flip(script([0]), [["C02"], ["C03"]], "face").multiplier).toBe("2.14");
});
it("216 lancers, barème et probabilités exactes par ordre", () => {
  const counts = new Map<string, number>();
  function mean(...ids: DuelEffect[]) {
    let sum = 0;
    for (let a = 1; a <= 6; a++)
      for (let b = 1; b <= 6; b++)
        for (let c = 1; c <= 6; c++) {
          function branch(flags: boolean[], weight: number): number {
            let index = 0,
              missing = 0;
            const rng = {
              ...script([a, b, c]),
              chance: (bps: number) => {
                if (index === flags.length && !missing) missing = bps;
                return flags[index++] ?? false;
              },
            };
            const result = triple(
              rng,
              ids.map((x) => [x]),
            );
            if (missing)
              return (
                branch([...flags, true], (weight * missing) / 10000) +
                branch([...flags, false], weight * (1 - missing / 10000))
              );
            if (!ids.length)
              counts.set(
                result.multiplier,
                (counts.get(result.multiplier) ?? 0) + 1,
              );
            return Number(result.multiplier) * weight;
          }
          sum += branch([], 1);
        }
    return sum / 216;
  }
  expect(mean()).toBeCloseTo(1.019444, 5);
  expect(Object.fromEntries(counts)).toEqual({
    "0.4": 69,
    "0.8": 93,
    "1.8": 35,
    "2.7": 16,
    "4": 3,
  });
  expect(mean("T01", "G01", "G02")).toBeCloseTo(1.104462, 5);
  expect(mean("T01", "T02", "G02")).toBeCloseTo(1.138854, 5);
  expect(mean("T02", "T01", "G02")).toBeCloseTo(1.126069, 5);
});
it("ordre sur 2,4,4, phases de score et dés partagés", () => {
  expect(
    triple(script([2, 4, 4], [true, true]), [["T01"], ["T02"]]).dice,
  ).toEqual([4, 4, 4]);
  expect(
    triple(script([2, 4, 4], [true, true]), [["T02"], ["T01"]]).dice,
  ).toEqual([3, 4, 4]);
  expect(triple(script([6, 6, 6]), [["T04"], ["T05"], ["T06"]]).score).toBe(38);
  expect(
    triple(script([2, 3, 4, 1], [true]), [["D01"], ["D02"], ["T03"]]).score,
  ).toBe(16);
});
it("132600 donnes sans remise et politique K01", () => {
  let count = 0,
    base = 0,
    team = 0;
  const rng = script([]);
  for (const a of deck)
    for (const b of deck)
      if (a !== b)
        for (const c of deck)
          if (a !== c && b !== c) {
            const cards: [number, number, number] = [a, b, c];
            const choice = rank(b) >= rank(c) ? 0 : 1;
            const run = (i: 0 | 1, slots: DuelEffect[][]) =>
              Number(
                chooseCard(rng, { cards, attempts: [], slots }, i).multiplier,
              );
            base += run(0, []);
            const slots: DuelEffect[][] = [["K01"], ["G01"], ["G02"]];
            team += 0.8 * run(0, slots) + 0.2 * run(choice, slots);
            count++;
          }
  expect(count).toBe(132600);
  expect(base / count).toBeCloseTo(1.023529, 5);
  expect(team / count).toBeCloseTo(1.161887, 5);
}, 30000);
it("indices autorisés, remplacement et rang effectif", () => {
  const rng = new Random(42);
  const d = deal(rng, [["K02"]]);
  expect(new Set(d.cards).size).toBe(3);
  expect(visibleCards(d).options[1]).toBe("?");
  expect(visibleCards(d).options[0]).toMatch(/7/);
  const cards: [number, number, number] = [7, 1, 12];
  expect(
    chooseCard(
      script([], [true, true]),
      { cards, attempts: [], slots: [["K03"], ["K04"]] },
      0,
    ).effective,
  ).toBe(14);
  expect(cards).toEqual([7, 1, 12]);
});
const clock = { nowMs: () => 1 };
const cmd: StartRound = {
  gameId: "J03",
  practice: false,
  wager: 2500,
  commandId: "capture",
  supportIds: ["iris"],
  expectedRevision: 0,
};
it("reprend le tirage privé et règle une seule fois après choix", async () => {
  const store = new Memory(),
    app = new Session(store, clock, () => 42);
  await app.start();
  const pub = await app.startRound(cmd);
  expect(pub).toEqual({
    id: "capture",
    wager: 2500,
    supportIds: ["iris"],
    status: "awaitingChoice",
    host: expect.any(String),
    options: ["?", "?"],
  });
  const before = await store.load();
  expect(before?.balance).toBe(47500);
  const reload = new Session(store, clock);
  expect((await reload.read())?.pending).toEqual(pub);
  await expect(reload.choose("capture", 2, 1)).rejects.toThrow();
  await expect(reload.choose("wrong", 0, 1)).rejects.toThrow();
  await expect(
    reload.startRound({
      ...cmd,
      gameId: "J01",
      commandId: "other",
      expectedRevision: 1,
    }),
  ).rejects.toThrow();
  expect(await store.load()).toEqual(before);
  const results = await Promise.allSettled([
    reload.choose("capture", 0, 1),
    app.choose("capture", 1, 1),
  ]);
  expect(results.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  const after = await store.load(),
    round = after?.recentResults[0];
  if (round?.gameId !== "J03") throw Error();
  if (before?.pendingRound?.gameId !== "J03") throw Error();
  expect(round.result.cards).toEqual(before.pendingRound.deal.cards);
  expect(after?.balance).toBe(47500 + round.gross);
  await expect(reload.choose("capture", 0, 2)).rejects.toThrow();
  expect(await store.load()).toEqual(after);
});
it("importe une donne sans révélation ajoutée ni nouveau débit", async () => {
  const origin = new Session(new Memory(), clock, () => 42);
  await origin.start();
  const open = await origin.startRound(cmd);
  const file = await origin.export();
  const copy = new Session(new Memory(), clock);
  await copy.import(file, null);
  expect((await copy.read())?.pending).toEqual(open);
  await expect(copy.import(file, 0)).rejects.toThrow("Terminez");
  for (const change of [
    { revealed: true },
    { hint: true },
    { cards: [1, 1, 2] },
    { rulesKey: "obsolete" },
  ]) {
    const state = origin.validate(file);
    Object.assign(state.pendingRound!.deal, change);
    expect(() => copy.validate(JSON.stringify(state))).toThrow();
  }
  const restored = await copy.choose(cmd.commandId, 1, 0);
  const original = await origin.choose(cmd.commandId, 1, 1);
  expect(restored).toEqual(original);
  expect((await copy.read())?.wallet).toBe((await origin.read())?.wallet);
});
it("entraînement isolé, palier de Mira et prédiction requise", async () => {
  const store = new Memory(),
    app = new Session(store, clock, () => 42);
  await app.start();
  const before = await app.export();
  await expect(app.startRound({ ...cmd, gameId: "J02" })).rejects.toThrow();
  await expect(app.startRound({ ...cmd, gameId: "J04" })).rejects.toThrow();
  await app.startRound({ ...cmd, practice: true });
  await app.choose(cmd.commandId, 0, 0, true);
  await app.startRound({ ...cmd, gameId: "J04", practice: true });
  expect(await app.export()).toBe(before);
  const s = initial(clock);
  s.owned.mira = { level: 2, copies: 0 };
  await store.commit(0, s);
  await expect(
    app.startRound({ ...cmd, gameId: "J04", expectedRevision: 1, wager: 1000 }),
  ).rejects.toThrow();
  expect(
    (
      await app.startRound({
        ...cmd,
        gameId: "J04",
        expectedRevision: 1,
        wager: 10000,
      })
    ).status,
  ).toBe("settled");
});
