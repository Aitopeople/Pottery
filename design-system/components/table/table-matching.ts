import { type Matching, updateExclusions } from "./table-view";

/** Never enumerate unseen server IDs. Carry exclusions across pages of the same query. */
export function matching(options: Omit<Matching, "exclusions">): Matching {
  return { ...options, exclusions: updateExclusions };
}
