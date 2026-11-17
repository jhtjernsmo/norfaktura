import { describe, expect, test } from "bun:test";
import { money } from "../../src/index.js";
import { createRng } from "../helpers/prng.js";

describe("money.toOre", () => {
  test("converts kroner strings and numbers to integer øre", () => {
    expect(money.toOre("1234.50")).toBe(123450);
    expect(money.toOre("1234,5")).toBe(123450);
    expect(money.toOre("-0.07")).toBe(-7);
    expect(money.toOre(19.99)).toBe(1999);
    expect(money.toOre(0.1 + 0.2)).toBe(30);
    expect(money.toOre("12")).toBe(1200);
    expect(money.toOre(-0.125)).toBe(-13);
    expect(Object.is(money.toOre(-0.004), 0)).toBe(true);
  });

  test("rejects more than two decimals and garbage", () => {
    expect(() => money.toOre("1.005")).toThrow(/two decimals/);
    expect(() => money.toOre("abc")).toThrow(/amount/);
    expect(() => money.toOre(Number.NaN)).toThrow(/amount/);
    expect(() => money.toOre(1e20)).toThrow(/safe/);
  });
});

describe("money.formatAmount", () => {
  test("formats øre as a decimal string with two decimals", () => {
    expect(money.formatAmount(123450)).toBe("1234.50");
    expect(money.formatAmount(7)).toBe("0.07");
    expect(money.formatAmount(-7)).toBe("-0.07");
    expect(money.formatAmount(0)).toBe("0.00");
  });

  test("throws on non-integers and unsafe integers", () => {
    expect(() => money.formatAmount(1.5)).toThrow(/whole øre/);
    expect(() => money.formatAmount(Number.MAX_SAFE_INTEGER + 1)).toThrow(/safe/);
  });

  test("property: formatAmount and toOre round-trip", () => {
    const rng = createRng(3001);
    for (let i = 0; i < 5000; i++) {
      const ore = rng.int(-1e12, 1e12);
      expect(money.toOre(money.formatAmount(ore))).toBe(ore);
    }
  });
});

describe("money.multiply", () => {
  test("multiplies øre by a decimal quantity, rounding half away from zero", () => {
    expect(money.multiply(1000, 1.5)).toBe(1500);
    expect(money.multiply(333, 0.5)).toBe(167);
    expect(money.multiply(-333, 0.5)).toBe(-167);
    expect(money.multiply(199, 3)).toBe(597);
    expect(money.multiply(10, 0.333333)).toBe(3);
  });

  test("rejects quantities with more than 6 decimals or non-finite values", () => {
    expect(() => money.multiply(100, 0.1234567)).toThrow(/6 decimals/);
    expect(() => money.multiply(100, Number.POSITIVE_INFINITY)).toThrow(/quantity/);
  });
});
