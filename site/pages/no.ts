import { BIS_VERSION } from "../config.ts";
import type { PageDef } from "../lib/page.ts";
import { demoForm, demoPaper, demoXml } from "../lib/demo-parts.ts";
import { installBox } from "../lib/parts.ts";
import { snippet } from "../lib/snippets.ts";
import { SOURCES } from "../lib/sources.ts";

export const no: PageDef = {
  path: "no/",
  lang: "nb",
  kind: "home",
  alternate: "",
  navLabel: "Norsk",
  ogImage: "og-no.png",
  title: "EHF-faktura i TypeScript: KID, MVA og Peppol BIS 3.0",
  description:
    "Lag EHF-faktura (Peppol BIS Billing 3.0) i TypeScript. Kontroll av KID-nummer, kontonummer og organisasjonsnummer, MVA i hele øre og ELMA-oppslag.",
  body: (ctx) => `
<section class="hero">
<div class="hero-text">
<h1>EHF-faktura, KID og MVA i TypeScript</h1>
<p class="lead"><code>norfaktura</code> er en åpen kildekode-pakke for norsk fakturering i TypeScript og JavaScript. Den lager KID-nummer, validerer organisasjonsnummer og kontonummer, regner MVA og bygger EHF-fakturaer. Ingen avhengigheter. Node 20+, Bun og Deno.</p>
${installBox("nb")}
<p class="hero-links"><a class="button" href="${ctx.link("docs/getting-started/")}" hreflang="en">Kom i gang (engelsk)</a></p>
${demoForm("nb")}
</div>
${demoPaper("nb")}
</section>

${demoXml("Den samme fakturaen som EHF", "<p>Pakken lager fakturaen over, rett i nettleseren din. <code>buildInvoice</code> skriver XML-en, og <code>validate</code> sjekker den mot reglene i EN 16931, Peppol og de norske tilleggene.</p>")}

<section class="split">
<div>
<h2>Sjekk det kunden skriver inn</h2>
<p>Hver feil har en norsk melding, klar til å vises i et skjema.</p>
</div>
${snippet("no-skjema", { label: "skjema.ts" })}
</section>

<section class="band">
<h2>E-faktura fra 2027: dette sier regelverket</h2>
<p>Fra 1. januar 2027 må bokføringspliktige virksomheter sende e-faktura når de selger til andre bokføringspliktige, og kjøperen er registrert i ELMA eller et annet Peppol-register (SMP).</p>
<ol class="timeline">
<li><time datetime="2027-01-01">1. januar 2027</time><p>Plikt til å sende e-faktura til kjøpere i ELMA. PDF holder bare når kjøperen ikke er registrert.</p></li>
<li><time datetime="2028-01-01">1. januar 2028</time><p>Kjøpers organisasjonsnummer skal alltid stå på salgsdokumentet.</p></li>
<li><time datetime="2030-01-01">1. januar 2030</time><p>Alle må kunne motta e-faktura. EHF og Peppol BIS Billing 3.0 (og selvfakturering) blir eneste tillatte formater.</p></li>
</ol>
<p class="source">Kilde: <a href="${SOURCES.skatteetatenNo}">Skatteetaten, Plikt til å sende e-faktura fra 1. januar 2027</a>, og <a href="${SOURCES.regulation}">forskrift 29. september 2026 nr. 1933</a>.</p>
</section>

<section class="prose-section">
<h2>Lag og kontroller KID-nummer</h2>
<p>KID (kundeidentifikasjonsnummer) lages med MOD10 eller MOD11, slik avtalen med banken sier. <code>kid.generate("1001", "mod10")</code> gir <code>"10017"</code>. <code>kid.check()</code> sjekker kontrollsifferet og forteller hvilken metode som passet. Ved MOD11 blir kontrollverdi 10 skrevet som «-». <a href="${ctx.link("docs/kid/")}" hreflang="en">KID-dokumentasjon</a>.</p>

<h2>Valider organisasjonsnummer, kontonummer og MVA-nummer</h2>
<p>Organisasjonsnummer har 9 sifre og kontonummer 11 sifre, begge med MOD11-kontrollsiffer. MVA-nummeret skrives «NO 974760673 MVA» på papir og «NO974760673MVA» i EHF. Hver feil har en norsk melding i <code>messageNo</code>, klar til å vises i et skjema. En gyldig kontrollsum betyr ikke at virksomheten finnes: slå opp i <a href="${SOURCES.brreg}">Enhetsregisteret</a> for det. <a href="${ctx.link("docs/numbers/")}" hreflang="en">Mer om nummervalidering</a>.</p>

<h2>MVA i hele øre</h2>
<p>Alle beløp er heltall i øre, så summene går alltid opp. Satsene 25, 15, 12 og 0 prosent er innebygd, og avrunding skjer per linje og per sats slik EN 16931 krever. <a href="${ctx.link("docs/mva/")}" hreflang="en">Penger og MVA</a>.</p>

<h2>Bygg EHF-faktura etter Peppol BIS Billing 3.0</h2>
<p>EHF er det norske navnet på Peppol BIS Billing 3.0. <code>buildInvoice()</code> og <code>buildCreditNote()</code> lager UBL 2.1-XML med norske standardverdier: org.nr med skjema 0192, MVA-nummer etter NO-R-001, «Foretaksregisteret» etter NO-R-002, KID som <code>PaymentID</code> og kontonummer med betalingskode 30. Pakken følger regelsett ${BIS_VERSION}. <a href="${ctx.link("docs/ehf/")}" hreflang="en">EHF-bygger</a>.</p>

<h2>Valider fakturaen før du sender</h2>
<p><code>validate()</code> sjekker både data før bygging og ferdig XML. Feilene har regel-ID (for eksempel <code>BR-CO-16</code> eller <code>NO-R-001</code>), sti og melding på engelsk og norsk. Det er ikke en full Schematron-validering, så aksesspunktets validering er fasit. <a href="${ctx.link("docs/validation/")}" hreflang="en">Validering</a>.</p>

<h2>Slå opp i ELMA: kan kjøperen motta EHF?</h2>
<p><code>canReceiveEhf("974760673")</code> spør Peppol-nettverket (SML og SMP) om organisasjonen tar imot EHF-faktura. Svaret avgjør om du må sende e-faktura eller kan sende PDF. <a href="${ctx.link("docs/elma/")}" hreflang="en">ELMA-oppslag</a>.</p>

<h2>Hva pakken ikke gjør</h2>
<ul>
<li>Den sender ikke fakturaer. Det gjør aksesspunktet ditt (for eksempel Storecove, Pagero eller Maventa).</li>
<li>Den er ikke sertifisert av OpenPeppol eller DFØ.</li>
<li>Den leveres som den er, uten garanti. Du som bruker den har hele ansvaret, og bokføringsplikten og ansvaret for at fakturaen er riktig ligger hos virksomheten som fakturerer.</li>
</ul>
<p>Dokumentasjonen er på engelsk. Valideringsmeldinger og feilmeldinger finnes på norsk. Kildekoden ligger på GitHub under MIT-lisens.</p>
</section>
`,
};
