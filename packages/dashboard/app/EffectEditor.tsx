import { useEffect, useId, useRef, useState } from "react";
import { Select, Switch, type Option } from "./controls.tsx";
import { ResetIcon } from "./icons.tsx";
import { useT } from "./i18n.tsx";

type Value = string | number | boolean;
export type EffectDraft = Record<string, Value>;
type Field = {
  key: string;
  prop: string;
  initial: Value;
  index?: number;
  at?: number;
  when?: { prop: string; equals: string };
} & (
  | { kind: "number"; min: number; max: number; step: number }
  | { kind: "enum"; options: string[] }
  | { kind: "color" | "boolean" }
);
type Layer = {
  key: string;
  slot: number;
  canvas: string;
  layer: string;
  name: string;
  tier: string;
  fields: Field[];
  swatches?: Record<string, Option["swatch"]>;
  bindings: { prop: string; source: string }[];
};
export type EffectLayers = { layers: Layer[]; tokens: string[] };
export type EffectStats = { id: string; tier: string; passes: number; scale: number; state: string; idle: boolean; reason: string | null };
type Messages = ReturnType<typeof useT>["preview"]["effects"];

const label = (name: string, t: Messages) => Object.hasOwn(t.labels, name) ? t.labels[name] : name.charAt(0).toUpperCase() + name.slice(1);

function nameOf(field: Field, t: Messages, effect: string) {
  const axis = field.index === undefined ? "" : field.kind === "number" ? [" X", " Y"][field.index] : " " + (field.index + 1);
  return (effect === "chromatic" && field.prop === "amount" ? t.separation : label(field.prop, t)) + axis;
}

// Build complete vectors and palettes even if only one part was changed. Bindings and
// hidden shader sources never enter the message, so the copied object only contains props.
export function changedProps(layer: Layer, values: EffectDraft) {
  const props: Record<string, unknown> = {};
  const changed = new Set(layer.fields.filter(f => values[f.key] !== undefined).map(f => f.prop));
  for (const field of layer.fields) {
    if (!changed.has(field.prop)) continue;
    const value = values[field.key] ?? field.initial;
    if (field.index === undefined) props[field.prop] = value;
    else {
      const items = (props[field.prop] ??= []) as unknown[];
      items[field.index] = field.at === undefined ? value : { color: value, at: field.at };
    }
  }
  return props;
}

function NumericControl({ field, label, value, set }: {
  field: Extract<Field, { kind: "number" }>;
  label: string;
  value: number;
  set: (value: number) => void;
}) {
  const t = useT().preview.effects;
  const [text, setText] = useState(String(value));
  const editing = useRef<number | null>(null);
  useEffect(() => {
    // Do not replace a half-typed "0." or "-0" with the last valid number.
    if (editing.current === null) setText(String(value));
  }, [value]);
  const bounds = { min: field.min, max: field.max, step: field.step };
  return (
    <>
      <input type="range" aria-label={label} {...bounds} value={value} onChange={e => set(e.target.valueAsNumber)} />
      <input type="number" aria-label={label + " " + t.value} {...bounds} value={text}
        onFocus={() => { editing.current = value; }}
        onChange={e => {
          setText(e.target.value);
          if (e.target.value && e.target.validity.valid) set(e.target.valueAsNumber);
        }}
        onBlur={() => { editing.current = null; setText(String(value)); }}
        onKeyDown={e => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            const initial = editing.current ?? value;
            setText(String(initial));
            set(initial);
            e.stopPropagation();
          }
        }} />
    </>
  );
}

export function EffectEditor({ target, layers, tokens, stats, values, change, compare, comparing, docked }: EffectLayers & {
  target?: string;
  docked: boolean;
  stats: EffectStats[];
  values: EffectDraft;
  change: (next: EffectDraft) => void;
  compare?: () => void;
  comparing: boolean;
}) {
  const t = useT().preview.effects;
  const id = useId();
  const disclosure = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(docked);
  const [selected, setSelected] = useState("");
  const [copy, setCopy] = useState<"done" | "manual">();
  const current = layers.find(l => l.key === selected) ?? layers.find(l => l.name === target) ?? layers[0];
  useEffect(() => setCopy(undefined), [values, current?.key]);
  if (!current && !comparing && !Object.keys(values).length) return null;
  const stat = stats.find(s => s.id === current?.canvas);
  const unavailable = stat?.state === "unavailable" || stat?.reason === "forced-colors";
  const poster = stat?.reason === "preview";
  const modified = current?.fields.some(f => values[f.key] !== undefined);
  const set = (field: Field, value: Value) => {
    const next = { ...values };
    if (value === field.initial) delete next[field.key];
    else next[field.key] = value;
    change(next);
  };
  const visible = (field: Field) => {
    if (!field.when) return true;
    const condition = current.fields.find(f => f.prop === field.when?.prop);
    return !condition || (values[condition.key] ?? condition.initial) === field.when.equals;
  };
  const changed = Object.keys(values).length;
  const layerLabel = (l: Layer) => (layers.some(x => x.slot !== l.slot) ? (l.slot + 1) + " · " : "") + l.name + " " + l.layer;
  return (
    <div data-effect-name={current?.name} className={docked ? "layout-lab effect-editor docked" : "effect-editor"}>
      <div className="lab-controls">
        {current && <button ref={disclosure} type="button" aria-controls={id} aria-expanded={open}
          onClick={() => setOpen(!open)}>{t.edit}{changed ? " · " + changed : ""}</button>}
        {compare && <button type="button" aria-pressed={comparing} disabled={!comparing && (unavailable || poster)} onClick={compare}>{t.compare}</button>}
        {changed > 0 && <button type="button" className="effect-reset" aria-label={t.resetAll} title={t.resetAll} onClick={() => {
          disclosure.current?.focus();
          change({});
        }}><ResetIcon /><span>{t.resetAll}</span></button>}
      </div>
      {stat && (unavailable || (stat.reason && !poster) || poster || stat.state === "compiling"
        ? <span className="effect-stats">{unavailable || (stat.reason && !poster)
          ? [t.fallback, stat.reason].filter(Boolean).join(" · ")
          : poster ? t.poster : t.working}</span>
        : <details className="effect-stats">
          <summary>{stat.idle ? t.renderInfo + " · " + t.idle : t.renderInfo}</summary>
          <p>{[stat.tier, stat.passes + " " + (stat.passes === 1 ? t.pass : t.passes), t.scale + " " + stat.scale + "%"].join(" · ")}</p>
          <p>{t.renderHint}</p>
        </details>)}
      <div className="effect-settings" id={id} hidden={!open || !current}>
        {current && <>
          <div className="lab-controls effect-heading">
            {layers.length > 1
              ? <Select label={t.layer} value={current.key} onChange={setSelected}
                  options={layers.map(l => ({ value: l.key, label: layerLabel(l) }))} />
              : <strong>{current.name}</strong>}
            <span>{t.local}</span>
            {modified && <button type="button" onClick={async () => {
              try {
                await navigator.clipboard.writeText(JSON.stringify(changedProps(current, values), null, 2));
                setCopy("done");
              } catch { setCopy("manual"); }
            }}>{copy === "done" ? t.copied : t.copy}</button>}
          </div>
          {copy === "manual" && <textarea aria-label={t.copyManual} readOnly onFocus={e => e.currentTarget.select()}
            value={JSON.stringify(changedProps(current, values), null, 2)} />}
          {poster && <p className="effect-binding">{t.posterHint}</p>}
          <fieldset className="effect-grid" disabled={unavailable || poster} aria-label={current.name}>
            {current.fields.filter(visible).map(field => {
              const value = values[field.key] ?? field.initial;
              const name = nameOf(field, t, current.name);
              return (
                <div key={field.key} className="effect-field">
                  <div className="effect-name">
                    <span title={field.prop}>{name}</span>
                    {values[field.key] !== undefined && <button type="button" aria-label={name + " " + t.resetProp}
                      onClick={event => {
                        // This button disappears on reset. Keep keyboard focus on the same field.
                        event.currentTarget.closest(".effect-field")?.querySelector<HTMLElement>(".effect-input :is(input,button)")?.focus();
                        set(field, field.initial);
                      }}>{t.resetProp}</button>}
                  </div>
                  <div className="effect-input">
                    {field.kind === "number" ? <NumericControl field={field} label={name} value={Number(value)} set={v => set(field, v)} />
                      : field.kind === "boolean" ? <Switch label={name} checked={!!value} onChange={v => set(field, v)} />
                      : <Select label={name} value={String(value)} onChange={v => set(field, v)}
                          options={(field.kind === "enum" ? field.options : tokens).map(v => ({
                            swatch: field.kind === "color" ? current.swatches?.[v] : undefined,
                            value: v, label: field.kind === "color" ? v.replace(/^--color-/, "") : label(v, t),
                          }))} />}
                  </div>
                </div>
              );
            })}
          </fieldset>
          {current.bindings.map(b => <div key={b.prop} className="effect-binding">{label(b.prop, t)} · {t.input(label(b.source, t))}</div>)}
        </>}
      </div>
    </div>
  );
}
