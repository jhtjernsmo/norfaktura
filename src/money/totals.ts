/**
 * Document totals following the EN 16931 calculation rules (BR-CO-10 to BR-CO-17).
 * All amounts are integer øre, so every sum is exact; only line net amounts
 * (quantity × price) and VAT per group are rounded.
 */
import { assertOre, multiply, type Ore } from "./amount.js";
import { effectiveRate, type VatCategory, type VatRate, type VatSpec, vatAmount } from "./vat.js";

export interface AllowanceChargeInput {
  readonly amount: Ore;
  /** Free-text reason. EN 16931 needs a reason or a reason code. */
  readonly reason?: string;
  /** UNCL5189 (allowances) or UNCL7161 (charges) code. */
  readonly reasonCode?: string;
}

export interface DocumentAllowanceChargeInput extends AllowanceChargeInput {
  readonly vat: VatSpec;
}

export interface TotalsLineInput {
  readonly quantity: number;
  /** Net unit price in øre, excluding VAT. */
  readonly unitPrice: Ore;
  readonly vat: VatSpec;
  readonly allowances?: readonly AllowanceChargeInput[];
  readonly charges?: readonly AllowanceChargeInput[];
}

export interface TotalsInput {
  readonly lines: readonly TotalsLineInput[];
  readonly allowances?: readonly DocumentAllowanceChargeInput[];
  readonly charges?: readonly DocumentAllowanceChargeInput[];
  /** Amount already paid (BT-113). */
  readonly prepaidAmount?: Ore;
  /** Rounding added to the payable amount (BT-114). */
  readonly roundingAmount?: Ore;
  /** Norwegian kroner per 1 unit of the document currency. Adds `taxTotalNok` to the totals. */
  readonly exchangeRate?: number;
}

export interface TaxSubtotal {
  readonly category: VatCategory;
  /** `null` for category O, which has no rate. */
  readonly rate: VatRate | null;
  readonly taxableAmount: Ore;
  readonly taxAmount: Ore;
  readonly exemptionReason?: string;
  readonly exemptionReasonCode?: string;
}

export interface Totals {
  readonly lines: readonly { readonly netAmount: Ore }[];
  /** BT-106 */ readonly lineExtensionAmount: Ore;
  /** BT-107 */ readonly allowanceTotalAmount: Ore;
  /** BT-108 */ readonly chargeTotalAmount: Ore;
  /** BT-109 */ readonly taxExclusiveAmount: Ore;
  readonly taxSubtotals: readonly TaxSubtotal[];
  /** BT-110 */ readonly taxTotal: Ore;
  /** BT-111: the VAT total in Norwegian øre. Only when `exchangeRate` is given. */ readonly taxTotalNok?: Ore;
  /** BT-112 */ readonly taxInclusiveAmount: Ore;
  /** BT-113 */ readonly prepaidAmount: Ore;
  /** BT-114 */ readonly roundingAmount: Ore;
  /** BT-115 */ readonly payableAmount: Ore;
}

function sumAmounts(items: readonly { readonly amount: Ore }[] | undefined, label: string): Ore {
  let total = 0;
  for (const item of items ?? []) {
    assertOre(item.amount, label);
    total += item.amount;
  }
  assertOre(total, label);
  return total;
}

/** Net amount of one line: quantity × price − line allowances + line charges (BT-131). */
export function lineNetAmount(line: TotalsLineInput): Ore {
  const gross = multiply(line.unitPrice, line.quantity);
  const net = gross - sumAmounts(line.allowances, "line allowance") + sumAmounts(line.charges, "line charge");
  assertOre(net, "line net amount");
  return net;
}

interface Group {
  readonly spec: VatSpec;
  readonly rate: VatRate | null;
  taxable: Ore;
}

/** Category + rate, plus the exemption reason so different reasons get their own subtotal. */
function groupKey(spec: VatSpec): string {
  return JSON.stringify([spec.category, effectiveRate(spec), spec.exemptionReason ?? "", spec.exemptionReasonCode ?? ""]);
}

function addToGroup(groups: Map<string, Group>, spec: VatSpec, amount: Ore): void {
  const key = groupKey(spec);
  const existing = groups.get(key);
  if (existing) {
    existing.taxable += amount;
    return;
  }
  groups.set(key, { spec, rate: effectiveRate(spec), taxable: amount });
}

function toSubtotal(group: Group): TaxSubtotal {
  assertOre(group.taxable, "taxable amount");
  const taxAmount = group.rate === null ? 0 : vatAmount(group.taxable, group.rate);
  return {
    category: group.spec.category,
    rate: group.rate,
    taxableAmount: group.taxable,
    taxAmount,
    ...(group.spec.exemptionReason === undefined ? {} : { exemptionReason: group.spec.exemptionReason }),
    ...(group.spec.exemptionReasonCode === undefined ? {} : { exemptionReasonCode: group.spec.exemptionReasonCode }),
  };
}

/** Calculates all document totals and VAT subtotals per category and rate. */
export function calculateTotals(input: TotalsInput): Totals {
  const groups = new Map<string, Group>();
  const lines = input.lines.map((line) => {
    const netAmount = lineNetAmount(line);
    addToGroup(groups, line.vat, netAmount);
    return { netAmount };
  });
  for (const a of input.allowances ?? []) addToGroup(groups, a.vat, -a.amount);
  for (const c of input.charges ?? []) addToGroup(groups, c.vat, c.amount);

  const lineExtensionAmount = lines.reduce((sum, l) => sum + l.netAmount, 0);
  const allowanceTotalAmount = sumAmounts(input.allowances, "document allowance");
  const chargeTotalAmount = sumAmounts(input.charges, "document charge");
  const taxExclusiveAmount = lineExtensionAmount - allowanceTotalAmount + chargeTotalAmount;
  const taxSubtotals = [...groups.values()].map(toSubtotal);
  const taxTotal = taxSubtotals.reduce((sum, s) => sum + s.taxAmount, 0);
  const taxInclusiveAmount = taxExclusiveAmount + taxTotal;
  const prepaidAmount = input.prepaidAmount ?? 0;
  const roundingAmount = input.roundingAmount ?? 0;
  assertOre(prepaidAmount, "prepaid amount");
  assertOre(roundingAmount, "rounding amount");
  const payableAmount = taxInclusiveAmount - prepaidAmount + roundingAmount;
  for (const [value, label] of [
    [lineExtensionAmount, "line extension amount"],
    [taxInclusiveAmount, "tax inclusive amount"],
    [payableAmount, "payable amount"],
  ] as const) {
    assertOre(value, label);
  }
  return {
    lines,
    lineExtensionAmount,
    allowanceTotalAmount,
    chargeTotalAmount,
    taxExclusiveAmount,
    taxSubtotals,
    taxTotal,
    ...(input.exchangeRate === undefined ? {} : { taxTotalNok: multiply(taxTotal, input.exchangeRate) }),
    taxInclusiveAmount,
    prepaidAmount,
    roundingAmount,
    payableAmount,
  };
}
