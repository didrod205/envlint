/** Secret detection rule (provider patterns + high-entropy fallback). */

import { isValidKey } from "../parse.js";
import { scanValue } from "../secrets.js";
import type { Issue } from "../types.js";
import { makeIssue, notIgnored, type Rule, type RuleContext } from "./context.js";

export const secretDetected: Rule = {
  id: "secret-detected",
  severity: "error",
  run(ctx: RuleContext): Issue[] {
    if (!ctx.config.scanSecrets) return [];
    const issues: Issue[] = [];
    for (const e of ctx.parsed.entries) {
      if (!notIgnored(e.key, ctx.config) || !isValidKey(e.key)) continue;
      const match = scanValue(e.value, {
        entropyThreshold: ctx.config.entropyThreshold,
        entropyMinLength: ctx.config.entropyMinLength,
      });
      if (match) {
        issues.push(
          makeIssue(this, ctx.config, {
            key: e.key,
            line: e.line,
            message: `Possible ${match.label} in "${e.key}" (line ${e.line})`,
            detail: `Value looks like a real secret: ${match.masked}`,
            fix: "Move real secrets out of committed files; keep only placeholders in examples and use a secret manager.",
          }),
        );
      }
    }
    return issues;
  },
};
