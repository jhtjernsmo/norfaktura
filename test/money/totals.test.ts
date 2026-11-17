import { describe, expect, test } from "bun:test";
import { type TotalsInput, calculateTotals, money } from "../../src/index.js";
import { createRng, type Rng } from "../helpers/prng.js";

const S25 = { category: "S", rate: 25 } as const;
const S15 = { category: "S", rate: 15 } as const;

describe("calculateTotals", () => {
  test("sums a simple invoice", () => {
    const totals = calculateTotals({
      lines: [
        { quantity: 2, unitPrice: 50000, vat: S25 },
        { quantity: 1.5, unitPrice: 9990, vat: S15 },
      ],
    });
    expect(totals.lines.map((l) => l.netAmount)).toEqual([100000, 14985]);
    expect(totals.lineExtensionAmount).toBe(114985);
    expect(totals.taxSubtotals).toEqual([
      { category: "S", rate: 25, taxableAmount: 100000, taxAmount: 25000 },
      { category: "S", rate: 15, taxableAmount: 14985, taxAmount: 2248 },
    ]);
    expect(totals.taxTotal).toBe(27248);
    expect(totals.taxExclusiveAmount).toBe(114985);
    expect(totals.taxInclusiveAmount).toBe(142233);
    expect(totals.payableAmount).toBe(142233);
  });

  test("applies line and document allowances and charges per VAT group", () => {
    const totals = calculateTotals({
      lines: [
        { quantity: 1, unitPrice: 100000, vat: S25, allowances: [{ amount: 10000, reason: "Rabatt" }] },
        { quantity: 1, unitPrice: 20000, vat: { category: "Z" }, charges: [{ amount: 500, reason: "Frakt" }] },
      ],
      allowances: [{ amount: 5000, vat: S25, reason: "Kunderabatt" }],
      charges: [{ amount: 4900, vat: S25, reason: "Gebyr" }],
      prepaidAmount: 1000,
      roundingAmount: -3,
    });
    expect(totals.lines.map((l) => l.netAmount)).toEqual([90000, 20500]);
    expect(totals.allowanceTotalAmount).toBe(5000);
    expect(totals.chargeTotalAmount).toBe(4900);
    expect(totals.taxSubtotals).toEqual([
      { category: "S", rate: 25, taxableAmount: 89900, taxAmount: 22475 },
      { category: "Z", rate: 0, taxableAmount: 20500, taxAmount: 0 },
    ]);
    expect(totals.taxExclusiveAmount).toBe(110400);
    expect(totals.taxInclusiveAmount).toBe(132875);
    expect(totals.payableAmount).toBe(131872);
  });

  test("keeps exemption reasons on E/AE/O groups and has no rate for O", () => {
    const totals = calculateTotals({
      lines: [{ quantity: 1, unitPrice: 100, vat: { category: "O", exemptionReason: "Utenfor mva-loven" } }],
    });
    expect(totals.taxSubtotals).toEqual([
      { category: "O", rate: null, taxableAmount: 100, taxAmount: 0, exemptionReason: "Utenfor mva-loven" },
    ]);
  });

  test("gives each exemption reason its own subtotal", () => {
    const totals = calculateTotals({
      lines: [
        { quantity: 1, unitPrice: 100, vat: { category: "E", exemptionReason: "Helse" } },
        { quantity: 1, unitPrice: 200, vat: { category: "E", exemptionReason: "Undervisning" } },
      ],
    });
    expect(totals.taxSubtotals.map((s) => [s.exemptionReason, s.taxableAmount])).toEqual([["Helse", 100], ["Undervisning", 200]]);
  });

  test("throws on non-integer øre amounts", () => {
    expect(() => calculateTotals({ lines: [{ quantity: 1, unitPrice: 1.5, vat: S25 }] })).toThrow(/whole øre/);
  });

  test("property: BR-CO-10..17 hold for random documents", () => {
    const rng = createRng(5001);
    for (let i = 0; i < 1500; i++) {
      const input = randomDocument(rng);
      const t = calculateTotals(input);
      const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
      // BR-CO-10: sum of line net amounts
      expect(t.lineExtensionAmount).toBe(sum(t.lines.map((l) => l.netAmount)));
      // BR-CO-11 / BR-CO-12
      expect(t.allowanceTotalAmount).toBe(sum((input.allowances ?? []).map((a) => a.amount)));
      expect(t.chargeTotalAmount).toBe(sum((input.charges ?? []).map((c) => c.amount)));
      // BR-CO-13
      expect(t.taxExclusiveAmount).toBe(t.lineExtensionAmount - t.allowanceTotalAmount + t.chargeTotalAmount);
      // BR-CO-14
      expect(t.taxTotal).toBe(sum(t.taxSubtotals.map((s) => s.taxAmount)));
      // BR-CO-15 / BR-CO-16
      expect(t.taxInclusiveAmount).toBe(t.taxExclusiveAmount + t.taxTotal);
      expect(t.payableAmount).toBe(t.taxInclusiveAmount - (input.prepaidAmount ?? 0) + (input.roundingAmount ?? 0));
      // Taxable amounts cover exactly the tax exclusive amount (BR-S-08, BR-Z-08 ...)
      expect(sum(t.taxSubtotals.map((s) => s.taxableAmount))).toBe(t.taxExclusiveAmount);
      // BR-CO-17: tax per group is taxable * rate / 100 rounded to øre
      for (const s of t.taxSubtotals) {
        const exact = (s.taxableAmount * (s.rate ?? 0)) / 100;
        expect(Math.abs(s.taxAmount - exact)).toBeLessThanOrEqual(0.5);
      }
      for (const l of t.lines) expect(Number.isSafeInteger(l.netAmount)).toBe(true);
    }
  });
});

function randomDocument(rng: Rng): TotalsInput {
  const vats = [S25, S15, { category: "S", rate: 12 }, { category: "Z" }, { category: "E", exemptionReason: "x" }] as const;
  const lineCount = rng.int(1, 8);
  const lines = Array.from({ length: lineCount }, () => ({
    quantity: rng.int(-2, 1000) / rng.pick([1, 10, 100, 1000]),
    unitPrice: rng.int(0, 10_000_000),
    vat: rng.pick(vats),
    allowances: rng.next() < 0.3 ? [{ amount: rng.int(0, 5000), reason: "r" }] : [],
    charges: rng.next() < 0.2 ? [{ amount: rng.int(0, 5000), reason: "c" }] : [],
  }));
  const docAc = () => ({ amount: rng.int(0, 20000), vat: rng.pick(vats), reason: "d" });
  return {
    lines,
    allowances: rng.next() < 0.4 ? [docAc(), docAc()] : [],
    charges: rng.next() < 0.4 ? [docAc()] : [],
    prepaidAmount: rng.next() < 0.2 ? rng.int(0, 1000) : 0,
    roundingAmount: rng.next() < 0.2 ? rng.int(-49, 50) : 0,
  };
}

test("money namespace is exported", () => {
  expect(typeof money.formatAmount).toBe("function");
});
