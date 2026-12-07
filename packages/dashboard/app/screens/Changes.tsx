import { useEffect, useMemo, useState } from "react";
import { api, ApiError, CHANGED_EVENT, type ChangeEntry, type DashboardState } from "../api.ts";
import { Diff } from "../Diff.tsx";
import { PaletteIcon, ComponentsIcon, DriftIcon } from "../icons.tsx";
import { PreviewFrame } from "../PreviewFrame.tsx";

const KIND = {
  tokens: { label: "토큰", icon: PaletteIcon },
  props: { label: "Props", icon: ComponentsIcon },
  drift: { label: "Drift 교체", icon: DriftIcon },
} as const;

function ago(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "방금";
  if (s < 3600) return `${Math.floor(s / 60)}분 전`;
  if (s < 86400) return `${Math.floor(s / 3600)}시간 전`;
  return new Date(iso).toLocaleDateString("ko-KR", { month: "long", day: "numeric" });
}

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86400000);
  if (d.toDateString() === today.toDateString()) return "오늘";
  if (d.toDateString() === yesterday.toDateString()) return "어제";
  return d.toLocaleDateString("ko-KR", { month: "long", day: "numeric" });
}

const GALLERY = "src/pages/gallery.stories.tsx::AllComponents";

function ChangeDetail({ entry, state, onReverted }: { entry: ChangeEntry; state: DashboardState; onReverted: () => void }) {
  const [view, setView] = useState<"after" | "before">("after");
  const [beforeCss, setBeforeCss] = useState<string>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const hasBefore = entry.kind === "tokens" || (entry.kind === "props" && !!entry.src && !!entry.beforeProps);
  const story = entry.storyId && state.stories.some((s) => s.id === entry.storyId) ? entry.storyId : state.stories.some((s) => s.id === GALLERY) ? GALLERY : state.stories[0]?.id;

  useEffect(() => {
    setView("after");
    setError(undefined);
    setBeforeCss(undefined);
    if (entry.kind === "tokens" && !entry.revertedAt) api.beforeCss(entry.id).then((r) => setBeforeCss(r.css), () => undefined);
  }, [entry.id]);

  // "Before" for props is the old values applied live to the changed usage; for tokens, the old token CSS.
  const override = useMemo(() => {
    if (entry.kind !== "props" || !entry.src || !entry.beforeProps) return null;
    if (view === "after") return { src: entry.src, props: {} };
    return { src: entry.src, props: Object.fromEntries(Object.entries(entry.beforeProps).map(([k, v]) => [k, v === null ? undefined : v])) };
  }, [entry, view]);

  const revert = async () => {
    setBusy(true);
    setError(undefined);
    try {
      await api.revertChange(entry.id);
      onReverted();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const Kind = KIND[entry.kind];
  return (
    <div className="change-detail">
      <header className="file-head">
        <div>
          <p className="change-kind">
            <Kind.icon width={14} height={14} /> {Kind.label} · {new Date(entry.at).toLocaleString("ko-KR")}
          </p>
          <h2>{entry.title}</h2>
          <p className="mono muted small-text">{entry.files.map((f) => f.display).join(" · ")}</p>
        </div>
        <div className="file-actions">
          {entry.revertedAt ? (
            <span className="pill">되돌림 · {ago(entry.revertedAt)}</span>
          ) : (
            <button className="secondary" disabled={busy || !entry.revertable} title={entry.revertable ? undefined : "이 변경 뒤에 파일이 다시 바뀌어 되돌릴 수 없다"} onClick={revert}>
              되돌리기
            </button>
          )}
        </div>
      </header>
      {error && <p className="notice error">{error}</p>}
      {!entry.revertedAt && !entry.revertable && <p className="notice warn">이 변경 뒤에 파일이 다시 바뀌어 여기서 되돌릴 수 없다. 편집기에서 고친다.</p>}

      <section className="detail-card">
        <h3>
          바꾼 값 <span className="count">{entry.details.length}</span>
        </h3>
        <ul className="value-changes">
          {entry.details.map((d, i) => (
            <li key={i}>
              <span className="mono label">{d.label}</span>
              <span className="mono from">{d.from ?? "(없음)"}</span>
              <span className="arrow">→</span>
              <span className="mono to">{d.to ?? "(없음)"}</span>
            </li>
          ))}
        </ul>
      </section>

      {story && !entry.revertedAt && (
        <section className="detail-card change-preview-card">
          <div className="change-preview-head">
            <h3>화면</h3>
            {hasBefore && (
              <div className="mode-switch text" role="group" aria-label="변경 전후">
                <button aria-pressed={view === "after"} onClick={() => setView("after")}>
                  변경 후
                </button>
                <button aria-pressed={view === "before"} onClick={() => setView("before")} disabled={entry.kind === "tokens" && !beforeCss}>
                  변경 전
                </button>
              </div>
            )}
          </div>
          <div className="change-preview">
            <PreviewFrame
              previewUrl={state.previewUrl}
              stories={state.stories}
              story={story}
              css={entry.kind === "tokens" && view === "before" ? beforeCss : undefined}
              selectedSrc={entry.src && !entry.src.startsWith("story:") ? entry.src : null}
              override={override}
            />
          </div>
        </section>
      )}

      <section className="detail-card">
        <h3>파일 변경</h3>
        {entry.files.map((f) => (
          <Diff key={f.display} file={f.display} lines={f.diff} />
        ))}
      </section>
    </div>
  );
}

export function ChangesScreen({ state, onChanged }: { state: DashboardState; onChanged: () => void }) {
  const [entries, setEntries] = useState<ChangeEntry[]>();
  const [selected, setSelected] = useState<string>();
  const [error, setError] = useState<string>();

  const load = () =>
    api.changes().then(
      (r) => {
        setEntries(r.entries);
        setSelected((cur) => cur ?? r.entries[0]?.id);
      },
      (e: Error) => setError(e.message),
    );
  useEffect(() => {
    load();
    window.addEventListener(CHANGED_EVENT, load);
    return () => window.removeEventListener(CHANGED_EVENT, load);
  }, []);

  const entry = entries?.find((e) => e.id === selected);
  const groups = useMemo(() => {
    const out = new Map<string, ChangeEntry[]>();
    for (const e of entries ?? []) out.set(dayLabel(e.at), [...(out.get(dayLabel(e.at)) ?? []), e]);
    return [...out];
  }, [entries]);

  return (
    <div className="workspace">
      <aside className="editor">
        <header className="editor-head">
          <h2>변경사항</h2>
        </header>
        <div className="editor-body change-list">
          {error && <p className="notice error">{error}</p>}
          {!entries ? (
            <p className="ed-note">불러오는 중…</p>
          ) : entries.length === 0 ? (
            <p className="ed-note">아직 바꾼 게 없다. 토큰 Apply, 요소 선택에서 소스에 저장, Drift 교체를 하면 여기에 쌓인다.</p>
          ) : (
            groups.map(([day, list]) => (
              <section key={day}>
                <h3 className="change-day">{day}</h3>
                <ul>
                  {list.map((e) => {
                    const Kind = KIND[e.kind];
                    return (
                      <li key={e.id}>
                        <button className={`change-row${e.id === selected ? " selected" : ""}${e.revertedAt ? " reverted" : ""}`} onClick={() => setSelected(e.id)}>
                          <span className={`change-icon ${e.kind}`}>
                            <Kind.icon width={16} height={16} />
                          </span>
                          <span className="change-text">
                            <span className="change-title">{e.title}</span>
                            <span className="change-sub">
                              {e.files[0]?.display.split("/").pop()} · {ago(e.at)}
                            </span>
                          </span>
                          {e.revertedAt && <span className="pill">되돌림</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </div>
      </aside>
      <section className="canvas detail-canvas">
        {entry ? (
          <ChangeDetail
            key={entry.id}
            entry={entry}
            state={state}
            onReverted={() => {
              load();
              onChanged();
            }}
          />
        ) : (
          <div className="empty-detail">
            <p>변경을 고르면 바꾼 값, 화면, 파일 차이를 보여준다.</p>
          </div>
        )}
      </section>
    </div>
  );
}
