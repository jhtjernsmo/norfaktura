import { BIS_VERSION } from "../config.ts";
import type { PageDef } from "../lib/page.ts";
import { demoForm, demoPaper, demoXml } from "../lib/demo-parts.ts";
import { installBox } from "../lib/parts.ts";
import { snippet } from "../lib/snippets.ts";
import { SOURCES } from "../lib/sources.ts";

const MODULES: readonly [path: string, name: string, text: string, call: string][] = [
  ["docs/kid/", "KID", "Generate and check the payment reference a payer types into the bank, with MOD10 or MOD11.", 'kid.generate("1001", "mod10")'],
  ["docs/numbers/", "Account, org.nr and MVA numbers", "Check and format 11-digit account numbers, 9-digit organisation numbers and NO…MVA VAT numbers.", 'orgNumber.check("974760673")'],
  ["docs/mva/", "Money and MVA", "Amounts in whole øre, the 25/15/12/0 % rates, and document totals that always add up.", "vat.addVat(10000, 25)"],
  ["docs/ehf/", "EHF builder", "Invoices and credit notes as Peppol BIS Billing 3.0 UBL XML, with Norwegian defaults built in.", "buildInvoice(input)"],
  ["docs/validation/", "Validator", "EN 16931, Peppol and NO-R rules in TypeScript, with English and Norwegian messages.", "validate(xml)"],
  ["docs/elma/", "ELMA lookup", "Ask the Peppol network whether a Norwegian organisation can receive EHF.", 'canReceiveEhf("974760673")'],
];

export const home: PageDef = {
  path: "",
  lang: "en",
  kind: "home",
  alternate: "no/",
  navLabel: "Home",
  title: "norfaktura: KID, MVA and EHF invoices in TypeScript",
  description:
    "Zero-dependency TypeScript toolkit for Norwegian invoicing: KID, account and org numbers, MVA in øre, and EHF / Peppol BIS 3.0 invoices with validation.",
  body: (ctx) => `
<section class="hero">
<div class="hero-text">
<h1>Norwegian invoicing for TypeScript</h1>
<p class="lead">KID, MVA, organisation numbers and EHF invoices (Peppol BIS Billing 3.0), with no runtime dependencies. Runs on Node 20+, Bun and Deno.</p>
${installBox()}
<p class="hero-links"><a class="button" href="${ctx.link("docs/getting-started/")}">Get started</a></p>
${demoForm("en")}
</div>
${demoPaper("en")}
</section>

${demoXml("The same invoice as EHF", "<p>The package makes the invoice above, right here in your browser. <code>buildInvoice</code> writes the XML, and <code>validate</code> checks it against the EN 16931, Peppol and Norwegian rules.</p>")}

<section class="split">
<div>
<h2>All it takes in code</h2>
<p>Amounts are whole numbers in øre, so the totals always add up. The MVA lines and the Norwegian EHF details are filled in for you.</p>
</div>
${snippet("quickstart", { label: "invoice.ts" })}
</section>

<section class="band">
<h2>From 1 January 2027, a PDF is not enough</h2>
<p>Norwegian businesses that keep accounts must send e-invoices to buyers that are registered in ELMA, the Norwegian Peppol address register. The rules tighten in two more steps.</p>
<ol class="timeline">
<li><time datetime="2027-01-01">1 January 2027</time><p>Send e-invoices to buyers registered in ELMA or another Peppol SMP. A PDF only works for buyers who are not registered.</p></li>
<li><time datetime="2028-01-01">1 January 2028</time><p>The buyer's organisation number must always be on the sales document.</p></li>
<li><time datetime="2030-01-01">1 January 2030</time><p>Everyone must be able to receive e-invoices. EHF and Peppol BIS Billing 3.0 (and their self-billing variants) become the only formats.</p></li>
</ol>
<p class="source">Source: <a href="${SOURCES.skatteetatenEn}">Skatteetaten, Obligation to issue e-invoices from 1 January 2027</a>. <a href="${ctx.link("e-invoicing-norway/")}">Read the full explainer</a>.</p>
</section>

<section>
<h2>What is in the package</h2>
<ul class="modules">
${MODULES.map(([path, name, text, call]) => `<li><h3><a href="${ctx.link(path)}">${name}</a></h3><p>${text}</p><code>${call}</code></li>`).join("\n")}
</ul>
</section>

<section class="two-col">
<div>
<h2>What it does not do</h2>
<ul>
<li>It does not send invoices. Sending goes through your Peppol access point (for example Storecove, Pagero or Maventa).</li>
<li>It is not a full Schematron validation. The access point's validation has the final word.</li>
<li>It is not certified by OpenPeppol, DFØ or anyone else.</li>
<li>It comes with no warranty. You are fully responsible for your invoices and bookkeeping.</li>
<li>It does not read incoming invoices into a data model yet.</li>
</ul>
</div>
<div>
<h2>How it is tested</h2>
<ul>
<li>Targets Peppol BIS Billing ${BIS_VERSION}. A golden test runs generated invoices through the official Peppol validation artefacts with the KoSIT validator.</li>
<li>Unit and property tests for the check digits and the øre arithmetic.</li>
<li>Every code example on this site is run and checked against the packed package.</li>
</ul>
</div>
</section>
`,
};
