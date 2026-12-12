/** Runs in the browser: redraws the example invoice when a field changes. Bundled to demo.js by build.ts. */
import { demoInvoice, parseDemoFields } from "./lib/demo-invoice.ts";

const form = document.querySelector<HTMLElement>("#demo-form");
if (form) {
  const value = (name: string): string => form.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`)?.value ?? "";
  const update = (): void => {
    const { text, xml, valid } = demoInvoice(parseDemoFields(value("number"), value("hours"), value("rate")));
    for (const el of document.querySelectorAll<HTMLElement>("[data-demo]")) {
      const next = text[el.dataset.demo ?? ""] ?? "";
      if (el.textContent === next) continue;
      el.textContent = next;
      el.classList.remove("changed");
      void el.offsetWidth; // restart the highlight
      el.classList.add("changed");
    }
    const pre = document.querySelector("#demo-xml");
    if (pre) pre.innerHTML = xml; // escaped in demoInvoice
    const result = document.querySelector("#demo-valid");
    if (result) result.textContent = String(valid);
  };
  form.addEventListener("input", update);
  form.hidden = false;
  update(); // the browser may have kept values from before a reload
}
