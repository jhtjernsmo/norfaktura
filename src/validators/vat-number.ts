/**
 * Norwegian VAT number (MVA-nummer): "NO" + organisation number + "MVA",
 * written "NO 974760673 MVA" on paper and "NO974760673MVA" in EHF (rule NO-R-001).
 */
import { type CheckResult, fail, ok, unwrap } from "../result.js";
import * as orgNumber from "./org-number.js";

export interface ParsedVatNumber {
  readonly orgNumber: string;
  /** Compact form used in EHF, e.g. `NO974760673MVA`. */
  readonly value: string;
}

/** Parses "NO 974760673 MVA", "NO974760673MVA" and similar (case-insensitive, spaces and dots ignored). */
export function parse(input: string): CheckResult<ParsedVatNumber> {
  const compact = input.replace(/[\s.]/g, "").toUpperCase();
  const match = /^NO(\d+)MVA$/.exec(compact);
  if (!match?.[1]) {
    return fail(
      "INVALID_FORMAT",
      'A Norwegian VAT number must look like "NO 123456789 MVA".',
      "Et norsk MVA-nummer må se ut som «NO 123456789 MVA».",
    );
  }
  const org = orgNumber.check(match[1]);
  if (!org.ok) return org;
  return ok({ orgNumber: org.value, value: `NO${org.value}MVA` });
}

export function isValid(input: string): boolean {
  return parse(input).ok;
}

export interface FormatOptions {
  /** `display` gives "NO 974760673 MVA" (default); `compact` gives "NO974760673MVA". */
  readonly style?: "display" | "compact";
}

/**
 * Builds the VAT number for an organisation number.
 * @throws NorfakturaError when the organisation number is invalid.
 */
export function format(orgNr: string, options: FormatOptions = {}): string {
  const value = unwrap(orgNumber.check(orgNr));
  return options.style === "compact" ? `NO${value}MVA` : `NO ${value} MVA`;
}
