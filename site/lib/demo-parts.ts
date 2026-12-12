/** The example invoice and its XML on the English and Norwegian front pages. */
import { DEMO_DEFAULTS, DEMO_RATES, demoInvoice } from "./demo-invoice.ts";
import type { PageLang } from "./page.ts";

const demo = demoInvoice(DEMO_DEFAULTS);
const field = (name: string, tag = "span", attrs = ""): string => `<${tag}${attrs} data-demo="${name}">${demo.text[name]}</${tag}>`;

/** Hidden until demo.js has loaded, since the fields do nothing without it. */
export function demoForm(lang: PageLang): string {
  const t = lang === "nb" ? ["Fakturanummer", "Timer", "MVA-sats"] : ["Invoice number", "Hours", "MVA rate"];
  return `<div id="demo-form" class="demo-form" role="group" aria-label="${lang === "nb" ? "Endre fakturaen" : "Change the invoice"}" hidden>
<p><label for="demo-number">${t[0]}</label><input id="demo-number" type="text" name="number" inputmode="numeric" maxlength="12" autocomplete="off" value="${DEMO_DEFAULTS.number}"></p>
<p><label for="demo-hours">${t[1]}</label><input id="demo-hours" name="hours" type="number" min="0.5" max="1000" step="0.5" value="${DEMO_DEFAULTS.hours}"></p>
<p><label for="demo-rate">${t[2]}</label><select id="demo-rate" name="rate">${DEMO_RATES.map((r) => `<option value="${r}">${r} %</option>`).join("")}</select></p>
</div>`;
}

export function demoPaper(lang: PageLang): string {
  return `<div class="paper" lang="nb" role="group" aria-label="${lang === "nb" ? "Eksempelfaktura" : "Example invoice"}">
<div class="paper-top"><p><strong>Fjordlys AS</strong><br>Storgata 1, 0155 Oslo<br>NO 123 456 785 MVA</p><p class="paper-title">Faktura</p></div>
<div class="paper-info"><p><span>Til</span><br>Kunde AS<br>Oslo</p>
<dl><dt>Fakturanr.</dt>${field("number", "dd")}<dt>Fakturadato</dt><dd>17.11.2026</dd><dt>Forfall</dt><dd>01.12.2026</dd></dl></div>
<table><thead><tr><th scope="col">Beskrivelse</th><th scope="col">Timer</th><th scope="col">Pris</th><th scope="col">Beløp</th></tr></thead>
<tbody><tr><td>Konsulenttimer</td>${field("hours", "td")}<td>1 200,00</td>${field("line", "td")}</tr></tbody></table>
<dl class="paper-sum"><dt>Netto</dt>${field("net", "dd")}${field("rate", "dt")}${field("vat", "dd")}<dt>Å betale</dt>${field("total", "dd")}</dl>
<dl class="giro"><div><dt>KID</dt>${field("kid", "dd")}</div><div><dt>Beløp</dt>${field("amount", "dd")}</div><div><dt>Til konto</dt><dd>1234.56.78903</dd></div></dl>
</div>`;
}

export function demoXml(heading: string, text: string): string {
  return `<section class="ehf"><div class="ehf-inner"><div><h2>${heading}</h2>${text}<p class="valid"><code>validate(xml).valid</code> <output id="demo-valid">${demo.valid}</output></p></div>
<pre id="demo-xml" tabindex="0">${demo.xml}</pre></div></section>`;
}
