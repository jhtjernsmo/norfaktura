import { kid, orgNumber } from "norfaktura";

// Kontroller organisasjonsnummer fra et skjema.
const svar = orgNumber.check("974 760 674");
if (!svar.ok) {
  svar.error.messageNo;
  // => "Organisasjonsnummeret har feil kontrollsiffer."
}

orgNumber.format("974760673");      // => "974 760 673"

// Lag KID med MOD10 eller MOD11, og kontroller den.
kid.generate("1001", "mod10");      // => "10017"
kid.isValid("10017");               // => true
