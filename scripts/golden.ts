/**
 * Golden test: validates our generated fixtures with the official Peppol BIS Billing 3.0
 * artefacts, run by the KoSIT validator in Docker.
 *
 * The artefacts are downloaded into `.golden/` (gitignored) at test time. They are never
 * committed or published: the OpenPeppol rules carry no licence that allows redistribution.
 *
 * Exit codes: 0 = all fixtures accepted (or skipped because Docker is unavailable),
 * 1 = a fixture was rejected, 2 = setup failed.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildCreditNote, buildInvoice } from "../src/index.js";
import { goldenFixtures, negativeControl } from "../test/fixtures/golden.js";

const ROOT = resolve(import.meta.dir, "..", ".golden");
const NEGATIVE_CONTROL = "negative-control.xml";
const DOCKER_IMAGE = "eclipse-temurin:21-jre";
const ARTEFACTS = [
  {
    file: "validator-1.6.3-standalone.jar",
    url: "https://github.com/itplr-kosit/validator/releases/download/v1.6.3/validator-1.6.3-standalone.jar",
    sha256: "799e64befca97d4080e03608c80b85dd5a5ecc5f4ae4f35d1116ec2855b9a7c9",
  },
  {
    file: "validation-configuration-bis-3.0.21.zip",
    url: "https://github.com/itplr-kosit/validator-configuration-bis/releases/download/release-3.0.21/validation-configuration-bis-3.0.21.zip",
    sha256: "399395de5f6240a76ccc5751e4ee9dd329e37f5f7cfe4ee5c93188294ce8cd68",
  },
] as const;

function run(cmd: string[], quiet = false): { code: number; out: string } {
  const proc = Bun.spawnSync(cmd, { stdout: "pipe", stderr: "pipe" });
  const out = proc.stdout.toString() + proc.stderr.toString();
  if (!quiet && proc.exitCode !== 0) console.error(out);
  return { code: proc.exitCode ?? 1, out };
}

async function download(dir: string): Promise<void> {
  mkdirSync(dir, { recursive: true });
  for (const a of ARTEFACTS) {
    const path = join(dir, a.file);
    if (!existsSync(path)) {
      console.log(`Downloading ${a.url}`);
      const response = await fetch(a.url);
      if (!response.ok) throw new Error(`Download failed (${response.status}): ${a.url}`);
      writeFileSync(path, new Uint8Array(await response.arrayBuffer()));
    }
    const hash = createHash("sha256").update(readFileSync(path)).digest("hex");
    if (hash !== a.sha256) throw new Error(`Checksum mismatch for ${a.file}: ${hash}`);
  }
}

function writeFixtures(dir: string): string[] {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const names = goldenFixtures.map((f) => {
    const xml = f.kind === "invoice" ? buildInvoice(f.input) : buildCreditNote(f.input);
    const name = `${f.name}.xml`;
    writeFileSync(join(dir, name), xml);
    return name;
  });
  // Proves the harness can fail: built without our validation, so the official rules must reject it.
  writeFileSync(join(dir, NEGATIVE_CONTROL), buildInvoice(negativeControl, { skipValidation: true }));
  return [...names, NEGATIVE_CONTROL];
}

interface Finding {
  readonly id: string;
  readonly flag: string;
  readonly text: string;
}

/**
 * Reads a KoSIT report. Every XSD and Schematron finding is a `rep:message` with a level
 * (error / warning / information) and the rule ID in `code`. The overall recommendation
 * is `rep:accept` or `rep:reject`; warnings such as NO-R-002 do not cause a reject.
 */
function readReport(path: string): { accepted: boolean; findings: Finding[] } {
  const report = readFileSync(path, "utf8");
  const findings = [...report.matchAll(/<rep:message\b([^>]*)>([\s\S]*?)<\/rep:message>/g)].map((m) => ({
    id: /\bcode="([^"]*)"/.exec(m[1] ?? "")?.[1] ?? "XSD",
    flag: /\blevel="([^"]*)"/.exec(m[1] ?? "")?.[1] ?? "?",
    text: (m[2] ?? "").replace(/\s+/g, " ").trim().slice(0, 140),
  }));
  return { accepted: /<rep:accept\b/.test(report), findings };
}

async function main(): Promise<number> {
  if (run(["docker", "info"], true).code !== 0) {
    console.log("SKIPPED: Docker is not available.");
    return 0;
  }
  const dl = join(ROOT, "dl");
  const config = join(ROOT, "config");
  await download(dl);
  rmSync(config, { recursive: true, force: true });
  if (run(["unzip", "-oq", join(dl, ARTEFACTS[1].file), "-d", config]).code !== 0) throw new Error("unzip failed");
  const files = writeFixtures(join(ROOT, "input"));
  const reports = join(ROOT, "reports");
  rmSync(reports, { recursive: true, force: true });
  mkdirSync(reports, { recursive: true });
  const kosit = run([
    "docker", "run", "--rm", "--user", `${process.getuid?.() ?? 0}:${process.getgid?.() ?? 0}`,
    "-v", `${ROOT}:/work`, "-w", "/work", DOCKER_IMAGE,
    "java", "-jar", `dl/${ARTEFACTS[0].file}`, "-s", "config/scenarios.xml", "-r", "config", "-o", "reports",
    ...files.map((f) => `input/${f}`),
  ]);
  if (readdirSync(reports).length === 0) throw new Error(`KoSIT produced no reports:\n${kosit.out}`);

  let failed = 0;
  for (const file of files) {
    const reportFile = readdirSync(reports).find((r) => r.startsWith(file.replace(/\.xml$/, "")) && r.endsWith(".xml"));
    if (!reportFile) throw new Error(`No report for ${file}`);
    const { accepted, findings } = readReport(join(reports, reportFile));
    const ok = accepted && !findings.some((f) => f.flag === "error");
    if (file === NEGATIVE_CONTROL) {
      const caught = !ok && findings.some((f) => f.id === "PEPPOL-EN16931-R003");
      if (!caught) failed++;
      console.log(`${caught ? "REJECTED as expected" : "NOT REJECTED (harness broken)"}  ${file}`);
      continue;
    }
    if (!ok) failed++;
    console.log(`${ok ? "ACCEPTED" : "REJECTED"}  ${file}`);
    for (const f of findings) console.log(`    ${f.flag.padEnd(7)} ${f.id}: ${f.text}`);
  }
  console.log(`\n${files.length - 1 - failed}/${files.length - 1} fixtures accepted by Peppol BIS 3.0.21 artefacts (KoSIT); negative control checked.`);
  return failed === 0 ? 0 : 1;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(2);
  },
);
