import { useEffect, useMemo, useState, type ReactNode } from "react";
import { api, ApiError, type DashboardState, type Edits, type PreviewResult, type ResolvedToken, type SeedsPatch } from "../api.ts";
import { componentsUsing } from "../catalog.ts";
import { Diff } from "../Diff.tsx";
import { DensityGlyph, ResetIcon, ShapeGlyph } from "../icons.tsx";
import { PreviewFrame } from "../PreviewFrame.tsx";

type Tab = "base" | "components" | "advanced";
type Value = Edits[string] | undefined;

const px = (v: string) => {
  const m = /^(-?\d*\.?\d+)px$/.exec(v.trim());
  return m ? Number(m[1]) : undefined;
};

// --- Controls ---------------------------------------------------------------------------------

function Row({ label, hint, children, changed }: { label: string; hint?: string; children: ReactNode; changed?: boolean }) {
  return (
    <div className={`prop-row${changed ? " changed" : ""}`} title={hint}>
      <span className="prop-label">{label}</span>
      <div className="prop-control">{children}</div>
    </div>
  );
}

function ColorField({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  const hex = /^#[0-9a-f]{6}$/i.test(value) ? value : "#000000";
  return (
    <span className="color-field">
      <label className="swatch-button" style={{ background: value }} title={`${label} 색 선택`}>
        <input type="color" value={hex} onChange={(e) => onChange(e.target.value)} aria-label={`${label} 색 선택`} />
      </label>
      <input className="pill-input mono" value={value} spellCheck={false} aria-label={`${label} 값`} onChange={(e) => onChange(e.target.value)} />
    </span>
  );
}

function PxField({ value, onChange, label, min = 0 }: { value: number; onChange: (v: number) => void; label: string; min?: number }) {
  return (
    <span className="px-field">
      <input
        type="number"
        className="pill-input"
        value={value}
        min={min}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      <span className="unit">px</span>
    </span>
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

function Select({ value, options, onChange, label }: { value: string; options: { label: string; value: string }[]; onChange: (v: string) => void; label: string }) {
  return (
    <select className="pill-select" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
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

const SANS_OPTIONS = [
  { label: "Pretendard", value: '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif' },
  { label: "Noto Sans KR", value: '"Noto Sans KR", "Apple SD Gothic Neo", system-ui, sans-serif' },
  { label: "시스템 기본", value: 'system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif' },
];
const MONO_OPTIONS = [
  { label: "JetBrains Mono", value: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace' },
  { label: "D2Coding", value: "D2Coding, ui-monospace, SFMono-Regular, Menlo, monospace" },
  { label: "시스템 기본", value: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" },
];
const RATIOS = [
  { label: "1.067 — Minor Second", value: "1.067" },
  { label: "1.125 — Major Second", value: "1.125" },
  { label: "1.2 — Minor Third", value: "1.2" },
  { label: "1.25 — Major Third", value: "1.25" },
  { label: "1.333 — Perfect Fourth", value: "1.333" },
];
const COLOR_SEEDS = [
  { key: "primary", label: "브랜드" },
  { key: "neutral", label: "중립" },
  { key: "danger", label: "위험" },
  { key: "warning", label: "경고" },
  { key: "success", label: "성공" },
  { key: "info", label: "안내" },
];

function fontLabel(options: { label: string; value: string }[], value: string) {
  return options.some((o) => o.value === value) ? options : [...options, { label: "직접 지정", value }];
}

function BaseTab({ state, seeds, patch, setPatch }: { state: DashboardState; seeds: DashboardState["seeds"]; patch: SeedsPatch; setPatch: (p: SeedsPatch) => void }) {
  const set = <K extends keyof SeedsPatch>(key: K, value: SeedsPatch[K]) => {
    const current = patch[key];
    setPatch({ ...patch, [key]: value && typeof value === "object" ? { ...(current as object), ...value } : value });
  };
  const neutralHex = (v: string | { hue: number; chroma: number }) =>
    typeof v === "string" ? v : state.tokens.primitives.find((p) => p.path === "palette.neutral.50")?.value ?? "#808080";
  const changed = (key: keyof SeedsPatch, sub?: string) => (sub ? (patch[key] as Record<string, unknown> | undefined)?.[sub] !== undefined : patch[key] !== undefined);

  return (
    <>
      <Section title="색상">
        {COLOR_SEEDS.map(({ key, label }) => (
          <Row key={key} label={label} changed={changed("color", key)} hint={`seeds.color.${key}: 이 색으로 11단계 팔레트를 다시 만든다`}>
            <ColorField label={label} value={neutralHex(seeds.color[key])} onChange={(v) => set("color", { [key]: v })} />
          </Row>
        ))}
      </Section>
      <Section title="밀도">
        <Cards
          label="밀도"
          value={seeds.density}
          onChange={(v) => set("density", v)}
          options={[
            { label: "Compact", value: "compact", glyph: <DensityGlyph compact /> },
            { label: "Regular", value: "regular", glyph: <DensityGlyph compact={false} /> },
          ]}
        />
      </Section>
      <Section title="모서리 형태">
        <Cards
          label="모서리 형태"
          value={seeds.shape.radius}
          onChange={(v) => set("shape", { radius: v })}
          options={[
            { label: "각짐", value: "square", glyph: <ShapeGlyph radius={1} /> },
            { label: "기본", value: "medium", glyph: <ShapeGlyph radius={4} /> },
            { label: "둥긂", value: "round", glyph: <ShapeGlyph radius={9} /> },
          ]}
        />
      </Section>
      <Section title="타이포그래피">
        <Row label="본문 서체" changed={changed("font", "sans")}>
          <Select label="본문 서체" value={seeds.font.sans} options={fontLabel(SANS_OPTIONS, seeds.font.sans)} onChange={(v) => set("font", { sans: v })} />
        </Row>
        <Row label="고정폭 서체" changed={changed("font", "mono")}>
          <Select label="고정폭 서체" value={seeds.font.mono} options={fontLabel(MONO_OPTIONS, seeds.font.mono)} onChange={(v) => set("font", { mono: v })} />
        </Row>
        <Row label="타입 스케일" changed={changed("type", "ratio")} hint="단계마다 곱하는 비율">
          <Select
            label="타입 스케일"
            value={String(seeds.type.ratio)}
            options={RATIOS.some((r) => r.value === String(seeds.type.ratio)) ? RATIOS : [...RATIOS, { label: String(seeds.type.ratio), value: String(seeds.type.ratio) }]}
            onChange={(v) => set("type", { ratio: Number(v) })}
          />
        </Row>
        <Row label="기준 글자 크기" changed={changed("type", "base")} hint="본문(body-md)의 크기. 다른 크기는 비율로 계산한다">
          <Chips label="기준 글자 크기" value={seeds.type.base} onChange={(v) => set("type", { base: v })} options={[{ label: "S", value: 14 }, { label: "M", value: 16 }, { label: "L", value: 17 }, { label: "XL", value: 18 }]} />
          <PxField label="기준 글자 크기" value={seeds.type.base} onChange={(v) => set("type", { base: v })} min={10} />
        </Row>
      </Section>
      <Section title="간격">
        <Row label="간격 단위" changed={changed("space", "unit")} hint="spacing 토큰은 이 값의 배수다. md = 단위 × 4">
          <Chips label="간격 단위" value={seeds.space.unit} onChange={(v) => set("space", { unit: v })} options={[{ label: "S", value: 3 }, { label: "M", value: 4 }, { label: "L", value: 5 }]} />
          <PxField label="간격 단위" value={seeds.space.unit} onChange={(v) => set("space", { unit: v })} min={1} />
        </Row>
      </Section>
    </>
  );
}

// --- Components (component tokens) -------------------------------------------------------------

function ComponentsTab({ state, tokens, edits, setEdit }: { state: DashboardState; tokens: ResolvedToken[]; edits: Edits; setEdit: (path: string, v: Value) => void }) {
  const componentTokens = tokens.filter((t) => t.namespace === "component");
  const groups = new Map<string, ResolvedToken[]>();
  for (const t of componentTokens) {
    const item = [...state.catalog].sort((a, b) => b.name.length - a.name.length).find((c) => t.slot === c.name || t.slot?.startsWith(`${c.name}-`));
    const title = item?.title ?? t.slot ?? "기타";
    groups.set(title, [...(groups.get(title) ?? []), t]);
  }
  return (
    <>
      <p className="ed-note">컴포넌트 하나만 바꾼다. 고른 값은 Semantic 토큰을 가리키므로 다크 모드와 밀도도 그대로 따른다.</p>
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

const ADVANCED = [
  { ns: "color", label: "색상" },
  { ns: "spacing", label: "간격" },
  { ns: "radius", label: "래디어스" },
  { ns: "text", label: "글자 크기" },
  { ns: "font-weight", label: "굵기" },
  { ns: "shadow", label: "그림자" },
  { ns: "font", label: "서체" },
];
const COLOR_GROUP_LABEL: Record<string, string> = {
  surface: "배경",
  fg: "텍스트",
  line: "보더",
  primary: "주요 색",
  "on-primary": "주요 색",
  focus: "주요 색",
  danger: "위험",
  warning: "경고",
  success: "성공",
  info: "안내",
  graphic: "그래픽",
};

function AdvancedRow({ token, current, edit, onEdit, usedBy }: { token: ResolvedToken; current: ResolvedToken; edit: Value; onEdit: (v: Value) => void; usedBy: string }) {
  // `token` is the source value (edits compare against it); `current` follows seed edits.
  const light = edit && typeof edit === "object" ? edit.light : typeof edit === "string" ? edit : current.light;
  const dark = edit && typeof edit === "object" ? edit.dark : typeof edit === "string" ? edit : current.dark;
  const label = token.name || token.namespace;
  if (token.type === "color") {
    const setMode = (mode: "light" | "dark", v: string) => {
      const next = { light, dark, [mode]: v };
      onEdit(next.light === token.light && next.dark === token.dark ? undefined : next);
    };
    return (
      <Row label={label} changed={edit !== undefined} hint={`${token.cssVar}\n${token.description ?? ""}${usedBy ? `\n사용: ${usedBy}` : ""}`}>
        <ColorField label={`${label} 라이트`} value={light} onChange={(v) => setMode("light", v)} />
        <ColorField label={`${label} 다크`} value={dark} onChange={(v) => setMode("dark", v)} />
      </Row>
    );
  }
  const n = px(light);
  return (
    <Row label={label} changed={edit !== undefined} hint={`${token.cssVar}\n${token.description ?? ""}${usedBy ? `\n사용: ${usedBy}` : ""}`}>
      {n !== undefined ? (
        <PxField label={label} value={n} onChange={(v) => onEdit(`${v}px` === token.light ? undefined : `${v}px`)} />
      ) : (
        <input className="pill-input wide" value={light} spellCheck={false} aria-label={label} onChange={(e) => onEdit(e.target.value === token.light ? undefined : e.target.value)} />
      )}
    </Row>
  );
}

function AdvancedTab({ state, tokens, edits, setEdit }: { state: DashboardState; tokens: ResolvedToken[]; edits: Edits; setEdit: (path: string, v: Value) => void }) {
  const [ns, setNs] = useState("color");
  const list = tokens.filter((t) => t.namespace === ns);
  const groups = new Map<string, ResolvedToken[]>();
  for (const t of list) {
    const key = ns === "color" ? COLOR_GROUP_LABEL[t.path.split(".")[1]] ?? t.path.split(".")[1] : (ADVANCED.find((a) => a.ns === ns)?.label ?? ns);
    groups.set(key, [...(groups.get(key) ?? []), t]);
  }
  return (
    <>
      <div className="chips nav-chips" role="tablist" aria-label="토큰 분류">
        {ADVANCED.map((a) => {
          const edited = Object.keys(edits).filter((p) => p.startsWith(`${a.ns}.`)).length;
          return (
            <button key={a.ns} aria-pressed={a.ns === ns} onClick={() => setNs(a.ns)}>
              {a.label}
              {edited > 0 && <span className="badge-dot">{edited}</span>}
            </button>
          );
        })}
      </div>
      {ns === "color" && (
        <div className="mode-head">
          <span>라이트</span>
          <span>다크</span>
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
            />
          ))}
        </Section>
      ))}
    </>
  );
}

// --- Screen -----------------------------------------------------------------------------------

export function ThemeScreen({ state, onApplied }: { state: DashboardState; onApplied: (message?: string) => void }) {
  const [tab, setTab] = useState<Tab>("base");
  const [edits, setEdits] = useState<Edits>({});
  const [patch, setPatch] = useState<SeedsPatch>({});
  const [preview, setPreview] = useState<PreviewResult | undefined>();
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [showChanges, setShowChanges] = useState(false);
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

  useEffect(() => {
    if (changeCount === 0) {
      setPreview(undefined);
      return;
    }
    const timer = setTimeout(() => api.previewTokens(edits, patch).then(setPreview, (e: Error) => setError(e.message)), 120);
    return () => clearTimeout(timer);
  }, [edits, patch, changeCount]);

  // Values shown in the panel follow the edits (a seed change regenerates every token).
  const tokens = preview?.tokens ?? state.tokens.semantic;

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

  const apply = async () => {
    setBusy(true);
    setError(undefined);
    try {
      const result = await api.applyTokens(edits, patch, state.overridesHash);
      reset();
      onApplied(`Apply 완료: ${result.files.join(", ")}`);
    } catch (e) {
      const data = e instanceof ApiError ? e.data : {};
      setError((e as Error).message);
      if (data.conflict) onApplied();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="workspace">
      <aside className="editor">
        <header className="editor-head">
          <h2>테마</h2>
          {changeCount > 0 && (
            <button className="icon-button" onClick={reset} title="모든 변경 되돌리기" aria-label="모든 변경 되돌리기">
              <ResetIcon />
            </button>
          )}
        </header>
        <nav className="editor-tabs" role="tablist">
          {(
            [
              ["base", "기본 스타일"],
              ["components", "컴포넌트"],
              ["advanced", "고급"],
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
          {tab === "advanced" && <AdvancedTab state={state} tokens={tokens} edits={edits} setEdit={setEdit} />}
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
                    <code>{path}</code> → <strong>{v === null ? "삭제" : typeof v === "string" ? v : `${v.light} / ${v.dark}`}</strong>
                  </div>
                ))}
                {preview?.diffs.map((d) => <Diff key={d.file} file={d.file} lines={d.lines} />)}
              </div>
            )}
            {preview && preview.contrast.length > 0 && (
              <div className="notice error">
                대비 기준 미달 {preview.contrast.length}건: {preview.contrast.slice(0, 3).map((c) => `${c.foreground} (${c.mode}) ${c.ratio}:1`).join(", ")}
                {preview.contrast.length > 3 ? " 외" : ""}
              </div>
            )}
            {error && <div className="notice error">{error}</div>}
            <div className="foot-bar">
              <button className="link" onClick={() => setShowChanges((v) => !v)}>
                변경 {changeCount}개 {showChanges ? "접기" : "보기"}
              </button>
              <button className="primary" onClick={apply} disabled={busy || !preview || preview.contrast.length > 0}>
                Apply
              </button>
            </div>
          </footer>
        )}
      </aside>

      <section className="canvas">
        <PreviewFrame previewUrl={state.previewUrl} stories={state.stories} story={story} onStoryChange={setStory} showPicker css={preview?.css} height="calc(100vh - 92px)" />
      </section>
    </div>
  );
}
