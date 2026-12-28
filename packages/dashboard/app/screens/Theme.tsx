import { Fragment, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { type DashboardState, type Edits, type ResolvedToken, type SeedsPatch } from "../api.ts";
import { modeFields } from "../modeEdit.ts";
import { tokenUsage } from "../catalog.ts";
import { DensityGlyph, ReplayIcon, ResetIcon, ShapeGlyph } from "../icons.tsx";
import { COMMON_EASINGS, MOTION_NAMESPACES, normalizeBezier, parseBezier, parseDuration } from "../motion.ts";
import { PreviewFrame } from "../PreviewFrame.tsx";
import { ColorField, Hint, moveEditorTab, NumberInput, Select } from "../controls.tsx";
import { useT, type Messages } from "../i18n.tsx";
import { TokenOrigin } from "./TokenOrigin.tsx";
import { ThemeValue } from "./ThemeValue.tsx";
import { LatestChecks } from "../CheckEvidence.tsx";
import { TokenFooter, useTokenEditor, type TokenEditorProps } from "./TokenEditor.tsx";

type Tab = "base" | "components" | "advanced";
type Value = Edits[string] | undefined;

const px = (v: string) => {
  const m = /^(-?\d*\.?\d+)px$/.exec(v.trim());
  return m ? Number(m[1]) : undefined;
};

// --- Controls ---------------------------------------------------------------------------------

function Row({ label, hint, children, changed, feedback }: { feedback?: ReactNode; label: string; hint?: string; children: ReactNode; changed?: boolean }) {
  return (
    <>
      <div className={`prop-row${changed ? " changed" : ""}`}>
        <Hint content={hint && <span className="tooltip-text">{hint}</span>} side="right">
          <span className="prop-label" tabIndex={hint ? 0 : undefined}>
            {label}
          </span>
        </Hint>
        <div className="prop-control">{children}</div>
      </div>
      {feedback}
    </>
  );
}

function Chips<T extends string | number>({ options, value, onChange, label }: { options: { label: string; value: T }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Cards<T extends string>({ options, value, onChange, label }: { options: { label: string; value: T; glyph: ReactNode }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="cards" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} className="card" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.glyph}
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="ed-section">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

// --- Base styles (seeds) ------------------------------------------------------------------------

type ThemeMessages = Messages["theme"];

const sansOptions = (m: ThemeMessages) => [
  { label: "Pretendard", value: '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif' },
  { label: "Noto Sans KR", value: '"Noto Sans KR", "Apple SD Gothic Neo", system-ui, sans-serif' },
  { label: m.systemFont, value: 'system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif' },
];
/** Titles follow the text around them until a font is picked. The families fall back to what the reader's device has. */
const displayOptions = (m: ThemeMessages) => [
  { label: m.sameAsBody, value: "inherit" },
  ...sansOptions(m),
  { label: m.systemSerif, value: 'ui-serif, "Noto Serif KR", "Apple Myungjo", Batang, Georgia, serif' },
];
const trackingOptions = (m: ThemeMessages) => [
  { label: m.sameAsBody, value: "inherit" },
  { label: "-0.02em", value: "-0.02em" },
  { label: "-0.04em", value: "-0.04em" },
  { label: "0.02em", value: "0.02em" },
];
const monoOptions = (m: ThemeMessages) => [
  { label: "JetBrains Mono", value: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace' },
  { label: "D2Coding", value: "D2Coding, ui-monospace, SFMono-Regular, Menlo, monospace" },
  { label: m.systemFont, value: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" },
];
const RATIOS = [
  { label: "1.067 — Minor Second", value: "1.067" },
  { label: "1.125 — Major Second", value: "1.125" },
  { label: "1.2 — Minor Third", value: "1.2" },
  { label: "1.25 — Major Third", value: "1.25" },
  { label: "1.333 — Perfect Fourth", value: "1.333" },
];
/** The smallest and largest text the scale gives, and whether the 12px floor (`MIN_FONT_SIZE` in core) holds a small step. */
export function typeRange(base: number, ratio: number): [number, number, boolean] {
  const smallest = Math.round(base / ratio ** 2);
  const floor = Math.min(12, base);
  return [Math.max(smallest, floor), Math.round(base * ratio ** 6), smallest < floor];
}
const COLOR_SEEDS = ["primary", "neutral", "danger", "warning", "success", "info"] as const;

function fontLabel(options: { label: string; value: string }[], value: string, custom: string) {
  return options.some((o) => o.value === value) ? options : [...options, { label: custom, value }];
}

/** Seed values compare by value; hex colours ignore case. */
function sameSeed(a: unknown, b: unknown): boolean {
  if (typeof a === "string" && typeof b === "string") return a.toLowerCase() === b.toLowerCase();
  return JSON.stringify(a) === JSON.stringify(b);
}

function BaseTab({ state, seeds, patch, setPatch, edits, setEdit }: { edits: Edits; setEdit: (path: string, value: Value) => void; state: DashboardState; seeds: DashboardState["seeds"]; patch: SeedsPatch; setPatch: (p: SeedsPatch) => void }) {
  const m = useT().theme;
  // A value set back to the saved one leaves the patch, like token edits do, so "1 change" and Apply
  // don't stay on for an edit that changes nothing.
  const set = <K extends keyof SeedsPatch>(key: K, value: SeedsPatch[K]) => {
    const saved = (state.seeds as unknown as Record<string, unknown>)[key];
    const next: Record<string, unknown> = { ...patch };
    if (value && typeof value === "object") {
      const merged: Record<string, unknown> = { ...(patch[key] as object), ...value };
      for (const [sub, v] of Object.entries(merged)) {
        const before = (saved as Record<string, unknown> | undefined)?.[sub];
        // A neutral saved as { hue, chroma } shows (and is edited) as its palette hex: compare that.
        const shown = key === "color" && before && typeof before === "object" ? neutralHex(before as { hue: number; chroma: number }) : before;
        if (sameSeed(v, shown)) delete merged[sub];
      }
      if (Object.keys(merged).length > 0) next[key] = merged;
      else delete next[key];
    } else if (sameSeed(value, saved)) delete next[key];
    else next[key] = value;
    setPatch(next as SeedsPatch);
  };
  const neutralHex = (v: string | { hue: number; chroma: number }) =>
    typeof v === "string" ? v : state.tokens.primitives.find((p) => p.path === "palette.neutral.50")?.value ?? "#808080";
  const changed = (key: keyof SeedsPatch, sub?: string) => (sub ? (patch[key] as Record<string, unknown> | undefined)?.[sub] !== undefined : patch[key] !== undefined);

  return (
    <>
      <Section title={m.sections.color}>
        {COLOR_SEEDS.map((key) => (
          <Row key={key} label={m.colorSeeds[key]} changed={changed("color", key)} hint={m.colorSeedHint(key)}>
            <ColorField seed label={m.colorSeeds[key]} value={neutralHex(seeds.color[key])} onChange={(v) => set("color", { [key]: v })} />
          </Row>
        ))}
      </Section>
      <Section title={m.sections.density}>
        <Cards
          label={m.sections.density}
          value={seeds.density}
          onChange={(v) => set("density", v)}
          options={[
            { label: "Compact", value: "compact", glyph: <DensityGlyph compact /> },
            { label: "Regular", value: "regular", glyph: <DensityGlyph compact={false} /> },
          ]}
        />
      </Section>
      <Section title={m.sections.shape}>
        <Cards
          label={m.sections.shape}
          value={seeds.shape.radius}
          onChange={(v) => set("shape", { radius: v })}
          options={[
            { label: m.shapes.square, value: "square", glyph: <ShapeGlyph radius={1} /> },
            { label: m.shapes.medium, value: "medium", glyph: <ShapeGlyph radius={4} /> },
            { label: m.shapes.round, value: "round", glyph: <ShapeGlyph radius={9} /> },
          ]}
        />
      </Section>
      <Section title={m.sections.typography}>
        {(["sans", "mono"] as const).map(key => {
          const path = "font." + key;
          const token = state.tokens.semantic.find(t => t.path === path);
          const edit = edits[path];
          const active = edit === null ? undefined : edit ?? (token?.overridden ? token.light : undefined);
          const value = typeof active === "object" ? active.light : active ?? seeds.font[key];
          const label = key === "sans" ? m.sansFont : m.monoFont;
          const options = key === "sans" ? sansOptions(m) : monoOptions(m);
          return (
            <Row key={key} label={label} changed={changed("font", key) || edit !== undefined}>
              <Select label={label} value={value} options={fontLabel(options, value, m.customFont)} onChange={v => {
                if (v === value || !options.some(o => o.value === v)) return;
                // A saved token override otherwise masks the new base family.
                if (token?.overridden || edit !== undefined) setEdit(path, token?.overridden ? null : undefined);
                set("font", { [key]: v });
              }} />
            </Row>
          );
        })}
        {([
          { path: "font.display", label: m.displayFont, hint: m.displayFontHint, options: displayOptions(m) },
          { path: "tracking.display", label: m.displayTracking, hint: m.displayTrackingHint, options: trackingOptions(m) },
        ]).map(({ path, label, hint, options }) => {
          const token = state.tokens.semantic.find((t) => t.path === path);
          if (!token) return null;
          const edit = edits[path];
          const active = edit === null ? "inherit" : edit ?? token.light;
          const value = typeof active === "object" ? active.light : active;
          return (
            <Row key={path} label={label} hint={hint} changed={edit !== undefined}>
              <Select label={label} value={value} options={fontLabel(options, value, m.customFont)} onChange={(v) => {
                if (v !== value && options.some((o) => o.value === v)) setEdit(path, v === token.light ? undefined : v === "inherit" ? null : v);
              }} />
            </Row>
          );
        })}
        <Row label={m.typeScale} changed={changed("type", "ratio")} hint={m.typeScaleHint(...typeRange(seeds.type.base, seeds.type.ratio))}>
          <Select
            label={m.typeScale}
            value={String(seeds.type.ratio)}
            options={RATIOS.some((r) => r.value === String(seeds.type.ratio)) ? RATIOS : [...RATIOS, { label: String(seeds.type.ratio), value: String(seeds.type.ratio) }]}
            onChange={(v) => set("type", { ratio: Number(v) })}
          />
        </Row>
        <Row label={m.baseSize} changed={changed("type", "base")} hint={m.baseSizeHint}>
          <Chips label={m.baseSize} value={seeds.type.base} onChange={(v) => set("type", { base: v })} options={[{ label: "S", value: 14 }, { label: "M", value: 16 }, { label: "L", value: 17 }, { label: "XL", value: 18 }]} />
          <NumberInput unit="px" label={m.baseSize} value={seeds.type.base} onChange={(v) => set("type", { base: v })} min={10} />
        </Row>
      </Section>
      <Section title={m.sections.spacing}>
        <Row label={m.spaceUnit} changed={changed("space", "unit")} hint={m.spaceUnitHint}>
          <Chips label={m.spaceUnit} value={seeds.space.unit} onChange={(v) => set("space", { unit: v })} options={[{ label: "S", value: 3 }, { label: "M", value: 4 }, { label: "L", value: 5 }]} />
          <NumberInput unit="px" label={m.spaceUnit} value={seeds.space.unit} onChange={(v) => set("space", { unit: v })} min={1} />
        </Row>
      </Section>
    </>
  );
}

// --- Components (component tokens) -------------------------------------------------------------

export function ComponentReference({ token: t, tokens, edit, label, onEdit }: {
  token: ResolvedToken; tokens: ResolvedToken[]; edit: Value; label: string; onEdit: (value: Value) => void;
}) {
  const m = useT().components;
  const current = tokens.find(o => o.path === t.path) ?? t;
  const saved = modeFields(t, current, undefined).raw("light");
  const ref = modeFields(t, current, edit).raw("light");
  const targetPath = /^\{([^}]+)\}$/.exec(ref)?.[1] ?? "";
  const [min, max] = t.editor?.range ?? [0];
  if (t.editor?.kind === "value" && !targetPath && px(ref) !== undefined) {
    return <NumberInput label={label} unit="px" min={min} max={max} value={px(ref)!}
      onChange={(n) => onEdit(n + "px" === saved ? undefined : n + "px")} />;
  }
  const options = tokens.filter(o => t.editor?.targets?.includes(o.path))
    .map(o => ({ label: (o.slot ? m.followPadding : o.name) + " — " + o.light, value: "{" + o.path + "}" }));
  if (ref && !options.some(o => o.value === ref)) options.unshift({ label: targetPath ? m.legacy(ref) : ref, value: ref });
  return <Select label={label} value={ref} options={options} onChange={(v) => onEdit(v === saved ? undefined : v)} />;
}

function ComponentsTab({ state, tokens, edits, setEdit }: { state: DashboardState; tokens: ResolvedToken[]; edits: Edits; setEdit: (path: string, v: Value) => void }) {
  const m = useT().theme;
  const componentTokens = state.tokens.semantic.filter((t) => t.namespace === "component");
  const groups = new Map<string, ResolvedToken[]>();
  for (const t of componentTokens) {
    const item = [...state.catalog].sort((a, b) => b.name.length - a.name.length).find((c) => t.slot === c.name || t.slot?.startsWith(`${c.name}-`));
    const title = item?.title ?? t.slot ?? m.otherGroup;
    groups.set(title, [...(groups.get(title) ?? []), t]);
  }
  return (
    <>
      <p className="ed-note">{m.componentsNote}</p>
      {[...groups].map(([title, list]) => (
        <Section key={title} title={title}>
          {list.map((t) => {
            return (
              <Fragment key={t.path}>
                <Row label={t.description ?? t.name} changed={edits[t.path] !== undefined} hint={`${t.cssVar} · ${t.path}`}>
                  <ComponentReference token={t} tokens={tokens} edit={edits[t.path]} label={`${title} ${t.description ?? t.name}`} onEdit={(v) => setEdit(t.path, v)} />
                </Row>
                <TokenOrigin token={t} current={tokens.find(v => v.path === t.path) ?? t} edit={edits[t.path]} onEdit={v => setEdit(t.path, v)} />
              </Fragment>
            );
          })}
        </Section>
      ))}
    </>
  );
}

// --- Advanced (every semantic token) ------------------------------------------------------------

const ADVANCED = ["color", "spacing", "layout", "container", "radius", "text", "font-weight", "shadow", "font", "motion", "layer", "breakpoint"] as const;
/** Namespaces each category lists: its own name, except motion, which spans durations, easings and movement. */
const namespacesOf = (category: string) => (category === "motion" ? MOTION_NAMESPACES : [category]);
const colorGroupLabel = (m: ThemeMessages): Record<string, string> => ({
  ...m.colorGroups,
  "on-primary": m.colorGroups.primary,
  focus: m.colorGroups.primary,
});

const CUSTOM_EASING = "custom";

/**
 * An easing: the design system's own curves, well-known ones, or a cubic-bezier() typed in. Typed text
 * reaches the preview only once it is a valid curve; until then the field says what is wrong.
 */
function EasingField({ label, value, saved, presets, onEdit }: { label: string; value: string; saved: string; presets: { label: string; value: string }[]; onEdit: (v: Value) => void }) {
  const m = useT().theme;
  const errorId = useId();
  const own = presets.flatMap((p) => {
    const v = normalizeBezier(p.value);
    return v ? [{ label: p.label, value: v }] : [];
  });
  const common = COMMON_EASINGS.filter((e) => !own.some((o) => o.value === e.value));
  const known = [...own, ...common].find((o) => o.value === normalizeBezier(value));
  const [custom, setCustom] = useState(false);
  const [draft, setDraft] = useState(value);
  // A value changed from outside (discard all, a preset picked) replaces the draft; one typed here stays as typed.
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    if (normalizeBezier(value) !== normalizeBezier(draft)) {
      setDraft(value);
      setCustom(false);
    }
  }
  const showCustom = custom || !known;
  const valid = parseBezier(draft) !== undefined;
  const emit = (v: string) => onEdit(normalizeBezier(v) === normalizeBezier(saved) ? undefined : v.trim());
  return (
    <div className="easing-field">
      <Select
        label={label}
        value={showCustom ? CUSTOM_EASING : known.value}
        onChange={(v) => {
          if (v === CUSTOM_EASING) {
            setCustom(true);
            setDraft(value);
            return;
          }
          setCustom(false);
          setDraft(v);
          emit(v);
        }}
        groups={[
          { label: m.easingGroups.system, options: own },
          { label: m.easingGroups.common, options: common },
          { label: m.easingGroups.other, options: [{ label: m.customEasing, value: CUSTOM_EASING }] },
        ]}
        valueLabel={(v) => (v === CUSTOM_EASING ? m.customEasing : ([...own, ...common].find((o) => o.value === v)?.label ?? v))}
      />
      {showCustom && (
        <input
          className={`pill-input wide${valid ? "" : " invalid"}`}
          value={draft}
          spellCheck={false}
          aria-label={m.customEasingOf(label)}
          aria-invalid={!valid}
          aria-describedby={valid ? undefined : errorId}
          onChange={(e) => {
            setDraft(e.target.value);
            if (parseBezier(e.target.value)) emit(e.target.value);
          }}
        />
      )}
      {showCustom && !valid && (
        <span id={errorId} className="field-error">
          {m.invalidEasing}
        </span>
      )}
    </div>
  );
}

export function AdvancedRow({ error, token, current, edit, onEdit, usedBy, easings, title }: { error?: string; title?: string; token: ResolvedToken; current: ResolvedToken; edit: Value; onEdit: (v: Value) => void; usedBy: string; easings: { label: string; value: string }[] }) {
  const m = useT().theme;
  const id = useId();
  const errorId = error ? id : undefined;
  const feedback = error && <span className="field-error" id={id}>{error}</span>;
  // `token` is the source value (edits compare against it); `current` follows seed edits.
  const fields = modeFields(token, current, edit);
  const light = fields.display("light");
  const dark = fields.display("dark");
  const label = title ?? (token.name || token.namespace);
  const hint = `${token.cssVar}\n${token.description ?? ""}${token.reducedMotion !== undefined ? `\n${m.reducedMotionValue(token.reducedMotion)}` : ""}${usedBy ? `\n${m.usedBy(usedBy)}` : ""}`;
  if (token.editor?.reason) {
    return <Row label={label} hint={hint} feedback={<p className="token-users">{m.readOnly[token.editor.reason]}</p>}>
      <code>{current.light}</code>
    </Row>;
  }
  if (token.type === "shadow" || token.type === "fontFamily") {
    const presets = token.name === "sans" ? sansOptions(m) : token.name === "mono" ? monoOptions(m) : token.name === "display" ? displayOptions(m) : [];
    return <ThemeValue {...{ token, current, edit, label, hint, onEdit, error, presets }} />;
  }
  const ms = token.type === "duration" ? parseDuration(light) : undefined;
  if (ms !== undefined) {
    return (
      <Row label={label} changed={edit !== undefined} hint={hint} feedback={feedback}>
        <NumberInput errorId={errorId} unit="ms" label={label} value={ms} min={0} max={5000} step={10} onChange={(v) => onEdit(`${v}ms` === token.light ? undefined : `${v}ms`)} />
      </Row>
    );
  }
  if (token.type === "cubicBezier") {
    return (
      <Row label={label} changed={edit !== undefined} hint={hint} feedback={feedback}>
        <EasingField label={label} value={light} saved={token.light} presets={easings} onEdit={onEdit} />
      </Row>
    );
  }
  if (token.type === "number" && Number.isFinite(Number(light))) {
    return (
      <Row label={label} changed={edit !== undefined} hint={hint} feedback={feedback}>
        <NumberInput errorId={errorId}
          label={label}
          value={Number(light)}
          min={0}
          step={token.namespace === "layer" ? 1 : 0.01}
          onChange={(v) => {
            const text = String(Math.round(v * 1000) / 1000);
            onEdit(text === token.light ? undefined : text);
          }}
        />
      </Row>
    );
  }
  if (token.type === "color") {
    const setMode = (mode: "light" | "dark", v: string) => onEdit(fields.change(mode, v));
    return (
      <Row label={label} changed={edit !== undefined} hint={hint} feedback={feedback}>
        <ColorField errorId={errorId} label={m.lightOf(label)} value={light} onChange={(v) => setMode("light", v)} />
        <ColorField errorId={errorId} label={m.darkOf(label)} value={dark} onChange={(v) => setMode("dark", v)} />
      </Row>
    );
  }
  if (token.type === "fontWeight" && Number.isFinite(Number(light))) {
    return (
      <Row label={label} changed={edit !== undefined} hint={hint} feedback={feedback}>
        <NumberInput errorId={errorId} label={label} min={1} max={1000} step={100} value={Number(light)}
          onChange={(v) => onEdit(String(v) === token.light ? undefined : String(v))} />
      </Row>
    );
  }
  const [min, max] = token.editor?.range ?? [0];
  const n = px(light);
  return (
    <Row label={label} changed={edit !== undefined} hint={hint} feedback={feedback}>
      {n !== undefined ? (
        <NumberInput errorId={errorId} unit="px" min={min} max={max} label={label} value={n} onChange={(v) => onEdit(`${v}px` === token.light ? undefined : `${v}px`)} />
      ) : (
        <input aria-invalid={errorId ? true : undefined} aria-describedby={errorId} className="pill-input wide" value={light} spellCheck={false} aria-label={label} onChange={(e) => onEdit(e.target.value === token.light ? undefined : e.target.value)} />
      )}
    </Row>
  );
}

function AdvancedTab({ ns, setNs, state, tokens, edits, setEdit, onReplay, fieldError, patch }: {
  ns: string; setNs: (ns: typeof ADVANCED[number]) => void;
  state: DashboardState; tokens: ResolvedToken[]; edits: Edits; patch: SeedsPatch;
  setEdit: (path: string, v: Value) => void; onReplay: () => void;
  fieldError: (path: string) => string | undefined;
}) {
  // Undoing a font edit must reveal the active base draft, including a changed seed.
  function baseline(current: ResolvedToken) {
    const saved = state.tokens.semantic.find(t => t.path === current.path) ?? current;
    if (!saved.overridden && saved.namespace === "font" && (saved.name === "sans" || saved.name === "mono")) {
      const family = patch.font?.[saved.name];
      if (family) return { ...saved, light: family, dark: family };
    }
    return saved;
  }
  const m = useT().theme;
  const users = useMemo(() => tokenUsage(state.catalog, tokens), [state.catalog, tokens]);
  const groupLabels = colorGroupLabel(m);
  const nsLabel = (n: string) => (m.namespaces as Record<string, string | undefined>)[n];
  const motionLabel = (n: string) => (m.motionGroups as Record<string, string | undefined>)[n] ?? n;
  const list = tokens.filter((t) => namespacesOf(ns).includes(t.namespace));
  const groups = new Map<string, ResolvedToken[]>();
  for (const t of list) {
    const key = ns === "color" ? groupLabels[t.path.split(".")[1]] ?? t.path.split(".")[1] : ns === "motion" ? motionLabel(t.namespace) : (nsLabel(ns) ?? ns);
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  // The design system's own curves, as saved: offered to every easing token.
  const easings = state.tokens.semantic.filter((t) => t.namespace === "ease").map((t) => ({ label: t.path, value: t.light }));
  return (
    <>
      <div className="chips nav-chips" role="group" aria-label={m.tokenCategories}>
        {ADVANCED.map((a) => {
          const edited = Object.keys(edits).filter((p) => namespacesOf(a).includes(p.split(".")[0])).length;
          return (
            <button key={a} value={a} aria-pressed={a === ns} onClick={() => setNs(a)}>
              {m.namespaces[a]}
              {edited > 0 && <span className="badge-dot">{edited}</span>}
            </button>
          );
        })}
      </div>
      {ns === "color" && (
        <div className="mode-head">
          <span>{m.light}</span>
          <span>{m.dark}</span>
        </div>
      )}
      {ns === "motion" && (
        <div className="motion-note">
          <p className="ed-note">{m.motionNote}</p>
          <button className="link" onClick={onReplay}>
            <ReplayIcon size={14} />
            {m.replay}
          </button>
        </div>
      )}
      {[...groups].map(([title, items]) => (
        <Section key={title} title={title}>
          {items.map((t) => (
            <Fragment key={t.path}>
              <AdvancedRow
                token={baseline(t)}
                error={fieldError(t.path)}
                current={t}
                edit={edits[t.path]}
                onEdit={(v) => setEdit(t.path, v)}
                usedBy={users(t.path).all.map((c) => c.title).join(", ")}
                easings={easings}
              />
              {t.type !== "shadow" && t.type !== "fontFamily" &&
                <TokenOrigin token={baseline(t)} current={t} edit={edits[t.path]} onEdit={v => setEdit(t.path, v)} />}
            </Fragment>
          ))}
        </Section>
      ))}
    </>
  );
}

// --- Screen -----------------------------------------------------------------------------------

function themeLocation() {
  const [, tab, name] = location.hash.split("/");
  const active: Tab = tab === "advanced" || tab === "components" ? tab : "base";
  return { tab: active, ns: ADVANCED.find(key => key === name) ?? "color" };
}

export function ThemeScreen(props: TokenEditorProps) {
  const { state } = props;
  const m = useT().theme;
  const [active, setLocation] = useState(themeLocation);
  const { tab, ns } = active;
  const restoreFocus = useRef(false);
  useEffect(() => {
    const read = () => {
      if (location.hash.split("/")[0] !== "#theme") return;
      restoreFocus.current = !!document.activeElement?.closest("#theme-panel");
      setLocation(themeLocation());
    };
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const navigate = (tab: Tab, name = ns) => {
    const path = tab === "advanced" ? "/advanced/" + name : tab === "components" ? "/components" : "";
    if (name !== ns) history.pushState(history.state, "", "#theme" + path);
    else history.replaceState(history.state, "", "#theme" + path);
    setLocation({ tab, ns: name });
  };
  const editor = useTokenEditor(props);
  useLayoutEffect(() => {
    if (!restoreFocus.current) return;
    restoreFocus.current = false;
    // History traversal may replace the entire panel. Focus the new controls after React mounts them.
    const panel = editor.panel.current;
    const chip = panel?.querySelector<HTMLButtonElement>('.nav-chips button[aria-pressed="true"]');
    (chip ?? panel?.querySelector<HTMLButtonElement>('[role="tab"][aria-selected="true"]'))?.focus();
  }, [active, editor.panel]);
  const { edits, setEdit, patch, setPatch, tokens, previewCss, discard, changeCount } = editor;
  const [replay, setReplay] = useState(0);
  const [story, setStory] = useState(() => state.stories.find(s => s.file.includes("components/ui/") && s.name === "Default")?.id ?? state.stories[0]?.id ?? "");

  const seeds = useMemo(() => {
    const merged = structuredClone(state.seeds);
    for (const [k, v] of Object.entries(patch)) {
      const target = merged as unknown as Record<string, unknown>;
      target[k] = v && typeof v === "object" ? { ...(target[k] as object), ...v } : v;
    }
    return merged;
  }, [state.seeds, patch]);

  return (
    <div className="workspace">
      <aside ref={editor.panel} tabIndex={-1} className="editor">
        <header className="editor-head">
          <h2>{m.title}</h2>
          {changeCount > 0 && (
            <Hint content={m.resetAll} side="bottom">
              <button className="icon-button" onClick={discard} disabled={editor.busy} aria-label={m.resetAll}>
                <ResetIcon />
              </button>
            </Hint>
          )}
        </header>
        <nav className="editor-tabs" role="tablist" aria-label={m.title} onKeyDown={moveEditorTab}>
          {(
            [
              ["base", m.tabs.base],
              ["components", m.tabs.components],
              ["advanced", m.tabs.advanced],
            ] as const
          ).map(([id, label]) => (
            <button key={id} id={`theme-tab-${id}`} role="tab" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1}
              aria-controls="theme-panel" onClick={() => navigate(id)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="editor-body" id="theme-panel" role="tabpanel" aria-labelledby={`theme-tab-${tab}`} tabIndex={0} inert={editor.busy}>
          {tab === "base" && <LatestChecks state={state} />}
          {tab === "base" && <BaseTab state={state} seeds={seeds} patch={patch} setPatch={setPatch} edits={edits} setEdit={setEdit} />}
          {tab === "components" && <ComponentsTab state={state} tokens={tokens} edits={edits} setEdit={setEdit} />}
          {tab === "advanced" && <AdvancedTab patch={patch} ns={ns} setNs={name => navigate("advanced", name)} fieldError={editor.fieldError} state={state} tokens={tokens} edits={edits} setEdit={setEdit} onReplay={() => setReplay((n) => n + 1)} />}
        </div>

        <TokenFooter editor={editor} />
      </aside>

      <section className="canvas">
        <PreviewFrame previewUrl={state.previewUrl} stories={state.stories} story={story} onStoryChange={setStory} showPicker compareThemes css={previewCss} replay={replay} />
      </section>
    </div>
  );
}
