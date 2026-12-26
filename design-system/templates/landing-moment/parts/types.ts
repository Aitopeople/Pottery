import type { BadgeProps } from "@/components/ui/badge";
import type { LandingContent, LandingLink } from "../../shared/parts/landing";

export interface MomentMark {
  /** Hour of the day, 13.75 for 13:45. */
  hour: number;
  time: string;
  note: string;
}

export interface MomentLandingContent extends LandingContent {
  hero: { title: string; text: string; action?: LandingLink };
  chart: {
    from: number;
    to: number;
    /** What rises and falls, 0 to 1, at an hour of the day. Lowest in the middle, where the headline stands. */
    level: (hour: number) => number;
    /** The moment the page is about, then the one that makes it matter. */
    marks: [MomentMark, MomentMark];
  };
  scene?: {
    steps: { id: string; time: string; title: string; text: string }[];
    labels: { here: string; shore: string; channel: string };
  };
  week?: {
    title: string;
    text: string;
    days: { id: string; day: string; place: string; time: string; tag?: { label: string; tone: BadgeProps["tone"] } }[];
  };
}
