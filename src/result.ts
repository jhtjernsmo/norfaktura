/** A problem found in a single value, with an English message and an optional Norwegian one. */
export interface Issue {
  /** Stable machine-readable code, e.g. `INVALID_CHECKSUM`. */
  readonly code: IssueCode;
  /** English message. */
  readonly message: string;
  /** Norwegian (bokmål) message. */
  readonly messageNo: string;
}

export type IssueCode = "EMPTY" | "INVALID_LENGTH" | "INVALID_CHARACTERS" | "INVALID_CHECKSUM" | "INVALID_FORMAT";

/** Result of checking a single value: either the normalised value or an issue. */
export type CheckResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: Issue };

export function ok<T>(value: T): CheckResult<T> {
  return { ok: true, value };
}

export function fail<T>(code: IssueCode, message: string, messageNo: string): CheckResult<T> {
  return { ok: false, error: { code, message, messageNo } };
}

/** Error thrown by functions that cannot return a result, such as `kid.generate` or `format`. */
export class NorfakturaError extends Error {
  override readonly name = "NorfakturaError";
  readonly code: string;
  readonly messageNo: string;

  constructor(code: string, message: string, messageNo: string) {
    super(message);
    this.code = code;
    this.messageNo = messageNo;
  }

  static fromIssue(issue: Issue): NorfakturaError {
    return new NorfakturaError(issue.code, issue.message, issue.messageNo);
  }
}

/** Returns the value of a successful result or throws a `NorfakturaError`. */
export function unwrap<T>(result: CheckResult<T>): T {
  if (result.ok) return result.value;
  throw NorfakturaError.fromIssue(result.error);
}
