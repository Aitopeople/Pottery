import { isSuppressed } from "./exceptions.js";
import type { CheckReport, Finding } from "./types.js";

export type ReportFormat = "text" | "json" | "sarif" | "github";

const status = (f: Finding) => (isSuppressed(f) ? "예외" : f.baseline ? "기존" : f.severity);

export function formatText(report: CheckReport): string {
  const lines: string[] = [];
  const byFile = new Map<string, Finding[]>();
  for (const f of report.findings) {
    if (isSuppressed(f) || f.baseline) continue;
    byFile.set(f.file, [...(byFile.get(f.file) ?? []), f]);
  }
  for (const [file, findings] of byFile) {
    lines.push(file);
    for (const f of findings) {
      lines.push(`  ${f.line}:${f.column}  ${f.severity.padEnd(5)}  ${f.rule.padEnd(20)} ${f.message}`);
      for (const c of f.candidates ?? []) {
        lines.push(`        ${c.recommended ? "추천" : "후보"} ${c.replacement}  (${c.reason}${c.from !== c.to ? `, 적용하면 ${c.from} → ${c.to}` : ""})`);
      }
      if (f.exception && !f.exception.valid) lines.push(`        예외 주석이 무효다: ${f.exception.reason ? `만료됨(${f.exception.until})` : "사유가 없다"}`);
    }
    lines.push("");
  }
  const s = report.summary;
  lines.push(
    `${s.files}개 파일 검사 · error ${s.errors} · warn ${s.warnings} · 기존(기준선) ${s.baseline} · 예외 ${s.exceptions} · 검토 후보 ${s.review}`,
  );
  return lines.join("\n");
}

export function formatGithub(report: CheckReport): string {
  return report.findings
    .filter((f) => !isSuppressed(f) && !f.baseline)
    .map((f) => `::${f.severity === "error" ? "error" : "warning"} file=${f.file},line=${f.line},col=${f.column},title=pottery ${f.rule}::${f.message}`)
    .join("\n");
}

export function formatSarif(report: CheckReport): string {
  const rules = [...new Set(report.findings.map((f) => f.rule))];
  return JSON.stringify(
    {
      version: "2.1.0",
      $schema: "https://json.schemastore.org/sarif-2.1.0.json",
      runs: [
        {
          tool: { driver: { name: "pottery", rules: rules.map((id) => ({ id })) } },
          results: report.findings.map((f) => ({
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
