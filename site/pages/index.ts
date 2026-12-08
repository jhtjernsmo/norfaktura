/** Every page on the site, in sitemap order. */
import type { PageDef } from "../lib/page.ts";
import { ehfPage } from "./docs-ehf.ts";
import { mvaPage } from "./docs-mva.ts";
import { kidPage, numbersPage } from "./docs-numbers.ts";
import { docsIndex, gettingStarted } from "./docs-start.ts";
import { elmaPage, validationPage } from "./docs-validate-elma.ts";
import { explainer } from "./explainer.ts";
import { faq } from "./faq.ts";
import { home } from "./home.ts";
import { no } from "./no.ts";

const notFound: PageDef = {
  path: "404.html",
  lang: "en",
  kind: "notfound",
  navLabel: "Not found",
  title: "Page not found",
  description: "This page does not exist on the norfaktura site. Go to the documentation, the 2027 e-invoicing explainer or the Norwegian page.",
  body: (ctx) => `
<section class="notfound">
<h1>Page not found</h1>
<p>There is no page at this address. It may have moved.</p>
<ul>
<li><a href="${ctx.link("")}">Home</a></li>
<li><a href="${ctx.link("docs/")}">Documentation</a></li>
<li><a href="${ctx.link("e-invoicing-norway/")}">E-invoicing in Norway 2027–2030</a></li>
<li><a href="${ctx.link("no/")}" hreflang="nb" lang="nb">Norsk</a></li>
</ul>
</section>`,
};

export const PAGES: readonly PageDef[] = [
  home,
  no,
  docsIndex,
  gettingStarted,
  kidPage,
  numbersPage,
  mvaPage,
  ehfPage,
  validationPage,
  elmaPage,
  explainer,
  faq,
  notFound,
];
