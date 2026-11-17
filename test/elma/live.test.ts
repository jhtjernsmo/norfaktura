/**
 * Live lookup against the real Peppol SML and ELMA. Skipped unless NORFAKTURA_LIVE=1.
 * Run: NORFAKTURA_LIVE=1 bun test test/elma/live.test.ts
 */
import { expect, test } from "bun:test";
import { canReceiveEhf } from "../../src/elma/index.js";

const enabled = process.env.NORFAKTURA_LIVE === "1";
const LIVE_TIMEOUT_MS = 15_000;

test.skipIf(!enabled)(
  "Brønnøysundregistrene (974760673) can receive EHF",
  async () => {
    const result = await canReceiveEhf("974760673", { timeoutMs: 10_000 });
    console.log(JSON.stringify({ ...result, documentTypes: result.documentTypes.length }, null, 2));
    expect(result.registered).toBe(true);
    expect(result.canReceive).toBe(true);
    expect(result.smpUrl).toStartWith("https://");
  },
  LIVE_TIMEOUT_MS,
);

test.skipIf(!enabled)(
  "a valid but unused organisation number is not registered",
  async () => {
    // 123456785 has a valid check digit; not expected to be a real Peppol participant.
    const result = await canReceiveEhf("123456785", { timeoutMs: 10_000 });
    expect(result.registered).toBe(false);
    expect(result.canReceive).toBe(false);
  },
  LIVE_TIMEOUT_MS,
);
