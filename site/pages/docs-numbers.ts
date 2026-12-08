import type { PageDef } from "../lib/page.ts";
import { c, note, table } from "../lib/parts.ts";
import { snippet } from "../lib/snippets.ts";
import { SOURCES } from "../lib/sources.ts";

export const kidPage: PageDef = {
  path: "docs/kid/",
  lang: "en",
  kind: "doc",
  navLabel: "KID",
  title: "KID numbers in TypeScript: MOD10 and MOD11",
  h1: "KID numbers (MOD10 and MOD11)",
  description:
    "Generate and check Norwegian KID numbers in TypeScript. MOD10 (Luhn) and MOD11 check digits, the '-' check character, lengths and error codes.",
  body: (ctx) => `
<p class="lead">KID (kundeidentifikasjonsnummer) is the reference a payer types into the bank when paying an invoice. The bank uses it to match the payment to the invoice. A KID ends in a check digit calculated with MOD10 or MOD11.</p>

<h2>Generate a KID</h2>
<p>${c("kid.generate(base, method)")} appends the check digit to a base of digits. Spaces in the base are ignored. Build the base from something you can look up later, such as the customer and invoice number.</p>
${snippet("kid-generate")}
<p>With MOD11, a check value of 10 cannot be a single digit, so the bank standard writes it as ${c("-")}.</p>

<h2>Which method to use</h2>
<p>The payee's agreement with the bank for incoming payments with KID says which method to use, and how long the KID is. Use what that agreement says. If you only receive KIDs and do not know the method, ${c("kid.check")} without a method accepts either.</p>

<h2>Check a KID</h2>
<p>${c("kid.check(value, method?)")} returns the normalised KID and the method that matched. Without a method, MOD10 is tried first, then MOD11.</p>
${snippet("kid-check")}
${table(
  ["Code", "When"],
  [
    [c("INVALID_LENGTH"), "Shorter than 2 or longer than 25 characters"],
    [c("INVALID_CHARACTERS"), "Anything but digits, or a '-' that is not the last character"],
    [c("INVALID_CHECKSUM"), "The check digit does not match"],
  ],
  "Error codes from kid.check",
)}

<h2>Errors from generate</h2>
<p>${c("generate")} throws a ${c("NorfakturaError")} with a ${c("code")}, an English ${c("message")} and a Norwegian ${c("messageNo")}.</p>
${snippet("kid-errors")}

<h2>Use the KID in an invoice</h2>
<p>Pass the KID as ${c("payment.kid")} to <a href="${ctx.link("docs/ehf/")}">${c("buildInvoice")}</a>. It is written as ${c("PaymentID")}, and the validator checks the check digit (rule ${c("NF-KID")}).</p>

<h2>API</h2>
${table(
  ["Function", "Returns"],
  [
    [c("kid.generate(base, method)"), "The KID as a string. Throws on invalid input."],
    [c("kid.check(value, method?)"), `${c("{ ok: true, value: { kid, method } }")} or ${c("{ ok: false, error }")}`],
    [c("kid.isValid(value, method?)"), c("boolean")],
  ],
)}
`,
};

export const numbersPage: PageDef = {
  path: "docs/numbers/",
  lang: "en",
  kind: "doc",
  navLabel: "Account, org.nr and MVA numbers",
  title: "Validate Norwegian org.nr and account numbers",
  h1: "Account, organisation and VAT numbers",
  description:
    "Check and format Norwegian bank account numbers (11 digits), organisation numbers (9 digits) and MVA numbers (NO 123456789 MVA) with MOD11 in TypeScript.",
  body: () => `
<p class="lead">Three Norwegian numbers show up on every invoice. All three use a MOD11 check digit, so a typo is caught before the invoice leaves.</p>

<h2>Bank account numbers</h2>
<p>A Norwegian account number (kontonummer) has 11 digits: four for the bank, two for the account group, four for the account and a MOD11 check digit at the end. Spaces and dots are ignored on input.</p>
${snippet("account-number")}

<h2>Organisation numbers</h2>
<p>The organisation number (organisasjonsnummer, org.nr) is the 9-digit ID that Brønnøysundregistrene gives every legal entity. In EHF it is the Peppol address of the business, with scheme ${c("0192")}.</p>
${snippet("org-number")}
${note(`A valid check digit does not mean the organisation exists. To look up a name or status, use the <a href="${SOURCES.brreg}">Enhetsregisteret API</a> from Brønnøysundregistrene.`)}

<h2>MVA numbers</h2>
<p>A Norwegian VAT number is the org.nr with ${c("NO")} in front and ${c("MVA")} after. On paper it is written ${c("NO 974760673 MVA")}. In EHF it is written without spaces, ${c("NO974760673MVA")} (Peppol rule NO-R-001).</p>
${snippet("vat-number")}

<h2>Use the messages in a form</h2>
<p>Every failed check carries a message in English and Norwegian, so a form can show the error in the user's language without a translation table.</p>
${snippet("form-field")}

<h2>API</h2>
${table(
  ["Function", "Returns"],
  [
    [c("accountNumber.check(value)"), `Normalised 11 digits, or an error`],
    [c("accountNumber.format(value, { separator? })"), `${c('"1234.56.78903"')}. Throws on invalid input.`],
    [c("orgNumber.check(value)"), "Normalised 9 digits, or an error"],
    [c("orgNumber.format(value)"), `${c('"974 760 673"')}. Throws on invalid input.`],
    [c("vatNumber.parse(value)"), `${c("{ orgNumber, value }")}, or an error`],
    [c("vatNumber.format(orgNr, { style? })"), `${c('"NO 974760673 MVA"')} or, with ${c('style: "compact"')}, ${c('"NO974760673MVA"')}`],
    [c("*.isValid(value)"), c("boolean")],
  ],
)}
<p>Error codes: ${c("EMPTY")}, ${c("INVALID_LENGTH")}, ${c("INVALID_CHARACTERS")}, ${c("INVALID_CHECKSUM")}, ${c("INVALID_FORMAT")}.</p>
`,
};
