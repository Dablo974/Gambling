export interface Rng {
  nextInt(min: number, max: number): number;
  chance(bps: number): boolean;
  shuffle<T>(items: readonly T[]): T[];
}
// SplitMix32, compteur sérialisable sur 32 bits.
export class Random implements Rng {
  constructor(public state: number) {
    if (!Number.isInteger(state) || state < 0 || state >= 2 ** 32)
      throw RangeError();
  }
  private word() {
    this.state = (this.state + 0x9e3779b9) >>> 0;
    let x = this.state;
    x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
    x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
    return (x ^ (x >>> 15)) >>> 0;
  }
  nextInt(min: number, max: number) {
    const size = max - min + 1;
    if (
      !Number.isSafeInteger(min) ||
      !Number.isSafeInteger(max) ||
      size < 1 ||
      size > 2 ** 32
    )
      throw RangeError();
    const limit = Math.floor(2 ** 32 / size) * size;
    let value;
    do {
      value = this.word();
    } while (value >= limit);
    return min + (value % size);
  }
  chance(bps: number) {
    if (!Number.isInteger(bps) || bps < 0 || bps > 10000) throw RangeError();
    return this.nextInt(1, 10000) <= bps;
  }
  shuffle<T>(items: readonly T[]) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = this.nextInt(0, i);
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
}
