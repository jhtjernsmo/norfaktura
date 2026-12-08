# Graph Report - faktura-kit  (2026-12-08)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 656 nodes · 1729 edges · 21 communities (19 shown, 2 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11
- Community 12
- Community 13
- Community 14
- Community 15
- Community 16
- Community 17
- Community 18
- Community 19

## God Nodes (most connected - your core abstractions)
1. `cbc()` - 28 edges
2. `cac()` - 27 edges
3. `NorfakturaError` - 22 edges
4. `isBlank()` - 18 edges
5. `IssueCollector` - 17 edges
6. `validateInput()` - 16 edges
7. `validateXml()` - 16 edges
8. `Ore` - 15 edges
9. `escapeHtml()` - 15 edges
10. `compilerOptions` - 15 edges

## Surprising Connections (you probably didn't know these)
- `ids()` --calls--> `validateXml()`  [EXTRACTED]
  test/validate/xml.test.ts → src/validate/xml.ts
- `sampleXml()` --calls--> `buildInvoice()`  [EXTRACTED]
  site/pages/docs-ehf.ts → src/ehf/index.ts
- `ids()` --calls--> `validate()`  [EXTRACTED]
  test/validate/input.test.ts → src/validate/index.ts
- `Item` --references--> `VatSpec`  [EXTRACTED]
  src/validate/rules-vat.ts → src/money/vat.ts
- `randomInvoices()` --calls--> `createRng()`  [EXTRACTED]
  test/fixtures/golden.ts → test/helpers/prng.ts

## Import Cycles
- None detected.

## Communities (21 total, 2 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (61): Address, Buyer, CreditNoteInput, EndpointId, InvoiceInput, Payment, Seller, scaleQuantity() (+53 more)

### Community 1 - "Community 1"
Cohesion: 0.09
Nodes (48): Contact, Delivery, DocumentBase, LineInput, Period, accountNumber, kid, money (+40 more)

### Community 2 - "Community 2"
Cohesion: 0.14
Nodes (46): address(), amount(), cac(), cbc(), Node, percent(), subtotalTaxCategory(), taxCategory() (+38 more)

### Community 3 - "Community 3"
Cohesion: 0.14
Nodes (36): checkNorwegianSeller(), IssueCollector, checkElements(), checkHeader(), checkNorwegianSeller(), checkParties(), checkRoot(), CUSTOMER (+28 more)

### Community 4 - "Community 4"
Cohesion: 0.11
Nodes (33): RFC-4648, base32(), ElmaErrorCode, ElmaLookupError, timeoutError(), canReceiveEhf(), ElmaOptions, ElmaResult (+25 more)

### Community 5 - "Community 5"
Cohesion: 0.11
Nodes (37): isDigits(), mod10CheckDigit(), MOD11_WEIGHTS, mod11CheckValue(), stripSeparators(), CheckResult, fail(), Issue (+29 more)

### Community 6 - "Community 6"
Cohesion: 0.05
Nodes (16): xml, xml, input, xml, fakeFetch, Channel, svar, xml (+8 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (31): ARTEFACTS, download(), Finding, main(), readReport(), ROOT, run(), writeFixtures() (+23 more)

### Community 8 - "Community 8"
Cohesion: 0.06
Nodes (36): author, bugs, url, description, devDependencies, @types/bun@1.4.4, typescript@7.0.2, import (+28 more)

### Community 9 - "Community 9"
Cohesion: 0.16
Nodes (21): FaqItem, PageDef, PageKind, PageLang, c(), note(), table(), SOURCES (+13 more)

### Community 10 - "Community 10"
Cohesion: 0.12
Nodes (27): escapeHtml(), highlight(), Lang, Rule, SH_RULES, span(), tokenize(), TS_KEYWORDS (+19 more)

### Community 11 - "Community 11"
Cohesion: 0.07
Nodes (26): compilerOptions, declaration, declarationMap, outDir, rootDir, sourceMap, types, exclude (+18 more)

### Community 12 - "Community 12"
Cohesion: 0.10
Nodes (21): runs-on, steps, jobs, golden, test, name, on, pull_request (+13 more)

### Community 13 - "Community 13"
Cohesion: 0.17
Nodes (17): AUTHOR, INSTALL_ALTERNATIVES, INSTALL_COMMAND, LICENSE, NPM_PUBLISHED, PACKAGE_NAME, VERSION, Breadcrumb (+9 more)

### Community 14 - "Community 14"
Cohesion: 0.22
Nodes (12): REPO_URL, installAlternatives(), installBox(), codeBlock(), CodeOptions, displaySource(), readSnippet(), snippet() (+4 more)

### Community 15 - "Community 15"
Cohesion: 0.14
Nodes (15): html-validate, playwright, devDependencies, html-validate@9.7.2, playwright@1.65.1, name, private, scripts (+7 more)

### Community 16 - "Community 16"
Cohesion: 0.14
Nodes (8): BASE_PATH, Card, CARDS, STATIC, DIST, PORT, server, BIS_VERSION

### Community 17 - "Community 17"
Cohesion: 0.22
Nodes (12): checkText(), walk(), Attrs, cleanAttrs(), Content, el(), ESCAPES, escapeXml() (+4 more)

### Community 18 - "Community 18"
Cohesion: 0.27
Nodes (10): build(), DIST, outputFile(), robots(), sitemap(), STATIC, LAST_UPDATED, SITE_URL (+2 more)

## Knowledge Gaps
- **1 isolated node(s):** `RFC-4648`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 186 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `BIS_VERSION` connect `Community 16` to `Community 1`, `Community 2`, `Community 9`, `Community 13`, `Community 14`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **What connects `RFC-4648` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Why does `playwright` connect `Community 15` to `Community 16`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.08701923076923077 - nodes in this community are weakly interconnected._
- **Why does `NorfakturaError` connect `Community 1` to `Community 0`, `Community 3`, `Community 4`, `Community 5`, `Community 17`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.1378809869375907 - nodes in this community are weakly interconnected._