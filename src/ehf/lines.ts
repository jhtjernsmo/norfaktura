/** Invoice lines and credit note lines. */
import type { AllowanceChargeInput } from "../money/totals.js";
import { amount, cac, cbc, type Node, taxCategory } from "./common.js";
import { DEFAULT_UNIT_CODE } from "./constants.js";
import type { DocumentKind, LineInput, Period } from "./types.js";

export function period(value: Period | undefined, name = "InvoicePeriod"): Node {
  if (!value) return undefined;
  return cac(name, [cbc("StartDate", value.start), cbc("EndDate", value.end)]);
}

function lineAllowanceCharge(isCharge: boolean, ac: AllowanceChargeInput, currency: string): Node {
  return cac("AllowanceCharge", [
    cbc("ChargeIndicator", String(isCharge)),
    cbc("AllowanceChargeReasonCode", ac.reasonCode),
    cbc("AllowanceChargeReason", ac.reason),
    amount("Amount", ac.amount, currency),
  ]);
}

export function documentLine(kind: DocumentKind, line: LineInput, index: number, netAmount: number, currency: string): Node {
  const isInvoice = kind === "invoice";
  return cac(isInvoice ? "InvoiceLine" : "CreditNoteLine", [
    cbc("ID", line.id ?? String(index + 1)),
    cbc("Note", line.note),
    cbc(isInvoice ? "InvoicedQuantity" : "CreditedQuantity", String(line.quantity), {
      unitCode: line.unitCode ?? DEFAULT_UNIT_CODE,
    }),
    amount("LineExtensionAmount", netAmount, currency),
    period(line.period),
    cac("OrderLineReference", [cbc("LineID", line.orderLineReference)]),
    ...(line.allowances ?? []).map((a) => lineAllowanceCharge(false, a, currency)),
    ...(line.charges ?? []).map((c) => lineAllowanceCharge(true, c, currency)),
    cac("Item", [
      cbc("Description", line.description),
      cbc("Name", line.name),
      cac("SellersItemIdentification", [cbc("ID", line.sellerItemId)]),
      taxCategory("ClassifiedTaxCategory", line.vat),
    ]),
    cac("Price", [amount("PriceAmount", line.unitPrice, currency)]),
  ]);
}
