import type { SelectOption } from "@/components/ui/select";
import type { StatFormat } from "@/components/ui/stat";

/*
 * The shape of an overview dashboard's content (content.ts). Generic over the headline measures (K) and the
 * measures charted over time (S), so a project's own content type-checks against the same shape. The parts
 * and the page read these values; only content.ts knows the example domain.
 */

/** Count words in both languages, as `f.count` takes them: the English singular and plural, the Korean noun and its counter. */
export interface CountWords {
  en: { one: string; other: string };
  ko: { noun: string; counter: string };
}

/** One headline measure: this period's raw value and, when there is one, the period before's. */
export interface Measure {
  value: number | null;
  /** Leave out, or null, when there is nothing to compare with: no change is shown then. */
  previous?: number | null;
}

/** A headline number: one Stat in the strip. */
export interface KpiDefinition<K extends string> {
  key: K;
  /** As people say it, never a code name such as `aov`. */
  label: string;
  format: StatFormat;
  /** Which direction is good news; up by default. */
  goodWhen?: "up" | "down" | "neutral";
  /** What the number is a share of, when the label does not say it. */
  hint?: string;
}

/** A measure charted day by day, and broken down in the table. One unit each; never two on one axis. */
export interface SeriesDefinition<S extends string> {
  key: S;
  /** The switch's word and the table's column header. */
  label: string;
  /** The chart's title with this measure: the measure, by day. */
  title: string;
  /** Money, or a count written with its words ("12 …", "… 12건"). */
  format: { kind: "currency" } | { kind: "count"; words: CountWords };
}

/** A period people can pick, and how the page talks about it. */
export interface PeriodOption extends SelectOption {
  /** The subtitle: a running period says so ("December to date"), a closed one gives its dates. */
  description: string;
  /** What each change is measured against: "vs the same days in November". */
  compareLabel: string;
}

export interface DashboardContent<K extends string, S extends string> {
  /** A plain title in the product's words, never "Overview" or "Dashboard". */
  title: string;
  /** What could not be loaded, as the person would say it. */
  loadError: string;
  /** The first is the default. */
  periods: PeriodOption[];
  /** The one segment filter; its first option is the default and means every segment. Leave out when there is none. */
  segment?: { label: string; options: SelectOption[] };
  /** Six at most, the ones someone acts on. */
  kpis: KpiDefinition<K>[];
  /** The first is charted first; the table's change and order follow it. */
  series: SeriesDefinition<S>[];
  /** The headline split by group. Leave out when nobody acts on the split. */
  breakdown?: {
    title: string;
    description: string;
    /** The first column's header: what a row is. */
    group: string;
    /** The change column's header, for the first series. */
    change: string;
    /** A group with nothing in the period before. */
    isNew: string;
    /** Rows the placeholder shows while loading: about as many as there are groups. */
    placeholderRows: number;
  };
  /** When the headline measure `when` is zero: nothing happened in the period. */
  empty: {
    when: K;
    title: string;
    /** Every segment is shown. */
    description: string;
    /** One segment is shown: suggest every segment or another period. */
    segmentDescription: string;
    /** The button that shows every segment again. */
    showAll: string;
  };
}

/** The page-wide filters. */
export interface DashboardFilters {
  period: string;
  segment: string;
}

/** One day of the period, as a calendar date (local midnight): raw values, formatted only where they are shown. */
export type DailyPoint<S extends string> = { date: Date } & Record<S, number>;

/** One row of the breakdown: raw values for this period, and the period before's first-series value when it exists. */
export interface BreakdownRow<S extends string> {
  name: string;
  values: Record<S, number>;
  /** null for a group with nothing in the period before; leave out when no period compares. */
  previous?: number | null;
}

/** Everything the page shows for one choice of filters, as raw values. */
export interface DashboardData<K extends string, S extends string> {
  kpis: Record<K, Measure>;
  daily: DailyPoint<S>[];
  breakdown: BreakdownRow<S>[];
}
