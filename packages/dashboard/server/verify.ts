import { caseLinks, evidenceStamp } from "./case-links.js";
import { isolatedStoryEdits, sha256, sourceGraph, type VerificationCheck } from "@ptry/core";
import type { CaseResult } from "./case-result.js";
import { runCaseProbes } from "./case-probes.js";
import { expectedLabels } from "./case-schedule.js";
import { saveVerification } from "./verification-view.js";
import { checkZoom, zoomContext, type ZoomLauncher, type ZoomReading } from "./browser-zoom.js";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { createRequire } from "node:module";
import { basename, dirname, join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { affectedSources, componentAliases, CONFIG_FILES, storyConditionHints, findFiles, generateTokens, loadConfig, previewCss, readProjectTokens, toPosix, type ResolvedConfig } from "@ptry/core";
import {
  assembleFilmstrip,
  budgetFindings,
  captureStill,
  captureTransitionRow,
  compileFindings,
  compileTimeFindings,
  compileWarningFindings,
  contextLossFindings,
  describeStill,
  FILMSTRIP_CONDITIONS,
  canvasReadings,
  type CanvasReading,
  type FilmstripRow,
  filmstripStills,
  IMMERSIVE,
  isEffectsError,
  type Measured,
  MEASURE_TIMES,
  measureTiers,
  MOTION_ATTR,
  PROGRESS_TIME,
  NO_GPU,
  offscreenIdleFindings,
  pausedIdleFindings,
  pointerIdleFindings,
  posterTextFindings,
  pointerStills,
  readProbe,
  reducedIdleFindings,
  restlessCanvases,
  softEdgeFindings,
  type StillSample,
  stillFindings,
  summarizeMeasures,
  thirdPartyFindings,
  tierFindings,
  type TierMeasure,
  tileOf,
  WATCH_STATES,
} from "./immersive.js";
import { encodePng } from "./png.js";
import { verificationFingerprint, verificationHistory } from "./verify-history.js";
import { t } from "./messages.js";
import { pageLanguageFindings, READ_TEXTS, type PageTexts } from "./page-language.js";
import { listPages, listStories, PAGE_PREFIX, PREVIEW_PATH, startPreviewServer, type StoryEntry } from "./preview.js";
import { readTransitions, transitionContext, transitionFindings, WATCH_TRANSITIONS } from "./view-transition.js";

/**
 * `pottery verify`: render stories and pages in a real browser under the design system's device matrix
 * and report what code review cannot see: axe violations (contrast included, which jsdom cannot check),
 * runtime errors, a page wider than the viewport. Screenshots are kept for a person or an agent to look at.
 */

export type VerifySet = "pr" | "full";

/** The matrix in `devices.ts`: one baseline, then one axis changed at a time. Values are never multiplied. */
export interface DeviceMatrix {
  baseline: Record<string, string | number>;
  oneAxis: Record<string, string | number>[];
  overlaps?: Record<string, string | number>[];
  locked?: readonly string[];
  sets?: Record<string, { engines: readonly string[]; scope: string }>;
}

export interface Condition {
  /** `baseline`, or the axes that differ from it: `viewport:360 input:touch`. */
  label: string;
  viewport: number;
  /** A short window or split view can expose unreachable controls even at the same width. */
  height?: number;
  input: "mouse" | "touch" | "keyboard";
  density?: "regular" | "compact";
  network?: "normal" | "slow";
  colorScheme: "light" | "dark";
  contrast: "regular" | "high";
  /** CSS root-font override for observations only. */
  textScale: number;
  browserZoom?: 2;
  /**
   * `pseudo`: sample() text accented and padded to the length a translation may reach. `page`: Korean by
   * `<html lang="ko">` alone, as in a product, without the preview's own language.
   */
  lang: "en" | "ko" | "pseudo" | "page";
  /** `attr`: `<html data-motion="reduce">` with the media query left at no-preference. */
  motion: "full" | "reduce" | "attr";
  engine: "chromium" | "webkit" | "firefox";
  /** `none`: no WebGL, WebGL2 or WebGPU context can be created, as on a machine without a usable GPU. */
  gpu: "auto" | "none";
  /** `slow`: the main thread throttled 4× (Chromium). */
  cpu: "normal" | "slow";
  /** Device pixels per CSS pixel. 2 shows what a canvas draws on a high-density screen, where it may be softer than the text around it. */
  deviceScale: number;
  /** Runs only for targets with this tag (`immersive` or `reflow`), as `devices.ts` says with `only`. `page` is every page and the stories beside one. */
  only?: string;
}

export interface VerifyFinding {
  kind:
    | "render"
    | "exception"
    | "console"
    | "axe"
    | "overflow"
    | "layout"
    | "clipped"
    | "flow"
    // Immersive stories (design-system/effects/README.md, Stills and verify):
    | "effect-compile"
    | "effect-frame"
    | "effect-budget"
    | "effect-tier"
    | "effect-compile-time"
    | "effect-idle"
    | "effect-control"
    | "context-loss"
    | "effect-not-blank"
    | "text-over-effect"
    | "text-in-effect"
    | "pointer-responds"
    | "pointer-gated"
    | "no-third-party"
    // A flow that starts a view transition (view-transition.ts):
    | "view-transition"
    // A Korean page whose own code keeps text in English (page-language.ts):
    | "language";
  severity: "error" | "warn";
  message: string;
  /** axe rule id. */
  rule?: string;
  /** Selectors of the elements involved. */
  nodes?: string[];
}

export interface VerifyRun {
  caseResults?: CaseResult[];
  canvases?: CanvasReading[];
  target: string;
  file: string;
  condition: string;
  /** Relative to the project root. */
  screenshot: string;
  /** Retained successful render, never counted as a fresh execution. */
  reused?: true;
  zoom?: ZoomReading[];
  /** Present even when the root-font probe produced no findings. */
  observations?: VerifyFinding[];
  findings: VerifyFinding[];
}

export interface VerifyReport {
  caseId?: string;
  caseLinks?: ReturnType<typeof caseLinks>;
  root: string;
  set: VerifySet;
  quick?: true;
  reuse?: { rendered: number; reused: number };
  /** Layout stress runs regardless of authored tags. */
  stress?: true;
  conditions: string[];
  /** Conditions that run only for targets with a tag: `{ immersive: ["gpu:none", …] }`. */
  onlyFor: Record<string, string[]>;
  /** Axes in the matrix this release cannot run yet; a report must not claim them. */
  notChecked: string[];
  targets: string[];
  /** Present on new reports. Older saved reports had only run and target totals. */
  coverage?: VerifyCoverage;
  runs: VerifyRun[];
  /** `--effect`: the effect whose stories these are. */
  effect?: string;
  /** The filmstrip of each immersive story (README, Stills and verify), relative to the project root, with what its default row measured. */
  filmstrips: { target: string; png: string; json: string; measured: Measured; samples?: { time: number; progress: number; canvases: CanvasReading[] }[] }[];
  /** Folder with the screenshots and report.json, relative to the project root. */
  output: string;
  summary: { observations?: number; targets: number; runs: number; errors: number; warnings: number };
}

export interface VerifyOptions {
  /** Development only. Select one installed browser case and its declared conditions. */
  caseId?: string;
  root: string;
  /** Story ids (`file::Export`), page ids (`page:file::Export`), files or folders. Empty: everything. */
  targets?: string[];
  /**
   * Only the stories of this effect (`effectTargets`), under the filmstrip's conditions unless `conditions`
   * says otherwise: the loop of writing an effect, looking at it and fixing it.
   */
  effect?: string;
  /** Intermediate PR check. Keep locked conditions, authored flows and tagged probes. */
  quick?: boolean;
  /** Stable identity for external inputs (fixtures, installed dependencies and environment). */
  resume?: string;
  /** Share clean development runs across selections with identical external inputs. */
  reuse?: string;
  /** Include changed modules, paired stories and transitive consumers. */
  changed?: boolean;
  base?: string;
  set?: VerifySet;
  /** Expand only layout axes. Keyboard and network still require authored scenarios. */
  stress?: boolean;
  /** Preview server port to start from; it moves to a free one when taken. */
  port?: number;
  /** Only the conditions with these labels (`baseline`, `motion:reduce`, …). A tag's conditions are found from the first one. */
  conditions?: string[];
  onProgress?: (done: number, total: number) => void;
  /** A detached snapshot after each render, in completion order. Filmstrip checks and coverage belong to the final report. */
  onRender?: (snapshot: VerifyRun) => void;
}

/** Why verify could not start; the CLI turns it into a message in the user's language. */
export class VerifySetupError extends Error {
  constructor(
    readonly reason: "playwright" | "browser" | "git" | "no-targets" | "no-effect" | "no-conditions" | "options" | "inputs",
    readonly detail = "",
  ) {
    super(`${reason}${detail ? `: ${detail}` : ""}`);
  }
}

export const OUTPUT_DIR = ".pottery/cache/verify";
/** Where filmstrips go: `<dir>/<story>/filmstrip.png` and `filmstrip.json`, as the effects README says. */
export const FILMSTRIP_DIR = ".pottery/verify";

/** Used when the design system has no devices.ts. Same shape and the same locked conditions. */
export const DEFAULT_MATRIX: DeviceMatrix = {
  baseline: { viewport: 1280, input: "mouse", colorScheme: "light", contrast: "regular", density: "regular", textScale: 1, engine: "chromium", network: "normal" },
  oneAxis: [
    { density: "compact", only: "density-aware" },
    { network: "slow", only: "data-loading" },
    { viewport: 360, input: "touch" }, { viewport: 768, input: "touch" }, { colorScheme: "dark" }, { contrast: "high" }, { textScale: 2 }, { input: "keyboard" },
    { gpu: "none", only: "immersive" }, { cpu: "slow", only: "immersive" }, { motion: "attr", only: "immersive" },
  ],
  overlaps: [{ viewport: 360, input: "touch", textScale: 2 }, { colorScheme: "dark", contrast: "high" }],
  locked: ["contrast:high", "browserZoom:2", "viewport:320", "input:keyboard"],
  sets: { pr: { engines: ["chromium"], scope: "affected" }, full: { engines: ["chromium", "webkit", "firefox"], scope: "all" } },
};

/** The tag of a target that is a screen of the product, given by where its file is (`pageTargets`), not by its author. */
const PAGE_TAG = "page";

/**
 * Axes Pottery adds to the matrix: every target is also seen in Korean, pseudo-translated (text grown to
 * what a translation may reach, so cut-off and overflowing text shows before anyone translates) and
 * with reduced motion.
 */
const POTTERY_AXES: Record<string, string | number>[] = [
  { browserZoom: 2 }, { viewport: 320 },
  { lang: "ko" }, { lang: "pseudo" }, { motion: "reduce" },
  // Probe the interaction between enlarged Korean text and touch layouts only where it matters.
  { viewport: 360, input: "touch", textScale: 2, lang: "ko", only: "reflow" },
  { viewport: 320, height: 640, input: "touch", textScale: 2, lang: "ko", only: "narrow" },
  { viewport: 360, height: 280, input: "touch", textScale: 2, lang: "ko", only: "short" },
  // A canvas sizes itself by the screen's pixels: a blurry one shows only here.
  { deviceScale: 2, only: "immersive" },
  // `lang:ko` sets the preview's own language, which a product does not have. Pages also run as the product serves them.
  { lang: "page", only: PAGE_TAG },
];

/** Axis values this release renders. Anything else in the matrix is reported as not checked. */
const SUPPORTED: Record<string, (value: string | number) => boolean> = {
  height: (v) => typeof v === "number" && Number.isInteger(v) && v > 0,
  viewport: (v) => typeof v === "number" && v > 0,
  input: (v) => v === "mouse" || v === "touch" || v === "keyboard",
  colorScheme: (v) => v === "light" || v === "dark",
  contrast: (v) => v === "regular" || v === "high",
  browserZoom: (v) => v === 2,
  textScale: (v) => typeof v === "number" && v > 0,
  lang: (v) => v === "en" || v === "ko" || v === "pseudo" || v === "page",
  motion: (v) => v === "full" || v === "reduce" || v === "attr",
  engine: (v) => v === "chromium" || v === "webkit" || v === "firefox",
  gpu: (v) => v === "auto" || v === "none",
  cpu: (v) => v === "normal" || v === "slow",
  density: (v) => v === "regular" || v === "compact",
  network: (v) => v === "normal" || v === "slow",
  deviceScale: (v) => v === 1 || v === 2,
};

const axisLabel = (axes: Record<string, string | number>) =>
  Object.entries(axes)
    .filter(([k]) => k !== "only")
    .map(([k, v]) => `${k}:${v}`)
    .join(" ");

/**
 * The runs for a set: the baseline, each one-axis change, Pottery's own axes, and for `full` the
 * overlaps and the baseline in each further engine. An entry limited to a tag (`only`) is planned with
 * it and runs only for targets carrying that tag. Keyboard checks need explicit steps and assertions.
 * Unsupported conditions are returned in `notChecked`.
 */
export function planConditions(matrix: DeviceMatrix, set: VerifySet, stress = false, explicit: readonly string[] = []): { conditions: Condition[]; notChecked: string[] } {
  const base: Record<string, string | number> = { lang: "en", motion: "full", gpu: "auto", cpu: "normal", deviceScale: 1, textScale: 1, ...matrix.baseline };
  const conditions: Condition[] = [];
  const notChecked: string[] = [];
  const add = (axes: Record<string, string | number>, label = axisLabel(axes)) => {
    const { only: tag = axes.input === "keyboard" ? "keyboard-flow" : undefined, ...rest } = axes;
    // Stress widens layout probes, never a keyboard scenario requiring specific steps.
    const only = stress && axes.input !== "keyboard" && ["reflow", "narrow", "short", "density-aware"].includes(String(tag)) ? undefined : tag;
    const merged = { ...base, ...rest };
    if (merged.textScale !== 1 && !stress && !explicit.includes(label)) return;
    if (merged.browserZoom && (merged.engine !== "chromium" || merged.deviceScale !== 1 || merged.textScale !== 1)) {
      return void notChecked.push(label);
    }
    const unsupported = Object.entries(merged).filter(([k, v]) => !SUPPORTED[k]?.(v));
    if (unsupported.length) return void notChecked.push(only === undefined ? label || "baseline" : `${label} (${only})`);
    conditions.push({ label: label || "baseline", ...(merged as Omit<Condition, "label" | "only">), ...(only === undefined ? {} : { only: String(only) }) });
  };
  add({});
  for (const axes of [...matrix.oneAxis, ...POTTERY_AXES]) add(axes);
  if (set === "full") {
    for (const axes of matrix.overlaps ?? []) add(axes);
    const engines = matrix.sets?.full?.engines ?? ["chromium"];
    for (const engine of engines) {
      if (engine === base.engine) continue;
      for (const axes of POTTERY_AXES.filter(axis => axis.height)) add({ ...axes, engine });
    }
    for (const engine of engines) if (engine !== base.engine) add({ engine });
    if (conditions.some(c => c.label === "input:keyboard" && c.only === "keyboard-flow")) {
      // A translated control can have a different focus order (e.g. AM/PM before the hour).
      // Keep existing labels for the baseline language and reuse matching project overlaps.
      const keyboardEngines = new Set([base.engine, ...engines]);
      for (const lang of new Set([base.lang, "en", "ko"])) {
        for (const engine of keyboardEngines) {
          const axes: Record<string, string | number> = { input: "keyboard" };
          if (lang !== base.lang) axes.lang = lang;
          if (engine !== base.engine) axes.engine = engine;
          const values = { ...base, ...axes };
          const planned = conditions.some(c => c.only === "keyboard-flow" && Object.entries(c).every(
            ([key, value]) => key === "label" || key === "only" || values[key] === value,
          ));
          if (planned) continue;
          // A project may already use this label for a narrower tag. Keep its evidence separate.
          const label = axisLabel(axes);
          add(axes, conditions.some(c => c.label === label) ? label + " (keyboard-flow)" : label);
        }
      }
    }
  }
  return { conditions, notChecked };
}

/** The design system's devices.ts, loaded natively (Node 22.18+ strips the types), or the default. */
export async function loadMatrix(systemDir: string): Promise<DeviceMatrix> {
  const file = join(systemDir, "devices.ts");
  if (!existsSync(file)) return DEFAULT_MATRIX;
  const mod = (await import(pathToFileURL(file).href)) as { default?: DeviceMatrix };
  return mod.default ?? DEFAULT_MATRIX;
}

/** Files changed in the working tree (and since `base`), relative to `root`. */
export function changedFiles(root: string, base?: string): string[] {
  const git = (...args: string[]) => {
    try {
      return execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    } catch {
      throw new VerifySetupError("git", args.join(" "));
    }
  };
  // NUL-separated paths preserve Hangul, whitespace, and both sides of a rename.
  const diff = (ref: string) => git("diff", "-z", "--name-only", "--relative", "--no-renames", "--end-of-options", ref, "--");
  const lines = [
    diff("HEAD"),
    git("ls-files", "-z", "--others", "--exclude-standard"),
    ...(base ? [diff(`${base}...HEAD`)] : []),
  ];
  return [...new Set(lines.flatMap(l => l.split("\0")).filter(Boolean))];
}

/**
 * Targets named on the command line (an id, a file, or a folder), or those whose file changed or sits
 * in the folder of a changed file: a component's stories live next to it, a page next to its parts.
 * changedScope adds importers when the project root and alias are available.
 */
export function selectTargets(entries: StoryEntry[], { targets = [], changed }: { targets?: string[]; changed?: string[] }): StoryEntry[] {
  const names = targets.map((t) => toPosix(t).replace(/\/$/, ""));
  const changedDirs = new Set((changed ?? []).map((f) => dirname(toPosix(f))));
  const changedFiles = new Set((changed ?? []).map((f) => toPosix(f)));
  return entries.filter((e) => {
    if (names.length && !names.some((n) => e.id === n || e.file === n || e.file.startsWith(`${n}/`))) return false;
    if (changed && !(changedFiles.has(e.file) || changedDirs.has(dirname(e.file)))) return false;
    return true;
  });
}

/** Pair known stems in flat installs. Retain folder fallback for unpaired conventional layouts. */
export function changedScope(config: Pick<ResolvedConfig, "root" | "components" | "styles" | "preview">,
  entries: StoryEntry[], changed: string[]) {
  const { components, preview } = config;
  const shared = [config.styles.global, preview.setup, preview.viteConfig].filter((f): f is string => !!f)
    .map(f => toPosix(relative(config.root, resolve(config.root, f))));
  const all = changed.some(file => shared.includes(file)
    || /^(?:devices\.[cm]?[jt]s|(?:public|\.storybook)\/)/.test(file)
    || /(^|\/)(?:tokens|providers?|themes?)(?:\/|\.)|(?:^|\/)\.env(?:\.|$)|^(?:yarn\.lock|package-lock\.json|pnpm-workspace\.yaml)$/i.test(file)
    || /^(?:package\.json|pnpm-lock\.yaml|pottery\.lock|(?:tsconfig(?:\..*)?\.json)|(?:pottery|vite|tailwind|postcss)\.config\.[cm]?[jt]s|\.storybook\/preview\.[cm]?[jt]sx?|\.pottery\/preview\.[jt]sx?)$/.test(file)
    || /\.(?:css|less|s[ac]ss)$/.test(file));
  if (all) return { selected: entries, review: [], shared: true };
  const aliases = componentAliases(components);
  const setup = [...new Set([...shared, ...CONFIG_FILES, ".pottery/preview.tsx", ".pottery/preview.jsx",
    ...["ts", "mts", "js", "mjs"].map(ext => "vite.config." + ext),
    ...["tsx", "ts", "jsx", "js", "mjs"].map(ext => ".storybook/preview." + ext)])]
    .filter(f => /\.[cm]?[jt]sx?$/.test(f) && existsSync(resolve(config.root, f)));
  const source = affectedSources(config.root, [...entries.map(entry => entry.file), ...setup], changed, aliases);
  const imported = new Set(source.affected);
  if (setup.some(file => imported.has(file))) return { selected: entries, review: source.review, shared: true };

  const stem = (file: string) => file.replace(/(?:\.stories)?\.[cm]?[jt]sx?$/, "");
  const known = new Set(entries.map(e => stem(e.file)));
  const paired = new Set<string>();
  const fallback: string[] = [];
  for (const file of changed.map(toPosix)) {
    // Imported Markdown is already covered by the graph. A nearby README is not a preview.
    if (/\.md$/i.test(file)) continue;
    if (known.has(stem(file))) paired.add(stem(file));
    else fallback.push(file);
  }
  const nearby = new Set(selectTargets(entries, { changed: fallback }));
  return {
    selected: entries.filter(e => paired.has(stem(e.file)) || nearby.has(e) || imported.has(e.file)),
    review: source.review, shared: false,
  };
}

/** The importer graph has already selected consumers. Narrow the changed module
 * only if its own edit can be attributed to independent exported stories. */
export function limitStoryEdit(root: string, entries: StoryEntry[], changed: string[], base?: string) {
  if (changed.length !== 1 || !/\.stories\.[jt]sx?$/.test(changed[0])) return entries;
  const file = changed[0];
  try {
    const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore","pipe","ignore"] });
    const ref = base ? git("merge-base", "--", "HEAD", base).trim() : "HEAD";
    const before = git("show", ref + ":./" + file);
    const edited = isolatedStoryEdits(file, before, readFileSync(join(root, file), "utf8"));
    if (edited && [...edited].every(name => entries.some(e => e.file === file && e.name === name))) {
      return entries.filter(e => e.file !== file || edited.has(e.name));
    }
  } catch { /* Added files and unavailable history retain ordinary scope. */ }
  return entries;
}

export interface VerifyCoverage {
  available: number;
  selected: number;
  outsideSelection: number;
  untested: string[];
  review: { file: string; reason: string }[];
  shared: boolean;
  conditions: {
    label: string;
    tag?: string;
    eligible: number;
    executed: number;
    reused?: number;
    withoutTag: number;
    missing: number;
    unavailable: boolean;
  }[];
}

/** Runs and declarations are independent evidence. A missing engine is not a failed UI assertion. */
export function coverageFor(entries: StoryEntry[], targets: StoryEntry[], conditions: Condition[],
  runs: VerifyRun[], tags: Map<string, string[]>, installed: string[], review: VerifyCoverage["review"] = [], shared = false): VerifyCoverage {
  const ran = new Set(runs.map(run => run.target));
  const counts = new Map<string, Set<string>>();
  const cached = new Map<string, Set<string>>();
  for (const run of runs) {
    const bucket = run.reused ? cached : counts;
    if (!bucket.has(run.condition)) bucket.set(run.condition, new Set());
    bucket.get(run.condition)!.add(run.target);
  }
  return {
    available: entries.length, selected: targets.length, outsideSelection: entries.length - targets.length,
    untested: targets.filter(target => !ran.has(target.id)).map(target => target.id), review, shared,
    conditions: conditions.map(({ label, only, engine }) => {
      const eligible = only ? targets.filter(t => tags.get(t.id)?.includes(only)).length : targets.length;
      const executed = counts.get(label)?.size ?? 0;
      const reused = cached.get(label)?.size ?? 0;
      return { label, ...(only ? { tag: only } : {}), eligible, executed, withoutTag: targets.length - eligible,
        ...(reused ? { reused } : {}), missing: Math.max(0, eligible - executed - reused), unavailable: !installed.includes(engine) };
    }),
  };
}

/** `InkBloom` and `ink-bloom` name the same effect: files are kebab-case, layer components PascalCase. */
export const effectFileName = (name: string) => name.trim().replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/**
 * The stories of an effect: `<name>.stories.tsx` under an `effects` folder, where `pottery add` installs
 * an effect (`…/effects/<name>.stories.tsx`) and where a design system keeps one (`effects/<name>/…`).
 */
export function effectTargets(entries: StoryEntry[], name: string): StoryEntry[] {
  const file = effectFileName(name);
  return entries.filter((e) => /(^|\/)effects\//.test(e.file) && basename(e.file).replace(/\.stories\.[jt]sx$/, "") === file);
}

// Playwright is an optional peer: only projects that run verify install it. The few calls used here are
// typed structurally so the dashboard builds without it.
export interface PwPage {
  route(pattern: string, handler: (route: { request(): { resourceType(): string }; continue(): Promise<void> }) => Promise<void>): Promise<void>;
  on(event: "console", fn: (msg: { type(): string; text(): string }) => void): void;
  on(event: "pageerror", fn: (error: Error) => void): void;
  on(event: "request", fn: (request: { url(): string; resourceType?(): string }) => void): void;
  goto(url: string, options: { waitUntil: "load"; timeout: number }): Promise<unknown>;
  waitForFunction(fn: string, arg: unknown, options: { timeout: number }): Promise<unknown>;
  waitForLoadState(state: "networkidle", options: { timeout: number }): Promise<void>;
  evaluate<T>(fn: string): Promise<T>;
  evaluate<T, A>(fn: (arg: A) => T | Promise<T>, arg: A): Promise<T>;
  addScriptTag(options: { path: string }): Promise<unknown>;
  screenshot(options: { path?: string; fullPage?: boolean; clip?: { x: number; y: number; width: number; height: number } }): Promise<Uint8Array>;
  addInitScript(script: string): Promise<void>;
  close(): Promise<void>;
  locator(selector: string): PwLocator;
  getByRole(role: string, options: { name: string | RegExp; exact?: boolean }): PwLocator;
  getByLabel(text: string | RegExp): PwLocator;
  keyboard: { press(key: string): Promise<void> };
  mouse: { move(x: number, y: number, options?: { steps?: number }): Promise<void>; wheel(deltaX: number, deltaY: number): Promise<void> };
}
export interface PwLocator {
  isVisible(): Promise<boolean>;
  click(options: { timeout: number }): Promise<void>;
  tap(options: { timeout: number }): Promise<void>;
  fill(value: string, options: { timeout: number }): Promise<void>;
  selectOption(value: string, options: { timeout: number }): Promise<unknown>;
  waitFor(options: { state: "visible"; timeout: number }): Promise<void>;
  evaluate<T, A = undefined>(fn: (el: Element, arg: A) => T, arg?: A, options?: { timeout: number }): Promise<T>;
}
export interface PwContext {
  newPage(): Promise<PwPage>;
  addInitScript(script: string): Promise<void>;
  newCDPSession(page: PwPage): Promise<{ send(method: string, params?: Record<string, unknown>): Promise<unknown> }>;
  close(): Promise<void>;
}
interface PwBrowser {
  newContext(options: Record<string, unknown>): Promise<PwContext>;
  close(): Promise<void>;
}
interface PwBrowserType extends ZoomLauncher {
  executablePath(): string;
  launch(options?: { args?: string[] }): Promise<PwBrowser>;
}
type Playwright = Record<Condition["engine"], PwBrowserType>;

/** The project's own playwright first (it is the project's dev dependency), then one next to Pottery. */
async function loadPlaywright(root: string): Promise<Playwright> {
  for (const from of [join(root, "package.json"), import.meta.url]) {
    try {
      const path = createRequire(from).resolve("playwright");
      const mod = (await import(pathToFileURL(path).href)) as Playwright & { default?: Playwright };
      return mod.chromium ? mod : mod.default!;
    } catch {
      // try the next place
    }
  }
  throw new VerifySetupError("playwright");
}

const AXE_PATH = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

/** WCAG A/AA, the same tags as the design system's own axe tests, plus contrast, which needs a real browser. */
export const AXE_RUN = `(async () => {
  // Base UI's focus guards take Tab only to pass it on, and stay hidden from screen readers on purpose.
  window.axe.configure({ rules: [{ id: "aria-hidden-focus", selector: '[aria-hidden="true"]:not([data-base-ui-focus-guard])' }] });
  const result = await window.axe.run(document.body, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    resultTypes: ["violations"],
  });
  // A DOM copy the canvas is drawing (data-effect-live) is transparent on purpose; its letters' contrast is
  // measured in the canvas (text-in-effect), not from the DOM's colors.
  const live = (n) => { try { const el = document.querySelector(n.target.join(" ")); return !!el && !!el.closest("[data-effect-live]"); } catch { return false; } };
  return result.violations
    .map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: (v.id === "color-contrast" ? v.nodes.filter((n) => !live(n)) : v.nodes).slice(0, 5).map((n) => n.target.join(" ")) }))
    .filter((v) => v.nodes.length);
})()`;

/**
 * Fonts loaded and entrance animations done (bounded), so screenshots and axe see the settled state. An
 * entrance often starts a frame after its element appears (Base UI removes `data-starting-style` on the next
 * frame), so one look is not enough: it looks again each frame until three frames pass with nothing running.
 * Otherwise axe measures a dialog mid-fade and reports the colours of a half-transparent button.
 * Only animations on the document timeline are waited for: one on a scroll or view timeline stays
 * "running" until the page is scrolled to its end, so waiting for it only ran out the deadline (measured:
 * 1.53 s per settle with two `animation-timeline: view()` elements, 0.38 s with this filter).
 */
export const SETTLE = `(async () => {
  await document.fonts.ready;
  const frame = () => new Promise((r) => requestAnimationFrame(() => r()));
  const deadline = performance.now() + 1500;
  let quiet = 0;
  while (quiet < 3 && performance.now() < deadline) {
    const running = document.getAnimations().filter((a) => a.timeline === document.timeline && (a.pending || a.playState === "running") && a.effect && a.effect.getTiming().iterations !== Infinity);
    if (running.length === 0) {
      quiet++;
      await frame();
      continue;
    }
    quiet = 0;
    await Promise.race([Promise.allSettled(running.map((a) => a.finished)), new Promise((r) => setTimeout(r, Math.max(0, deadline - performance.now())))]);
  }
  await frame();
  await frame();
})()`;

/** A name in a flow step: text (a case-insensitive substring, as Playwright matches it) or a RegExp the preview flattened. */
export type FlowName = string | { regex: string; flags: string };
/**
 * Where a `scroll` step goes: the top or bottom, a position in px, a share of the scroll range (stable
 * across viewports and text sizes), or the start of an element found by role and name.
 */
export type ScrollTarget = "top" | "bottom" | { y: number } | { progress: number } | { role: string; name: FlowName };
/**
 * Where a `pointer` step puts the mouse: a point of the viewport (0–1 on each axis, so it holds at any
 * size), or a point of an element found by role and name (`at`, 0–1 of its box; its middle by default).
 */
export type PointerTarget = { x: number; y: number } | { role: string; name: FlowName; at?: [number, number] };
/** One step of a story's flow, as the preview exposes it (`window.__POTTERY_FLOW__`). */
export type FlowStep =
  | { expectFocus: {
      role: string; name: FlowName; within?: boolean; selected?: boolean; text?: string;
      expanded?: boolean; checked?: boolean | "mixed"; pressed?: boolean | "mixed"; value?: string; scrollEdge?: "top" | "bottom";
    } }
  /** At a compact breakpoint, a disclosure may have to be opened first. The named target is always required. */
  | { click: { role: string; name: FlowName; reveal?: { role: string; name: FlowName } } }
  | { fill: { label: FlowName; value: string; role?: string } }
  | { select: { label: FlowName; option: FlowName } }
  | { press: string }
  | { waitFor: { role: string; name: FlowName } }
  /**
   * `jump` (the default) sets the position at once, so the state is the same every time. `wheel` scrolls
   * with real wheel input and `keyboard` with PageDown, Space, End (and back); either stops with a
   * finding when the page does not move, which is what a scroll hijack looks like. `within` scrolls an
   * element (a dialog's list) instead of the page.
   */
  | { scroll: { to: ScrollTarget; by?: "jump" | "wheel" | "keyboard"; within?: { role: string; name: FlowName } } }
  /**
   * Moves the mouse with real `pointermove` events, through `via` in order and on to `to`, each leg in
   * `steps` moves (8 by default), so what follows the pointer (a spotlight, a tilt, a trail) is in the state
   * the checks and the screenshot then see. `"leave"` takes it off the page. Under `input:touch` the step is
   * skipped: a finger does not hover.
   */
  | { pointer: "leave" | { to: PointerTarget; via?: PointerTarget[]; steps?: number } };

/** How long one step waits for what it acts on. A real screen answers a click well within this. */
export const FLOW_STEP_TIMEOUT = 5_000;

const toName = (name: FlowName): string | RegExp => (typeof name === "string" ? name : new RegExp(name.regex, name.flags));
const showName = (name: FlowName) => (typeof name === "string" ? `“${name}”` : `/${name.regex}/${name.flags}`);

const showTarget = (to: ScrollTarget) =>
  typeof to === "string" ? to : "y" in to ? `y ${to.y}` : "progress" in to ? `${Math.round(to.progress * 100)}%` : `${to.role} ${showName(to.name)}`;

const showPoint = (to: PointerTarget) =>
  "role" in to ? `${to.role} ${showName(to.name)}${to.at ? ` at ${Math.round(to.at[0] * 100)}%, ${Math.round(to.at[1] * 100)}%` : ""}` : `${Math.round(to.x * 100)}%, ${Math.round(to.y * 100)}%`;

export function describeStep(step: FlowStep): string {
  if ("expectFocus" in step) return `focus ${step.expectFocus.role} ${showName(step.expectFocus.name)}`;
  if ("click" in step) {
    const { role, name, reveal } = step.click;
    return `click ${role} ${showName(name)}` + (reveal ? ` via ${reveal.role} ${showName(reveal.name)} when collapsed` : "");
  }
  if ("fill" in step) return `fill ${showName(step.fill.label)}`;
  if ("select" in step) return `select ${showName(step.select.option)} in ${showName(step.select.label)}`;
  if ("press" in step) return `press ${step.press}`;
  if ("pointer" in step) return step.pointer === "leave" ? "pointer leave" : `pointer to ${showPoint(step.pointer.to)}${step.pointer.via?.length ? ` via ${step.pointer.via.map(showPoint).join(", ")}` : ""}`;
  if ("scroll" in step) {
    const { to, by, within } = step.scroll;
    return `scroll to ${showTarget(to)}${within ? ` in ${within.role} ${showName(within.name)}` : ""}${by && by !== "jump" ? ` (${by})` : ""}`;
  }
  return `wait for ${step.waitFor.role} ${showName(step.waitFor.name)}`;
}

/** A scroll step that ran but could not get there; its message is the finding's reason. */
class ScrollStuck extends Error {}

/** Position, range and goal of the marked scroller (or the page), in px. Runs in the page. */
function scrollState(to: "top" | "bottom" | { y: number } | { progress: number } | "element") {
  const own = document.querySelector('[data-pottery-scroll~="scroller"]');
  const s = (own ?? document.scrollingElement ?? document.documentElement) as HTMLElement;
  const max = Math.max(0, s.scrollHeight - s.clientHeight);
  let goal: number;
  if (to === "top") goal = 0;
  else if (to === "bottom") goal = max;
  else if (to === "element") {
    const el = document.querySelector('[data-pottery-scroll~="target"]')!;
    const top = own ? own.getBoundingClientRect().top : 0;
    goal = el.getBoundingClientRect().top - top + s.scrollTop;
  } else goal = "y" in to ? to.y : max * to.progress;
  return { pos: s.scrollTop, max, goal: Math.round(Math.min(max, Math.max(0, goal))) };
}

/** Sets the marked scroller (or the page) to `top` at once. Runs in the page. */
function scrollJump(top: number) {
  const own = document.querySelector('[data-pottery-scroll~="scroller"]');
  (own ?? document.scrollingElement ?? document.documentElement).scrollTo({ top, behavior: "instant" });
}

/**
 * Waits for the scroll that input started to end: up to 20 frames for it to start, then three frames
 * without movement (bounded at 3 s), so smooth scrolling and a library's easing finish first. Runs in the page.
 */
function scrollRest(): Promise<number> {
  const own = document.querySelector('[data-pottery-scroll~="scroller"]');
  const s = own ?? document.scrollingElement ?? document.documentElement;
  const start = s.scrollTop;
  return new Promise((resolve) => {
    let last = start;
    let still = 0;
    let n = 0;
    const tick = () => {
      const now = s.scrollTop;
      const started = now !== start || n >= 20;
      still = started && Math.abs(now - last) < 0.5 ? still + 1 : 0;
      last = now;
      if ((started && still >= 3) || ++n > 180) resolve(now);
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

type FlowPage = Pick<PwPage, "getByRole" | "getByLabel" | "keyboard" | "evaluate" | "mouse">;

async function runScroll(page: FlowPage, step: Extract<FlowStep, { scroll: unknown }>["scroll"], options: { timeout: number }) {
  const { to, by = "jump", within } = step;
  const m = t().verify;
  // The scroller (`within`) and the target element are marked for the in-page helpers above, then cleared.
  const marked: PwLocator[] = [];
  const mark = async (locator: PwLocator, as: string) => {
    await locator.evaluate((el, name) => el.setAttribute("data-pottery-scroll", `${el.getAttribute("data-pottery-scroll") ?? ""} ${name}`.trim()), as, options);
    marked.push(locator);
  };
  try {
    if (within) await mark(page.getByRole(within.role, { name: toName(within.name) }), "scroller");
    if (typeof to === "object" && "role" in to) await mark(page.getByRole(to.role, { name: toName(to.name) }), "target");
    const goalOf = typeof to === "object" && "role" in to ? "element" : to;
    const state = () => page.evaluate(scrollState, goalOf);
    const rest = () => page.evaluate(scrollRest, undefined);
    let { pos, goal, max } = await state();

    if (by === "jump") {
      await page.evaluate(scrollJump, goal);
      await page.evaluate(scrollRest, undefined);
      return;
    }
    if (by === "wheel") {
      // The wheel goes to the scroller under the pointer: the middle of `within`, or of the viewport.
      const at = await page.evaluate((hasOwn: boolean) => {
        const r = hasOwn ? document.querySelector('[data-pottery-scroll~="scroller"]')!.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }, !!within);
      await page.mouse.move(at.x, at.y);
      for (let i = 0; i < 200 && Math.abs(goal - pos) > 2; i++) {
        const delta = Math.sign(goal - pos) * Math.min(400, Math.abs(goal - pos));
        await page.mouse.wheel(0, delta);
        const now = await rest();
        if (Math.abs(now - pos) < 1) throw new ScrollStuck(m.wheelStuck(Math.round(pos), max));
        ({ pos, goal, max } = await state());
      }
      return;
    }
    // Keyboard scrolling goes to the focused scroller, or the page when nothing is focused.
    await page.evaluate((hasOwn: boolean) => {
      (document.activeElement as HTMLElement | null)?.blur?.();
      const own = hasOwn ? (document.querySelector('[data-pottery-scroll~="scroller"]') as HTMLElement) : null;
      if (own) {
        if (!own.hasAttribute("tabindex")) own.setAttribute("tabindex", "-1"), own.setAttribute("data-pottery-tabindex", "");
        own.focus({ preventScroll: true });
      }
    }, !!within);
    try {
      for (let i = 0; i < 100 && Math.abs(goal - pos) > 2; i++) {
        const down = goal > pos;
        const key = goal >= max - 2 && down ? "End" : goal <= 2 && !down ? "Home" : down ? (i % 2 ? "Space" : "PageDown") : i % 2 ? "Shift+Space" : "PageUp";
        await page.keyboard.press(key);
        const now = await rest();
        if (Math.abs(now - pos) < 1) throw new ScrollStuck(m.keyStuck(key, Math.round(pos), max));
        ({ pos, goal, max } = await state());
        // Page keys move by a screen at a time and cannot land on a position: past it is there.
        if (key !== "End" && key !== "Home" && (down ? pos >= goal : pos <= goal)) break;
      }
    } finally {
      await page.evaluate(() => {
        const own = document.querySelector("[data-pottery-tabindex]");
        own?.removeAttribute("tabindex");
        own?.removeAttribute("data-pottery-tabindex");
      }, undefined);
    }
  } finally {
    for (const locator of marked) await locator.evaluate((el) => el.removeAttribute("data-pottery-scroll"), undefined, options).catch(() => undefined);
  }
}

/** Moves of the mouse per leg of a `pointer` step, when the step does not say. */
export const POINTER_STEPS = 8;

async function runPointer(page: FlowPage, step: Extract<FlowStep, { pointer: unknown }>["pointer"], options: { timeout: number }) {
  if (step === "leave") {
    // Off the page's top-left corner: the document gets its pointerleave and nothing is hovered.
    await page.mouse.move(-1, -1);
  } else {
    const point = async (to: PointerTarget): Promise<[number, number]> => {
      if ("role" in to) {
        const [u, v] = to.at ?? [0.5, 0.5];
        // Brought into view first: a mouse outside the viewport moves nothing.
        const r = await page.getByRole(to.role, { name: toName(to.name) }).evaluate(
          (el) => {
            el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
            const box = el.getBoundingClientRect();
            return { left: box.left, top: box.top, width: box.width, height: box.height };
          },
          undefined,
          options,
        );
        return [r.left + r.width * u, r.top + r.height * v];
      }
      const size = await page.evaluate(() => [innerWidth, innerHeight], undefined);
      return [size[0] * to.x, size[1] * to.y];
    };
    for (const to of [...(step.via ?? []), step.to]) {
      const [x, y] = await point(to);
      await page.mouse.move(x, y, { steps: step.steps ?? POINTER_STEPS });
    }
  }
  // What follows the pointer reads it in its next frame.
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))), undefined);
}

/**
 * Plays a story's flow with real input: a click is a tap under `input:touch`, and every target is found
 * by its role and accessible name or by its label, the way a person or a screen reader finds it. Stops
 * at the first step that cannot be done and returns it as a finding; the checks then run on the screen
 * as it was left, so the screenshot shows where the flow got stuck.
 */
export async function runFlow(page: FlowPage, steps: FlowStep[], touch: boolean): Promise<VerifyFinding | null> {
  const options = { timeout: FLOW_STEP_TIMEOUT };
  for (const [i, step] of steps.entries()) {
    try {
      if ("expectFocus" in step) {
        const expected = step.expectFocus;
        // During an exit transition a dialog action and its trigger can both match.
        // Settle first, then require the same unique, visible and focused target as usual.
        await page.evaluate(SETTLE);
        const target = page.getByRole(expected.role, { name: toName(expected.name), exact: true });
        if (!(await target.isVisible())) {
          await target.waitFor({ state: "visible", ...options });
          await page.evaluate(SETTLE);
        }
        const mismatch = await target.evaluate(async (el, goal) => {
          if (goal.scrollEdge) {
            // Observe native scrolling. Do not focus the scroller or move it from the assertion.
            const end = () => el.scrollHeight - el.clientHeight;
            if (end() < 1) return "no vertical scroll range";
            const until = performance.now() + 1500;
            while (Math.abs(el.scrollTop - (goal.scrollEdge === "bottom" ? end() : 0)) > 1) {
              if (performance.now() > until) return "scroll did not reach " + goal.scrollEdge;
              await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
            }
          }
          const focused = el.ownerDocument.activeElement;
          if (goal.within ? !el.contains(focused) : el !== focused) return "unexpected focus";
          if (goal.selected !== undefined && el.getAttribute("aria-selected") !== String(goal.selected)) return "unexpected selection";
          if (goal.expanded !== undefined && el.getAttribute("aria-expanded") !== String(goal.expanded)) return "unexpected expansion";
          if (goal.pressed !== undefined && el.getAttribute("aria-pressed") !== String(goal.pressed)) return "unexpected pressed state";
          if (goal.checked !== undefined) {
            const state = el instanceof HTMLInputElement && ["checkbox", "radio"].includes(el.type)
              ? (el.indeterminate ? "mixed" : String(el.checked))
              : el.getAttribute("aria-checked");
            if (state !== String(goal.checked)) return "unexpected checked state";
          }
          if (goal.value !== undefined && (!("value" in el) || el.value !== goal.value)) return "unexpected value";
          if (goal.text !== undefined && el.textContent?.trim() !== goal.text) return "unexpected text";
          return "";
        }, expected, options);
        if (mismatch) throw new Error(mismatch);
        const obscured = await page.evaluate<string | null>("window.__POTTERY_FOCUS__?.() ?? null");
        if (obscured) throw new Error("focus " + obscured);
      } else if ("click" in step) {
        const { role, name, reveal } = step.click;
        const target = page.getByRole(role, { name: toName(name) });
        if (reveal && !(await target.isVisible())) {
          const disclosure = page.getByRole(reveal.role, { name: toName(reveal.name) });
          await (touch ? disclosure.tap(options) : disclosure.click(options));
        }
        await (touch ? target.tap(options) : target.click(options));
      } else if ("fill" in step) {
        // A group or a list can legitimately share the input's name. Keep strict matching:
        // a second textbox with the same name must still fail instead of picking the first.
        const label = toName(step.fill.label);
        const field = step.fill.role ? page.getByRole(step.fill.role, { name: label, exact: true }) : page.getByLabel(label);
        await field.fill(step.fill.value, options);
      } else if ("select" in step) {
        const field = page.getByLabel(toName(step.select.label));
        // A native <select> takes the option directly; the design system's Select is a button and a list.
        if (await field.evaluate((el) => el.tagName === "SELECT", undefined, options)) {
          await field.selectOption(typeof step.select.option === "string" ? step.select.option : step.select.option.regex, options);
        } else {
          await (touch ? field.tap(options) : field.click(options));
          const option = page.getByRole("option", { name: toName(step.select.option) });
          await (touch ? option.tap(options) : option.click(options));
        }
      } else if ("press" in step) {
        await page.keyboard.press(step.press);
      } else if ("waitFor" in step) {
        await page.getByRole(step.waitFor.role, { name: toName(step.waitFor.name) }).waitFor({ state: "visible", ...options });
      } else if ("scroll" in step) {
        await runScroll(page, step.scroll, options);
      } else if ("pointer" in step) {
        if (!touch) await runPointer(page, step.pointer, options);
      } else {
        return { kind: "flow", severity: "error", message: `step ${i + 1}: unknown step ${JSON.stringify(step).slice(0, 80)}` };
      }
    } catch (error) {
      const reason = (error instanceof Error ? error.message : String(error)).split("\n")[0].replace(/^\w+\.\w+: /, "").slice(0, 200);
      return { kind: "flow", severity: "error", message: `step ${i + 1} (${describeStep(step)}): ${reason}` };
    }
  }
  return null;
}

const viewportHeight = (width: number) => (width <= 480 ? 800 : width <= 1024 ? 1024 : 900);
/** Keep readable paths, even when several Korean story ids, long paths or
 * case variants share a slug on disk. Pass the full inventory before filtering. */
export function evidenceNames(keys: string[]): Map<string, string> {
  const names = new Map<string, string>();
  const used = new Set<string>();
  for (const key of [...new Set(keys)].sort()) {
    const raw = key.replace(/[^a-zA-Z0-9.-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 116).replace(/\.+$/, "") || "_";
    const slug = /^(?:con|prn|aux|nul|(?:com|lpt)[0-9])(?:\.|$)/i.test(raw) ? "_" + raw : raw;
    let name = slug;
    let i = 0;
    while (used.has(name.toLowerCase())) name = `${slug}_${++i}`;
    used.add(name.toLowerCase());
    names.set(key, name);
  }
  return names;
}

/**
 * A run, the tags its story carries (which decide the conditions limited to a tag) and its filmstrip
 * row. The default row is left for later (`stillsLater`): it measures frame times, which other runs
 * drawing at the same time would skew, so it is taken once every run is done.
 */
interface RunResult {
  run: VerifyRun;
  tags: string[];
  filmstrip?: FilmstripRow;
  /** The story's view transition part-way through, when its flow starts one (the baseline run of an immersive story). */
  transition?: FilmstripRow;
  stillsLater?: boolean;
  /** T0 canvases that kept drawing on the live page (`restlessCanvases`), for the tier measurement. */
  restless?: string[];
}

async function contextFor(browser: PwBrowser, condition: Condition, chromium?: ZoomLauncher) {
  const options = {
    viewport: { width: condition.viewport, height: condition.height ?? viewportHeight(condition.viewport) },
    // One device pixel per CSS pixel unless the condition says so: pixel measurements (two pixels inside a letter) mean the same everywhere.
    ...(!condition.browserZoom && { deviceScaleFactor: condition.deviceScale }),
    hasTouch: condition.input === "touch",
    colorScheme: condition.colorScheme,
    reducedMotion: condition.motion === "reduce" ? "reduce" : "no-preference",
    contrast: condition.contrast === "high" ? "more" : "no-preference",
    locale: condition.lang === "ko" || condition.lang === "page" ? "ko-KR" : "en-US",
  };
  const context = chromium && condition.browserZoom ? await zoomContext(chromium, options) : await browser.newContext(options);
  try {
    await initContext(context, condition);
    return context;
  } catch (error) {
    await context.close();
    throw error;
  }
}

async function initContext(context: PwContext, condition: Condition) {
  if (condition.gpu === "none") await context.addInitScript(NO_GPU);
  if (condition.motion === "attr") await context.addInitScript(MOTION_ATTR);
  await context.addInitScript(WATCH_STATES);
  await context.addInitScript(WATCH_TRANSITIONS);
}

/**
 * Opens a target in a page as verify sees it, and plays its flow. A still (`quick`) does not wait for the
 * network to go quiet: it waits for fonts, animations and every canvas's still instead.
 */
export function validKeyboardFlow(flow: FlowStep[] | null) {
  if (!Array.isArray(flow)) return false;
  let pressed = false;
  let checked = false;
  for (const step of flow) {
    if (!step || typeof step !== "object" || Object.keys(step).length !== 1) return false;
    if ("press" in step && typeof step.press === "string" && step.press.trim()) pressed = true;
    else if ("expectFocus" in step && step.expectFocus) checked ||= pressed;
    else if (!("waitFor" in step && step.waitFor)) return false;
  }
  return checked;
}

function storyOpener(baseUrl: string, target: StoryEntry, condition: Condition, quick = false) {
  const open = async (page: PwPage) => {
    await page.goto(`${baseUrl}${PREVIEW_PATH}?story=${encodeURIComponent(target.id)}&lang=${condition.lang}`, { waitUntil: "load", timeout: 60_000 });
    // An open CommandDialog can render entirely in a portal, with no trigger in #root.
    await page.waitForFunction("document.querySelector('#root > *, [data-base-ui-portal] [role=dialog], [data-base-ui-portal] [role=alertdialog]') !== null", null, { timeout: 30_000 });
    // Optional root-font stress probe. Browser zoom runs in a separate profile.
    if (condition.textScale !== 1) await page.evaluate(`document.documentElement.style.fontSize = "${condition.textScale * 100}%"`);
    if (!quick) await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => undefined);
  };
  const playFlow = async (page: PwPage) => {
    const keyboard = condition.input === "keyboard";
    const flow = await page.evaluate<FlowStep[] | null>(keyboard ? "window.__POTTERY_KEYBOARD__ || null" : "window.__POTTERY_FLOW__ || null");
    if (keyboard && !validKeyboardFlow(flow)) {
      return { kind: "flow", severity: "error", message: "keyboardFlow requires key presses and focus checks without pointer input" } as VerifyFinding;
    }
    if (!flow) return null;
    await page.evaluate(SETTLE);
    const stuck = await runFlow(page, flow, condition.input === "touch");
    if (!quick) await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => undefined);
    return stuck;
  };
  return { open, playFlow };
}

function readTags(page: PwPage) {
  return page.evaluate<string[]>("Array.isArray(window.__POTTERY_TAGS__) ? window.__POTTERY_TAGS__ : []");
}

/** Project pages and their colocated stories. */
export function pageTargets(config: Pick<ResolvedConfig, "root" | "components" | "preview">, targets: StoryEntry[]): Set<string> {
  const files = new Set(findFiles(config.root, config.preview.pages, ["**/node_modules/**"]));
  const components = `${toPosix(config.components.dir).replace(/\/$/, "")}/`;
  return new Set(targets.filter((e) => e.id.startsWith(PAGE_PREFIX) || (files.has(e.file) && !e.file.startsWith(components))).map((e) => e.id));
}

async function runOne(browser: PwBrowser, baseUrl: string, target: StoryEntry, condition: Condition, axePath: string, screenshot: string, root: string, compactCss: () => string, config: ResolvedConfig, chromium: ZoomLauncher, checks: LinkedCheck[]): Promise<RunResult> {
  let caseResults: CaseResult[] = [];
  let context: PwContext | undefined;
  const zoom: ZoomReading[] = [];
  const findings: VerifyFinding[] = [];
  const requests: { url: string; type?: string }[] = [];
  let tags: string[] = [];
  let filmstrip: FilmstripRow | undefined;
  let transition: FilmstripRow | undefined;
  let stillsLater = false;
  let restless: string[] = [];
  let canvases: CanvasReading[] | undefined;
  const { open, playFlow } = storyOpener(baseUrl, target, condition);
  const stills = storyOpener(baseUrl, target, condition, true);
  try {
    context = await contextFor(browser, condition, chromium);
    const profile = condition.browserZoom ? context as Awaited<ReturnType<typeof zoomContext>> : undefined;
    const page = profile?.pages()[0] ?? await context.newPage();
    if (condition.cpu === "slow") await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 4 });
    // Delay application data, not Vite's module graph. This context is isolated to a single run.
    let delayed = 0;
    if (condition.network === "slow") {
      await page.route("**/*", async route => {
        if (["fetch", "xhr"].includes(route.request().resourceType())) {
          delayed++;
          await new Promise(resolve => setTimeout(resolve, 800));
        }
        await route.continue();
      });
    }
    page.on("console", (msg) => {
      if (msg.type() !== "error") return;
      const text = msg.text().split("\n")[0].slice(0, 300);
      // The effects runtime's own errors are compile failures, not stray console noise.
      findings.push(isEffectsError(text) ? { kind: "effect-compile", severity: "error", message: text } : { kind: "console", severity: "warn", message: text });
    });
    page.on("pageerror", (error) => findings.push({ kind: "exception", severity: "error", message: error.message.split("\n")[0].slice(0, 300) }));
    page.on("request", (request) => void requests.push({ url: request.url(), type: request.resourceType?.() }));
    await open(page);
    if (condition.density === "compact") {
      await page.evaluate(css => {
        const style = document.createElement("style");
        style.textContent = css;
        document.head.appendChild(style);
      }, compactCss());
    }
    tags = await readTags(page);
    const immersive = tags.includes(IMMERSIVE);
    if (profile) await checkZoom(profile, page, SETTLE, zoom, findings);
    // A story with a flow is checked where its steps lead, not where it starts.
    // `lang:page` compares renders of the starting state: a flow finds its targets by the text being checked.
    const stuck = condition.lang === "page" ? null : await playFlow(page);
    if (stuck) findings.push(stuck);
    if (condition.network === "slow" && delayed === 0) {
      findings.push({ kind: "flow", severity: "warn", message: "network:slow did not observe a fetch or XHR request" });
    }
    await page.evaluate(SETTLE);
    // View transitions the flow started: read once they are over, with where focus then is.
    const transitions = await readTransitions(page);
    if (transitions.length) findings.push(...transitionFindings(transitions, await transitionContext(page)));
    const failed = await page.evaluate<string | null>(`(() => { const el = document.querySelector("[data-pottery-error]"); return el ? el.textContent.split("\\n")[0].slice(0, 300) : null; })()`);
    if (failed) findings.push({ kind: "render", severity: "error", message: failed });
    if (!failed) {
      findings.push(...await page.evaluate<VerifyFinding[]>("window.__POTTERY_LAYOUT__()"));
      // An initially open panel can be focused before text zoom changes its layout.
      // After a flow, check only explicit focus steps so a deliberate scroll remains valid.
      if (condition.input !== "keyboard") {
        const focus = await page.evaluate<string | null>(`(() => {
          const el = document.activeElement;
          if (window.__POTTERY_FLOW__ || !el?.matches(":focus-visible") || !el.closest('[role="dialog"],[role="alertdialog"]')) return null;
          return window.__POTTERY_FOCUS__();
        })()`);
        if (focus) findings.push({ kind: "flow", severity: "error", rule: "focus-obscured", message: "initial focus " + focus });
      }
      await page.addScriptTag({ path: axePath });
      const violations = await page.evaluate<{ id: string; impact: string | null; help: string; nodes: string[] }[]>(AXE_RUN);
      for (const v of violations) findings.push({ kind: "axe", severity: v.impact === "critical" || v.impact === "serious" ? "error" : "warn", rule: v.id, message: v.help, nodes: v.nodes });
    }
    // The effects runtime's probe, on immersive stories; a page without one skips these checks.
    const probe = immersive && !failed ? await readProbe(page) : null;
    if (probe?.canvases.length) canvases = canvasReadings(probe.canvases);
    const plain = condition.gpu === "auto" && condition.cpu === "normal";
    if (probe) {
      findings.push(...compileFindings(probe), ...budgetFindings(probe, { coarse: condition.input === "touch", viewportHeight: condition.height ?? viewportHeight(condition.viewport), deviceScale: condition.deviceScale }, config.raw.effectBudget, config.drift.rules?.["effect-page-budget"]?.severity), ...softEdgeFindings(probe, condition.deviceScale));
      if (condition.label === "baseline") findings.push(...compileWarningFindings(probe));
      if (condition.label === "baseline") findings.push(...compileTimeFindings(probe, await page.evaluate<{ id: string | null; state: string }[]>("window.__POTTERY_FX_STATES__ || []")));
      if (condition.motion !== "full") findings.push(...(await reducedIdleFindings(page, probe)));
    }
    mkdirSync(join(root, dirname(screenshot)), { recursive: true });
    if (profile) {
      // Playwright fullPage clips a zoomed page to its CSS width. CDP takes DIP bounds here.
      const session = await profile.newCDPSession(page);
      const { contentSize } = await session.send("Page.getLayoutMetrics") as { contentSize: { width: number; height: number } };
      const { data } = await session.send("Page.captureScreenshot", {
        format: "png", captureBeyondViewport: true, clip: { ...contentSize, scale: 1 },
      }) as { data: string };
      writeFileSync(join(root, screenshot), Buffer.from(data, "base64"));
    } else await page.screenshot({ path: join(root, screenshot), fullPage: true });
    if (immersive && !failed && condition.gpu === "none") findings.push(...await posterTextFindings(page));
    if (!failed && condition.lang === "page") {
      findings.push(...await pageLanguageFindings(await page.evaluate<PageTexts>(READ_TEXTS), async (lang) => {
        const other = await context!.newPage();
        try {
          await storyOpener(baseUrl, target, { ...condition, lang }).open(other);
          await other.evaluate(SETTLE);
          return await other.evaluate<PageTexts>(READ_TEXTS);
        } finally {
          await other.close();
        }
      }));
    }
    // These change the page (pause, scroll, lose the context), so they run after its screenshot.
    if (!failed && !stuck && checks.length) {
      caseResults = await runCaseProbes({
        page, target: target.id, condition, checks: checks.filter(c => !c.local), canvases, findings,
        reset: async () => {
          await open(page);
          await page.evaluate(SETTLE);
        },
      });
      for (const check of checks.filter(c => c.local)) {
        caseResults.push({ caseId: check.caseId, checkId: check.id, status: "unavailable",
          actual: "The example was edited locally. Verify its intended behavior with the local fixture.", at: new Date().toISOString() });
      }
      for (const item of caseResults) {
        if (item.status === "failed") findings.push({ kind: "flow", severity: "error", rule: item.checkId, message: item.actual });
      }
    }
    if (probe && condition.label === "baseline") {
      restless = await restlessCanvases(page, probe);
      if (condition.input !== "touch") findings.push(...(await pointerIdleFindings(page, probe)));
      findings.push(...(await pausedIdleFindings(page, probe, condition.input === "touch")), ...(await offscreenIdleFindings(page)));
      findings.push(...(await contextLossFindings(page, probe)));
    }
    if (immersive) findings.push(...thirdPartyFindings(requests, new URL(baseUrl).origin, config.raw.effectOrigins));
    // The live page would keep drawing while the stills are taken.
    await page.close();
    const row = FILMSTRIP_CONDITIONS[condition.label];
    if (immersive && !failed && condition.label === "baseline" && transitions.some((r) => r.ready)) transition = (await captureTransitionRow(context, stills.open, stills.playFlow)) ?? undefined;
    if (immersive && !failed && row && plain) {
      // With a probe, the default row also measures frame times: later, alone.
      if (condition.label === "baseline" && probe) stillsLater = true;
      else {
        filmstrip = await captureFilmstripRow(context, row, null, stills.open, stills.playFlow);
        findings.push(...stillFindings(filmstrip.frames));
      }
    }
  } catch (error) {
    findings.push({ kind: "render", severity: "error", message: (error instanceof Error ? error.message : String(error)).split("\n")[0].slice(0, 300) });
  } finally {
    await context?.close();
  }
  return { run: { target: target.id, file: target.file, condition: condition.label, screenshot,
    ...(caseResults.length && { caseResults }),
    ...(canvases && { canvases }), ...(condition.browserZoom && { zoom }), ...classifyFindings(condition, findings) },
    tags, filmstrip, transition, stillsLater, restless };
}

/** Preserve the evidence and its original severity. A broken test is never an observation. */
export function classifyFindings(condition: Pick<Condition, "textScale">, findings: VerifyFinding[]) {
  if (condition.textScale === 1) return { findings };
  const failed = (f: VerifyFinding) => f.kind === "render" || f.kind === "exception";
  return { findings: findings.filter(failed), observations: findings.filter(f => !failed(f)) };
}

/** The default filmstrip row of one story and its tier measurement, taken with nothing else drawing. */
async function runStills(browser: PwBrowser, baseUrl: string, target: StoryEntry, condition: Condition, result: RunResult): Promise<void> {
  const context = await contextFor(browser, condition);
  try {
    const { open, playFlow } = storyOpener(baseUrl, target, condition, true);
    const row = await captureFilmstripRow(context, FILMSTRIP_CONDITIONS[condition.label], { restless: result.restless ?? [] }, open, playFlow);
    result.filmstrip = row;
    result.run.findings.push(...stillFindings(row.frames), ...tierFindings(row.measures ?? []));
  } catch (error) {
    result.run.findings.push({ kind: "render", severity: "error", message: (error instanceof Error ? error.message : String(error)).split("\n")[0].slice(0, 300) });
  } finally {
    await context.close();
  }
}

/**
 * One condition's row of stills. With `measure` (the default condition) each canvas's tier is measured from
 * the runtime's timing of ten stills: the row's seven and three more.
 */
async function captureFilmstripRow(
  context: PwContext,
  condition: string,
  measure: { restless: string[] } | null,
  open: (page: PwPage) => Promise<void>,
  playFlow: (page: PwPage) => Promise<unknown>,
): Promise<FilmstripRow & { measures?: TierMeasure[] }> {
  const prepare = async (page: PwPage) => {
    await open(page);
    await playFlow(page);
  };
  const tiles: FilmstripRow["tiles"] = [];
  const frames: FilmstripRow["frames"] = [];
  const samples: StillSample[] = [];
  const sample = (captured: Awaited<ReturnType<typeof captureStill>>) => void (captured.probe && samples.push({ canvases: captured.probe.canvases }));
  let rest: Awaited<ReturnType<typeof captureStill>> | undefined;
  for (const still of filmstripStills()) {
    const captured = await captureStill(context, still, prepare, SETTLE);
    tiles.push(tileOf(captured.shot));
    frames.push(describeStill(still, condition, captured));
    sample(captured);
    if (still.time === PROGRESS_TIME && still.progress === 0) rest = captured;
  }
  // A canvas that reads the pointer gets three more tiles with the pointer put somewhere, beside the one without.
  if (rest?.probe?.canvases.some((c) => c.pointer)) {
    for (const still of pointerStills()) {
      const captured = await captureStill(context, still, prepare, SETTLE);
      tiles.push(tileOf(captured.shot));
      frames.push(describeStill(still, condition, captured, rest));
    }
  }
  if (!measure) return { condition, tiles, frames };
  for (const time of MEASURE_TIMES) sample(await captureStill(context, { time, progress: 0 }, prepare, SETTLE));
  const measures = measureTiers(samples, measure.restless);
  return { condition, tiles, frames, measures, measured: summarizeMeasures(measures, samples) };
}

/**
 * Run jobs with at most `limit` at a time. A job may queue more (a story's tagged conditions are known
 * once its first run has read its tags); results come back in the order the jobs were queued.
 */
export async function pool<J, T>(initial: J[], limit: number, job: (item: J, queue: (more: J, urgent?: boolean) => void) => Promise<T>): Promise<T[]> {
  const items = [...initial];
  const results: T[] = [];
  let next = 0;
  let running = 0;
  const waiting: (() => void)[] = [];
  const wake = () => waiting.splice(0).forEach((resolve) => resolve());
  const queue = (more: J, urgent = false) => {
    if (urgent) items.splice(next, 0, more);
    else items.push(more);
    wake();
  };
  let cancelled = false;
  const workers = await Promise.allSettled(
    Array.from({ length: limit }, async () => {
      for (;;) {
        if (cancelled) return;
        if (next < items.length) {
          const i = next++;
          running++;
          try {
            results[i] = await job(items[i], queue);
          } catch (error) {
            cancelled = true;
            throw error;
          } finally {
            running--;
            wake();
          }
        } else if (running > 0) {
          // A running job may still queue more: wait until one queues or finishes.
          await new Promise<void>((resolve) => waiting.push(resolve));
        } else return;
      }
    }),
  );
  const failure = workers.find(worker => worker.status === "rejected");
  if (failure) throw failure.reason;
  return results;
}

async function prepareVerify(options: VerifyOptions, planning = false) {
  const { caseId } = options;
  if (caseId !== undefined && (typeof caseId !== "string" || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(caseId) ||
      options.quick || options.stress || options.set === "full" || options.effect !== undefined || options.conditions ||
      options.targets?.length || options.changed || options.base)) throw new VerifySetupError("options", "--case");
  if (options.reuse !== undefined && (typeof options.reuse !== "string" || !options.reuse.trim() ||
      options.resume !== undefined || options.effect !== undefined)) throw new VerifySetupError("options", "--reuse");
  if (options.quick && (options.stress || options.set === "full" || options.effect !== undefined || options.conditions)) {
    throw new VerifySetupError("options", "--quick");
  }
  if (options.resume !== undefined) {
    if (typeof options.resume !== "string" || !options.resume.trim()) throw new VerifySetupError("options", "empty-key");
    if (options.effect !== undefined) throw new VerifySetupError("options", "--resume");
  }
  const config: ResolvedConfig = await loadConfig(options.root);
  const set = options.set ?? "pr";
  const all = [...listStories(config.root), ...listPages(config)];
  const changed = options.changed || options.base || (options.quick && !options.targets?.length) ? changedFiles(config.root, options.base) : undefined;
  const own = options.effect === undefined ? all : effectTargets(all, options.effect);
  if (options.effect !== undefined && !own.length) throw new VerifySetupError("no-effect", effectFileName(options.effect));
  const missing = options.targets?.filter(name => !selectTargets(own, { targets: [name] }).length);
  if (missing?.length) throw new VerifySetupError("no-targets", missing.join(" "));
  const selectedCase = caseId && caseLinks(config, own.map(t => t.id), [], { plan: true, caseId })[0];
  const probes = selectedCase ? selectedCase.checks?.filter(c => c.validator === "case-probe") ?? [] : [];
  const keyboard = selectedCase && selectedCase.kind === "keyboard" ? selectedCase : undefined;
  const caseTargets = keyboard ? keyboard.targets : probes.flatMap(c => c.targets);
  if (caseId && !caseTargets.length) throw new VerifySetupError("no-targets", "--case " + caseId);
  const named = selectTargets(own, { targets: caseId ? caseTargets : options.targets });
  const scope = changed ? changedScope(config, named, changed) : undefined;
  const targets = scope && changed && !scope.shared && !scope.review.length
    ? limitStoryEdit(config.root, scope.selected, changed, options.base) : scope?.selected ?? named;
  if (!targets.length && !(planning && changed)) throw new VerifySetupError("no-targets", [...(options.targets ?? []), ...(changed ? ["--changed"] : [])].join(" "));
  // An effect is looked at under the filmstrip's conditions: the default, dark, reduced motion, a phone.
  const only = keyboard ? ["input:keyboard"] : caseId ? [...new Set(probes.flatMap(c => expectedLabels(caseId, c)))] :
    options.conditions ?? (options.effect === undefined || options.stress ? undefined : Object.keys(FILMSTRIP_CONDITIONS));

  const matrix = await loadMatrix(config.systemDir);
  const { conditions, notChecked } = planConditions(matrix, set, options.stress, only);
  const quick = !!options.quick && !scope?.shared && !scope?.review.length;
  const requested = conditions.filter(c => {
    if (only) return only.includes(c.label);
    if (!quick || c.only || matrix.locked?.includes(c.label) ||
        ["baseline", "viewport:360 input:touch", "lang:ko", "contrast:high", "browserZoom:2", "viewport:320", "input:keyboard"].includes(c.label)) return true;
    notChecked.push(c.label + " (--quick)");
    return false;
  });
  const unknown = only?.filter(label => !conditions.some(c => c.label === label));
  if (unknown?.length || !requested.length) throw new VerifySetupError("no-conditions", (unknown ?? []).join(", "));
  return { config, set, all, targets, scope, changed, only, conditions, requested, notChecked, quick, pages: pageTargets(config, targets) };
}

// Cross-stage reuse needs an explicit identity for external services and fixtures.
// Check dependencies even on direct targeting, where --changed was not requested.
function developmentHistory(options: VerifyOptions, config: ResolvedConfig, evidence: string, targets: StoryEntry[],
  requested: Condition[], playwright: Playwright, links: ReturnType<typeof caseLinks>, uncertain: boolean,
  initialStamp?: string | null) {
  if (!options.reuse) return;
  const files = [...new Set([...targets.map(t => t.file), config.preview.setup, config.preview.viteConfig]
    .filter((f): f is string => !!f).map(f => toPosix(relative(config.root, resolve(config.root, f)))))];
  if (uncertain || initialStamp === null || sourceGraph(config.root, files, [], componentAliases(config.components)).review.length) return;
  const specs = new Map<string, string>();
  for (const c of requested) {
    const path = playwright[c.engine].executablePath();
    if (!existsSync(path)) continue;
    const { size, mtimeMs } = statSync(path);
    specs.set(c.label, JSON.stringify([c, path, size, mtimeMs]));
  }
  const fingerprint = (source = evidenceStamp(config)) => source && sha256(JSON.stringify({
    source,
    port: options.port, effectOrigins: config.raw.effectOrigins, effectBudget: config.raw.effectBudget,
    budgetRule: config.drift.rules?.["effect-page-budget"], registry: config.components.registry,
  }));
  try {
    const stamp = fingerprint(initialStamp);
    if (!stamp) return;
    const checks = new Map(targets.map(({ id }) => [id, JSON.stringify(checksForTarget(links, id))]));
    const history = verificationHistory(evidence, OUTPUT_DIR, options.reuse, stamp, specs, checks);
    return { history, stamp, fingerprint };
  } catch {
    // Local links and unreadable inputs can make the fingerprint incomplete.
    return;
  }
}

function storyHints(root: string) {
  const files = new Map<string, Map<string, string[]>>();
  return ({ id, file, name }: StoryEntry) => {
    if (id.startsWith("page:")) return [];
    if (!files.has(file)) files.set(file, storyConditionHints(file, readFileSync(join(root, file), "utf8")));
    return files.get(file)!.get(name);
  };
}

/** Live WebGL scenes share the browser's GPU process. A heavy shader in another
 * tab can starve hit testing even on a cheap scene. Serialize their baseline
 * interactions, just as we already isolate still timings. Hints only affect
 * scheduling. The rendered page still determines which checks run. */
export function renderQueue<T>(root: string) {
  const hints = storyHints(root);
  let last: Promise<T> | undefined;
  return (target: StoryEntry, label: string, render: () => Promise<T>) => {
    if (label !== "baseline" || hints(target)?.includes(IMMERSIVE) === false) return render();
    last = last ? last.then(render) : render();
    return last;
  };
}

/** Estimate before launching browsers. Never import a story or trust hints as execution evidence. */
export async function planVerify(options: VerifyOptions) {
  const { config, all, targets, scope, changed, conditions, requested, notChecked, set, quick, pages } = await prepareVerify(options, true);
  const hints = storyHints(config.root);
  const unknown: string[] = [];
  let estimatedRuns = 0, rawBytes = 0;
  const rows = targets.map(target => {
    const { id } = target;
    const tags = hints(target);
    if (!tags) unknown.push(id);
    const conditions = requested.filter(c => c.only === PAGE_TAG ? pages.has(id) : !c.only || !tags || tags.includes(c.only));
    estimatedRuns += conditions.length;
    for (const c of conditions) rawBytes += c.viewport * (c.height ?? viewportHeight(c.viewport)) * c.deviceScale ** 2 * 4;
    return { id, conditions: conditions.map(c => c.label) };
  });
  // Sample only the verifier's own directory. PNG sizes vary with page height and content.
  const samples: number[] = [];
  const cache = join(config.root, OUTPUT_DIR);
  if (existsSync(cache)) {
    for (const folder of readdirSync(cache, { withFileTypes: true })) {
      if (!folder.isDirectory()) continue;
      for (const f of readdirSync(join(cache, folder.name), { withFileTypes: true })) {
        if (f.isFile() && f.name.endsWith(".png")) samples.push(statSync(join(cache, folder.name, f.name)).size);
        if (samples.length >= 128) break;
      }
      if (samples.length >= 128) break;
    }
  }
  const estimatedPngBytes = samples.length ? Math.ceil(estimatedRuns * samples.reduce((a, b) => a + b, 0) / samples.length) : null;
  const links = caseLinks(config, rows.map(r => r.id), changed, { plan: true, caseId: options.caseId });
  let estimatedReuse = 0;
  if (options.reuse && rows.length) {
    const pw = await loadPlaywright(config.root).catch(() => undefined);
    const development = pw && developmentHistory(options, config, config.root, targets, requested, pw, links, !!scope?.review.length);
    if (development) {
      const folders = evidenceNames(all.map(t => t.id)), names = evidenceNames(conditions.map(c => c.label));
      for (const row of rows) for (const label of row.conditions) {
        if (development.history.lookup(row.id, label, folders.get(row.id) + "/" + names.get(label) + ".png",
          checksForTarget(links, row.id, label))) estimatedReuse++;
      }
    } else notChecked.push("--reuse (unresolved inputs or browser)");
  }
  const selection = options.caseId ? "case" : scope?.shared ? "shared" : scope?.review.length ? "uncertain" :
    !targets.length ? "no-previews" : scope && scope.selected.length > targets.length ? "isolated-export" : scope ? "affected" : "requested";
  return { plan: true, caseId: options.caseId, set, quick, stress: !!options.stress, available: all.length, selected: targets.length,
    selection, estimatedReuse, estimatedFresh: estimatedRuns - estimatedReuse,
    shared: !!scope?.shared, review: scope?.review ?? [], notChecked, unknown, targets: rows, caseLinks: links, estimatedRuns,
    rawViewportBytes: rawBytes, estimatedPngBytes, pngSamples: samples.length };
}

export function runVerify(options: VerifyOptions): Promise<VerifyReport> {
  return verifyInto(options);
}

type LinkedCheck = VerificationCheck & { caseId: string; local?: boolean };
function checksForTarget(links: ReturnType<typeof caseLinks>, target: string, label?: string): LinkedCheck[] {
  return links.flatMap(link => (link.checks ?? [])
    .filter(check => check.validator === "case-probe" && check.targets.includes(target) &&
      (!label || expectedLabels(link.id, check).includes(label)))
    .map(check => ({ ...check, targets: [target], caseId: link.id, local: link.localTargets?.includes(target) })));
}

/** Browser tests use an empty private directory so they never replace a user's last report. */
export async function verifyInto(options: VerifyOptions, evidenceRoot?: string): Promise<VerifyReport> {
  const { config, set, all, targets, scope, changed, only, conditions, requested, notChecked, quick, pages } = await prepareVerify(options);
  const initialStamp = options.reuse ? evidenceStamp(config) ?? null : undefined;
  const links = caseLinks(config, targets.map(t => t.id), changed, { stamp: initialStamp, caseId: options.caseId });
  const playwright = await loadPlaywright(config.root);
  const engines = [...new Set<Condition["engine"]>(["chromium", ...requested.map((c) => c.engine)])];
  const installed = engines.filter((engine) => existsSync(playwright[engine].executablePath()));
  if (!installed.includes("chromium")) throw new VerifySetupError("browser", "chromium");
  for (const engine of engines) if (!installed.includes(engine)) notChecked.push(`engine:${engine} (not installed)`);
  const runnable = requested.filter(c => installed.includes(c.engine));
  if (!runnable.length) throw new VerifySetupError("no-conditions", only?.join(", "));

  const evidence = evidenceRoot ?? config.root;
  const development = developmentHistory(options, config, evidence, targets, requested, playwright, links, !!scope?.review.length, initialStamp);
  if (options.reuse && !development) notChecked.push("--reuse (unresolved inputs)");
  const fingerprint = development?.fingerprint ?? (() => verificationFingerprint(config, {
    set, quick, effectOrigins: config.raw.effectOrigins, effectBudget: config.raw.effectBudget, budgetRule: config.drift.rules?.["effect-page-budget"], stress: options.stress, targets: targets.map(t => t.id), requested, installed,
    port: options.port, caseId: options.caseId,
  }, installed.map(e => playwright[e].executablePath())));
  const stamp = development?.stamp ?? (options.resume ? fingerprint() : undefined);
  const destination = options.caseId ? ".pottery/cache/verify-case/" + options.caseId : OUTPUT_DIR;
  const history = development?.history ?? verificationHistory(evidence, destination, options.resume, stamp);
  const out = history.output;
  const browsers = new Map<string, Promise<PwBrowser>>();
  // Emulating a device scale does not reach `devicePixelContentBoxSize`, which canvases size themselves by: Chromium has to start with it.
  const browserFor = ({ engine, deviceScale }: Pick<Condition, "engine" | "deviceScale">) => {
    const scale = engine === "chromium" ? deviceScale : 1;
    const key = `${engine} ${scale}`;
    if (!browsers.has(key)) {
      const args = ["--force-color-profile=srgb", ...(scale === 1 ? [] : [`--force-device-scale-factor=${scale}`])];
      browsers.set(key, playwright[engine].launch(engine === "chromium" ? { args } : {}));
    }
    return browsers.get(key)!;
  };
  let server: Awaited<ReturnType<typeof startPreviewServer>> | undefined;
  let ready: Promise<void> | undefined;
  let baseUrl = "";
  // A complete checkpoint must not launch browsers or warm Vite. Share one startup on concurrent misses.
  const start = () => ready ??= (async () => {
    for (const engine of installed) await browserFor({ engine, deviceScale: 1 });
    server = await startPreviewServer(config, options.port ?? 4180, [], { live: false });
    baseUrl = `http://127.0.0.1:${(server.httpServer?.address() as AddressInfo).port}`;
  })();
  try {
    if (!stamp) await start();
    // Conditions limited to a tag run once a story's first run has shown it carries the tag.
    const always = runnable.filter((c) => !c.only);
    const tagged = runnable.filter((c) => c.only);
    const jobs = targets.flatMap((target) => always.map((condition, i) => ({ target, condition, first: i === 0 })));
    // A targeted recheck can request just a tagged condition. Discover its stories
    // without running a baseline audit or counting untagged stories as checked.
    const declared = new Map<string, string[]>();
    const own = (target: StoryEntry) => (pages.has(target.id) ? [PAGE_TAG] : []);
    const probe = tagged[0];
    const folders = evidenceNames(all.map(t => t.id));
    const files = evidenceNames(conditions.map(c => c.label));
    if (!always.length && probe) {
      const matches = await pool(targets, 3, async (target) => {
        // A retained run already observed the runtime tags for this same target.
        for (const condition of tagged) {
          const suffix = folders.get(target.id) + "/" + files.get(condition.label) + ".png";
          const hit = history.lookup(target.id, condition.label, suffix, checksForTarget(links, target.id, condition.label));
          if (hit) {
            const tags = [...hit.tags, ...own(target)];
            declared.set(target.id, tags);
            return tagged.filter(c => tags.includes(c.only!)).map(condition => ({ target, condition, first: false }));
          }
        }
        await start();
        const context = await contextFor(await browserFor(probe), probe);
        try {
          const page = await context.newPage();
          await storyOpener(baseUrl, target, probe, true).open(page);
          const tags = [...await readTags(page), ...own(target)];
          declared.set(target.id, tags);
          return tagged.filter((c) => tags.includes(c.only!)).map((condition) => ({ target, condition, first: false }));
        } finally {
          await context.close();
        }
      });
      jobs.push(...matches.flat());
    }
    if (!jobs.length) throw new VerifySetupError("no-conditions", runnable.map(c => c.label).join(", "));
    const priority = (job: typeof jobs[number]) => history.priority(job.target.id, job.condition.label, job.first);
    jobs.sort((a, b) => priority(a) - priority(b));
    let done = 0;
    // A selection matching no tagged stories must leave the last usable evidence intact.
    if (!evidenceRoot && !stamp) rmSync(join(evidence, out), { recursive: true, force: true });
    let total = jobs.length;
    let compact: string | undefined;
    const compactCss = () => {
      if (compact !== undefined) return compact;
      const source = readProjectTokens(config.systemDir, config);
      source.seeds.density = "compact";
      return compact = previewCss(generateTokens(source));
    };
    const schedule = renderQueue<RunResult>(config.root);
    const results = await pool(jobs, 3, async ({ target, condition, first }, queue) => {
      const suffix = `${folders.get(target.id)}/${files.get(condition.label)}.png`;
      const checks = checksForTarget(links, target.id, condition.label);
      const cached = history.lookup(target.id, condition.label, suffix, checks);
      if (!cached) await start();
      const result: RunResult = cached ?? await schedule(target, condition.label, async () =>
        runOne(await browserFor(condition), baseUrl, target, condition, AXE_PATH, out + "/" + suffix, evidence, compactCss, config, playwright.chromium, checks));
      if (!cached) history.record(result.run, result.tags);
      if (first) {
        const tags = [...result.tags, ...own(target)];
        declared.set(target.id, tags);
        for (const extra of tagged.filter((c) => tags.includes(c.only!))) {
          queue({ target, condition: extra, first: false }, history.priority(target.id, extra.label, false) === 0);
          total++;
        }
      }
      if (!cached) options.onRender?.(structuredClone(result.run));
      options.onProgress?.(++done, total);
      return { ...result, order: [targets.indexOf(target), runnable.indexOf(condition)] };
    });
    results.sort((a, b) => a.order[0] - b.order[0] || a.order[1] - b.order[1]);
    // One story at a time: the default row measures frame times.
    for (const result of results.filter((r) => r.stillsLater)) {
      const target = targets.find((t) => t.id === result.run.target)!;
      const condition = runnable.find((c) => c.label === result.run.condition)!;
      await runStills(await browserFor(condition), baseUrl, target, condition, result);
    }
    if (stamp && fingerprint() !== stamp) {
      history.invalidate();
      throw new VerifySetupError("inputs");
    }
    const runs = results.map((r) => r.run);
    for (const run of runs) {
      for (const check of checksForTarget(links, run.target)) {
        if (!expectedLabels(check.caseId, check).includes(run.condition)) continue;
        const result = run.caseResults?.find(r => r.checkId === check.id);
        if (!result || result.status === "unavailable") {
          notChecked.push([check.id, run.target, run.condition, result?.actual].filter(Boolean).join(" · "));
        }
      }
    }
    const coverage = coverageFor(all, targets, requested, runs, declared, installed, scope?.review, scope?.shared);
    for (const c of tagged) {
      const missed = targets.length - runs.filter(r => r.condition === c.label).length;
      if (missed) notChecked.push(`${c.label} (${missed}/${targets.length} without ${c.only})`);
    }
    const findings = runs.flatMap((r) => r.findings);
    // One filmstrip per immersive story, from the rows its runs captured.
    const filmstrips: VerifyReport["filmstrips"] = [];
    for (const target of targets) {
      const rows = results.filter((r) => r.run.target === target.id).flatMap((r) => [r.filmstrip, r.transition].filter((x): x is FilmstripRow => !!x));
      if (!rows.length) continue;
      const dir = `${stamp || options.caseId ? out + "/filmstrips" : FILMSTRIP_DIR}/${folders.get(target.id)}`;
      if (!evidenceRoot) rmSync(join(evidence, dir), { recursive: true, force: true });
      mkdirSync(join(evidence, dir), { recursive: true });
      const { image, json } = assembleFilmstrip(target.id, rows);
      writeFileSync(join(evidence, dir, "filmstrip.png"), encodePng(image));
      writeFileSync(join(evidence, dir, "filmstrip.json"), `${JSON.stringify(json, null, 2)}\n`);
      const samples = json.frames.flatMap(({ condition, pointer, time, progress, canvases }) =>
        condition === "default" && !pointer && canvases?.length ? [{ time, progress, canvases }] : []);
      filmstrips.push({ target: target.id, png: `${dir}/filmstrip.png`, json: `${dir}/filmstrip.json`, measured: json.measured, ...(samples.length && { samples }) });
    }
    const report: VerifyReport = {
      caseLinks: links,
      ...(options.caseId && { caseId: options.caseId }),
      root: evidence,
      set,
      ...(options.stress ? { stress: true as const } : {}),
      ...(quick ? { quick: true as const } : {}),
      ...(options.resume || options.reuse ? { reuse: { rendered: runs.filter(r => !r.reused).length, reused: runs.filter(r => r.reused).length } } : {}),
      ...(options.effect === undefined ? {} : { effect: effectFileName(options.effect) }),
      conditions: always.map((c) => c.label),
      onlyFor: Object.fromEntries([...new Set(tagged.map((c) => c.only!))].map((tag) => [tag, tagged.filter((c) => c.only === tag).map((c) => c.label)])),
      notChecked,
      targets: targets.map((t) => t.id),
      coverage,
      runs,
      filmstrips,
      output: out,
      summary: {
        targets: targets.length,
        runs: runs.length,
        ...(runs.some(r => r.observations) && { observations: runs.reduce((n, r) => n + (r.observations?.length ?? 0), 0) }),
        errors: findings.filter((f) => f.severity === "error").length,
        warnings: findings.filter((f) => f.severity === "warn").length,
      },
    };
    mkdirSync(join(evidence, out), { recursive: true });
    writeFileSync(join(evidence, out, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
    saveVerification(evidence, runs, runnable, report.caseLinks, options.caseId);
    return report;
  } finally {
    const closed = await Promise.allSettled([server?.close(), ...Array.from(browsers.values(), browser => browser.then(b => b.close()))]);
    const failure = closed.find(result => result.status === "rejected");
    if (failure) throw failure.reason;
  }
}
