/** Site-wide settings. Change values here, not in the pages. */
import pkg from "../package.json" with { type: "json" };
import { BIS_VERSION } from "../src/ehf/constants.ts";

/**
 * Public URL of the site, with a trailing slash. Used for canonical URLs, Open Graph, hreflang and the sitemap.
 * Override with SITE_URL=https://example.org/ when building for a custom domain.
 */
export const SITE_URL = withSlash(process.env.SITE_URL ?? "https://jhtjernsmo.github.io/norfaktura/");
/** Path part of SITE_URL, e.g. "/norfaktura/". Only the 404 page needs absolute paths. */
export const BASE_PATH = new URL(SITE_URL).pathname;

export const REPO_URL = "https://github.com/jhtjernsmo/norfaktura";
/** Linked from the footer. The English version is under en/. */
export const PORTFOLIO_URL = "https://tjernsmo.no/";
export const PACKAGE_NAME = pkg.name;
export const VERSION = pkg.version;
export const LICENSE = pkg.license;
export const AUTHOR = pkg.author;
export { BIS_VERSION };

/**
 * The install command, shown on every page that tells people how to install.
 * Edit it here only.
 */
export const INSTALL_COMMAND = `npm install ${pkg.name}`;
export const INSTALL_ALTERNATIVES = [`bun add ${pkg.name}`, `pnpm add ${pkg.name}`, `deno add npm:${pkg.name}`] as const;

/**
 * True since norfaktura 0.1.0 was published to npm (2026-12-08). While false, the install box carries a one-line notice.
 */
export const NPM_PUBLISHED = true;

/** Date shown as "last updated" and used as lastmod in the sitemap. */
export const LAST_UPDATED = process.env.SITE_LAST_UPDATED ?? "2026-12-12";

function withSlash(url: string): string {
  return url.endsWith("/") ? url : `${url}/`;
}
