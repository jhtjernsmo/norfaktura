/** Base64 for embedded files, without Node's Buffer. */

// Divisible by 3, so every chunk encodes without padding; small enough for a call's argument list.
const CHUNK_BYTES = 0x6000;

export function toBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK_BYTES) {
    parts.push(btoa(String.fromCharCode(...bytes.subarray(i, i + CHUNK_BYTES))));
  }
  return parts.join("");
}

/** Standard base64 with padding and no line breaks. */
export function isBase64(value: string): boolean {
  return value.length % 4 === 0 && /^[A-Za-z0-9+/]*={0,2}$/.test(value);
}
