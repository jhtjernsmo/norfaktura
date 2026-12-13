/** Input types for building EHF / Peppol BIS Billing 3.0 documents. Amounts are integer øre. */
import type { Ore } from "../money/amount.js";
import type { AllowanceChargeInput, DocumentAllowanceChargeInput } from "../money/totals.js";
import type { VatSpec } from "../money/vat.js";
import type { ATTACHMENT_MIME_TYPES } from "./constants.js";

/** Date as `YYYY-MM-DD`. */
export type IsoDate = string;

export interface Address {
  readonly street?: string;
  readonly additionalStreet?: string;
  readonly postalCode?: string;
  readonly city?: string;
  /** ISO 3166-1 alpha-2 country code. Default `NO`. */
  readonly countryCode?: string;
}

export interface Contact {
  readonly name?: string;
  readonly phone?: string;
  readonly email?: string;
}

/** Peppol electronic address. Defaults to scheme 0192 (Norwegian org.nr). */
export interface EndpointId {
  readonly id: string;
  readonly scheme: string;
}

export interface Seller {
  /** Trading name shown on the invoice. */
  readonly name: string;
  /** Registered legal name, if different from `name`. */
  readonly legalName?: string;
  /** Norwegian organisation number (org.nr), 9 digits. */
  readonly orgNumber: string;
  /** Registered for MVA (Norwegian VAT). Adds the VAT number `NO<orgnr>MVA` (rule NO-R-001). */
  readonly vatRegistered: boolean;
  /**
   * Registered in Foretaksregisteret (the Register of Business Enterprises).
   * Required on invoices from AS, ASA and NUF (rule NO-R-002, a warning). Default false.
   */
  readonly foretaksregisteret?: boolean;
  readonly address: Address;
  readonly contact?: Contact;
  /** Override the Peppol endpoint. Default `0192:<orgNumber>`. */
  readonly endpoint?: EndpointId;
}

export interface Buyer {
  readonly name: string;
  readonly legalName?: string;
  /** Norwegian org.nr. Used for the endpoint (0192) and legal entity when present. */
  readonly orgNumber?: string;
  /** Buyer VAT identifier, e.g. `NO974760673MVA` or a foreign VAT number. Required for reverse charge (AE). */
  readonly vatNumber?: string;
  readonly address: Address;
  readonly contact?: Contact;
  /** Peppol endpoint. Required when there is no Norwegian `orgNumber`. */
  readonly endpoint?: EndpointId;
}

export interface Payment {
  /** KID (Norwegian payment reference). Written as PaymentID. */
  readonly kid?: string;
  /** Norwegian bank account number (11 digits), sent with payment means code 30. */
  readonly accountNumber?: string;
  /** IBAN, sent with payment means code 58 (SEPA credit transfer). */
  readonly iban?: string;
  /** BIC/SWIFT of the IBAN account. */
  readonly bic?: string;
  /** Account holder name. */
  readonly accountName?: string;
  /** Free-text payment terms, e.g. "14 dager netto". */
  readonly terms?: string;
}

export interface Delivery {
  /** Actual delivery date. */
  readonly date?: IsoDate;
  readonly address?: Address;
  /** Delivery location identifier. */
  readonly locationId?: string;
  /** Name of the party receiving the goods. */
  readonly partyName?: string;
}

export interface Period {
  readonly start?: IsoDate;
  readonly end?: IsoDate;
}

export interface LineInput {
  /** Line id. Default: 1, 2, 3 ... */
  readonly id?: string;
  readonly name: string;
  readonly description?: string;
  readonly note?: string;
  /** Invoiced quantity, up to 6 decimals. Negative quantities are allowed on invoices. */
  readonly quantity: number;
  /** UN/ECE Rec 20 unit code, e.g. `C62` (one), `HUR` (hour), `DAY`, `KGM`. Default `C62`. */
  readonly unitCode?: string;
  /** Net unit price excluding VAT, in øre. Must be zero or positive. */
  readonly unitPrice: Ore;
  readonly vat: VatSpec;
  readonly allowances?: readonly AllowanceChargeInput[];
  readonly charges?: readonly AllowanceChargeInput[];
  readonly sellerItemId?: string;
  /** Reference to a line in the buyer's order. */
  readonly orderLineReference?: string;
  readonly period?: Period;
}

export type AttachmentMimeType = (typeof ATTACHMENT_MIME_TYPES)[number];

/** A supporting document (BG-24), such as a time sheet: a file inside the invoice, a link, or both. */
export interface Attachment {
  /** Reference to the document, e.g. its number or name. */
  readonly id: string;
  readonly description?: string;
  readonly file?: {
    /** File name with extension, e.g. `timeliste.pdf`. */
    readonly name: string;
    readonly mimeType: AttachmentMimeType;
    /** The bytes, or the same as base64 without line breaks. */
    readonly content: Uint8Array | string;
  };
  /** Web address where the buyer can open the document. */
  readonly url?: string;
}

interface DocumentBase {
  /** Document number (BT-1). */
  readonly number: string;
  readonly issueDate: IsoDate;
  /** ISO 4217 currency code. Default `NOK`. Amounts are always in minor units (øre, cent). */
  readonly currency?: string;
  /**
   * Norwegian kroner per 1 unit of `currency`, e.g. `11.7325` for EUR. Required when the document is in
   * another currency and has VAT, because VAT must be stated in NOK. At most 6 decimals.
   * Norges Bank quotes some currencies (SEK, DKK, JPY ...) per 100 units: divide those by 100.
   */
  readonly exchangeRate?: number;
  readonly note?: string;
  /** Buyer reference (BT-10). Peppol requires this or `orderReference`. */
  readonly buyerReference?: string;
  /** Purchase order number (BT-13). */
  readonly orderReference?: string;
  readonly period?: Period;
  readonly seller: Seller;
  readonly buyer: Buyer;
  readonly delivery?: Delivery;
  readonly payment?: Payment;
  readonly lines: readonly LineInput[];
  readonly allowances?: readonly DocumentAllowanceChargeInput[];
  readonly charges?: readonly DocumentAllowanceChargeInput[];
  readonly attachments?: readonly Attachment[];
  readonly prepaidAmount?: Ore;
  readonly roundingAmount?: Ore;
}

export interface InvoiceInput extends DocumentBase {
  readonly dueDate?: IsoDate;
}

export interface CreditNoteInput extends DocumentBase {
  readonly dueDate?: IsoDate;
  /** The invoice being credited (BT-25 / BT-26). */
  readonly invoiceReference?: { readonly number: string; readonly issueDate?: IsoDate };
}

export type DocumentKind = "invoice" | "creditNote";
