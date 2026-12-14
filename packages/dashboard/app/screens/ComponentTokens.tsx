import { useEffect, useMemo, useRef, useState } from "react";
import type { CatalogItem, DashboardState, ResolvedToken } from "../api.ts";
import { impactStories, relatedFiles, tokenUsage, matchesToken, tokenGroups } from "../catalog.ts";
import { Hint } from "../controls.tsx";
import { ChevronIcon, ResetIcon, SearchIcon } from "../icons.tsx";
import { useT } from "../i18n.tsx";
import { AdvancedRow, ComponentReference } from "./Theme.tsx";
import type { useTokenEditor } from "./TokenEditor.tsx";

type Editor = ReturnType<typeof useTokenEditor>;

function SizeSample({ token }: { token: ResolvedToken }) {
  if (!/^\d+(\.\d+)?px$/.test(token.light)) return null;
  if (token.namespace === "radius" || token.name.includes("radius")) {
    return <span className="token-radius" aria-hidden="true" style={{ borderTopLeftRadius: token.light }} />;
  }
  return <span className="token-size" aria-hidden="true"><span style={{ width: token.light }} /></span>;
}

export function ComponentTokens({ state, item, editor, previewId, onPreview }: {
  state: DashboardState; item: CatalogItem; editor: Editor; previewId: string;
  onPreview: (path: string, id: string, trigger: HTMLButtonElement) => void;
}) {
  const { components: m, theme } = useT();
  const { tokens, edits, setEdit } = editor;
  const source = state.tokens.semantic;
  const [query, setQuery] = useState("");
  const [onlyEdits, setOnlyEdits] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!editor.changeCount) setOnlyEdits(false);
  }, [editor.changeCount]);
  const filtering = !!query.trim() || onlyEdits;
  const users = useMemo(() => tokenUsage(state.catalog, tokens), [state.catalog, tokens]);
  const stories = useMemo(() => impactStories(state.catalog, state.stories), [state.catalog, state.stories]);
  const { slots, groups, missing } = useMemo(() => {
    // Keep registered rows stable. Follow draft references, retaining an edited
    // row even if another edit disconnects it from the component.
    const indirect = source.filter(t => t.namespace !== "component" &&
      (users(t.path).indirect.includes(item) || Object.hasOwn(edits, t.path)));
    return tokenGroups([...item.tokens, ...indirect.map(t => t.path)], source);
  }, [item, source, users, edits]);
  const byPath = useMemo(() => new Map(tokens.map((t) => [t.path, t])), [tokens]);
  const visible = (token: ResolvedToken) =>
    (!onlyEdits || edits[token.path] !== undefined) && matchesToken(token, byPath.get(token.path) ?? token, query);
  const visibleSlots = slots.filter(visible);
  const visibleGroups = [...groups].map(([key, list]) => [key, list.filter(visible)] as const).filter(([, list]) => list.length);
  const unresolved = onlyEdits ? [] : missing.filter((path) => path.toLowerCase().includes(query.trim().toLowerCase()));
  const count = visibleSlots.length + visibleGroups.reduce((total, [, items]) => total + items.length, 0) + unresolved.length;
  const commonUsers = new Set(visibleSlots.map((slot) => users(slot.path).all.map(c => c.title).join(", ")));
  const sameUsers = commonUsers.size === 1 && visibleSlots.length > 1;
  const easings = source.filter((t) => t.namespace === "ease").map((t) => ({ label: t.path, value: t.light }));
  const row = (token: ResolvedToken) => {
    const { path } = token;
    const slot = token.namespace === "component";
    const current = byPath.get(path) ?? token;
    const edit = edits[path];
    const { direct, indirect, all } = users(path);
    const names = all.map(c => c.title);
    const files = edit === undefined ? [] : relatedFiles(state.references, path, all);
    const usage = [
      direct.length && m.affected(direct.map(c => c.title).join(", ")),
      indirect.length && m.indirect(indirect.map(c => c.title).join(", ")),
    ].filter(Boolean).join(" · ") || m.useCount(0);
    const label = token.description ?? token.name;
    const onEdit = (v: typeof edit | undefined) => setEdit(path, v);
    return (
      <div key={path} className="component-token" data-edited={edit !== undefined || undefined}>
        {slot ? (
          <div className="token-reference">
            <span>{label}</span>
            <SizeSample token={current} />
            <ComponentReference token={token} tokens={tokens} label={label} edit={edit} onEdit={onEdit} />
          </div>
        ) : (
          <AdvancedRow error={editor.fieldError(path)} token={token} current={current} title={token.name || path} edit={edit} onEdit={onEdit} usedBy={names.join(", ")} easings={easings} />
        )}
        <div className="token-meta">
          <code>{path}</code>
          {!slot && <SizeSample token={current} />}
          {!slot && <Hint content={<span className="tooltip-text">{usage}</span>} side="right">
            <span tabIndex={0} aria-label={usage}>{m.useCount(names.length)}</span>
          </Hint>}
          {edit !== undefined && (
            <button type="button" className="icon-button" aria-label={m.tokenReset(path)} title={m.tokenReset(path)} onClick={(event) => {
              if (filtering) search.current?.focus();
              else event.currentTarget.closest(".component-token")?.querySelector<HTMLElement>("input, .select-trigger, .swatch-button")?.focus();
              onEdit(undefined);
            }}>
              <ResetIcon />
            </button>
          )}
        </div>
        {slot && !sameUsers && <p className="token-users">{usage}</p>}
        {edit !== undefined && all.length > 0 && (
          <details className="token-files impact-list">
            <summary>{m.impact(all.length)}</summary>
            <div className="impact-options">
              {[...direct, ...indirect].map(component => {
                const target = stories.get(component.name);
                return <div key={component.name}>
                  {target ? (
                    <button type="button" className="link" aria-pressed={previewId === target.id}
                      onClick={e => onPreview(path, target.id, e.currentTarget)}>{component.title}</button>
                  ) : <span>{component.title} · {m.noStory}</span>}
                  <span>{direct.includes(component) ? m.direct : m.via}</span>
                </div>;
              })}
            </div>
          </details>
        )}
        {files.length > 0 && (
          <details className="token-files">
            <summary>{m.relatedFiles(files.length)}</summary>
            <p>{m.referencesHint}</p>
            {files.map(file => <code key={file}>{file}</code>)}
          </details>
        )}
        {edit !== undefined && <p className="token-original">{m.savedValue(token.light === token.dark ? token.light : `${token.light} / ${token.dark}`)}</p>}
      </div>
    );
  };

  return (
    <fieldset className="component-tokens" disabled={editor.busy}>
      {(slots.length > 0 || groups.size > 0) && (
        <div className="token-filters">
          <label className="token-search">
            <SearchIcon />
            <input ref={search} type="search" aria-label={m.searchTokens} placeholder={m.searchTokens} value={query}
              onChange={(event) => setQuery(event.target.value)} />
          </label>
          <button type="button" aria-pressed={onlyEdits} disabled={!onlyEdits && !editor.changeCount}
            onClick={() => setOnlyEdits(!onlyEdits)}>{m.changedOnly}</button>
        </div>
      )}
      <div className="token-count" role="status">{filtering ? (count ? m.matchCount(count) : m.noMatches) : ""}</div>
      {filtering && !count && (
        <p className="ed-note">{m.noMatches} <button className="link" type="button"
          onClick={() => { setQuery(""); setOnlyEdits(false); search.current?.focus(); }}>{m.clearFilters}</button></p>
      )}
      {visibleSlots.length > 0 && (
        <section className="ed-section">
          <h3>{m.tokenSettings}</h3>
          <p className="ed-note">{m.scopeNote}</p>
          {sameUsers && <p className="token-users">{m.affected([...commonUsers][0] ?? "")}</p>}
          {visibleSlots.map(row)}
        </section>
      )}
      {visibleGroups.length > 0 && (
        <section className="ed-section">
          <h3>{m.shared}</h3>
          <p className="ed-note">{m.sharedNote}</p>
          {visibleGroups.map(([key, items], index) => (
            <details key={`${key}-${filtering}`} open={filtering || index === 0} className="token-group">
              <summary>
                <ChevronIcon size={15} />
                {theme.namespaces[key as keyof typeof theme.namespaces] ?? theme.motionGroups[key as keyof typeof theme.motionGroups] ?? key}
                <span>{items.length}</span>
                {items.some((t) => edits[t.path] !== undefined) && <span className="badge-dot" />}
              </summary>
              {key === "color" && <div className="mode-head"><span>{theme.light}</span><span>{theme.dark}</span></div>}
              {items.map(row)}
            </details>
          ))}
        </section>
      )}
      {unresolved.length > 0 && <section className="ed-section"><h3>{m.unresolved}</h3><code>{unresolved.join(" · ")}</code></section>}
      {!item.tokens.length && <p className="ed-note">{m.noTokens}</p>}
    </fieldset>
  );
}
