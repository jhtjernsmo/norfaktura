/**
 * Runs the official Peppol BIS 3.0 validator (KoSIT in Docker) on our fixtures.
 * Skipped unless NORFAKTURA_GOLDEN=1, because it needs Docker and network access.
 * Run it with `bun run golden` or `NORFAKTURA_GOLDEN=1 bun test test/golden.test.ts`.
 */
import { expect, test } from "bun:test";
import { resolve } from "node:path";

const enabled = process.env.NORFAKTURA_GOLDEN === "1";
const GOLDEN_TIMEOUT_MS = 10 * 60 * 1000;

test.skipIf(!enabled)(
  "official Peppol BIS 3.0 artefacts accept all generated fixtures",
  () => {
    const script = resolve(import.meta.dir, "..", "scripts", "golden.ts");
    const proc = Bun.spawnSync(["bun", script], { stdout: "pipe", stderr: "pipe" });
    const output = proc.stdout.toString() + proc.stderr.toString();
    expect(output).not.toContain("SKIPPED");
    expect(output).toContain("negative control checked");
    expect(proc.exitCode).toBe(0);
  },
  GOLDEN_TIMEOUT_MS,
);
