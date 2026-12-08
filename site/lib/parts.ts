/** Small HTML partials shared by several pages. */
import { INSTALL_ALTERNATIVES, INSTALL_COMMAND, NPM_PUBLISHED, REPO_URL } from "../config.ts";
import { escapeHtml } from "./highlight.ts";
import { codeBlock } from "./snippets.ts";

/** The install command. The only place pages get it from. */
export function installBox(lang: "en" | "nb" = "en"): string {
  const notice = NPM_PUBLISHED
    ? ""
    : lang === "nb"
      ? `<p class="install-note">Pakken er ikke publisert på npm ennå. Til da: klon <a href="${REPO_URL}">repoet</a> og kjør <code>bun run build</code>.</p>`
      : `<p class="install-note">Not on npm yet. Until the first release, clone the <a href="${REPO_URL}">repository</a> and run <code>bun run build</code>.</p>`;
  return `<div class="install">${codeBlock(INSTALL_COMMAND, "sh")}${notice}</div>`;
}

export function installAlternatives(): string {
  return codeBlock([INSTALL_COMMAND, ...INSTALL_ALTERNATIVES].join("\n"), "sh");
}

/** A table from a header row and body rows. Cells are HTML. */
export function table(head: readonly string[], rows: readonly (readonly string[])[], caption?: string): string {
  const cap = caption ? `<caption>${escapeHtml(caption)}</caption>` : "";
  return `<div class="table-wrap" tabindex="0"><table>${cap}<thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`)
    .join("")}</tbody></table></div>`;
}

export function note(html: string): string {
  return `<aside class="note"><p>${html}</p></aside>`;
}

export function ext(href: string, text: string): string {
  return `<a href="${href}">${text}</a>`;
}

export const c = (text: string): string => `<code>${escapeHtml(text)}</code>`;
