/** Seller and buyer rules, including the Norwegian NO-R-001 and NO-R-002. */
import type { Address, Buyer, EndpointId, Seller } from "../ehf/types.js";
import * as orgNumber from "../validators/org-number.js";
import { isBlank, isCountryCode } from "./checks.js";
import type { IssueCollector } from "./types.js";

interface AddressRules {
  readonly missing: string;
  readonly country: string;
  readonly who: string;
  /** Norwegian possessive, e.g. "selgers". */
  readonly whoNo: string;
}

const capitalise = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const SELLER_ADDRESS: AddressRules = { missing: "BR-08", country: "BR-09", who: "seller", whoNo: "selgers" };
const BUYER_ADDRESS: AddressRules = { missing: "BR-10", country: "BR-11", who: "buyer", whoNo: "kjøpers" };

export const countryOf = (address: Address | undefined): string => address?.countryCode ?? "NO";

function checkAddress(issues: IssueCollector, address: Address | undefined, path: string, rules: AddressRules): void {
  if (!address || typeof address !== "object") {
    issues.fatal(rules.missing, path, `The ${rules.who} postal address is missing.`, `${capitalise(rules.whoNo)} postadresse mangler.`);
    return;
  }
  const country = countryOf(address);
  if (!isCountryCode(country)) {
    issues.fatal(
      rules.country,
      `${path}.countryCode`,
      `The ${rules.who} country code must be two capital letters (ISO 3166-1), got "${country}".`,
      `Landkoden i ${rules.whoNo} adresse må være to store bokstaver (ISO 3166-1), fikk «${country}».`,
    );
  }
}

function hasEndpoint(endpoint: EndpointId | undefined, org: string | undefined): boolean {
  if (endpoint) return !isBlank(endpoint.id) && !isBlank(endpoint.scheme);
  return !isBlank(org);
}

function checkNorwegianSeller(issues: IssueCollector, seller: Seller): void {
  const org = orgNumber.check(seller.orgNumber ?? "");
  if (!org.ok && seller.vatRegistered) {
    issues.fatal(
      "NO-R-001",
      "seller.orgNumber",
      `A Norwegian VAT number is NO + a valid organisation number + MVA. ${org.error.message}`,
      `Et norsk MVA-nummer er NO + gyldig organisasjonsnummer + MVA. ${org.error.messageNo}`,
    );
  } else if (!org.ok) {
    issues.fatal("NF-ORGNR", "seller.orgNumber", org.error.message, org.error.messageNo);
  }
  if (!seller.foretaksregisteret) {
    issues.warning(
      "NO-R-002",
      "seller.foretaksregisteret",
      'AS, ASA and NUF sellers must show "Foretaksregisteret" on the invoice (foretaksregisterloven § 10-2). Set foretaksregisteret: true if the seller is registered there.',
      "AS, ASA og NUF må vise «Foretaksregisteret» på fakturaen (foretaksregisterloven § 10-2). Sett foretaksregisteret: true hvis selger er registrert der.",
    );
  }
}

export function checkSeller(issues: IssueCollector, seller: Seller | undefined): void {
  const s = seller ?? ({} as Seller);
  if (isBlank(s.name)) issues.fatal("BR-06", "seller.name", "The seller name is missing.", "Selgers navn mangler.");
  checkAddress(issues, s.address, "seller.address", SELLER_ADDRESS);
  if (countryOf(s.address) === "NO") {
    checkNorwegianSeller(issues, s);
  } else if (!isBlank(s.orgNumber) && !orgNumber.isValid(s.orgNumber)) {
    issues.fatal("NF-ORGNR", "seller.orgNumber", "The seller organisation number is not valid.", "Selgers organisasjonsnummer er ugyldig.");
  }
  if (!hasEndpoint(s.endpoint, s.orgNumber)) {
    issues.fatal("PEPPOL-EN16931-R020", "seller.endpoint", "The seller electronic address (endpoint) is missing.", "Selgers elektroniske adresse (endpoint) mangler.");
  }
}

export function checkBuyer(issues: IssueCollector, buyer: Buyer | undefined): void {
  const b = buyer ?? ({} as Buyer);
  if (isBlank(b.name)) issues.fatal("BR-07", "buyer.name", "The buyer name is missing.", "Kjøpers navn mangler.");
  checkAddress(issues, b.address, "buyer.address", BUYER_ADDRESS);
  if (!hasEndpoint(b.endpoint, b.orgNumber)) {
    issues.fatal(
      "PEPPOL-EN16931-R010",
      "buyer.endpoint",
      "The buyer electronic address is missing. Give a Norwegian orgNumber or an endpoint.",
      "Kjøpers elektroniske adresse mangler. Oppgi norsk orgNumber eller endpoint.",
    );
  }
  if (!isBlank(b.orgNumber)) {
    const org = orgNumber.check(b.orgNumber ?? "");
    if (!org.ok) issues.fatal("NF-ORGNR", "buyer.orgNumber", org.error.message, org.error.messageNo);
  }
}
