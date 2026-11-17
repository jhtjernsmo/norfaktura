/**
 * norfaktura/elma: can this Norwegian organisation receive EHF?
 *
 * ELMA is the Norwegian Peppol address register (an SMP). The lookup asks the Peppol SML by DNS
 * where the participant `0192:<orgnr>` is registered, then reads its ServiceGroup from the SMP
 * and checks for Peppol BIS Billing 3.0 invoices and credit notes.
 *
 * No network calls happen on import. Nothing is logged.
 */
import { SCHEME_NO_ORGNR } from "../ehf/constants.js";
import { unwrap } from "../result.js";
import * as orgNumber from "../validators/org-number.js";
import { ElmaLookupError, timeoutError } from "./errors.js";
import { isNotFound, type NaptrResolver, nodeResolver, PARTICIPANT_SCHEME, PEPPOL_SML_ZONE, smlHostname, smpUrlFromRecords } from "./sml.js";
import { documentTypesFromServiceGroup, parseDocumentTypeId, supportsCreditNote, supportsInvoice } from "./smp.js";

export { base32 } from "./base32.js";
export { ElmaLookupError, type ElmaErrorCode } from "./errors.js";
export { type NaptrRecord, type NaptrResolver, PEPPOL_SML_ZONE, smlHostname } from "./sml.js";
export { type DocumentTypeId, parseDocumentTypeId } from "./smp.js";

const DEFAULT_TIMEOUT_MS = 5000;
const MAX_RESPONSE_BYTES = 2_000_000;
/** ELMA answers 406 to `application/xml` alone; it serves `text/xml`. */
const SMP_ACCEPT = "text/xml, application/xml;q=0.9, */*;q=0.8";

export interface ElmaOptions {
  /** Total time for DNS and HTTP together. Default 5000 ms. */
  readonly timeoutMs?: number;
  /** DNS NAPTR resolver. Default: `node:dns` (works in Node, Bun and Deno). */
  readonly resolveNaptr?: NaptrResolver;
  /** fetch implementation. Default: global `fetch`. */
  readonly fetch?: typeof fetch;
  /** SML DNS zone. Default: the Peppol production SML. */
  readonly smlZone?: string;
}

export interface ElmaResult {
  /** True when the participant accepts Peppol BIS Billing 3.0 invoices. */
  readonly canReceive: boolean;
  /** True when the participant is registered in the SML and its SMP. */
  readonly registered: boolean;
  readonly participantId: string;
  readonly smpUrl?: string;
  readonly invoice: boolean;
  readonly creditNote: boolean;
  /** All document type ids the participant has registered. */
  readonly documentTypes: readonly string[];
}

function withDeadline<T>(promise: Promise<T>, deadline: number): Promise<T> {
  const remaining = Math.max(0, deadline - Date.now());
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(timeoutError()), remaining);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function lookupSmp(participantId: string, options: ElmaOptions, deadline: number): Promise<string | undefined> {
  const host = await smlHostname(participantId, options.smlZone ?? PEPPOL_SML_ZONE);
  try {
    const records = await withDeadline((options.resolveNaptr ?? nodeResolver)(host), deadline);
    return smpUrlFromRecords(records);
  } catch (error) {
    if (error instanceof ElmaLookupError) throw error;
    if (isNotFound(error)) return undefined;
    throw new ElmaLookupError("DNS_ERROR", "The DNS lookup in the Peppol SML failed.", "DNS-oppslaget i Peppol SML feilet.", { cause: error });
  }
}

async function fetchServiceGroup(url: string, options: ElmaOptions, deadline: number): Promise<string | undefined> {
  const signal = AbortSignal.timeout(Math.max(1, deadline - Date.now()));
  let response: Response;
  try {
    response = await (options.fetch ?? fetch)(url, { signal, headers: { accept: SMP_ACCEPT }, redirect: "manual" });
  } catch (error) {
    if (signal.aborted) throw timeoutError();
    throw new ElmaLookupError("SMP_ERROR", "Could not reach the SMP.", "Fikk ikke kontakt med SMP-en.", { cause: error });
  }
  if (response.status === 404) return undefined;
  if (response.type === "opaqueredirect" || (response.status >= 300 && response.status < 400)) {
    // Redirects are not followed: the target would bypass the SMP URL safety check.
    throw new ElmaLookupError("SMP_ERROR", "The SMP answered with a redirect, which is not followed.", "SMP-en svarte med en omdirigering, som ikke følges.");
  }
  if (!response.ok) {
    throw new ElmaLookupError("SMP_ERROR", `The SMP answered HTTP ${response.status}.`, `SMP-en svarte HTTP ${response.status}.`);
  }
  return readLimited(response);
}

const tooLarge = (): ElmaLookupError =>
  new ElmaLookupError("INVALID_SMP_RESPONSE", "The SMP answer is too large.", "SMP-svaret er for stort.");

/** Reads the body as text but stops at MAX_RESPONSE_BYTES, so a hostile SMP cannot exhaust memory. */
async function readLimited(response: Response): Promise<string> {
  const declared = Number(response.headers.get("content-length") ?? "0");
  if (declared > MAX_RESPONSE_BYTES) throw tooLarge();
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_RESPONSE_BYTES) {
      await reader.cancel();
      throw tooLarge();
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    all.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(all);
}

/**
 * Checks whether an organisation can receive EHF (Peppol BIS Billing 3.0) invoices.
 * @throws NorfakturaError for an invalid organisation number.
 * @throws ElmaLookupError when the lookup itself fails (timeout, DNS, SMP).
 */
export async function canReceiveEhf(org: string, options: ElmaOptions = {}): Promise<ElmaResult> {
  const value = unwrap(orgNumber.check(org));
  const participantId = `${SCHEME_NO_ORGNR}:${value}`;
  const deadline = Date.now() + (options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const none = { canReceive: false, registered: false, participantId, invoice: false, creditNote: false, documentTypes: [] };

  const smpUrl = await lookupSmp(participantId, options, deadline);
  if (!smpUrl) return none;
  const url = `${smpUrl}${encodeURIComponent(`${PARTICIPANT_SCHEME}::${participantId}`)}`;
  const body = await fetchServiceGroup(url, options, deadline);
  if (body === undefined) return { ...none, smpUrl };

  const documentTypes = documentTypesFromServiceGroup(body);
  const parsed = documentTypes.map(parseDocumentTypeId).filter((d) => d !== undefined);
  const invoice = parsed.some(supportsInvoice);
  return {
    canReceive: invoice,
    registered: true,
    participantId,
    smpUrl,
    invoice,
    creditNote: parsed.some(supportsCreditNote),
    documentTypes,
  };
}
