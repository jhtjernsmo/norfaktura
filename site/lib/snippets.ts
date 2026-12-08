/**
 * Code examples live as real files in site/snippets/. Pages include them by name, and
 * snippets.ts runs the very same files against the packed package, so the site cannot show code that does not run.
 *
 * Markers inside a snippet file (removed from the displayed code):
 *   // @hide-start ... // @hide-end   setup the reader does not need to see
 *   // @network                         the snippet makes a real network call (skipped with SNIPPETS_OFFLINE=1)
 * Lines ending in `// => <value>` are checked: the expression on the left must match the value on the right.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { escapeHtml, highlight, type Lang } from "./highlight.ts";

export const SNIPPET_DIR = join(import.meta.dir, "..", "snippets");

export function readSnippet(name: string): string {
  return readFileSync(join(SNIPPET_DIR, `${name}.ts`), "utf8");
}

/** The snippet as the reader sees it: markers and hidden blocks removed. */
export function displaySource(source: string): string {
  const lines: string[] = [];
  let hidden = false;
  for (const line of source.split("\n")) {
    const trimmed = line.trim();
    if (trimmed === "// @hide-start") hidden = true;
    else if (trimmed === "// @hide-end") hidden = false;
    else if (!hidden && trimmed !== "// @network") lines.push(line);
  }
  return lines.join("\n").replace(/^\n+|\n+$/g, "");
}

export interface CodeOptions {
  /** Short label shown above the block, e.g. a file name. */
  readonly label?: string;
}

export function codeBlock(source: string, lang: Lang, options: CodeOptions = {}): string {
  const label = options.label ? `<div class="code-label">${escapeHtml(options.label)}</div>` : "";
  return `<div class="code">${label}<pre class="lang-${lang}" tabindex="0"><code>${highlight(source, lang)}</code></pre></div>`;
}

/** Renders a snippet file from site/snippets/ as a highlighted block. */
export function snippet(name: string, options: CodeOptions = {}): string {
  return codeBlock(displaySource(readSnippet(name)), "ts", options);
}
