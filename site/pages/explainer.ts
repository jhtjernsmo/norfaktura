import type { PageDef } from "../lib/page.ts";
import { c, note, table } from "../lib/parts.ts";
import { SOURCES } from "../lib/sources.ts";

const CITED = [
  SOURCES.skatteetatenEn,
  SOURCES.skatteetatenNo,
  SOURCES.regulation,
  SOURCES.act,
  SOURCES.prop44,
  SOURCES.innst262,
  SOURCES.skatteetatenDispensation,
  SOURCES.b2gRegulation,
  SOURCES.anskaffelserPeppol,
  SOURCES.peppolNorway,
];

export const explainer: PageDef = {
  path: "e-invoicing-norway/",
  lang: "en",
  kind: "article",
  navLabel: "E-invoicing in Norway 2027–2030",
  title: "E-invoicing in Norway 2027–2030: what changes",
  h1: "E-invoicing in Norway 2027–2030",
  description:
    "Norway's B2B e-invoice duty starts 1 January 2027. What the law requires in 2027, 2028 and 2030, who is exempt and which formats count.",
  datePublished: "2026-12-08",
  citations: CITED,
  body: (ctx) => `
<p class="lead">Norway is moving from PDF invoices to structured e-invoices between businesses in three steps, starting 1 January 2027. This page sums up what the rules say, based on Skatteetaten (the Norwegian Tax Administration) and the legal texts, and what they mean if you build software that sends invoices.</p>

<h2>The timeline</h2>
${table(
  ["Date", "What changes"],
  [
    [`<time datetime="2027-01-01">1 January 2027</time>`, "Businesses with a bookkeeping duty must send e-invoices to other businesses with a bookkeeping duty, when the buyer is registered in ELMA or another Peppol SMP. Buyers can demand EHF/Peppol invoices."],
    [`<time datetime="2028-01-01">1 January 2028</time>`, "The buyer's organisation number must always be on the sales document."],
    [`<time datetime="2030-01-01">1 January 2030</time>`, "Every business with a bookkeeping duty must be able to receive e-invoices and must keep its books in an electronic accounting system. Only EHF and Peppol BIS formats count as e-invoices."],
  ],
)}
<p>Source: <a href="${SOURCES.skatteetatenEn}">Skatteetaten, Obligation to issue e-invoices from 1 January 2027</a> (<a href="${SOURCES.skatteetatenNo}" hreflang="nb">Norwegian version</a>).</p>

<h2>What changes on 1 January 2027</h2>
<p>A business that sells goods or services to another business must send an e-invoice when both have a bookkeeping duty (bokføringsplikt) and the buyer is registered in ELMA, the Norwegian Peppol address register, or in another register (SMP) approved by the Peppol network.</p>
<p>A PDF does not meet the requirement. You can only send a PDF when the buyer is not registered. Accounting systems and online invoicing services can usually check the registration automatically. In code, that check is a <a href="${ctx.link("docs/elma/")}">lookup in the Peppol SML and SMP</a>.</p>
<p>The duty runs both ways: from the same date a buyer with a bookkeeping duty can demand EHF/Peppol invoices from its suppliers, as long as the buyer is registered as a receiver.</p>

<h2>Who is exempt</h2>
<ul>
<li>Businesses with a turnover of at most NOK 50,000 in a calendar year only have to send e-invoices if their invoicing system can already do it. This mainly applies to sole proprietorships.</li>
<li>Financial institutions, insurance companies and pension undertakings, for certain types of sales documents.</li>
<li>Skatteetaten can grant a time-limited exemption in special cases, for example when the business has decided to wind up by 30 June 2027. See <a href="${SOURCES.skatteetatenDispensation}">the conditions for an exemption</a>.</li>
</ul>
<p>Sales to consumers (B2C) are not covered.</p>

<h2>Which formats count</h2>
<p>From 1 January 2030 an e-invoice must use one of these formats:</p>
<ul>
<li>EHF Fakturering version 3.0 or newer</li>
<li>Peppol BIS Billing version 3.0 or newer</li>
<li>EHF Selvfakturering (self-billing) version 3.0 or newer</li>
<li>Peppol BIS Self-Billing version 3.0 or newer</li>
</ul>
<p>From 2027 to 2030, other electronic formats such as EDIFACT and E2B are allowed when seller and buyer have agreed on them. If the buyer demands EHF/Peppol BIS Billing, the seller must use it.</p>
${note(`For invoices, EHF and Peppol BIS Billing 3.0 are the same format. EHF is the name DFØ (the Norwegian Agency for Public and Financial Management) uses for it. A Norwegian invoice must also pass the two Norway-specific Peppol rules, NO-R-001 and NO-R-002. See <a href="${ctx.link("docs/validation/")}">Validation</a>.`)}

<h2>1 January 2028: the buyer's org.nr</h2>
<p>From 2028 the buyer's organisation number must always be on the sales document. In an EHF invoice it is the buyer's Peppol endpoint (scheme ${c("0192")}) and legal entity ID. Invoicing systems that let the user leave it out need to make it required.</p>

<h2>1 January 2030: everyone receives</h2>
<p>From 2030 every business with a bookkeeping duty must be able to receive e-invoices and must use an electronic accounting system. Until 31 December 2029 an online invoicing service is enough for sending; from 2030 it must be an accounting system that both sends and receives.</p>

<h2>Sending and receiving in practice</h2>
<ul>
<li>E-invoices travel over the Peppol network through access points. Most businesses use one through their accounting system. Software that issues invoices itself connects to an access point provider's API.</li>
<li>To receive e-invoices, a business must be registered in ELMA or another SMP. It cannot register itself; a system provider does it.</li>
<li>Norway's Peppol Authority is DFØ. Running your own access point needs an agreement with DFØ and Peppol certificates. A library or an invoicing app does not need that: it hands the XML to an access point. Source: <a href="${SOURCES.anskaffelserPeppol}">anskaffelser.no on Peppol</a>.</li>
</ul>

<h2>What it means for your software</h2>
<p>If your product issues invoices to Norwegian businesses and does not run on an accounting system that sends EHF for you, you need to:</p>
<ol>
<li>Check whether each business buyer is in ELMA before you send. With norfaktura: <a href="${ctx.link("docs/elma/")}">${c("canReceiveEhf")}</a>.</li>
<li>Build the invoice as Peppol BIS Billing 3.0 UBL XML with correct totals: <a href="${ctx.link("docs/ehf/")}">${c("buildInvoice")}</a>.</li>
<li>Validate it before sending: <a href="${ctx.link("docs/validation/")}">${c("validate")}</a>.</li>
<li>Send it through an access point, and keep the PDF route for buyers that are not registered.</li>
<li>Make the buyer's organisation number required before 2028.</li>
<li>Plan for receiving e-invoices before 2030 if your product also handles purchases.</li>
</ol>

<h2>Public sector buyers</h2>
<p>This is not new for sales to the public sector. Since 2019, a regulation on electronic invoicing in public procurement (<a href="${SOURCES.b2gRegulation}">FOR-2019-04-01-444</a>) has required suppliers to send EHF to state and municipal buyers in procurements covered by it. According to <a href="${SOURCES.peppolNorway}">OpenPeppol's country profile for Norway</a>, about half of Norway's B2B and B2G invoices already go over EHF/Peppol.</p>

<h2>Legal sources</h2>
<ul class="sources">
<li><a href="${SOURCES.act}">Lov 19. juni 2026 nr. 39</a>: the act amending the Bookkeeping Act (mandatory digital bookkeeping and e-invoicing). Lovdata, in Norwegian.</li>
<li><a href="${SOURCES.regulation}">Forskrift 29. september 2026 nr. 1933</a>: the amendment to the Bookkeeping Regulations. See § 1-2 (low turnover), § 5-2-9 second paragraph (formats) and part II (transition). Lovdata, in Norwegian.</li>
<li><a href="${SOURCES.prop44}">Prop. 44 L (2025–2026)</a>: the government bill, which moved the sending duty to 2027. Regjeringen, in Norwegian.</li>
<li><a href="${SOURCES.innst262}">Innst. 262 L (2025–2026)</a>: the finance committee's recommendation to the Storting. PDF, in Norwegian.</li>
<li><a href="${SOURCES.skatteetatenEn}">Skatteetaten: Obligation to issue e-invoices from 1 January 2027</a>.</li>
</ul>
<p class="disclaimer">This page is a summary for developers, not legal advice. Sources checked on <time datetime="2026-12-08">8 December 2026</time>. When in doubt, Skatteetaten and the legal texts have the final word.</p>
`,
};
