/**
 * Runs every code example in site/snippets/ against the packed package (npm pack of the repo),
 * exactly as a user would install it, and type-checks them.
 *
 *   bun snippets.ts               run all, including the live ELMA lookups
 *   SNIPPETS_OFFLINE=1 bun snippets.ts   skip snippets marked // @network
 *
 * A line `expr; // => value` asserts that expr matches value (objects: the listed keys must match;
 * arrays: same length, each item matches). The `// => value` comment may also sit on its own line
 * right after the statement, and a long value may continue on the next lines as `//   ...`.
 */
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { SNIPPET_DIR } from "./lib/snippets.ts";

const ROOT = resolve(import.meta.dir, "..");
const WORK = join(import.meta.dir, ".artifacts", "snippet-run");
const OFFLINE = process.env.SNIPPETS_OFFLINE === "1";
const RUN_TIMEOUT_MS = 30_000;

function run(cmd: string, args: string[], cwd: string): { ok: boolean; out: string } {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8", timeout: RUN_TIMEOUT_MS * 4 });
  return { ok: r.status === 0, out: `${r.stdout ?? ""}${r.stderr ?? ""}`.trim() };
}

function must(cmd: string, args: string[], cwd: string): string {
  const r = run(cmd, args, cwd);
  if (!r.ok) throw new Error(`${cmd} ${args.join(" ")} failed:\n${r.out}`);
  return r.out;
}

const EXPECT_HELPER = `
import { isDeepStrictEqual, inspect } from "node:util";
function matches(actual, expected) {
  if (Array.isArray(expected)) {
    return Array.isArray(actual) && actual.length === expected.length && expected.every((e, i) => matches(actual[i], e));
  }
  if (expected !== null && typeof expected === "object") {
    return actual !== null && typeof actual === "object" && Object.keys(expected).every((k) => matches(actual[k], expected[k]));
  }
  return isDeepStrictEqual(actual, expected);
}
export function __expect(actual, expected, where) {
  if (!matches(actual, expected)) {
    throw new Error(where + ": expected " + inspect(expected, { depth: 6 }) + ", got " + inspect(actual, { depth: 6 }));
  }
  globalThis.__checks = (globalThis.__checks ?? 0) + 1;
}
process.on("beforeExit", () => console.log("checks:" + (globalThis.__checks ?? 0)));
`;

/** Rewrites `expr; // => value` lines into assertions. */
export function instrument(source: string, file: string): { code: string; assertions: number } {
  const input = source.split("\n");
  const out: string[] = [];
  let assertions = 0;
  const where = (n: number): string => JSON.stringify(`${file}:${n + 1}`);
  /** Reads `//   ...` continuation lines after line i. Returns the extra text and the last line used. */
  const continuation = (i: number): [string, number] => {
    let text = "";
    while (/^\s*\/\/\s{2,}\S/.test(input[i + 1] ?? "")) {
      i += 1;
      text += ` ${(input[i] ?? "").replace(/^\s*\/\//, "")}`;
    }
    return [text, i];
  };
  for (let i = 0; i < input.length; i++) {
    const line = input[i] ?? "";
    // Form 1: `expr; // => value`
    const inline = /^(\s*)(.+?);\s*\/\/ => (.+)$/.exec(line);
    // Form 2: `expr;` on one line, `// => value` on the next.
    const below = /^\s*\/\/ => (.+)$/.exec(line);
    if (inline) {
      const [more, last] = continuation(i);
      out.push(`${inline[1]}__expect((${inline[2]}), (${inline[3]}${more}), ${where(i)});`);
      for (let k = i; k < last; k++) out.push("");
      i = last;
      assertions += 1;
    } else if (below) {
      const prev = /^(\s*)(.+);\s*$/.exec(out[out.length - 1] ?? "");
      if (!prev) throw new Error(`${file}:${i + 1}: "// =>" must follow an expression statement`);
      const [more, last] = continuation(i);
      out[out.length - 1] = `${prev[1]}__expect((${prev[2]}), (${below[1]}${more}), ${where(i - 1)});`;
      for (let k = i; k <= last; k++) out.push("");
      i = last;
      assertions += 1;
    } else {
      if (line.includes("// =>")) throw new Error(`${file}:${i + 1}: unrecognised "// =>" line`);
      out.push(line);
    }
  }
  return { code: `import { __expect } from "./expect.mjs";\n${out.join("\n")}`, assertions };
}

function preparePackage(): void {
  console.log("Building the package and packing it ...");
  must("bun", ["run", "build"], ROOT);
  rmSync(WORK, { recursive: true, force: true });
  mkdirSync(join(WORK, "pack"), { recursive: true });
  const tgz = must("npm", ["pack", "--silent", "--pack-destination", join(WORK, "pack")], ROOT).split("\n").pop() ?? "";
  const pkgDir = join(WORK, "node_modules", "norfaktura");
  mkdirSync(pkgDir, { recursive: true });
  must("tar", ["-xzf", join(WORK, "pack", tgz), "-C", pkgDir, "--strip-components=1"], WORK);
  writeFileSync(join(WORK, "package.json"), JSON.stringify({ type: "module", private: true }));
  writeFileSync(join(WORK, "expect.mjs"), EXPECT_HELPER);
  console.log(`Packed ${tgz}`);
}

function typecheck(files: string[]): boolean {
  const dir = join(WORK, "typecheck");
  mkdirSync(dir, { recursive: true });
  for (const f of files) cpSync(join(SNIPPET_DIR, f), join(dir, f));
  writeFileSync(
    join(WORK, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ES2022", module: "NodeNext", moduleResolution: "NodeNext", lib: ["ES2022", "DOM"], strict: true,
        noEmit: true, skipLibCheck: true, allowImportingTsExtensions: true, typeRoots: [join(ROOT, "node_modules", "@types")], types: ["node"],
      },
      include: ["typecheck/*.ts"],
    }),
  );
  const r = run(join(ROOT, "node_modules", ".bin", "tsc"), ["-p", "tsconfig.json"], WORK);
  console.log(r.ok ? "Type check: ok" : `Type check FAILED:\n${r.out}`);
  return r.ok;
}

function main(): void {
  preparePackage();
  const files = readdirSync(SNIPPET_DIR).filter((f) => f.endsWith(".ts")).sort();
  let failed = 0;
  let skipped = 0;
  for (const file of files) {
    const source = readFileSync(join(SNIPPET_DIR, file), "utf8");
    if (OFFLINE && source.includes("// @network")) {
      console.log(`skip  ${file} (network)`);
      skipped += 1;
      continue;
    }
    const { code, assertions } = instrument(source, file);
    writeFileSync(join(WORK, file), code);
    const r = spawnSync("node", [file], { cwd: WORK, encoding: "utf8", timeout: RUN_TIMEOUT_MS });
    const out = `${r.stdout ?? ""}${r.stderr ?? ""}`;
    const checks = Number(/checks:(\d+)/.exec(out)?.[1] ?? "-1");
    if (r.status === 0 && checks === assertions) {
      console.log(`ok    ${file} (${assertions} checks)`);
    } else {
      failed += 1;
      console.log(`FAIL  ${file} (${checks}/${assertions} checks)\n${out.trim()}`);
    }
  }
  const typesOk = typecheck(files);
  console.log(`\n${files.length - failed - skipped} passed, ${failed} failed, ${skipped} skipped, ${must("node", ["--version"], WORK)}`);
  if (failed > 0 || !typesOk) process.exit(1);
}

main();
