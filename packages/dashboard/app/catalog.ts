import type { CatalogItem, DashboardState, ResolvedToken, StoryEntry } from "./api.ts";

/** Direct source references, not a count of rendered instances. */
export function relatedFiles(references: DashboardState["references"], path: string, users: CatalogItem[]) {
  const names = new Set(users.map(item => item.name));
  return (references ?? []).filter(f => f.tokens.includes(path) || f.components.some(c => names.has(c))).map(f => f.file);
}
import { messages } from "./i18n.tsx";

/** Registry token entries may name a group ("color.primary") or a wildcard ("spacing.*"). */
export function tokenMatches(entry: string, path: string): boolean {
  if (entry.endsWith(".*")) return path.startsWith(entry.slice(0, -1));
  return path === entry || path.startsWith(`${entry}.`);
}

/** Beta or stable, but nobody has recorded the design review that the beta gate asks for. */
export const reviewPending = (maturity: string | undefined, item: CatalogItem | undefined): boolean =>
  (maturity === "beta" || maturity === "stable") && item !== undefined && !item.designReview;

/** Keep light and dark paths separate. Crossing modes can invent a dependency. */
export function tokenUsage(catalog: CatalogItem[], tokens: ResolvedToken[]) {
  const byPath = new Map(tokens.map(t => [t.path, t]));
  const users = new Map(tokens.map(t => [t.path, new Set<CatalogItem>()]));
  const direct = new Map<string, Set<CatalogItem>>();
  for (const token of tokens) {
    const registered = catalog.filter(c => c.tokens.some(entry => tokenMatches(entry, token.path)));
    direct.set(token.path, new Set(registered));
    for (const mode of ["light", "dark"] as const) {
      const seen = new Set<string>();
      let current: ResolvedToken | undefined = token;
      while (current && !seen.has(current.path)) {
        seen.add(current.path);
        const set = users.get(current.path)!;
        for (const item of registered) set.add(item);
        const ref: string | undefined = typeof current.ref === "string" ? current.ref : current.ref?.[mode];
        const next: string | undefined = ref?.trim().match(/^\{([^}]+)\}$/)?.[1];
        current = next ? byPath.get(next) : undefined;
      }
    }
  }
  return (path: string) => {
    const all = [...(users.get(path) ?? [])];
    return { all, direct: [...(direct.get(path) ?? [])], indirect: all.filter(c => !direct.get(path)?.has(c)) };
  };
}

/** Keep the row visible when editing the value that led the user to it. */
export function matchesToken(source: ResolvedToken, current: ResolvedToken, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const fields = [source.path, source.description, source.cssVar, source.light, source.dark, source.ref,
    current.light, current.dark, current.ref, source.editor?.original, current.editor?.original];
  return fields.flatMap(v => v && typeof v === "object" ? [v.light, v.dark] : [v]).some((value) => typeof value === "string" && value.toLowerCase().includes(q));
}

/** Match saved definitions in registration order and append any indirect references. */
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

/** One representative story per catalog item, independent of the source story's Props. */
export function impactStories(catalog: CatalogItem[], stories: StoryEntry[]) {
  const representatives = new Map<string, StoryEntry>();
  for (const story of stories) {
    if (story.id.startsWith("page:")) continue;
    const item = catalogFor(catalog, story.title);
    if (item && (!representatives.has(item.name) || story.name === "Default")) representatives.set(item.name, story);
  }
  return representatives;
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

/** The lock identifies installed examples even when a local author changes a story title. */
export function previewOwner(catalog: CatalogItem[], story: StoryEntry) {
  const owner = catalog.find(item => item.previews?.includes(story.file));
  if (owner) return owner;
  const guess = catalogFor(catalog, story.title);
  // Preserve token/prop tools for local stories without assigning registry verification records.
  if (!guess?.previews) return guess;
  return { ...guess, contract: undefined, keyboard: undefined, checks: undefined };
}
