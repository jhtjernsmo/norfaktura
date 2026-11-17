/** Seeded pseudo-random generator (mulberry32) for reproducible property-style tests. */
export interface Rng {
  next(): number;
  int(min: number, max: number): number;
  digits(length: number): string;
  pick<T>(items: readonly T[]): T;
}

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number): number => min + Math.floor(next() * (max - min + 1));
  return {
    next,
    int,
    digits: (length) => Array.from({ length }, () => String(int(0, 9))).join(""),
    pick: (items) => {
      const item = items[int(0, items.length - 1)];
      if (item === undefined) throw new Error("pick from empty list");
      return item;
    },
  };
}
