import { useState } from "react";
import type { CatalogItem, StoryEntry } from "./api.ts";
import { matchingRoles } from "./catalog.ts";
import { useLocale } from "./i18n.tsx";
import { contractCopy, previewName } from "./contractCopy.ts";
import { CheckEvidence } from "./CheckEvidence.tsx";

interface Discovery {
  catalog: CatalogItem[];
  previewIds: Map<string, string>;
  choose: (name: string, capability?: string) => boolean;
}

export function PurposeSearch({ catalog, previewIds, choose }: Discovery) {
  const { locale, t: { components: t } } = useLocale();
  const [query, setQuery] = useState("");
  const results = matchingRoles(catalog, query);
  return <details className="contract-method purpose-search">
    <summary>{t.byPurpose}</summary>
    <input type="search" className="search" value={query} aria-label={t.byPurpose}
      placeholder={t.purposeExample} onChange={e => setQuery(e.target.value)} />
    <p role="status">{!query.trim() ? t.guidance : results.length ? t.purposeCount(results.length) : t.noPurpose}</p>
    {results.map(({ item, role, capability }) => <button key={[item.name, role.export, capability].join("/")} type="button" onClick={e => {
      const group = e.currentTarget.closest("details");
      if (choose(item.name, capability) && group) group.open = false;
    }}>
      <strong>{role.export}</strong>
      {!previewIds.has(item.name) && <small>{t.noPreview}</small>}
      <span>{role.when[locale]}</span>
    </button>)}
  </details>;
}

/** Keep the selection local to this component. The CLI resolves prerequisites in the preview. */
function FeaturePlan({ item }: { item: CatalogItem }) {
  const { locale } = useLocale();
  const [choice, setChoice] = useState<string[]>([]);
  const [only, setOnly] = useState(false);
  const features = Object.entries(item.features ?? {});
  if (!features.length) return null;
  const ko = locale === "ko";
  const standalone = choice.length > 0 && choice.every(id => item.features?.[id]?.standalone != null);
  const selection = (only && standalone ? "only:" : "") + choice.join(",");
  const command = ["pottery add", item.name, ...(choice.length ? ["--with", selection] : []), "--dry-run", "--json"];
  return <details className="contract-method">
    <summary>{ko ? "기능 조합 미리보기" : "Preview a combination"}</summary>
    <p>{ko ? "프로젝트에서 아래 명령을 실행하면 파일을 쓰기 전에 필요한 모듈을 확인할 수 있어요." :
      "Run the command in your project to inspect required modules before writing files."}</p>
    {features.map(([id, feature]) => {
      const cap = item.contract?.capabilities.find(c => feature.capabilities.includes(c.id));
      const label = cap?.search?.find(term => /[가-힣]/.test(term) === ko) ?? id;
      return <label className="feature-choice" key={id}>
        <input type="checkbox" checked={choice.includes(id)} onChange={event => {
          const checked = event.currentTarget.checked;
          if ((checked && feature.standalone == null) || (!checked && choice.length === 1)) setOnly(false);
          setChoice(prev => checked ? [...prev, id] : prev.filter(key => key !== id));
        }} />
        <span>{label}{label !== id && <> · <code>{id}</code></>}</span>
      </label>;
    })}
    {standalone && <label className="feature-choice">
      <input type="checkbox" checked={only} onChange={e => setOnly(e.currentTarget.checked)} />
      <span>{ko ? "기본 컴포넌트를 제외하고 선택 모듈만 추가" : "Add only these modules without the base component"}</span>
    </label>}
    <p aria-live="polite"><code>{command.join(" ")}</code></p>
  </details>;
}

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
  const ko = locale === "ko";
  const modules = (capabilities: string[]) => {
    if (!item.features) return null;
    const plot = capabilities.some(id => id.startsWith("chart.plot."));
    const features = Object.entries(item.features).filter(([, f]) => f.capabilities.some(id => capabilities.includes(id)));
    if (plot && !features.length) {
      const type = capabilities.find(id => id.startsWith("chart.plot."))!.slice("chart.plot.".length);
      const axis = ko ? "축" : "axis";
      const itemMode = ko ? "항목" : "item";
      const modes = ["bar", "radial"].includes(type) ? [axis, itemMode] :
        ["line", "area", "composed", "radar"].includes(type) ? [axis] : [itemMode];
      return <span className="contract-kind">Recharts · {ko ? "툴팁" : "Tooltip"} · {modes.join(" / ")}</span>;
    }
    if (!features.length) return <span className="contract-kind">{ko ? "기본 제공" : "Built in"}</span>;
    const modelKind = (id: string, seen = new Set<string>()): "shared" | "native" | "managed" | undefined => {
      if (seen.has(id) || item.name !== "table") return;
      seen.add(id);
      const feature = item.features?.[id];
      if (feature?.api.includes("tanStackModel")) return "native";
      if (feature?.api.includes("tableModel")) return "managed";
      if (feature?.providers?.includes("tanstack")) return "shared";
      for (const dep of feature?.requires ?? []) {
        const kind = modelKind(dep, seen);
        if (kind) return kind;
      }
    };
    return <div>{features.map(([id, f]) => {
      const installed = item.installedFeatures?.includes(id);
      const status = installed ? (ko ? "설치됨" : "Installed") : (ko ? "추가 가능" : "Available");
      const deps = [...f.requires ?? [], ...f.registry ?? [], ...f.packages ?? []];
      const kind = modelKind(id);
      const native = kind === "native";
      const shared = kind === "shared";
      return <details className="contract-method" key={id}>
        <summary>{status} · {id}{native && " · TanStack"}</summary>
        {native && <p>{ko ? "기존 인스턴스에 표시 옵션을 추가할 수 있습니다." : "Add display options to the existing instance."} <code>tanStackModel(engine, options)</code></p>}
        {shared && <p>{ko ? "행 배열과 기존 인스턴스 양쪽에 사용할 수 있습니다." : "Available for records and live instances."}
          {" "}<code>{"tableModel({ ...data, ...options })"}</code> <code>tanStackModel(engine, options)</code>
        </p>}
        <div className="contract-parts">{f.api.map(name => <code key={name}>{name}</code>)}</div>
        <p>{f.files.join(" · ")}</p>
        {!!f.inputs?.length && <p>{t.contract.props} · {f.inputs.join(" · ")}</p>}
        {f.standalone && <div><p>{ko ? "이 기능만 설치" : "Install without the base component"}</p>
          <code>pottery add {item.name} --with only:{id}</code></div>}
        {deps.length > 0 && <p>{ko ? "직접 의존성" : "Direct dependencies"} · {deps.join(" · ")}</p>}
        {!installed && (shared ? ["model", "tanstack"].map(host =>
          <div key={host}><code>pottery add {item.name} --with {f.providers ? host : host + "," + id}</code></div>
        ) : <code>pottery add {item.name} --with {id}</code>)}
      </details>;
    })}</div>;
  };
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
  const examplesFor = (id: string) => {
    const examples = data.examples.filter(example => example.capabilities.includes(id));
    if (!examples.length) return null;
    const list = <div className="state-list">{examples.map(e => target(e.target))}</div>;
    return examples.length <= 3 ? list : <details className="contract-method">
      <summary>{t.tabs.examples} · {examples.length}</summary>{list}
    </details>;
  };
  return <section className="ed-section contract-list" key={item.name + tab}>
    {tab === "capabilities" && item.roles?.length ? item.roles.map(role =>
      <div className="contract-intro" key={role.export}>
        <strong className="contract-kind">{role.export}</strong>
        <div>{role.when[locale]}</div>
      </div>
    ) : <p className="contract-intro">{tab === "capabilities" ? t.guidance : tab === "cases" ? t.evidence : t.exampleHint}</p>}
    {tab === "capabilities" && <FeaturePlan key={item.name} item={item} />}
    {tab === "capabilities" && data.capabilities.map(c => <article key={c.id} data-capability={c.id} tabIndex={-1} aria-label={copy(c.summary)}>
      <span className="contract-kind">{t.modes[c.mode]}</span>
      <h3>{copy(c.summary)}</h3>
      {modules([c.id])}
      {c.caller && <div className="contract-caller"><strong>{t.contract.caller}</strong><p>{copy(c.caller)}</p></div>}
      <div>
        <strong className="contract-label">{c.props?.length ? t.contract.props : t.contract.parts}</strong>
        <div className="contract-parts">{(c.props?.length ? c.props : c.exports).map(name => <code key={name}>{name}</code>)}</div>
      </div>
      {examplesFor(c.id)}
    </article>)}
    {tab === "cases" && data.verificationCases.map(c => <article key={c.id}>
      <div className="contract-meta"><span className="contract-kind">{c.checks?.length ? t.check.steps : t.methods[c.evidence.kind]}</span>
        <code>{c.id}</code></div>
      <h3>{copy(c.expected)}</h3>
      {modules(c.capabilities)}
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
      {modules(e.capabilities)}
      <div className="state-list">{target(e.target)}</div>
      <details><summary>{t.contract.use}</summary><code>{e.capabilities.join(" · ")}</code></details>
    </article>) : <p>{t.noExamples}</p>)}
  </section>;
}
