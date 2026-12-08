import { useEffect, useRef, useState } from "react";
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

export function DriftScreen({ root, onChanged }: { root: string; onChanged: () => void }) {
  const t = useT().drift;
  const [report, setReport] = useState<CheckReport | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [pending, setPending] = useState<{ finding: Finding; candidate: Candidate } | undefined>();
  const [applied, setApplied] = useState<{ file: string; lines: DiffLine[] } | undefined>();
  // A second click while the first replace is in flight would send the same edit again: useAction drops it.
  const [run, busy] = useAction(setError);
  // Only the newest scan may land: clicking 재검사 twice must not let the older answer win.
  const loadSeq = useRef(0);

  const load = () => {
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

  const confirm = () => {
    if (!pending) return;
    const { finding, candidate } = pending;
    run(async () => {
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

  const active = report.findings.filter((f) => !f.baseline && !f.exception?.valid);
  const exceptions = report.findings.filter((f) => f.exception?.valid);
  const byFile = new Map<string, Finding[]>();
  for (const f of active) byFile.set(f.file, [...(byFile.get(f.file) ?? []), f]);

  return (
    <div className="single">
      <header className="panel-head">
        <h2>Drift</h2>
        <div className="summary">
          <span className="pill pill-error">error {report.summary.errors}</span>
          <span className="pill pill-warn">warn {report.summary.warnings}</span>
          <span className="pill">{t.baselineCount(report.summary.baseline)}</span>
          <span className="pill">{t.exceptionCount(report.summary.exceptions)}</span>
          <span className="pill">{t.reviewCount(report.summary.review)}</span>
          <button className="secondary small" onClick={load}>
            {t.rescan}
          </button>
        </div>
      </header>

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
            <button className="secondary" onClick={() => setPending(undefined)} disabled={busy}>
              {t.cancel}
            </button>
            <button className="primary" onClick={confirm} disabled={busy}>
              {busy ? t.applying : t.apply}
            </button>
          </div>
        </div>
      )}
      {applied && <Diff file={applied.file} lines={applied.lines} />}

      {byFile.size === 0 && <p className="notice ok">{t.noDrift}</p>}
      {[...byFile].map(([file, findings]) => (
        <section key={file} className="file-block">
          <h3 className="mono">{file}</h3>
          <ul className="findings">
            {findings.map((f, i) => (
              <li key={i} className={`finding sev-${f.severity}`}>
                <div className="finding-head">
                  <span className={`pill pill-${f.severity === "error" ? "error" : "warn"}`}>{f.severity}</span>
                  <strong>{ruleLabel(f.rule)}</strong>
                  <a className="mono" href={editorLink(root, f.file, f.line)}>
                    {f.line}:{f.column}
                  </a>
                  {f.element && <span className="muted">&lt;{f.element}&gt;</span>}
                </div>
                <p>{f.message}</p>
                {f.exception && !f.exception.valid && <p className="muted">{t.invalidException(f.exception.reason ? t.expired(f.exception.until) : t.noReason)}</p>}
                {f.candidates && f.candidates.length > 0 && (
                  <ul className="candidates">
                    {f.candidates.map((c) => (
                      <CandidateRow key={c.token} finding={f} candidate={c} onApply={() => setPending({ finding: f, candidate: c })} />
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}

      {report.review.length > 0 && (
        <section className="file-block">
          <h3>{t.reviewHeading}</h3>
          <ul className="plain">
            {report.review.map((r, i) => (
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
      <section className="file-block">
        <h3>{t.unusedTokens(report.unusedTokens.length)}</h3>
        <p className="muted mono small-text">{report.unusedTokens.join(" · ")}</p>
      </section>
    </div>
  );
}
