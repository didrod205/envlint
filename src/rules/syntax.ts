/** Syntax & hygiene rules on the .env file's own entries. */

import { isValidKey } from "../parse.js";
import { looksLikePlaceholder } from "../secrets.js";
import type { Issue } from "../types.js";
import { makeIssue, notIgnored, type Rule, type RuleContext } from "./context.js";

export const duplicateKey: Rule = {
  id: "duplicate-key",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const [key, lines] of ctx.parsed.duplicates) {
      if (!notIgnored(key, ctx.config)) continue;
      issues.push(
        makeIssue(this, ctx.config, {
          key,
          line: lines[lines.length - 1],
          message: `Duplicate key "${key}" (lines ${lines.join(", ")})`,
          detail: "The last assignment wins — earlier ones are silently ignored.",
          fix: `Keep a single "${key}=" assignment.`,
        }),
      );
    }
    return issues;
  },
};

export const invalidKey: Rule = {
  id: "invalid-key",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const e of ctx.parsed.entries) {
      if (!notIgnored(e.key, ctx.config)) continue;
      if (!isValidKey(e.key)) {
        issues.push(
          makeIssue(this, ctx.config, {
            key: e.key,
            line: e.line,
            message: `Invalid key name "${truncate(e.key)}" on line ${e.line}`,
            detail: "Keys must match [A-Za-z_][A-Za-z0-9_]* and have a value.",
            fix: "Use UPPER_SNAKE_CASE names and a KEY=value form.",
          }),
        );
      }
    }
    return issues;
  },
};

export const lowercaseKey: Rule = {
  id: "lowercase-key",
  severity: "info",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const e of ctx.parsed.entries) {
      if (!notIgnored(e.key, ctx.config) || !isValidKey(e.key)) continue;
      if (e.key !== e.key.toUpperCase()) {
        issues.push(
          makeIssue(this, ctx.config, {
            key: e.key,
            line: e.line,
            message: `Key "${e.key}" is not UPPER_SNAKE_CASE`,
            fix: `Rename to "${e.key.toUpperCase()}".`,
          }),
        );
      }
    }
    return issues;
  },
};

export const emptyValue: Rule = {
  id: "empty-value",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    const allow = new Set(ctx.config.allowEmpty);
    const issues: Issue[] = [];
    for (const e of ctx.parsed.entries) {
      if (!notIgnored(e.key, ctx.config) || !isValidKey(e.key)) continue;
      if (e.value.trim() === "" && e.rawValue !== '""' && e.rawValue !== "''" && !allow.has(e.key)) {
        issues.push(
          makeIssue(this, ctx.config, {
            key: e.key,
            line: e.line,
            message: `Empty value for "${e.key}" (line ${e.line})`,
            fix: `Set a value, allow-list it, or use "${e.key}=\"\"" if intentional.`,
          }),
        );
      }
    }
    return issues;
  },
};

export const placeholderValue: Rule = {
  id: "placeholder-value",
  severity: "info",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const e of ctx.parsed.entries) {
      if (!notIgnored(e.key, ctx.config) || !isValidKey(e.key)) continue;
      const v = e.value.trim();
      if (v !== "" && looksLikePlaceholder(v)) {
        issues.push(
          makeIssue(this, ctx.config, {
            key: e.key,
            line: e.line,
            message: `"${e.key}" still has a placeholder value ("${truncate(v)}")`,
            fix: `Replace the placeholder for "${e.key}" with a real value.`,
          }),
        );
      }
    }
    return issues;
  },
};

export const unquotedSpaces: Rule = {
  id: "unquoted-spaces",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const e of ctx.parsed.entries) {
      if (!notIgnored(e.key, ctx.config) || !isValidKey(e.key)) continue;
      if (e.quote === "" && /\s/.test(e.value) && e.value.trim() !== "") {
        issues.push(
          makeIssue(this, ctx.config, {
            key: e.key,
            line: e.line,
            message: `Unquoted value with spaces for "${e.key}" (line ${e.line})`,
            detail: "Some parsers truncate at the first space.",
            fix: `Wrap the value in quotes: ${e.key}="${truncate(e.value)}".`,
          }),
        );
      }
    }
    return issues;
  },
};

export const trailingWhitespace: Rule = {
  id: "trailing-whitespace",
  severity: "info",
  run(ctx: RuleContext): Issue[] {
    const issues: Issue[] = [];
    for (const e of ctx.parsed.entries) {
      if (!notIgnored(e.key, ctx.config) || !isValidKey(e.key)) continue;
      // Trailing whitespace inside an unquoted value (rawValue keeps spaces only if present).
      if (e.quote === "" && e.value !== e.value.trimEnd()) {
        issues.push(
          makeIssue(this, ctx.config, {
            key: e.key,
            line: e.line,
            message: `Trailing whitespace in value of "${e.key}" (line ${e.line})`,
            fix: "Remove trailing spaces or quote the value.",
          }),
        );
      }
    }
    return issues;
  },
};

function truncate(s: string, n = 40): string {
  return s.length > n ? `${s.slice(0, n)}…` : s;
}
