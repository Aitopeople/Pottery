/*
 * The shape of a status page's content (content.ts). A status page has no record: it is generic over the
 * cases it covers (K), so a product that adds one (an expired link, a region it does not serve) type-checks
 * against the same shape. The parts and the page read these values; only content.ts knows the product.
 */

/** The cases this page ships with: 404, 403, 500 and planned maintenance. */
export type StatusKind = "not-found" | "forbidden" | "server-error" | "maintenance";

/** A place to go, as a link: the label says where it leads ("Go to Home"), never "Click here". */
export interface StatusLink {
  label: string;
  href: string;
}

/** What one case says. */
export interface StatusCopy {
  /** The page's h1: what happened, in plain words and without the code: "We can't find this page". */
  title: string;
  /** Why, as far as the product knows, and that it is not the person's fault when it is not. One or two sentences. */
  description: string;
  /** The HTTP status, shown quietly under "For support"; leave it out where it helps nobody (maintenance). */
  code?: number;
}

export interface StatusContent<K extends string = StatusKind> {
  /** The words for each case. */
  kinds: Record<K, StatusCopy>;
  /** Where anyone can start again: the product's home. Every case offers it, so no case is a dead end. */
  home: StatusLink;
  /** Who grants access, for `forbidden`: a request page or a mailto. Without it, forbidden offers home alone. */
  access?: StatusLink;
  /** Where people get help and report a failure, for `server-error`. */
  support?: StatusLink;
  /** Where the product posts outage and maintenance news, for `maintenance`. */
  statusUpdates?: StatusLink;
  /** The page's own words: its buttons and the terms of the support details. */
  text: {
    retry: string;
    back: string;
    /** The heading over the support details: "For support". */
    reference: string;
    code: string;
    referenceId: string;
    time: string;
    path: string;
    /** The heading over the maintenance window: "Maintenance window". */
    window: string;
    started: string;
    expectedBack: string;
    /** Said when the end of maintenance is not known yet. */
    unknownEnd: string;
  };
}
