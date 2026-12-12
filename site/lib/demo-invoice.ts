/**
 * The example invoice on the front pages. The build renders it into the HTML, and demo.ts runs the same code in the
 * browser when a visitor changes a field, so the page always shows what the package returns.
 */
import { buildInvoice, calculateTotals, kid, validate, type InvoiceInput, type VatRate } from "../../src/index.ts";

export const DEMO_RATES = [25, 15, 12] as const satisfies readonly VatRate[];
export const DEMO_DEFAULTS = { number: "1001", hours: 7.5, rate: 25 } as const;
const HOUR_PRICE = 120000; // øre
const MAX_HOURS = 1000;

export interface DemoFields {
  readonly number: string;
  readonly hours: number;
  readonly rate: VatRate;
}

/** Reads what the visitor typed. Anything unusable falls back to the default, so there is always an invoice to show. */
export function parseDemoFields(number: string, hours: string, rate: string): DemoFields {
  const digits = number.replace(/\D/g, "").slice(0, 12);
  const parsedHours = Number(hours.replace(",", "."));
  return {
    number: digits || DEMO_DEFAULTS.number,
    hours: parsedHours > 0 && parsedHours <= MAX_HOURS ? Math.round(parsedHours * 100) / 100 : DEMO_DEFAULTS.hours,
    rate: DEMO_RATES.find((r) => String(r) === rate) ?? DEMO_DEFAULTS.rate,
  };
}

const kroner = (ore: number): string =>
  `${Math.floor(ore / 100).toString().replace(/\B(?=(\d{3})+$)/g, " ")},${String(ore % 100).padStart(2, "0")}`;

/** Two blocks of the XML: the payment and the totals, with the values marked. */
function xmlExcerpt(xml: string): string {
  const block = (name: string): string => new RegExp(`[ ]*<cac:${name}>[\\s\\S]*?</cac:${name}>`).exec(xml)?.[0] ?? "";
  return `${block("PaymentMeans")}\n${block("LegalMonetaryTotal")}`
    .replace(/^ {2}/gm, "")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replace(/&gt;([^&\n]+)&lt;/g, "&gt;<b>$1</b>&lt;");
}

/** Everything the page shows, keyed by the `data-demo` attribute it goes into. */
export function demoInvoice({ number, hours, rate }: DemoFields): { text: Record<string, string>; xml: string; valid: boolean } {
  const kidNumber = kid.generate(number, "mod10");
  const lines: InvoiceInput["lines"] = [
    { name: "Konsulenttimer", quantity: hours, unitCode: "HUR", unitPrice: HOUR_PRICE, vat: { category: "S", rate } },
  ];
  const xml = buildInvoice({
    number: `2026-${number}`,
    issueDate: "2026-11-17",
    dueDate: "2026-12-01",
    buyerReference: "Kari Nordmann",
    seller: {
      name: "Fjordlys AS", orgNumber: "123456785", vatRegistered: true, foretaksregisteret: true,
      address: { street: "Storgata 1", postalCode: "0155", city: "Oslo" },
    },
    buyer: { name: "Kunde AS", orgNumber: "974760673", address: { city: "Oslo" } },
    payment: { kid: kidNumber, accountNumber: "1234.56.78903" },
    lines,
  });
  const totals = calculateTotals({ lines });
  return {
    text: {
      number: `2026-${number}`,
      hours: String(hours).replace(".", ","),
      line: kroner(totals.taxExclusiveAmount),
      net: kroner(totals.taxExclusiveAmount),
      rate: `MVA ${rate} %`,
      vat: kroner(totals.taxInclusiveAmount - totals.taxExclusiveAmount),
      total: `${kroner(totals.payableAmount)} kr`,
      kid: kidNumber,
      amount: kroner(totals.payableAmount),
    },
    xml: xmlExcerpt(xml),
    valid: validate(xml).valid,
  };
}
