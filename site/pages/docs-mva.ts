import type { PageDef } from "../lib/page.ts";
import { c, note, table } from "../lib/parts.ts";
import { snippet } from "../lib/snippets.ts";

export const mvaPage: PageDef = {
  path: "docs/mva/",
  lang: "en",
  kind: "doc",
  navLabel: "Money and MVA",
  title: "MVA in TypeScript: øre amounts and totals",
  h1: "Money and MVA",
  description:
    "Norwegian MVA (VAT) in TypeScript with integer øre: the 25, 15, 12 and 0 % rates, adding and removing VAT, rounding and EN 16931 document totals.",
  body: (ctx) => `
<p class="lead">MVA (merverdiavgift) is Norwegian VAT. norfaktura keeps every amount as a whole number of øre, so sums never drift by a fraction of a krone.</p>

<h2>Why øre</h2>
<p>${c("0.1 + 0.2")} is not ${c("0.3")} in JavaScript. On an invoice that shows up as totals that are one øre off, and an access point rejects the document (rules BR-CO-10 to BR-CO-17 compare the sums exactly). Integers in øre are exact. Multiplication with decimal quantities is done with BigInt inside the package and rounded once.</p>

<h2>Convert to and from kroner</h2>
${snippet("money")}
<p>${c("toOre")} accepts a comma or a dot as the decimal sign and rejects more than two decimals in a string. Numbers are rounded to the nearest øre to absorb floating-point noise. ${c("formatAmount")} always gives two decimals and a dot, the form used in the XML.</p>

<h2>Rates</h2>
${table(
  ["Rate", "Used for"],
  [
    ["25 %", "General rate"],
    ["15 %", "Food and drink"],
    ["12 %", "Passenger transport, accommodation, cinema and some other services"],
    ["0 %", "Zero-rated supplies, such as exports"],
  ],
)}

<h2>Add or remove MVA</h2>
<p>${c("addVat")} works from a net amount, ${c("removeVat")} from a gross amount. The three parts always add up: ${c("excl + vat === incl")}.</p>
${snippet("vat")}

<h2>Document totals</h2>
<p>${c("calculateTotals")} does what an EHF invoice needs: line net amounts, VAT per category and rate, and the totals from BT-106 to BT-115. ${c("buildInvoice")} calls it for you; call it yourself to show totals before you build.</p>
${snippet("totals")}
<p>Rounding follows EN 16931: quantity × price is rounded per line, and VAT is calculated once per category and rate, not per line. Both round half away from zero. In the example, 25 % of 999.99 kr is 249.9975 kr, which becomes 250.00 kr.</p>

<h2>Discounts, fees and prepayments</h2>
<p>Allowances (discounts) and charges (fees) can sit on a line or on the whole document. Document-level ones need their own VAT treatment. ${c("prepaidAmount")} is subtracted from the amount due.</p>
${snippet("totals-discount")}

<h2>VAT categories</h2>
<p>EHF uses the EN 16931 category codes (UNCL5305). Pick the category on each line with ${c("vat: { category, rate }")}.</p>
${table(
  ["Category", "Meaning", "Rate", "Needs"],
  [
    [c("S"), "Standard rated", "25, 15 or 12", ""],
    [c("Z"), "Zero rated, for example export", "0", ""],
    [c("E"), "Exempt, for example health care or education", "0", c("exemptionReason")],
    [c("AE"), "Reverse charge", "0", `Buyer VAT number and ${c("exemptionReason")}`],
    [c("O"), "Outside the VAT system, for a seller not registered for MVA", "none", c("exemptionReason")],
  ],
)}
${note(`Lines in different categories or with different exemption reasons get their own VAT subtotal. The <a href="${ctx.link("docs/validation/")}">validator</a> checks the BR-S, BR-Z, BR-E, BR-AE and BR-O rules for each category.`)}

<h2>API</h2>
${table(
  ["Function", "Returns"],
  [
    [c("money.toOre(kroner)"), "Øre as an integer. Throws on invalid input."],
    [c("money.formatAmount(ore)"), c('"1234.50"')],
    [c("vat.addVat(excl, rate)"), c("{ excl, vat, incl }")],
    [c("vat.removeVat(incl, rate)"), c("{ excl, vat, incl }")],
    [c("vat.vatAmount(excl, rate)"), "VAT in øre, rounded half away from zero"],
    [c("vat.RATES"), c("{ standard: 25, food: 15, low: 12, zero: 0 }")],
    [c("calculateTotals(input)"), "Line amounts, VAT subtotals and BT-106 to BT-115"],
    [c("lineNetAmount(line)"), "Net amount of one line (BT-131)"],
  ],
)}
`,
};
