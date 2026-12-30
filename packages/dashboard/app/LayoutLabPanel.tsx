import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { api } from "./api.ts";
import { Select } from "./controls.tsx";
import { useT } from "./i18n.tsx";
import { labLink, limits, linkedLab, validReport, type LabScheme, type LabSettings, type LayoutReport, type ButtonSummary } from "./layoutLab.ts";

type Scenario = LabSettings & { scheme: LabScheme; boundaries?: boolean; composition?: boolean; buttons?: boolean };
export function useLayoutLab(story: string, hasEdits: boolean) {
  const linked = () => {
    const item = linkedLab(location.hash, story);
    return item && { ...item.lab, scheme: item.scheme };
  };
  const [lab, setLab] = useState<Scenario | undefined>(linked);
  const [density, setDensity] = useState<{ css: string } | "failed">();
  const compact = !!lab?.compact && !hasEdits;
  useEffect(() => {
    const follow = (event: HashChangeEvent) => {
      const view = linkedLab(new URL(event.newURL).hash, story);
      if (view) setLab({ ...view.lab, scheme: view.scheme });
    };
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [story]);
  useEffect(() => {
    if (!compact) {
      setDensity(undefined);
      return;
    }
    const request = new AbortController();
    api.previewTokens({}, { density: "compact" }, request.signal).then(result => {
      if (!request.signal.aborted) setDensity({ css: result.css });
    }, () => { if (!request.signal.aborted) setDensity("failed"); });
    return () => request.abort();
  }, [compact]);
  // A draft already contains a full set of tokens. Never hide it behind a second theme.
  return {
    lab, setLab,
    compactCss: compact && density && density !== "failed" ? density.css : undefined,
    busy: compact && !density,
    failed: compact && density === "failed",
  };
}

/** Listen only to this pane, origin, story and request. Ignore messages from a previous comparison. */
export function useLabReport(frame: RefObject<HTMLIFrameElement | null>, origin: string, ready: number, id: string, lab?: Scenario) {
  const [report, setReport] = useState<LayoutReport>();
  const counter = useRef(0);
  useLayoutEffect(() => {
    setReport(undefined);
    const target = frame.current?.contentWindow;
    if (!lab || !id || !ready || !target) return;
    const revision = String(++counter.current);
    const timeout = window.setTimeout(() => setReport({
      id, revision, width: lab.width, height: lab.height, failed: true, issues: [], guides: [], count: 0,
    }), 5000);
    const receive = (e: MessageEvent) => {
      if (e.source !== target || e.origin !== origin || e.data?.type !== "pottery:layout") return;
      if (!validReport(e.data, id, revision)) return;
      if (e.data.width !== lab.width || e.data.height !== lab.height) return;
      window.clearTimeout(timeout);
      setReport(e.data);
    };
    window.addEventListener("message", receive);
    target.postMessage({ type: "pottery:lab", id, revision, large: lab.large, rtl: lab.rtl, boundaries: lab.boundaries, composition: lab.composition, buttons: lab.buttons }, origin);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("message", receive);
      target.postMessage({ type: "pottery:lab" }, origin);
    };
  }, [frame, origin, ready, id, lab]);
  return report?.id === id ? report : undefined;
}

function Dimension({ label, axis, value, update }: {
  label: string; axis: keyof typeof limits; value: number; update: (n: number) => void;
}) {
  const [min, max] = limits[axis];
  return <label className="lab-dimension">
    {label}
    <input key={value} type="number" defaultValue={value} min={min} max={max} inputMode="numeric"
      onBlur={event => {
        const el = event.currentTarget;
        const next = el.valueAsNumber;
        if (!Number.isFinite(next)) { el.value = String(value); return; }
        const n = Math.min(max, Math.max(min, Math.round(next)));
        el.value = String(n);
        if (n !== value) update(n);
      }}
      onKeyDown={event => {
        if (event.key === "Escape") {
          event.currentTarget.value = String(value);
          event.stopPropagation();
        }
        if (event.key === "Enter") {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }} />
  </label>;
}

function ButtonUsage({ summary }: { summary: ButtonSummary }) {
  const t = useT().preview.lab;
  const total = summary.groups.reduce((n, g) => n + g.total, 0);
  const rows = summary.groups.reduce((n, g) => n + g.rows, 0);
  const counts = (scope: "total" | "rows", label: string, amount: number, borders: number) =>
    <div className="lab-button-counts">
      <strong>{label} {amount}</strong>
      {summary.groups.filter(group => group[scope]).map(group =>
        <span key={group.variant} title={group.variant}>{t.kinds[group.variant]} <b>{group[scope]}</b></span>)}
      {amount > 0 && <span>{t.border} <b>{borders}</b></span>}
    </div>;
  const details = [[t.iconsOnly, summary.icons], [t.pressed, summary.pressed], [t.expanded, summary.expanded],
    [t.busyCount, summary.busy], [t.disabledCount, summary.disabled]] as const;
  return <>
    {counts("total", t.allButtons, total, summary.bordered)}
    {rows > 0 && counts("rows", t.rowButtons, rows, summary.rowBorders)}
    {details.some(([, value]) => value > 0) && <div className="lab-button-counts">
      {details.map(([name, value]) => value > 0 && <span key={name}>{name} <b>{value}</b></span>)}
    </div>}
  </>;
}

export function LabBar({ lab, story, change, hasEdits, busy, failed, reports, active, choose, guides, toggleGuides, reveal }: {
  lab: Scenario; story: string; change: (s: Scenario) => void; hasEdits: boolean; busy: boolean; failed: boolean;
  reports: Array<{ label: string; report?: LayoutReport }>;
  guides: boolean; toggleGuides: () => void; reveal: (pane: number, revision: string, index: number) => void;
  active: number; choose: (index: number) => void;
}) {
  const t = useT().preview.lab;
  const [copy, setCopy] = useState<{ url: string; ok: boolean }>();
  const update = (patch: Partial<Scenario>) => change({ ...lab, ...patch });
  const link = labLink(location, story, { ...lab, compact: lab.compact && !hasEdits }, lab.scheme);
  const entries = reports.flatMap(({ label, report }, pane) => report?.issues.map((issue, i) => ({ label, issue, pane, revision: report.revision, i })) ?? []);
  const count = reports.reduce((n, r) => n + (r.report?.count ?? 0), 0);
  const index = active < entries.length ? active : 0;
  const current = entries[index];
  const unavailable = failed || reports.some(r => r.report?.failed);
  const waiting = busy || reports.some(r => !r.report);
  const show = current && !waiting && !unavailable;
  const summary = unavailable ? t.failed : waiting ? t.measuring : count === 0 ? t.clear : t.count(count);
  return (
    <section className="layout-lab" aria-label={t.name}>
      <div className="lab-controls">
        <div className="lab-size">
          <Dimension label={t.width} axis="width" value={lab.width} update={width => update({ width })} />
          <span aria-hidden>×</span>
          <Dimension label={t.height} axis="height" value={lab.height} update={height => update({ height })} />
        </div>
        <div className="lab-presets">
          <button type="button" onClick={() => update({ width: 320, height: 640, large: true, lang: "ko" })}>{t.narrow}</button>
          <button type="button" onClick={() => update({ width: 360, height: 280, large: true, lang: "ko" })}>{t.short}</button>
        </div>
        <Select className="lab-language" label={t.sample} value={lab.lang} onChange={lang => update({ lang: lang as Scenario["lang"] })}
          options={[{ label: "한국어", value: "ko" }, { label: "English", value: "en" }, { label: t.long, value: "pseudo" }]} />
        <button type="button" aria-pressed={lab.large} onClick={() => update({ large: !lab.large })}>{t.large}</button>
        <button type="button" aria-pressed={lab.rtl} aria-label={t.rtl} onClick={() => update({ rtl: !lab.rtl })}>RTL</button>
        <button type="button" disabled={hasEdits} aria-pressed={lab.compact && !hasEdits}
          onClick={() => update({ compact: !lab.compact })}>{t.compact}</button>
        <button type="button" title={t.guideHint} aria-pressed={guides} onClick={toggleGuides}>{t.guides}</button>
        <button type="button" aria-pressed={!!lab.boundaries} onClick={() => update({ boundaries: !lab.boundaries })}>{t.boundaries}</button>
        <button type="button" aria-pressed={!!lab.buttons} onClick={() => update({ buttons: !lab.buttons })}>{t.actions}</button>
        <button type="button" aria-pressed={!!lab.composition} onClick={() => update({ composition: !lab.composition })}>{t.composition}</button>
        <button type="button" className="lab-link" title={t.linkHint} onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            setCopy({ url: link, ok: true });
          } catch { setCopy({ url: link, ok: false }); }
        }}>{t.link}</button>
        {copy?.url === link && (copy.ok ? <span role="status">{t.copied}</span> : <a href={link} target="_blank" rel="noreferrer">{t.open}</a>)}
      </div>
      {lab.buttons && !waiting && !unavailable && <section className="lab-button-usage" aria-label={t.actions}>
        {reports.map(({ label, report }, i) => <div key={i}>
          {reports.length > 1 && <strong>{label}</strong>}
          {report?.buttons ? <ButtonUsage summary={report.buttons} /> : t.missingButtons}
        </div>)}
        <p>{t.actionsHint}</p>
      </section>}
      {lab.composition && !waiting && !unavailable && <section className="lab-button-usage lab-composition" aria-label={t.composition}>
        {reports.map(({ label, report }, i) => {
          const sample = report?.composition;
          return <div key={i}>
            {reports.length > 1 && <strong>{label}</strong>}
            {!sample ? t.unavailableComposition : <>
              {!!sample.regions.length && <div>
                <strong>{t.regionSizes}</strong>
                {sample.regions.map((r, j) => <div key={j} className="lab-button-counts">
                  <span>{t.areas[r.area]} <b>{r.width} × {r.height}</b></span>
                  {r.row !== null && <span>{t.rowGap} <b>{r.row}</b></span>}
                  {r.column !== null && <span>{t.columnGap} <b>{r.column}</b></span>}
                </div>)}
              </div>}
              {!!sample.icons.length && <div>
                <strong>{t.svgSizes}</strong>
                {sample.icons.map((g, j) => <div key={j} className="lab-button-counts">
                  <span>{t.areas[g.area]} <b>{g.size} / {g.surface ?? "–"} / {g.target}</b></span>
                  <span>× {g.count}</span>
                  {g.source === "custom" && <span>{t.customIcon}</span>}
                  {g.scale === false && <span>{t.otherSize}</span>}
                  {g.gap != null && <span>{g.gap < 0 ? t.boxOverlap : t.neighborGap} <b>{Math.abs(g.gap)}</b></span>}
                  {g.matched != null && <span>{t.focusPoints} <b>{g.matched}/5</b></span>}
                </div>)}
              </div>}
              {!sample.regions.length && !sample.icons.length && <p>{t.emptyComposition}</p>}
              {sample.partial && <p>{t.sampled}</p>}
            </>}
          </div>;
        })}
        <p>{t.compositionHint}</p>
      </section>}
      {lab.boundaries && !waiting && !unavailable && <div className="lab-boundaries">
        {reports.map(({ label, report }, pane) => <div key={pane}>
          {reports.length > 1 && <strong>{label}</strong>}
          {!report?.boundaries?.items.length && <p>{t.noBoundaries}</p>}
          {report?.boundaries?.items.map(({ container, boundary, measured, before }) =>
            <div key={[container, boundary, before].join("-")} className="lab-presets">
              <span>{container ? t.parentSize(measured) : t.width} · {boundary}px</span>
              {[before, before + 1].map(width => <button key={width} type="button" aria-pressed={lab.width === width}
                onClick={() => update({ width })}>{container && "≈"}{width}px</button>)}
            </div>)}
          {report?.boundaries?.partial && <p>{t.partial}</p>}
        </div>)}
      </div>}
      <div className="lab-status">
        {lab.large && <strong>{t.observe}</strong>}
        <span role="status" className={unavailable ? "lab-error" : ""}>{summary}</span>
        {show && <>
          <div className="lab-presets">
            <button type="button" aria-label={t.prev} disabled={entries.length < 2}
              onClick={() => choose((index + entries.length - 1) % entries.length)}>‹</button>
            <span>{index + 1} / {entries.length}</span>
            <button type="button" aria-label={t.next} disabled={entries.length < 2}
              onClick={() => choose((index + 1) % entries.length)}>›</button>
          </div>
          <span className={!lab.large && current.issue.severity === "error" ? "lab-error" : "lab-warn"}>
            {reports.length > 1 && current.label + " · "}{!lab.large && current.issue.severity === "error" ? t.error : t.review}
            {" · "}{t.rules[current.issue.rule] ?? current.issue.rule} · {current.issue.message}
          </span>
          <code>{[...new Set(current.issue.nodes)].join(" · ")}</code>
          {current.issue.nodes.length > 0 && <button type="button"
            onClick={() => reveal(current.pane, current.revision, current.i)}>{t.reveal}</button>}
        </>}
        {!show && <span className="muted">{guides ? t.guideHint : t.scope}</span>}
        {hasEdits && <span className="muted">{t.draft}</span>}
      </div>
    </section>
  );
}

export function LayoutMarks({ reports, pane, active, guides }: { guides: boolean; reports: (LayoutReport | undefined)[]; pane: number; active: number }) {
  if (reports.some(report => !report || report.failed)) return null;
  const entries = reports.flatMap((r, p) => (r?.issues ?? []).map(issue => ({ issue, p })));
  const entry = entries[active] ?? entries[0];
  if (!guides && pane !== entry?.p) return null;
  return (
    <div className="lab-marks" aria-hidden="true">
      {guides && reports[pane]?.guides.map(({ kind, x, y, width, height }, index) => (
        <i key={index} data-guide={kind} style={{ left: x, top: y, width, height }} />
      ))}
      {entry?.p === pane && entry.issue.boxes.map(({ x, y, width, height }, index) => (
        <span key={index} className={entry.issue.severity === "error" ? "lab-error" : "lab-warn"}
          style={{ left: x, top: y, width, height }} />
      ))}
    </div>
  );
}
