import { vat } from "norfaktura";

vat.addVat(10000, 25);     // => { excl: 10000, vat: 2500, incl: 12500 }
vat.addVat(12345, 15);     // => { excl: 12345, vat: 1852, incl: 14197 }
vat.removeVat(9999, 25);   // => { excl: 7999, vat: 2000, incl: 9999 }
vat.vatAmount(4990, 12);   // => 599
vat.RATES;                 // => { standard: 25, food: 15, low: 12, zero: 0 }
