/** Line, allowance and charge rules (BR-21 to BR-44) and whole-øre amounts. */
import type { LineInput } from "../ehf/types.js";
import { scaleQuantity } from "../money/amount.js";
import type { AllowanceChargeInput, DocumentAllowanceChargeInput } from "../money/totals.js";
import type { AnyDocument } from "./rules-document.js";
import { isBlank } from "./checks.js";
import type { IssueCollector } from "./types.js";

export function checkAmount(issues: IssueCollector, value: unknown, path: string): boolean {
  if (typeof value === "number" && Number.isSafeInteger(value)) return true;
  issues.fatal(
    "NF-AMOUNT",
    path,
    `Amounts are integer øre (e.g. 12550 for 125.50 kr), got ${String(value)}.`,
    `Beløp oppgis i hele øre (f.eks. 12550 for 125,50 kr), fikk ${String(value)}.`,
  );
  return false;
}

function checkQuantity(issues: IssueCollector, quantity: unknown, path: string): void {
  if (typeof quantity !== "number" || !Number.isFinite(quantity)) {
    issues.fatal("BR-22", path, "The invoiced quantity is missing or not a number.", "Fakturert antall mangler eller er ikke et tall.");
    return;
  }
  try {
    scaleQuantity(quantity);
  } catch {
    issues.fatal("NF-QUANTITY", path, "A quantity can have at most 6 decimals.", "Antall kan ha maks 6 desimaler.");
  }
}

interface AcRules {
  readonly amount: string;
  readonly reason: string;
  readonly what: string;
  readonly whatNo: string;
}

const LINE_ALLOWANCE: AcRules = { amount: "BR-41", reason: "BR-42", what: "line allowance", whatNo: "linjerabatt" };
const LINE_CHARGE: AcRules = { amount: "BR-43", reason: "BR-44", what: "line charge", whatNo: "linjegebyr" };
const DOC_ALLOWANCE: AcRules = { amount: "BR-31", reason: "BR-33", what: "document allowance", whatNo: "dokumentrabatt" };
const DOC_CHARGE: AcRules = { amount: "BR-36", reason: "BR-38", what: "document charge", whatNo: "dokumentgebyr" };

function checkAllowanceCharge(issues: IssueCollector, ac: AllowanceChargeInput, path: string, rules: AcRules): void {
  if (ac.amount === undefined || ac.amount === null) {
    issues.fatal(rules.amount, `${path}.amount`, `The ${rules.what} amount is missing.`, `Beløpet for ${rules.whatNo} mangler.`);
  } else if (checkAmount(issues, ac.amount, `${path}.amount`) && ac.amount < 0) {
    issues.fatal(
      "NF-NEGATIVE",
      `${path}.amount`,
      `A ${rules.what} amount cannot be negative. Use a charge instead of a negative allowance.`,
      `Beløpet for ${rules.whatNo} kan ikke være negativt. Bruk gebyr i stedet for negativ rabatt.`,
    );
  }
  if (isBlank(ac.reason) && isBlank(ac.reasonCode)) {
    issues.fatal(rules.reason, path, `The ${rules.what} needs a reason or a reason code.`, `${rules.whatNo} må ha en årsak eller årsakskode.`);
  }
}

function checkLine(issues: IssueCollector, line: LineInput, i: number): void {
  const path = `lines[${i}]`;
  checkQuantity(issues, line.quantity, `${path}.quantity`);
  if (line.unitCode !== undefined && isBlank(line.unitCode)) {
    issues.fatal("BR-23", `${path}.unitCode`, "The unit code is empty.", "Enhetskoden er tom.");
  }
  if (isBlank(line.name)) issues.fatal("BR-25", `${path}.name`, "The item name is missing.", "Varenavn mangler.");
  if (line.unitPrice === undefined || line.unitPrice === null) {
    issues.fatal("BR-26", `${path}.unitPrice`, "The item net price is missing.", "Nettopris mangler.");
  } else if (checkAmount(issues, line.unitPrice, `${path}.unitPrice`) && line.unitPrice < 0) {
    issues.fatal("BR-27", `${path}.unitPrice`, "The item net price cannot be negative.", "Nettopris kan ikke være negativ.");
  }
  line.allowances?.forEach((a, j) => checkAllowanceCharge(issues, a, `${path}.allowances[${j}]`, LINE_ALLOWANCE));
  line.charges?.forEach((c, j) => checkAllowanceCharge(issues, c, `${path}.charges[${j}]`, LINE_CHARGE));
}

export function checkLinesAndAllowances(issues: IssueCollector, doc: AnyDocument): void {
  (doc.lines ?? []).forEach((line, i) => checkLine(issues, line, i));
  const docAc = (list: readonly DocumentAllowanceChargeInput[] | undefined, key: string, rules: AcRules) =>
    list?.forEach((ac, j) => checkAllowanceCharge(issues, ac, `${key}[${j}]`, rules));
  docAc(doc.allowances, "allowances", DOC_ALLOWANCE);
  docAc(doc.charges, "charges", DOC_CHARGE);
  for (const key of ["prepaidAmount", "roundingAmount"] as const) {
    if (doc[key] !== undefined) checkAmount(issues, doc[key], key);
  }
}
