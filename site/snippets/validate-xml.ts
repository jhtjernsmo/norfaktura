// @hide-start
import { buildInvoice } from "norfaktura";
const received = buildInvoice({
  number: "2026-1007", issueDate: "2026-11-17", dueDate: "2026-12-01", buyerReference: "Kari Nordmann",
  seller: { name: "Fjordlys AS", orgNumber: "123456785", vatRegistered: true, foretaksregisteret: true, address: { city: "Oslo" } },
  buyer: { name: "Kunde AS", orgNumber: "974760673", address: { city: "Oslo" } },
  lines: [{ name: "Consulting", quantity: 1, unitPrice: 900000, vat: { category: "S", rate: 25 } }],
});
// @hide-end
import { validate } from "norfaktura";

validate(received).valid; // => true

// Change the amount due by hand, and the sum check fails:
const tampered = received.replace(
  ">11250.00</cbc:PayableAmount>",
  ">11200.00</cbc:PayableAmount>",
);
validate(tampered).errors.map((e) => [e.ruleId, e.message]);
// => [["BR-CO-16", "Amount due is 11200 but should be 11250."]]
