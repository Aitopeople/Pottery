import type { CatalogItem, StoryEntry } from "./api.ts";
import { messages } from "./i18n.tsx";

/** Registry token entries may name a group ("color.primary") or a wildcard ("spacing.*"). */
export function tokenMatches(entry: string, path: string): boolean {
  if (entry.endsWith(".*")) return path.startsWith(entry.slice(0, -1));
  return path === entry || path.startsWith(`${entry}.`);
}

/** Beta or stable, but nobody has recorded the design review that the beta gate asks for. */
export const reviewPending = (maturity: string | undefined, item: CatalogItem | undefined): boolean =>
  (maturity === "beta" || maturity === "stable") && item !== undefined && !item.designReview;

export function componentsUsing(catalog: CatalogItem[], path: string): CatalogItem[] {
  return catalog.filter((c) => c.tokens.some((t) => tokenMatches(t, path)));
}

/** Story title "Components/Data Table" → catalog item titled "Data Table". */
export function catalogFor(catalog: CatalogItem[], storyTitle: string): CatalogItem | undefined {
  const leaf = storyTitle.split("/").pop();
  return catalog.find((c) => c.title === leaf);
}

export interface StoryGroup {
  section: string;
  title: string;
  stories: StoryEntry[];
}

/** Group stories by section ("Components", "Layout", "Pages") and title. */
export function groupStories(stories: StoryEntry[]): Map<string, StoryGroup[]> {
  const sections = new Map<string, StoryGroup[]>();
  for (const s of stories) {
    const parts = s.title.split("/");
    const section = parts.length > 1 ? parts[0] : messages().preview.otherSection;
    const title = parts[parts.length - 1];
    const groups = sections.get(section) ?? [];
    let group = groups.find((g) => g.title === title);
    if (!group) groups.push((group = { section, title, stories: [] }));
    group.stories.push(s);
    sections.set(section, groups);
  }
  return sections;
}
