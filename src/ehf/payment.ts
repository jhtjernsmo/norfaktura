/** Payment means (KID, account number / IBAN) and payment terms. */
import { PAYMENT_MEANS } from "./constants.js";
import { cac, cbc, type Node } from "./common.js";
import type { IsoDate, Payment } from "./types.js";

const digitsOnly = (value: string): string => value.replace(/[\s.]/g, "");

interface MeansOptions {
  /** Credit notes carry the due date here (UBL CreditNote has no top-level DueDate). */
  readonly dueDate?: IsoDate | undefined;
}

function means(
  kind: (typeof PAYMENT_MEANS)[keyof typeof PAYMENT_MEANS],
  payment: Payment,
  accountId: string,
  options: MeansOptions,
): Node {
  return cac("PaymentMeans", [
    cbc("PaymentMeansCode", kind.code, { name: kind.name }),
    cbc("PaymentDueDate", options.dueDate),
    cbc("PaymentID", payment.kid === undefined ? undefined : digitsOnly(payment.kid)),
    cac("PayeeFinancialAccount", [
      cbc("ID", accountId),
      cbc("Name", payment.accountName),
      cac("FinancialInstitutionBranch", [cbc("ID", payment.bic)]),
    ]),
  ]);
}

/**
 * One PaymentMeans per account: code 30 for a Norwegian account number,
 * code 58 for an IBAN. The KID goes into PaymentID on each.
 */
export function paymentMeans(payment: Payment | undefined, options: MeansOptions = {}): Node[] {
  if (!payment) return [];
  const result: Node[] = [];
  if (payment.accountNumber) {
    result.push(means(PAYMENT_MEANS.creditTransfer, payment, digitsOnly(payment.accountNumber), options));
  }
  if (payment.iban) {
    result.push(means(PAYMENT_MEANS.sepaCreditTransfer, payment, payment.iban.replace(/\s/g, "").toUpperCase(), options));
  }
  return result;
}

export function paymentTerms(payment: Payment | undefined): Node {
  return cac("PaymentTerms", [cbc("Note", payment?.terms)]);
}
