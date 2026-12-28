import { useEffect, useState } from "react";
import { api, type ComponentState } from "../api.ts";
import { useLocale } from "../i18n.tsx";

export function Installation({ components, snapshot }: { components: ComponentState[]; snapshot: unknown }) {
  const { locale, t: { changes: { install: t } } } = useLocale();
  const [selected, setSelected] = useState("");
  const [request, setRequest] = useState<{ name: string }>();
  const [operation, setOperation] = useState<Awaited<ReturnType<typeof api.recovery>>>();
  const [plan, setPlan] = useState<Awaited<ReturnType<typeof api.installPlan>>>();
  const [error, setError] = useState<string>();
  const name = components.some(c => c.name === selected) ? selected : components[0]?.name;
  useEffect(() => {
    let active = true;
    setError(undefined);
    setOperation(undefined);
    setPlan(undefined);
    const fail = (e: Error) => { if (active) setError(e.message); };
    api.recovery().then(r => { if (active) setOperation(r); }, fail);
    if (request && request.name === name) api.installPlan(name).then(r => { if (active) setPlan(r); }, fail);
    return () => { active = false; };
  }, [snapshot, request, name, t]);
  const op = operation?.recovery;
  return (
    <div className="install-panel">
      <h2>{t.title}</h2>
        <p>{t.intro}</p>
        {name && <>
          <label>{t.select}
            <select value={name} onChange={e => { setSelected(e.target.value); setRequest(undefined); setPlan(undefined); }}>
              {components.map(c => <option key={c.name} value={c.name}>{c.name} · {c.version}</option>)}
            </select>
          </label>
          <button className="secondary" type="button" onClick={() => setRequest({ name })}>{t.preview}</button>
        </>}
        {request && !plan && !error && <p role="status">…</p>}
        {error && <p role="alert">{error}</p>}
        {plan && <>
          <p role="status">v{plan.version} · {t.files(plan.items.reduce((n, i) => n + i.files.length, 0))}</p>
          {plan.items.map(item => <details key={item.name} open={!!item.hold}>
            <summary>{item.paths[0]?.join(" → ") ?? item.name}{item.hold && " · " + t.hold}</summary>
            {item.hold && <p>{item.hold}</p>}
            <ul>{item.files.map(f => <li key={f.file}><strong>{t[f.action]}</strong>
              <span>{f.file}{!!f.callers?.length && <small> · {t.review} {f.callers.join(", ")}</small>}</span>
            </li>)}</ul>
          </details>)}
          {plan.review.length > 0 && <p>{t.review} · {plan.review.map(site => site.file).join(", ")}</p>}
          {name && /^[a-z0-9-]+$/.test(name) && <>
            <p>{t.inspect}</p>
            <code>pnpm exec pottery add {name}{plan.mode === "minimal" ? " --minimal" : " --examples"} --dry-run --json</code>
          </>}
        </>}
        {operation && !op && <p>{t.none}</p>}
        {op && <>
          <h3>{op.state === "completed" ? t.latest : t[op.state]} · {t[op.scope]}</h3>
          <p>{new Date(op.at).toLocaleString(locale === "ko" ? "ko-KR" : "en-US")} · {t.files(op.files.length)} · {Math.ceil(op.bytes / 1024)} KB</p>
          <details open={!!op.conflicts.length}>
            <summary>{t.restore} · {t.files(op.files.length)}</summary>
            <ul>{op.files.map(file => <li key={file.path}><strong>{t[file.action]}</strong><span>{file.path}</span></li>)}</ul>
          </details>
          {op.conflicts.length ? <p role="status">{t.blocked}</p> : <>
            <p>{t.guide}</p>
            <code>pnpm exec pottery recovery --apply {op.id}</code>
          </>}
        </>}
    </div>
  );
}
