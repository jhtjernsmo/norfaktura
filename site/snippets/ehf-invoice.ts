import { buildInvoice, type InvoiceInput } from "norfaktura";

const input: InvoiceInput = {
  number: "2026-1003",
  issueDate: "2026-11-17",
  dueDate: "2026-12-01",
  buyerReference: "Kari Nordmann",
  orderReference: "PO-7781",
  seller: {
    name: "Fjordlys AS",
    orgNumber: "123456785",
    vatRegistered: true,
    foretaksregisteret: true,
    address: { street: "Storgata 1", postalCode: "0155", city: "Oslo" },
    contact: { name: "Ola Nordmann", email: "faktura@fjordlys.example" },
  },
  buyer: {
    name: "Kunde AS",
    orgNumber: "974760673",
    address: { street: "Kundeveien 2", postalCode: "5003", city: "Bergen" },
  },
  delivery: { date: "2026-11-15" },
  payment: {
    kid: "10017",
    accountNumber: "1234.56.78903",
    terms: "14 dager netto",
  },
  lines: [
    {
      name: "Consulting",
      quantity: 7.5,
      unitCode: "HUR",
      unitPrice: 120000,
      vat: { category: "S", rate: 25 },
    },
    {
      name: "Coffee beans 1 kg",
      quantity: 4,
      unitCode: "KGM",
      unitPrice: 24900,
      vat: { category: "S", rate: 15 },
      allowances: [{ amount: 4980, reason: "Customer discount" }],
    },
  ],
  charges: [
    { amount: 9900, reason: "Freight", vat: { category: "S", rate: 25 } },
  ],
};

const xml = buildInvoice(input);
xml.includes("<cbc:PaymentID>10017</cbc:PaymentID>"); // => true
xml.includes(">12461.88</cbc:PayableAmount>");        // => true
