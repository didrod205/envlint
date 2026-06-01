import pc from "picocolors";
import type { FileReport, Report, Severity } from "../types.js";

const MARK: Record<Severity, (s: string) => string> = {
  error: (s) => pc.red(s),
  warning: (s) => pc.yellow(s),
  info: (s) => pc.blue(s),
};
const SIGN: Record<Severity, string> = { error: "✗", warning: "⚠", info: "ℹ" };

function gradeColor(grade: string, text: string): string {
  if (grade === "A") return pc.green(text);
  if (grade === "B") return pc.cyan(text);
  if (grade === "C") return pc.yellow(text);
  return pc.red(text);
}

/** Print a report to the console. When `quiet`, info-level issues are hidden. */
export function printReport(report: Report, quiet = false): void {
  for (const f of report.files) printFile(f, quiet);

  const s = report.summary;
  const head = gradeColor(s.grade, `${s.score}/100 (${s.grade})`);
  const secret = s.secrets > 0 ? `, ${pc.bgRed(pc.white(` ${s.secrets} secret(s) `))}` : "";
  console.log(
    `\n${pc.bold("Overall")}  ${head}  ` +
      `${s.files} file(s), ${s.keys} key(s)${secret}, ` +
      `${pc.red(`${s.errors} error(s)`)}, ${pc.yellow(`${s.warnings} warning(s)`)}, ${s.infos} info`,
  );
}

function printFile(f: FileReport, quiet: boolean): void {
  const head = gradeColor(f.grade, `${f.score}/100 (${f.grade})`);
  const ref = f.reference ? pc.dim(` vs ${f.reference}`) : "";
  console.log(`\n${pc.bold(f.source)}  ${head}  ` + pc.dim(`${f.keys} keys`) + ref);

  const issues = quiet ? f.issues.filter((i) => i.severity !== "info") : f.issues;
  if (issues.length === 0) {
    console.log(`  ${pc.green("✓")} ${pc.dim("no issues")}`);
    return;
  }
  for (const i of issues) {
    const lineTag = i.line ? pc.dim(`:${i.line}`) : "";
    console.log(`  ${MARK[i.severity](SIGN[i.severity])} ${i.message}${lineTag}`);
    if (i.fix) console.log(`      ${pc.dim("→ " + i.fix)}`);
  }
}
