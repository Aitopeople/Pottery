export interface LandingLink {
  label: string;
  href: string;
}

/**
 * The page's own look: only the color tokens that follow from what the page says. They apply inside the page and
 * nowhere else. Leave `colors` out to use the product's theme; once more than this page needs them, move them to
 * the theme.
 */
export interface LandingTheme {
  /** Hold one scheme. Without it the page follows the reader's. */
  scheme?: "light" | "dark";
  colors?: Record<`--color-${string}`, string>;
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
