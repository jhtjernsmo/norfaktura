/** Assembles a complete UBL 2.1 Invoice or CreditNote for Peppol BIS Billing 3.0. */
import { calculateTotals, type Totals } from "../money/totals.js";
import { serialize } from "../xml/write.js";
import { attachmentReference } from "./attachments.js";
import { address, cac, cbc, type Node } from "./common.js";
import {
  CREDIT_NOTE_TYPE_CODE,
  CUSTOMIZATION_ID,
  DEFAULT_CURRENCY,
  INVOICE_TYPE_CODE,
  NS,
  PROFILE_ID,
} from "./constants.js";
import { documentLine, period } from "./lines.js";
import { documentAllowanceCharge, monetaryTotal, taxTotal, taxTotalNok } from "./monetary.js";
import { buyerParty, sellerParty } from "./party.js";
import { paymentMeans, paymentTerms } from "./payment.js";
import type { CreditNoteInput, Delivery, DocumentKind, InvoiceInput } from "./types.js";

function delivery(value: Delivery | undefined): Node {
  if (!value) return undefined;
  return cac("Delivery", [
    cbc("ActualDeliveryDate", value.date),
    cac("DeliveryLocation", [cbc("ID", value.locationId), address("Address", value.address)]),
    cac("DeliveryParty", [cac("PartyName", [cbc("Name", value.partyName)])]),
  ]);
}

function billingReference(input: CreditNoteInput): Node {
  const ref = input.invoiceReference;
  if (!ref) return undefined;
  return cac("BillingReference", [cac("InvoiceDocumentReference", [cbc("ID", ref.number), cbc("IssueDate", ref.issueDate)])]);
}

function header(kind: DocumentKind, input: InvoiceInput | CreditNoteInput, currency: string): Node[] {
  const isInvoice = kind === "invoice";
  return [
    cbc("CustomizationID", CUSTOMIZATION_ID),
    cbc("ProfileID", PROFILE_ID),
    cbc("ID", input.number),
    cbc("IssueDate", input.issueDate),
    isInvoice ? cbc("DueDate", input.dueDate) : undefined,
    cbc(isInvoice ? "InvoiceTypeCode" : "CreditNoteTypeCode", isInvoice ? INVOICE_TYPE_CODE : CREDIT_NOTE_TYPE_CODE),
    cbc("Note", input.note),
    cbc("DocumentCurrencyCode", currency),
    cbc("TaxCurrencyCode", input.exchangeRate === undefined ? undefined : DEFAULT_CURRENCY),
    cbc("BuyerReference", input.buyerReference),
    period(input.period),
    cac("OrderReference", [cbc("ID", input.orderReference)]),
    isInvoice ? undefined : billingReference(input),
    ...(input.attachments ?? []).map(attachmentReference),
  ];
}

function body(kind: DocumentKind, input: InvoiceInput | CreditNoteInput, totals: Totals, currency: string): Node[] {
  const allowances = input.allowances ?? [];
  const charges = input.charges ?? [];
  const dueInMeans = kind === "creditNote" ? input.dueDate : undefined;
  return [
    sellerParty(input.seller),
    buyerParty(input.buyer),
    delivery(input.delivery),
    ...paymentMeans(input.payment, { dueDate: dueInMeans }),
    paymentTerms(input.payment),
    ...allowances.map((a) => documentAllowanceCharge(false, a, currency)),
    ...charges.map((c) => documentAllowanceCharge(true, c, currency)),
    taxTotal(totals, currency),
    taxTotalNok(totals),
    monetaryTotal(totals, currency, allowances.length > 0, charges.length > 0),
    ...input.lines.map((line, i) => documentLine(kind, line, i, totals.lines[i]?.netAmount ?? 0, currency)),
  ];
}

/** Builds the XML without validating the input first. Prefer `buildInvoice` / `buildCreditNote`. */
export function buildDocumentXml(kind: DocumentKind, input: InvoiceInput | CreditNoteInput): string {
  const currency = input.currency ?? DEFAULT_CURRENCY;
  const totals = calculateTotals(input);
  const rootName = kind === "invoice" ? "Invoice" : "CreditNote";
  const root = {
    name: rootName,
    attrs: { xmlns: kind === "invoice" ? NS.invoice : NS.creditNote, "xmlns:cac": NS.cac, "xmlns:cbc": NS.cbc },
    children: [...header(kind, input, currency), ...body(kind, input, totals, currency)].filter(
      (n): n is NonNullable<Node> => n !== undefined,
    ),
  };
  return serialize(root);
}
