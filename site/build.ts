/**
 * Builds the static site into site/dist/.
 *   bun build.ts                         for https://jhtjernsmo.github.io/norfaktura/
 *   SITE_URL=https://example.org/ bun build.ts   for another address
 */
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { LAST_UPDATED, SITE_URL } from "./config.ts";
import { absoluteUrl, renderPage } from "./lib/layout.ts";
import type { PageDef } from "./lib/page.ts";
import { PAGES } from "./pages/index.ts";

export const DIST = join(import.meta.dir, "dist");
const STATIC = join(import.meta.dir, "static");

function outputFile(page: PageDef): string {
  return page.path.endsWith(".html") ? join(DIST, page.path) : join(DIST, page.path, "index.html");
}

function sitemap(pages: readonly PageDef[], byPath: ReadonlyMap<string, PageDef>): string {
  const entries = pages
    .filter((p) => p.kind !== "notfound")
    .map((p) => {
      const alt = p.alternate === undefined ? undefined : byPath.get(p.alternate);
      const links = alt
        ? [
            `<xhtml:link rel="alternate" hreflang="${p.lang}" href="${absoluteUrl(p.path)}"/>`,
            `<xhtml:link rel="alternate" hreflang="${alt.lang}" href="${absoluteUrl(alt.path)}"/>`,
            `<xhtml:link rel="alternate" hreflang="x-default" href="${absoluteUrl(p.lang === "en" ? p.path : alt.path)}"/>`,
          ].map((l) => `    ${l}`).join("\n")
        : "";
      return `  <url>\n    <loc>${absoluteUrl(p.path)}</loc>\n    <lastmod>${LAST_UPDATED}</lastmod>${links ? `\n${links}` : ""}\n  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries}
</urlset>
`;
}

function robots(): string {
  return `User-agent: *
Allow: /

Sitemap: ${absoluteUrl("sitemap.xml")}
`;
}

/** Bundles the package and the example invoice for the browser. */
async function bundleDemo(): Promise<void> {
  const result = await Bun.build({ entrypoints: [join(import.meta.dir, "demo.ts")], outdir: DIST, target: "browser", minify: true });
  if (!result.success) throw new AggregateError(result.logs, "Could not bundle demo.ts");
}

export async function build(): Promise<number> {
  const byPath = new Map(PAGES.map((p) => [p.path, p]));
  if (byPath.size !== PAGES.length) throw new Error("Two pages share a path");
  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });
  if (existsSync(STATIC)) cpSync(STATIC, DIST, { recursive: true });
  await bundleDemo();
  for (const page of PAGES) {
    const file = outputFile(page);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, renderPage(page, byPath));
  }
  writeFileSync(join(DIST, "sitemap.xml"), sitemap(PAGES, byPath));
  writeFileSync(join(DIST, "robots.txt"), robots());
  // GitHub Pages: serve files as they are, without Jekyll.
  writeFileSync(join(DIST, ".nojekyll"), "");
  return PAGES.length;
}

if (import.meta.main) {
  const count = await build();
  console.log(`Built ${count} pages for ${SITE_URL} into ${DIST}`);
}
