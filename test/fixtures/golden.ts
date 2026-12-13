/** Fixtures run through the official validator by `scripts/golden.ts`. All hand-written. */
import type { CreditNoteInput, InvoiceInput } from "../../src/index.js";
import { createRng } from "../helpers/prng.js";
import { basicInvoice, creditNote, notVatRegisteredInvoice, zeroRatedInvoice } from "./documents.js";

export type GoldenFixture =
  | { readonly name: string; readonly kind: "invoice"; readonly input: InvoiceInput }
  | { readonly name: string; readonly kind: "creditNote"; readonly input: CreditNoteInput };

const reverseCharge: InvoiceInput = {
  ...basicInvoice,
  number: "2026-1003",
  buyer: { ...basicInvoice.buyer, vatNumber: "NO987654325MVA" },
  allowances: [],
  charges: [],
  lines: [
    {
      name: "Klimakvoter",
      quantity: 100,
      unitPrice: 8550,
      vat: { category: "AE", exemptionReason: "Omvendt avgiftsplikt", exemptionReasonCode: "VATEX-EU-AE" },
    },
  ],
};

const periodInvoice: InvoiceInput = {
  ...basicInvoice,
  number: "2026-1004",
  period: { start: "2026-11-01", end: "2026-11-30" },
  prepaidAmount: 10000,
  roundingAmount: -45,
  lines: basicInvoice.lines.map((l, i) => ({ ...l, period: { start: "2026-11-01", end: "2026-11-30" }, orderLineReference: String(i + 1) })),
};

/** VAT in another currency: the official rules must accept the extra NOK total. */
const eurWithVat: InvoiceInput = { ...basicInvoice, number: "2026-1005", currency: "EUR", exchangeRate: 11.7325 };

const withAttachments: InvoiceInput = {
  ...basicInvoice,
  number: "2026-1006",
  attachments: [
    { id: "Timeliste", description: "Timer i november", file: { name: "timer.csv", mimeType: "text/csv", content: new TextEncoder().encode("dato;timer\n") } },
    { id: "Avtale", url: "https://example.com/avtale.pdf" },
  ],
};

export const goldenFixtures: GoldenFixture[] = [
  { name: "eur-with-vat", kind: "invoice", input: eurWithVat },
  { name: "attachments", kind: "invoice", input: withAttachments },
  {
    name: "credit-note-eur-attachment",
    kind: "creditNote",
    input: { ...creditNote, currency: "EUR", exchangeRate: 11.7325, attachments: withAttachments.attachments ?? [] },
  },
  { name: "basic-invoice", kind: "invoice", input: basicInvoice },
  { name: "zero-rated-eur", kind: "invoice", input: zeroRatedInvoice },
  { name: "not-vat-registered", kind: "invoice", input: notVatRegisteredInvoice },
  { name: "reverse-charge", kind: "invoice", input: reverseCharge },
  { name: "period-prepaid-rounding", kind: "invoice", input: periodInvoice },
  { name: "credit-note", kind: "creditNote", input: creditNote },
  { name: "credit-note-due", kind: "creditNote", input: { ...creditNote, dueDate: "2026-12-01" } },
];

/** Seeded random documents that stress rounding across rates, quantities and allowances. */
function randomInvoices(count: number): GoldenFixture[] {
  const rng = createRng(7001);
  const vats = [
    { category: "S", rate: 25 },
    { category: "S", rate: 15 },
    { category: "S", rate: 12 },
    { category: "Z" },
    { category: "E", exemptionReason: "Unntatt" },
  ] as const;
  return Array.from({ length: count }, (_, n): GoldenFixture => {
    const lines = Array.from({ length: rng.int(1, 6) }, (_, i) => ({
      name: `Vare ${i + 1}`,
      quantity: rng.int(1, 5000) / rng.pick([1, 10, 100, 1000]),
      unitPrice: rng.int(1, 2_000_000),
      vat: rng.pick(vats),
      ...(rng.next() < 0.3 ? { allowances: [{ amount: rng.int(1, 999), reason: "Rabatt" }] } : {}),
      ...(rng.next() < 0.2 ? { charges: [{ amount: rng.int(1, 999), reason: "Tillegg" }] } : {}),
    }));
    const docAc = () => [{ amount: rng.int(1, 5000), reason: "Dokument", vat: rng.pick(vats) }];
    return {
      name: `random-${String(n + 1).padStart(2, "0")}`,
      kind: "invoice",
      input: {
        ...basicInvoice,
        number: `R-${n + 1}`,
        lines,
        allowances: rng.next() < 0.5 ? docAc() : [],
        charges: rng.next() < 0.5 ? docAc() : [],
      },
    };
  });
}

goldenFixtures.push(...randomInvoices(20));

/** A deliberately broken document (no buyer or order reference) that the official rules must reject. */
export const negativeControl: InvoiceInput = { ...basicInvoice, number: "NEG-1", buyerReference: "", orderReference: "" };
