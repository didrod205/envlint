/** Configuration loading & defaults. */

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { EnvlintConfig } from "./types.js";

export const DEFAULT_CONFIG: EnvlintConfig = {
  example: null,
  disableRules: [],
  ignoreKeys: [],
  allowEmpty: [],
  scanSecrets: true,
  entropyThreshold: 4.0,
  entropyMinLength: 20,
  schema: {},
  minScore: 0,
  ruleSeverity: {},
};

export const CONFIG_FILENAMES = [
  "envlint.config.json",
  ".envlintrc.json",
  ".envlintrc",
];

/** Common example filenames, in preference order. */
export const EXAMPLE_FILENAMES = [
  ".env.example",
  ".env.sample",
  ".env.template",
  ".env.dist",
  "env.example",
];

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function deepMerge<T>(base: T, override: Partial<T>): T {
  const out = { ...base } as Record<string, unknown>;
  for (const [key, value] of Object.entries(override ?? {})) {
    const current = out[key];
    if (isPlainObject(value) && isPlainObject(current)) {
      out[key] = deepMerge(current, value as Record<string, unknown>);
    } else if (value !== undefined) {
      out[key] = value;
    }
  }
  return out as T;
}

export function loadConfig(explicitPath?: string, cwd = process.cwd()): EnvlintConfig {
  let file: string | undefined = explicitPath ? resolve(cwd, explicitPath) : undefined;
  if (!file) {
    for (const name of CONFIG_FILENAMES) {
      const candidate = resolve(cwd, name);
      if (existsSync(candidate)) {
        file = candidate;
        break;
      }
    }
  }
  if (!file) return DEFAULT_CONFIG;
  if (!existsSync(file)) {
    throw new Error(`config file not found: ${file}`);
  }
  let parsed: Partial<EnvlintConfig>;
  try {
    parsed = JSON.parse(readFileSync(file, "utf8")) as Partial<EnvlintConfig>;
  } catch (e) {
    throw new Error(`invalid JSON in config ${file}: ${(e as Error).message}`);
  }
  return deepMerge(DEFAULT_CONFIG, parsed);
}

/** Is a key excluded by ignoreKeys patterns (exact or trailing `*`)? */
export function isKeyIgnored(key: string, patterns: string[]): boolean {
  for (const p of patterns) {
    if (p.endsWith("*")) {
      if (key.startsWith(p.slice(0, -1))) return true;
    } else if (key === p) {
      return true;
    }
  }
  return false;
}
