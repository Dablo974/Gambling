import { expect, it } from "vitest";
import { resolveDuel, type DuelEffect } from "@/domain/duel";
import { payout } from "@/domain/model";

function fixed(...dice: number[]) {
  return {
    nextInt() {
      const n = dice.shift();
      if (n === undefined) throw Error("Tirage inattendu");
      return n;
    },
    chance: () => true,
  };
}
it("énumère les 36 couples et les trois espérances en dix-millièmes", () => {
  function enumerate(...team: DuelEffect[]) {
    const counts = { win: 0, loss: 0, draw: 0 };
    let total = 0;
    for (let a = 1; a <= 6; a++)
      for (let b = 1; b <= 6; b++) {
        const result = resolveDuel(
          fixed(a, b),
          team.map((id) => [id]),
        );
        counts[result.outcome]++;
        total += payout(10000, result.multiplier);
      }
    return { counts, total };
  }
  expect(enumerate()).toEqual({
    counts: { win: 15, loss: 15, draw: 6 },
    total: 367500,
  });
  expect(enumerate("D01").total).toBe(388000);
  expect(enumerate("D01", "G01", "G02").total).toBe(410400);
});
it("respecte les phases sans relance récursive", () => {
  const result = resolveDuel(fixed(2, 5, 1), [["D01"], ["G05"], ["D02"]]);
  expect(result.attempts.map((x) => x.id)).toEqual(["D02", "D01", "G05"]);
  expect(result.multiplier).toBe("0.1");
  expect(
    resolveDuel(fixed(1, 5, 1), [["D02"], ["D01"], ["G05"]]).multiplier,
  ).toBe("0");
});
it("utilise le multiplicateur courant en ordre de slots", () => {
  expect(resolveDuel(fixed(2, 5), [["G01"], ["G03"]]).multiplier).toBe("0.1");
  expect(resolveDuel(fixed(2, 5), [["G03"], ["G01"]]).multiplier).toBe("1");
  expect(resolveDuel(fixed(2, 5), [["G03"], ["G04"], ["G02"]]).multiplier).toBe(
    "1.21",
  );
});
it("évalue après la transformation adverse et applique la prime au bénéfice", () => {
  const result = resolveDuel(fixed(4, 5), [["D04"], ["D03"], ["G02"]]);
  expect(result).toMatchObject({
    host: 4,
    outcome: "win",
    multiplier: "2.1025",
  });
  expect(payout(1000, result.multiplier)).toBe(2103);
});
it("distingue un échec d'une condition non remplie", () => {
  const result = resolveDuel(
    {
      ...fixed(4, 4),
      chance: (bps) => {
        expect(bps).toBe(1500);
        return false;
      },
    },
    [["D02"], ["D04"]],
  );
  expect(result.attempts.map((x) => x.status)).toEqual([
    "ineligible",
    "failed",
  ]);
  expect(result.outcome).toBe("draw");
  expect(() => resolveDuel(fixed(), [[], [], [], []])).toThrow(RangeError);
});
