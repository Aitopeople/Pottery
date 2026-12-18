import * as React from "react";
import { formatCompact, formatLocale, formatMoney, numberGroups, type FormatLocale } from "@/lib/format";
import { cn } from "@/lib/utils";

const defaultLabels = { noChange: "No change", vsPrevious: "vs previous", missing: "No data" };

export type StatFormat = "number" | "compact" | "currency" | "percent";
type StatFormatter = (value: number, locale: FormatLocale) => string;

export interface StatFormatOptions {
  /** For `currency`. Defaults to KRW. */
  currency?: string;
  /** The language to write in; defaults to the preview's or the page's (see `formatLocale`). */
  locale?: FormatLocale;
}

const tag = (locale: FormatLocale) => (locale === "ko" ? "ko-KR" : "en-US");

/**
 * A Stat's number as it is shown: `number` "1,204", `compact` "1.2만" / "12K", `currency` "48,200,000원" /
 * "₩48,200,000", `percent` "2.4%" (the value is in percentage points).
 */
export function formatStatValue(value: number, format: StatFormat | StatFormatter = "number", options: StatFormatOptions = {}): string {
  const locale = formatLocale(options.locale);
  if (typeof format === "function") return format(value, locale);
  switch (format) {
    case "currency":
      return formatMoney(value, { currency: options.currency, locale });
    case "compact":
      return formatCompact(value, locale);
    case "percent":
      return `${new Intl.NumberFormat(tag(locale), { maximumFractionDigits: 1 }).format(value)}%`;
    default:
      return new Intl.NumberFormat(tag(locale)).format(value);
  }
}

export interface StatChange {
  /** `flat` when the change rounds to zero in the Stat's format. */
  direction: "up" | "down" | "flat";
  /** `good` or `bad` by `goodWhen`; `neutral` when flat or when no direction is good news. */
  tone: "good" | "bad" | "neutral";
  /** The change written with its sign: "+3,600,000원", "−0.5%p" (a percent changes by points). */
  text: string;
}

/**
 * The change from `previous` to `value`, or null when either is missing. A difference that the format rounds
 * to zero is `flat`, so floating-point noise never shows as "+0".
 */
export function statChange(value: number | null | undefined, previous: number | null | undefined, options: StatFormatOptions & { format?: StatFormat | StatFormatter; goodWhen?: "up" | "down" | "neutral" } = {}): StatChange | null {
  if (value == null || previous == null) return null;
  const { format = "number", goodWhen = "up" } = options;
  const locale = formatLocale(options.locale);
  const diff = value - previous;
  if (!Number.isFinite(diff)) return null;
  const amount = (n: number) => (format === "percent" ? `${new Intl.NumberFormat(tag(locale), { maximumFractionDigits: 1 }).format(n)}${locale === "ko" ? "%p" : " pp"}` : formatStatValue(n, format, { ...options, locale }));
  const written = amount(Math.abs(diff));
  if (diff === 0 || written === amount(0)) return { direction: "flat", tone: "neutral", text: written };
  const direction = diff > 0 ? "up" : "down";
  const tone = goodWhen === "neutral" ? "neutral" : direction === goodWhen ? "good" : "bad";
  return { direction, tone, text: `${direction === "up" ? "+" : "−"}${written}` };
}

export interface StatProps extends Omit<React.ComponentProps<"div">, "children"> {
  label: React.ReactNode;
  /** A raw number, or null when it is missing (shown as a dash). Never a formatted string. */
  value: number | null;
  /** A built-in format or a function for the value and unsigned difference, including its unit. */
  format?: StatFormat | StatFormatter;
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

const TONE = { good: "text-success-fg", bad: "text-danger-fg", neutral: "text-fg-subtle" } as const;

function valueLines(text: string) {
  return numberGroups(text).map((part, i) => (
    <React.Fragment key={i}>{i > 0 && <wbr />}{part}</React.Fragment>
  ));
}

/** One headline number: label, value, the change from the period before and a hint. */
export function Stat({ label, value, format = "number", currency, previous, goodWhen = "up", hint, labels, className, ...props }: StatProps) {
  const l = { ...defaultLabels, ...labels };
  const change = statChange(value, previous, { format, currency, goodWhen });
  return (
    <div data-slot="stat" data-direction={change?.direction} data-tone={change?.tone} className={cn("flex min-w-0 flex-col gap-(--stat-gap)", className)} {...props}>
      <span data-slot="stat-label" className="text-label-sm font-medium wrap-anywhere text-fg-subtle">
        {label}
      </span>
      <span data-slot="stat-value" className="text-numeric font-semibold tracking-tight wrap-anywhere break-keep text-fg tabular-nums">
        {value == null || !Number.isFinite(value) ? (
          <>
            <span aria-hidden>—</span>
            <span className="sr-only">{l.missing}</span>
          </>
        ) : (
          valueLines(formatStatValue(value, format, { currency }).replace(/^([−+\-])/u, "$1\u2060"))
        )}
      </span>
      {change != null && (
        <span data-slot="stat-change" className="text-label-sm wrap-anywhere text-fg-subtle tabular-nums">
          {change.direction === "flat" ? (
            l.noChange
          ) : (
            <>
              {/* A word joiner keeps the sign on the amount's line: "+" and "₩" may otherwise break apart. */}
              {l.vsPrevious} <span className={TONE[change.tone]}>{valueLines(`${change.text.slice(0, 1)}\u2060${change.text.slice(1)}`)}</span>
            </>
          )}
        </span>
      )}
      {hint != null && (
        <span data-slot="stat-hint" className="text-label-sm wrap-anywhere text-fg-subtle">
          {hint}
        </span>
      )}
    </div>
  );
}

export interface StatGroupProps extends React.ComponentProps<"section"> {
  /** Names the strip for screen readers. */
  label: string;
}

/** Named group of related measures. The grid fits the available space in caller order. */
export function StatGroup({ label, className, children, ...props }: StatGroupProps) {
  return (
    <section data-slot="stat-group" aria-label={label} className={cn("min-w-0 flow-root", className)} {...props}>
      {/* An outer row gap would also reserve space for absent change and hint tracks in a subgrid.
          Put the gap before each strip and cancel the first one inside this section.
          Avoid end margins beside missing tracks on the first WebKit layout. */}
      <div data-slot="stat-grid" className={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-x-lg",
        "has-[>[data-slot=stat]]:-mt-lg [&>[data-slot=stat]]:mt-lg",
        "[&>[data-slot=stat]]:row-span-4 [&>[data-slot=stat]]:grid [&>[data-slot=stat]]:grid-cols-1",
        "[&>[data-slot=stat]]:grid-rows-subgrid [&>[data-slot=stat]]:gap-y-0",
        "[&>[data-slot=stat]>:not(:first-child)]:mt-(--stat-gap)",
        "[&>[data-slot=stat]>[data-slot=stat-change]]:row-start-3",
        "[&>[data-slot=stat]>[data-slot=stat-hint]]:row-start-4",
      )}>
        {children}
      </div>
    </section>
  );
}
