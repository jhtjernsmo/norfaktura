# Graph Report - norfaktura  (2026-12-12)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 749 nodes · 1887 edges · 25 communities (23 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f40a110c`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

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
- Community 20
- Community 21
- Community 22
- Community 23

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
- `DemoFields` --references--> `VatRate`  [EXTRACTED]
  site/lib/demo-invoice.ts → src/money/vat.ts
- `demoInvoice()` --calls--> `calculateTotals()`  [EXTRACTED]
  site/lib/demo-invoice.ts → src/money/totals.ts
- `ids()` --calls--> `validateXml()`  [EXTRACTED]
  test/validate/xml.test.ts → src/validate/xml.ts
- `sampleXml()` --calls--> `buildInvoice()`  [EXTRACTED]
  site/pages/docs-ehf.ts → src/ehf/index.ts
- `ids()` --calls--> `validate()`  [EXTRACTED]
  test/validate/input.test.ts → src/validate/index.ts

## Import Cycles
- None detected.

## Communities (25 total, 2 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.07
Nodes (61): Address, Buyer, EndpointId, Payment, Seller, CATEGORIES, RATES, isBlank() (+53 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (55): DemoFields, BuildOptions, Contact, Delivery, DocumentBase, LineInput, Period, accountNumber (+47 more)

### Community 2 - "Community 2"
Cohesion: 0.10
Nodes (45): checkElements(), checkHeader(), checkNorwegianSeller(), checkParties(), checkRoot(), CUSTOMER, requireText(), RootInfo (+37 more)

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (38): ARTEFACTS, download(), Finding, main(), readReport(), ROOT, run(), writeFixtures() (+30 more)

### Community 4 - "Community 4"
Cohesion: 0.15
Nodes (44): address(), amount(), cac(), cbc(), Node, percent(), subtotalTaxCategory(), taxCategory() (+36 more)

### Community 5 - "Community 5"
Cohesion: 0.10
Nodes (34): RFC-4648, CUSTOMIZATION_ID, base32(), ElmaErrorCode, ElmaLookupError, timeoutError(), canReceiveEhf(), ElmaOptions (+26 more)

### Community 6 - "Community 6"
Cohesion: 0.05
Nodes (16): xml, xml, input, xml, fakeFetch, Channel, svar, xml (+8 more)

### Community 7 - "Community 7"
Cohesion: 0.12
Nodes (35): isDigits(), mod10CheckDigit(), MOD11_WEIGHTS, mod11CheckValue(), stripSeparators(), CheckResult, fail(), Issue (+27 more)

### Community 8 - "Community 8"
Cohesion: 0.06
Nodes (36): author, bugs, url, description, devDependencies, @types/bun@1.4.4, typescript@7.0.2, import (+28 more)

### Community 9 - "Community 9"
Cohesion: 0.06
Nodes (34): runs-on, steps, concurrency, cancel-in-progress, group, environment, needs, permissions (+26 more)

### Community 10 - "Community 10"
Cohesion: 0.13
Nodes (26): escapeHtml(), highlight(), Lang, Rule, SH_RULES, span(), tokenize(), TS_KEYWORDS (+18 more)

### Community 11 - "Community 11"
Cohesion: 0.07
Nodes (26): compilerOptions, declaration, declarationMap, outDir, rootDir, sourceMap, types, exclude (+18 more)

### Community 12 - "Community 12"
Cohesion: 0.13
Nodes (23): checkExternal(), checkHreflang(), checkHtml(), checkLinks(), checkSeo(), checkSitemap(), checkUnique(), decode() (+15 more)

### Community 13 - "Community 13"
Cohesion: 0.15
Nodes (20): AUTHOR, INSTALL_ALTERNATIVES, INSTALL_COMMAND, LAST_UPDATED, LICENSE, NPM_PUBLISHED, PACKAGE_NAME, REPO_URL (+12 more)

### Community 14 - "Community 14"
Cohesion: 0.28
Nodes (13): PageDef, c(), installAlternatives(), note(), table(), codeBlock(), CodeOptions, displaySource() (+5 more)

### Community 15 - "Community 15"
Cohesion: 0.10
Nodes (21): runs-on, steps, jobs, golden, test, name, on, pull_request (+13 more)

### Community 16 - "Community 16"
Cohesion: 0.12
Nodes (11): BASE_PATH, Card, CARDS, STATIC, DEFAULT_PATHS, OUT, server, WIDTHS (+3 more)

### Community 17 - "Community 17"
Cohesion: 0.22
Nodes (12): demo, demoForm(), demoPaper(), demoXml(), field(), Breadcrumb, Ctx, FaqItem (+4 more)

### Community 18 - "Community 18"
Cohesion: 0.14
Nodes (13): ehfPage, mvaPage, kidPage, numbersPage, docsIndex, gettingStarted, elmaPage, validationPage (+5 more)

### Community 19 - "Community 19"
Cohesion: 0.31
Nodes (9): SNIPPET_DIR, instrument(), main(), must(), preparePackage(), ROOT, run(), typecheck() (+1 more)

### Community 20 - "Community 20"
Cohesion: 0.33
Nodes (9): build(), bundleDemo(), DIST, outputFile(), robots(), sitemap(), STATIC, absoluteUrl() (+1 more)

### Community 21 - "Community 21"
Cohesion: 0.28
Nodes (8): html-validate, playwright, devDependencies, html-validate@9.7.2, playwright@1.65.1, name, private, type

### Community 22 - "Community 22"
Cohesion: 0.29
Nodes (7): scripts, build, check, og, screens, serve, snippets

## Knowledge Gaps
- **1 isolated node(s):** `RFC-4648`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 223 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `BIS_VERSION` connect `Community 13` to `Community 1`, `Community 4`, `Community 14`, `Community 16`, `Community 17`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **What connects `RFC-4648` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.07099099099099099 - nodes in this community are weakly interconnected._
- **Why does `NorfakturaError` connect `Community 1` to `Community 0`, `Community 2`, `Community 5`, `Community 7`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.07433489827856025 - nodes in this community are weakly interconnected._
- **Why does `playwright` connect `Community 21` to `Community 16`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.10407239819004525 - nodes in this community are weakly interconnected._