import { buildInvoice } from "norfaktura";

const xml = buildInvoice({
  number: "2026-1005",
  issueDate: "2026-11-17",
  dueDate: "2026-12-17",
  currency: "EUR",
  orderReference: "PO-118",
  seller: {
    name: "Fjordlys AS",
    orgNumber: "123456785",
    vatRegistered: true,
    foretaksregisteret: true,
    address: { city: "Oslo" },
  },
  buyer: {
    name: "Kunde GmbH",
    vatNumber: "DE123456789",
    endpoint: { scheme: "9930", id: "DE123456789" },
    address: { city: "Berlin", countryCode: "DE" },
  },
  payment: { iban: "NO9386011117947", bic: "DNBANOKK" },
  lines: [{
    name: "Software licence",
    quantity: 1,
    unitPrice: 50000,
    vat: {
      category: "AE",
      exemptionReason: "Reverse charge",
      exemptionReasonCode: "VATEX-EU-AE",
    },
  }],
});

xml.includes(">58</cbc:PaymentMeansCode>");                // => true
xml.includes(">EUR</cbc:DocumentCurrencyCode>");           // => true
