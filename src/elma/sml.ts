/**
 * Peppol SML lookup: the participant id is lowercased, hashed with SHA-256, base32-encoded
 * (no padding) and queried as a DNS NAPTR record. The record's regexp holds the SMP URL.
 * Source: Peppol "CNAME to NAPTR Migration Process" (2025-04) and a live check on 2026-11-17.
 */
import { base32 } from "./base32.js";
import { ElmaLookupError } from "./errors.js";

export const PEPPOL_SML_ZONE = "sml.prod.tech.peppol.org";
export const PARTICIPANT_SCHEME = "iso6523-actorid-upis";
const SMP_SERVICE = "Meta:SMP";

export interface NaptrRecord {
  readonly flags: string;
  readonly service: string;
  readonly regexp: string;
  readonly replacement: string;
  readonly order: number;
  readonly preference: number;
}

export type NaptrResolver = (hostname: string) => Promise<readonly NaptrRecord[]>;

/** Hostname to query for a participant id such as `0192:974760673`. */
export async function smlHostname(participantId: string, zone = PEPPOL_SML_ZONE): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(participantId.toLowerCase()));
  return `${base32(new Uint8Array(digest)).toLowerCase()}.${PARTICIPANT_SCHEME}.participant.${zone}`;
}

/** Applies a `!.*!replacement!` NAPTR regexp (the only form Peppol uses). */
function smpUrlFromRegexp(regexp: string): string | undefined {
  const delimiter = regexp.charAt(0);
  const parts = regexp.split(delimiter);
  if (parts.length !== 4 || parts[1] !== ".*") return undefined;
  return isSafeSmpUrl(parts[2] ?? "") ? parts[2] : undefined;
}

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;
const LOCAL_SUFFIXES = ["localhost", ".localhost", ".local", ".internal", ".home.arpa"];

/**
 * The SMP URL comes from DNS, so it is untrusted. Only plain http(s) URLs to public host names
 * are followed: no IP literals, no local names, no credentials, query or fragment.
 */
export function isSafeSmpUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  if (url.username || url.password || url.search || url.hash || /[?#]/.test(value)) return false;
  const host = url.hostname.toLowerCase();
  if (host.startsWith("[") || host.includes(":") || IPV4.test(host)) return false;
  if (!host.includes(".") || LOCAL_SUFFIXES.some((s) => host === s || host.endsWith(s))) return false;
  return true;
}

/** Picks the SMP URL from NAPTR records (lowest order, then preference). */
export function smpUrlFromRecords(records: readonly NaptrRecord[]): string {
  const candidates = records
    .filter((r) => r.service === SMP_SERVICE && r.flags.toUpperCase() === "U")
    .sort((a, b) => a.order - b.order || a.preference - b.preference)
    .map((r) => smpUrlFromRegexp(r.regexp))
    .filter((u): u is string => u !== undefined);
  const url = candidates[0];
  if (!url) {
    throw new ElmaLookupError("NO_SMP_RECORD", "The SML answer has no usable SMP address.", "SML-svaret har ingen brukbar SMP-adresse.");
  }
  return url.endsWith("/") ? url : `${url}/`;
}

const NOT_FOUND_CODES = new Set(["ENOTFOUND", "ENODATA", "NXDOMAIN"]);

export function isNotFound(error: unknown): boolean {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" && NOT_FOUND_CODES.has(code);
}

/** Default resolver: `node:dns`, loaded lazily so importing this module makes no calls. */
export const nodeResolver: NaptrResolver = async (hostname) => {
  const dns = await import("node:dns");
  return dns.promises.resolveNaptr(hostname);
};
