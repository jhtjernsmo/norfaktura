/**
 * Hand-written test documents. All names, numbers and addresses are fictional
 * (org.nr and account numbers only have valid check digits).
 */
import type { CreditNoteInput, InvoiceInput } from "../../src/index.js";

export const SELLER_ORG = "123456785";
export const BUYER_ORG = "987654325";

export const basicInvoice: InvoiceInput = {
  number: "2026-1001",
  issueDate: "2026-11-17",
  dueDate: "2026-12-01",
  buyerReference: "Kari Nordmann",
  orderReference: "PO-778",
  note: "Takk for handelen!",
  seller: {
    name: "Fjordlys Hundepensjonat AS",
    orgNumber: SELLER_ORG,
    vatRegistered: true,
    foretaksregisteret: true,
    address: { street: "Storgata 1", postalCode: "0155", city: "Oslo", countryCode: "NO" },
    contact: { name: "Ola Hansen", email: "faktura@example.no", phone: "+47 22 00 00 00" },
  },
  buyer: {
    name: "Bakeriet Blåbær & Brød AS",
    orgNumber: BUYER_ORG,
    vatNumber: "NO987654325MVA",
    address: { street: "Kirkeveien 5", postalCode: "5003", city: "Bergen" },
  },
  delivery: { date: "2026-11-15", address: { street: "Kirkeveien 5", postalCode: "5003", city: "Bergen" } },
  payment: { kid: "100100015", accountNumber: "12345678903", terms: "14 dager netto" },
  lines: [
    { name: "Hundepass, dag", quantity: 10, unitCode: "DAY", unitPrice: 45000, vat: { category: "S", rate: 25 } },
    {
      name: "Hundemat <premium>",
      description: "Tørrfôr 12 kg",
      quantity: 2,
      unitPrice: 79900,
      vat: { category: "S", rate: 15 },
      allowances: [{ amount: 5000, reason: "Kampanje" }],
    },
    { name: "Taxi til veterinær", quantity: 1, unitPrice: 35000, vat: { category: "S", rate: 12 } },
    {
      name: "Kurs (unntatt mva)",
      quantity: 1.5,
      unitCode: "HUR",
      unitPrice: 60000,
      vat: { category: "E", exemptionReason: "Undervisning er unntatt etter mval. § 3-5" },
    },
  ],
  allowances: [{ amount: 10000, reason: "Fast kunde", vat: { category: "S", rate: 25 } }],
  charges: [{ amount: 4900, reason: "Fakturagebyr", reasonCode: "ABL", vat: { category: "S", rate: 25 } }],
};

export const zeroRatedInvoice: InvoiceInput = {
  number: "2026-1002",
  issueDate: "2026-11-17",
  dueDate: "2026-12-17",
  orderReference: "PO-9",
  seller: basicInvoice.seller,
  buyer: {
    name: "Nordic Export GmbH",
    endpoint: { id: "DE123456789", scheme: "9930" },
    vatNumber: "DE123456789",
    address: { street: "Hauptstraße 1", postalCode: "10115", city: "Berlin", countryCode: "DE" },
  },
  payment: { iban: "NO9386011117947", bic: "DNBANOKK", accountName: "Fjordlys Hundepensjonat AS" },
  currency: "EUR",
  lines: [{ name: "Eksport av hundebur", quantity: 3, unitPrice: 25000, vat: { category: "Z" } }],
};

export const creditNote: CreditNoteInput = {
  number: "K-2026-5",
  issueDate: "2026-11-18",
  buyerReference: "Kari Nordmann",
  invoiceReference: { number: "2026-1001", issueDate: "2026-11-17" },
  seller: basicInvoice.seller,
  buyer: basicInvoice.buyer,
  payment: { accountNumber: "12345678903" },
  lines: [{ name: "Hundepass, dag (kreditert)", quantity: 2, unitCode: "DAY", unitPrice: 45000, vat: { category: "S", rate: 25 } }],
};

export const notVatRegisteredInvoice: InvoiceInput = {
  number: "17",
  issueDate: "2026-11-17",
  dueDate: "2026-12-01",
  buyerReference: "ref",
  seller: {
    name: "Liten Hobby ENK",
    orgNumber: SELLER_ORG,
    vatRegistered: false,
    address: { city: "Tromsø", postalCode: "9008" },
  },
  // BR-O-02: an invoice outside the VAT system carries no VAT identifiers at all.
  buyer: { name: "Bakeriet Blåbær & Brød AS", orgNumber: BUYER_ORG, address: { city: "Bergen", postalCode: "5003" } },
  payment: { accountNumber: "12345678903" },
  lines: [{ name: "Strikket hundegenser", quantity: 1, unitPrice: 30000, vat: { category: "O", exemptionReason: "Ikke mva-registrert" } }],
};
