import { MIN_TEMPLATE_SCORE, type BuildPlan, type TemplatePick } from "@ptry/core";
import { t } from "./messages.js";

function pickLines(pick: TemplatePick, indent: string): string[] {
  const m = t().build;
  const lines: string[] = [];
  if (pick.kind === "page-shell") {
    lines.push(`${indent}${m.pageShellNote}`);
  } else if (pick.question) lines.push(`${indent}${pick.question}`);
  lines.push(`${indent}${pick.install}${pick.installed ? `  (${m.installed})` : ""}`);
  if (pick.required.length) lines.push(`${indent}${m.required}: ${pick.required.join(", ")}`);
  if (pick.optional.length) lines.push(`${indent}${m.optional}: ${pick.optional.join(", ")}`);
  if (pick.examples.length) lines.push(`${indent}${m.examples}: ${pick.examples.join(", ")}`);
  for (const miss of pick.mismatches) lines.push(`${indent}${m.notFor}: "${miss.notFor}" (${miss.words.join(", ")})`);
  return lines;
}

const heading = (pick: TemplatePick) => {
  const m = t().build;
  return pick.kind === "page-shell" ? m.pageShellAlone : `${pick.name}  (${m.score} ${pick.score})`;
};

/** `pottery build "<idea>"` for people. Agents read `--json`. */
export function formatBuild(plan: BuildPlan): string {
  const m = t().build;
  const lines: string[] = [];
  const { recommendation: first } = plan;
  let why = "";
  if (plan.fallback === "no-templates") why = `  (${m.noTemplates})`;
  else if (plan.fallback === "low-score") {
    const best = [...plan.alternatives].sort((a, b) => b.score - a.score)[0];
    why = best ? `  (${m.lowScore(MIN_TEMPLATE_SCORE, best.name, best.score)})` : `  (${m.lowScore(MIN_TEMPLATE_SCORE, "—", 0)})`;
  }
  lines.push(`${m.startFrom}: ${heading(first)}${why}`, ...pickLines(first, "  "));

  if (plan.alternatives.length) {
    lines.push("", `${m.alternatives}:`);
    plan.alternatives.forEach((pick, i) => {
      lines.push(`  ${i + 2}. ${heading(pick)}`, ...pickLines(pick, "     "));
    });
  }

  lines.push("");
  if (!plan.uncovered.length) lines.push(m.covered);
  else if (!plan.missing.length) lines.push(m.noMissing(plan.uncovered.join(", ")));
  else {
    lines.push(`${m.missing(plan.uncovered.join(", "))}`);
    const width = Math.max(...plan.missing.map((h) => h.id.length));
    for (const hit of plan.missing) {
      const notes = [hit.description, hit.installed === false ? t().find.notInstalled(hit.id) : hit.installed ? t().find.installed : undefined].filter(Boolean).join(" · ");
      lines.push(`  ${hit.id.padEnd(width)}  ${hit.write}`, ...(notes ? [`  ${" ".repeat(width)}  ${notes}`] : []));
    }
  }
  return lines.join("\n");
}
