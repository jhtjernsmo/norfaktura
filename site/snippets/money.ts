import { money } from "norfaktura";

money.toOre("1234,50");      // => 123450
money.toOre("1234.50");      // => 123450
money.toOre(19.99);          // => 1999
money.formatAmount(123450);  // => "1234.50"
money.formatAmount(-50);     // => "-0.50"
