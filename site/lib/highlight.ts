/**
 * Build-time syntax highlighting for the few languages the site shows: TypeScript, shell and XML.
 * Output is HTML with <span class="t-*"> tokens; no JavaScript runs in the browser.
 */
export type Lang = "ts" | "sh" | "xml" | "text";

const TS_KEYWORDS = new Set([
  "import", "from", "export", "const", "let", "var", "function", "return", "if", "else", "for", "of", "in",
  "await", "async", "new", "throw", "try", "catch", "finally", "type", "interface", "as", "typeof", "instanceof",
  "true", "false", "null", "undefined", "class", "extends", "while", "break", "continue", "default", "satisfies",
]);

export function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

const span = (cls: string, text: string): string => `<span class="t-${cls}">${escapeHtml(text)}</span>`;

interface Rule {
  readonly pattern: RegExp;
  readonly token: (match: RegExpExecArray, source: string, end: number) => string;
}

function tokenize(source: string, rules: readonly Rule[]): string {
  let out = "";
  let pos = 0;
  outer: while (pos < source.length) {
    for (const rule of rules) {
      rule.pattern.lastIndex = pos;
      const match = rule.pattern.exec(source);
      if (match && match.index === pos && match[0].length > 0) {
        out += rule.token(match, source, pos + match[0].length);
        pos += match[0].length;
        continue outer;
      }
    }
    out += escapeHtml(source[pos] ?? "");
    pos += 1;
  }
  return out;
}

const TS_RULES: readonly Rule[] = [
  { pattern: /\/\/[^\n]*/y, token: (m) => span("c", m[0]) },
  { pattern: /\/\*[\s\S]*?\*\//y, token: (m) => span("c", m[0]) },
  { pattern: /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/y, token: (m) => span("s", m[0]) },
  { pattern: /\b\d[\d_]*(?:\.\d+)?\b/y, token: (m) => span("n", m[0]) },
  {
    pattern: /[A-Za-z_$][\w$]*/y,
    token: (m, source, end) => {
      const word = m[0];
      if (TS_KEYWORDS.has(word)) return span("k", word);
      if (/^\s*\(/.test(source.slice(end, end + 4))) return span("f", word);
      if (/^[A-Z]/.test(word)) return span("t", word);
      return escapeHtml(word);
    },
  },
];

const SH_RULES: readonly Rule[] = [
  { pattern: /#[^\n]*/y, token: (m) => span("c", m[0]) },
  { pattern: /"(?:[^"\\]|\\.)*"|'[^']*'/y, token: (m) => span("s", m[0]) },
  { pattern: /(^|\n)([a-z][\w-]*)/y, token: (m) => `${m[1]}${span("f", m[2] ?? "")}` },
];

const XML_RULES: readonly Rule[] = [
  { pattern: /<!--[\s\S]*?-->/y, token: (m) => span("c", m[0]) },
  { pattern: /<\?[\s\S]*?\?>/y, token: (m) => span("c", m[0]) },
  {
    pattern: /(<\/?)([\w:.-]+)((?:\s+[\w:.-]+="[^"]*")*)(\s*\/?>)/y,
    token: (m) => {
      const attrs = (m[3] ?? "").replace(/([\w:.-]+)(=)("[^"]*")/g, (_all, name: string, eq: string, value: string) =>
        `\u0000a${name}\u0001${eq}\u0000s${value}\u0001`);
      const attrHtml = escapeHtml(attrs)
        .replace(/\u0000a([^\u0001]*)\u0001/g, '<span class="t-p">$1</span>')
        .replace(/\u0000s([^\u0001]*)\u0001/g, '<span class="t-s">$1</span>');
      return `${escapeHtml(m[1] ?? "")}${span("k", m[2] ?? "")}${attrHtml}${escapeHtml(m[4] ?? "")}`;
    },
  },
];

export function highlight(source: string, lang: Lang): string {
  switch (lang) {
    case "ts":
      return tokenize(source, TS_RULES);
    case "sh":
      return tokenize(source, SH_RULES);
    case "xml":
      return tokenize(source, XML_RULES);
    default:
      return escapeHtml(source);
  }
}
