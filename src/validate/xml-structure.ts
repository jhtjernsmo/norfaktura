/** Structural checks on generated UBL XML: identifiers, required elements, dates, parties. */
import { CUSTOMIZATION_ID, NS } from "../ehf/constants.js";
import type { ParsedElement } from "../xml/parse.js";
import { findAll, findFirst, textOf } from "../xml/query.js";
import * as orgNumber from "../validators/org-number.js";
import { isBlank, isIsoDate } from "./checks.js";
import type { IssueCollector } from "./types.js";

const SUPPLIER = ["cac:AccountingSupplierParty", "cac:Party"];
const CUSTOMER = ["cac:AccountingCustomerParty", "cac:Party"];

export interface RootInfo {
  readonly isInvoice: boolean;
  readonly root: string;
}

export function checkRoot(issues: IssueCollector, doc: ParsedElement): RootInfo | undefined {
  const expected = doc.name === "Invoice" ? NS.invoice : doc.name === "CreditNote" ? NS.creditNote : undefined;
  if (!expected || doc.attrs.xmlns !== expected) {
    issues.fatal(
      "NF-XML-ROOT",
      `/${doc.name}`,
      "The root element must be a UBL 2.1 Invoice or CreditNote in the default namespace.",
      "Rotelementet må være UBL 2.1 Invoice eller CreditNote i standard navnerom.",
    );
    return undefined;
  }
  return { isInvoice: doc.name === "Invoice", root: `/${doc.name}` };
}

function requireText(issues: IssueCollector, doc: ParsedElement, info: RootInfo, path: string[], rule: readonly [string, string, string]): void {
  if (isBlank(textOf(findFirst(doc, path)))) issues.fatal(rule[0], `${info.root}/${path.join("/")}`, rule[1], rule[2]);
}

export function checkHeader(issues: IssueCollector, doc: ParsedElement, info: RootInfo): void {
  const customization = textOf(findFirst(doc, ["cbc:CustomizationID"])) ?? "";
  if (!customization.startsWith(CUSTOMIZATION_ID)) {
    issues.fatal("PEPPOL-EN16931-R004", `${info.root}/cbc:CustomizationID`, "The specification identifier must be Peppol BIS Billing 3.0.", "Spesifikasjons-ID må være Peppol BIS Billing 3.0.");
  }
  requireText(issues, doc, info, ["cbc:ProfileID"], ["PEPPOL-EN16931-R001", "The business process (ProfileID) is missing.", "Forretningsprosess (ProfileID) mangler."]);
  requireText(issues, doc, info, ["cbc:ID"], ["BR-02", "The invoice number is missing.", "Fakturanummer mangler."]);
  requireText(issues, doc, info, ["cbc:IssueDate"], ["BR-03", "The issue date is missing.", "Fakturadato mangler."]);
  const typeCode = info.isInvoice ? "cbc:InvoiceTypeCode" : "cbc:CreditNoteTypeCode";
  requireText(issues, doc, info, [typeCode], ["BR-04", "The document type code is missing.", "Dokumenttypekode mangler."]);
  requireText(issues, doc, info, ["cbc:DocumentCurrencyCode"], ["BR-05", "The currency code is missing.", "Valutakode mangler."]);
  const lineName = info.isInvoice ? "cac:InvoiceLine" : "cac:CreditNoteLine";
  if (findAll(doc, [lineName]).length === 0) {
    issues.fatal("BR-16", `${info.root}/${lineName}`, "The document must have at least one line.", "Dokumentet må ha minst én linje.");
  }
}

export function checkParties(issues: IssueCollector, doc: ParsedElement, info: RootInfo): void {
  requireText(issues, doc, info, [...SUPPLIER, "cbc:EndpointID"], ["PEPPOL-EN16931-R020", "The seller electronic address is missing.", "Selgers elektroniske adresse mangler."]);
  requireText(issues, doc, info, [...CUSTOMER, "cbc:EndpointID"], ["PEPPOL-EN16931-R010", "The buyer electronic address is missing.", "Kjøpers elektroniske adresse mangler."]);
  requireText(issues, doc, info, [...SUPPLIER, "cac:PartyLegalEntity", "cbc:RegistrationName"], ["BR-06", "The seller name is missing.", "Selgers navn mangler."]);
  requireText(issues, doc, info, [...CUSTOMER, "cac:PartyLegalEntity", "cbc:RegistrationName"], ["BR-07", "The buyer name is missing.", "Kjøpers navn mangler."]);
  const country = textOf(findFirst(doc, [...SUPPLIER, "cac:PostalAddress", "cac:Country", "cbc:IdentificationCode"]));
  if (country === "NO") checkNorwegianSeller(issues, doc, info);
}

function schemeCompanyId(doc: ParsedElement, scheme: string): string | undefined {
  const schemes = findAll(doc, [...SUPPLIER, "cac:PartyTaxScheme"]);
  const match = schemes.find((s) => textOf(findFirst(s, ["cac:TaxScheme", "cbc:ID"])) === scheme);
  return match ? textOf(findFirst(match, ["cbc:CompanyID"])) : undefined;
}

function checkNorwegianSeller(issues: IssueCollector, doc: ParsedElement, info: RootInfo): void {
  const vat = schemeCompanyId(doc, "VAT");
  const path = `${info.root}/cac:AccountingSupplierParty/cac:Party/cac:PartyTaxScheme`;
  if (vat?.startsWith("NO")) {
    const match = /^NO(\d{9})MVA$/.exec(vat);
    if (!match?.[1] || !orgNumber.isValid(match[1])) {
      issues.fatal(
        "NO-R-001",
        path,
        "A Norwegian VAT number must be NO + a valid organisation number + MVA.",
        "Et norsk MVA-nummer må være NO + gyldig organisasjonsnummer + MVA.",
      );
    }
  }
  if (schemeCompanyId(doc, "TAX") !== "Foretaksregisteret") {
    issues.warning(
      "NO-R-002",
      path,
      'Most Norwegian sellers (AS, ASA, NUF) must show "Foretaksregisteret" on the invoice.',
      "De fleste norske selgere (AS, ASA, NUF) må vise «Foretaksregisteret» på fakturaen.",
    );
  }
}

/** PEPPOL-EN16931-R008 (no empty elements) and F001 (dates) for every element. */
export function checkElements(issues: IssueCollector, node: ParsedElement, path: string): void {
  const here = `${path}/${node.name}`;
  if (node.children.length === 0 && node.text.trim().length === 0) {
    issues.fatal("PEPPOL-EN16931-R008", here, "The document must not contain empty elements.", "Dokumentet kan ikke inneholde tomme elementer.");
  }
  if (node.children.length === 0 && node.name.endsWith("Date") && !isIsoDate(node.text.trim())) {
    issues.fatal("PEPPOL-EN16931-F001", here, "A date must be written YYYY-MM-DD.", "En dato må skrives ÅÅÅÅ-MM-DD.");
  }
  for (const child of node.children) checkElements(issues, child, here);
}
