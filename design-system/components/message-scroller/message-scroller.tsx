import * as React from "react";
import { Button } from "@/components/ui/button";
import { useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const defaultLabels = { jumpToLatest: "Jump to new messages" };
const koreanLabels: typeof defaultLabels = { jumpToLatest: "새 메시지로 이동" };
const allLabels = { en: defaultLabels, ko: koreanLabels };

export interface MessageScrollerProps {
  children: React.ReactNode;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
  "aria-label"?: string;
}

/** Follows new and growing messages while the reader is at the bottom; shows a jump button once they scroll up. */
export function MessageScroller({ children, labels, className, ...props }: MessageScrollerProps) {
  const l = useLabels(allLabels, labels);
  const ref = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = React.useState(true);
  const following = React.useRef(true);
  const lastTop = React.useRef(Infinity);

  const toBottom = (behavior: ScrollBehavior) => ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior });
  const update = (el: HTMLElement) => {
    const left = el.scrollHeight - el.scrollTop - el.clientHeight;
    const up = el.scrollTop < lastTop.current;
    lastTop.current = el.scrollTop;
    // Any move up stops following, or a growing answer would pull a slow scroll back down each time.
    // Passing through the middle on the way down does not: that is the smooth jump.
    if (left <= 1 || (left < 24 && !up)) following.current = true;
    else if (up) following.current = false;
    setAtBottom(following.current || left < 24);
  };
  // Heights, not a message count: a streamed answer grows without a new message, and a composer can
  // shrink the region itself.
  React.useEffect(() => {
    const el = ref.current;
    if (!el || !content.current) return;
    const observer = new ResizeObserver(() => {
      if (following.current) {
        toBottom("auto");
        lastTop.current = el.scrollTop;
      } else update(el);
    });
    observer.observe(content.current);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const jump = () => {
    const el = ref.current;
    if (!el) return;
    following.current = true;
    setAtBottom(true);
    el.focus({ preventScroll: true }); // The pressed button goes away.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || el.closest('[data-motion="reduce"]');
    toBottom(reduced ? "auto" : "smooth");
  };

  return (
    <div className={cn("relative", className)}>
      <div
        ref={ref}
        role="log"
        aria-live="polite"
        aria-label={props["aria-label"]}
        // A tab stop so keyboard users can scroll the history even when no message holds a control.
        tabIndex={0}
        data-slot="message-scroller"
        onScroll={(e) => update(e.currentTarget)}
        className={"h-full overflow-y-auto p-md " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"}
      >
        <div ref={content} className="flex min-h-full flex-col gap-md">{children}</div>
      </div>
      {!atBottom && (
        <div className="absolute inset-x-0 bottom-sm flex justify-center">
          <Button size="sm" variant="secondary" onClick={jump}>
            {l.jumpToLatest}
          </Button>
        </div>
      )}
    </div>
  );
}
