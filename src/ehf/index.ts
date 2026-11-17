/** EHF / Peppol BIS Billing 3.0 builders. */
import { buildDocumentXml } from "./document.js";
import type { CreditNoteInput, InvoiceInput } from "./types.js";

/**
 * Builds a Peppol BIS Billing 3.0 (EHF) invoice as a UBL 2.1 XML string.
 * @throws NorfakturaError on invalid amounts or characters.
 */
export function buildInvoice(input: InvoiceInput): string {
  return buildDocumentXml("invoice", input);
}

/**
 * Builds a Peppol BIS Billing 3.0 (EHF) credit note as a UBL 2.1 XML string.
 * Amounts are positive: a credit note of 100 kr credits 100 kr.
 */
export function buildCreditNote(input: CreditNoteInput): string {
  return buildDocumentXml("creditNote", input);
}
