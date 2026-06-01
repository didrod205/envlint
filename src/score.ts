/** Deterministic scoring & grading. */

import type { Issue, Severity } from "./types.js";

export function gradeFor(score: number): string {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

const WEIGHT: Record<Severity, number> = { error: 12, warning: 5, info: 1 };

/**
 * Score a file from its issues. A detected secret is treated as the most
 * severe problem (an extra fixed penalty) because a single leak is critical.
 * Clamped to 0–100.
 */
export function scoreFile(issues: Issue[]): number {
  let penalty = 0;
  for (const issue of issues) {
    penalty += WEIGHT[issue.severity];
    if (issue.rule === "secret-detected") penalty += 25;
  }
  return Math.max(0, Math.min(100, Math.round(100 - penalty)));
}
