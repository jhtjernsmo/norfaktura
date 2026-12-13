/** VAT in Norwegian kroner on documents in another currency. */
import { DEFAULT_CURRENCY } from "../ehf/constants.js";
import { scaleQuantity } from "../money/amount.js";
import { NorfakturaError } from "../result.js";
import type { AnyDocument } from "./rules-document.js";
import type { IssueCollector } from "./types.js";

const PATH = "exchangeRate";

function isUsableRate(rate: unknown): boolean {
  if (typeof rate !== "number" || !(rate > 0)) return false;
  try {
    scaleQuantity(rate);
    return true;
  } catch (error) {
    if (error instanceof NorfakturaError) return false;
    throw error;
  }
}

/** The rate itself: only with a foreign currency, positive, at most six decimals. */
export function checkExchangeRate(issues: IssueCollector, doc: AnyDocument): void {
  if (doc.exchangeRate === undefined) return;
  if ((doc.currency ?? DEFAULT_CURRENCY) === DEFAULT_CURRENCY) {
    issues.fatal(
      "PEPPOL-EN16931-R005",
      PATH,
      "An exchange rate is only for documents in another currency than NOK.",
      "Valutakurs brukes bare når dokumentet har en annen valuta enn NOK.",
    );
    return;
  }
  if (!isUsableRate(doc.exchangeRate)) {
    issues.fatal(
      "NF-EXCHANGE-RATE",
      PATH,
      `The exchange rate must be kroner per 1 ${doc.currency}, above zero and with at most 6 decimals, got ${String(doc.exchangeRate)}.`,
      `Valutakursen må være kroner per 1 ${doc.currency}, over null og med maks 6 desimaler, fikk ${String(doc.exchangeRate)}.`,
    );
  }
}

/** Bokføringsforskriften § 5-1-1 no. 6: VAT must be stated in Norwegian kroner. */
export function checkVatInNok(issues: IssueCollector, doc: AnyDocument, taxTotal: number): void {
  if ((doc.currency ?? DEFAULT_CURRENCY) === DEFAULT_CURRENCY || taxTotal === 0 || doc.exchangeRate !== undefined) return;
  issues.fatal(
    "NF-VAT-NOK",
    PATH,
    `VAT must also be stated in NOK when the document is in ${doc.currency}: give exchangeRate (bokføringsforskriften § 5-1-1 no. 6).`,
    `Merverdiavgift må også oppgis i norske kroner når dokumentet er i ${doc.currency}: oppgi exchangeRate (bokføringsforskriften § 5-1-1 nr. 6).`,
  );
}
