import { calculateTotals } from "norfaktura";

const totals = calculateTotals({
  lines: [{
    quantity: 10,
    unitPrice: 25000,
    vat: { category: "S", rate: 25 },
    allowances: [{ amount: 5000, reason: "Volume discount" }],
  }],
  charges: [
    { amount: 9900, reason: "Freight", vat: { category: "S", rate: 25 } },
  ],
  prepaidAmount: 50000,
});

totals.lineExtensionAmount;  // => 245000
totals.chargeTotalAmount;    // => 9900
totals.taxExclusiveAmount;   // => 254900
totals.taxTotal;             // => 63725
totals.payableAmount;        // => 268625
