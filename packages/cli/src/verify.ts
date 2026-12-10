import type { VerifyFinding, VerifyReport } from "@ptry/dashboard";
import { t } from "./messages.js";

/** The add and browser-install lines for the project's package manager. */
export function playwrightCommands(manager: string | undefined): { add: string; install: string } {
  switch (manager) {
    case "npm":
      return { add: "npm install -D playwright", install: "npx playwright install chromium" };
    case "yarn":
      return { add: "yarn add -D playwright", install: "yarn playwright install chromium" };
    case "bun":
      return { add: "bun add -d playwright", install: "bunx playwright install chromium" };
    default:
      return { add: "pnpm add -D playwright", install: "pnpm exec playwright install chromium" };
  }
}

const describe = (f: VerifyFinding) => {
  const head = f.kind === "axe" ? `axe ${f.rule}` : f.kind;
  const nodes = f.nodes?.length ? `  ${f.nodes.join(", ")}` : "";
  return `${head}  ${f.message}${nodes}`;
};

/**
 * `pottery verify` for people. A finding that shows up under several conditions is printed once with
 * all of them, so a contrast problem in dark mode reads as one line, not one per viewport.
 */
export function formatVerify(report: VerifyReport): string {
  const m = t().verify;
  const lines = [m.header(report.summary.targets, report.conditions.length, report.summary.runs), `${m.conditions}: ${report.conditions.join(", ")}`];
  for (const [tag, conditions] of Object.entries(report.onlyFor ?? {})) lines.push(`${m.onlyFor(tag)}: ${conditions.join(", ")}`);
  if (report.notChecked.length) lines.push(`${m.notChecked}: ${report.notChecked.join(", ")}`);
  lines.push("");

  for (const target of report.targets) {
    const runs = report.runs.filter((r) => r.target === target);
    const grouped = new Map<string, { finding: VerifyFinding; conditions: string[] }>();
    for (const run of runs) {
      for (const finding of run.findings) {
        const key = `${finding.severity}|${describe(finding)}`;
        const entry = grouped.get(key) ?? { finding, conditions: [] };
        entry.conditions.push(run.condition);
        grouped.set(key, entry);
      }
    }
    if (!grouped.size) {
      lines.push(`✓ ${target}  ${m.clean}`);
      continue;
    }
    const failed = [...grouped.values()].some((g) => g.finding.severity === "error");
    lines.push(`${failed ? "✗" : "!"} ${target}`);
    const ordered = [...grouped.values()].sort((a, b) => (a.finding.severity === b.finding.severity ? 0 : a.finding.severity === "error" ? -1 : 1));
    for (const { finding, conditions } of ordered) {
      const where = conditions.length === runs.length ? m.everyCondition : conditions.join(", ");
      lines.push(`  ${finding.severity === "error" ? "error" : "warn "}  ${describe(finding)}`);
      lines.push(`         ${where}`);
    }
  }

  lines.push("", m.summary(report.summary.errors, report.summary.warnings), m.screenshots(report.output));
  if (report.filmstrips?.length) lines.push(m.filmstrips(report.filmstrips.map((f) => f.png).join(", ")));
  lines.push(m.lookHint);
  return lines.join("\n");
}
