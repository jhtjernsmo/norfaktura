import { describe, expect, test } from "bun:test";
import {
  type NaptrRecord,
  type ElmaErrorCode,
  ElmaLookupError,
  base32,
  canReceiveEhf,
  parseDocumentTypeId,
  smlHostname,
} from "../../src/elma/index.js";

const INVOICE_DOC =
  "busdox-docid-qns::urn:oasis:names:specification:ubl:schema:xsd:Invoice-2::Invoice##urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0::2.1";
const CREDIT_NOTE_DOC =
  "busdox-docid-qns::urn:oasis:names:specification:ubl:schema:xsd:CreditNote-2::CreditNote##urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0::2.1";
const ORG = "974760673";
const HOST = "https://smp.example.no/";

function serviceGroup(docTypes: string[]): string {
  const refs = docTypes
    .map((d) => `<ns2:ServiceMetadataReference href="${HOST}iso6523-actorid-upis%3A%3A0192%3A${ORG}/services/${encodeURIComponent(d)}"/>`)
    .join("");
  return `<?xml version="1.0"?><ns2:ServiceGroup xmlns:ns2="http://busdox.org/serviceMetadata/publishing/1.0/"><ns2:ServiceMetadataReferenceCollection>${refs}</ns2:ServiceMetadataReferenceCollection></ns2:ServiceGroup>`;
}

const naptr = (regexp = `!.*!${HOST}!`): NaptrRecord[] => [
  { flags: "U", service: "Meta:SMP", regexp, replacement: "", order: 100, preference: 10 },
];

function fakeFetch(status: number, body: string, seen: string[] = []): typeof fetch {
  return (async (url: string | URL | Request) => {
    seen.push(String(url));
    return new Response(body, { status });
  }) as typeof fetch;
}

describe("SML hostname", () => {
  test("base32 encodes per RFC 4648 without padding", () => {
    expect(base32(new TextEncoder().encode("foobar"))).toBe("MZXW6YTBOI");
    expect(base32(new Uint8Array([]))).toBe("");
  });

  test("hashes the lowercased participant id with SHA-256", async () => {
    // Verified live against the Peppol SML on 2026-11-17.
    const host = await smlHostname("0192:974760673");
    expect(host).toMatch(/^[a-z2-7]{52}\.iso6523-actorid-upis\.participant\.sml\.prod\.tech\.peppol\.org$/);
    expect(await smlHostname("0192:974760673")).toBe(await smlHostname("0192:974760673".toUpperCase()));
    expect(await smlHostname("0192:974760673", "sml.example")).toEndWith(".iso6523-actorid-upis.participant.sml.example");
  });
});

describe("parseDocumentTypeId", () => {
  test("splits scheme, root, customization and version", () => {
    expect(parseDocumentTypeId(INVOICE_DOC)).toEqual({
      scheme: "busdox-docid-qns",
      rootNamespace: "urn:oasis:names:specification:ubl:schema:xsd:Invoice-2",
      localName: "Invoice",
      customizationId: "urn:cen.eu:en16931:2017#compliant#urn:fdc:peppol.eu:2017:poacc:billing:3.0",
      version: "2.1",
    });
    expect(parseDocumentTypeId("garbage")).toBeUndefined();
  });
});

describe("canReceiveEhf", () => {
  test("finds BIS 3.0 invoice and credit note support in the SMP", async () => {
    const seen: string[] = [];
    let queried = "";
    const result = await canReceiveEhf(ORG, {
      resolveNaptr: async (host) => {
        queried = host;
        return naptr();
      },
      fetch: fakeFetch(200, serviceGroup([INVOICE_DOC, CREDIT_NOTE_DOC]), seen),
    });
    expect(queried).toBe(await smlHostname(`0192:${ORG}`));
    expect(seen).toEqual([`${HOST}iso6523-actorid-upis%3A%3A0192%3A${ORG}`]);
    expect(result).toEqual({
      canReceive: true,
      registered: true,
      participantId: `0192:${ORG}`,
      smpUrl: HOST,
      invoice: true,
      creditNote: true,
      documentTypes: [INVOICE_DOC, CREDIT_NOTE_DOC],
    });
  });

  test("asks for text/xml, since ELMA answers 406 to application/xml alone", async () => {
    let accept = "";
    const fetchSpy = (async (_url: unknown, init?: RequestInit) => {
      accept = new Headers(init?.headers).get("accept") ?? "";
      return new Response(serviceGroup([INVOICE_DOC]), { status: 200 });
    }) as unknown as typeof fetch;
    await canReceiveEhf(ORG, { resolveNaptr: async () => naptr(), fetch: fetchSpy });
    expect(accept).toStartWith("text/xml");
  });

  test("accepts wildcard registrations that cover BIS 3.0", async () => {
    const wildcard =
      "peppol-doctype-wildcard::urn:oasis:names:specification:ubl:schema:xsd:Invoice-2::Invoice##urn:cen.eu:en16931:2017*::2.1";
    const result = await canReceiveEhf(ORG, { resolveNaptr: async () => naptr(), fetch: fakeFetch(200, serviceGroup([wildcard])) });
    expect(result.canReceive).toBe(true);
    expect(result.creditNote).toBe(false);
  });

  test("registered but without BIS 3.0 invoice means it cannot receive EHF", async () => {
    const other = "busdox-docid-qns::urn:no:difi:eformidling:xsd::feil";
    const result = await canReceiveEhf(ORG, { resolveNaptr: async () => naptr(), fetch: fakeFetch(200, serviceGroup([other])) });
    expect(result).toMatchObject({ canReceive: false, registered: true, invoice: false });
  });

  test("not in the SML means not registered", async () => {
    const notFound = Object.assign(new Error("queryNaptr ENOTFOUND"), { code: "ENOTFOUND" });
    const result = await canReceiveEhf(ORG, {
      resolveNaptr: async () => {
        throw notFound;
      },
      fetch: fakeFetch(500, ""),
    });
    expect(result).toEqual({ canReceive: false, registered: false, participantId: `0192:${ORG}`, invoice: false, creditNote: false, documentTypes: [] });
  });

  test("SMP 404 means not registered in the SMP", async () => {
    const result = await canReceiveEhf(ORG, { resolveNaptr: async () => naptr(), fetch: fakeFetch(404, "") });
    expect(result).toMatchObject({ canReceive: false, registered: false, smpUrl: HOST });
  });

  test("accepts formatted org numbers and rejects invalid ones", async () => {
    const options = { resolveNaptr: async () => naptr(), fetch: fakeFetch(200, serviceGroup([INVOICE_DOC])) };
    expect((await canReceiveEhf("974 760 673", options)).canReceive).toBe(true);
    await expect(canReceiveEhf("974760674", options)).rejects.toThrow(/check digit/);
  });

  test("throws typed errors for DNS failures, bad NAPTR, HTTP errors and timeouts", async () => {
    const dnsDown = Object.assign(new Error("ESERVFAIL"), { code: "ESERVFAIL" });
    const cases: [Parameters<typeof canReceiveEhf>[1], ElmaErrorCode][] = [
      [{ resolveNaptr: async () => { throw dnsDown; }, fetch: fakeFetch(200, "") }, "DNS_ERROR"],
      [{ resolveNaptr: async () => [], fetch: fakeFetch(200, "") }, "NO_SMP_RECORD"],
      [{ resolveNaptr: async () => naptr("!.*!ftp://evil/!"), fetch: fakeFetch(200, "") }, "NO_SMP_RECORD"],
      [{ resolveNaptr: async () => naptr(), fetch: fakeFetch(500, "") }, "SMP_ERROR"],
      [{ resolveNaptr: async () => naptr(), fetch: fakeFetch(200, "<not xml") }, "INVALID_SMP_RESPONSE"],
      [{ resolveNaptr: () => new Promise(() => {}), fetch: fakeFetch(200, ""), timeoutMs: 20 }, "TIMEOUT"],
      [
        {
          resolveNaptr: async () => naptr(),
          fetch: (async (_u: unknown, init?: RequestInit) =>
            new Promise((_, reject) => init?.signal?.addEventListener("abort", () => reject(init.signal?.reason)))) as typeof fetch,
          timeoutMs: 20,
        },
        "TIMEOUT",
      ],
      [{ resolveNaptr: async () => naptr(), fetch: (async () => { throw new TypeError("network down"); }) as unknown as typeof fetch }, "SMP_ERROR"],
    ];
    for (const [options, code] of cases) {
      const error = await canReceiveEhf(ORG, options).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ElmaLookupError);
      expect((error as ElmaLookupError).code).toBe(code);
      expect((error as ElmaLookupError).messageNo.length).toBeGreaterThan(0);
    }
  });
});

describe("SMP safety", () => {
  test("only follows public http(s) SMP URLs from DNS", async () => {
    const { isSafeSmpUrl } = await import("../../src/elma/sml.js");
    expect(isSafeSmpUrl("https://smp.elma-smp.no/")).toBe(true);
    expect(isSafeSmpUrl("http://smp.example.com/")).toBe(true);
    for (const bad of [
      "http://127.0.0.1/",
      "http://169.254.169.254/",
      "http://[::1]/",
      "http://localhost/",
      "http://intranet/",
      "http://smp.corp.internal/",
      "https://user:pw@smp.example.com/",
      "https://smp.example.com/?x=",
      "file:///etc/passwd",
      "not a url",
    ]) {
      expect(isSafeSmpUrl(bad)).toBe(false);
    }
  });

  test("does not follow redirects", async () => {
    const redirect = (async () => new Response("", { status: 302, headers: { location: "http://127.0.0.1/" } })) as unknown as typeof fetch;
    const error = await canReceiveEhf(ORG, { resolveNaptr: async () => naptr(), fetch: redirect }).catch((e: unknown) => e);
    expect((error as ElmaLookupError).code).toBe("SMP_ERROR");
  });

  test("rejects oversized and deeply nested SMP answers with typed errors", async () => {
    const huge = (async () => new Response("x".repeat(2_000_001))) as unknown as typeof fetch;
    const declared = (async () => new Response("<a/>", { headers: { "content-length": "99999999" } })) as unknown as typeof fetch;
    const deep = (async () => new Response("<a>".repeat(1000))) as unknown as typeof fetch;
    for (const f of [huge, declared, deep]) {
      const error = await canReceiveEhf(ORG, { resolveNaptr: async () => naptr(), fetch: f }).catch((e: unknown) => e);
      expect((error as ElmaLookupError).code).toBe("INVALID_SMP_RESPONSE");
    }
  });

  test("ignores hrefs without a services path", async () => {
    const body = `<ServiceGroup><ServiceMetadataReference href="${HOST}nothing-here"/></ServiceGroup>`;
    const result = await canReceiveEhf(ORG, { resolveNaptr: async () => naptr(), fetch: fakeFetch(200, body) });
    expect(result.documentTypes).toEqual([]);
  });
});

describe("nodeResolver", () => {
  test("loads node:dns lazily and rejects for a reserved .invalid name", async () => {
    const { nodeResolver } = await import("../../src/elma/sml.js");
    await expect(nodeResolver("norfaktura-test.invalid")).rejects.toBeDefined();
  });
});
