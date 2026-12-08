import { existsSync, globSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { loadConfig, type ResolvedConfig } from "../config.js";
import { installedFiles, readLock } from "../registry/lock.js";
import { generateTokens } from "../tokens/generate.js";
import { readTokenSource, TOKEN_FILES } from "../tokens/source.js";
import type { DefinitionGroup, Overrides, Seeds, TokenSet } from "../tokens/types.js";
import { findFiles, gitShowHead, parseJson, toPosix, writeFileAtomic } from "../util.js";
import { checkCss, collectDeclaredVars, type CheckContext } from "./css.js";
import { applyIgnores, isSuppressed } from "./exceptions.js";
import { loadDriftRules, type DriftRules } from "./rules.js";
import { parseSpecRules, type SpecRules } from "./suggest.js";
import { buildThemeIndex, type ThemeIndex } from "./theme.js";
import { checkTsx } from "./tsx.js";
import type { CheckReport, FileReport, Finding } from "./types.js";

/** Token set as it is at git HEAD, so a token whose value was just changed can still be matched. */
export function headTokenSet(systemDir: string): TokenSet | undefined {
  // HEAD values are a hint for matching; a token file that is broken at HEAD must not fail the check.
  try {
    const read = <T>(rel: string) => {
      const text = gitShowHead(join(systemDir, rel));
      return text === undefined ? undefined : parseJson<T>(text, `HEAD:${rel}`);
    };
    const seeds = read<Seeds>(TOKEN_FILES.seeds);
    const definitions = read<DefinitionGroup>(TOKEN_FILES.definitions);
    if (!seeds || !definitions) return undefined;
    return generateTokens({ seeds, definitions, overrides: read<Overrides>(TOKEN_FILES.overrides) ?? {} });
  } catch {
    return undefined;
  }
}

export function loadSpecRules(systemDir: string): SpecRules {
  const spec: SpecRules = new Map();
  for (const rel of globSync("components/*/spec.md", { cwd: systemDir })) {
    const rules = parseSpecRules(readFileSync(join(systemDir, rel), "utf8"));
    for (const [element, props] of Object.entries(rules)) spec.set(element, new Map(Object.entries(props)));
  }
  return spec;
}

export interface CheckOptions {
  root: string;
  config?: ResolvedConfig;
  /** Only check these project-relative files. */
  files?: string[];
}

export interface CheckEnvironment {
  config: ResolvedConfig;
  theme: ThemeIndex;
  tokens: TokenSet;
  rules: DriftRules;
  spec: SpecRules;
}

export async function loadCheckEnvironment(root: string, config?: ResolvedConfig): Promise<CheckEnvironment> {
  const cfg = config ?? (await loadConfig(root));
  const tokens = generateTokens(readTokenSource(cfg.systemDir));
  return {
    config: cfg,
    tokens,
    theme: buildThemeIndex(tokens, headTokenSet(cfg.systemDir)),
    rules: await loadDriftRules(cfg.systemDir),
    spec: loadSpecRules(cfg.systemDir),
  };
}

function componentFromImport(source: string, config: ResolvedConfig): string | undefined {
  const dir = toPosix(config.components.dir).replace(/^\.\//, "");
  const prefixes = [config.components.alias, dir, dir.replace(/^src\//, "@/")];
  for (const prefix of prefixes) {
    const idx = source.indexOf(prefix);
    if (idx >= 0) return source.slice(idx + prefix.length).replace(/^\//, "").split("/")[0] || undefined;
  }
  return undefined;
}

export async function runCheck(options: CheckOptions): Promise<CheckReport> {
  const env = await loadCheckEnvironment(options.root, options.config);
  return runCheckWith(env, options.files);
}

export function runCheckWith(env: CheckEnvironment, only?: string[]): CheckReport {
  const { config, theme, rules, spec } = env;
  const root = config.root;
  const files = only ?? findFiles(root, config.drift.include, config.drift.exclude);
  const lock = readLock(root);
  const installed = installedFiles(lock);

  const localVars = new Set<string>();
  for (const file of findFiles(root, ["**/*.css"], config.drift.exclude)) {
    collectDeclaredVars(readFileSync(join(root, file), "utf8"), localVars);
  }

  const reports: FileReport[] = [];
  const allTokens = new Set<string>();
  for (const file of files) {
    const code = readFileSync(join(root, file), "utf8");
    const ctx: CheckContext = { file, theme, rules, spec, localVars };
    const report: FileReport = { file, findings: [], review: [], components: [], tokens: [] };
    if (file.endsWith(".css")) {
      const out = checkCss(code, ctx);
      applyIgnores(out.findings, out.ignores);
      report.findings = out.findings;
      report.tokens = [...out.tokens];
    } else if (/\.(tsx|jsx|ts|js)$/.test(file)) {
      const out = checkTsx(code, ctx);
      applyIgnores(out.findings, out.ignores);
      // Installed components are copied on purpose and edited by the team; raw elements inside them are the implementation.
      report.findings = installed.has(file) ? out.findings.filter((f) => f.rule !== "raw-html") : out.findings;
      // Dynamic class lookups inside installed components are the design system's own code, reviewed upstream.
      report.review = installed.has(file) ? [] : out.review;
      report.tokens = [...out.tokens];
      report.components = [...new Set(out.imports.map((i) => componentFromImport(i.source, config)).filter((c): c is string => !!c))];
    }
    for (const t of report.tokens) allTokens.add(t);
    reports.push(report);
  }

  const findings = reports.flatMap((r) => r.findings).filter((f) => f.severity !== "off");
  applyBaseline(root, rules, findings);

  const unusedTokens = env.tokens.semantic
    .filter((t) => ["color", "spacing", "radius", "text", "shadow"].includes(t.namespace) && !allTokens.has(t.path))
    .map((t) => t.path);

  const active = findings.filter((f) => !isSuppressed(f) && !f.baseline);
  return {
    root,
    files: reports,
    findings,
    review: reports.flatMap((r) => r.review),
    unusedTokens,
    summary: {
      files: reports.length,
      errors: active.filter((f) => f.severity === "error").length,
      warnings: active.filter((f) => f.severity === "warn").length,
      baseline: findings.filter((f) => f.baseline).length,
      exceptions: findings.filter(isSuppressed).length,
      review: reports.reduce((n, r) => n + r.review.length, 0),
    },
  };
}

// --- Baseline --------------------------------------------------------------------------------

type BaselineCounts = Map<string, number>;
const key = (file: string, rule: string) => `${file}\t${rule}`;

export function readBaseline(file: string): BaselineCounts {
  const counts: BaselineCounts = new Map();
  if (!existsSync(file)) return counts;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    const [path, rule, count] = line.split("\t");
    counts.set(key(path, rule), Number(count));
  }
  return counts;
}

/** Mark up to the recorded count of findings per file × rule as existing ("기존"). */
function applyBaseline(root: string, rules: DriftRules, findings: Finding[]): void {
  const counts = readBaseline(join(root, rules.baseline));
  if (counts.size === 0) return;
  const used = new Map<string, number>();
  for (const f of findings) {
    if (isSuppressed(f)) continue;
    const k = key(f.file, f.rule);
    const n = used.get(k) ?? 0;
    if (n < (counts.get(k) ?? 0)) {
      f.baseline = true;
      used.set(k, n + 1);
    }
  }
}

/**
 * Record current findings as the baseline. With `onlyShrink`, counts never grow: a count drops
 * when fixes land, and raising it needs an explicit rerun without the flag (reviewed in a PR).
 */
export function writeBaseline(root: string, rules: DriftRules, findings: Finding[], onlyShrink = false): string {
  const file = join(root, rules.baseline);
  const previous = readBaseline(file);
  const counts: BaselineCounts = new Map();
  for (const f of findings) {
    if (isSuppressed(f) || f.severity === "off") continue;
    const k = key(f.file, f.rule);
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  if (onlyShrink) for (const [k, n] of counts) counts.set(k, Math.min(n, previous.get(k) ?? 0));
  const lines = ["# pottery drift baseline: file\trule\tcount", ...[...counts].filter(([, n]) => n > 0).sort().map(([k, n]) => `${k}\t${n}`)];
  mkdirSync(dirname(file), { recursive: true });
  writeFileAtomic(file, lines.join("\n") + "\n");
  return file;
}
