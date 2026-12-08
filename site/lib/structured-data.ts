/** JSON-LD for each page type. */
import { AUTHOR, LAST_UPDATED, LICENSE, PACKAGE_NAME, REPO_URL, SITE_URL, VERSION } from "../config.ts";
import { type Breadcrumb, type PageDef, stripTags } from "./page.ts";

const author = { "@type": "Person", name: AUTHOR, url: "https://github.com/jhtjernsmo" };
const url = (path: string): string => new URL(path, SITE_URL).href;

function softwareSourceCode(page: PageDef): object {
  return {
    "@type": "SoftwareSourceCode",
    "@id": `${SITE_URL}#software`,
    name: PACKAGE_NAME,
    description: page.description,
    url: SITE_URL,
    codeRepository: REPO_URL,
    programmingLanguage: { "@type": "ComputerLanguage", name: "TypeScript" },
    runtimePlatform: ["Node.js 20+", "Bun", "Deno"],
    license: `https://spdx.org/licenses/${LICENSE}.html`,
    version: VERSION,
    author,
    keywords: "EHF, Peppol BIS Billing 3.0, e-invoice, KID, MVA, organisasjonsnummer, kontonummer, ELMA, UBL, EN 16931",
    inLanguage: page.lang,
  };
}

function website(): object {
  return { "@type": "WebSite", "@id": `${SITE_URL}#website`, name: PACKAGE_NAME, url: SITE_URL, inLanguage: ["en", "nb"] };
}

function breadcrumbList(trail: readonly Breadcrumb[]): object {
  return {
    "@type": "BreadcrumbList",
    itemListElement: trail.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: url(c.path) })),
  };
}

function article(page: PageDef, type: "TechArticle" | "Article"): object {
  return {
    "@type": type,
    headline: page.h1 === undefined ? page.title : stripTags(page.h1),
    description: page.description,
    url: url(page.path),
    mainEntityOfPage: url(page.path),
    inLanguage: page.lang,
    datePublished: page.datePublished ?? LAST_UPDATED,
    dateModified: LAST_UPDATED,
    author,
    image: url(page.ogImage ?? "og.png"),
    ...(page.citations ? { citation: page.citations } : {}),
    isPartOf: { "@id": `${SITE_URL}#website` },
    about: { "@id": `${SITE_URL}#software` },
  };
}

function faqPage(page: PageDef): object {
  return {
    "@type": "FAQPage",
    url: url(page.path),
    inLanguage: page.lang,
    mainEntity: (page.faq ?? []).map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: stripTags(item.answer) },
    })),
  };
}

export function structuredData(page: PageDef, trail: readonly Breadcrumb[]): object[] {
  switch (page.kind) {
    case "home":
      return [website(), softwareSourceCode(page)];
    case "doc":
      return [article(page, "TechArticle"), breadcrumbList(trail)];
    case "article":
      return [article(page, "Article"), breadcrumbList(trail)];
    case "faq":
      return [faqPage(page), breadcrumbList(trail)];
    default:
      return [];
  }
}

export function jsonLd(page: PageDef, trail: readonly Breadcrumb[]): string {
  const graph = structuredData(page, trail);
  if (graph.length === 0) return "";
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("<", "\\u003c");
  return `<script type="application/ld+json">${json}</script>`;
}
