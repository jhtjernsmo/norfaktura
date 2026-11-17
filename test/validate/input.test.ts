import { describe, expect, test } from "bun:test";
import { type InvoiceInput, NorfakturaValidationError, buildCreditNote, buildInvoice, validate } from "../../src/index.js";
import { basicInvoice, creditNote, notVatRegisteredInvoice, zeroRatedInvoice } from "../fixtures/documents.js";

const ids = (input: InvoiceInput, kind?: "invoice" | "creditNote") =>
  validate(input, kind ? { kind } : {}).errors.map((e) => e.ruleId);
const withSeller = (patch: Partial<InvoiceInput["seller"]>): InvoiceInput => ({
  ...basicInvoice,
  seller: { ...basicInvoice.seller, ...patch },
});
const withLine = (patch: Record<string, unknown>): InvoiceInput => ({
  ...basicInvoice,
  lines: [{ ...basicInvoice.lines[0], ...patch } as InvoiceInput["lines"][number]],
  allowances: [],
  charges: [],
});

describe("validate(input): valid documents", () => {
  test("accepts all fixtures without errors or warnings", () => {
    for (const doc of [basicInvoice, zeroRatedInvoice]) {
      expect(validate(doc)).toEqual({ valid: true, errors: [], warnings: [] });
    }
    const enk = validate(notVatRegisteredInvoice);
    expect(enk.valid).toBe(true);
    // A sole proprietorship (ENK) is not in Foretaksregisteret, so Peppol's NO-R-002 warning is expected.
    expect(enk.warnings.map((w) => w.ruleId)).toEqual(["NO-R-002"]);
    expect(validate(creditNote, { kind: "creditNote" }).valid).toBe(true);
  });
});

describe("validate(input): document rules", () => {
  test("BR-02, BR-03, F001 and BR-05", () => {
    const result = validate({ ...basicInvoice, number: " ", issueDate: "17.11.2026", currency: "kr" });
    expect(result.valid).toBe(false);
    expect(result.errors.map((e) => [e.ruleId, e.path])).toEqual([
      ["BR-02", "number"],
      ["PEPPOL-EN16931-F001", "issueDate"],
      ["BR-05", "currency"],
    ]);
  });

  test("errors carry English and Norwegian messages", () => {
    const [error] = validate({ ...basicInvoice, number: "" }).errors;
    expect(error).toMatchObject({ ruleId: "BR-02", severity: "fatal", path: "number" });
    expect(error?.message).toMatch(/invoice number/i);
    expect(error?.messageNo).toMatch(/fakturanummer/i);
  });

  test("rejects impossible dates such as 2026-02-30", () => {
    expect(ids({ ...basicInvoice, dueDate: "2026-02-30" })).toEqual(["PEPPOL-EN16931-F001"]);
  });

  test("PEPPOL-EN16931-R003: buyer reference or order reference", () => {
    const { buyerReference: _a, orderReference: _b, ...rest } = basicInvoice;
    expect(ids(rest)).toEqual(["PEPPOL-EN16931-R003"]);
  });

  test("BR-16: at least one line", () => {
    expect(ids({ ...basicInvoice, lines: [], allowances: [], charges: [] })).toContain("BR-16");
  });

  test("BR-CO-25: due date or payment terms when an amount is due", () => {
    const { dueDate: _d, ...rest } = basicInvoice;
    expect(ids({ ...rest, payment: { kid: "100100015", accountNumber: "12345678903" } })).toEqual(["BR-CO-25"]);
    expect(ids({ ...rest, payment: { accountNumber: "12345678903", terms: "14 dager" } })).toEqual([]);
  });

  test("NF-PAYMENT-MEANS: a credit note due date needs payment details", () => {
    const { payment: _p, ...rest } = creditNote;
    expect(validate({ ...rest, dueDate: "2026-12-01" }, { kind: "creditNote" }).errors.map((e) => e.ruleId)).toEqual([
      "NF-PAYMENT-MEANS",
    ]);
  });

  test("NF-XML-CHAR: text with characters not allowed in XML", () => {
    const result = validate({ ...basicInvoice, note: "bad\u0007" });
    expect(result.errors).toMatchObject([{ ruleId: "NF-XML-CHAR", path: "note" }]);
  });
});

describe("validate(input): parties", () => {
  test("BR-06 and BR-08/BR-09 on the seller", () => {
    const result = ids(withSeller({ name: "", address: { countryCode: "Norway" } }));
    expect(result).toEqual(["BR-06", "BR-09"]);
  });

  test("BR-07, BR-10/BR-11 and PEPPOL-EN16931-R010 on the buyer", () => {
    const result = ids({ ...basicInvoice, buyer: { name: "", address: { countryCode: "x" } } });
    expect(result).toEqual(["BR-07", "BR-11", "PEPPOL-EN16931-R010"]);
  });

  test("BR-08 / BR-10: missing addresses", () => {
    const bad = { ...basicInvoice, seller: { ...basicInvoice.seller, address: undefined }, buyer: { ...basicInvoice.buyer, address: undefined } };
    expect(ids(bad as unknown as InvoiceInput)).toEqual(["BR-08", "BR-10"]);
  });

  test("NO-R-001: VAT-registered seller needs a valid org.nr", () => {
    const result = validate(withSeller({ orgNumber: "123456786" }));
    expect(result.errors.map((e) => [e.ruleId, e.path])).toEqual([["NO-R-001", "seller.orgNumber"]]);
  });

  test("NF-ORGNR: invalid org.nr on a seller without VAT or on the buyer", () => {
    expect(ids({ ...notVatRegisteredInvoice, seller: { ...notVatRegisteredInvoice.seller, orgNumber: "1" } })).toEqual(["NF-ORGNR"]);
    expect(ids({ ...basicInvoice, buyer: { ...basicInvoice.buyer, orgNumber: "987654321" } })).toEqual(["NF-ORGNR"]);
  });

  test("NO-R-002 is a warning, not an error", () => {
    const result = validate(withSeller({ foretaksregisteret: false }));
    expect(result.valid).toBe(true);
    expect(result.warnings.map((w) => [w.ruleId, w.severity])).toEqual([["NO-R-002", "warning"]]);
  });

  test("NO rules do not apply to a foreign seller with its own endpoint", () => {
    const foreign = withSeller({ foretaksregisteret: false, address: { city: "Stockholm", countryCode: "SE" } });
    expect(validate(foreign).warnings).toEqual([]);
  });

  test("PEPPOL-EN16931-R020: seller endpoint must be usable", () => {
    expect(ids(withSeller({ endpoint: { id: "", scheme: "0192" } }))).toEqual(["PEPPOL-EN16931-R020"]);
  });
});

describe("validate(input): payment", () => {
  test("NF-KID, NF-ACCOUNT and NF-IBAN", () => {
    const result = ids({ ...basicInvoice, payment: { kid: "123", accountNumber: "12345678904", iban: "NO9386011117948", terms: "x" } });
    expect(result).toEqual(["NF-KID", "NF-ACCOUNT", "NF-IBAN"]);
  });
});

describe("validate(input): lines and allowances", () => {
  test("BR-22, BR-23, BR-25, BR-26, BR-27", () => {
    expect(ids(withLine({ name: "", quantity: Number.NaN, unitCode: " ", unitPrice: -100 }))).toEqual([
      "BR-22",
      "BR-23",
      "BR-25",
      "BR-27",
    ]);
    expect(ids(withLine({ unitPrice: undefined }))).toEqual(["BR-26"]);
  });

  test("NF-AMOUNT: amounts must be whole øre", () => {
    expect(ids(withLine({ unitPrice: 10.5 }))).toEqual(["NF-AMOUNT"]);
    expect(ids({ ...basicInvoice, prepaidAmount: 0.5 })).toEqual(["NF-AMOUNT"]);
  });

  test("NF-QUANTITY: at most 6 decimals", () => {
    expect(ids(withLine({ quantity: 0.1234567 }))).toEqual(["NF-QUANTITY"]);
  });

  test("BR-41/BR-42 and BR-43/BR-44: reasons on line allowances and charges", () => {
    expect(ids(withLine({ allowances: [{ amount: 100 }], charges: [{ amount: 100 }] }))).toEqual(["BR-42", "BR-44"]);
  });

  test("BR-33 / BR-38: reasons on document allowances and charges", () => {
    const vat = { category: "S", rate: 25 } as const;
    expect(ids({ ...basicInvoice, allowances: [{ amount: 1, vat }], charges: [{ amount: 1, vat }] })).toEqual(["BR-33", "BR-38"]);
  });

  test("NF-NEGATIVE: allowance and charge amounts may not be negative", () => {
    expect(ids(withLine({ allowances: [{ amount: -1, reason: "x" }] }))).toEqual(["NF-NEGATIVE"]);
  });
});

describe("validate(input): VAT categories", () => {
  test("BR-S-05 / NF-VAT-RATE: S needs a Norwegian rate above 0", () => {
    expect(ids(withLine({ vat: { category: "S", rate: 0 } }))).toEqual(["BR-S-05"]);
    expect(ids(withLine({ vat: { category: "S", rate: 24 } }))).toEqual(["NF-VAT-RATE"]);
  });

  test("BR-S-02: S needs a VAT-registered seller", () => {
    expect(ids({ ...withLine({}), seller: { ...basicInvoice.seller, vatRegistered: false } })).toEqual(["BR-S-02"]);
  });

  test("BR-S-10 and BR-Z-10: no exemption reason for S and Z", () => {
    expect(ids(withLine({ vat: { category: "S", rate: 25, exemptionReason: "x" } }))).toEqual(["BR-S-10"]);
    expect(ids(withLine({ vat: { category: "Z", exemptionReason: "x" } }))).toEqual(["BR-Z-10"]);
  });

  test("BR-Z-05 / BR-E-05: Z and E must have rate 0", () => {
    expect(ids(withLine({ vat: { category: "Z", rate: 25 } }))).toEqual(["BR-Z-05"]);
    expect(ids(withLine({ vat: { category: "E", rate: 12, exemptionReason: "x" } }))).toEqual(["BR-E-05"]);
  });

  test("BR-E-10: E needs an exemption reason or code", () => {
    expect(ids(withLine({ vat: { category: "E" } }))).toEqual(["BR-E-10"]);
    expect(ids(withLine({ vat: { category: "E", exemptionReasonCode: "VATEX-EU-132" } }))).toEqual([]);
  });

  test("BR-Z-02 / BR-E-02: Z and E need a VAT-registered seller", () => {
    const seller = { ...basicInvoice.seller, vatRegistered: false };
    expect(ids({ ...withLine({ vat: { category: "Z" } }), seller })).toEqual(["BR-Z-02"]);
    expect(ids({ ...withLine({ vat: { category: "E", exemptionReason: "x" } }), seller })).toEqual(["BR-E-02"]);
  });

  test("BR-AE-02, BR-AE-05, BR-AE-10: reverse charge", () => {
    const { vatNumber: _v, ...buyer } = basicInvoice.buyer;
    expect(ids({ ...withLine({ vat: { category: "AE", rate: 25 } }), buyer })).toEqual(["BR-AE-02", "BR-AE-05", "BR-AE-10"]);
  });

  test("BR-O-02, BR-O-05, BR-O-10, BR-O-11: outside scope of VAT", () => {
    const vat = { category: "O", rate: 0 };
    expect(ids(withLine({ vat }))).toEqual(["BR-O-02", "BR-O-05", "BR-O-10"]);
    const mixed: InvoiceInput = {
      ...notVatRegisteredInvoice,
      lines: [...notVatRegisteredInvoice.lines, { name: "x", quantity: 1, unitPrice: 1, vat: { category: "Z" } }],
    };
    expect(ids(mixed)).toContain("BR-O-11");
  });

  test("BR-CL-18: unknown VAT category", () => {
    expect(ids(withLine({ vat: { category: "K" } }))).toEqual(["BR-CL-18"]);
  });

  test("BR-32 / BR-37: document allowances and charges need a VAT category", () => {
    const missing = { amount: 1, reason: "x" } as never;
    expect(ids({ ...basicInvoice, allowances: [missing], charges: [missing] })).toEqual(["BR-32", "BR-37"]);
  });
});

describe("builders validate first", () => {
  test("buildInvoice throws NorfakturaValidationError with the result", () => {
    try {
      buildInvoice({ ...basicInvoice, number: "" });
      throw new Error("expected an error");
    } catch (error) {
      expect(error).toBeInstanceOf(NorfakturaValidationError);
      const e = error as NorfakturaValidationError;
      expect(e.result.errors[0]?.ruleId).toBe("BR-02");
      expect(e.message).toContain("BR-02");
    }
  });

  test("buildCreditNote validates as a credit note", () => {
    expect(() => buildCreditNote({ ...creditNote, lines: [] })).toThrow(/BR-16/);
  });

  test("skipValidation builds anyway", () => {
    expect(buildInvoice({ ...basicInvoice, buyerReference: "", orderReference: "" }, { skipValidation: true })).toContain("<Invoice");
  });
});
