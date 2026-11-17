/** Checksum helpers shared by the Norwegian number validators. */

/** Removes spaces and dots, the separators people commonly type in Norwegian numbers. */
export function stripSeparators(value: string): string {
  return value.replace(/[\s.]/g, "");
}

export function isDigits(value: string): boolean {
  return /^\d+$/.test(value);
}

/** Luhn (MOD10) check digit for a string of digits. */
export function mod10CheckDigit(digits: string): number {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 0) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return (10 - (sum % 10)) % 10;
}

/**
 * MOD11 check value with the given weights applied from the right.
 * Returns 0..10; 10 means "no valid single check digit" (KID uses '-' for it).
 */
export function mod11CheckValue(digits: string, weightsFromRight: readonly number[]): number {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    const weight = weightsFromRight[i % weightsFromRight.length] ?? 0;
    sum += weight * Number(digits[digits.length - 1 - i]);
  }
  const check = 11 - (sum % 11);
  return check === 11 ? 0 : check;
}

/** Weights 2,3,4,5,6,7 repeated from the right (KID MOD11, account and org numbers). */
export const MOD11_WEIGHTS = [2, 3, 4, 5, 6, 7] as const;
