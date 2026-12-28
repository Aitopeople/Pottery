import type { VerifyFinding, VerifyReport } from "@ptry/dashboard";
import { t } from "./messages.js";

/** The argument parser coerces numeric strings, but "00123" and "123" are distinct revisions. */
export function resumeKey(argv: string[], flag: "--resume" | "--reuse" = "--resume"): string | undefined {
  let key: string | undefined;
  for (let i = 0; i < argv.length && argv[i] !== "--"; i++) {
    const arg = argv[i];
    if (arg !== flag && !arg.startsWith(flag + "=")) continue;
    if (key !== undefined) return "";
    key = arg === flag ? argv[++i] ?? "" : arg.slice(flag.length + 1);
    if (arg === flag && key.startsWith("--")) return "";
  }
  return key;
}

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
  const head = f.rule ? `${f.kind} ${f.rule}` : f.kind;
  const nodes = f.nodes?.length ? `  ${f.nodes.join(", ")}` : "";
  return `${head}  ${f.message}${nodes}`;
};

/**
 * One target's findings (those `keep` lets through), each printed once with the conditions it showed up
 * under, errors first; a target with none gets `clean`.
 */
function targetLines(report: VerifyReport, target: string, keep: (f: VerifyFinding) => boolean, clean: string): string[] {
  const m = t().verify;
  const runs = report.runs.filter((r) => r.target === target);
  if (!runs.length) return [`– ${target}  ${m.noRuns}`];
  const grouped = new Map<string, { finding: VerifyFinding; conditions: string[] }>();
  for (const run of runs) {
    for (const finding of run.findings.filter(keep)) {
      const key = `${finding.severity}|${describe(finding)}`;
      const entry = grouped.get(key) ?? { finding, conditions: [] };
      entry.conditions.push(run.condition);
      grouped.set(key, entry);
    }
  }
  if (!grouped.size) return [`✓ ${target}  ${clean}`];
  const failed = [...grouped.values()].some((g) => g.finding.severity === "error");
  const lines = [`${failed ? "✗" : "!"} ${target}`];
  const ordered = [...grouped.values()].sort((a, b) => (a.finding.severity === b.finding.severity ? 0 : a.finding.severity === "error" ? -1 : 1));
  for (const { finding, conditions } of ordered) {
    const where = conditions.length === runs.length ? m.everyCondition : conditions.join(", ");
    lines.push(`  ${finding.severity === "error" ? "error" : "warn "}  ${describe(finding)}`);
    lines.push(`         ${where}`);
  }
  return lines;
}

/**
 * `pottery verify` for people. A finding that shows up under several conditions is printed once with
 * all of them, so a contrast problem in dark mode reads as one line, not one per viewport.
 */
function frameLines(report: VerifyReport): string[] {
  const m = t().verify;
  const point = (x: { time: number; progress: number }) => `${Math.round(x.time)}ms·${Math.round(x.progress * 100)}%`;
  const lines: string[] = [];
  for (const f of report.filmstrips ?? []) {
    const samples = f.samples?.flatMap(sample => sample.canvases.map(c =>
      `${c.id} ${point(sample)}→${c.rendered ? point(c.rendered) : "—"} ${c.tier} ×${c.renderScale}${c.reason ? " " + c.reason : ""}`));
    if (samples?.length) lines.push(`  ${f.target} · ${m.frames}  ${samples.join(" | ")}`);
  }
  for (const run of report.runs) for (const c of run.canvases ?? []) {
    if (!c.reason && !c.throttle) continue;
    const scale = c.throttle ? `${m.pressure} ${c.throttle.governor} / ${c.throttle.budget}` : "";
    if (run.condition === "baseline" || c.reason || c.renderScale < 1)
      lines.push(`  ${run.target} · ${run.condition} · ${c.id} ${c.state} ${c.tier} ${c.reason ? m.fallback + " " + c.reason : scale}`);
  }
  return lines;
}

export function formatVerify(report: VerifyReport): string {
  if (report.effect !== undefined) return formatEffect(report, report.effect);
  const m = t().verify;
  const lines = [m.header(report.summary.targets, report.conditions.length, report.summary.runs), `${m.conditions}: ${report.conditions.join(", ")}`];
  if (report.summary.observations !== undefined) lines.push(m.observations(report.summary.observations));
  if (report.reuse) lines.push(m.reuse(report.reuse.rendered, report.reuse.reused));
  if (report.caseId) lines.push(m.focused(report.caseId));
  const coverage = report.coverage;
  if (coverage) {
    lines.push(m.coverage(coverage.selected, coverage.available, coverage.untested.length));
    if (coverage.review.length) lines.push(m.dependencies(coverage.review.length));
  }
  for (const [tag, conditions] of Object.entries(report.onlyFor ?? {})) lines.push(`${m.onlyFor(tag)}: ${conditions.join(", ")}`);
  if (report.notChecked.length) lines.push(`${m.notChecked}: ${report.notChecked.join(", ")}`);
  lines.push("");
  for (const target of report.targets) lines.push(...targetLines(report, target, () => true, m.clean));
  lines.push("", m.summary(report.summary.errors, report.summary.warnings), m.screenshots(report.output));
  if (report.filmstrips?.length) lines.push(m.filmstrips(report.filmstrips.map((f) => f.png).join(", ")));
  lines.push(...frameLines(report), m.lookHint);
  return lines.join("\n");
}

/**
 * `pottery verify --effect <name>`: what the author of an effect looks at, in the plan's order (§5.3, step 5).
 * Compile errors with the author's line, the measured tier beside the declared one, each story's filmstrip,
 * then everything else verify found, in the same lines as `pottery verify`.
 */
export function formatEffect(report: VerifyReport, effect: string): string {
  const m = t().verify;
  const lines = [m.effectHeader(effect, report.summary.targets, report.conditions.length, report.summary.runs), `${m.conditions}: ${report.conditions.join(", ")}`];
  if (report.summary.observations !== undefined) lines.push(m.observations(report.summary.observations));
  const section = (title: string, kinds: VerifyFinding["kind"][] | null, clean: string) => {
    const keep = (f: VerifyFinding) => (kinds ? kinds.includes(f.kind) : f.kind !== "effect-compile" && f.kind !== "effect-tier");
    lines.push("", title);
    for (const target of report.targets) lines.push(...targetLines(report, target, keep, clean).map((line) => `  ${line}`));
  };
  section(m.effectCompile, ["effect-compile"], m.effectCompiled);

  lines.push("", m.effectTier);
  for (const target of report.targets) {
    const measured = report.filmstrips.find((f) => f.target === target)?.measured;
    const known = measured && measured.ratio !== null && measured.msPerFrame !== null && measured.tier !== null && measured.declared !== null;
    const tier = !known
      ? m.effectNotMeasured
      : measured.tier === "T0"
        ? m.effectTierOnce(measured.ratio!, measured.msPerFrame!)
        : m.effectTierLine(measured.declared!, measured.tier!, measured.ratio!, measured.q1 ?? measured.ratio!, measured.q3 ?? measured.ratio!, measured.ceiling) + (measured.band === "edge" ? m.effectTierEdge : "");
    // The tier's own findings (declared below the measurement, a T0 that keeps drawing) follow the line they explain.
    const [head, ...rest] = targetLines(report, target, (f) => f.kind === "effect-tier", tier);
    // Nothing measured is not a pass: a dash, not a tick.
    const first = rest.length ? `${head}  ${tier}` : known ? head : head.replace(/^✓/, "–");
    lines.push(`  ${first}`, ...rest.map((line) => `  ${line}`));
  }

  lines.push("", m.effectFilmstrip);
  for (const f of report.filmstrips) lines.push(`  ${f.png}`);
  lines.push(...frameLines(report));
  section(m.effectOther, null, m.clean);
  lines.push("", m.summary(report.summary.errors, report.summary.warnings), m.screenshots(report.output), m.effectLookHint);
  return lines.join("\n");
}
