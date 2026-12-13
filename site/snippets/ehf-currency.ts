import { buildInvoice } from "norfaktura";

const xml = buildInvoice({
  number: "2026-1006",
  issueDate: "2026-12-14",
  dueDate: "2026-12-28",
  currency: "EUR",
  exchangeRate: 11.7325, // kroner per 1 EUR
  buyerReference: "Kari Nordmann",
  seller: {
    name: "Fjordlys AS",
    orgNumber: "123456785",
    vatRegistered: true,
    foretaksregisteret: true,
    address: { city: "Oslo" },
  },
  buyer: { name: "Kunde AS", orgNumber: "987654325", address: { city: "Bergen" } },
  payment: { iban: "NO9386011117947", bic: "DNBANOKK" },
  lines: [{ name: "Consulting", quantity: 1, unitPrice: 100000, vat: { category: "S", rate: 25 } }],
});

xml.includes('currencyID="EUR">250.00</cbc:TaxAmount>');   // => true
xml.includes('currencyID="NOK">2933.13</cbc:TaxAmount>');  // => true
