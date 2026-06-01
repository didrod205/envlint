/** Resolve CLI paths into .env files and find an example to compare against. */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { EXAMPLE_FILENAMES } from "./config.js";
import type { AnalyzeInput } from "./index.js";

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "build", "coverage"]);
const ENV_FILE = /^\.env(?:\.[A-Za-z0-9_-]+)?$/;

/** Is this filename an example/template (not a real env to lint)? */
function isExample(name: string): boolean {
  return EXAMPLE_FILENAMES.includes(name) || /\.(example|sample|template|dist)$/.test(name);
}

function walk(dir: string, out: string[]): void {
  let entries: import("node:fs").Dirent[];
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(full, out);
    } else if (entry.isFile() && ENV_FILE.test(entry.name) && !isExample(entry.name)) {
      out.push(full);
    }
  }
}

/** Resolve targets (files/dirs) into a sorted list of .env file paths. */
export function discoverFiles(targets: string[]): string[] {
  const files: string[] = [];
  for (const target of targets) {
    let st: import("node:fs").Stats;
    try {
      st = statSync(target);
    } catch {
      throw new Error(`path not found: ${target}`);
    }
    if (st.isDirectory()) walk(target, files);
    else if (st.isFile()) files.push(target); // explicit files are always linted
  }
  return [...new Set(files)].sort();
}

/** Find an example file: explicit config, else next to the env file. */
export function findExample(envPath: string, explicit: string | null): string | undefined {
  if (explicit) return existsSync(explicit) ? explicit : undefined;
  const dir = dirname(envPath);
  for (const name of EXAMPLE_FILENAMES) {
    const candidate = join(dir, name);
    if (existsSync(candidate)) return candidate;
  }
  return undefined;
}

/** Read all targets into analyze inputs, attaching an example when found. */
export function loadInputs(targets: string[], exampleOverride: string | null): AnalyzeInput[] {
  const files = discoverFiles(targets);
  if (files.length === 0) {
    throw new Error("no .env files found in the given path(s).");
  }
  return files.map((source) => {
    const examplePath = findExample(source, exampleOverride);
    const input: AnalyzeInput = { source, content: readFileSync(source, "utf8") };
    if (examplePath && examplePath !== source) {
      input.reference = { source: examplePath, content: readFileSync(examplePath, "utf8") };
    }
    return input;
  });
}
