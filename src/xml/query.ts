/** Path lookups on a parsed XML tree. Names are matched exactly (e.g. `cbc:ID`). */
import type { ParsedElement } from "./parse.js";

/** All elements reached by following `path` from `node` (children only, no descendants). */
export function findAll(node: ParsedElement, path: readonly string[]): ParsedElement[] {
  let current: ParsedElement[] = [node];
  for (const name of path) {
    current = current.flatMap((n) => n.children.filter((c) => c.name === name));
  }
  return current;
}

export function findFirst(node: ParsedElement, path: readonly string[]): ParsedElement | undefined {
  return findAll(node, path)[0];
}

/** Trimmed text of an element, or `undefined` when the element is missing. */
export function textOf(node: ParsedElement | undefined): string | undefined {
  return node?.text.trim();
}
