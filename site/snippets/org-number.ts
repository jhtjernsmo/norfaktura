import { orgNumber } from "norfaktura";

orgNumber.isValid("974760673");     // => true
orgNumber.format("974760673");      // => "974 760 673"

orgNumber.check("974 760 674");
// => { ok: false, error: {
//      code: "INVALID_CHECKSUM",
//      message: "The organisation number has a wrong check digit.",
//      messageNo: "Organisasjonsnummeret har feil kontrollsiffer." } }

orgNumber.check("97476067");
// => { ok: false, error: {
//      code: "INVALID_LENGTH",
//      message: "The organisation number must have 9 digits.",
//      messageNo: "Organisasjonsnummeret må ha 9 sifre." } }
