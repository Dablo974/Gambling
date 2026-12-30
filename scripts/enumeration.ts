import type { Rng } from "../src/domain/random";

type Draw = { indices: number[]; weight: number };
function* hands(game: string): Generator<Draw> {
  if (game === "J03") {
    // Seul le rang intervient. Représenter les couleurs sans remise.
    for (let a = 0; a < 13; a++)
      for (let b = 0; b < 13; b++)
        for (let c = 0; c < 13; c++) {
          const same = Number(a === b),
            used = Number(a === c) + Number(b === c);
          yield {
            indices: [a, b + 13 * same, c + 13 * used],
            weight: (4 * (4 - same) * (4 - used)) / (52 * 51 * 50),
          };
        }
  } else if (game === "J08") {
    for (let a = 0; a < 52; a++)
      for (let b = a + 1; b < 52; b++)
        for (let c = b + 1; c < 52; c++)
          yield { indices: [a, b, c], weight: 1 / 22100 };
  } else if (game === "J07") {
    for (let a = 0; a < 3; a++)
      for (let b = 0; b < 3; b++)
        if (a !== b) yield { indices: [a, b, 3 - a - b], weight: 1 / 6 };
  } else yield { indices: [], weight: 1 };
}

class Fork {
  constructor(readonly weights: number[]) {}
}
// Rejouer le même préfixe de tirages pour chaque issue du prochain tirage.
class Replay implements Rng {
  state = 0;
  cursor = 0;
  constructor(
    private indices: number[],
    private path: number[],
  ) {}
  private pick(count: number, p?: number) {
    if (this.cursor === this.path.length)
      throw new Fork(
        p === undefined ? Array(count).fill(1 / count) : [1 - p, p],
      );
    return this.path[this.cursor++];
  }
  nextInt(min: number, max: number) {
    return min + this.pick(max - min + 1);
  }
  chance(bps: number) {
    return !!this.pick(2, bps / 10000);
  }
  shuffle<T>(items: readonly T[]) {
    return this.indices.map((i) => items[i]);
  }
}
export function enumerate(
  game: string,
  visit: (rng: Rng & { state: number }, weight: number) => void,
) {
  const path: number[] = [];
  function walk(indices: number[], weight: number) {
    try {
      visit(new Replay(indices, path), weight);
    } catch (e) {
      if (!(e instanceof Fork)) throw e;
      e.weights.forEach((p, i) => {
        if (!p) return;
        path.push(i);
        walk(indices, weight * p);
        path.pop();
      });
    }
  }
  for (const { indices, weight } of hands(game)) walk(indices, weight);
}
