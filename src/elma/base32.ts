/** RFC 4648 base32 encoding without padding, as used for Peppol SML hostnames. */
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const MASK_5_BITS = 31;

export function base32(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = ((value << 8) | byte) & 0xffff;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & MASK_5_BITS];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & MASK_5_BITS];
  return out;
}
