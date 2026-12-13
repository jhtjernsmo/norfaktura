/** Parse-light validation of a generated EHF / Peppol BIS 3.0 XML document. */
import { NorfakturaError } from "../result.js";
import { parseXml, type ParsedElement } from "../xml/parse.js";
import { IssueCollector, type ValidationResult } from "./types.js";
import { checkCurrencies, checkSums, checkTaxCurrency } from "./xml-sums.js";
import { checkElements, checkHeader, checkParties, checkRoot } from "./xml-structure.js";

/**
 * Checks well-formedness, BIS 3.0 identifiers, required elements, the Norwegian rules
 * and the BR-CO sums. This is not a full Schematron validation.
 */
export function validateXml(xml: string): ValidationResult {
  const issues = new IssueCollector();
  let doc: ParsedElement;
  try {
    doc = parseXml(xml);
  } catch (error) {
    if (!(error instanceof NorfakturaError)) throw error;
    issues.fatal("NF-XML-WELLFORMED", "/", error.message, error.messageNo);
    return issues.result();
  }
  const info = checkRoot(issues, doc);
  if (!info) return issues.result();
  checkHeader(issues, doc, info);
  checkParties(issues, doc, info);
  checkElements(issues, doc, "");
  checkSums(issues, doc, info);
  checkCurrencies(issues, doc, info);
  checkTaxCurrency(issues, doc, info);
  return issues.result();
}
