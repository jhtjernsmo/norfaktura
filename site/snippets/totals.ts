import { calculateTotals } from "norfaktura";

const totals = calculateTotals({
  lines: [
    { quantity: 3, unitPrice: 33333, vat: { category: "S", rate: 25 } },
    { quantity: 1, unitPrice: 4990, vat: { category: "S", rate: 15 } },
  ],
});

totals.lineExtensionAmount;  // => 104989
totals.taxTotal;             // => 25749
totals.payableAmount;        // => 130738

totals.taxSubtotals;
// => [
//      { category: "S", rate: 25, taxableAmount: 99999, taxAmount: 25000 },
//      { category: "S", rate: 15, taxableAmount: 4990, taxAmount: 749 },
//    ]
