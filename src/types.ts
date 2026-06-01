/** Core types for envlint. */

export type Severity = "error" | "warning" | "info";

export type RuleId =
  | "parse-error"
  | "missing-keys"
  | "extra-keys"
  | "empty-value"
  | "duplicate-key"
  | "unquoted-spaces"
  | "trailing-whitespace"
  | "lowercase-key"
  | "invalid-key"
  | "placeholder-value"
  | "multiline-unquoted"
  | "secret-detected"
  | "schema-type"
  | "schema-enum"
  | "schema-pattern";

export const RULE_LABELS: Record<RuleId, string> = {
  "parse-error": "Parse error",
  "missing-keys": "Missing keys (in example, not in file)",
  "extra-keys": "Extra keys (in file, not in example)",
  "empty-value": "Empty values",
  "duplicate-key": "Duplicate keys",
  "unquoted-spaces": "Unquoted value with spaces",
  "trailing-whitespace": "Trailing whitespace",
  "lowercase-key": "Lowercase key name",
  "invalid-key": "Invalid key name",
  "placeholder-value": "Placeholder / unfilled value",
  "multiline-unquoted": "Unquoted multiline-looking value",
  "secret-detected": "Hardcoded secret detected",
  "schema-type": "Schema: type mismatch",
  "schema-enum": "Schema: value not in enum",
  "schema-pattern": "Schema: pattern mismatch",
};

export interface Issue {
  rule: RuleId;
  severity: Severity;
  message: string;
  key?: string;
  /** 1-based line number in the source file, when applicable. */
  line?: number;
  detail?: string;
  fix?: string;
}

/** A single parsed entry from a .env file. */
export interface EnvEntry {
  key: string;
  value: string;
  /** Whether the value was wrapped in single or double quotes. */
  quote: "" | "'" | '"';
  line: number;
  /** Raw value text exactly as written (including quotes). */
  rawValue: string;
}

export interface ParsedEnv {
  entries: EnvEntry[];
  /** Keys seen more than once, with all their line numbers. */
  duplicates: Map<string, number[]>;
  error?: string;
}

export interface FileReport {
  source: string;
  /** The example/schema file compared against, if any. */
  reference?: string;
  keys: number;
  score: number;
  grade: string;
  counts: { error: number; warning: number; info: number };
  secrets: number;
  issues: Issue[];
}

export interface Report {
  tool: "envlint";
  version: string;
  generatedAt: string;
  summary: {
    files: number;
    keys: number;
    score: number;
    grade: string;
    errors: number;
    warnings: number;
    infos: number;
    secrets: number;
  };
  files: FileReport[];
}

export type SchemaType = "string" | "number" | "boolean" | "url" | "email" | "port";

export interface KeySchema {
  type?: SchemaType;
  required?: boolean;
  enum?: string[];
  pattern?: string;
  allowEmpty?: boolean;
}

export interface EnvlintConfig {
  /** Example/schema file to compare against (auto-detected if null). */
  example: string | null;
  disableRules: RuleId[];
  /** Keys to skip in every rule (exact or trailing-`*` wildcard). */
  ignoreKeys: string[];
  /** Treat these keys as allowed to be empty. */
  allowEmpty: string[];
  /** Enable provider/entropy secret scanning. */
  scanSecrets: boolean;
  /** Shannon-entropy threshold (bits/char) for the generic high-entropy check. */
  entropyThreshold: number;
  /** Minimum length for the generic high-entropy check. */
  entropyMinLength: number;
  /** Optional per-key schema constraints. */
  schema: Record<string, KeySchema>;
  /** CI gate: minimum overall score (0–100). */
  minScore: number;
  ruleSeverity: Partial<Record<RuleId, Severity>>;
}
