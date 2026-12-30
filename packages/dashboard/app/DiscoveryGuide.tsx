import type { CatalogItem, DashboardState } from "./api.ts";
import { contractCopy } from "./contractCopy.ts";
import { useLocale } from "./i18n.tsx";

type Guide = NonNullable<DashboardState["discovery"]>;
export type View = Guide["topics"][number]["kind"] | "components";

export function GuideNav({ view, change }: { view: View; change: (view: View) => void }) {
  const { t: { components: t } } = useLocale();
  return <div className="guide-nav" role="group" aria-label={t.explore}>
    {(["foundations", "components", "patterns"] as const).map(id =>
      <button type="button" key={id} aria-pressed={view === id} onClick={() => change(id)}>
        {id === "components" ? t.title : t[id]}
      </button>)}
  </div>;
}

export function GuideTopics({ guide, view, catalog, item, choose, inspect }: {
  guide: Guide;
  view: Exclude<View, "components">;
  catalog: CatalogItem[];
  item?: CatalogItem;
  choose: (name: string, capability: string) => boolean;
  inspect: (tab: "usage" | "tokens") => void;
}) {
  const { locale, t: { components: t } } = useLocale();
  const targets = new Map(catalog.flatMap(owner => (owner.contract?.capabilities ?? [])
    .map(cap => [cap.id, { owner, cap }] as const)));
  const related = (id: string) => item && targets.get(id)?.owner.name === item.name;
  const topics = guide.topics.filter(topic => topic.kind === view)
    .sort((a, b) => Number(b.links.some(related)) - Number(a.links.some(related)));
  return <section className="editor-body guide-topics" aria-label={t[view]}>
    <p>{view === "patterns" ? t.patternHint : t.foundationHint}</p>
    {item && <div className="guide-context">
      <strong>{item.title}</strong>
      <button type="button" onClick={() => inspect("tokens")}>{t.tabs.tokens}</button>
      <button type="button" onClick={() => inspect("usage")}>{t.tabs.usage}</button>
      <a href="#drift">Drift</a>
    </div>}
    {topics.map(topic => {
      const links = topic.links.flatMap(id => targets.has(id) ? [targets.get(id)!] : []);
      if (!links.length) return null;
      return <article key={topic.id}>
        <h3>{topic.title[locale]}</h3>
        <p>{topic.text[locale]}</p>
        <div className="guide-links">{links.map(({ owner, cap }) => {
          const label = cap.search?.find(s => /[가-힣]/.test(s) === (locale === "ko"));
          const title = contractCopy(cap.summary, locale);
          return <button key={cap.id} type="button" title={title} aria-label={owner.title + " · " + (label ?? title)}
            onClick={() => choose(owner.name, cap.id)}>{label ?? cap.exports[0]}</button>;
        })}</div>
      </article>;
    })}
  </section>;
}
