import type { LandingContent, LandingLink } from "../../shared/parts/landing";

export interface EventLandingContent extends LandingContent {
  hero: { title: string; text: string; action?: LandingLink };
  /** When, where, what it costs, what people take home. */
  details: { term: string; value: string }[];
  /** How the picture is made, one step at a time. `second` is how much of the second plate has printed. */
  steps?: { id: string; label: string; title: string; text: string; second: number; slip: number }[];
  day?: { title: string; text: string; plan: { time: string; title: string; text: string }[] };
}
