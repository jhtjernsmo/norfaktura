import { accountNumber } from "norfaktura";

accountNumber.isValid("1234.56.78903");    // => true
accountNumber.check("1234 56 78903");
// => { ok: true, value: "12345678903" }
accountNumber.format("12345678903");       // => "1234.56.78903"
accountNumber.check("12345678904").ok;     // => false

accountNumber.format("12345678903", { separator: " " }); // => "1234 56 78903"
