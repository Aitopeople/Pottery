import * as React from "react";
import { ViewTransition } from "react";
import { flushSync } from "react-dom";

/**
 * The page that leaves fades out in `duration-fast`; the page that arrives fades in and rises
 * `--motion-offset-enter` in `duration-normal` (leaving is shorter than entering, M3). Under reduced motion the
 * offset token is 0, so only the cross-fade is left: opacity is not movement (M6). The view transition's
 * pseudo-elements inherit from `<html>` only, so reduced motion counts here when it is the system setting or
 * `data-motion="reduce"` on `<html>`.
 *
 * A heading that only takes focus to mark where the new page starts (`data-route-focus`) draws no focus ring: it
 * is not a control, and the ring would sit on the page's title after every navigation.
 *
 * `.pottery-route-*` are the classes `<RouteTransition>` gives React's `<ViewTransition>`; the `<html>`
 * attribute scopes the same animation to the whole page for `routeTransition()`.
 */
const CSS = `::view-transition-old(.pottery-route-out),
:root[data-pottery-route-transition]::view-transition-old(root) {
  animation: var(--transition-duration-fast) var(--ease-out) both pottery-route-out;
}
::view-transition-new(.pottery-route-in),
:root[data-pottery-route-transition]::view-transition-new(root) {
  animation: var(--transition-duration-normal) var(--ease-out) both pottery-route-in;
}
[data-route-focus]:focus { outline: none; }
@keyframes pottery-route-out { to { opacity: 0; } }
@keyframes pottery-route-in { from { opacity: 0; translate: 0 var(--motion-offset-enter); } }`;

const STYLE_ID = "pottery-route-transition";

/** Where focus lands after a route change: an element, a selector inside the new page, or a function. */
export type RouteFocus = string | ((page: HTMLElement | null) => HTMLElement | null | undefined);

/**
 * Moves focus to the new page's heading (or what `focus` names), without scrolling: scroll restoration is the
 * router's. An element that is not focusable gets `tabindex="-1"` and `data-route-focus`, which hides its focus
 * ring. With no target, the page itself takes focus.
 */
function land(page: HTMLElement | null, focus: RouteFocus = "h1") {
  const target = typeof focus === "function" ? focus(page) : (page ?? document).querySelector<HTMLElement>(focus);
  const el = target ?? page;
  if (!el) return;
  if (el.tabIndex < 0 && !el.hasAttribute("tabindex")) {
    el.setAttribute("tabindex", "-1");
    el.setAttribute("data-route-focus", "");
  }
  el.focus({ preventScroll: true });
}

export interface RouteTransitionProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The current route (a pathname, a route id). A new key is a new page: the old one leaves, the new one enters. */
  routeKey: string;
  /** Where focus goes after a route change: a selector inside the new page (default `h1`) or a function. */
  focus?: RouteFocus;
}

/**
 * A layout's frame for route content, on React 19.3's `<ViewTransition>`: when `routeKey` changes inside a
 * transition (a router's navigation, or `startTransition`), the old page fades out and the new one fades in
 * and rises a little, and focus moves to the new page's `h1`. The first render keeps focus where it is.
 * A plain `setState` or `flushSync` changes the page without animating, and still moves focus.
 */
export function RouteTransition({ routeKey, focus = "h1", className, children, ...props }: RouteTransitionProps) {
  const page = React.useRef<HTMLDivElement>(null);
  const first = React.useRef(true);
  React.useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    land(page.current, focus);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new route moves focus; a new `focus` prop on the same route does not
  }, [routeKey]);
  return (
    <>
      {/* React 19 hoists this into <head> once. */}
      <style href={STYLE_ID} precedence="default">
        {CSS}
      </style>
      <ViewTransition key={routeKey} default="none" enter="pottery-route-in" exit="pottery-route-out">
        <div ref={page} data-slot="route-transition" data-route={routeKey} className={className} {...props}>
          {children}
        </div>
      </ViewTransition>
    </>
  );
}

const mainHeading = () => document.querySelector<HTMLElement>("main h1") ?? document.querySelector<HTMLElement>("main");

/** Adds the transition's CSS to `<head>` once, for pages that use `routeTransition()` without `<RouteTransition>`. */
function ensureStyles() {
  if (document.querySelector(`style[data-href="${STYLE_ID}"], style#${STYLE_ID}`)) return;
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.append(style);
}

interface StartViewTransition {
  (options: { update: () => void; types?: string[] }): { updateCallbackDone: Promise<void>; finished: Promise<void> };
  (update: () => void): { updateCallbackDone: Promise<void>; finished: Promise<void> };
}

let navigation = 0;

export interface RouteTransitionOptions {
  /** View transition types for CSS (`:active-view-transition-type()`), where the browser supports them. */
  types?: string[];
  /**
   * Where focus goes once the new page is in the DOM. Default: the first `main h1`, else `main`. A selector
   * list matches in document order (`"main h1, main"` would find `main` first), so pass a function to prefer one.
   */
  focus?: RouteFocus;
}

/**
 * For React before 19.3, and for page changes outside React: runs `update` (a state change, a router call)
 * inside `document.startViewTransition`, committed at once with `flushSync`, cross-fades the whole page with
 * the same CSS as `<RouteTransition>`, and moves focus to the new page's heading as soon as the DOM has
 * changed. Without View Transitions it just updates and moves focus. Resolves when the transition has
 * finished or was skipped; never rejects for a skipped transition.
 */
export function routeTransition(update: () => void, options: RouteTransitionOptions = {}): Promise<void> {
  const generation = ++navigation;
  const { types = [], focus = mainHeading } = options;
  const commit = () => flushSync(update);
  const done = () => { if (generation === navigation) land(null, focus); };
  const start = (document as Document & { startViewTransition?: StartViewTransition }).startViewTransition?.bind(document);
  if (!start) {
    document.documentElement.removeAttribute("data-pottery-route-transition");
    commit();
    done();
    return Promise.resolve();
  }
  ensureStyles();
  const root = document.documentElement;
  root.setAttribute("data-pottery-route-transition", "");
  let transition: ReturnType<StartViewTransition>;
  try {
    // The options form (with types) is Chrome 125+ and Safari 18.2+; older engines take only the callback.
    transition = start({ update: commit, types });
  } catch {
    try {
      transition = start(commit);
    } catch (error) {
      if (generation === navigation) root.removeAttribute("data-pottery-route-transition");
      throw error;
    }
  }
  transition.updateCallbackDone.then(done, () => undefined);
  return transition.finished
    .catch(() => undefined)
    .finally(() => { if (generation === navigation) root.removeAttribute("data-pottery-route-transition"); });
}
