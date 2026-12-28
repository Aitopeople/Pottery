import { useEffect, useState } from "react";
import type { ComponentReport, ReviewPart } from "@ptry/core";
import { api } from "../api.ts";
import { Diff } from "../Diff.tsx";
import { useT } from "../i18n.tsx";
import { useAction } from "../useAction.ts";
import { editorLink } from "./Drift.tsx";
import "./cleanup.css";

export const matchingCode = (p: Pick<ReviewPart, "duplicates" | "locals">) =>
  !!p.duplicates.length || !!p.locals?.some(local => local.matches.length);
export const cleanupLink = (root: string, reference: string) => editorLink(root, reference.split("::")[0], 1);

const tabs = ["review", "uncertain", "published", "examples", "used", "imported", "orphan", "unusedInstalled", "duplicate", "similar", "kept", "all"] as const;
type Tab = typeof tabs[number];
type Preview = Awaited<ReturnType<typeof api.previewCleanup>> & { id: string | string[]; file: string; target?: string };

export function CleanupScreen({ root, onChanged }: { root: string; onChanged: () => void }) {
  const t = useT().cleanup;
  const [report, setReport] = useState<ComponentReport>();
  const kept = report?.kept ?? [];
  const [comparison, setComparison] = useState<{ file: string; other: string; lines: Preview["diff"] }>();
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
    setComparison(undefined); setReport(await api.reviewComponents());
  });
  const inspect = (file: string, id: string | string[], target?: string) => run(async () => {
    setError(""); setSaved(false); setPreview(undefined);
    setComparison(undefined); setPreview({ file, target, id, ...await api.previewCleanup(id) });
  });
  const apply = (id: string | string[]) => run(async () => {
    setError("");
    setPreview(undefined);
    await api.applyCleanup(id);
    setSaved(true);
    onChanged();
    setReport(undefined);
    setComparison(undefined); setReport(await api.reviewComponents());
  });
  const toggle = (part: ReviewPart) => run(async () => {
    setError(""); setPreview(undefined);
    const next = await api.keepComponent(part.revision, !kept.includes(part.revision));
    setReport(current => current && { ...current, kept: next });
  });
  const byFile = new Map(report?.parts.map(part => [part.file, part]));
  const compare = (part: ReviewPart, other: string) => run(async () => {
    const peer = byFile.get(other);
    if (!peer) return;
    setError(""); setPreview(undefined);
    setComparison({ file: part.file, other, lines: await api.compareComponents(part.revision, peer.revision) });
  });
  const matches = (p: ReviewPart, filter: Tab) => {
    const keep = kept.includes(p.revision);
    if (filter === "kept") return keep;
    if (filter === "all") return true;
    if (keep) return false;
    if (filter === "examples") return p.usage === "examples";
    if (filter === "uncertain" || filter === "published" || filter === "used" || filter === "imported") return p.usage === filter;
    if (filter === "unusedInstalled") return p.unusedInstalled;
    if (filter === "similar") return !!p.similar.length;
    if (filter === "orphan") return p.orphan;
    if (filter === "duplicate") return matchingCode(p);
    if (p.usage === "examples") return false;
    return p.usage === "imported" || p.usage === "uncertain" || !!p.locals?.length || !!p.unusedExports?.length || p.orphan || p.unusedInstalled || !!p.similar.length || !!p.duplicates.length;
  };
  const link = (file: string) => <a className="mono" href={cleanupLink(root, file)}>{file}</a>;
  const related = (file: string) => {
    const peer = byFile.get(file);
    if (!peer) return link(file);
    const usage = peer.usage !== "unused" ? peer.usage : peer.unusedInstalled ? "unusedInstalled" : "orphan";
    return <>{link(file)}<span className="pill">{t.tabs[usage]}</span>
      {!!peer.pages.length && <span className="muted">{t.pages} {peer.pages.length}</span>}
      {kept.includes(peer.revision) && <span className="pill">{t.kept}</span>}</>;
  };
  const list = (label: string, files: string[]) => <div><dt>{label}</dt><dd>{files.length ? files.map(f => <div key={f}>{link(f)}</div>) : t.none}</dd></div>;
  const term = query.trim().toLowerCase();
  const filtered = report?.parts.filter(p => !term || [
    p.file, ...p.names, ...p.pageExports ?? [], ...p.locals?.map(l => l.name) ?? [], ...(p.dependencies ?? []), ...p.pages, ...p.publicEntries, ...p.consumers, ...p.examples,
    ...[...p.duplicates, ...p.similar].flatMap(path => [path, ...byFile.get(path)?.names ?? []]),
  ].some(value => value.toLowerCase().includes(term))) ?? [];
  const parts = filtered.filter(p => matches(p, tab));
  const batch = parts.flatMap(p => p.archive && !kept.includes(p.revision) ? [p.archive] : []).slice(0, 50);
  const confirmation = preview && <section className="cleanup-preview" aria-label={t.preview}>
    <strong>{t.preview}</strong>
    <p>{preview.target ? t.mergeNote : t.archiveNote} <code>{preview.target ?? (Array.isArray(preview.id) ? ".pottery/archive/" : preview.archive)}</code></p>
    {preview.diffs.map(d => <Diff key={d.file} file={d.file} lines={d.lines} />)}
    <div className="cleanup-actions">
      <button className="secondary" disabled={pending} onClick={() => setPreview(undefined)}>{t.cancel}</button>
      <button className="primary" disabled={pending} onClick={() => apply(preview.id)}>{preview.target ? t.confirmMerge : t.confirmArchive}</button>
    </div>
  </section>;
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
        {(tab === "orphan" || tab === "unusedInstalled") && batch.length > 1 &&
          <button className="secondary" disabled={pending} onClick={() => inspect("", batch)}>{t.batch(batch.length)}</button>}
        {preview?.file === "" && confirmation}
        {!parts.length && <p className="muted cleanup-empty">{t.empty}</p>}
        {parts.map(p => <details className="cleanup-row" key={p.revision}>
          <summary><span><strong>{p.names.join(", ")}</strong><small className="mono muted">{p.file}</small></span>
            <span className="cleanup-tags">
              {p.usage !== "unused" && <span className="pill">{t.tabs[p.usage]}</span>}
              {p.managed && <span className="pill">{t.managed}</span>}
              {p.unusedInstalled && <span className="pill pill-warn">{t.tabs.unusedInstalled}</span>}
              {!!p.similar.length && <span className="pill">{t.tabs.similar}</span>}
              {p.orphan && <span className="pill pill-warn">{t.tabs.orphan}</span>}
              {matchingCode(p) && <span className="pill">{t.tabs.duplicate}</span>}
              {kept.includes(p.revision) && <span className="pill">{t.kept}</span>}
              <span>{t.consumers} {p.consumers.length}</span>
            </span>
          </summary>
          <div className="cleanup-body">
            {link(p.file)}
            {p.missingBase && <p className="muted">{t.missingBase}</p>}
            {!!p.unusedExports?.length && <p>{t.unusedExports} <code>{p.unusedExports.join(", ")}</code></p>}
            {!!p.typeConsumers?.length && <dl>{list(t.typeConsumers, p.typeConsumers)}</dl>}
            {p.locals?.map(l => <p key={l.name}><a href={editorLink(root, p.file, l.line)}>{l.name} · {l.line}</a> {l.unused && t.localUnused} {!!l.matches.length && <>{t.localMatch} {l.matches.join(", ")}</>}</p>)}
            {p.origin && <p>{t.origin} <code>{p.origin}</code></p>}
            <dl>{!!p.publicEntries.length && list(t.tabs.published, p.publicEntries)}{list(t.pages, p.pages)}{p.pageExports && list(t.pageExports, p.pageExports)}{list(t.consumers, p.consumers)}{list(t.examples, p.examples)}{p.dependencies && list(t.dependencies, p.dependencies)}</dl>
            {!!p.similar.length && <><p className="muted">{t.compare}</p>{p.similar.map(f => <div className="cleanup-actions" key={f}>{related(f)}
              {p.similarity?.[f]?.map(reason => <span className="pill" key={reason}>{t.match[reason]}</span>)}
              {p.similarity?.[f]?.includes("dependencies") && <dl>{list(t.dependencies, byFile.get(f)?.dependencies ?? [])}</dl>}
              <button className="secondary" disabled={pending} onClick={() => compare(p, f)}>{t.diff}</button></div>)}</>}
            {!!p.duplicates.length && <><strong>{t.duplicates}</strong><p className="muted">{t.copied}</p>
              {p.duplicates.map(f => {
                const option = p.merge.find(m => m.target === f);
                return <div className="cleanup-actions" key={f}>{related(f)}
                  <button className="secondary" disabled={pending} onClick={() => compare(p, f)}>{t.diff}</button>
                  {option && !kept.includes(p.revision) && <button className="secondary" disabled={pending} onClick={() => inspect(p.file, option.id, f)}>{t.merge}</button>}
                </div>;
              })}</>}
            {comparison?.file === p.file && <Diff file={comparison.other} lines={comparison.lines} />}
            {!p.archive && !p.merge.length && (p.orphan || p.unusedInstalled || !!p.similar.length || !!p.duplicates.length) && <p className="muted">{p.unusedInstalled ? t.installReview : t.manual}</p>}
            <div className="cleanup-actions">
              {p.archive && !kept.includes(p.revision) && <button className="secondary" disabled={pending} onClick={() => inspect(p.file, p.archive!)}>{t.archive}</button>}
              {(p.usage === "imported" || p.usage === "uncertain" || !!p.locals?.length || !!p.unusedExports?.length || p.orphan || p.unusedInstalled || !!p.similar.length || !!p.duplicates.length || kept.includes(p.revision)) &&
                <button className="secondary" disabled={pending} onClick={() => toggle(p)}>{kept.includes(p.revision) ? t.undoKeep : t.keep}</button>}
            </div>
            {preview?.file === p.file && confirmation}
          </div>
        </details>)}
      </>}
    </section>
  );
}
