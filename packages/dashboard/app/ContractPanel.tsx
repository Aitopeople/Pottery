import type { CatalogItem, StoryEntry } from "./api.ts";
import { useLocale } from "./i18n.tsx";
import { contractCopy, previewName } from "./contractCopy.ts";
import { CheckEvidence } from "./CheckEvidence.tsx";

export function ContractPanel({ item, tab, previews, current, select, onSaved }: {
  item: CatalogItem;
  tab: "capabilities" | "cases" | "examples";
  previews: StoryEntry[];
  current: string;
  select: (id: string) => void;
  onSaved: (message: string) => void;
}) {
  const { locale, t: { components: t } } = useLocale();
  const copy = (text: string) => contractCopy(text, locale);
  const data = item.contract;
  if (!data) return <p className="ed-note">{t.noCases}</p>;
  const unitRecord = (id: string) => {
    const run = item.sourceRuns?.[id];
    return run && <p className="ed-note">{t.check.sourceRun} · {run.at.slice(0, 10)} · {t.check.status[run.result]}</p>;
  };
  const previewId = (relative: string) => previews.find(p => p.id === relative || p.id.endsWith("/" + relative))?.id;
  const target = (relative: string) => {
    const id = previewId(relative);
    const label = relative.split("::")[1];
    return id ? <button type="button" key={relative} title={label} aria-pressed={id === current} onClick={() => select(id)}>{previewName(label, locale)}</button>
      : <span key={relative} className="muted">{previewName(label, locale)} · {t.noPreview}</span>;
  };
  return <section className="ed-section contract-list" key={item.name + tab}>
    <p className="contract-intro">{tab === "capabilities" ? t.guidance : tab === "cases" ? t.evidence : t.exampleHint}</p>
    {tab === "capabilities" && data.capabilities.map(c => <article key={c.id}>
      <span className="contract-kind">{t.modes[c.mode]}</span>
      <h3>{copy(c.summary)}</h3>
      {c.caller && <div className="contract-caller"><strong>{t.contract.caller}</strong><p>{copy(c.caller)}</p></div>}
      <div>
        <strong className="contract-label">{c.props?.length ? t.contract.props : t.contract.parts}</strong>
        <div className="contract-parts">{(c.props?.length ? c.props : c.exports).map(name => <code key={name}>{name}</code>)}</div>
      </div>
    </article>)}
    {tab === "cases" && data.verificationCases.map(c => <article key={c.id}>
      <div className="contract-meta"><span className="contract-kind">{c.checks?.length ? t.check.steps : t.methods[c.evidence.kind]}</span>
        <code>{c.id}</code></div>
      <h3>{copy(c.expected)}</h3>
      <details className="contract-method">
        <summary>{t.contract.details}</summary>
        <dl><dt>{t.contract.given}</dt><dd>{copy(c.given)}</dd>
          <dt>{t.contract.action}</dt><dd>{copy(c.action)}</dd></dl>
        {c.evidence.kind === "unit" && <>
          {unitRecord(c.id) ?? <p className="ed-note">{t.check.linked}</p>}
          <code>{c.evidence.file} · {c.evidence.test}</code>
        </>}
        {/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(c.id) && ((c.evidence.kind === "keyboard" && c.evidence.targets.some(previewId)) ||
          c.checks?.some(check => check.validator === "case-probe" && check.targets.some(previewId))) &&
          <p>{t.check.focused}<code>pottery verify --case {c.id}</code></p>}
      </details>
      {c.checks?.filter(check => check.method === "unit" && item.sourceRuns?.[check.id]).map(check =>
        <div key={check.id}><code>{check.id}</code>{unitRecord(check.id)}</div>)}
      {c.evidence.kind !== "unit" && !c.evidence.targets.some(previewId) &&
        (c.evidence.kind === "keyboard" || c.checks?.some(check => check.validator === "case-probe")) &&
        <p>{t.check.reference}<code>pottery verify --case {c.id} --fixture</code></p>}
      {c.checks?.map(check => <CheckEvidence key={check.id} check={check} parentExpected={c.expected} view={item.checks?.[check.id]} onSaved={onSaved} />)}
      {c.evidence.kind === "keyboard" && (item.keyboard?.[c.id] ? (
        <details>
          <summary>{t.history} · {item.keyboard[c.id].at.slice(0, 10)} · {t.issues} {item.keyboard[c.id].runs.reduce((n, r) => n + r.errors, 0)}</summary>
          {item.keyboard[c.id].runs.map(r => <p key={r.target + r.condition}>
            {r.target} · {r.condition} · {t.issues} {r.errors}{r.reused && " · " + t.reused}
          </p>)}
        </details>
      ) : <p className="ed-note">{t.noRun}</p>)}
      {c.evidence.kind !== "unit" && !!c.evidence.targets.length &&
        <div><strong className="contract-label">{t.contract.related}</strong><div className="state-list">{c.evidence.targets.map(target)}</div></div>}
    </article>)}
    {tab === "examples" && (data.examples.length ? data.examples.map(e => <article key={e.id}>
      <h3>{copy(e.summary)}</h3>
      <div className="state-list">{target(e.target)}</div>
      <details><summary>{t.contract.use}</summary><code>{e.capabilities.join(" · ")}</code></details>
    </article>) : <p>{t.noExamples}</p>)}
  </section>;
}
