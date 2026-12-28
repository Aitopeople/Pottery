import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { StoryArg, StoryInfo } from "../api.ts";
import { previewOwner, groupStories, reviewPending } from "../catalog.ts";
import { PreviewFrame } from "../PreviewFrame.tsx";
import { moveEditorTab, NumberInput, Select, Switch } from "../controls.tsx";
import { ChevronIcon, ResetIcon } from "../icons.tsx";
import { useLocale, useT } from "../i18n.tsx";
import { previewName } from "../contractCopy.ts";
import { idFromHash, useInspect, usePreviewLink } from "../useInspect.ts";
import { ComponentTokens } from "./ComponentTokens.tsx";
import { TokenFooter, useTokenEditor, type TokenEditorProps } from "./TokenEditor.tsx";
import { SelectionPanel } from "./Inspect.tsx";

import { ContractPanel } from "../ContractPanel.tsx";
import { LatestChecks } from "../CheckEvidence.tsx";

const tabs = ["capabilities", "cases", "examples", "props", "style", "states", "usage", "spec", "tokens"] as const;
type Tab = typeof tabs[number];
const linkedTab = () => {
  const tab = new URLSearchParams(location.hash.split("?")[1]).get("tab");
  return tabs.find(id => id === tab) ?? (idFromHash() && !idFromHash().startsWith("item:") ? "props" : "capabilities");
};
const componentLink = (story: string, tab: Tab) =>
  `#components/${encodeURIComponent(story)}${tab === "props" ? "" : "?tab=" + tab}`;

function ArgControl({ arg, onChange }: { arg: StoryArg; onChange: (value: unknown) => void }) {
  const t = useT();
  switch (arg.type) {
    case "boolean":
      return <Switch checked={arg.value === true} onChange={onChange} label={arg.key} />;
    case "select":
      return <Select value={String(arg.value ?? "")} onChange={onChange} label={arg.key} placeholder={t.components.defaultValue} options={arg.options!.map((o) => ({ label: o, value: o }))} />;
    case "number":
      return <NumberInput min={arg.min} max={arg.max} step={arg.step} value={Number(arg.value ?? 0)} onChange={onChange} label={arg.key} />;
    case "text":
      return <input className="pill-input wide" value={String(arg.value ?? "")} onChange={(e) => onChange(e.target.value)} aria-label={arg.key} />;
    default:
      return <span className="muted mono">{String(arg.value)}</span>;
  }
}

/** Plain rendering of the spec markdown: headings, bullets, paragraphs. Rule blocks are hidden. */
function Spec({ text }: { text: string }) {
  const blocks = text.replace(/```pottery-rules[\s\S]*?```/g, "").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="spec">
      {blocks.map((b, i) => {
        if (b.startsWith("# ")) return null;
        if (b.startsWith("## ")) return <h4 key={i}>{b.slice(3)}</h4>;
        if (b.startsWith("- "))
          return (
            <ul key={i}>
              {b.split("\n").map((l, j) => (
                <li key={j}>{l.replace(/^- /, "").replace(/`/g, "")}</li>
              ))}
            </ul>
          );
        return <p key={i}>{b.replace(/`/g, "")}</p>;
      })}
    </div>
  );
}

export function ComponentsScreen(props: TokenEditorProps) {
  const { state: all } = props;
  const editor = useTokenEditor(props);
  const { t, locale } = useLocale();
  // Page files have their own screen; this one lists component examples only.
  const state = useMemo(() => ({ ...all, stories: all.stories.filter((s) => !s.id.startsWith("page:")) }), [all]);
  // `t` is a dependency: groupStories names the fallback section in the current language.
  const sections = useMemo(() => groupStories(state.stories), [state.stories, t]);
  const groups = useMemo(() => [...sections.values()].flat(), [sections]);
  // Keep metadata reachable without installing the preview files.
  const extra = useMemo(() => {
    const represented = new Set(state.stories.map(s => {
      const owner = previewOwner(state.catalog, s);
      return !owner?.previews || owner.previews.includes(s.file) ? owner?.name : undefined;
    }));
    return state.catalog.filter(i => !represented.has(i.name)).map(i => ({ id: "item:" + i.name, item: i }));
  }, [state.stories, state.catalog]);
  const [story, setStory] = useState(() => {
    const fromHash = idFromHash();
    return [...state.stories, ...extra].some(s => s.id === fromHash) ? fromHash : (state.stories[0]?.id ?? extra[0]?.id ?? "");
  });
  const [effectsPanel, setEffectsPanel] = useState<HTMLDivElement | null>(null);
  const [info, setInfo] = useState<StoryInfo | undefined>();
  const [args, setArgs] = useState<Record<string, unknown>>({});
  const entry = state.stories.find((s) => s.id === story);
  const item = entry ? previewOwner(state.catalog, entry) : extra.find(x => x.id === story)?.item;
  const [filters, setFilters] = useState({ name: "", query: "", onlyEdits: false });
  useEffect(() => {
    if (!editor.changeCount) setFilters(f => f.onlyEdits ? { ...f, onlyEdits: false } : f);
  }, [editor.changeCount]);
  const [requestedTab, setTab] = useState<Tab>(() => item ? linkedTab() : "props");
  const tab = item ? requestedTab : "props";
  const body = useRef<HTMLDivElement>(null);
  // When the previous tab was scrolled, start the next one below the sticky tabs.
  // Selecting a different preview of the same component keeps the reading position.
  useLayoutEffect(() => {
    const el = body.current;
    if (!el?.scrollTop) return;
    const panel = el.querySelector<HTMLElement>('[role="tabpanel"]');
    const tabs = el.querySelector<HTMLElement>('[role="tablist"]');
    if (panel && tabs) el.scrollTop += Math.min(0, panel.getBoundingClientRect().top - tabs.getBoundingClientRect().bottom);
  }, [tab, item?.name]);
  // Keep the editor mounted while borrowing just the canvas for another story.
  const [impact, setImpact] = useState<{ path: string; id: string; trigger: HTMLButtonElement }>();
  const back = useRef<HTMLButtonElement>(null);
  const target = impact && editor.edits[impact.path] !== undefined ? state.stories.find(s => s.id === impact.id) : undefined;
  useEffect(() => {
    if (impact && !target) setImpact(undefined);
    if (target) back.current?.focus();
  }, [impact, target?.id]);
  const returnToEditor = () => {
    setImpact(undefined);
    const trigger = impact?.trigger;
    if (trigger?.isConnected && trigger.getClientRects().length) trigger.focus();
    else editor.panel.current?.focus();
  };
  const { inspecting, setInspecting, selection, override, setOverride, inspectError, setInspectError, onSelect, onSelectionProps, closeSelection, reset } = useInspect();

  const group = groups.find((g) => g.stories.some((s) => s.id === story));
  const examples = group?.stories ?? [];
  const position = examples.findIndex((s) => s.id === story);
  const installed = item ? state.components.find((c) => c.name === item.name) : undefined;
  const files = state.references?.filter(f => item && f.components.includes(item.name)) ?? [];
  const omitted = state.components.filter(c => c.examples === "omitted");
  const editable = info?.args.filter((a) => a.type !== "readonly") ?? [];

  const alternative = examples.find(s => s.name === info?.editableStory);
  const changeArg = (arg: StoryArg, value: unknown) => setArgs((prev) => {
    const next = { ...prev };
    if (value === arg.initial || (arg.type === "select" && value === String(arg.initial))) delete next[arg.key];
    else next[arg.key] = value;
    return next;
  });

  const select = (id: string, nextTab = tab) => {
    if (id !== story && editor.changeCount && !group?.stories.some((s) => s.id === id)) {
      if (editor.busy || !window.confirm(t.components.leaveEdits)) {
        history.replaceState(null, "", componentLink(story, tab));
        return;
      }
      editor.reset();
    }
    const target = state.stories.find((s) => s.id === id);
    setImpact(undefined);
    const active = target ? (previewOwner(state.catalog, target) ? nextTab : "props") : nextTab === "props" || nextTab === "states" ? "capabilities" : nextTab;
    setTab(active);
    history.replaceState(null, "", componentLink(id, active));
    if (id === story) return;
    setStory(id);
    setArgs({});
    setInfo(undefined);
    reset();
  };
  usePreviewLink([...state.stories, ...extra], (id) => select(id, linkedTab()));
  // Info for a story the user already left (a slow import finishing late) is ignored.
  const storyRef = useRef(story);
  storyRef.current = story;
  const onStoryInfo = useCallback((i: StoryInfo) => {
    if (i.id === storyRef.current) setInfo(i);
  }, []);

  return (
    <div className="workspace">
      <aside ref={editor.panel} tabIndex={-1} className="editor component-editor">
        <header className="editor-head">
          <h2>{t.components.title}</h2>
          {!selection && (
            <Select
              label={t.components.component}
              value={group?.stories[0].id ?? story}
              onChange={select}
              groups={[...[...sections].map(([section, gs]) => ({ label: section, options: gs.map(g => ({ label: g.title, value: g.stories[0].id })) })),
                ...(extra.length ? [{ label: t.components.noPreview, options: extra.map(x => ({ label: x.item.title, value: x.id })) }] : [])]}
            />
          )}
        </header>
        {selection ? (
          <div className="editor-body">
            <SelectionPanel key={selection.src} selection={selection} onClose={closeSelection} onLive={setOverride} />
          </div>
        ) : (
          <div className="editor-body" ref={body}>
            {inspecting && <p className="notice confirm">{t.components.inspectHint}</p>}
            {inspectError && <p className="notice error">{inspectError}</p>}
            <LatestChecks state={state} />
            {omitted.length > 0 && <details className="token-files" open={!entry}>
              <summary>{t.components.noStory} · {omitted.length}</summary>
              <p>{t.components.omitted}</p>
              {omitted.map(c => <code key={c.name}>pnpm exec pottery add {c.name} --examples</code>)}
            </details>}
            <section className="component-intro">
              {item && (
                <p className="ed-note">
                  {item.description}
                  <span className="meta-line">
                    <span className={`pill maturity-${item.maturity}`}>
                      {Object.hasOwn(t.components.maturity, item.maturity)
                        ? t.components.maturity[item.maturity as keyof typeof t.components.maturity] : item.maturity}
                    </span>
                    {reviewPending(item.maturity, item) && (
                      <span className="pill" title={t.components.reviewPendingHint}>
                        {t.components.reviewPending}
                      </span>
                    )}
                    {installed && <span className="pill">{installed.modified.length ? t.components.modified : t.components.installed(installed.version)}</span>}
                  </span>
                </p>
              )}
              {examples.length > 1 && (
                <div className="story-picker" role="group" aria-label={t.components.stories}>
                  <span>{t.components.stories}</span>
                  <Select label={t.components.stories} value={story} onChange={select}
                    options={examples.map((s) => ({ label: item?.contract ? previewName(s.name, locale) : s.name, value: s.id }))} />
                  <span className="story-position">{position + 1} / {examples.length}</span>
                  <button className="icon-button" aria-label={t.components.previousStory} title={t.components.previousStory}
                    onClick={() => select(examples[(position + examples.length - 1) % examples.length].id)}>
                    <ChevronIcon size={16} style={{ transform: "rotate(180deg)" }} />
                  </button>
                  <button className="icon-button" aria-label={t.components.nextStory} title={t.components.nextStory}
                    onClick={() => select(examples[(position + 1) % examples.length].id)}>
                    <ChevronIcon size={16} />
                  </button>
                </div>
              )}
            </section>

            <nav className="editor-tabs inner" role="tablist" aria-label={t.components.title} onKeyDown={moveEditorTab}>
              {tabs.map(id => (
                <button key={id} id={`component-tab-${id}`} role="tab" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1}
                  aria-controls="component-panel" disabled={(id !== "props" && !item) || (!entry && (id === "props" || id === "states"))} onClick={() => select(story, id)}>
                  {t.components.tabs[id]}{id === "tokens" && editor.changeCount > 0 && <span className="badge-dot">{editor.changeCount}</span>}
                </button>
              ))}
            </nav>

            <div id="component-panel" role="tabpanel" aria-labelledby={`component-tab-${tab}`} tabIndex={0}>
            {item && (tab === "capabilities" || tab === "cases" || tab === "examples") &&
              <ContractPanel item={item} tab={tab} previews={state.stories.filter(s => item.previews?.includes(s.file) ?? examples.includes(s))} current={story} select={select} onSaved={props.onApplied} />}
            {tab === "props" && (
              <section className="ed-section">
                {editable.length > 0 && <p className="ed-note">{t.components.previewOnly}</p>}
                {info?.flowSteps ? <p className="ed-note">{t.components.flowNote(info.flowSteps)}</p> : null}
                <div ref={setEffectsPanel} className="effect-slot" />
                {editable.length === 0 ? (
                  <p className="ed-note empty-props">
                    {story.startsWith("page:")
                      ? t.components.noPropsPage
                      : info?.hasRender
                        ? t.components.noPropsComposed
                        : t.components.noProps}
                    {alternative && alternative.id !== story && (
                      <>{" "}<button className="link" onClick={() => {
                        select(alternative.id);
                        editor.panel.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
                      }}>{t.components.editExample(item?.contract ? previewName(alternative.name, locale) : alternative.name)}</button></>
                    )}
                  </p>
                ) : (
                  editable.map((arg) => (
                    <div key={arg.key} className={Object.hasOwn(args, arg.key) ? "prop-row changed" : "prop-row"}>
                      <span className="prop-label mono">{arg.key}</span>
                      <div className="prop-control">
                        <ArgControl arg={{ ...arg, value: Object.hasOwn(args, arg.key) ? args[arg.key] : arg.initial }} onChange={(v) => changeArg(arg, v)} />
                      </div>
                      {Object.hasOwn(args, arg.key) && <div className="arg-original">
                        <span>{t.components.storyValue(String(arg.initial ?? t.components.defaultValue))}</span>
                        <button type="button" className="icon-button" aria-label={t.components.tokenReset(arg.key)} onClick={(event) => {
                          const field = event.currentTarget.closest(".prop-row")?.querySelector(".prop-control");
                          (field?.querySelector<HTMLInputElement>("input:not([aria-hidden])") ?? field?.querySelector("button"))?.focus();
                          changeArg(arg, arg.initial);
                        }}><ResetIcon /></button>
                      </div>}
                    </div>
                  ))
                )}
                {Object.keys(args).length > 0 && (
                  <button className="link" onClick={() => { editor.panel.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus(); setArgs({}); }}>
                    {t.components.resetArgs}
                  </button>
                )}
              </section>
            )}
            {tab === "states" && (
              <section className="ed-section">
                <div className="state-list" role="group" aria-label={t.components.stories}>
                  {examples.map(s => <button key={s.id} type="button" title={s.name} aria-pressed={s.id === story} onClick={() => select(s.id)}>{item?.contract ? previewName(s.name, locale) : s.name}</button>)}
                </div>
                {!!info?.flowSteps && <p className="ed-note">{t.components.flowNote(info.flowSteps)}</p>}
                <p className="ed-note">{t.components.previewOnly}</p>
              </section>
            )}
            {tab === "usage" && item && (
              <section className="ed-section usage-files">
                <h3>{t.components.relatedFiles(files.length)}</h3>
                {files.length === 0 && <p className="ed-note">{t.components.noFiles}</p>}
                {files.map(f => <code key={f.file}>{f.file}</code>)}
                {!!installed?.modified.length && <>
                  <h3>{t.components.modified}</h3>
                  {installed.modified.map(file => <code key={file}>{file}</code>)}
                </>}
                <h3>{t.components.component}</h3>
                <code>{item.exports.join(", ")}</code>
              </section>
            )}
            {tab === "spec" && item?.spec && (
              <section className="ed-section">
                <div lang={item.specLocale}><Spec text={item.spec} /></div>
              </section>
            )}
            {(tab === "tokens" || tab === "style") && item && <ComponentTokens
              filters={tab === "tokens" && filters.name === item.name ? filters : undefined}
              onFilter={(query, onlyEdits) => setFilters({ name: item.name, query, onlyEdits })}
              styleOnly={tab === "style"} key={item.name + tab} item={item} state={state} editor={editor}
              previewId={target?.id ?? story} onPreview={(path, id, trigger) => {
                setInspecting(false);
                setImpact(id === story ? undefined : { path, id, trigger });
              }} />}
            </div>
          </div>
        )}
        <TokenFooter editor={editor} onDiscard={editor.discard} />
      </aside>
      <section className="canvas">
        {target && (
          <div className="impact-bar">
            <button ref={back} className="secondary small" type="button" onClick={returnToEditor}>{t.components.backTo(group?.title ?? item?.title ?? story)}</button>
            <strong>{target.title.split("/").pop()} · {target.name}</strong>
          </div>
        )}
        {!entry && item && !target ? <p className="ed-note">{item.title} · {t.components.noPreview}</p> : <PreviewFrame
          previewUrl={state.previewUrl}
          effectsPanel={effectsPanel}
          stories={state.stories}
          story={target?.id ?? story}
          args={target ? undefined : args}
          onStoryInfo={onStoryInfo}
          compareThemes
          css={editor.previewCss}
          inspecting={inspecting}
          onInspectingChange={target ? undefined : setInspecting}
          selectedSrc={selection?.src ?? null}
          onSelect={onSelect}
          onSelectionProps={onSelectionProps}
          override={override}
          onInspectError={setInspectError}
        />}
      </section>
    </div>
  );
}
