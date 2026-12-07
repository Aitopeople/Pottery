import { useCallback, useMemo, useState } from "react";
import type { DashboardState, StoryArg, StoryInfo } from "../api.ts";
import { catalogFor, groupStories } from "../catalog.ts";
import { PreviewFrame } from "../PreviewFrame.tsx";

function ArgControl({ arg, onChange }: { arg: StoryArg; onChange: (value: unknown) => void }) {
  switch (arg.type) {
    case "boolean":
      return (
        <label className="toggle">
          <input type="checkbox" checked={arg.value === true} onChange={(e) => onChange(e.target.checked)} />
          <span className="toggle-track" />
        </label>
      );
    case "select":
      return (
        <select className="pill-select" value={String(arg.value ?? "")} onChange={(e) => onChange(e.target.value)} aria-label={arg.key}>
          {arg.options!.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      );
    case "number":
      return <input className="pill-input" type="number" value={Number(arg.value ?? 0)} onChange={(e) => onChange(Number(e.target.value))} aria-label={arg.key} />;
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

export function ComponentsScreen({ state }: { state: DashboardState }) {
  const sections = useMemo(() => groupStories(state.stories), [state.stories]);
  const groups = useMemo(() => [...sections.values()].flat(), [sections]);
  const [story, setStory] = useState(state.stories[0]?.id ?? "");
  const [info, setInfo] = useState<StoryInfo | undefined>();
  const [args, setArgs] = useState<Record<string, unknown>>({});
  const [tab, setTab] = useState<"props" | "spec" | "tokens">("props");

  const entry = state.stories.find((s) => s.id === story);
  const group = groups.find((g) => g.stories.some((s) => s.id === story));
  const item = entry ? catalogFor(state.catalog, entry.title) : undefined;
  const installed = item ? state.components.find((c) => c.name === item.name) : undefined;
  const editable = info?.args.filter((a) => a.type !== "readonly") ?? [];

  const select = (id: string) => {
    setStory(id);
    setArgs({});
    setInfo(undefined);
  };
  const onStoryInfo = useCallback((i: StoryInfo) => setInfo(i), []);

  return (
    <div className="workspace">
      <aside className="editor">
        <header className="editor-head">
          <h2>컴포넌트</h2>
        </header>
        <div className="editor-body">
          <section className="ed-section">
            <div className="prop-row">
              <span className="prop-label">컴포넌트</span>
              <div className="prop-control">
                <select className="pill-select" value={group?.stories[0].id ?? ""} onChange={(e) => select(e.target.value)} aria-label="컴포넌트">
                  {[...sections].map(([section, gs]) => (
                    <optgroup key={section} label={section}>
                      {gs.map((g) => (
                        <option key={g.title} value={g.stories[0].id}>
                          {g.title}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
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
                <p className="ed-note">{info?.hasRender ? "직접 그린 조합 예제라 바꿀 props가 없다. 다른 예제를 고른다." : "바꿀 수 있는 props가 없다."}</p>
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
      </aside>
      <section className="canvas">
        <PreviewFrame previewUrl={state.previewUrl} stories={state.stories} story={story} args={args} onStoryInfo={onStoryInfo} height="calc(100vh - 92px)" />
      </section>
    </div>
  );
}
