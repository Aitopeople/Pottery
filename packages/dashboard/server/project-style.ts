import type { Finding } from "@ptry/core";

/** Only complete single literals. Shorthands containing several values, relative
 * URLs, functions and custom declarations need an individual review. */
export function projectStyle(f: Pick<Finding, "file" | "property" | "text" | "rule">) {
  if (!f.file.endsWith(".css") || f.rule !== "hardcoded" || !f.property || !/^[a-z][a-z-]*$/.test(f.property)) return;
  const prefix = f.property + ": ";
  if (!f.text.startsWith(prefix)) return;
  const value = f.text.slice(prefix.length);
  if (/^(?:-?(?:\d*\.)?\d+(?:px|r?em|%|vw|vh|s|ms|ch|deg)|#(?:[a-f\d]{3,4}|[a-f\d]{6}|[a-f\d]{8})|white|black|transparent)$/i.test(value))
    return value;
}

/** Drift canonicalizes CSS declaration whitespace. Resolve the exact source
 * range at the recorded column, never a neighboring literal. */
export function literalRange(line: string, f: Finding) {
  const at = f.column - 1;
  if (at < 0) return;
  const value = projectStyle(f);
  if (value) {
    const prefix = line.slice(at).match(/^([a-z-]+)\s*:\s*/);
    if (!prefix || prefix[1] !== f.property) return;
    const start = at + prefix[0].length;
    const end = start + value.length;
    if (line.slice(start, end) !== value || !/^\s*(?:!important\s*)?(?:;|}|$)/i.test(line.slice(end))) return;
    return { start, end, value };
  }
}
