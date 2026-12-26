import * as React from "react";
import { PauseToggle, usePlayback, useReducedMotionPreference, type PauseLabels } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Two identical lists side by side, each moving by its own width (`-100%`, `100%` in right-to-left text) so
 * the second takes the first's place and the loop has no seam. Each list is at least as wide as the rail and
 * ends with the same gap that separates its items.
 *
 * - Paused (`animation-play-state`) unless `data-playing` is set, which `usePlayback` does only while the
 *   rail is on screen, the tab is visible, motion is not reduced and the pause toggle is off; and paused while
 *   a fine pointer is over it or focus is inside it.
 * - Links, controls and other focusable items use one wrapping list from the start. Nothing shifts
 *   between pointerdown and click, and no inert copy of a control can come into view.
 * - Reduced motion uses the same stationary layout.
 * - The fade at the edges is a mask: alpha only, no colour.
 */
const CSS = `@keyframes pottery-marquee { to { translate: -100% 0; } }
@keyframes pottery-marquee-rtl { to { translate: 100% 0; } }
[data-slot="marquee-viewport"] { display: flex; overflow: clip; mask-image: linear-gradient(to right, transparent, #000 var(--spacing-2xl), #000 calc(100% - var(--spacing-2xl)), transparent); }
[data-slot="marquee-list"] { display: flex; flex: none; min-width: 100%; align-items: center; justify-content: space-around; gap: var(--spacing-2xl); padding-inline-end: var(--spacing-2xl);
  animation: pottery-marquee calc(var(--pottery-marquee-seconds, 40) * 1s) linear infinite; animation-play-state: paused; }
[data-slot="marquee-list"]:dir(rtl) { animation-name: pottery-marquee-rtl; }
[data-slot="marquee"][data-reverse] [data-slot="marquee-list"] { animation-direction: reverse; }
[data-slot="marquee"][data-playing] [data-slot="marquee-list"] { animation-play-state: running; }
@media (hover: hover) { [data-slot="marquee"]:hover [data-slot="marquee-list"] { animation-play-state: paused; } }
[data-slot="marquee"]:focus-within [data-slot="marquee-list"] { animation-play-state: paused; }
[data-slot="marquee"][data-stationary] [data-slot="marquee-viewport"], [data-slot="marquee-viewport"]:focus-within { mask-image: none; }
[data-slot="marquee"][data-stationary] [data-slot="marquee-list"], [data-slot="marquee-viewport"]:focus-within [data-slot="marquee-list"] { animation: none; flex-wrap: wrap; justify-content: center; min-width: 0; flex: 1; padding-inline-end: 0; row-gap: var(--spacing-md); }
[data-slot="marquee"][data-stationary] li { max-width: 100%; overflow-wrap: anywhere; }
[data-slot="marquee-viewport"]:focus-within [data-slot="marquee-list"][aria-hidden] { display: none; }`;

export interface MarqueeProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The items, one `<li>` each: logos (an `<img alt>` or an inline SVG with a `<title>`), short names. */
  children: React.ReactNode;
  /** Names the list for assistive technology: "Customers", "고객사". */
  label: string;
  /** Seconds for one full loop: higher is slower. Default 40. */
  seconds?: number;
  /** Move toward the end of the line instead of its start (right in left-to-right text). */
  reverse?: boolean;
  /** Show the pause toggle (WCAG 2.2.2). Default `true`; turn it off only when the page has its own control. */
  pauseControl?: boolean;
  /** Labels for the pause toggle; English or Korean by the page's language when not given. */
  pauseLabels?: Partial<PauseLabels>;
}

/**
 * A logo rail that scrolls sideways on its own, for a marketing page's "trusted by" row. The second copy of
 * the list is `aria-hidden` and `inert`: read once, focused once. It pauses on hover, on focus, off screen and
 * in a hidden tab, has a pause toggle, and under reduced motion is a static list.
 */
export function Marquee({ children, label, seconds = 40, reverse = false, pauseControl = true, pauseLabels, className, style, ...props }: MarqueeProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [paused, setPaused] = React.useState(false);
  const list = React.useRef<HTMLUListElement>(null);
  const reduced = useReducedMotionPreference(ref);
  const [interactive, setInteractive] = React.useState<boolean | null>(null);
  React.useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    // Inspect the rendered contents, including controls inside custom children and lazy content.
    const check = () => setInteractive(!!el.querySelector('a[href],button,input,select,textarea,summary,[tabindex],[contenteditable],[role="button"],[role="link"],audio[controls],video[controls]'));
    check();
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(check);
    observer.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ["href", "tabindex", "contenteditable", "role", "controls"] });
    return () => observer.disconnect();
  }, []);
  const stationary = reduced || interactive !== false;
  const playing = usePlayback(ref, { paused: paused || stationary });
  const items = React.Children.toArray(children).map((child, i) => (
    <li key={(React.isValidElement(child) && child.key) || i} className="flex shrink-0 items-center">
      {child}
    </li>
  ));
  return (
    <div
      ref={ref}
      data-slot="marquee"
      data-reduced={reduced || undefined}
      data-interactive={interactive || undefined}
      data-stationary={stationary || undefined}
      data-playing={playing || undefined}
      data-reverse={reverse || undefined}
      className={cn("flex w-full items-center gap-sm", className)}
      style={{ ...style, ["--pottery-marquee-seconds" as string]: seconds }}
      {...props}
    >
      {/* React 19 hoists this into <head> once, however many rails the page renders. */}
      <style href="pottery-marquee" precedence="default">
        {CSS}
      </style>
      <div data-slot="marquee-viewport" className="min-w-0 flex-1">
        <ul ref={list} data-slot="marquee-list" aria-label={label}>
          {items}
        </ul>
        {!stationary && (
          <ul data-slot="marquee-list" aria-hidden="true" inert>
            {items}
          </ul>
        )}
      </div>
      {pauseControl && !stationary && <PauseToggle pressed={paused} onPressedChange={setPaused} labels={pauseLabels} className="shrink-0" />}
    </div>
  );
}
