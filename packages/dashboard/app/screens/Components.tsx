import { useCallback, useMemo, useState } from "react";
import type { DashboardState, StoryArg, StoryInfo } from "../api.ts";
import { catalogFor, groupStories } from "../catalog.ts";
import { PreviewFrame } from "../PreviewFrame.tsx";

const MATURITY_LABEL: Record<string, string> = { experimental: "experimental", beta: "beta", stable: "stable", deprecated: "deprecated" };

function ArgControl({ arg, onChange }: { arg: StoryArg; onChange: (value: unknown) => void }) {
  switch (arg.type) {
    case "boolean":
      return (
        <label className="switch">
          <input type="checkbox" checked={arg.value === true} onChange={(e) => onChange(e.target.checked)} />
          <span>{arg.value === true ? "켜짐" : "꺼짐"}</span>
        </label>
      );
    case "select":
      return (
        <div className="segmented wrap" role="group" aria-label={arg.key}>
          {arg.options!.map((o) => (
            <button key={o} aria-pressed={arg.value === o} onClick={() => onChange(o)}>
              {o}
            </button>
          ))}
        </div>
      );
    case "number":
      return <input type="number" value={Number(arg.value ?? 0)} onChange={(e) => onChange(Number(e.target.value))} />;
    case "text":
      return <input type="text" value={String(arg.value ?? "")} onChange={(e) => onChange(e.target.value)} />;
    default:
      return <span className="muted mono">{String(arg.value)}</span>;
  }
}

/** Render the spec's markdown as plain blocks: headings, bullets, paragraphs. Rule blocks are hidden. */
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
  const [story, setStory] = useState(state.stories[0]?.id ?? "");
  const [info, setInfo] = useState<StoryInfo | undefined>();
  const [args, setArgs] = useState<Record<string, unknown>>({});
  const [tab, setTab] = useState<"props" | "spec" | "tokens">("props");

  const entry = state.stories.find((s) => s.id === story);
  const item = entry ? catalogFor(state.catalog, entry.title) : undefined;
  const installed = item ? state.components.find((c) => c.name === item.name) : undefined;

  const select = (id: string) => {
    setStory(id);
    setArgs({});
    setInfo(undefined);
  };
  const onStoryInfo = useCallback((i: StoryInfo) => setInfo(i), []);
  const editable = info?.args.filter((a) => a.type !== "readonly") ?? [];

  return (
    <div className="components-layout">
      <nav className="panel story-nav" aria-label="컴포넌트 목록">
        {[...sections].map(([section, groups]) => (
          <div key={section} className="story-section">
            <h3>{section}</h3>
            {groups.map((g) => (
              <div key={g.title} className="story-group">
                <button className={`story-title${g.stories.some((s) => s.id === story) ? " active" : ""}`} onClick={() => select(g.stories[0].id)}>
                  {g.title}
                </button>
                {g.stories.some((s) => s.id === story) && (
                  <ul>
                    {g.stories.map((s) => (
                      <li key={s.id}>
                        <button aria-current={s.id === story ? "true" : undefined} onClick={() => select(s.id)}>
                          {s.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        ))}
      </nav>

      <section className="panel preview-panel">
        <header className="component-head">
          <div>
            <h2>
              {entry?.title.split("/").pop()} <span className="muted">· {entry?.name}</span>
            </h2>
            {item && <p className="muted">{item.description}</p>}
          </div>
          <div className="tree-badges">
            {item && <span className={`pill maturity-${item.maturity}`}>{MATURITY_LABEL[item.maturity] ?? item.maturity}</span>}
            {installed && <span className="pill">{installed.modified.length ? "원본 대비 수정됨" : `설치됨 v${installed.version}`}</span>}
          </div>
        </header>
        <PreviewFrame previewUrl={state.previewUrl} stories={state.stories} story={story} args={args} onStoryInfo={onStoryInfo} height="calc(100vh - 190px)" />
      </section>

      <aside className="panel side-panel">
        <nav className="tabs" aria-label="정보">
          <button aria-pressed={tab === "props"} onClick={() => setTab("props")}>
            Props
          </button>
          <button aria-pressed={tab === "spec"} onClick={() => setTab("spec")} disabled={!item?.spec}>
            명세
          </button>
          <button aria-pressed={tab === "tokens"} onClick={() => setTab("tokens")} disabled={!item}>
            토큰
          </button>
        </nav>
        {tab === "props" &&
          (editable.length === 0 ? (
            <p className="muted">
              {info?.hasRender ? "이 예제는 직접 그린 조합이라 바꿀 props가 없다. 다른 예제를 고른다." : "바꿀 수 있는 props가 없다."}
            </p>
          ) : (
            <div className="arg-list">
              {editable.map((arg) => (
                <div key={arg.key} className="arg-row">
                  <span className="mono">{arg.key}</span>
                  <ArgControl arg={arg} onChange={(v) => setArgs((prev) => ({ ...prev, [arg.key]: v }))} />
                </div>
              ))}
              {Object.keys(args).length > 0 && (
                <button className="secondary small" onClick={() => setArgs({})}>
                  예제 값으로 되돌리기
                </button>
              )}
            </div>
          ))}
        {tab === "spec" && item?.spec && <Spec text={item.spec} />}
        {tab === "tokens" && item && (
          <ul className="plain">
            {item.tokens.map((t) => (
              <li key={t} className="mono">
                {t}
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
