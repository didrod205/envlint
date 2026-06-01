/**
 * envlint — lint .env files locally: sync against an example, validate syntax,
 * detect hardcoded secrets, and enforce an optional schema. Deterministic, no
 * network — your secrets never leave the machine.
 *
 * This module is the programmatic API; see `cli.ts` for the command line.
 */

import { DEFAULT_CONFIG } from "./config.js";
import { parseEnv } from "./parse.js";
import { RULES_REGISTRY } from "./rules/index.js";
import { gradeFor, scoreFile } from "./score.js";
import type { EnvlintConfig, FileReport, Issue, ParsedEnv, Report } from "./types.js";

export * from "./types.js";
export { DEFAULT_CONFIG, loadConfig, isKeyIgnored, EXAMPLE_FILENAMES } from "./config.js";
export { parseEnv, parseValue, isValidKey } from "./parse.js";
export {
  scanValue,
  shannonEntropy,
  maskSecret,
  looksLikePlaceholder,
  SECRET_PATTERNS,
} from "./secrets.js";
export { gradeFor } from "./score.js";
export { toJSON } from "./report/json.js";
export { toMarkdown } from "./report/markdown.js";

export interface AnalyzeInput {
  source: string;
  content: string;
  /** Example/schema file contents + name, if comparing. */
  reference?: { source: string; content: string };
}

/** Analyze a single .env file and produce its report. */
export function analyze(input: AnalyzeInput, config: EnvlintConfig = DEFAULT_CONFIG): FileReport {
  const parsed: ParsedEnv = parseEnv(input.content);
  const reference = input.reference ? parseEnv(input.reference.content) : undefined;

  const ctx = {
    source: input.source,
    parsed,
    reference,
    referenceSource: input.reference?.source,
    config,
  };

  const issues: Issue[] = [];
  for (const rule of RULES_REGISTRY) {
    if (config.disableRules.includes(rule.id)) continue;
    issues.push(...rule.run(ctx));
  }
  const active = issues.filter((i) => !config.disableRules.includes(i.rule));

  const counts = { error: 0, warning: 0, info: 0 };
  for (const i of active) counts[i.severity]++;
  const secrets = active.filter((i) => i.rule === "secret-detected").length;

  const score = scoreFile(active);
  const result: FileReport = {
    source: input.source,
    keys: parsed.entries.length,
    score,
    grade: gradeFor(score),
    counts,
    secrets,
    issues: active,
  };
  if (input.reference) result.reference = input.reference.source;
  return result;
}

export interface BuildOptions {
  version?: string;
  now?: Date;
}

/** Assemble a multi-file report. */
export function buildReport(files: FileReport[], options: BuildOptions = {}): Report {
  const keys = files.reduce((s, f) => s + f.keys, 0);
  const score = files.length
    ? Math.round(files.reduce((s, f) => s + f.score, 0) / files.length)
    : 100;
  const errors = files.reduce((s, f) => s + f.counts.error, 0);
  const warnings = files.reduce((s, f) => s + f.counts.warning, 0);
  const infos = files.reduce((s, f) => s + f.counts.info, 0);
  const secrets = files.reduce((s, f) => s + f.secrets, 0);

  return {
    tool: "envlint",
    version: options.version ?? "0.0.0",
    generatedAt: (options.now ?? new Date()).toISOString(),
    summary: {
      files: files.length,
      keys,
      score,
      grade: gradeFor(score),
      errors,
      warnings,
      infos,
      secrets,
    },
    files,
  };
}
