/**
 * A small, dependency-free .env parser.
 *
 * Recognizes `KEY=value`, `export KEY=value`, single/double-quoted values,
 * `#` comments (full-line and trailing on unquoted values), blank lines, and
 * records duplicate keys with their line numbers. It is intentionally lenient:
 * malformed lines become a parse-error issue rather than throwing.
 */

import type { EnvEntry, ParsedEnv } from "./types.js";

const KEY_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

export function parseEnv(input: string): ParsedEnv {
  const entries: EnvEntry[] = [];
  const seen = new Map<string, number[]>();
  const lines = stripBom(input).split(/\r?\n/);

  lines.forEach((rawLine, i) => {
    const lineNo = i + 1;
    const line = rawLine;
    const trimmed = line.trim();

    // Skip blanks and full-line comments.
    if (trimmed === "" || trimmed.startsWith("#")) return;

    let working = trimmed;
    if (working.startsWith("export ")) working = working.slice("export ".length).trim();

    const eq = working.indexOf("=");
    if (eq === -1) {
      // A non-empty, non-comment line with no '=' — record as a pseudo entry
      // with an invalid key so the invalid-key rule reports it.
      entries.push({
        key: working,
        value: "",
        quote: "",
        line: lineNo,
        rawValue: "",
      });
      track(seen, working, lineNo);
      return;
    }

    const key = working.slice(0, eq).trim();
    const rawValue = working.slice(eq + 1).trim();
    const { value, quote } = parseValue(rawValue);

    entries.push({ key, value, quote, line: lineNo, rawValue });
    track(seen, key, lineNo);
  });

  const duplicates = new Map<string, number[]>();
  for (const [key, lineList] of seen) {
    if (lineList.length > 1) duplicates.set(key, lineList);
  }

  return { entries, duplicates };
}

interface ValueParse {
  value: string;
  quote: "" | "'" | '"';
}

/** Extract the logical value, handling quotes and trailing comments. */
export function parseValue(raw: string): ValueParse {
  if (raw === "") return { value: "", quote: "" };

  const first = raw[0];
  if (first === '"' || first === "'") {
    // Find the matching closing quote (no escaping for single quotes; allow \" in double).
    const quote = first;
    let i = 1;
    let value = "";
    while (i < raw.length) {
      const c = raw[i];
      if (quote === '"' && c === "\\" && i + 1 < raw.length) {
        value += raw[i + 1];
        i += 2;
        continue;
      }
      if (c === quote) break;
      value += c;
      i++;
    }
    return { value, quote };
  }

  // Unquoted: strip a trailing ` # comment`.
  const hash = findTrailingComment(raw);
  const value = (hash === -1 ? raw : raw.slice(0, hash)).trim();
  return { value, quote: "" };
}

/** Index of a trailing `#` comment (preceded by whitespace), or -1. */
function findTrailingComment(s: string): number {
  for (let i = 1; i < s.length; i++) {
    if (s[i] === "#" && /\s/.test(s[i - 1] ?? "")) return i;
  }
  return -1;
}

function track(map: Map<string, number[]>, key: string, line: number): void {
  const arr = map.get(key) ?? [];
  arr.push(line);
  map.set(key, arr);
}

export function isValidKey(key: string): boolean {
  return KEY_RE.test(key);
}

export function stripBom(s: string): string {
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}
