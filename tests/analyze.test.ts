import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { analyze, buildReport } from "../src/index.js";
import { DEFAULT_CONFIG } from "../src/config.js";
import type { EnvlintConfig, RuleId } from "../src/types.js";

const dir = resolve(__dirname, "../examples");
const example = readFileSync(resolve(dir, ".env.example"), "utf8");
const local = readFileSync(resolve(dir, ".env.local"), "utf8");

function rules(content: string, config: EnvlintConfig = DEFAULT_CONFIG, ref?: string): Set<RuleId> {
  const input = ref
    ? { source: ".env", content, reference: { source: ".env.example", content: ref } }
    : { source: ".env", content };
  return new Set(analyze(input, config).issues.map((i) => i.rule));
}

describe("analyze — clean file (vs itself)", () => {
  it("scores a tidy file 100 with no issues", () => {
    const clean = "NODE_ENV=production\nPORT=3000\nENABLE_SIGNUP=true\n";
    const report = analyze({ source: ".env", content: clean });
    expect(report.issues).toHaveLength(0);
    expect(report.score).toBe(100);
    expect(report.grade).toBe("A");
  });
});

describe("analyze — messy example file", () => {
  const found = rules(local, DEFAULT_CONFIG, example);

  it("detects sync, syntax and secret issues", () => {
    expect(found).toContain("missing-keys");
    expect(found).toContain("extra-keys");
    expect(found).toContain("duplicate-key");
    expect(found).toContain("unquoted-spaces");
    expect(found).toContain("placeholder-value");
    expect(found).toContain("lowercase-key");
    expect(found).toContain("secret-detected");
  });

  it("counts three planted secrets (JWT + two high-entropy tokens)", () => {
    const report = analyze({
      source: ".env",
      content: local,
      reference: { source: ".env.example", content: example },
    });
    expect(report.secrets).toBe(3);
    expect(report.score).toBeLessThan(50);
  });

  it("is deterministic", () => {
    const a = analyze({ source: ".env", content: local });
    const b = analyze({ source: ".env", content: local });
    expect(a.score).toBe(b.score);
    expect(a.issues.length).toBe(b.issues.length);
  });
});

describe("config behaviour", () => {
  it("can disable secret scanning", () => {
    const found = rules(local, { ...DEFAULT_CONFIG, scanSecrets: false });
    expect(found.has("secret-detected")).toBe(false);
  });

  it("honours disableRules and ignoreKeys", () => {
    expect(rules(local, { ...DEFAULT_CONFIG, disableRules: ["lowercase-key"] }).has("lowercase-key")).toBe(
      false,
    );
    const ignored = analyze(
      { source: ".env", content: local },
      { ...DEFAULT_CONFIG, ignoreKeys: ["JWT_SECRET", "API_TOKEN", "SERVICE_KEY"] },
    );
    expect(ignored.secrets).toBe(0);
  });

  it("applies schema constraints", () => {
    const config: EnvlintConfig = {
      ...DEFAULT_CONFIG,
      schema: { PORT: { type: "port" }, NODE_ENV: { enum: ["production", "test"] } },
    };
    const found = rules(local, config);
    expect(found).toContain("schema-type"); // PORT=not-a-port
    expect(found).toContain("schema-enum"); // NODE_ENV=development not allowed
  });

  it("builds a multi-file report with a secrets total", () => {
    const report = buildReport(
      [
        analyze({ source: ".env", content: local }),
        analyze({ source: ".env.prod", content: "PORT=8080\n" }),
      ],
      { version: "9.9.9" },
    );
    expect(report.tool).toBe("envlint");
    expect(report.summary.files).toBe(2);
    expect(report.summary.secrets).toBeGreaterThan(0);
  });
});
