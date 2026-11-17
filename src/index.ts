/** norfaktura: Norwegian invoicing toolkit. */
export const VERSION = "0.1.0";

export * as kid from "./validators/kid.js";
export * as accountNumber from "./validators/account-number.js";
export * as orgNumber from "./validators/org-number.js";
export * as vatNumber from "./validators/vat-number.js";
export type { KidMethod, ValidKid } from "./validators/kid.js";
export type { ParsedVatNumber } from "./validators/vat-number.js";
export { type CheckResult, type Issue, type IssueCode, NorfakturaError } from "./result.js";
