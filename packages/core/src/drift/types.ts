export type Severity = "off" | "warn" | "error";

export type RuleId =
  | "hardcoded"
  | "arbitrary-value"
  | "off-theme-class"
  | "primitive-usage"
  | "fixed-token-override"
  | "deprecated-usage"
  | "experimental-usage"
  | "unknown-token"
  | "transition-all"
  | "raw-html"
  | "modified-component"
  | "custom-component"
  | "layout-only-classname"
  | "no-theme-overrides"
  | "no-reach-in-selectors"
  | "icon-button-label"
  | "complete-composition"
  | "grid-span"
  | "copy-terms"
  | "hardcoded-josa"
  | "locale-free-format"
  | "filler-copy"
  | "emoji-icon"
  | "invented-metric"
  | "formatted-number-prop"
  | "immersive-import"
  | "raw-webgl"
  | "effect-color-literal"
  | "effect-remote-asset"
  | "scroll-hidden-base"
  | "animation-timeline-order"
  | "non-passive-scroll-listener"
  | "split-without-sr-text"
  | "canvas-unlabeled"
  | "cursor-hidden"
  | "global-side-effect"
  | "effect-hidden-by-opacity"
  | "effect-nesting"
  | "effect-page-budget"
  | "scene-in-app"
  | "scroll-style-read"
  | "motion-config-reduced"
  | "scroll-linked-motion-value"
  | "pointer-effect-ungated"
  | "naive-text-split"
  | "raf-without-cleanup"
  | "parse-error";

export type TokenCategory = "color" | "spacing" | "radius" | "font-size" | "shadow" | "layout" | "motion" | "other";

export interface Candidate {
  token: string;
  /** What to write in place of the finding's `text`: a utility class (`p-md`) or a declaration (`padding: var(--spacing-md)`). */
  replacement: string;
  /**
   * Why it is a candidate. By value: matches today's value, matched before the last token change, or is
   * closest. For a variable: the deprecated token's declared replacement, the token the component spec
   * names for the spot, a near-miss name of an unknown variable, or a semantic token on the same primitive.
   */
  reason: "current" | "previous" | "nearest" | "replacement" | "spec" | "similar" | "same-primitive" | "already-applied";
  /** Value the code renders today, and the value it would render after the swap. */
  from: string;
  to: string;
  recommended: boolean;
}

export interface Finding {
  /** A default visual suggestion collected for later review, never an error or project override. */
  designReview?: true;
  /** Dashboard-only decisions. Never change lint severity or product source. */
  styleRevision?: string;
  styleKept?: boolean;
  styleRevisit?: boolean;
  rule: RuleId;
  severity: Severity;
  file: string;
  line: number;
  column: number;
  message: string;
  /** The offending text: a class, a declaration value, an element. */
  text: string;
  category?: TokenCategory;
  /** CSS property the value feeds (padding, color…), when known. */
  property?: string;
  /** JSX element that carries the class, when known (e.g. TableCell). */
  element?: string;
  candidates?: Candidate[];
  /** Set when a `pottery-ignore` comment covers this finding. */
  exception?: { reason: string; valid: boolean; until?: string };
  /** Set when the finding is part of the recorded baseline. */
  baseline?: boolean;
  /** An earlier finding of the same rule already speaks for this one: reports and counts leave it out, the baseline does not. */
  grouped?: boolean;
}

/** Places where the value cannot be resolved statically. Not a verdict; shown for review. */
export interface ReviewCandidate {
  file: string;
  line: number;
  column: number;
  text: string;
  reason: string;
}

export interface FileReport {
  file: string;
  findings: Finding[];
  review: ReviewCandidate[];
  /** Design-system components this file imports. */
  components: string[];
  /** Semantic tokens this file references (utility or var). */
  tokens: string[];
  /** Set on a file matching surfaces.marketing (surface.ts). */
  surface?: "marketing";
}

/** A rule whose level the product changed in pottery.config.ts (`drift.rules`). */
export interface RuleOverrideReport {
  rule: RuleId;
  /** The design system's level. */
  from: Severity;
  to: Severity;
  reason: string;
}

export interface CheckReport {
  root: string;
  files: FileReport[];
  findings: Finding[];
  review: ReviewCandidate[];
  unusedTokens: string[];
  /** Left out when the product changes no level. */
  ruleOverrides?: RuleOverrideReport[];
  /** Files matching surfaces.marketing. Left out when there are none. */
  marketing?: string[];
  summary: {
    files: number;
    errors: number;
    warnings: number;
    baseline: number;
    exceptions: number;
    review: number;
  };
}
