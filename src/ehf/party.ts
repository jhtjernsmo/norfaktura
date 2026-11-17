/** Seller (AccountingSupplierParty) and buyer (AccountingCustomerParty). */
import { FORETAKSREGISTERET, SCHEME_NO_ORGNR } from "./constants.js";
import { address, cac, cbc, type Node } from "./common.js";
import type { Buyer, Contact, EndpointId, Seller } from "./types.js";

const stripOrg = (orgNumber: string): string => orgNumber.replace(/[\s.]/g, "");

function endpoint(explicit: EndpointId | undefined, orgNumber: string | undefined): Node {
  if (explicit) return cbc("EndpointID", explicit.id, { schemeID: explicit.scheme });
  if (orgNumber) return cbc("EndpointID", stripOrg(orgNumber), { schemeID: SCHEME_NO_ORGNR });
  return undefined;
}

function contact(value: Contact | undefined): Node {
  if (!value) return undefined;
  return cac("Contact", [cbc("Name", value.name), cbc("Telephone", value.phone), cbc("ElectronicMail", value.email)]);
}

function taxScheme(companyId: string | undefined, scheme: "VAT" | "TAX"): Node {
  if (!companyId) return undefined;
  return cac("PartyTaxScheme", [cbc("CompanyID", companyId), cac("TaxScheme", [cbc("ID", scheme)])]);
}

function legalEntity(name: string, orgNumber: string | undefined): Node {
  const companyId = orgNumber ? cbc("CompanyID", stripOrg(orgNumber), { schemeID: SCHEME_NO_ORGNR }) : undefined;
  return cac("PartyLegalEntity", [cbc("RegistrationName", name), companyId]);
}

export function sellerParty(seller: Seller): Node {
  const org = stripOrg(seller.orgNumber);
  return cac("AccountingSupplierParty", [
    cac("Party", [
      endpoint(seller.endpoint, org),
      cac("PartyName", [cbc("Name", seller.name)]),
      address("PostalAddress", seller.address),
      taxScheme(seller.vatRegistered ? `NO${org}MVA` : undefined, "VAT"),
      taxScheme(seller.foretaksregisteret ? FORETAKSREGISTERET : undefined, "TAX"),
      legalEntity(seller.legalName ?? seller.name, org),
      contact(seller.contact),
    ]),
  ]);
}

export function buyerParty(buyer: Buyer): Node {
  const vat = buyer.vatNumber?.replace(/\s/g, "").toUpperCase();
  return cac("AccountingCustomerParty", [
    cac("Party", [
      endpoint(buyer.endpoint, buyer.orgNumber),
      cac("PartyName", [cbc("Name", buyer.name)]),
      address("PostalAddress", buyer.address),
      taxScheme(vat, "VAT"),
      legalEntity(buyer.legalName ?? buyer.name, buyer.orgNumber),
      contact(buyer.contact),
    ]),
  ]);
}
