/** Validation result types. */

export type Severity = "fatal" | "warning";

export interface ValidationIssue {
  /** Rule ID: EN 16931 (`BR-..`), Peppol (`PEPPOL-EN16931-..`), Norwegian (`NO-R-..`) or our own (`NF-..`). */
  readonly ruleId: string;
  readonly severity: Severity;
  /** English message. */
  readonly message: string;
  /** Norwegian (bokmål) message. */
  readonly messageNo: string;
  /** Where in the input (e.g. `lines[2].vat.rate`) or the XML (e.g. `/Invoice/cbc:ID`) the problem is. */
  readonly path: string;
}

export interface ValidationResult {
  /** `true` when there are no fatal errors. Warnings do not make a document invalid. */
  readonly valid: boolean;
  readonly errors: readonly ValidationIssue[];
  readonly warnings: readonly ValidationIssue[];
}

/** Collects issues while rules run. */
export class IssueCollector {
  private readonly items: ValidationIssue[] = [];

  fatal(ruleId: string, path: string, message: string, messageNo: string): void {
    this.items.push({ ruleId, severity: "fatal", message, messageNo, path });
  }

  warning(ruleId: string, path: string, message: string, messageNo: string): void {
    this.items.push({ ruleId, severity: "warning", message, messageNo, path });
  }

  get hasErrors(): boolean {
    return this.items.some((i) => i.severity === "fatal");
  }

  result(): ValidationResult {
    const errors = this.items.filter((i) => i.severity === "fatal");
    const warnings = this.items.filter((i) => i.severity === "warning");
    return { valid: errors.length === 0, errors, warnings };
  }
}

export function formatIssues(issues: readonly ValidationIssue[]): string {
  return issues.map((i) => `[${i.ruleId}] ${i.path}: ${i.message}`).join("\n");
}

/** Thrown by `buildInvoice` / `buildCreditNote` when the input is invalid. */
export class NorfakturaValidationError extends Error {
  override readonly name = "NorfakturaValidationError";
  readonly result: ValidationResult;

  constructor(result: ValidationResult) {
    super(`The document is not valid:\n${formatIssues(result.errors)}`);
    this.result = result;
  }
}
