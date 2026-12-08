import { orgNumber } from "norfaktura";

// A form handler: normalise the input, or return the message
// in the user's language.
function readOrgNumber(input: string, lang: "en" | "nb") {
  const result = orgNumber.check(input);
  if (result.ok) return { value: result.value };
  const { message, messageNo } = result.error;
  return { error: lang === "nb" ? messageNo : message };
}

readOrgNumber(" 974 760 673 ", "nb");   // => { value: "974760673" }

readOrgNumber("974760674", "nb");
// => { error: "Organisasjonsnummeret har feil kontrollsiffer." }
