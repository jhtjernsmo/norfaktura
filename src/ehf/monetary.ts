/** Document-level allowances/charges, TaxTotal and LegalMonetaryTotal. */
import type { DocumentAllowanceChargeInput, Totals } from "../money/totals.js";
import { DEFAULT_CURRENCY } from "./constants.js";
import { amount, cac, cbc, type Node, subtotalTaxCategory, taxCategory } from "./common.js";

export function documentAllowanceCharge(isCharge: boolean, ac: DocumentAllowanceChargeInput, currency: string): Node {
  return cac("AllowanceCharge", [
    cbc("ChargeIndicator", String(isCharge)),
    cbc("AllowanceChargeReasonCode", ac.reasonCode),
    cbc("AllowanceChargeReason", ac.reason),
    amount("Amount", ac.amount, currency),
    taxCategory("TaxCategory", ac.vat),
  ]);
}

export function taxTotal(totals: Totals, currency: string): Node {
  return cac("TaxTotal", [
    amount("TaxAmount", totals.taxTotal, currency),
    ...totals.taxSubtotals.map((s) =>
      cac("TaxSubtotal", [
        amount("TaxableAmount", s.taxableAmount, currency),
        amount("TaxAmount", s.taxAmount, currency),
        subtotalTaxCategory({
          category: s.category,
          ...(s.rate === null ? {} : { rate: s.rate }),
          ...(s.exemptionReason === undefined ? {} : { exemptionReason: s.exemptionReason }),
          ...(s.exemptionReasonCode === undefined ? {} : { exemptionReasonCode: s.exemptionReasonCode }),
        }),
      ]),
    ),
  ]);
}

/** Second TaxTotal with the VAT in NOK (BT-111), for documents in another currency. */
export function taxTotalNok(totals: Totals): Node {
  if (totals.taxTotalNok === undefined) return undefined;
  return cac("TaxTotal", [amount("TaxAmount", totals.taxTotalNok, DEFAULT_CURRENCY)]);
}

export function monetaryTotal(totals: Totals, currency: string, hasAllowances: boolean, hasCharges: boolean): Node {
  return cac("LegalMonetaryTotal", [
    amount("LineExtensionAmount", totals.lineExtensionAmount, currency),
    amount("TaxExclusiveAmount", totals.taxExclusiveAmount, currency),
    amount("TaxInclusiveAmount", totals.taxInclusiveAmount, currency),
    hasAllowances ? amount("AllowanceTotalAmount", totals.allowanceTotalAmount, currency) : undefined,
    hasCharges ? amount("ChargeTotalAmount", totals.chargeTotalAmount, currency) : undefined,
    totals.prepaidAmount !== 0 ? amount("PrepaidAmount", totals.prepaidAmount, currency) : undefined,
    totals.roundingAmount !== 0 ? amount("PayableRoundingAmount", totals.roundingAmount, currency) : undefined,
    amount("PayableAmount", totals.payableAmount, currency),
  ]);
}
