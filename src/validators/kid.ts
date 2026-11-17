/**
 * KID (kundeidentifikasjonsnummer) is the Norwegian customer reference number that a payer
 * types into the bank. It ends with a MOD10 (Luhn) or MOD11 check digit, and is 2-25 characters.
 */
import { isDigits, MOD11_WEIGHTS, mod10CheckDigit, mod11CheckValue, stripSeparators } from "../internal/digits.js";
import { type CheckResult, fail, NorfakturaError, ok } from "../result.js";

export type KidMethod = "mod10" | "mod11";

export interface ValidKid {
  readonly kid: string;
  readonly method: KidMethod;
}

const MIN_LENGTH = 2;
const MAX_LENGTH = 25;
const METHODS: readonly KidMethod[] = ["mod10", "mod11"];

function checkCharacter(base: string, method: KidMethod): string {
  if (method === "mod10") return String(mod10CheckDigit(base));
  const value = mod11CheckValue(base, MOD11_WEIGHTS);
  return value === 10 ? "-" : String(value);
}

function assertMethod(method: unknown): asserts method is KidMethod {
  if (!METHODS.includes(method as KidMethod)) {
    throw new NorfakturaError(
      "INVALID_METHOD",
      `Unknown KID method "${String(method)}". Use "mod10" or "mod11".`,
      `Ukjent KID-metode «${String(method)}». Bruk «mod10» eller «mod11».`,
    );
  }
}

/**
 * Generates a KID by appending a check digit to `base` (digits only, spaces allowed).
 * With MOD11, a check value of 10 gives the character '-', as the bank standard prescribes.
 * @throws NorfakturaError when the base is empty, not digits, or too long.
 */
export function generate(base: string, method: KidMethod): string {
  assertMethod(method);
  const digits = stripSeparators(base);
  if (digits.length === 0) {
    throw new NorfakturaError("EMPTY", "KID base is empty.", "KID-grunnlaget er tomt.");
  }
  if (!isDigits(digits)) {
    throw new NorfakturaError("INVALID_CHARACTERS", "KID base may only contain digits.", "KID-grunnlaget kan bare inneholde sifre.");
  }
  if (digits.length > MAX_LENGTH - 1) {
    throw new NorfakturaError(
      "INVALID_LENGTH",
      `KID base is too long: a KID is at most ${MAX_LENGTH} characters including the check digit.`,
      `KID-grunnlaget er for langt: en KID er maks ${MAX_LENGTH} tegn inkludert kontrollsiffer.`,
    );
  }
  return digits + checkCharacter(digits, method);
}

function matches(kid: string, method: KidMethod): boolean {
  const base = kid.slice(0, -1);
  return checkCharacter(base, method) === kid.slice(-1);
}

/**
 * Checks a KID. When `method` is omitted, both MOD10 and MOD11 are tried (MOD10 first).
 */
export function check(input: string, method?: KidMethod): CheckResult<ValidKid> {
  if (method !== undefined) assertMethod(method);
  const value = stripSeparators(input);
  if (value.length < MIN_LENGTH || value.length > MAX_LENGTH) {
    return fail(
      "INVALID_LENGTH",
      `A KID must be ${MIN_LENGTH}-${MAX_LENGTH} characters.`,
      `En KID må være ${MIN_LENGTH}-${MAX_LENGTH} tegn.`,
    );
  }
  if (!/^\d+[\d-]$/.test(value)) {
    return fail(
      "INVALID_CHARACTERS",
      "A KID may only contain digits, and '-' as the last (MOD11) check character.",
      "En KID kan bare inneholde sifre, og «-» som siste kontrolltegn (MOD11).",
    );
  }
  const found = (method ? [method] : METHODS).find((m) => matches(value, m));
  if (!found) {
    return fail("INVALID_CHECKSUM", "The KID check digit is wrong.", "KID-en har feil kontrollsiffer.");
  }
  return ok({ kid: value, method: found });
}

export function isValid(input: string, method?: KidMethod): boolean {
  return check(input, method).ok;
}
