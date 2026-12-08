import { useEffect, useRef, useState } from "react";
import { api, type Candidate, type CheckReport, type DiffLine, type Finding } from "../api.ts";
import { Diff } from "../Diff.tsx";

const RULE_LABEL: Record<string, string> = {
  hardcoded: "하드코딩 값",
  "arbitrary-value": "임의값 클래스",
  "off-theme-class": "토큰 밖 클래스",
  "primitive-usage": "Primitive 직접 사용",
  "fixed-token-override": "고정 토큰 재정의",
  "deprecated-usage": "폐기 예정 사용",
  "experimental-usage": "미성숙 구현 사용",
  "unknown-token": "정의 없는 토큰 참조",
  "raw-html": "원시 HTML",
  "modified-component": "수정된 설치 컴포넌트",
  "custom-component": "직접 만든 컴포넌트",
  "parse-error": "구문 오류 (검사 못 함)",
};

export const ruleLabel = (rule: string) => RULE_LABEL[rule] ?? rule;

export function editorLink(root: string, file: string, line: number): string {
  return `vscode://file/${root.replace(/\\/g, "/")}/${file}:${line}`;
}

function CandidateRow({ finding, candidate, onApply }: { finding: Finding; candidate: Candidate; onApply: () => void }) {
  const changes = candidate.from !== candidate.to;
  return (
    <li className={`candidate${candidate.recommended ? " recommended" : ""}`}>
      <span className="pill">{candidate.recommended ? "추천" : "후보"}</span>
      <code>{finding.text}</code> → <code>{candidate.replacement}</code>
      <span className="muted">
        {candidate.reason}
        {changes ? `, 적용하면 ${candidate.from} → ${candidate.to}` : ", 화면 값 그대로"}
      </span>
      <button className="secondary small" onClick={onApply}>
        교체 검토
      </button>
    </li>
  );
}

export function DriftScreen({ root, onChanged }: { root: string; onChanged: () => void }) {
  const [report, setReport] = useState<CheckReport | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [pending, setPending] = useState<{ finding: Finding; candidate: Candidate } | undefined>();
  const [applied, setApplied] = useState<{ file: string; lines: DiffLine[] } | undefined>();

  const [busy, setBusy] = useState(false);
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

  const confirm = async () => {
    // A second click while the first replace is in flight would send the same edit again.
    if (!pending || busy) return;
    setBusy(true);
    setError(undefined);
    try {
      const { finding, candidate } = pending;
      const result = await api.replace({ file: finding.file, line: finding.line, column: finding.column, from: finding.text, to: candidate.replacement });
      setApplied({ file: finding.file, lines: result.diff });
      setReport(result.report);
      setPending(undefined);
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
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
          다시 검사
        </button>
      </div>
    ) : (
      <p className="muted">검사 중…</p>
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
          <span className="pill">기존 {report.summary.baseline}</span>
          <span className="pill">예외 {report.summary.exceptions}</span>
          <span className="pill">검토 후보 {report.summary.review}</span>
          <button className="secondary small" onClick={load}>
            재검사
          </button>
        </div>
      </header>

      {errorNotice}
      {pending && (
        <div className="notice confirm">
          <p>
            <code>{pending.finding.file}:{pending.finding.line}</code>의 <code>{pending.finding.text}</code>를 <code>{pending.candidate.replacement}</code>로 바꾼다.
            {pending.candidate.from !== pending.candidate.to && (
              <>
                {" "}
                화면 값이 <strong>{pending.candidate.from} → {pending.candidate.to}</strong>로 바뀐다. 미리보기에서 확인한 뒤 Apply한다.
              </>
            )}
          </p>
          <div className="actions">
            <button className="secondary" onClick={() => setPending(undefined)} disabled={busy}>
              취소
            </button>
            <button className="primary" onClick={confirm} disabled={busy}>
              {busy ? "적용 중…" : "Apply"}
            </button>
          </div>
        </div>
      )}
      {applied && <Diff file={applied.file} lines={applied.lines} />}

      {byFile.size === 0 && <p className="notice ok">Drift가 없다.</p>}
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
                {f.exception && !f.exception.valid && <p className="muted">예외 주석이 무효다: {f.exception.reason ? `만료(${f.exception.until})` : "사유가 없다"}</p>}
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
          <h3>검토 후보 (판정 아님)</h3>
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
          <h3>예외 {exceptions.length}건</h3>
          <ul className="plain">
            {exceptions.map((f, i) => (
              <li key={i}>
                <span className="mono">{f.file}:{f.line}</span> <code>{f.text}</code> <span className="muted">사유: {f.exception?.reason}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="file-block">
        <h3>미사용 토큰 {report.unusedTokens.length}개</h3>
        <p className="muted mono small-text">{report.unusedTokens.join(" · ")}</p>
      </section>
    </div>
  );
}
