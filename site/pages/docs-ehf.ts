import { buildInvoice, kid } from "../../src/index.ts";
import { BIS_VERSION } from "../config.ts";
import type { PageDef } from "../lib/page.ts";
import { c, note, table } from "../lib/parts.ts";
import { codeBlock, snippet } from "../lib/snippets.ts";
import { SOURCES } from "../lib/sources.ts";

/** The quickstart invoice, built at site build time so the XML shown is real output. */
function sampleXml(): string {
  return buildInvoice({
    number: "2026-1001",
    issueDate: "2026-11-17",
    dueDate: "2026-12-01",
    buyerReference: "Kari Nordmann",
    seller: {
      name: "Fjordlys AS", orgNumber: "123456785", vatRegistered: true, foretaksregisteret: true,
      address: { street: "Storgata 1", postalCode: "0155", city: "Oslo" },
    },
    buyer: { name: "Kunde AS", orgNumber: "974760673", address: { city: "Oslo" } },
    payment: { kid: kid.generate("1001", "mod10"), accountNumber: "1234.56.78903" },
    lines: [{ name: "Consulting", quantity: 7.5, unitCode: "HUR", unitPrice: 120000, vat: { category: "S", rate: 25 } }],
  });
}

const row = (field: string, text: string): string[] => [c(field), text];

export const ehfPage: PageDef = {
  path: "docs/ehf/",
  lang: "en",
  kind: "doc",
  navLabel: "EHF builder",
  title: "EHF invoice builder for TypeScript (BIS 3.0)",
  h1: "EHF invoice builder",
  description:
    "Build EHF invoices and credit notes as Peppol BIS Billing 3.0 UBL XML in TypeScript, with org.nr, NO…MVA, Foretaksregisteret, KID and account number built in.",
  body: (ctx) => {
    const xml = sampleXml();
    return `
<p class="lead">EHF is the Norwegian name for Peppol BIS Billing 3.0, the UBL 2.1 invoice format used on the Peppol network. ${c("buildInvoice")} and ${c("buildCreditNote")} turn a typed object into that XML.</p>

<h2>A complete invoice</h2>
${snippet("ehf-invoice")}
<p>The input is validated before anything is built. On a broken rule you get a ${c("NorfakturaValidationError")} that lists every problem (see <a href="${ctx.link("docs/validation/")}">Validation</a>).</p>

<h2>The XML it produces</h2>
<p>This is the output for the invoice on the <a href="${ctx.link("docs/getting-started/")}">Getting started</a> page, generated when this site was built.</p>
<details class="xml-sample">
<summary>Show the XML (${xml.split("\n").length} lines)</summary>
${codeBlock(xml, "xml", { label: "2026-1001.xml" })}
</details>

<h2>Norwegian defaults</h2>
<ul>
<li>${c("CustomizationID")} and ${c("ProfileID")} for Peppol BIS Billing 3.0.</li>
<li>Peppol endpoints use scheme ${c("0192")}, the Norwegian org.nr.</li>
<li>${c("vatRegistered: true")} adds the seller VAT number ${c("NO<orgnr>MVA")} (rule NO-R-001).</li>
<li>${c("foretaksregisteret: true")} adds the text ${c("Foretaksregisteret")} (rule NO-R-002). AS, ASA and NUF must show it on invoices.</li>
<li>The KID is written as ${c("PaymentID")}.</li>
<li>A Norwegian account number is sent with payment means code ${c("30")} (credit transfer), an IBAN with code ${c("58")} (SEPA credit transfer). Source: <a href="${SOURCES.uncl4461}">UNCL4461 in Peppol BIS 3.0</a>.</li>
<li>Currency ${c("NOK")}, country ${c("NO")} and unit ${c("C62")} (one) unless you set something else.</li>
</ul>

<h2>Document fields</h2>
${table(
  ["Field", "Meaning"],
  [
    row("number", "Invoice number (BT-1). Required."),
    row("issueDate", "Issue date, YYYY-MM-DD. Required."),
    row("dueDate", "Due date. An invoice with an amount due needs this or payment.terms (BR-CO-25)."),
    row("buyerReference", "The buyer's reference (BT-10). Peppol requires this or orderReference."),
    row("orderReference", "The buyer's purchase order number (BT-13)."),
    row("currency", "ISO 4217 code. Default NOK. Amounts are always in minor units."),
    row("exchangeRate", "Kroner per 1 unit of currency, for example 11.7325 for EUR. Required when a document in another currency has VAT."),
    row("note", "Free text on the invoice."),
    row("attachments", "Supporting documents: { id, description, file, url }. See below."),
    row("period", "Invoice period: { start, end }."),
    row("delivery", "{ date, address, locationId, partyName }."),
    row("lines", "At least one line (BR-16)."),
    row("allowances", "Document-level discounts, each with amount, reason and vat."),
    row("charges", "Document-level fees, each with amount, reason and vat."),
    row("prepaidAmount", "Amount paid in advance (BT-113), in øre."),
    row("roundingAmount", "Rounding added to the amount due (BT-114), in øre."),
  ],
)}

<h2>Seller and buyer</h2>
${table(
  ["Field", "Meaning"],
  [
    row("seller.name", "Trading name. Required."),
    row("seller.legalName", "Registered legal name, if different."),
    row("seller.orgNumber", "9-digit org.nr. Required."),
    row("seller.vatRegistered", "Registered for MVA. Required."),
    row("seller.foretaksregisteret", "Registered in Foretaksregisteret. Default false."),
    row("seller.address", "{ street, additionalStreet, postalCode, city, countryCode }. Country defaults to NO."),
    row("seller.contact", "{ name, phone, email }."),
    row("buyer.orgNumber", "Norwegian org.nr. Used as endpoint and legal entity ID."),
    row("buyer.vatNumber", "Buyer VAT number. Required for reverse charge (AE)."),
    row("buyer.endpoint", "{ scheme, id }. Required when the buyer has no Norwegian org.nr."),
  ],
)}

<h2>Payment</h2>
${table(
  ["Field", "Meaning"],
  [
    row("payment.kid", `KID, checked with MOD10 and MOD11. See <a href="${ctx.link("docs/kid/")}">KID</a>.`),
    row("payment.accountNumber", "Norwegian account number, 11 digits."),
    row("payment.iban", "IBAN, sent with payment means code 58."),
    row("payment.bic", "BIC/SWIFT for the IBAN."),
    row("payment.accountName", "Account holder name."),
    row("payment.terms", 'Free-text terms, for example "14 dager netto".'),
  ],
)}

<h2>Lines</h2>
${table(
  ["Field", "Meaning"],
  [
    row("name", "Item name. Required."),
    row("quantity", "Up to 6 decimals. Negative quantities are allowed on invoices."),
    row("unitCode", "UN/ECE Rec 20 code: C62 (one), HUR (hour), DAY, KGM and so on. Default C62."),
    row("unitPrice", "Net price per unit in øre, excluding VAT. Zero or more."),
    row("vat", `{ category, rate, exemptionReason, exemptionReasonCode }. See <a href="${ctx.link("docs/mva/")}">MVA</a>.`),
    row("allowances", "Line discounts: { amount, reason }."),
    row("charges", "Line fees: { amount, reason }."),
    row("description", "Longer item text."),
    row("note", "Free text on the line."),
    row("sellerItemId", "Your item number."),
    row("orderLineReference", "Line number in the buyer's order."),
    row("period", "Line period: { start, end }."),
  ],
)}

<h2>Credit notes</h2>
<p>A credit note uses the same input. Amounts are positive: a credit note for 100 kr credits 100 kr. Point to the invoice with ${c("invoiceReference")}.</p>
${snippet("ehf-credit-note")}

<h2>Foreign buyers, IBAN and reverse charge</h2>
<p>A buyer without a Norwegian org.nr needs an explicit Peppol ${c("endpoint")}. With an IBAN the payment means code becomes 58.</p>
${snippet("ehf-iban")}

<h2>VAT in NOK</h2>
<p>Norwegian bookkeeping rules (bokføringsforskriften § 5-1-1 no. 6) say that VAT must be stated in Norwegian kroner, also when the invoice is in another currency. Give ${c("exchangeRate")} and the NOK amount is written next to the one in the document currency. ${c("calculateTotals")} returns it as ${c("taxTotalNok")}, so a PDF can show the same number.</p>
<p>The package does not fetch rates. Norges Bank quotes some currencies, such as SEK, DKK and JPY, per 100 units: divide those by 100.</p>
${snippet("ehf-currency")}

<h2>Attachments</h2>
<p>Put a file inside the invoice with ${c("file: { name, mimeType, content }")}, where the content is a ${c("Uint8Array")} or a base64 string, or point to it with ${c("url")}. Peppol allows PDF, PNG, JPEG, CSV, XLSX and ODS. Access points set their own size limits, so check yours before you send large files.</p>

${note(`Rule set: Peppol BIS Billing ${BIS_VERSION}. Peppol updates the rules about twice a year. Read the <a href="${SOURCES.bis3}">BIS Billing 3.0 specification</a> and the Norwegian <a href="${SOURCES.ehfG3}">EHF documentation from DFØ</a> for the full picture.`)}
`;
  },
};
