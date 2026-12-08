import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { api, ApiError, type DashboardState, type Edits, type PreviewResult, type ResolvedToken, type SeedsPatch } from "../api.ts";
import { componentsUsing } from "../catalog.ts";
import { Diff } from "../Diff.tsx";
import { DensityGlyph, ReplayIcon, ResetIcon, ShapeGlyph } from "../icons.tsx";
import { colorEditsCss } from "../instantCss.ts";
import { latestRequest } from "../latest.ts";
import { COMMON_EASINGS, MOTION_NAMESPACES, normalizeBezier, parseBezier, parseDuration } from "../motion.ts";
import { PreviewFrame } from "../PreviewFrame.tsx";
import { ColorField, Hint, NumberInput, Select } from "../controls.tsx";
import { useT, type Messages } from "../i18n.tsx";
import { useAction } from "../useAction.ts";

type Tab = "base" | "components" | "advanced";
type Value = Edits[string] | undefined;

const px = (v: string) => {
  const m = /^(-?\d*\.?\d+)px$/.exec(v.trim());
  return m ? Number(m[1]) : undefined;
};

// --- Controls ---------------------------------------------------------------------------------

function Row({ label, hint, children, changed }: { label: string; hint?: string; children: ReactNode; changed?: boolean }) {
  return (
    <div className={`prop-row${changed ? " changed" : ""}`}>
      <Hint content={hint && <span className="tooltip-text">{hint}</span>} side="right">
        <span className="prop-label" tabIndex={hint ? 0 : undefined}>
          {label}
        </span>
      </Hint>
      <div className="prop-control">{children}</div>
    </div>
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
const COLOR_SEEDS = ["primary", "neutral", "danger", "warning", "success", "info"] as const;

function fontLabel(options: { label: string; value: string }[], value: string, custom: string) {
  return options.some((o) => o.value === value) ? options : [...options, { label: custom, value }];
}

/** Seed values compare by value; hex colours ignore case. */
function sameSeed(a: unknown, b: unknown): boolean {
  if (typeof a === "string" && typeof b === "string") return a.toLowerCase() === b.toLowerCase();
  return JSON.stringify(a) === JSON.stringify(b);
}

function BaseTab({ state, seeds, patch, setPatch }: { state: DashboardState; seeds: DashboardState["seeds"]; patch: SeedsPatch; setPatch: (p: SeedsPatch) => void }) {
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
            <ColorField label={m.colorSeeds[key]} value={neutralHex(seeds.color[key])} onChange={(v) => set("color", { [key]: v })} />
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
        <Row label={m.sansFont} changed={changed("font", "sans")}>
          <Select label={m.sansFont} value={seeds.font.sans} options={fontLabel(sansOptions(m), seeds.font.sans, m.customFont)} onChange={(v) => set("font", { sans: v })} />
        </Row>
        <Row label={m.monoFont} changed={changed("font", "mono")}>
          <Select label={m.monoFont} value={seeds.font.mono} options={fontLabel(monoOptions(m), seeds.font.mono, m.customFont)} onChange={(v) => set("font", { mono: v })} />
        </Row>
        <Row label={m.typeScale} changed={changed("type", "ratio")} hint={m.typeScaleHint}>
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

function ComponentsTab({ state, tokens, edits, setEdit }: { state: DashboardState; tokens: ResolvedToken[]; edits: Edits; setEdit: (path: string, v: Value) => void }) {
  const m = useT().theme;
  const componentTokens = tokens.filter((t) => t.namespace === "component");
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
            const ref = typeof (edits[t.path] ?? t.ref) === "string" ? String(edits[t.path] ?? t.ref) : "";
            const targetPath = /^\{([^}]+)\}$/.exec(ref)?.[1] ?? "";
            const ns = targetPath.split(".")[0] || "spacing";
            const options = tokens
              .filter((o) => o.namespace === ns && !o.name.startsWith("control"))
              .map((o) => ({ label: `${o.name} — ${o.light}`, value: `{${o.path}}` }));
            return (
              <Row key={t.path} label={t.description ?? t.name} changed={edits[t.path] !== undefined} hint={`${t.cssVar} · ${t.path}`}>
                <Select label={`${title} ${t.description ?? t.name}`} value={ref} options={options} onChange={(v) => setEdit(t.path, v === t.ref ? undefined : v)} />
              </Row>
            );
          })}
        </Section>
      ))}
    </>
  );
}

// --- Advanced (every semantic token) ------------------------------------------------------------

const ADVANCED = ["color", "spacing", "layout", "container", "radius", "text", "font-weight", "shadow", "font", "motion"] as const;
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

function AdvancedRow({ token, current, edit, onEdit, usedBy, easings }: { token: ResolvedToken; current: ResolvedToken; edit: Value; onEdit: (v: Value) => void; usedBy: string; easings: { label: string; value: string }[] }) {
  const m = useT().theme;
  // `token` is the source value (edits compare against it); `current` follows seed edits.
  const light = edit && typeof edit === "object" ? edit.light : typeof edit === "string" ? edit : current.light;
  const dark = edit && typeof edit === "object" ? edit.dark : typeof edit === "string" ? edit : current.dark;
  const label = token.name || token.namespace;
  const hint = `${token.cssVar}\n${token.description ?? ""}${token.reducedMotion !== undefined ? `\n${m.reducedMotionValue(token.reducedMotion)}` : ""}${usedBy ? `\n${m.usedBy(usedBy)}` : ""}`;
  const ms = token.type === "duration" ? parseDuration(light) : undefined;
  if (ms !== undefined) {
    return (
      <Row label={label} changed={edit !== undefined} hint={hint}>
        <NumberInput unit="ms" label={label} value={ms} min={0} max={5000} step={10} onChange={(v) => onEdit(`${v}ms` === token.light ? undefined : `${v}ms`)} />
      </Row>
    );
  }
  if (token.type === "cubicBezier") {
    return (
      <Row label={label} changed={edit !== undefined} hint={hint}>
        <EasingField label={label} value={light} saved={token.light} presets={easings} onEdit={onEdit} />
      </Row>
    );
  }
  if (token.type === "number" && Number.isFinite(Number(light))) {
    return (
      <Row label={label} changed={edit !== undefined} hint={hint}>
        <NumberInput
          label={label}
          value={Number(light)}
          min={0}
          step={0.01}
          onChange={(v) => {
            const text = String(Math.round(v * 1000) / 1000);
            onEdit(text === token.light ? undefined : text);
          }}
        />
      </Row>
    );
  }
  if (token.type === "color") {
    const setMode = (mode: "light" | "dark", v: string) => {
      const next = { light, dark, [mode]: v };
      onEdit(next.light === token.light && next.dark === token.dark ? undefined : next);
    };
    return (
      <Row label={label} changed={edit !== undefined} hint={hint}>
        <ColorField label={m.lightOf(label)} value={light} onChange={(v) => setMode("light", v)} />
        <ColorField label={m.darkOf(label)} value={dark} onChange={(v) => setMode("dark", v)} />
      </Row>
    );
  }
  const n = px(light);
  return (
    <Row label={label} changed={edit !== undefined} hint={hint}>
      {n !== undefined ? (
        <NumberInput unit="px" label={label} value={n} onChange={(v) => onEdit(`${v}px` === token.light ? undefined : `${v}px`)} />
      ) : (
        <input className="pill-input wide" value={light} spellCheck={false} aria-label={label} onChange={(e) => onEdit(e.target.value === token.light ? undefined : e.target.value)} />
      )}
    </Row>
  );
}

function AdvancedTab({ state, tokens, edits, setEdit, onReplay }: { state: DashboardState; tokens: ResolvedToken[]; edits: Edits; setEdit: (path: string, v: Value) => void; onReplay: () => void }) {
  const m = useT().theme;
  const groupLabels = colorGroupLabel(m);
  const nsLabel = (n: string) => (m.namespaces as Record<string, string | undefined>)[n];
  const motionLabel = (n: string) => (m.motionGroups as Record<string, string | undefined>)[n] ?? n;
  const [ns, setNs] = useState("color");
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
      <div className="chips nav-chips" role="tablist" aria-label={m.tokenCategories}>
        {ADVANCED.map((a) => {
          const edited = Object.keys(edits).filter((p) => namespacesOf(a).includes(p.split(".")[0])).length;
          return (
            <button key={a} aria-pressed={a === ns} onClick={() => setNs(a)}>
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
            <AdvancedRow
              key={t.path}
              token={state.tokens.semantic.find((s) => s.path === t.path) ?? t}
              current={t}
              edit={edits[t.path]}
              onEdit={(v) => setEdit(t.path, v)}
              usedBy={componentsUsing(state.catalog, t.path).map((c) => c.title).join(", ")}
              easings={easings}
            />
          ))}
        </Section>
      ))}
    </>
  );
}

// --- Screen -----------------------------------------------------------------------------------

export function ThemeScreen({ state, onApplied, onConflict }: { state: DashboardState; onApplied: (message?: string) => void; onConflict: () => void }) {
  const m = useT().theme;
  const [tab, setTab] = useState<Tab>("base");
  const [edits, setEdits] = useState<Edits>({});
  const [patch, setPatch] = useState<SeedsPatch>({});
  const [preview, setPreview] = useState<PreviewResult | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [run, busy] = useAction(setError);
  const [showChanges, setShowChanges] = useState(false);
  const [replay, setReplay] = useState(0);
  const [story, setStory] = useState(() => state.stories.find((s) => s.title.startsWith("Pages/"))?.id ?? state.stories[0]?.id ?? "");

  const seeds = useMemo(() => {
    const merged = structuredClone(state.seeds);
    for (const [k, v] of Object.entries(patch)) {
      const target = merged as unknown as Record<string, unknown>;
      target[k] = v && typeof v === "object" ? { ...(target[k] as object), ...v } : v;
    }
    return merged;
  }, [state.seeds, patch]);

  const seedChanges = Object.entries(patch).flatMap(([k, v]) => (v && typeof v === "object" ? Object.keys(v).map((sub) => `${k}.${sub}`) : [k]));
  const changeCount = Object.keys(edits).length + seedChanges.length;

  // A colour drag changes the edits on every pointer move. The server sees the newest edits at most once
  // per frame with one request out at a time, and always the final value; a reset aborts what is out.
  const [previewer] = useState(() =>
    latestRequest<{ edits: Edits; patch: SeedsPatch }, PreviewResult>({
      run: (v, signal) => api.previewTokens(v.edits, v.patch, signal),
      onResult: (r) => {
        setPreview(r);
        setError(undefined);
      },
      onError: (e) => setError(e.message),
    }),
  );
  useEffect(() => () => previewer.cancel(), [previewer]);
  useEffect(() => {
    if (changeCount === 0) {
      previewer.cancel();
      setPreview(undefined);
      return;
    }
    previewer.push({ edits, patch });
  }, [edits, patch, changeCount, previewer]);

  // Values shown in the panel follow the edits (a seed change regenerates every token).
  const tokens = preview?.tokens ?? state.tokens.semantic;
  // Edited colours reach the preview at once, ahead of the server's stylesheet; seed changes, which
  // regenerate whole palettes, wait for the server.
  const instantCss = useMemo(() => colorEditsCss(edits, state.tokens.semantic), [edits, state.tokens.semantic]);
  const previewCss = preview || instantCss ? [preview?.css, instantCss].filter(Boolean).join("\n") : undefined;

  const setEdit = (path: string, v: Value) =>
    setEdits((prev) => {
      const next = { ...prev };
      if (v === undefined) delete next[path];
      else next[path] = v;
      return next;
    });

  const reset = () => {
    setEdits({});
    setPatch({});
    setError(undefined);
  };

  const apply = () =>
    run(async () => {
      setError(undefined);
      try {
        const result = await api.applyTokens(edits, patch, state.overridesHash);
        reset();
        onApplied(m.applied(result.files.join(", ")));
      } catch (e) {
        // Remounting here (onApplied) would throw away the edits and this very message.
        if (e instanceof ApiError && e.data.conflict) onConflict();
        throw e;
      }
    });

  return (
    <div className="workspace">
      <aside className="editor">
        <header className="editor-head">
          <h2>{m.title}</h2>
          {changeCount > 0 && (
            <Hint content={m.resetAll} side="bottom">
              <button className="icon-button" onClick={reset} aria-label={m.resetAll}>
                <ResetIcon />
              </button>
            </Hint>
          )}
        </header>
        <nav className="editor-tabs" role="tablist">
          {(
            [
              ["base", m.tabs.base],
              ["components", m.tabs.components],
              ["advanced", m.tabs.advanced],
            ] as const
          ).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
        <div className="editor-body">
          {tab === "base" && <BaseTab state={state} seeds={seeds} patch={patch} setPatch={setPatch} />}
          {tab === "components" && <ComponentsTab state={state} tokens={tokens} edits={edits} setEdit={setEdit} />}
          {tab === "advanced" && <AdvancedTab state={state} tokens={tokens} edits={edits} setEdit={setEdit} onReplay={() => setReplay((n) => n + 1)} />}
        </div>

        {changeCount > 0 && (
          <footer className="editor-foot">
            {showChanges && (
              <div className="changes">
                {seedChanges.map((c) => (
                  <div key={c} className="change">
                    <code>seeds.{c}</code>
                  </div>
                ))}
                {Object.entries(edits).map(([path, v]) => (
                  <div key={path} className="change">
                    <code>{path}</code> → <strong>{v === null ? m.removed : typeof v === "string" ? v : `${v.light} / ${v.dark}`}</strong>
                  </div>
                ))}
                {preview?.diffs.map((d) => <Diff key={d.file} file={d.file} lines={d.lines} />)}
              </div>
            )}
            {preview && preview.contrast.length > 0 && (
              <div className="notice error">
                {m.contrastFailures(
                  preview.contrast.length,
                  preview.contrast.slice(0, 3).map((c) => `${c.foreground} (${c.mode}) ${c.ratio}:1`).join(", "),
                  preview.contrast.length > 3,
                )}
              </div>
            )}
            {error && <div className="notice error">{error}</div>}
            <div className="foot-bar">
              <button className="link" onClick={() => setShowChanges((v) => !v)}>
                {m.toggleChanges(changeCount, showChanges)}
              </button>
              <button className="primary" onClick={apply} disabled={busy || !preview || preview.contrast.length > 0}>
                Apply
              </button>
            </div>
          </footer>
        )}
      </aside>

      <section className="canvas">
        <PreviewFrame previewUrl={state.previewUrl} stories={state.stories} story={story} onStoryChange={setStory} showPicker css={previewCss} replay={replay} />
      </section>
    </div>
  );
}
