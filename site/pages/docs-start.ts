import { BIS_VERSION, REPO_URL } from "../config.ts";
import type { PageDef } from "../lib/page.ts";
import { c, installAlternatives, installBox, note, table } from "../lib/parts.ts";
import { snippet } from "../lib/snippets.ts";

export const docsIndex: PageDef = {
  path: "docs/",
  lang: "en",
  kind: "doc",
  navLabel: "Overview",
  title: "norfaktura documentation",
  h1: "Documentation",
  description:
    "Reference for norfaktura: KID, account and organisation numbers, MVA in øre, the EHF / Peppol BIS 3.0 builder, the validator and the ELMA lookup.",
  body: (ctx) => `
<p class="lead">norfaktura has two entry points. ${c("norfaktura")} holds everything that works offline. ${c("norfaktura/elma")} holds the network lookup, so importing the main entry point never touches the network.</p>
<h2>Modules</h2>
${table(
  ["Page", "Exports", "Use it for"],
  [
    [`<a href="${ctx.link("docs/kid/")}">KID</a>`, c("kid"), "Payment reference numbers with MOD10 or MOD11"],
    [`<a href="${ctx.link("docs/numbers/")}">Numbers</a>`, `${c("accountNumber")}, ${c("orgNumber")}, ${c("vatNumber")}`, "Form validation and formatting"],
    [`<a href="${ctx.link("docs/mva/")}">Money and MVA</a>`, `${c("money")}, ${c("vat")}, ${c("calculateTotals")}`, "Amounts in øre, VAT and document totals"],
    [`<a href="${ctx.link("docs/ehf/")}">EHF builder</a>`, `${c("buildInvoice")}, ${c("buildCreditNote")}`, "Peppol BIS Billing 3.0 UBL XML"],
    [`<a href="${ctx.link("docs/validation/")}">Validation</a>`, `${c("validate")}, ${c("NorfakturaValidationError")}`, "Rule checks on input and on XML"],
    [`<a href="${ctx.link("docs/elma/")}">ELMA lookup</a>`, `${c("canReceiveEhf")} from ${c("norfaktura/elma")}`, "Can the buyer receive EHF?"],
  ],
)}
<h2>Conventions</h2>
<ul>
<li>Amounts are integers in øre (1 krone = 100 øre). ${c("120000")} is 1 200 kr.</li>
<li>${c("check()")} and ${c("parse()")} return a result object and never throw. ${c("format()")} and ${c("generate()")} throw a ${c("NorfakturaError")} on invalid input.</li>
<li>Every error carries an English ${c("message")} and a Norwegian (bokmål) ${c("messageNo")}.</li>
<li>Dates are strings in ${c("YYYY-MM-DD")} form.</li>
<li>The package targets Peppol BIS Billing ${BIS_VERSION}. Exported as ${c("BIS_VERSION")}.</li>
</ul>
<h2>Background</h2>
<ul>
<li><a href="${ctx.link("e-invoicing-norway/")}">E-invoicing in Norway 2027–2030</a>: the legal timeline, with sources.</li>
<li><a href="${ctx.link("faq/")}">FAQ</a>: access points, browsers, licences and limits.</li>
<li><a href="${REPO_URL}">Source code and issues on GitHub</a>.</li>
</ul>
`,
};

export const gettingStarted: PageDef = {
  path: "docs/getting-started/",
  lang: "en",
  kind: "doc",
  navLabel: "Getting started",
  title: "Getting started: your first EHF invoice",
  h1: "Getting started",
  description:
    "Install norfaktura, build an EHF invoice (Peppol BIS Billing 3.0) in TypeScript, check that the buyer is in ELMA and hand the XML to your access point.",
  body: (ctx) => `
<p class="lead">This page takes you from install to an EHF invoice that is ready for your Peppol access point.</p>
<h2>Install</h2>
${installBox()}
<p>Other package managers:</p>
${installAlternatives()}
<p>Requirements: Node 20 or newer, Bun or Deno. The package is ESM only and ships its own type declarations. It has no runtime dependencies.</p>

<h2>Build an invoice</h2>
<p>${c("buildInvoice")} takes a typed object and returns UBL 2.1 XML as a string. Prices are net, in øre. The input is validated first; nothing is built from invalid data.</p>
${snippet("quickstart")}
<p>The seller here is an AS registered for MVA, so the XML gets the VAT number ${c("NO123456785MVA")} and the text ${c("Foretaksregisteret")}. The KID goes into ${c("PaymentID")} and the account number into ${c("PayeeFinancialAccount")}. See <a href="${ctx.link("docs/ehf/")}">EHF builder</a> for every field.</p>

<h2>Check that the buyer can receive EHF</h2>
<p>From 2027 you must send an e-invoice when the buyer is registered in ELMA. The lookup lives in its own entry point because it uses DNS and HTTP.</p>
${snippet("elma-pdf-fallback")}
<p>More in <a href="${ctx.link("docs/elma/")}">ELMA lookup</a>.</p>

<h2>Send through your access point</h2>
<p>norfaktura builds and checks the document. An access point carries it over the Peppol network. Each provider has its own API, but most take the XML in a POST request:</p>
${snippet("send-ehf")}

<h2>Handle invalid input</h2>
<p>When the input breaks a rule, ${c("buildInvoice")} throws a ${c("NorfakturaValidationError")}. ${c("error.result")} lists every problem, not only the first, each with a rule ID and a path into your input.</p>
${snippet("ehf-errors")}
${note(`Warnings such as ${c("NO-R-002")} do not stop the build. Fatal errors do. See <a href="${ctx.link("docs/validation/")}">Validation</a>.`)}

<h2>Next steps</h2>
<ul>
<li><a href="${ctx.link("docs/mva/")}">Money and MVA</a>: how amounts and rounding work.</li>
<li><a href="${ctx.link("docs/kid/")}">KID</a>: MOD10 or MOD11, and how to check payments.</li>
<li><a href="${ctx.link("e-invoicing-norway/")}">E-invoicing in Norway 2027–2030</a>: what the law requires and when.</li>
</ul>
`,
};
