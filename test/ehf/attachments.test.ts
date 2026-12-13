import { describe, expect, test } from "bun:test";
import { type Attachment, buildCreditNote, buildInvoice, validate, validateXml } from "../../src/index.js";
import { parseXml } from "../../src/xml/parse.js";
import { findAll, findFirst, textOf } from "../../src/xml/query.js";
import { basicInvoice, creditNote } from "../fixtures/documents.js";

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0xff, 0x00]);
const file = { name: "timer.pdf", mimeType: "application/pdf", content: pdf } as const;
const withAttachments = (...attachments: Attachment[]) => ({ ...basicInvoice, attachments });
const errors = (attachment: unknown) => validate(withAttachments(attachment as Attachment)).errors.map((e) => [e.ruleId, e.path]);
const BINARY = ["cac:AdditionalDocumentReference", "cac:Attachment", "cbc:EmbeddedDocumentBinaryObject"];

describe("attachments", () => {
  test("embeds a file as base64 with name and type", () => {
    const doc = parseXml(buildInvoice(withAttachments({ id: "T-1", description: "Timeliste", file })));
    const binary = findFirst(doc, BINARY);

    expect(textOf(findFirst(doc, ["cac:AdditionalDocumentReference", "cbc:ID"]))).toBe("T-1");
    expect(textOf(findFirst(doc, ["cac:AdditionalDocumentReference", "cbc:DocumentDescription"]))).toBe("Timeliste");
    expect(binary?.attrs).toEqual({ mimeCode: "application/pdf", filename: "timer.pdf" });
    expect(textOf(binary)).toBe(Buffer.from(pdf).toString("base64"));
  });

  test("gives the same XML for bytes, a Buffer and base64", () => {
    const build = (content: Uint8Array | string) => buildInvoice(withAttachments({ id: "T-1", file: { ...file, content } }));
    expect(build(Buffer.from(pdf).toString("base64"))).toBe(build(pdf));
    expect(build(Buffer.from(pdf))).toBe(build(pdf));
  });

  test("handles a 3 MB file", () => {
    const large = Uint8Array.from({ length: 3_000_001 }, (_, i) => i % 251);
    const xml = buildInvoice(withAttachments({ id: "Stor", file: { ...file, content: large } }));
    const text = textOf(findFirst(parseXml(xml), BINARY)) ?? "";
    expect(Buffer.from(text, "base64").equals(Buffer.from(large))).toBe(true);
    expect(validateXml(xml).errors).toEqual([]);
  });

  test("writes links, several attachments and attachments on credit notes", () => {
    const attachments: Attachment[] = [{ id: "A", file }, { id: "B", url: "https://example.com/b.pdf?x=1&y=2" }];
    for (const xml of [buildInvoice(withAttachments(...attachments)), buildCreditNote({ ...creditNote, attachments })]) {
      const doc = parseXml(xml);
      expect(findAll(doc, ["cac:AdditionalDocumentReference"])).toHaveLength(2);
      expect(textOf(findFirst(doc, ["cac:AdditionalDocumentReference", "cac:Attachment", "cac:ExternalReference", "cbc:URI"]))).toBe("https://example.com/b.pdf?x=1&y=2");
      expect(validateXml(xml).valid).toBe(true);
    }
  });

  test("reports what is wrong and where", () => {
    expect(errors({ id: " ", file })).toEqual([["BR-52", "attachments[0].id"]]);
    expect(errors({ id: "A" })).toEqual([["NF-ATTACHMENT", "attachments[0]"]]);
    expect(errors({ id: "A", file: { ...file, name: "" } })).toEqual([["NF-ATTACHMENT", "attachments[0].file.name"]]);
    expect(errors({ id: "A", file: { ...file, mimeType: "application/zip" } })).toEqual([["BR-CL-24", "attachments[0].file.mimeType"]]);
    for (const content of ["", "ikke base64!", "abc", new Uint8Array(), undefined]) {
      expect(errors({ id: "A", file: { ...file, content } })).toEqual([["NF-ATTACHMENT", "attachments[0].file.content"]]);
    }
    for (const url of ["", "avtale.pdf", "javascript:alert(1)", "file:///etc/passwd"]) {
      expect(errors({ id: "A", url })).toEqual([["NF-ATTACHMENT", "attachments[0].url"]]);
    }
  });
});
