import * as React from "react";
import { LayoutGroup, motion } from "motion/react";
import { PotteryMotionConfig } from "@/components/ui/recipes/motion-config";
import { instant, spring, useReducedMotionPreference, type SpringTransition } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface HighlightContextValue {
  /** The item the highlight is on, or null when it is on none. */
  current: string | null;
  register: (item: Element, value: string) => () => void;
  transition: SpringTransition;
}

const HighlightContext = React.createContext<HighlightContextValue | null>(null);

/** Whether focus came from the keyboard (or another non-pointer way): only then does the pointer highlight follow it. */
function focusVisible(el: EventTarget): boolean {
  if (!(el instanceof Element)) return false;
  try {
    return el.matches(":focus-visible");
  } catch {
    return true; // an engine without :focus-visible: follow every focus
  }
}

export interface MotionHighlightProps {
  /** The selected item's value: the highlight sits on it. `null` or none: no item is selected. */
  value?: string | null;
  /**
   * `value` (default): the highlight marks the selection and slides when it changes, by click or by keyboard.
   * `pointer`: it follows a mouse or pen over the items and keyboard focus between them (the same slide),
   * and goes back to `value` when both leave.
   */
  follow?: "value" | "pointer";
  /**
   * `snappy` (default) answers the pointer and the keyboard; `gentle` for a selection that changes rarely;
   * `instant` where people switch hundreds of times a day (M1). Reduced motion is always instant.
   */
  speed?: "snappy" | "gentle" | "instant";
  children?: React.ReactNode;
}

/**
 * A highlight shared by a set of items (a segmented control, a toolbar, a menu, a nav list) that slides from
 * one item to the next with Motion's `layoutId`. Put a `<MotionHighlightIndicator value>` inside each item;
 * the item is the indicator's parent element, and it must be `relative` and `isolate`. Renders no box of
 * its own (`display: contents`), so it can wrap a Base UI toggle group or toolbar without changing its
 * layout or roles.
 */
export function MotionHighlight({ value = null, follow = "value", speed = "snappy", children }: MotionHighlightProps) {
  const ref = React.useRef<HTMLDivElement>(null);
  const id = React.useId();
  const items = React.useRef(new Map<Element, string>());
  const [hovered, setHovered] = React.useState<string | null>(null);
  const [focused, setFocused] = React.useState<string | null>(null);
  const reduced = useReducedMotionPreference(ref);
  const transition = reduced || speed === "instant" ? instant : spring[speed];
  const pointer = follow === "pointer";
  const current = pointer ? (focused ?? hovered ?? value) : value;

  const register = React.useCallback((item: Element, v: string) => {
    items.current.set(item, v);
    return () => {
      items.current.delete(item);
    };
  }, []);

  /** The value of the item `target` is in, or null between items. */
  const itemOf = (target: EventTarget | null): string | null => {
    for (let el = target instanceof Element ? target : null; el && el !== ref.current; el = el.parentElement) {
      const v = items.current.get(el);
      if (v !== undefined) return v;
    }
    return null;
  };

  const context = React.useMemo(() => ({ current, register, transition }), [current, register, transition]);

  return (
    <PotteryMotionConfig scope={ref}>
      <LayoutGroup id={id}>
        <HighlightContext.Provider value={context}>
          <div
            ref={ref}
            data-slot="motion-highlight"
            className="contents"
            onPointerOver={
              pointer
                ? (e) => {
                    if (e.pointerType === "touch") return;
                    // Over the gap between two items the highlight stays where it is.
                    const v = itemOf(e.target);
                    if (v !== null) setHovered(v);
                  }
                : undefined
            }
            onPointerLeave={pointer ? () => setHovered(null) : undefined}
            onPointerCancel={pointer ? () => setHovered(null) : undefined}
            onFocus={pointer ? (e) => setFocused(focusVisible(e.target) ? itemOf(e.target) : null) : undefined}
            onBlur={
              pointer
                ? (e) => {
                    if (!(e.relatedTarget instanceof Node && ref.current?.contains(e.relatedTarget))) setFocused(null);
                  }
                : undefined
            }
          >
            {children}
          </div>
        </HighlightContext.Provider>
      </LayoutGroup>
    </PotteryMotionConfig>
  );
}

export interface MotionHighlightIndicatorProps {
  /** The value of the item this indicator is in. */
  value: string;
  /**
   * The highlight's look, in place of the default `rounded-md bg-surface-muted` (classes are joined, not
   * merged, so a second background would conflict).
   */
  className?: string;
}

/**
 * The highlight's place in one item: an empty box behind the item's content, filled by the shared highlight
 * when it is on this item. `aria-hidden` and `pointer-events: none`; the item's own state (`aria-pressed`,
 * `aria-current`, `aria-selected`) is what assistive technology reads.
 */
export function MotionHighlightIndicator({ value, className }: MotionHighlightIndicatorProps) {
  const ctx = React.useContext(HighlightContext);
  const anchor = React.useRef<HTMLSpanElement>(null);
  const register = ctx?.register;
  React.useEffect(() => {
    const item = anchor.current?.parentElement;
    return item && register ? register(item, value) : undefined;
  }, [register, value]);
  if (!ctx) throw new Error("MotionHighlightIndicator must be inside a MotionHighlight");
  const { current, transition } = ctx;
  return (
    <span ref={anchor} aria-hidden="true" data-slot="motion-highlight-anchor" className="pointer-events-none absolute inset-0 -z-10">
      {current === value ? <motion.span layoutId="highlight" data-slot="motion-highlight-indicator" className={cn("absolute inset-0", className ?? "rounded-md bg-surface-muted")} transition={transition} /> : null}
    </span>
  );
}
