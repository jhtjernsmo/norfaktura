// Smoke test of the built package (dist/). Runs on Node 20+, Bun and Deno.
import { buildInvoice, kid, validate } from "../dist/index.js";
import { canReceiveEhf, smlHostname } from "../dist/elma/index.js";

const xml = buildInvoice({
  number: "1",
  issueDate: "2026-11-17",
  dueDate: "2026-12-01",
  buyerReference: "ref",
  seller: { name: "Selger AS", orgNumber: "123456785", vatRegistered: true, foretaksregisteret: true, address: { city: "Oslo" } },
  buyer: { name: "Kjøper AS", orgNumber: "987654325", address: { city: "Bergen" } },
  payment: { kid: kid.generate("1001", "mod10"), accountNumber: "12345678903" },
  lines: [{ name: "Vare", quantity: 1, unitPrice: 10000, vat: { category: "S", rate: 25 } }],
});
const result = validate(xml);
if (!result.valid) throw new Error(`generated XML failed validation: ${JSON.stringify(result.errors)}`);
if (typeof canReceiveEhf !== "function") throw new Error("elma entry point did not load");
const host = await smlHostname("0192:974760673");
if (!host.endsWith(".peppol.org")) throw new Error("SML hostname failed");
console.log("smoke ok");
