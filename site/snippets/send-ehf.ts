// @hide-start
// The access point is replaced by a stub here so the example runs offline.
process.env.ACCESS_POINT_URL = "https://access-point.invalid/documents";
process.env.ACCESS_POINT_TOKEN = "test-token";
const sent: string[] = [];
globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
  sent.push(String(init?.body));
  return new Response(null, { status: 202 });
}) as typeof fetch;
// @hide-end
import { buildInvoice } from "norfaktura";

const xml = buildInvoice({
  number: "2026-1002",
  issueDate: "2026-11-17",
  dueDate: "2026-12-01",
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
    address: { city: "Oslo" },
  },
  payment: { kid: "10025", accountNumber: "1234.56.78903" },
  lines: [{
    name: "Consulting",
    quantity: 7.5,
    unitCode: "HUR",
    unitPrice: 120000,
    vat: { category: "S", rate: 25 },
  }],
});

// Every access point has its own API. This is the common shape.
const response = await fetch(process.env.ACCESS_POINT_URL!, {
  method: "POST",
  body: xml,
  headers: {
    "content-type": "application/xml",
    authorization: `Bearer ${process.env.ACCESS_POINT_TOKEN}`,
  },
});
response.ok; // => true
// @hide-start
if (!sent[0]?.includes("<cbc:ID>2026-1002</cbc:ID>")) throw new Error("the stub did not receive the invoice");
// @hide-end
