import type { CaseResult } from "./case-result.js";

/** Local records only. A screenshot is a label for the original run, never a URL to open. */
export interface Observation extends CaseResult {
  source?: string;
  expected: string;
  target: string;
  condition: string;
  environment: string;
  screenshot: string;
  reused: boolean;
}

export interface ReviewDecision {
  id: string;
  revision: string;
  outcome: "confirmed" | "observed" | "reopen";
  note: string;
  environment: string;
}

export interface CheckView {
  selected: boolean;
  source?: string;
  status: CaseResult["status"] | "stale" | "missing" | "conditional" | "agent" | "human" | "confirmed" | "observed";
  records: Observation[];
  missing: string[];
  retry?: string[];
  review?: ReviewDecision & { at: string };
  revision?: string;
  scope?: string;
  reviewer?: "agent" | "human";
}
