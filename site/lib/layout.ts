/** Renders a PageDef into a full HTML document: head (SEO), header, sidebar, content, footer. */
import { AUTHOR, BASE_PATH, LAST_UPDATED, PORTFOLIO_URL, REPO_URL, SITE_URL, VERSION } from "../config.ts";
import { escapeHtml } from "./highlight.ts";
import { type Breadcrumb, type Ctx, type PageDef, relativeLink, slugify } from "./page.ts";
import { jsonLd } from "./structured-data.ts";

export const SITE_NAME = "norfaktura";
const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

interface NavGroup {
  readonly name: string;
  readonly paths: readonly string[];
}

/** Sidebar order. Also used for previous/next links. */
export const DOCS_NAV: readonly NavGroup[] = [
  { name: "Start here", paths: ["docs/", "docs/getting-started/"] },
  { name: "Modules", paths: ["docs/kid/", "docs/numbers/", "docs/mva/", "docs/ehf/", "docs/validation/", "docs/elma/"] },
  { name: "Background", paths: ["e-invoicing-norway/", "faq/"] },
];

const FLAT_NAV = DOCS_NAV.flatMap((g) => g.paths);

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).href;
}

/** Breadcrumb trail, home first. */
export function breadcrumbs(page: PageDef, byPath: ReadonlyMap<string, PageDef>): Breadcrumb[] {
  if (page.kind === "home" || page.kind === "notfound") return [];
  const trail: Breadcrumb[] = [{ name: "Home", path: "" }];
  if (page.path.startsWith("docs/") && page.path !== "docs/") {
    trail.push({ name: byPath.get("docs/")?.navLabel ?? "Docs", path: "docs/" });
  }
  trail.push({ name: page.navLabel, path: page.path });
  return trail;
}

/** Adds ids to h2 elements and returns the table of contents. */
function withHeadingIds(html: string): { html: string; toc: { id: string; text: string }[] } {
  const toc: { id: string; text: string }[] = [];
  const out = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_all, inner: string) => {
    const id = slugify(inner);
    toc.push({ id, text: inner.replace(/<[^>]+>/g, "") });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html: out, toc };
}

function head(page: PageDef, ctx: Ctx, byPath: ReadonlyMap<string, PageDef>): string {
  const isHome = page.kind === "home";
  const fullTitle = isHome ? page.title : `${page.title} | ${SITE_NAME}`;
  const canonical = absoluteUrl(page.path);
  const image = absoluteUrl(page.ogImage ?? "og.png");
  const locale = page.lang === "nb" ? "nb_NO" : "en_GB";
  const alternate = page.alternate === undefined ? undefined : byPath.get(page.alternate);
  const assets = page.kind === "notfound" ? `${BASE_PATH}` : ctx.link("");
  const robots = page.kind === "notfound" ? '<meta name="robots" content="noindex">' : "";
  const hreflang = alternate
    ? [
        `<link rel="alternate" hreflang="${page.lang}" href="${canonical}">`,
        `<link rel="alternate" hreflang="${alternate.lang}" href="${absoluteUrl(alternate.path)}">`,
        `<link rel="alternate" hreflang="x-default" href="${absoluteUrl(page.lang === "en" ? page.path : alternate.path)}">`,
      ].join("\n")
    : "";
  const ogType = page.kind === "article" || page.kind === "doc" ? "article" : "website";
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(fullTitle)}</title>
<meta name="description" content="${escapeHtml(page.description)}">
${robots}
${page.kind === "notfound" ? "" : `<link rel="canonical" href="${canonical}">`}
${hreflang}
<meta name="author" content="${escapeHtml(AUTHOR)}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#11161c" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${assets}favicon.svg" type="image/svg+xml">
<link rel="icon" href="${assets}favicon.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="${assets}apple-touch-icon.png">
<link rel="stylesheet" href="${assets}style.css">
<link rel="preload" href="${assets}fonts/familjen-grotesk.woff2" as="font" type="font/woff2" crossorigin>
<script src="${assets}site.js" defer></script>
${isHome ? `<script src="${assets}demo.js" type="module"></script>` : ""}
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:title" content="${escapeHtml(page.title)}">
<meta property="og:description" content="${escapeHtml(page.description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:locale" content="${locale}">
${alternate ? `<meta property="og:locale:alternate" content="${alternate.lang === "nb" ? "nb_NO" : "en_GB"}">` : ""}
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="${OG_WIDTH}">
<meta property="og:image:height" content="${OG_HEIGHT}">
<meta property="og:image:alt" content="norfaktura: Norwegian invoicing for TypeScript. KID, MVA, EHF and Peppol BIS Billing 3.0.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(page.title)}">
<meta name="twitter:description" content="${escapeHtml(page.description)}">
<meta name="twitter:image" content="${image}">
<meta name="twitter:image:alt" content="norfaktura: Norwegian invoicing for TypeScript. KID, MVA, EHF and Peppol BIS Billing 3.0.">
${page.kind === "notfound" ? "" : jsonLd(page, breadcrumbs(page, byPath))}`
    .replace(/\n{2,}/g, "\n");
}

function header(page: PageDef, ctx: Ctx): string {
  const no = page.lang === "nb";
  const items: [string, string][] = no
    ? [["docs/getting-started/", "Dokumentasjon (engelsk)"], ["e-invoicing-norway/", "E-faktura 2027 (engelsk)"], ["faq/", "FAQ"]]
    : [["docs/", "Docs"], ["e-invoicing-norway/", "E-invoicing 2027"], ["faq/", "FAQ"]];
  const current = (path: string): string =>
    page.path === path || (path === "docs/" && page.path.startsWith("docs/")) ? ' aria-current="page"' : "";
  const langSwitch = no
    ? `<a href="${ctx.link("")}" hreflang="en" lang="en">English</a>`
    : `<a href="${ctx.link("no/")}" hreflang="nb" lang="nb">Norsk</a>`;
  return `<header class="site-header">
<div class="header-inner">
<a class="wordmark" href="${ctx.link(no ? "no/" : "")}">norfaktura<span class="version">v${VERSION}</span></a>
<nav aria-label="${no ? "Hovedmeny" : "Main"}">
<ul>
${items.map(([path, label]) => `<li><a href="${ctx.link(path)}"${current(path)}>${label}</a></li>`).join("\n")}
<li><a href="${REPO_URL}">GitHub</a></li>
<li class="lang">${langSwitch}</li>
</ul>
</nav>
</div>
</header>`;
}

function sidebar(page: PageDef, ctx: Ctx, byPath: ReadonlyMap<string, PageDef>): string {
  const groups = DOCS_NAV.map((group) => {
    const links = group.paths
      .map((path) => {
        const target = byPath.get(path);
        if (!target) throw new Error(`Sidebar links to missing page ${path}`);
        const cur = path === page.path ? ' aria-current="page"' : "";
        return `<li><a href="${ctx.link(path)}"${cur}>${escapeHtml(target.navLabel)}</a></li>`;
      })
      .join("\n");
    return `<h2 class="side-group">${group.name}</h2>\n<ul>\n${links}\n</ul>`;
  }).join("\n");
  return `<nav class="sidebar" aria-label="Documentation">
<details class="side-toggle" open>
<summary>Documentation</summary>
${groups}
</details>
</nav>`;
}

function breadcrumbHtml(trail: readonly Breadcrumb[], ctx: Ctx): string {
  if (trail.length === 0) return "";
  const items = trail
    .map((c, i) =>
      i === trail.length - 1
        ? `<li><span aria-current="page">${escapeHtml(c.name)}</span></li>`
        : `<li><a href="${ctx.link(c.path)}">${escapeHtml(c.name)}</a></li>`,
    )
    .join("");
  return `<nav class="breadcrumbs" aria-label="Breadcrumb"><ol>${items}</ol></nav>`;
}

function prevNext(page: PageDef, ctx: Ctx, byPath: ReadonlyMap<string, PageDef>): string {
  const i = FLAT_NAV.indexOf(page.path);
  if (i < 0) return "";
  const prev = i > 0 ? byPath.get(FLAT_NAV[i - 1] ?? "") : undefined;
  const next = byPath.get(FLAT_NAV[i + 1] ?? "");
  const link = (p: PageDef | undefined, rel: string, label: string): string =>
    p ? `<a class="pn-${rel}" rel="${rel}" href="${ctx.link(p.path)}"><span>${label}</span>${escapeHtml(p.navLabel)}</a>` : "<span></span>";
  return `<nav class="prev-next" aria-label="Previous and next page">${link(prev, "prev", "Previous")}${link(next, "next", "Next")}</nav>`;
}

function footer(page: PageDef, ctx: Ctx): string {
  const no = page.lang === "nb";
  return `<footer class="site-footer">
<div class="footer-inner">
<p>${no ? `Laget av <a href="${PORTFOLIO_URL}">Jonas Hollund Tjernsmo</a>.` : `Made by <a href="${PORTFOLIO_URL}en/">Jonas Hollund Tjernsmo</a>.`} ${no ? "MIT-lisens. Kildekode på" : "MIT licence. Source on"} <a href="${REPO_URL}">GitHub</a>. ${no ? `<a href="${PORTFOLIO_URL}personvern/">Personvern</a>` : `<a href="${PORTFOLIO_URL}en/privacy/">Privacy</a>`}. ${
    no
      ? "Ikke tilknyttet Skatteetaten, DFØ eller OpenPeppol. Aksesspunktets validering er fasit."
      : "Not affiliated with Skatteetaten, DFØ or OpenPeppol. Your access point's validation has the final word."
  }</p>
<p>${
    no
      ? "Leveres som den er, uten garanti. Du som bruker pakken har hele ansvaret for at fakturaene og regnskapet ditt er riktige og følger regelverket."
      : "Provided as is, without warranty. You are fully responsible for your use of it, including that your invoices and bookkeeping are correct and follow the law."
  }</p>
<p>${no ? "Sist oppdatert" : "Last updated"} <time datetime="${LAST_UPDATED}">${LAST_UPDATED}</time>. <a href="${ctx.link(no ? "" : "no/")}" hreflang="${no ? "en" : "nb"}" lang="${no ? "en" : "nb"}">${no ? "English" : "Norsk"}</a></p>
</div>
</footer>`;
}

export function renderPage(page: PageDef, byPath: ReadonlyMap<string, PageDef>): string {
  const ctx: Ctx = {
    link: page.kind === "notfound" ? (path) => `${BASE_PATH}${path}` : (path) => relativeLink(page.path, path),
  };
  const { html: body, toc } = withHeadingIds(page.body(ctx));
  const h1 = `<h1>${page.h1 ?? escapeHtml(page.title)}</h1>`;
  const docsLike = page.kind === "doc" || page.kind === "article" || page.kind === "faq";
  const tocHtml =
    docsLike && toc.length > 1
      ? `<nav class="toc" aria-label="On this page"><h2 class="toc-title">On this page</h2><ul>${toc
          .map((t) => `<li><a href="#${t.id}">${escapeHtml(t.text)}</a></li>`)
          .join("")}</ul></nav>`
      : "";
  const main = docsLike
    ? `<div class="docs-layout">
${sidebar(page, ctx, byPath)}
<main id="main" class="docs-main">
${breadcrumbHtml(breadcrumbs(page, byPath), ctx)}
<article class="prose">
${h1}
${body}
</article>
${prevNext(page, ctx, byPath)}
</main>
${tocHtml}
</div>`
    : `<main id="main" class="landing">
${body}
</main>`;
  return `<!doctype html>
<html lang="${page.lang}">
<head>
${head(page, ctx, byPath)}
</head>
<body>
<a class="skip" href="#main">${page.lang === "nb" ? "Gå til innhold" : "Skip to content"}</a>
${header(page, ctx)}
${main}
${footer(page, ctx)}
</body>
</html>
`;
}
