/** Shared rule context, types, and helpers. */

import { isKeyIgnored } from "../config.js";
import type { EnvlintConfig, Issue, ParsedEnv, RuleId, Severity } from "../types.js";

export interface RuleContext {
  source: string;
  parsed: ParsedEnv;
  /** Parsed example/schema file, if one was provided. */
  reference?: ParsedEnv;
  referenceSource?: string;
  config: EnvlintConfig;
}

export interface Rule {
  id: RuleId;
  severity: Severity;
  run(ctx: RuleContext): Issue[];
}

export function severityOf(rule: Rule, config: EnvlintConfig): Severity {
  return config.ruleSeverity[rule.id] ?? rule.severity;
}

export function makeIssue(
  rule: Rule,
  config: EnvlintConfig,
  fields: Omit<Issue, "rule" | "severity">,
): Issue {
  return { rule: rule.id, severity: severityOf(rule, config), ...fields };
}

export function notIgnored(key: string, config: EnvlintConfig): boolean {
  return !isKeyIgnored(key, config.ignoreKeys);
}
