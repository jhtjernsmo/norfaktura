/** `validate()` for typed input or generated XML. */
import type { CreditNoteInput, InvoiceInput } from "../ehf/types.js";
import { type DocumentKindOption, validateInput } from "./input.js";
import type { ValidationResult } from "./types.js";
import { validateXml } from "./xml.js";

export interface ValidateOptions {
  /** How to treat typed input. Default `invoice`. Ignored for XML, where the root element decides. */
  readonly kind?: DocumentKindOption;
}

/**
 * Validates typed input (before building) or an XML string (after building).
 * Returns every problem found, with rule IDs and English and Norwegian messages.
 */
export function validate(input: InvoiceInput | CreditNoteInput | string, options: ValidateOptions = {}): ValidationResult {
  if (typeof input === "string") return validateXml(input);
  return validateInput(input, options.kind ?? "invoice");
}

export { validateInput, validateXml };
export { NorfakturaValidationError, type Severity, type ValidationIssue, type ValidationResult } from "./types.js";
