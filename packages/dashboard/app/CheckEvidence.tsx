import { useState } from "react";
import type { VerificationCheck } from "@ptry/core";
import type { CheckView, ReviewDecision } from "../server/check-view.ts";
import { api, type DashboardState } from "./api.ts";
import { useLocale, useT } from "./i18n.tsx";
import { conditionLabel, contractCopy } from "./contractCopy.ts";

const groups = ["failed", "missing", "agent", "human"] as const;

/** Display only. Exclude unsafe shell syntax, local namesakes and previously successful siblings. */
function retryTargets(item: DashboardState["catalog"][number], stories: DashboardState["stories"], id: string, view: CheckView) {
  if (!["failed", "missing", "stale"].includes(view.status)) return [];
  const check = item.contract?.verificationCases.flatMap(c => c.checks ?? []).find(c => c.id === id);
  if (check?.validator !== "case-probe") return [];
  return (view.retry ?? []).filter(target =>
    /^(?:[a-zA-Z0-9_][\w-]*\/)*[a-zA-Z0-9_][\w-]*\.stories\.[jt]sx?::[A-Z]\w*$/.test(target) &&
    stories.some(s => s.id === target && item.previews?.includes(s.file) && s.id === s.file + "::" + s.name) &&
    check.targets.some(relative => target === relative || target.endsWith("/" + relative)));
}

/** The latest selected checks, never the count of manual definitions in the registry. */
export function LatestChecks({ state }: { state: DashboardState }) {
  const t = useT().components.check;
  const rows = state.catalog.flatMap(item => Object.entries(item.checks ?? {}).flatMap(([id, view]) => {
    if (!view.selected) return [];
    const retry = retryTargets(item, state.stories, id, view);
    const owner = state.stories.find(s => s.id === retry[0]) ?? state.stories.find(s => item.previews?.includes(s.file));
    const href = "#components/" + encodeURIComponent(owner?.id ?? "item:" + item.name) + "?tab=cases";
    const group = view.status === "unavailable" || view.status === "stale" ? "missing" : view.status;
    return [{ id, href, view, group, retry }];
  }));
  if (!rows.length) return null;
  const targets = [...new Set(rows.flatMap(row => row.retry))];
  return <details className="check-summary">
    <summary>{t.latest}
      <span>{groups.map(group => <span key={group} data-status={group}>{t.status[group]} <b>{rows.filter(r => r.group === group).length}</b></span>)}</span>
    </summary>
    <ul>{[...groups, "passed", "confirmed", "observed"].flatMap(group =>
      rows.filter(row => row.group === group).map(({ id, href, view }) => <li key={id}>
        <a href={href}>{id}</a> · {t.status[view.status]}
      </li>))}</ul>
    {!!targets.length && <p>{t.retry}<br /><code>pnpm exec pottery verify {targets.join(" ")}</code></p>}
  </details>;
}

function ReviewForm({ id, view, onSaved }: { id: string; view: CheckView; onSaved: (message: string) => void }) {
  const t = useT().components.check;
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const { revision } = view;
  if (!revision) return null;
  return <details>
    <summary>{t.record}</summary>
    <form onSubmit={async e => {
      e.preventDefault();
      if (pending) return;
      const fields = new FormData(e.currentTarget);
      setPending(true);
      setFailed(false);
      try {
        await api.recordReview({
          id, revision, note: String(fields.get("note")), environment: String(fields.get("environment")),
          outcome: fields.get("outcome") as ReviewDecision["outcome"],
        });
        onSaved(t.saved);
      } catch { setFailed(true); }
      finally { setPending(false); }
    }}>
      <p className="ed-note">{t.scope}</p>
      <label>{t.environment}<input name="environment" required maxLength={1000} /></label>
      <label>{t.note}<textarea name="note" required maxLength={1000} rows={3} /></label>
      <label>{t.outcome}<select name="outcome">
        <option value="confirmed">{t.confirmed}</option>
        {view.reviewer === "agent" && <option value="observed">{t.observed}</option>}
        {view.review && <option value="reopen">{t.reopen}</option>}
      </select></label>
      {failed && <p role="alert">{t.error}</p>}
      <button type="submit" disabled={pending} className="secondary">{t.save}</button>
    </form>
  </details>;
}

export function CheckEvidence({ check, view, parentExpected, onSaved }: {
  check: VerificationCheck; view?: CheckView; parentExpected: string; onSaved: (message: string) => void;
}) {
  const { locale, t: { components: { check: t, methods, reused, contract } } } = useLocale();
  const status = view?.status ?? (check.validator === "contextual-review" ? "conditional" : "missing");
  return <section className="check-evidence">
    <h4>{methods[check.method]} · <span data-status={status}>{t.status[status]}</span></h4>
    {check.expected !== parentExpected && <p>{contractCopy(check.expected, locale)}</p>}
    {check.conditions?.length ? <p>{t.conditions} · {check.conditions.map(c => conditionLabel(c, locale)).join(" · ")}</p> : null}
    {check.when && <p>{t.when} · {contractCopy(check.when, locale)}</p>}
    {check.method === "unit" && <p className="ed-note">{t.linked}</p>}
    <details className="contract-method">
      <summary>{contract.sources}</summary>
      <code>{check.id}</code>
      {check.method === "unit" && <code>{check.file} · {check.test}</code>}
      {!!view?.missing.length && check.validator === "case-probe" && <p>{t.missingTargets} · {view.missing.join(", ")}</p>}
    </details>
    {!!view?.records.length && <details>
      <summary>{t.records} · {view.records.length}</summary>
      {view.records.map(r => <div key={r.target + r.condition}>
        <p>{r.at.slice(0, 10)} · {t.status[r.status]}{r.reused && " · " + reused}
          {(!view.source || r.source !== view.source) && " · " + t.status.stale}</p>
        <code>{r.target} · {r.condition}</code>
        <p>{r.environment}</p>
        {r.expected !== check.expected && <p>{contractCopy(r.expected, locale)}</p>}
        <p>{t.actual} · <span lang="en">{r.actual}</span></p>
        <code>{t.inputs} · {r.source?.slice(0, 12) ?? "—"}</code>
        {r.screenshot && <code>{r.screenshot}</code>}
      </div>)}
    </details>}
    {view?.review && <details>
      <summary>{t.prior} · {view.review.at.slice(0, 10)}</summary>
      <p>{t[view.review.outcome]}</p>
      <p>{view.review.environment}</p>
      <p>{view.review.note}</p>
    </details>}
    {view?.reviewer && <ReviewForm key={view.revision} id={check.id} view={view} onSaved={onSaved} />}
  </section>;
}
