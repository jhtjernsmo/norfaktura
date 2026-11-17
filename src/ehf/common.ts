/** Small UBL building blocks shared by parties, lines and totals. */
import { formatAmount, type Ore } from "../money/amount.js";
import { effectiveRate, type VatSpec } from "../money/vat.js";
import { el, type XmlElement } from "../xml/write.js";
import { DEFAULT_COUNTRY } from "./constants.js";
import type { Address } from "./types.js";

export type Node = XmlElement | undefined;

export const cbc = (name: string, value: string | undefined, attrs: Record<string, string | undefined> = {}): Node =>
  el(`cbc:${name}`, attrs, value);

export const cac = (name: string, children: readonly Node[], attrs: Record<string, string | undefined> = {}): Node =>
  el(`cac:${name}`, attrs, children);

/** Amount element with currencyID, e.g. `<cbc:Amount currencyID="NOK">10.00</cbc:Amount>`. */
export function amount(name: string, ore: Ore, currency: string): Node {
  return cbc(name, formatAmount(ore), { currencyID: currency });
}

export function address(name: string, value: Address | undefined): Node {
  if (!value) return undefined;
  return cac(name, [
    cbc("StreetName", value.street),
    cbc("AdditionalStreetName", value.additionalStreet),
    cbc("CityName", value.city),
    cbc("PostalZone", value.postalCode),
    cac("Country", [cbc("IdentificationCode", value.countryCode ?? DEFAULT_COUNTRY)]),
  ]);
}

const vatScheme = (): Node => cac("TaxScheme", [cbc("ID", "VAT")]);

/** Percent element: omitted for category O, which has no rate. */
function percent(spec: VatSpec): Node {
  const rate = effectiveRate(spec);
  return rate === null ? undefined : cbc("Percent", String(rate));
}

/** `cac:ClassifiedTaxCategory` on a line, or `cac:TaxCategory` on a document allowance/charge. */
export function taxCategory(name: "ClassifiedTaxCategory" | "TaxCategory", spec: VatSpec): Node {
  return cac(name, [cbc("ID", spec.category), percent(spec), vatScheme()]);
}

/** `cac:TaxCategory` inside a tax subtotal, with exemption reason when given. */
export function subtotalTaxCategory(
  spec: VatSpec,
): Node {
  return cac("TaxCategory", [
    cbc("ID", spec.category),
    percent(spec),
    cbc("TaxExemptionReasonCode", spec.exemptionReasonCode),
    cbc("TaxExemptionReason", spec.exemptionReason),
    vatScheme(),
  ]);
}
