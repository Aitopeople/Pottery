import { MIN_TEMPLATE_SCORE, PAGE_SHELL, type BuildPlan, type TemplatePick } from "@ptry/core";
import { t } from "./messages.js";

const sections = (pick: TemplatePick) => [...pick.required, ...pick.optional, ...pick.examples];

/** Scores stay in the ranker. Consumers get optional references, never a full-page install instruction. */
export function buildOutput(plan: BuildPlan) {
  const { idea, approach, components } = plan;
  const refs = approach.kind === "compose" ? [] : [plan.recommendation, ...plan.alternatives]
    .filter(p => p.kind === "template")
    .map(p => ({
      name: p.name, question: p.question, score: p.score, description: p.description,
      inspect: `pottery info ${p.name} --json --brief --spec`,
      sections: sections(p).map(name => ({ name, install: `pottery add ${p.name} --part ${name}` })),
    }));
  return { idea, approach, components, recommendation: refs[0] ?? null, alternatives: refs.slice(1) };
}

function pickLines(pick: TemplatePick, indent: string, detail = false): string[] {
  const m = t().build;
  const lines: string[] = [];
  if (pick.insteadOf) lines.push(`${indent}${m.insteadOf(pick.insteadOf.template, pick.insteadOf.when)}`);
  if (pick.kind === "page-shell") {
    lines.push(`${indent}${m.pageShellNote}`);
  } else if (pick.question) lines.push(`${indent}${pick.question}`);
  const names = sections(pick);
  if (names.length) {
    lines.push(`${indent}${m.sections}: ${names.join(", ")}`);
    if (detail) lines.push(`${indent}pottery add ${pick.name} --part ${names[0]} --dry-run`);
  }
  for (const miss of pick.mismatches) {
    const instead = miss.instead ? ` → ${miss.instead === PAGE_SHELL ? m.insteadCompose : miss.insteadAvailable === false ? m.insteadMissing(miss.instead) : m.instead(miss.instead)}` : "";
    lines.push(`${indent}${m.notFor}: "${miss.when}" (${miss.words.join(", ")})${instead}`);
  }
  if (detail) {
    if (pick.workflow) {
      const { task, success, recovery, stories } = pick.workflow;
      lines.push(indent + task + " → " + success, indent + recovery, indent + stories.join(" · "));
    }
    if (pick.context.length) lines.push(`${indent}${m.exampleFields}: ${pick.context.map(c => c.key).join(", ")}`);
    if (pick.sampleTerms.length) lines.push(`${indent}${m.sampleTerms(pick.sampleTerms.join(", "))}`);
  }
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
  if (plan.components?.length) {
    lines.push(m.components);
    for (const component of plan.components) {
      lines.push(`  ${component.name}  ${component.description ?? ""}`.trimEnd(), `    ${component.inspect}`);
    }
    lines.push("");
  }
  // Said before any template is named: an example is there to read, not to fit the page into.
  const compose = plan.approach.kind === "compose";
  let why = "";
  if (plan.approach.reason === "excluded") why = m.excluded;
  else if (plan.approach.reason === "one-word") why = m.oneWord(first.name);
  else if (plan.approach.reason === "other-purpose") why = m.otherPurpose(first.name);
  else if (plan.fallback === "no-templates") why = m.noTemplates;
  else if (plan.fallback) {
    // Only templates scored: an alternative can be PageShell, named by a template's notFor. With no template
    // left, none matched a word of the idea (alternatives hold only matched ones), so there is no score to give.
    const best = plan.alternatives.filter((p) => p.kind === "template").sort((a, b) => b.score - a.score)[0];
    why = best ? m.lowScore(MIN_TEMPLATE_SCORE, best.name, best.score) : m.noMatch;
  }
  if (compose) {
    lines.push(`${m.compose}  (${why})`, `  ${m.composeNote}`);
    return lines.join("\n");
  }
  lines.push(`${m.startFrom}: ${heading(first)}`, ...pickLines(first, "  ", true));
  if (plan.close.length) lines.push(`  ${m.close(plan.close.join(", "))}`);
  const alternatives = plan.alternatives.filter(pick => pick.kind === "template");
  if (alternatives.length) {
    lines.push("", `${m.alternatives}:`);
    alternatives.forEach((pick, i) => {
      lines.push(`  ${i + 2}. ${heading(pick)}`, ...pickLines(pick, "     "));
    });
  }

  lines.push("");
  if (!plan.uncovered.length) lines.push(plan.fallback ? m.nothingLeft : m.covered);
  else if (!plan.missing.length) lines.push(m.noMissing(plan.uncovered.join(", ")));
  else {
    lines.push(`${(plan.fallback ? m.parts : m.missing)(plan.uncovered.join(", "))}`);
    const width = Math.max(...plan.missing.map((h) => h.id.length));
    for (const hit of plan.missing) {
      const notes = [hit.description, hit.installed === false ? t().find.notInstalled(hit.id) : hit.installed ? t().find.installed : undefined].filter(Boolean).join(" · ");
      lines.push(`  ${hit.id.padEnd(width)}  ${hit.write}`, ...(notes ? [`  ${" ".repeat(width)}  ${notes}`] : []));
    }
  }
  return lines.join("\n");
}
