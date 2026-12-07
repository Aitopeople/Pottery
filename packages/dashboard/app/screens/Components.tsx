import { useCallback, useMemo, useState } from "react";
import type { DashboardState, PropValue, Selection, StoryArg, StoryInfo } from "../api.ts";
import { catalogFor, groupStories } from "../catalog.ts";
import { PreviewFrame } from "../PreviewFrame.tsx";
import { NumberInput, Select, Switch } from "../controls.tsx";
import { SelectionPanel } from "./Inspect.tsx";

function ArgControl({ arg, onChange }: { arg: StoryArg; onChange: (value: unknown) => void }) {
  switch (arg.type) {
    case "boolean":
      return <Switch checked={arg.value === true} onChange={onChange} label={arg.key} />;
    case "select":
      return <Select value={String(arg.value ?? "")} onChange={onChange} label={arg.key} placeholder="기본값" options={arg.options!.map((o) => ({ label: o, value: o }))} />;
    case "number":
      return <NumberInput value={Number(arg.value ?? 0)} onChange={onChange} label={arg.key} />;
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

export function ComponentsScreen({ state: all }: { state: DashboardState }) {
  // Page files have their own screen; this one lists component examples only.
  const state = useMemo(() => ({ ...all, stories: all.stories.filter((s) => !s.id.startsWith("page:")) }), [all]);
  const sections = useMemo(() => groupStories(state.stories), [state.stories]);
  const groups = useMemo(() => [...sections.values()].flat(), [sections]);
  const [story, setStory] = useState(() => {
    const fromHash = decodeURIComponent(location.hash.split("/").slice(1).join("/"));
    return state.stories.some((s) => s.id === fromHash) ? fromHash : (state.stories[0]?.id ?? "");
  });
  const [info, setInfo] = useState<StoryInfo | undefined>();
  const [args, setArgs] = useState<Record<string, unknown>>({});
  const [tab, setTab] = useState<"props" | "spec" | "tokens">("props");
  const [inspecting, setInspecting] = useState(false);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [override, setOverride] = useState<{ src: string; props: Record<string, PropValue | undefined>; saved?: boolean } | null>(null);
  const [inspectError, setInspectError] = useState<string>();

  const entry = state.stories.find((s) => s.id === story);
  const group = groups.find((g) => g.stories.some((s) => s.id === story));
  const item = entry ? catalogFor(state.catalog, entry.title) : undefined;
  const installed = item ? state.components.find((c) => c.name === item.name) : undefined;
  const editable = info?.args.filter((a) => a.type !== "readonly") ?? [];

  const select = (id: string) => {
    setStory(id);
    // Keep the example in the address so a reload or a shared link opens it again.
    history.replaceState(null, "", `#components/${encodeURIComponent(id)}`);
    setArgs({});
    setInfo(undefined);
    setSelection(null);
  };
  const onStoryInfo = useCallback((i: StoryInfo) => setInfo(i), []);
  const onSelect = useCallback((s: Selection | null) => {
    setSelection(s);
    setInspectError(undefined);
  }, []);
  // Keep the instance count and live values fresh without resetting the panel.
  const onSelectionProps = useCallback((s: Selection) => setSelection((prev) => (prev && prev.src === s.src ? s : prev)), []);
  const closeSelection = () => {
    if (selection && override?.src === selection.src && !override.saved) setOverride({ src: selection.src, props: {} });
    setSelection(null);
  };

  return (
    <div className="workspace">
      <aside className="editor">
        <header className="editor-head">
          <h2>컴포넌트</h2>
        </header>
        {selection ? (
          <div className="editor-body">
            <SelectionPanel key={selection.src} selection={selection} onClose={closeSelection} onLive={setOverride} />
          </div>
        ) : (
          <div className="editor-body">
            {inspecting && <p className="notice confirm">미리보기에서 컴포넌트를 클릭하면 여기서 props를 바꿀 수 있다. Esc로 선택을 푼다.</p>}
            {inspectError && <p className="notice error">{inspectError}</p>}
            <section className="ed-section">
              <div className="prop-row">
                <span className="prop-label">컴포넌트</span>
                <div className="prop-control">
                  <Select
                    className="wide"
                    label="컴포넌트"
                    value={group?.stories[0].id ?? ""}
                    onChange={select}
                    groups={[...sections].map(([section, gs]) => ({ label: section, options: gs.map((g) => ({ label: g.title, value: g.stories[0].id })) }))}
                  />
                </div>
              </div>
              {item && (
                <p className="ed-note">
                  {item.description}
                  <span className="meta-line">
                    <span className={`pill maturity-${item.maturity}`}>{item.maturity}</span>
                    {installed && <span className="pill">{installed.modified.length ? "원본 대비 수정됨" : `설치됨 v${installed.version}`}</span>}
                  </span>
                </p>
              )}
              {group && group.stories.length > 1 && (
                <div className="chips wrap" role="group" aria-label="예제">
                  {group.stories.map((s) => (
                    <button key={s.id} aria-pressed={s.id === story} onClick={() => select(s.id)}>
                      {s.name}
                    </button>
                  ))}
                </div>
              )}
            </section>

            <nav className="editor-tabs inner" role="tablist">
              {(
                [
                  ["props", "Props"],
                  ["spec", "명세"],
                  ["tokens", "토큰"],
                ] as const
              ).map(([id, label]) => (
                <button key={id} role="tab" aria-selected={tab === id} disabled={id !== "props" && !item} onClick={() => setTab(id)}>
                  {label}
                </button>
              ))}
            </nav>

            {tab === "props" && (
              <section className="ed-section">
                {editable.length === 0 ? (
                  <p className="ed-note">
                    {story.startsWith("page:")
                      ? "페이지 파일을 그대로 띄운 화면이다. 위의 요소 선택을 켜고 고칠 컴포넌트를 누른다."
                      : info?.hasRender
                        ? "직접 그린 조합 예제라 바꿀 props가 없다. 요소 선택으로 안의 컴포넌트를 고친다."
                        : "바꿀 수 있는 props가 없다."}
                  </p>
                ) : (
                  editable.map((arg) => (
                    <div key={arg.key} className="prop-row">
                      <span className="prop-label mono">{arg.key}</span>
                      <div className="prop-control">
                        <ArgControl arg={arg} onChange={(v) => setArgs((prev) => ({ ...prev, [arg.key]: v }))} />
                      </div>
                    </div>
                  ))
                )}
                {Object.keys(args).length > 0 && (
                  <button className="link" onClick={() => setArgs({})}>
                    예제 값으로 되돌리기
                  </button>
                )}
              </section>
            )}
            {tab === "spec" && item?.spec && (
              <section className="ed-section">
                <Spec text={item.spec} />
              </section>
            )}
            {tab === "tokens" && item && (
              <section className="ed-section">
                {item.tokens.map((t) => (
                  <div key={t} className="prop-row">
                    <span className="prop-label mono">{t}</span>
                  </div>
                ))}
              </section>
            )}
          </div>
        )}
      </aside>
      <section className="canvas">
        <PreviewFrame
          previewUrl={state.previewUrl}
          stories={state.stories}
          story={story}
          args={args}
          onStoryInfo={onStoryInfo}
         
          inspecting={inspecting}
          onInspectingChange={setInspecting}
          selectedSrc={selection?.src ?? null}
          onSelect={onSelect}
          onSelectionProps={onSelectionProps}
          override={override}
          onInspectError={setInspectError}
        />
      </section>
    </div>
  );
}
