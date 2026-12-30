import { MoveDownIcon, MoveUpIcon, RemoveIcon } from "../icons.tsx";
import { useId, useRef, useState } from "react";
import type { Edits, ResolvedToken } from "../api.ts";
import { Hint, NumberInput, Select } from "../controls.tsx";
import { useT } from "../i18n.tsx";
import { changeChannels, familyName, fontStack, formatShadow, newFamily, parseShadow, shadowColor, type ShadowValue } from "../themeValues.ts";

type Mode = "light" | "dark";
type Props = {
  label: string;
  token: ResolvedToken;
  current: ResolvedToken;
  edit: Edits[string] | undefined;
  onEdit: (value: Edits[string] | undefined) => void;
  hint: string;
  error?: string;
  presets?: { label: string; value: string }[];
};

function ShadowControls({ value, label, mode, change, saved }: {
  value: string; saved: string; label: string; mode?: Mode; change: (v: string) => void;
}) {
  const m = useT().theme;
  const previous = useRef<string | undefined>(undefined);
  const shadow = parseShadow(value);
  if (!shadow && value !== "none") return null;
  const update = (patch: Partial<ShadowValue>) => shadow && change(formatShadow({ ...shadow, ...patch }));
  const modes: Mode[] = mode ? [mode] : ["light", "dark"];
  return (
    <>
      <div className="value-flags">
        <label><input type="checkbox" checked={!!shadow} onChange={e => {
          if (e.target.checked) change(previous.current ?? (parseShadow(saved) ? saved : "0 4px 12px light-dark(rgb(0 0 0 / 0.1), rgb(0 0 0 / 0.36))"));
          else { previous.current = value; change("none"); }
        }} />{m.shadowEnabled}</label>
        {shadow && <label><input type="checkbox" checked={shadow.inset} onChange={e => update({ inset: e.target.checked })} />{m.inset}</label>}
      </div>
      {shadow && <>
        <div className="shadow-dimensions">
          {(["x", "y", "blur", "spread"] as const).map(key => (
            <div key={key}>{m.geometry[key]}
              <NumberInput unit="px" label={label + " " + m.geometry[key]} min={key === "blur" ? 0 : undefined}
                value={shadow[key]} onChange={v => update({ [key]: v })} />
            </div>
          ))}
        </div>
        {modes.map(side => {
          const c = shadow[side];
          const alpha = Math.round(c.alpha * 10000) / 100;
          const set = (hex: string, opacity: number) => {
            const next = opacity === c.alpha ? { ...c, hex, source: changeChannels(c, hex) } : shadowColor(hex, opacity);
            update(mode ? { light: next, dark: next } : { [side]: next });
          };
          const name = label + " " + m[side];
          return (
            <div className="shadow-tint" key={side}>
              <div className="shadow-sample" data-mode={side} style={{ colorScheme: side }} aria-hidden>
                <span style={{ boxShadow: value }}>{m[side]}</span>
              </div>
              <div className="shadow-color">
                <input type="color" value={c.hex} aria-label={name + " " + m.tint}
                  onChange={e => set(e.target.value, c.alpha)} />
                <span>{m.opacity}</span>
                <input type="range" min={0} max={100} step={1} value={alpha} aria-label={name + " " + m.opacity} aria-valuetext={alpha + "%"}
                  onChange={e => set(c.hex, Number(e.target.value) / 100)} />
                <NumberInput label={name + " " + m.opacity} unit="%" min={0} max={100} value={alpha} onChange={v => set(c.hex, v / 100)} />
              </div>
            </div>
          );
        })}
      </>}
    </>
  );
}

function FontControls({ label, value, change, presets }: {
  label: string; value: string; change: (v: string) => void; presets: NonNullable<Props["presets"]>;
}) {
  const m = useT().theme;
  const [entry, setEntry] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const stack = fontStack(value);
  const candidate = newFamily(entry);
  const duplicate = candidate && stack?.some(s => familyName(s).toLowerCase() === familyName(candidate).toLowerCase());
  const add = () => {
    if (!candidate || duplicate || !stack) return;
    // New families must precede the generic fallback to have any effect.
    change([candidate, ...stack].join(", "));
    setEntry("");
    input.current?.focus();
  };
  function move(items: string[], index: number, to: number, list: HTMLElement | null) {
    const next = [...items];
    const [item] = next.splice(index, 1);
    if (to >= 0) next.splice(to, 0, item);
    change(next.join(", "));
    const focus = to < 0 ? Math.min(index, next.length - 1) : to;
    requestAnimationFrame(() => list?.querySelectorAll<HTMLElement>("li")[focus]?.focus());
  }
  return (
    <>
      {!!presets.length && <Select label={label} options={presets} value={value} onChange={change}
        placeholder={stack ? familyName(stack[0]) : m.customFont} />}
      {stack && <>
        <div className="font-sample" style={{ fontFamily: value }}>{m.typeSample}</div>
        <details className="font-order">
          <summary>{m.order(stack.length)}</summary>
          <p className="ed-note">{m.orderHint}</p>
          <ol>
            {stack.map((item, i) => {
              const name = familyName(item);
              return <li key={i} tabIndex={-1}>
                <span>{i + 1}</span><span>{name}</span>
                <button type="button" disabled={!i} aria-label={m.moveUp(name)} onClick={e => move(stack, i, i - 1, e.currentTarget.closest("ol"))}><MoveUpIcon /></button>
                <button type="button" disabled={i === stack.length - 1} aria-label={m.moveDown(name)} onClick={e => move(stack, i, i + 1, e.currentTarget.closest("ol"))}><MoveDownIcon /></button>
                <button type="button" disabled={stack.length === 1} aria-label={m.removeFont(name)} onClick={e => move(stack, i, -1, e.currentTarget.closest("ol"))}><RemoveIcon /></button>
              </li>;
            })}
          </ol>
          <div className="font-add">
            <input ref={input} className="pill-input" value={entry} placeholder={m.fontName} aria-label={label + " " + m.fontName}
              onChange={e => setEntry(e.target.value)} onKeyDown={e => {
                if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); add(); }
              }} />
            <button type="button" className="link" disabled={!candidate || !!duplicate} onClick={add}>{m.prepend}</button>
          </div>
          {entry.trim() && (!candidate || duplicate) && <p role="status" className="field-error">{duplicate ? m.duplicate : m.oneFamily}</p>}
        </details>
      </>}
    </>
  );
}

export function ThemeValue({ token, current, edit, onEdit, label, hint, error, presets = [] }: Props) {
  const m = useT().theme;
  const errorId = useId();
  const shadow = token.type === "shadow";
  const light = typeof edit === "string" ? edit : edit?.light ?? current.light;
  const dark = typeof edit === "string" ? edit : edit?.dark ?? current.dark;
  const split = light !== dark || (!!edit && typeof edit === "object");
  const modes: Mode[] = split ? ["light", "dark"] : ["light"];
  const title = shadow ? (m.shadows as Record<string, string>)[token.name]
    : token.name === "sans" ? m.sansFont : token.name === "mono" ? m.monoFont : undefined;
  const ref = edit == null && typeof current.ref === "string" && current.ref.startsWith("{shadow.") ? current.ref.slice(8, -1) : null;
  const controls = modes.map(side => {
    const value = side === "light" ? light : dark;
    const name = split ? label + " " + m[side] : label;
    const raw = shadow ? value !== "none" && !parseShadow(value) : !fontStack(value);
    const change = (next: string) => {
      const result = split ? { light, dark, [side]: next } : next;
      const unchanged = typeof result === "string" ? result === token.light && result === token.dark
        : result.light === token.light && result.dark === token.dark;
      onEdit(unchanged ? undefined : result);
    };
    return <div className="value-fields" key={side}>
      {split && <strong>{m[side]}</strong>}
      {shadow ? <ShadowControls saved={token[side]} label={label} value={value} change={change} mode={split ? side : undefined} />
        : <FontControls label={name} value={value} change={change} presets={presets} />}
      <details className="value-code" ref={node => { if (node && (raw || error)) node.open = true; }}>
        <summary>{m.editCss}</summary>
        <textarea spellCheck={false} rows={shadow ? 3 : 4} value={value} aria-label={shadow ? name : name + " CSS"}
          aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}
          onChange={e => change(e.target.value.replace(/\r?\n/g, " "))} />
      </details>
    </div>;
  });
  const heading = <span className="value-name">{title ?? label} {title && <code>{label}</code>}{edit !== undefined && <i aria-label={m.unsaved} />}</span>;
  const actions = <div className="value-actions">
    <Hint content={<span className="tooltip-text">{hint}</span>} side="right"><code tabIndex={0}>{token.cssVar}</code></Hint>
    {edit !== undefined && <button type="button" className="link" onClick={() => onEdit(undefined)}>{m.undoValue}</button>}
    {token.overridden && edit !== null && <button type="button" className="link" onClick={() => onEdit(null)}>{m.inheritValue}</button>}
  </div>;
  const content = <>{controls}{error && <span id={errorId} className="field-error">{error}</span>}{actions}</>;
  if (!shadow) return <section className="theme-value font-value" aria-label={title ?? label}>{heading}{content}</section>;
  return (
    <details className="theme-value shadow-value" open={token.name === "sm" || undefined} ref={node => { if (node && error) node.open = true; }}>
      <summary>
        <span>{heading}{ref && <small>{m.follows(ref)}</small>}</span>
        <span className="shadow-mini" aria-hidden>
          {(["light", "dark"] as const).map(side => <span key={side} data-mode={side} style={{ colorScheme: side }}>
            <i style={{ boxShadow: side === "light" ? light : dark }} />
          </span>)}
        </span>
      </summary>
      {content}
    </details>
  );
}
