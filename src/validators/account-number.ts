/** Norwegian bank account number (kontonummer): 11 digits with a MOD11 check digit. */
import { type CheckResult, unwrap } from "../result.js";
import { checkMod11Number } from "./mod11-number.js";

const SPEC = { length: 11, name: "account number", nameNo: "kontonummeret" } as const;

/** Checks and normalises an account number. Spaces and dots are ignored. */
export function check(input: string): CheckResult<string> {
  return checkMod11Number(input, SPEC);
}

export function isValid(input: string): boolean {
  return check(input).ok;
}

export interface FormatOptions {
  /** Group separator, default ".". */
  readonly separator?: string;
}

/**
 * Formats as `1234.56.78903`.
 * @throws NorfakturaError when the number is invalid.
 */
export function format(input: string, options: FormatOptions = {}): string {
  const value = unwrap(check(input));
  const sep = options.separator ?? ".";
  return [value.slice(0, 4), value.slice(4, 6), value.slice(6)].join(sep);
}
