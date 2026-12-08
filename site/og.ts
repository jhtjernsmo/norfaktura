/**
 * Renders the Open Graph images (1200x630) and the PNG icons from HTML with Playwright.
 * The PNGs are committed in site/static/, so the site build itself needs no browser.
 *   bun og.ts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { BIS_VERSION } from "./config.ts";

const STATIC = join(import.meta.dir, "static");

interface Card {
  readonly file: string;
  readonly lang: string;
  readonly title: string;
  readonly lines: readonly string[];
  readonly footer: string;
}

const CARDS: readonly Card[] = [
  {
    file: "og.png",
    lang: "en",
    title: "Norwegian invoicing for TypeScript",
    lines: ["KID, account and org numbers, MVA in øre", `EHF / Peppol BIS Billing ${BIS_VERSION} builder and validator`, "ELMA lookup. Zero dependencies."],
    footer: "MIT licence",
  },
  {
    file: "og-no.png",
    lang: "nb",
    title: "EHF-faktura, KID og MVA i TypeScript",
    lines: ["KID-nummer, kontonummer og organisasjonsnummer", `EHF / Peppol BIS Billing ${BIS_VERSION}: bygg og valider`, "ELMA-oppslag. Ingen avhengigheter."],
    footer: "MIT-lisens",
  },
];

function cardHtml(card: Card): string {
  return `<!doctype html><html lang="${card.lang}"><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 1200px; height: 630px; background: #ffffff; color: #1c2127; font-family: "Noto Sans", "DejaVu Sans", system-ui, sans-serif; }
  .card { position: relative; height: 100%; padding: 72px 80px; display: flex; flex-direction: column; border-top: 16px solid #0b5aa2; }
  .name { font-family: "Noto Sans Mono", "DejaVu Sans Mono", monospace; font-size: 34px; font-weight: 700; color: #0b5aa2; }
  h1 { margin-top: 36px; font-size: 68px; line-height: 1.08; letter-spacing: -1.5px; font-weight: 700; max-width: 960px; }
  ul { list-style: none; padding: 0; margin-top: 36px; font-size: 30px; line-height: 1.5; color: #3a434d; }
  li::before { content: ""; display: inline-block; width: 12px; height: 12px; margin: 0 18px 4px 0; background: #0b5aa2; }
  .foot { position: absolute; left: 80px; right: 80px; bottom: 56px; display: flex; justify-content: space-between; font-size: 24px; color: #545d68; border-top: 2px solid #d9dee4; padding-top: 20px; }
  .code { font-family: "Noto Sans Mono", "DejaVu Sans Mono", monospace; }
</style></head><body><div class="card">
  <div class="name">norfaktura</div>
  <h1>${card.title}</h1>
  <ul>${card.lines.map((l) => `<li>${l}</li>`).join("")}</ul>
  <div class="foot"><span class="code">github.com/jhtjernsmo/norfaktura</span><span>${card.footer}</span></div>
</div></body></html>`;
}

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const card of CARDS) {
    await page.setContent(cardHtml(card));
    await page.screenshot({ path: join(STATIC, card.file), type: "png" });
    console.log(`Wrote ${card.file}`);
  }
  const svg = readFileSync(join(STATIC, "favicon.svg"), "utf8");
  for (const [file, size] of [["favicon.png", 32], ["apple-touch-icon.png", 180]] as const) {
    const icon = await browser.newPage({ viewport: { width: size, height: size } });
    await icon.setContent(`<html><body style="margin:0">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
    await icon.screenshot({ path: join(STATIC, file), type: "png", omitBackground: true });
    await icon.close();
    console.log(`Wrote ${file}`);
  }
} finally {
  await browser.close();
}
