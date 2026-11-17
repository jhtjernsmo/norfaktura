/** EHF / Peppol BIS Billing 3.0 builders. */
import { validateInput } from "../validate/input.js";
import { NorfakturaValidationError } from "../validate/types.js";
import { buildDocumentXml } from "./document.js";
import type { CreditNoteInput, DocumentKind, InvoiceInput } from "./types.js";

export interface BuildOptions {
  /** Skip input validation. Only for testing; the output may be rejected by access points. */
  readonly skipValidation?: boolean;
}

function build(kind: DocumentKind, input: InvoiceInput | CreditNoteInput, options: BuildOptions): string {
  if (!options.skipValidation) {
    const result = validateInput(input, kind);
    if (!result.valid) throw new NorfakturaValidationError(result);
  }
  return buildDocumentXml(kind, input);
}

/**
 * Builds a Peppol BIS Billing 3.0 (EHF) invoice as a UBL 2.1 XML string.
 * The input is validated first.
 * @throws NorfakturaValidationError when the input breaks a rule; `error.result` lists every problem.
 */
export function buildInvoice(input: InvoiceInput, options: BuildOptions = {}): string {
  return build("invoice", input, options);
}

/**
 * Builds a Peppol BIS Billing 3.0 (EHF) credit note as a UBL 2.1 XML string.
 * Amounts are positive: a credit note of 100 kr credits 100 kr.
 * @throws NorfakturaValidationError when the input breaks a rule.
 */
export function buildCreditNote(input: CreditNoteInput, options: BuildOptions = {}): string {
  return build("creditNote", input, options);
}
