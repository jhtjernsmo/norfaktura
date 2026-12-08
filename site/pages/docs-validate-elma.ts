import { BIS_VERSION } from "../config.ts";
import type { PageDef } from "../lib/page.ts";
import { c, note, table } from "../lib/parts.ts";
import { snippet } from "../lib/snippets.ts";
import { SOURCES } from "../lib/sources.ts";

export const validationPage: PageDef = {
  path: "docs/validation/",
  lang: "en",
  kind: "doc",
  navLabel: "Validation",
  title: "Validate EHF and Peppol BIS 3.0 invoices",
  h1: "Validation",
  description:
    "Check EHF invoices against EN 16931, Peppol and the Norwegian NO-R-001 and NO-R-002 rules in TypeScript, before building and after, with Norwegian messages.",
  body: (ctx) => `
<p class="lead">${c("validate")} checks an invoice before you build it (typed input) or after (an XML string). It returns every problem it finds, each with a rule ID, a path and messages in English and Norwegian.</p>

<h2>Validate input before building</h2>
${snippet("validate-input")}
<p>${c("buildInvoice")} runs the same check and throws a ${c("NorfakturaValidationError")} when ${c("valid")} is false. Call ${c("validate")} yourself to show the problems in a form before the user submits. For a credit note, pass ${c('{ kind: "creditNote" }')}.</p>

<h2>Validate XML</h2>
<p>Pass a string to check finished XML, for example a document from another system or one you have stored. The check covers well-formedness, the BIS identifiers, required elements, empty elements, dates, currency codes, NO-R-001, NO-R-002 and the sums.</p>
${snippet("validate-xml")}

<h2>The result</h2>
${table(
  ["Field", "Meaning"],
  [
    [c("valid"), `${c("true")} when there are no fatal errors. Warnings do not make a document invalid.`],
    [c("errors[]"), `Fatal problems. An access point rejects the document.`],
    [c("warnings[]"), `Problems worth fixing that do not stop the document, such as a missing ${c("Foretaksregisteret")} (NO-R-002).`],
    [c("ruleId"), `${c("BR-*")} (EN 16931), ${c("PEPPOL-EN16931-*")} (Peppol), ${c("NO-R-*")} (Norway) or ${c("NF-*")} (checks of our own).`],
    [c("path"), `Where the problem is: ${c("lines[2].vat.rate")} in input, ${c("/Invoice/cbc:ID")} in XML.`],
    [`${c("message")}, ${c("messageNo")}`, "English and Norwegian (bokmål) text."],
  ],
)}

<h2>Rules checked on input</h2>
<ul>
<li>Mandatory fields, BR-02 to BR-27.</li>
<li>PEPPOL-EN16931-R003 (buyer or order reference), R010, R020 and F001.</li>
<li>Allowances and charges, BR-31 to BR-44.</li>
<li>VAT categories S, Z, E, AE and O: the BR-S, BR-Z, BR-E, BR-AE and BR-O rules.</li>
<li>BR-CO-25: a due date or payment terms when an amount is due. This check needs the totals, so it runs only once every other input rule passes.</li>
<li>NO-R-001: a Norwegian seller registered for MVA must have the VAT number ${c("NO<orgnr>MVA")}.</li>
<li>NO-R-002: AS, ASA and NUF must show ${c("Foretaksregisteret")}. A warning.</li>
<li>${c("NF-*")}: check digits for KID, account number and org.nr, IBAN format, whole øre amounts.</li>
</ul>

${note(`This is not a full Schematron validation. It covers the rules that catch real mistakes, written in TypeScript so the package stays free of dependencies and redistributes no OpenPeppol files. A golden test compares generated documents with the official BIS ${BIS_VERSION} artefacts. Your access point's validation has the final word.`)}

<h2>NO-R-001 and NO-R-002</h2>
<p>Peppol BIS Billing 3.0 has two rules that only apply to Norwegian sellers. NO-R-001 is fatal: the seller's VAT identifier must be ${c("NO")}, a valid org.nr and ${c("MVA")}. NO-R-002 is a warning: the invoice should carry the text ${c("Foretaksregisteret")} for the seller, which the Register of Business Enterprises Act (foretaksregisterloven § 10-2) requires from AS, ASA and NUF. In norfaktura, ${c("vatRegistered")} and ${c("foretaksregisteret")} on the seller take care of both. More on the format in the <a href="${ctx.link("docs/ehf/")}">EHF builder</a>.</p>
`,
};

export const elmaPage: PageDef = {
  path: "docs/elma/",
  lang: "en",
  kind: "doc",
  navLabel: "ELMA lookup",
  title: "ELMA lookup in Node: can the buyer receive EHF?",
  h1: "ELMA lookup",
  description:
    "Check in Node, Bun or Deno whether a Norwegian organisation number can receive EHF invoices, by asking the Peppol SML and the ELMA SMP. No API key needed.",
  body: (ctx) => `
<p class="lead">ELMA (elektronisk mottakeradresseregister) is the Norwegian Peppol address register. From 1 January 2027 you must send an e-invoice to a buyer registered there. ${c("canReceiveEhf")} tells you whether that is the case.</p>

<h2>Look up an organisation</h2>
${snippet("elma-live")}
<p>The lookup is public and needs no API key or certificate. It lives in ${c("norfaktura/elma")} so that the main entry point never touches the network.</p>

<h2>Pick EHF or PDF</h2>
<p>A buyer that is not registered can still get a PDF. When the lookup itself fails, retry later instead of falling back to PDF: the buyer may well be registered.</p>
${snippet("elma-pdf-fallback")}

<h2>The result</h2>
${table(
  ["Field", "Meaning"],
  [
    [c("canReceive"), "The organisation accepts Peppol BIS Billing 3.0 invoices."],
    [c("registered"), "The organisation is in the Peppol SML and its SMP."],
    [c("invoice"), "Invoices are accepted. Same as canReceive."],
    [c("creditNote"), "Credit notes are accepted."],
    [c("participantId"), `The Peppol ID, ${c("0192:<orgnr>")}.`],
    [c("smpUrl"), "The SMP that holds the registration, usually ELMA."],
    [c("documentTypes"), "Every document type ID the organisation has registered."],
  ],
)}

<h2>How it works</h2>
<ol>
<li>The participant ID ${c("0192:974760673")} is hashed with SHA-256 and base32-encoded.</li>
<li>A DNS NAPTR query for that hash under ${c("sml.prod.tech.peppol.org")} returns the address of the SMP, for Norwegian organisations usually ${c("https://smp.elma-smp.no/")}.</li>
<li>The SMP lists the document types the organisation accepts. The lookup checks for the BIS Billing 3.0 invoice and credit note.</li>
</ol>
<p>The SMP address comes from DNS, so it is treated as untrusted: only public http(s) host names are followed, redirects are refused and responses are capped at 2 MB. No calls happen on import, and nothing is logged.</p>

<h2>Errors</h2>
<p>An invalid org.nr throws a ${c("NorfakturaError")} before any network call. A failed lookup throws an ${c("ElmaLookupError")}:</p>
${table(
  ["Code", "When"],
  [
    [c("TIMEOUT"), `DNS and HTTP took longer than ${c("timeoutMs")} (default 5000 ms) together.`],
    [c("DNS_ERROR"), "The DNS query failed for another reason than a missing record."],
    [c("NO_SMP_RECORD"), "The SML answered, but with no usable SMP address."],
    [c("SMP_ERROR"), "The SMP could not be reached, answered with an error or a redirect."],
    [c("INVALID_SMP_RESPONSE"), "The SMP answer was not valid XML or too large."],
  ],
)}

<h2>Test without network</h2>
<p>Pass your own DNS resolver and ${c("fetch")} to test the code around the lookup.</p>
${snippet("elma-offline")}

<h2>Runtimes</h2>
<p>The lookup needs DNS NAPTR queries, which it gets from ${c("node:dns")}. That works in Node, Bun and Deno, but not in a browser. In a browser app, run the lookup on your server. Background on Peppol in Norway: <a href="${SOURCES.anskaffelserPeppol}">anskaffelser.no</a>. Legal context: <a href="${ctx.link("e-invoicing-norway/")}">E-invoicing in Norway 2027–2030</a>.</p>
`,
};
