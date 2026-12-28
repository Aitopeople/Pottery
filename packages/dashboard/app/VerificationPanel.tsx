import { useId, useState } from "react";
import { api, type VerificationIssue, type VerificationView } from "./api.ts";
import { useLocale } from "./i18n.tsx";
import { labLink } from "./layoutLab.ts";

function link(issue: VerificationIssue) {
  const { target, width, height, scale, scheme, lang } = issue;
  if (issue.condition === "browserZoom:2" || ![1, 2].includes(scale) || lang === "page") {
    return (target.startsWith("page:") ? "#pages/" : "#components/") + encodeURIComponent(target);
  }
  return labLink(location, target, {
    width, height: height ?? (width <= 480 ? 800 : width <= 1024 ? 1024 : 900),
    lang: lang === "ko" || lang === "pseudo" ? lang : "en",
    large: scale === 2, compact: false, rtl: false,
  }, scheme);
}

/** Related reports are evidence to inspect together, not proof of a shared cause. */
export function relatedFindings(issues: VerificationIssue[]) {
  const groups = new Map<string, VerificationIssue[]>();
  for (const [index, issue] of issues.entries()) {
    const check = issue.kind === "flow" && issue.rule?.includes(".");
    const key = !check && !issue.nodes?.length ? String(index) : JSON.stringify([
      issue.kind, issue.rule, issue.severity, issue.observation, issue.nodes, check ? undefined : issue.message,
    ]);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(issue);
  }
  return [...groups.values()];
}

export function VerificationPanel() {
  const { locale, t: { drift: { verification: t }, preview: { lab }, components: { check } } } = useLocale();
  const [group, setGroup] = useState<keyof VerificationView>("stress");
  const [data, setData] = useState<VerificationView>();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const [query, setQuery] = useState("");
  const id = useId();
  const load = async () => {
    setPending(true);
    setFailed(false);
    try { setData(await api.verification()); }
    catch { setFailed(true); }
    finally { setPending(false); }
  };
  const view = data?.[group];
  const describe = (issue: VerificationIssue) => [
    group === "standard" && issue.condition,
    issue.engine, issue.lang, issue.condition === "browserZoom:2" ? "100–200%" :
      issue.width + (issue.height ? " × " + issue.height : "") + " px",
    issue.scale !== 1 && t.font(issue.scale * 100),
    issue.condition.includes("input:touch") && t.touch,
  ].filter(Boolean).join(" · ");
  const matches = view?.issues.filter(i =>
    [i.target, describe(i), i.condition, i.rule, i.kind, i.message, lab.rules[i.rule ?? ""], i.engine, i.nodes?.join(" ")]
      .join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="verification panel">
    <button className="verification-toggle" type="button" aria-expanded={open} aria-controls={id}
      onClick={() => { if (!open && !pending) void load(); setOpen(!open); }}>
      {t.title}<span aria-hidden>{open ? "−" : "+"}</span>
    </button>
    <div id={id} hidden={!open}>
      <div className="drift-filters">
        <div className="drift-kinds">
          {(["zoom", "reflow", "stress", "standard"] as const).map(key =>
            <button type="button" key={key} aria-pressed={key === group}
              onClick={() => { setGroup(key); setQuery(""); }}>
              {t[key]} {data?.[key]?.issues.length}
            </button>)}
        </div>
        <button type="button" className="secondary small" disabled={pending} onClick={load}>{t.refresh}</button>
      </div>
      <p>{t.hints[group]}</p>
      {failed ? <p role="alert">{t.failed}</p> : pending ? <p role="status">{t.loading}</p> : !view ?
        <p className="muted">{t.empty} <code>pottery verify &lt;target&gt;{group === "stress" ? " --stress" : ""}</code></p> :
        <>
          <p className="muted">{new Date(view.at).toLocaleString(locale)} · {t.scope(view.targets, view.runs, view.reused)}</p>
          {view.caseId && <p>{check.focused} · <code>{view.caseId}</code></p>}
          {view.issues.length > 0 && <input type="search" className="search" placeholder={t.search}
            aria-label={t.search} value={query} onChange={event => setQuery(event.target.value)} />}
          <p role="status">{view.issues.length ? t.count(matches?.length ?? 0, view.issues.length) : t.clear}</p>
          {!!matches?.length && <ul>
            {relatedFindings(matches).map(([issue, ...related], i) => <li key={i}>
              <div>
                <span className={issue.observation ? "pill" : issue.severity === "error" ? "pill pill-error" : "pill pill-warn"}>
                  {issue.observation ? t.observed : issue.severity === "error" ? lab.error : lab.review}
                </span>
                <strong>{lab.rules[issue.rule ?? ""] ?? issue.rule ?? issue.kind}</strong>
                <span className="muted">{t.change[issue.change ?? "unknown"]}{issue.comparedAt && " · " + issue.comparedAt.slice(0, 10)}</span>
                <a href={link(issue)}>{issue.target}</a>
              </div>
              <code title={issue.condition}>{describe(issue)}</code>
              <div>{issue.message} {issue.nodes?.join(" · ")}</div>
              {!!related.length && <details>
                <summary>{t.related(1 + related.length, new Set([issue, ...related].map(r => r.target)).size)}</summary>
                {related.map((r, n) => <p key={n}>
                  <a href={link(r)}>{r.target}</a> · {describe(r)} · {t.change[r.change ?? "unknown"]}
                  {r.comparedAt && " · " + r.comparedAt.slice(0, 10)}<br />{r.message} {r.nodes?.join(" · ")}
                </p>)}
              </details>}
            </li>)}
          </ul>}
        </>}
    </div>
  </section>;
}
