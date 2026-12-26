import { useEffect, useMemo, useState } from "react";
import { api, type ChangeEntry, type DashboardState, type DiffLine, type WorkingChange } from "../api.ts";
import { Installation } from "./Installation.tsx";
import { useChanges } from "../changes.ts";
import { Diff } from "../Diff.tsx";
import { messages, useT } from "../i18n.tsx";
import { ComponentsIcon, DriftIcon, FileIcon16, PaletteIcon } from "../icons.tsx";
import { editorLink } from "./Drift.tsx";
import { PreviewFrame } from "../PreviewFrame.tsx";
import { useAction } from "../useAction.ts";

// Labels live in messages (changes.kind).
const KIND = {
  tokens: { icon: PaletteIcon },
  props: { icon: ComponentsIcon },
  cleanup: { icon: ComponentsIcon },
  drift: { icon: DriftIcon },
} as const;

function ago(iso: string) {
  const t = messages().changes;
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return t.justNow;
  if (s < 3600) return t.minutesAgo(Math.floor(s / 60));
  if (s < 86400) return t.hoursAgo(Math.floor(s / 3600));
  return new Date(iso).toLocaleDateString(t.dateLocale, { month: "long", day: "numeric" });
}

function dayLabel(iso: string) {
  const t = messages().changes;
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(Date.now() - 86400000);
  if (d.toDateString() === today.toDateString()) return t.today;
  if (d.toDateString() === yesterday.toDateString()) return t.yesterday;
  return d.toLocaleDateString(t.dateLocale, { month: "long", day: "numeric" });
}

const GALLERY = "src/pages/gallery.stories.tsx::AllComponents";

function ChangeDetail({ entry, state, onReverted }: { entry: ChangeEntry; state: DashboardState; onReverted: () => void }) {
  const t = useT().changes;
  const [view, setView] = useState<"after" | "before">("after");
  const [beforeCss, setBeforeCss] = useState<string>();
  const [error, setError] = useState<string>();
  const [run, busy] = useAction(setError);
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

  const revert = () =>
    run(async () => {
      setError(undefined);
      await api.revertChange(entry.id);
      onReverted();
    });

  const Kind = KIND[entry.kind];
  return (
    <div className="change-detail">
      <header className="file-head">
        <div>
          <p className="change-kind">
            <Kind.icon width={14} height={14} /> {t.kind[entry.kind]} · {new Date(entry.at).toLocaleString(t.dateLocale)}
          </p>
          <h2>{entry.title}</h2>
          <p className="mono muted small-text">{entry.files.map((f) => f.display).join(" · ")}</p>
        </div>
        <div className="file-actions">
          {entry.revertedAt ? (
            <span className="pill">{t.revertedAgo(ago(entry.revertedAt))}</span>
          ) : (
            <button className="secondary" disabled={busy || !entry.revertable} title={entry.revertable ? undefined : t.cannotRevertTitle} onClick={revert}>
              {t.revert}
            </button>
          )}
        </div>
      </header>
      {error && <p className="notice error">{error}</p>}
      {!entry.revertedAt && !entry.revertable && <p className="notice warn">{t.cannotRevertNotice}</p>}

      <section className="detail-card">
        <h3>
          {t.changedValues} <span className="count">{entry.details.length}</span>
        </h3>
        <ul className="value-changes">
          {entry.details.map((d, i) => (
            <li key={i}>
              <span className="mono label">{d.label}</span>
              <span className="mono from">{d.from ?? t.none}</span>
              <span className="arrow">→</span>
              <span className="mono to">{d.to ?? t.none}</span>
            </li>
          ))}
        </ul>
      </section>

      {story && !entry.revertedAt && (
        <section className="detail-card change-preview-card">
          <div className="change-preview-head">
            <h3>{t.preview}</h3>
            {hasBefore && (
              <div className="mode-switch text" role="group" aria-label={t.beforeAfter}>
                <button aria-pressed={view === "after"} onClick={() => setView("after")}>
                  {t.after}
                </button>
                <button aria-pressed={view === "before"} onClick={() => setView("before")} disabled={entry.kind === "tokens" && !beforeCss}>
                  {t.before}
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
        <h3>{t.fileChanges}</h3>
        {entry.files.map((f) => (
          <Diff key={f.display} file={f.display} lines={f.diff} />
        ))}
      </section>
    </div>
  );
}

function WorkingDetail({ file, state }: { file: WorkingChange; state: DashboardState }) {
  const t = useT().changes;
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
            <FileIcon16 width={14} height={14} /> {t.uncommitted(t.status[file.status])}
          </p>
          <h2>{file.display.split("/").pop()}</h2>
          <p className="mono muted small-text">{file.display}</p>
        </div>
        <div className="file-actions">
          {file.projectPath && file.status !== "deleted" && (
            <a className="button secondary" href={editorLink(state.project.root, file.projectPath, 1)}>
              {t.openInEditor}
            </a>
          )}
        </div>
      </header>
      <p className="notice">
        {t.outsideDashboard}
        <code>git restore {file.rel}</code>
      </p>
      {story && file.status !== "deleted" && (
        <section className="detail-card change-preview-card">
          <div className="change-preview-head">
            <h3>{t.preview}</h3>
          </div>
          <div className="change-preview">
            <PreviewFrame previewUrl={state.previewUrl} stories={state.stories} story={story} />
          </div>
        </section>
      )}
      <section className="detail-card">
        <h3>{t.sinceHead}</h3>
        {error && <p className="notice error">{error}</p>}
        {!diff && !error && <p className="muted small-text">{t.loading}</p>}
        {diff?.skipped && <p className="muted small-text">{diff.skipped === "binary" ? t.binarySkipped : t.largeSkipped}</p>}
        {diff?.diff && <Diff file={file.display} lines={diff.diff} />}
      </section>
    </div>
  );
}

export function ChangesScreen({ state, onChanged }: { state: DashboardState; onChanged: () => void }) {
  const t = useT().changes;
  // Shared with the rail badge, refreshed after every write (a revert here included) and, because
  // editor saves happen outside the dashboard, when the window regains focus.
  const { data, error } = useChanges({ refetchOnFocus: true });
  const entries = data?.entries;
  const working = data?.working;
  const [selected, setSelected] = useState<string>();
  useEffect(() => {
    if (data) setSelected((cur) => cur ?? (data.entries[0] ? data.entries[0].id : data.working.files[0] ? `git:${data.working.files[0].rel}` : undefined));
  }, [data]);

  const entry = entries?.find((e) => e.id === selected);
  const workingFile = selected?.startsWith("git:") ? working?.files.find((f) => `git:${f.rel}` === selected) : undefined;
  // Day labels are localized, so a language switch (a new `t`) regroups.
  const groups = useMemo(() => {
    const out = new Map<string, ChangeEntry[]>();
    for (const e of entries ?? []) out.set(dayLabel(e.at), [...(out.get(dayLabel(e.at)) ?? []), e]);
    return [...out];
  }, [entries, t]);
  const nothing = entries && working && entries.length === 0 && working.files.length === 0;

  return (
    <div className="workspace">
      <aside className="editor">
        <header className="editor-head">
          <h2>{t.title}</h2>
        </header>
        <div className="editor-body change-list">
          <button type="button" className={"change-row" + (selected === "installation" || nothing ? " selected" : "")}
            onClick={() => setSelected("installation")} aria-pressed={selected === "installation" || !!nothing}>
            <ComponentsIcon width={16} height={16} /> {t.install.title}
          </button>
          {error && <p className="notice error">{error}</p>}
          {!entries ? (
            <p className="ed-note">{t.loading}</p>
          ) : nothing ? (
            <p className="ed-note">{t.nothing}</p>
          ) : (
            <>
              {entries.length > 0 && <h3 className="change-section">{t.fromDashboard}</h3>}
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
                            {e.revertedAt && <span className="pill">{t.reverted}</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
              {working && !working.available && <p className="ed-note">{t.notGitRepo}</p>}
              {working && working.files.length > 0 && (
                <section>
                  <h3 className="change-section">
                    {t.otherUncommitted} <span className="count">{working.files.length}</span>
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
                            <span className={`pill status-${f.status}`}>{t.status[f.status]}</span>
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
        {(selected === "installation" || nothing) ? (
          <Installation components={state.components} snapshot={data} />
        ) : entry ? (
          <ChangeDetail
            key={entry.id}
            entry={entry}
            state={state}
            // The revert request itself announces the write, which reloads the list.
            onReverted={onChanged}
          />
        ) : workingFile ? (
          <WorkingDetail key={workingFile.rel} file={workingFile} state={state} />
        ) : (
          <div className="empty-detail">
            <p>{t.emptyDetail}</p>
          </div>
        )}
      </section>
    </div>
  );
}
