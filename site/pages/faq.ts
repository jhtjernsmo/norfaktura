import { BIS_VERSION, NPM_PUBLISHED, REPO_URL, SITE_URL } from "../config.ts";
import type { FaqItem, PageDef } from "../lib/page.ts";
import { SOURCES } from "../lib/sources.ts";

/** Links in answers are absolute so the same HTML works in JSON-LD and on the page. */
function items(link: (path: string) => string): FaqItem[] {
  return [
    {
      question: "Does norfaktura send invoices?",
      answer: `No. It builds and checks EHF documents. Sending goes over the Peppol network through an access point, such as Storecove, Pagero or Maventa. Your code hands the XML to the access point's API.`,
    },
    {
      question: "Who is responsible if an invoice is wrong?",
      answer: `You are. norfaktura is provided as is under the MIT licence, without any warranty, and the authors accept no liability. The business issuing the invoice keeps the bookkeeping duty (bokføringsplikt) and is fully responsible for its invoices, VAT and accounts being correct. Check the results, and ask an accountant or Skatteetaten when in doubt.`,
    },
    {
      question: "Do I need my own Peppol access point?",
      answer: `No. Running an access point needs an agreement with DFØ, the Norwegian Peppol Authority, and Peppol certificates. An invoicing app uses an existing access point instead. See <a href="${SOURCES.anskaffelserPeppol}">anskaffelser.no</a>.`,
    },
    {
      question: "Can I still send a PDF invoice after 1 January 2027?",
      answer: `Only to buyers that are not registered in ELMA or another Peppol SMP. To a registered business buyer you must send an e-invoice. Use <a href="${link("docs/elma/")}">canReceiveEhf</a> to find out which case you are in.`,
    },
    {
      question: "Is the validator a full Peppol Schematron validation?",
      answer: `No. It covers the EN 16931, Peppol and Norwegian rules that catch real mistakes, written in TypeScript. A golden test compares the output with the official Peppol artefacts. The access point's validation has the final word.`,
    },
    {
      question: "Which version of Peppol BIS Billing does it follow?",
      answer: `Peppol BIS Billing ${BIS_VERSION}. Peppol updates the rules about twice a year, and the package will follow with new releases. The version is exported as BIS_VERSION.`,
    },
    {
      question: "What is the difference between EHF and Peppol BIS Billing 3.0?",
      answer: `For invoices and credit notes there is none: EHF Billing 3.0 is the Norwegian name for Peppol BIS Billing 3.0. Norwegian invoices must also pass the rules NO-R-001 (seller VAT number) and NO-R-002 (Foretaksregisteret).`,
    },
    {
      question: "Why are amounts in øre and not kroner?",
      answer: `Integers are exact; floating-point kroner are not. EHF access points compare sums to the øre, so a rounding error of 0.01 kr gets the invoice rejected. Convert with money.toOre("1234,50").`,
    },
    {
      question: "Does it work in the browser?",
      answer: `The main entry point uses no Node APIs, so it can be bundled for the browser. It is tested on Node 20+, Bun and Deno. The ELMA lookup needs DNS NAPTR queries and only runs on the server.`,
    },
    {
      question: "Does a valid org.nr mean the company exists?",
      answer: `No. The check digit only catches typos. To see whether an organisation exists, and its name and status, ask the <a href="${SOURCES.brreg}">Enhetsregisteret API</a> from Brønnøysundregistrene.`,
    },
    {
      question: "Can it read incoming EHF invoices?",
      answer: `Not yet. validate() can check an incoming XML document, but there is no parser into a typed object. Receiving becomes mandatory for everyone in 2030.`,
    },
    {
      question: "Can I use it in a commercial product?",
      answer: `Yes. It is MIT licensed. It contains no OpenPeppol or DFØ files, so there is no other licence to follow. The business that issues an invoice is still responsible for it being correct.`,
    },
    {
      question: "Is it on npm?",
      answer: NPM_PUBLISHED
        ? `Yes: npm install norfaktura. Source and issues are on <a href="${REPO_URL}">GitHub</a>.`
        : `Not yet. Version 0.1 is on <a href="${REPO_URL}">GitHub</a> and will be published to npm as norfaktura. The API may change before 1.0.`,
    },
  ];
}

export const faq: PageDef = {
  path: "faq/",
  lang: "en",
  kind: "faq",
  navLabel: "FAQ",
  title: "FAQ: EHF, Peppol access points and norfaktura",
  h1: "Frequently asked questions",
  description:
    "Answers about norfaktura and EHF: access points, PDF invoices after 2027, Peppol BIS versions, browser support, validation limits and licensing.",
  faq: items((path) => new URL(path, SITE_URL).href),
  body: (ctx) =>
    items(ctx.link)
      .map((item) => `<h2>${item.question}</h2>\n<p>${item.answer}</p>`)
      .join("\n"),
};
