import * as React from "react";
import { useFormat, useLabels } from "@/components/ui/pottery-provider";
import { cn } from "@/lib/utils";

const text = { en: { empty: "No activity yet" }, ko: { empty: "아직 기록이 없어요" } };

export interface TimelineProps extends Omit<React.ComponentProps<"ol">, "children"> {
  /** Names the list for screen readers: "Account history". */
  label: string;
  order?: "newest" | "oldest" | "given";
  /** TimelineItems. Undated entries follow dated ones unless the caller owns the order. */
  children?: React.ReactNode;
  /** Shown in place of the list when there are no items. Defaults to `labels.empty`. */
  empty?: React.ReactNode;
  /** Built-in text, in the current language. Pass only the entries to change. */
  labels?: Partial<(typeof text)["en"]>;
}

const timeOf = (node: React.ReactNode): number => {
  if (!React.isValidElement<TimelineItemProps>(node)) return Number.NaN;
  const t = node.props.time;
  const value = t instanceof Date ? t.getTime() : typeof t === "number" ? new Date(t).getTime() : Number.NaN;
  // Keep an event with a malformed timestamp, after the dated events.
  return Number.isNaN(value) ? Number.NEGATIVE_INFINITY : value;
};

/**
 * What happened to one record, newest first: who did what, and when. Items are sorted by `time`, newest
 * first; items the same time keep their order.
 */
export function Timeline({ label, order = "newest", empty, labels, className, children, ...props }: TimelineProps) {
  const l = useLabels(text, labels);
  const nodes = React.Children.toArray(children);
  const times = nodes.map(timeOf);
  // Non-element children keep their original order.
  const items = order === "given" || times.some(Number.isNaN)
    ? nodes
    : nodes.map((node, index) => ({ node, index, time: times[index] })).sort((a, b) => {
        if (a.time === b.time) return a.index - b.index;
        if (!Number.isFinite(a.time)) return 1;
        if (!Number.isFinite(b.time)) return -1;
        return order === "oldest" ? a.time - b.time : b.time - a.time;
      }).map(({ node }) => node);
  if (items.length === 0) {
    return (
      <p data-slot="timeline-empty" className={cn("text-body-sm text-fg-subtle", className)}>
        {empty ?? l.empty}
      </p>
    );
  }
  return (
    <ol data-slot="timeline" aria-label={label} className={cn("flex flex-col", className)} {...props}>
      {items}
    </ol>
  );
}

export interface TimelineItemProps extends Omit<React.ComponentProps<"li">, "children"> {
  /** When it happened. Written in the PotteryProvider's language and time zone, in a `<time>` element. */
  time?: Date | number | null;
  unknownTime?: React.ReactNode;
  /** The zone to write the time in ("Asia/Seoul"), when it is not the provider's. */
  timeZone?: string;
  /** Who did it: a person, or the system. */
  actor?: React.ReactNode;
  /** What happened, as a sentence: "Changed the plan from Free to Pro". */
  children: React.ReactNode;
}

/** One event: a marker on the line, who and when, then what happened. */
export function TimelineItem({ time, unknownTime, timeZone, actor, className, children, ...props }: TimelineItemProps) {
  const format = useFormat({ timeZone });
  const date = new Date(time ?? NaN);
  const hasTime = Number.isFinite(date.getTime());
  return (
    <li data-slot="timeline-item" className={cn("group/item grid grid-cols-[auto_minmax(0,1fr)] gap-x-sm", className)} {...props}>
      {/* The marker and the line down to the next item; decorative, the list order carries the sequence. */}
      <span aria-hidden className="flex flex-col items-center">
        <span className="mt-2xs size-(--spacing-xs) shrink-0 rounded-max bg-primary" />
        <span className="w-px flex-1 bg-line group-last/item:hidden" />
      </span>
      <div className="flex min-w-0 flex-col gap-3xs pb-(--timeline-event-gap) group-last/item:pb-0">
        {(actor != null || hasTime || unknownTime != null) && (
          <p className="flex flex-wrap items-baseline gap-x-xs text-label-sm text-fg-subtle">
            {actor != null && <span data-slot="timeline-actor" className="font-medium wrap-anywhere text-fg">{actor}</span>}
            {!hasTime && unknownTime}
            {hasTime && (
              <time data-slot="timeline-time" dateTime={date.toISOString()} className="tabular-nums">
                {format.dateTime(date)}
              </time>
            )}
          </p>
        )}
        <div data-slot="timeline-content" className="text-body-sm wrap-anywhere text-fg">
          {children}
        </div>
      </div>
    </li>
  );
}
