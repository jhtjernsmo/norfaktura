import { describe, expect, test } from "bun:test";
import { buildCreditNote, buildInvoice, validate, validateXml } from "../../src/index.js";
import { basicInvoice, creditNote, notVatRegisteredInvoice, zeroRatedInvoice } from "../fixtures/documents.js";

const invoiceXml = buildInvoice(basicInvoice);
const ids = (xml: string) => validateXml(xml).errors.map((e) => e.ruleId);

describe("validateXml on generated documents", () => {
  test("generated fixtures pass", () => {
    expect(validate(invoiceXml)).toEqual({ valid: true, errors: [], warnings: [] });
    expect(validateXml(buildInvoice(zeroRatedInvoice)).valid).toBe(true);
    expect(validateXml(buildCreditNote(creditNote)).valid).toBe(true);
    expect(validateXml(buildInvoice(notVatRegisteredInvoice)).warnings.map((w) => w.ruleId)).toEqual(["NO-R-002"]);
  });
});

describe("validateXml finds problems", () => {
  test("malformed XML", () => {
    expect(validateXml("<Invoice>")).toMatchObject({ valid: false, errors: [{ ruleId: "NF-XML-WELLFORMED" }] });
  });

  test("wrong root element or namespace", () => {
    expect(ids("<Order/>")).toEqual(["NF-XML-ROOT"]);
    expect(ids('<Invoice xmlns="urn:wrong"/>')).toEqual(["NF-XML-ROOT"]);
  });

  test("wrong CustomizationID and missing ProfileID", () => {
    const xml = invoiceXml
      .replace("poacc:billing:3.0</cbc:CustomizationID>", "poacc:billing:2.0</cbc:CustomizationID>")
      .replace(/<cbc:ProfileID>.*<\/cbc:ProfileID>/, "");
    expect(ids(xml)).toEqual(["PEPPOL-EN16931-R004", "PEPPOL-EN16931-R001"]);
  });

  test("missing header elements and lines", () => {
    const xml = invoiceXml
      .replace("<cbc:ID>2026-1001</cbc:ID>", "")
      .replace(/<cbc:IssueDate>[^<]*<\/cbc:IssueDate>/, "")
      .replace(/<cbc:InvoiceTypeCode>[^<]*<\/cbc:InvoiceTypeCode>/, "")
      .replace(/<cbc:DocumentCurrencyCode>[^<]*<\/cbc:DocumentCurrencyCode>/, "")
      .replace(/<cac:InvoiceLine>[\s\S]*<\/cac:InvoiceLine>/, "");
    const result = ids(xml);
    for (const rule of ["BR-02", "BR-03", "BR-04", "BR-05", "BR-16", "BR-CO-10"]) expect(result).toContain(rule);
  });

  test("empty elements and bad dates", () => {
    const xml = invoiceXml.replace("<cbc:Note>Takk for handelen!</cbc:Note>", "<cbc:Note> </cbc:Note>").replace("2026-12-01", "01.12.2026");
    expect(ids(xml)).toEqual(["PEPPOL-EN16931-F001", "PEPPOL-EN16931-R008"]);
  });

  test("missing endpoints and names", () => {
    const xml = invoiceXml
      .replace(/<cbc:EndpointID[^>]*>[^<]*<\/cbc:EndpointID>/g, "")
      .replace(/<cbc:RegistrationName>[^<]*<\/cbc:RegistrationName>/g, "");
    expect(ids(xml)).toEqual(["PEPPOL-EN16931-R020", "PEPPOL-EN16931-R010", "BR-06", "BR-07"]);
  });

  test("NO-R-001 on a malformed Norwegian VAT number and NO-R-002 without Foretaksregisteret", () => {
    const xml = invoiceXml.replace("NO123456785MVA", "NO123456786MVA").replace("<cbc:CompanyID>Foretaksregisteret</cbc:CompanyID>", "<cbc:CompanyID>Annet</cbc:CompanyID>");
    const result = validateXml(xml);
    expect(result.errors.map((e) => e.ruleId)).toEqual(["NO-R-001"]);
    expect(result.warnings.map((e) => e.ruleId)).toEqual(["NO-R-002"]);
  });

  test("broken sums are reported with BR-CO rule IDs", () => {
    const xml = invoiceXml
      .replace('<cbc:LineExtensionAmount currencyID="NOK">7298.00</cbc:LineExtensionAmount>', '<cbc:LineExtensionAmount currencyID="NOK">7298.01</cbc:LineExtensionAmount>')
      .replace('<cbc:PayableAmount currencyID="NOK">8633.45</cbc:PayableAmount>', '<cbc:PayableAmount currencyID="NOK">8633.40</cbc:PayableAmount>');
    expect(ids(xml)).toEqual(["BR-CO-10", "BR-CO-13", "BR-CO-16"]);
    const vatBroken = invoiceXml.replace('<cbc:TaxAmount currencyID="NOK">1386.45</cbc:TaxAmount>', '<cbc:TaxAmount currencyID="NOK">1386.46</cbc:TaxAmount>');
    expect(ids(vatBroken)).toEqual(["BR-CO-14", "BR-CO-15"]);
  });

  test("allowance and charge totals (BR-CO-11, BR-CO-12)", () => {
    const xml = invoiceXml.replace(">100.00</cbc:AllowanceTotalAmount>", ">0.00</cbc:AllowanceTotalAmount>").replace(">49.00</cbc:ChargeTotalAmount>", ">1.00</cbc:ChargeTotalAmount>");
    expect(ids(xml)).toEqual(["BR-CO-11", "BR-CO-12"]);
  });

  test("more than two decimals (BR-DEC) and missing tax total (R053)", () => {
    expect(ids(invoiceXml.replace(">7298.00</cbc:LineExtensionAmount>", ">7298.001</cbc:LineExtensionAmount>"))).toContain("BR-DEC");
    expect(ids(invoiceXml.replace(/<cac:TaxTotal>[\s\S]*<\/cac:TaxTotal>/, ""))).toContain("PEPPOL-EN16931-R053");
  });

  test("mixed currencies (R051)", () => {
    expect(ids(invoiceXml.replace('currencyID="NOK">1386.45', 'currencyID="SEK">1386.45'))).toEqual(["PEPPOL-EN16931-R051"]);
  });
});
