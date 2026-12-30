import { it, expect } from "vitest";
import { simulate, csv } from "../scripts/simulation";
import { Random } from "../src/domain/random";
import { triple } from "../src/domain/tables";
import { payout } from "../src/domain/model";

const refs: [string, string, number, number, number, number, number, number][] =
  [
    ["J01", "D01", 1.020833, 0.935739, 0.416667, 0.416667, 1.077778, 1.14],
    ["J02", "C01", 1.02, 1.02, 0.5, 0.5, 1.071, 1.1458],
    ["J03", "K01", 1.023529, 0.994413, 0.470588, 0.470588, 1.091702, 1.161887],
    ["J04", "T01", 1.019444, 0.758038, 0.75, 0, 1.063079, 1.104462],
    ["J05", "W01", 1.02, 1.357424, 0.65, 0.35, 1.0914, 1.16572],
    ["J06", "N01", 1.02, 1.898315, 0.7, 0.7, 1.144, 1.2532],
    ["J07", "H01", 1.02, 0.820853, 0.333333, 0.333333, 1.122, 1.1681],
    ["J08", "P01", 1.017466, 0.724982, 0.743891, 0, 1.06829, 1.108527],
  ];
it.each(refs)(
  "référence Python %s",
  (game, id, base, sd, loss, total, single, team) => {
    const [r] = simulate({ game });
    expect(r.meanReturn).toBeCloseTo(base, 5);
    expect(r.sd).toBeCloseTo(sd, 5);
    expect(r.lossProbability).toBeCloseTo(loss, 5);
    expect(r.totalLossProbability).toBeCloseTo(total, 5);
    expect(simulate({ game, supports: id })[0].meanReturn).toBeCloseTo(
      single,
      5,
    );
    expect(
      simulate({ game, supports: id + ",G01,G02" })[0].meanReturn,
    ).toBeCloseTo(team, 5);
  },
  30000,
);
it("borne, indices publics et politique aveugle", () => {
  expect(
    simulate({ game: "J06", target: 1, supports: "N01,G01,G02" })[0].meanReturn,
  ).toBeCloseTo(1.2256, 5);
  for (const [game, supports] of [
    ["J03", "K01"],
    ["J07", "H01"],
  ]) {
    expect(
      simulate({ game, supports, policy: "blind" })[0].meanReturn,
    ).toBeCloseTo(simulate({ game })[0].meanReturn, 8);
  }
});
it("énumère les équipes ordonnées dans la limite", () => {
  const input = {
    game: "J04",
    supports: "naya,rhea,nora",
    levels: "2,1,1",
    permutations: true,
  };
  const rows = simulate(input);
  expect(rows).toHaveLength(16);
  expect(rows[0].team).toEqual([]);
  expect(rows[3].meanReturn).toBeCloseTo(1.138854, 5);
  expect(rows[3].activation.T01).toBeGreaterThan(0);
  expect(rows[8].meanReturn).toBeCloseTo(1.126069, 5);
  expect(csv(simulate({ ...input, limit: 2 })).split("\n")).toHaveLength(3);
});
it("reproduit les versements arrondis du moteur", () => {
  const rng = new Random(31);
  const values = Array.from({ length: 200 }, () =>
    payout(2500, triple(rng, [["G02"]]).multiplier),
  );
  const [r] = simulate({
    game: "J04",
    mode: "wallet",
    wager: 2500,
    seed: 31,
    rounds: 200,
    supports: "G02",
  });
  expect(r.meanNet).toBeCloseTo(values.reduce((a, b) => a + b) / 200 - 2500, 9);
  expect(r.grossQuantiles[2]).toBeCloseTo(values.sort((a, b) => a - b)[99]);
});
it("Monte Carlo reproductible et erreur estimée", () => {
  const input = { game: "J08", supports: "P02", seed: 91, rounds: 100 };
  const rows = simulate(input);
  expect(rows).toEqual(simulate(input));
  expect(rows[0].standardError).toBeGreaterThan(0);
});
it("rejette les configurations invalides", () => {
  for (const data of [
    { game: "J09" },
    { supports: "K01" },
    { supports: "G02,nora" },
    { wager: 1 },
    { levels: "1" },
    { seed: -1 },
    { rounds: 0 },
  ])
    expect(() => simulate(data)).toThrow();
});
