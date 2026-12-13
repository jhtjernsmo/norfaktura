/** Supporting documents (BG-24): embedded files and links. */
import { isBase64 } from "../ehf/base64.js";
import { ATTACHMENT_MIME_TYPES } from "../ehf/constants.js";
import type { Attachment } from "../ehf/types.js";
import { isBlank } from "./checks.js";
import type { IssueCollector } from "./types.js";

function isWebAddress(value: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function checkFile(issues: IssueCollector, file: NonNullable<Attachment["file"]>, path: string): void {
  if (isBlank(file.name)) {
    issues.fatal("NF-ATTACHMENT", `${path}.name`, "An attached file must have a file name.", "Et vedlegg må ha filnavn.");
  }
  if (!(ATTACHMENT_MIME_TYPES as readonly string[]).includes(file.mimeType)) {
    issues.fatal(
      "BR-CL-24",
      `${path}.mimeType`,
      `Attached files can be PDF, PNG, JPEG, CSV, XLSX or ODS, got "${file.mimeType}".`,
      `Vedlegg kan være PDF, PNG, JPEG, CSV, XLSX eller ODS, fikk «${file.mimeType}».`,
    );
  }
  const { content } = file;
  if (content instanceof Uint8Array ? content.length > 0 : typeof content === "string" && content !== "" && isBase64(content)) return;
  issues.fatal(
    "NF-ATTACHMENT",
    `${path}.content`,
    "The file content must be bytes (Uint8Array) or a base64 string, and not empty.",
    "Filinnholdet må være bytes (Uint8Array) eller en base64-streng, og ikke tomt.",
  );
}

export function checkAttachments(issues: IssueCollector, attachments: readonly Attachment[] | undefined): void {
  attachments?.forEach((attachment, i) => {
    const path = `attachments[${i}]`;
    if (isBlank(attachment.id)) {
      issues.fatal("BR-52", `${path}.id`, "An attachment must have a reference (id).", "Et vedlegg må ha en referanse (id).");
    }
    if (attachment.file === undefined && attachment.url === undefined) {
      issues.fatal("NF-ATTACHMENT", path, "An attachment needs a file or a url.", "Et vedlegg må ha en fil eller en url.");
    }
    if (attachment.file !== undefined) checkFile(issues, attachment.file, `${path}.file`);
    if (attachment.url !== undefined && !isWebAddress(attachment.url)) {
      issues.fatal(
        "NF-ATTACHMENT",
        `${path}.url`,
        "The url must be a full address that starts with https:// or http://.",
        "url må være en full adresse som starter med https:// eller http://.",
      );
    }
  });
}
