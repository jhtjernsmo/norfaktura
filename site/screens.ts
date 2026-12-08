/**
 * Screenshots of key pages at desktop (1440) and phone (390) width, for review.
 * Starts its own server. Output: site/.artifacts/screens/ (gitignored).
 *   bun screens.ts [path ...]
 */
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { BASE_PATH } from "./config.ts";

const OUT = join(import.meta.dir, ".artifacts", "screens");
const PORT = 4174;
const DEFAULT_PATHS = ["", "docs/ehf/", "no/", "e-invoicing-norway/"];
const WIDTHS = [
  ["desktop", 1440, 900],
  ["phone", 390, 844],
] as const;

const server = Bun.spawn(["bun", join(import.meta.dir, "serve.ts")], { env: { ...process.env, PORT: String(PORT) }, stdout: "ignore" });
await Bun.sleep(600);
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
try {
  const paths = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_PATHS;
  for (const scheme of ["light", "dark"] as const) {
    for (const [name, width, height] of WIDTHS) {
      const page = await browser.newPage({ viewport: { width, height }, colorScheme: scheme });
      for (const path of paths) {
        await page.goto(`http://localhost:${PORT}${BASE_PATH}${path}`, { waitUntil: "load" });
        const slug = (path.replace(/\/$/, "").replaceAll("/", "-") || "home");
        const file = join(OUT, `${slug}-${name}${scheme === "dark" ? "-dark" : ""}.png`);
        await page.screenshot({ path: file, fullPage: true });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        console.log(`${file}${overflow > 0 ? `  HORIZONTAL OVERFLOW ${overflow}px` : ""}`);
      }
      await page.close();
    }
    if (process.env.SCREENS_DARK !== "1") break;
  }
} finally {
  await browser.close();
  server.kill();
}
