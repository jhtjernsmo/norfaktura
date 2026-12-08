import { vatNumber } from "norfaktura";

vatNumber.isValid("no974760673mva");   // => true
vatNumber.format("974760673");         // => "NO 974760673 MVA"

vatNumber.format("974760673", { style: "compact" }); // => "NO974760673MVA"

vatNumber.parse("NO 974 760 673 MVA");
// => { ok: true, value: { orgNumber: "974760673", value: "NO974760673MVA" } }
