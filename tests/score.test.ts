import { describe, it, expect } from "vitest";
import { gradeFor, scoreFile } from "../src/score.js";
import type { Issue, RuleId } from "../src/types.js";

function issue(severity: Issue["severity"], rule: RuleId = "empty-value"): Issue {
  return { rule, severity, message: "m" };
}

describe("gradeFor", () => {
  it("maps scores to grades", () => {
    expect(gradeFor(95)).toBe("A");
    expect(gradeFor(85)).toBe("B");
    expect(gradeFor(72)).toBe("C");
    expect(gradeFor(61)).toBe("D");
    expect(gradeFor(10)).toBe("F");
  });
});

describe("scoreFile", () => {
  it("returns 100 with no issues", () => {
    expect(scoreFile([])).toBe(100);
  });

  it("penalizes errors more than warnings more than info", () => {
    expect(scoreFile([issue("error")])).toBeLessThan(scoreFile([issue("warning")]));
    expect(scoreFile([issue("warning")])).toBeLessThan(scoreFile([issue("info")]));
  });

  it("adds a heavy extra penalty for detected secrets", () => {
    const normalError = scoreFile([issue("error", "missing-keys")]);
    const secret = scoreFile([issue("error", "secret-detected")]);
    expect(secret).toBeLessThan(normalError);
  });

  it("never goes below 0", () => {
    const lots = Array.from({ length: 20 }, () => issue("error", "secret-detected"));
    expect(scoreFile(lots)).toBe(0);
  });
});
