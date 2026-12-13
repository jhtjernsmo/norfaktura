/** `cac:AdditionalDocumentReference`: supporting documents (BG-24). */
import { toBase64 } from "./base64.js";
import { cac, cbc, type Node } from "./common.js";
import type { Attachment } from "./types.js";

function embedded(file: Attachment["file"]): Node {
  if (!file) return undefined;
  const content = typeof file.content === "string" ? file.content : toBase64(file.content);
  return cbc("EmbeddedDocumentBinaryObject", content, { mimeCode: file.mimeType, filename: file.name });
}

export function attachmentReference(attachment: Attachment): Node {
  return cac("AdditionalDocumentReference", [
    cbc("ID", attachment.id),
    cbc("DocumentDescription", attachment.description),
    cac("Attachment", [embedded(attachment.file), cac("ExternalReference", [cbc("URI", attachment.url)])]),
  ]);
}
