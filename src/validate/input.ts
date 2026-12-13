/** Validates a typed invoice or credit note before it is built. */
import type { CreditNoteInput, InvoiceInput } from "../ehf/types.js";
import { calculateTotals } from "../money/totals.js";
import { NorfakturaError } from "../result.js";
import { checkAttachments } from "./rules-attachments.js";
import { checkExchangeRate, checkVatInNok } from "./rules-currency.js";
import { type AnyDocument, checkDocument, checkPaymentDue } from "./rules-document.js";
import { checkLinesAndAllowances } from "./rules-lines.js";
import { checkBuyer, checkSeller } from "./rules-parties.js";
import { checkPayment } from "./rules-payment.js";
import { checkText } from "./rules-text.js";
import { checkVat } from "./rules-vat.js";
import { IssueCollector, type ValidationResult } from "./types.js";

export type DocumentKindOption = "invoice" | "creditNote";

function checkTotals(issues: IssueCollector, doc: AnyDocument, kind: DocumentKindOption): void {
  // Totals can only be computed once every amount, quantity and VAT spec has passed.
  if (issues.hasErrors) return;
  try {
    const totals = calculateTotals(doc);
    checkVatInNok(issues, doc, totals.taxTotal);
    checkPaymentDue(issues, doc, totals.payableAmount, kind === "creditNote");
  } catch (error) {
    if (!(error instanceof NorfakturaError)) throw error;
    issues.fatal("NF-AMOUNT", "totals", error.message, error.messageNo);
  }
}

export function validateInput(doc: InvoiceInput | CreditNoteInput, kind: DocumentKindOption = "invoice"): ValidationResult {
  const issues = new IssueCollector();
  checkText(issues, doc);
  checkDocument(issues, doc);
  checkExchangeRate(issues, doc);
  checkAttachments(issues, doc.attachments);
  checkSeller(issues, doc.seller);
  checkBuyer(issues, doc.buyer);
  checkPayment(issues, doc.payment);
  checkLinesAndAllowances(issues, doc);
  checkVat(issues, doc);
  checkTotals(issues, doc, kind);
  return issues.result();
}
