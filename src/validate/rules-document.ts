/** Document-level rules: identifiers, dates, currency, references. */
import type { CreditNoteInput, InvoiceInput } from "../ehf/types.js";
import { isBlank, isCurrencyCode, isIsoDate } from "./checks.js";
import type { IssueCollector } from "./types.js";

export type AnyDocument = InvoiceInput | CreditNoteInput;

export function checkDate(issues: IssueCollector, value: string | undefined, path: string): void {
  if (value === undefined || isIsoDate(value)) return;
  issues.fatal(
    "PEPPOL-EN16931-F001",
    path,
    `A date must be a real date written YYYY-MM-DD, got "${value}".`,
    `En dato må være en gyldig dato skrevet ÅÅÅÅ-MM-DD, fikk «${value}».`,
  );
}

function checkPeriodDates(issues: IssueCollector, doc: AnyDocument): void {
  checkDate(issues, doc.period?.start, "period.start");
  checkDate(issues, doc.period?.end, "period.end");
  checkDate(issues, doc.delivery?.date, "delivery.date");
  if ("invoiceReference" in doc) checkDate(issues, doc.invoiceReference?.issueDate, "invoiceReference.issueDate");
  doc.lines?.forEach((line, i) => {
    checkDate(issues, line.period?.start, `lines[${i}].period.start`);
    checkDate(issues, line.period?.end, `lines[${i}].period.end`);
  });
}

export function checkDocument(issues: IssueCollector, doc: AnyDocument): void {
  if (isBlank(doc.number)) {
    issues.fatal("BR-02", "number", "The invoice number is missing.", "Fakturanummer mangler.");
  }
  if (isBlank(doc.issueDate)) {
    issues.fatal("BR-03", "issueDate", "The issue date is missing.", "Fakturadato mangler.");
  } else {
    checkDate(issues, doc.issueDate, "issueDate");
  }
  checkDate(issues, doc.dueDate, "dueDate");
  checkPeriodDates(issues, doc);
  if (doc.currency !== undefined && !isCurrencyCode(doc.currency)) {
    issues.fatal(
      "BR-05",
      "currency",
      `The currency must be an ISO 4217 code such as NOK, got "${doc.currency}".`,
      `Valuta må være en ISO 4217-kode som NOK, fikk «${doc.currency}».`,
    );
  }
  if (isBlank(doc.buyerReference) && isBlank(doc.orderReference)) {
    issues.fatal(
      "PEPPOL-EN16931-R003",
      "buyerReference",
      "A buyer reference or an order reference must be given.",
      "Kjøpers referanse eller ordrereferanse må oppgis.",
    );
  }
  if (!Array.isArray(doc.lines) || doc.lines.length === 0) {
    issues.fatal("BR-16", "lines", "The document must have at least one line.", "Dokumentet må ha minst én linje.");
  }
}

/** BR-CO-25 and the credit-note due-date placement. Needs the payable amount. */
export function checkPaymentDue(issues: IssueCollector, doc: AnyDocument, payable: number, isCreditNote: boolean): void {
  if (!isCreditNote && payable > 0 && isBlank(doc.dueDate) && isBlank(doc.payment?.terms)) {
    issues.fatal(
      "BR-CO-25",
      "dueDate",
      "When an amount is due, a due date or payment terms must be given.",
      "Når et beløp skal betales, må forfallsdato eller betalingsbetingelser oppgis.",
    );
  }
  const hasMeans = !isBlank(doc.payment?.accountNumber) || !isBlank(doc.payment?.iban);
  if (isCreditNote && !isBlank(doc.dueDate) && !hasMeans) {
    issues.fatal(
      "NF-PAYMENT-MEANS",
      "dueDate",
      "A credit note due date is written in the payment means, so an account number or IBAN is needed.",
      "Forfallsdato på kreditnota skrives i betalingsinformasjonen, så kontonummer eller IBAN må oppgis.",
    );
  }
}
