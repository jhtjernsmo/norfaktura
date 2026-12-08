import { validate, type InvoiceInput } from "norfaktura";

const draft: InvoiceInput = {
  number: "2026-1006",
  issueDate: "2026-11-17",
  dueDate: "2026-12-01",
  seller: {
    name: "Fjordlys AS",
    orgNumber: "123456785",
    vatRegistered: true,
    foretaksregisteret: true,
    address: { city: "Oslo" },
  },
  buyer: {
    name: "Kunde AS",
    orgNumber: "974760673",
    address: { city: "Oslo" },
  },
  lines: [{
    name: "Consulting",
    quantity: 1,
    unitPrice: 120000,
    vat: { category: "S", rate: 25 },
  }],
};

const result = validate(draft);
result.valid;   // => false
result.errors;
// => [{
//      ruleId: "PEPPOL-EN16931-R003",
//      severity: "fatal",
//      path: "buyerReference",
//      message: "A buyer reference or an order reference must be given.",
//      messageNo: "Kjøpers referanse eller ordrereferanse må oppgis.",
//    }]

validate({ ...draft, buyerReference: "Kari Nordmann" }).valid; // => true
