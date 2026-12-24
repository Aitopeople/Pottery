export interface LandingLink {
  label: string;
  href: string;
}

/**
 * The page's own look: the colors and the title's typeface that follow from what the page says. They apply inside
 * the page and nowhere else. Leave them out to use the product's theme; once more than this page needs them, move
 * them to the theme.
 */
export interface LandingTheme {
  /** Hold one scheme. Without it the page follows the reader's. */
  scheme?: "light" | "dark";
  colors?: Record<`--color-${string}`, string>;
  /**
   * The typeface of the largest titles. Load it from a file in the project, cut down to the glyphs the page uses, and
   * name fallbacks: `"Gasoek One", "Pretendard Variable", sans-serif`. `weight` is the one the file has.
   */
  title?: { family: string; weight?: number };
}

/** What every landing page says around its own sections. */
export interface LandingContent {
  brand: LandingLink;
  /** The one link in the header. */
  nav: LandingLink;
  theme: LandingTheme;
  /** The page's last words: the hero's action again, once the reader has seen why. */
  closing: { title: string; text: string; action: LandingLink };
  footer: { note: string; links: LandingLink[] };
}

/** A line with a live number in it. A line break is a break on the page. */
export interface NumberLine {
  before: string;
  after: string;
}
