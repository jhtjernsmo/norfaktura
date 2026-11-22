# Graph Report - faktura-kit  (2026-11-22)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 476 nodes · 1333 edges · 12 communities (11 shown, 1 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 43 edges (avg confidence: 0.85)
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

## God Nodes (most connected - your core abstractions)
1. `cbc()` - 28 edges
2. `cac()` - 27 edges
3. `NorfakturaError` - 22 edges
4. `isBlank()` - 18 edges
5. `IssueCollector` - 17 edges
6. `validateInput()` - 16 edges
7. `validateXml()` - 16 edges
8. `Ore` - 15 edges
9. `compilerOptions` - 15 edges
10. `assertOre()` - 14 edges

## Surprising Connections (you probably didn't know these)
- `ids()` --calls--> `validateXml()`  [EXTRACTED]
  test/validate/xml.test.ts → src/validate/xml.ts
- `ids()` --calls--> `validate()`  [EXTRACTED]
  test/validate/input.test.ts → src/validate/index.ts
- `Item` --references--> `VatSpec`  [EXTRACTED]
  src/validate/rules-vat.ts → src/money/vat.ts
- `randomInvoices()` --calls--> `createRng()`  [EXTRACTED]
  test/fixtures/golden.ts → test/helpers/prng.ts
- `writeFixtures()` --calls--> `buildCreditNote()`  [EXTRACTED]
  scripts/golden.ts → src/ehf/index.ts

## Import Cycles
- None detected.

## Communities (12 total, 1 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.09
Nodes (46): LineInput, accountNumber, kid, money, orgNumber, vat, vatNumber, VERSION (+38 more)

### Community 1 - "Community 1"
Cohesion: 0.11
Nodes (53): address(), amount(), cac(), cbc(), Node, percent(), subtotalTaxCategory(), taxCategory() (+45 more)

### Community 2 - "Community 2"
Cohesion: 0.08
Nodes (50): Payment, CATEGORIES, RATES, isBlank(), isCountryCode(), isCurrencyCode(), isIsoDate(), isValidIban() (+42 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (37): ARTEFACTS, download(), Finding, main(), readReport(), ROOT, run(), writeFixtures() (+29 more)

### Community 4 - "Community 4"
Cohesion: 0.14
Nodes (36): IssueCollector, ValidationResult, checkElements(), checkHeader(), checkNorwegianSeller(), checkParties(), checkRoot(), CUSTOMER (+28 more)

### Community 5 - "Community 5"
Cohesion: 0.10
Nodes (34): RFC-4648, CUSTOMIZATION_ID, base32(), ElmaErrorCode, ElmaLookupError, timeoutError(), canReceiveEhf(), ElmaOptions (+26 more)

### Community 6 - "Community 6"
Cohesion: 0.11
Nodes (37): isDigits(), mod10CheckDigit(), MOD11_WEIGHTS, mod11CheckValue(), stripSeparators(), CheckResult, fail(), Issue (+29 more)

### Community 7 - "Community 7"
Cohesion: 0.06
Nodes (36): author, bugs, url, description, devDependencies, @types/bun@1.4.4, typescript@7.0.2, import (+28 more)

### Community 8 - "Community 8"
Cohesion: 0.07
Nodes (26): compilerOptions, declaration, declarationMap, outDir, rootDir, sourceMap, types, exclude (+18 more)

### Community 9 - "Community 9"
Cohesion: 0.10
Nodes (21): runs-on, steps, jobs, golden, test, name, on, pull_request (+13 more)

### Community 10 - "Community 10"
Cohesion: 0.23
Nodes (11): checkText(), walk(), Attrs, cleanAttrs(), Content, el(), ESCAPES, escapeXml() (+3 more)

## Knowledge Gaps
- **1 isolated node(s):** `RFC-4648`
  These have ≤1 connection - possible missing edges. (Counts symbols only; 119 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `NorfakturaError` connect `Community 0` to `Community 1`, `Community 2`, `Community 4`, `Community 5`, `Community 6`, `Community 10`?**
  _High betweenness centrality (0.044) - this node is a cross-community bridge._
- **What connects `RFC-4648` to the rest of the system?**
  _1 weakly-connected nodes found - possible missing edges._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.08806963645673323 - nodes in this community are weakly interconnected._
- **Why does `validateXml()` connect `Community 4` to `Community 0`, `Community 3`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.11475409836065574 - nodes in this community are weakly interconnected._
- **Why does `IssueCollector` connect `Community 4` to `Community 2`, `Community 10`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.08208020050125313 - nodes in this community are weakly interconnected._