import { useEffect, useMemo, useState } from "react";
import { api, type InspectResult, type JsxAttribute, type LiveValue, type PropSchema, type PropValue, type Selection } from "../api.ts";
import { NumberInput, Select, Switch } from "../controls.tsx";
import { useT, type Messages } from "../i18n.tsx";
import type { Override } from "../useInspect.ts";
import { CloseIcon, ResetIcon } from "../icons.tsx";
import { useAction } from "../useAction.ts";

/** Props that never make sense to edit by hand. */
const HIDDEN = new Set(["key", "ref", "style"]);

type Edits = Record<string, PropValue>;

interface Row {
  key: string;
  schema?: PropSchema;
  attr?: JsxAttribute;
  live: LiveValue | undefined;
}

const isPrimitive = (v: LiveValue | undefined): v is PropValue => v === null || ["string", "number", "boolean"].includes(typeof v);

function summary(v: LiveValue | undefined, m: Messages["inspect"]["summary"]): string {
  if (v && typeof v === "object" && "kind" in v) {
    if (v.kind === "array") return m.array(v.length);
    if (v.kind === "node") return m.node;
    if (v.kind === "object") return m.object;
    if (v.kind === "function") return m.function;
  }
  return "";
}

const points = ["base", "md", "lg"] as const;
type Point = typeof points[number];

function initialPoints(field: PropSchema, live: Selection["props"]): Record<string, PropValue | undefined> {
  if (field.tracks) return live[field.tracks.flag] === true ? field.tracks.on : field.tracks.off;
  return field.scalarFallback !== undefined ? {} : { base: field.default };
}

// Adding a first md or lg override must not silently remove the default gap
// on small screens, or discard Grid's other default column counts.
export function withDefaults(edits: Edits, info: InspectResult | undefined, live: Selection["props"]) {
  const result = { ...edits };
  for (const field of info?.schema ?? []) {
    if (!field.responsive || info?.element.attributes.some(a => a.name === field.name)) continue;
    if (!points.some(at => edits[field.name + "." + at] != null)) continue;
    const props = field.tracks && field.tracks.flag in edits ? { ...live, [field.tracks.flag]: edits[field.tracks.flag] } : live;
    for (const [at, value] of Object.entries(initialPoints(field, props))) {
      const key = field.name + "." + at;
      if (value != null && !(key in edits)) result[key] = value;
    }
  }
  return result;
}

export function previewEdits(edits: Edits, info?: InspectResult): Override["props"] {
  const result: Override["props"] = {};
  for (const [key, value] of Object.entries(edits)) {
    if (!key.includes(".") || key.startsWith("classNames.")) {
      result[key] = value ?? undefined;
      continue;
    }
    const [name] = key.split(".");
    if (Object.hasOwn(result, name)) continue;
    const attr = info?.element.attributes.find(a => a.name === name);
    const values = { ...attr?.points };
    const fallback = info?.schema.find(s => s.name === name)?.scalarFallback;
    if ((typeof attr?.value === "string" || typeof attr?.value === "number") && attr.value !== fallback) values.base = attr.value;
    for (const at of points) {
      const edit = edits[name + "." + at];
      if (edit === null) delete values[at];
      else if (typeof edit === "string" || typeof edit === "number") values[at] = edit;
    }
    result[name] = !Object.keys(values).length ? undefined
      : !attr?.points && name !== "containerSpan" && Object.keys(values).length === 1 && values.base !== undefined
        ? values.base : values;
  }
  return result;
}

export function rowsOf(selection: Selection, info: InspectResult | undefined, at: Point): Row[] {
  const attrs = info?.element.attributes ?? [];
  const canEditSlots = info?.ref.kind === "jsx" && !attrs.some(a => a.kind === "spread" || a.name === "classNames");
  const schema: PropSchema[] = (info?.schema ?? []).flatMap((field): PropSchema[] =>
    canEditSlots && field.slots ? field.slots.map(slot => ({ name: "classNames." + slot, type: "string" })) : [field]);
  const keys: string[] = [];
  const add = (k: string) => {
    if (!keys.includes(k) && !HIDDEN.has(k) && !k.startsWith("data-pottery-") && k !== "...") keys.push(k);
  };
  schema.forEach((s) => add(s.name));
  attrs.forEach((a) => add(a.name));
  Object.keys(selection.props).forEach(add);
  return keys
    .map((key) => ({ key, schema: schema.find((s) => s.name === key), attr: attrs.find((a) => a.name === key), live: selection.props[key] }))
    .flatMap((row): Row[] => {
      const { schema, attr, key } = row;
      if (!schema?.responsive) return [row];
      if (info?.ref.kind !== "jsx") return [row];
      const source = attr?.source ?? "...";
      const values: Record<string, PropValue | undefined> = attr?.points ??
        (attr && !(schema.scalarFallback !== undefined && attr.value === schema.scalarFallback) ? { base: attr.value } : {});
      const safe = !attrs.some(a => a.kind === "spread") && attrs.filter(a => a.name === key).length <= 1 &&
        !/\/\*|\/\//.test(source) && Object.values(values).every(v =>
          typeof v === (schema.numeric || schema.numericOptions?.includes(String(v)) ? "number" : "string") && schema.options?.includes(String(v)));
      if (!safe) return [{ ...row, attr: { name: key, kind: "expression", source } }];
      if (key === "containerSpan" && attr?.kind === "literal") return [row];
      const value = values[at];
      const name = key + "." + at;
      return [{ key: name, schema: { ...schema, default: !attr ? initialPoints(schema, selection.props)[at] : undefined },
        live: undefined, attr: value === undefined ? undefined : { name, kind: "literal", value, source: String(value) } }];
    })
    .filter((r) => !(r.live && typeof r.live === "object" && "kind" in r.live && r.live.kind === "function"))
    .filter((r) => !(r.schema?.type === "other" && !isPrimitive(r.live) && !r.attr));
}

function PropControl({ row, value, onChange }: { row: Row; value: PropValue | undefined; onChange: (v: PropValue) => void }) {
  const t = useT();
  const type = row.schema?.type;
  const label = row.key;
  if (type === "select" && row.schema?.options) {
    return <Select label={label} value={value == null ? "" : String(value)} onChange={v => onChange(row.schema?.numeric || row.schema?.numericOptions?.includes(v) ? Number(v) : v)} placeholder={row.schema.responsive && /\.(md|lg)$/.test(label) ? t.inspect.inherit : t.inspect.defaultValue} options={row.schema.options.map((o) => ({ label: o, value: o }))} />;
  }
  if (type === "boolean" || typeof value === "boolean") return <Switch label={label} checked={value === true} onChange={onChange} />;
  if (type === "number" || typeof value === "number") return <NumberInput label={label} value={typeof value === "number" ? value : 0} onChange={onChange} />;
  return <input className="pill-input wide" aria-label={label} value={value == null ? "" : String(value)} spellCheck={false} onChange={(e) => onChange(e.target.value)} />;
}

export function SelectionPanel({
  selection,
  onClose,
  onLive,
}: {
  selection: Selection;
  onClose: () => void;
  /** Live edits for the preview; `saved` once the source holds them. */
  onLive: (override: Override) => void;
}) {
  const t = useT();
  const [at, setAt] = useState<Point>("base");
  const [info, setInfo] = useState<InspectResult>();
  const [error, setError] = useState<string>();
  const [edits, setEdits] = useState<Edits>({});
  const [run, busy] = useAction(setError);
  const [saved, setSaved] = useState<{ id: string; file: string }>();
  const [version, setVersion] = useState(0);

  // A new selection starts clean; the source is read again whenever it may have changed.
  useEffect(() => {
    setAt("base");
    setInfo(undefined);
    setEdits({});
    setSaved(undefined);
  }, [selection.src]);
  useEffect(() => {
    let live = true;
    setError(undefined);
    api
      .inspect({ src: selection.src, component: selection.component, module: selection.module })
      .then((r) => live && setInfo(r))
      .catch((e: Error) => live && setError(e.message));
    return () => {
      live = false;
    };
  }, [selection.src, version]);

  const rows = useMemo(() => rowsOf(selection, info, at), [selection, info, at]);
  const where = info ? (info.ref.kind === "jsx" ? `${info.ref.file}:${info.ref.line}` : t.inspect.storyArgs(info.ref.file, info.ref.story)) : selection.src;
  const name = info?.element.name || selection.component;

  const setEdit = (key: string, value: PropValue | undefined) => {
    const next = { ...edits };
    if (value === undefined) delete next[key];
    else next[key] = value;
    setEdits(next);
    setSaved(undefined);
    // null removes the prop in the source; live, the component default applies again.
    onLive({ src: selection.src, props: previewEdits(withDefaults(next, info, selection.props), info) });
  };

  const reset = () => {
    setEdits({});
    onLive({ src: selection.src, props: {} });
  };

  // Save, undo and replace share one queue: while one writes, the others wait disabled.
  const apply = () =>
    run(async () => {
      setError(undefined);
      if (!info) return;
      const result = await api.saveProps({ revision: info.revision, src: selection.src, module: selection.module, name, props: withDefaults(edits, info, selection.props) });
      onLive({ src: selection.src, props: {}, saved: true });
      setEdits({});
      setSaved(result.changeId ? { id: result.changeId, file: result.file } : undefined);
      setVersion((v) => v + 1);
    });

  const undo = () =>
    run(async () => {
      if (!saved) return;
      await api.undoSource(saved.id);
      setSaved(undefined);
      setVersion((v) => v + 1);
    });

  const replace = (f: InspectResult["findings"][number], to: string) =>
    run(async () => {
      await api.replace({ file: f.file, line: f.line, column: f.column, from: f.text, to });
      setVersion((v) => v + 1);
    });

  const box = selection.layout;
  const editCount = Object.keys(edits).length;

  return (
    <div className="selection">
      <header className="selection-head">
        <div>
          <h3>{name}</h3>
          <p className="mono">{where}</p>
        </div>
        <button className="icon-button" onClick={onClose} aria-label={t.inspect.deselect}>
          <CloseIcon />
        </button>
      </header>

      {selection.instances > 1 && <p className="notice warn">{t.inspect.instances(selection.instances)}</p>}
      {error && <p role="alert" className="notice error">{error}{" "}
        <button className="link" disabled={busy} onClick={() => {
          reset();
          setInfo(undefined);
          setVersion(v => v + 1);
        }}>{t.inspect.reload}</button>
      </p>}

      {selection.chart && (
        <details className="inspect-layout" open>
          <summary>{t.inspect.chart}</summary>
          <dl>
            {selection.chart.series.map(({ label, color, unit }, i) =>
              <div key={i}><dt>{label}{unit && " · " + unit}</dt><dd>{color}</dd></div>)}
            <div><dt>{t.inspect.axis}</dt><dd>{selection.chart.axis || t.inspect.unknown}</dd></div>
            <div><dt>{t.inspect.legend}</dt><dd>{selection.chart.position ? t.inspect.position(selection.chart.position) : t.inspect.unknown}</dd></div>
            {selection.chart.position && <div><dt>{t.inspect.legendActual}</dt><dd>{selection.chart.actual ? t.inspect.position(selection.chart.actual) : t.inspect.unknown}</dd></div>}
            <div><dt>{t.inspect.missing}</dt><dd>{selection.chart.missing || t.inspect.unknown}</dd></div>
            <div><dt>{t.inspect.equivalent}</dt><dd>{selection.chart.values ? t.inspect.detected : t.inspect.unknown}</dd></div>
          </dl>
        </details>
      )}
      {selection.icons?.length ? (
        <details className="inspect-layout">
          <summary>{t.inspect.icons} · {selection.icons.reduce((sum, item) => sum + item.count, 0)}</summary>
          <dl>{selection.icons.map(({ name, source, size, count }) =>
            <div key={JSON.stringify([name, source, size])}>
              <dt title={name}>{t.inspect.iconName(name)}{count > 1 && " × " + count}</dt>
              <dd>{source === "lucide" ? "Lucide" : t.inspect.customIcon} · {size} px</dd>
            </div>)}</dl>
        </details>
      ) : null}
      {box && (
        <details className="inspect-layout">
          <summary>{t.inspect.layout} · {box.width} × {box.height}</summary>
          <dl>{Object.entries(box).map(([key, value]) => <div key={key}><dt>{t.inspect.measurements[key as keyof typeof t.inspect.measurements] ?? key}</dt><dd>{key === "basis" && value === "container" ? t.inspect.containerBasis : key === "basis" && value === "viewport" ? t.inspect.viewportBasis : value}</dd></div>)}</dl>
        </details>
      )}
      {rows.some(row => row.schema?.responsive && row.key.includes(".")) && (
        <div className="prop-row">
          <span className="ed-note">{t.inspect.breakpoint}</span>
          <div className="format-tabs" role="group" aria-label={t.inspect.breakpoint}>
            {points.map(p => <button type="button" key={p} aria-pressed={at === p} onClick={() => setAt(p)}>
              {p}{Object.keys(edits).some(k => k.endsWith("." + p) && !k.startsWith("classNames.")) && " •"}
            </button>)}
          </div>
        </div>
      )}
      <section className="ed-section">
        {!info && !error && <p className="ed-note">{t.inspect.loading}</p>}
        {info &&
          rows.map((row) => {
            const computed = row.attr?.kind === "expression";
            const changed = row.key in edits;
            const sourceValue = row.attr?.kind === "literal" ? row.attr.value : undefined;
            const value = changed ? edits[row.key] : isPrimitive(row.live) ? row.live : (sourceValue ?? row.schema?.default ?? undefined);
            const editable = !computed && (isPrimitive(row.live) || row.live === undefined || (row.live as { kind?: string })?.kind === "undefined" || row.schema?.type === "select" || row.schema?.type === "boolean");
            return (
              <div key={row.key} className={`prop-row${changed ? " changed" : ""}`}>
                <span className="prop-label mono" title={row.schema?.description}>
                  {row.key}
                </span>
                <div className="prop-control">
                  {computed ? (
                    <span className="computed" title={row.attr!.source}>
                      <span className="mono">{row.attr!.source.length > 22 ? `${row.attr!.source.slice(0, 21)}…` : row.attr!.source}</span>
                      <span className="pill">{t.inspect.computed}</span>
                    </span>
                  ) : editable ? (
                    <>
                      <PropControl row={row} value={value ?? undefined} onChange={(v) => setEdit(row.key, v === sourceValue ? undefined : v)} />
                      {(changed || row.attr) && (
                        <button
                          className="icon-button small"
                          aria-label={changed ? t.inspect.discardEditOf(row.key) : t.inspect.removeFromSourceOf(row.key)}
                          title={changed ? t.inspect.discardEdit : t.inspect.removeFromSource}
                          onClick={() => setEdit(row.key, changed ? undefined : null)}
                        >
                          <ResetIcon width={14} height={14} />
                        </button>
                      )}
                    </>
                  ) : (
                    <span className="muted small-text">{summary(row.live, t.inspect.summary)}</span>
                  )}
                </div>
              </div>
            );
          })}
      </section>

      {info && info.findings.length > 0 && (
        <section className="ed-section">
          <h3>Drift</h3>
          {info.findings.map((f) => {
            const best = f.candidates?.find((c) => c.recommended) ?? f.candidates?.[0];
            return (
              <div key={`${f.line}:${f.column}:${f.text}`} className="finding-row">
                <p>
                  <span className={`pill ${f.severity === "error" ? "pill-error" : ""}`}>{f.severity}</span> <code>{f.text}</code> {f.message}
                </p>
                {best && (
                  <button className="link" disabled={busy || !!editCount} onClick={() => replace(f, best.replacement)}>
                    {best.replacement ? t.inspect.replaceWith(best.replacement) : t.inspect.removeClass(f.text)}
                  </button>
                )}
              </div>
            );
          })}
        </section>
      )}

      <footer className="selection-foot">
        {saved ? (
          <p className="saved">
            {t.inspect.savedTo(saved.file)}{" "}
            <button className="link" disabled={busy} onClick={undo}>
              {t.inspect.undo}
            </button>
          </p>
        ) : (
          <p className="muted small-text">{editCount ? t.inspect.pending(editCount) : t.inspect.idle}</p>
        )}
        <div className="foot-actions">
          <button className="secondary" disabled={!editCount || busy} onClick={reset}>
            {t.inspect.cancel}
          </button>
          <button className="primary" disabled={!editCount || busy} onClick={apply}>
            {t.inspect.save}
          </button>
        </div>
      </footer>
    </div>
  );
}
