import { useEffect, useMemo, useState } from "react";
import { api, ApiError, type DashboardState, type Edits, type PreviewResult, type ResolvedToken } from "../api.ts";
import { componentsUsing } from "../catalog.ts";
import { Diff } from "../Diff.tsx";
import { PreviewFrame } from "../PreviewFrame.tsx";

const NAMESPACE_LABEL: Record<string, string> = {
  color: "색상",
  spacing: "간격",
  radius: "래디어스",
  text: "글자 크기",
  shadow: "그림자",
  font: "서체",
  "font-weight": "굵기",
  breakpoint: "브레이크포인트",
  container: "컨테이너",
  default: "기본값",
};

type Value = Edits[string] | undefined;

const px = (v: string) => {
  const m = /^(-?\d*\.?\d+)px$/.exec(v.trim());
  return m ? Number(m[1]) : undefined;
};

/** A picture of the value: a swatch, a bar, a corner, a type sample. */
function Sample({ token, light, dark }: { token: ResolvedToken; light: string; dark: string }) {
  switch (token.namespace) {
    case "color":
      return (
        <span className="sample swatch" title={`light ${light} · dark ${dark}`}>
          <span style={{ background: light }} />
          <span style={{ background: dark }} />
        </span>
      );
    case "spacing":
      return (
        <span className="sample bar-box">
          <span className="bar" style={{ width: Math.min(px(light) ?? 0, 64) }} />
        </span>
      );
    case "radius":
      return <span className="sample corner" style={{ borderTopLeftRadius: Math.min(px(light) ?? 0, 24) }} />;
    case "text":
      return (
        <span className="sample type" style={{ fontSize: Math.min(px(light) ?? 14, 28) }}>
          가
        </span>
      );
    case "shadow":
      return <span className="sample shadow-box" style={{ boxShadow: light }} />;
    case "font":
      return (
        <span className="sample type" style={{ fontFamily: light }}>
          가Aa
        </span>
      );
    case "font-weight":
      return (
        <span className="sample type" style={{ fontWeight: Number(light) }}>
          가
        </span>
      );
    default:
      return <span className="sample" />;
  }
}

function TextValue({ value, onChange, label }: { value: string; onChange: (v: string) => void; label?: string }) {
  const n = px(value);
  const step = (d: number) => n !== undefined && onChange(`${Math.max(0, n + d)}px`);
  return (
    <span className="value-input">
      {label && <span className="mode-label">{label}</span>}
      {n !== undefined && (
        <button className="step" aria-label="1px 줄이기" onClick={() => step(-1)}>
          −
        </button>
      )}
      <input
        type="text"
        value={value}
        spellCheck={false}
        aria-label={label ? `${label} 값` : "값"}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            step((e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 4 : 1));
          }
        }}
      />
      {n !== undefined && (
        <button className="step" aria-label="1px 늘리기" onClick={() => step(1)}>
          +
        </button>
      )}
    </span>
  );
}

function ColorValue({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <span className="value-input">
      <span className="mode-label">{label}</span>
      <input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#000000"} onChange={(e) => onChange(e.target.value)} aria-label={`${label} 색 선택`} />
      <input type="text" className="short" value={value} spellCheck={false} aria-label={`${label} 값`} onChange={(e) => onChange(e.target.value)} />
    </span>
  );
}

function TokenRow({ token, edit, onEdit, usedBy, files }: { token: ResolvedToken; edit: Value; onEdit: (v: Value) => void; usedBy: string[]; files: number }) {
  const light = edit && typeof edit === "object" ? edit.light : typeof edit === "string" ? edit : token.light;
  const dark = edit && typeof edit === "object" ? edit.dark : typeof edit === "string" ? edit : token.dark;
  const isColor = token.type === "color";
  const setMode = (mode: "light" | "dark", v: string) => {
    const next = { light, dark, [mode]: v };
    onEdit(next.light === token.light && next.dark === token.dark ? undefined : next.light === next.dark && token.light === token.dark ? next.light : next);
  };
  const setBoth = (v: string) => onEdit(v === token.light ? undefined : v);
  const where = [usedBy.length ? usedBy.slice(0, 3).join(", ") + (usedBy.length > 3 ? ` 외 ${usedBy.length - 3}` : "") : "", files ? `파일 ${files}개` : ""].filter(Boolean).join(" · ");

  return (
    <div className={`token-row${edit !== undefined ? " edited" : ""}`} title={`${token.path}\n원본: ${typeof token.ref === "string" ? token.ref : JSON.stringify(token.ref)}`}>
      <Sample token={token} light={light} dark={dark} />
      <div className="token-name">
        <code>{token.name || token.namespace}</code>
        <span className="token-sub">
          {token.description ?? ""}
          {where && <span className="used">{where}</span>}
          {!where && token.namespace !== "default" && <span className="unused">사용처 없음</span>}
        </span>
      </div>
      <div className="token-value">
        {isColor ? (
          <>
            <ColorValue label="L" value={light} onChange={(v) => setMode("light", v)} />
            <ColorValue label="D" value={dark} onChange={(v) => setMode("dark", v)} />
          </>
        ) : (
          <TextValue value={light} onChange={setBoth} />
        )}
      </div>
      <div className="token-flags">
        {edit !== undefined ? (
          <button className="link" onClick={() => onEdit(undefined)} title="되돌리기">
            ↺
          </button>
        ) : token.overridden ? (
          <span className="dot" title="개별 편집된 값" />
        ) : null}
      </div>
    </div>
  );
}

export function TokensScreen({ state, onApplied }: { state: DashboardState; onApplied: (message?: string) => void }) {
  const [edits, setEdits] = useState<Edits>({});
  const [filter, setFilter] = useState("");
  const [namespace, setNamespace] = useState("spacing");
  const [preview, setPreview] = useState<PreviewResult | undefined>();
  const [message, setMessage] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [story, setStory] = useState(() => state.stories.find((s) => s.title.startsWith("Pages/"))?.id ?? state.stories[0]?.id ?? "");

  const namespaces = useMemo(() => [...new Set(state.tokens.semantic.map((t) => t.namespace))], [state]);
  const editCount = Object.keys(edits).length;
  const tokensByPath = useMemo(() => new Map(state.tokens.semantic.map((t) => [t.path, t])), [state]);

  useEffect(() => {
    if (editCount === 0) {
      setPreview(undefined);
      return;
    }
    const timer = setTimeout(() => {
      api.previewTokens(edits).then(setPreview, (e: Error) => setMessage(e.message));
    }, 120);
    return () => clearTimeout(timer);
  }, [edits, editCount]);

  const q = filter.trim();
  const visible = state.tokens.semantic.filter((t) => (q ? t.path.includes(q) || t.cssVar.includes(q) || (t.description ?? "").includes(q) : t.namespace === namespace));

  const setEdit = (path: string, v: Value) =>
    setEdits((prev) => {
      const next = { ...prev };
      if (v === undefined) delete next[path];
      else next[path] = v;
      return next;
    });

  const apply = async () => {
    setBusy(true);
    setMessage(undefined);
    try {
      const result = await api.applyTokens(edits, state.overridesHash);
      setEdits({});
      onApplied(`Apply 완료: ${result.files.join(", ")}`);
    } catch (e) {
      const data = e instanceof ApiError ? e.data : {};
      setMessage((e as Error).message + (data.conflict ? " (다시 불러온 뒤 검토한다)" : ""));
      if (data.conflict) onApplied();
    } finally {
      setBusy(false);
    }
  };

  const describe = (v: Edits[string]) => (v === null ? "삭제" : typeof v === "string" ? v : `${v.light} / ${v.dark}`);

  return (
    <div className="tokens-layout">
      <section className="panel token-panel">
        <header className="panel-head">
          <h2>토큰 편집</h2>
          <input className="search" type="search" placeholder="이름·설명으로 찾기" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </header>
        {!q && (
          <nav className="tabs" aria-label="토큰 분류">
            {namespaces.map((ns) => {
              const count = state.tokens.semantic.filter((t) => t.namespace === ns).length;
              const edited = Object.keys(edits).filter((p) => tokensByPath.get(p)?.namespace === ns).length;
              return (
                <button key={ns} aria-pressed={ns === namespace} onClick={() => setNamespace(ns)}>
                  {NAMESPACE_LABEL[ns] ?? ns} <span className="count">{edited ? `●${edited}` : count}</span>
                </button>
              );
            })}
          </nav>
        )}
        <div className="token-list">
          {visible.length === 0 && <p className="muted">찾는 토큰이 없다.</p>}
          {visible.map((t) => (
            <TokenRow key={t.path} token={t} edit={edits[t.path]} onEdit={(v) => setEdit(t.path, v)} usedBy={componentsUsing(state.catalog, t.path).map((c) => c.title)} files={state.usage[t.path] ?? 0} />
          ))}
        </div>
      </section>

      <section className="panel preview-panel">
        <PreviewFrame previewUrl={state.previewUrl} stories={state.stories} story={story} onStoryChange={setStory} showPicker vars={preview?.vars} height="calc(100vh - 330px)" />

        <div className="review">
          {editCount === 0 ? (
            <p className="muted">왼쪽에서 값을 바꾸면 이 미리보기에만 적용된다. 원본 파일은 Apply할 때 바뀐다.</p>
          ) : (
            <>
              <div className="review-head">
                <h3>변경 {editCount}개</h3>
                <div className="actions">
                  <button className="secondary" onClick={() => setEdits({})} disabled={busy}>
                    모두 되돌리기
                  </button>
                  <button className="primary" onClick={apply} disabled={busy || !preview || preview.contrast.length > 0}>
                    Apply
                  </button>
                </div>
              </div>
              <ul className="change-list">
                {Object.entries(edits).map(([path, v]) => {
                  const t = tokensByPath.get(path);
                  return (
                    <li key={path}>
                      <code>{path}</code> <span className="muted">{t ? (t.light === t.dark ? t.light : `${t.light} / ${t.dark}`) : ""}</span> → <strong>{describe(v)}</strong>
                      <button className="link" onClick={() => setEdit(path, undefined)}>
                        되돌리기
                      </button>
                    </li>
                  );
                })}
              </ul>
              {preview && preview.contrast.length > 0 && (
                <div className="notice error">
                  <strong>대비 기준 미달 {preview.contrast.length}건. 고치기 전에는 Apply할 수 없다</strong>
                  <ul>
                    {preview.contrast.map((c) => (
                      <li key={`${c.foreground}-${c.background}-${c.mode}`}>
                        {c.foreground} / {c.background} ({c.mode}): {c.ratio}:1, 기준 {c.required}:1
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {preview && (
                <details className="diff-details">
                  <summary>파일 변경 보기 ({preview.diff.file})</summary>
                  <Diff file={preview.diff.file} lines={preview.diff.lines} />
                  <p className="muted small-text">Apply하면 다시 생성: {preview.generated.join(", ")}</p>
                </details>
              )}
            </>
          )}
          {message && <div className="notice error">{message}</div>}
        </div>
      </section>
    </div>
  );
}
