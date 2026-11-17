/** Payment details: KID, account number and IBAN. */
import type { Payment } from "../ehf/types.js";
import * as accountNumber from "../validators/account-number.js";
import * as kid from "../validators/kid.js";
import { isBlank, isValidIban } from "./checks.js";
import type { IssueCollector } from "./types.js";

export function checkPayment(issues: IssueCollector, payment: Payment | undefined): void {
  if (!payment) return;
  if (!isBlank(payment.kid)) {
    const result = kid.check(payment.kid ?? "");
    if (!result.ok) issues.fatal("NF-KID", "payment.kid", result.error.message, result.error.messageNo);
  }
  if (!isBlank(payment.accountNumber)) {
    const result = accountNumber.check(payment.accountNumber ?? "");
    if (!result.ok) issues.fatal("NF-ACCOUNT", "payment.accountNumber", result.error.message, result.error.messageNo);
  }
  if (!isBlank(payment.iban) && !isValidIban(payment.iban ?? "")) {
    issues.fatal("NF-IBAN", "payment.iban", "The IBAN is not valid.", "IBAN-en er ugyldig.");
  }
}
