import { generatedCss } from "../tokens/build.js";
import { existsSync, globSync, mkdirSync, readFileSync } from "node:fs";
import { loadCopyRules, type CopyRules } from "../copy/copy.js";
import { dirname, join } from "node:path";
import { loadConfig, type ResolvedConfig } from "../config.js";
import { installedFiles, readLock, type Lockfile } from "../registry/lock.js";
import { readCopyProvenance, readProvenance } from "../registry/provenance.js";
import { coreMessages, getLocale } from "../i18n/index.js";
import { generateTokens } from "../tokens/generate.js";
import { TOKEN_FILES } from "../tokens/source.js";
import { PAGE_THEMES_CSS } from "../tokens/page-themes.js";
import { PROJECT_THEME, readProjectTokens } from "../tokens/project.js";
import type { DefinitionGroup, Overrides, Seeds, TokenSet } from "../tokens/types.js";
import { fileStamp, gitHeadId, StampCache } from "../cache.js";
import { findFiles, gitShowHead, parseJson, toPosix, writeFileAtomic } from "../util.js";
import { checkCss, collectDeclaredVars, type CheckContext } from "./css.js";
import { applyIgnores, isSuppressed, type IgnoreComment } from "./exceptions.js";
import { immersiveScope, loadImmersiveIndex, MOTION_CONFIG, type ImmersiveIndex } from "./immersive.js";
import { applyRuleOverrides, hasExplicitLevel, loadDriftRules, marketingRules, type DriftRules } from "./rules.js";
import { parseSpecRules, type SpecRules } from "./suggest.js";
import { declaredSurface } from "./surface.js";
import { buildThemeIndex, type ThemeIndex } from "./theme.js";
import { productTheme, type SheetStep } from "./product-theme.js";
import { classSources, type ClassInputs } from "./class-source.js";
import { checkTsx } from "./tsx.js";
import type { CheckReport, FileReport, Finding, ReviewCandidate } from "./types.js";
import { loadUsageIndex, type UsageIndex } from "./usage.js";

const designRules = new Set<Finding["rule"]>([
  "hardcoded", "arbitrary-value", "layout-only-classname", "no-theme-overrides", "raw-html", "primitive-usage", "raw-webgl", "effect-page-budget",
  "fixed-token-override", "no-reach-in-selectors", "scene-in-app", "effect-color-literal",
]);

/** CLI view. Keep the full report intact for the dashboard, baselines and explicit audits. */
export function actionableReport(report: CheckReport): CheckReport {
  const findings = report.findings.filter(f => !f.designReview);
  return {
    ...report, findings,
    files: report.files.map(file => ({ ...file, findings: file.findings.filter(f => !f.designReview) })),
    summary: { ...report.summary, warnings: report.summary.warnings - (report.findings.length - findings.length) },
  };
}

const headSets = new Map<string, { head: string; set: TokenSet | undefined }>();

/** Token set as it is at git HEAD, so a token whose value was just changed can still be matched. */
export function headTokenSet(systemDir: string): TokenSet | undefined {
  // Fixed until HEAD moves: cache it, or every dashboard request pays three `git show`s and a generate.
  const head = gitHeadId(systemDir);
  const hit = head ? headSets.get(systemDir) : undefined;
  if (hit && hit.head === head) return hit.set;
  const set = readHeadTokenSet(systemDir);
  if (head) headSets.set(systemDir, { head, set });
  return set;
}

function readHeadTokenSet(systemDir: string): TokenSet | undefined {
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
  usage: UsageIndex;
  copy: CopyRules;
  immersive: ImmersiveIndex;
}

export async function loadCheckEnvironment(root: string, config?: ResolvedConfig): Promise<CheckEnvironment> {
  const cfg = config ?? (await loadConfig(root));
  const tokens = generateTokens(readProjectTokens(cfg.systemDir, cfg));
  return {
    config: cfg,
    tokens,
    theme: buildThemeIndex(tokens, headTokenSet(cfg.systemDir)),
    rules: applyRuleOverrides(await loadDriftRules(cfg.systemDir), cfg.drift.rules),
    spec: loadSpecRules(cfg.systemDir),
    usage: loadUsageIndex(cfg.systemDir),
    copy: loadCopyRules(cfg.systemDir, cfg.raw.copy),
    immersive: loadImmersiveIndex(cfg.systemDir),
  };
}

/** The item a path under the components folder belongs to: `button`, or `grain` for `effects/grain` and `recipes/<name>`. */
export function itemOfPath(path: string): string | undefined {
  const [first, second] = path.split("/");
  if ((first === "effects" || first === "recipes") && second) return second.replace(/\.[cm]?[jt]sx?$/, "");
  return first || undefined;
}

function componentFromImport(source: string, config: ResolvedConfig): string | undefined {
  const dir = toPosix(config.components.dir).replace(/^\.\//, "");
  const prefixes = [config.components.alias, dir, dir.replace(/^src\//, "@/")];
  for (const prefix of prefixes) {
    const idx = source.indexOf(prefix);
    if (idx >= 0) return itemOfPath(source.slice(idx + prefix.length).replace(/^\//, ""));
  }
  return undefined;
}

const SOURCE_FILE = /\.[cm]?[jt]sx?$/;

/** Product modules and independent copies may live next to installed components. */
function productModules(config: ResolvedConfig, installed: Set<string>, session?: CheckSession) {
  const dir = toPosix(config.components.dir).replace(/^\.\//, "");
  const managed = new Set(installed);
  const items = new Set<string>();
  const shared = new Set<string>();
  for (const file of findFiles(config.root, [`${dir}/**/*.{ts,tsx,js,jsx}`], [])) {
    const abs = join(config.root, file);
    const system = () => {
      const code = readFileSync(abs, "utf8");
      return !readCopyProvenance(code) && (config.root === config.systemDir || !!readProvenance(code));
    };
    if (installed.has(file) || (session ? session.managed.get(abs, system) : system())) managed.add(file);
    const item = itemOfPath(file.slice(dir.length + 1));
    if (item) (managed.has(file) ? shared : items).add(item.replace(SOURCE_FILE, ""));
  }
  for (const item of shared) items.delete(item);
  return { managed, items };
}

export async function runCheck(options: CheckOptions): Promise<CheckReport> {
  const env = await loadCheckEnvironment(options.root, options.config);
  return runCheckWith(env, options.files);
}

/** One file's analysis before exceptions, installed-file filtering and the baseline are applied. */
interface FileAnalysis {
  classInputs?: ClassInputs;
  /** Matches surfaces.marketing. */
  marketing?: boolean;
  kind: "css" | "tsx";
  findings: Finding[];
  review: ReviewCandidate[];
  ignores: IgnoreComment[];
  tokens: string[];
  imports: { source: string; names: string[]; line: number; column: number }[];
}

/**
 * Keeps check work between calls in a long-lived process (the dashboard). The environment is rebuilt
 * only when token sources, drift rules, specs or git HEAD change; each file is re-analysed only when
 * it, the environment or the project's declared CSS variables change. A warm check with nothing changed
 * then costs a glob and a stat per file instead of reading and parsing every file again. Findings hold
 * their messages, so each language keeps its own results.
 */
export class CheckSession {
  private env?: { config: ResolvedConfig; key: string; value: CheckEnvironment };
  private envVersion = 0;
  private readonly results = new Map<string, { stamp: string; env: number; vars: string; analysis: FileAnalysis | undefined }>();
  /** @internal */ readonly cssVars = new StampCache<string[]>();
  /** @internal */ readonly themeSteps = new StampCache<SheetStep[]>();
  /** @internal */ readonly motionConfig = new StampCache<boolean>();
  /** @internal */ readonly managed = new StampCache<boolean>();

  async environment(config: ResolvedConfig): Promise<CheckEnvironment> {
    const key = environmentKey(config.systemDir) + "|" + fileStamp(join(config.root, PROJECT_THEME));
    if (this.env && this.env.config === config && this.env.key === key) return this.env.value;
    const value = await loadCheckEnvironment(config.root, config);
    this.env = { config, key, value };
    this.envVersion++;
    return value;
  }

  /** @internal */
  analysis(abs: string, vars: string, compute: () => FileAnalysis | undefined): FileAnalysis | undefined {
    const stamp = fileStamp(abs);
    const id = `${getLocale()}:${abs}`;
    const hit = this.results.get(id);
    if (hit && hit.stamp === stamp && hit.env === this.envVersion && hit.vars === vars) {
      const refs = hit.analysis?.classInputs;
      if (!refs || [...refs].every(([file, before]) => fileStamp(file) === before)) return hit.analysis;
    }
    const analysis = compute();
    this.results.set(id, { stamp, env: this.envVersion, vars, analysis });
    return analysis;
  }

  /** @internal */
  prune(keep: Set<string>): void {
    for (const id of this.results.keys()) if (!keep.has(id.slice(id.indexOf(":") + 1))) this.results.delete(id);
    this.cssVars.prune(keep);
    this.motionConfig.prune(keep);
    this.managed.prune(keep);
  }
}

function environmentKey(systemDir: string): string {
  const parts = [...Object.values(TOKEN_FILES), "drift-rules.ts", "drift-rules.mjs", "drift-rules.js", "copy.json", "registry/index.json"].map((rel) => fileStamp(join(systemDir, rel)));
  for (const rel of globSync("components/*/spec.md", { cwd: systemDir }).sort()) parts.push(`${rel}=${fileStamp(join(systemDir, rel))}`);
  parts.push(gitHeadId(systemDir) ?? "");
  return parts.join("|");
}

/** experimental-usage / deprecated-usage at each import of a component the lockfile records at that maturity. */
function maturityFindings(file: string, imports: FileAnalysis["imports"], config: ResolvedConfig, lock: Lockfile | undefined, rules: DriftRules): Finding[] {
  const out: Finding[] = [];
  for (const imp of imports) {
    const component = componentFromImport(imp.source, config);
    const maturity = component ? lock?.components[component]?.maturity : undefined;
    if (!component || (maturity !== "experimental" && maturity !== "deprecated")) continue;
    const rule = maturity === "experimental" ? "experimental-usage" : "deprecated-usage";
    const m = coreMessages().drift;
    out.push({
      rule,
      severity: rules.severity[rule],
      file,
      line: imp.line,
      column: imp.column,
      message: maturity === "experimental" ? m.experimentalComponent(component) : m.deprecatedComponent(component),
      text: imp.source,
    });
  }
  return out;
}

/**
 * One line for every installed experimental item instead of one per import: a page of official parts said it dozens of
 * times and buried the other warnings. Imports with an exception or in the baseline are already settled and stay out.
 */
function groupExperimental(findings: Finding[], config: ResolvedConfig): void {
  const [first, ...rest] = findings.filter((f) => f.rule === "experimental-usage" && !isSuppressed(f) && !f.baseline);
  if (!rest.length) return;
  const names = [...new Set([first, ...rest].map((f) => componentFromImport(f.text, config) ?? f.text))].sort();
  if (names.length > 1) first.message = coreMessages().drift.experimentalComponents(names);
  for (const f of rest) f.grouped = true;
}

function analyze(code: string, ctx: CheckContext): FileAnalysis | undefined {
  if (ctx.file.endsWith(".css")) {
    const out = checkCss(code, ctx);
    return { kind: "css", findings: out.findings, review: [], ignores: out.ignores, tokens: [...out.tokens], imports: [] };
  }
  if (/\.(tsx|jsx|ts|js)$/.test(ctx.file)) {
    const out = checkTsx(code, ctx);
    return { kind: "tsx", findings: out.findings, review: out.review, ignores: out.ignores, tokens: [...out.tokens], imports: out.imports };
  }
  return undefined;
}

export function runCheckWith(env: CheckEnvironment, only?: string[], session?: CheckSession): CheckReport {
  const { config, theme, rules, spec, usage, copy, immersive } = env;
  const root = config.root;
  const scope = () => findFiles(root, config.drift.include, config.drift.exclude);
  const files = only ?? scope();
  const readClasses = classSources(root, only ? scope : () => files);
  const lock = readLock(root);
  const installed = installedFiles(lock);
  const modules = productModules(config, installed, session);
  const componentOf = (source: string) => {
    const item = componentFromImport(source, config);
    return item !== undefined && modules.items.has(item) ? undefined : item;
  };

  const localVars = new Set<string>();
  const cssFiles = findFiles(root, ["**/*.css"], config.drift.exclude).map((f) => join(root, f));
  const sheet = productTheme(config, new Set(cssFiles), rules.themeReset === false, session?.themeSteps);
  const pageThemes = join(root, PAGE_THEMES_CSS);
  for (const abs of cssFiles) {
    const declared = () => {
      const vars = new Set<string>();
      collectDeclaredVars(readFileSync(abs, "utf8"), vars);
      return [...vars];
    };
    for (const v of session ? session.cssVars.get(abs, declared) : declared()) {
      // Keep fallback variables separate so legacy projects can still scope them to marketing routes.
      if (abs !== pageThemes || !sheet.pageNames.has(v)) localVars.add(v);
    }
  }
  // A new or removed project variable can change verdicts in any file, and so can a new or removed copy
  // (what it exports stops or starts being a design-system component), so both are part of each file's key.
  // Installed components see the classes the stylesheets define, but only product code may use the product's own tokens.
  const known: ThemeIndex = { ...theme, defined: sheet.defined, open: sheet.open };
  const product: ThemeIndex = { ...known, productVars: sheet.names, pageVars: sheet.pageNames };
  /** The installed page sheet registers its utilities globally. */
  const onPage = (index: ThemeIndex): ThemeIndex => ({ ...index, productVars: new Set([...(index.productVars ?? []), ...sheet.pageNames]), pageVars: sheet.pageNames });
  const productPage = onPage(product);
  const list = (names: Iterable<string>) => [...names].sort().join(",");
  const varsKey = session ? [list(localVars), list(modules.items), list(sheet.defined), list(sheet.pageNames), sheet.open].join("|") : "";
  const productKey = session ? `${varsKey}|${list(sheet.names)}` : "";

  const legacy = config.drift.observation === "legacy";
  const marketing = legacy ? marketingRules(rules) : rules;
  const checkAppScenes = legacy || hasExplicitLevel(rules, "scene-in-app");
  const reports: FileReport[] = [];
  let canonical: string | undefined;
  const allTokens = new Set<string>();
  for (const file of files) {
    const abs = join(root, file);
    const inSystem = modules.managed.has(file);
    const declared = declaredSurface(file, config);
    const appScreen = declared.app && checkAppScenes;
    const ctx: CheckContext = { file, theme: inSystem ? known : legacy ? product : productPage, observeColors: !legacy && !inSystem, rules, spec, localVars, componentOf, usage, inSystem, copy, immersive, appScreen, effectBudget: config.raw.effectBudget, effectOrigins: config.raw.effectOrigins };
    const compute = () => {
      const inputs: ClassInputs = new Map();
      const code = readFileSync(abs, "utf8");
      // Still collect variables above. Only ignore a byte-equivalent output of
      // this project's token generator, never an edited file or a marker alone.
      if (file.endsWith(".css") && code.includes("/* pottery:generated sha256=") &&
          code.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n") === (canonical ??= generatedCss(env.tokens))) return;
      // The design system's own components are checked by its rules wherever they are installed.
      const own = !inSystem && declared.marketing;
      const out = analyze(code, { ...ctx, ...(own && legacy ? { marketing: true, rules: marketing, theme: productPage } : {}), readClass: readClasses(file, inputs) });
      if (out && own) out.marketing = true;
      if (out && inputs.size) out.classInputs = inputs;
      return out;
    };
    const cached = session ? session.analysis(abs, inSystem ? varsKey : productKey, compute) : compute();
    const report: FileReport = { file, findings: [], review: [], components: [], tokens: [] };
    if (cached) {
      // Exceptions, the installed-file filter and the baseline mark findings in place, and exception
      // expiry depends on today's date: work on a copy so the cached analysis stays as parsed.
      const out = session ? { ...cached, findings: structuredClone(cached.findings), ignores: structuredClone(cached.ignores) } : cached;
      if (out.marketing) report.surface = "marketing";
      applyIgnores(out.findings, out.ignores);
      if (out.kind === "css") {
        report.findings = out.findings;
        report.tokens = [...out.tokens];
      } else {
        // Installed components are copied on purpose and edited by the team; raw elements inside them are the implementation.
        report.findings = installed.has(file) ? out.findings.filter((f) => f.rule !== "raw-html") : out.findings;
        // Dynamic class lookups inside installed components are the design system's own code, reviewed upstream.
        report.review = installed.has(file) ? [] : out.review;
        report.tokens = [...out.tokens];
        report.components = [...new Set(out.imports.map((i) => componentOf(i.source)).filter((c): c is string => !!c))];
        // Product code (not the installed components themselves) importing an immature or retired component.
        if (!installed.has(file)) {
          const maturity = maturityFindings(file, out.imports, config, lock, rules);
          // A `pottery-ignore drift experimental-usage: reason` comment above the import acknowledges it.
          applyIgnores(maturity, out.ignores);
          report.findings.push(...maturity);
        }
      }
    }
    for (const t of report.tokens) allTokens.add(t);
    reports.push(report);
  }
  // motion-config-reduced is about the project: drop it everywhere when any file renders the config.
  if (reports.some((r) => r.findings.some((f) => f.rule === "motion-config-reduced")) && projectRendersMotionConfig(root, config, session)) {
    for (const r of reports) r.findings = r.findings.filter((f) => f.rule !== "motion-config-reduced");
  }
  // A full run knows every file in scope: forget the rest (deleted or excluded files).
  if (session && !only) session.prune(new Set([...files.map((f) => join(root, f)), ...cssFiles]));

  const findings = reports.flatMap((r) => r.findings).filter((f) => f.severity !== "off");
  applyBaseline(root, rules, findings);
  groupExperimental(findings, config);

  const unusedTokens = env.tokens.semantic
    .filter((t) => ["color", "spacing", "radius", "text", "shadow"].includes(t.namespace) && !allTokens.has(t.path))
    .map((t) => t.path);

  const marketingFiles = reports.filter((r) => r.surface === "marketing").map((r) => r.file);
  // Some contextual suggestions originate in individual detectors. Apply the same
  // eligibility as general design advice once baselines and exceptions are known.
  for (const f of findings) {
    if (f.designReview && (f.exception || f.baseline || f.grouped || f.severity !== "warn")) delete f.designReview;
  }
  const active = findings.filter((f) => !isSuppressed(f) && !f.baseline && !f.grouped);
  for (const f of active) {
    if (f.severity === "warn" && !f.exception && designRules.has(f.rule) && !hasExplicitLevel(rules, f.rule)) {
      f.designReview = true;
    }
  }
  return {
    root,
    files: reports,
    findings,
    review: reports.flatMap((r) => r.review),
    unusedTokens,
    ...(rules.overrides.length ? { ruleOverrides: rules.overrides } : {}),
    ...(marketingFiles.length ? { marketing: marketingFiles } : {}),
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

/**
 * Whether any source file renders `<PotteryMotionConfig>` or `<MotionConfig reducedMotion=…>`. Every source
 * file is read, not only the ones being checked, since the provider usually sits in the app's root. The
 * motion base, which defines PotteryMotionConfig, and recipes, which wrap only themselves, do not count.
 */
function projectRendersMotionConfig(root: string, config: ResolvedConfig, session?: CheckSession): boolean {
  const sources = findFiles(root, config.drift.include, config.drift.exclude).filter((f) => /\.(tsx|jsx|ts|js)$/.test(f) && !immersiveScope(f));
  return sources.some((f) => {
    const abs = join(root, f);
    const test = () => MOTION_CONFIG.test(readFileSync(abs, "utf8"));
    return session ? session.motionConfig.get(abs, test) : test();
  });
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
