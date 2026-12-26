import { coreMessages } from "../i18n/index.js";
import { isSuppressed } from "./exceptions.js";
import type { CheckReport, Finding } from "./types.js";

export type ReportFormat = "text" | "json" | "sarif" | "github";

const status = (f: Finding) => {
  const s = coreMessages().report.status;
  return isSuppressed(f) ? s.exception : f.baseline ? s.baseline : f.severity;
};

export function formatText(report: CheckReport): string {
  const m = coreMessages().report;
  const lines: string[] = [];
  const byFile = new Map<string, Finding[]>();
  for (const f of report.findings) {
    if (isSuppressed(f) || f.baseline || f.grouped) continue;
    byFile.set(f.file, [...(byFile.get(f.file) ?? []), f]);
  }
  for (const [file, findings] of byFile) {
    lines.push(file);
    for (const f of findings) {
      lines.push(`  ${f.line}:${f.column}  ${f.severity.padEnd(5)}  ${f.rule.padEnd(21)} ${f.message}`);
      for (const c of f.candidates ?? []) {
        lines.push(`        ${c.recommended ? m.recommended : m.candidate} ${c.replacement || m.removeClass}  (${m.reason[c.reason]}${c.from !== c.to ? m.changesTo(c.from, c.to) : ""})`);
      }
      if (f.exception && !f.exception.valid) lines.push(`        ${m.invalidException(f.exception.reason ? String(f.exception.until) : undefined)}`);
    }
    lines.push("");
  }
  if (report.ruleOverrides) {
    lines.push(m.ruleOverrides);
    for (const o of report.ruleOverrides) lines.push(`  ${o.rule}  ${o.from} → ${o.to}  ${o.reason}`);
    lines.push("");
  }
  if (report.marketing) lines.push(m.marketing(report.marketing.length), "");
  lines.push(m.summary(report.summary));
  return lines.join("\n");
}

export function formatGithub(report: CheckReport): string {
  return [
    ...report.findings
      .filter((f) => !isSuppressed(f) && !f.baseline && !f.grouped)
      .map((f) => `::${f.severity === "error" ? "error" : "warning"} file=${f.file},line=${f.line},col=${f.column},title=pottery ${f.rule}::${f.message}`),
    ...(report.marketing ? [`::notice title=pottery surfaces::${coreMessages().report.marketing(report.marketing.length)}`] : []),
    ...(report.ruleOverrides ?? []).map((o) => `::notice title=pottery ${o.rule} ${o.from} → ${o.to}::${o.reason.replace(/\s+/g, " ")}`),
  ].join("\n");
}

export function formatSarif(report: CheckReport): string {
  const overrides = new Map((report.ruleOverrides ?? []).map((o) => [o.rule, o]));
  const rules = [...new Set([...report.findings.map((f) => f.rule), ...overrides.keys()])];
  return JSON.stringify(
    {
      version: "2.1.0",
      $schema: "https://json.schemastore.org/sarif-2.1.0.json",
      runs: [
        {
          tool: { driver: { name: "pottery", rules: rules.map((id) => ({ id, ...(overrides.has(id) ? { properties: { override: overrides.get(id) } } : {}) })) } },
          ...(report.marketing ? { properties: { marketing: report.marketing } } : {}),
          results: report.findings.filter((f) => !f.grouped).map((f) => ({
            ruleId: f.rule,
            level: f.severity === "error" ? "error" : "warning",
            message: { text: f.message },
            baselineState: f.baseline ? "unchanged" : "new",
            suppressions: isSuppressed(f) ? [{ kind: "inSource", justification: f.exception?.reason }] : undefined,
            locations: [{ physicalLocation: { artifactLocation: { uri: f.file }, region: { startLine: f.line, startColumn: f.column } } }],
          })),
        },
      ],
    },
    null,
    2,
  );
}

export function formatReport(report: CheckReport, format: ReportFormat): string {
  switch (format) {
    case "json":
      return JSON.stringify(report, null, 2);
    case "sarif":
      return formatSarif(report);
    case "github":
      return formatGithub(report);
    default:
      return formatText(report);
  }
}

export { status as findingStatus };
