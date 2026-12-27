import { useEffect, useState } from "react";
import type { ComponentReport, ReviewPart } from "@ptry/core";
import { api } from "../api.ts";
import { Diff } from "../Diff.tsx";
import { useT } from "../i18n.tsx";
import { useAction } from "../useAction.ts";
import { editorLink } from "./Drift.tsx";
import "./cleanup.css";

const tabs = ["review", "orphan", "unusedInstalled", "duplicate", "similar", "kept", "all"] as const;
type Tab = typeof tabs[number];
type Preview = Awaited<ReturnType<typeof api.previewCleanup>> & { id: string; file: string; target?: string };

function readKept(key: string): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(list) ? list.filter(x => typeof x === "string") : [];
  } catch { return []; }
}

export function CleanupScreen({ root, onChanged }: { root: string; onChanged: () => void }) {
  const t = useT().cleanup;
  const key = `pottery.kept.${root}`;
  const [report, setReport] = useState<ComponentReport>();
  const [kept, setKept] = useState(() => readKept(key));
  const [tab, setTab] = useState<Tab>("review");
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState<Preview>();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [run, pending] = useAction(setError);
  useEffect(() => {
    const request = new AbortController();
    api.reviewComponents(request.signal).then(data => {
      if (!request.signal.aborted) setReport(data);
    }, () => { if (!request.signal.aborted) setError(t.error); });
    return () => request.abort();
  }, [t]);

  const reload = () => run(async () => {
    setError(""); setPreview(undefined); setSaved(false);
    setReport(await api.reviewComponents());
  });
  const inspect = (file: string, id: string, target?: string) => run(async () => {
    setError(""); setSaved(false); setPreview(undefined);
    setPreview({ file, target, id, ...await api.previewCleanup(id) });
  });
  const apply = (id: string) => run(async () => {
    setError("");
    setPreview(undefined);
    await api.applyCleanup(id);
    setSaved(true);
    onChanged();
    setReport(undefined);
    setReport(await api.reviewComponents());
  });
  const toggle = (part: ReviewPart) => {
    const next = kept.includes(part.revision) ? kept.filter(k => k !== part.revision) : [...kept, part.revision];
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setKept(next); setPreview(undefined); setError("");
    } catch { setError(t.storage); }
  };
  const matches = (p: ReviewPart, filter: Tab) => {
    const keep = kept.includes(p.revision);
    if (filter === "kept") return keep;
    if (filter === "all") return true;
    if (keep) return false;
    if (filter === "unusedInstalled") return p.unusedInstalled;
    if (filter === "similar") return !!p.similar.length;
    if (filter === "orphan") return p.orphan;
    if (filter === "duplicate") return !!p.duplicates.length;
    return p.orphan || p.unusedInstalled || !!p.similar.length || !!p.duplicates.length;
  };
  const link = (file: string) => <a className="mono" href={editorLink(root, file, 1)}>{file}</a>;
  const list = (label: string, files: string[]) => <div><dt>{label}</dt><dd>{files.length ? files.map(f => <div key={f}>{link(f)}</div>) : t.none}</dd></div>;
  const filtered = report?.parts.filter(p => [p.file, ...p.names, ...p.pages, ...p.consumers].join(" ").toLowerCase().includes(query.trim().toLowerCase())) ?? [];
  const parts = filtered.filter(p => matches(p, tab));
  return (
    <section className="cleanup">
      <header><h1>{t.title}</h1><button className="secondary" disabled={pending || (!report && !error)} onClick={reload}>{t.refresh}</button></header>
      {error && <p className="notice error" role="alert">{error}</p>}
      {saved && <p role="status">{t.done} <a href="#changes">{t.changes}</a></p>}
      {!report && !error && <p role="status">{t.busy}</p>}
      {report && <>
        <p className="muted">{t.intro(report.parts.length, report.scanned)}</p>
        {!!report.uncertain.length && <details className="cleanup-warning"><summary>{t.uncertain}</summary>
          {report.uncertain.map(f => <div key={f}>{link(f)}</div>)}</details>}
        <div className="drift-filters">
          <div className="drift-kinds">{tabs.map(id => <button key={id} disabled={pending} aria-pressed={id === tab}
            onClick={() => { setTab(id); setPreview(undefined); }}>{t.tabs[id]} {filtered.filter(p => matches(p, id)).length}</button>)}</div>
          <input className="search" type="search" aria-label={t.search} placeholder={t.search} value={query} disabled={pending}
            onChange={e => { setQuery(e.target.value); setPreview(undefined); }} />
        </div>
        {!parts.length && <p className="muted cleanup-empty">{t.empty}</p>}
        {parts.map(p => <details className="cleanup-row" key={p.revision}>
          <summary><span><strong>{p.names.join(", ")}</strong><small className="mono muted">{p.file}</small></span>
            <span className="cleanup-tags">
              {p.managed && <span className="pill">{t.managed}</span>}
              {p.unusedInstalled && <span className="pill pill-warn">{t.tabs.unusedInstalled}</span>}
              {!!p.similar.length && <span className="pill">{t.tabs.similar}</span>}
              {p.orphan && <span className="pill pill-warn">{t.tabs.orphan}</span>}
              {!!p.duplicates.length && <span className="pill">{t.tabs.duplicate}</span>}
              {kept.includes(p.revision) && <span className="pill">{t.kept}</span>}
              <span>{t.consumers} {p.consumers.length}</span>
            </span>
          </summary>
          <div className="cleanup-body">
            {link(p.file)}
            {p.origin && <p>{t.origin} <code>{p.origin}</code></p>}
            <dl>{list(t.pages, p.pages)}{list(t.consumers, p.consumers)}{list(t.examples, p.examples)}</dl>
            {!!p.similar.length && <><p className="muted">{t.compare}</p><dl>{list(t.tabs.similar, p.similar)}</dl></>}
            {!!p.duplicates.length && <><strong>{t.duplicates}</strong><p className="muted">{t.copied}</p>
              {p.duplicates.map(f => {
                const option = p.merge.find(m => m.target === f);
                return <div className="cleanup-actions" key={f}>{link(f)}
                  {option && <button className="secondary" disabled={pending} onClick={() => inspect(p.file, option.id, f)}>{t.merge}</button>}
                </div>;
              })}</>}
            {!p.archive && !p.merge.length && (p.orphan || p.unusedInstalled || !!p.similar.length || !!p.duplicates.length) && <p className="muted">{t.manual}</p>}
            <div className="cleanup-actions">
              {p.archive && <button className="secondary" disabled={pending} onClick={() => inspect(p.file, p.archive!)}>{t.archive}</button>}
              {(p.orphan || p.unusedInstalled || !!p.similar.length || !!p.duplicates.length || kept.includes(p.revision)) &&
                <button className="secondary" disabled={pending} onClick={() => toggle(p)}>{kept.includes(p.revision) ? t.undoKeep : t.keep}</button>}
            </div>
            {preview?.file === p.file && <section className="cleanup-preview" aria-label={t.preview}>
              <strong>{t.preview}</strong>
              <p>{preview.target ? t.mergeNote : t.archiveNote} <code>{preview.target ?? preview.archive}</code></p>
              <Diff file={p.file} lines={preview.diff} />
              <div className="cleanup-actions">
                <button className="secondary" disabled={pending} onClick={() => setPreview(undefined)}>{t.cancel}</button>
                <button className="primary" disabled={pending} onClick={() => apply(preview.id)}>{preview.target ? t.confirmMerge : t.confirmArchive}</button>
              </div>
            </section>}
          </div>
        </details>)}
      </>}
    </section>
  );
}
