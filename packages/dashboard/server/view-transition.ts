import { t } from "./messages.js";
import type { PwPage, VerifyFinding } from "./verify.js";

/**
 * View transitions (`document.startViewTransition`, which React's `<ViewTransition>` calls too). A screenshot
 * after a flow shows the page once the transition is over; what happens on the way is recorded here, from
 * the transition's own promises and animations, so nothing has to be caught in the act.
 */

/** One animation on a transition's pseudo-element, as it stood when the transition became ready. */
export interface TransitionAnimation {
  /** `::view-transition-group(root)`, `::view-transition-new(card)`, … */
  pseudo: string;
  name: string;
  /** Delay plus duration over its iterations, in ms. */
  endMs: number;
  /** Its keyframes change where the element is or how large: transform, translate, scale, rotate, width, height. */
  moves: boolean;
}

/** One call to `document.startViewTransition`. */
export interface TransitionRecord {
  /** Its animations were read (the `ready` promise fulfilled). */
  ready: boolean;
  /** `finished` settled: the pseudo-elements are gone. */
  done: boolean;
  /** Why it did not run: `AbortError` (skipped), `InvalidStateError` (two elements with one view-transition-name), … */
  error: { name: string; message: string } | null;
  animations: TransitionAnimation[];
}

/**
 * Wraps `document.startViewTransition` before the page's first script and keeps a record of every call on
 * `window.__POTTERY_VT__`. With `window.__POTTERY_VT_HOLD__` set, the first transition is paused the moment
 * it is ready and handed out on `window.__POTTERY_VT_HELD__` (`seek(share)`, `release()`), for stills of it.
 */
export const WATCH_TRANSITIONS = `(() => {
  const log = (window.__POTTERY_VT__ = []);
  const native = Document.prototype.startViewTransition;
  if (typeof native !== "function") return;
  const numbers = (v, none) => (v === undefined || v === "none" ? none : (String(v).match(/-?\\d*\\.?\\d+(?:e-?\\d+)?/g) || []).map(Number));
  const matrix = (v) => { try { const m = new DOMMatrixReadOnly(v === undefined || v === "none" ? "" : v); return [m.a, m.b, m.c, m.d, m.e, m.f]; } catch { return [String(v)]; } };
  const same = (a, b, slack) => a.length === b.length && a.every((x, i) => (typeof x === "number" ? Math.abs(x - b[i]) <= slack(i) : x === b[i]));
  // Whether the keyframes change geometry: an offset of 0px is no movement, nor is a group that stays in place.
  const moves = (frames) => {
    const first = frames[0], last = frames[frames.length - 1];
    if (!first || !last) return false;
    const differ = (read, slack) => frames.some((k) => !same(read(k), read(first), slack)) || !same(read(first), read(last), slack);
    return (
      differ((k) => matrix(k.transform), (i) => (i >= 4 ? 0.5 : 0.001)) ||
      differ((k) => numbers(k.translate, [0, 0]).concat(0).slice(0, 2), () => 0.5) ||
      differ((k) => numbers(k.scale, [1, 1]).concat(numbers(k.scale, [1, 1])).slice(0, 2), () => 0.001) ||
      differ((k) => numbers(k.rotate, [0]).slice(-1), () => 0.01) ||
      differ((k) => numbers(k.width, []), () => 0.5) ||
      differ((k) => numbers(k.height, []), () => 0.5)
    );
  };
  const running = () => document.getAnimations().filter((a) => a.effect && typeof a.effect.pseudoElement === "string" && a.effect.pseudoElement.startsWith("::view-transition"));
  Document.prototype.startViewTransition = function (...args) {
    const entry = { ready: false, done: false, error: null, animations: [] };
    log.push(entry);
    const vt = native.apply(this, args);
    vt.ready.then(
      () => {
        const list = running();
        entry.ready = true;
        entry.animations = list.map((a) => {
          let frames = [];
          try { frames = a.effect.getKeyframes(); } catch {}
          const timing = a.effect.getComputedTiming();
          return { pseudo: a.effect.pseudoElement, name: a.animationName || a.id || "", endMs: Number.isFinite(timing.endTime) ? Number(timing.endTime) : Number(timing.delay || 0) + Number(timing.duration || 0), moves: moves(frames) };
        });
        if (window.__POTTERY_VT_HOLD__ && !window.__POTTERY_VT_HELD__) {
          for (const a of list) a.pause();
          window.__POTTERY_VT_HELD__ = {
            seek: (share) => { for (const a of list) a.currentTime = Number(a.effect.getComputedTiming().endTime) * share; },
            release: () => { for (const a of list) { try { a.finish(); } catch {} } },
          };
        }
      },
      (e) => { entry.error = { name: String((e && e.name) || "Error"), message: String((e && e.message) || e) }; },
    );
    vt.finished.then(() => { entry.done = true; }, () => { entry.done = true; });
    return vt;
  };
})();`;

/** Waits (bounded) until every transition the page started is over, and returns their records. */
export async function readTransitions(page: Pick<PwPage, "evaluate" | "waitForFunction">, timeout = TRANSITION_END_MS): Promise<TransitionRecord[]> {
  if (!(await page.evaluate<number>("(window.__POTTERY_VT__ || []).length"))) return [];
  await page.waitForFunction("(window.__POTTERY_VT__ || []).every((e) => e.done)", null, { timeout }).catch(() => undefined);
  return page.evaluate<TransitionRecord[]>("window.__POTTERY_VT__");
}

/** A transition still on screen after this long keeps its pseudo-elements over the page, which takes every click. */
export const TRANSITION_END_MS = 5_000;
/** How much longer than `duration-slow` a transition may run. */
export const TRANSITION_SLACK_MS = 100;

/** `--transition-duration-slow` as the page resolves it, in ms; 300 when the page has no such token. Runs in the page. */
const SLOW_MS = `(() => { const v = getComputedStyle(document.documentElement).getPropertyValue("--transition-duration-slow").trim(); const n = parseFloat(v); return Number.isFinite(n) ? (/ms$/.test(v) ? n : /s$/.test(v) ? n * 1000 : n) : 300; })()`;

/**
 * Where focus is once the transition is over: null when it is on something a person can see. After a route
 * change the element that had focus is gone; focus left on `<body>` sends a keyboard user back to the top.
 * Runs in the page (the checks on a covered element follow WCAG 2.4.11).
 */
const FOCUS_AFTER = `(() => {
  const el = document.activeElement;
  if (!el || el === document.body || el === document.documentElement) return "body";
  const r = el.getBoundingClientRect();
  if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return "out of view";
  if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return "not visible";
  const pts = [[.5,.5],[.15,.15],[.85,.15],[.15,.85],[.85,.85]].map(([x, y]) => [Math.min(Math.max(r.left + r.width * x, 0), innerWidth - 1), Math.min(Math.max(r.top + r.height * y, 0), innerHeight - 1)]);
  const covered = pts.filter(([x, y]) => { const hit = document.elementFromPoint(x, y); return !(hit && (hit === el || el.contains(hit) || hit.contains(el))); });
  if (covered.length === pts.length) { const hit = document.elementFromPoint(pts[0][0], pts[0][1]); return "covered by " + (hit ? hit.tagName.toLowerCase() : "nothing"); }
  return null;
})()`;

export interface TransitionContext {
  /** Reduced motion is asked for, by the media query or by `<html data-motion="reduce">`. */
  reduced: boolean;
  /** The page's `duration-slow`, in ms. */
  slowMs: number;
  /** Where focus is afterwards (`FOCUS_AFTER`); null when it is fine. */
  focus: string | null;
}

/** Reduced motion as the page has it: the system setting, or the page's own `data-motion="reduce"` on `<html>` (the only place a transition's pseudo-elements inherit from). */
const REDUCED = `matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.getAttribute("data-motion") === "reduce"`;

/** What the page says about itself once its transitions are over. */
export async function transitionContext(page: Pick<PwPage, "evaluate">): Promise<TransitionContext> {
  return { reduced: await page.evaluate<boolean>(REDUCED), slowMs: await page.evaluate<number>(SLOW_MS), focus: await page.evaluate<string | null>(FOCUS_AFTER) };
}

const unique = <T>(xs: T[]) => [...new Set(xs)];

/**
 * Findings over the transitions of one run: one that never ends, one the browser refused (two elements with
 * one name), movement under reduced motion, focus left nowhere a person can see, and one longer than
 * `duration-slow` plus the slack (by its animations' own timing, not by a clock).
 */
export function transitionFindings(records: TransitionRecord[], context: TransitionContext): VerifyFinding[] {
  if (!records.length) return [];
  const m = t().verify;
  const out: VerifyFinding[] = [];
  const add = (severity: "error" | "warn", message: string, nodes?: string[]) => out.push({ kind: "view-transition", severity, message, ...(nodes?.length ? { nodes } : {}) });
  const stuck = records.filter((r) => !r.done);
  if (stuck.length) add("error", m.vtNeverEnds(TRANSITION_END_MS / 1000));
  // A skipped transition (AbortError) is the page's own choice: the DOM changed without it.
  for (const message of unique(records.filter((r) => r.error && r.error.name !== "AbortError").map((r) => `${r.error!.name}: ${r.error!.message}`))) add("error", m.vtRefused(message));
  const ran = records.filter((r) => r.ready);
  if (context.reduced) {
    const moving = unique(ran.flatMap((r) => r.animations.filter((a) => a.moves && a.endMs > 0).map((a) => a.pseudo)));
    if (moving.length) add("error", m.vtMoves, moving);
  }
  // Only once everything is over: until then the old page's focus may still be in place.
  if (!stuck.length && context.focus) add("error", context.focus === "body" ? m.vtFocusLost : m.vtFocusHidden(context.focus));
  const longest = Math.max(0, ...ran.flatMap((r) => r.animations.map((a) => a.endMs)));
  const limit = context.slowMs + TRANSITION_SLACK_MS;
  if (longest > limit) add("warn", m.vtLong(Math.round(longest), Math.round(context.slowMs), TRANSITION_SLACK_MS), unique(ran.flatMap((r) => r.animations.filter((a) => a.endMs > limit).map((a) => a.pseudo))));
  return out;
}
