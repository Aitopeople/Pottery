import type { SelectOption } from "@/components/ui/select";

/*
 * The shape of a comparison dashboard's content (content.ts). Generic over the measures (S) each side has,
 * so a project's own content type-checks against the same shape. The parts and the page read these values;
 * only content.ts knows the example domain.
 */

/** Count words in both languages, as `formatCount` takes them: the English singular and plural, the Korean noun and its counter. */
export interface CountWords {
  en: { one: string; other: string };
  ko: { noun: string; counter: string };
}

/** A measure both sides have, charted group by group. One unit each; never two on one axis. */
export interface ComparedMeasure<S extends string> {
  key: S;
  /** The chart switch's word. */
  label: string;
  /** The chart's title with this measure: the measure, by group. */
  title: string;
  /** Money, or a count written with its words ("12 …", "… 12건"). */
  format: { kind: "currency" } | { kind: "count"; words: CountWords };
}

/** A total in the optional strip: side A's value, its gap to side B, and B's own value as the hint. */
export interface ComparedTotal<S extends string> {
  /** With the side's name in it: the measure, then the side. */
  label: (side: string) => string;
  format: "currency" | "number";
  /** From a side's totals; null when it cannot be worked out (an average of nothing). */
  value: (totals: Record<S, number>) => number | null;
}

/** A period people can pick, and the subtitle it gives the page. */
export interface PeriodOption extends SelectOption {
  /** A running period says so ("December to date"); a closed one gives its dates. */
  description: string;
}

export interface ComparisonContent<S extends string> {
  /** What is compared, in the product's words, never "Comparison" or "Dashboard". */
  title: string;
  /** What could not be loaded, as the person would say it. */
  loadError: string;
  /** The first is the default. */
  periods: PeriodOption[];
  /** What can be compared; the first two are the default sides. */
  sides: {
    options: SelectOption[];
    /** The two selects' names: the first side, and the side it is compared with. */
    labelA: string;
    labelB: string;
  };
  /** The first is charted first and is the one the gap table shows. */
  measures: ComparedMeasure<S>[];
  /** The optional totals strip. Leave out when the gap in totals is not itself the answer. */
  totals?: ComparedTotal<S>[];
  /** The gap table, by group. Leave out when nobody acts on a specific group. */
  gaps?: {
    title: string;
    /** Says which way the gap goes, once: "A minus B, widest gap first". */
    description: (a: string, b: string) => string;
    /** The first column's header: what a group is. */
    group: string;
    /** Rows the placeholder shows while loading: about as many as there are groups. */
    placeholderRows: number;
  };
  /** When side A's or B's measure `when` is zero, there is nothing to compare. */
  empty: {
    when: S;
    /** With the empty side's name in it. */
    title: (side: string) => string;
    description: string;
  };
}

/** The filters: the period and the two sides. */
export interface ComparisonFilterValues {
  period: string;
  /** The first side, drawn first and in the first chart color. */
  a: string;
  /** The side it is compared with. */
  b: string;
}

/** One group on the chart (a category), with each side's raw values. */
export interface ComparedGroup<S extends string> {
  name: string;
  a: Record<S, number>;
  b: Record<S, number>;
}

/** Both sides for one choice of filters, as raw values. */
export interface ComparisonData<S extends string> {
  a: Record<S, number>;
  b: Record<S, number>;
  /** The same groups for both sides, in the order the chart draws them. */
  groups: ComparedGroup<S>[];
}
