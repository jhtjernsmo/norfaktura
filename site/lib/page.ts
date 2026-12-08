/** Page model and URL helpers shared by the build and the checks. */

export type PageLang = "en" | "nb";
export type PageKind = "home" | "doc" | "article" | "faq" | "notfound";

export interface Breadcrumb {
  readonly name: string;
  readonly path: string;
}

export interface FaqItem {
  readonly question: string;
  /** HTML. Plain text for JSON-LD is derived from it. */
  readonly answer: string;
}

export interface Ctx {
  /** Relative URL from the current page to another site path ("" is home, "docs/kid/" a page). */
  readonly link: (path: string) => string;
}

export interface PageDef {
  /** Site path with trailing slash, "" for home. The 404 page uses "404.html". */
  readonly path: string;
  readonly lang: PageLang;
  readonly kind: PageKind;
  /** <title>, without the site suffix. */
  readonly title: string;
  /** Visible h1. Defaults to `title`. */
  readonly h1?: string;
  readonly description: string;
  /** Label in the sidebar and breadcrumbs. */
  readonly navLabel: string;
  /** Path of the same page in the other language, for hreflang. */
  readonly alternate?: string;
  readonly ogImage?: string;
  readonly datePublished?: string;
  /** Sources cited on the page (Article JSON-LD). */
  readonly citations?: readonly string[];
  readonly faq?: readonly FaqItem[];
  readonly body: (ctx: Ctx) => string;
}

/** Relative link from page `from` to path `to`. Works under any base path. */
export function relativeLink(from: string, to: string): string {
  const [target = "", hash] = to.split("#");
  const depth = from.endsWith("/") ? from.split("/").length - 1 : 0;
  const prefix = "../".repeat(depth);
  const url = `${prefix}${target}` || "./";
  return hash === undefined ? url : `${url}#${hash}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;/g, "")
    .replace(/[æ]/g, "ae").replace(/[ø]/g, "o").replace(/[å]/g, "a")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .replace(/^(\d)/, "h-$1");
}

export function stripTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replaceAll("&amp;", "&").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replaceAll("&nbsp;", " ")
    .replace(/\s+/g, " ")
    .trim();
}
