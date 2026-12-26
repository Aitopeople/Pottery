export interface LandingLink {
  label: string;
  href: string;
}

/**
 * The page's own look: only what follows from what the page says. It applies inside the page, and in the menus and
 * dialogs it opens, and nowhere else. Leave `page` out to use the product's theme.
 */
export interface LandingTheme {
  /** The page theme: `pottery/themes/<page>.json`. Run `pottery tokens build` after changing the file. */
  page?: string;
  /** Hold one scheme, the one the theme file names. Without it the page follows the reader's. */
  scheme?: "light" | "dark";
  /** Color tokens set in code, for a page without a theme file. Popups do not get them and no build checks them. */
  colors?: Record<`--color-${string}`, string>;
}

/** What every landing page says around its own sections. */
export interface LandingContent {
  /** The product's name in the header. Without `brand` and `nav` there is no header: the page opens its own way. */
  brand?: LandingLink;
  /** The one link in the header. */
  nav?: LandingLink;
  theme?: LandingTheme;
  /** The page's last words: the hero's action again, once the reader has seen why. Leave it out when a section ends the page. */
  closing?: { title: string; text: string; action: LandingLink };
  footer?: { note: string; links: LandingLink[] };
}

/** A line with a live number in it. A line break is a break on the page. */
export interface NumberLine {
  before: string;
  after: string;
}
