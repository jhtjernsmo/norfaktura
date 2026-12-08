import { buildInvoice, kid, validate } from "norfaktura";

const xml = buildInvoice({
  number: "2026-1001",
  issueDate: "2026-11-17",
  dueDate: "2026-12-01",
  buyerReference: "Kari Nordmann",
  seller: {
    name: "Fjordlys AS",
    orgNumber: "123456785",
    vatRegistered: true,
    foretaksregisteret: true,
    address: { street: "Storgata 1", postalCode: "0155", city: "Oslo" },
  },
  buyer: {
    name: "Kunde AS",
    orgNumber: "974760673",
    address: { city: "Oslo" },
  },
  payment: {
    kid: kid.generate("1001", "mod10"), // "10017"
    accountNumber: "1234.56.78903",
  },
  lines: [{
    name: "Consulting",
    quantity: 7.5,
    unitCode: "HUR",          // hours
    unitPrice: 120000,        // 1 200 kr in øre, excl. MVA
    vat: { category: "S", rate: 25 },
  }],
});

validate(xml).valid; // => true
