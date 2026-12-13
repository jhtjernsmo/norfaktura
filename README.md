# norfaktura

Norwegian invoicing toolkit for TypeScript and JavaScript. It covers the Norwegian layer that general
Peppol libraries leave out:

- **KID**: generate and check the customer reference number a payer types into the bank (MOD10 or MOD11).
- **Account number, org.nr and MVA number**: check and format bank account numbers (11 digits),
  organisation numbers from Brønnøysundregistrene (9 digits) and VAT numbers (`NO 123456789 MVA`).
  MVA (merverdiavgift) is Norwegian VAT.
- **Money and MVA**: amounts in integer øre (1 krone = 100 øre), the rates 25/15/12/0 %, and document
  totals whose sums always add up (EN 16931 rules BR-CO-10 to BR-CO-17).
- **EHF**: build invoices and credit notes as Peppol BIS Billing 3.0 UBL XML. EHF is the Norwegian name
  for these Peppol documents. Norwegian defaults are built in.
- **Validation**: the important EN 16931 and Peppol rules plus the Norwegian NO-R-001 and NO-R-002,
  written in TypeScript, with English and Norwegian messages.
- **ELMA lookup** (`norfaktura/elma`): can this organisation receive EHF? ELMA is the Norwegian
  Peppol address register.

Zero runtime dependencies. ESM with type declarations. Runs on Node 20+, Bun and Deno.

> **Status: v0.1, published on npm as `norfaktura`.** The API may change before 1.0.

## Why

From 1 January 2027, Norwegian businesses that keep accounts must send e-invoices (EHF / Peppol BIS
Billing 3.0) to buyers registered in ELMA. A PDF is no longer enough for those buyers. From 2030 everyone
must be able to receive them. Source:
[Skatteetaten](https://www.skatteetaten.no/bedrift-og-organisasjon/starte-og-drive/rutiner-regnskap-og-kassasystem/pliktig-efaktura/).

## Install

```sh
npm install norfaktura
```

## Send EHF from Node

```ts
import { buildInvoice, kid } from "norfaktura";
import { canReceiveEhf } from "norfaktura/elma";

const buyerOrg = "974760673";
if (!(await canReceiveEhf(buyerOrg)).canReceive) throw new Error("Buyer is not in ELMA: send a PDF");

const xml = buildInvoice({
  number: "2026-1001", issueDate: "2026-11-17", dueDate: "2026-12-01", buyerReference: "Kari Nordmann",
  seller: { name: "Fjordlys AS", orgNumber: "123456785", vatRegistered: true, foretaksregisteret: true,
            address: { street: "Storgata 1", postalCode: "0155", city: "Oslo" } },
  buyer: { name: "Kunde AS", orgNumber: buyerOrg, address: { city: "Oslo" } },
  payment: { kid: kid.generate("1001", "mod10"), accountNumber: "1234.56.78903" },
  lines: [{ name: "Consulting", quantity: 7.5, unitCode: "HUR", unitPrice: 120000, vat: { category: "S", rate: 25 } }],
});

// Send through your own Peppol access point (Storecove, Pagero, Maventa, ...). The API differs per provider.
await fetch(process.env.ACCESS_POINT_URL!, {
  method: "POST", body: xml,
  headers: { "content-type": "application/xml", authorization: `Bearer ${process.env.ACCESS_POINT_TOKEN}` },
});
```

`buildInvoice` validates the input first and throws `NorfakturaValidationError` with every problem
listed in `error.result.errors`.

## API

### Numbers

```ts
import { accountNumber, kid, orgNumber, vatNumber } from "norfaktura";

kid.generate("1234567", "mod10");      // "12345674"
kid.generate("6", "mod11");            // "6-"  (MOD11 check value 10 is written as '-')
kid.isValid("12345674");               // true (tries MOD10, then MOD11)
kid.check("12345675");                 // { ok: false, error: { code: "INVALID_CHECKSUM", message, messageNo } }

accountNumber.isValid("1234.56.78903"); // true
accountNumber.format("12345678903");    // "1234.56.78903"
orgNumber.format("974760673");          // "974 760 673"
vatNumber.parse("NO 974 760 673 MVA");  // { ok: true, value: { orgNumber: "974760673", value: "NO974760673MVA" } }
vatNumber.format("974760673");          // "NO 974760673 MVA"
```

`check`/`parse` return a result with an English `message` and a Norwegian `messageNo`. `format` and
`generate` throw a `NorfakturaError` on invalid input.

### Money and MVA

All amounts are integers in øre. Floating-point kroner never enter a sum.

```ts
import { calculateTotals, money, vat } from "norfaktura";

money.toOre("1234,50");        // 123450
money.formatAmount(123450);    // "1234.50"
vat.addVat(10000, 25);         // { excl: 10000, vat: 2500, incl: 12500 }
vat.removeVat(12500, 25);      // { excl: 10000, vat: 2500, incl: 12500 }

calculateTotals({ lines: [{ quantity: 2, unitPrice: 50000, vat: { category: "S", rate: 25 } }] });
// { lineExtensionAmount: 100000, taxSubtotals: [...], taxTotal: 25000, payableAmount: 125000, ... }
```

VAT categories (EN 16931 / UNCL5305):

| Category | Use | Rate |
|---|---|---|
| `S` | Standard: 25 % general, 15 % food, 12 % transport, accommodation and more | 25, 15, 12 |
| `Z` | Zero rated (e.g. export) | 0 |
| `E` | Exempt (e.g. health care, education). Needs `exemptionReason` | 0 |
| `AE` | Reverse charge. Needs buyer VAT number and `exemptionReason` | 0 |
| `O` | Outside the VAT system (seller not MVA-registered). Needs `exemptionReason` | none |

Rounding: quantity × price is rounded per line, VAT per category and rate, both half away from zero,
as EN 16931 expects. Quantities can have up to 6 decimals.

### EHF documents

`buildInvoice(input)` and `buildCreditNote(input)` return a UBL 2.1 XML string. Norwegian defaults:

- `CustomizationID` and `ProfileID` for Peppol BIS Billing 3.0.
- Endpoint IDs with scheme `0192` (Norwegian org.nr).
- The seller VAT number `NO<orgnr>MVA` when `vatRegistered: true` (rule NO-R-001).
- `Foretaksregisteret` when `foretaksregisteret: true` (rule NO-R-002). Foretaksregisteret is the
  Register of Business Enterprises; AS, ASA and NUF must show it on invoices.
- KID as `PaymentID`.
- A Norwegian account number with payment means code **30** (credit transfer); an IBAN with code
  **58** (SEPA credit transfer). Source: the
  [UNCL4461 code list in Peppol BIS 3.0](https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL4461/).

**VAT in NOK.** Bokføringsforskriften § 5-1-1 no. 6 requires VAT in Norwegian kroner on every invoice. When
`currency` is not NOK and the document has VAT, give `exchangeRate` (kroner per 1 unit, e.g. `11.7325` for EUR).
The NOK amount is written as a second `TaxTotal`, and `calculateTotals` returns it as `taxTotalNok`. Without the
rate you get the error `NF-VAT-NOK`. The package does not fetch rates.

**Attachments.** Files inside the invoice, or links:

```ts
attachments: [
  { id: "Time sheet", file: { name: "hours.pdf", mimeType: "application/pdf", content: await readFile("hours.pdf") } },
  { id: "Contract", url: "https://example.com/contract.pdf" },
]
```

`content` is a `Uint8Array` (a Node `Buffer` works) or a base64 string. Peppol allows PDF, PNG, JPEG, CSV, XLSX
and ODS. Your access point may have a size limit.

Also supported: allowances and charges on document and line level, due date, buyer and order reference,
delivery date and address, invoice and line periods, prepaid amount and rounding. Credit notes take
positive amounts and an optional `invoiceReference`.

### Validation

```ts
import { validate } from "norfaktura";

validate(input);                        // typed input, before building
validate(input, { kind: "creditNote" });
validate(xml);                          // generated XML (parse-light check)
// { valid: false, errors: [{ ruleId: "BR-CO-25", severity: "fatal", path: "dueDate", message, messageNo }], warnings: [] }
```

Rules checked on input: mandatory fields (BR-02 to BR-27), PEPPOL-EN16931-R003/R010/R020/F001,
allowance and charge rules (BR-31 to BR-44), VAT categories S, Z, E, AE and O (BR-S/Z/E/AE/O),
BR-CO-25, BR-52, BR-CL-24, NO-R-001 and NO-R-002, plus our own `NF-*` checks (KID, account number, IBAN,
whole øre, exchange rate, VAT in NOK, attachments).
The XML check covers well-formedness, BIS identifiers, required elements, empty elements, dates,
currencies, VAT in NOK, NO-R-001/002 and the BR-CO sums.

This is **not** a full Schematron validation. The access point's validation is the final word.

### ELMA lookup

```ts
import { canReceiveEhf } from "norfaktura/elma";

const result = await canReceiveEhf("974760673", { timeoutMs: 5000 });
// { canReceive: true, registered: true, invoice: true, creditNote: true, smpUrl: "https://smp.elma-smp.no/", ... }
```

How it works: the Peppol SML is asked by DNS (NAPTR record for the SHA-256/base32 hash of
`0192:<orgnr>`) where the organisation is registered, then the SMP is asked which document types it
accepts. Uses `node:dns` and `fetch` only. No calls are made on import, and nothing is logged.
Failures throw an `ElmaLookupError` with a `code` (`TIMEOUT`, `DNS_ERROR`, `SMP_ERROR`, ...).

## Rule set version

Targets **Peppol BIS Billing 3.0.22** (October 2026 hotfix). The golden test runs against the 3.0.21
validation artefacts from KoSIT; the Peppol rule layer is identical in 3.0.21 and 3.0.22. Peppol updates
the rules about twice a year, and this package will follow with new releases.

## Testing

```sh
bun install
bun test                 # unit and property tests
bun run typecheck
bun run golden           # official Peppol artefacts via KoSIT in Docker (downloads into .golden/)
NORFAKTURA_LIVE=1 bun test test/elma/live.test.ts   # real ELMA lookup
```

The official OpenPeppol rules have no licence that allows redistribution. They are never part of this
repository or the npm package. The golden test downloads them at test time into a gitignored folder.

## Disclaimer

- Provided **as is** under the MIT licence, without warranty. The authors accept no liability.
- **You are fully responsible** for how you use it. The business issuing the invoice keeps the
  bookkeeping duty (bokføringsplikt) and is responsible for its invoices, VAT and accounts being correct.
- This package only builds and checks documents. Sending goes through **your own Peppol access point**.
- This package is not certified by OpenPeppol, DFØ or anyone else.

## Kort på norsk

`norfaktura` lager KID, sjekker kontonummer, org.nr og MVA-nummer, regner MVA i hele øre og bygger
EHF-fakturaer og kreditnotaer (Peppol BIS Billing 3.0). Valideringsfeil har norsk tekst i `messageNo`.
Pakken sender ikke fakturaer: det gjør aksesspunktet ditt. Pakken leveres som den er, uten garanti.
Du som bruker den har hele ansvaret for at fakturaene og regnskapet ditt er riktige.

## Licence

MIT. See [LICENSE](LICENSE).
