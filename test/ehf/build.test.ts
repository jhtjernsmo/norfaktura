import { describe, expect, test } from "bun:test";
import { buildCreditNote, buildInvoice } from "../../src/index.js";
import { parseXml, type ParsedElement } from "../../src/xml/parse.js";
import { findAll, findFirst, textOf } from "../../src/xml/query.js";
import { basicInvoice, creditNote, notVatRegisteredInvoice, zeroRatedInvoice } from "../fixtures/documents.js";

const text = (root: ParsedElement, path: string) => textOf(findFirst(root, path.split("/")));
const texts = (root: ParsedElement, path: string) => findAll(root, path.split("/")).map((n) => textOf(n));

describe("buildInvoice", () => {
  const xml = buildInvoice(basicInvoice);
  const doc = parseXml(xml);

  test("writes the UBL Invoice root with BIS 3.0 identifiers", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(doc.name).toBe("Invoice");
    expect(doc.attrs.xmlns).toBe("urn:oasis:names:specification:ubl:schema:xsd:Invoice-2");
    expect(text(doc, "cbc:CustomizationID")).toBe("urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0");
    expect(text(doc, "cbc:ProfileID")).toBe("urn:fdc:peppol.eu:2017:poacc:billing:01:1.0");
    expect(text(doc, "cbc:InvoiceTypeCode")).toBe("380");
    expect(text(doc, "cbc:DueDate")).toBe("2026-12-01");
    expect(text(doc, "cbc:DocumentCurrencyCode")).toBe("NOK");
    expect(text(doc, "cbc:BuyerReference")).toBe("Kari Nordmann");
    expect(text(doc, "cac:OrderReference/cbc:ID")).toBe("PO-778");
  });

  test("keeps the UBL element order", () => {
    const order = doc.children.map((c) => c.name);
    const expected = [
      "cbc:CustomizationID", "cbc:ProfileID", "cbc:ID", "cbc:IssueDate", "cbc:DueDate", "cbc:InvoiceTypeCode",
      "cbc:Note", "cbc:DocumentCurrencyCode", "cbc:BuyerReference", "cac:OrderReference",
      "cac:AccountingSupplierParty", "cac:AccountingCustomerParty", "cac:Delivery", "cac:PaymentMeans",
      "cac:PaymentTerms", "cac:AllowanceCharge", "cac:AllowanceCharge", "cac:TaxTotal", "cac:LegalMonetaryTotal",
      "cac:InvoiceLine", "cac:InvoiceLine", "cac:InvoiceLine", "cac:InvoiceLine",
    ];
    expect(order).toEqual(expected);
  });

  test("adds the Norwegian seller defaults", () => {
    const party = "cac:AccountingSupplierParty/cac:Party";
    const endpoint = findFirst(doc, `${party}/cbc:EndpointID`.split("/"));
    expect(endpoint?.attrs.schemeID).toBe("0192");
    expect(textOf(endpoint)).toBe("123456785");
    expect(texts(doc, `${party}/cac:PartyTaxScheme/cbc:CompanyID`)).toEqual(["NO123456785MVA", "Foretaksregisteret"]);
    expect(texts(doc, `${party}/cac:PartyTaxScheme/cac:TaxScheme/cbc:ID`)).toEqual(["VAT", "TAX"]);
    expect(text(doc, `${party}/cac:PartyLegalEntity/cbc:RegistrationName`)).toBe("Fjordlys Hundepensjonat AS");
    expect(text(doc, `${party}/cac:PartyLegalEntity/cbc:CompanyID`)).toBe("123456785");
    expect(text(doc, `${party}/cac:Contact/cbc:ElectronicMail`)).toBe("faktura@example.no");
  });

  test("escapes special characters in names", () => {
    expect(xml).toContain("Bakeriet Blåbær &amp; Brød AS");
    expect(xml).toContain("Hundemat &lt;premium&gt;");
    expect(text(doc, "cac:AccountingCustomerParty/cac:Party/cac:PartyName/cbc:Name")).toBe("Bakeriet Blåbær & Brød AS");
  });

  test("writes KID and account number as payment means 30", () => {
    expect(text(doc, "cac:PaymentMeans/cbc:PaymentMeansCode")).toBe("30");
    expect(text(doc, "cac:PaymentMeans/cbc:PaymentID")).toBe("100100015");
    expect(text(doc, "cac:PaymentMeans/cac:PayeeFinancialAccount/cbc:ID")).toBe("12345678903");
    expect(text(doc, "cac:PaymentTerms/cbc:Note")).toBe("14 dager netto");
  });

  test("writes totals that match the EN 16931 sums", () => {
    const mt = "cac:LegalMonetaryTotal";
    // lines: 450000 + (159800 - 5000) + 35000 + 90000 = 729800
    expect(text(doc, `${mt}/cbc:LineExtensionAmount`)).toBe("7298.00");
    expect(text(doc, `${mt}/cbc:AllowanceTotalAmount`)).toBe("100.00");
    expect(text(doc, `${mt}/cbc:ChargeTotalAmount`)).toBe("49.00");
    expect(text(doc, `${mt}/cbc:TaxExclusiveAmount`)).toBe("7247.00");
    // VAT: S25 (450000-10000+4900)=444900 -> 111225; S15 154800 -> 23220; S12 35000 -> 4200; E 0
    expect(text(doc, "cac:TaxTotal/cbc:TaxAmount")).toBe("1386.45");
    expect(text(doc, `${mt}/cbc:TaxInclusiveAmount`)).toBe("8633.45");
    expect(text(doc, `${mt}/cbc:PayableAmount`)).toBe("8633.45");
    expect(findFirst(doc, ["cac:TaxTotal", "cbc:TaxAmount"])?.attrs.currencyID).toBe("NOK");
    expect(texts(doc, "cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory/cbc:ID")).toEqual(["S", "S", "S", "E"]);
    expect(texts(doc, "cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory/cbc:TaxExemptionReason")).toEqual([
      "Undervisning er unntatt etter mval. § 3-5",
    ]);
  });

  test("writes document allowances and charges with tax category", () => {
    const acs = findAll(doc, ["cac:AllowanceCharge"]);
    expect(acs.map((a) => text(a, "cbc:ChargeIndicator"))).toEqual(["false", "true"]);
    expect(text(acs[1] as ParsedElement, "cbc:AllowanceChargeReasonCode")).toBe("ABL");
    expect(text(acs[0] as ParsedElement, "cac:TaxCategory/cbc:Percent")).toBe("25");
  });

  test("writes lines with quantity, unit, price, VAT and line allowances", () => {
    const lines = findAll(doc, ["cac:InvoiceLine"]);
    const second = lines[1] as ParsedElement;
    expect(text(second, "cbc:ID")).toBe("2");
    expect(text(second, "cbc:LineExtensionAmount")).toBe("1548.00");
    expect(findFirst(second, ["cbc:InvoicedQuantity"])?.attrs.unitCode).toBe("C62");
    expect(text(second, "cac:AllowanceCharge/cbc:Amount")).toBe("50.00");
    expect(text(second, "cac:Item/cbc:Description")).toBe("Tørrfôr 12 kg");
    expect(text(second, "cac:Item/cac:ClassifiedTaxCategory/cbc:Percent")).toBe("15");
    expect(text(second, "cac:Price/cbc:PriceAmount")).toBe("799.00");
    const fourth = lines[3] as ParsedElement;
    expect(text(fourth, "cbc:InvoicedQuantity")).toBe("1.5");
    expect(text(fourth, "cac:Item/cac:ClassifiedTaxCategory/cbc:Percent")).toBe("0");
  });

  test("writes line charges after line allowances", () => {
    const withCharge = {
      ...basicInvoice,
      lines: [{ ...basicInvoice.lines[0]!, charges: [{ amount: 2500, reason: "Ekstra tur" }] }],
    };
    const line = findFirst(parseXml(buildInvoice(withCharge)), ["cac:InvoiceLine"]) as ParsedElement;
    expect(text(line, "cac:AllowanceCharge/cbc:ChargeIndicator")).toBe("true");
    expect(text(line, "cac:AllowanceCharge/cbc:Amount")).toBe("25.00");
    expect(text(line, "cac:AllowanceCharge/cbc:AllowanceChargeReason")).toBe("Ekstra tur");
  });

  test("writes delivery date and address", () => {
    expect(text(doc, "cac:Delivery/cbc:ActualDeliveryDate")).toBe("2026-11-15");
    expect(text(doc, "cac:Delivery/cac:DeliveryLocation/cac:Address/cbc:CityName")).toBe("Bergen");
  });

  test("uses IBAN with payment means 58, a custom buyer endpoint and the document currency", () => {
    const eur = parseXml(buildInvoice(zeroRatedInvoice));
    expect(text(eur, "cac:PaymentMeans/cbc:PaymentMeansCode")).toBe("58");
    expect(text(eur, "cac:PaymentMeans/cac:PayeeFinancialAccount/cbc:ID")).toBe("NO9386011117947");
    expect(text(eur, "cac:PaymentMeans/cac:PayeeFinancialAccount/cac:FinancialInstitutionBranch/cbc:ID")).toBe("DNBANOKK");
    expect(findFirst(eur, "cac:AccountingCustomerParty/cac:Party/cbc:EndpointID".split("/"))?.attrs.schemeID).toBe("9930");
    expect(findFirst(eur, ["cac:LegalMonetaryTotal", "cbc:PayableAmount"])?.attrs.currencyID).toBe("EUR");
  });

  test("omits VAT number and rate for a seller outside the VAT system", () => {
    const o = parseXml(buildInvoice(notVatRegisteredInvoice));
    const party = "cac:AccountingSupplierParty/cac:Party";
    expect(findAll(o, `${party}/cac:PartyTaxScheme`.split("/"))).toHaveLength(0);
    expect(text(o, "cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory/cbc:ID")).toBe("O");
    expect(findFirst(o, "cac:TaxTotal/cac:TaxSubtotal/cac:TaxCategory/cbc:Percent".split("/"))).toBeUndefined();
    expect(findFirst(o, "cac:InvoiceLine/cac:Item/cac:ClassifiedTaxCategory/cbc:Percent".split("/"))).toBeUndefined();
  });
});

describe("buildCreditNote", () => {
  const doc = parseXml(buildCreditNote(creditNote));

  test("writes a UBL CreditNote with type 381 and a billing reference", () => {
    expect(doc.name).toBe("CreditNote");
    expect(doc.attrs.xmlns).toBe("urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2");
    expect(text(doc, "cbc:CreditNoteTypeCode")).toBe("381");
    expect(text(doc, "cac:BillingReference/cac:InvoiceDocumentReference/cbc:ID")).toBe("2026-1001");
    expect(text(doc, "cac:BillingReference/cac:InvoiceDocumentReference/cbc:IssueDate")).toBe("2026-11-17");
    expect(findFirst(doc, ["cbc:DueDate"])).toBeUndefined();
  });

  test("uses CreditNoteLine and CreditedQuantity", () => {
    expect(text(doc, "cac:CreditNoteLine/cbc:CreditedQuantity")).toBe("2");
    expect(findAll(doc, ["cac:InvoiceLine"])).toHaveLength(0);
    expect(text(doc, "cac:LegalMonetaryTotal/cbc:PayableAmount")).toBe("1125.00");
  });

  test("puts a credit note due date in PaymentMeans", () => {
    const withDue = parseXml(buildCreditNote({ ...creditNote, dueDate: "2026-12-01" }));
    expect(text(withDue, "cac:PaymentMeans/cbc:PaymentDueDate")).toBe("2026-12-01");
  });
});

describe("periods, prepaid and rounding", () => {
  test("writes invoice and line periods, prepaid and rounding amounts", () => {
    const input = {
      ...basicInvoice,
      period: { start: "2026-11-01", end: "2026-11-30" },
      prepaidAmount: 100000,
      roundingAmount: -45,
      lines: [{ ...basicInvoice.lines[0], period: { start: "2026-11-01", end: "2026-11-10" }, orderLineReference: "3" }],
    } as typeof basicInvoice;
    const doc = parseXml(buildInvoice(input));
    expect(text(doc, "cac:InvoicePeriod/cbc:StartDate")).toBe("2026-11-01");
    expect(text(doc, "cac:InvoiceLine/cac:InvoicePeriod/cbc:EndDate")).toBe("2026-11-10");
    expect(text(doc, "cac:InvoiceLine/cac:OrderLineReference/cbc:LineID")).toBe("3");
    expect(text(doc, "cac:LegalMonetaryTotal/cbc:PrepaidAmount")).toBe("1000.00");
    expect(text(doc, "cac:LegalMonetaryTotal/cbc:PayableRoundingAmount")).toBe("-0.45");
  });
});
