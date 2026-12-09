import * as React from "react";
import { formatCompact, formatMoney, formatLocale } from "@/lib/format";
import { cn } from "@/lib/utils";

const defaultLabels = { noChange: "No change", vsPrevious: "vs previous" };

export type StatFormat = "number" | "compact" | "currency" | "percent";

export interface StatProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: React.ReactNode;
  /** A raw number, or null when it is missing (shown as a dash). Never a formatted string. */
  value: number | null;
  /** How the number is written, through @/lib/format. `percent` takes percentage points: 2.4 is 2.4%. */
  format?: StatFormat;
  /** For `currency`. Defaults to KRW. */
  currency?: string;
  /** The same measure for the period before, in the same unit. Without it no change is shown. */
  previous?: number | null;
  /** Which direction is good news. Decides the change's tone; the change is always written out too. */
  goodWhen?: "up" | "down" | "neutral";
  /** One short line under the number. */
  hint?: React.ReactNode;
  /** Built-in text, English by default. Pass only the entries to change, e.g. in your product's language. */
  labels?: Partial<typeof defaultLabels>;
}

function write(value: number, format: StatFormat, currency?: string): string {
  const tag = formatLocale() === "ko" ? "ko-KR" : "en-US";
  switch (format) {
    case "currency":
      return formatMoney(value, { currency });
    case "compact":
      return formatCompact(value);
    case "percent":
      return `${new Intl.NumberFormat(tag, { maximumFractionDigits: 1 }).format(value)}%`;
    default:
      return new Intl.NumberFormat(tag).format(value);
  }
}

const TONE = { good: "text-success-fg", bad: "text-danger-fg", neutral: "text-fg-subtle" } as const;

/** One headline number: label, value, the change from the period before and a hint. */
export function Stat({ label, value, format = "number", currency, previous, goodWhen = "up", hint, labels, className, ...props }: StatProps) {
  const l = { ...defaultLabels, ...labels };
  const change = value != null && previous != null ? value - previous : null;
  const direction = change == null || change === 0 ? "flat" : change > 0 ? "up" : "down";
  const tone = change == null || direction === "flat" || goodWhen === "neutral" ? "neutral" : direction === goodWhen ? "good" : "bad";
  const changeText =
    change == null
      ? null
      : direction === "flat"
        ? l.noChange
        : `${change > 0 ? "+" : "−"}${write(Math.abs(change), format === "compact" ? "compact" : format, currency)}`;
  return (
    <div data-slot="stat" className={cn("flex min-w-0 flex-col gap-3xs", className)} {...props}>
      <span className="text-label-sm text-fg-subtle">{label}</span>
      <span className="text-heading-md font-semibold text-fg tabular-nums">{value == null ? "—" : write(value, format, currency)}</span>
      {changeText != null && (
        <span className={cn("text-label-sm tabular-nums", TONE[tone])}>
          {changeText} <span className="text-fg-subtle">{l.vsPrevious}</span>
        </span>
      )}
      {hint != null && <span className="text-label-sm text-fg-subtle">{hint}</span>}
    </div>
  );
}

export interface StatGroupProps extends React.ComponentProps<"section"> {
  /** Names the strip for screen readers. */
  label: string;
}

/** A strip of up to six Stats. It lays them out; a page never sizes them. */
export function StatGroup({ label, className, children, ...props }: StatGroupProps) {
  return (
    <section data-slot="stat-group" aria-label={label} className={cn("grid grid-cols-2 gap-lg md:grid-cols-3 xl:grid-cols-6", className)} {...props}>
      {children}
    </section>
  );
}
