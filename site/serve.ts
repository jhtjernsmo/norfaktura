/**
 * Serves site/dist under the same base path as GitHub Pages (/norfaktura/), so relative links,
 * the 404 page and absolute asset paths behave as they will in production.
 *   bun serve.ts            http://localhost:4173/norfaktura/
 */
import { existsSync, statSync } from "node:fs";
import { join, normalize } from "node:path";
import { BASE_PATH } from "./config.ts";

const DIST = join(import.meta.dir, "dist");
const PORT = Number(process.env.PORT ?? 4173);

function resolveFile(pathname: string): string | undefined {
  if (!pathname.startsWith(BASE_PATH)) return undefined;
  const rel = normalize(decodeURIComponent(pathname.slice(BASE_PATH.length)));
  if (rel.startsWith("..")) return undefined;
  const file = join(DIST, rel);
  if (existsSync(file) && statSync(file).isFile()) return file;
  const index = join(file, "index.html");
  if (existsSync(index)) return index;
  return undefined;
}

const server = Bun.serve({
  port: PORT,
  fetch(req) {
    const { pathname } = new URL(req.url);
    if (pathname === "/") return Response.redirect(BASE_PATH, 302);
    const isDir = pathname.endsWith("/");
    const file = resolveFile(pathname);
    if (file && !isDir && file.endsWith("index.html")) return Response.redirect(`${pathname}/`, 301);
    if (file) return new Response(Bun.file(file));
    return new Response(Bun.file(join(DIST, "404.html")), { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
  },
});
console.log(`Serving ${DIST} at http://localhost:${server.port}${BASE_PATH}`);
