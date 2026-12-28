import { sha256, styleContext, type Finding } from "@ptry/core";

type Decision = { scope: string; choice: string };
type Review = { version: 2; legacy: string[]; kept: Decision[] };
const digest = (value: unknown) => sha256(JSON.stringify(value));
const valid = (id: unknown) => typeof id === "string" && /^[a-f0-9]{64}$/.test(id);

export function parseReview(before: string | undefined): Review | undefined {
  try {
    const data = JSON.parse(before ?? "[]");
    if (Array.isArray(data) && data.every(valid)) return { version: 2, legacy: data, kept: [] };
    if (data?.version === 2 && Array.isArray(data.legacy) && data.legacy.every(valid) &&
      Array.isArray(data.kept) && data.kept.every((d: Decision) => valid(d?.scope) && valid(d?.choice))) return data;
  } catch { /* Reject unreadable decisions without overwriting them. */ }
}

export function reviewStyles(findings: Finding[], saved: Review, source: (file: string) => string | undefined) {
  const files = new Map<string, { hash: string; context: ReturnType<typeof styleContext> }>();
  const sites = new Map<string, Decision>();
  const scopes = new Map<string, number>();
  const revisions = new Map<Finding, string>();
  for (const f of findings) {
    if (!f.designReview || f.severity !== "warn" || f.baseline || f.grouped || f.exception || !f.text) continue;
    let file = files.get(f.file);
    if (!file) {
      const code = source(f.file);
      if (code === undefined) continue;
      file = { hash: sha256(code), context: styleContext(f.file, code) };
      files.set(f.file, file);
    }
    // Preserve v1 IDs as write guards. Overlapping literal and class advice share one decision.
    const revision = digest([f.file, file.hash, f.line, f.column, f.text]);
    revisions.set(f, revision);
    if (sites.has(revision) && f.rule === "layout-only-classname") continue;
    const { owner, unique } = file.context(f);
    const scope = digest([f.file, owner, f.rule, f.element, f.property ?? f.category]);
    sites.set(revision, { scope, choice: unique ? digest([scope, f.text]) : revision });
  }
  for (const { scope } of sites.values()) scopes.set(scope, (scopes.get(scope) ?? 0) + 1);
  // An indistinguishable sibling must never inherit a keep. Require an exact snapshot for such sites.
  for (const [revision, d] of sites) if (scopes.get(d.scope)! > 1) d.choice = revision;
  const known = new Set(saved.kept.map(d => d.scope));
  const kept = new Set([...saved.legacy, ...saved.kept.map(d => d.choice)]);
  const rows = findings.map(f => {
    const styleRevision = revisions.get(f);
    if (!styleRevision) return f;
    const { scope, choice } = sites.get(styleRevision)!;
    const styleKept = kept.has(choice) || kept.has(styleRevision);
    return { ...f, styleRevision, styleKept, styleRevisit: !styleKept && known.has(scope) };
  });
  function update(ids: string[], keep: boolean) {
    const legacy = new Set(saved.legacy);
    const next = new Map(saved.kept.map(d => [d.choice, d]));
    for (const id of ids) {
      const decision = sites.get(id)!;
      legacy.delete(id);
      if (keep) next.set(decision.choice, decision);
      else next.delete(decision.choice);
    }
    return JSON.stringify({ version: 2, legacy: [...legacy], kept: [...next.values()] }, null, 2) + "\n";
  }
  return { rows, sites, update };
}
