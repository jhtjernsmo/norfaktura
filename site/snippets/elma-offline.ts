import { canReceiveEhf, type NaptrRecord } from "norfaktura/elma";

// Inject DNS and fetch to test your code without network access.
const smp = "https://smp.example.no/";
const invoiceDoc =
  "busdox-docid-qns::urn:oasis:names:specification:ubl:schema:xsd:" +
  "Invoice-2::Invoice##urn:cen.eu:en16931:2017#compliant" +
  "#urn:fdc:peppol.eu:2017:poacc:billing:3.0::2.1";
const participant = "iso6523-actorid-upis%3A%3A0192%3A974760673";

const resolveNaptr = async (): Promise<NaptrRecord[]> => [{
  flags: "U", service: "Meta:SMP", regexp: `!.*!${smp}!`,
  replacement: "", order: 100, preference: 10,
}];

const serviceGroup = `<ServiceGroup><ServiceMetadataReferenceCollection>
  <ServiceMetadataReference
    href="${smp}${participant}/services/${encodeURIComponent(invoiceDoc)}"/>
</ServiceMetadataReferenceCollection></ServiceGroup>`;
const fakeFetch = (async () =>
  new Response(serviceGroup, { status: 200 })) as typeof fetch;

const result = await canReceiveEhf("974760673", {
  resolveNaptr,
  fetch: fakeFetch,
});
result.canReceive;   // => true
result.creditNote;   // => false
result.smpUrl;       // => "https://smp.example.no/"
