import { describe, expect, test } from "bun:test";
import { vat } from "../../src/index.js";
import { createRng } from "../helpers/prng.js";

describe("vat helpers", () => {
  test("exposes the Norwegian rates", () => {
    expect(vat.RATES).toEqual({ standard: 25, food: 15, low: 12, zero: 0 });
  });

  test("vatAmount rounds half away from zero", () => {
    expect(vat.vatAmount(10000, 25)).toBe(2500);
    expect(vat.vatAmount(2, 25)).toBe(1); // 0.5 øre -> 1
    expect(vat.vatAmount(-2, 25)).toBe(-1);
    expect(vat.vatAmount(1, 12)).toBe(0);
    expect(vat.vatAmount(5, 15)).toBe(1); // 0.75
  });

  test("addVat gives the amount including VAT", () => {
    expect(vat.addVat(10000, 25)).toEqual({ excl: 10000, vat: 2500, incl: 12500 });
  });

  test("removeVat splits an amount including VAT", () => {
    expect(vat.removeVat(12500, 25)).toEqual({ excl: 10000, vat: 2500, incl: 12500 });
    expect(vat.removeVat(100, 15)).toEqual({ excl: 87, vat: 13, incl: 100 });
  });

  test("rejects unknown rates", () => {
    expect(() => vat.vatAmount(100, 26 as never)).toThrow(/rate/);
  });

  test("property: removeVat parts always add up, and differ by at most 1 øre from addVat", () => {
    const rng = createRng(4001);
    for (let i = 0; i < 5000; i++) {
      const incl = rng.int(-1e10, 1e10);
      const rate = rng.pick([25, 15, 12, 0] as const);
      const split = vat.removeVat(incl, rate);
      expect(split.excl + split.vat).toBe(incl);
      expect(Math.abs(vat.vatAmount(split.excl, rate) - split.vat)).toBeLessThanOrEqual(1);
    }
  });
});
