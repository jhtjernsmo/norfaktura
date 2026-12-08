import { buildCreditNote } from "norfaktura";

const xml = buildCreditNote({
  number: "K-2026-17",
  issueDate: "2026-11-20",
  invoiceReference: { number: "2026-1003", issueDate: "2026-11-17" },
  buyerReference: "Kari Nordmann",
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
    address: { city: "Bergen" },
  },
  // Positive amounts: this credits one hour of consulting.
  lines: [{
    name: "Consulting, credited",
    quantity: 1,
    unitCode: "HUR",
    unitPrice: 120000,
    vat: { category: "S", rate: 25 },
  }],
});

xml.includes("<CreditNote ");                          // => true
xml.includes(">381</cbc:CreditNoteTypeCode>");         // => true
