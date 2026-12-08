import { kid, NorfakturaError } from "norfaktura";

try {
  kid.generate("12A4", "mod10");
} catch (error) {
  if (!(error instanceof NorfakturaError)) throw error;
  error.code;       // => "INVALID_CHARACTERS"
  error.message;    // => "KID base may only contain digits."
  error.messageNo;  // => "KID-grunnlaget kan bare inneholde sifre."
}
