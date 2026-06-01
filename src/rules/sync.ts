/** Sync rules: missing / extra keys vs the example file. */

import type { Issue } from "../types.js";
import { makeIssue, notIgnored, type Rule, type RuleContext } from "./context.js";

function keySet(ctx: RuleContext, which: "parsed" | "reference"): Set<string> {
  const p = which === "parsed" ? ctx.parsed : ctx.reference;
  const out = new Set<string>();
  if (!p) return out;
  for (const e of p.entries) if (notIgnored(e.key, ctx.config)) out.add(e.key);
  return out;
}

export const missingKeys: Rule = {
  id: "missing-keys",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    if (!ctx.reference) return [];
    const have = keySet(ctx, "parsed");
    const want = keySet(ctx, "reference");
    const issues: Issue[] = [];
    for (const key of want) {
      if (!have.has(key)) {
        issues.push(
          makeIssue(this, ctx.config, {
            key,
            message: `Missing key "${key}" (present in ${ctx.referenceSource ?? "example"})`,
            fix: `Add "${key}=" to ${ctx.source}.`,
          }),
        );
      }
    }
    return issues;
  },
};

export const extraKeys: Rule = {
  id: "extra-keys",
  severity: "warning",
  run(ctx: RuleContext): Issue[] {
    if (!ctx.reference) return [];
    const have = keySet(ctx, "parsed");
    const want = keySet(ctx, "reference");
    const issues: Issue[] = [];
    for (const key of have) {
      if (!want.has(key)) {
        const entry = ctx.parsed.entries.find((e) => e.key === key);
        issues.push(
          makeIssue(this, ctx.config, {
            key,
            line: entry?.line,
            message: `Key "${key}" is not in ${ctx.referenceSource ?? "the example"}`,
            fix: `Document "${key}" in ${ctx.referenceSource ?? "the example file"}, or remove it.`,
          }),
        );
      }
    }
    return issues;
  },
};
