/**
 * Money is handled as integer øre (1 krone = 100 øre) in plain `number`s, guarded to safe integers.
 * Multiplication uses BigInt internally so that no floating-point error can creep into sums.
 */
import { NorfakturaError } from "../result.js";

/** An amount in øre (minor units). Must be a safe integer. */
export type Ore = number;

const QUANTITY_DECIMALS = 6;
const QUANTITY_SCALE = 10n ** BigInt(QUANTITY_DECIMALS);

/** Throws unless `value` is a safe integer number of øre. */
export function assertOre(value: unknown, label = "amount"): asserts value is Ore {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new NorfakturaError(
      "INVALID_AMOUNT",
      `The ${label} must be whole øre (an integer), got ${String(value)}.`,
      `Beløpet (${label}) må være hele øre (heltall), fikk ${String(value)}.`,
    );
  }
  if (!Number.isSafeInteger(value)) {
    throw new NorfakturaError(
      "UNSAFE_AMOUNT",
      `The ${label} is outside the safe integer range.`,
      `Beløpet (${label}) er utenfor trygt heltallsområde.`,
    );
  }
}

/** Rounds numerator/denominator to the nearest integer, halves away from zero. */
export function roundDiv(numerator: bigint, denominator: bigint): bigint {
  const negative = numerator < 0n !== denominator < 0n;
  const n = numerator < 0n ? -numerator : numerator;
  const d = denominator < 0n ? -denominator : denominator;
  const q = (2n * n + d) / (2n * d);
  return negative ? -q : q;
}

/** Converts a BigInt result back to a guarded `number` of øre. */
export function toSafeOre(value: bigint, label = "amount"): Ore {
  const result = Number(value);
  assertOre(result, label);
  return result;
}

function invalidAmount(input: unknown): NorfakturaError {
  return new NorfakturaError(
    "INVALID_AMOUNT",
    `Not a valid amount: ${String(input)}.`,
    `Ikke et gyldig beløp: ${String(input)}.`,
  );
}

/**
 * Converts kroner to øre. Accepts numbers (`19.99`) and strings (`"1234.50"`, `"1234,50"`).
 * Numbers are rounded to the nearest øre to absorb binary floating-point noise.
 * @throws NorfakturaError on invalid input or more than two decimals in a string.
 */
export function toOre(kroner: number | string): Ore {
  if (typeof kroner === "number") {
    if (!Number.isFinite(kroner)) throw invalidAmount(kroner);
    const ore = Math.sign(kroner) * Math.round(Math.abs(kroner) * 100) + 0;
    assertOre(ore);
    return ore;
  }
  const match = /^(-?)(\d+)(?:[.,](\d+))?$/.exec(kroner.trim());
  if (!match) throw invalidAmount(kroner);
  const [, sign = "", whole = "0", fraction = ""] = match;
  if (fraction.length > 2) {
    throw new NorfakturaError(
      "INVALID_AMOUNT",
      `Amounts can have at most two decimals: ${kroner}.`,
      `Beløp kan ha maks to desimaler: ${kroner}.`,
    );
  }
  const ore = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  return toSafeOre(sign === "-" ? -ore : ore);
}

/** Formats øre as a decimal string with two decimals, e.g. `123450` → `"1234.50"`. */
export function formatAmount(ore: Ore): string {
  assertOre(ore);
  const sign = ore < 0 ? "-" : "";
  const abs = Math.abs(ore);
  const kroner = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, "0");
  return `${sign}${kroner}.${rest}`;
}

/** Converts a quantity to a BigInt scaled by 10^6. */
export function scaleQuantity(quantity: number): bigint {
  if (!Number.isFinite(quantity)) {
    throw new NorfakturaError("INVALID_QUANTITY", `Not a valid quantity: ${quantity}.`, `Ikke et gyldig antall: ${quantity}.`);
  }
  const text = String(quantity);
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(text);
  if (!match || (match[3] ?? "").length > QUANTITY_DECIMALS) {
    throw new NorfakturaError(
      "INVALID_QUANTITY",
      `Quantities can have at most ${QUANTITY_DECIMALS} decimals: ${text}.`,
      `Antall kan ha maks ${QUANTITY_DECIMALS} desimaler: ${text}.`,
    );
  }
  const [, sign = "", whole = "0", fraction = ""] = match;
  const scaled = BigInt(whole) * QUANTITY_SCALE + BigInt(fraction.padEnd(QUANTITY_DECIMALS, "0"));
  return sign === "-" ? -scaled : scaled;
}

/** Multiplies a price in øre by a decimal quantity and rounds to whole øre (half away from zero). */
export function multiply(priceOre: Ore, quantity: number): Ore {
  assertOre(priceOre, "price");
  return toSafeOre(roundDiv(BigInt(priceOre) * scaleQuantity(quantity), QUANTITY_SCALE));
}
