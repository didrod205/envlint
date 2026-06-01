#!/usr/bin/env node
/** envlint command-line interface. */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { cac } from "cac";
import pkg from "../package.json";
import { DEFAULT_CONFIG, loadConfig } from "./config.js";
import { analyze, buildReport } from "./index.js";
import { loadInputs } from "./loader.js";
import { printReport } from "./report/console.js";
import { toJSON } from "./report/json.js";
import { toMarkdown } from "./report/markdown.js";
import type { Report } from "./types.js";

const CONFIG_FILE = "envlint.config.json";
const cli = cac("envlint");

interface ScanOptions {
  config?: string;
  example?: string;
  noSecrets?: boolean;
  json?: string;
  md?: string;
  minScore?: string;
  quiet?: boolean;
}

cli
  .command("scan [...targets]", "Lint .env files or directories")
  .option("--config <file>", "Path to a config file")
  .option("--example <file>", "Example/schema file to compare against")
  .option("--no-secrets", "Disable secret scanning")
  .option("--json <file>", "Write a JSON report to this path")
  .option("--md <file>", "Write a Markdown report to this path")
  .option("--min-score <n>", "Exit non-zero if the overall score is below this (CI gate)")
  .option("--quiet", "Hide info-level issues in the console")
  .example("  envlint scan .env")
  .example("  envlint scan .env --example .env.example --min-score 90")
  .example("  envlint scan . --json report.json")
  .action((targets: string[], options: ScanOptions) => {
    if (!targets || targets.length === 0) {
      console.error("envlint: provide at least one .env file or directory.");
      process.exit(2);
    }
    try {
      const config = loadConfig(options.config);
      if (options.example) config.example = options.example;
      if (options.noSecrets) config.scanSecrets = false;

      const inputs = loadInputs(targets, config.example);
      const files = inputs.map((input) => analyze(input, config));
      const report = buildReport(files, { version: pkg.version });

      printReport(report, Boolean(options.quiet));

      if (options.json) {
        writeFileSync(resolve(options.json), toJSON(report));
        console.log(`\nWrote JSON report → ${options.json}`);
      }
      if (options.md) {
        writeFileSync(resolve(options.md), toMarkdown(report));
        console.log(`Wrote Markdown report → ${options.md}`);
      }

      const minScore = options.minScore !== undefined ? Number(options.minScore) : config.minScore;
      if (report.summary.score < minScore) {
        console.error(
          `\nenvlint: score ${report.summary.score} is below the minimum ${minScore}.`,
        );
        process.exit(1);
      }
    } catch (e) {
      console.error(`envlint: ${(e as Error).message}`);
      process.exit(2);
    }
  });

cli
  .command("report <input>", "Render a saved JSON report as Markdown")
  .option("--md <file>", "Write Markdown to this path instead of stdout")
  .action((input: string, options: { md?: string }) => {
    try {
      const report = JSON.parse(readFileSync(resolve(input), "utf8")) as Report;
      const md = toMarkdown(report);
      if (options.md) {
        writeFileSync(resolve(options.md), md);
        console.log(`Wrote ${options.md}`);
      } else {
        process.stdout.write(md);
      }
    } catch (e) {
      console.error(`envlint: ${(e as Error).message}`);
      process.exit(2);
    }
  });

cli
  .command("init", "Create an envlint config file with the defaults")
  .option("--force", "Overwrite an existing config")
  .action((options: { force?: boolean }) => {
    const file = resolve(CONFIG_FILE);
    if (existsSync(file) && !options.force) {
      console.error(`envlint: ${CONFIG_FILE} already exists (use --force to overwrite).`);
      process.exit(1);
    }
    const seeded = {
      ...DEFAULT_CONFIG,
      example: ".env.example",
      schema: {
        PORT: { type: "port" },
        NODE_ENV: { enum: ["development", "production", "test"] },
        DATABASE_URL: { type: "url" },
      },
    };
    writeFileSync(file, JSON.stringify(seeded, null, 2) + "\n");
    console.log(`Created ${CONFIG_FILE}`);
  });

cli.help();
cli.version(pkg.version);
cli.parse();
