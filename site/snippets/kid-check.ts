import { kid } from "norfaktura";

kid.isValid("10017");            // => true
kid.isValid("10017", "mod11");   // => false
kid.check("10014");
// => { ok: true, value: { kid: "10014", method: "mod11" } }

kid.check("10015");
// => { ok: false, error: {
//      code: "INVALID_CHECKSUM",
//      message: "The KID check digit is wrong.",
//      messageNo: "KID-en har feil kontrollsiffer." } }

kid.check("1");
// => { ok: false, error: {
//      code: "INVALID_LENGTH",
//      message: "A KID must be 2-25 characters.",
//      messageNo: "En KID må være 2-25 tegn." } }
