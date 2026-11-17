import { describe, expect, test } from "bun:test";
import { accountNumber, orgNumber, vatNumber } from "../../src/index.js";
import { createRng } from "../helpers/prng.js";

describe("accountNumber", () => {
  test("validates MOD11 account numbers with or without separators", () => {
    expect(accountNumber.isValid("12345678903")).toBe(true);
    expect(accountNumber.isValid("1234 56 78903")).toBe(true);
    expect(accountNumber.isValid("1234.56.78903")).toBe(true);
  });

  test("rejects bad checksums, lengths and characters", () => {
    expect(accountNumber.isValid("12345678904")).toBe(false);
    expect(accountNumber.isValid("1234567890")).toBe(false);
    expect(accountNumber.isValid("1234567890a")).toBe(false);
    expect(accountNumber.isValid("")).toBe(false);
  });

  test("rejects numbers whose MOD11 check value would be 10", () => {
    // 1000000001x: sum = 5 + 2 = 7, 11 - 7 = 4 -> valid with 4; find a base that yields 10.
    // 0000000005x: 5*2 = 10, 10 % 11 = 10, 11 - 10 = 1 -> fine; 0000000000 + weights giving remainder 1:
    // 00000000060: 6*2 = 12, 12 % 11 = 1 -> check 10 -> never valid.
    for (const last of "0123456789") expect(accountNumber.isValid(`0000000006${last}`)).toBe(false);
  });

  test("formats as 4.2.5 groups", () => {
    expect(accountNumber.format("12345678903")).toBe("1234.56.78903");
    expect(accountNumber.format("1234 56 78903", { separator: " " })).toBe("1234 56 78903");
  });

  test("format throws on an invalid account number", () => {
    expect(() => accountNumber.format("12345678904")).toThrow(/check digit/);
  });

  test("check normalises and explains errors", () => {
    expect(accountNumber.check(" 1234.56.78903 ")).toEqual({ ok: true, value: "12345678903" });
    const bad = accountNumber.check("123");
    expect(bad.ok || bad.error.code).toBe("INVALID_LENGTH");
  });

  test("property: random bases with a valid check digit validate", () => {
    const rng = createRng(2001);
    let checked = 0;
    for (let i = 0; i < 3000; i++) {
      const base = rng.digits(10);
      const candidates = "0123456789".split("").filter((d) => accountNumber.isValid(base + d));
      expect(candidates.length).toBeLessThanOrEqual(1);
      checked += candidates.length;
    }
    expect(checked).toBeGreaterThan(2500);
  });
});

describe("orgNumber", () => {
  test("validates organisation numbers", () => {
    expect(orgNumber.isValid("974760673")).toBe(true);
    expect(orgNumber.isValid("974 760 673")).toBe(true);
    expect(orgNumber.isValid("974760674")).toBe(false);
    expect(orgNumber.isValid("97476067")).toBe(false);
  });

  test("formats in groups of three", () => {
    expect(orgNumber.format("974760673")).toBe("974 760 673");
    expect(() => orgNumber.format("123")).toThrow(/9 digits/);
  });

  test("check returns the normalised number", () => {
    expect(orgNumber.check("974.760.673")).toEqual({ ok: true, value: "974760673" });
    const bad = orgNumber.check("974760674");
    expect(bad.ok || bad.error.messageNo).toContain("kontrollsiffer");
  });
});

describe("vatNumber", () => {
  test("parses the compact and display forms", () => {
    const expected = { ok: true as const, value: { orgNumber: "974760673", value: "NO974760673MVA" } };
    expect(vatNumber.parse("NO974760673MVA")).toEqual(expected);
    expect(vatNumber.parse("NO 974 760 673 MVA")).toEqual(expected);
    expect(vatNumber.parse("no974760673mva")).toEqual(expected);
  });

  test("rejects missing prefix, suffix or a bad org.nr", () => {
    expect(vatNumber.parse("974760673MVA").ok).toBe(false);
    expect(vatNumber.parse("NO974760673").ok).toBe(false);
    expect(vatNumber.parse("NO974760674MVA").ok).toBe(false);
    expect(vatNumber.isValid("SE974760673MVA")).toBe(false);
    expect(vatNumber.isValid("NO974760673MVA")).toBe(true);
  });

  test("formats from an org.nr in display or compact style", () => {
    expect(vatNumber.format("974760673")).toBe("NO 974760673 MVA");
    expect(vatNumber.format("974 760 673", { style: "compact" })).toBe("NO974760673MVA");
    expect(() => vatNumber.format("974760674")).toThrow(/check digit/);
  });
});
