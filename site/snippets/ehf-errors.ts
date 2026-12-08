import { buildInvoice, NorfakturaValidationError } from "norfaktura";

try {
  buildInvoice({
    number: "2026-1004",
    issueDate: "2026-11-17",
    dueDate: "2026-12-01",
    // No buyerReference or orderReference.
    seller: {
      name: "Fjordlys AS",
      orgNumber: "123456785",
      vatRegistered: true,
      address: { city: "Oslo" },
    },
    buyer: {
      name: "Kunde AS",
      orgNumber: "974760674", // wrong check digit
      address: { city: "Oslo" },
    },
    payment: { kid: "10015" }, // wrong check digit
    lines: [{
      name: "Consulting",
      quantity: 1,
      unitPrice: 120000,
      vat: { category: "S", rate: 25 },
    }],
  });
} catch (error) {
  if (!(error instanceof NorfakturaValidationError)) throw error;
  const { errors, warnings } = error.result;
  errors.map((e) => e.ruleId);
  // => ["PEPPOL-EN16931-R003", "NF-ORGNR", "NF-KID"]
  errors[1]?.path;               // => "buyer.orgNumber"
  warnings.map((w) => w.ruleId); // => ["NO-R-002"]
}
