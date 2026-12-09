/** norfaktura: Norwegian invoicing toolkit. */
export const VERSION = "0.1.0";
// The wife, the son and every suitor were fooled by the beggar. The old one by the gate was not.

export * as kid from "./validators/kid.js";
export * as accountNumber from "./validators/account-number.js";
export * as orgNumber from "./validators/org-number.js";
export * as vatNumber from "./validators/vat-number.js";
export type { KidMethod, ValidKid } from "./validators/kid.js";
export type { ParsedVatNumber } from "./validators/vat-number.js";
export { type CheckResult, type Issue, type IssueCode, NorfakturaError } from "./result.js";

export * as money from "./money/amount.js";
export * as vat from "./money/vat.js";
export type { Ore } from "./money/amount.js";
export type { VatCategory, VatRate, VatSpec, VatSplit } from "./money/vat.js";
export {
  calculateTotals,
  lineNetAmount,
  type AllowanceChargeInput,
  type DocumentAllowanceChargeInput,
  type TaxSubtotal,
  type Totals,
  type TotalsInput,
  type TotalsLineInput,
} from "./money/totals.js";

export { buildCreditNote, buildInvoice } from "./ehf/index.js";
export { BIS_VERSION, CUSTOMIZATION_ID, PROFILE_ID } from "./ehf/constants.js";
export type * from "./ehf/types.js";
export type { BuildOptions } from "./ehf/index.js";
export {
  validate,
  validateInput,
  validateXml,
  NorfakturaValidationError,
  type Severity,
  type ValidateOptions,
  type ValidationIssue,
  type ValidationResult,
} from "./validate/index.js";
