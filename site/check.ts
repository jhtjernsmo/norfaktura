/**
 * Checks the built site in site/dist/:
 *   - HTML validity (html-validate)
 *   - every internal link and #fragment resolves
 *   - SEO: one title, description, canonical, Open Graph, Twitter card, JSON-LD, one h1, lang,
 *     unique titles and descriptions, reciprocal hreflang, sitemap and robots.txt
 *   - no emojis
 *   bun check.ts                 after bun build.ts
 *   CHECK_EXTERNAL=1 bun check.ts   also request every external link
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { HtmlValidate } from "html-validate";
import { BASE_PATH, SITE_URL } from "./config.ts";

const DIST = join(import.meta.dir, "dist");
const TITLE_MAX = 60;
const DESC_MIN = 70;
const DESC_MAX = 160;
/** Google Search Console ownership files: one line of text, not a page. */
const SEARCH_CONSOLE_FILE = /^google[0-9a-f]+\.html$/;

interface Finding {
  readonly file: string;
  readonly level: "error" | "warning";
  readonly text: string;
}
const findings: Finding[] = [];
const error = (file: string, text: string): void => void findings.push({ file, level: "error", text });
const warn = (file: string, text: string): void => void findings.push({ file, level: "warning", text });

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return path.endsWith(".html") && !SEARCH_CONSOLE_FILE.test(name) ? [path] : [];
  });
}

const all = (html: string, re: RegExp): RegExpExecArray[] => [...html.matchAll(new RegExp(re, "g"))];
const meta = (html: string, attr: "name" | "property", key: string): string | undefined =>
  new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`).exec(html)?.[1];
const decode = (s: string): string => s.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">");

/** The public URL a dist file is served at. */
function urlOf(file: string): string {
  const rel = relative(DIST, file).replace(/index\.html$/, "");
  return new URL(rel, SITE_URL).href;
}

/** Resolves an href on a page to a file in dist, or undefined when it does not exist. */
function resolveInternal(fromFile: string, href: string): string | undefined {
  const path = href.split("#")[0] ?? "";
  let target: string;
  if (path === "") target = fromFile;
  else if (path.startsWith("/")) {
    if (!path.startsWith(BASE_PATH)) return undefined;
    target = join(DIST, path.slice(BASE_PATH.length));
  } else target = join(dirname(fromFile), path);
  if (existsSync(target) && statSync(target).isFile()) return target;
  const index = join(target, "index.html");
  return existsSync(index) ? index : undefined;
}

const idCache = new Map<string, Set<string>>();
function idsOf(file: string): Set<string> {
  let ids = idCache.get(file);
  if (!ids) {
    ids = new Set(all(readFileSync(file, "utf8"), /\sid="([^"]+)"/).map((m) => m[1] ?? ""));
    idCache.set(file, ids);
  }
  return ids;
}

const externalLinks = new Set<string>();

function checkLinks(file: string, html: string): void {
  for (const m of all(html, /\s(?:href|src)="([^"]+)"/)) {
    const href = decode(m[1] ?? "");
    if (/^(https?:|mailto:)/.test(href)) {
      if (!href.startsWith(SITE_URL)) externalLinks.add(href);
      continue;
    }
    const target = resolveInternal(file, href);
    if (!target) {
      error(file, `broken link: ${href}`);
      continue;
    }
    const fragment = href.split("#")[1];
    if (fragment && !idsOf(target).has(fragment)) error(file, `missing anchor: ${href}`);
  }
}

interface PageInfo {
  readonly file: string;
  readonly url: string;
  readonly title: string;
  readonly description: string;
  readonly hreflang: Map<string, string>;
  readonly noindex: boolean;
}

function checkSeo(file: string, html: string): PageInfo {
  const rel = relative(DIST, file);
  const noindex = /<meta name="robots" content="noindex">/.test(html);
  const titles = all(html, /<title>([^<]*)<\/title>/);
  const title = decode(titles[0]?.[1] ?? "");
  if (titles.length !== 1) error(rel, `expected 1 <title>, found ${titles.length}`);
  if (title.length > TITLE_MAX) warn(rel, `title is ${title.length} characters (> ${TITLE_MAX}): ${title}`);
  const description = decode(meta(html, "name", "description") ?? "");
  if (!description) error(rel, "missing meta description");
  else if (description.length < DESC_MIN || description.length > DESC_MAX) {
    warn(rel, `description is ${description.length} characters (want ${DESC_MIN}-${DESC_MAX})`);
  }
  if (!/^<!doctype html>\n<html lang="(en|nb)">/.test(html)) error(rel, "missing doctype or lang");
  const h1 = all(html, /<h1[\s>]/).length;
  if (h1 !== 1) error(rel, `expected 1 h1, found ${h1}`);
  if (!/<meta name="viewport"/.test(html)) error(rel, "missing viewport");

  const canonical = /<link rel="canonical" href="([^"]+)">/.exec(html)?.[1];
  if (!noindex) {
    if (canonical !== urlOf(file)) error(rel, `canonical ${canonical} should be ${urlOf(file)}`);
    for (const key of ["og:title", "og:description", "og:url", "og:image", "og:type", "og:locale"]) {
      if (!meta(html, "property", key)) error(rel, `missing ${key}`);
    }
    for (const key of ["twitter:card", "twitter:title", "twitter:description", "twitter:image"]) {
      if (!meta(html, "name", key)) error(rel, `missing ${key}`);
    }
    if (meta(html, "property", "og:url") !== canonical) error(rel, "og:url differs from canonical");
    const image = meta(html, "property", "og:image") ?? "";
    if (!image.startsWith(SITE_URL) || !existsSync(join(DIST, image.slice(SITE_URL.length)))) error(rel, `og:image not found: ${image}`);
    const ld = all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    if (ld.length === 0) error(rel, "missing JSON-LD");
    for (const block of ld) {
      try {
        const data = JSON.parse(block[1] ?? "") as { "@context"?: string; "@graph"?: { "@type": string }[] };
        if (data["@context"] !== "https://schema.org") error(rel, "JSON-LD without schema.org context");
        const types = (data["@graph"] ?? []).map((n) => n["@type"]);
        if (types.length === 0) error(rel, "JSON-LD graph is empty");
        if (rel.startsWith("docs/") && !types.includes("BreadcrumbList")) error(rel, "docs page without BreadcrumbList");
      } catch {
        error(rel, "JSON-LD is not valid JSON");
      }
    }
  }
  const hreflang = new Map(all(html, /<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">/).map((m) => [m[1] ?? "", m[2] ?? ""]));
  if (/\p{Extended_Pictographic}/u.test(html.replace(/<script[\s\S]*?<\/script>/g, ""))) error(rel, "contains an emoji");
  return { file: rel, url: urlOf(file), title, description, hreflang, noindex };
}

function checkHreflang(pages: readonly PageInfo[]): void {
  const byUrl = new Map(pages.map((p) => [p.url, p]));
  for (const page of pages) {
    if (page.hreflang.size === 0) continue;
    if (![...page.hreflang.values()].includes(page.url)) error(page.file, "hreflang set does not include the page itself");
    if (!page.hreflang.has("x-default")) error(page.file, "hreflang without x-default");
    for (const [lang, url] of page.hreflang) {
      const other = byUrl.get(url);
      if (!other) error(page.file, `hreflang ${lang} points to a missing page: ${url}`);
      else if (![...other.hreflang.values()].includes(page.url)) error(page.file, `hreflang ${lang} is not reciprocal: ${url}`);
    }
  }
}

function checkUnique(pages: readonly PageInfo[], key: "title" | "description"): void {
  const seen = new Map<string, string>();
  for (const page of pages.filter((p) => !p.noindex)) {
    const first = seen.get(page[key]);
    if (first) error(page.file, `duplicate ${key} (also on ${first})`);
    seen.set(page[key], page.file);
  }
}

function checkSitemap(pages: readonly PageInfo[]): void {
  const sitemap = readFileSync(join(DIST, "sitemap.xml"), "utf8");
  const locs = new Set(all(sitemap, /<loc>([^<]+)<\/loc>/).map((m) => m[1] ?? ""));
  for (const page of pages.filter((p) => !p.noindex)) {
    if (!locs.has(page.url)) error("sitemap.xml", `missing ${page.url}`);
  }
  for (const loc of locs) if (!pages.some((p) => p.url === loc)) error("sitemap.xml", `lists unknown ${loc}`);
  const robots = readFileSync(join(DIST, "robots.txt"), "utf8");
  if (!robots.includes(`Sitemap: ${SITE_URL}sitemap.xml`)) error("robots.txt", "no Sitemap line");
}

async function checkHtml(files: readonly string[]): Promise<void> {
  const validator = new HtmlValidate({
    extends: ["html-validate:recommended"],
    rules: {
      // Inline <code> and long lines are fine; these rules target hand-written markup style.
      "no-inline-style": "off",
      "long-title": "off",
      "no-trailing-whitespace": "off",
      // Lowercase <!doctype html> is valid HTML5.
      "doctype-style": "off",
    },
  });
  for (const file of files) {
    const report = await validator.validateFile(file);
    for (const result of report.results) {
      for (const msg of result.messages) {
        error(relative(DIST, file), `html: ${msg.ruleId} line ${msg.line}: ${msg.message}`);
      }
    }
  }
}

async function checkExternal(): Promise<void> {
  for (const url of [...externalLinks].sort()) {
    try {
      const res = await fetch(url, { method: "GET", redirect: "follow", headers: { "user-agent": "Mozilla/5.0 (link check)" } });
      if (!res.ok) error("external", `${res.status} ${url}`);
    } catch (e) {
      error("external", `${String(e)} ${url}`);
    }
  }
}

const files = htmlFiles(DIST);
const pages = files.map((file) => {
  const html = readFileSync(file, "utf8");
  checkLinks(file, html);
  return checkSeo(file, html);
});
checkHreflang(pages);
checkUnique(pages, "title");
checkUnique(pages, "description");
checkSitemap(pages);
await checkHtml(files);
if (process.env.CHECK_EXTERNAL === "1") await checkExternal();

for (const p of pages) {
  console.log(`${p.noindex ? "noindex " : ""}${p.file}\n  title (${p.title.length}): ${p.title}\n  description (${p.description.length})`);
}
for (const f of findings) console.log(`${f.level.toUpperCase()} ${f.file}: ${f.text}`);
const errors = findings.filter((f) => f.level === "error").length;
console.log(`\n${files.length} pages, ${externalLinks.size} external links${process.env.CHECK_EXTERNAL === "1" ? " (checked)" : ""}, ${errors} errors, ${findings.length - errors} warnings`);
if (errors > 0) process.exit(1);
