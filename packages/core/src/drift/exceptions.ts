import type { Finding, RuleId } from "./types.js";

export interface IgnoreComment {
  line: number;
  rule?: RuleId;
  until?: string;
  reason: string;
  used: boolean;
  /** Bound a CSS comment to its embedded sheet, even when sibling elements share a line. */
  sheet?: { first: number; start: number; last: number; end: number };
}

const IGNORE = /pottery-ignore\s+drift(?:\s+([a-z-]+))?(?:\s+until=(\d{4}-\d{2}-\d{2}))?\s*(?::\s*((?:(?!\*\/).)*?))?\s*(?:\*\/|$)/;

/** `pottery-ignore drift[ rule][ until=YYYY-MM-DD]: reason` */
export function parseIgnore(text: string, line: number): IgnoreComment | undefined {
  const m = IGNORE.exec(text);
  if (!m) return undefined;
  return { line, rule: m[1] as RuleId | undefined, until: m[2], reason: (m[3] ?? "").trim(), used: false };
}

/**
 * Attach exceptions. A comment covers findings on its own line and the line below.
 * A comment without a reason, or past its `until` date, is invalid: the finding stays.
 */
export function applyIgnores(findings: Finding[], ignores: IgnoreComment[], today = new Date().toISOString().slice(0, 10)): void {
  for (const f of findings) {
    const ignore = ignores.find(i => {
      if (i.line !== f.line && i.line !== f.line - 1 || i.rule && i.rule !== f.rule) return false;
      const sheet = i.sheet;
      return !sheet || ((f.line > sheet.first || f.line === sheet.first && f.column >= sheet.start) &&
        (f.line < sheet.last || f.line === sheet.last && f.column < sheet.end));
    });
    if (!ignore) continue;
    ignore.used = true;
    const expired = ignore.until !== undefined && ignore.until < today;
    f.exception = { reason: ignore.reason, valid: ignore.reason.length > 0 && !expired, until: ignore.until };
  }
}

export function isSuppressed(f: Finding): boolean {
  return f.exception?.valid === true;
}
