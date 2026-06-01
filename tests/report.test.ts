import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { analyze, buildReport, toJSON, toMarkdown } from "../src/index.js";

const dir = resolve(__dirname, "../examples");
const local = readFileSync(resolve(dir, ".env.local"), "utf8");
const example = readFileSync(resolve(dir, ".env.example"), "utf8");

const report = buildReport(
  [
    analyze({
      source: ".env.local",
      content: local,
      reference: { source: ".env.example", content: example },
    }),
  ],
  { version: "1.2.3" },
);

describe("JSON report", () => {
  it("round-trips and is pretty-printed", () => {
    const parsed = JSON.parse(toJSON(report));
    expect(parsed.tool).toBe("envlint");
    expect(parsed.version).toBe("1.2.3");
    expect(parsed.files[0].source).toBe(".env.local");
    expect(parsed.summary.secrets).toBeGreaterThan(0);
    expect(toJSON(report)).toContain("\n  ");
  });
});

describe("Markdown report", () => {
  const md = toMarkdown(report);
  it("includes header, secret badge and per-file sections", () => {
    expect(md).toContain("# envlint report");
    expect(md).toMatch(/Overall: \d+\/100/);
    expect(md).toContain("secret(s)");
    expect(md).toContain("## .env.local");
  });
});
