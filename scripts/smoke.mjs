// Smoke test of the built package (dist/). Runs on Node 20+, Bun and Deno.
import * as main from "../dist/index.js";
import * as elma from "../dist/elma/index.js";

if (typeof main.VERSION !== "string") throw new Error("main entry point did not load");
if (typeof elma !== "object") throw new Error("elma entry point did not load");
console.log("smoke ok", main.VERSION);
