import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { loadConfig, toPosix, type ResolvedConfig } from "@ptry/core";
import { t } from "./messages.js";
import { listPages, listStories, PREVIEW_PATH, startPreviewServer, type StoryEntry } from "./preview.js";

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
  input: "mouse" | "touch";
  colorScheme: "light" | "dark";
  contrast: "regular" | "high";
  textScale: number;
  /** `pseudo`: sample() text accented and padded to the length a translation may reach. */
  lang: "en" | "ko" | "pseudo";
  motion: "full" | "reduce";
  engine: "chromium" | "webkit" | "firefox";
}

export interface VerifyFinding {
  kind: "render" | "exception" | "console" | "axe" | "overflow" | "clipped" | "flow";
  severity: "error" | "warn";
  message: string;
  /** axe rule id. */
  rule?: string;
  /** Selectors of the elements involved. */
  nodes?: string[];
}

export interface VerifyRun {
  target: string;
  file: string;
  condition: string;
  /** Relative to the project root. */
  screenshot: string;
  findings: VerifyFinding[];
}

export interface VerifyReport {
  root: string;
  set: VerifySet;
  conditions: string[];
  /** Axes in the matrix this release cannot run yet; a report must not claim them. */
  notChecked: string[];
  targets: string[];
  runs: VerifyRun[];
  /** Folder with the screenshots and report.json, relative to the project root. */
  output: string;
  summary: { targets: number; runs: number; errors: number; warnings: number };
}

export interface VerifyOptions {
  root: string;
  /** Story ids (`file::Export`), page ids (`page:file::Export`), files or folders. Empty: everything. */
  targets?: string[];
  /** Only targets next to uncommitted changes (and, with `base`, changes since that ref). */
  changed?: boolean;
  base?: string;
  set?: VerifySet;
  /** Preview server port to start from; it moves to a free one when taken. */
  port?: number;
  onProgress?: (done: number, total: number) => void;
}

/** Why verify could not start; the CLI turns it into a message in the user's language. */
export class VerifySetupError extends Error {
  constructor(
    readonly reason: "playwright" | "browser" | "git" | "no-targets",
    readonly detail = "",
  ) {
    super(`${reason}${detail ? `: ${detail}` : ""}`);
  }
}

export const OUTPUT_DIR = ".pottery/cache/verify";

/** Used when the design system has no devices.ts. Same shape and the same locked conditions. */
export const DEFAULT_MATRIX: DeviceMatrix = {
  baseline: { viewport: 1280, input: "mouse", colorScheme: "light", contrast: "regular", density: "regular", textScale: 1, engine: "chromium", network: "normal" },
  oneAxis: [{ viewport: 360, input: "touch" }, { viewport: 768, input: "touch" }, { colorScheme: "dark" }, { contrast: "high" }, { textScale: 2 }, { input: "keyboard" }],
  overlaps: [{ viewport: 360, input: "touch", textScale: 2 }, { colorScheme: "dark", contrast: "high" }],
  locked: ["contrast:high", "textScale:2", "input:keyboard"],
  sets: { pr: { engines: ["chromium"], scope: "affected" }, full: { engines: ["chromium", "webkit", "firefox"], scope: "all" } },
};

/**
 * Axes Pottery adds to the matrix: every target is also seen in Korean, pseudo-translated (text grown to
 * what a translation may reach, so cut-off and overflowing text shows before anyone translates) and
 * with reduced motion.
 */
const POTTERY_AXES: Record<string, string>[] = [{ lang: "ko" }, { lang: "pseudo" }, { motion: "reduce" }];

/** Axis values this release renders. Anything else in the matrix is reported as not checked. */
const SUPPORTED: Record<string, (value: string | number) => boolean> = {
  viewport: (v) => typeof v === "number" && v > 0,
  input: (v) => v === "mouse" || v === "touch",
  colorScheme: (v) => v === "light" || v === "dark",
  contrast: (v) => v === "regular" || v === "high",
  textScale: (v) => typeof v === "number" && v > 0,
  lang: (v) => v === "en" || v === "ko" || v === "pseudo",
  motion: (v) => v === "full" || v === "reduce",
  engine: (v) => v === "chromium" || v === "webkit" || v === "firefox",
  // At their baseline value these change nothing, so a condition may carry them.
  density: (v) => v === "regular",
  network: (v) => v === "normal",
};

const axisLabel = (axes: Record<string, string | number>) =>
  Object.entries(axes)
    .filter(([k]) => k !== "only")
    .map(([k, v]) => `${k}:${v}`)
    .join(" ");

/**
 * The runs for a set: the baseline, each one-axis change, Pottery's own axes, and for `full` the
 * overlaps and the baseline in each further engine. Conditions this release cannot render (keyboard
 * input, a slow network, compact density) and entries limited to some targets (`only`) are returned in
 * `notChecked` instead, so a report never claims them.
 */
export function planConditions(matrix: DeviceMatrix, set: VerifySet): { conditions: Condition[]; notChecked: string[] } {
  const base: Record<string, string | number> = { lang: "en", motion: "full", ...matrix.baseline };
  const conditions: Condition[] = [];
  const notChecked: string[] = [];
  const add = (axes: Record<string, string | number>) => {
    const label = axisLabel(axes);
    if ("only" in axes) return void notChecked.push(`${label} (${axes.only})`);
    const merged = { ...base, ...axes };
    const unsupported = Object.entries(merged).filter(([k, v]) => !SUPPORTED[k]?.(v));
    if (unsupported.length) return void notChecked.push(label || "baseline");
    conditions.push({ label: label || "baseline", ...(merged as Omit<Condition, "label">) });
  };
  add({});
  for (const axes of [...matrix.oneAxis, ...POTTERY_AXES]) add(axes);
  if (set === "full") {
    for (const axes of matrix.overlaps ?? []) add(axes);
    const engines = matrix.sets?.full?.engines ?? ["chromium"];
    for (const engine of engines) if (engine !== base.engine) add({ engine });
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
  const lines = [
    git("diff", "--name-only", "--relative", "HEAD"),
    git("ls-files", "--others", "--exclude-standard"),
    ...(base ? [git("diff", "--name-only", "--relative", `${base}...HEAD`)] : []),
  ];
  return [...new Set(lines.flatMap((l) => l.split(/\r?\n/)).map((l) => l.trim()).filter(Boolean))];
}

/**
 * Targets named on the command line (an id, a file, or a folder), or those whose file changed or sits
 * in the folder of a changed file: a component's stories live next to it, a page next to its parts.
 * A page that imports a changed component from elsewhere is not picked up; name it.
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

// Playwright is an optional peer: only projects that run verify install it. The few calls used here are
// typed structurally so the dashboard builds without it.
interface PwPage {
  on(event: "console", fn: (msg: { type(): string; text(): string }) => void): void;
  on(event: "pageerror", fn: (error: Error) => void): void;
  goto(url: string, options: { waitUntil: "load"; timeout: number }): Promise<unknown>;
  waitForFunction(fn: string, arg: unknown, options: { timeout: number }): Promise<unknown>;
  waitForLoadState(state: "networkidle", options: { timeout: number }): Promise<void>;
  evaluate<T>(fn: string): Promise<T>;
  evaluate<T, A>(fn: (arg: A) => T | Promise<T>, arg: A): Promise<T>;
  addScriptTag(options: { path: string }): Promise<unknown>;
  screenshot(options: { path: string; fullPage: boolean }): Promise<unknown>;
  getByRole(role: string, options: { name: string | RegExp }): PwLocator;
  getByLabel(text: string | RegExp): PwLocator;
  keyboard: { press(key: string): Promise<void> };
  mouse: { move(x: number, y: number): Promise<void>; wheel(deltaX: number, deltaY: number): Promise<void> };
}
export interface PwLocator {
  click(options: { timeout: number }): Promise<void>;
  tap(options: { timeout: number }): Promise<void>;
  fill(value: string, options: { timeout: number }): Promise<void>;
  selectOption(value: string, options: { timeout: number }): Promise<unknown>;
  waitFor(options: { state: "visible"; timeout: number }): Promise<void>;
  evaluate<T, A = undefined>(fn: (el: Element, arg: A) => T, arg?: A, options?: { timeout: number }): Promise<T>;
}
interface PwContext {
  newPage(): Promise<PwPage>;
  close(): Promise<void>;
}
interface PwBrowser {
  newContext(options: Record<string, unknown>): Promise<PwContext>;
  close(): Promise<void>;
}
interface PwBrowserType {
  executablePath(): string;
  launch(): Promise<PwBrowser>;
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
const AXE_RUN = `(async () => {
  const result = await window.axe.run(document.body, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    resultTypes: ["violations"],
  });
  return result.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 5).map((n) => n.target.join(" ")) }));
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

/** Elements reaching past the right edge, when the document scrolls sideways. */
const OVERFLOW = `(() => {
  const html = document.documentElement;
  if (html.scrollWidth <= html.clientWidth + 1) return null;
  const width = html.clientWidth;
  const describe = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.getAttribute("data-pottery-name") ? "[" + el.getAttribute("data-pottery-name") + "]" : "");
  const wide = [...document.querySelectorAll("#root *")].filter((el) => el.getBoundingClientRect().right > width + 1);
  const outermost = wide.filter((el) => !wide.includes(el.parentElement));
  return { scrollWidth: html.scrollWidth, width, nodes: outermost.slice(0, 5).map(describe) };
})()`;

/** Text cut off inside its box: a clipped or ellipsized element whose content is wider than it. */
const CLIPPED = `(() => {
  const out = [];
  for (const el of document.querySelectorAll("#root *")) {
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const style = getComputedStyle(el);
    // Visually hidden text (sr-only) is a 1px clipped box on purpose.
    if (el.clientWidth <= 1 || el.clientHeight <= 1 || style.clipPath !== "none" || (style.clip && style.clip !== "auto")) continue;
    if (style.overflowX === "visible" && style.textOverflow !== "ellipsis") continue;
    if (el.scrollWidth <= el.clientWidth + 1) continue;
    out.push(el.tagName.toLowerCase() + (el.getAttribute("data-pottery-name") ? "[" + el.getAttribute("data-pottery-name") + "]" : "") + " “" + el.textContent.trim().slice(0, 40) + "”");
    if (out.length === 5) break;
  }
  return out;
})()`;

/** A name in a flow step: text (a case-insensitive substring, as Playwright matches it) or a RegExp the preview flattened. */
export type FlowName = string | { regex: string; flags: string };
/**
 * Where a `scroll` step goes: the top or bottom, a position in px, a share of the scroll range (stable
 * across viewports and text sizes), or the start of an element found by role and name.
 */
export type ScrollTarget = "top" | "bottom" | { y: number } | { progress: number } | { role: string; name: FlowName };
/** One step of a story's flow, as the preview exposes it (`window.__POTTERY_FLOW__`). */
export type FlowStep =
  | { click: { role: string; name: FlowName } }
  | { fill: { label: FlowName; value: string } }
  | { select: { label: FlowName; option: FlowName } }
  | { press: string }
  | { waitFor: { role: string; name: FlowName } }
  /**
   * `jump` (the default) sets the position at once, so the state is the same every time. `wheel` scrolls
   * with real wheel input and `keyboard` with PageDown, Space, End (and back); either stops with a
   * finding when the page does not move, which is what a scroll hijack looks like. `within` scrolls an
   * element (a dialog's list) instead of the page.
   */
  | { scroll: { to: ScrollTarget; by?: "jump" | "wheel" | "keyboard"; within?: { role: string; name: FlowName } } };

/** How long one step waits for what it acts on. A real screen answers a click well within this. */
export const FLOW_STEP_TIMEOUT = 5_000;

const toName = (name: FlowName): string | RegExp => (typeof name === "string" ? name : new RegExp(name.regex, name.flags));
const showName = (name: FlowName) => (typeof name === "string" ? `“${name}”` : `/${name.regex}/${name.flags}`);

const showTarget = (to: ScrollTarget) =>
  typeof to === "string" ? to : "y" in to ? `y ${to.y}` : "progress" in to ? `${Math.round(to.progress * 100)}%` : `${to.role} ${showName(to.name)}`;

export function describeStep(step: FlowStep): string {
  if ("click" in step) return `click ${step.click.role} ${showName(step.click.name)}`;
  if ("fill" in step) return `fill ${showName(step.fill.label)}`;
  if ("select" in step) return `select ${showName(step.select.option)} in ${showName(step.select.label)}`;
  if ("press" in step) return `press ${step.press}`;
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
      if ("click" in step) {
        const target = page.getByRole(step.click.role, { name: toName(step.click.name) });
        await (touch ? target.tap(options) : target.click(options));
      } else if ("fill" in step) {
        await page.getByLabel(toName(step.fill.label)).fill(step.fill.value, options);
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
const safe =(text: string) => text.replace(/[^a-zA-Z0-9.-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 120) || "_";

async function runOne(browser: PwBrowser, baseUrl: string, target: StoryEntry, condition: Condition, axePath: string, out: string, root: string): Promise<VerifyRun> {
  const context = await browser.newContext({
    viewport: { width: condition.viewport, height: viewportHeight(condition.viewport) },
    hasTouch: condition.input === "touch",
    colorScheme: condition.colorScheme,
    reducedMotion: condition.motion === "reduce" ? "reduce" : "no-preference",
    contrast: condition.contrast === "high" ? "more" : "no-preference",
    locale: condition.lang === "ko" ? "ko-KR" : "en-US",
  });
  const findings: VerifyFinding[] = [];
  const screenshot = `${out}/${safe(target.id)}/${safe(condition.label)}.png`;
  try {
    const page = await context.newPage();
    page.on("console", (msg) => {
      if (msg.type() === "error") findings.push({ kind: "console", severity: "warn", message: msg.text().split("\n")[0].slice(0, 300) });
    });
    page.on("pageerror", (error) => findings.push({ kind: "exception", severity: "error", message: error.message.split("\n")[0].slice(0, 300) }));
    await page.goto(`${baseUrl}${PREVIEW_PATH}?story=${encodeURIComponent(target.id)}&lang=${condition.lang}`, { waitUntil: "load", timeout: 60_000 });
    await page.waitForFunction("document.getElementById('root') && document.getElementById('root').childElementCount > 0", null, { timeout: 30_000 });
    // Browser text size: rem-based tokens scale with the root font size.
    if (condition.textScale !== 1) await page.evaluate(`document.documentElement.style.fontSize = "${condition.textScale * 100}%"`);
    await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => undefined);
    // A story with a flow is checked where its steps lead, not where it starts.
    const flow = await page.evaluate<FlowStep[] | null>("window.__POTTERY_FLOW__ || null");
    if (flow) {
      await page.evaluate(SETTLE);
      const stuck = await runFlow(page, flow, condition.input === "touch");
      if (stuck) findings.push(stuck);
      await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => undefined);
    }
    await page.evaluate(SETTLE);
    const failed = await page.evaluate<string | null>(`(() => { const el = document.querySelector("[data-pottery-error]"); return el ? el.textContent.split("\\n")[0].slice(0, 300) : null; })()`);
    if (failed) findings.push({ kind: "render", severity: "error", message: failed });
    const overflow = await page.evaluate<{ scrollWidth: number; width: number; nodes: string[] } | null>(OVERFLOW);
    if (overflow) findings.push({ kind: "overflow", severity: "error", message: `${overflow.scrollWidth}px > ${overflow.width}px`, nodes: overflow.nodes });
    const clipped = await page.evaluate<string[]>(CLIPPED);
    if (clipped.length) findings.push({ kind: "clipped", severity: "warn", message: "text cut off inside its box", nodes: clipped });
    if (!failed) {
      await page.addScriptTag({ path: axePath });
      const violations = await page.evaluate<{ id: string; impact: string | null; help: string; nodes: string[] }[]>(AXE_RUN);
      for (const v of violations) findings.push({ kind: "axe", severity: v.impact === "critical" || v.impact === "serious" ? "error" : "warn", rule: v.id, message: v.help, nodes: v.nodes });
    }
    mkdirSync(join(root, dirname(screenshot)), { recursive: true });
    await page.screenshot({ path: join(root, screenshot), fullPage: true });
  } catch (error) {
    findings.push({ kind: "render", severity: "error", message: (error instanceof Error ? error.message : String(error)).split("\n")[0].slice(0, 300) });
  } finally {
    await context.close();
  }
  return { target: target.id, file: target.file, condition: condition.label, screenshot, findings };
}

/** Run `count` jobs with at most `limit` at a time, keeping their order. */
async function pool<T>(count: number, limit: number, job: (i: number) => Promise<T>): Promise<T[]> {
  const results: T[] = new Array(count);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, count) }, async () => {
      while (next < count) {
        const i = next++;
        results[i] = await job(i);
      }
    }),
  );
  return results;
}

export async function runVerify(options: VerifyOptions): Promise<VerifyReport> {
  const config: ResolvedConfig = await loadConfig(options.root);
  const set = options.set ?? "pr";
  const all = [...listStories(config.root), ...listPages(config)];
  const changed = options.changed || options.base ? changedFiles(config.root, options.base) : undefined;
  const targets = selectTargets(all, { targets: options.targets, changed });
  if (!targets.length) throw new VerifySetupError("no-targets", [...(options.targets ?? []), ...(changed ? ["--changed"] : [])].join(" "));

  const { conditions, notChecked } = planConditions(await loadMatrix(config.systemDir), set);
  const playwright = await loadPlaywright(config.root);
  const engines = [...new Set(conditions.map((c) => c.engine))];
  const installed = engines.filter((engine) => existsSync(playwright[engine].executablePath()));
  if (!installed.includes("chromium")) throw new VerifySetupError("browser", "chromium");
  for (const engine of engines) if (!installed.includes(engine)) notChecked.push(`engine:${engine} (not installed)`);
  const runnable = conditions.filter((c) => installed.includes(c.engine));

  const out = OUTPUT_DIR;
  rmSync(join(config.root, out), { recursive: true, force: true });
  const browsers = new Map<Condition["engine"], PwBrowser>();
  let server: Awaited<ReturnType<typeof startPreviewServer>> | undefined;
  try {
    for (const engine of installed) browsers.set(engine, await playwright[engine].launch());
    server = await startPreviewServer(config, options.port ?? 4180, []);
    const port = (server.httpServer?.address() as AddressInfo).port;
    const baseUrl = `http://127.0.0.1:${port}`;
    const jobs = targets.flatMap((target) => runnable.map((condition) => ({ target, condition })));
    let done = 0;
    const runs = await pool(jobs.length, 4, async (i) => {
      const { target, condition } = jobs[i];
      const run = await runOne(browsers.get(condition.engine)!, baseUrl, target, condition, AXE_PATH, out, config.root);
      options.onProgress?.(++done, jobs.length);
      return run;
    });
    const findings = runs.flatMap((r) => r.findings);
    const report: VerifyReport = {
      root: config.root,
      set,
      conditions: runnable.map((c) => c.label),
      notChecked,
      targets: targets.map((t) => t.id),
      runs,
      output: out,
      summary: {
        targets: targets.length,
        runs: runs.length,
        errors: findings.filter((f) => f.severity === "error").length,
        warnings: findings.filter((f) => f.severity === "warn").length,
      },
    };
    mkdirSync(join(config.root, out), { recursive: true });
    writeFileSync(join(config.root, out, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
    return report;
  } finally {
    await server?.close();
    for (const browser of browsers.values()) await browser.close();
  }
}
