/** Minimal XML writer: an element tree that drops empty elements (PEPPOL-EN16931-R008). */
import { NorfakturaError } from "../result.js";

export interface XmlElement {
  readonly name: string;
  readonly attrs: Readonly<Record<string, string>>;
  readonly children: readonly XmlElement[];
  readonly text?: string;
}

type Attrs = Readonly<Record<string, string | undefined>>;
type Content = string | undefined | readonly (XmlElement | undefined)[];

// XML 1.0 forbids most C0 control characters, lone surrogates and U+FFFE/U+FFFF.
const INVALID_XML_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

const ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
  // A parser would normalise a raw CR away; the reference keeps it.
  "\r": "&#xD;",
};

/** Escapes text for use in XML content or attribute values. */
export function escapeXml(value: string): string {
  if (INVALID_XML_CHARS.test(value)) {
    throw new NorfakturaError(
      "INVALID_XML_CHARACTER",
      "The text contains a control character that is not allowed in XML.",
      "Teksten inneholder et kontrolltegn som ikke er tillatt i XML.",
    );
  }
  return value.replace(/[&<>"'\r]/g, (ch) => ESCAPES[ch] ?? ch);
}

function isElement(node: XmlElement | undefined): node is XmlElement {
  return node !== undefined;
}

function cleanAttrs(attrs: Attrs): Record<string, string> {
  return Object.fromEntries(Object.entries(attrs).filter((e): e is [string, string] => e[1] !== undefined));
}

/**
 * Creates an element. Returns `undefined` when it has no text and no non-empty children,
 * so optional data can be passed straight in without leaving empty elements behind.
 */
export function el(name: string, attrs: Attrs, content: Content): XmlElement | undefined {
  if (typeof content === "string") {
    return content.length === 0 ? undefined : { name, attrs: cleanAttrs(attrs), children: [], text: content };
  }
  const children = (content ?? []).filter(isElement);
  return children.length === 0 ? undefined : { name, attrs: cleanAttrs(attrs), children };
}

function render(node: XmlElement, depth: number): string {
  const pad = "  ".repeat(depth);
  const attrs = Object.entries(node.attrs)
    .map(([k, v]) => ` ${k}="${escapeXml(v)}"`)
    .join("");
  if (node.text !== undefined) return `${pad}<${node.name}${attrs}>${escapeXml(node.text)}</${node.name}>\n`;
  const inner = node.children.map((child) => render(child, depth + 1)).join("");
  return `${pad}<${node.name}${attrs}>\n${inner}${pad}</${node.name}>\n`;
}

/** Serialises a tree as a UTF-8 XML document with two-space indentation. */
export function serialize(root: XmlElement | undefined): string {
  if (!root) throw new NorfakturaError("EMPTY_DOCUMENT", "The XML document is empty.", "XML-dokumentet er tomt.");
  return `<?xml version="1.0" encoding="UTF-8"?>\n${render(root, 0)}`;
}
