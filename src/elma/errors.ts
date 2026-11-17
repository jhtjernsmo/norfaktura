/** Errors from the ELMA / Peppol lookup. */
export type ElmaErrorCode = "TIMEOUT" | "DNS_ERROR" | "NO_SMP_RECORD" | "SMP_ERROR" | "INVALID_SMP_RESPONSE";

export class ElmaLookupError extends Error {
  override readonly name = "ElmaLookupError";
  readonly code: ElmaErrorCode;
  readonly messageNo: string;

  constructor(code: ElmaErrorCode, message: string, messageNo: string, options?: { cause?: unknown }) {
    super(message, options);
    this.code = code;
    this.messageNo = messageNo;
  }
}

export const timeoutError = (): ElmaLookupError =>
  new ElmaLookupError("TIMEOUT", "The ELMA lookup timed out.", "ELMA-oppslaget fikk tidsavbrudd.");
