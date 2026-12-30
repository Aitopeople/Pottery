import { existsSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";

/** Agent-facing component specs have one source. Recipes and effects retain localized guides. */
export function registryGuide(systemDir: string, name: string, kind: "effect" | "recipe" | "component", lang: "en" | "ko") {
  const dir = join(systemDir, kind + "s", name);
  const stem = kind === "component" ? "spec" : kind;
  const translated = join(dir, stem + ".ko.md");
  const locale = kind !== "component" && lang === "ko" && existsSync(translated) ? "ko" : "en";
  const path = locale === "ko" ? translated : join(dir, stem + ".md");
  return { locale, source: existsSync(path) ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : undefined } as const;
}

export const capabilityModes = ["built-in", "composable", "extensible", "caller-owned"] as const;
export interface Capability {
  id: string;
  exports: string[];
  mode: typeof capabilityModes[number];
  summary: string;
  /** Optional bilingual lookup phrases. Never a required layout or a usage restriction. */
  search?: string[];
  props?: string[];
  caller?: string;
  uses?: string[];
}
/** Trusted executors are selected in code. A check describes an expectation, never a result. */
export interface VerificationCheck {
  /** Existing browser conditions used by this individual assertion. */
  conditions?: string[];
  id: string;
  method: "unit" | "interaction" | "browser" | "agent" | "human";
  validator: "named-test" | "case-probe" | "contextual-review";
  expected: string;
  targets: string[];
  when?: string;
  file?: string;
  test?: string;
}
export interface VerificationCase {
  id: string;
  capabilities: string[];
  given: string;
  action: string;
  expected: string;
  evidence: { kind: "unit"; file: string; test: string }
    | { kind: "manual" | "checks" | "browser" | "keyboard"; targets: string[] };
  checks?: VerificationCheck[];
}
export interface ComponentContract {
  version: 1 | 2;
  capabilities: Capability[];
  verificationCases: VerificationCase[];
  examples: { id: string; capabilities: string[]; summary: string; target: string }[];
}

/** Read only a known revision. Absence means unclassified, not an empty feature set. */
export function readContract(value?: ComponentContract) {
  return value?.version === 1 || value?.version === 2 ? value : undefined;
}
export function discoveryTargets(contract?: ComponentContract) {
  return readContract(contract)?.capabilities.map(({ id, exports, search }) => ({ id, exports, ...(search && { search }) }));
}

export function capabilityTerms(contract?: ComponentContract) {
  return readContract(contract)?.capabilities.map(c => c.summary).join(" ");
}

export function unitSourceExists(dir: string, file: string, test: string) {
  if (!/^[\w.-]+\.test\.[jt]sx?$/.test(file)) return false;
  const source = join(dir, file);
  if (!existsSync(source)) return false;
  const names = readFileSync(source, "utf8").matchAll(/^\s*(?:it|test)\(\s*(["'])([^\n]+?)\1,/gm);
  return Array.from(names).some(match => match[2] === test);
}

type File = { type: string; path: string; target: string; content: string };
/** Source-relative IDs stay portable. Bind only to files belonging to this registry item. */
export function validateContract(name: string, dir: string, symbols: string[], files: File[], contract?: ComponentContract) {
  if (contract === undefined) return;
  function requireValue(ok: unknown, message: string): asserts ok {
    if (!ok) throw Error(name + " meta.contract: " + message);
  }
  const text = (value: unknown) => typeof value === "string" && value.trim().length > 0;
  const ids = new Set<string>();
  function unique(id: string) {
    requireValue(text(id) && id.startsWith(name + ".") && /^[a-z0-9-]+\.[a-z0-9.-]+$/.test(id) && !ids.has(id), "invalid or duplicate id " + id);
    ids.add(id);
  }
  requireValue(readContract(contract), "unsupported version");
  const { capabilities, verificationCases, examples } = contract;
  requireValue(Array.isArray(capabilities) && capabilities.length && Array.isArray(verificationCases) && Array.isArray(examples), "missing lists");
  const owners = new Set<string>();
  const refs = new Map<string, string[]>();
  for (const c of capabilities) {
    unique(c.id);
    requireValue(capabilityModes.includes(c.mode) && text(c.summary) && Array.isArray(c.exports) && c.exports.length, "invalid capability " + c.id);
    requireValue(c.search === undefined || (Array.isArray(c.search) && c.search.every(text)), "invalid search phrases " + c.id);
    for (const symbol of c.exports) {
      requireValue(symbols.includes(symbol), "unknown export " + symbol);
      owners.add(symbol);
    }
    requireValue(!c.props || (Array.isArray(c.props) && c.props.every(p => text(p) && c.exports.includes(p.split(".")[0]) && p.split(".").length === 2)), "invalid prop owner " + c.id);
    requireValue(c.uses === undefined || Array.isArray(c.uses), "invalid references " + c.id);
    refs.set(c.id, c.uses ?? []);
  }
  for (const symbol of symbols) requireValue(owners.has(symbol), "unmapped export " + symbol);
  const visited = new Set<string>(), active = new Set<string>();
  function visit(id: string) {
    if (visited.has(id)) return;
    requireValue(refs.has(id) && !active.has(id), "missing or cyclic capability " + id);
    active.add(id);
    for (const other of refs.get(id)!) visit(other);
    active.delete(id);
    visited.add(id);
  }
  for (const id of refs.keys()) visit(id);
  const targets = new Map<string, string>();
  for (const file of files.filter(f => f.type === "registry:example")) {
    const names = [...file.content.matchAll(/^export\s+const\s+([A-Z]\w*)/gm)];
    names.forEach((m, i) => targets.set(posix.basename(file.path) + "::" + m[1], file.content.slice(m.index, names[i + 1]?.index)));
  }
  const classified = new Set<string>(), covered = new Set<string>();
  function target(id: string, keyboard = false) {
    requireValue(targets.has(id), "unknown preview " + id);
    if (keyboard) requireValue(/\bkeyboardFlow\b/.test(targets.get(id)!), "missing keyboardFlow " + id);
    classified.add(id);
  }
  for (const row of [...verificationCases, ...examples]) {
    unique(row.id);
    requireValue(Array.isArray(row.capabilities) && row.capabilities.length, "missing capability " + row.id);
    for (const id of row.capabilities) requireValue(refs.has(id), "unknown capability " + id);
  }
  for (const row of verificationCases) {
    requireValue([row.given, row.action, row.expected].every(text), "missing expectation " + row.id);
    const e = row.evidence;
    requireValue(e && typeof e === "object", "missing evidence " + row.id);
    if (e.kind === "unit") {
      requireValue(/^[\w.-]+\.test\.[jt]sx?$/.test(e.file) && text(e.test), "invalid unit reference " + row.id);
      requireValue(unitSourceExists(dir, e.file, e.test), "missing test " + row.id);
    } else {
      const aggregate = contract.version === 1 ? "manual" : "checks";
      requireValue([aggregate, "browser", "keyboard"].includes(e.kind) && Array.isArray(e.targets) &&
        (e.kind === aggregate || e.targets.length), "invalid evidence " + row.id);
      for (const id of e.targets) target(id, e.kind === "keyboard");
    }
    if (e.kind === "checks" || row.checks !== undefined) {
      requireValue(e.kind === "checks" && Array.isArray(row.checks) && row.checks.length, "invalid checks " + row.id);
      for (const check of row.checks) {
        requireValue(check && text(check.id) && check.id.startsWith(row.id + ".") && text(check.expected), "invalid check " + row.id);
        unique(check.id);
        requireValue(Array.isArray(check.targets) && new Set(check.targets).size === check.targets.length &&
          check.targets.every(id => e.targets.includes(id)), "invalid check targets " + check.id);
        requireValue(check.when === undefined || text(check.when), "invalid condition " + check.id);
        if (check.conditions !== undefined) {
          requireValue(check.validator === "case-probe" && Array.isArray(check.conditions) &&
            check.conditions.length && new Set(check.conditions).size === check.conditions.length &&
            check.conditions.every(label => ["baseline", "viewport:360 input:touch", "motion:reduce", "colorScheme:dark",
              "browserZoom:2", "viewport:320", "input:keyboard", "contrast:high", "lang:ko", "lang:pseudo"].includes(label)),
            "invalid browser conditions " + check.id);
        }
        if (check.method === "unit") {
          requireValue(check.validator === "named-test" && !check.targets.length && check.file && text(check.test) &&
            unitSourceExists(dir, check.file, check.test!), "invalid named test " + check.id);
        } else {
          requireValue(check.file === undefined && check.test === undefined, "unexpected test " + check.id);
          if (check.method === "browser" || check.method === "interaction") {
            requireValue(check.validator === "case-probe" && check.targets.length, "invalid case probe " + check.id);
          } else {
            requireValue((check.method === "agent" || check.method === "human") && check.validator === "contextual-review" &&
              text(check.when), "invalid conditional review " + check.id);
          }
        }
      }
    }
    for (const id of row.capabilities) covered.add(id);
  }
  for (const row of examples) {
    requireValue(text(row.summary), "missing example description " + row.id);
    target(row.target);
  }
  for (const c of capabilities) requireValue(covered.has(c.id), "no verification case " + c.id);
  for (const id of targets.keys()) requireValue(classified.has(id), "unclassified preview " + id);
}
