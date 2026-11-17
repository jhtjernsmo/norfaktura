/** Small value checks shared by the rules. */

export const isBlank = (value: string | undefined | null): boolean =>
  value === undefined || value === null || String(value).trim().length === 0;

/** `YYYY-MM-DD` and a real calendar date (PEPPOL-EN16931-F001). */
export function isIsoDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export const isCountryCode = (value: string): boolean => /^[A-Z]{2}$/.test(value);
export const isCurrencyCode = (value: string): boolean => /^[A-Z]{3}$/.test(value);

/** IBAN check with ISO 7064 MOD 97-10. */
export function isValidIban(input: string): boolean {
  const iban = input.replace(/\s/g, "").toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  let remainder = 0;
  for (const ch of rearranged) {
    const value = ch >= "A" ? String(ch.charCodeAt(0) - 55) : ch;
    for (const digit of value) remainder = (remainder * 10 + Number(digit)) % 97;
  }
  return remainder === 1;
}
