import * as React from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const defaultLabels = { jumpToLatest: "Jump to new messages" };

export interface MessageScrollerProps {
  children: React.ReactNode;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
  "aria-label"?: string;
}

/** Follows new messages while the reader is at the bottom; shows a jump button once they scroll up. */
export function MessageScroller({ children, labels, className, ...props }: MessageScrollerProps) {
  const l = { ...defaultLabels, ...labels };
  const ref = React.useRef<HTMLDivElement>(null);
  const [atBottom, setAtBottom] = React.useState(true);
  const count = React.Children.count(children);

  const toBottom = (behavior: ScrollBehavior = "smooth") => ref.current?.scrollTo({ top: ref.current.scrollHeight, behavior });
  React.useEffect(() => {
    if (atBottom) toBottom("auto");
  }, [count]);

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
        onScroll={(e) => {
          const el = e.currentTarget;
          setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 24);
        }}
        className={"flex h-full flex-col gap-md overflow-y-auto p-md " + "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"}
      >
        {children}
      </div>
      {!atBottom && (
        <div className="absolute inset-x-0 bottom-sm flex justify-center">
          <Button size="sm" variant="secondary" onClick={() => toBottom()}>
            {l.jumpToLatest}
          </Button>
        </div>
      )}
    </div>
  );
}
