import { describe, expect, test } from "bun:test";
import { kid } from "../../src/index.js";
import { createRng } from "../helpers/prng.js";

describe("kid.generate", () => {
  test("appends a MOD10 (Luhn) check digit", () => {
    expect(kid.generate("1234567", "mod10")).toBe("12345674");
  });

  test("appends a MOD11 check digit", () => {
    expect(kid.generate("1234567", "mod11")).toBe("12345674");
    expect(kid.generate("1", "mod11")).toBe("19");
  });

  test("uses 0 when the MOD11 remainder is 0", () => {
    expect(kid.generate("0", "mod11")).toBe("00");
  });

  test("uses '-' when the MOD11 check value is 10", () => {
    expect(kid.generate("6", "mod11")).toBe("6-");
  });

  test("ignores spaces in the base", () => {
    expect(kid.generate("123 4567", "mod10")).toBe("12345674");
  });

  test("throws a typed error on invalid input", () => {
    expect(() => kid.generate("", "mod10")).toThrow(/KID/);
    expect(() => kid.generate("12a", "mod10")).toThrow(/digits/);
    expect(() => kid.generate("1".repeat(25), "mod10")).toThrow(/25/);
    expect(() => kid.generate("123", "mod12" as never)).toThrow(/method/);
  });
});

describe("kid.isValid / kid.check", () => {
  test("accepts valid KIDs with the given method", () => {
    expect(kid.isValid("12345674", "mod10")).toBe(true);
    expect(kid.isValid("6-", "mod11")).toBe(true);
  });

  test("accepts either method when none is given", () => {
    expect(kid.isValid("12345674")).toBe(true);
    expect(kid.isValid("6-")).toBe(true);
    expect(kid.isValid("19")).toBe(true);
  });

  test("rejects wrong check digits and bad formats", () => {
    expect(kid.isValid("12345675", "mod10")).toBe(false);
    expect(kid.isValid("1", "mod10")).toBe(false);
    expect(kid.isValid("abc")).toBe(false);
    expect(kid.isValid("6-", "mod10")).toBe(false);
    expect(kid.isValid("1".repeat(26))).toBe(false);
  });

  test("check returns the detected method", () => {
    const result = kid.check("12345674", "mod10");
    expect(result).toEqual({ ok: true, value: { kid: "12345674", method: "mod10" } });
  });

  test("check returns an English and a Norwegian message on failure", () => {
    const result = kid.check("12345675");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.error.code).toBe("INVALID_CHECKSUM");
    expect(result.error.message).toContain("check digit");
    expect(result.error.messageNo).toContain("kontrollsiffer");
  });

  test("check reports length and character errors", () => {
    const tooShort = kid.check("1");
    const letters = kid.check("12a4");
    expect(tooShort.ok || tooShort.error.code).toBe("INVALID_LENGTH");
    expect(letters.ok || letters.error.code).toBe("INVALID_CHARACTERS");
  });

  test("property: every generated KID validates and one changed digit fails (MOD10)", () => {
    const rng = createRng(1001);
    for (let i = 0; i < 2000; i++) {
      const base = rng.digits(rng.int(1, 24));
      const full = kid.generate(base, "mod10");
      expect(kid.isValid(full, "mod10")).toBe(true);
      const pos = rng.int(0, full.length - 1);
      const old = Number(full[pos]);
      const changed = full.slice(0, pos) + String((old + rng.int(1, 9)) % 10) + full.slice(pos + 1);
      expect(kid.isValid(changed, "mod10")).toBe(false);
    }
  });

  test("property: every generated KID validates (MOD11)", () => {
    const rng = createRng(1002);
    for (let i = 0; i < 2000; i++) {
      const base = rng.digits(rng.int(1, 24));
      expect(kid.isValid(kid.generate(base, "mod11"), "mod11")).toBe(true);
    }
  });
});
