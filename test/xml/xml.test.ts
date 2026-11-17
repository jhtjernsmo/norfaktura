import { describe, expect, test } from "bun:test";
import { el, escapeXml, serialize } from "../../src/xml/write.js";
import { parseXml } from "../../src/xml/parse.js";
import { findAll, findFirst, textOf } from "../../src/xml/query.js";

describe("escapeXml", () => {
  test("escapes the five XML special characters", () => {
    expect(escapeXml(`<a href="x">Tom & 'Jerry'</a>`)).toBe("&lt;a href=&quot;x&quot;&gt;Tom &amp; &apos;Jerry&apos;&lt;/a&gt;");
  });

  test("keeps Norwegian letters and emoji as they are", () => {
    expect(escapeXml("Blåbær Øl Æ 🍺")).toBe("Blåbær Øl Æ 🍺");
  });

  test("rejects characters that are not allowed in XML 1.0", () => {
    expect(() => escapeXml("bad\u0000char")).toThrow(/not allowed in XML/);
    expect(() => escapeXml("bad\u001Fchar")).toThrow(/not allowed in XML/);
    expect(() => escapeXml("bad￾char")).toThrow(/not allowed in XML/);
  });

  test("allows tabs and newlines", () => {
    expect(escapeXml("a\tb\nc")).toBe("a\tb\nc");
  });
});

describe("serialize", () => {
  test("writes nested elements with attributes and drops empty ones", () => {
    const tree = el("root", { xmlns: "urn:x" }, [
      el("a", { id: "1&2" }, "text"),
      el("empty", {}, undefined),
      el("blank", {}, ""),
      el("parent", {}, [el("gone", {}, undefined)]),
      el("b", {}, [el("c", {}, "<x>")]),
    ]);
    expect(serialize(tree)).toBe(
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<root xmlns="urn:x">\n  <a id="1&amp;2">text</a>\n  <b>\n    <c>&lt;x&gt;</c>\n  </b>\n</root>\n',
    );
  });

  test("omits attributes with undefined values", () => {
    expect(serialize(el("a", { x: undefined, y: "1" }, "v"))).toContain('<a y="1">v</a>');
  });
});

describe("parseXml", () => {
  test("parses elements, attributes, text, entities, CDATA and comments", () => {
    const doc = parseXml(
      '<?xml version="1.0"?>\n<!-- c --><r a="1 &amp; 2"><x:b>Tom &amp; &#248;&#x00E6;</x:b><c/><d><![CDATA[<raw>]]></d></r>',
    );
    expect(doc.name).toBe("r");
    expect(doc.attrs).toEqual({ a: "1 & 2" });
    expect(textOf(findFirst(doc, ["x:b"]))).toBe("Tom & øæ");
    expect(findFirst(doc, ["c"])?.children).toEqual([]);
    expect(textOf(findFirst(doc, ["d"]))).toBe("<raw>");
  });

  test("round-trips what serialize writes", () => {
    const xml = serialize(el("r", {}, [el("a", { k: `"'<>&` }, "æøå & <tag>"), el("a", {}, "2")]));
    const doc = parseXml(xml);
    const as = findAll(doc, ["a"]);
    expect(as.map((a) => textOf(a))).toEqual(["æøå & <tag>", "2"]);
    expect(as[0]?.attrs.k).toBe(`"'<>&`);
  });

  test("rejects malformed documents", () => {
    expect(() => parseXml("<a><b></a>")).toThrow(/does not match/);
    expect(() => parseXml("<a>")).toThrow(/not closed/);
    expect(() => parseXml("")).toThrow(/root element/);
    expect(() => parseXml("<a></a><b/>")).toThrow(/after the root/);
    expect(() => parseXml("<a>&bogus;</a>")).toThrow(/entity/);
    expect(() => parseXml("<a>&#xZZ;</a>")).toThrow(/character reference/);
    expect(() => parseXml("<a>&#99999999;</a>")).toThrow(/character reference/);
    expect(() => parseXml("<a b=c></a>")).toThrow(/attribute/);
    expect(() => parseXml("<!DOCTYPE a><a/>")).toThrow(/DOCTYPE/);
    expect(() => parseXml("<a><!-- x</a>")).toThrow(/Unterminated/);
  });

  test("findAll walks a path of local or prefixed names", () => {
    const doc = parseXml("<r><p><q>1</q><q>2</q></p><p><q>3</q></p></r>");
    expect(findAll(doc, ["p", "q"]).map((n) => textOf(n))).toEqual(["1", "2", "3"]);
    expect(findFirst(doc, ["nope"])).toBeUndefined();
    expect(textOf(undefined)).toBeUndefined();
  });
});

describe("review hardening", () => {
  test("keeps carriage returns and allows '>' inside attribute values", () => {
    expect(escapeXml("a\r\nb")).toBe("a&#xD;\nb");
    expect(parseXml('<a b="x>y"/>').attrs.b).toBe("x>y");
  });

  test("rejects nesting deeper than 256 levels", () => {
    expect(() => parseXml(`${"<a>".repeat(300)}${"</a>".repeat(300)}`)).toThrow(/Nesting/);
  });
});
