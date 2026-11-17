/** VAT category rules for S, Z, E, AE and O (EN 16931 BR-S, BR-Z, BR-E, BR-AE, BR-O). */
import { CATEGORIES, RATES, type VatSpec } from "../money/vat.js";
import type { AnyDocument } from "./rules-document.js";
import { isBlank } from "./checks.js";
import type { IssueCollector } from "./types.js";

type Place = "line" | "allowance" | "charge";

/** The EN 16931 rule number suffix differs by where the category is used (e.g. BR-S-02/03/04). */
const PLACE_SUFFIX: Readonly<Record<Place, string>> = { line: "02", allowance: "03", charge: "04" };
const RATE_SUFFIX: Readonly<Record<Place, string>> = { line: "05", allowance: "06", charge: "07" };
const NORWEGIAN_STANDARD_RATES: readonly number[] = [RATES.standard, RATES.food, RATES.low];

interface Context {
  readonly sellerHasVat: boolean;
  readonly buyerHasVat: boolean;
}

interface Item {
  readonly spec: VatSpec;
  readonly path: string;
  readonly place: Place;
}

const hasReason = (spec: VatSpec): boolean => !isBlank(spec.exemptionReason) || !isBlank(spec.exemptionReasonCode);

function requireSellerVat(issues: IssueCollector, item: Item, ctx: Context): void {
  if (ctx.sellerHasVat) return;
  issues.fatal(
    `BR-${item.spec.category}-${PLACE_SUFFIX[item.place]}`,
    item.path,
    `VAT category ${item.spec.category} needs a VAT-registered seller (vatRegistered: true).`,
    `MVA-kategori ${item.spec.category} krever at selger er MVA-registrert (vatRegistered: true).`,
  );
}

function requireZeroRate(issues: IssueCollector, item: Item): void {
  if (item.spec.rate === undefined || item.spec.rate === 0) return;
  issues.fatal(
    `BR-${item.spec.category}-${RATE_SUFFIX[item.place]}`,
    `${item.path}.rate`,
    `VAT category ${item.spec.category} must have rate 0.`,
    `MVA-kategori ${item.spec.category} må ha sats 0.`,
  );
}

function requireReason(issues: IssueCollector, item: Item, present: boolean): void {
  if (hasReason(item.spec) === present) return;
  const c = item.spec.category;
  issues.fatal(
    `BR-${c}-10`,
    `${item.path}.exemptionReason`,
    present ? `VAT category ${c} needs an exemption reason or code.` : `VAT category ${c} cannot have an exemption reason.`,
    present ? `MVA-kategori ${c} må ha fritaksgrunn eller fritakskode.` : `MVA-kategori ${c} kan ikke ha fritaksgrunn.`,
  );
}

function checkStandard(issues: IssueCollector, item: Item, ctx: Context): void {
  requireSellerVat(issues, item, ctx);
  const rate = item.spec.rate;
  if (rate === undefined || rate <= 0) {
    issues.fatal(`BR-S-${RATE_SUFFIX[item.place]}`, `${item.path}.rate`, "VAT category S needs a rate above 0.", "MVA-kategori S må ha sats over 0.");
  } else if (!NORWEGIAN_STANDARD_RATES.includes(rate)) {
    issues.fatal("NF-VAT-RATE", `${item.path}.rate`, `Unsupported VAT rate ${rate}. Use 25, 15 or 12.`, `Ukjent MVA-sats ${rate}. Bruk 25, 15 eller 12.`);
  }
  requireReason(issues, item, false);
}

function checkOutsideScope(issues: IssueCollector, item: Item, ctx: Context): void {
  if (ctx.sellerHasVat || ctx.buyerHasVat) {
    issues.fatal(
      `BR-O-${PLACE_SUFFIX[item.place]}`,
      item.path,
      "A document with VAT category O cannot contain seller or buyer VAT numbers.",
      "Et dokument med MVA-kategori O kan ikke inneholde MVA-nummer for selger eller kjøper.",
    );
  }
  if (item.spec.rate !== undefined) {
    issues.fatal(`BR-O-${RATE_SUFFIX[item.place]}`, `${item.path}.rate`, "VAT category O cannot have a rate.", "MVA-kategori O kan ikke ha sats.");
  }
  requireReason(issues, item, true);
}

function checkItem(issues: IssueCollector, item: Item, ctx: Context): void {
  if (!item.spec || typeof item.spec !== "object") {
    const rule = item.place === "allowance" ? "BR-32" : item.place === "charge" ? "BR-37" : "BR-CO-04";
    issues.fatal(rule, `${item.path}`, "The VAT category is missing.", "MVA-kategori mangler.");
    return;
  }
  switch (item.spec.category) {
    case "S":
      return checkStandard(issues, item, ctx);
    case "Z":
    case "E":
      requireSellerVat(issues, item, ctx);
      requireZeroRate(issues, item);
      return requireReason(issues, item, item.spec.category === "E");
    case "AE":
      if (!ctx.sellerHasVat || !ctx.buyerHasVat) {
        issues.fatal(
          `BR-AE-${PLACE_SUFFIX[item.place]}`,
          item.path,
          "Reverse charge (AE) needs VAT numbers for both seller and buyer.",
          "Omvendt avgiftsplikt (AE) krever MVA-nummer for både selger og kjøper.",
        );
      }
      requireZeroRate(issues, item);
      return requireReason(issues, item, true);
    case "O":
      return checkOutsideScope(issues, item, ctx);
    default:
      issues.fatal(
        "BR-CL-18",
        `${item.path}.category`,
        `Unsupported VAT category "${String(item.spec.category)}". Use ${CATEGORIES.join(", ")}.`,
        `Ukjent MVA-kategori «${String(item.spec.category)}». Bruk ${CATEGORIES.join(", ")}.`,
      );
  }
}

export function checkVat(issues: IssueCollector, doc: AnyDocument): void {
  const ctx: Context = { sellerHasVat: doc.seller?.vatRegistered === true, buyerHasVat: !isBlank(doc.buyer?.vatNumber) };
  const items: Item[] = [
    ...(doc.lines ?? []).map((l, i): Item => ({ spec: l.vat, path: `lines[${i}].vat`, place: "line" })),
    ...(doc.allowances ?? []).map((a, i): Item => ({ spec: a.vat, path: `allowances[${i}].vat`, place: "allowance" })),
    ...(doc.charges ?? []).map((c, i): Item => ({ spec: c.vat, path: `charges[${i}].vat`, place: "charge" })),
  ];
  for (const item of items) checkItem(issues, item, ctx);
  const categories = new Set(items.map((i) => i.spec?.category));
  if (categories.has("O") && categories.size > 1) {
    issues.fatal(
      "BR-O-11",
      "lines",
      "A document with VAT category O cannot use any other VAT category.",
      "Et dokument med MVA-kategori O kan ikke bruke andre MVA-kategorier.",
    );
  }
}
