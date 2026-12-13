/** Identifiers for Peppol BIS Billing 3.0 (EHF Billing 3.0). */

/** Rule set version this package targets and is tested against. */
export const BIS_VERSION = "3.0.22";

export const CUSTOMIZATION_ID = "urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0";
export const PROFILE_ID = "urn:fdc:peppol.eu:2017:poacc:billing:01:1.0";

export const NS = {
  invoice: "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
  creditNote: "urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2",
  cac: "urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2",
  cbc: "urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2",
} as const;

/** EAS / ICD scheme for Norwegian organisation numbers. */
export const SCHEME_NO_ORGNR = "0192";

/** UNCL1001 document type codes. */
export const INVOICE_TYPE_CODE = "380";
export const CREDIT_NOTE_TYPE_CODE = "381";

/**
 * UNCL4461 payment means codes.
 * 30 "Credit transfer" is used for Norwegian domestic account numbers (BBAN, 11 digits);
 * 58 "SEPA credit transfer" is used with an IBAN (EUR payments inside SEPA).
 * Source: https://docs.peppol.eu/poacc/billing/3.0/codelist/UNCL4461/
 */
export const PAYMENT_MEANS = {
  creditTransfer: { code: "30", name: "Credit transfer" },
  sepaCreditTransfer: { code: "58", name: "SEPA credit transfer" },
} as const;

/** Text required by NO-R-002 (foretaksregisterloven § 10-2) for AS, ASA and NUF sellers. */
export const FORETAKSREGISTERET = "Foretaksregisteret";

/** File types Peppol allows inside an invoice (rule BR-CL-24). */
export const ATTACHMENT_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "text/csv",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.oasis.opendocument.spreadsheet",
] as const;

export const DEFAULT_CURRENCY = "NOK";
export const DEFAULT_COUNTRY = "NO";
/** UN/ECE Rec 20 "one" (unit). */
export const DEFAULT_UNIT_CODE = "C62";
