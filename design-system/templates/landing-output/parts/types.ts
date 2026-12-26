import type { LandingContent, LandingLink, NumberLine } from "../../shared/parts/landing";

export interface SheetRow {
  id: string;
  name: string;
  /** When the work on it starts. */
  start: string;
  quantity: number;
  /** The quantity once the adjustment is on. */
  adjusted: number;
}

export interface Reason {
  label: string;
  value: number;
  note: string;
}

export interface OutputLandingContent extends LandingContent {
  hero: { title: NumberLine; text: string; action?: LandingLink };
  sheet: {
    title: string;
    note: string;
    columns: { name: string; start: string; quantity: string };
    /** The row the headline reads its number from. */
    lead: string;
    rows: SheetRow[];
    adjust: string;
  };
  /** How the lead row's number came about. `base` and `changes` add up to its quantity, with `adjustment` to its adjusted one. */
  reasons?: {
    title: NumberLine;
    base: Reason;
    changes: Reason[];
    adjustment: Reason & { offNote: string };
    result: { label: string; unit: string; note: string };
  };
}
