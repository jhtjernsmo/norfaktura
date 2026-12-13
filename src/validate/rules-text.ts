/** Rejects text that cannot be written to XML 1.0 (control characters, lone surrogates). */
import { escapeXml } from "../xml/write.js";
import type { IssueCollector } from "./types.js";

const MAX_DEPTH = 8;

function walk(issues: IssueCollector, value: unknown, path: string, depth: number): void {
  if (typeof value === "string") {
    try {
      escapeXml(value);
    } catch {
      issues.fatal("NF-XML-CHAR", path, "The text contains a character that is not allowed in XML.", "Teksten inneholder et tegn som ikke er tillatt i XML.");
    }
    return;
  }
  if (depth >= MAX_DEPTH || value === null || typeof value !== "object" || ArrayBuffer.isView(value)) return;
  if (Array.isArray(value)) {
    value.forEach((item, i) => walk(issues, item, `${path}[${i}]`, depth + 1));
    return;
  }
  for (const [key, child] of Object.entries(value)) walk(issues, child, path ? `${path}.${key}` : key, depth + 1);
}

export function checkText(issues: IssueCollector, doc: unknown): void {
  walk(issues, doc, "", 0);
}
