/** Reads a Peppol SMP ServiceGroup and checks which document types the participant accepts. */
import { NS } from "../ehf/constants.js";
import { CUSTOMIZATION_ID } from "../ehf/constants.js";
import { NorfakturaError } from "../result.js";
import { parseXml, type ParsedElement } from "../xml/parse.js";
import { ElmaLookupError } from "./errors.js";

export interface DocumentTypeId {
  readonly scheme: string;
  readonly rootNamespace: string;
  readonly localName: string;
  readonly customizationId: string;
  readonly version: string;
}

const WILDCARD_SCHEME = "peppol-doctype-wildcard";
const UBL_VERSION = "2.1";
const SERVICES = "/services/";

/** Parses `scheme::rootNs::localName##customization::version`. */
export function parseDocumentTypeId(value: string): DocumentTypeId | undefined {
  const match = /^([^:]+)::(.+)::([^:#]+)##(.+)::([^:]+)$/.exec(value);
  if (!match) return undefined;
  const [, scheme = "", rootNamespace = "", localName = "", customizationId = "", version = ""] = match;
  return { scheme, rootNamespace, localName, customizationId, version };
}

function covers(doc: DocumentTypeId, rootNamespace: string, localName: string): boolean {
  if (doc.rootNamespace !== rootNamespace || doc.localName !== localName || doc.version !== UBL_VERSION) return false;
  if (doc.scheme === WILDCARD_SCHEME) return CUSTOMIZATION_ID.startsWith(doc.customizationId.replace(/\*$/, ""));
  return doc.customizationId === CUSTOMIZATION_ID;
}

export const supportsInvoice = (doc: DocumentTypeId): boolean => covers(doc, NS.invoice, "Invoice");
export const supportsCreditNote = (doc: DocumentTypeId): boolean => covers(doc, NS.creditNote, "CreditNote");

function fullyDecode(value: string): string {
  let current = value;
  for (let i = 0; i < 3; i++) {
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      return current;
    }
    if (next === current) return current;
    current = next;
  }
  return current;
}

function collectHrefs(node: ParsedElement, out: string[]): string[] {
  if (node.name.endsWith("ServiceMetadataReference") && node.attrs.href) out.push(node.attrs.href);
  for (const child of node.children) collectHrefs(child, out);
  return out;
}

/** Document type ids listed in a ServiceGroup response. */
export function documentTypesFromServiceGroup(xml: string): string[] {
  let root: ParsedElement;
  try {
    root = parseXml(xml);
  } catch (error) {
    if (!(error instanceof NorfakturaError)) throw error;
    throw new ElmaLookupError("INVALID_SMP_RESPONSE", "The SMP answer is not valid XML.", "SMP-svaret er ikke gyldig XML.", { cause: error });
  }
  return collectHrefs(root, [])
    .map((href) => fullyDecode(href))
    .map((href) => {
      const at = href.lastIndexOf(SERVICES);
      return at < 0 ? "" : href.slice(at + SERVICES.length);
    })
    .filter((id) => id.length > 0);
}
