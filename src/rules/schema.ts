/** Optional per-key schema constraints (type / enum / pattern). */

import { isValidKey } from "../parse.js";
import type { Issue, SchemaType } from "../types.js";
import { type Rule, type RuleContext } from "./context.js";

const VALIDATORS: Record<SchemaType, (v: string) => boolean> = {
  string: () => true,
  number: (v) => /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(v),
  boolean: (v) => /^(?:true|false|0|1|yes|no)$/i.test(v),
  url: (v) => /^[a-z][a-z0-9+.-]*:\/\/[^\s]+$/i.test(v),
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
  port: (v) => /^\d+$/.test(v) && Number(v) >= 1 && Number(v) <= 65535,
};

export const schemaRules: Rule = {
  id: "schema-type",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    const schema = ctx.config.schema;
    if (!schema || Object.keys(schema).length === 0) return [];
    const issues: Issue[] = [];
    const byKey = new Map(ctx.parsed.entries.map((e) => [e.key, e]));

    for (const [key, spec] of Object.entries(schema)) {
      const entry = byKey.get(key);
      const value = entry?.value.trim() ?? "";
      if (value === "") {
        // Emptiness/presence is handled by sync + empty-value rules.
        continue;
      }
      if (!isValidKey(key)) continue;

      if (spec.type && !VALIDATORS[spec.type](value)) {
        issues.push(
          mk(ctx, "schema-type", "error", {
            key,
            line: entry?.line,
            message: `"${key}" should be ${spec.type} but got "${truncate(value)}"`,
            fix: `Make "${key}" a valid ${spec.type}.`,
          }),
        );
      }
      if (spec.enum && !spec.enum.includes(value)) {
        issues.push(
          mk(ctx, "schema-enum", "error", {
            key,
            line: entry?.line,
            message: `"${key}" value "${truncate(value)}" not in enum`,
            detail: `Allowed: ${spec.enum.join(", ")}`,
            fix: `Use one of: ${spec.enum.join(", ")}.`,
          }),
        );
      }
      if (spec.pattern && !new RegExp(spec.pattern).test(value)) {
        issues.push(
          mk(ctx, "schema-pattern", "error", {
            key,
            line: entry?.line,
            message: `"${key}" value "${truncate(value)}" doesn't match /${spec.pattern}/`,
            fix: `Make "${key}" match the required pattern.`,
          }),
        );
      }
    }
    return issues;
  },
};

function mk(
  ctx: RuleContext,
  id: Issue["rule"],
  severity: Issue["severity"],
  fields: Omit<Issue, "rule" | "severity">,
): Issue {
  return { rule: id, severity: ctx.config.ruleSeverity[id] ?? severity, ...fields };
}

function truncate(s: string, n = 40): string {
  return s.length > n ? `${s.slice(0, n)}…` : s;
}
