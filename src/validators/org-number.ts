/** Norwegian organisation number (org.nr) from Brønnøysundregistrene: 9 digits with a MOD11 check digit. */
import { type CheckResult, unwrap } from "../result.js";
import { checkMod11Number } from "./mod11-number.js";

const SPEC = { length: 9, name: "organisation number", nameNo: "organisasjonsnummeret" } as const;

/** Checks and normalises an organisation number. Spaces and dots are ignored. */
export function check(input: string): CheckResult<string> {
  return checkMod11Number(input, SPEC);
}

export function isValid(input: string): boolean {
  return check(input).ok;
}

/**
 * Formats as `974 760 673`.
 * @throws NorfakturaError when the number is invalid.
 */
export function format(input: string): string {
  const value = unwrap(check(input));
  return [value.slice(0, 3), value.slice(3, 6), value.slice(6)].join(" ");
}
