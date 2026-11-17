/**
 * MVA (merverdiavgift) is Norwegian VAT. Rates: 25 % standard, 15 % food, 12 % low rate
 * (passenger transport, accommodation, cinema and more) and 0 %.
 * Categories follow EN 16931 (UNCL5305): S standard, Z zero rated, E exempt,
 * AE reverse charge, O outside the scope of VAT.
 */
import { NorfakturaError } from "../result.js";
import { assertOre, type Ore, roundDiv, toSafeOre } from "./amount.js";

export const RATES = { standard: 25, food: 15, low: 12, zero: 0 } as const;

export type VatRate = (typeof RATES)[keyof typeof RATES];
export type VatCategory = "S" | "Z" | "E" | "AE" | "O";

export const CATEGORIES: readonly VatCategory[] = ["S", "Z", "E", "AE", "O"];
const VALID_RATES: readonly number[] = Object.values(RATES);

/** VAT treatment of a line, allowance or charge. */
export interface VatSpec {
  readonly category: VatCategory;
  /** Percent. Required for S (25, 15 or 12). Z, E and AE are 0. O has no rate. */
  readonly rate?: VatRate;
  /** Free-text exemption reason (BT-120). Needed for E, AE and O. */
  readonly exemptionReason?: string;
  /** Exemption reason code from the VATEX list (BT-121), e.g. `VATEX-EU-AE`. */
  readonly exemptionReasonCode?: string;
}

export interface VatSplit {
  readonly excl: Ore;
  readonly vat: Ore;
  readonly incl: Ore;
}

export function assertRate(rate: unknown): asserts rate is VatRate {
  if (typeof rate !== "number" || !VALID_RATES.includes(rate)) {
    throw new NorfakturaError(
      "INVALID_VAT_RATE",
      `Unsupported VAT rate ${String(rate)}. Use 25, 15, 12 or 0.`,
      `Ukjent MVA-sats ${String(rate)}. Bruk 25, 15, 12 eller 0.`,
    );
  }
}

/** The rate used for calculation: the given rate for S, otherwise 0. `null` for O (no rate). */
export function effectiveRate(spec: VatSpec): VatRate | null {
  if (spec.category === "O") return null;
  if (spec.category !== "S") return 0;
  assertRate(spec.rate);
  return spec.rate;
}

/** VAT on an amount excluding VAT, rounded to whole øre (half away from zero). */
export function vatAmount(exclOre: Ore, rate: VatRate): Ore {
  assertOre(exclOre);
  assertRate(rate);
  return toSafeOre(roundDiv(BigInt(exclOre) * BigInt(rate), 100n));
}

/** Adds VAT to an amount excluding VAT. */
export function addVat(exclOre: Ore, rate: VatRate): VatSplit {
  const vat = vatAmount(exclOre, rate);
  return { excl: exclOre, vat, incl: exclOre + vat };
}

/** Splits an amount including VAT into the part excluding VAT and the VAT. The parts always add up. */
export function removeVat(inclOre: Ore, rate: VatRate): VatSplit {
  assertOre(inclOre);
  assertRate(rate);
  const excl = toSafeOre(roundDiv(BigInt(inclOre) * 100n, BigInt(100 + rate)));
  return { excl, vat: inclOre - excl, incl: inclOre };
}
