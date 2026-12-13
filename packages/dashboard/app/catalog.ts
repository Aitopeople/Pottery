import type { CatalogItem, ResolvedToken, StoryEntry } from "./api.ts";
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

/** Keep the row visible when editing the value that led the user to it. */
export function matchesToken(source: ResolvedToken, current: ResolvedToken, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const fields = [source.path, source.description, source.cssVar, source.light, source.dark, source.ref,
    current.light, current.dark, current.ref];
  return fields.some((value) => typeof value === "string" && value.toLowerCase().includes(q));
}

/** Match against definitions, never against a preview. A changed reference must not reorder controls. */
export function tokenGroups(entries: string[], tokens: ResolvedToken[]) {
  const slots: ResolvedToken[] = [];
  const groups = new Map<string, ResolvedToken[]>();
  const missing: string[] = [];
  const seen = new Set<string>();
  for (const entry of entries) {
    const matches = tokens.filter((t) => tokenMatches(entry, t.path));
    if (!matches.length) missing.push(entry);
    for (const token of matches) {
      if (seen.has(token.path)) continue;
      seen.add(token.path);
      if (token.namespace === "component") slots.push(token);
      else {
        const key = token.namespace;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key)!.push(token);
      }
    }
  }
  return { slots, groups, missing };
}

/** Story title "Components/Data Table" → catalog item titled "Data Table". */
export function catalogFor(catalog: CatalogItem[], storyTitle: string): CatalogItem | undefined {
  const leaf = storyTitle.split("/").pop() ?? "";
  const exact = catalog.find((c) => c.title === leaf);
  if (exact) return exact;
  // Some installed stories use sentence case while the registry uses title case.
  const lower = leaf.toLowerCase();
  const matches = catalog.filter((c) => c.title.toLowerCase() === lower);
  return matches.length === 1 ? matches[0] : undefined;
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
