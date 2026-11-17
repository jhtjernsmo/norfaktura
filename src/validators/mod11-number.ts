/** Shared logic for fixed-length MOD11 numbers (bank account and organisation numbers). */
import { isDigits, MOD11_WEIGHTS, mod11CheckValue, stripSeparators } from "../internal/digits.js";
import { type CheckResult, fail, ok } from "../result.js";

export interface Mod11Spec {
  readonly length: number;
  /** English and Norwegian name of the number, used in messages. */
  readonly name: string;
  readonly nameNo: string;
}

export function checkMod11Number(input: string, spec: Mod11Spec): CheckResult<string> {
  const value = stripSeparators(input);
  if (value.length === 0) {
    return fail("EMPTY", `The ${spec.name} is empty.`, `${capitalise(spec.nameNo)} er tomt.`);
  }
  if (!isDigits(value)) {
    return fail("INVALID_CHARACTERS", `The ${spec.name} may only contain digits.`, `${capitalise(spec.nameNo)} kan bare inneholde sifre.`);
  }
  if (value.length !== spec.length) {
    return fail(
      "INVALID_LENGTH",
      `The ${spec.name} must have ${spec.length} digits.`,
      `${capitalise(spec.nameNo)} må ha ${spec.length} sifre.`,
    );
  }
  const expected = mod11CheckValue(value.slice(0, -1), MOD11_WEIGHTS);
  if (expected === 10 || String(expected) !== value.slice(-1)) {
    return fail("INVALID_CHECKSUM", `The ${spec.name} has a wrong check digit.`, `${capitalise(spec.nameNo)} har feil kontrollsiffer.`);
  }
  return ok(value);
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
