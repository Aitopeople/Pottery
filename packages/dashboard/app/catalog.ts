import { searchKey, targetFor } from "@ptry/core/discovery";
import { contractCopy } from "./contractCopy.ts";
import type { CatalogItem, DashboardState, ResolvedToken, StoryEntry } from "./api.ts";

/** Direct source references, not a count of rendered instances. */
export function relatedFiles(references: DashboardState["references"], path: string, users: CatalogItem[]) {
  const names = new Set(users.map(item => item.name));
  return (references ?? []).filter(f => f.tokens.includes(path) || f.components.some(c => names.has(c))).map(f => f.file);
}
import { messages } from "./i18n.tsx";

/** Return a specific capability when possible. Keep role-only registries searchable. */
export function matchingRoles(catalog: CatalogItem[], query: string) {
  const key = searchKey(query);
  if (!key) return [];
  const terms = query.trim().split(/\s+/).map(searchKey).filter(Boolean);
  const results: { item: CatalogItem; role: NonNullable<CatalogItem["roles"]>[number]; rank: number; capability?: string }[] = [];
  for (const item of catalog) {
    const caps = item.contract?.capabilities ?? [];
    const direct = targetFor(caps, query);
    const seen = new Set<string>();
    for (const role of item.roles ?? []) {
      const names = [role.export, item.name, item.title, ...role.ko, ...role.en].map(searchKey);
      const rank = names.includes(key) ? 0 : names.some(n => n.includes(key)) ? 1 :
        terms.every(term => names.some(n => n.includes(term))) ? 2 : -1;
      if (rank < 0) continue;
      const cap = direct?.exports.includes(role.export) ? direct : targetFor(caps, query, role.export);
      const capability = cap?.exports.includes(role.export) ? cap.id : undefined;
      if (capability) seen.add(capability);
      results.push({ item, role, rank, capability });
    }
    for (const cap of caps) {
      if (seen.has(cap.id)) continue;
      const exact = cap === direct;
      if (!exact && !cap.search?.some(alias => searchKey(alias).includes(key))) continue;
      const symbol = cap.exports.find(name => searchKey(name) === key) ?? cap.exports[0];
      results.push({ item, rank: exact ? 0 : 3, capability: cap.id,
        role: { export: symbol, ko: [], en: [], when: { ko: contractCopy(cap.summary, "ko"), en: cap.summary } } });
    }
  }
  return results.sort((a, b) => a.rank - b.rank);
}

/** Use only owned previews. A same-title local page must not replace an uninstalled item's contract. */
export function catalogPreviews(catalog: CatalogItem[], stories: StoryEntry[]) {
  const ids = new Map<string, string>();
  for (const story of stories) {
    if (story.id.startsWith("page:")) continue;
    const owner = previewOwner(catalog, story);
    if (owner && (!owner.previews || owner.previews.includes(story.file)) &&
      (!ids.has(owner.name) || story.name === "Default")) ids.set(owner.name, story.id);
  }
  return ids;
}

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

/** Keep owned previews together across title changes, without merging unrelated local files. */
export function groupStories(stories: StoryEntry[], catalog: CatalogItem[] = [], categories?: Map<string, string>): Map<string, StoryGroup[]> {
  const sections = new Map<string, StoryGroup[]>();
  const labels = new Map<string, string>();
  const owners = new Map(catalog.flatMap(item => (item.previews ?? []).map(file => [file, item] as const)));
  const byOwner = new Map<string, StoryGroup>();
  for (const s of stories) {
    const owner = owners.get(s.file);
    const existing = owner && byOwner.get(owner.name);
    if (existing) { existing.stories.push(s); continue; }
    const parts = s.title.split("/");
    const raw = (owner && categories?.get(owner.name)) || (parts.length > 1 ? parts[0].trim() : messages().preview.otherSection);
    const key = raw.normalize("NFC").toLowerCase();
    const section = labels.get(key) ?? raw;
    labels.set(key, section);
    const title = owner?.title ?? parts[parts.length - 1];
    const groups = sections.get(section) ?? [];
    let group = owner ? undefined : groups.find(g => g.title === title && g.stories[0].file === s.file);
    if (!group) groups.push((group = { section, title, stories: [] }));
    if (owner) byOwner.set(owner.name, group);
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
