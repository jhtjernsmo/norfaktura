/** BR-CO sum checks and currency consistency on generated UBL XML. */
import type { ParsedElement } from "../xml/parse.js";
import { findAll, findFirst, textOf } from "../xml/query.js";
import type { IssueCollector } from "./types.js";
import type { RootInfo } from "./xml-structure.js";

const AMOUNT = /^-?\d+(\.\d{1,2})?$/;

/** Reads an amount as øre; records BR-DEC when it has more than two decimals. */
function readAmount(issues: IssueCollector, node: ParsedElement | undefined, path: string): number | undefined {
  const text = textOf(node);
  if (text === undefined) return undefined;
  if (!AMOUNT.test(text)) {
    issues.fatal("BR-DEC", path, `Amounts must have at most two decimals, got "${text}".`, `Beløp kan ha maks to desimaler, fikk «${text}».`);
    return undefined;
  }
  const [whole = "0", fraction = ""] = text.replace("-", "").split(".");
  const ore = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return text.startsWith("-") ? -ore : ore;
}

function sum(issues: IssueCollector, nodes: ParsedElement[], path: string): number {
  return nodes.reduce((total, n) => total + (readAmount(issues, n, path) ?? 0), 0);
}

function expectEqual(issues: IssueCollector, rule: string, path: string, actual: number | undefined, expected: number, label: string): void {
  if (actual === expected) return;
  issues.fatal(
    rule,
    path,
    `${label} is ${actual === undefined ? "missing" : actual / 100} but should be ${expected / 100}.`,
    `${label} er ${actual === undefined ? "manglende" : actual / 100}, men skal være ${expected / 100}.`,
  );
}

function documentAllowances(doc: ParsedElement, isCharge: boolean): ParsedElement[] {
  return findAll(doc, ["cac:AllowanceCharge"])
    .filter((ac) => textOf(findFirst(ac, ["cbc:ChargeIndicator"])) === String(isCharge))
    .flatMap((ac) => findAll(ac, ["cbc:Amount"]));
}

export function checkSums(issues: IssueCollector, doc: ParsedElement, info: RootInfo): void {
  const mt = `${info.root}/cac:LegalMonetaryTotal`;
  const total = (name: string) => readAmount(issues, findFirst(doc, ["cac:LegalMonetaryTotal", `cbc:${name}`]), `${mt}/cbc:${name}`);
  const lineName = info.isInvoice ? "cac:InvoiceLine" : "cac:CreditNoteLine";
  const lines = sum(issues, findAll(doc, [lineName, "cbc:LineExtensionAmount"]), `${info.root}/${lineName}`);
  const allowances = sum(issues, documentAllowances(doc, false), `${info.root}/cac:AllowanceCharge`);
  const charges = sum(issues, documentAllowances(doc, true), `${info.root}/cac:AllowanceCharge`);

  const lea = total("LineExtensionAmount");
  expectEqual(issues, "BR-CO-10", `${mt}/cbc:LineExtensionAmount`, lea, lines, "Sum of line net amounts");
  expectEqual(issues, "BR-CO-11", `${mt}/cbc:AllowanceTotalAmount`, total("AllowanceTotalAmount") ?? 0, allowances, "Sum of allowances");
  expectEqual(issues, "BR-CO-12", `${mt}/cbc:ChargeTotalAmount`, total("ChargeTotalAmount") ?? 0, charges, "Sum of charges");
  const taxExclusive = total("TaxExclusiveAmount");
  expectEqual(issues, "BR-CO-13", `${mt}/cbc:TaxExclusiveAmount`, taxExclusive, (lea ?? 0) - allowances + charges, "Total without VAT");

  const taxTotals = findAll(doc, ["cac:TaxTotal"]).filter((t) => findAll(t, ["cac:TaxSubtotal"]).length > 0);
  if (taxTotals.length !== 1) {
    issues.fatal("PEPPOL-EN16931-R053", `${info.root}/cac:TaxTotal`, "Exactly one TaxTotal with subtotals is required.", "Det må være nøyaktig én TaxTotal med delsummer.");
    return;
  }
  const taxTotal = taxTotals[0] as ParsedElement;
  const vat = readAmount(issues, findFirst(taxTotal, ["cbc:TaxAmount"]), `${info.root}/cac:TaxTotal/cbc:TaxAmount`);
  const subtotalVat = sum(issues, findAll(taxTotal, ["cac:TaxSubtotal", "cbc:TaxAmount"]), `${info.root}/cac:TaxTotal/cac:TaxSubtotal`);
  expectEqual(issues, "BR-CO-14", `${info.root}/cac:TaxTotal/cbc:TaxAmount`, vat, subtotalVat, "Total VAT");
  const taxInclusive = total("TaxInclusiveAmount");
  expectEqual(issues, "BR-CO-15", `${mt}/cbc:TaxInclusiveAmount`, taxInclusive, (taxExclusive ?? 0) + (vat ?? 0), "Total with VAT");
  const payable = (taxInclusive ?? 0) - (total("PrepaidAmount") ?? 0) + (total("PayableRoundingAmount") ?? 0);
  expectEqual(issues, "BR-CO-16", `${mt}/cbc:PayableAmount`, total("PayableAmount"), payable, "Amount due");
}

/** PEPPOL-EN16931-R051: every currencyID equals the document currency. */
export function checkCurrencies(issues: IssueCollector, doc: ParsedElement, info: RootInfo): void {
  const currency = textOf(findFirst(doc, ["cbc:DocumentCurrencyCode"]));
  // BT-111 (VAT total in accounting currency) may use cbc:TaxCurrencyCode instead.
  const taxCurrency = textOf(findFirst(doc, ["cbc:TaxCurrencyCode"]));
  const visit = (node: ParsedElement, path: string): void => {
    const here = `${path}/${node.name}`;
    const id = node.attrs.currencyID;
    if (id !== undefined && id !== currency && !(id === taxCurrency && here.endsWith("cac:TaxTotal/cbc:TaxAmount"))) {
      issues.fatal("PEPPOL-EN16931-R051", here, `currencyID "${id}" differs from the document currency.`, `currencyID «${id}» er ulik dokumentets valuta.`);
    }
    for (const child of node.children) visit(child, here);
  };
  for (const child of doc.children) visit(child, info.root);
}

/** BR-53, R005, R054, R055 and the Norwegian duty to state VAT in NOK. */
export function checkTaxCurrency(issues: IssueCollector, doc: ParsedElement, info: RootInfo): void {
  const path = `${info.root}/cac:TaxTotal`;
  const currency = textOf(findFirst(doc, ["cbc:DocumentCurrencyCode"]));
  const taxCurrency = textOf(findFirst(doc, ["cbc:TaxCurrencyCode"]));
  const [withSubtotals, plain] = [true, false].map((wanted) =>
    findAll(doc, ["cac:TaxTotal"]).filter((t) => findAll(t, ["cac:TaxSubtotal"]).length > 0 === wanted),
  ) as [ParsedElement[], ParsedElement[]];
  const amountOf = (node: ParsedElement | undefined) => Number(textOf(node && findFirst(node, ["cbc:TaxAmount"])) ?? 0);
  const vat = amountOf(withSubtotals[0]);

  if (taxCurrency !== undefined && taxCurrency === currency) {
    issues.fatal("PEPPOL-EN16931-R005", `${info.root}/cbc:TaxCurrencyCode`, "The VAT currency must differ from the document currency.", "MVA-valutaen må være en annen enn dokumentets valuta.");
  }
  if (plain.length !== (taxCurrency === undefined ? 0 : 1)) {
    issues.fatal("PEPPOL-EN16931-R054", path, "A TaxTotal without subtotals must be given once with TaxCurrencyCode, and not without it.", "En TaxTotal uten delsummer skal være med én gang sammen med TaxCurrencyCode, og ikke ellers.");
  } else if (taxCurrency !== undefined) {
    if (findFirst(plain[0] as ParsedElement, ["cbc:TaxAmount"])?.attrs.currencyID !== taxCurrency) {
      issues.fatal("BR-53", path, "The VAT total in the VAT currency is missing.", "Sum MVA i MVA-valutaen mangler.");
    }
    if (amountOf(plain[0]) * vat < 0) {
      issues.fatal("PEPPOL-EN16931-R055", path, "The two VAT totals must have the same sign.", "De to MVA-summene må ha samme fortegn.");
    }
  }
  if (currency !== "NOK" && taxCurrency !== "NOK" && vat !== 0 && hasNorwegianVatNumber(doc)) {
    issues.fatal(
      "NF-VAT-NOK",
      path,
      "VAT must also be stated in NOK (bokføringsforskriften § 5-1-1 no. 6).",
      "Merverdiavgift må også oppgis i norske kroner (bokføringsforskriften § 5-1-1 nr. 6).",
    );
  }
}

function hasNorwegianVatNumber(doc: ParsedElement): boolean {
  return findAll(doc, ["cac:AccountingSupplierParty", "cac:Party", "cac:PartyTaxScheme", "cbc:CompanyID"]).some((id) =>
    textOf(id)?.startsWith("NO"),
  );
}
