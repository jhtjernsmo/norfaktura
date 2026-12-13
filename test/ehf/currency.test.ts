import { describe, expect, test } from "bun:test";
import { buildCreditNote, buildInvoice, calculateTotals, type InvoiceInput, validate, validateXml } from "../../src/index.js";
import { parseXml } from "../../src/xml/parse.js";
import { findAll, findFirst, textOf } from "../../src/xml/query.js";
import { basicInvoice, creditNote, zeroRatedInvoice } from "../fixtures/documents.js";

const eur: InvoiceInput = { ...basicInvoice, currency: "EUR", exchangeRate: 11.7325 };
const errors = (input: InvoiceInput) => validate(input).errors.map((e) => [e.ruleId, e.path]);
const xmlErrors = (xml: string) => validateXml(xml).errors.map((e) => e.ruleId);

describe("VAT in NOK", () => {
  test("writes the VAT total in NOK next to the one in the document currency", () => {
    const doc = parseXml(buildInvoice(eur));
    const totals = findAll(doc, ["cac:TaxTotal"]).map((t) => findFirst(t, ["cbc:TaxAmount"]));

    expect(textOf(findFirst(doc, ["cbc:TaxCurrencyCode"]))).toBe("NOK");
    // 1386.45 EUR × 11.7325 = 16266.524625 NOK
    expect(totals.map((t) => [t?.attrs.currencyID, textOf(t)])).toEqual([["EUR", "1386.45"], ["NOK", "16266.52"]]);
    const order = doc.children.map((c) => c.name);
    expect(order.indexOf("cbc:TaxCurrencyCode")).toBe(order.indexOf("cbc:DocumentCurrencyCode") + 1);
  });

  test("calculateTotals gives the NOK amount, rounded half away from zero", () => {
    const line = { quantity: 1, unitPrice: 200, vat: { category: "S", rate: 25 } } as const;
    expect(calculateTotals({ lines: [line], exchangeRate: 11.73 }).taxTotalNok).toBe(587); // 586.5
    expect(calculateTotals({ lines: [{ ...line, quantity: -1 }], exchangeRate: 11.73 }).taxTotalNok).toBe(-587);
    expect(calculateTotals({ lines: [line] })).not.toHaveProperty("taxTotalNok");
  });

  test("requires the exchange rate when a foreign-currency document has VAT", () => {
    const { exchangeRate: _, ...withoutRate } = eur;
    expect(errors(withoutRate)).toEqual([["NF-VAT-NOK", "exchangeRate"]]);
    expect(() => buildInvoice(withoutRate)).toThrow("NF-VAT-NOK");
    expect(() => buildCreditNote({ ...creditNote, currency: "EUR" })).toThrow("NF-VAT-NOK");
  });

  test("does not ask for a rate when there is no VAT, or when the document is in NOK", () => {
    expect(errors(zeroRatedInvoice)).toEqual([]);
    expect(buildInvoice(basicInvoice)).not.toContain("TaxCurrencyCode");
  });

  test("rejects a rate on a NOK document and rates that cannot be used", () => {
    expect(errors({ ...basicInvoice, exchangeRate: 1 })).toEqual([["PEPPOL-EN16931-R005", "exchangeRate"]]);
    for (const exchangeRate of [0, -1, Number.NaN, Infinity, 1.1234567, "11.7" as unknown as number]) {
      expect(errors({ ...eur, exchangeRate })).toEqual([["NF-EXCHANGE-RATE", "exchangeRate"]]);
    }
  });
});

describe("validateXml: VAT currency", () => {
  const xml = buildInvoice(eur);
  const nokTotal = /\s*<cac:TaxTotal>\s*<cbc:TaxAmount currencyID="NOK">[^<]*<\/cbc:TaxAmount>\s*<\/cac:TaxTotal>/;
  const code = /\s*<cbc:TaxCurrencyCode>NOK<\/cbc:TaxCurrencyCode>/;

  test("accepts generated documents", () => {
    expect(xmlErrors(xml)).toEqual([]);
    expect(xmlErrors(buildCreditNote({ ...creditNote, currency: "EUR", exchangeRate: 11.7325 }))).toEqual([]);
    expect(xmlErrors(buildInvoice(zeroRatedInvoice))).toEqual([]);
  });

  test("finds missing and inconsistent NOK totals", () => {
    expect(xmlErrors(xml.replace(nokTotal, "").replace(code, ""))).toEqual(["NF-VAT-NOK"]);
    expect(xmlErrors(xml.replace(nokTotal, ""))).toEqual(["PEPPOL-EN16931-R054"]);
    expect(xmlErrors(xml.replace('currencyID="NOK">16266.52', 'currencyID="EUR">16266.52'))).toEqual(["BR-53"]);
    expect(xmlErrors(xml.replace(">16266.52", ">-16266.52"))).toEqual(["PEPPOL-EN16931-R055"]);
    const sameCurrency = buildInvoice(basicInvoice).replace("</cbc:DocumentCurrencyCode>", "</cbc:DocumentCurrencyCode><cbc:TaxCurrencyCode>NOK</cbc:TaxCurrencyCode>");
    expect(xmlErrors(sameCurrency)).toContain("PEPPOL-EN16931-R005");
  });
});
