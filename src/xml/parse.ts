/**
 * Small, non-validating XML parser for checking generated documents ("parse-light").
 * Supports elements, attributes, text, the predefined and numeric entities, CDATA,
 * comments and processing instructions. DOCTYPE is rejected (no entity expansion attacks).
 */
import { NorfakturaError } from "../result.js";

export interface ParsedElement {
  readonly name: string;
  readonly attrs: Readonly<Record<string, string>>;
  readonly children: ParsedElement[];
  text: string;
}

const NAMED_ENTITIES: Readonly<Record<string, string>> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const NAME = /^[A-Za-z_][\w.\-:]*/;
/** Deeper nesting than this is rejected so that recursive walkers cannot overflow the stack. */
export const MAX_DEPTH = 256;

/** Index just past the `>` that ends the tag starting at `from`, skipping `>` inside quoted values. */
function tagEnd(xml: string, from: number): number {
  let quote = "";
  for (let i = from; i < xml.length; i++) {
    const ch = xml.charAt(i);
    if (quote) {
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ">") {
      return i + 1;
    }
  }
  throw xmlError("Unterminated tag.", "Uavsluttet tagg.");
}

function xmlError(message: string, messageNo: string): NorfakturaError {
  return new NorfakturaError("MALFORMED_XML", message, messageNo);
}

const MAX_CODE_POINT = 0x10ffff;

function decodeCharRef(whole: string, ref: string): string {
  const hex = ref.startsWith("#x");
  const digits = ref.slice(hex ? 2 : 1);
  const valid = hex ? /^[0-9a-fA-F]+$/.test(digits) : /^\d+$/.test(digits);
  const code = valid ? Number.parseInt(digits, hex ? 16 : 10) : Number.NaN;
  if (!(code > 0 && code <= MAX_CODE_POINT)) throw xmlError(`Invalid character reference ${whole}.`, `Ugyldig tegnreferanse ${whole}.`);
  return String.fromCodePoint(code);
}

function decodeEntities(text: string): string {
  return text.replace(/&([^;\s]{1,10});/g, (whole, ref: string) => {
    if (ref.startsWith("#")) return decodeCharRef(whole, ref);
    const named = NAMED_ENTITIES[ref];
    if (named === undefined) throw xmlError(`Unknown entity ${whole}.`, `Ukjent entitet ${whole}.`);
    return named;
  });
}

function parseAttrs(source: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const pattern = /\s*([A-Za-z_][\w.\-:]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/y;
  let rest = source.trim();
  while (rest.length > 0) {
    pattern.lastIndex = 0;
    const match = pattern.exec(rest);
    if (!match?.[1]) throw xmlError(`Malformed attribute near "${rest.slice(0, 20)}".`, `Feil i attributt nær «${rest.slice(0, 20)}».`);
    attrs[match[1]] = decodeEntities(match[2] ?? match[3] ?? "");
    rest = rest.slice(match[0].length).trim();
  }
  return attrs;
}

function skipUntil(xml: string, from: number, end: string, what: string): number {
  const index = xml.indexOf(end, from);
  if (index < 0) throw xmlError(`Unterminated ${what}.`, `Uavsluttet ${what}.`);
  return index + end.length;
}

/** Parses a document and returns its root element. */
export function parseXml(xml: string): ParsedElement {
  const stack: ParsedElement[] = [];
  let root: ParsedElement | undefined;
  let i = 0;
  while (i < xml.length) {
    const lt = xml.indexOf("<", i);
    const textEnd = lt < 0 ? xml.length : lt;
    const text = xml.slice(i, textEnd);
    const current = stack[stack.length - 1];
    if (current) current.text += decodeEntities(text);
    else if (text.trim().length > 0) throw xmlError("Text outside the root element.", "Tekst utenfor rotelementet.");
    if (lt < 0) break;
    i = parseMarkup(xml, lt, stack, (el) => {
      if (root) throw xmlError("Content found after the root element.", "Innhold etter rotelementet.");
      root = el;
    });
  }
  if (stack.length > 0) {
    const open = stack[stack.length - 1]?.name;
    throw xmlError(`Element <${open}> is not closed.`, `Elementet <${open}> er ikke lukket.`);
  }
  if (!root) throw xmlError("No root element found.", "Fant ikke noe rotelement.");
  return root;
}

function parseMarkup(xml: string, lt: number, stack: ParsedElement[], setRoot: (el: ParsedElement) => void): number {
  if (xml.startsWith("<!--", lt)) return skipUntil(xml, lt + 4, "-->", "comment");
  if (xml.startsWith("<?", lt)) return skipUntil(xml, lt + 2, "?>", "processing instruction");
  if (xml.startsWith("<![CDATA[", lt)) {
    const end = skipUntil(xml, lt + 9, "]]>", "CDATA section");
    const current = stack[stack.length - 1];
    if (current) current.text += xml.slice(lt + 9, end - 3);
    return end;
  }
  if (xml.startsWith("<!", lt)) throw xmlError("DOCTYPE declarations are not supported.", "DOCTYPE-deklarasjoner støttes ikke.");
  const gt = tagEnd(xml, lt + 1);
  const body = xml.slice(lt + 1, gt - 1);
  if (body.startsWith("/")) {
    closeElement(stack, body.slice(1).trim());
    return gt;
  }
  const selfClosing = body.endsWith("/");
  const inner = selfClosing ? body.slice(0, -1) : body;
  const nameMatch = NAME.exec(inner);
  if (!nameMatch) throw xmlError(`Invalid tag <${body}>.`, `Ugyldig tagg <${body}>.`);
  const element: ParsedElement = { name: nameMatch[0], attrs: parseAttrs(inner.slice(nameMatch[0].length)), children: [], text: "" };
  const parent = stack[stack.length - 1];
  if (parent) parent.children.push(element);
  else setRoot(element);
  if (!selfClosing) stack.push(element);
  if (stack.length > MAX_DEPTH) throw xmlError(`Nesting deeper than ${MAX_DEPTH} levels.`, `Nesting dypere enn ${MAX_DEPTH} nivåer.`);
  return gt;
}

function closeElement(stack: ParsedElement[], name: string): void {
  const open = stack.pop();
  if (!open || open.name !== name) {
    throw xmlError(
      `Closing tag </${name}> does not match <${open?.name ?? ""}>.`,
      `Sluttaggen </${name}> stemmer ikke med <${open?.name ?? ""}>.`,
    );
  }
}
