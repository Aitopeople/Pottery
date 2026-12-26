import type { LandingContent, LandingLink, NumberLine } from "../../shared/parts/landing";

export interface DemoLandingContent extends LandingContent {
  hero: { title: string; text: string; action?: LandingLink };
  demo: {
    /** What the slider changes, for screen readers. */
    label: string;
    /** The setting in words, with its value in percent. */
    value: NumberLine;
    /** Where the slider starts, 0 to 100. Low enough that there is something to take away. */
    start: number;
  };
  limits?: {
    title: string;
    text: string;
    columns: { name: string; level: string; result: string };
    /** What the product keeps. */
    kept: string;
    rows: { id: string; name: string; level: string; result: string }[];
  };
}
