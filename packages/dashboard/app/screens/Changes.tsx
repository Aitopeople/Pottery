import { useEffect, useMemo, useState } from "react";
import { api, ApiError, CHANGED_EVENT, type ChangeEntry, type DashboardState, type DiffLine, type WorkingChange } from "../api.ts";
import { Diff } from "../Diff.tsx";
import { ComponentsIcon, DriftIcon, FileIcon16, PaletteIcon } from "../icons.tsx";
import { editorLink } from "./Drift.tsx";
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

const STATUS: Record<WorkingChange["status"], string> = {
  modified: "수정",
  added: "추가",
  deleted: "삭제",
  untracked: "새 파일",
  renamed: "이름 바뀜",
};

function WorkingDetail({ file, state }: { file: WorkingChange; state: DashboardState }) {
  const [diff, setDiff] = useState<{ diff?: DiffLine[]; skipped?: "binary" | "large" }>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    setDiff(undefined);
    setError(undefined);
    api.workingDiff(file.rel).then(setDiff, (e: Error) => setError(e.message));
  }, [file.rel]);
  const story = file.storyId && state.stories.some((s) => s.id === file.storyId) ? file.storyId : undefined;
  return (
    <div className="change-detail">
      <header className="file-head">
        <div>
          <p className="change-kind">
            <FileIcon16 width={14} height={14} /> 커밋 안 된 변경 · {STATUS[file.status]}
          </p>
          <h2>{file.display.split("/").pop()}</h2>
          <p className="mono muted small-text">{file.display}</p>
        </div>
        <div className="file-actions">
          {file.projectPath && file.status !== "deleted" && (
            <a className="button secondary" href={editorLink(state.project.root, file.projectPath, 1)}>
              편집기에서 열기
            </a>
          )}
        </div>
      </header>
      <p className="notice">
        대시보드 밖(편집기, 다른 도구)에서 바뀐 파일이다. 여기서는 되돌리지 않는다. 되돌리려면 <code>git restore {file.rel}</code>
      </p>
      {story && file.status !== "deleted" && (
        <section className="detail-card change-preview-card">
          <div className="change-preview-head">
            <h3>화면</h3>
          </div>
          <div className="change-preview">
            <PreviewFrame previewUrl={state.previewUrl} stories={state.stories} story={story} />
          </div>
        </section>
      )}
      <section className="detail-card">
        <h3>HEAD 대비 변경</h3>
        {error && <p className="notice error">{error}</p>}
        {!diff && !error && <p className="muted small-text">불러오는 중…</p>}
        {diff?.skipped && <p className="muted small-text">{diff.skipped === "binary" ? "바이너리 파일이라 차이를 보여주지 않는다." : "파일이 커서 차이를 생략했다. 편집기나 git diff로 본다."}</p>}
        {diff?.diff && <Diff file={file.display} lines={diff.diff} />}
      </section>
    </div>
  );
}

export function ChangesScreen({ state, onChanged }: { state: DashboardState; onChanged: () => void }) {
  const [entries, setEntries] = useState<ChangeEntry[]>();
  const [working, setWorking] = useState<{ available: boolean; files: WorkingChange[] }>();
  const [selected, setSelected] = useState<string>();
  const [error, setError] = useState<string>();

  const load = () =>
    api.changes().then(
      (r) => {
        setEntries(r.entries);
        setWorking(r.working);
        setSelected((cur) => cur ?? (r.entries[0] ? r.entries[0].id : r.working.files[0] ? `git:${r.working.files[0].rel}` : undefined));
      },
      (e: Error) => setError(e.message),
    );
  useEffect(() => {
    load();
    // Editor saves happen outside the dashboard; coming back to the window picks them up.
    window.addEventListener(CHANGED_EVENT, load);
    window.addEventListener("focus", load);
    return () => {
      window.removeEventListener(CHANGED_EVENT, load);
      window.removeEventListener("focus", load);
    };
  }, []);

  const entry = entries?.find((e) => e.id === selected);
  const workingFile = selected?.startsWith("git:") ? working?.files.find((f) => `git:${f.rel}` === selected) : undefined;
  const groups = useMemo(() => {
    const out = new Map<string, ChangeEntry[]>();
    for (const e of entries ?? []) out.set(dayLabel(e.at), [...(out.get(dayLabel(e.at)) ?? []), e]);
    return [...out];
  }, [entries]);
  const nothing = entries && working && entries.length === 0 && working.files.length === 0;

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
          ) : nothing ? (
            <p className="ed-note">바꾼 게 없다. 대시보드에서 저장한 것과 커밋 안 된 파일이 여기에 나온다.</p>
          ) : (
            <>
              {entries.length > 0 && <h3 className="change-section">대시보드에서 바꾼 것</h3>}
              {groups.map(([day, list]) => (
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
              ))}
              {working && !working.available && <p className="ed-note">git 저장소가 아니라 커밋 안 된 변경은 보여주지 않는다.</p>}
              {working && working.files.length > 0 && (
                <section>
                  <h3 className="change-section">
                    그 밖에 커밋 안 된 변경 <span className="count">{working.files.length}</span>
                  </h3>
                  <ul>
                    {working.files.map((f) => {
                      const id = `git:${f.rel}`;
                      const dir = f.display.split("/").slice(0, -1).join("/");
                      return (
                        <li key={id}>
                          <button className={`change-row${id === selected ? " selected" : ""}`} onClick={() => setSelected(id)}>
                            <span className="change-icon git">
                              <FileIcon16 />
                            </span>
                            <span className="change-text">
                              <span className="change-title">{f.display.split("/").pop()}</span>
                              <span className="change-sub">{dir}</span>
                            </span>
                            <span className={`pill status-${f.status}`}>{STATUS[f.status]}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </>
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
        ) : workingFile ? (
          <WorkingDetail key={workingFile.rel} file={workingFile} state={state} />
        ) : (
          <div className="empty-detail">
            <p>변경을 고르면 바꾼 값, 화면, 파일 차이를 보여준다.</p>
          </div>
        )}
      </section>
    </div>
  );
}
