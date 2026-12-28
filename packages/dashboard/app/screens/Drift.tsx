import { projectStyle } from "../../server/project-style.ts";
import { VerificationPanel } from "../VerificationPanel.tsx";
import { useEffect, useRef, useState } from "react";
import { Select } from "../controls.tsx";
import { api, type Candidate, type CheckReport, type DiffLine, type Finding } from "../api.ts";
import { Diff } from "../Diff.tsx";
import { messages, useT } from "../i18n.tsx";
import { useAction } from "../useAction.ts";

/** Localized rule name; unknown ids show as they are. Read at call time so a language switch applies. */
export const ruleLabel = (rule: string) => (messages().drift.rules as Record<string, string>)[rule] ?? rule;

export function editorLink(root: string, file: string, line: number): string {
  return `vscode://file/${root.replace(/\\/g, "/")}/${file}:${line}`;
}

function CandidateRow({ finding, candidate, onApply }: { finding: Finding; candidate: Candidate; onApply: () => void }) {
  const t = useT().drift;
  const changes = candidate.from !== candidate.to;
  return (
    <li className={`candidate${candidate.recommended ? " recommended" : ""}`}>
      <span className="pill">{candidate.recommended ? t.recommended : t.candidate}</span>
      <code>{finding.text}</code> → {candidate.replacement ? <code>{candidate.replacement}</code> : <span>{t.removeClass}</span>}
      <span className="muted">
        {t.reasons[candidate.reason]}
        {changes ? t.changesOnApply(candidate.from, candidate.to) : t.noVisualChange}
      </span>
      <button className="secondary small" onClick={onApply}>
        {t.reviewSwap}
      </button>
    </li>
  );
}

export function filterDrift(report: CheckReport, kind: string, rule: string, query: string) {
  const path = query.trim().replaceAll("\\", "/").toLowerCase();
  const matches = (file: string) => file.replaceAll("\\", "/").toLowerCase().includes(path);
  const active: Finding[] = [], exceptions: Finding[] = [];
  // Collapse only overlapping visual advice. Keep the full report and exact
  // source locations intact for rule filters, the editor and token previews.
  const location = (f: Finding) => JSON.stringify([f.file, f.line, f.column, f.text]);
  const literals = new Set<string>();
  const occurrences = new Map<string, Set<string>>();
  const repeated = new Set<Finding>();
  const sites = new Map<string, Set<string>>();
  const local = new Set<Finding>();
  const secondary = new Map<Finding, Finding>();
  const notes = new Map<string, Finding>();
  const countedKeeps = new Set<string>();
  for (const f of report.findings) {
    if (!f.designReview || !f.text || f.grouped || f.baseline || f.exception) continue;
    if (f.rule === "layout-only-classname") notes.set(location(f), f);
    if (f.rule !== "arbitrary-value" && f.rule !== "hardcoded") continue;
    literals.add(location(f));
    if (f.styleKept) continue;
    const key = styleGroup(f);
    if (!occurrences.has(key)) occurrences.set(key, new Set());
    occurrences.get(key)!.add(f.file);
    if (!sites.has(key)) sites.set(key, new Set());
    sites.get(key)!.add(JSON.stringify([f.file, f.line, f.column]));
  }
  let designCount = 0;
  const rules = new Set<string>();
  let total = report.review.length;
  for (const f of report.findings) {
    // A grouped finding is already named in the first of its rule.
    if (f.grouped || (f.baseline && !f.exception?.valid)) continue;
    if (f.styleKept && kind && kind !== "uses") {
      rules.add(f.rule);
      if (rule && f.rule !== rule) continue;
      const id = f.styleRevision ?? location(f);
      if (countedKeeps.has(id)) continue;
      countedKeeps.add(id);
      total++;
      if (kind === "kept" && matches(f.file)) active.push(f);
      continue;
    }
    rules.add(f.rule);
    if (f.designReview && !f.exception) {
      const key = location(f);
      const overlap = f.rule === "layout-only-classname" && literals.has(key);
      if (!overlap && !f.styleKept) designCount++;
      if (overlap && !rule) continue;
      if (!rule && literals.has(key) && notes.has(key)) secondary.set(f, notes.get(key)!);
      if (f.text && (f.rule === "arbitrary-value" || f.rule === "hardcoded")) {
        const group = styleGroup(f);
        if (!f.styleKept && (occurrences.get(group)?.size ?? 0) > 1) repeated.add(f);
        else if (!f.styleKept && (sites.get(group)?.size ?? 0) >= 3) local.add(f);
      }
    }
    total++;
    if (!matches(f.file) || (rule && f.rule !== rule)) continue;
    if (f.exception?.valid) {
      if (!kind || kind === "exceptions") exceptions.push(f);
    } else if (!kind || (kind === "uses" && f.designReview && !!f.text && !f.exception && ["hardcoded", "arbitrary-value"].includes(f.rule)) ||
        (kind === "revisit" && f.styleRevisit) || (kind === "priority" && (f.styleRevisit || !f.designReview || f.severity === "error" || rule || local.has(f) || repeated.has(f))) ||
        (kind === "local" && local.has(f)) || (kind === "repeated" && repeated.has(f)) || kind === (f.designReview ? "design" : f.severity)) active.push(f);
  }
  const review = !rule && (!kind || kind === "priority" || kind === "review") ? report.review.filter(r => matches(r.file)) : [];
  return { active, exceptions, review, total, designCount, secondary, repeated, local, count: active.length + review.length + exceptions.length, rules };
}

export function styleGroup(f: Pick<Finding, "text" | "property" | "category" | "candidates">) {
  const literal = f.candidates?.[0]?.from ?? /-\[([^\]]+)\]$/.exec(f.text)?.[1] ??
    f.text.replace(/^[\w-]+:\s*/, "").replace(/^["']|["'];?$/g, "");
  return [f.property ?? f.category, literal].filter(Boolean).join(" · ");
}

export function usageCounts(items: Finding[]) {
  const kept = items.filter(f => f.styleKept).length;
  const revisit = items.filter(f => f.styleRevisit).length;
  return { total: items.length, kept, fresh: items.length - kept - revisit, revisit };
}

export function styleClusters(active: Finding[]) {
  const repeated = new Map<string, Finding[]>();
  for (const f of active) {
    if (f.styleKept || !f.designReview || !f.text || !["hardcoded", "arbitrary-value"].includes(f.rule)) continue;
    const key = styleGroup(f);
    if (!repeated.has(key)) repeated.set(key, []);
    const list = repeated.get(key)!;
    if (!list.some(item => item.file === f.file && item.line === f.line && item.column === f.column)) list.push(f);
  }
  return [...repeated].map(([value, items]) => {
    const files = new Set(items.map(f => f.file));
    const distinct = items.every((f, i) => !items.slice(0, i).some(g => g.file === f.file && g.line === f.line &&
      f.column < g.column + g.text.length && g.column < f.column + f.text.length));
    const token = distinct && items.length <= 100 && items[0].candidates?.find(c => c.from === c.to && c.replacement &&
      items.every(f => f.candidates?.some(other => other.token === c.token && other.from === c.from && other.to === c.to && other.replacement)));
    const reason = !distinct ? "sameLine" : items.length > 100 ? "tooMany" : "noExact";
    return { value, items, files, token, reason } as const;
  }).filter(g => g.files.size > 1 || g.items.length >= 3).sort((a, b) => b.files.size - a.files.size || b.items.length - a.items.length);
}

function ProjectToken({ items, busy, review }: {
  items: Finding[]; busy: boolean; review: (name: string, selection: Finding[]) => void;
}) {
  const t = useT().drift;
  const [name, setName] = useState("");
  const [excluded, setExcluded] = useState<string[]>([]);
  const one = projectStyle(items[0]);
  if (!one || !items.every(f => projectStyle(f) === one && f.property === items[0].property)) return null;
  const location = (f: Finding) => JSON.stringify([f.file, f.line, f.column]);
  const selected = items.filter(f => !excluded.includes(location(f)));
  return <details>
    <summary>{t.newProjectToken}</summary>
    <label>--project-<input aria-label={t.tokenName} value={name} placeholder="card-gap" maxLength={48}
      onChange={event => setName(event.target.value)}/></label>
    {items.map(f => {
      const id = location(f);
      return <div key={id}><label><input type="checkbox" checked={!excluded.includes(id)}
        onChange={e => setExcluded(e.target.checked ? excluded.filter(x => x !== id) : [...excluded, id])}/>
        {f.file}:{f.line}:{f.column}</label></div>;
    })}
    <button className="secondary small" disabled={busy || selected.length < 2 || selected.length > 100 || !/^[a-z][a-z0-9-]{0,47}$/.test(name)}
      onClick={() => review("--project-" + name, selected)}>{t.reviewSwap} ({selected.length})</button>
  </details>;
}

export function DriftScreen({ root, onChanged }: { root: string; onChanged: () => void }) {
  const t = useT().drift;
  const [kind, setKind] = useState("priority");
  const [rule, setRule] = useState("");
  const [query, setQuery] = useState("");
  const [reuse, setReuse] = useState<Awaited<ReturnType<typeof api.reuseToken>> & { token: string; locations: string[] }>();
  const [group, setGroup] = useState("file");
  const search = useRef<HTMLInputElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const resultSummary = useRef<HTMLParagraphElement>(null);
  const [report, setReport] = useState<CheckReport | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [pending, setPending] = useState<{ finding: Finding; candidate: Candidate } | undefined>();
  const [applied, setApplied] = useState<{ file: string; lines: DiffLine[] } | undefined>();
  useEffect(() => {
    if (pending) cancel.current?.focus();
    else if (applied) resultSummary.current?.focus();
  }, [pending, applied]);
  // A second click while the first replace is in flight would send the same edit again: useAction drops it.
  const [run, busy] = useAction(setError);
  // Only the newest scan may land: clicking 재검사 twice must not let the older answer win.
  const loadSeq = useRef(0);

  const load = () => {
    setReuse(undefined);
    setPending(undefined);
    setApplied(undefined);
    const seq = ++loadSeq.current;
    setError(undefined);
    api.drift().then(
      (r) => seq === loadSeq.current && setReport(r),
      (e: Error) => seq === loadSeq.current && setError(e.message),
    );
  };
  useEffect(() => {
    load();
  }, []);

  const keepStyles = (items: Finding[], keep: boolean) => run(async () => {
    setReuse(undefined);
    setPending(undefined);
    await api.keepStyles(items.map(f => f.styleRevision!), keep);
    load();
  });
  const reviewReuse = (token: string, findings: Finding[]) => run(async () => {
    setPending(undefined); setError(undefined); setReuse(undefined);
    const locations = findings.map(f => JSON.stringify([f.file, f.line, f.column, f.text]));
    setReuse({ token, locations, ...await api.reuseToken(token, locations) });
  });
  const confirm = () => {
    if (!pending) return;
    setReuse(undefined);
    const { finding, candidate } = pending;
    run(async () => {
      // An older scan must not restore findings after the replacement completed.
      loadSeq.current++;
      setError(undefined);
      const result = await api.replace({ file: finding.file, line: finding.line, column: finding.column, from: finding.text, to: candidate.replacement });
      setApplied({ file: finding.file, lines: result.diff });
      setReport(result.report);
      setPending(undefined);
      onChanged();
    });
  };

  // Errors are shown inline and cleared by the next scan, so 재검사 always stays reachable.
  const errorNotice = error && (
    <div className="notice error" role="alert">
      {error}
    </div>
  );
  if (!report) {
    return errorNotice ? (
      <div className="single">
        {errorNotice}
        <button className="secondary small" onClick={load}>
          {t.scanAgain}
        </button>
      </div>
    ) : (
      <p className="muted">{t.scanning}</p>
    );
  }

  const { active, exceptions, review, count, total, rules, designCount, secondary, repeated: recurring, local } = filterDrift(report, kind, rule, query);
  if (rule) rules.add(rule); // Keep an applied filter available after its last match is fixed.
  const filtering = !!(query || rule || kind);
  const rawDesignCount = report.findings.filter(f => f.designReview).length;
  const shared = styleClusters(active);
  const groups = new Map<string, Finding[]>();
  for (const f of active) {
    const key = kind === "uses" ? styleGroup(f) : group === "rule" ? ruleLabel(f.rule) : group === "component" ? f.element || t.other : f.file;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(f);
  }

  return (
    <div className="single drift">
      <header className="panel-head">
        <h2>Drift</h2>
        <div className="summary">
          <span className="pill pill-error">{t.errors} {report.summary.errors}</span>
          <span className="pill pill-warn">{t.warnings} {report.summary.warnings - rawDesignCount}</span>
          <span className="pill">{t.baselineCount(report.summary.baseline)}</span>
          <span className="pill">{t.exceptionCount(report.summary.exceptions)}</span>
          <span className="pill">{t.reviewCount(report.summary.review)}</span>
          <button className="secondary small" onClick={load} disabled={busy}>
            {t.rescan}
          </button>
        </div>
      </header>

      <VerificationPanel />

      <fieldset disabled={busy || !!pending} className="drift-filters" aria-label={t.filters}>
        <div className="drift-kinds">
          {[["priority", t.priority], ["", t.all], ["error", t.errors], ["warn", t.warnings], ["design", t.design + " " + designCount], ["uses", t.uses], ["revisit", t.changedStyles], ["repeated", t.recurring + " " + recurring.size], ["local", t.localRepeat + " " + local.size], ["review", t.review], ["kept", t.keptStyles + " " + new Set(report.findings.filter(f => f.styleKept).map(f => f.styleRevision)).size], ["exceptions", t.exceptions]].map(([id, label]) =>
            <button key={id} type="button" aria-pressed={kind === id} onClick={() => {
              setKind(id);
              if (["review", "repeated", "priority", "local", "kept", "uses", "revisit"].includes(id)) setRule("");
            }}>{label}</button>)}
        </div>
        <input ref={search} type="search" className="search" aria-label={t.search} placeholder={t.search}
          value={query} onChange={e => setQuery(e.target.value)} />
        {kind !== "review" && <Select label={t.rulesAll} value={rule || "*"} onChange={v => setRule(v === "*" ? "" : v)}
          options={[{ value: "*", label: t.rulesAll }, ...[...rules].sort().map(value => ({ value, label: ruleLabel(value) }))]} />}
        {(!kind || kind === "priority" || kind === "local" || kind === "error" || kind === "warn" || kind === "design" || kind === "repeated") && <Select label={t.group} value={group} onChange={setGroup}
          options={[{ value: "file", label: t.file }, { value: "rule", label: t.rule }, { value: "component", label: t.component }]} />}
        {filtering && <button className="link" type="button" onClick={() => {
          setKind(""); setRule(""); setQuery(""); search.current?.focus();
        }}>{t.clear}</button>}
      </fieldset>
      <p className="muted drift-count" ref={resultSummary} tabIndex={-1} role="status">{t.matched(count, total)}</p>

      {errorNotice}
      {pending && (
        <div className="notice confirm">
          <p>
            {pending.candidate.replacement
              ? t.confirmReplace(
                  <code key="location">
                    {pending.finding.file}:{pending.finding.line}
                  </code>,
                  <code key="text">{pending.finding.text}</code>,
                  <code key="replacement">{pending.candidate.replacement}</code>,
                )
              : t.confirmRemove(
                  <code key="location">
                    {pending.finding.file}:{pending.finding.line}
                  </code>,
                  <code key="text">{pending.finding.text}</code>,
                )}
            {pending.candidate.from !== pending.candidate.to && (
              <>
                {" "}
                {t.confirmValueChange(
                  <strong key="change">
                    {pending.candidate.from} → {pending.candidate.to}
                  </strong>,
                )}
              </>
            )}
          </p>
          <div className="actions">
            <button className="secondary" ref={cancel} onClick={() => { setPending(undefined); opener.current?.focus(); }} disabled={busy}>
              {t.cancel}
            </button>
            <button className="primary" onClick={confirm} disabled={busy}>
              {busy ? t.applying : t.apply}
            </button>
          </div>
        </div>
      )}
      {applied && <Diff file={applied.file} lines={applied.lines} />}

      {!!report.ruleOverrides?.length && (
        <section className="file-block">
          <h3>{t.changedRules}</h3>
          <ul className="plain">
            {report.ruleOverrides.map((r) => (
              <li key={r.rule}>
                <strong>{ruleLabel(r.rule)}</strong> {t.levels[r.from]} → {t.levels[r.to]} <span className="muted">{t.exceptionReason(r.reason)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!!report.marketing?.length && (
        <details className="file-block">
          <summary>{t.marketing(report.marketing.length)}</summary>
          <ul className="plain">
            {report.marketing.map((file) => <li key={file} className="mono">{file}</li>)}
          </ul>
        </details>
      )}
      {!!shared.length && <details className="file-block">
        <summary>{t.repeat} ({shared.length})</summary>
        <ul className="plain">{shared.map(({ value, files, items, token, reason }) =>
          <li key={value}><code>{value}</code> × {items.length} · {files.size === 1 ? t.localRepeat : t.recurring}
            <div>{items.map(f => <a className="mono" key={JSON.stringify([f.file, f.line, f.column])} href={editorLink(root, f.file, f.line)}>{f.file}:{f.line}:{f.column} </a>)}</div>
            {items.length <= 100 && items.every(f => f.styleRevision) && <button className="secondary small" disabled={busy} onClick={() => keepStyles(items, true)}>{t.keepStyles}</button>}
            <ProjectToken items={items} busy={busy} review={reviewReuse}/>
            {!token && !projectStyle(items[0]) && <span className="muted">{t[reason]}</span>}
            {token && <button className="secondary small" disabled={busy} onClick={() => reviewReuse(token.token, items)}>{t.reviewSwap} · {token.token}</button>}
          </li>)}</ul>
      </details>}
      {reuse && <section className="file-block">
        <strong>{reuse.token}</strong>
        {reuse.diffs.map(d => <Diff key={d.file} file={d.file} lines={d.lines} />)}
        <button className="secondary" disabled={busy} onClick={() => setReuse(undefined)}>{t.cancel}</button>
        <button className="primary" disabled={busy} onClick={() => run(async () => {
          await api.reuseToken(reuse.token, reuse.locations, reuse.revision);
          load(); onChanged();
        })}>{t.apply}</button>
      </section>}
      {!count && <p className="notice">{kind === "priority" && !rule && !query && total ? t.priorityEmpty : filtering ? t.empty : t.noDrift}</p>}
      {[...groups].map(([file, findings]) => (
        <section key={file} className="file-block">
          <h3 className="mono">{file}</h3>
          {kind === "uses" && <p>{t.usageCounts(usageCounts(findings))}</p>}
          <ul className="findings">
            {findings.map((f, i) => (
              <li key={i} className={`finding sev-${f.severity}`}>
                <div className="finding-head">
                  {f.designReview ? <span className="pill">{t.design}</span> :
                    <span className={f.severity === "error" ? "pill pill-error" : "pill pill-warn"}>{f.severity === "error" ? t.errors : t.warnings}</span>}
                  {f.styleKept ? <span className="pill">{t.keptStyles}</span> :
                    f.styleRevisit ? <span className="pill">{t.changedStyles}</span> :
                    kind === "uses" && <span className="pill">{t.fresh}</span>}
                  <strong>{ruleLabel(f.rule)}</strong>
                  {secondary.has(f) && <span className="pill">{ruleLabel(secondary.get(f)!.rule)}</span>}
                  {kind !== "uses" && !f.styleKept && f.designReview && (f.rule === "hardcoded" || f.rule === "arbitrary-value") &&
                    <span className="muted">{recurring.has(f) ? t.recurring : local.has(f) ? t.localRepeat : t.localStyle}</span>}
                  <a className="mono" href={editorLink(root, f.file, f.line)}>
                    {(kind === "uses" || group !== "file") && f.file + ":"}{f.line}:{f.column}
                  </a>
                  {f.element && <span className="muted">&lt;{f.element}&gt;</span>}
                </div>
                <p>{f.message}</p>
                {f.exception && !f.exception.valid && <p className="muted">{t.invalidException(f.exception.reason ? t.expired(f.exception.until) : t.noReason)}</p>}
                {f.styleRevision && <button className="secondary small" disabled={busy} onClick={() => keepStyles([f], !f.styleKept)}>{f.styleKept ? t.revisit : t.keepStyles}</button>}
                {!f.styleKept && f.candidates && f.candidates.length > 0 && (
                  <ul className="candidates">
                    {f.candidates.map((c) => (
                      <CandidateRow key={c.token} finding={f} candidate={c} onApply={() => {
                        opener.current = document.activeElement as HTMLElement;
                        setApplied(undefined);
                        setPending({ finding: f, candidate: c });
                      }} />
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {review.length > 0 && (
        <section className="file-block">
          <h3>{t.reviewHeading}</h3>
          <ul className="plain">
            {review.map((r, i) => (
              <li key={i}>
                <a className="mono" href={editorLink(root, r.file, r.line)}>
                  {r.file}:{r.line}
                </a>{" "}
                <code>{r.text}</code> <span className="muted">{r.reason}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {exceptions.length > 0 && (
        <section className="file-block">
          <h3>{t.exceptionsHeading(exceptions.length)}</h3>
          <ul className="plain">
            {exceptions.map((f, i) => (
              <li key={i}>
                <span className="mono">{f.file}:{f.line}</span> <code>{f.text}</code> <span className="muted">{t.exceptionReason(f.exception?.reason)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {!filtering && <section className="file-block">
        <h3>{t.unusedTokens(report.unusedTokens.length)}</h3>
        <p className="muted mono small-text">{report.unusedTokens.join(" · ")}</p>
      </section>}
    </div>
  );
}
